# SDLC State
Story: Calculate Total Bill (user-story/user-story.txt)
Slug: calculate-total-bill   Branch: feature/calculate-total-bill
Current stage: 3 Design review   Status: IN_PROGRESS

## Stages
| Stage | Status | Approved at | Commit |
|-------|--------|-------------|--------|
| 0 Preflight | APPROVED (G0) | 2026-12-01 | f26484f |
| 1 Requirements | APPROVED (G1) | 2026-12-01 | 0891bbe |
| 2 Architecture | APPROVED (G2) | 2026-12-01 | see git log |
| 3 Design review | IN_PROGRESS | - | - |

## Retry counters
| Stage unit | Attempts used (max 2) | Status | Last failure reason |
|------------|-----------------------|--------|---------------------|
| 0 Preflight | 1 | SUCCEEDED | - |
| 1 Requirements | 1 | SUCCEEDED | - |
| docs-sync (stage 1) | 1 | SUCCEEDED | - |
| 2 Architecture | 1 | SUCCEEDED | - |
| docs-sync (stage 2) | 1 | SUCCEEDED | - |
| 3 Design review | 0 | IN_PROGRESS | - |

## Decisions (human answers)
- [0 Preflight] Run `git init`? -> Yes
- [0 Preflight] Branch name -> feature/calculate-total-bill; one baseline commit of pipeline config on `main` (2785a7e)
- [G0] Approve
- [G2] Approve. Docs-sync semantic notes (architecture line 156 "three static files"; section 4 vs 12 Covers mismatches; NFR-9 serving) are passed to design-reviewer rather than reopening Stage 2. Defaults accepted: Q-1 no file:// support (npm start / static host), Q-2 no Enter-key submit, Q-3 CSP ok, Q-4 manual verification record under docs/.
- [G1] Approve (accepts assumptions A-1..A-12 and open-item defaults OI-1..OI-7 as written in docs/requirements.md)

## Assumptions accepted
- Baseline commit used the auto-detected git identity (no user.name/user.email configured).
- `gh` is not installed; Stage 8 Phase B will fall back to manual push/PR commands.

## Docs-sync log
- [0 Preflight] not applicable (no artifacts yet)
- [2 Architecture] 1 mechanical fix (traceability.md architecture column filled); 0 blocking. Semantic notes for architect: (a) architecture line 156 says "three static files" but section 10 lists more; (b) section 4 "Covers" vs section 12 differ for NFR-7/input-validator, NFR-6/main.js, FR-13/billing-constants; (c) NFR-9 does not state how the page is served while architecture says file:// is unsupported (Q-1).
- [1 Requirements] in sync; 1 mechanical fix (docs/traceability.md created); 0 unresolved. Note: requirements.md line 3 uses `Source:` instead of `Based on` (label only, not changed).
