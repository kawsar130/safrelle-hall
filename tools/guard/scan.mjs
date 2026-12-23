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

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'pipe'] })
}

const list = (output) => output.split('\0').filter(Boolean)

/** Findings for a path itself: a forbidden location, or a term in the name. */
function scanPath(path, terms, prefix = '') {
  const rule = blockedPath(path)
  return [
    ...(rule ? [{ file: prefix + mask(path, terms), line: 0, rule }] : []),
    ...scanLines([{ file: prefix + path, line: 0, text: path }], terms),
  ]
}

/** The lines a diff adds to one file. Git shows none for a binary file. */
function addedLines(range, path, file) {
  const patch = git('diff', ...range, '-U0', '--no-color', '--no-ext-diff', '--no-textconv', '--no-renames', '--', `:(literal)${path}`)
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

/** Paths and added lines of everything a diff adds or changes. */
function scanDiff(range, terms, prefix = '') {
  const paths = list(git('diff', ...range, '--name-only', '-z', '--no-renames', '--diff-filter=d'))
  return paths.flatMap((path) => [
    ...scanPath(path, terms, prefix),
    ...scanLines(addedLines(range, path, prefix + path), terms),
  ])
}

function scanText(label, text, terms) {
  return scanLines(
    text.split('\n').map((line, index) => ({ file: label, line: index + 1, text: line })),
    terms,
  )
}

function scanEmail(label, email) {
  return emailAllowed(email) ? [] : [{ file: label, line: 0, rule: 'email' }]
}

function scanStaged(terms) {
  const ident = git('var', 'GIT_AUTHOR_IDENT')
  const email = ident.slice(ident.lastIndexOf('<') + 1, ident.lastIndexOf('>'))
  return [...scanEmail('author email', email), ...scanDiff(['--cached'], terms)]
}

function scanMessage(path, terms) {
  // `git commit -v` appends the diff below the scissors line; it is not part of the message.
  const [message] = readFileSync(path, 'utf8').split(scissors)
  return scanText('commit message', message, terms)
}

function scanCommit(sha, emptyTree, terms) {
  const [author, committer, message] = git('log', '-1', '--format=%ae%x00%ce%x00%B', sha).split('\0')
  const [, parent = emptyTree] = git('rev-list', '--parents', '-n', '1', sha).trim().split(' ')
  const prefix = `commit ${sha.slice(0, 7)} `
  return [
    ...scanEmail(`${prefix}author email`, author),
    ...scanEmail(`${prefix}committer email`, committer),
    ...scanText(`${prefix}message`, message, terms),
    ...scanDiff([parent, sha], terms, prefix),
  ]
}

/** An annotated tag carries its own message and email, outside any commit. */
function scanTag(sha, terms) {
  const tag = git('cat-file', 'tag', sha)
  const label = `tag ${sha.slice(0, 7)}`
  const email = /^tagger .*<(.*)>/m.exec(tag)?.[1] ?? ''
  return [...scanEmail(`${label} tagger email`, email), ...scanText(label, tag.slice(tag.indexOf('\n\n') + 2), terms)]
}

/** @param {string} input the ref lines git gives the pre-push hook */
function scanPush(remote, input, terms) {
  const emptyTree = git('hash-object', '-t', 'tree', '/dev/null').trim()
  const commits = new Set()
  const findings = []
  for (const row of input.split('\n').filter(Boolean)) {
    const [, localSha] = row.split(' ')
    if (/^0+$/.test(localSha)) continue // the branch is being deleted
    if (git('cat-file', '-t', localSha).trim() === 'tag') findings.push(...scanTag(localSha, terms))
    for (const sha of git('rev-list', localSha, '--not', `--remotes=${remote}`).split('\n').filter(Boolean)) {
      commits.add(sha)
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
