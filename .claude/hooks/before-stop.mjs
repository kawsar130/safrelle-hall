// Stop and SubagentStop: type check and unit tests when code changed since they last passed.
// Exit code 2 keeps the agent working, once.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { changedPaths, checkoutRoots, gitTry, stopDecision, toolEnv } from './lib.mjs'

/** @type {import('./lib.mjs').HookInput} */
const input = JSON.parse(readFileSync(0, 'utf8'))

// Asked first, so that a second stop needs nothing that could fail.
if (!input.stop_hook_active) {
  const git = (dir, ...args) => {
    const out = gitTry(dir, ...args)
    if (out === null) throw new Error(`git ${args[0]} failed in ${dir}`)
    return out
  }
  const root = git(input.cwd, 'rev-parse', '--show-toplevel').trim()
  // Only this project's checkouts: the tools are programs from a checkout's own node_modules, and an agent
  // that has moved into some other repository must not get that repository's programs run.
  if (!checkoutRoots([process.env.CLAUDE_PROJECT_DIR]).includes(root)) process.exit(0)
  const marker = join(git(root, 'rev-parse', '--absolute-git-dir').trim(), 'claude-stop-ok.json')
  const head = gitTry(root, 'rev-parse', '--verify', '--quiet', 'HEAD')?.trim() ?? ''
  const status = git(root, 'status', '--porcelain', '-z', '--untracked-files=all')
  const state = stateOf(root, head, status)
  const last = readMarker(marker)

  // Exactly this content already passed: nothing to do.
  if (last.state !== state) {
    const committed = committedSince(root, last.head, head)
    // Not knowing what was committed since the last pass counts as code having changed.
    const due = committed === null || stopDecision(input, [...changedPaths(status), ...committed]) === 'run'
    if (!due) writeFileSync(marker, JSON.stringify({ head, state }))
    else if (!existsSync(join(root, 'node_modules')))
      console.log('before-stop: no node_modules here, so nothing was checked')
    else if (check(root)) writeFileSync(marker, JSON.stringify({ head, state }))
  }
}

function readMarker(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return {}
  }
}

/**
 * The files committed since the last pass, so that an agent that commits before it stops is still checked.
 * Null when that cannot be known: no earlier pass, or its commit is gone (a rebase, for example).
 */
function committedSince(root, lastHead, head) {
  if (!head) return []
  if (!lastHead) return null
  // Without rename detection, so that a file moved out of a code folder still shows under its old name.
  const names = gitTry(root, 'diff', '--name-only', '--no-renames', '-z', lastHead, head)
  return names === null ? null : names.split('\0').filter(Boolean)
}

/** One value for the commit, the uncommitted changes and the untracked files together. */
function stateOf(root, head, status) {
  const hash = createHash('sha256').update(head).update(status)
  hash.update(gitTry(root, 'diff', 'HEAD') ?? gitTry(root, 'diff') ?? '')
  const untracked = (gitTry(root, 'ls-files', '-z', '--others', '--exclude-standard') ?? '').split('\0').filter(Boolean)
  for (const file of untracked) {
    try {
      hash.update(file).update(readFileSync(join(root, file)))
    } catch {
      // gone or unreadable: its name in the status output already counts
    }
  }
  return hash.digest('hex')
}

function check(root) {
  const commands = [
    ['tsc', '-b'],
    ['vitest', 'run'],
  ]
  for (const [tool, ...args] of commands) {
    const result = spawnSync(join(root, 'node_modules', '.bin', tool), args, {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 1 << 26,
      env: toolEnv(),
    })
    if (result.status !== 0) {
      const output = result.error?.message ?? result.stdout + result.stderr
      const tail = output.trimEnd().split('\n').slice(-40).join('\n')
      console.error(`${tool} ${args.join(' ')} failed:\n${tail}`)
      process.exitCode = 2
      return false
    }
  }
  return true
}
