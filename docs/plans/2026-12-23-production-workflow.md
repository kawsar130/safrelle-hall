# Production Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** done on 2026-12-23. The workflow is on `main`, `main` is protected, and release `0.1.0` is out. The browser job on GitHub stays an experiment, with three tests skipped there. Where the build differs from the text below, [As built](#as-built-differences-from-this-plan) wins.

**Goal:** Every change to Safrelle Hall reaches `main` through a pull request that has passed automated checks and a review, with guards that keep private material out of the public repository, and with numbered releases.

**Architecture:** Three layers of checks. On this Mac, git hooks run a guard before each commit and push, and Claude Code hooks format, protect and test while agents work. On GitHub, one workflow runs the checks on every pull request and a ruleset blocks any other way into `main`. Releases are a version bump, a changelog entry and a tag, made through the same pull-request path.

**Tech Stack:** git hooks (`core.hooksPath`), Node 24 scripts (`.mjs`), Prettier, oxlint, Vitest, Playwright, GitHub Actions, GitHub rulesets, Dependabot, the `gh` command-line tool (2.96, signed in), Claude Code project settings.

**Spec:** [decisions.md](../decisions.md) (rows of 2026-12-20 on agents, hooks and write lanes; rows of 2026-12-21 and 2026-12-23 on the public repository, production practice and the licence) and section 3 of [the workflow research](../research/2026-12-20-agentic-development-workflow.md).

## Choices to confirm before work starts

These are mine. Change any of them before execution.

| # | Choice | Why |
| --- | --- | --- |
| 1 | **Squash merge only**, with linear history | One commit per pull request on `main`; the pull request title becomes the commit subject |
| 2 | **Prettier** as the formatter, set to match the code as it is written today (no semicolons, single quotes, 120 columns). One formatting commit | "Format on edit" was approved on 2026-12-20, and the project has no formatter. If you cut this, the edit hook only lints and the format check leaves the workflow |
| 3 | **Fast checks on Linux are required; browser tests on GitHub's macOS runner are an experiment** and not required at first | GitHub does not promise a GPU on its standard macOS runners. A report from October 2026 shows WebGL there on a "paravirtual" device that can stall. We measure before we rely on it |
| 4 | **Screenshot comparison stays on this Mac** | The baselines are valid on this machine only |
| 5 | **Review is done by an agent and recorded on the pull request; the owner merges** | GitHub does not let an author approve their own pull request, so "one approval required" cannot work for one person |
| 6 | **The guard's private word list never enters the repository** | A public check that names what it blocks would publish it |
| 7 | **Nobody can bypass the ruleset, the owner included** | The emergency route is to switch the ruleset off in the repository settings, which is deliberate and visible |
| 8 | **Releases are made by hand**: `CHANGELOG.md`, a version bump and a tag. The first is `v0.1.0` | A release tool is not worth its setup for one site and one maintainer yet |

## How a change will flow

```mermaid
flowchart TD
    a["Branch from main<br/>feat/…, fix/…, docs/…, chore/…"] --> b["Agent works<br/>hooks: format, protect, test before stopping"]
    b --> c["Commit<br/>guard: blocked words, frames, .env, email"]
    c --> d["Push branch<br/>guard runs again on every commit pushed"]
    d --> e["Pull request<br/>template checklist"]
    e --> f["GitHub checks<br/>format, lint, types, unit tests, build, budgets, title"]
    e --> g["Agent review<br/>posted as a comment"]
    f --> h{"Checks pass and<br/>review addressed?"}
    g --> h
    h -- no --> b
    h -- yes --> i["Owner squash-merges"]
    i --> j["main (protected)"]
    j --> k["Release: changelog, version, tag"]
```

## Global Constraints

- Node 24 for all project commands: `export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH"`. Git hooks must also work on Node 22, the machine's default.
- Never write the owner's agency, employer or company name, or the owner's personal email address, in any tracked file, commit message, pull request, issue or workflow log. The words themselves live only in `.guard/blocked-terms.txt`, which is git-ignored.
- Never commit anything under `docs/references/moodboard/reels/`.
- Commits use the noreply address already set in this repository's git config. Do not change `user.email`.
- All work for Tasks 1 to 5 happens on one branch, `chore/production-workflow`, with one commit per task. Nothing is pushed, and no GitHub setting is changed, without the owner's go-ahead at the step that says so.
- Free tools only. No paid GitHub feature, no API key, no secret stored in the repository or in GitHub.
- From Task 3 on, subagents cannot edit the guard files or anything under `.github/`. In Tasks 4, 5 and 7 the lead session writes the files under `.github/` itself; a subagent may draft their content in its report.
- Third-party files copied from parallax-threejs (`lib/`, `scripts/`, `test/visual/`) stay byte-for-byte unchanged: the formatter and the linter must ignore them.
- Documents are Markdown in `docs/`, with Mermaid for diagrams. Plain English.
- `three` and `@types/three` stay pinned at `0.187.0`.
- Do not describe the project as a concept, a demo or a portfolio piece.

## Review Focus

1. **The guard inside a git worktree.** `.guard/` exists only in the main checkout. A guard that looks for it in the current folder would pass everything in a worktree. It must find the main checkout through `git rev-parse --git-common-dir`. (Task 1 tests.)
2. **A missing word list.** If `.guard/blocked-terms.txt` is absent, the commit and push hooks must stop with a clear message, not pass. (Task 1 tests.)
3. **The guard must never print a blocked word.** Its output is copied into logs, reviews and pull requests. It reports the file, the line number and the rule number only. (Task 1 tests.)
4. **The stop hook must not loop.** When tests keep failing, the hook blocks once and then lets the agent stop and report. It reads `stop_hook_active`. (Task 3 tests.)
5. **A required check that never reports.** A required check with a path filter, or a name that does not match the ruleset, leaves every pull request stuck on "pending". The workflow has no path filters, and Task 7 reads the check's real name from a finished run before requiring it.

Also checked by a step, not a unit test: the email on the first squash-merge commit made by GitHub (Task 6), because GitHub writes that commit, not this Mac.

## File Structure

