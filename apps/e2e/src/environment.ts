import { fileURLToPath } from 'node:url'

const { E2E_API_PORT = '4100', E2E_PLATFORM_PORT = '8101', E2E_ADMIN_PORT = '8102' } = process.env

export const apiUrl = `http://localhost:${E2E_API_PORT}`

export const platformUrl = `http://localhost:${E2E_PLATFORM_PORT}`

export const adminUrl = `http://localhost:${E2E_ADMIN_PORT}`

export const businessTime = '2026-11-13T12:00:00.000Z'

export const outboxPath = fileURLToPath(new URL('../.outbox/emails.jsonl', import.meta.url))

export const repositoryRoot = fileURLToPath(new URL('../../..', import.meta.url))
