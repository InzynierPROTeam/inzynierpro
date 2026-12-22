import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { richContentNodeFixtures, unsupportedNodeFixture } from '@inzpro/rich-content/fixtures'
import { type AnyRichContentNode, paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { expect, test } from 'vitest'
import { LearningContentWriteError } from '~backend/modules/learning-content/application/Errors.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import { UnknownContentAsset } from '~backend/modules/learning-content/domain/Errors.js'
import { ContentAsset } from '~backend/modules/learning-content/domain/LearningContentModel.js'
import {
  addFixtureAsset,
  addFixtureReferenceDocument,
  recordFixtureSectionRelocation,
  saveFixtureSectionContent,
} from '~backend/testing/legacy/ContentFixtures.js'
import {
  addFixtureOralCategory,
  addFixtureOralQuestion,
  editFixtureOralDraft,
  withdrawFixtureOralRevision,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import {
  addFixtureQuestion,
  addFixtureWrittenReference,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'

test('a question with an explanation of every node, including an image of a stored asset, is saved', async () => {
  const { pathId, documentId } = await createStudyFixture()
  const assetId = await addFixtureAsset()
  const { image: _storedElsewhere, ...nodesWithoutImage } = richContentNodeFixtures

  const content = {
    version: 1,
    doc: {
      type: 'doc',
      content: [
        ...Object.values(nodesWithoutImage).flatMap(
          (fixture): ReadonlyArray<AnyRichContentNode> => fixture.doc.content,
        ),
        { type: 'image', attrs: { assetId, alt: 'Rysunek', caption: 'Rys. 1' } },
      ],
    },
  } as const

  await expect(addFixtureQuestion(pathId, documentId, true, content)).resolves.toMatchObject({
    explanation: content,
  })
})

test('an explanation with an unknown node is rejected on write', async () => {
  const { pathId, documentId } = await createStudyFixture()

  await expect(
    addFixtureQuestion(pathId, documentId, true, unsupportedNodeFixture),
  ).rejects.toThrow()
})

test('references stay editable on a draft revision and become immutable once it is published', async () => {
  const { pathId, documentId } = await createStudyFixture()
  const draft = await addFixtureQuestion(pathId, documentId, false)
  const published = await addFixtureQuestion(pathId, documentId)

  const reference = {
    documentId,
    address: 'art:5',
    page: null,
    kind: 'direct_basis',
    isCritical: true,
  } as const

  await expect(addFixtureWrittenReference(draft.revisionId, reference)).resolves.toBeUndefined()
  await expect(addFixtureWrittenReference(published.revisionId, reference)).rejects.toBeInstanceOf(
    LearningContentWriteError,
  )
})

test('a reference points at a unit address or a page, never both', async () => {
  const { pathId, documentId } = await createStudyFixture()

  await expect(
    addFixtureQuestion(pathId, documentId, true, paragraphs('Wyjaśnienie'), [
      { documentId, address: 'art:5', page: 3, kind: 'aid', isCritical: false },
    ]),
  ).rejects.toThrow()
})

test('an oral draft stays editable until it is published', async () => {
  const { pathId } = await createStudyFixture()
  const category = await addFixtureOralCategory()
  const draft = await addFixtureOralQuestion(pathId, category, 1, false)

  await expect(editFixtureOralDraft(draft.revisionId)).resolves.toBeUndefined()
})

test('a published oral revision rejects edits, also after withdrawal', async () => {
  const { pathId } = await createStudyFixture()
  const category = await addFixtureOralCategory()
  const question = await addFixtureOralQuestion(pathId, category, 1)

  await expect(editFixtureOralDraft(question.revisionId)).rejects.toBeInstanceOf(
    LearningContentWriteError,
  )

  await withdrawFixtureOralRevision(question.revisionId)

  await expect(editFixtureOralDraft(question.revisionId)).rejects.toBeInstanceOf(
    LearningContentWriteError,
  )
})

test('repeating an oral withdrawal is safe', async () => {
  const { pathId } = await createStudyFixture()
  const category = await addFixtureOralCategory()
  const question = await addFixtureOralQuestion(pathId, category, 1)

  await withdrawFixtureOralRevision(question.revisionId, 'Pierwszy powód')

  await expect(
    withdrawFixtureOralRevision(question.revisionId, 'Drugi powód'),
  ).resolves.toBeUndefined()
})

test('creating an oral question rejects an image of an asset that was never stored', async () => {
  const { pathId } = await createStudyFixture()
  const category = await addFixtureOralCategory()

  await expect(
    addFixtureOralQuestion(pathId, category, 1, true, richContentNodeFixtures.image),
  ).rejects.toBeInstanceOf(UnknownContentAsset)
})

test('a PDF asset is stored with its page count and without dimensions and can back a PDF-only edition', async () => {
  const pdf = Schema.decodeSync(ContentAsset)({
    id: SecureRandom.uuidV7Unsafe(),
    storageKey: `test/${SecureRandom.uuidV7Unsafe()}.pdf`,
    mediaType: 'application/pdf',
    size: 2048,
    pageCount: 3,
  })

  const document = await addFixtureReferenceDocument(undefined)

  await expect(
    runFixture(
      Effect.gen(function* () {
        const learningContentRepository = yield* LearningContentRepository
        const editionId = DocumentEditionId.make(SecureRandom.uuidV7Unsafe())

        yield* learningContentRepository.createAsset(pdf)
        yield* learningContentRepository.createEdition({
          id: editionId,
          documentId: document.id,
          label: 'Test-only PDF edition',
          textKind: 'original',
          effectiveFrom: DateTime.makeUnsafe('2024-01-01T00:00:00.000Z'),
          externalUrl: 'https://isap.sejm.gov.pl/',
          pdfAssetId: Option.some(pdf.id),
          availability: 'pdf_only',
          downloadable: true,
          published: true,
        })
        yield* learningContentRepository.makeCurrentEdition(document.id, editionId)
      }),
    ),
  ).resolves.toBeUndefined()
})

test('a PDF-only edition without a PDF asset is rejected on write', async () => {
  const document = await addFixtureReferenceDocument(undefined)

  await expect(
    runFixture(
      Effect.gen(function* () {
        const learningContentRepository = yield* LearningContentRepository

        yield* learningContentRepository.createEdition({
          id: DocumentEditionId.make(SecureRandom.uuidV7Unsafe()),
          documentId: document.id,
          label: 'Test-only PDF edition without a file',
          textKind: 'original',
          effectiveFrom: DateTime.makeUnsafe('2024-01-01T00:00:00.000Z'),
          externalUrl: 'https://isap.sejm.gov.pl/',
          pdfAssetId: Option.none(),
          availability: 'pdf_only',
          downloadable: false,
          published: true,
        })
      }),
    ),
  ).rejects.toBeInstanceOf(LearningContentWriteError)
})

test('section contents stay editable while their edition is a draft', async () => {
  const document = await addFixtureReferenceDocument(undefined, {
    published: false,
    sections: [{ address: 'art:1', content: paragraphs('Ustawa normuje działalność.') }],
  })

  await expect(
    saveFixtureSectionContent(document.editionId, {
      address: 'art:1',
      content: paragraphs('Ustawa normuje działalność obejmującą sprawy projektowania.'),
    }),
  ).resolves.toBeUndefined()
  await expect(
    saveFixtureSectionContent(document.editionId, {
      address: 'art:2',
      position: 2,
      content: paragraphs('Przepisów ustawy nie stosuje się do wyrobisk.'),
    }),
  ).resolves.toBeUndefined()
})

test('published section contents cannot be changed, removed or extended', async () => {
  const document = await addFixtureReferenceDocument(undefined, {
    sections: [{ address: 'art:1', content: paragraphs('Ustawa normuje działalność.') }],
  })

  await expect(
    saveFixtureSectionContent(document.editionId, {
      address: 'art:1',
      content: paragraphs('Zmieniona treść.'),
    }),
  ).rejects.toBeInstanceOf(LearningContentWriteError)
  await expect(
    saveFixtureSectionContent(document.editionId, {
      address: 'art:2',
      position: 2,
      content: paragraphs('Nowy artykuł.'),
    }),
  ).rejects.toBeInstanceOf(LearningContentWriteError)
})

test('a section whose parent unit is not in the edition is rejected on write', async () => {
  const document = await addFixtureReferenceDocument(undefined, { published: false })

  await expect(
    saveFixtureSectionContent(document.editionId, {
      address: 'art:5/ust:1',
      parentAddress: 'art:5',
      content: paragraphs('Ustęp bez artykułu.'),
    }),
  ).rejects.toBeInstanceOf(LearningContentWriteError)
})

test('a nested unit whose parent is not the unit its address extends is rejected', async () => {
  const document = await addFixtureReferenceDocument(undefined, {
    published: false,
    sections: [
      { address: 'art:5', content: paragraphs('Art. 5.') },
      { address: 'art:7', content: paragraphs('Art. 7.') },
    ],
  })

  await expect(
    saveFixtureSectionContent(document.editionId, {
      address: 'art:5/ust:1',
      parentAddress: 'art:7',
      content: paragraphs('Ustęp w niewłaściwym artykule.'),
    }),
  ).rejects.toThrow('A nested unit belongs to the unit its address extends.')
})

const relocationIn = (editionId: DocumentEditionId) => ({
  editionId,
  fromAddress: 'art:5a',
  toAddress: 'art:6',
  reason: 'Przenumerowanie przepisów nowelizacją.',
})

test('a relocation records a unit moved in an edition, once per source address', async () => {
  const document = await addFixtureReferenceDocument(undefined, { published: false })
  const relocation = relocationIn(document.editionId)

  await expect(recordFixtureSectionRelocation(relocation)).resolves.toBeUndefined()
  await expect(recordFixtureSectionRelocation(relocation)).rejects.toBeInstanceOf(
    LearningContentWriteError,
  )
})

test('a published edition takes no further relocation', async () => {
  const document = await addFixtureReferenceDocument(undefined)

  await expect(
    recordFixtureSectionRelocation(relocationIn(document.editionId)),
  ).rejects.toBeInstanceOf(LearningContentWriteError)
})
