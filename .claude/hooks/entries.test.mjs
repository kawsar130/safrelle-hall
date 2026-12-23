// @vitest-environment node
// The three entry scripts, run as Claude Code runs them: JSON on stdin, the answer in the exit code.
import { appendFileSync, chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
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

  it('protects the folder the session started in even when git knows nothing about it', () => {
    const project = makeFolder()
    const input = edit(makeFolder(), join(project, 'docs/budgets.json'), { agent_id: 'a1' })
    expect(run('./protect-files.mjs', input, { extraEnv: { CLAUDE_PROJECT_DIR: project } }).status).toBe(2)
  })

  it('blocks when git fails for a reason it does not understand', () => {
    const repo = makeRepo()
    const bin = makeFolder()
    write(bin, 'git', '#!/bin/sh\necho "fatal: detected dubious ownership in repository" >&2\nexit 128\n')
    chmodSync(join(bin, 'git'), 0o755)
    const input = edit(repo, join(repo, 'src/a.ts'), { agent_id: 'a1' })
    const result = run('./protect-files.mjs', input, { extraEnv: { PATH: `${bin}:${process.env.PATH}` } })
    expect(result.status).toBe(2)
  })

  it('protects the .git file of a linked worktree as well as the .git folder', () => {
    const repo = makeRepo()
    commit(repo, 'README.md', 'hello\n')
    const worktree = join(repo, '.claude/worktrees/w')
    git(repo, 'worktree', 'add', '-q', worktree, '-b', 'w')
    expect(run('./protect-files.mjs', edit(worktree, join(worktree, '.git'), { agent_id: 'a1' })).status).toBe(2)
    expect(run('./protect-files.mjs', edit(worktree, join(worktree, '.gitignore'), { agent_id: 'a1' })).status).toBe(0)
    expect(
      run('./protect-files.mjs', edit(worktree, join(worktree, '.github-notes.md'), { agent_id: 'a1' })).status,
    ).toBe(0)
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
    const result = run('./before-stop.mjs', { cwd: repo }, { extraEnv: { CLAUDE_PROJECT_DIR: repo } })
    expect(result.status).toBe(0)
    expect(result.output).toContain('no node_modules')
  })

  it('never runs the tools of another repository', () => {
    const project = makeRepo()
    const other = makeRepo()
    commit(other, 'README.md', 'hello\n')
    write(other, 'node_modules/.bin/tsc', '#!/bin/sh\ntouch "$(dirname "$0")/ran"\n')
    chmodSync(join(other, 'node_modules/.bin/tsc'), 0o755)
    write(other, 'src/a.ts', 'export const a = 1\n')
    for (const projectDir of [project, '']) {
      const result = run('./before-stop.mjs', { cwd: other }, { extraEnv: { CLAUDE_PROJECT_DIR: projectDir } })
      expect(result.status).toBe(0)
    }
    expect(existsSync(join(other, 'node_modules/.bin/ran'))).toBe(false)
  })

  // Stand-ins for the checkout's own tools: each run adds a line to a log, and tsc can be told to fail.
  const withFakeTools = () => {
    const repo = makeRepo()
    const bin = 'node_modules/.bin'
    write(repo, `${bin}/tsc`, '#!/bin/sh\necho tsc >> "$(dirname "$0")/log"\n[ ! -e "$(dirname "$0")/fail" ]\n')
    write(repo, `${bin}/vitest`, '#!/bin/sh\necho vitest >> "$(dirname "$0")/log"\n')
    for (const tool of ['tsc', 'vitest']) chmodSync(join(repo, bin, tool), 0o755)
    appendFileSync(join(repo, '.git/info/exclude'), 'node_modules/\n')
    const runs = () => (existsSync(join(repo, bin, 'log')) ? readFileSync(join(repo, bin, 'log'), 'utf8') : '')
    const stop = (extra = {}) =>
      run('./before-stop.mjs', { cwd: repo, ...extra }, { extraEnv: { CLAUDE_PROJECT_DIR: repo } })
    return { repo, runs, stop, bin: join(repo, bin) }
  }

  it('checks once, then stays quiet until something changes', () => {
    const { repo, runs, stop } = withFakeTools()
    commit(repo, 'src/a.ts', 'export const a = 1\n')
    expect(stop().status).toBe(0)
    expect(runs()).toBe('tsc\nvitest\n')
    expect(stop().status).toBe(0)
    expect(runs()).toBe('tsc\nvitest\n')
  })

  it('keeps the agent working when a check fails, and only once', () => {
    const { repo, runs, stop, bin } = withFakeTools()
    commit(repo, 'src/a.ts', 'export const a = 1\n')
    write(repo, 'node_modules/.bin/fail', '')
    const failed = stop()
    expect(failed.status).toBe(2)
    expect(failed.output).toContain('tsc -b failed')
    expect(stop({ stop_hook_active: true }).status).toBe(0)
    // A failure is not remembered as a pass: the next stop checks again.
    rmSync(join(bin, 'fail'))
    expect(stop().status).toBe(0)
    // one failed run of tsc, nothing on the second stop, then a full passing run
    expect(runs()).toBe('tsc\ntsc\nvitest\n')
  })

  it('still checks an agent that committed its code before stopping', () => {
    const { repo, runs, stop } = withFakeTools()
    commit(repo, 'docs/notes.md', '# notes\n')
    // No earlier pass to compare with: the check is due, whatever the last commit holds.
    stop()
    expect(runs()).toBe('tsc\nvitest\n')
    // A document only, committed: nothing to check, and that is remembered.
    commit(repo, 'docs/more.md', '# more\n')
    stop()
    expect(runs()).toBe('tsc\nvitest\n')
    // Code committed and then a document on top, with a clean working tree: the check is due.
    commit(repo, 'src/a.ts', 'export const a = 1\n')
    commit(repo, 'docs/last.md', '# last\n')
    expect(git(repo, 'status', '--porcelain')).toBe('')
    stop()
    expect(runs()).toBe('tsc\nvitest\ntsc\nvitest\n')
  })

  it('counts code that a commit moved away or that a merge brought in', () => {
    const { repo, runs, stop } = withFakeTools()
    commit(repo, 'src/a.ts', 'export const a = 1\n')
    stop()
    mkdirSync(join(repo, 'docs'))
    git(repo, 'mv', 'src/a.ts', 'docs/a.ts')
    git(repo, 'commit', '-q', '-m', 'move it')
    stop()
    expect(runs()).toBe('tsc\nvitest\ntsc\nvitest\n')
    git(repo, 'switch', '-q', '-c', 'side')
    commit(repo, 'src/b.ts', 'export const b = 1\n')
    git(repo, 'switch', '-q', 'main')
    commit(repo, 'docs/c.md', '# c\n')
    stop()
    git(repo, 'merge', '-q', '--no-edit', 'side')
    stop()
    expect(runs()).toBe('tsc\nvitest\n'.repeat(3))
  })

  it('checks the first commit of a repository that had none', () => {
    const { repo, runs, stop } = withFakeTools()
    write(repo, 'docs/notes.md', '# notes\n')
    stop()
    commit(repo, 'src/a.ts', 'export const a = 1\n')
    stop()
    expect(runs()).toContain('vitest')
  })

  it('does not trap the agent when it cannot run', () => {
    expect(run('./before-stop.mjs', { cwd: makeFolder() }).status).not.toBe(2)
    expect(run('./before-stop.mjs', 'not json').status).not.toBe(2)
  })
})

