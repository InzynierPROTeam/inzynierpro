import { Schema } from 'effect'

export class ChamberRecordNotFound extends Schema.TaggedError<
  ChamberRecordNotFound,
  { readonly brand: unique symbol }
>()('ChamberRecordNotFound', {}) {}

export class ChamberRecordInUse extends Schema.TaggedError<
  ChamberRecordInUse,
  { readonly brand: unique symbol }
>()('ChamberRecordInUse', {}) {}

export class DistrictChamberCodeTaken extends Schema.TaggedError<
  DistrictChamberCodeTaken,
  { readonly brand: unique symbol }
>()('DistrictChamberCodeTaken', {}) {}

export class DistrictChamberOrderTaken extends Schema.TaggedError<
  DistrictChamberOrderTaken,
  { readonly brand: unique symbol }
>()('DistrictChamberOrderTaken', {}) {}
