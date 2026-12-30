import {
  CandidateBatch,
  CandidateCatalogue,
  CandidateManifest,
  candidateValidation,
  type ImportedCandidate,
} from '@inzpro/api-contracts/modules/candidates/requests/format'
import { Uuid } from '@inzpro/domain/common/id'
import {
  candidateImageUpload,
  jpegMediaType,
  pngMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { readEliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Data, Effect, Schema, SchemaIssue, Predicate, Option, DateTime } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { unzipSync } from 'fflate'
import sharp from 'sharp'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { unconfirmedUploadCutoff } from '~backend/runtime/storage/UploadRules.js'

export class InvalidCandidateArchive extends Data.TaggedError('InvalidCandidateArchive')<{
  readonly location: string
}> {}

const invalid = (location: string) => new InvalidCandidateArchive({ location })
const manifestFile = 'manifest.json'
const maximumBytes = 512 * 1024 * 1024
const maximumFiles = 50000
const unixFileTypeShift = 28
const regularFile = 8
const directoryAttribute = 16
const maximumPixels = 40000000
const oralKind = 'oral'
const documentKind = 'document'

const publicFields = new Set([
  ...Object.keys(CandidateManifest.fields),
  ...Object.keys(CandidateCatalogue.fields),
  'id',
  'categoryId',
  'subcategoryId',
  'documentId',
  'publicationId',
  'officialUrl',
  'kind',
  'name',
  'path',
  'mediaType',
  'title',
  'oral',
  'written',
  'externalId',
  'question',
  'answer',
  'answers',
  'explanation',
  'legalBasisHint',
  'text',
  'correct',
  'classification',
  'assessment',
  'statistics',
  'paths',
  'recommendedPaths',
  'pathEvidence',
  'specialtyRelevance',
  'reportsByYear',
  'mergedIds',
])

const formatIssue = SchemaIssue.makeFormatterStandardSchemaV1()
const utf8 = new TextDecoder('utf-8', { fatal: true })

const unpack = (bytes: Uint8Array) =>
  Effect.try({
    try: () => {
      const names = new Set<string>()
      let total = 0

      return unzipSync(bytes, {
        filter: entry => {
          const type = entry.attrs >>> unixFileTypeShift
          total += entry.originalSize

          if (
            total > maximumBytes ||
            names.size >= maximumFiles ||
            names.has(entry.name) ||
            (type !== 0 && type !== regularFile) ||
            (entry.attrs & directoryAttribute) !== 0 ||
            !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:json|png|jpg|webp)$/.test(entry.name)
          ) {
            throw invalid('archive entries')
          }

          names.add(entry.name)

          return true
        },
      })
    },
    catch: () => invalid('archive entries'),
  })

const readJson = <S extends Schema.ConstraintDecoder<unknown>>(
  files: Record<string, Uint8Array>,
  name: string,
  schema: S,
) =>
  Effect.gen(function* () {
    const bytes = files[name]

    if (!bytes) {
      return yield* invalid(name)
    }

    const json = yield* Effect.try({ try: () => utf8.decode(bytes), catch: () => invalid(name) })

    return yield* Schema.decodeEffect(
      Schema.fromJsonString(schema),
      candidateValidation,
    )(json).pipe(
      Effect.mapError(error => {
        const fields = formatIssue(error.issue).issues[0]?.path?.flatMap(field =>
          Predicate.isNumber(field) || (Predicate.isString(field) && publicFields.has(field))
            ? [String(field)]
            : ['unknown'],
        )

        return invalid([name, ...(fields ?? [])].join('.'))
      }),
    )
  })

