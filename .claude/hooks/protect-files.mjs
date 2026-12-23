// PreToolUse for Edit and Write: exit code 2 blocks the edit and shows the reason to the agent.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { editDecision } from './lib.mjs'

try {
  /** @type {import('./lib.mjs').HookInput} */
  const input = JSON.parse(readFileSync(0, 'utf8'))
  const root = execFileSync('git', ['-C', input.cwd, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
  const { block, reason } = editDecision(input, root)
  if (block) {
    console.error(reason)
    process.exitCode = 2
  }
} catch (error) {
  // A check that cannot run must not let the edit through.
  console.error(`protect-files: could not check this edit, so it is blocked (${error.message.split('\n')[0]})`)
  process.exitCode = 2
}
