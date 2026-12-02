# SDLC Orchestrator — Stage Reference

This is the stage-by-stage reference. The runtime source of truth is `.claude/agents/sdlc-orchestrator.agent.md`; if the two disagree, that file wins and this one must be corrected.

Every stage runs through the orchestrator's retry loop (max 2 attempts, logged in `.sdlc/retry-log.md`). A human "Request changes" is a revision cycle, not a failure. Silence is never approval.

```mermaid
flowchart TD
  S0[Stage 0 Preflight] --> G0{G0}
  G0 --> S1[Stage 1 Requirements] --> G1{G1}
  G1 --> S2[Stage 2 Architecture] --> G2{G2}
  G2 --> S3[Stage 3 Design review] --> G3{G3}
  G3 -->|Blocker or High| S2
  G3 --> S4[Stage 4 Planning] --> G4{G4}
  G4 --> S5[Stage 5 Implementation] --> G5{G5 per priority group}
  G5 --> S6[Stage 6 Code review] --> G6{G6}
  G6 -->|Blocker or Major| S5
  G6 --> S7[Stage 7 Verify] --> G7{G7}
  G7 -->|FAIL| S5
  G7 --> S8[Stage 8 Pull request] --> G8{G8}
  G8 --> Done[COMPLETE]
```

`docs-sync` runs in `stage-scope` after every stage and in `final-scope` before G8.

## Model and token policy

Use the cheapest model that does the job correctly. Each agent sets `model:` in its frontmatter.

| Model | Agents | Why |
|-------|--------|-----|
| `haiku` | `implementation-planner`, `docs-sync`, `pr-creator` | Mechanical, template-driven work |
| `sonnet` | `sdlc-orchestrator`, `requirements-analyst`, `architect`, `design-reviewer`, `implementer`, `code-reviewer`, `verifier` | Reasoning, code and review quality |
| `opus` | none by default | Only with explicit human approval, recorded in `.sdlc/state.md` Decisions |

Token rules: keep briefs short (paths and line ranges, not pasted content), send only the `RETRY CONTEXT` delta on retries, request concise reports, and never re-run a stage unit that already succeeded. If a `haiku` agent fails validation twice, the orchestrator proposes moving it to `sonnet` to the human instead of changing it silently. `CLAUDE_CODE_SUBAGENT_MODEL`, if set, overrides the per-agent fields. The runtime source is `.claude/agents/sdlc-orchestrator.agent.md`.

### Stage 0 — Preflight

| Item | Detail |
|------|--------|
| Responsible | `sdlc-orchestrator` |
| Inputs | `user-story/` (`.md`, `.txt`, `.docx`, `.pdf`), pasted text, or a JIRA/Confluence key |
| Outputs | `.sdlc/state.md`, `.sdlc/retry-log.md`, `docs/` |
| Preconditions | Workspace is a git repository (ask before `git init`); not on `main`/`master` |
| Validation | Story located and extracted text non-empty; branch `feature/<slug>` created; state and retry-log files exist |
| Next | Stage 1 |
| Human approval | G0: story source, slug, branch, stage list |

### Stage 1 — Requirements

| Item | Detail |
|------|--------|
| Responsible | `requirements-analyst` |
| Inputs | Extracted user story; human answers to earlier questions |
| Outputs | `docs/requirements.md` |
| Preconditions | G0 approved |
| Validation | Template sections 1-9 present; every FR has Given/When/Then; every NFR has a measurable target; IDs unique; no unresolved `TBD` |
| Next | Stage 2 |
| Human approval | G1: requirements, assumptions, open items |

### Stage 2 — Architecture

| Item | Detail |
|------|--------|
| Responsible | `architect` |
| Inputs | `docs/requirements.md` |
| Outputs | `docs/architecture.md` |
| Preconditions | G1 approved |
| Validation | Template sections present; every FR/NFR in section 12; at least 2 options per significant technology choice; Mermaid fences balanced |
| Next | Stage 3 |
| Human approval | G2: components, technology decisions, risks |

### Stage 3 — Design review

| Item | Detail |
|------|--------|
| Responsible | `design-reviewer` (loop-back to `architect` on Blocker/High findings) |
| Inputs | `docs/requirements.md`, `docs/architecture.md` |
| Outputs | `docs/design-review.md` |
| Preconditions | G2 approved |
| Validation | A Round section exists; every finding has severity, evidence and recommendation; every lens answered; a Verdict exists |
| Next | Stage 4 (max 2 review rounds, then escalate to the human) |
| Human approval | G3: findings, agreed decisions, verdict |

### Stage 4 — Implementation planning

| Item | Detail |
|------|--------|
| Responsible | `implementation-planner` |
| Inputs | `docs/architecture.md`, `docs/requirements.md`, `docs/design-review.md` |
| Outputs | `docs/impl-plan.md` |
| Preconditions | G3 approved |
| Validation | Every FR/NFR in section 7; every `Depends on` resolves; no cycle; every code task has test criteria; groups ordered P0 to P3 |
| Next | Stage 5 |
| Human approval | G4: task list, critical path, blocked tasks |

### Stage 5 — Implementation

| Item | Detail |
|------|--------|
| Responsible | `implementer` |
| Inputs | `docs/impl-plan.md`, architecture, requirements |
| Outputs | Code under `src/`, tests under `tests/`, task Status updates in `docs/impl-plan.md` |
| Preconditions | G4 approved; the task's dependencies are `Done` |
| Validation | Files named by the task exist; the test command ran with captured counts and passes; no secret-like strings; Status changed only by `implementer` |
| Next | Next priority group, then Stage 6 |
| Human approval | G5 after each priority group: `git diff --stat` and test output |

### Stage 6 — Code review

| Item | Detail |
|------|--------|
| Responsible | `code-reviewer` (fixes go to `implementer`, max 2 remediation loops) |
| Inputs | Code, tests, requirements, architecture, plan |
| Outputs | `docs/code-review.md` |
| Preconditions | All G5 groups approved |
| Validation | All 15 checklist areas covered; severities are Blocker/Major/Minor/Suggestion; every finding has `file:line`; a Verdict exists; reviewer changed no other file |
| Next | Stage 7 |
| Human approval | G6: verdict, open findings |

### Stage 7 — Verify

| Item | Detail |
|------|--------|
| Responsible | `verifier` (failures go to `implementer`, max 2 loops) |
| Inputs | Requirements, plan, code, tests |
| Outputs | `docs/verification-report.md`, any added files under `tests/` |
| Preconditions | G6 approved |
| Validation | Raw output pasted; commands were run this session; explicit PASS/FAIL/BLOCKED; every acceptance criterion mapped to a test |
| Next | Stage 8 |
| Human approval | G7: status; never approvable while tests fail |

### Stage 8 — Pull request

| Item | Detail |
|------|--------|
| Responsible | `pr-creator` |
| Inputs | All `docs/*.md`, git history, verification report |
| Outputs | `docs/pr-description.md`, `CHANGELOG.md`, then the PR (Phase B only) |
| Preconditions | G7 approved; `final-scope` docs-sync is `in sync` |
| Validation | Phase A: `AI-Assisted Pull Request` section, all five sections, reviewer checklist, every diff file listed. Phase B: each sub-step confirmed against real remote state |
| Next | COMPLETE |
| Human approval | G8: before any push or PR creation. No agent merges the PR |
