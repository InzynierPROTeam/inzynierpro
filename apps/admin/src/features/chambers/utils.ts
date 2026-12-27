import { getRouteApi } from '@tanstack/react-router'

export const chambersRouteApi = getRouteApi('/_authenticated/_staff/chambers/')

export const chamberRouteApi = getRouteApi('/_authenticated/_staff/chambers/$chamberId')
