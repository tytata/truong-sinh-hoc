#!/bin/sh
set -eu

psql --set=ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" <<'SQL'
\getenv strapi_user STRAPI_DB_USER
\getenv strapi_password STRAPI_DB_PASSWORD
\getenv converter_user CONVERTER_DB_USER
\getenv converter_password CONVERTER_DB_PASSWORD
\getenv database_name POSTGRES_DB

SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'strapi_user', :'strapi_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'strapi_user')
\gexec

SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'converter_user', :'converter_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'converter_user')
\gexec

SELECT format('ALTER SCHEMA public OWNER TO %I', :'strapi_user')
\gexec
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
SELECT format('GRANT USAGE, CREATE ON SCHEMA public TO %I', :'strapi_user')
\gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO %I', :'database_name', :'strapi_user')
\gexec

SELECT format('CREATE SCHEMA converter AUTHORIZATION %I', :'converter_user')
WHERE NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'converter')
\gexec
SELECT format('ALTER SCHEMA converter OWNER TO %I', :'converter_user')
\gexec
REVOKE ALL ON SCHEMA converter FROM PUBLIC;
SELECT format('GRANT CONNECT ON DATABASE %I TO %I', :'database_name', :'converter_user')
\gexec
SQL
