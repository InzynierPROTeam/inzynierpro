export const mcpPath = '/mcp'

export const mcpScope = 'mcp'
export const offlineAccessScope = 'offline_access'

export const oauthScopes = [mcpScope, offlineAccessScope]

export const oauthAuthorizePagePath = '/oauth/authorize'
export const oauthConsentPagePath = '/oauth/consent'

export const oauthPromptParam = 'prompt'

export const oauthSignInPrompt = 'login'

export const oauthSignatureParams: ReadonlyArray<string> = ['sig', 'exp']

export const oauthSignatureParamPrefix = 'ba_'
