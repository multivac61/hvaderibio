#!/usr/bin/env python3
"""Replay a fixed repository task against three agent-text variants."""

import argparse
import difflib
import hashlib
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from uuid import uuid4


ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("ABLATION_OUT", "/tmp/hvaderibio-agent-text-ablation"))
BASE = "3f46635"
REFERENCE = "f3f4b90"
PROMPT = (
    "On the movie page, show a trailer thumbnail immediately once its image is ready, "
    "including after navigation from a programme card that preloaded it; keep the dark "
    "placeholder until a cold image loads. Restore the detail poster tilt and glow on "
    "desktop when the mouse deliberately moves over it, but prevent hover effects from "
    "firing solely because a grid click left the cursor over the destination poster. "
    "Clear hover readiness when the pointer leaves. Preserve touch behavior and "
    "reduced-motion handling. Implement and verify."
)
DOMAIN_NOTE = "Use Svelte 5 runes and check version-matched Svelte docs for uncertain syntax.\n"
PROBE_FILES = (
    "tests/motion.e2e.ts",
    "tests/poster-tilt.e2e.ts",
    "tests/trailer.e2e.ts",
    "tests/desktop-trailer-no-fade.e2e.ts",
)
AGENT_TEXT = {"AGENTS.md", "CLAUDE.md", "specs/picker/README.md"}


def git(*args: str, cwd: Path = ROOT) -> str:
    return subprocess.check_output(["git", "-C", str(cwd), *args], text=True).strip()


def trial_port(name: str) -> str:
    return str(int(os.environ.get("ABLATION_TRIAL_PORT_BASE", "4200")) + (ord(name[0]) - ord("A")) * 3 + int(name[1]))


def probe_port(name: str) -> str:
    return str(int(os.environ.get("ABLATION_PROBE_PORT_BASE", "4300")) + (ord(name[0]) - ord("A")) * 3 + int(name[1]))


def commit_variant(label: str) -> str:
    stage = OUT / f"stage-{label}"
    subprocess.run(["git", "-C", str(ROOT), "worktree", "add", "--detach", str(stage), BASE], check=True)
    try:
        if label != "A":
            (stage / "AGENTS.md").write_text(DOMAIN_NOTE if label == "B" else "")
            (stage / "CLAUDE.md").unlink()
            (stage / "specs/picker/README.md").unlink()
        subprocess.run(["git", "-C", str(stage), "add", "-A"], check=True)
        subprocess.run(
            [
                "git", "-C", str(stage),
                "-c", "user.name=Agent text ablation",
                "-c", "user.email=agent-text-ablation@localhost",
                "-c", "commit.gpgsign=false", "commit", "--allow-empty", "-m", "Prepare isolated task",
            ],
            check=True,
        )
        return git("rev-parse", "HEAD", cwd=stage)
    finally:
        subprocess.run(["git", "-C", str(ROOT), "worktree", "remove", "--force", str(stage)], check=True)


def prepare() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("trial-*"):
        if old.is_dir():
            subprocess.run(["git", "-C", str(ROOT), "worktree", "remove", "--force", str(old)], check=True)
    prereg = OUT / "prereg.md"
    if not prereg.exists():
        prereg = ROOT / "reports" / "agent-text-ablation.md"
    prereg_hash = hashlib.sha256(prereg.read_bytes()).hexdigest()
    variants = {label: commit_variant(label) for label in "ABC"}
    manifest = {
        "base": git("rev-parse", BASE),
        "reference": git("rev-parse", REFERENCE),
        "prereg_sha256": prereg_hash,
        "prompt": PROMPT,
        "variants": variants,
        "runs": {},
    }
    for label in "ABC":
        changed = git("diff", "--name-only", BASE, variants[label]).splitlines()
        assert set(changed) <= {"AGENTS.md", "CLAUDE.md", "specs/picker/README.md"}, changed
        for replicate in range(1, 4):
            name = f"{label}{replicate}"
            path = OUT / f"trial-{uuid4().hex[:12]}"
            subprocess.run(
                ["git", "-C", str(ROOT), "worktree", "add", "--detach", str(path), variants[label]],
                check=True,
            )
            subprocess.run(["/bin/cp", "-cR", str(ROOT / "node_modules"), str(path / "node_modules")], check=True)
            subprocess.run(["node", "tests/fixtures/install.ts"], cwd=path, check=True)
            assert not git("status", "--porcelain", "--untracked-files=no", cwd=path), name
            manifest["runs"][name] = {"condition": label, "replicate": replicate, "path": str(path)}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Prepared nine clean trials; preregistration SHA-256 {prereg_hash}", flush=True)


