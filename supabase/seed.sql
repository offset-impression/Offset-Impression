-- =============================================================================
-- DEMO DATA — LOCAL DEVELOPMENT ONLY
-- Loaded only by `supabase db reset` on a developer machine. Never run this on
-- the live database. Every row is marked is_demo = true and named "[DEMO]".
-- Category names follow the owner's brief; descriptions, specifications and
-- sourcing are placeholders until real information is provided.
-- =============================================================================

insert into public.product_categories (name, slug, summary, sort_order, is_visible, is_demo) values
  ('Garment branding', 'garment-branding', '[DEMO] Labels, hang tags and clothing tags.', 1, true, true),
  ('Packaging',        'packaging',        '[DEMO] Custom boxes and product packaging.', 2, true, true),
  ('Other printing',   'other-printing',   '[DEMO] Other printing arranged on request.', 3, true, true)
on conflict (slug) do nothing;

insert into public.products (category_id, name, slug, summary, sourcing, is_visible, is_featured, sort_order, is_demo)
select c.id, p.name, p.slug, '[DEMO] Placeholder description — replace with real details.', p.sourcing::public.product_sourcing,
       true, p.featured, p.sort, true
from (values
  ('garment-branding', '[DEMO] Hang tags',         'demo-hang-tags',        'in_house', true,  1),
  ('garment-branding', '[DEMO] Garment labels',    'demo-garment-labels',   'in_house', true,  2),
  ('packaging',        '[DEMO] Product boxes',     'demo-product-boxes',    'in_house', true,  1),
  ('packaging',        '[DEMO] Perfume packaging', 'demo-perfume-packaging','in_house', false, 2),
  ('other-printing',   '[DEMO] Partner printing',  'demo-partner-printing', 'partner',  false, 1)
) as p(cat, name, slug, sourcing, featured, sort)
join public.product_categories c on c.slug = p.cat
on conflict (slug) do nothing;
