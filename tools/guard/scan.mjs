// The guard: stops private material from reaching the public repository.
// Its output is copied into logs and pull requests, so it never prints what it matched.
import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * @typedef {{ file: string, line: number, rule: string }} Finding
 * `line` is 0 when the finding is about a path or an email address, not a line.
 */

const usage = 'usage: scan.mjs staged | message <file> | push <remote> | tree'
const framesFolder = 'docs/references/moodboard/reels/'
const scissors = '# ------------------------ >8 ------------------------'

/** One term per line. Blank lines and lines starting with # are ignored. */
export function parseTerms(text) {
  return text
    .split('\n')
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line && !line.startsWith('#'))
}

/** The word list lives in the main checkout, whose .git folder all worktrees share. */
export function termsFile(gitCommonDir) {
  return join(dirname(resolve(gitCommonDir)), '.guard', 'blocked-terms.txt')
}

// A file name can itself contain a term, and file names are printed.
function mask(label, terms) {
  return [...terms]
    .sort((a, b) => b.length - a.length)
    .reduce((out, term) => out.replace(new RegExp(escapeRegExp(term), 'gi'), '***'), label)
}

function escapeRegExp(text) {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')
}

/**
 * @param {{ file: string, line: number, text: string }[]} lines
 * @param {string[]} terms lower-case, as parseTerms returns them
 * @returns {Finding[]}
 */
export function scanLines(lines, terms) {
  return lines.flatMap(({ file, line, text }) => {
    const lower = text.toLowerCase()
    return terms.flatMap((term, index) =>
      lower.includes(term) ? [{ file: mask(file, terms), line, rule: `term-${index + 1}` }] : [],
    )
  })
}

/** The rule a path breaks, or null. Case is ignored because the Mac file system ignores it. */
export function blockedPath(path) {
  const lower = path.toLowerCase()
  if (lower.startsWith(framesFolder)) return 'frames'
  const name = basename(lower)
  if ((name === '.env' || name.startsWith('.env.')) && name !== '.env.example') return 'env-file'
  return null
}

export function emailAllowed(email) {
  return email.toLowerCase().endsWith('@users.noreply.github.com')
}

/** @param {Finding[]} findings */
export function formatFindings(findings) {
  return findings.map(({ file, line, rule }) => `${file}:${line} rule ${rule}`).join('\n')
}

function gitBytes(...args) {
  return execFileSync('git', args, { maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'pipe'] })
}

const git = (...args) => gitBytes(...args).toString('utf8')

const list = (output) => output.split('\0').filter(Boolean)

/** Findings for a path itself: a forbidden location, or a term in the name. */
function scanPath(path, terms, prefix = '') {
  const rule = blockedPath(path)
  return [
    ...(rule ? [{ file: prefix + mask(path, terms), line: 0, rule }] : []),
    ...scanLines([{ file: prefix + path, line: 0, text: path }], terms),
  ]
}

/** Searches raw content as UTF-8 and as UTF-16LE, for what a line scan cannot read. */
function scanBytes(content, file, terms) {
  // UTF-16 text can start at an odd byte, so both alignments are read.
  const readings = [content.toString('utf8'), content.toString('utf16le'), content.subarray(1).toString('utf16le')]
  const text = readings.join('\n').toLowerCase()
  return terms.flatMap((term, index) =>
    text.includes(term) ? [{ file: mask(file, terms), line: 0, rule: `term-${index + 1}` }] : [],
  )
}

/** The lines a diff adds to one file. */
function addedLines(range, path, file) {
  const patch = git(
    'diff',
    ...range,
    '-U0',
    '--no-color',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '--',
    `:(literal)${path}`,
  )
  const added = []
  let line = 0
  let inHunk = false
  for (const row of patch.split('\n')) {
    const hunk = /^@@ -\S+ \+(\d+)/.exec(row)
    if (hunk) {
      line = Number(hunk[1])
      inHunk = true
    } else if (row.startsWith('diff --git ')) {
      inHunk = false
    } else if (inHunk && row.startsWith('+')) {
      added.push({ file, line: line++, text: row.slice(1) })
    }
  }
  return added
}

