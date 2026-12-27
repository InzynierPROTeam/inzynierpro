import { Schema } from 'effect'
import { authClient } from '~admin/lib/auth-client'

import { OAuthClient } from './validation'

export const getOAuthClient = async (clientId: string) =>
  Schema.decodeUnknownSync(OAuthClient)(
    await authClient.oauth2.publicClient({ query: { client_id: clientId } }),
  )

export const answerConsent = (accept: boolean) => authClient.oauth2.consent({ accept })
