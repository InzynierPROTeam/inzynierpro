import { Uuid } from '@inzpro/domain/common/id'
import { useState } from 'react'
import { BatchFilter } from '~admin/features/content/components/BatchFilter'
import { m } from '~admin/paraglide/messages.js'

import { CategoryReviewSection } from './CategoryReviewSection'

export const ImportCategoryReview = () => {
  const [batchId, setBatchId] = useState<Uuid>()

  return (
    <details className="min-w-0 rounded-xl border p-4">
      <summary className="cursor-pointer font-medium">{m['oralCategories.reviewImport']()}</summary>
      <div className="mt-4 flex min-w-0 flex-col gap-4">
        <BatchFilter
          batchId={batchId}
          all={m['oralCategories.chooseBatch']()}
          onValueChange={value => setBatchId(value ? Uuid.make(value) : undefined)}
        />
        {batchId && <CategoryReviewSection id={batchId} />}
      </div>
    </details>
  )
}
