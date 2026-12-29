# Delalpha security and reliability rollout

This draft targets the Cloudflare Pages Functions API, existing Vite UI and Firestore. Changes are not a production deployment.

## Dependencies before rollout

- Configure `FIREBASE_SERVICE_ACCOUNT_JSON` as an encrypted **server-only** Pages secret for the correct Firebase project using a dedicated service account with only necessary Firestore permissions. Never commit the credential or expose it in Vite/client settings. AI quota and PayU checkout now intentionally return 503 without it.
- Preview with a **separate test Firebase project**, test payment merchant, and capped provider keys. Verify Firestore rules with the Firebase emulator, including profile creation, ownership, and denied counter/plan writes. Deploy the rules and revised frontend/API in a coordinated maintenance window; older clients cannot write counter fields or save cloud records without revisions.
- Review existing user quota data for tampering before enabling enforcement. The previous rules allowed owner writes. Reconcile legacy PayU payments, particularly pending orders, through PayU's transaction-status dashboard before rollout. New activation requires a matching server-created order and durable transaction record; it does not silently activate older checkout orders.
- Verify your PayU account's production hash and callback variants, payment confirmation/status API, coupon policy and refunds in a test merchant. This patch checks signed responses and matching stored orders, not an independent PayU settlement lookup. Express billing remains disabled in production private beta.
- OpenAI is required for linked web research and scanned document analysis. Linked annotations are **not** independent legal claim verification; official-authority classification and semantic citation verification still require a curated jurisdiction-aware knowledge base and an evaluated verification pipeline.
- Browser PDF extraction covers at most 50 pages, 40,000 characters and four image-only pages; DOCX raw-text extraction omits embedded images and layout. The UI reports truncation. Cloudflare handles prepared scan images; Express currently rejects scans explicitly.
- Cloud sync rejects stale revisions instead of silently overwriting records. Local cache remains available; reload/review the latest remote version before retrying a conflict. Automatic conflict reconciliation and deletion tombstones are not implemented. A shared browser must not be treated as an isolated data vault; prefer separate browser profiles and devices for sensitive client material.
- The Cloudflare health endpoint advertises desk/PDF capabilities honestly. Persistent workspace/desk functionality and server PDF generation are not implemented in Pages. Express uses a different model, with static plan defaults, and is not a drop-in replacement for Pages.
- The existing unlimited/trial/admin plan policy remains. Per-request quota limits are not a hard currency budget. Use provider project spending caps, rate limits and usage monitoring; do not infer that ₹2,500/year includes model inference.

## Local regression checks

Run `node --test tests/cloudflare-regression.test.mjs` with Node 24 (no secrets or network). Then run `npm ci`, `npm run lint`, `npm run build` and exercise the browser on a test environment. Test two accounts, two browser tabs, payment callbacks and document uploads with non-confidential fixtures. Never use real client files for verification.

Do not merge until all staging checks pass.

## Preview setup (only the Preview environment, never Production)

The PR's Cloudflare preview originally reported missing AI and Firestore credentials. A successful preview deployment is not sufficient for an authenticated end-to-end test.

1. Create a dedicated test Firebase project, e.g. a project ID distinct from `legal-advisories`. Enable Firestore in the default database and the test sign-in method. Deploy these rules to **that test project only**. Register a Firebase web app for the test project and authorize the specific preview hostname if needed.
2. For the Cloudflare Pages **preview build**, set `VITE_REQUIRE_STAGING_FIREBASE=true` and `VITE_FIREBASE_CONFIG_JSON` to the test project's public Firebase web app configuration JSON (apiKey, authDomain, projectId, appId and optional public Firebase fields). Do not put a private key or a service-account JSON in a VITE variable.
3. For the Cloudflare Pages **preview Functions runtime**, set `REQUIRE_STAGING_FIREBASE=true`, `FIREBASE_PROJECT_ID` to the exact same test project, and the encrypted secret `FIREBASE_SERVICE_ACCOUNT_JSON` for a least-privilege service account belonging to that test project. Keep all private credentials in the provider dashboards, not GitHub, chat, or browser code.
4. Add a dedicated, capped `OPENAI_API_KEY` as a preview-only secret. If payment testing is needed, add the PayU test merchant credentials and test endpoint only; do not use live payment credentials.
5. Rebuild/redeploy the preview. Before signing in, inspect `/api/health`. Confirm `stagingRequired: true`, `stagingValid: true`, the exact test `firebaseProjectId`, and `trustedUsageConfigured: true`. The health endpoint checks config shape/project only, not actual IAM permissions. Confirm the public web app config matches the test project too.
6. Use synthetic documents and two test accounts. Check PDF/DOCX/scans, legal citations, quota races, account switching, conflicts, and PayU test transactions. Do not sign in with real clients or use real client records.

The preview switches are opt-in, not set automatically by this PR. Until the isolated config is supplied, the old default Firebase project still applies; **do not sign in to the unconfigured preview**. The frontend guard rejects missing/production config when enabled; the Functions guard rejects missing/production project IDs before auth or data access. The service-account project is checked on trusted quota/payment writes.

The non-deploying Delalpha verification workflow runs the security regression suite and a separate npm build/lint job. The local equivalent is `npm run test:security` with Node 24 (no dependencies, network or secrets required for the test suite). Existing hosting-provider PR previews can independently rebuild when commits are pushed.

## Checkout compatibility checks

The full build on the prior revision passed but TypeScript exposed an obsolete browser activation import. The PayU frontend now uses the same-origin `/api/payu/create-order` response, retains every signed UDF field, validates the account, callback origin, gateway and displayed price, and never replays a payment proof from browser storage. A redirect is not a receipt; the UI confirms success only for a matching server-recorded payment identifier and active plan. Pending/unconfirmed status must not prompt duplicate payment. A guarded staging deployment requires `PAYU_BASE_URL=https://test.payu.in` on the server and accepts only the PayU test form action on the frontend. Use test credentials, never live merchant credentials, in Preview.

The expanded offline regression suite covers the checkout response contract and staging gateway restriction. These tests do not access PayU or charge a payment method. A full typecheck and live sandbox settlement verification remain mandatory.
