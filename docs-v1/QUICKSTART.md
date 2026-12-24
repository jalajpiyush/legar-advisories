# Legal Advisories

Use Node 24.12+ or 26 with npm. Run these commands inside the extracted app directory on Apple silicon with Python 3.11 installed.

```sh
npm ci --ignore-scripts
sh training/local.sh
```

Open [chat](http://localhost:3000/dashboard), [Document desk](http://localhost:3000/workspace/desk) or [court deadlines](http://localhost:3000/workspace/compliance). Sign in using Firebase. The local launcher reuses or installs MLX and the pinned Qwen model in sibling folders named ml and model. Keep those folders private. Initial setup needs a network connection. Stop with Ctrl+C.

## Administration

Open [Administration](http://localhost:3000/workspace/admin) and sign in with the intended owner account. Confirm the account shown. For first-time local setup, open the private file `../legal-data/admin-key.txt` on the server and paste its contents into the activation form. The server binds the owner to the signed-in Firebase UID and removes the key after activation. Never share the key or include the data folder in a release. For managed deployments configure the server environment variable ADMIN_UIDS as a comma-separated list of trusted Firebase UIDs. Listed administrators have the same privileges as the local owner. Use an isolated database per deployment.

The portal shows accounts seen by chat and desk, daily usage and feedback, shared workspace metadata, configured service flags and admin actions. It controls chat availability, routing, style, daily credits, reward caps, account-specific extra credits and member revocation. These controls cover the chat endpoint and desk editor. Other AI tools, provider credentials, Firebase sign-in and payment processing have separate controls. The portal excludes chat text and client document contents. Service flags describe configured variables, not live connectivity.

The emergency response is a rule-based aid for some first-person reports of harm. It is free even if chat is paused. It cannot detect every emergency or contact responders. Basic intake templates also handle selected local topics and some unhelpful model replies. Check guidance with local counsel. Examples of reference material include the [Indian emergency response service](https://www.mha.gov.in/scheme/dial-112-emergency-response-support-system-erss) and Cornell Wex on [negligence](https://www.law.cornell.edu/wex/negligence) and [breach of contract](https://www.law.cornell.edu/wex/breach_of_contract).

## Models and privacy

The included LoRA adapter adjusts the communication style of mlx-community/Qwen2.5-0.5B-Instruct-4bit. It trained for 64 steps on 60 authored examples. Six separate examples gave validation loss of 4.078 before training and 1.910 afterward. These measurements assess text prediction. No legal accuracy evaluation has been performed. The local assistant can omit information, invent details and truncate answers. Check every output. It supports one generation at a time with 3,072 input tokens and up to 384 output tokens. Older messages can drop out of context. It has no web access.

Cloud API keys take priority over local inference. Leave both model keys unset for local chat. Other AI tools may require cloud configuration. To train again activate the MLX environment, set LOCAL_LM_MODEL to the model directory and run `sh training/train.sh`. This replaces the adapter. Training uses only examples.py. Ratings record the account, date, reply ID, vote and bonus. Training never reads the ratings or client files.

## Workspace

- Each account gets 20 credits daily at midnight UTC. Successful chat and editor responses cost one each. Either rating on a reply earns one credit for the first three unique ratings that day. These credits have no cash value. Billing and other AI tools use separate controls.
- Under Clients create a client, choose Manage client access and enter the exact Firebase account ID your teammate sees on their Clients tab. Check it with them first. Owners grant or revoke roles. Editors save and submit drafts. Reviewers and owners can approve another author's pending version or request changes. Refresh to see updates. Restoring puts a copy in the editor. Save it as a new version. Client access applies only to shared desk documents.
- Compare and Redact work on pasted text and TXT, CSV and MD files. Redaction exports plain text only. Review every copy for missed private details. Search includes chats, cases, generated drafts, shared documents and file names. Local text file search covers the first 150 KB.
- Deadlines are entered manually and stored in this browser. Use the device time zone. Alerts require an open workspace and desktop alerts require permission. For a separate reminder import the calendar file and check the one-hour alarm in your calendar. Verify dates independently.
- Core server data lives in ../legal-data/workspace.db by default. Set DESK_DB to a private persistent path outside the web root when running a separate instance. This is single-server SQLite without application-level encryption. Keep development data synthetic. Before real client use, configure encrypted storage, backups, retention, account controls and review the Firestore rules in your own Firebase project. The local launcher disables server Firestore by default. Client authentication and Firestore still use the supplied project configuration. Rules have to be deployed separately.
- For cloud mode configure credentials privately and run `npm run dev`. See [Connections](CONNECTIONS.md). Email, calendar, payment and cloud AI services need their own accounts.

## Verification

```sh
npm run lint
npm run build
npx tsx tests/admin.ts
npx tsx tests/accounts.ts
npx tsx tests/chat-tools.ts
LOCAL_LM_MODEL="$PWD/../model" LOCAL_LM_PYTHON="$PWD/../ml/bin/python" npx tsx tests/desk.ts
```

The account connection tests use simulated providers. Desk tests use isolated SQLite and run a live local drafting check when both model variables are set.
