# Workflow

How a change gets from an idea to `main`, and from `main` to a release. It is for people and for agents.

Words used here:

- **Owner:** the person who owns the repository.
- **Agent:** a Claude Code session that does work in the repository.
- **Lead session:** the main agent session. It plans the work and gives tasks to other agents, called subagents.
- **Hook:** a small program that runs by itself at a fixed moment, for example before a commit.
- **Checkout:** a folder with a working copy of the repository. One repository can have several (git worktrees).
- **Ruleset:** GitHub's list of rules for branches or for tags.

## Status

Date: 2026-12-24. This page describes the workflow as it works after all steps below are done.

**In place today:**

- The local guard and its git hooks.
- The formatter and the strict linter.
- The project rules, hooks and agents for Claude Code.
- The files for the GitHub checks, the pull-request template, the Dependabot settings and the ruleset.
- Secret scanning and push protection on GitHub.
- The checks on GitHub. They first ran on 2026-12-23, on the first pull request. The required job `checks` passed in about 20 seconds.
- `main` is protected. The ruleset "Protect main" has been active since 2026-12-23, applied from [protect-main.json](../.github/rulesets/protect-main.json). A direct push to `main` was tried that day, and GitHub refused it.
- The required check must come from GitHub Actions. Since 2026-12-24 the ruleset names the app that reports `checks` (`integration_id` 15368), so a check with the same name from another app does not count.
- Release tags are protected. The ruleset "Protect release tags" has been active since 2026-12-24, applied from [protect-release-tags.json](../.github/rulesets/protect-release-tags.json). A tag whose name starts with `v`, such as `v0.2.0`, can be made, but after that it cannot be moved or deleted. This was not tried, on purpose: a test on `v0.1.0` could have removed the tag of that release, and a tag made only for the test could never be deleted again if the rule works.
- The merge settings: squash only, with the pull-request title as the commit subject. GitHub deletes a branch when its pull request is merged.
- Dependabot alerts, Dependabot security updates and private vulnerability reporting.
- The pull-request template and the Dependabot settings. Dependabot opened its first pull request on 2026-12-23.
- Releases. The first is `0.1.0`, of 2026-12-23. A release is a section in [CHANGELOG.md](../CHANGELOG.md) first, and then a tag and a GitHub release, which are made after its pull request is merged.

**Not done yet:**

