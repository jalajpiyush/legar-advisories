# Legal Advisories pilot readiness

Use fictional documents for now. Start with [Tasker](http://localhost:3000/workspace/tasker) after signing in. Create a client and save two document versions in [Document desk](http://localhost:3000/workspace/desk). Select sources, choose Due diligence, inspect the outgoing text and confirm processing. Check each quoted passage against its original, revise, and have a different authorized reviewer decide. Export the draft separately. Approval never sends an email.

## Functionality and evidence

A pass below covers the named check only. The authenticated interface checks used a separate Chromium fixture with fictional records, simulated identity and simulated replies. They did not use your personal accounts. OpenAI tests ran separately against the live service using two fictional contracts and a short chat prompt. The 200-document test used a deterministic test provider.

| Area | Implemented and checked | Remaining work or limits |
|---|---|---|
| 1. UI | Chat reached both edges in six collapsed-sidebar tests at 390, 1280 and 1920 px in light and dark. Checked text preview, removal, reload recovery, failed send recovery, keyboard search and settings filtering. Added practice settings autosave, private mode and reduced-motion styles. | Test native Safari, accessibility, all nested menus, Studio editing and cross-device state. Text drafts use tab session storage. Files must be reattached. Notifications cover assignments. |
| 2. Tasker | Start from chat or Workflows. Checked source selection, queue, processing, notifications, highlighted quotes, cancellation, review and permissions. Batch summaries feed a comparison step. | User chooses the authorized sources. Model outputs need verification. Approval never sends email. No background external delivery. One process, interrupted running jobs fail on restart. |
| 3. Legal workflows | Ten selectable templates cover contract review, chronology, redlining, diligence, research, judgment summaries, client updates, obligations, hearing briefs and billing. Live comparison reached review with both source matches. | Only selection and the comparison flow were exercised. No practice-specific quality or speed claims. |
| 4. Documents | 200 short documents in ten simulated batches plus final synthesis, 200 matched passages. Tested DOCX, PDF, typed Hindi and English OCR, scanned PDF fallback, masking, Word risk tables, tracked edits and rejected changes. Added side-by-side text view. | Maximum 450,000 characters overall, 80,000 per import, 10 MB per file and 12 scanned pages per PDF. Quote highlights use extracted text. Complex layouts, handwriting, original formatting and desktop Word rendering remain unverified. |
| 5. Matters | Document desk → Clients → select an owned client → Create restricted matter. Grant eligible members individually. Checked owner creation, hidden documents, private entries, revoked access and queued job cancellation by access failure. | Use a restricted matter as the Tasker client. A free-text matter name does not restrict access. Prior client files stay shared. Case records, personal notes, local workspace and SQL data have separate scopes. |
| 6. Research | Checked quote matching, line references, missing evidence and safe link filters. Deep research asks for court, decision date, jurisdiction, legislation, contrary authorities and gaps. | Matching text does not verify the holding or legal interpretation. Official and licensed source connectors, subsequent treatment and citation accuracy review remain open. |
| 7. Modes | Checked Tasker entry, local mode selection logic, mode suggestions and file constraints in code. Streaming and interruption tested. | No full live evaluation of every mode. Local mode targets the app server’s local model and skips normal history. This does not guarantee zero infrastructure retention. |
| 8. Firm preferences | Stored firm guidance and scoped playbooks feed assignments. Permission and role changes tested. | Validate outputs with firm reviewers. Versioned policy governance and universal automatic context retrieval remain open. |
| 9. Integrations | Tests simulate Gmail, Outlook, Drive, OneDrive and Google Calendar reads and expiration. Connection status now requires a successful provider read. Word is a file export. | Google and Microsoft OAuth client IDs absent. No live tenant test, write access or automatic sync. Teams, Slack, DocuSign, SharePoint, Clio, iManage and NetDocuments remain outstanding. |
| 10. Security | Owner checks, client roles, restricted matters, workspace audit events, role revocation, masking and encrypted backup round trip passed locally. | Single firm per installation. No verified multi-tenant isolation, production database migration, encrypted active SQLite store, mandatory MFA, SSO, provisioning, retention engine, comprehensive audit, DLP or external assessment. |
| 11. Admin | Verified owner activation, authorization, access changes, budgets, pauses and audit records. Workflows shows submission-day counts, matched passages and turnaround. | No verified multi-firm administration, payment reconciliation, vendor monitoring or full operational telemetry. |
| 12. Analytics | Tested logged usage, time estimates and assignment counts. Admin reports use actual records. | Estimates are self-reported. Validate time and accuracy against manual review. No measured customer savings. |
| 13. Credits | Personal budgets, shared limits, bonuses, rollback and failed batch accounting tested. Tasker shows planned requests and one platform credit on success. | Providers may charge for interrupted requests. Credits are separate from invoices. |
| 14. Rollout | Type checking, production build, twelve offline or synthetic test suites and two opt-in OpenAI checks passed. Local endpoints returned 401 for unauthenticated chat, extraction, desk and admin. | No external pilot or deployment. SQLite emitted an experimental API notice and Vite flagged large output chunks. |

## Repeating checks

Run `sh scripts/verify.sh` on the documented Mac setup. The OCR test uses Devanagari MT and may need language downloads. Live model checks require separate explicit opt-in and incur provider charges. See VERIFICATION.txt for the recorded checks. No real client data is needed.

## Pilot protocol

1. Run one server process per test firm. Interrupted running jobs fail on restart. Use separate test accounts for author, reviewer and excluded user. Test revocation, unauthorized document access, expired tokens, duplicate approvals, interrupted jobs and backup recovery before proceeding.
2. Use ten paired fictional examples each for due diligence, chronology and redlining. Split equivalent tasks between manual and assisted reviewers and alternate who goes first. Count preparation, source checks, corrections and final approval in elapsed work time. Record failures too.
3. Have a supervising lawyer independently compare both outputs to an answer key. Record unsupported statements, material omissions and corrections. Compare median paired minutes saved by workflow. Stop on any cross-client disclosure or unapproved action. Investigate missed critical issues before expansion.
4. Obtain firm security, data handling and practice lead sign-off before any live pilot. Start with one team and staffed review. Disable processing and revoke provider access on incident. Expand only after review quality meets the agreed baseline and measured time improves.

## Verification and recovery

Run npm run lint and npm run build. Run each non-live TypeScript test using node_modules/.bin/tsx and run node tests/backup.mjs. Live tests require explicit opt-in and paid API access. Synthetic OpenAI tests exercised streaming and two-document evidence matching. Connector tests simulate providers. Word verification inspects DOCX XML. Production OAuth and native desktop Word rendering remain unverified.

Set WORKSPACE_BACKUP_KEY through a secret manager to a separate base64-encoded random 32-byte key. Keep the key separately recoverable. Use protected temporary storage as the tool stages plaintext. Supply new destination filenames.

    node scripts/workspace-backup.mjs backup /protected/workspace.db /protected/snapshot.enc
    node scripts/workspace-backup.mjs restore /protected/snapshot.enc /protected/recovered.db

Only SQLite is included. Verify recovered records offline before any cutover. No production backup or restore was run. See QUICKSTART.md and CONNECTIONS.md for local setup.
