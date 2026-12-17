begin;
create schema if not exists exclsv;
revoke all on schema exclsv from public;
create table if not exists exclsv.records(
 id text primary key, owner text not null, data text not null, ts bigint not null
);
create index if not exists records_owner_idx on exclsv.records(owner);
create index if not exists records_time_idx on exclsv.records(ts desc);
create table if not exists exclsv.photos(
 id text primary key, mime text not null, bytes bytea not null
);
alter table exclsv.records enable row level security;
alter table exclsv.photos enable row level security;
revoke all on all tables in schema exclsv from public;
commit;

