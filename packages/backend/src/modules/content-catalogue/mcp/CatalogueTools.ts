import type { Uuid } from '@inzpro/domain/common/id'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  oralQuestionRevision,
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QuestionStateFilter } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import {
  contentAccessRefusal,
  refuse,
  reportInfrastructureFailure,
} from '~backend/runtime/mcp/ToolBoundary.js'

import * as GetOralQuestionQuery from '../application/oral/GetOralQuestionQuery.js'
import * as GetOralRevisionQuery from '../application/oral/GetOralRevisionQuery.js'
import * as ListOralQuestionsQuery from '../application/oral/ListOralQuestionsQuery.js'
import * as ListOralRevisionsQuery from '../application/oral/ListOralRevisionsQuery.js'
import { ReferenceCatalogueReader } from '../application/ports/ReferenceCatalogueReader.js'
import * as GetCatalogueDocumentFragmentQuery from '../application/reference/GetCatalogueDocumentFragmentQuery.js'
import * as ListContentDocumentsQuery from '../application/reference/ListContentDocumentsQuery.js'
import * as SearchFragmentsQuery from '../application/reference/SearchFragmentsQuery.js'
import * as GetWrittenQuestionQuery from '../application/written/GetWrittenQuestionQuery.js'
import * as GetWrittenRevisionQuery from '../application/written/GetWrittenRevisionQuery.js'
import * as ListWrittenQuestionsQuery from '../application/written/ListWrittenQuestionsQuery.js'
import * as ListWrittenRevisionsQuery from '../application/written/ListWrittenRevisionsQuery.js'
import {
  CatalogueToolkit,
  candidateMaterial,
  defaultMaterialLimit,
  documentMaterial,
  fragmentMaterial,
  type materialTypes,
} from './CatalogueToolkit.js'
import * as CatalogueToolMapper from './CatalogueToolMapper.js'

export const missingQuestion = 'There is no question of this kind with this id.'

export const missingUnit = 'This edition of the document does not hold a unit at this address.'

export const addressNeedsDocument = 'An address narrows one document. Give documentId with it.'

export const stateNeedsQuestions = 'Only questions can be narrowed by state.'

export const documentsHaveNoAddress = 'Search fragments to narrow by address.'

const firstPage = PageNumber.make(1)

const writtenKind: QuestionContentRevisionKind = writtenQuestionRevision

const oralKind: QuestionContentRevisionKind = oralQuestionRevision

type SearchInput = {
  readonly type: (typeof materialTypes)[number]
  readonly similarTo?: Uuid
  readonly text?: string
  readonly documentId?: ReferenceDocumentId
  readonly address?: DocumentSectionAddress
  readonly pathId?: QualificationPathId
  readonly state?: QuestionStateFilter
  readonly page?: PageNumber
  readonly limit?: number
}

const refusalFor = ({ type, documentId, address, state }: SearchInput) => {
  if (address && !documentId) {
    return Option.some(addressNeedsDocument)
  }

  if (state && (type === documentMaterial || type === fragmentMaterial)) {
    return Option.some(stateNeedsQuestions)
  }

  return address && type === documentMaterial ? Option.some(documentsHaveNoAddress) : Option.none()
}

const found = <A>(
  type: SearchInput['type'],
  { meta, data }: { readonly meta: { total: number; page: PageNumber }; readonly data: A },
) => ({ type, total: meta.total, page: meta.page, items: data })

const searchKinds = {
  [writtenQuestionRevision]: 'written',
  [oralQuestionRevision]: 'oral',
  [documentMaterial]: documentMaterial,
  [fragmentMaterial]: fragmentMaterial,
  [candidateMaterial]: candidateMaterial,
}

const search = Effect.fnUntraced(function* (actorId: UserId, input: SearchInput) {
  const { type, text, documentId, address, pathId, state } = input

  const window = {
    page: input.page ?? firstPage,
    limit: PageLimit.make(input.limit ?? defaultMaterialLimit),
  }

  if (type === candidateMaterial || input.similarTo || (text?.trim() && !address)) {
    const staffAccess = yield* StaffAccess
    yield* staffAccess.requireContentAccess(actorId)
    const referenceCatalogueReader = yield* ReferenceCatalogueReader
    const kind = searchKinds[type]

    const page = yield* referenceCatalogueReader.ranked({
      ...window,
      kind,
      search: text,
      similarTo: input.similarTo,
      documentId,
      pathId,
      state,
      address,
    })

    return found(type, {
      meta: page.meta,
      data: page.data.map(({ ownerId, entryKey, ...match }) => {
        switch (type) {
          case candidateMaterial:
            return { ...match, candidateId: ownerId }
          case fragmentMaterial:
            return { ...match, documentId: ownerId, address: entryKey }
          case documentMaterial:
            return { ...match, documentId: ownerId }
          default:
            return { ...match, questionId: ownerId }
        }
      }),
    })
  }

  switch (type) {
    case writtenQuestionRevision: {
      const narrowed =
        address && documentId ? { citation: { documentId, address } } : { documentId }

      const page = yield* ListWrittenQuestionsQuery.execute({
        actorId,
        filter: { ...window, ...narrowed, search: text, pathId, state },
      })

      return found(type, {
        meta: page.meta,
        data: page.data.map(CatalogueToolMapper.toWrittenMatch),
      })
    }

    case oralQuestionRevision: {
      const page = yield* ListOralQuestionsQuery.execute({
        actorId,
        filter: {
          ...window,
          citation: documentId ? { documentId, address } : undefined,
          search: text,
          pathId,
          state,
        },
      })

      return found(type, {
        meta: page.meta,
        data: page.data.map(CatalogueToolMapper.toOralMatch),
      })
    }

    case documentMaterial: {
      const page = yield* ListContentDocumentsQuery.execute({
        actorId,
        filter: { ...window, search: text, id: documentId, pathId },
      })

      return found(type, {
        meta: page.meta,
        data: page.data.map(CatalogueToolMapper.toDocumentMatch),
      })
    }

    case fragmentMaterial: {
      const page = yield* SearchFragmentsQuery.execute({
        actorId,
        filter: { ...window, search: text, documentId, address, pathId },
      })

      return found(type, {
        meta: page.meta,
        data: page.data.map(CatalogueToolMapper.toFragmentMatch),
      })
    }
  }
})

