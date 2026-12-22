import { Data } from 'effect'

export class UnknownCatalogueQuestion extends Data.TaggedError('UnknownCatalogueQuestion') {}

export class UnknownDocumentMaterial extends Data.TaggedError('UnknownDocumentMaterial') {}
