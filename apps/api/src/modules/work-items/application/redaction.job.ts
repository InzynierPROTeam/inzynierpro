import { purgeOriginal } from './purge-original.command.js'
import { PurgeQueue } from './redaction.queue.js'

export const processRedactions = PurgeQueue.use(q => q.process(({ id }) => purgeOriginal(id)))
