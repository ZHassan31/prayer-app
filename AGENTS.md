# Agent instructions

This repo is a Vite + React + TypeScript display app. Build with `npm run build`. Runtime config lives in `config.json` (gitignored); commit only `config.example.json`.

## Execution discipline (read first, applies to every turn)

These rules exist because a flash-tier model can degenerate into repeating intent statements without ever acting. They are mechanical on purpose.

1. **Never narrate intent. Act.**
   Do not write lines like "Let me go", "Let me write the tool call", "Writing now", or "OK, let me produce the calls". If you know the next action, emit the tool call in that same message. Prose about a future action is never a step toward it.

2. **One preamble maximum per turn.**
   At most one short sentence may precede tool calls. A second assistant message with no tool call and no final answer is a failure mode — stop and act.

3. **No restating a plan.**
   If you have already described what you are about to do, do not describe it again. Repeating a stated plan is not progress.

4. **Two-strike rule on failures.**
   If the same tool call fails twice with the same arguments and error type, stop retrying. Report the exact failing call and ask, or change the approach — never retry a third time with reworded narration.

5. **Emit tool calls in parallel when independent.**
   If a step needs several reads or searches, issue them together in one message instead of one per turn.

6. **Stop when the goal is met.**
   Do not add polish, refactors, or extra verification after acceptance criteria pass. Report the result and end the turn.

If you notice you are generating intent text without issuing a tool call, that is the signal to emit the call immediately — not to explain that you noticed.