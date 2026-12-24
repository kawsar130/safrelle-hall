// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  PROTECTED,
  changedPaths,
  editDecision,
  editDecisionAll,
  formatTarget,
  parseWorktrees,
  projectNodeBin,
  stopDecision,
  toolEnv,
} from './lib.mjs'

const edit = (file_path, extra = {}) => ({ tool_name: 'Edit', tool_input: { file_path }, cwd: '/p', ...extra })
const subagent = (file_path, extra = {}) => edit(file_path, { agent_id: 'a1', ...extra })

describe('editDecision', () => {
  it('lets the lead edit a protected file and stops a subagent', () => {
    expect(editDecision(edit('/p/docs/products/catalog.json'), '/p').block).toBe(false)
    expect(editDecision(subagent('/p/docs/products/catalog.json'), '/p').block).toBe(true)
  })

  it('stops everyone from writing a frame or an environment file', () => {
    expect(editDecision(edit('/p/docs/references/moodboard/reels/new.jpg'), '/p').block).toBe(true)
    expect(editDecision(edit('/p/.env'), '/p').block).toBe(true)
    expect(editDecision(edit('/p/src/.env.local'), '/p').block).toBe(true)
  })

  it('keeps every source of truth and guard from a subagent', () => {
    expect(PROTECTED).toEqual([
      'docs/products/catalog.json',
      'docs/brand/',
      'docs/budgets.json',
      'docs/targets/',
      'e2e/baselines/',
      'LICENSE',
      'CLAUDE.md',
      '.mcp.json',
      '.claude/',
      '.github/',
      'tools/guard/',
      '.guard/',
      '.git/',
      '.prettierrc.json',
      '.prettierignore',
      '.oxlintrc.json',
    ])
    for (const entry of PROTECTED) {
      const path = entry.endsWith('/') ? `/p/${entry}file` : `/p/${entry}`
      expect(editDecision(subagent(path), '/p').block, entry).toBe(true)
    }
  })

  it('gives the path and the reason when it blocks', () => {
    expect(editDecision(subagent('/p/docs/budgets.json'), '/p').reason).toContain('docs/budgets.json')
    expect(editDecision(edit('/p/.env'), '/p').reason).toContain('env-file')
  })

  it('leaves ordinary files and paths outside the project alone', () => {
    expect(editDecision(subagent('/p/src/App.tsx'), '/p').block).toBe(false)
    expect(editDecision(subagent('/p/LICENSE.md'), '/p').block).toBe(false)
    expect(editDecision(subagent('/elsewhere/docs/budgets.json'), '/p').block).toBe(false)
    expect(editDecision(subagent('/elsewhere/.env'), '/p').block).toBe(false)
    expect(editDecision({ tool_name: 'Edit', tool_input: {}, cwd: '/p' }, '/p').block).toBe(false)
  })

  it('reads a relative path from the current folder', () => {
    expect(editDecision(subagent('budgets.json', { cwd: '/p/docs' }), '/p').block).toBe(true)
    expect(editDecision(subagent('../docs/budgets.json', { cwd: '/p/src' }), '/p').block).toBe(true)
  })

  it('is not fooled by letter case or by a worktree inside the project', () => {
    expect(editDecision(subagent('/p/Docs/Brand/brand-bible.md'), '/p').block).toBe(true)
    expect(editDecision(subagent('/p/.claude/worktrees/w1/docs/budgets.json'), '/p').block).toBe(true)
    expect(editDecision(edit('/p/.claude/worktrees/w1/docs/references/moodboard/reels/a.jpg'), '/p').block).toBe(true)
  })
})

describe('formatTarget', () => {
  const at = (file_path, extra) => formatTarget(edit(file_path, extra), '/p')

  it('formats source files and leaves docs and copied tooling alone', () => {
    expect(at('/p/src/App.tsx')).toBe('/p/src/App.tsx')
    expect(at('/p/docs/decisions.md')).toBeNull()
    expect(at('/p/scripts/checkpoint.ts')).toBeNull()
    expect(at('/elsewhere/x.ts')).toBeNull()
  })

  it('takes each formatted extension and no other', () => {
    for (const ext of ['ts', 'tsx', 'mjs', 'css', 'json', 'html', 'yml', 'yaml']) {
      expect(at(`/p/src/a.${ext}`)).toBe(`/p/src/a.${ext}`)
    }
    expect(at('/p/.github/workflows/ci.yml')).toBe('/p/.github/workflows/ci.yml')
    for (const ext of ['md', 'svg', 'png', 'sh']) expect(at(`/p/src/a.${ext}`)).toBeNull()
  })

  it('skips what the formatter ignores', () => {
    const ignored = [
      'docs/budgets.json',
      'lib/a.ts',
      'test/visual/a.ts',
      'e2e/baselines/a.json',
      'node_modules/x/a.ts',
      'dist/a.css',
      'test-results/a.json',
      'package-lock.json',
    ]
    for (const path of ignored) expect(at(`/p/${path}`), path).toBeNull()
    expect(at('/p/src/lib/a.ts')).toBe('/p/src/lib/a.ts')
  })

  it('returns the full path of a relative one', () => {
    expect(at('App.tsx', { cwd: '/p/src' })).toBe('/p/src/App.tsx')
  })
})

