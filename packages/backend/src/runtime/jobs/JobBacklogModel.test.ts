import { describe, expect, it } from '@effect/vitest'
import { Duration, Option, Schema } from 'effect'

import {
  failedJobAnnotations,
  isAwaitingWorker,
  type JobBacklog,
  jobBacklogAnnotations,
} from './JobBacklogModel.js'

const seconds = (value: number) => Option.some(Duration.seconds(value))

const waiting: JobBacklog = {
  queue: 'emails',
  ready: 3,
  scheduled: 2,
  running: 0,
  completed: 1,
  failed: 0,
  oldestReadyAge: seconds(61),
  lastSettledAge: Option.none(),
}

const Count = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 100 }))

const Age = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 3600 }))

describe('JobBacklogModel', () => {
  it.each([
    { queue: 'no worker ever took from', change: {}, expected: true },
    { queue: 'silent for over a minute', change: { lastSettledAge: seconds(61) }, expected: true },
    {
      queue: 'that settled a job lately',
      change: { lastSettledAge: seconds(60) },
      expected: false,
    },
    {
      queue: 'whose job has just become ready',
      change: { oldestReadyAge: seconds(60) },
      expected: false,
    },
    { queue: 'with nothing ready', change: { oldestReadyAge: Option.none() }, expected: false },
  ])('says a queue $queue awaits a worker: $expected', ({ change, expected }) => {
    expect(isAwaitingWorker({ ...waiting, ...change })).toBe(expected)
  })

  it.prop(
    'never says so while a job is running',
    { running: Count, readyAge: Age, settledAge: Schema.OptionFromNullOr(Age) },
    ({ running, readyAge, settledAge }) => {
      const backlog = {
        ...waiting,
        running,
        oldestReadyAge: seconds(readyAge),
        lastSettledAge: Option.map(settledAge, Duration.seconds),
      }

      expect(isAwaitingWorker(backlog)).toBe(false)
    },
  )

  it('logs a backlog with the age of its oldest job in whole seconds', () => {
    expect(
      jobBacklogAnnotations({ ...waiting, oldestReadyAge: Option.some(Duration.millis(61_600)) }),
    ).toEqual({
      'app.job.queue': 'emails',
      'app.jobs.ready': 3,
      'app.jobs.scheduled': 2,
      'app.jobs.running': 0,
      'app.jobs.completed': 1,
      'app.jobs.failed': 0,
      'app.jobs.oldest_ready_seconds': 62,
    })
    expect(jobBacklogAnnotations({ ...waiting, oldestReadyAge: Option.none() })).toMatchObject({
      'app.jobs.oldest_ready_seconds': null,
    })
  })

  it('logs a failed job with what it failed of', () => {
    expect(
      failedJobAnnotations({ queue: 'emails', id: 'job-1', attempts: 3, lastFailure: 'it broke' }),
    ).toEqual({
      'app.job.queue': 'emails',
      'app.job.id': 'job-1',
      'app.job.attempt': 3,
      'app.job.last_failure': 'it broke',
    })
  })
})
