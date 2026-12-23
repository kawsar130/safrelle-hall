# Safrelle Hall

## What this is

Safrelle Hall — Fine Provisions: a first-person 3D gourmet market in the browser.
It is a showcase that sells nothing and takes no payments.
It is built and run to production standard.

## Commands

Every node and npm command needs Node 24 first:

```sh
export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH"
```

| Command | What it does |
| --- | --- |
| `npm ci` | Install the locked dependencies |
| `npm run dev` | Dev server on port 3000 |
| `npm run test` | Unit tests (Vitest) |
| `npm run typecheck` | `tsc -b` |
| `npm run lint` | oxlint; a warning fails |
| `npm run format` | Prettier, writing the files |
| `npm run format:check` | Prettier, checking only; the GitHub checks run this |
| `npm run test:e2e` | Browser tests (Playwright) |
| `npm run build` | Type check and production build |
| `npm run budgets` | Check the limits in `docs/budgets.json` |
| `npm run guard` | Check tracked file paths for frames and environment files |
| `npm run guard:install` | Install the git hooks: once after cloning (`npm install` installs any hook that is missing, and never replaces one), and again after `tools/guard/scan.mjs` changes on a trusted branch |

## Rules that are never broken

- Never name an agency, employer or company as the maker.
- Never commit anything under `docs/references/moodboard/reels/`.
- Never read, print or copy `.guard/blocked-terms.txt`.
- Never change `user.email`.
- Never push to `main`.
- Never run `git push --force`.
- Never weaken or skip a hook. `--no-verify` is forbidden.
- Never call the project a concept, a demo or a portfolio piece.

## How work is done

- One branch per change.
- Tests first.
- One commit per task.
- A pull request for every change.
- The full process is in `docs/workflow.md`.

## Where the truth is

- `docs/README.md` is the index. Read it first, then the document for your area.
- `docs/decisions.md` wins when documents disagree.
- Some files are protected: only the lead session edits them, and a subagent reports the change it needs. They are the catalog, brand, budgets, targets, baselines and the licence; the rulebook (`.mcp.json`, and any `CLAUDE.md`, `CLAUDE.local.md` or `.claude/` folder, at any depth); the guards (`.github/`, `tools/guard/`, `.guard/`, `.git/`); and the formatter and linter settings (`.prettierrc.json`, `.prettierignore`, `.oxlintrc.json`). The exact rules are `PROTECTED` and `isRulebook` in `.claude/hooks/lib.mjs`.

## 3D rules

- Every mesh, group and material has a `.name`.
- three.js stays at 0.187.0 (`three` and `@types/three`).
- Test mode is `?test=1`.
- Screenshots are compared on this Mac only.

## Writing

- Plain English.
- Documents stay in `docs/` as Markdown, with Mermaid for diagrams.
