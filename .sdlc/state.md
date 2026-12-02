# SDLC State
Story: Calculate Total Bill (user-story/user-story.txt)
Slug: calculate-total-bill   Branch: feature/calculate-total-bill
Current stage: 7 Verify   Status: IN_PROGRESS

## Stages
| Stage | Status | Approved at | Commit |
|-------|--------|-------------|--------|
| 0 Preflight | APPROVED (G0) | 2026-12-01 | f26484f |
| 1 Requirements | APPROVED (G1) | 2026-12-01 | 0891bbe |
| 2 Architecture | APPROVED (G2) | 2026-12-01 | f4da3cd |
| 3 Design review | APPROVED (G3) | 2026-12-01 | 42c3914 |
| 4 Planning | APPROVED (G4) | 2026-12-02 | 3535901 |
| 6 Code review | APPROVED (G6) | 2026-12-02 | see git log |
| 5 Implementation P3 (T-31..T-35) | APPROVED (G5-P3) | 2026-12-02 | 92ba73d |
| 5 Implementation P2 (T-23..T-30) | APPROVED (G5-P2) | 2026-12-02 | 36a5ef7 |
| 5 Implementation P1 (T-08..T-22) | APPROVED (G5-P1) | 2026-12-02 | cfc32eb |
| 5 Implementation P0 (T-01..T-07) | APPROVED (G5-P0) | 2026-12-02 | f7d1154 |

## Retry counters
| Stage unit | Attempts used (max 2) | Status | Last failure reason |
|------------|-----------------------|--------|---------------------|
| 0 Preflight | 1 | SUCCEEDED | - |
| 1 Requirements | 1 | SUCCEEDED | - |
| docs-sync (stage 1) | 1 | SUCCEEDED | - |
| 2 Architecture | 1 | SUCCEEDED | - |
| docs-sync (stage 2) | 1 | SUCCEEDED | - |
| 3 Design review (round 1) | 1 | SUCCEEDED | - |
| 3 architect revision (loop 1) | 1 | SUCCEEDED | - |
| 3 Design review (round 2) | 1 | SUCCEEDED | - |
| docs-sync (stage 3) | 1 | SUCCEEDED | - |
| 3 post-G3 follow-ups | 1 | SUCCEEDED | - |
| docs-sync (post-G3) | 1 | SUCCEEDED | - |
| 4 Planning | 1 | SUCCEEDED | - |
| 4 Planning (correction of section 7) | 1 | SUCCEEDED | - |
| docs-sync (stage 4, two runs) | 1 each | SUCCEEDED | - |
| 4 architecture NFR-1 wording (DR-17) | 1 | SUCCEEDED | - |
| 5 P0 tasks T-01..T-07 | 1 | SUCCEEDED | - |
| docs-sync (stage 5, P0) | 1 | SUCCEEDED | - |
| 5 P1 tasks T-08..T-22 | 1 | SUCCEEDED | - |
| 5 doc correction (max total arithmetic) | 1 | SUCCEEDED | - |
| 5 P1 remediation (formatter max case) | 1 | SUCCEEDED | - |
| docs-sync (stage 5, P1, two runs) | 1 each | SUCCEEDED | - |
| 5 P2 tasks T-23..T-30 | 1 | SUCCEEDED | - |
| docs-sync (stage 5, P2) | 1 | SUCCEEDED | - |
| 5 P3 tasks T-31..T-35 | 1 | SUCCEEDED | - |
| docs-sync (stage 5, P3 final-scope) | 1 | SUCCEEDED | - |
| 6 Code review (round 1) | 1 | SUCCEEDED | - |
| 6 Code review (bookkeeping correction) | 1 | SUCCEEDED | - |
| docs-sync (stage 6) | 1 | SUCCEEDED | - |

## Decisions (human answers)
- [0 Preflight] Run `git init`? -> Yes
- [0 Preflight] Branch name -> feature/calculate-total-bill; one baseline commit of pipeline config on `main` (2785a7e)
- [G0] Approve
- [G4] Approve. Human accepted the plan and the DR-17 default: NFR-1 is added to the manual verification record lists in architecture 9.2 (verifier bullet), R-1 and 12 (wording only, by architect). T-02 (`npm install --package-lock-only`) still needs the human to approve the permission prompt when it runs.
- [G3] Approve. Human accepted the applied defaults: H-1 file:// not supported, page served over http(s) (requirements NFR-9 and section 7 to be amended); H-2 human runs manual matrix and records it in docs/manual-verification.md, minimum matrix = one Chromium browser, Firefox, Safari if available, plus 320/768/1280 px emulation, other browsers accepted risk; H-3 mobile via DevTools emulation plus static host, real devices a known limitation; H-4 Node dev server accepted (AD-5..AD-8). DR-14 carried into the plan as a constraint on scripts/dev-server.js exports; DR-15..DR-18 passed to the planner as notes.
- [G2] Approve. Docs-sync semantic notes (architecture line 156 "three static files"; section 4 vs 12 Covers mismatches; NFR-9 serving) are passed to design-reviewer rather than reopening Stage 2. Defaults accepted: Q-1 no file:// support (npm start / static host), Q-2 no Enter-key submit, Q-3 CSP ok, Q-4 manual verification record under docs/.
- [G1] Approve (accepts assumptions A-1..A-12 and open-item defaults OI-1..OI-7 as written in docs/requirements.md)

