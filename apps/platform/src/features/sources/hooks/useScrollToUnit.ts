import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { scrollToUnit } from '@inzpro/ui/components/document-units'
import { useEffect } from 'react'

export const useScrollToUnit = (address: DocumentSectionAddress | undefined) => {
  useEffect(() => {
    if (address !== undefined) {
      scrollToUnit(address)
    }
  }, [address])
}
