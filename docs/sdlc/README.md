# Agentic SDLC

A pipeline of specialist Claude Code subagents that takes a user story to a reviewed Pull Request, with a human approval gate after every stage.

## Run it

1. Put the user story in `user-story/`.
2. From the repository root run `claude --agent sdlc-orchestrator`, then `/run-sdlc`.
3. Approve, request changes on, or abort each gate (G0 to G8).
4. Resume an interrupted run with `/resume-sdlc`. Sync docs at any time with `/sync-docs`.

The orchestrator must run as the main session, because Claude Code subagents cannot spawn other subagents.

## Layout

| Path | Purpose |
|------|---------|
| `.claude/CLAUDE.md` | Repository instructions loaded every session |
| `.claude/agents/` | The orchestrator and 9 specialist subagents |
| `.claude/skills/` | Reusable domain knowledge named in each agent file |
| `.claude/rules/` | Standing rules (code, testing, security, docs, collaboration) |
| `.claude/commands/` | `/run-sdlc`, `/resume-sdlc`, `/sync-docs` |
| `.claude/hooks/` | Safety and docs-sync hook scripts |
| `.sdlc/` | Run state, retry log, logs (written by the orchestrator) |
| `docs/` | Pipeline artifacts |

## Stages

| Stage | Agent | Artifact | Gate |
|-------|-------|----------|------|
| 0 Preflight | orchestrator | `.sdlc/state.md` | G0 |
| 1 Requirements | `requirements-analyst` | `docs/requirements.md` | G1 |
| 2 Architecture | `architect` | `docs/architecture.md` | G2 |
| 3 Design review | `design-reviewer` | `docs/design-review.md` | G3 |
| 4 Planning | `implementation-planner` | `docs/impl-plan.md` | G4 |
| 5 Implementation | `implementer` | code and tests | G5 |
| 6 Code review | `code-reviewer` | `docs/code-review.md` | G6 |
| 7 Verify | `verifier` | `docs/verification-report.md` | G7 |
| 8 Pull request | `pr-creator` | `docs/pr-description.md` | G8 |

The full reference is in `docs/sdlc/orchestrator.md`. Validate the configuration with `node .claude/scripts/validate-sdlc-config.mjs` from the repository root.
