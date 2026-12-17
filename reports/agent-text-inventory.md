# Agent-facing text inventory

Baseline: commit `9d71779`, before this audit. The search covered tracked and
hidden Markdown, Cursor rules, and skill files; generated directories and
`node_modules` were excluded. No repository skill or Cursor rule exists.

| File                            | Baseline bytes | Claim                                                                          | Class                     | Resolution                                                                                                    |
| ------------------------------- | -------------: | ------------------------------------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                     |            606 | The app uses Svelte 5 and SvelteKit 2                                          | Restates code or types    | Delete. `package.json` declares Svelte 5 and SvelteKit 3; the Kit claim was stale.                            |
| `AGENTS.md`                     |            606 | Training may favor Svelte 4 syntax                                             | Irreducible judgment call | Delete the conjecture.                                                                                        |
| `AGENTS.md`                     |            606 | Consult official syntax and routing docs before Svelte edits                   | Irreducible judgment call | Deleted after the preregistered ablation found no two-point gain.                                             |
| `AGENTS.md`                     |            606 | Four URLs describe where the official docs are                                 | Restates code or types    | Deleted with the root instruction file.                                                                       |
| `CLAUDE.md`                     |             11 | Include `AGENTS.md`                                                            | Restates code or types    | Deleted; no trial explicitly opened the pointer.                                                              |
| `README.md`                     |            848 | The site gives a quick national cinema listing                                 | Irreducible judgment call | Keep as human-facing product purpose.                                                                         |
| `README.md`                     |            848 | Node 24 and the development commands                                           | Restates code or types    | `package.json` engines and scripts plus `flake.nix` are authoritative; retain the concise human setup recipe. |
| `README.md`                     |            848 | Checks, CI build, and an empty catalog fixture                                 | Mechanically enforceable  | Already enforced by package scripts, CI, and Nix package prebuild.                                            |
| `README.md`                     |            848 | A scraped catalog must be passed explicitly to an impure Nix build             | Restates code or types    | `package.nix` encodes the behavior; retain the human command for building personal catalog data.              |
| `reports/2026-12-16-loading.md` |          5,590 | Historic transfer sizes, LCP, font coverage, screenshots, and test outcomes    | Irreducible judgment call | Keep as dated measurement evidence, outside agent instructions. Its scripts remain executable.                |
| `reports/2026-12-16-loading.md` |          5,590 | Names of benchmark scripts                                                     | Restates code or types    | Keep for reproducibility of the dated report, outside agent instructions.                                     |
| `specs/picker/README.md`        |          2,719 | Picker actions, state, and last-choice property                                | Restates code or types    | Delete duplicate description; `Picker.tla` is authoritative.                                                  |
| `specs/picker/README.md`        |          2,719 | Run `check.sh`; the model has three cinemas, two days, and a `VtUrgent` switch | Restates code or types    | The script, configs, and TLA+ definitions encode these facts.                                                 |
| `specs/picker/README.md`        |          2,719 | Six expected hold/violation outcomes                                           | Mechanically enforceable  | Moved to exact TLC exit and invariant checks in `check.sh`, built by the `picker-model` CI check.             |
| `specs/picker/README.md`        |          2,719 | Timing, focus, phone, and state-bound limits                                   | Irreducible judgment call | Deleted after ablation; the essential untimed, focus, and phone scope caveat now sits beside `Picker.tla`.    |

The README and dated loading report are shared human documents, not injected
agent instructions. They stay identical across all ablation conditions. File
opens are audited separately from automatic instruction injection.

The Svelte 5 _runes_ part of the first `AGENTS.md` claim is mechanically
enforceable: the compiler now runs in runes mode, `svelte-check` fails on
warnings, and ESLint rejects the legacy `{@const}` declaration.

Other checked-in text:

| File                   | Baseline bytes | Class                     | Resolution                                                                       |
| ---------------------- | -------------: | ------------------------- | -------------------------------------------------------------------------------- |
| `LICENSE`              |          1,067 | Irreducible judgment call | Keep legal terms; never agent guidance.                                          |
| `static/fonts/OFL.txt` |          4,402 | Irreducible judgment call | Keep the font license.                                                           |
| `static/robots.txt`    |             67 | Mechanically enforceable  | Keep the crawler-readable rule as code.                                          |
| `specs/picker/p.out`   |          2,894 | Restates code or types    | Delete the stale TLC output; `picker-model` regenerates and verifies the result. |
