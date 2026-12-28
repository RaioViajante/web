-- The two roles and the database, for local development and the tests: the
-- password is not a secret. In production the same statements run once, by hand,
-- with generated passwords (infra/listen/README.md). What listen_app may do
-- inside the database comes from the migrations.
create role listen_migrator login password 'listen';
create role listen_app login password 'listen';
grant listen_migrator to current_user;
create database listen owner listen_migrator;
revoke all on database listen from public;
grant connect on database listen to listen_app;