const validate = Effect.fn('Seed.CandidateArchive.validate')(function* (bytes: Uint8Array) {
  const files = yield* unpack(bytes)
  const manifest = yield* readJson(files, manifestFile, CandidateManifest)

  const names = [
    manifestFile,
    manifest.catalogue,
    ...manifest.batches,
    ...manifest.assets.map(asset => asset.path),
  ]

  if (new Set(names).size !== names.length || names.length !== Object.keys(files).length) {
    return yield* invalid('manifest.files')
  }

  const catalogue = yield* readJson(files, manifest.catalogue, CandidateCatalogue)
  const documents = new Set(catalogue.documents.map(item => item.id))
  const categories = new Set(catalogue.categories.map(item => item.id))
  const subcategories = new Map(catalogue.subcategories.map(item => [item.id, item.categoryId]))

  const ids = [
    ...catalogue.documents,
    ...catalogue.categories,
    ...catalogue.subcategories,
    ...manifest.assets,
  ].map(item => item.id.toLowerCase())

  const seen = new Set(ids)

  if (seen.size !== ids.length) {
    return yield* invalid('catalogue.id')
  }

  const roots = new Set<string>()

  for (const [index, category] of catalogue.categories.entries()) {
    if (category.kind === documentKind) {
      if (!documents.has(category.documentId) || roots.has(category.documentId)) {
        return yield* invalid(`catalogue.categories.${index}.documentId`)
      }

      roots.add(category.documentId)
    }
  }

  for (const [index, child] of catalogue.subcategories.entries()) {
    if (!categories.has(child.categoryId)) {
      return yield* invalid(`catalogue.subcategories.${index}.categoryId`)
    }
  }

  const assets = new Map(manifest.assets.map(asset => [asset.id, asset]))
  const used = new Set<string>()
  const candidates: Array<{ record: typeof ImportedCandidate.Type; references: string[] }> = []
  const counts = { oral: 0, written: 0 }

  for (const file of manifest.batches) {
    const batch = yield* readJson(files, file, CandidateBatch)

    for (const [index, record] of batch.entries()) {
      const location = `${file}.${index}`

      for (const id of [record.externalId, ...(record.statistics?.mergedIds ?? [])]) {
        if (seen.has(id.toLowerCase())) {
          return yield* invalid(`${location}.externalId`)
        }

        seen.add(id.toLowerCase())
      }

      const classification = record.classification

      if (classification?.documentId && !documents.has(classification.documentId)) {
        return yield* invalid(`${location}.classification.documentId`)
      }

      if (record.kind === oralKind) {
        const { categoryId, subcategoryId } = record.classification ?? {}

        if (
          (categoryId && !categories.has(categoryId)) ||
          (subcategoryId && subcategories.get(subcategoryId) !== categoryId)
        ) {
          return yield* invalid(`${location}.classification.categoryId`)
        }
      }

      const markdown = [
        record.question,
        record.explanation,
        record.legalBasisHint,
        ...(record.kind === oralKind
          ? [record.answer]
          : (record.answers?.map(answer => answer.text) ?? [])),
      ].join('\n')

      const references = new Set<string>()
      const matches = Array.from(markdown.matchAll(/!\[[^\]\n]*\]\(asset:([a-f0-9-]+)\)/g))

      if (matches.length !== JSON.stringify(record).split('asset:').length - 1) {
        return yield* invalid(`${location}.markdown`)
      }

      for (const [, id] of matches) {
        if (!id || !assets.has(id)) {
          return yield* invalid(`${location}.asset`)
        }

        references.add(id)
        used.add(id)
      }

      counts[record.kind]++
      candidates.push({ record, references: [...references] })
    }
  }

  if (
    counts.oral !== manifest.counts.oral ||
    counts.written !== manifest.counts.written ||
    used.size !== assets.size
  ) {
    return yield* invalid('manifest.counts')
  }

  const images = yield* Effect.forEach(manifest.assets, (asset, index) =>
    Effect.tryPromise({
      try: async () => {
        const extension = { [jpegMediaType]: 'jpg', [pngMediaType]: 'png', 'image/webp': 'webp' }[
          asset.mediaType
        ]

        const data = files[asset.path]

        if (!data || asset.path !== `assets/${asset.id}.${extension}`) {
          throw invalid('asset')
        }

        const image = sharp(data, { limitInputPixels: maximumPixels, failOn: 'warning' })
        const info = await image.metadata()

        if (
          `image/${info.format}` !== asset.mediaType ||
          info.exif ||
          info.xmp ||
          info.iptc ||
          info.comments?.length ||
          (info.pages && info.pages > 1)
        ) {
          throw invalid('metadata')
        }

        return { ...asset, body: await image.toBuffer() }
      },
      catch: () => invalid(`manifest.assets.${index}`),
    }),
  )

  return { catalogue, candidates, images, counts }
})

const mapping = Schema.Struct({ code: Schema.String, id: Uuid })

