import { purgeOriginal } from './PurgeOriginalCommand.js'
import { PurgeQueue } from './RedactionQueue.js'

export const processRedactions = PurgeQueue.use(q => q.process(({ id }) => purgeOriginal(id)))
