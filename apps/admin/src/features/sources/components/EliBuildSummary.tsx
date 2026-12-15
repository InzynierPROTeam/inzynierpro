import type { EliBuild } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  documentSectionLabel,
  type DocumentSectionAddress,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  articleCountMismatch,
  amendmentUnresolved,
  eliBuildSucceeded,
  emptyUnit,
  numberingGap,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { contentCatalogueKeys } from '@inzpro/queries/modules/content-catalogue/keys'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@inzpro/ui/components/accordion'
import { Button } from '@inzpro/ui/components/button'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { sourceCount } from '../utils'

const warningText = {
  [numberingGap]: m['sources.eliNumberingGap'],
  [emptyUnit]: m['sources.eliEmptyUnit'],
  [articleCountMismatch]: m['sources.eliArticleCountMismatch'],
}

const warningReason = {
  baseHtmlUnavailable: m['sources.eliBaseHtmlUnavailable'],
  stateDateBeforeBase: m['sources.eliStateDateBeforeBase'],
  uncertainEffectiveDate: m['sources.eliUncertainEffectiveDate'],
  amendmentBeforeBase: m['sources.eliAmendmentBeforeBase'],
  articleUnidentified: m['sources.eliArticleUnidentified'],
  articleUnavailable: m['sources.eliArticleUnavailable'],
}

const sectionLabel = (address: DocumentSectionAddress) => documentSectionLabel(address) || address

type UnitChangesProps = {
  value: string
  label: string
  addresses: ReadonlyArray<DocumentSectionAddress>
}

const UnitChanges = ({ value, label, addresses }: UnitChangesProps) => (
  <AccordionItem value={value}>
    <AccordionTrigger>{label}</AccordionTrigger>
    <AccordionContent>
      <ul className="flex list-disc flex-col gap-1 py-2 pl-6">
        {addresses.map(address => (
          <li key={address}>{sectionLabel(address)}</li>
        ))}
      </ul>
    </AccordionContent>
  </AccordionItem>
)

type EliBuildSummaryProps = {
  build: Extract<EliBuild, { status: typeof eliBuildSucceeded }>
}

export const EliBuildSummary = ({ build }: EliBuildSummaryProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const queryClient = useQueryClient()
  const userId = session.user.id

  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: adminSourcesKeys.documentLists(userId) })
    void queryClient.invalidateQueries({ queryKey: adminSourcesKeys.editionLists(userId) })
    void queryClient.invalidateQueries({ queryKey: contentCatalogueKeys.documents(userId) })
  }, [queryClient, userId])

  const { report } = build
  const comparison = report.comparison

  return (
    <div className="flex w-full max-w-2xl min-w-0 flex-col items-start gap-5">
      <div
        role="status"
        className="flex flex-col gap-1"
      >
        <p>{m['sources.eliSuccess']({ identifier: build.identifier })}</p>
        <p className="text-muted-foreground">
          {m['sources.eliUnits']({ count: sourceCount(report.unitCount) })}
        </p>
      </div>
      {report.warnings.length > 0 && (
        <Accordion className="w-full">
          <AccordionItem value="warnings">
            <AccordionTrigger>
              {m['sources.eliWarnings']({ count: sourceCount(report.warnings.length) })}
            </AccordionTrigger>
            <AccordionContent>
              <ul className="flex list-disc flex-col gap-1 py-2 pl-6">
                {report.warnings.map(({ kind, address, instruction, reason }) => (
                  <li key={`${kind}:${reason}:${address}:${instruction ?? ''}`}>
                    {kind === amendmentUnresolved
                      ? [
                          reason === undefined
                            ? m['sources.eliAmendmentUnresolved']()
                            : warningReason[reason](),
                          address === null ? null : sectionLabel(address),
                          instruction,
                        ]
                          .filter(Boolean)
                          .join(' ')
                      : warningText[kind]({
                          address: address === null ? '' : sectionLabel(address),
                        })}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}
      {comparison !== null && (
        <div className="flex w-full flex-col gap-1">
          <Link
            className="self-start underline underline-offset-4"
            to="/sources/editions/$editionId"
            params={{ editionId: comparison.previousEditionId }}
          >
            {m['sources.eliPrevious']()}
          </Link>
          <Accordion>
            <UnitChanges
              value="added"
              label={m['sources.eliAdded']({ count: sourceCount(comparison.added.length) })}
              addresses={comparison.added}
            />
            <UnitChanges
              value="changed"
              label={m['sources.eliChanged']({ count: sourceCount(comparison.changed.length) })}
              addresses={comparison.changed}
            />
            <UnitChanges
              value="removed"
              label={m['sources.eliRemoved']({ count: sourceCount(comparison.removed.length) })}
              addresses={comparison.removed}
            />
          </Accordion>
        </div>
      )}
      <Button
        render={
          <Link
            to="/sources/editions/$editionId"
            params={{ editionId: build.editionId }}
          />
        }
      >
        {m['sources.eliOpenDraft']()}
      </Button>
    </div>
  )
}