## Assumptions accepted
- Baseline commit used the auto-detected git identity (no user.name/user.email configured).
- `gh` is not installed; Stage 8 Phase B will fall back to manual push/PR commands.

## Docs-sync log
- [0 Preflight] not applicable (no artifacts yet)
- [6 Code review] Verdict Approve with notes: 0 Blocker, 0 Major, 7 Minor (CR-1..CR-7), 4 Suggestion (CR-8..CR-11); no fix loop needed. traceability v11 has a code-review column. Orchestrator reproduced CR-1 (node scripts/dev-server without .js starts nothing, exit 0, silent; npm start unaffected). Untracked human files docs/Claude-documentation.docx and docs/~$aude-documentation.docx must NOT be staged or committed.
- [5 P3] final-scope docs-sync: traceability v10, README (405, .gitignore). 4 doc-wording items still stand (carry to PR Known Limitations unless the human wants them fixed): plan T-24 lists node:path (code/architecture do not); architecture s4 dev-server row names one export, code has five incl. main; plan T-24..T-26 Covers include NFR-8 (architecture 12 removed it); plan T-09 uses 9899999900001n while architecture 9.1 lists 9999899900001n (both cases exist in tests). T-36 (human manual run) and T-37 (optional architect nit) stay Todo. Implementer left a dev-server running on port 18766; orchestrator stopped it.
- [5 P2] traceability.md v9; no code drift. Doc-wording notes (not blocking, for owners/README): plan T-24 lists node:path but code/architecture do not use it; architecture section 4 dev-server row names one export, code has five incl. main; plan T-24..T-26 Covers include NFR-8 though architecture 12 removed it for the dev server; code also accepts --port=<n> and sends Allow: GET on 405 (document in README). Test gaps: main() exit code and 127.0.0.1 bind have no automated test (orchestrator verified live); FR-3 "enabled" not asserted; NFR-3 adjacency and NFR-1 "one result area" not asserted.
- [5 P1] Implementer found an arithmetic error in the approved docs: max total for 999999.99 x 99999 is 99,998,999,000.01 (9,999,899,900,001 cents), not 98,999,999,000.01. Verified by orchestrator with BigInt. Corrected in requirements FR-11, architecture (6 places + revision row) and plan T-13 by their owners; no limits, FR/NFR text or design changed. Orchestrator's G1/G2 validation missed it (numbers were not recomputed). traceability.md v8; 0 unresolved.
- [5 P0] traceability.md v6 (Code/Test cells for existing files only); 0 unresolved. Plan notes for owner: T-02 Blocked? column still says Yes though Done; T-05/T-07 Code file(s) column names a folder, not the file.
- [4 Planning] traceability.md rebuilt twice (v5); plan section 7 corrected by planner for NFR-1/6/8/10 (verified 0 mismatches). 1 semantic item for human: NFR-1 manual record (DR-17): plan includes NFR-1 in docs/manual-verification.md while architecture 9.2/R-1/12 list only NFR-2,3,4,8,9.
- [3 post-G3] 3 mechanical fixes (requirements/architecture/traceability version refs; NFR-9 row); stale wording corrected by owners. Remaining notes for planner: `npm start` named in requirements NFR-9 while architecture says no requirement depends on dev-server (confirm wording, any static host suffices); DR-17 (NFR-1 has a manual row in 9.2 but is not in the manual-record list); DR-14 constraint on dev-server exports; DR-15, DR-16, DR-18 test-helper notes.
- [3 Design review] traceability.md rebuilt from architecture v2 (1 fix). 3 semantic items for human: DR-3 NFR-9 serving mode not in requirements; architecture 9.2 narrows NFR-9/A-7 browser list (H-2); manual NFR verification vs NFR-10 awareness. Formatting: unescaped `|` in `(js|css)` at design-review.md lines 26, 115, 121 (owner design-reviewer). DR-14..18 not yet applied to architecture.
- [2 Architecture] 1 mechanical fix (traceability.md architecture column filled); 0 blocking. Semantic notes for architect: (a) architecture line 156 says "three static files" but section 10 lists more; (b) section 4 "Covers" vs section 12 differ for NFR-7/input-validator, NFR-6/main.js, FR-13/billing-constants; (c) NFR-9 does not state how the page is served while architecture says file:// is unsupported (Q-1).
- [1 Requirements] in sync; 1 mechanical fix (docs/traceability.md created); 0 unresolved. Note: requirements.md line 3 uses `Source:` instead of `Based on` (label only, not changed).
