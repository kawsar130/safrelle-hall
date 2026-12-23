// Temporary repositories for the guard's tests.
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach } from 'vitest'

export const noreply = '1+someone@users.noreply.github.com'
export const zeros = '0'.repeat(40)

// A git hook exports GIT_DIR and friends; they must not leak into the temporary repositories.
export const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
}

const temporary = []
afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true })
})

export function makeFolder() {
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  temporary.push(dir)
  return dir
}

export const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim()

/** Runs a command that may fail, and returns what it did. */
export function attempt(cwd, command, args, { input = '', extraEnv = {} } = {}) {
  const result = spawnSync(command, args, { cwd, env: { ...env, ...extraEnv }, input, encoding: 'utf8' })
  return { status: result.status, output: result.stdout + result.stderr }
}

const script = (name) => fileURLToPath(new URL(name, import.meta.url))

export const guard = (cwd, args, input, extraEnv) =>
  attempt(cwd, process.execPath, [script('./scan.mjs'), ...args], { input, extraEnv })

export const install = (cwd, args = [], extraEnv) =>
  attempt(cwd, process.execPath, [script('./install.mjs'), ...args], { extraEnv })

export function write(repo, path, content) {
  mkdirSync(dirname(join(repo, path)), { recursive: true })
  writeFileSync(join(repo, path), content)
}

export function stage(repo, path, content) {
  write(repo, path, content)
  git(repo, 'add', '--force', '--', path)
}

export function commit(repo, path, content, message = 'add a file') {
  stage(repo, path, content)
  git(repo, 'commit', '-q', '-m', message)
  return git(repo, 'rev-parse', 'HEAD')
}

/** A repository with an invented word list; `words: null` leaves the list out. */
export function makeRepo({ words = 'blockedword\n' } = {}) {
  const repo = makeFolder()
  git(repo, 'init', '-q', '-b', 'main')
  git(repo, 'config', 'user.name', 'Someone')
  git(repo, 'config', 'user.email', noreply)
  if (words !== null) {
    write(repo, '.guard/blocked-terms.txt', words)
    appendFileSync(join(repo, '.git/info/exclude'), '.guard/\n')
  }
  return repo
}
