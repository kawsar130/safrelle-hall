// The decisions behind the Claude Code hooks. The entry scripts beside this file do the reading and running.
import { spawnSync } from 'node:child_process'
import { readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, delimiter, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { blockedPath } from '../../tools/guard/scan.mjs'

/**
 * The JSON Claude Code sends to a hook on stdin.
 * @typedef {{
 *   tool_name?: string,
 *   tool_input?: { file_path?: string },
 *   cwd?: string,
 *   agent_id?: string,
 *   stop_hook_active?: boolean,
 * }} HookInput
 * `agent_id` is set only when a subagent is the one acting.
 */

/** Only the lead session edits these. An entry ending in / is a folder. */
export const PROTECTED = [
  // the sources of truth
  'docs/products/catalog.json',
  'docs/brand/',
  'docs/budgets.json',
  'docs/targets/',
  'e2e/baselines/',
  'LICENSE',
  // the rulebook: what the next session loads and obeys (rules, settings, hooks, agents, skills, commands,
  // tool servers). A worktree under .claude/worktrees/ is judged by its own paths, not by this entry.
  'CLAUDE.md',
  '.mcp.json',
  '.claude/',
  // the guards themselves
  '.github/',
  'tools/guard/',
  '.guard/',
  '.git/',
  // the settings that the edit hook hands to the formatter and the linter
  '.prettierrc.json',
  '.prettierignore',
  '.oxlintrc.json',
]

const formatted = new Set(['.ts', '.tsx', '.mjs', '.css', '.json', '.html', '.yml', '.yaml'])

// The same places as .prettierignore, which the linter has to skip too. Keep the two in step.
const ignoredAnywhere = [
  'dist',
  'node_modules',
  'docs',
  '.superpowers',
  '.parallax',
  'test-results',
  'playwright-report',
]
const ignoredAtRoot = ['lib/', 'scripts/', 'test/visual/', 'e2e/baselines/', '.claude/worktrees/']
const ignoredFiles = ['package-lock.json', 'deno.lock']

const codeFolders = ['src/', 'e2e/', 'tools/', '.claude/hooks/']

/** The path with symlinks and letter case as the disk has them, also for a file that does not exist yet. */
function onDisk(path) {
  try {
    return realpathSync.native(path)
  } catch {
    const parent = dirname(path)
    return parent === path ? path : join(onDisk(parent), basename(path))
  }
}

function inside(root, path) {
  const rel = relative(root, path)
  const outside = rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)
  return outside ? null : rel.split(sep).join('/')
}

/**
 * The absolute path an Edit or Write is about, or null.
 * @param {HookInput} input
 * @param {string} fallbackDir used when the input has no `cwd`
 */
export function editedPath(input, fallbackDir) {
  const path = input.tool_input?.file_path
  return path ? resolve(input.cwd ?? fallbackDir, path) : null
}

/** The nearest folder that exists at or above a path. A new file is judged by where it would be created. */
export function nearestFolder(path) {
  try {
    if (statSync(path).isDirectory()) return path
  } catch {
    // not there yet: look higher
  }
  const parent = dirname(path)
  return parent === path ? path : nearestFolder(parent)
}

// fsmonitor off: a repository's own config could otherwise name a program for git to start.
function runGit(dir, args) {
  const result = spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', dir, ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
    env: { ...process.env, LC_ALL: 'C' },
  })
  if (result.error) throw result.error
  return result
}

/**
 * What a git command prints when run in a folder, or null when git says no (for example outside a repository).
 * Throws when git itself cannot be started.
 */
export function gitTry(dir, ...args) {
  const result = runGit(dir, args)
  return result.status === 0 ? result.stdout : null
}

// The only refusals that mean "this folder is in no checkout". Anything else is a failure, not an answer.
const noCheckout = /not a git repository|must be run in a work tree|cannot change to/i

/**
 * Like gitTry, for a caller that must not guess: null only when the folder is in no checkout, and a throw for
 * every other failure, so that a check which cannot be made is not taken for a check that passed.
 */
function gitSure(dir, ...args) {
  const result = runGit(dir, args)
  if (result.status === 0) return result.stdout
  if (noCheckout.test(result.stderr)) return null
  throw new Error(`git ${args[0]} failed in ${dir}`)
}

/**
 * The checkout a folder is in, or null. It climbs, because git's own folder (.git and what is in it) is not
 * a work tree, yet it belongs to the checkout above it and holds the installed guard.
 */
function topAbove(folder) {
  const top = gitSure(folder, 'rev-parse', '--show-toplevel')?.trim()
  if (top) return top
  const parent = dirname(folder)
  return parent === folder ? null : topAbove(parent)
}

/** The checkout paths in `git worktree list --porcelain` output. */
export function parseWorktrees(porcelain) {
  return porcelain
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => line.slice('worktree '.length))
}

/**
 * Every checkout an edit could belong to: the one the agent is in, the one the session started in, the one the
 * edited file is in, and all their linked worktrees. An agent working in one must not write another's
 * protected files.
 * @param {(string | null | undefined)[]} folders looked up through git
 * @param {(string | null | undefined)[]} always folders that count as a checkout whatever git says
 * @returns {string[]}
 */
export function checkoutRoots(folders, always = []) {
  const roots = new Set(always.filter(Boolean))
  for (const folder of folders.filter(Boolean)) {
    const top = topAbove(folder)
    if (!top) continue
    roots.add(top)
    const list = gitSure(top, 'worktree', 'list', '--porcelain')
    if (list === null) throw new Error(`git could not list the worktrees of ${top}`)
    for (const path of parseWorktrees(list)) roots.add(path)
  }
  return [...roots]
}

