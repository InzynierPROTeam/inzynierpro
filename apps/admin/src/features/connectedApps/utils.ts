import { getRouteApi } from '@tanstack/react-router'
import { pageQuery, type PageSearch } from '~admin/utils/table-search'

export const connectedAppsRouteApi = getRouteApi('/_authenticated/_staff/connected-apps')

export const connectedAppsRequest = (search: PageSearch) => ({ query: pageQuery(search) })