describe('stopDecision', () => {
  it('does not run the checks twice in a row, or when no code changed', () => {
    expect(stopDecision({ stop_hook_active: true }, ['src/a.ts'])).toBe('skip')
    expect(stopDecision({}, ['docs/decisions.md'])).toBe('skip')
    expect(stopDecision({}, ['src/a.ts'])).toBe('run')
  })

  it('runs for each code folder', () => {
    for (const file of ['e2e/a.ts', 'tools/a.mjs', '.claude/hooks/lib.mjs']) {
      expect(stopDecision({}, [file]), file).toBe('run')
    }
    expect(stopDecision({}, [])).toBe('skip')
  })
})

describe('changedPaths', () => {
  it('reads the porcelain output, with both names of a rename', () => {
    const output = ' M src/a b.ts\0?? tools/new.mjs\0R  docs/new.md\0src/old.ts\0D  e2e/gone.ts\0'
    expect(changedPaths(output)).toEqual(['src/a b.ts', 'tools/new.mjs', 'docs/new.md', 'src/old.ts', 'e2e/gone.ts'])
    expect(changedPaths('')).toEqual([])
  })
})

describe('projectNodeBin', () => {
  const installed = ['v22.13.0', 'v24.2.0', 'v24.18.0', 'v26.1.0']

  it('picks the newest Node 24 when the hook runs on an older Node', () => {
    expect(projectNodeBin('v22.13.0', installed, '/n')).toBe('/n/versions/node/v24.18.0/bin')
  })

  it('changes nothing on Node 24 or newer, or when there is no Node 24', () => {
    expect(projectNodeBin('v24.2.0', installed, '/n')).toBeNull()
    expect(projectNodeBin('v26.1.0', installed, '/n')).toBeNull()
    expect(projectNodeBin('v22.13.0', ['v22.13.0'], '/n')).toBeNull()
  })
})

describe('the guards of the guards', () => {
  it('keeps local settings, agents, the word list and git internals from a subagent', () => {
    for (const path of [
      '/p/.claude/settings.local.json',
      '/p/.claude/agents/implementer.md',
      '/p/.guard/blocked-terms.txt',
      '/p/.git/hooks/pre-commit',
      '/p/.git/guard/scan.mjs',
    ]) {
      expect(editDecision(subagent(path), '/p').block, path).toBe(true)
      expect(editDecision(edit(path), '/p').block, path).toBe(false)
    }
  })
})

describe('the rulebook', () => {
  it('keeps the rules, skills, commands and tool servers that the next session loads from a subagent', () => {
    for (const path of [
      '/p/CLAUDE.md',
      '/p/.mcp.json',
      '/p/.claude/skills/x/SKILL.md',
      '/p/.claude/rules/x.md',
      '/p/.claude/commands/x.md',
      '/p/.claude/launch.json',
    ]) {
      expect(editDecision(subagent(path), '/p').block, path).toBe(true)
      expect(editDecision(edit(path), '/p').block, path).toBe(false)
    }
  })

  it('keeps instruction files from a subagent wherever they are in the tree', () => {
    for (const path of [
      '/p/CLAUDE.local.md',
      '/p/src/CLAUDE.md',
      '/p/docs/deep/claude.md',
      '/p/src/.claude/skills/x/SKILL.md',
      '/p/e2e/.CLAUDE/rules/x.md',
      '/p/.claude/worktrees/w/src/CLAUDE.md',
      '/p/.claude/worktrees/w/src/.claude/commands/x.md',
      '/p/src/.mcp.json',
      '/p/docs/deep/.MCP.json',
      '/p/.claude/worktrees/w/tools/.mcp.json',
    ]) {
      expect(editDecision(subagent(path), '/p').block, path).toBe(true)
      expect(editDecision(edit(path), '/p').block, path).toBe(false)
    }
    // names that only look alike stay open
    for (const path of [
      '/p/docs/my-claude.md',
      '/p/src/claude.md.ts',
      '/p/src/claude/a.ts',
      '/p/docs/CLAUDE.md.bak',
      '/p/src/mcp.json',
      '/p/src/.mcp.json.bak',
    ]) {
      expect(editDecision(subagent(path), '/p').block, path).toBe(false)
    }
  })

  it('does not take a folder named .claude for a worktree', () => {
    for (const path of ['/p/.claude/worktrees/.claude/rules/x.md', '/p/.claude/worktrees/.CLAUDE/skills/x/SKILL.md']) {
      expect(editDecision(subagent(path), '/p').block, path).toBe(true)
    }
    expect(editDecision(subagent('/p/.claude/worktrees/.claude-old/src/a.ts'), '/p').block).toBe(false)
  })

  it('leaves the files of a worktree inside .claude open, apart from its own protected ones', () => {
    expect(editDecision(subagent('/p/.claude/worktrees/w/src/a.ts'), '/p').block).toBe(false)
    expect(editDecision(subagent('/p/.claude/worktrees/w/docs/notes.md'), '/p').block).toBe(false)
    expect(editDecision(subagent('/p/.claude/worktrees/w/CLAUDE.md'), '/p').block).toBe(true)
    expect(editDecision(subagent('/p/.claude/worktrees/w/.claude/settings.json'), '/p').block).toBe(true)
  })
})

