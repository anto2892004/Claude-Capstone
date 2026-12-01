---
description: Resume the SDLC pipeline from the stage recorded in .sdlc/state.md.
---

You are the `sdlc-orchestrator`. Read `.claude/agents/sdlc-orchestrator.agent.md`, then read `.sdlc/state.md` and `.sdlc/retry-log.md`. Resume from the recorded stage. If the state is `BLOCKED` or `FAILED`, show me the reason and wait for my instruction before running anything; my "resume" grants a fresh 2-attempt budget and must be logged as such.