| File | Create or modify | Responsibility |
| --- | --- | --- |
| `tools/guard/scan.mjs` | Create | The guard: pure checks plus a small command-line entry |
| `tools/guard/scan.test.mjs` | Create | Its unit tests |
| `tools/git-hooks/pre-commit`, `commit-msg`, `pre-push` | Create | Three-line shell wrappers that call the guard |
| `.prettierrc.json`, `.prettierignore` | Create | Formatter settings |
| `.claude/settings.json` | Create | Project hooks and deny rules for Claude Code |
| `.claude/hooks/lib.mjs`, `after-edit.mjs`, `protect-files.mjs`, `before-stop.mjs` | Create | Hook logic (pure functions in `lib.mjs`) and three entries |
| `.claude/hooks/lib.test.mjs` | Create | Hook unit tests |
| `.claude/agents/implementer.md`, `task-reviewer.md`, `look-critic.md` | Create | The three approved agents |
| `CLAUDE.md` | Create | Project rules every agent session loads |
| `.github/workflows/ci.yml` | Create | The checks |
| `.github/dependabot.yml` | Create | Dependency update settings |
| `.github/pull_request_template.md` | Create | The pull-request checklist |
| `.github/rulesets/protect-main.json` | Create | The ruleset body, kept in the repository as the record of what is applied |
| `docs/workflow.md` | Create | The workflow for people and agents |
| `SECURITY.md`, `CHANGELOG.md` | Create | How to report a problem; what changed in each release |
| `vite.config.ts` | Modify | Unit tests also run `tools/**` and `.claude/hooks/**` |
| `package.json`, `package-lock.json` | Modify | Prettier, new scripts, strict lint |
| `.gitignore` | Modify | `.guard/`, `.claude/settings.local.json` |
| `src/device/useReducedMotion.ts` | Modify | Remove the one lint warning |
| `README.md`, `docs/README.md`, `docs/decisions.md`, `docs/prerequisites.md` | Modify | Point to the workflow; record decisions; fix the stale remote line |

---

### Task 1: The local guard

**Files:**
- Create: `tools/guard/scan.mjs`, `tools/guard/scan.test.mjs`, `tools/git-hooks/pre-commit`, `tools/git-hooks/commit-msg`, `tools/git-hooks/pre-push`
- Modify: `vite.config.ts` (test `include` gains `tools/**/*.test.mjs` and `.claude/hooks/**/*.test.mjs`), `package.json` (scripts), `.gitignore` (add `.guard/`)

**Interfaces:**
- Consumes: nothing.
- Produces, exported from `tools/guard/scan.mjs`:
  - `parseTerms(text: string): string[]` — one term per line; blank lines and lines starting with `#` are ignored; terms are trimmed and lower-cased.
  - `termsFile(gitCommonDir: string): string` — returns `<main checkout>/.guard/blocked-terms.txt`, where the main checkout is the parent of the absolute `gitCommonDir`.
  - `scanLines(lines: { file: string; line: number; text: string }[], terms: string[]): Finding[]` — case-insensitive substring match.
  - `blockedPath(path: string): string | null` — returns a rule id for a path under `docs/references/moodboard/reels/`, or for `.env` and `.env.*` at any depth except `.env.example`; otherwise `null`.
  - `emailAllowed(email: string): boolean` — true only when it ends with `@users.noreply.github.com`.
  - `formatFindings(findings: Finding[]): string` — one line per finding: `file:line rule <n>`. Never the matched text.
  - `type Finding = { file: string; line: number; rule: string }` (described in a JSDoc comment).
  - Command line: `node tools/guard/scan.mjs staged | message <file> | push | tree`. Exit 0 when clean, 1 when something is blocked, 2 when the word list is missing in `staged`, `message` or `push` mode.
  - npm scripts: `"guard": "node tools/guard/scan.mjs tree"`, `"prepare": "git config core.hooksPath tools/git-hooks || true"`.

Mode behaviour:

| Mode | Used by | Checks |
| --- | --- | --- |
| `staged` | `pre-commit` | Added lines of `git diff --cached -U0` against the word list; staged paths against `blockedPath`; the author email from `git var GIT_AUTHOR_IDENT` |
| `message <file>` | `commit-msg` | The commit message against the word list |
| `push` | `pre-push` | For each ref line on stdin, every commit not yet on the remote: message, author and committer email, added lines and paths |
| `tree` | CI and `npm run guard` | Tracked paths against `blockedPath` only. It needs no word list, so it is safe to run in public |

- [ ] **Step 1: Write the failing tests** in `tools/guard/scan.test.mjs` (first line `// @vitest-environment node`). The tests use invented words only, such as `blockedword`; never a real one.

```js
it('parses terms, skipping comments and blanks', () => {
  expect(parseTerms('# note\n\n  BlockedWord \nother term\n')).toEqual(['blockedword', 'other term'])
})
it('finds the word list in the main checkout, not in a worktree', () => {
  expect(termsFile('/repo/.git')).toBe('/repo/.guard/blocked-terms.txt')
  // git-common-dir is the same for the main checkout and for /repo/.claude/worktrees/x
})
it('matches without regard to case and reports no matched text', () => {
  const found = scanLines([{ file: 'a.md', line: 3, text: 'About BLOCKEDWORD here' }], ['blockedword'])
  expect(found).toEqual([{ file: 'a.md', line: 3, rule: 'term-1' }])
  expect(formatFindings(found)).toBe('a.md:3 rule term-1')
  expect(formatFindings(found).toLowerCase()).not.toContain('blockedword')
})
it('blocks frames and environment files, and allows the example file', () => {
  expect(blockedPath('docs/references/moodboard/reels/x.jpg')).toBe('frames')
  expect(blockedPath('.env')).toBe('env-file')
  expect(blockedPath('apps/web/.env.production')).toBe('env-file')
  expect(blockedPath('.env.example')).toBeNull()
  expect(blockedPath('src/environment.ts')).toBeNull()
})
it('allows only the GitHub noreply address', () => {
  expect(emailAllowed('1+someone@users.noreply.github.com')).toBe(true)
  expect(emailAllowed('someone@example.com')).toBe(false)
})
```

Add one test that runs the command line in a temporary git repository (`node:child_process`, `fs.mkdtempSync`) with **no** `.guard` folder: `staged` exits 2 and its output says the word list is missing; `tree` exits 0.

