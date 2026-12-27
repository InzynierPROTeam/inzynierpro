import { Schema } from 'effect'

export class PathCatalogueEntryMissing extends Schema.TaggedError<
  PathCatalogueEntryMissing,
  { readonly brand: unique symbol }
>()('PathCatalogueEntryMissing', {}) {}

export class CatalogueCodeTaken extends Schema.TaggedError<
  CatalogueCodeTaken,
  { readonly brand: unique symbol }
>()('CatalogueCodeTaken', {}) {}

export class PathAlreadyCatalogued extends Schema.TaggedError<
  PathAlreadyCatalogued,
  { readonly brand: unique symbol }
>()('PathAlreadyCatalogued', {}) {}