/** The new blob of every added or changed file. A submodule entry has none. */
function newBlobs(range) {
  const fields = list(git('diff', ...range, '--raw', '-z', '--no-abbrev', '--no-renames', '--diff-filter=d'))
  const blobs = new Map()
  for (let i = 0; i < fields.length; i += 2) {
    const [, mode, , sha] = fields[i].split(' ')
    if (mode !== '160000') blobs.set(fields[i + 1], sha)
  }
  return blobs
}

/**
 * Git's choice between text and binary must not decide what gets read: a binary file has no lines, and
 * a text file can hold UTF-16. So content that git calls binary, or that has a NUL byte, is searched as bytes.
 */
function scanContent(range, path, file, { binary, blob }, terms) {
  const found = binary ? [] : scanLines(addedLines(range, path, file), terms)
  if (!blob) return found
  const content = gitBytes('cat-file', 'blob', blob)
  if (!binary && !content.includes(0)) return found
  const rules = new Set(found.map(({ rule }) => rule))
  return [...found, ...scanBytes(content, file, terms).filter(({ rule }) => !rules.has(rule))]
}

/** Paths and content of everything a diff adds or changes. */
function scanDiff(range, terms, prefix = '') {
  const blobs = newBlobs(range)
  const stats = list(
    git('diff', ...range, '--numstat', '-z', '--no-ext-diff', '--no-textconv', '--no-renames', '--diff-filter=d'),
  )
  return stats.flatMap((stat) => {
    const [added, , ...rest] = stat.split('\t')
    const path = rest.join('\t')
    const kind = { binary: added === '-', blob: blobs.get(path) }
    return [...scanPath(path, terms, prefix), ...scanContent(range, path, prefix + path, kind, terms)]
  })
}

function scanText(label, text, terms) {
  return scanLines(
    text.split('\n').map((line, index) => ({ file: label, line: index + 1, text: line })),
    terms,
  )
}

function scanEmail(label, email, terms) {
  const personal = emailAllowed(email) ? [] : [{ file: label, line: 0, rule: 'email' }]
  return [...personal, ...scanName(label, email, terms)]
}

// For names and addresses: a fixed label, so that what matched is never part of the output.
function scanName(label, name, terms) {
  return scanLines([{ file: label, line: 0, text: name }], terms)
}

/** Splits `Name <email> time zone`, the form of git's identity lines. */
function parseIdent(ident) {
  const open = ident.lastIndexOf('<')
  return { name: ident.slice(0, open).trim(), email: ident.slice(open + 1, ident.lastIndexOf('>')) }
}

function scanStaged(terms) {
  const author = parseIdent(git('var', 'GIT_AUTHOR_IDENT'))
  const committer = parseIdent(git('var', 'GIT_COMMITTER_IDENT'))
  return [
    ...scanEmail('author email', author.email, terms),
    ...scanEmail('committer email', committer.email, terms),
    ...scanName('author name', author.name, terms),
    ...scanName('committer name', committer.name, terms),
    ...scanDiff(['--cached'], terms),
  ]
}

function scanMessage(path, terms) {
  // `git commit -v` appends the diff below the scissors line; it is not part of the message.
  const [message] = readFileSync(path, 'utf8').split(scissors)
  return scanText('commit message', message, terms)
}

function scanCommit(sha, emptyTree, terms) {
  const format = '--format=%an%x00%ae%x00%cn%x00%ce%x00%B'
  const [authorName, authorEmail, committerName, committerEmail, message] = git('log', '-1', format, sha).split('\0')
  const [, parent = emptyTree] = git('rev-list', '--parents', '-n', '1', sha).trim().split(' ')
  const prefix = `commit ${sha.slice(0, 7)} `
  return [
    ...scanName(`${prefix}author name`, authorName, terms),
    ...scanEmail(`${prefix}author email`, authorEmail, terms),
    ...scanName(`${prefix}committer name`, committerName, terms),
    ...scanEmail(`${prefix}committer email`, committerEmail, terms),
    ...scanText(`${prefix}message`, message, terms),
    ...scanDiff([parent, sha], terms, prefix),
  ]
}