- [ ] **Step 2: Run to verify they fail** — `npx vitest run tools/guard` — Expected: FAIL, module not found. (If no tests are collected, the `include` change in `vite.config.ts` is missing.)
- [ ] **Step 3: Implement `tools/guard/scan.mjs`** with the exports above and the four modes. Use `git` through `child_process.execFileSync` with argument arrays, never a shell string. Skip binary files (`git diff --numstat` shows `-` for them).
- [ ] **Step 4: Write the three hooks.** Each is `#!/bin/sh` and one `exec node "$(git rev-parse --show-toplevel)/tools/guard/scan.mjs" <mode> "$@"` line; mark them executable (`git update-index --chmod=+x`).
- [ ] **Step 5: Run the tests** — `npx vitest run` — Expected: the 124 existing tests and the new guard tests all pass.
- [ ] **Step 6: Create the private word list by hand.** The lead session writes `.guard/blocked-terms.txt` in the main checkout with the private terms. Confirm `git status --porcelain` does not list it.
- [ ] **Step 7: Switch the hooks on and prove them** — `npm run prepare`. Add the invented term `zzguardtest` to the word list, stage a scratch file that contains it, and try to commit — Expected: the commit is refused, the output shows `file:line rule term-<n>`, and the output does not contain `zzguardtest`. Then unstage and delete the scratch file and remove the invented term from the list.
- [ ] **Step 8: Commit** — `git commit -m "chore: add the local guard and its git hooks"`

### Task 2: Formatter and strict lint

**Files:**
- Create: `.prettierrc.json`, `.prettierignore`
- Modify: `package.json`, `package-lock.json`, `src/device/useReducedMotion.ts`, and whatever files the formatter changes

**Interfaces:**
- Consumes: nothing.
- Produces: npm scripts `"format": "prettier --write ."`, `"format:check": "prettier --check ."`, and `"lint": "oxlint --deny-warnings"`.

`.prettierrc.json`, exactly:

```json
{ "semi": false, "singleQuote": true, "printWidth": 120, "trailingComma": "all" }
```

`.prettierignore` lists: `dist`, `node_modules`, `package-lock.json`, `deno.lock`, `docs/`, `*.md`, `lib/`, `scripts/`, `test/visual/`, `e2e/baselines/`, `.superpowers/`, `.parallax/`, `test-results/`, `playwright-report/`, `.claude/worktrees/`. Markdown is left alone because Prettier rewrites every table in `docs/`.

- [ ] **Step 1: Fix the lint warning first.** `usePrefersReducedMotion()` in `src/device/useReducedMotion.ts` is rewritten with React's `useSyncExternalStore` (subscribe to the media query's `change` event; snapshot `matchMedia(QUERY).matches`; server snapshot `false`). Its signature and behaviour do not change. Before the change, add this test to `src/device/device.test.ts` and see it pass against the old code; it must still pass after:

```ts
it('follows the reduced-motion setting when it changes', () => {
  const listeners = new Set<() => void>()
  const query = { matches: false, addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn) }
  vi.stubGlobal('matchMedia', () => query)
  const { result, unmount } = renderHook(() => usePrefersReducedMotion())
  expect(result.current).toBe(false)
  act(() => { query.matches = true; listeners.forEach((fn) => fn()) })
  expect(result.current).toBe(true)
  unmount()
  expect(listeners.size).toBe(0)
})
```

