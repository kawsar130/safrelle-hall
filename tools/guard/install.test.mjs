// @vitest-environment node
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { attempt, commit, git, install, makeFolder, makeRepo, stage, write } from './test-repo.mjs'

const hooks = ['pre-commit', 'commit-msg', 'pre-push']
const hookPath = (repo, name) => join(repo, '.git/hooks', name)

/** A repository with the guard installed and a local bare remote. */
function makeGuarded() {
  const repo = makeRepo()
  const remote = makeFolder()
  git(remote, 'init', '-q', '--bare')
  git(repo, 'remote', 'add', 'origin', remote)
  commit(repo, 'a.md', 'fine\n')
  expect(install(repo)).toEqual({ status: 0, output: expect.any(String) })
  return { repo, remote }
}

const tryCommit = (cwd, message = 'a change') => attempt(cwd, 'git', ['commit', '-q', '-m', message])

function expectRefused(result, rule) {
  expect(result.status).not.toBe(0)
  expect(result.output).toContain(rule)
  expect(result.output.toLowerCase()).not.toContain('blockedword')
}

describe('installed hooks', { timeout: 30_000 }, () => {
  it('writes three executable hooks and a copy of the guard into the git folder', () => {
    const { repo } = makeGuarded()
    for (const name of hooks) {
      expect(readFileSync(hookPath(repo, name), 'utf8')).toContain('# safrelle-guard')
      expect(statSync(hookPath(repo, name)).mode & 0o111).toBe(0o111)
    }
    expect(existsSync(join(repo, '.git/guard/scan.mjs'))).toBe(true)
    expect(install(repo).status).toBe(0)
  })

  it('refuses a commit with a blocked word in a file or in the message', () => {
    const { repo } = makeGuarded()
    stage(repo, 'b.md', 'blockedword\n')
    expectRefused(tryCommit(repo), 'b.md:1 rule term-1')
    stage(repo, 'b.md', 'fine\n')
    expectRefused(tryCommit(repo, 'about blockedword'), 'commit message:1 rule term-1')
    expect(tryCommit(repo).status).toBe(0)
  })

  it('refuses a push of a commit with a blocked word', () => {
    const { repo, remote } = makeGuarded()
    stage(repo, 'b.md', 'blockedword\n')
    git(repo, 'commit', '-q', '--no-verify', '-m', 'made without the guard') // only in this throwaway repository
    expectRefused(attempt(repo, 'git', ['push', 'origin', 'main']), 'b.md:1 rule term-1')
    expect(git(remote, 'for-each-ref')).toBe('')
  })

  it('still refuses on a branch that has no tools folder', () => {
    const { repo } = makeGuarded()
    git(repo, 'branch', 'bare-branch')
    commit(repo, 'tools/guard/scan.mjs', '// another copy\n')
    git(repo, 'switch', '-q', 'bare-branch')
    expect(existsSync(join(repo, 'tools'))).toBe(false)
    stage(repo, 'b.md', 'blockedword\n')
    expectRefused(tryCommit(repo), 'b.md:1 rule term-1')
  })

  it('warns, without failing, when the branch has another copy of the guard', () => {
    const { repo } = makeGuarded()
    stage(repo, 'tools/guard/scan.mjs', 'process.exit(0)\n')
    const result = tryCommit(repo)
    expect(result.status).toBe(0)
    expect(result.output).toContain('differs from the copy on this branch')
    stage(repo, 'b.md', 'blockedword\n')
    expectRefused(tryCommit(repo), 'b.md:1 rule term-1')
  })

  it('refuses a commit in a linked worktree', () => {
    const { repo } = makeGuarded()
    const worktree = join(makeFolder(), 'x')
    git(repo, 'worktree', 'add', '-q', '-b', 'side', worktree)
    stage(worktree, 'b.md', 'blockedword\n')
    expectRefused(tryCommit(worktree), 'b.md:1 rule term-1')
  })

  it('refuses a commit when the installed guard is gone', () => {
    const { repo } = makeGuarded()
    rmSync(join(repo, '.git/guard/scan.mjs'))
    stage(repo, 'b.md', 'fine\n')
    expectRefused(tryCommit(repo), 'guard missing: run npm run guard:install')
  })
})

describe('install', { timeout: 30_000 }, () => {
  it('changes nothing when a hook it did not write is there', () => {
    const repo = makeRepo()
    write(repo, '.git/hooks/pre-push', '#!/bin/sh\necho mine\n')
    git(repo, 'config', 'core.hooksPath', 'tools/git-hooks')
    const result = install(repo)
    expect(result.status).toBe(1)
    expect(result.output).toContain('pre-push')
    expect(readFileSync(hookPath(repo, 'pre-push'), 'utf8')).toBe('#!/bin/sh\necho mine\n')
    expect(existsSync(hookPath(repo, 'pre-commit'))).toBe(false)
    expect(existsSync(join(repo, '.git/guard'))).toBe(false)
    expect(git(repo, 'config', '--get', 'core.hooksPath')).toBe('tools/git-hooks')
  })

  it('unsets the old hooks path, and stops at any other one', () => {
    const repo = makeRepo()
    git(repo, 'config', 'core.hooksPath', 'tools/git-hooks')
    expect(install(repo).status).toBe(0)
    expect(attempt(repo, 'git', ['config', '--get', 'core.hooksPath']).output).toBe('')

    const other = makeRepo()
    git(other, 'config', 'core.hooksPath', 'elsewhere')
    const result = install(other)
    expect(result.status).toBe(1)
    expect(result.output).toContain('core.hooksPath')
    expect(existsSync(hookPath(other, 'pre-commit'))).toBe(false)
    expect(git(other, 'config', '--get', 'core.hooksPath')).toBe('elsewhere')
  })
})
