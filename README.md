# GharOS · Sarvam voice demo

Use Node.js 24 and Chrome on Windows. Double-click Start-GharOS.cmd. The launcher installs missing production dependencies, then reads SARVAM_API_KEY from the environment or .env. Without either it asks for a hidden key for this session. Keep the terminal open and visit http://127.0.0.1:3150. The key stays on the local server. Do not share .env or record the key.

1. Choose हिन्दी and check for Sarvam AI next to the orb. The label indicates configuration only.
2. Click the orb, click Speak now, allow microphone access, say “आज का बजट कितना है?” and click Stop & send.
3. Show the Saaras v4 transcript and the Bulbul v3 spoken reply. The initial sample is ₹2,500 remaining and ₹116 available today.
4. Say “सब्जी 450 रुपये” to try an expense. A simple label and numeric amount logs immediately. Review more complex entries before confirming.

Audio is sent to Sarvam for transcription. Reply text including budget amounts goes to Sarvam for voice synthesis. Budget answers and totals use local calculations. Complex expenses may use the Sarvam text model. Browser voice is available without a key. GharOS.html alone runs in browser mode and does not demonstrate Sarvam. The connected demo requires internet and a valid key with speech access.

Run npm ci and npm test for browser checks. voice.test.js uses synthetic audio and simulated Sarvam responses. It does not verify a live account.

# GharOS
Ghar ka hisaab. Ghar ki bachat.

Open GharOS.html in Chrome for the sample family. Settings resets the demo. Storage is local to the browser and origin. The file and server versions have independent data.

## Connected mode
Use Node 24, run npm ci, then npm start and open http://127.0.0.1:3150. Optional .env entries are SARVAM_API_KEY for extracting items and totals from voice transcripts or typed entries, and OPENAI_API_KEY for photos. Restart after changing keys. Never commit .env. The server binds to loopback only. Speech recognition may send audio to the browser vendor. Use sample receipts without personal information. Selecting a photo in connected mode submits it for recognition. Browser speech and playback depend on installed voices, microphone permissions and network availability.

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
