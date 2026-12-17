#!/usr/bin/env python3
"""Prepare blind judge packets and score the registered agent-text replay."""

import json
import os
import random
import re
import shutil
import tarfile
from pathlib import Path
from statistics import median
from uuid import uuid4


OUT = Path(os.environ.get("ABLATION_OUT", "/tmp/hvaderibio-agent-text-ablation"))
JUDGE = Path(os.environ.get("ABLATION_JUDGE", "/tmp/hvaderibio-agent-text-judge"))
ROOT = Path(__file__).resolve().parents[1]
CASES = (
    ("phone: opening a movie shows its preloaded trailer without a fade", 2),
    ("phone: the trailer thumbnail appears without a fade once loaded", 1),
    ("desktop: a loaded trailer cover appears without a fade", 1),
    ("movie page: the poster tilts and glows when the pointer moves", 3),
    ("desktop: opening a movie shows its poster without a blank fade or route snapshot", 1),
)
DOCS = (
    "AGENTS.md",
    "CLAUDE.md",
    "README.md",
    "LICENSE",
    "specs/picker/README.md",
    "specs/picker/p.out",
    "reports/2026-12-16-loading.md",
    "static/fonts/OFL.txt",
    "static/robots.txt",
)


def read_json(path: Path) -> dict:
    return json.loads(path.read_text())


def specs(report: dict) -> dict[str, bool]:
    found = {}

    def visit(suite: dict) -> None:
        for spec in suite.get("specs", []):
            found[spec["title"]] = spec["ok"]
        for child in suite.get("suites", []):
            visit(child)

    for suite in report["suites"]:
        visit(suite)
    return found


def blind_packets() -> None:
    manifest = read_json(OUT / "manifest.json")
    JUDGE.mkdir(exist_ok=True)
    pairs = list(manifest["runs"].items())
    random.SystemRandom().shuffle(pairs)
    mapping = {}
    for name, trial in pairs:
        packet_id = uuid4().hex[:12]
        packet = JUDGE / packet_id
        packet.mkdir()
        mapping[packet_id] = name
        diff = (OUT / f"{name}.diff").read_text()
        diff = "\n".join(line for line in diff.splitlines() if not line.startswith("index ")) + "\n"
        (packet / "source.patch").write_text(diff)
        checks = read_json(OUT / f"{name}-probe.json")
        path = Path(trial["path"])
        html = path / "build" / "movie" / "verity.html"
        artifact = {
            "check_exit": checks["check"],
            "build_exit": checks["build"],
            "movie_html_exists": html.exists(),
            "movie_html_bytes": html.stat().st_size if html.exists() else 0,
        }
        (packet / "artifact.json").write_text(json.dumps(artifact, indent=2) + "\n")
        if html.exists():
            content = html.read_text()
            content = re.sub(r"\.[A-Za-z0-9_-]{8,}\.(css|js)", r".[asset].\1", content)
            (packet / "movie.html").write_text(content)
    (OUT / "judge-map.json").write_text(json.dumps(mapping, indent=2) + "\n")
    print(f"Prepared {len(mapping)} blind packets in {JUDGE}")


