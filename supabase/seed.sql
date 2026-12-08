-- =============================================================================
-- OFFSET IMPRESSION — development seed data (LOCAL / STAGING ONLY)
--
-- Categories are the six service lines defined by the business.
-- Products below are PLACEHOLDERS for development. They describe no real
-- capability, specification, material, certification, price or turnaround.
-- They are active here so the workflow can be exercised locally. Never load
-- this file into production; real products come from OFFSET IMPRESSION.
-- =============================================================================

insert into public.service_categories (slug, name, sort_order) values
  ('packaging-studio',               'Packaging Studio',                      10),
  ('commercial-print-studio',        'Commercial Print Studio',               20),
  ('panaflex-printing',              'Panaflex Printing',                     30),
  ('medical-pharmaceutical-cartons', 'Medical and Pharmaceutical Cartons',    40),
  ('garment-labels',                 'Garment Labels',                        50),
  ('sticker-product-labels',         'Sticker and Product Labels',            60)
on conflict (slug) do nothing;

-- One placeholder product per category, with a neutral enquiry form that asks
-- only for information every print job needs. Real options (materials,
-- finishes, sizes) must come from the business.
with form as (
  select '[
    {"key":"quantity","label":"Quantity required","type":"number","required":true,"min":1},
    {"key":"size","label":"Finished size","type":"dimensions","required":false,"unit_options":["mm","cm","in"]},
    {"key":"description","label":"Describe what you need","type":"textarea","required":true,"max_length":2000},
    {"key":"required_by","label":"Date you need it by","type":"date","required":false}
  ]'::jsonb as f
)
insert into public.products (category_id, slug, name, summary, enquiry_form, is_active, sort_order)
select c.id, 'sample-' || c.slug, '[DEV SAMPLE] ' || c.name || ' enquiry',
       'Development placeholder. Replace with real product content before launch.',
       form.f, true, 10
from public.service_categories c, form
on conflict (slug) do nothing;
