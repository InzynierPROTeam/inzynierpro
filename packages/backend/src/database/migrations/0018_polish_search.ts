import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE EXTENSION IF NOT EXISTS unaccent`
  yield* sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`
  yield* sql`CREATE TEXT SEARCH DICTIONARY public.polish_ispell (
  TEMPLATE = ispell, DictFile = polish, AffFile = polish, StopWords = polish
)`
  yield* sql`CREATE TEXT SEARCH CONFIGURATION public.polish (COPY = pg_catalog.simple)`
  yield* sql`ALTER TEXT SEARCH CONFIGURATION public.polish
  ALTER MAPPING FOR asciiword, word, asciihword, hword, hword_asciipart, hword_part
  WITH public.unaccent, public.polish_ispell, pg_catalog.simple`
})