- [ ] **Step 2: Make lint strict** — change the script to `oxlint --deny-warnings`; run `npm run lint` — Expected: no warnings, exit 0.
- [ ] **Step 3: Install Prettier** — `npm install --save-dev --save-exact prettier@3` (this downloads one small package; allowed by this plan's approval). Add the two scripts and the two files.
- [ ] **Step 4: Format once** — `npm run format`, then `npm run format:check` — Expected: "All matched files use Prettier code style". Confirm with `git status` that nothing under `lib/`, `scripts/`, `test/visual/` or `docs/` changed.
- [ ] **Step 5: Prove nothing broke** — `npx vitest run`, `npm run typecheck`, `npm run test:e2e`, and `npx playwright test e2e/visual.spec.ts --grep @visual` — Expected: every unit test, 63 browser tests and 12 screenshot comparisons pass, with no baseline update.
- [ ] **Step 6: Commit as two commits** — `fix: read reduced motion with useSyncExternalStore and make lint strict`, then `style: format the code with Prettier`.

### Task 3: Rules and hooks for agents

**Files:**
- Create: `CLAUDE.md`, `.claude/settings.json`, `.claude/hooks/lib.mjs`, `.claude/hooks/lib.test.mjs`, `.claude/hooks/after-edit.mjs`, `.claude/hooks/protect-files.mjs`, `.claude/hooks/before-stop.mjs`, `.claude/agents/implementer.md`, `.claude/agents/task-reviewer.md`, `.claude/agents/look-critic.md`
- Modify: `.gitignore` (add `.claude/settings.local.json`)

**Interfaces:**
- Consumes: `npm run format` settings from Task 2; `blockedPath` from `tools/guard/scan.mjs`.
- Produces, exported from `.claude/hooks/lib.mjs`:
  - `PROTECTED: string[]` — the sources of truth: `docs/products/catalog.json`, `docs/brand/`, `docs/budgets.json`, `docs/targets/`, `e2e/baselines/`, `LICENSE`; and the guards themselves: `.github/`, `.claude/settings.json`, `.claude/hooks/`, `tools/guard/`, `tools/git-hooks/`.
  - `editDecision(input: HookInput, projectDir: string): { block: boolean; reason?: string }` — blocks any edit to a `blockedPath`; blocks an edit to a `PROTECTED` path **only when `input.agent_id` is set** (a subagent). The lead session may edit protected files.
  - `formatTarget(input: HookInput, projectDir: string): string | null` — the edited file's path when it is a `.ts`, `.tsx`, `.mjs`, `.css`, `.json` or `.html` file inside the project and not ignored by `.prettierignore`'s folders; otherwise `null`.
  - `stopDecision(input: HookInput, changedFiles: string[]): 'skip' | 'run'` — `'skip'` when `input.stop_hook_active` is true, or when no changed file is under `src/`, `e2e/`, `tools/` or `.claude/hooks/`.
  - `type HookInput` (JSDoc): the JSON Claude Code sends on stdin, with `tool_name`, `tool_input.file_path`, `cwd`, `agent_id`, `stop_hook_active`.

`.claude/settings.json`, with exactly this content (Prettier decides the line breaks):

```json
{
  "permissions": {
    "deny": ["Read(./.env)", "Read(./.env.*)", "Edit(docs/references/moodboard/reels/**)", "Read(./.guard/**)"]
  },
  "hooks": {
    "PreToolUse": [
      { "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/protect-files.mjs" }] }
    ],
    "PostToolUse": [
      { "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/after-edit.mjs", "timeout": 60 }] }
    ],
    "Stop": [
      { "hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/before-stop.mjs", "timeout": 300 }] }
    ]
  }
}
```

Hook entry behaviour (formats confirmed against the Claude Code docs on 2026-12-23):

| Entry | Does | Exit |
| --- | --- | --- |
| `protect-files.mjs` | Reads stdin, calls `editDecision` | 2 with the reason on stderr to block; else 0 |
| `after-edit.mjs` | Runs Prettier, then `oxlint`, on `formatTarget`'s file, from `input.cwd` | 2 with the lint output on stderr when lint fails; else 0 |
| `before-stop.mjs` | Unless `stopDecision` says skip: `tsc -b`, then `vitest run`, from `input.cwd` | 2 with the last 40 lines of output on stderr when either fails; else 0 |

The hooks find the project root with `git -C <input.cwd> rev-parse --show-toplevel`, not from `CLAUDE_PROJECT_DIR`, so that they act on the worktree an agent is in. If that root has no `node_modules`, `after-edit.mjs` and `before-stop.mjs` exit 0 with a one-line note.

A limit to know: these hooks see the Edit and Write tools only. A shell command can still change a protected file, so the task reviewer checks every diff for changes to protected paths.

- [ ] **Step 1: Write the failing tests** in `.claude/hooks/lib.test.mjs` (`// @vitest-environment node`):

```js
it('lets the lead edit a protected file and stops a subagent', () => {
  const edit = { tool_name: 'Edit', tool_input: { file_path: '/p/docs/products/catalog.json' }, cwd: '/p' }
  expect(editDecision(edit, '/p').block).toBe(false)
  expect(editDecision({ ...edit, agent_id: 'a1' }, '/p').block).toBe(true)
})
it('stops everyone from writing a frame or an environment file', () => {
  const frame = { tool_name: 'Write', tool_input: { file_path: '/p/docs/references/moodboard/reels/new.jpg' }, cwd: '/p' }
  expect(editDecision(frame, '/p').block).toBe(true)
  expect(editDecision({ tool_name: 'Write', tool_input: { file_path: '/p/.env' }, cwd: '/p' }, '/p').block).toBe(true)
})
it('formats source files and leaves docs and copied tooling alone', () => {
  const at = (file_path) => formatTarget({ tool_name: 'Edit', tool_input: { file_path }, cwd: '/p' }, '/p')
  expect(at('/p/src/App.tsx')).toBe('/p/src/App.tsx')
  expect(at('/p/docs/decisions.md')).toBeNull()
  expect(at('/p/scripts/checkpoint.ts')).toBeNull()
  expect(at('/elsewhere/x.ts')).toBeNull()
})
it('does not run the checks twice in a row, or when no code changed', () => {
  expect(stopDecision({ stop_hook_active: true }, ['src/a.ts'])).toBe('skip')
  expect(stopDecision({}, ['docs/decisions.md'])).toBe('skip')
  expect(stopDecision({}, ['src/a.ts'])).toBe('run')
})
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run .claude/hooks` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `lib.mjs` and the three entries.**
- [ ] **Step 4: Run the tests** — `npx vitest run` — Expected: all pass.
- [ ] **Step 5: Write `CLAUDE.md`.** Under 120 lines. Sections and content, in this order:
  1. **What this is** — three lines: a first-person 3D gourmet market in the browser; a showcase that sells nothing and takes no payments; built and run to production standard.
  2. **Commands** — the Node 24 path line, then `npm ci`, `dev`, `test`, `typecheck`, `lint`, `format`, `test:e2e`, `build`, `budgets`, `guard`.
  3. **Rules that are never broken** — never name an agency, employer or company as the maker; never commit under `docs/references/moodboard/reels/`; never change `user.email`; never push to `main`; never run `git push --force`; never weaken or skip a hook (`--no-verify` is forbidden); never call the project a concept, a demo or a portfolio piece.
  4. **How work is done** — a branch per change; tests first; one commit per task; a pull request for every change; see `docs/workflow.md`.
  5. **Where the truth is** — `docs/README.md` is the index; `docs/decisions.md` wins when documents disagree; the catalog, brand, budgets, targets and baselines are protected and only the lead session edits them.
  6. **3D rules** — every mesh, group and material has a `.name`; three.js stays at 0.187.0; test mode is `?test=1`; screenshots are compared on this Mac only.
  7. **Writing** — plain English; documents stay in `docs/` as Markdown with Mermaid.
- [ ] **Step 6: Write the three agents.** Frontmatter and the duty of each:

| File | `tools` | `model` | Duty |
| --- | --- | --- | --- |
| `implementer.md` | all (omit the field) | `sonnet` | Implements one task from a brief, tests first, commits, and reports. Never edits a protected file; asks the lead instead |
| `task-reviewer.md` | `Read, Glob, Grep, Bash` | `sonnet` | Checks one task's diff against its brief and the plan's Global Constraints. Reports Critical, Important and Minor findings. Changes nothing |
| `look-critic.md` | `Read, Glob, Grep, Bash` | `opus` | Scores screenshots against `docs/quality-rubric.md` (written in plan 1B) and the brand bible. Never the agent that built the scene. Changes nothing |

- [ ] **Step 7: Prove the entries.** Pipe sample input into each one and read the exit code, for example `echo '{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/docs/budgets.json"},"cwd":"'"$PWD"'","agent_id":"a1"}' | node .claude/hooks/protect-files.mjs; echo $?` — Expected: 2, with the reason on stderr. Do the same for an allowed edit (0), for `after-edit.mjs` on a badly formatted scratch file (it is formatted), and for `before-stop.mjs` with `stop_hook_active` true (0). The hooks start working for agents in the next Claude Code session; note in the task report that this live check is still owed.
- [ ] **Step 8: Commit** — `git commit -m "chore: add project rules, hooks and agents for Claude Code"`

### Task 4: Checks on GitHub

**Files:**
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: scripts `guard`, `format:check`, `lint`, `typecheck`, `test`, `build`, `budgets`, `test:e2e`.
- Produces: two check names that Task 7 relies on: `checks` and `browser tests (experimental)`.

Required shape:

- `on`: `pull_request`, and `push` to `main`. **No `paths` filter.**
- Top level: `permissions: contents: read`, and

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.head_ref || github.run_id }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

