-- International lead hunting: record each lead's country and allow the export segments
-- (clothing brands abroad, perfume, cosmetics and supplement brands).
alter table ops.leads
  add column country text not null default 'PK' check (country ~ '^[A-Z]{2}$');

alter table ops.leads drop constraint leads_segment_check;
alter table ops.leads add constraint leads_segment_check check (segment in (
  'bakery_sweets','restaurant_food','online_brand','garment_exporter','pharma_cosmetics',
  'car_showroom','corporate_office','school','clinic_lab','design_agency','printer_trade','retail_shop',
  'apparel_brand','perfume_fragrance','cosmetics_skincare','supplements_nutra','other'));

create index leads_country_idx on ops.leads (country, status);
