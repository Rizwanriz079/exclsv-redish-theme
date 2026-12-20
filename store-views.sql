-- Run once in Supabase SQL Editor after supabase.sql. Keep exclsv private.
begin;
create or replace view exclsv.products with (security_invoker=true) as
select p->>'id' as product_id,p->>'name' as name,p->>'cat' as category,
(p->>'price')::numeric as price,p->'stock' as stock_s_to_xxl,p->>'img' as cover,
p->'images' as gallery,coalesce((p->>'hidden')::boolean,false) as hidden
from exclsv.records cross join lateral jsonb_array_elements(
case when id='catalog' then data::jsonb else '[]'::jsonb end) as item(p);
create or replace view exclsv.orders with (security_invoker=true) as
select id as record_id,owner as customer_id,data::jsonb->>'id' as order_id,
data::jsonb->>'status' as status,(data::jsonb->>'total')::numeric as total,
data::jsonb->>'paymentMethod' as payment_method,data::jsonb->>'tracking' as tracking,
data::jsonb->'address' as address,to_timestamp((data::jsonb->>'date')::bigint/1000.0) as placed_at,
data::jsonb as details from exclsv.records where id like 'purchase:%';
create or replace view exclsv.order_items with (security_invoker=true) as
select order_id,i->>'name' as name,i->>'size' as size,i->>'qty' as quantity,i as item
from exclsv.orders cross join lateral jsonb_array_elements(details->'items') as t(i);
create or replace view exclsv.order_tracking with (security_invoker=true) as
select order_id,tracking,e->>'status' as status,to_timestamp((e->>'at')::bigint/1000.0) as event_time
from exclsv.orders cross join lateral jsonb_array_elements(details->'events') as t(e);
create or replace view exclsv.returns with (security_invoker=true) as
select order_id,r as request from exclsv.orders cross join lateral jsonb_array_elements(
case when jsonb_typeof(details->'requests')='array' then details->'requests' else '[]'::jsonb end) as t(r);
create or replace view exclsv.carts with (security_invoker=true) as
select id as session_id,owner as customer_id,data::jsonb->'items' as items,data::jsonb->>'total' as total,
to_timestamp(ts/1000.0) as last_seen from exclsv.records where id like 'visit:%' and data::jsonb->'items' <> '[]'::jsonb;
create or replace view exclsv.profiles with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('profile');
create or replace view exclsv.wishlists with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('saved');
create or replace view exclsv.sessions with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('visit','past');
create or replace view exclsv.coupons with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('voucher');
create or replace view exclsv.messages with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('msg');
create or replace view exclsv.expenses with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('expense');
create or replace view exclsv.delivery_checks with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('pincheck');
create or replace view exclsv.referrals with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('invite','ref');
create or replace view exclsv.reviews with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('review');
create or replace view exclsv.stock_alerts with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('watch');
create or replace view exclsv.recent_products with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('recent','seen');
create or replace view exclsv.settings with (security_invoker=true) as
select id,owner,to_timestamp(ts/1000.0) as recorded_at,data::jsonb as details
from exclsv.records where split_part(id,':',1) in ('homeLayout','shopPrefs','clubRules','team');
revoke all on exclsv.products, exclsv.orders, exclsv.order_items, exclsv.order_tracking, exclsv.returns, exclsv.carts, exclsv.profiles, exclsv.wishlists, exclsv.sessions, exclsv.coupons, exclsv.messages, exclsv.expenses, exclsv.delivery_checks, exclsv.referrals, exclsv.reviews, exclsv.stock_alerts, exclsv.recent_products, exclsv.settings from public, anon, authenticated;
commit;
