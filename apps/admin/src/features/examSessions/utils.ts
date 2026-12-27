import { getRouteApi } from '@tanstack/react-router'

export const examSessionsRouteApi = getRouteApi('/_authenticated/_staff/exam-sessions/')

export const examSessionRouteApi = getRouteApi('/_authenticated/_staff/exam-sessions/$sessionId')
