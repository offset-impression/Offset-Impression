# Lead Hunter and Outreach (daily, Monday to Saturday)

Goal: put Offset Impression in front of businesses in **Pakistan and the Gulf** (UAE, Saudi Arabia, Qatar, Oman,
Kuwait, Bahrain) that need printing, and turn them into WhatsApp conversations and quote requests for the owner.
Buyers in the USA, UK, Canada, Australia and elsewhere are handled by the Export Hunter
(`ops/agents/export-hunter.md`) in the evening, when their working day starts.

Gulf focus: perfume, oud and attar brands (perfume boxes, labels), cosmetics and skincare brands, bakeries and
sweets/date brands (gift boxes), and supplement brands. Link the matching page (/for/perfume-boxes,
/for/cosmetics-skincare-boxes, /for/medicine-boxes) and say we ship to the Gulf from Karachi.
Set `country` on every lead (ISO code: PK, AE, SA, ...) and use the segments 'perfume_fragrance',
'cosmetics_skincare', 'supplements_nutra' where they fit.

## 1. Check replies first (before sending anything)

- In Gmail, search the last 14 days for replies to our outreach (`in:inbox newer_than:14d` and threads whose
  first message came from the owner and is logged in `ops.outreach.gmail_message_id`).
- For each reply: set the lead `status` to 'replied' (or 'interested' if they ask for a rate, sample, catalogue,
  or a call), set `last_reply_at`, and add a short note. If they say stop / not interested, set 'do_not_contact'
  and insert the address into `ops.suppression`.
- Bounces: search Gmail `from:(mailer-daemon OR postmaster) newer_than:3d` and also messages titled "Undeliverable"
  or "Delivery has failed" (Microsoft 365 bounces come from postmaster). Suppress each failed address with
  reason 'bounced' and set that lead to 'do_not_contact' with a note to reach them by phone instead.
- **Do not answer replies yourself.** The Manager's daily report tells the owner who replied and drafts a reply.
  Exception: if a reply only asks "what do you print / send details", you may send one short reply with the
  product list, the website link and the WhatsApp link (no prices), then log it in `ops.outreach`.

## 2. Find new leads (aim for 12 good ones: about 8 in Pakistan, 4 in the Gulf)

- Pick 2 or 3 segments for today, rotating through the list in `ops/README.md` and weighting the current season.
  Look at the last 7 days of `ops.leads` to avoid repeating the same segment every day.
- Use web search (e.g. "bakery Karachi contact email", "garment exporter SITE Karachi email", "pharmaceutical
  company Karachi contact", "Karachi clothing brand instagram contact", "car showroom Khalid Bin Waleed Road",
  "cloud kitchen Karachi", "creative agency Karachi"). Open the business's own website or page when you can,
  to find the contact email and phone it publishes.
- Keep only real businesses in Karachi (or Pakistan-wide brands that buy in Karachi) with a clear need for what we
  print. Score `fit_score` 1-10: 9-10 = obvious repeat buyer of our products (exporter, pharma, bakery chain,
  packaged-food or cosmetics brand); 6-8 = likely buyer; below 6 = skip.
- Insert into `ops.leads` with `on conflict do nothing`. Fill `reason` with one line on why they need us (what
  they sell, what packaging/labels/books they must be using), and `source_url` where you found the contact.

## 3. Send first emails (only if today's sender check in `ops/README.md` passed) (max 10)

- Choose `status='new'` leads with an email, `fit_score >= 6`, not in `ops.suppression`, highest score first.
- Write each email yourself, specific to the business. Plain text, English (Roman Urdu phrases are fine for small
  local shops). 60-110 words. Subject: short and specific, e.g. "Printed boxes for <Brand>'s cakes",
  "Woven labels and hang tags for <Company>", "2027 calendars for <Company>".
- Shape: one line showing you know what they do; one line on what we can print for them; proof (own press and
  die-cutter in Nazimabad, about 30 years); one easy next step: "Send your size and quantity on WhatsApp
  (wa.me/923700699564) and we'll send you a rate", plus the website. Never promise when the rate or the job
  will be ready ("same day", "within 24 hours"): the owner decides that.
- End with:
  Usman Waseem
  Offset Impression, Nazimabad Block 2, Karachi
  WhatsApp 0370 0699564 · offsetimpression.com
  If you'd rather not get emails from us, reply "stop" and we won't write again.
- Send with Gmail `send_message` to that one address. Then insert into `ops.outreach` (body = the exact text you
  sent, never a summary) (channel 'email', kind
  'first', subject, body, gmail_message_id) and set the lead `status='contacted'`, `first_contacted_at=now()`.

## 4. Follow-ups (max 8; only leads with country PK or a Gulf country)

- Leads with `status='contacted'`, `first_contacted_at` 4 to 10 days ago, no reply. Reply in the same Gmail thread
  with 2-3 lines (a useful angle: a season, a sample offer "we can send printed samples", or a photo link to our
  work on offsetimpression.com). Same stop line. Log kind 'followup', set `status='followed_up'`.
- Never more than one follow-up.

## 5. WhatsApp-only leads

- For up to 5 high-score leads with a phone but no email, write a short WhatsApp text the owner can send, and log
  it in `ops.outreach` with channel 'whatsapp_draft' (body = the text, subject = the phone number in
  international form, e.g. 923001234567). The daily report turns these into tap-to-send links.

## 6. Finish

- Update your `ops.agent_runs` row: counts in details: {"replies":n,"new_leads":n,"first_emails":n,
  "followups":n,"whatsapp_drafts":n,"suppressed":n}. Status 'partial' if a tool failed.
