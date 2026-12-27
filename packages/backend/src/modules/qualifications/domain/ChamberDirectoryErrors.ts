import { Schema } from 'effect'

export class ChamberRecordMissing extends Schema.TaggedError<
  ChamberRecordMissing,
  { readonly brand: unique symbol }
>()('ChamberRecordMissing', {}) {}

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
