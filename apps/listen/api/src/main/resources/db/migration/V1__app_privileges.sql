-- listen_migrator, which runs this, owns the schema. The API connects as
-- listen_app, which reads and writes rows and changes nothing else.
--
-- Default privileges cover every table and sequence that listen_migrator creates
-- from now on, so later migrations grant nothing. Flyway's own table already
-- exists, so listen_app cannot read it.
grant usage on schema public to listen_app;

alter default privileges in schema public
  grant select, insert, update, delete on tables to listen_app;

alter default privileges in schema public
  grant usage on sequences to listen_app;
