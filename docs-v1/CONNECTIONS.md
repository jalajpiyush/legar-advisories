# Legal Advisories · Account connections

## Configure a local test

1. Register a Google OAuth web client. Add `http://localhost:3000` as an authorized JavaScript origin, enable Gmail API, Google Calendar API and Google Drive API, and configure consent for test accounts. The app requests `gmail.readonly`, `calendar.events.readonly` or `drive.readonly` separately. These permissions cover the mailbox or drive, even though the interface imports one selected item. Check Google's verification requirements before public release.
2. Register a Microsoft single-page application for the Microsoft account types you support. Set the SPA redirect URI to `http://localhost:3000/oauth-return.html`. Allow delegated Microsoft Graph `Mail.Read` and `Files.Read` and configure consent. The app uses the common authority with an interactive account picker.
3. Add the public Google client ID as `VITE_GOOGLE_CLIENT_ID` and Microsoft application ID as `VITE_MICROSOFT_CLIENT_ID` in a private local .env file. Set `GEMINI_API_KEY` or `OPENAI_API_KEY` on the server only. Never put client secrets or AI keys into a VITE variable. For a hosted build register the matching HTTPS origin and redirect URI, then rebuild with the client IDs.
4. Run `npm ci --ignore-scripts` and `npm run dev`. Sign in to Legal Advisories. Open Apps → Connected accounts, connect a test provider, search or choose Show recent and attach one non-confidential item. Confirm that it appears as a removable attachment before sending. Test Disconnect and reconnect separately for each account.
5. For document checks, ask for a verbatim quote of 24–500 characters and check the extracted text line in Sources to check. For public research, turn on Web sources under Response style and inspect each linked page. A provider link does not prove that a legal claim is correct.

## Scope

The Google and Microsoft integrations read data for the current dashboard session. Provider tokens are held in memory. Reloading or leaving chat ends the local session. Disconnect removes local access. Revoke grants through the provider to remove previously approved permissions. The picker lists up to 10 Gmail messages, 12 Outlook messages or 20 supported Drive files per search. Gmail needs a plain-text message part. Google Docs export to text. PDF, DOCX and text files are supported up to 10 MB. Email attachments, automatic sync, unattended delivery and mailbox writes are outside this version.

Client labels, custom skills, history, document excerpts included in answers and matter names can persist in local browser storage. The matter name goes into the model request. Connected items are read by the browser before you send them. Sending passes their contents to the app server and AI provider. Web sources may send derived queries to search providers. Use non-confidential test data until access, storage, retention and provider terms have been reviewed. The app's existing standard chat logging remains enabled for ordinary text conversations. Use Incognito to omit those chat logs.

## Verification

`npx tsx tests/chat-tools.ts` checks grouping, scopes, source metadata and quote matching. `npx tsx tests/accounts.ts` checks provider response handling using fixtures. Neither test accesses a real account. Live provider consent, real search responses and AI citation quality require separate tests.

Provider references include [Google token authorization](https://developers.google.com/identity/oauth2/web/guides/use-token-model), [Gmail](https://developers.google.com/workspace/gmail/api/guides/list-messages), [Drive](https://developers.google.com/workspace/drive/api/guides/manage-downloads), [MSAL](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/initialization) and [Microsoft Graph](https://learn.microsoft.com/en-us/graph/api/user-list-messages?view=graph-rest-1.0).

## Linked identity option

When a dedicated public client ID is absent, the app can request a read-only grant through an already linked Firebase Google or Microsoft identity. The provider must be enabled, the site authorized and the relevant APIs available. Use the same account as your sign-in. This path expires locally after 30 minutes or earlier if rejected by the provider. The first read verifies access. A configured ID alone never establishes a live connection.

For a separate work account use the dedicated public IDs in the server environment and restart the app. Do not enter client secrets. In chat select Connected accounts, choose a service and approve its popup. Verify a non-confidential test item, disconnect and confirm the item picker clears. Repeat separately for all five services.

[Google OAuth setup](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid) · [Microsoft SPA configuration](https://learn.microsoft.com/en-us/entra/identity-platform/scenario-spa-app-configuration)
