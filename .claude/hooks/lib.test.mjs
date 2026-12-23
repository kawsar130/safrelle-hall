// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { PROTECTED, changedPaths, editDecision, formatTarget, projectNodeBin, stopDecision } from './lib.mjs'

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
      '.github/',
      '.claude/settings.json',
      '.claude/hooks/',
      'tools/guard/',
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
    for (const ext of ['ts', 'tsx', 'mjs', 'css', 'json', 'html']) expect(at(`/p/src/a.${ext}`)).toBe(`/p/src/a.${ext}`)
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
