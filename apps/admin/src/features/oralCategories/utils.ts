import { getRouteApi } from '@tanstack/react-router'

export const categoriesRouteApi = getRouteApi('/_authenticated/_staff/oral-categories/')

export const categoryRouteApi = getRouteApi('/_authenticated/_staff/oral-categories/$categoryId')

export const categoryOrderRouteApi = getRouteApi('/_authenticated/_staff/oral-categories/order')
