// @vitest-environment node
// The three entry scripts, run as Claude Code runs them: JSON on stdin, the answer in the exit code.
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { attempt, commit, git, makeFolder, makeRepo, write } from '../../tools/guard/test-repo.mjs'

const entry = (name) => fileURLToPath(new URL(name, import.meta.url))
const run = (name, input, { cwd = process.cwd(), extraEnv = {} } = {}) =>
  attempt(cwd, process.execPath, [entry(name)], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    extraEnv: { CLAUDE_PROJECT_DIR: '', ...extraEnv },
  })
const edit = (cwd, file_path, extra = {}) => ({ tool_name: 'Edit', tool_input: { file_path }, cwd, ...extra })

describe('protect-files', { timeout: 30_000 }, () => {
  it('blocks a subagent on a protected file and lets the lead through', () => {
    const repo = makeRepo()
    const file = join(repo, 'docs/budgets.json')
    const blocked = run('./protect-files.mjs', edit(repo, file, { agent_id: 'a1' }))
    expect(blocked.status).toBe(2)
    expect(blocked.output).toContain('docs/budgets.json is protected')
    expect(run('./protect-files.mjs', edit(repo, file)).status).toBe(0)
    expect(run('./protect-files.mjs', edit(repo, join(repo, 'src/a.ts'), { agent_id: 'a1' })).status).toBe(0)
  })

  it('blocks a subagent in a worktree from writing the main checkout', () => {
    const repo = makeRepo()
    commit(repo, 'README.md', 'hello\n')
    const worktree = join(repo, '.claude/worktrees/w')
    git(repo, 'worktree', 'add', '-q', worktree, '-b', 'w')
    const input = edit(worktree, join(repo, 'docs/budgets.json'), { agent_id: 'a1' })
    expect(run('./protect-files.mjs', input).status).toBe(2)
    // also when only the project folder, not the edited file, leads to the main checkout
    const fresh = edit(worktree, join(repo, 'docs/targets/new/shot.png'), { agent_id: 'a1' })
    expect(run('./protect-files.mjs', fresh, { extraEnv: { CLAUDE_PROJECT_DIR: repo } }).status).toBe(2)
    expect(run('./protect-files.mjs', edit(worktree, join(repo, '.env'))).status).toBe(2)
  })

  it('blocks a subagent whose own folder is outside every checkout', () => {
    const repo = makeRepo()
    const elsewhere = makeFolder()
    const input = edit(elsewhere, join(repo, 'LICENSE'), { agent_id: 'a1' })
    expect(run('./protect-files.mjs', input).status).toBe(2)
    // git's own folder is not a work tree, but it still belongs to the checkout above it
    const hook = edit(elsewhere, join(repo, '.git/hooks/pre-commit'), { agent_id: 'a1' })
    expect(run('./protect-files.mjs', hook).status).toBe(2)
    // and does not stop the lead from writing a file that belongs to no checkout
    expect(run('./protect-files.mjs', edit(elsewhere, join(elsewhere, 'notes.md'))).status).toBe(0)
  })

  it('blocks when it cannot read its input', () => {
    expect(run('./protect-files.mjs', 'not json').status).toBe(2)
  })

  it('blocks when its own code cannot be loaded', () => {
    const alone = makeFolder()
    mkdirSync(join(alone, 'hooks'))
    copyFileSync(entry('./protect-files.mjs'), join(alone, 'hooks/protect-files.mjs'))
    const repo = makeRepo()
    const result = attempt(alone, process.execPath, [join(alone, 'hooks/protect-files.mjs')], {
      input: JSON.stringify(edit(repo, join(repo, 'docs/budgets.json'), { agent_id: 'a1' })),
    })
    expect(result.status).toBe(2)
  })
})

describe('before-stop', { timeout: 30_000 }, () => {
  it('lets the agent stop the second time without looking at anything', () => {
    const result = run('./before-stop.mjs', { stop_hook_active: true, cwd: '/no/such/folder' })
    expect(result.status).toBe(0)
  })

  it('checks nothing where the packages are not installed', () => {
    const repo = makeRepo()
    commit(repo, 'README.md', 'hello\n')
    write(repo, 'src/a.ts', 'export const a = 1\n')
    const result = run('./before-stop.mjs', { cwd: repo })
    expect(result.status).toBe(0)
    expect(result.output).toContain('no node_modules')
  })

  it('still checks an agent that committed its code before stopping', () => {
    const repo = makeRepo()
    commit(repo, 'docs/notes.md', '# notes\n')
    // Only a document so far: nothing to check, and that state is remembered.
    const first = run('./before-stop.mjs', { cwd: repo })
    expect(first.status).toBe(0)
    expect(first.output).not.toContain('no node_modules')
    // Code committed since then, with a clean working tree: the check is due.
    commit(repo, 'src/a.ts', 'export const a = 1\n')
    expect(git(repo, 'status', '--porcelain')).toBe('')
    expect(run('./before-stop.mjs', { cwd: repo }).output).toContain('no node_modules')
  })

  it('does not trap the agent when it cannot run', () => {
    expect(run('./before-stop.mjs', { cwd: makeFolder() }).status).not.toBe(2)
    expect(run('./before-stop.mjs', 'not json').status).not.toBe(2)
  })
})

describe('after-edit', { timeout: 30_000 }, () => {
  it('leaves a file alone that is not a format target, and never blocks on its own failure', () => {
    const repo = makeRepo()
    write(repo, 'docs/notes.md', '# notes\n')
    expect(run('./after-edit.mjs', edit(repo, join(repo, 'docs/notes.md'))).status).toBe(0)
    expect(run('./after-edit.mjs', 'not json').status).not.toBe(2)
  })
})
