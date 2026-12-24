# Legal Advisories security review

**Decision — keep the build in a controlled test environment.** This internal engineering assessment covers the local Express and React workspace. It does not certify compliance or assess an external production deployment.

## Changes and verification

- Required Firebase authentication on six previously optional routes covering uploads, document questions, drafting, extraction, suggestions and research. Switched to Firebase Admin token verification and removed token error logging.
- Added a same-origin check and Firebase token gate before live voice provider initialization. Limited the message size and sign-in window. Voice provider streaming has not been tested live.
- Added API no-store, no-sniff, anti-framing, base URI and referrer controls and removed the Express identification header. The content policy does not restrict all scripts.
- Updated dependencies including Firebase, Express and Nodemailer. Production npm audit totals changed from 38 reported findings (4 critical, 18 high, 16 moderate) to zero at the time of testing. This measures known advisories in the dependency graph only.
- Type check, build and local suites passed on Node 26.1. Browser smoke test rendered the signed-out application. Tests used synthetic records. New provider consent, authenticated cloud data access, cloud mail delivery, payments and voice calls were not exercised.
- See the attached test log below. Repeat with the app running on port 3000 using node tests/security.mjs. Run sh scripts/verify.sh and npm audit --omit=dev separately.

## Production gates

1. Keep one isolated deployment and database per firm. Prove tenant isolation, revocation, Firestore and storage rules using test identities. Require identity-provider MFA, SSO, provisioning and deprovisioning before enabling real matters.
2. Restrict browser-local data and logs, implement retention and deletion policies, enforce encryption for active storage, deploy TLS and test independent recovery. Only the backup utility was tested for encryption and restore.
3. Validate consent with authorized Google and Microsoft tenants. Review provider contracts, transfer boundaries and confidential-data handling. Require approval for outbound actions.
4. Test service quotas, production monitoring, audit integrity and incident response. Obtain independent assessment and firm approval before use with client records.

## Local results

```
PASS signed out and headers admin
PASS signed out and headers desk
PASS signed out and headers chat
PASS signed out and headers extract
PASS signed out and headers legal-docs/upload
PASS signed out and headers legal-docs/ask
PASS signed out and headers draft-document
PASS signed out and headers extract-fields
PASS signed out and headers research
PASS signed out and headers suggestions
PASS environment file denied
PASS simulated read, import and expiry Gmail
PASS simulated read, import and expiry Outlook
PASS simulated read, import and expiry Google Drive
PASS owner activation, authorization, settings, audit, revocation, limits, pauses, emergency and refusal handling
PASS personal allowances, rollback and workspace access audit
PASS client / matter, pin, rename, archive, restore and workspace isolation
PASS exact quote, line location, missing quote, unsafe URL, Gemini and OpenAI metadata
Permissions, versions, review, rewards, quotas and redaction passed
PASS PDF, DOCX, role checks, evidence matching, masking, approval, revocation, limits, failures, cancellation and accounting
PASS private matter entries isolated by user and matter
PASS shared daily ceiling
PASS fragmented stream, Unicode, interruption and errors
PASS simulated calendar and OneDrive read, expiration and token separation
PASS Word risk table
PASS tracked Word changes
PASS 200 documents, matched passages, aggregation, failed batch accounting
PASS restricted matter isolation, role change, revoked job and removal
PASS typed scan eng+hin
PASS raster PDF fallback
PASS encrypted backup, restore integrity and overwrite protection
```
