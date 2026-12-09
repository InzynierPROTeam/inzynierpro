import type { QuestionReference } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  aidReference,
  directBasisReference,
  topicReference,
} from '@inzpro/domain/modules/learning-content/question-reference'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@inzpro/ui/components/collapsible'
import { ChevronDown } from 'lucide-react'
import type React from 'react'
import { DocumentReferenceLink } from '~platform/features/sources/components/DocumentReferenceLink'
import { ReferenceExcerptText } from '~platform/features/sources/components/ReferenceExcerptText'

type OralAnswerReferencesProps = { references: ReadonlyArray<QuestionReference> }

export const OralAnswerReferences: React.FC<OralAnswerReferencesProps> = ({ references }) =>
  references.length > 0 && (
    <div className="flex flex-col gap-2">
      <OralAnswerBasis
        references={references.filter(reference => reference.kind === directBasisReference)}
      />
      <OralAnswerReferenceList
        title="Materiały pomocnicze"
        references={references.filter(reference => reference.kind === aidReference)}
      />
      <OralAnswerReferenceList
        title="Powiązane materiały"
        references={references.filter(reference => reference.kind === topicReference)}
      />
    </div>
  )

const OralAnswerBasis: React.FC<OralAnswerReferencesProps> = ({ references }) =>
  references.length > 0 && (
    <OralAnswerReferenceCollapsible title="Podstawa">
      {references.map(reference => (
        <div
          key={`${reference.document.code}-${reference.address ?? reference.page ?? ''}`}
          className="flex flex-col gap-1"
        >
          <DocumentReferenceLink reference={reference} />
          <p className="text-muted-foreground">{reference.document.title}</p>
          {reference.excerpt !== null && (
            <ReferenceExcerptText
              excerpt={reference.excerpt}
              citedAddress={reference.address}
            />
          )}
        </div>
      ))}
    </OralAnswerReferenceCollapsible>
  )

type OralAnswerReferenceListProps = OralAnswerReferencesProps & { title: string }

const OralAnswerReferenceList: React.FC<OralAnswerReferenceListProps> = ({ title, references }) =>
  references.length > 0 && (
    <OralAnswerReferenceCollapsible title={title}>
      <ul className="flex list-disc flex-col gap-1 ps-5">
        {references.map(reference => (
          <li key={`${reference.document.code}-${reference.address ?? reference.page ?? ''}`}>
            <DocumentReferenceLink reference={reference} />
          </li>
        ))}
      </ul>
    </OralAnswerReferenceCollapsible>
  )

type OralAnswerReferenceCollapsibleProps = { title: string; children: React.ReactNode }

const OralAnswerReferenceCollapsible: React.FC<OralAnswerReferenceCollapsibleProps> = ({
  title,
  children,
}) => (
  <Collapsible className="bg-background/50 rounded-2xl text-sm">
    <h4 className="flex">
      <CollapsibleTrigger className="group/reference focus-visible:ring-ring/50 flex flex-1 items-center justify-between gap-4 rounded-2xl px-4 py-3 text-left font-medium outline-none focus-visible:ring-3">
        {title}
        <ChevronDown
          aria-hidden
          className="text-muted-foreground ease-out-strong size-4 shrink-0 transition-transform duration-200 group-data-panel-open/reference:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
    </h4>
    <CollapsibleContent>
      <div className="flex flex-col gap-3 px-4 pb-4">{children}</div>
    </CollapsibleContent>
  </Collapsible>
)
