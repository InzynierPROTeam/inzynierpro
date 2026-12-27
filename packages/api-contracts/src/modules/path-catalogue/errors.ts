import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class CatalogueEntryNotFound extends Schema.TaggedError<
  CatalogueEntryNotFound,
  { readonly brand: unique symbol }
>()(
  'CatalogueEntryNotFound',
  contractError('catalogue_entry_not_found', 'The requested catalogue entry was not found.'),
  NotFoundAnnotations(),
) {}

export class CataloguePathExists extends Schema.TaggedError<
  CataloguePathExists,
  { readonly brand: unique symbol }
>()(
  'CataloguePathExists',
  contractError('catalogue_path_exists', 'This path already exists.'),
  ConflictAnnotations(),
) {}

export class CatalogueCodeExists extends Schema.TaggedError<
  CatalogueCodeExists,
  { readonly brand: unique symbol }
>()(
  'CatalogueCodeExists',
  contractError('catalogue_code_exists', 'An entry with this code already exists.'),
  ConflictAnnotations(),
) {}
