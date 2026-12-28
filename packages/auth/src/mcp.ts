import type { McpOptions } from '@better-auth/mcp'
import {
  mcpPath,
  oauthAuthorizePagePath,
  oauthConsentPagePath,
  oauthScopes,
} from '@inzpro/domain/modules/identity/oauth'

const timestampFields = { createdAt: 'created_at', updatedAt: 'updated_at' }

const grantFields = {
  clientId: 'client_id',
  userId: 'user_id',
  referenceId: 'reference_id',
}

const tokenFields = {
  ...grantFields,
  sessionId: 'session_id',
  authorizationCodeId: 'authorization_code_id',
  requestedUserInfoClaims: 'requested_user_info_claims',
  expiresAt: 'expires_at',
  createdAt: 'created_at',
}

const schema: McpOptions['schema'] = {
  oauthClient: {
    modelName: 'oauth_clients',
    fields: {
      ...timestampFields,
      clientId: 'client_id',
      clientSecret: 'client_secret',
      clientDiscoveryId: 'client_discovery_id',
      skipConsent: 'skip_consent',
      enableEndSession: 'enable_end_session',
      subjectType: 'subject_type',
      clientCredentialsScopes: 'client_credentials_scopes',
      userId: 'user_id',
      softwareId: 'software_id',
      softwareVersion: 'software_version',
      softwareStatement: 'software_statement',
      redirectUris: 'redirect_uris',
      postLogoutRedirectUris: 'post_logout_redirect_uris',
      backchannelLogoutUri: 'backchannel_logout_uri',
      backchannelLogoutSessionRequired: 'backchannel_logout_session_required',
      tokenEndpointAuthMethod: 'token_endpoint_auth_method',
      applicationType: 'application_type',
      jwksUri: 'jwks_uri',
      grantTypes: 'grant_types',
      responseTypes: 'response_types',
      requirePKCE: 'require_pkce',
      dpopBoundAccessTokens: 'dpop_bound_access_tokens',
      referenceId: 'reference_id',
    },
  },
  oauthResource: {
    modelName: 'oauth_resources',
    fields: {
      ...timestampFields,
      accessTokenTtl: 'access_token_ttl',
      refreshTokenTtl: 'refresh_token_ttl',
      signingAlgorithm: 'signing_algorithm',
      signingKeyId: 'signing_key_id',
      allowedScopes: 'allowed_scopes',
      customClaims: 'custom_claims',
      dpopBoundAccessTokensRequired: 'dpop_bound_access_tokens_required',
      policyVersion: 'policy_version',
    },
  },
  oauthClientResource: {
    modelName: 'oauth_client_resources',
    fields: { clientId: 'client_id', resourceId: 'resource_id', createdAt: 'created_at' },
  },
  oauthRefreshToken: {
    modelName: 'oauth_refresh_tokens',
    fields: {
      ...tokenFields,
      rotatedAt: 'rotated_at',
      rotationReplayResponse: 'rotation_replay_response',
      rotationReplayExpiresAt: 'rotation_replay_expires_at',
      authTime: 'auth_time',
    },
  },
  oauthAccessToken: {
    modelName: 'oauth_access_tokens',
    fields: { ...tokenFields, refreshId: 'refresh_id' },
  },
  oauthConsent: {
    modelName: 'oauth_consents',
    fields: {
      ...grantFields,
      ...timestampFields,
      requestedUserInfoClaims: 'requested_user_info_claims',
    },
  },
  oauthClientAssertion: {
    modelName: 'oauth_client_assertions',
    fields: { expiresAt: 'expires_at' },
  },
}

export const mcpResource = (baseUrl: URL) => new URL(mcpPath, baseUrl.origin).href

export const mcpOptions = ({
  baseUrl,
  adminUrl,
}: {
  readonly baseUrl: URL
  readonly adminUrl: URL
}): McpOptions => ({
  resource: mcpResource(baseUrl),
  loginPage: new URL(oauthAuthorizePagePath, adminUrl).href,
  consentPage: new URL(oauthConsentPagePath, adminUrl).href,
  scopes: oauthScopes,
  clientRegistrationDefaultScopes: oauthScopes,
  clientRegistrationDefaultApplicationType: 'infer',
  allowDynamicClientRegistration: true,
  allowUnauthenticatedClientRegistration: true,
  disableJwtPlugin: true,
  storeTokens: 'hashed',
  storeClientSecret: 'encrypted',
  schema,
})
