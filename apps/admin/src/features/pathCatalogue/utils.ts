import { getRouteApi } from '@tanstack/react-router'

export const pathsRouteApi = getRouteApi('/_authenticated/_staff/path-catalogue/')

export const pathRouteApi = getRouteApi('/_authenticated/_staff/path-catalogue/$pathId')

export const specializationsRouteApi = getRouteApi('/_authenticated/_staff/specializations/')

export const specializationRouteApi = getRouteApi(
  '/_authenticated/_staff/specializations/$specializationId',
)

export const kindsRouteApi = getRouteApi('/_authenticated/_staff/qualification-kinds/')

export const kindRouteApi = getRouteApi('/_authenticated/_staff/qualification-kinds/$kindId')

export const scopesRouteApi = getRouteApi('/_authenticated/_staff/qualification-scopes/')

export const scopeRouteApi = getRouteApi('/_authenticated/_staff/qualification-scopes/$scopeId')
