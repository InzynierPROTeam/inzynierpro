import { qualificationKindCodes } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import {
  qualificationScopeCodes,
  restrictedQualificationScopeCode,
} from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import {
  specializationCodes,
  architecturalSpecializationCode,
  demolitionSpecializationCode,
} from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema, DateTime, Option } from 'effect'

export const candidateValidation = { onExcessProperty: 'error' } as const
const optional = Schema.optionalKey
const externalUuidVersion = 4
const maximumRating = 3
const maximumFreshness = 100
const maximumBatchSize = 5000
const aiBasis = 'ai'
const architectureBasis = 'iarp-act'
const id = Schema.String.check(Schema.isUUID(externalUuidVersion))

export const CandidateText = Schema.String.check(
  Schema.isPattern(
    /^(?=[\s\S]*\S)(?![\s\S]*(?:@|:\/\/|[Ww]{3}\.|<[^>]+>|\]\((?!asset:)))[\s\S]*$/u,
  ),
  Schema.makeFilter(
    value => !/(?:\+?48[ -]?)?(?:\d[ .()-]*){9}/.test(value.replace(/asset:[a-f0-9-]{36}/gi, '')),
  ),
)

const text = optional(CandidateText)

const day = Schema.String.check(
  Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u),
  Schema.makeFilter(value =>
    Option.exists(DateTime.make(value), date => DateTime.formatIsoDateUtc(date) === value),
  ),
)

const officialUrl = optional(
  Schema.String.check(
    Schema.isPattern(
      /^https:\/\/(?:eli\.gov\.pl|eur-lex\.europa\.eu|(?:www\.)?(?:piib|izbaarchitektow)\.pl)\/[\w./%=-]+$/u,
    ),
  ),
)

const count = Schema.Int.check(
  Schema.isGreaterThanOrEqualTo(0),
  Schema.isLessThanOrEqualTo(Number.MAX_SAFE_INTEGER),
)

const scale = optional(Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maximumRating })))

const paths = specializationCodes.flatMap(code =>
  qualificationKindCodes.flatMap(kind =>
    qualificationScopeCodes
      .filter(
        scope =>
          code !== demolitionSpecializationCode || scope !== restrictedQualificationScopeCode,
      )
      .map(scope =>
        [code === architecturalSpecializationCode ? 'IARP' : 'PIIB', code, kind, scope].join('/'),
      ),
  ),
)

const path = Schema.Literals(paths).annotate({ identifier: 'CandidatePath' })

const evidence = Schema.Struct({
  path,
  basis: Schema.Literals(['piib-act', 'piib-standard', 'iarp-act', 'ai']),
  syllabusSession: text,
  reference: text,
  officialUrl,
  stateDate: optional(day),
  depth: optional(Schema.Literals(['general', 'detailed'])),
}).check(
  Schema.makeFilter(
    item =>
      item.basis === aiBasis ||
      item.path.startsWith(item.basis === architectureBasis ? 'IARP/' : 'PIIB/'),
  ),
)

const classification = {
  documentId: optional(id),
  semanticGroupId: optional(id),
  variantGroupId: optional(id),
  learningObjective: text,
  topic: text,
  domain: text,
  questionType: text,
  knowledgeType: text,
  paths: optional(Schema.Array(path)),
  recommendedPaths: optional(Schema.Array(path)),
  specialtyRelevance: optional(
    Schema.Record(
      Schema.String.check(
        Schema.isPattern(new RegExp('^(' + specializationCodes.join('|') + ')$', 'u')),
      ),
      Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: maximumRating })),
    ),
  ),
  pathEvidence: optional(Schema.Array(evidence)),
}

const validPaths = Schema.makeFilter((item: typeof writtenClassification.Type) =>
  [...(item.recommendedPaths ?? []), ...(item.pathEvidence?.map(entry => entry.path) ?? [])].every(
    value => item.paths?.includes(value),
  ),
)

const writtenClassification = Schema.Struct(classification)

const oralClassification = Schema.Struct({
  ...classification,
  categoryId: optional(id),
  subcategoryId: optional(id),
}).check(
  validPaths,
  Schema.makeFilter(item => !item.subcategoryId || !!item.categoryId),
)

