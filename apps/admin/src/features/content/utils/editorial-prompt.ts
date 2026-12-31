import type { EditorialFilters } from '@inzpro/api-contracts/modules/content-proposals/requests'
import { m } from '~admin/paraglide/messages.js'

const imageQueue = 'images'
export const queues = ['editing', 'verification', 'corrections', 'images'] as const

export type Queue = (typeof queues)[number]

export const editorialPrompt = (
  queue: Queue,
  filters: typeof EditorialFilters.Type,
  total: number,
) => {
  const task = {
    editing: m['aiWork.editTask'],
    verification: m['aiWork.verifyTask'],
    corrections: m['aiWork.correctTask'],
    images: m['aiWork.imageTask'],
  }

  return [
    m['aiWork.start'](),
    m['aiWork.filters']() + ' ' + JSON.stringify({ priority: 'oldest', ...filters }),
    queue === imageQueue ? undefined : m['aiWork.loop']({ total }),
    task[queue]({ total }),
    m['aiWork.finish'](),
  ]
    .filter(Boolean)
    .join('\n\n')
}
