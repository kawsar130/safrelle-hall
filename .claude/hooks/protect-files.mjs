// PreToolUse for Edit and Write: exit code 2 blocks the edit and shows the reason to the agent.
import { readFileSync } from 'node:fs'

try {
  // Loaded here, not at the top: if this code cannot load, the edit must be blocked, not let through.
  const { checkoutRoots, editDecisionAll, editedPath, nearestFolder } = await import('./lib.mjs')
  /** @type {import('./lib.mjs').HookInput} */
  const input = JSON.parse(readFileSync(0, 'utf8'))
  const path = editedPath(input, process.cwd())
  const project = process.env.CLAUDE_PROJECT_DIR
  // The session's own folder is always a checkout to protect, whatever git makes of it.
  const roots = checkoutRoots([input.cwd, project, path && nearestFolder(path)], [project])
  const { block, reason } = editDecisionAll(input, roots)
  if (block) {
    console.error(reason)
    process.exitCode = 2
  }
} catch (error) {
  // A check that cannot run must not let the edit through.
  console.error(`protect-files: could not check this edit, so it is blocked (${String(error?.message).split('\n')[0]})`)
  process.exitCode = 2
}