- Job `checks` (`name: checks`, `runs-on: ubuntu-26.04`, `timeout-minutes: 10`), steps in this order: checkout; setup-node with `node-version-file: .nvmrc` and `cache: npm`; `npm ci`; `npm run guard`; the pull-request title check; `npm run format:check`; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`; `npm run budgets`.
- The title check runs only on pull requests and receives the title through `env`, never inside the script text:

```yaml
- name: Pull request title
  if: github.event_name == 'pull_request'
  env:
    TITLE: ${{ github.event.pull_request.title }}
  run: |
    printf '%s' "$TITLE" | grep -Eq '^(feat|fix|docs|test|chore|refactor|perf|style|build|ci)(\([a-z0-9-]+\))?!?: .+' \
      || { echo "The title must look like 'feat: add the trolley'"; exit 1; }
```

- Job `browser` (`name: browser tests (experimental)`, `runs-on: macos-26`, `timeout-minutes: 20`, `continue-on-error: true`): checkout; setup-node; `npm ci`; `npx playwright install --no-shell chromium`; a step that prints the WebGL renderer name from a one-line Playwright script; `npx playwright test --reporter=github,html`; upload `playwright-report/` with `actions/upload-artifact`, `if: ${{ !cancelled() }}`, `retention-days: 7`.
- Actions are pinned to a full commit SHA with the version in a comment, as GitHub recommends. Majors on 2026-12-23: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7`. Resolve each SHA at execution time with `gh api repos/actions/checkout/commits/v7 --jq .sha` (and the same for the other two).

- [ ] **Step 1: Write the workflow.**
- [ ] **Step 2: Check it locally** — run each `checks` command in the listed order on this Mac — Expected: all exit 0. Test the title pattern with `printf` on three good titles and three bad ones (`Update stuff`, `feat add x`, `Feat: x`).
- [ ] **Step 3: Commit** — `git commit -m "ci: run the checks on every pull request"`

The workflow first runs for real in Task 6. A workflow cannot be proven before it is on GitHub.

### Task 5: Templates, workflow guide, changelog and Dependabot

**Files:**
- Create: `.github/pull_request_template.md`, `.github/dependabot.yml`, `.github/rulesets/protect-main.json`, `docs/workflow.md`, `SECURITY.md`, `CHANGELOG.md`
- Modify: `README.md`, `docs/README.md`, `docs/decisions.md`, `docs/prerequisites.md`

**Interfaces:**
- Consumes: the check names from Task 4.
- Produces: the ruleset file Task 7 applies.

`.github/dependabot.yml`, exactly (syntax confirmed 2026-12-23; a 3-day cooldown applies by default). The `commit-message` prefix makes Dependabot's titles pass the title check. Because `three` is ignored by name, Dependabot will not open security updates for it either; `docs/workflow.md` must say that its alerts are watched by hand:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule: { interval: weekly }
    commit-message: { prefix: chore }
    groups:
      minor-and-patch:
        update-types: [minor, patch]
    ignore:
      - dependency-name: three
      - dependency-name: "@types/three"
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly }
    commit-message: { prefix: ci }
    groups:
      actions:
        update-types: [minor, patch]
