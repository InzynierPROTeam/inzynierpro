import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'

export const saveWithToast = (saving: Promise<object | void>) =>
  void toast.promise(saving, {
    loading: { title: m['records.saving']() },
    success: { title: m['records.saved']() },
    error: { title: m['records.error']() },
  })
