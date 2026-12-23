// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { blockedPath, emailAllowed, formatFindings, parseTerms, scanLines, termsFile } from './scan.mjs'

const script = fileURLToPath(new URL('./scan.mjs', import.meta.url))
const noreply = '1+someone@users.noreply.github.com'
const zeros = '0'.repeat(40)

// A git hook exports GIT_DIR and friends; they must not leak into the temporary repositories.
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
}

const temporary = []
afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()

function guard(cwd, args, input = '') {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, env, input, encoding: 'utf8' })
  return { status: result.status, output: result.stdout + result.stderr }
}

function write(repo, path, text) {
  mkdirSync(dirname(join(repo, path)), { recursive: true })
  writeFileSync(join(repo, path), text)
}

function stage(repo, path, text) {
  write(repo, path, text)
  git(repo, 'add', '--force', path)
}

function commit(repo, path, text, message = 'add a file') {
  stage(repo, path, text)
  git(repo, 'commit', '-q', '-m', message)
  return git(repo, 'rev-parse', 'HEAD')
}

function makeRepo({ words = 'blockedword\n' } = {}) {
  const repo = mkdtempSync(join(tmpdir(), 'guard-'))
  temporary.push(repo)
  git(repo, 'init', '-q', '-b', 'main')
  git(repo, 'config', 'user.name', 'Someone')
  git(repo, 'config', 'user.email', noreply)
  if (words !== null) {
    write(repo, '.guard/blocked-terms.txt', words)
    appendFileSync(join(repo, '.git/info/exclude'), '.guard/\n')
  }
  return repo
}

const pushLine = (sha) => `refs/heads/main ${sha} refs/heads/main ${zeros}\n`

