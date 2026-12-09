import type {
  DocumentSection,
  DocumentUnitQuestionCount,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  type DocumentSectionAddress,
  isDocumentDivision,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { documentQuestionCountsQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { useQuery } from '@tanstack/react-query'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { useScrollToUnit } from '../hooks/useScrollToUnit'
import {
  isNumberedUnit,
  isOutlineUnit,
  referenceDocumentRouteApi,
  sectionAnchor,
  type SectionTree,
} from '../utils'
import { UnitContent, UnitGutter, UnitMarker, UnitRow } from './DocumentUnitParts'
import { UnitLinkedQuestions } from './UnitLinkedQuestions'

type QuestionCounts = ReadonlyMap<DocumentSectionAddress, DocumentUnitQuestionCount>

type DocumentTextProps = { tree: SectionTree }

export const DocumentText: React.FC<DocumentTextProps> = ({ tree }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { jednostka } = referenceDocumentRouteApi.useSearch()
  const { code } = referenceDocumentRouteApi.useParams()

  const { data } = useQuery(
    documentQuestionCountsQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, code },
    }),
  )

  const questionCounts: QuestionCounts = new Map(data?.units.map(unit => [unit.address, unit]))

  useScrollToUnit(jednostka)

  return (
    <article
      aria-label="Treść dokumentu"
      className="relative flex flex-col gap-6 [&_.typeset]:[--typeset-leading:1.6]"
    >
      {(tree.get(null) ?? []).map(section => (
        <DocumentUnit
          key={section.address}
          section={section}
          tree={tree}
          questionCounts={questionCounts}
          depth={0}
        />
      ))}
    </article>
  )
}

type DocumentUnitProps = {
  section: DocumentSection
  tree: SectionTree
  questionCounts: QuestionCounts
  depth: number
}

const headingTags = ['h2', 'h3', 'h4'] as const

const DocumentUnit: React.FC<DocumentUnitProps> = ({ section, tree, questionCounts, depth }) => {
  const { jednostka } = referenceDocumentRouteApi.useSearch()

  if (!isNumberedUnit(section)) {
    return <UnitContent section={section} />
  }

  const outline = isOutlineUnit(section)
  const division = isDocumentDivision(section.address)
  const children = tree.get(section.address) ?? []
  const linkedQuestions = questionCounts.get(section.address)
  const Heading = headingTags[Math.min(depth, headingTags.length - 1)] ?? 'h4'

  const questionsGutter = linkedQuestions !== undefined && (
    <UnitGutter className={cx(outline ? 'text-lg' : 'typeset typeset-docs')}>
      <UnitLinkedQuestions unit={linkedQuestions} />
    </UnitGutter>
  )

  return (
    <div
      id={sectionAnchor(section.address)}
      tabIndex={-1}
      data-highlighted={section.address === jednostka}
      className="ring-offset-background data-[highlighted=true]:bg-primary/10 data-[highlighted=true]:ring-primary/40 flex scroll-mt-32 flex-col gap-2 rounded-md outline-none data-[highlighted=true]:ring-2 data-[highlighted=true]:ring-offset-4"
    >
      {outline ? (
        <>
          {questionsGutter}
          <Heading className="text-lg font-semibold">
            <UnitMarker section={section} />
            {section.title !== null && (
              <span className="text-muted-foreground block text-base font-medium">
                {section.title}
              </span>
            )}
          </Heading>
          <UnitContent section={section} />
        </>
      ) : (
        <UnitRow
          section={section}
          gutter={questionsGutter}
        />
      )}
      {children.length > 0 && (
        <div className={cx('flex flex-col', division ? 'gap-5' : 'gap-2', !outline && 'ps-6')}>
          {children.map(child => (
            <DocumentUnit
              key={child.address}
              section={child}
              tree={tree}
              questionCounts={questionCounts}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
