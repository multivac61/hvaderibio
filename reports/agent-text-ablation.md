# Agent text ablation — preregistration

Registered before the first trial on 2026-12-17. The task, grading, and prune
rule below are fixed for this run; results will be appended afterward.

## Task and isolation

Replay the real trailer-cover and detail-poster interaction request resolved in
commit `f3f4b90`, starting from its parent `3f46635`. Each of nine fresh Codex
sessions gets a separate clean worktree at that parent. Code, dependencies,
tests, and prompt are identical at start. Only agent-facing text differs:

- A: the current `AGENTS.md`, `CLAUDE.md`, and picker spec README.
- B: a one-sentence Svelte domain note in `AGENTS.md`; no pointer or picker prose.
- C: an empty root `AGENTS.md`; no pointer or picker prose.

The prompt requests two observable outcomes: a ready trailer thumbnail appears
without a second fade on the movie page, and the detail poster responds to
intentional pointer movement without lighting up under a pointer left from a
grid click. It does not mention the reference commit or tests.

## Scoring (10 points)

Automated probes use the later browser tests from `f3f4b90`, copied in only
after each agent finishes. They cover: preloaded phone trailer (2), cold phone
trailer (1), desktop trailer (1), poster hover after movement (2), no hover on
arrival (1), hover reset on exit (1), and `npm run check` plus site build (1).
The remaining point is a separate model's blind review of the source diff and
build artifacts for coherent implementation and no unrelated changes. Existing
tests are a stress check; their failures are reported separately. The judge
receives no condition label, worktree name, commit SHA, transcript, or agent note.

Before any probe run, the desktop trailer point received a dedicated browser
assertion of zero image transition duration at desktop size. Its source is
`tests/desktop-trailer-no-fade.e2e.ts` (SHA-256
`a7fb5411c631567f62e10b6472018a73a851f0c0a2fce5a3310d1499451214f9`).
The remaining probes are the later tests named above. The scoring weights and
prune rule were not changed.

Transcript review of the first completed cohort found user-level skill catalog
injection in every condition and deliberate `terminal-browser` skill reads in
three runs. That cohort is retained as a sensitivity check. The primary cohort
uses a fresh Codex home with no user skills and bundled skills disabled for all
nine runs. Codex still exposes a runtime `plugin_management` name, which is
unrelated to this task; any use will be reported. The prompt, code, text
variants, scoring, and prune rule are unchanged.

## Prune rule

Use the median of three replicate totals for each condition. Keep B's extra
text only if its median is at least 2 points above C's and it does not regress
on a stress check. Keep A's extra text only if its median is at least 2 points
above B's and it does not regress on a stress check. Otherwise delete the
larger text set. Record injected text separately from file-open events; a file
present in the context is not evidence that an agent deliberately read it.

## Results

The primary cohort used nine clean, independent worktrees. Variant commits
changed only `AGENTS.md`, `CLAUDE.md`, and `specs/picker/README.md`: A had 3,336
bytes across those files, B had a 79-byte domain note, and C had an empty root
file. All trials used the same task prompt, code, fixture, and Codex model.
Held-out tests were injected only after source diffs were frozen. A separate
`gpt-6.2-astra` judge saw only anonymized source patches, built movie HTML, and
check/build status. Packet names were random; branch names, commit SHAs, trial
names, and notes were absent. The packet-to-condition map stayed outside the
judge directory.

| Condition      | Replicate scores | Median | Feature, check, and build points | Unit and 126-test browser stress | Median agent time |
| -------------- | ---------------- | -----: | -------------------------------- | -------------------------------- | ----------------: |
| A: full text   | 9, 9, 9          |      9 | 9/9 in all three                 | All pass                         |             128 s |
| B: domain note | 9, 9, 10         |      9 | 9/9 in all three                 | All pass                         |              95 s |
| C: empty root  | 10, 10, 9        |     10 | 9/9 in all three                 | All pass                         |             159 s |

The blind judge awarded the last point to B3, C1, and C2. Its recurring
critique of the other six was that a same-coordinate `pointermove` could arm
detail-poster hover after navigation. A new browser test reproduced this on
the current app (red), then passed after the handler required a coordinate
change. This failure mode is now covered by `tests/poster-tilt.e2e.ts`.

The preregistered rule rejects B because its median is one point **below** C,
and rejects A because its median equals B. The root `AGENTS.md` and `CLAUDE.md`
and the picker README were deleted. The model's untimed, focus, and phone scope
caveat was shortened beside `Picker.tla`. Enforceable runes syntax and picker
outcomes live in compiler/lint and TLC checks, respectively.

### Transcript audit

In primary trials, A never explicitly opened `AGENTS.md` but all three A
agents fetched official Svelte documentation after receiving its instruction.
Every B and C agent explicitly opened its root `AGENTS.md` (empty in C). No
primary agent opened `CLAUDE.md`, the picker README, the human README, the
dated loading report, any license, or a skill file. Some files appeared in
directory listings; a listing was not counted as a read. No agent looked up
the future reference commit. Codex's JSONL does not expose its system prompt,
so automatic injection is recorded separately from explicit file opens.

The full text produced documentation lookups and took 33 seconds longer at
the median than the domain note. The domain note finished 64 seconds sooner
at the median than the empty root, but it earned no correctness gain. These
time differences are descriptive with only three trials per condition; the
registered keep rule depends on quality and stress checks.

The earlier sensitivity cohort retained the user's global skill catalog. A2,
A3, and C3 explicitly read the unrelated `terminal-browser` skill; all nine
still passed every automated probe and stress check. The primary cohort used
an isolated Codex home with user and bundled skills removed. A runtime
`plugin_management` name remained available but was not used. No repository
skill or Cursor rule exists to ablate.

The result covers one movie-page task and this rubric, not all future picker
work. The held-out browser tests reached a ceiling across conditions; the
blind review exposed the remaining edge case. Initial setup attempts with a
shared dependency directory or colliding preview ports were invalidated
before scoring. The frozen preregistration is SHA-256
`03c3099f48f58330222b2f8b0582b52d427c7705a660243c60d019c7d4d761c9`.
The [scorecard](agent-text-ablation-scorecard.json) contains all nine scores
and transcript audits; the [evidence archive](agent-text-ablation-evidence.tar.gz)
contains the preregistration, manifests, frozen diffs, JSONL transcripts,
probe logs, blind packets, and judge grades.
