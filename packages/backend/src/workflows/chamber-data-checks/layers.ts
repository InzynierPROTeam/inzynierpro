import * as ChamberDataCheckQueue from './infrastructure/jobs/ChamberDataCheckQueue.js'
import * as ChamberDataCheckHandler from './jobs/ChamberDataCheckHandler.js'

export const queues = ChamberDataCheckQueue.layer

export const scheduleChamberDataChecks = ChamberDataCheckQueue.scheduleChecks

export const consumeChamberDataChecks = ChamberDataCheckQueue.ChamberDataCheckQueue.use(queue =>
  queue.process(ChamberDataCheckHandler.handle),
)