export const importCandidates = Effect.fn('Seed.CandidateArchive.importCandidates')(function* (
  bytes: Uint8Array,
) {
  const { catalogue, candidates, images, counts } = yield* validate(bytes)
  const sql = yield* SqlClient.SqlClient
  const fileStorage = yield* FileStorage

  const paths = yield* SqlSchema.findAll({
    Request: Schema.Void,
    Result: mapping,
    execute: () => sql`SELECT concat_ws('/',upper(g.code),s.code,k.code,q.code) AS code,p.id
FROM qualification_paths p JOIN specializations s ON s.id=p.specialization_id
JOIN general_chambers g ON g.id=s.general_chamber_id JOIN qualification_kinds k ON k.id=p.qualification_kind_id
JOIN qualification_scopes q ON q.id=p.qualification_scope_id`,
  })(undefined)

  const documents = yield* SqlSchema.findAll({
    Request: Schema.Void,
    Result: mapping,
    execute: () =>
      sql`SELECT eli_identifier AS code,id FROM reference_documents WHERE eli_identifier IS NOT NULL`,
  })(undefined)

  const proposedPaths = new Set(
    candidates.flatMap(({ record }) => record.classification?.paths ?? []),
  )

  const pathMappings = Object.fromEntries(
    paths.filter(row => proposedPaths.has(row.code)).map(row => [row.code, row.id]),
  )

  const documentMappings = Object.fromEntries(
    catalogue.documents.flatMap(doc => {
      const identifier = Option.getOrUndefined(
        Option.orElse(readEliIdentifier(doc.publicationId?.replaceAll(':', '/') ?? ''), () =>
          readEliIdentifier(doc.officialUrl ?? ''),
        ),
      )

      const match = documents.find(row => row.code === identifier)

      return match ? [[doc.id, match.id]] : []
    }),
  )

  const totals = {
    ...counts,
    mappedPaths: Object.keys(pathMappings).length,
    mappedDocuments: Object.keys(documentMappings).length,
  }

  const stored = new Map<string, string>()

  const storedFiles = yield* StoredFiles

  const remaining = Effect.gen(function* () {
    const existing = yield* SqlSchema.findAll({
      Request: Schema.Void,
      Result: Schema.Struct({ externalId: Uuid }),
      execute: () => sql`SELECT external_id FROM question_candidates WHERE external_id IS NOT NULL`,
    })(undefined)

    const known = new Set<string>(existing.map(row => row.externalId))

    return candidates.filter(({ record }) => !known.has(record.externalId.toLowerCase()))
  })

  const pending = new Set((yield* remaining).flatMap(item => item.references))

  const { id: attempt } = yield* SqlSchema.findOne({
    Request: Schema.Void,
    Result: Schema.Struct({ id: Uuid }),
    execute: () => sql`SELECT uuidv7() AS id`,
  })(undefined)

  for (const image of images) {
    if (!pending.has(image.id)) {
      continue
    }

    const key = `candidate-images/${attempt}/${image.id}`
    yield* storedFiles.addPending({
      storageKey: key,
      purpose: candidateImageUpload,
      ownerId: Option.none(),
      mediaType: image.mediaType,
      createdAt: yield* DateTime.now,
    })
    yield* fileStorage.put({ key, mediaType: image.mediaType, body: image.body })
    stored.set(image.id, key)
  }

  const persist = Effect.gen(function* () {
    const lockImport = sql`SELECT pg_advisory_xact_lock(hashtext('candidate-import'))`
    yield* lockImport
    const fresh = yield* remaining
    const needed = new Set(fresh.flatMap(item => item.references))
    const cutoff = unconfirmedUploadCutoff(yield* DateTime.now)

    for (const asset of needed) {
      const key = stored.get(asset)

      if (!key || !(yield* storedFiles.claimPending(key, cutoff))) {
        return yield* invalid('manifest.assets')
      }
    }

    if (fresh.length > 0) {
      const { id: batchId } = yield* SqlSchema.findOne({
        Request: Schema.Void,
        Result: Schema.Struct({ id: Uuid }),
        execute: () =>
          sql`INSERT INTO candidate_batches(origin,label,catalogue) VALUES('initial','Import v2',${JSON.stringify({ ...catalogue, pathMappings, documentMappings })}) RETURNING id`,
      })(undefined)

      for (const { record, references } of fresh) {
        const { externalId, kind, question, ...metadata } = record

        const { id } = yield* SqlSchema.findOne({
          Request: Schema.Void,
          Result: Schema.Struct({ id: Uuid }),
          execute: () =>
            sql`INSERT INTO question_candidates(batch_id,origin,external_id,kind,question,metadata) VALUES(${batchId},'initial',${externalId},${kind},${question},${JSON.stringify(metadata)}) RETURNING id`,
        })(undefined)

        yield* sql`INSERT INTO candidate_events(candidate_id,status) VALUES(${id},'new')`

        for (const asset of references) {
          yield* sql`INSERT INTO candidate_images(candidate_id,asset_id,storage_key) VALUES(${id},${asset},${stored.get(asset) ?? null})`
        }
      }
    }

    return {
      ...totals,
      inserted: fresh.length,
      skipped: candidates.length - fresh.length,
      images: needed.size,
    }
  })

  const transaction = yield* Transaction

  return yield* transaction.run(persist)
})
