---
description: Run a documentation sync pass at any time (README, CHANGELOG, traceability, docs/*).
argument-hint: [final-scope | stage-scope <stage>]
---

Delegate to the `docs-sync` subagent in `$ARGUMENTS` mode (default `final-scope`). Apply mechanical fixes, report semantic conflicts, rebuild `docs/traceability.md`, and print the DOCS-SYNC REPORT.
