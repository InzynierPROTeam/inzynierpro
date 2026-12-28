import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`
    CREATE TABLE users (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      name text NOT NULL,
      email text NOT NULL,
      email_verified boolean NOT NULL DEFAULT false,
      image text,
      private_profile boolean NOT NULL DEFAULT false,
      deletion_requested_at timestamptz(3),
      role text NOT NULL DEFAULT 'user',
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      updated_at timestamptz(3) NOT NULL DEFAULT now(),
      CONSTRAINT users_email_key UNIQUE (email),
      CONSTRAINT users_email_normalized CHECK (email = lower(email)),
      CONSTRAINT users_role_known CHECK (role IN ('user', 'staff', 'admin'))
    )
  `
  yield* sql`
    CREATE TABLE auth_sessions (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      token text NOT NULL,
      expires_at timestamptz(3) NOT NULL,
      ip_address text,
      user_agent text,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      updated_at timestamptz(3) NOT NULL DEFAULT now(),
      CONSTRAINT auth_sessions_token_key UNIQUE (token)
    )
  `
  yield* sql`CREATE INDEX auth_sessions_user_id_idx ON auth_sessions (user_id)`
  yield* sql`CREATE INDEX users_team_idx ON users (role) WHERE role <> 'user'`
  yield* sql`CREATE INDEX users_pending_deletion_idx ON users (id) WHERE deletion_requested_at IS NOT NULL`
  yield* sql`
    CREATE TABLE auth_accounts (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      account_id text NOT NULL,
      provider_id text NOT NULL,
      access_token text,
      refresh_token text,
      id_token text,
      access_token_expires_at timestamptz(3),
      refresh_token_expires_at timestamptz(3),
      scope text,
      password text,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      updated_at timestamptz(3) NOT NULL DEFAULT now(),
      CONSTRAINT auth_accounts_provider_account_key UNIQUE (provider_id, account_id)
    )
  `
  yield* sql`CREATE INDEX auth_accounts_user_id_idx ON auth_accounts (user_id)`
  yield* sql`
    CREATE TABLE auth_verifications (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      identifier text NOT NULL,
      value text NOT NULL,
      expires_at timestamptz(3) NOT NULL,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      updated_at timestamptz(3) NOT NULL DEFAULT now()
    )
  `
  yield* sql`CREATE INDEX auth_verifications_identifier_idx ON auth_verifications (identifier)`
  yield* sql`
    CREATE TABLE oauth_clients (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      client_id text NOT NULL,
      client_secret text,
      client_discovery_id text,
      disabled boolean,
      skip_consent boolean,
      enable_end_session boolean,
      subject_type text,
      scopes jsonb,
      client_credentials_scopes jsonb,
      user_id uuid REFERENCES users (id) ON DELETE CASCADE,
      created_at timestamptz(3),
      updated_at timestamptz(3),
      name text,
      uri text,
      icon text,
      contacts jsonb,
      tos text,
      policy text,
      software_id text,
      software_version text,
      software_statement text,
      redirect_uris jsonb NOT NULL,
      post_logout_redirect_uris jsonb,
      backchannel_logout_uri text,
      backchannel_logout_session_required boolean,
      token_endpoint_auth_method text,
      application_type text,
      jwks text,
      jwks_uri text,
      grant_types jsonb,
      response_types jsonb,
      require_pkce boolean,
      dpop_bound_access_tokens boolean,
      reference_id text,
      metadata jsonb,
      CONSTRAINT oauth_clients_client_id_key UNIQUE (client_id)
    )
  `
  yield* sql`CREATE INDEX oauth_clients_user_id_idx ON oauth_clients (user_id)`
  yield* sql`
    CREATE TABLE oauth_resources (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      identifier text NOT NULL,
      name text NOT NULL,
      access_token_ttl integer,
      refresh_token_ttl integer,
      signing_algorithm text,
      signing_key_id text,
      allowed_scopes jsonb,
      custom_claims jsonb,
      dpop_bound_access_tokens_required boolean,
      disabled boolean,
      created_at timestamptz(3),
      updated_at timestamptz(3),
      policy_version integer,
      metadata jsonb,
      CONSTRAINT oauth_resources_identifier_key UNIQUE (identifier)
    )
  `
  yield* sql`
    CREATE TABLE oauth_client_resources (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      client_id text NOT NULL REFERENCES oauth_clients (client_id) ON DELETE CASCADE,
      resource_id text NOT NULL REFERENCES oauth_resources (identifier) ON DELETE CASCADE,
      metadata jsonb,
      created_at timestamptz(3),
      CONSTRAINT oauth_client_resources_client_resource_key UNIQUE (client_id, resource_id)
    )
  `
  yield* sql`CREATE INDEX oauth_client_resources_resource_id_idx ON oauth_client_resources (resource_id)`
  yield* sql`
    CREATE TABLE oauth_refresh_tokens (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      token text NOT NULL,
      client_id text NOT NULL REFERENCES oauth_clients (client_id) ON DELETE CASCADE,
      session_id uuid REFERENCES auth_sessions (id) ON DELETE SET NULL,
      user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      reference_id text,
      authorization_code_id text,
      resources jsonb,
      requested_user_info_claims jsonb,
      expires_at timestamptz(3) NOT NULL,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      revoked timestamptz(3),
      rotated_at timestamptz(3),
      rotation_replay_response text,
      rotation_replay_expires_at timestamptz(3),
      auth_time timestamptz(3),
      confirmation jsonb,
      scopes jsonb NOT NULL,
      CONSTRAINT oauth_refresh_tokens_token_key UNIQUE (token)
    )
  `
  yield* sql`CREATE INDEX oauth_refresh_tokens_client_id_idx ON oauth_refresh_tokens (client_id)`
  yield* sql`CREATE INDEX oauth_refresh_tokens_session_id_idx ON oauth_refresh_tokens (session_id)`
  yield* sql`CREATE INDEX oauth_refresh_tokens_user_id_idx ON oauth_refresh_tokens (user_id)`
  yield* sql`CREATE INDEX oauth_refresh_tokens_authorization_code_id_idx ON oauth_refresh_tokens (authorization_code_id)`
  yield* sql`
    CREATE TABLE oauth_access_tokens (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      token text NOT NULL,
      client_id text NOT NULL REFERENCES oauth_clients (client_id) ON DELETE CASCADE,
      session_id uuid REFERENCES auth_sessions (id) ON DELETE SET NULL,
      user_id uuid REFERENCES users (id) ON DELETE CASCADE,
      reference_id text,
      authorization_code_id text,
      resources jsonb,
      requested_user_info_claims jsonb,
      refresh_id uuid REFERENCES oauth_refresh_tokens (id) ON DELETE CASCADE,
      expires_at timestamptz(3) NOT NULL,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      revoked timestamptz(3),
      confirmation jsonb,
      scopes jsonb NOT NULL,
      CONSTRAINT oauth_access_tokens_token_key UNIQUE (token)
    )
  `
  yield* sql`CREATE INDEX oauth_access_tokens_client_id_idx ON oauth_access_tokens (client_id)`
  yield* sql`CREATE INDEX oauth_access_tokens_session_id_idx ON oauth_access_tokens (session_id)`
  yield* sql`CREATE INDEX oauth_access_tokens_user_id_idx ON oauth_access_tokens (user_id)`
  yield* sql`CREATE INDEX oauth_access_tokens_authorization_code_id_idx ON oauth_access_tokens (authorization_code_id)`
  yield* sql`CREATE INDEX oauth_access_tokens_refresh_id_idx ON oauth_access_tokens (refresh_id)`
  yield* sql`
    CREATE TABLE oauth_consents (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      client_id text NOT NULL REFERENCES oauth_clients (client_id) ON DELETE CASCADE,
      user_id uuid REFERENCES users (id) ON DELETE CASCADE,
      reference_id text,
      resources jsonb,
      requested_user_info_claims jsonb,
      scopes jsonb NOT NULL,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      updated_at timestamptz(3) NOT NULL DEFAULT now()
    )
  `
  yield* sql`CREATE INDEX oauth_consents_client_id_idx ON oauth_consents (client_id)`
  yield* sql`CREATE INDEX oauth_consents_user_id_idx ON oauth_consents (user_id)`
  yield* sql`
    CREATE TABLE oauth_client_assertions (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      expires_at timestamptz(3) NOT NULL
    )
  `
  yield* sql`CREATE TRIGGER users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TRIGGER auth_sessions_updated_at BEFORE UPDATE ON auth_sessions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TRIGGER auth_accounts_updated_at BEFORE UPDATE ON auth_accounts FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TRIGGER auth_verifications_updated_at BEFORE UPDATE ON auth_verifications FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
})
