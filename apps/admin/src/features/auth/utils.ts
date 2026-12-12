import { getRouteApi } from '@tanstack/react-router'

export const signInRouteApi = getRouteApi('/_notauthenticated/sign-in')

export const verifyCodeRouteApi = getRouteApi('/_notauthenticated/verify-code')
