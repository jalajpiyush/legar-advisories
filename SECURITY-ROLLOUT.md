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
