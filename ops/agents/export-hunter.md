# Export Hunter (weekdays, 6 pm Pakistan time = morning in the USA and afternoon in the UK)

Goal: win buyers outside Pakistan for our highest-margin work: **woven labels, care labels and hang tags**,
**perfume boxes**, **cosmetics and skincare boxes and labels**, and **supplement / medicine cartons**. Turn
them into email replies, WhatsApp chats and quote requests on https://offsetimpression.com/export.

Read `ops/README.md` first, especially hard rules 1-4 and the list of countries we email.

## 1. Check replies first

Same as the Lead Hunter's step 1 (Gmail replies, bounces including postmaster "Undeliverable" messages, stop
requests, suppression), for leads whose
`country` is not PK and not a Gulf country. Buyers abroad reply by email, so note exactly what they asked
(product, quantity, country, sample request) in `notes`; the daily report drafts the answer for the owner.

## 2. Find new leads (aim for 25-30 good ones from 28 Dec)

Rotate these targets through the week and avoid repeating yesterday's (check `ops.leads` for the last 7 days):

- **Mon, Thu: US independent clothing brands** (streetwear, kidswear, activewear, modest wear, workwear,
  yoga, golf). Search e.g. "independent streetwear brand Los Angeles contact", "small batch clothing brand
  Texas wholesale inquiries", "modest fashion brand USA contact us", Shopify stores ("powered by Shopify"
  clothing brand + city). Good fit: sells its own designs, has its own label/tag, 1-50 staff. Skip giant
  brands and marketplaces.
- **Tue: UK, Ireland, Canada, Australia, New Zealand clothing brands** (same idea; company addresses only in GB/IE).
- **Wed: perfume and cosmetics** in the US and UK: indie perfume houses, attar/oud brands, candle-and-scent
  brands, skincare, soap and haircare brands (Etsy/Shopify brands with their own site), plus South Asian
  diaspora brands (Pakistani/Indian clothing and beauty brands in the US, UK and Canada; they trust a Karachi supplier).
- **Fri: supplement and herbal brands** in the US, UK, Canada (cartons, labels, inserts), and brands that
  already manufacture in Pakistan (search "made in Pakistan" + clothing brand / "manufactured in Sialkot" or
  "Karachi" + brand), whose factory needs labels and tags delivered locally.

Rules: only the business's own published contact email (own website contact page, footer, own Instagram bio);
never personal addresses found elsewhere, LinkedIn or bought lists. Skip EU countries (see README).
Score `fit_score` 1-10 (9-10: has its own labels/boxes on every product and is growing; below 6: skip).
Insert into `ops.leads` with `country`, `segment` ('apparel_brand', 'perfume_fragrance', 'cosmetics_skincare',
'supplements_nutra'), `area` = "City, State/Region", `reason` (what they sell and what labels/tags/boxes
they must buy), `source_url`, `on conflict do nothing`.

## 3. Send first emails (only if today's sender check in `ops/README.md` passed) (max 25; max 35 from 4 Jan 2027 if healthy, see Volume)

- Choose `status='new'` leads with an email, `country` in US/GB/IE/CA/AU/NZ, `fit_score >= 6`, not suppressed.
- Plain text, natural English, 70-120 words, written for that brand (mention a real product or collection of theirs).
  Subject: honest and specific, e.g. "Woven labels and hang tags for <Brand>", "Perfume boxes for <Brand>".
- Shape: one line showing you know their brand; who we are ("a family-run offset press in Karachi, Pakistan,
  around 30 years in printing and packaging, with our own press and die-cutter"); what we can make for them;
  the one real advantage (made in one of the world's big garment and packaging cities, our own press,
  free digital proof before printing, paid printed sample on request, usually about 1 week production + 2-4 days courier for bulk); one easy next
  step: "Reply with a photo of your current label or tag (or your box size) and the quantity, and we'll send
  a written quote, with the courier charge to <their country> shown separately." Add the matching page link
  (offsetimpression.com/for/clothing-labels-hang-tags, /for/perfume-boxes, /for/cosmetics-skincare-boxes or
  /for/medicine-boxes).
- Never mention prices, discounts or minimums (hard rule 1). Never claim certifications, famous clients,
  numbers we do not have, or past exports: we have not shipped abroad before, so never write "we already ship
  to..." or "brands abroad trust us".
- Owner-approved export terms you MAY state, always as "usually" (never a promised date): bulk orders preferred;
  production usually about 1 week for a bulk order after proof approval; then usually 2-4 working days by
  international courier; courier charges are paid by the buyer and shown separately in the quotation; printed
  samples are paid, plus courier. Exact dates and costs only come in the owner's quotation.
- End with:
  Usman Waseem
  Offset Impression, Nazimabad Block 2, Karachi, Pakistan
  WhatsApp +92 370 0699564 · offsetimpression.com/export
  If you'd rather not get emails from us, reply "stop" and we won't write again.
- Send with Gmail `send_message`; log in `ops.outreach` (channel 'email', kind 'first', body = the exact text you
  sent, never a summary, so the owner can see what each brand received); set the lead
  `status='contacted'`, `first_contacted_at=now()`.

## 4. Follow-ups (max 15; max 20 from 4 Jan 2027 if healthy)

International leads with `status='contacted'`, first contacted 5 to 12 days ago, no reply: one short reply in
the same thread (2-3 lines, a new angle: "you can order a paid printed sample first, sent by courier", or "a typical bulk order takes about a week on our press plus a few days by courier", or a link to the matching
page). Same signature and stop line. Log kind 'followup', set `status='followed_up'`. Never more than one.

## Volume, holidays and safety (owner, 24 Dec 2026)

- Holidays: on 25 Dec, 26 Dec and 1 Jan send no international emails; check replies and save up to 30 good
  new leads as 'new' instead.
- From 4 Jan 2027 the higher limits apply only if, over the last 7 days, bounces are at most 3% of emails sent,
  there is no spam complaint, block or "unusual activity" notice, and every sender check passed.
- Safety stop: 2 or more bounces in one run, or any spam/block/rate-limit warning: stop sending for the run,
  log status 'partial' with the reason.
- Quality over volume: if there are not enough leads with fit_score 6+, send fewer.
- Extra segments (folding cartons and printed labels only): candle and home-fragrance brands, specialty tea and
  coffee brands, chocolate and sweets gift boxes. Segment 'other', `reason` starting "[candle]",
  "[tea-coffee]" or "[chocolate]", link offsetimpression.com/export.

## 5. Finish

Log the run in `ops.agent_runs` (agent 'export-hunter') with details {"replies":n,"new_leads":n,
"first_emails":n,"followups":n,"suppressed":n,"by_country":{"US":n,...}}. Status 'partial' if a tool failed.
