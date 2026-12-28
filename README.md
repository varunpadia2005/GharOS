# GharOS

**[Open the live app](https://gharos-psi.vercel.app/)** · [Inventory](https://gharos-psi.vercel.app/inventory) · [Expenses](https://gharos-psi.vercel.app/expenses) · [Shopping](https://gharos-psi.vercel.app/shopping) · [Family](https://gharos-psi.vercel.app/family)

GharOS helps a household decide how much it can spend today, what to buy and what to cook before groceries expire. It supports Hindi, Bengali and English voice input and spoken briefings.

[![Live GharOS dashboard showing a ₹2,500 balance and ₹116 available today](docs/screenshots/dashboard.png)](https://gharos-psi.vercel.app/)

## Try the Hindi voice demo

1. [Create a home](https://gharos-psi.vercel.app/) and select the ₹2,500 sample budget and हिन्दी. Sign in to use connected features.
2. Choose **Voice entry → Speak now**, say “सब्ज़ी चार सौ पचास रुपये”, then choose **Stop & send**.
3. Ask “आज का बजट कितना है?” to hear the revised budget. With 12 days left and ₹1,100 reserved, the ₹450 purchase leaves ₹2,050 in total and ₹79 available today.

## Screenshots from the live site

Captured with sample household data and a synthesized Hindi microphone input. Click a screenshot for the full image. The page links open the live site and may ask you to sign in.

| [Sign in or create a home](https://gharos-psi.vercel.app/) | [Hindi voice expense](https://gharos-psi.vercel.app/expenses) |
| --- | --- |
| [![Household sign-in screen](docs/screenshots/sign-in.png)](docs/screenshots/sign-in.png) | [![Bulbul speaking the updated balance of ₹2,050](docs/screenshots/voice-expense.png)](docs/screenshots/voice-expense.png) |
| **[Survival Mode](https://gharos-psi.vercel.app/plan)** | **[Fridge Rescue](https://gharos-psi.vercel.app/rescue)** |
| [![Daily spending plan for 12 days](docs/screenshots/budget.png)](docs/screenshots/budget.png) | [![Recipes using paneer, tomatoes and bread](docs/screenshots/rescue.png)](docs/screenshots/rescue.png) |

<details>
<summary>Mobile dashboard</summary>

<a href="docs/screenshots/mobile.png"><img src="docs/screenshots/mobile.png" alt="Mobile dashboard with Hindi briefing and bottom navigation" width="320"></a>

</details>

## Run the full app

On Windows, double-click Open-GharOS.cmd to start without any keys. The launcher opens the first available port from 3150 to 3159. Keep the terminal open. For manual setup, install Node.js 24 and run npm ci once. Run node server.js for local mode, then visit the address printed by the server. The server is required for accounts, shared households and receipt recognition. Opening index.html directly opens the browser-only version. To use AI services, see Connected mode below.

- Choose Create home and set a budget, or opt into the sample budget. Sign in again to recover the same household.
- In Shopping, plan items and mark them bought to record actual costs and optionally restock. Estimates do not reduce the balance.
- In Expenses, search by member or description, filter categories, and export the filtered list. Owners and the original author can correct or void ordinary expenses. Financial corrections do not reverse pantry changes. Meal savings are kept separate.
- In Scan receipt, upload a clear English receipt with one item and price per line. Local Tesseract OCR suggests items and a total. Verify them before confirming. Amounts use whole rupees. Fridge photos without a configured vision provider stay in the browser for manual entry.
- In Fridge Rescue, enter remaining quantities after cooking. Enter 0 to remove an exhausted batch. Confirming updates inventory, balance and savings together.
- Signed-in routes include /inventory, /shopping, /expenses, /plan, /rescue and /family. Browser back, forward and refresh work on these routes.


Start the current Node 24 server with node server.js for local accounts without connected AI. For Sarvam use the Windows launcher below. Restart an older running server first. Visit http://127.0.0.1:3150 and choose Create home. Pick a username and a unique passphrase of at least 12 characters. There is no email recovery. You can start empty or opt into the demo budget. Existing browser-only records stay separate.

In Family choose Invite someone. Give the single-use code privately to a trusted household member. Codes expire in 24 hours. Use Join home from a different browser profile on the same computer, or sign out first. Sessions in the same browser profile share a cookie and last up to 12 hours. A password change signs out other sessions.

- Owner manages the household budget, invitations and access. Removing a member removes the account and retains prior entries.
- Member can record expenses, edit pantry items and confirm savings.
- Viewer can read household data and manage their own profile.
- All signed-in users can see the full household activity history. Household changes refresh approximately every seven seconds while the page is visible. A stale update requires a retry.

The database lives in .gharos/accounts.sqlite. Keep it private and backed up. Passwords are hashed, but household records are stored unencrypted. This is a local single-computer app. Do not expose this server publicly. The standalone HTML runs the browser demo only. Connected AI requires sign-in. Use separate sample data for demos.

# GharOS · Sarvam voice demo

Use Node.js 24 and Chrome on Windows. Double-click Start-GharOS.cmd. The launcher installs missing production dependencies, then reads SARVAM_API_KEY from the environment or .env. Without either it asks for a hidden key for this session. Keep the terminal open and use the browser tab that opens automatically. The key stays on the local server. Do not share .env or record the key.

1. Sign in or create a home with the example budget. Choose हिन्दी and check for Sarvam AI next to the orb. The label indicates configuration only.
2. Click the orb, click Speak now, allow microphone access, say “आज का बजट कितना है?” and click Stop & send.
3. Show the Saaras v4 transcript and the Bulbul v3 spoken reply. The initial sample is ₹2,500 remaining and ₹116 available today.
4. Say “सब्जी 450 रुपये” to try an expense. A simple label and numeric amount logs immediately. Review more complex entries before confirming.

Audio is sent to Sarvam for transcription. Reply text including budget amounts goes to Sarvam for voice synthesis. Budget answers and totals use local calculations. Complex expenses may use the Sarvam text model. Browser voice is available without a key. GharOS.html alone runs in browser mode and does not demonstrate Sarvam. The connected demo requires internet and a valid key with speech access.

Run npm ci and npm test for browser checks. voice.test.js uses synthetic audio and simulated Sarvam responses. It does not verify a live account.

# GharOS
Ghar ka hisaab. Ghar ki bachat.

Open GharOS.html in Chrome for the sample family. Settings resets the demo. Storage is local to the browser and origin. The file and server versions have independent data.

## Connected mode
Use Node 24, run npm ci, then npm start and open http://127.0.0.1:3150. Optional .env entries are SARVAM_API_KEY for extracting items and totals from voice transcripts or typed entries, and OPENAI_API_KEY for fridge photos. Restart after changing keys. Never commit .env. The server binds to loopback only. Speech recognition may send audio to the browser vendor. Use sample receipts without personal information. Receipt scanning runs on the local server. Selecting a fridge photo with vision enabled sends it to OpenAI. Browser speech and playback depend on installed voices, microphone permissions and network availability.

## Demo
1. Open Survival Mode. The sample family needs to stretch ₹2,500 across 12 days. ₹1,100 is reserved, leaving ₹116 today. The final eight days get one extra rupee each.
2. In Voice entry, type or say “Milk 1 L, Atta 2 kg ₹160”. Review quantities and confirm. Cancel at the duplicate warning to skip buying or accept to see ₹2,340 remaining.
3. Switch profiles in Family and inspect the ledger. Open Fridge Rescue and estimate paneer toast against a ₹320 order. Enter ₹30 extra to see ₹290 avoided. Confirm only after cooking. Correct pantry quantities manually and view confirmed savings on Overview.
4. Select Hindi or Bengali and play the briefing. The language setting controls speech and briefing text only.

The local parser recognizes a small grocery vocabulary. Recipes use keyword matching, not portion forecasts. The daily plan suggests one dish or restocking per day. It cannot guarantee enough food. Savings are self-reported and exclude prior pantry costs.

Run npm test with Chrome installed. Run npm run build after source changes to refresh GharOS.html.

## Living dashboard
Open Voice entry, tap Speak now, and say “sabzi 450”. Simple label-plus-amount entries log immediately with a 12-second Undo. Typing the same phrase and choosing Read entry uses the same path. Browser speech recognition needs a supported browser, microphone access and sometimes a network connection. Use localhost if the browser blocks file permissions.

Enable weather asks for location only when selected. The browser sends rounded coordinates to Open-Meteo every 15 minutes until disabled or reloaded. The local sky updates every minute using 06:00 and 18:00 until local sunrise and sunset are available. A rooster appears from 05:00 until 08:00 local time.

Confirming a meal with positive savings adds a leaf once per calendar day. A missed day breaks the streak. Each 30 leaves starts another plant. Previous undated savings cannot be counted toward a streak.

Tests use simulated microphone transcripts and weather responses. Run npm run build before npm test.

## Public demo

The deployed site is https://gharos-psi.vercel.app/. It is a separate installation with no imported local accounts. Use sample household data for this demo. Hosted receipts are processed by the server and are not saved as images. Browser speech may use a browser vendor service. Connected AI is optional and requires server-side project configuration.

The Vercel build generates public/index.html from the browser app. vercel.json maps the account, photo and speech routes to api/gateway.js. The legacy gateway stores SQLite in a private Blob. Configure PostgreSQL using the migration steps below. Never point a preview deployment at production storage.

## Install on a phone

Open the HTTPS deployment in Chrome on Android and select Install GharOS on the sign-in screen or under More. On iPhone use Safari, Share, Add to Home Screen. A local preview works at localhost on the same computer. A phone requires an HTTPS origin. Once the worker finishes installing, the local demo opens offline. Shared accounts, household changes and connected voice require a connection. The worker caches only public app files.

## Managed PostgreSQL cutover

Use Node 24. The migration reads credentials only from the process environment. Use a trusted secret manager to supply them to the migration process. Never put them in source, shell history, build output or browser code.

1. Prepare a dedicated managed PostgreSQL database with TLS, backups and a role allowed to create the gharos schema. Use a separate test database to rehearse. For an empty test database only, run `npm run migrate -- --empty`. For an offline SQLite copy use `npm run migrate -- --sqlite path/to/copy.sqlite`. Run only one mode per destination.
2. Before moving live data, deploy this version with `GHAROS_MAINTENANCE=1` and block old deployment URLs that can still write. Wait for in-flight requests to finish. Keep a private backup of the Blob. Do not run the import during builds.
3. Supply the private source `BLOB_READ_WRITE_TOKEN` and destination direct `DATABASE_URL` to the trusted migration process. Run `npm run migrate -- --blob`. It reads households-v1.sqlite, checks SQLite integrity, imports all four tables, checks counts and restores ID sequences in one transaction. The destination schema must not exist. A repeated import refuses to overwrite data. If the connection drops during commit, inspect the destination before retrying.
4. Compare the reported totals to the source. Test sign-in, family roles and balances privately before reopening writes. Set the pooled TLS `DATABASE_URL` (or `POSTGRES_URL`) and `GHAROS_STORAGE=postgres` for production. The flag prevents fallback to Blob if credentials disappear. Remove maintenance mode and redeploy. Remove the legacy Blob credential from runtime after verification. Keep backups private.
5. Before new writes, rollback can restore the original Blob deployment. After PostgreSQL receives changes, freeze writes and recover PostgreSQL or reconcile changes first. Never silently switch to an outdated snapshot.

Local `node server.js` uses SQLite by default and PostgreSQL if the process has a database URL. The test suite uses temporary sample accounts and embedded PostgreSQL. It does not certify a hosted provider, network or production connection.

Vercel is connected to this GitHub repository. Pushes to `main` trigger production builds for [gharos-psi.vercel.app](https://gharos-psi.vercel.app/). Do not upload a local database, .env or working directory archives.
