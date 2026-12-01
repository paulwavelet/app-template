// Shared helpers for PreToolUse hooks. Cross-platform (Windows Git Bash, macOS, Linux).
export async function readInput() {
  let raw = ''
  for await (const chunk of process.stdin) raw += chunk
  try {
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

// Hard block: exit code 2, the message goes back to Claude.
export function block(reason) {
  process.stderr.write(`BLOCKED by project guardrail: ${reason}\n`)
  process.exit(2)
}

// Ask the human to confirm, with the reason shown in the prompt.
export function ask(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: reason,
    },
  }))
  process.exit(0)
}