describe('editDecisionAll', () => {
  const worktree = '/p/.claude/worktrees/w'

  it('stops a subagent in a worktree from writing the main checkout', () => {
    const input = subagent('/p/docs/budgets.json', { cwd: worktree })
    // Seen from the worktree alone, the file is outside the project.
    expect(editDecision(input, worktree).block).toBe(false)
    expect(editDecisionAll(input, [worktree, '/p']).block).toBe(true)
    expect(editDecisionAll(subagent('/p/.claude/hooks/lib.mjs', { cwd: worktree }), [worktree, '/p']).block).toBe(true)
  })

  it('stops everyone in a worktree from writing an environment file in the main checkout', () => {
    expect(editDecisionAll(edit('/p/.env', { cwd: worktree }), [worktree, '/p']).block).toBe(true)
  })

  it('stops a subagent in another checkout outside the project', () => {
    expect(editDecisionAll(subagent('/p/LICENSE', { cwd: '/elsewhere/w' }), ['/elsewhere/w', '/p']).block).toBe(true)
  })

  it('allows ordinary files, and allows everything when there is no checkout to protect', () => {
    expect(editDecisionAll(subagent('/p/src/App.tsx', { cwd: worktree }), [worktree, '/p']).block).toBe(false)
    expect(editDecisionAll(subagent('/tmp/notes.md', { cwd: '/tmp' }), []).block).toBe(false)
  })
})

describe('parseWorktrees', () => {
  it('reads every checkout from the porcelain list', () => {
    const list =
      'worktree /p\nHEAD abc\nbranch refs/heads/main\n\nworktree /p/.claude/worktrees/w\nHEAD def\ndetached\n\n'
    expect(parseWorktrees(list)).toEqual(['/p', '/p/.claude/worktrees/w'])
    expect(parseWorktrees('')).toEqual([])
  })
})

describe('on a real disk', () => {
  it('sees through a symlink into a protected folder', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'hooks-')))
    try {
      mkdirSync(join(root, 'docs/brand'), { recursive: true })
      mkdirSync(join(root, 'src'))
      writeFileSync(join(root, 'docs/brand/logo.svg'), '<svg/>')
      symlinkSync(join(root, 'docs/brand'), join(root, 'src/link'))
      symlinkSync(join(root, 'docs/brand/logo.svg'), join(root, 'src/logo.svg'))
      const at = (path) => editDecision({ ...subagent(join(root, path)), cwd: root }, root).block
      expect(at('src/link/new.md')).toBe(true)
      expect(at('src/logo.svg')).toBe(true)
      expect(at('src/plain.ts')).toBe(false)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})

describe('toolEnv', () => {
  it('passes the tools what they need and no secrets', () => {
    const env = toolEnv({
      PATH: '/bin',
      HOME: '/h',
      TMPDIR: '/t',
      GITHUB_TOKEN: 'x',
      ANTHROPIC_API_KEY: 'y',
      AWS_SECRET: 'z',
    })
    expect(env.HOME).toBe('/h')
    expect(env.TMPDIR).toBe('/t')
    expect(env.PATH).toContain('/bin')
    expect(env.NO_COLOR).toBe('1')
    expect(Object.keys(env).filter((key) => /TOKEN|KEY|SECRET/.test(key))).toEqual([])
  })
})
