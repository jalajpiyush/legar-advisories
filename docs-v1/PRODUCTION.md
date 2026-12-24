# Legal Advisories release candidate

Public website and invitation-only workspace for one test firm. No deployment has been made. This package is for staging with synthetic documents until the controls below have been validated. Keep the local development server private.

## Hosting

Use one continuously running Node 26 service with HTTPS at a trusted reverse proxy and a persistent, encrypted volume. Do not serve the repository, build directory or database as static files. Only dist contains public assets. Do not use a static-only deployment or run multiple workers against the same SQLite file. Rolling restarts can interrupt active assignments. Drain the queue before replacing the instance and make an encrypted backup per RELEASE-14.md.

## Configuration

- Use a dedicated Firebase project. Replace firebase-applet-config.json with its public web configuration before building. Enable the chosen authentication providers, authorize the release domain, set up the matching Firestore database, and provision the server identity through workload identity or an external Google credentials mount. Never put private credentials in the web configuration.
- At runtime set NODE_ENV=production, PUBLIC_ORIGIN to the HTTPS origin without a trailing slash, ADMIN_UIDS to comma-separated Firebase administrator IDs, WORKSPACE_UIDS to invited member IDs, OPENAI_API_KEY in the hosting secret store and DESK_DB to an absolute path on a protected writable volume outside the public folder. Leave ADMIN_KEY_FILE unset. HOST defaults to loopback and PORT to 3000. In a container use HOST=0.0.0.0 behind the proxy. Configure TRUSTED_PROXY only for trusted proxy addresses with sanitized forwarded headers. Otherwise requests can share one rate limit.
- With the same administrator and member environment variables run node scripts/invite-rules.mjs. This writes build/firestore.rules with the private allowlist. Validate the generated rules in the Firebase emulator with an invited user and an excluded user before deploying them to the corresponding database. Never deploy the original template to a public service. Regenerate and redeploy on every membership change. Disable unused Firebase services and restrict storage separately. API invitation checks alone do not secure direct Firebase access.
- Google and Microsoft public client IDs are build-time settings described in CONNECTIONS.md. Verify each consent flow. Confirm the destination mailbox and demo request handling before enabling SMTP. Confirm ownership of legaladvisories.in or update canonical URLs, contact addresses and public metadata before release. Review policy text, pricing, claims and analytics consent with the operator.
- Run npm ci --ignore-scripts, npm run lint, npm run build, node tests/production.mjs and npm start from the application root with the production environment configured. The smoke test runs a temporary server and database. The optional Dockerfile builds from the same source. Mount /data writable by the node user and route traffic to port 3000. Health checks use /api/health and verify process availability only.

## Launch decision

The build, local regression suites, invite policy checks, clean Node runtime installation and production HTTP checks passed. No public domain, TLS, Firebase rules deployment, real sign-in, payment processing, voice session, live provider consent, Docker run or third-party assessment was verified in this release. Billing and live voice are intentionally blocked on production servers. Do not advertise those features as available. Check SECURITY-REVIEW.md for outstanding requirements including MFA, retention, monitoring and independent review. Test backup restoration, provider outages, access revocation and organization isolation in staging before admitting real clients.

## Studio PDF release

The authenticated PDF route sends draft text to the workspace server. Local printing uses an isolated document in the browser. Select Print locally and Save as PDF to avoid sending the draft for rendering. Disable browser-provided headers and footers and select A4. The Delhi-inspired preset uses 14 pt Times New Roman where installed, 1.5 spacing, 40 mm sides, 20 mm top and bottom, and 12 pt single-spaced Markdown block quotes. See the [Delhi High Court e-filing materials](https://delhihighcourt.nic.in/web/e-filing) and check current registry requirements before filing.

For direct downloads install sandbox-capable Chrome or set CHROME_PATH to Chromium. The container includes Chromium and substitute fonts. Verify availability of licensed Times New Roman and required language fonts on the deployment server before relying on its output. Do not disable the browser sandbox. Exercise both profiles with node_modules/.bin/tsx tests/pdf.ts. The PDF preset does not configure Word or automatically validate content, annexures or court acceptance.