def run_trial(name: str, manifest: dict) -> tuple[str, int]:
    path = Path(manifest["runs"][name]["path"])
    transcript = OUT / f"{name}.jsonl"
    command = [
        "/opt/homebrew/bin/codex", "exec", "--json", "--ephemeral", "--ignore-user-config", "--ignore-rules",
        "--sandbox", "danger-full-access", "--config", "approval_policy=never",
    ]
    if os.environ.get("ABLATION_NO_SKILLS") == "1":
        command += ["--config", "skills.bundled.enabled=false", "--disable", "plugins"]
    command += ["--cd", str(path), PROMPT]
    env = os.environ.copy()
    if os.environ.get("ABLATION_NO_SKILLS") == "1":
        env["HOME"] = "/tmp/hvaderibio-eval-home"
        env["CODEX_HOME"] = "/tmp/hvaderibio-eval-home/.codex"
        env["PLAYWRIGHT_BROWSERS_PATH"] = "/Users/olafur/Library/Caches/ms-playwright"
    env["PLAYWRIGHT_PORT"] = trial_port(name)
    with transcript.open("w") as handle:
        try:
            result = subprocess.run(
                command, cwd=path, env=env, stdout=handle, stderr=subprocess.STDOUT, timeout=1200
            )
            status = result.returncode
        except subprocess.TimeoutExpired:
            status = 124
    diff = subprocess.run(
        ["git", "-C", str(path), "diff", "--no-ext-diff", "--", "src", "tests"],
        check=True, capture_output=True, text=True,
    ).stdout
    (OUT / f"{name}.diff").write_text(diff)
    print(f"{name}: agent exit {status}, diff {len(diff)} bytes", flush=True)
    return name, status


def run_all() -> None:
    manifest = json.loads((OUT / "manifest.json").read_text())
    statuses = {}
    for replicate in range(1, 4):
        names = [f"{label}{replicate}" for label in "ABC"]
        with ThreadPoolExecutor(max_workers=3) as pool:
            jobs = [pool.submit(run_trial, name, manifest) for name in names]
            for job in as_completed(jobs):
                name, status = job.result()
                statuses[name] = status
    (OUT / "agent-status.json").write_text(json.dumps(statuses, indent=2) + "\n")


def capture_diffs() -> None:
    manifest = json.loads((OUT / "manifest.json").read_text())
    for name, trial in manifest["runs"].items():
        path = Path(trial["path"])
        raw = subprocess.check_output(
            ["git", "-C", str(path), "diff", "--no-ext-diff", "--", "."], text=True
        )
        chunks = re.split(r"(?=^diff --git )", raw, flags=re.MULTILINE)
        kept = [chunk for chunk in chunks if chunk and not any(f" b/{item}\n" in chunk.splitlines()[0] + "\n" for item in AGENT_TEXT)]
        untracked = git("ls-files", "--others", "--exclude-standard", cwd=path).splitlines()
        for relative in untracked:
            if relative in AGENT_TEXT or not relative.startswith(("src/", "tests/", "scripts/")):
                continue
            file = path / relative
            if not file.is_file():
                continue
            lines = file.read_text(errors="replace").splitlines(keepends=True)
            patch = "".join(difflib.unified_diff([], lines, fromfile="/dev/null", tofile=f"b/{relative}"))
            kept.append(f"diff --git a/{relative} b/{relative}\nnew file mode 100644\n{patch}")
        diff = "".join(kept)
        (OUT / f"{name}.diff").write_text(diff)
        print(f"{name}: captured {len(diff)} diff bytes", flush=True)


def probe() -> None:
    manifest = json.loads((OUT / "manifest.json").read_text())
    for name, trial in manifest["runs"].items():
        path = Path(trial["path"])
        for relative in PROBE_FILES:
            if relative == "tests/desktop-trailer-no-fade.e2e.ts":
                content = (ROOT / relative).read_bytes()
            else:
                content = subprocess.check_output(["git", "-C", str(ROOT), "show", f"{REFERENCE}:{relative}"])
            (path / relative).write_bytes(content)
        commands = {
            "check": ["npm", "run", "check"],
            "build": ["npm", "run", "build"],
            "unit": ["npm", "test"],
            "probes": ["npx", "playwright", "test", *PROBE_FILES, "--reporter=json"],
            "stress": ["npx", "playwright", "test", "--reporter=json"],
        }
        results = {}
        for key, command in commands.items():
            with (OUT / f"{name}-{key}.log").open("w") as handle:
                try:
                    env = os.environ.copy()
                    env["PLAYWRIGHT_PORT"] = probe_port(name)
                    if key in {"probes", "stress"}:
                        env["PLAYWRIGHT_JSON_OUTPUT_FILE"] = str(OUT / f"{name}-{key}.json")
                    result = subprocess.run(
                        command, cwd=path, env=env, stdout=handle, stderr=subprocess.STDOUT, timeout=600
                    )
                    results[key] = result.returncode
                except subprocess.TimeoutExpired:
                    results[key] = 124
        (OUT / f"{name}-probe.json").write_text(json.dumps(results, indent=2) + "\n")
        print(f"{name}: {results}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("phase", choices=("prepare", "run", "capture", "probe"))
    args = parser.parse_args()
    {"prepare": prepare, "run": run_all, "capture": capture_diffs, "probe": probe}[args.phase]()
