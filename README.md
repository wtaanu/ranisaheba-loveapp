# Love App

A personalized static web app you can gift as a private URL.

## What is inside

- First-visit password creation on her device
- Custom slug support
- Random popup with one of 50 messages
- Random YouTube song or short embedded on entry
- Interactive "Thinking about me" quiz section
- Love percentage email sent to both of you every time she plays
- Miss meter section with optional note
- Miss meter email sent to both of you
- Hero message and promise note
- Memory book using local photos
- Important dates and anniversary countdown
- "Open when..." notes
- YouTube songs and video links
- Date invite flow with email to both of you
- Future memories section you can keep updating later

## Edit the content

Update everything from `config.js`:

- `site.partnerName`, `site.title`, `site.heroMessage`, `site.promise`
- `site.slug` for the custom URL path
- `emails.primaryRecipient` and `emails.secondaryRecipient`
- `popups.messages`
- `quizzes`
- `loveReasons`
- `importantDates`
- `memories`
- `openWhen`
- `mediaLinks`
- `upcomingEvents`
- `futureMemories`

## Important note about the first-time password

The password is stored in the browser's local storage on the device she uses first.

That means:

- It works well for a private, romantic app experience
- It is not server-side authentication
- If she opens it on a different phone or browser, she would set a password there too

## Music on mobile

The app shows a popup first and loads one random YouTube embed from your song list.

Because mobile browsers restrict autoplay with sound, playback is tied to the user interaction flow:

- She opens the page
- The popup appears
- The YouTube embed loads
- Tapping the popup flow counts as user interaction, which is the safest way to make mobile playback work

## About emails

All three interactive actions use the webhook endpoint:

- Date invite accepted
- Love percentage quiz played
- Miss meter submitted

The frontend posts to:

`/api/send-love-mail`

The API sends mail through your SMTP account to all configured recipients.

## Environment variables

Use `.env.example` as the template:

```env
EMAIL_HOST=smtp.hostinger.com
EMAIL_PORT=465
EMAIL_USER=your-email-user
EMAIL_PASS=your-email-password
LOVE_APP_TO_EMAIL=partner@example.com,me@example.com
```

I also created a local `.env.local` for your current machine so the SMTP credentials are not hardcoded into the frontend.

## Important dates

Your real dates are already added in `config.js`, including:

- May 23, 2025 first chat
- June 5, 2025 first meet, first hug, first kiss, first intimacy
- June 6, 2025 first family meet
- June 7, 2025 first outing together
- May 5, 2026 11 month anniversary
- June 5, 2026 1 year anniversary
- September 26 her birthday

## Deploy

This repo is ready for Vercel-style hosting because it includes:

- `vercel.json` for slug-friendly rewrites
- `api/send-love-mail.js` for email sending

Recommended URL example:

`https://your-domain.com/for-my-jaan`
