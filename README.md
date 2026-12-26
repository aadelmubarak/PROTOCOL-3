# TokenTap: digital walk-in queue

Scan, get a token, and wait your turn from anywhere.

**Live app: https://tokentap-seven.vercel.app** (press "Try the live demo"). The site and its database both run in Mumbai, close to the people who use it.

TokenTap replaces paper tokens at clinics, hospitals, ration shops and college offices. Visitors scan a QR code and get a live token on their phone, with no app, login or phone number. Staff run the queue from one screen, and a waiting room screen shows and speaks the token being served.

> Built by team **CodeX** for Protocol 03 "Hostile Takeover", Round 2. Based on an anonymized concept assigned by Code Variant (CV-P03-049).

## What it does

| Who | Features |
| --- | --- |
| Visitor | Join by QR with a typed or **spoken** nickname, live token and people ahead, wait estimate, alert at three people ahead, **ask by voice**, **walk-back alert**, let others go first, leave the queue, English / Hindi / Telugu / Tamil / Malayalam |
| Staff | Login, call next, served, skip, recall, priority with a required reason, add walk-ins who have no phone and print their slip, pause with a reason, stop new tokens, activity log |
| Admin | Everything staff can do, plus staff logins and today's summary (served, skipped, average wait, busiest hour) |
| Waiting room | Now serving and next tokens, QR code to join, spoken announcements |

## What is new here

- **I need help now.** Someone who feels worse taps one button. The staff screen turns red and sounds until a person answers, and the visitor sees who is coming. If nobody answers in 45 seconds, the page says so. It always shows 112, gives no medical advice and never changes the order by itself.
- **Will I be seen today?** Staff set a closing time. People see whether they are likely to be seen **before they join**, not after hours of waiting. If the day ends first, everyone keeps their place for when the counter opens again.
- **Honest waits.** The page shows a range such as "18 to 22 min" and how often past ranges here were right. The range is worked out from real waits at that counter.
- **A queue record your phone can check.** Anyone can read every call, skip and priority by token number. Each entry is sealed with a code made from the one before it, and each phone keeps the code from when its visitor joined. If an entry is changed or removed later, that phone says the record does not match.
- **My questions.** Choose or write what to ask while waiting. It appears when you are called, and never leaves the phone.
- **Forgotten people.** Staff see a flag on anyone waiting much longer than they were told.
- **Ask your token.** Tap once and ask "How long do I have to wait?" in English, Hindi, Telugu, Tamil or Malayalam. TokenTap answers in the language chosen on the page. If none was chosen, it detects the language that was spoken. The answer is built only from the live queue, so it cannot make anything up. **Read it to me** does the same without speaking. This is for people who find talking easier than reading.
- **Say my name.** People who cannot type can speak their name to join. It is written in English letters so staff can read it, and spoken back so the visitor can check it.
- **Walk-back alert.** Say you are 5, 10 or 20 minutes away. The phone tells you when to start back, using the live wait, not just when three people are left.
- **I need more time.** Running late? Let the next two people go first and keep your token, instead of being skipped.
- **Honest pauses.** Staff pause for a break, an emergency or a technical problem. Every phone and the waiting room screen show why and for how long, and waits include the pause.
- **Walk-in slip with a QR code.** Someone without a phone gets a printed token. A relative can scan it and follow the same place in the queue.
- **Spoken calls with names.** The waiting room screen says each token and name in the language chosen on that screen, using Sarvam AI voices.

## Design

- **The picture is the data.** The visitor's page shows a clinic with the queue walking towards it. The number of people in front of your figure is your real place, so it can be understood without reading. It draws up to seven people; the number shows the rest.
- **One arc of tickets.** On the waiting room screen, calling a token turns the arc and that ticket grows into the centre.
- **Your turn is hard to miss.** The whole phone screen changes colour.
- Motion follows the device's "reduce motion" setting and nothing loops. The type is Anek, an Indian family that matches across all five scripts. The illustration is drawn in code for this project.

## Demo steps (about 3 minutes)

1. Open the home page and choose **Try the live demo**. It creates a private sample clinic: A-01 to A-07 served at 3 minutes each, A-08 at the counter, A-09 to A-13 waiting.
2. Open **Join as a visitor** and enter a nickname. You get **A-14, 6 people ahead, about 18 min**. Try another language and turn on alerts.
3. Open **Staff console**. Choose **Priority** on a waiting token and enter "Clinical priority". It moves ahead and the reason is logged.
4. Under **Add a walk-in**, enter a name. The visitor gets **A-15** without a phone, and a slip to print. Scan its QR code with any phone.
5. Open **Waiting room screen** and turn on voice. In the console, choose **Served, call A-…** and watch all the screens update. **Served** alone leaves the counter free, for a break.
   Coming back to the home page reopens the same clinic. **Start again with a new clinic** makes a separate queue.
