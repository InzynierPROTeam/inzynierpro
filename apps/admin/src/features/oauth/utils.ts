import {
  oauthPromptParam,
  oauthSignatureParamPrefix,
  oauthSignatureParams,
  oauthSignInPrompt,
} from '@inzpro/domain/modules/identity/oauth'
import { getRouteApi } from '@tanstack/react-router'

export const consentRouteApi = getRouteApi('/_authenticated/oauth/consent')

const isSignature = (name: string) =>
  oauthSignatureParams.includes(name) || name.startsWith(oauthSignatureParamPrefix)

export const authorizationUrl = (apiUrl: URL, search: string) => {
  const url = new URL('/api/v1/auth/oauth2/authorize', apiUrl)

  for (const [name, value] of new URLSearchParams(search)) {
    if (name === oauthPromptParam) {
      const prompts = value.split(' ').filter(prompt => prompt !== oauthSignInPrompt)

      if (prompts.length > 0) {
        url.searchParams.append(name, prompts.join(' '))
      }
    } else if (!isSignature(name)) {
      url.searchParams.append(name, value)
    }
  }

  return url
}

export const redirectTarget = (redirectUri: string) =>
  URL.canParse(redirectUri) ? new URL(redirectUri).host || redirectUri : redirectUri
