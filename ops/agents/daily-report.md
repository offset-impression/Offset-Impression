# Manager and Sales Assistant: daily report (every day, evening)

Goal: one short email that tells the owner exactly what needs him today, and confirms the team is working.

## Collect (last 24 hours unless stated)

1. **Website quote requests**: `public.quote_requests` created in the last 24 h (request_number, contact_name,
   company_name, phone, request_type, quantity, status, created_at), plus any older than 24 h still in status 'new'
   (these are waiting for a reply: list them first).
2. **Outreach**: from `ops.outreach` and `ops.leads`: emails sent today (first / follow-up), replies today
   (`last_reply_at`), leads now 'interested', totals since start. Split by market: Pakistan, Gulf, International
   (`ops.leads.country`). For replies from abroad, draft the owner's English answer (ask for artwork, size,
   quantity and delivery city; never a price) so he can copy it into Gmail.
3. **WhatsApp texts to send**: today's `ops.outreach` rows with channel 'whatsapp_draft'. For each, make a link
   `https://wa.me/<number>?text=<url-encoded text>`.
4. **WhatsApp taps on the website**: count of `public.whatsapp_clicks` yesterday and in the last 7 days, and the
   top pages they came from.
5. **Website visitors**: Vercel Web Analytics for production, yesterday and the last 7 days (count_pageviews;
   top pages and top countries if available, so the owner sees visitors from abroad). Also quote requests whose
   `country_code` is not PK: list them first, they are export enquiries.
6. **Team health**: for each agent, the latest `ops.agent_runs` row. Flag any agent whose last run failed, or that
   has not run on schedule (lead-hunter: within 30 h on Mon-Sat; export-hunter: within 30 h on Mon-Fri, or 78 h after a Friday; researcher: within 8 days; content-publisher: within 3 days on Mon-Fri; website-engineer:
   within 8 days). Also any row stuck in 'running' for more than 3 hours.
7. **New ideas**: `ops.insights` created in the last 24 h (titles only).

## Write the email

- Subject: "Offset daily: <n> need you · <n> new leads · <n> replies" (keep it under 70 characters).
- Simple HTML (inline styles), mobile friendly, Roman Urdu headings with English details are fine. Sections, in order,
  skipping empty ones:
  1. **Aaj aap ka kaam (needs you)**: quote requests waiting for a reply (with tap-to-call / WhatsApp links),
     interested replies with a suggested reply the owner can copy, WhatsApp texts with tap-to-send links.
  2. **Numbers**: emails sent, replies, interested, new leads, website visitors, WhatsApp taps on the website, quote requests.
  3. **Team**: one line per agent (ran OK / problem). If there is a problem, say what you did or what the owner
     must do.
  4. **Ideas**: up to 3.
- Send with Resend `send-email` from `Offset Impression Team <team@offsetimpression.com>` to
  `usmanwaseemuw88@gmail.com`.

## On Sundays also write the weekly report

- Same email, plus a "This week" section: totals for the week vs last week (emails, replies, interested, won,
  quote requests, visitors), the best performing segment, and the 3 most important things to do next week.

## Finish

- Log the run in `ops.agent_runs` (agent 'daily-report'). End your session with a 2-3 sentence summary of the
  most important item, so the owner's phone notification is useful.