type QuestionRead = {
  readonly actorId: UserId
  readonly questionId: Uuid
  readonly historyPage: PageNumber
}

const writtenQuestion = Effect.fnUntraced(function* (read: QuestionRead) {
  const actorId = read.actorId
  const questionId = WrittenQuestionId.make(read.questionId)
  const head = yield* GetWrittenQuestionQuery.execute({ actorId, questionId })

  const content = (revisionId: Option.Option<Uuid>) =>
    Effect.transposeOption(
      Option.map(revisionId, id =>
        GetWrittenRevisionQuery.execute({
          actorId,
          questionId,
          revisionId: QuestionRevisionId.make(id),
        }).pipe(Effect.map(CatalogueToolMapper.toWrittenContent)),
      ),
    ).pipe(Effect.map(Option.getOrNull))

  const history = yield* ListWrittenRevisionsQuery.execute({
    actorId,
    questionId,
    page: { page: read.historyPage },
  })

  return {
    kind: writtenKind,
    questionId: read.questionId,
    state: head.state,
    paths: head.paths.filter(path => path.assigned).map(CatalogueToolMapper.toPathName),
    document: {
      id: head.documentId,
      abbreviation: head.documentAbbreviation,
      title: head.documentTitle,
    },
    category: null,
    published: yield* content(head.publishedRevisionId),
    draft: yield* content(head.draftRevisionId),
    history: CatalogueToolMapper.toHistory(history),
  }
})

const oralQuestion = Effect.fnUntraced(function* (read: QuestionRead) {
  const actorId = read.actorId
  const questionId = OralQuestionId.make(read.questionId)
  const head = yield* GetOralQuestionQuery.execute({ actorId, questionId })

  const content = (revisionId: Option.Option<Uuid>) =>
    Effect.transposeOption(
      Option.map(revisionId, id =>
        GetOralRevisionQuery.execute({
          actorId,
          questionId,
          revisionId: OralRevisionId.make(id),
        }).pipe(Effect.map(CatalogueToolMapper.toOralContent)),
      ),
    ).pipe(Effect.map(Option.getOrNull))

  const history = yield* ListOralRevisionsQuery.execute({
    actorId,
    questionId,
    page: { page: read.historyPage },
  })

  return {
    kind: oralKind,
    questionId: read.questionId,
    state: head.state,
    paths: head.paths.filter(path => path.assigned).map(CatalogueToolMapper.toPathName),
    document: null,
    category: { id: head.categoryId, name: head.categoryName, position: head.position },
    published: yield* content(head.publishedRevisionId),
    draft: yield* content(head.draftRevisionId),
    history: CatalogueToolMapper.toHistory(history),
  }
})

export const layer = CatalogueToolkit.toLayer({
  search_material: input =>
    CurrentStaff.use(({ userId }) =>
      Effect.gen(function* () {
        const refusal = refusalFor(input)

        if (Option.isSome(refusal)) {
          return yield* refuse(refusal.value)
        }

        return yield* search(userId, input)
      }),
    ).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(contentAccessRefusal),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  read_question: ({ kind, questionId, historyPage }) =>
    CurrentStaff.use(({ userId }) =>
      Effect.gen(function* () {
        const read = { actorId: userId, questionId, historyPage: historyPage ?? firstPage }

        if (kind === writtenQuestionRevision) {
          return yield* writtenQuestion(read)
        }

        return yield* oralQuestion(read)
      }),
    ).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(contentAccessRefusal),
        CatalogueQuestionNotFound: () => refuse(missingQuestion),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  read_fragment: ({ documentId, address, editionId }) =>
    CurrentStaff.use(({ userId }) =>
      GetCatalogueDocumentFragmentQuery.execute({
        actorId: userId,
        documentId,
        address,
        editionId: Option.fromUndefinedOr(editionId),
      }),
    ).pipe(
      Effect.map(({ edition, sections }) => ({
        documentId,
        edition,
        units: sections.map(CatalogueToolMapper.toFragmentUnit),
      })),
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(contentAccessRefusal),
        CatalogueDocumentMaterialNotFound: () => refuse(missingUnit),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