const texts = optional(Schema.Array(CandidateText))

const common = {
  question: CandidateText,
  explanation: text,
  legalBasisHint: text,
  assessment: optional(
    Schema.Struct({
      usefulness: optional(Schema.Literals(['core', 'standard', 'supplementary', 'doubtful'])),
      difficulty: scale,
      confidence: scale,
      requiresDrawing: optional(Schema.Boolean),
      requiresCalculation: optional(Schema.Boolean),
      requiresExperience: optional(Schema.Boolean),
      risks: texts,
      legal: text,
      legalEvidence: text,
      legalUnit: text,
      sourceStatus: text,
      repealDate: optional(day),
    }).annotate({ identifier: 'Assessment' }),
  ),
  statistics: optional(
    Schema.Struct({
      independentReports: optional(count),
      occurrences: optional(count),
      sourceRecordCount: optional(count),
      reportsByYear: optional(
        Schema.Record(Schema.String.check(Schema.isPattern(/^\d{4}$/u)), count),
      ),
      firstSeenAt: optional(day),
      lastSeenAt: optional(day),
      addedAt: optional(day),
      freshnessScore: optional(
        Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: maximumFreshness })),
      ),
      mergedIds: optional(Schema.Array(id)),
      reportedRegions: texts,
      reportedSessions: texts,
    }).annotate({ identifier: 'Statistics' }),
  ),
}

const oral = {
  ...common,
  kind: Schema.Literal('oral'),
  answer: text,
  classification: optional(oralClassification),
}

const written = {
  ...common,
  kind: Schema.Literal('written'),
  answers: optional(
    Schema.Array(Schema.Struct({ text: CandidateText, correct: optional(Schema.Boolean) })),
  ),
  classification: optional(writtenClassification.check(validPaths)),
}

export const DirectCandidate = Schema.Union([Schema.Struct(oral), Schema.Struct(written)]).check(
  Schema.makeFilter(item => !JSON.stringify(item).includes('asset:')),
)

export const ImportedCandidate = Schema.Union([
  Schema.Struct({ ...oral, externalId: id }),
  Schema.Struct({ ...written, externalId: id }),
])

export const CandidateBatch = Schema.Array(ImportedCandidate).check(
  Schema.isMinLength(1),
  Schema.isMaxLength(maximumBatchSize),
)

export const CandidateCatalogue = Schema.Struct({
  documents: Schema.Array(
    Schema.Struct({
      id,
      title: CandidateText,
      publicationId: optional(
        Schema.String.check(
          Schema.isPattern(/^(?:[A-Z]+[/:]\d{4}[/:]\d+|(?:CELEX:)?\d{5}[A-Z]\d{4})$/u),
        ),
      ),
      officialUrl,
    }),
  ),
  categories: Schema.Array(
    Schema.Union([
      Schema.Struct({ id, kind: Schema.Literal('topic'), name: CandidateText }),
      Schema.Struct({ id, kind: Schema.Literal('document'), name: CandidateText, documentId: id }),
    ]),
  ),
  subcategories: Schema.Array(Schema.Struct({ id, categoryId: id, name: CandidateText })),
})

const file = Schema.String.check(Schema.isPattern(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.json$/u))

export const CandidateManifest = Schema.Struct({
  format: Schema.Literal('inzynierpro.candidates'),
  version: Schema.Literal(2),
  catalogue: file,
  batches: Schema.Array(file).check(Schema.isMinLength(1)),
  assets: Schema.Array(
    Schema.Struct({
      id,
      path: Schema.String.check(Schema.isPattern(/^assets\/[a-f0-9-]+\.(?:png|jpg|webp)$/u)),
      mediaType: Schema.Literals(['image/png', 'image/jpeg', 'image/webp']),
    }),
  ),
  counts: Schema.Struct({ oral: count, written: count }),
})

export const CandidateArchive = Schema.Struct({
  manifest: CandidateManifest,
  catalogue: CandidateCatalogue,
  batches: Schema.Array(CandidateBatch),
})
