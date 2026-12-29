# GharOS v3 Hackathon Edition

Choose Create home and enable the sample budget. Use a test account and sample transactions. The local demo runs on browser speech and local rules. For the full connected demo use a signed-in household on a server with SARVAM_API_KEY supplied through its process environment. Restart the server and sign in again after changing server configuration. Never paste keys into the dashboard.

## Two-minute walkthrough

1. Select Hindi and open Voice entry. Ask “आज का बजट कितना है?” to hear the daily allowance.
2. Say “आज 500 का पेट्रोल और 250 का लंच किया”. Check the two amounts and categories before confirming. For a browser-only demo type “petrol 500 and lunch 250”.
3. Open Monthly report. Check the biggest category and the effect of a hypothetical 20% reduction in a flexible category. Read aloud plays the summary. The comparison uses this month to date and the full previous month.
4. Ask “क्या मैं 500 रुपये खर्च कर सकता हूँ?” Show how the daily allowance changes without recording a purchase.
5. Open Fridge Rescue. Select an available meal, check ingredients, enter the order you would have placed and extra costs, then confirm. Return to Savings impact to see the change. These are self-reported avoided costs, separate from projected cuts.
6. Create a savings goal and set money aside. This reduces spendable balance without counting as consumption. Add a bill due today to show the reminder. Mark paid only clears the reminder. Record expenses and update bill allocations separately.

## How the assistant works

Saaras transcribes speech and Bulbul reads replies. Simple phrases use fast rules. Longer utterances can use Sarvam chat to extract intent and proposed expenses. The model cannot submit a transaction. Explicit short entries such as “sabzi 450” post immediately with Undo. Review model-extracted amounts before confirming. Sarvam Translate can translate report summaries into Hindi and Bengali. The app falls back to local report templates if translation fails or changes the digit sequence.

The assistant sends audio, requests and spoken or translated content to Sarvam for connected features. Use hypothetical data for public demonstrations. Financial health is an in-app planning indicator. Tap the score for its calculation. Reminders are visible in the app and do not send background notifications.

Run node build.js and npm test after code changes. Automated speech tests simulate the microphone and provider. Before recording, check a signed-in account on the target deployment for live speech, intent extraction, translation and playback with the actual subscription.
