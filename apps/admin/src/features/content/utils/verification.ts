import type {
  RevisionReference,
  RevisionVerification,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'

export const isVerificationOutdated = ({
  verification,
  references,
}: {
  verification: RevisionVerification | null
  references: ReadonlyArray<RevisionReference>
}) =>
  verification !== null &&
  references.some(
    reference =>
      reference.isCritical && reference.verification?.editionId !== reference.currentEdition?.id,
  )