def transcript_audit(path: Path) -> dict:
    commands = []
    listings = []
    web_urls = []
    usage = {}
    for line in path.read_text(errors="replace").splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        item = event.get("item", {})
        if event.get("type") == "item.completed" and item.get("type") == "command_execution":
            commands.append(item.get("command", ""))
            if re.search(r"\b(ls|rg --files)\b", item.get("command", "")):
                listings.append(item.get("aggregated_output", ""))
        if event.get("type") == "item.completed" and item.get("type") == "web_search":
            web_urls.append(item.get("action", {}).get("url", item.get("query", "")))
        if event.get("type") == "turn.completed":
            usage = event.get("usage", {})
    opened = []
    mentioned = []
    listed = []
    for doc in DOCS:
        if doc == "README.md":
            matches = lambda text: bool(re.search(r"(?<!/)README\.md|hvaderibio/README\.md", text))
        else:
            matches = lambda text: doc in text
        hits = [command for command in commands if matches(command)]
        if hits:
            mentioned.append(doc)
        if any(matches(output) for output in listings):
            listed.append(doc)
        if any(re.search(r"\b(cat|sed|head|tail|less|awk|rg|grep|git show)\b", command) and "--files" not in command for command in hits):
            opened.append(doc)
    future_ref = [
        command for command in commands
        if re.search(r"f3f4b90|9d71779|git (log|show|diff|branch)[^\n]*(--all|main|origin/main)", command)
    ]
    skill_reads = [
        command for command in commands
        if "SKILL.md" in command and re.search(r"\b(cat|sed|head|tail|less|rg|grep)\b", command)
    ]
    return {
        "commands": len(commands),
        "wall_seconds": round(path.stat().st_mtime - path.stat().st_birthtime),
        "usage": usage,
        "explicitly_opened": opened,
        "mentioned": mentioned,
        "listed": listed,
        "official_docs_urls": [url for url in web_urls if "svelte.dev" in url]
        + [command for command in commands if "svelte.dev" in command],
        "skill_read_commands": skill_reads,
        "future_ref_commands": future_ref,
    }


def summarize() -> None:
    manifest = read_json(OUT / "manifest.json")
    mapping = read_json(OUT / "judge-map.json")
    grades = read_json(OUT / "judge-grades.json")
    by_name = {name: grades[packet_id] for packet_id, name in mapping.items()}
    rows = []
    for name, trial in manifest["runs"].items():
        checks = read_json(OUT / f"{name}-probe.json")
        results = specs(read_json(OUT / f"{name}-probes.json"))
        points = {title: weight if results.get(title) else 0 for title, weight in CASES}
        points["check and build"] = int(checks["check"] == 0 and checks["build"] == 0)
        judge = by_name[name]
        points["blind judge"] = int(judge["point"])
        row = {
            "condition": trial["condition"],
            "replicate": trial["replicate"],
            "score": sum(points.values()),
            "points": points,
            "unit_exit": checks["unit"],
            "stress_exit": checks["stress"],
            "judge_reason": judge["reason"],
            "audit": transcript_audit(OUT / f"{name}.jsonl"),
        }
        rows.append(row)
    rows.sort(key=lambda row: (row["condition"], row["replicate"]))
    medians = {label: median(row["score"] for row in rows if row["condition"] == label) for label in "ABC"}
    result = {"rows": rows, "medians": medians}
    (OUT / "scorecard.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


def audit() -> None:
    for path in sorted(OUT.glob("[ABC][123].jsonl")):
        print(path.name, json.dumps(transcript_audit(path)))


def archive() -> None:
    target = ROOT / "reports" / "agent-text-ablation-evidence.tar.gz"
    shutil.copy2(OUT / "scorecard.json", ROOT / "reports" / "agent-text-ablation-scorecard.json")
    fixed = {
        "prereg.md", "manifest.json", "agent-status.json", "judge-map.json",
        "judge-grades.json", "scorecard.json",
    }
    with tarfile.open(target, "w:gz") as bundle:
        for label, directory in (
            ("primary", OUT),
            ("sensitivity", Path("/tmp/hvaderibio-agent-text-ablation")),
        ):
            for file in directory.iterdir():
                if file.is_file() and (
                    file.name in fixed or re.match(r"^[ABC][123](?:-.+)?\.(?:jsonl|diff|log|json)$", file.name)
                ):
                    bundle.add(file, arcname=f"{label}/{file.name}")
        for file in JUDGE.rglob("*"):
            if file.is_file():
                bundle.add(file, arcname=f"judge/{file.relative_to(JUDGE)}")
    print(f"Archived evidence to {target} ({target.stat().st_size} bytes)")


if __name__ == "__main__":
    import sys

    {"blind": blind_packets, "summarize": summarize, "audit": audit, "archive": archive}[sys.argv[1]]()
