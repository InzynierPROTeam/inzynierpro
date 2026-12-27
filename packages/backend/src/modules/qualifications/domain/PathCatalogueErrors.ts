import { Schema } from 'effect'

export class PathCatalogueEntryMissing extends Schema.TaggedError<
  PathCatalogueEntryMissing,
  { readonly brand: unique symbol }
>()('PathCatalogueEntryMissing', {}) {}

export class PathAlreadyCatalogued extends Schema.TaggedError<
  PathAlreadyCatalogued,
  { readonly brand: unique symbol }
>()('PathAlreadyCatalogued', {}) {}
