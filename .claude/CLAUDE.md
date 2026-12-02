# Repository instructions

- Follow `.claude/rules/agent-collaboration.md` for agent ownership, self-contained briefs, open questions, and bounded review loops.
- Follow `.claude/agents/sdlc-orchestrator.agent.md` for the stage sequence, human approval gates, `.sdlc/state.md` ownership and format, and documentation sync.
- For delegated work, follow the applicable `.claude/agents/*.agent.md` instructions and edit only artifacts within the assigned scope.
- Follow `docs/sdlc/orchestrator.md` for the full stage reference. Every stage runs through the orchestrator's retry loop (max 2 attempts, logged in `.sdlc/retry-log.md`); human "Request changes" is a revision cycle, not a failure.
- Use the skills in `.claude/skills/` named in each agent file (`requirements-analysis`, `architecture-design`, `js-implementation`, `code-review`, `testing-strategy`, `verification`, `pr-authoring`, `docs-sync-check`, `user-story-intake`).
- Token and cost policy: use the cheapest model that does the job correctly, and keep token use low. Each agent declares its model in the `model:` frontmatter field (`haiku` for mechanical or template work, `sonnet` for reasoning, code and review; `opus` only with explicit human approval). Keep briefs short, read only the file ranges you need, do not re-read files already in context, and never re-run a stage unit that already succeeded. Details: `.claude/rules/agent-collaboration.md`.
- Every PR body contains the `AI-Assisted Pull Request` disclosure (see `pr-authoring`). No agent merges a PR.