/** An annotated tag carries its own message and email, outside any commit. */
function scanTag(sha, terms) {
  const tag = git('cat-file', 'tag', sha)
  const label = `tag ${sha.slice(0, 7)}`
  const tagger = parseIdent(/^tagger (.*)$/m.exec(tag)?.[1] ?? '')
  return [
    // The name is written inside the tag itself, and travels with it even when no ref carries that name.
    ...scanName(`${label} name`, /^tag (.*)$/m.exec(tag)?.[1] ?? '', terms),
    ...scanName(`${label} tagger name`, tagger.name, terms),
    ...scanEmail(`${label} tagger email`, tagger.email, terms),
    ...scanText(label, tag.slice(tag.indexOf('\n\n') + 2), terms),
  ]
}

/** @param {string} input the ref lines git gives the pre-push hook */
function scanPush(remote, input, terms) {
  const emptyTree = git('hash-object', '-t', 'tree', '/dev/null').trim()
  const commits = new Set()
  const findings = []
  for (const row of input.split('\n').filter(Boolean)) {
    const [localRef, localSha, remoteRef] = row.split(' ')
    if (/^0+$/.test(localSha)) continue // the branch is being deleted
    findings.push(...scanName('ref name', localRef, terms), ...scanName('ref name', remoteRef, terms))
    // A tag can point at another tag, and so on: every one of them is pushed, so every one is checked.
    let sha = localSha
    let type = git('cat-file', '-t', sha).trim()
    while (type === 'tag') {
      findings.push(...scanTag(sha, terms))
      sha = /^object ([0-9a-f]+)$/m.exec(git('cat-file', 'tag', sha))[1]
      type = git('cat-file', '-t', sha).trim()
    }
    // A ref that ends at a file or a folder would push content that no commit check ever reads.
    if (type !== 'commit') {
      findings.push({ file: 'ref target', line: 0, rule: 'not-a-commit' })
      continue
    }
    for (const commit of git('rev-list', sha, '--not', `--remotes=${remote}`).split('\n').filter(Boolean)) {
      commits.add(commit)
    }
  }
  return [...findings, ...[...commits].flatMap((sha) => scanCommit(sha, emptyTree, terms))]
}

function loadTerms() {
  const path = termsFile(git('rev-parse', '--path-format=absolute', '--git-common-dir').trim())
  try {
    return parseTerms(readFileSync(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

/** @returns {number} the exit code: 0 clean, 1 blocked, 2 no word list */
function run([mode, argument]) {
  const known = ['staged', 'message', 'push', 'tree'].includes(mode)
  if (!known || ((mode === 'message' || mode === 'push') && !argument)) {
    console.error(usage)
    return 1
  }
  const messageFile = mode === 'message' ? resolve(argument) : null
  process.chdir(git('rev-parse', '--show-toplevel').trim())

  let findings
  if (mode === 'tree') {
    findings = list(git('ls-files', '-z')).flatMap((path) => scanPath(path, []))
  } else {
    const terms = loadTerms()
    if (terms.length === 0) {
      console.error('guard: the word list is missing or empty (.guard/blocked-terms.txt in the main checkout)')
      return 2
    }
    if (mode === 'staged') findings = scanStaged(terms)
    else if (mode === 'message') findings = scanMessage(messageFile, terms)
    else findings = scanPush(argument, readFileSync(0, 'utf8'), terms)
  }

  if (findings.length === 0) return 0
  console.error(`guard: blocked\n${formatFindings(findings)}`)
  return 1
}

// realpath, because a symlink in the path must not turn the guard into a silent pass
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = run(process.argv.slice(2))
  } catch {
    // The error can quote file content, so it is not printed.
    console.error('guard: could not finish the check, so nothing is allowed')
    process.exitCode = 1
  }
}