6. On A-14's phone, tap **Ask about my token** and say "How long do I have to wait?" or "मुझे कितनी देर इंतज़ार करना होगा?". Then choose **10 min** under "How far away will you wait?".
7. In the console, choose **Emergency** under **Pause the counter**. The reason appears on the phone and the waiting room screen. Choose **Resume now**.
8. When A-14 has three people ahead, its phone shows the alert.

## Run it locally

You need Node.js 20.9 or newer.

```bash
npm install
npm run keys     # writes a session secret and push keys to .env.local
npm run dev      # http://localhost:3000
```

With no `DATABASE_URL`, development uses an in-memory Postgres (PGlite), so there is nothing else to install. Its data is lost when the server stops.

For a real database, put a Postgres connection string in `.env.local` as `DATABASE_URL`, then run `npm run db:setup`. For spoken announcements in all five languages, add a `SARVAM_API_KEY`. See `.env.example` for every variable.

```bash
npm test         # queue rules, against a real Postgres engine
npm run typecheck
npm run lint
```

## How it works

Next.js 16, React 19, TypeScript, Tailwind CSS, Motion, Postgres, Web Push.

- `sql/schema.sql`: tables and the two functions that change a queue. Each locks the counter's row first, so two staff tapping at once cannot call two people or issue the same number.
- `lib/queue.ts`: every queue read and write. `lib/estimate.ts`: the wait formula.
- `lib/voice.ts`: asks Sarvam AI (Bulbul v3) for each announcement once and saves the clip for a day, so repeats are instant and free. The token number and nickname are sent to Sarvam to be spoken.
- `lib/assistant.ts`: works out what a visitor asked, with word rules in five languages, and writes the answer from the live queue. Sarvam AI (Saaras v3) turns speech into text.
- `app/api/`: the server endpoints. `app/c/[slug]/`: join, staff and waiting room pages. `app/t/[secret]/`: the visitor's token.

**Wait estimate** = people ahead × average service time of the last 10 people served. The person at the counter counts as ahead. Until someone is served, it uses the minutes entered at setup. Time left in a pause is added.

**Order:** recalled visitors, then priority, then token number.

**Live updates** use short polling every 2 to 5 seconds. Phones refresh at once when they wake or reconnect, and the place in the queue lives on the server.

## Privacy and security

- The only visitor detail stored is a nickname, plus a push address if they turn on alerts.
- Each token has a random private link. Only its hash is stored. Visitors see their own token and public queue numbers, never other people's names on a screen.
- The waiting room voice says the nickname with the token. The join page says so first, and any nickname works. Clips are kept for one day, and nobody can fetch a name's clip before that person is called.
- Voice questions and spoken names are sent to Sarvam AI to be understood, and the page says so. TokenTap does not store the recording. Each token gets 30 questions, and each counter 60 spoken names in 10 minutes, which limits cost and misuse. Digits are removed from spoken names, so a phone number is never saved.
- The demo makes a separate sample clinic each time, with its own random passcode. Only the person who started it can show that passcode, and it opens nothing else. Real counters never show theirs.
- Passcodes are hashed with scrypt, logins lock for 5 minutes after 5 wrong tries, and the server checks the role and the counter on every staff request.
- Only staff decide priority, and the reason is always required and logged.

- Calls for help and written priority reasons are never in the public record. It says that priority was given, not why.

## Limits

- "I need help now" works only while a staff console is open. It does not replace emergency services.
- The queue record shows whether entries were changed after a phone joined. It cannot show whether staff pressed the right button or had a fair reason.
- The range uses a fixed guess until 8 waits are known. The sample clinic's past waits are made up.

- Estimates are not guarantees, and the visitor page says so.
- On iPhones, alerts with the page closed need the site added to the Home Screen. The on-page alert works everywhere.
- Without a Sarvam key, or if Sarvam is unreachable, announcements use the voices installed on the device, which may not include every language.
- Speech recognition can spell a name differently. The visitor can correct it before joining.
- Voice questions need a microphone and a Sarvam key. They understand questions about the wait, who is being served, needing more time and leaving. Anything else gets the token's status.
- The Hindi, Telugu, Tamil and Malayalam text has not yet been reviewed by native speakers.
- Each counter has one queue. Several counters sharing a queue is future work.

## What we kept, simplified and improved

- **Kept:** the full flow in the brief: setup, join, wait, alert, call, serve.
- **Simplified:** polling instead of a realtime service, so it runs on any Postgres. No SMS.
- **Improved:** voice questions, walk-back alerts, spoken calls, explained pauses, a daily summary and a one-tap demo.

## Use of AI tools

This project was built during the event with Claude Code (Anthropic), which wrote most of the code, user did the test and deployment of the solved problem statement by doing various research.