// Claude Code also loads instruction files from folders below the root, so the root entries in PROTECTED
// are not enough: a CLAUDE.md or a .claude folder anywhere in the tree is part of the rulebook. A .mcp.json
// below the root is treated the same way, because a session started in that folder may load it.
const rulebookFiles = ['claude.md', 'claude.local.md', '.mcp.json']

/** @param {string} lower a project-relative path with forward slashes, in lower case */
function isRulebook(lower) {
  const segments = lower.split('/')
  return rulebookFiles.includes(segments.at(-1)) || segments.includes('.claude')
}

/**
 * @param {HookInput} input
 * @param {string} projectDir
 * @returns {{ block: boolean, reason?: string }}
 */
export function editDecision(input, projectDir) {
  const path = editedPath(input, projectDir)
  if (!path) return { block: false }
  // Both as written and as on disk, so that a symlink hides neither side.
  const names = [inside(projectDir, path), inside(onDisk(projectDir), onDisk(path))].filter(Boolean)
  for (const name of names) {
    // A worktree inside the project has the same files to protect.
    // A folder named .claude is never a worktree: it stays under the protected .claude/ entry.
    const rel = name.replace(/^\.claude\/worktrees\/(?!\.claude\/)[^/]+\//i, '')
    const rule = blockedPath(rel)
    if (rule) return { block: true, reason: `${rel} must never be written (rule ${rule}).` }
    // Case is ignored because the Mac file system ignores it.
    const lower = rel.toLowerCase()
    // A folder entry also covers its bare name: in a linked worktree .git is a file.
    const protects = (entry) => {
      const name = entry.toLowerCase()
      return name.endsWith('/') ? lower.startsWith(name) || lower === name.slice(0, -1) : lower === name
    }
    if (input.agent_id && (PROTECTED.some(protects) || isRulebook(lower))) {
      return { block: true, reason: `${rel} is protected. Only the lead session edits it: report the change you need.` }
    }
  }
  return { block: false }
}

/**
 * The same decision against every checkout: blocked when any of them protects the path.
 * @param {HookInput} input
 * @param {string[]} roots
 * @returns {{ block: boolean, reason?: string }}
 */
export function editDecisionAll(input, roots) {
  for (const root of roots) {
    const decision = editDecision(input, root)
    if (decision.block) return decision
  }
  return { block: false }
}

/**
 * The file to format and lint after an edit, or null.
 * @param {HookInput} input
 * @param {string} projectDir
 * @returns {string | null}
 */
export function formatTarget(input, projectDir) {
  const path = editedPath(input, projectDir)
  if (!path || !formatted.has(extname(path))) return null
  const rel = inside(onDisk(projectDir), onDisk(path))
  if (!rel) return null
  const folders = rel.split('/').slice(0, -1)
  const ignored =
    ignoredFiles.includes(basename(rel)) ||
    folders.some((folder) => ignoredAnywhere.includes(folder)) ||
    ignoredAtRoot.some((prefix) => rel.startsWith(prefix))
  return ignored ? null : path
}

/**
 * @param {HookInput} input
 * @param {string[]} changedFiles relative to the project root
 * @returns {'skip' | 'run'}
 */
export function stopDecision(input, changedFiles) {
  // The hook already blocked once. Blocking again could loop for ever.
  if (input.stop_hook_active) return 'skip'
  return changedFiles.some((file) => codeFolders.some((folder) => file.startsWith(folder))) ? 'run' : 'skip'
}

/** The paths in `git status --porcelain -z` output. A rename or copy is followed by its old name. */
export function changedPaths(porcelain) {
  const fields = porcelain.split('\0').filter(Boolean)
  const paths = []
  for (let i = 0; i < fields.length; i++) {
    paths.push(fields[i].slice(3))
    if (/[RC]/.test(fields[i].slice(0, 2))) paths.push(fields[++i])
  }
  return paths
}

/**
 * Where to find Node 24 when the hook itself runs on something older, or null. The tools need Node 24, and
 * Claude Code starts hooks with whatever `node` is on its PATH.
 */
export function projectNodeBin(version, installed, nvmDir) {
  if (Number(version.slice(1).split('.')[0]) >= 24) return null
  const newest = installed
    .filter((name) => name.startsWith('v24.'))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .at(-1)
  return newest ? join(nvmDir, 'versions', 'node', newest, 'bin') : null
}

// What the tools need to run. Everything else, tokens and keys included, stays out of code an agent wrote.
const passedOn = ['HOME', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TERM', 'NVM_DIR']

/**
 * The environment to run the project's tools in.
 * @param {Record<string, string | undefined>} env
 */
export function toolEnv(env = process.env) {
  const nvmDir = env.NVM_DIR || join(homedir(), '.nvm')
  let installed = []
  try {
    installed = readdirSync(join(nvmDir, 'versions', 'node'))
  } catch {
    // no nvm here: the tools run on the Node that is there
  }
  const bin = projectNodeBin(process.version, installed, nvmDir)
  const PATH = bin ? `${bin}${delimiter}${env.PATH}` : env.PATH
  const kept = Object.fromEntries(passedOn.filter((key) => env[key] !== undefined).map((key) => [key, env[key]]))
  return { ...kept, PATH, NO_COLOR: '1' }
}
