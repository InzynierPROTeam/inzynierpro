import { toast } from '@inzpro/ui/components/toast'
import { expect, test, vi } from 'vitest'
import { m } from '~admin/paraglide/messages.js'

import { saveWithToast } from './save-with-toast'

test('reports the progress of a save', () => {
  const report = vi.spyOn(toast, 'promise').mockImplementation(saving => saving)
  const saving = Promise.resolve()

  saveWithToast(saving)

  expect(report).toHaveBeenCalledWith(
    saving,
    expect.objectContaining({ success: { title: m['records.saved']() } }),
  )
})