describe('after-edit', { timeout: 30_000 }, () => {
  // A stand-in for a checkout's own formatter: it leaves a mark when it is run.
  const withFakeFormatter = () => {
    const repo = makeRepo()
    write(
      repo,
      'node_modules/.bin/prettier',
      '#!/bin/sh\ntouch "$(dirname "$0")/ran"\necho "$@" > "$(dirname "$0")/args"\n',
    )
    chmodSync(join(repo, 'node_modules/.bin/prettier'), 0o755)
    write(repo, 'src/a.css', 'a{}\n')
    return repo
  }

  it('gives the formatter the project settings, so that it loads none it finds beside the file', () => {
    const repo = withFakeFormatter()
    write(repo, '.prettierrc.json', '{}\n')
    write(repo, '.prettierignore', 'dist\n')
    // what an agent could leave beside the file: a settings file that is a program
    write(repo, 'src/.prettierrc.mjs', 'export default {}\n')
    run('./after-edit.mjs', edit(repo, join(repo, 'src/a.css')), { extraEnv: { CLAUDE_PROJECT_DIR: repo } })
    const args = readFileSync(join(repo, 'node_modules/.bin/args'), 'utf8')
    const root = git(repo, 'rev-parse', '--show-toplevel')
    expect(args).toContain(`--config ${join(root, '.prettierrc.json')}`)
    expect(args).toContain(`--ignore-path ${join(root, '.prettierignore')}`)
    expect(args).toContain('--no-editorconfig')
  })

  it('lints with the project settings, and not at all when the project has none', () => {
    const fakeLinter = (repo) => {
      write(repo, 'node_modules/.bin/oxlint', '#!/bin/sh\necho "$@" > "$(dirname "$0")/lint-args"\n')
      chmodSync(join(repo, 'node_modules/.bin/oxlint'), 0o755)
      write(repo, 'src/a.ts', 'export const a = 1\n')
      return run('./after-edit.mjs', edit(repo, join(repo, 'src/a.ts')), { extraEnv: { CLAUDE_PROJECT_DIR: repo } })
    }
    const withSettings = withFakeFormatter()
    write(withSettings, '.oxlintrc.json', '{}\n')
    expect(fakeLinter(withSettings).status).toBe(0)
    const root = git(withSettings, 'rev-parse', '--show-toplevel')
    expect(readFileSync(join(withSettings, 'node_modules/.bin/lint-args'), 'utf8')).toContain(
      `-c ${join(root, '.oxlintrc.json')}`,
    )
    // Without its settings file the linter would go looking for one, so it is not run.
    const without = withFakeFormatter()
    expect(fakeLinter(without).status).toBe(0)
    expect(existsSync(join(without, 'node_modules/.bin/lint-args'))).toBe(false)
  })

  it('tells the formatter to load no settings at all when the project has none', () => {
    const repo = withFakeFormatter()
    run('./after-edit.mjs', edit(repo, join(repo, 'src/a.css')), { extraEnv: { CLAUDE_PROJECT_DIR: repo } })
    expect(readFileSync(join(repo, 'node_modules/.bin/args'), 'utf8')).toContain('--no-config')
  })

  it('runs the tools of the project the session belongs to', () => {
    const repo = withFakeFormatter()
    const result = run('./after-edit.mjs', edit(repo, join(repo, 'src/a.css')), {
      extraEnv: { CLAUDE_PROJECT_DIR: repo },
    })
    expect(result.status).toBe(0)
    expect(existsSync(join(repo, 'node_modules/.bin/ran'))).toBe(true)
  })

  it('tells the agent when the formatter fails', () => {
    const repo = makeRepo()
    write(repo, 'node_modules/.bin/prettier', '#!/bin/sh\necho "bad syntax" >&2\nexit 2\n')
    chmodSync(join(repo, 'node_modules/.bin/prettier'), 0o755)
    write(repo, 'src/a.css', 'a{\n')
    const result = run('./after-edit.mjs', edit(repo, join(repo, 'src/a.css')), {
      extraEnv: { CLAUDE_PROJECT_DIR: repo },
    })
    expect(result.status).toBe(2)
    expect(result.output).toContain('prettier failed')
  })

  it('never runs the tools of another repository', () => {
    const project = makeRepo()
    const other = withFakeFormatter()
    for (const projectDir of [project, '']) {
      const result = run('./after-edit.mjs', edit(other, join(other, 'src/a.css')), {
        extraEnv: { CLAUDE_PROJECT_DIR: projectDir },
      })
      expect(result.status).toBe(0)
    }
    expect(existsSync(join(other, 'node_modules/.bin/ran'))).toBe(false)
  })

  it('leaves a file alone that is not a format target, and never blocks on its own failure', () => {
    const repo = makeRepo()
    write(repo, 'docs/notes.md', '# notes\n')
    expect(run('./after-edit.mjs', edit(repo, join(repo, 'docs/notes.md'))).status).toBe(0)
    expect(run('./after-edit.mjs', 'not json').status).not.toBe(2)
  })
})
