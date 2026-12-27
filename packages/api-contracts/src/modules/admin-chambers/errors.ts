import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class ChamberRecordNotFound extends Schema.TaggedError<
  ChamberRecordNotFound,
  { readonly brand: unique symbol }
>()(
  'ChamberRecordNotFound',
  contractError('chamber_record_not_found', 'The requested chamber record was not found.'),
  NotFoundAnnotations(),
) {}

export class ChamberRecordUsed extends Schema.TaggedError<
  ChamberRecordUsed,
  { readonly brand: unique symbol }
>()(
  'ChamberRecordUsed',
  contractError('chamber_record_used', 'This record is in use and can only be hidden.'),
  ConflictAnnotations(),
) {}

export class DistrictChamberCodeExists extends Schema.TaggedError<
  DistrictChamberCodeExists,
  { readonly brand: unique symbol }
>()(
  'DistrictChamberCodeExists',
  contractError('district_chamber_code_exists', 'A district chamber with this code exists.'),
  ConflictAnnotations(),
) {}

export class DistrictChamberOrderExists extends Schema.TaggedError<
  DistrictChamberOrderExists,
  { readonly brand: unique symbol }
>()(
  'DistrictChamberOrderExists',
  contractError('district_chamber_order_exists', 'Another district chamber has this order.'),
  ConflictAnnotations(),
) {}