```

`.github/rulesets/protect-main.json`, exactly:

```json
{
  "name": "Protect main",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "pull_request", "parameters": {
      "allowed_merge_methods": ["squash"],
      "required_approving_review_count": 0,
      "dismiss_stale_reviews_on_push": false,
      "require_code_owner_review": false,
      "require_last_push_approval": false,
      "required_review_thread_resolution": true } },
    { "type": "required_status_checks", "parameters": {
      "strict_required_status_checks_policy": true,
      "required_status_checks": [{ "context": "checks" }] } }
  ]
}
```

Content of the other files:

- **`.github/pull_request_template.md`:** headings "What changed", "Why", "How it was checked", then a checklist: tests added or updated; `npm run test:e2e` and the screenshot comparison run on the Mac when the app changed; screenshots attached when the look changed; `docs/decisions.md` updated when a decision was made; `CHANGELOG.md` updated under "Unreleased"; no private material.
- **`docs/workflow.md`:** the flow diagram from this plan; branch names (`feat/`, `fix/`, `docs/`, `chore/`, `ci/`, `test/`); commit and pull-request title format; who does what (agent builds, a different agent reviews, the owner merges); the definition of done (tests first, all checks green, review findings addressed, docs and changelog updated, owner has seen any change of look); how to release; what to do when a check is stuck; the emergency route (switch the ruleset off in Settings → Rules, fix, switch it on, and write a decisions row).
- **`SECURITY.md`:** report a problem through GitHub's private vulnerability reporting ("Security" tab → "Report a vulnerability"). No email address. Only `main` is supported.
- **`CHANGELOG.md`:** [Keep a Changelog](https://keepachangelog.com/) format with an "Unreleased" heading and a `0.1.0` entry dated on the day of Task 8, listing what exists: the inspection stage, the closer view, variant switching, the cart, sound, the phone layout, and the checks and workflow from this plan.
- **`README.md`:** a "Contributing and workflow" section of three lines that links to `docs/workflow.md`, `SECURITY.md` and `CHANGELOG.md`.
- **`docs/README.md`:** an index row for `workflow.md`, and this plan's row changed from "awaiting review" to "in progress".
- **`docs/decisions.md`:** rows dated on the day of the work for choices 1 to 8 at the top of this plan.
- **`docs/prerequisites.md`:** replace the line that begins "The GitHub repository is public (decided 2026-12-21). Until the first push" with one that says `origin` is set, `main` is protected, and changes go through pull requests.

- [ ] **Step 1: Write the files.**
- [ ] **Step 2: Check them** — the JSON file parses (`node -e "JSON.parse(require('fs').readFileSync('.github/rulesets/protect-main.json','utf8'))"`); both YAML files parse (`/usr/bin/ruby -ryaml -e 'ARGV.each { |f| YAML.load_file(f) }' .github/dependabot.yml .github/workflows/ci.yml`); every relative Markdown link resolves; `npm run guard` exits 0; `npm run format:check` exits 0.
- [ ] **Step 3: Commit** — `git commit -m "docs: add the workflow guide, changelog, templates and Dependabot settings"`

### Task 6: The first pull request

**Files:** none new.

**Interfaces:**
- Consumes: the branch `chore/production-workflow` with the commits of Tasks 1 to 5.
- Produces: the workflow merged into `main`; the real check names; evidence on whether browser tests work on GitHub's macOS runner.

- [ ] **Step 1: Stop for the owner's go-ahead.** This step pushes a branch, opens a public pull request and later merges it. Say exactly that and wait.
- [ ] **Step 2: Push and open** — `git push -u origin chore/production-workflow`, then `gh pr create --title "chore: add the production workflow" --body-file <file>` with the template filled in.
- [ ] **Step 3: Read the checks** — `gh pr checks --watch` — Expected: `checks` passes. Record the exact names GitHub shows, the WebGL renderer name printed by the `browser` job, and whether that job passed.
- [ ] **Step 4: Review** — the `task-reviewer` agent, which did not write the code, reviews the pull request's whole diff against this plan. Post its findings as a comment with `gh pr comment --body-file <file>`. Fix what it finds on the branch; push; wait for the checks again.
- [ ] **Step 5: Merge, by the owner or on the owner's word** — `gh pr merge --squash --delete-branch`.
- [ ] **Step 6: Check the merge commit's email** — `git fetch origin && git log -1 --format='%ae %ce' origin/main` — Expected: the author is the noreply address. The committer is GitHub's own `noreply@github.com`. If the personal address appears, stop and tell the owner: "Keep my email addresses private" is not on in their GitHub settings.

### Task 7: Protect `main` and switch on the safety settings

**Files:**
- Modify: `.github/rulesets/protect-main.json` only if the check name read in Task 6 differs from `checks` (through a pull request).

**Interfaces:**
- Consumes: the ruleset file; the check name recorded in Task 6.
- Produces: a protected `main`.

Current settings, read on 2026-12-23: secret scanning **on**; push protection **on**; Dependabot security updates **off**; merge commits, rebase and squash all allowed; branches are not deleted after merge; no rulesets.

- [ ] **Step 1: Stop for the owner's go-ahead.** These commands change settings of the owner's repository. List them and wait. The owner may instead make the same changes in the GitHub settings pages.
- [ ] **Step 2: Merge settings**

```bash
gh api --method PATCH repos/kawsar130/safrelle-hall -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false -F delete_branch_on_merge=true -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=COMMIT_MESSAGES
```

- [ ] **Step 3: Dependency safety** — in this order:

```bash
gh api --method PUT repos/kawsar130/safrelle-hall/vulnerability-alerts
```

```bash
gh api --method PUT repos/kawsar130/safrelle-hall/automated-security-fixes
```

```bash
gh api --method PUT repos/kawsar130/safrelle-hall/private-vulnerability-reporting
```

- [ ] **Step 4: Apply the ruleset.** First compare the check name recorded in Task 6 with the `context` value in the file. If they differ, correct the file through a pull request before applying it.

```bash
gh api --method POST repos/kawsar130/safrelle-hall/rulesets --input .github/rulesets/protect-main.json
```

- [ ] **Step 5: Prove it** — read the settings back with `gh api repos/kawsar130/safrelle-hall` and `gh api repos/kawsar130/safrelle-hall/rulesets`. Then make an empty commit on a scratch branch and try `git push origin HEAD:main` — Expected: GitHub refuses it with a rule violation. Delete the scratch branch. Nothing reaches `main`.
- [ ] **Step 6: Record it** — a `docs/decisions.md` row, through a small pull request, saying the ruleset is active and how to switch it off in an emergency.

### Task 8: Release 0.1.0 through the new path

**Files:**
- Modify: `package.json`, `package-lock.json` (version `0.1.0`), `CHANGELOG.md` (date the `0.1.0` entry; a fresh empty "Unreleased")

**Interfaces:**
- Consumes: the protected `main` from Task 7.
- Produces: tag `v0.1.0` and a GitHub release. This task is also the end-to-end test of the whole workflow.

- [ ] **Step 1: Branch and bump** — `git switch -c chore/release-0.1.0`; `npm version 0.1.0 --no-git-tag-version`; update the changelog; commit `chore: release 0.1.0`.
- [ ] **Step 2: Pull request** — push, `gh pr create`, wait for `checks`, agent review, owner merges with squash. Every step must go through the ruleset without a bypass.
- [ ] **Step 3: Tag and release, on the owner's word** — `git switch main && git pull --ff-only`, `git tag v0.1.0`, `git push origin v0.1.0`, then `gh release create v0.1.0 --title "0.1.0" --notes-file <the 0.1.0 section of the changelog>`.
- [ ] **Step 4: Decide the browser-test experiment.** After at least five runs of the `browser` job across Tasks 6 to 8, write a `docs/decisions.md` row: make it required, keep it as an experiment, or remove it. Give the pass count and the renderer name as the evidence.

---

## As built: differences from this plan

Tasks 1 to 5 were reviewed task by task. The reviews, and an automated security check on each commit, found gaps in the plan itself. These are the places where what was built differs from the text above. The reasons are in [decisions.md](../decisions.md), rows of 2026-12-23.

| # | The plan said | What was built | Why |
| --- | --- | --- | --- |
| A1 | Git hooks in a tracked folder, `tools/git-hooks/`, switched on with `core.hooksPath` by a `prepare` script | No such folder. `tools/guard/install.mjs` copies the guard and three hooks into the repository's own `.git` folder. `npm run guard:install` installs or updates them; the `prepare` script installs any hook that is missing and never replaces one | A checked-out branch could have replaced or removed tracked hooks, and a branch without the folder ran no hooks at all |
| A2 | The guard checks added lines, paths, messages and emails, and skips binary files | It also checks author, committer and tagger names, branch and tag names, emails against the word list, and the bytes of any file with a NUL byte (as UTF-8 and UTF-16) | Each was a way for a blocked word to pass |
| A3 | The install reads `core.hooksPath` | It refuses when any other value is set in any scope, and checks again after it unsets the old one | A global setting could have silently switched the hooks off |
| A4 | `.oxlintrc.json` unchanged; `.prettierignore` lists `lib/`, `scripts/`, `test/visual/` | The linter ignores the three copied folders too, and all three entries are anchored to the repository root | The plan's own constraint said the linter must skip them; an unanchored `lib/` would have skipped a future `src/lib/` |
| A5 | `PROTECTED` lists `tools/git-hooks/` and two single paths under `.claude/` among its entries | Without `tools/git-hooks/`; with `.mcp.json`, the whole of `.claude/`, `.guard/` and `.git/` (the folder, and the `.git` file of a linked worktree). A `CLAUDE.md`, a `CLAUDE.local.md` or a `.claude/` folder is protected at any depth in the tree, not only at the top. The root settings files of the formatter and the linter (`.prettierrc.json`, `.prettierignore`, `.oxlintrc.json`) are protected too. A worktree under `.claude/worktrees/` is judged by its own paths | These can switch the guards off or replace them, and the rules, skills and commands in `.claude/` are loaded by the next session with the lead's rights |
| A6 | The edit hook finds the project root from the agent's current folder | It checks the edit against every checkout it could belong to: the agent's, the session's, the edited file's, and all linked worktrees. It blocks when its own code cannot load or when git fails for a reason it does not understand | An agent working in a worktree could have written the main checkout's protected files, and a failed check let edits through |
| A7 | The format and stop hooks run the tools of the folder the agent is in | They run tools only from this project's own checkouts, with a small list of environment variables instead of the whole environment | Editing a file in another repository would have run that repository's programs |
| A8 | A `Stop` hook that looks at uncommitted changes | The check also covers code committed since it last passed (it remembers the last passing state in the `.git` folder), and it runs for `implementer` subagents through `SubagentStop` as well | `Stop` fires only for the main session, and an agent that commits before stopping had nothing left to check |
| A9 | The hooks run on whatever `node` is found | When that is older than Node 24 they find the newest Node 24 under nvm | The unit-test runner fails on the machine's default Node 22 |
| A10 | Deny rules such as `Read(./.env)` | Rules that match at any depth, such as `Read(**/.env)` | A session started in a subfolder or worktree would have escaped them |
| A11 | `on: pull_request`; the concurrency group uses the branch name; a one-line renderer probe | The workflow also runs when a pull request's title is edited; the group uses the pull request number; `revert:` titles are allowed; the probe is a tracked file, `tools/ci/webgl-renderer.mjs`; the probe and the browser tests have their own time limits; checkout does not keep credentials | A corrected title stayed red, and a good title could be edited into a bad one on a green check |
| A12 | Task 2 and Task 5 are one commit each | Two each: Task 2 as its own Step 6 says, Task 5 because the files under `.github/` are protected and the lead session writes them | The protection rule |
| A13 | A dated `0.1.0` entry in `CHANGELOG.md` | Everything is under "Unreleased" until Task 8 | The release day is not known yet |
| A15 | The installer runs from wherever `npm ci` runs | It installs only when it runs from the top folder of a checkout | From a folder inside another repository, the hooks would have landed in that repository |
| A16 | The edit hook formats six kinds of file | Also `.yml` and `.yaml` | The format check on GitHub covers the workflow files |
| A17 | Text sent to GitHub outside git (pull-request title and description, comments, release notes) is not mentioned | It is checked by hand with the guard's `message` mode before it is posted; see [the workflow guide](../workflow.md#text-that-goes-to-github-outside-git) | The hooks see commits only, and a squash merge turns the title into a commit on `main` |
| A18 | The push check reads the commits and the outer tag | It follows a tag that points at another tag, checks the name written inside each tag, and refuses a branch or tag that ends at a file or a folder | Such objects are pushed too, and no commit check reads them |
| A19 | The edit hook runs the formatter and the linter and lets them find their settings | It names the project's own settings files for them, and does not lint when the linter's file is missing | A settings file left beside an edited file can be a program, and the tool would have run it |
| A20 | The first pull request starts the checks | GitHub started no run after six events (opened, four pushes, reopened). The owner agreed to switch Actions off and on; the next reopen started the first run | No cause was found in the workflow file, the settings, the policies or GitHub's documentation. The step is now in [the workflow guide](../workflow.md#when-a-check-is-stuck) |
| A21 | The experimental browser job cannot fail the run | When GitHub finds no free macOS computer it cancels the job after 15 minutes, and the run shows as failed. `continue-on-error` only covers a job that started | First run, 2026-12-23: no step ran. Second run, the same day: the job ran on "ANGLE Metal Renderer: Apple Paravirtual device", 61 tests passed and 2 failed, both tests of speed. The job is not required and cannot block a merge |
| A14 | Fix rounds are made by subagents | The fix rounds of Task 3 were made by the lead session and then reviewed by an independent agent | The hooks were already live and blocked subagents from editing the hook files, which is their job |
| A22 | The merge command is `gh pr merge --squash --delete-branch` | The command also named the subject, a short body and the author's email. The subject ends with `(#1)` | Naming them leaves nothing to GitHub's defaults. `(#1)` is what GitHub writes by itself, so later merges look the same. The default body would have been all 24 commit messages |
| A23 | The applied ruleset equals the file | GitHub added one option by default: an extra approval for Copilot pull requests that no person opened | GitHub's documents say that the option has no effect when zero approvals are required, so the file was not changed |
| A24 | The browser job is read once on the first pull request | It had three tries before the merge: no free macOS computer; 61 passed and 2 failed; 59 passed and 4 failed | Each push and each edit of the description started a new run. All failures depend on speed or timing, which is evidence for the decision in Task 8 |
| A25 | After five runs, decide: make the browser job required, keep it as an experiment, or remove it | It stays a non-required experiment, and three tests that depend on speed or timing are skipped on GitHub | The owner's decision. The evidence is in the row of [decisions.md](../decisions.md) |

Accepted risks, for the owner to know:

- **`npm run lint`, `npm run format` and `npm run format:check` still search for settings files in subfolders.** Only the edit hook names its settings. A settings program left in a subfolder would run when a person or the GitHub checks run those commands. The review of each pull request only keeps such a file out of `main`; it does not stop one from running on a branch, where the checks run before any review.

- **The guard matches an entry's exact text on one line.** Another spelling of the same word passes. The word list therefore holds single words with no space or punctuation, and each spelling that matters is its own entry.
- **Nothing confirms that the guard is switched on.** A clone without `npm ci`, a `core.hooksPath` set later, `--no-verify`, or an edit made on the GitHub website all skip it without a sign.

- **The stop hook runs unit tests automatically.** Those tests are code an agent wrote. This was approved as "tests before stopping", and agents run the same tests themselves, so it is kept, with a reduced environment.
- **The hooks see the Edit and Write tools only.** A shell command can still change a protected file. The task reviewer checks every diff for changes to protected paths.
- **`node_modules` is not protected.** The hooks run this project's own installed tools, and an agent could change one.
- **The installed guard is a copy.** After `tools/guard/scan.mjs` changes, `npm run guard:install` must be run again from a trusted branch. The hooks warn when the copy differs.

Still owed from Tasks 1 to 5:

- Nothing more. The live check of the hooks was made in a fresh Claude Code session on 2026-12-24, with some parts not covered: the protection of a file from a subagent, the format on edit and the stop check were seen to work. What that check did not cover is listed in [the workflow guide](../workflow.md#agent-hooks).

Notes carried into Tasks 6 to 8:

- **Task 6:**
  - Before `gh pr create` and `gh pr comment`, check the title and the body file with the guard's `message` mode.
  - Finish the description before opening the pull request: an edit restarts both jobs.
  - Judge the browser job by its "Browser tests" step, not by the job's tick, because the job is allowed to fail.
  - After the first run, update the Status section of `docs/workflow.md` in the same pull request ("The checks have not run on GitHub yet" is then false).
  - Before merging, the owner confirms that "Keep my email addresses private" and "Block command line pushes that expose my email" are on in their GitHub account. Then merge with `gh pr merge --squash --delete-branch --subject "<title>" --author-email "$(git config user.email)"`. Step 6 stays as the proof.
- **Task 7:** in the small pull request of Step 6, also remove the "not switched on yet" paragraph from `SECURITY.md` and update the Status section of `docs/workflow.md`. Consider adding `integration_id` for GitHub Actions to the required check in the ruleset, after reading the app id from the first real run.
- **Task 8:** move the "Unreleased" entries under `0.1.0` and leave a fresh empty "Unreleased" heading. For the tag and the release, follow the commands in [the workflow guide](../workflow.md#how-to-release) (an annotated tag and `--verify-tag`), and check the release notes file with the guard first.

## Closed on 2026-12-24: the small points and ideas left from the reviews

The reviews of this plan left a list of small points and ideas, in the first pull request and in the lead session's notes. On 2026-12-24 the owner asked that nothing stays open unless it is necessary or valid. Each point is now done, dropped, or was already an accepted risk in the list above (for example, that the guard matches a listed word's exact spelling). The accepted risks stay as written.

Done:

- **The required check names its source.** The ruleset "Protect main" now holds `integration_id` 15368, the GitHub Actions app, read from real runs. A second app (a secret scanner) reports checks on this repository too, so the name `checks` alone was no longer enough.
- **Release tags are protected.** The ruleset "Protect release tags", from `.github/rulesets/protect-release-tags.json`, stops a tag that starts with `v` from being moved or deleted. Nobody can bypass it.
- **The rulebook names the protected guard files.** `CLAUDE.md` lists them since the first pull request.
- **The lint step of the edit hook has a test.** It was added during the fix rounds of the first pull request.
- **A `.mcp.json` below the top folder is part of the rulebook.** A subagent can no longer write one anywhere in the tree. Claude Code's documents name the file at the project's top folder only, but a session started in a subfolder may read one there, and such a file can start programs.

Dropped, each with its reason:

| Point | Why it is dropped |
| --- | --- |
| The guard prints a blocked file path even when the path itself holds a listed word | On the Mac, at a commit and at a push, the path is masked. Only the check of the whole tree prints it as it is, and that is the one the checks on GitHub run. They have no word list, and by then the file is already in the public repository, so the printed path tells nobody anything new |
| The guard stops reading a commit message at git's scissors line, also in the middle of a line | It needs a message that holds that exact line by accident |
| The guard also reads git's own `#` comment lines | At worst a clean message is refused once, and the refusal names the line |
| Line numbers in the guard's report can shift with one git setting | Wording of a report only |
| The install's error text is raw when the old hook path comes from an included settings file, and that refusal has no test | A rare setup; the install still refuses, which is the safe result |
| A link to a file that does not exist yet, pointing into a protected folder, is not blocked | Making one needs a shell, and the accepted risks already say that a shell can change a protected file |
| A file in a worktree, edited from the main folder, is not formatted by the hook | The format check on GitHub catches it |
| The ignore lists and the title pattern each live in more than one file | They change rarely, and every change to them is reviewed |
| Two branches of the hooks have no test | Rare paths: a marker whose commit is gone, a failed worktree listing |
| The stop hook does not react to changes in settings files such as `package.json` | The checks on GitHub do |
| Agents cannot read `.env.example` | The project has no such file |
| The guard and hook scripts are not covered by the type check | They have unit tests, and the type check would need its own setup for them |
| The install steps of the browser job have no time limit of their own | The whole job has a limit of 20 minutes and is not required |
| A command that reports whether the guard is switched on | The hooks already warn when the installed copy differs. The risk "nothing confirms that the guard is switched on" stays accepted, as above |
| A hook that reads every shell command and refuses forbidden ones, such as `--no-verify` | It can only match text. It would also refuse honest commands that merely mention such words, for example when a document about the rules is edited, and it is easy to get past. The rules in `CLAUDE.md`, the review of every diff and the rulesets on GitHub stay as the protection |

---

## Out of Scope

Each of these is production work that needs its own plan or decision:

- **Hosting:** a preview site for each pull request and production from `main`. The hosting choice is still open.
- **Runtime quality:** error reporting, analytics, the page description and social preview image, security headers, a licence file shipped with the built site, and switching test mode off in production builds.
- **Issue tracking:** moving the "left for later" lists from the review notes into GitHub issues.
- **Plan 1B:** the Blender bottle and the approval of the final look. It is written after this plan is done, and it will be the first feature built under this workflow.
- **A second maintainer:** required approvals, CODEOWNERS and signed commits make sense once another person joins.