- The browser tests on GitHub are not dependable yet. The first seven jobs all finished on 2026-12-23. Three were cancelled; on the first of them, GitHub had no free macOS computer for 15 minutes. Four ran, in about 3 minutes each, and none passed fully: 61 passed and 2 failed, 59 and 4, 60 and 3, 62 and 1. The graphics device was "ANGLE Metal Renderer: Apple Paravirtual device", so the tests did use a graphics processor. Every failure was in one of three tests that depend on speed or timing. All other tests passed each time. Those three tests are now skipped on GitHub (see [Checks on GitHub](#checks-on-github)). With them skipped, the job passed for the first time on the same day: 58 passed, 32 were skipped and none failed. Of the ten jobs that day, five were cancelled because no macOS computer was free, so the job is still not something to rely on.

## How a change flows

```mermaid
flowchart TD
    a["Branch from main<br/>feat/…, fix/…, docs/…, chore/…"] --> b["Agent works<br/>hooks: format, protect, test before stopping"]
    b --> c["Commit<br/>local guard: blocked words, frames, .env, email"]
    c --> d["Push branch<br/>guard runs again on every commit pushed"]
    d --> e["Pull request<br/>template checklist"]
    e --> f["GitHub checks<br/>file paths, title, format, lint, types, unit tests, build, budgets"]
    e --> g["Agent review<br/>posted as a comment"]
    f --> h{"Checks pass and<br/>review addressed?"}
    g --> h
    h -- no --> b
    h -- yes --> i["Owner squash-merges"]
    i --> j["main (protected)"]
    j --> k["Release: changelog, version, tag"]
```

"Squash merge" means that all commits of one pull request become one commit on `main`.

## Branch names

Make one branch for one change, from `main`. Start the name with `feat/`, `fix/`, `docs/`, `chore/`, `ci/` or `test/`, for example `feat/trolley`.

## Commit and pull-request titles

A title is a type, an optional scope in brackets, a colon, one space and a short text. The GitHub check enforces this pattern on the pull-request title:

```text
^(feat|fix|docs|test|chore|refactor|perf|style|build|ci|revert)(\([a-z0-9-]+\))?!?: .+
```

A `!` before the colon marks a change that breaks something that worked before. Use the same format for commit messages. The pull-request title becomes the commit on `main`.

GitHub's "Revert" button writes a title like `Revert "feat: x"`, which fails the check. Rename it to `revert: ...` before you merge.

| Good | Bad | Why it is bad |
| --- | --- | --- |
| `feat: add the trolley` | `Add the trolley` | No type |
| `fix(cart): keep the quantity above zero` | `feature: add the trolley` | `feature` is not a type |
| `docs: explain the release steps` | `fix:keep the quantity above zero` | No space after the colon |

## Who does what

| Who | What |
| --- | --- |
| Lead session | Plans the work, gives out tasks and edits protected files |
| `implementer` agent | Builds one task, tests first, and commits it |
| `task-reviewer` agent | Checks the diff against the task. It did not write it, and it changes nothing |
| `look-critic` agent | Scores screenshots of the scene. It did not build the scene |
| Owner | Checks changes of look, and merges |

The review is posted as a comment on the pull request. GitHub does not let an author approve their own pull request, so no approval is required. The ruleset does require every review conversation to be resolved. A plain comment is not a review conversation, so that rule does not hold the merge by itself: the owner reads the review before merging.

The owner merges with squash, and the command names the title and the author's email, so that neither is left to GitHub's defaults:

```bash
gh pr merge --squash --delete-branch --subject "<the pull request title> (#<number>)" --author-email "$(git config user.email)"
```

The subject ends with the pull request's number in brackets, for example `chore: add the production workflow (#1)`. GitHub adds the same ending when a merge is made on its website.

For this to be safe, two settings must be on in the owner's GitHub account, under Settings → Emails: "Keep my email addresses private" and "Block command line pushes that expose my email".

## The local guard

The guard stops private material before it leaves the computer. Its code is in [tools/guard/](../tools/guard/scan.mjs). Git runs it before a commit, on the commit message and before a push.

It refuses a commit or a push that contains:

- a blocked word, in file content, a file name, a commit message, the name or email of an author, committer or tagger, or a branch or tag name;
- a file under `docs/references/moodboard/reels/`;
- a `.env` file (`.env.example` is allowed);
- an email address that is not a GitHub `noreply` address.

### Install and update

- `npm ci` or `npm install` installs any hook that is missing. It never replaces one that is installed.
- `npm run guard:install` installs or updates them.
- The installer script itself installs only when it runs from the top folder of a checkout, which is where npm runs it. So when this project's folder sits inside some other repository, `npm ci` does not put the hooks into that repository.

The hooks and a copy of the guard are placed inside the `.git` folder, not in the tracked files. So a branch that you check out cannot replace or remove them. When `tools/guard/scan.mjs` changes, the hooks print a warning. Run `npm run guard:install` again, from a branch that you trust.

The installer stops if `core.hooksPath` is set, or if other hooks are in the way.

### The word list

The blocked words are in `.guard/blocked-terms.txt` in the main checkout. Write one word per line, as a single piece of text with no space, hyphen or other punctuation in it. Lines that start with `#` are ignored.

The guard looks for the exact text of an entry on one line, without regard to capital letters. The same word written another way (with a space or a hyphen inside it, or split over two lines) is a different text and passes. Add each spelling that must be blocked as its own entry.

This file exists on the owner's computer only. Git ignores it. Never commit, print or copy it. Without it, the hooks stop every commit and push with a message.

`npm run guard` is a smaller check. It looks at tracked file paths only (reference frames and `.env` files). It needs no word list, and GitHub runs it.

### Text that goes to GitHub outside git

The hooks see commits only. They do not see a pull-request title or description, a comment, or release notes. Those are public too, and a squash merge turns the pull-request title into a commit on `main`.

Before `gh pr create`, `gh pr edit`, `gh pr comment` and `gh release create`, write the text to a file and check the file with the installed guard:

```bash
node "$(git rev-parse --git-common-dir)/guard/scan.mjs" message <file>
```

Check the title the same way, as a file with that one line. Exit code 0 means that no word from the word list was found. This check looks for those words only: read the text yourself for an email address, a path on your computer, or anything else that is private.

### When a commit is refused

The guard prints `file:line rule <id>`. It never prints the blocked word. Line `0` means that the problem is in a path, a name or an email address, or in the content of a file that is not plain text (an image or another binary file, or a file saved as UTF-16).

| Rule | Meaning |
| --- | --- |
| `term-3` | The third word of the word list |
| `frames` | A reference frame |
| `env-file` | A `.env` file |
| `email` | An email address that is not `noreply` |
| `not-a-commit` | A branch or tag that points at a file or a folder, not at a commit. Shown as `ref target:0`. Delete that tag or branch; there is no file to open |

1. Open the file at that line and remove the private text. Or remove the file from the commit.
2. Stage the change and commit again.
3. If you cannot find the problem, ask the owner.

If the guard refuses text that is not private (a false match), the way out is the owner's: reword the text, or make the entry in the word list more exact. It is never `--no-verify`.

When a push is refused, a new commit is not enough, because the guard checks every commit that is pushed. Change the commit that has the problem, before you push.

If a push is refused for the committer email of commits that you did not write, run `git fetch origin` first. The guard then knows which commits GitHub already has, and checks only the new ones.

Never use `--no-verify`.

## Agent hooks

[CLAUDE.md](../CLAUDE.md) holds the project rules. [.claude/settings.json](../.claude/settings.json) holds deny rules and these hooks:

| When | What happens |
| --- | --- |
| Before an agent edits or writes a file | Everyone is blocked from reference frames and `.env` files. Subagents are also blocked from protected files |
| After an edit or write | Prettier formats the file, and oxlint checks it |
| Before the main session stops | Type check and unit tests run, if code changed since they last passed |
| Before an `implementer` subagent stops | The same |

The stop hook blocks once. After that, it lets the agent stop and report.

The protected files are set by `PROTECTED` and `isRulebook` in [lib.mjs](../.claude/hooks/lib.mjs): the catalog, brand, budgets, targets, baselines and the licence; the rulebook that a later session loads (any `.mcp.json`, `CLAUDE.md`, `CLAUDE.local.md` or `.claude/` folder, at any depth in the tree); the guards themselves (`.github/`, `tools/guard/`, `.guard/`, `.git/`); and the formatter and linter settings that the edit hook uses (`.prettierrc.json`, `.prettierignore`, `.oxlintrc.json`).

**Known limit:** the hooks see only the Edit and Write tools. A shell command can still change a protected file. So the reviewer checks every diff for changes to protected paths.

**If the protection hook blocks every edit** (it does that when git itself fails, because a check that cannot run must not pass), the way out is the owner's and never an agent's: repair git, or switch the hooks off for a moment in the owner's own local settings, and switch them on again afterwards.

**Checked in a fresh session on 2026-12-24.** Three hooks were seen to work:

- A subagent's edit of `.prettierrc.json` was refused with "is protected. Only the lead session edits it".
- A badly formatted new file was rewritten by Prettier right after it was written.
- A file with a type error blocked the stop once, and the error from `tsc -b` was handed back to the agent.

Not seen in that check: the block on `.env` files (a deny rule in the settings refused the write before the hook was asked, so the file is protected twice, but the hook's own block was only tested by giving it input directly); the lint step after an edit; the unit-test half of the stop check; and the stop check for `implementer` subagents.

## Checks on GitHub

The checks are in [ci.yml](../.github/workflows/ci.yml). They run on every pull request and on every push to `main`. They run again when the title or description of a pull request is edited.

| Job | Runs on | What it does | Required |
| --- | --- | --- | --- |
| `checks` | Linux | Guard (file paths), pull-request title, format, lint, types, unit tests, build, budgets | Yes |
| `browser tests (experimental)` | GitHub's macOS computer | Prints the WebGL renderer name and runs the browser tests, except three timing tests | No. It cannot block a merge. If GitHub finds no free macOS computer, it cancels the job and the run shows as failed |

GitHub does not promise a graphics processor on that macOS computer, and it does not promise a free one: it says that macOS jobs can wait a long time. So the browser tests there are an experiment. The screenshot comparison stays on the owner's Mac.

Three browser tests depend on speed or timing, and they fail on the macOS computer's virtual graphics device. They are skipped on GitHub and run on the owner's Mac only:

- "keeps a playable frame rate";
- "taking hold of the bottle during the turn still swaps the oil";
- "the flying bottle stays in frame and reaches the badge".

The skip is `onGitHub` in [e2e/helpers.ts](../e2e/helpers.ts). It reads the `GITHUB_ACTIONS` variable, which GitHub sets by itself. A browser job that ran and failed should now be looked into. A job that GitHub cancelled, because no macOS computer was free, says nothing about the change.

The GitHub actions used by the checks are fixed to one exact version (a commit SHA).

## Definition of done

A change is done when:

- the tests were written first;
- all required checks are green;
- `npm run test:e2e` and the screenshot comparison were run on the Mac, if the app changed. Close heavy programs first: on 2026-12-23 the frame-rate test failed at 42 to 54 ms per frame while the Mac was busy, and it passed the next day on a quiet Mac with no change to the code;
- the review findings are addressed;
- the documents and [CHANGELOG.md](../CHANGELOG.md) are updated;
- the owner has seen any change of look.

## How to release

Releases are made by hand.

1. Make a branch, for example `chore/release-0.1.0`.
2. Set the version: `npm version 0.1.0 --no-git-tag-version`.
3. In [CHANGELOG.md](../CHANGELOG.md), move the entries from "Unreleased" under a heading with the version and the date. Leave a new, empty "Unreleased" heading at the top.
4. Commit and push the branch.
5. Open a pull request with the title `chore: release 0.1.0`. Merge it in the normal way.
6. Update your local `main`: `git switch main`, then `git pull`.
7. Make the tag and push it: `git tag -a v0.1.0 -m "v0.1.0"`, then `git push origin v0.1.0`. Check first that the tag is on the merge commit of the release (`git log -1 v0.1.0`): once it is pushed, nobody can move or delete it.
8. Put the changelog section of this version in a file. Then make the GitHub release from the tag: `gh release create v0.1.0 --verify-tag --title "0.1.0" --notes-file <file>`.

## Dependencies

Dependabot looks for updates once a week. It opens pull requests for npm packages and for GitHub actions. Small updates (minor and patch) are grouped. These pull requests pass the same checks and review.

`three` and `@types/three` stay at `0.187.0`. Dependabot ignores them by name, so it also opens **no security updates** for them. Watch their security alerts by hand, on the repository's "Security" tab.

## When a check is stuck

1. Look at the run: `gh pr checks` or the "Actions" tab.
2. If a job failed for a reason outside your change (for example a network error), run it again: `gh run rerun <run-id> --failed`.
3. If the check never starts, look for a merge conflict. GitHub does not run pull-request checks while there is one.
4. If the branch is behind `main`, update it. The ruleset requires an up-to-date branch.
5. If it waits for ever, compare the name in the ruleset with the job name. Both must be `checks`. The ruleset also expects the check to come from GitHub Actions; if the checks ever move to another service, the `integration_id` in the ruleset must change with them.
6. If only the browser job fails, and it says that no runner took the job, GitHub had no free macOS computer. Nothing is wrong with the change.
7. Close the pull request and open it again.
8. If GitHub still starts no run at all, the owner switches Actions off and on again: Settings → Actions → General → "Disable actions" → Save, then "Allow all actions and reusable workflows" → Save. Then close and open the pull request once more. The first pull request needed this on 2026-12-23: GitHub had started nothing after six events, and no cause was found.

## Emergency route

Nobody can bypass the ruleset, the owner too. In a real emergency, the owner does this:

1. In the repository, open Settings → Rules → Rulesets → "Protect main".
2. Switch the ruleset off.
3. Make the fix.
4. Switch the ruleset on again.
5. Write a row in [decisions.md](decisions.md): what happened and why.

While the ruleset is off, force pushes and deleting the branch are possible too. Push only the fix, and never force. After you switch the ruleset on again, check in Settings → Rules that it shows as active.

A release tag in the wrong place is handled in the same way, with the ruleset "Protect release tags". Switch that ruleset off. Delete the wrong tag on GitHub (`git push origin :refs/tags/v0.1.0`, with the tag's own name) and on your Mac (`git tag -d v0.1.0`). Make the tag again in the right place and push it. Never force. Switch the ruleset on again, look at the release on GitHub to see that it still points at the tag, and write the row.

The local guard stays on during an emergency.
