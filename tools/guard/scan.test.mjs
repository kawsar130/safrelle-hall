// @vitest-environment node
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blockedPath, emailAllowed, formatFindings, parseTerms, scanLines, termsFile } from './scan.mjs'
import { commit, git, guard, makeRepo, stage, write, zeros } from './test-repo.mjs'

const pushLine = (sha, ref = 'refs/heads/main') => `${ref} ${sha} ${ref} ${zeros}\n`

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

  it('refuses a blocked word in a file with a NUL byte, in UTF-8 or UTF-16LE', () => {
    const repo = makeRepo()
    stage(repo, 'a.bin', '\0\nabout BlockedWord\n')
    stage(repo, 'b.bin', Buffer.from('about BlockedWord', 'utf16le'))
    stage(repo, 'c.bin', Buffer.concat([Buffer.from([0]), Buffer.from('blockedword', 'utf16le')]))
    const result = guard(repo, ['staged'])
    expect(result.status).toBe(1)
    for (const name of ['a.bin', 'b.bin', 'c.bin']) expect(result.output).toContain(`${name}:0 rule term-1`)
    expect(result.output.toLowerCase()).not.toContain('blockedword')
  })

  it('refuses a blocked word in a text file that attributes mark as binary', () => {
    const repo = makeRepo()
    stage(repo, '.gitattributes', '*.md binary\n')
    stage(repo, '1:notes.md', 'blockedword\n')
    const result = guard(repo, ['staged'])
    expect(result.status).toBe(1)
    expect(result.output).toContain('1:notes.md:0 rule term-1')
  })

  it('passes an ordinary binary file', () => {
    const repo = makeRepo()
    stage(repo, 'image.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0xff, 0xd8]))
    expect(guard(repo, ['staged']).status).toBe(0)
  })

  it('checks the author and committer names before a commit', () => {
    const repo = makeRepo()
    stage(repo, 'a.md', 'fine\n')
    for (const [variable, label] of [
      ['GIT_AUTHOR_NAME', 'author name'],
      ['GIT_COMMITTER_NAME', 'committer name'],
    ]) {
      const result = guard(repo, ['staged'], '', { [variable]: 'A BlockedWord Person' })
      expect(result.status).toBe(1)
      expect(result.output).toContain(`${label}:0 rule term-1`)
      expect(result.output.toLowerCase()).not.toContain('blockedword')
    }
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

  it('checks a binary file in an earlier commit', () => {
    const repo = makeRepo()
    commit(repo, 'a.bin', '\0blockedword')
    const sha = commit(repo, 'a.bin', '\0clean')
    const result = guard(repo, ['push', 'origin'], pushLine(sha))
    expect(result.status).toBe(1)
    expect(result.output).toMatch(/commit \w+ a\.bin:0 rule term-1/)
  })

  it('checks both ref names without printing them, but not those of a deletion', () => {
    const repo = makeRepo()
    const sha = commit(repo, 'a.md', 'fine\n')
    git(repo, 'update-ref', 'refs/remotes/origin/main', sha)
    for (const row of [
      `refs/heads/BlockedWord ${sha} refs/heads/fine ${zeros}\n`,
      `refs/heads/fine ${sha} refs/heads/blockedword ${zeros}\n`,
    ]) {
      const result = guard(repo, ['push', 'origin'], row)
      expect(result.status).toBe(1)
      expect(result.output).toContain('ref name:0 rule term-1')
      expect(result.output.toLowerCase()).not.toContain('blockedword')
    }
    const deletion = `(delete) ${zeros} refs/heads/blockedword ${sha}\n`
    expect(guard(repo, ['push', 'origin'], deletion).status).toBe(0)
  })

  it('checks the author and committer names of a commit, and the tagger name', () => {
    const repo = makeRepo()
    git(repo, 'config', 'user.name', 'A BlockedWord Person')
    commit(repo, 'a.md', 'fine\n')
    git(repo, 'tag', '-a', 'v1', '-m', 'fine')
    const result = guard(repo, ['push', 'origin'], pushLine(git(repo, 'rev-parse', 'v1'), 'refs/tags/v1'))
    expect(result.status).toBe(1)
    for (const label of ['author name', 'committer name', 'tagger name']) {
      expect(result.output).toContain(`${label}:0 rule term-1`)
    }
    expect(result.output.toLowerCase()).not.toContain('blockedword')
  })
})