describe('checks', () => {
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

  it('hides a term that is part of the file name', () => {
    const found = scanLines([{ file: 'notes/BlockedWord.md', line: 1, text: 'blockedword' }], ['blockedword'])
    expect(formatFindings(found)).toBe('notes/***.md:1 rule term-1')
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
})

describe('command line', () => {
  it('needs the word list for staged, message and push, but not for tree', () => {
    const repo = makeRepo({ words: null })
    write(repo, 'message.txt', 'a message\n')
    for (const args of [['staged'], ['message', 'message.txt'], ['push', 'origin']]) {
      const result = guard(repo, args)
      expect(result.status).toBe(2)
      expect(result.output).toContain('word list is missing')
    }
    expect(guard(repo, ['tree']).status).toBe(0)
  })

  it('treats a word list with no terms as missing', () => {
    expect(guard(makeRepo({ words: '# nothing yet\n' }), ['staged']).status).toBe(2)
  })

  it('passes a clean commit', () => {
    const repo = makeRepo()
    stage(repo, 'a.md', 'all fine\n')
    expect(guard(repo, ['staged']).status).toBe(0)
  })

  it('refuses a staged line with a blocked word and never prints the word', () => {
    const repo = makeRepo()
    commit(repo, 'a b.md', 'one\ntwo\n')
    stage(repo, 'a b.md', 'one\ntwo\n++ BlockedWord\n')
    const result = guard(repo, ['staged'])
    expect(result.status).toBe(1)
    expect(result.output).toContain('a b.md:3 rule term-1')
    expect(result.output.toLowerCase()).not.toContain('blockedword')
  })

  it('allows a commit that removes a blocked word', () => {
    const repo = makeRepo()
    commit(repo, 'a.md', 'blockedword\nkept\n')
    stage(repo, 'a.md', 'kept\n')
    expect(guard(repo, ['staged']).status).toBe(0)
  })

  it('refuses a blocked word in a file name, a blocked path and a personal email', () => {
    const repo = makeRepo()
    stage(repo, 'blockedword.md', 'fine\n')
    stage(repo, '.env', 'fine\n')
    git(repo, 'config', 'user.email', 'someone@example.com')
    const result = guard(repo, ['staged'])
    expect(result.status).toBe(1)
    expect(result.output).toContain('***.md:0 rule term-1')
    expect(result.output).toContain('.env:0 rule env-file')
    expect(result.output).toContain('rule email')
    expect(result.output).not.toContain('blockedword')
    expect(result.output).not.toContain('example.com')
  })

  it('skips the content of binary files', () => {
    const repo = makeRepo()
    stage(repo, 'image.bin', '\0\nblockedword\n')
    expect(guard(repo, ['staged']).status).toBe(0)
  })

  it('uses the word list of the main checkout from inside a worktree', () => {
    const repo = makeRepo()
    commit(repo, 'a.md', 'fine\n')
    const worktree = join(repo, '.claude/worktrees/x')
    git(repo, 'worktree', 'add', '-q', '-b', 'side', worktree)
    stage(worktree, 'b.md', 'blockedword\n')
    const result = guard(worktree, ['staged'])
    expect(result.status).toBe(1)
    expect(result.output).toContain('b.md:1 rule term-1')
  })

  it('checks the commit message, but not the diff that commit -v appends', () => {
    const repo = makeRepo()
    write(repo, 'bad.txt', 'subject\n\nabout BlockedWord\n')
    const result = guard(repo, ['message', 'bad.txt'])
    expect(result.status).toBe(1)
    expect(result.output).toContain('commit message:3 rule term-1')
    expect(result.output.toLowerCase()).not.toContain('blockedword')

    write(repo, 'verbose.txt', 'subject\n# ------------------------ >8 ------------------------\n-blockedword\n')
    expect(guard(repo, ['message', 'verbose.txt']).status).toBe(0)
  })

  it('checks every tracked path in tree mode', () => {
    const repo = makeRepo({ words: null })
    stage(repo, 'docs/references/moodboard/reels/x.jpg', 'frame')
    const result = guard(repo, ['tree'])
    expect(result.status).toBe(1)
    expect(result.output).toContain('reels/x.jpg:0 rule frames')
  })
})

describe('push', () => {
  it('passes clean commits and ignores a branch deletion', () => {
    const repo = makeRepo()
    const sha = commit(repo, 'a.md', 'fine\n')
    expect(guard(repo, ['push', 'origin'], pushLine(sha)).status).toBe(0)
    expect(guard(repo, ['push', 'origin'], `(delete) ${zeros} refs/heads/old ${sha}\n`).status).toBe(0)
  })

  it('checks an earlier commit even when a later one removed the word', () => {
    const repo = makeRepo()
    commit(repo, 'a.md', 'blockedword\n', 'first about blockedword')
    const sha = commit(repo, 'a.md', 'clean\n', 'clean up')
    const result = guard(repo, ['push', 'origin'], pushLine(sha))
    expect(result.status).toBe(1)
    expect(result.output).toMatch(/commit \w+ a\.md:1 rule term-1/)
    expect(result.output).toMatch(/commit \w+ message:1 rule term-1/)
    expect(result.output).not.toContain('blockedword')
  })

  it('checks the author and committer email, and paths', () => {
    const repo = makeRepo()
    git(repo, 'config', 'user.email', 'someone@example.com')
    const sha = commit(repo, '.env', 'fine\n')
    const result = guard(repo, ['push', 'origin'], pushLine(sha))
    expect(result.status).toBe(1)
    expect(result.output).toContain('author email:0 rule email')
    expect(result.output).toContain('committer email:0 rule email')
    expect(result.output).toContain('.env:0 rule env-file')
  })

  it('leaves out commits the remote already has', () => {
    const repo = makeRepo()
    const old = commit(repo, 'a.md', 'blockedword\n')
    git(repo, 'update-ref', 'refs/remotes/origin/main', old)
    const sha = commit(repo, 'b.md', 'fine\n')
    expect(guard(repo, ['push', 'origin'], pushLine(sha)).status).toBe(0)
    expect(guard(repo, ['push', 'elsewhere'], pushLine(sha)).status).toBe(1)
  })

  it('checks the message of an annotated tag', () => {
    const repo = makeRepo()
    const sha = commit(repo, 'a.md', 'fine\n')
    git(repo, 'update-ref', 'refs/remotes/origin/main', sha)
    git(repo, 'tag', '-a', 'v1', '-m', 'about blockedword')
    const tag = git(repo, 'rev-parse', 'v1')
    const result = guard(repo, ['push', 'origin'], `refs/tags/v1 ${tag} refs/tags/v1 ${zeros}\n`)
    expect(result.status).toBe(1)
    expect(result.output).toContain('rule term-1')
    expect(result.output).not.toContain('blockedword')
  })
})
