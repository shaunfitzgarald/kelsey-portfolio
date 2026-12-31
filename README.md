# kelseysinclaire.com

Kelsey Sinclaire Stephenson's site: a petal animation that illustrates her career, an AI assistant that answers
questions about her résumé, and a scheduler that books time on her Google Calendar.

| Part | Where |
| --- | --- |
| Facts used by the page **and** the assistant | `src/content/profile.ts` |
| Petal shapes and animation (three.js) | `src/petals/` |
| Assistant: Gemini through Firebase AI Logic | `src/assistant/` (`prompt.ts` holds the rules) |
| Fallback answers when the AI can't be reached | `src/assistant/resumeAnswers.ts` |
| Booking backend (Cloud Functions) | `functions/` (`slots.js` holds working hours) |

## Run it locally

    npm install && npm --prefix functions install
    echo 'VITE_USE_EMULATORS=true' > .env.development.local
    echo 'CALENDAR_ID=' > functions/.env.local
    npm run emulators   # terminal 1: booking backend, no real calendar
    npm run dev         # terminal 2: http://localhost:5173

Tests: `npm test` and `npm --prefix functions test`.

## Deploy

Firebase project: `kelsey-portfolio-667eb`. Hosting: Firebase Hosting (https://kelsey-portfolio-667eb.web.app).

    npm test && npm run build
    firebase deploy --only hosting      # the site
    firebase deploy --only functions    # the booking backend

Two git-ignored files are needed. Without the first, the build has no AI chat or booking.

- `.env.production.local`: the names in `.env.example`. Get the values from `firebase apps:sdkconfig WEB`, and the
  App Check site key from `gcloud recaptcha keys list`.
- `functions/.env.kelsey-portfolio-667eb`: `CALENDAR_ID=<Kelsey's calendar ID, usually her Gmail address>`.

### Already set up

AI Logic (Agent Platform Gemini API, request telemetry off), App Check with a reCAPTCHA Enterprise key limited to
the site's domains, the Calendar API and both booking functions. For local work with real AI, use an App Check debug
token. Don't add `localhost` to the key.

### Still to do

1. **Calendar.** In Google Calendar, Kelsey shares her calendar with
   `118532937802-compute@developer.gserviceaccount.com` and allows "Make changes to events". Until then no times are offered.
2. **Domain.** At Porkbun, change these records and leave the Proton Mail MX and TXT records alone. Then remove the
   domain from Vercel and delete `vercel.json`.

   | Host | Remove | Add |
   | --- | --- | --- |
   | (blank) | A `216.198.79.193` | A `199.36.158.100` |
   | (blank) | | TXT `hosting-site=kelsey-portfolio-667eb` |
   | `www` | CNAME `4561c2f9ae8e717b.vercel-dns-017.com` | CNAME `kelsey-portfolio-667eb.web.app` |

3. **Cost.** Set a budget alert, and lower the AI Logic per-user rate limit from its default of 100 requests a minute.

## Good to know

- **Change the AI model** without a deploy: set `assistant_model` in Firebase Remote Config. The default is `gemini-3.8-flash`, and
  `gemini-3.5-flash-lite` takes over when it's busy. On 30 December 2026 the newer `gemini-helium` and
  `gemini-4-hydrogen` refused almost every request for lack of capacity, so test before switching.
- **Meeting hours**: weekdays 9 to 4 Pacific, 30 minutes, 24 hours' notice, 3 weeks ahead. Kelsey blocks any other
  time, holidays included, by adding a busy event to her calendar.
- **Visitors don't get an email.** They see a confirmation with calendar links. Kelsey gets the event with their
  email address, and sends the call link herself.
- **To cancel a meeting**, delete the calendar event *and* its document in the Firestore `bookings` collection.
  The time stays blocked until both are gone.
