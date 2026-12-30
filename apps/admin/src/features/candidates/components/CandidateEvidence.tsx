import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@inzpro/ui/components/accordion'
import { Predicate, type Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

const labels: ReadonlyMap<string, () => string> = new Map([
  ['path', m['candidates.path']],
  ['basis', m['candidates.basis']],
  ['syllabusSession', m['candidates.syllabusSession']],
  ['reference', m['candidates.reference']],
  ['officialUrl', m['candidates.officialUrl']],
  ['stateDate', m['candidates.stateDate']],
  ['depth', m['candidates.depth']],
  ['documentId', m['candidates.documentId']],
  ['semanticGroupId', m['candidates.semanticGroupId']],
  ['variantGroupId', m['candidates.variantGroupId']],
  ['learningObjective', m['candidates.learningObjective']],
  ['domain', m['candidates.domain']],
  ['questionType', m['candidates.questionType']],
  ['knowledgeType', m['candidates.knowledgeType']],
  ['recommendedPaths', m['candidates.recommendedPaths']],
  ['specialtyRelevance', m['candidates.specialtyRelevance']],
  ['pathEvidence', m['candidates.pathEvidence']],
  ['categoryId', m['candidates.categoryId']],
  ['subcategoryId', m['candidates.subcategoryId']],
  ['confidence', m['candidates.confidence']],
  ['requiresCalculation', m['candidates.requiresCalculation']],
  ['requiresExperience', m['candidates.requiresExperience']],
  ['risks', m['candidates.risks']],
  ['legal', m['candidates.legal']],
  ['legalEvidence', m['candidates.legalEvidence']],
  ['legalUnit', m['candidates.legalUnit']],
  ['sourceStatus', m['candidates.sourceStatus']],
  ['repealDate', m['candidates.repealDate']],
  ['sourceRecordCount', m['candidates.sourceRecordCount']],
  ['reportsByYear', m['candidates.reportsByYear']],
  ['firstSeenAt', m['candidates.firstSeenAt']],
  ['lastSeenAt', m['candidates.lastSeenAt']],
  ['addedAt', m['candidates.addedAt']],
  ['freshnessScore', m['candidates.freshnessScore']],
  ['mergedIds', m['candidates.mergedIds']],
  ['reportedRegions', m['candidates.reportedRegions']],
  ['reportedSessions', m['candidates.reportedSessions']],

  ['answer', m['candidates.answer']],
  ['answers', m['candidates.answers']],
  ['text', m['candidates.text']],
  ['correct', m['candidates.correct']],
  ['explanation', m['candidates.explanation']],
  ['legalBasisHint', m['candidates.legalBasisHint']],
  ['classification', m['candidates.classification']],
  ['statistics', m['candidates.statistics']],
  ['assessment', m['candidates.assessment']],
  ['examSessionId', m['candidates.examSessionId']],
  ['generalChamberId', m['candidates.generalChamberId']],
  ['districtChamberId', m['candidates.districtChamberId']],
  ['qualificationPathId', m['candidates.qualificationPathId']],
  ['note', m['candidates.noteLabel']],
  ['difficulty', m['candidates.difficulty']],
  ['usefulness', m['candidates.usefulness']],
  ['occurrences', m['candidates.occurrences']],
  ['independentReports', m['candidates.independentReports']],
  ['paths', m['candidates.paths']],
  ['topic', m['candidates.topic']],
  ['requiresDrawing', m['candidates.requiresDrawing']],
])

const valueOf = (value: Schema.Json): React.ReactNode => {
  if (value === null) {
    return '—'
  }

  if (Predicate.isBoolean(value)) {
    return value ? m['candidates.yes']() : m['candidates.no']()
  }

  if (Predicate.isString(value) || Predicate.isNumber(value)) {
    return value
  }

  if (Array.isArray(value)) {
    return (
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        {value.map((item: Schema.Json, index: number) => (
          <li key={index}>{valueOf(item)}</li>
        ))}
      </ol>
    )
  }

  return (
    <dl className="flex flex-col gap-3 [&_dl]:border-l [&_dl]:pl-4">
      {Object.entries(value)
        .filter(([, item]) => item !== null)
        .map(([key, item]) => (
          <div
            key={key}
            className="flex flex-col gap-1"
          >
            <dt className="text-muted-foreground">
              {labels.get(key)?.() ?? key.replace(/([a-z])([A-Z])/g, '$1 $2')}
            </dt>
            <dd className="wrap-anywhere whitespace-pre-wrap">{valueOf(item)}</dd>
          </div>
        ))}
    </dl>
  )
}

type CandidateEvidenceProps = { metadata: Schema.JsonObject }

export const CandidateEvidence = ({ metadata }: CandidateEvidenceProps) =>
  Object.values(metadata).some(value => value !== null) ? (
    <Accordion className="border-t text-sm">
      <AccordionItem value="evidence">
        <AccordionTrigger>{m['candidates.evidence']()}</AccordionTrigger>
        <AccordionContent>{valueOf(metadata)}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ) : null
