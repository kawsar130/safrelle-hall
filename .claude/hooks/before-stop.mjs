// Stop: type check and unit tests when code changed. Exit code 2 keeps the agent working, once.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { changedPaths, stopDecision, toolEnv } from './lib.mjs'

/** @type {import('./lib.mjs').HookInput} */
const input = JSON.parse(readFileSync(0, 'utf8'))

// Asked first, so that a second stop needs nothing that could fail.
if (!input.stop_hook_active) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 })
  const root = git('-C', input.cwd, 'rev-parse', '--show-toplevel').trim()
  const changed = changedPaths(git('-C', root, 'status', '--porcelain', '-z', '--untracked-files=all'))

  if (stopDecision(input, changed) === 'run') {
    if (existsSync(join(root, 'node_modules'))) check(root)
    else console.log('before-stop: no node_modules here, so nothing was checked')
  }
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
      return
    }
  }
}
