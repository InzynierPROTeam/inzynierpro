import { Duration, Option } from 'effect'

import type { JobBacklog } from './job-backlog.model.js'

export const jobBacklogAnnotations = (backlog: JobBacklog) => ({
  'app.job.queue': backlog.queue,
  'app.jobs.waiting': backlog.waiting,
  'app.jobs.running': backlog.running,
  'app.jobs.completed': backlog.completed,
  'app.jobs.failed': backlog.failed,
  'app.jobs.oldest_waiting_seconds': backlog.oldestWaitingAge.pipe(
    Option.map(age => Math.round(Duration.toSeconds(age))),
    Option.getOrNull,
  ),
})
