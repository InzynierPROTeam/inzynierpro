import { readFile, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
  CandidateImport,
  candidateValidation,
  type ImportedCandidate,
} from '@inzpro/api-contracts/modules/candidates/requests/format'
import { Uuid } from '@inzpro/domain/common/id'
import { oralCandidate } from '@inzpro/domain/modules/candidates/candidate'
import { candidateImageUpload } from '@inzpro/domain/modules/learning-content/content-asset'
import { readEliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Data, Effect, Schema, Option, DateTime } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import * as Search from '~backend/modules/search/layers.js'
import { SearchIndex } from '~backend/modules/search/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { readImageDetails, unconfirmedUploadCutoff } from '~backend/runtime/storage/UploadRules.js'

export class InvalidCandidateImport extends Data.TaggedError('InvalidCandidateImport')<{
  readonly location: string
}> {}

const invalid = (location: string) => new InvalidCandidateImport({ location })

const referencesOf = (record: typeof ImportedCandidate.Type) => {
  const markdown = [
    record.question,
    record.explanation,
    record.legalBasisHint,
    ...(record.kind === oralCandidate
      ? [record.answer]
      : (record.answers?.map(answer => answer.text) ?? [])),
  ].join('\n')

  return [
    ...new Set(
      Array.from(
        markdown.matchAll(/!\[[^\]\n]*\]\(asset:([a-f0-9-]+)\)/g),
        match => match[1] ?? '',
      ),
    ),
  ]
}

const mapping = Schema.Struct({ code: Schema.String, id: Uuid })

export const importCandidates = Effect.fn('Seed.CandidateImport.importCandidates')(function* (
  file: string,
) {
  const json = yield* Effect.tryPromise(() => readFile(file, 'utf8'))

  const {
    candidates: records,
    documents: proposedDocuments,
    categories,
    subcategories,
  } = yield* Schema.decodeEffect(
    Schema.fromJsonString(CandidateImport),
    candidateValidation,
  )(json).pipe(Effect.mapError(() => invalid(file)))

  const catalogue = { documents: proposedDocuments, categories, subcategories }
  const candidates = records.map(record => ({ record, references: referencesOf(record) }))
  const oral = records.filter(record => record.kind === oralCandidate).length
  const sql = yield* SqlClient.SqlClient
  const fileStorage = yield* FileStorage

  const paths = yield* SqlSchema.findAll({
    Request: Schema.Void,
    Result: mapping,
    execute: () => sql`SELECT concat_ws('/', upper(g.code), s.code, k.code, q.code) AS code, p.id
      FROM qualification_paths p
      JOIN specializations s ON s.id=p.specialization_id
      JOIN general_chambers g ON g.id=s.general_chamber_id
      JOIN qualification_kinds k ON k.id=p.qualification_kind_id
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
    oral,
    written: records.length - oral,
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

  const directory = join(dirname(file), 'assets')
  const files = pending.size ? yield* Effect.tryPromise(() => readdir(directory)) : []

  const names = new Map(
    files.filter(name => /\.(png|jpg|webp)$/.test(name)).map(name => [name.split('.')[0], name]),
  )

  for (const id of pending) {
    const name = names.get(id)

    if (!name || !Schema.is(Uuid)(id)) {
      return yield* invalid('assets/' + id)
    }

    const body = yield* Effect.tryPromise(() => readFile(join(directory, name)))
    const details = readImageDetails(body)

    if (Option.isNone(details)) {
      return yield* invalid(name)
    }

    const { mediaType } = details.value
    const key = `candidate-images/${attempt}/${id}`
    yield* storedFiles.addPending({
      storageKey: key,
      purpose: candidateImageUpload,
      ownerId: Option.none(),
      mediaType,
      createdAt: yield* DateTime.now,
    })
    yield* fileStorage.put({ key, mediaType, body })
    stored.set(id, key)
  }

  const persist = Effect.gen(function* () {
    const searchIndex = yield* SearchIndex.pipe(Effect.provide(Search.adapters))
    const lockImport = sql`SELECT pg_advisory_xact_lock(hashtext('candidate-import'))`
    yield* lockImport
    const fresh = yield* remaining
    const needed = new Set(fresh.flatMap(item => item.references))
    const cutoff = unconfirmedUploadCutoff(yield* DateTime.now)

    for (const asset of needed) {
      const key = stored.get(asset)

      if (!key || !(yield* storedFiles.claimPending(key, cutoff))) {
        return yield* invalid('assets')
      }
    }

    if (fresh.length > 0) {
      const { id: batchId } = yield* SqlSchema.findOne({
        Request: Schema.Void,
        Result: Schema.Struct({ id: Uuid }),
        execute: () =>
          sql`INSERT INTO candidate_batches (origin, label, catalogue)
            VALUES ('initial', 'Import v2', ${JSON.stringify({ ...catalogue, pathMappings, documentMappings })})
            RETURNING id`,
      })(undefined)

      for (const { record, references } of fresh) {
        const { externalId, kind, question, ...metadata } = record

        const { id } = yield* SqlSchema.findOne({
          Request: Schema.Void,
          Result: Schema.Struct({ id: Uuid }),
          execute: () =>
            sql`INSERT INTO question_candidates (batch_id, origin, external_id, kind, question, metadata)
              VALUES (${batchId}, 'initial', ${externalId}, ${kind}, ${question}, ${JSON.stringify(metadata)})
              RETURNING id`,
        })(undefined)

        yield* sql`INSERT INTO candidate_events (candidate_id, status)
   VALUES (${id}, 'new')`

        yield* searchIndex.candidate(id)

        for (const asset of references) {
          yield* sql`INSERT INTO candidate_images (candidate_id, asset_id, storage_key)
   VALUES (${id}, ${asset}, ${stored.get(asset) ?? null})`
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
