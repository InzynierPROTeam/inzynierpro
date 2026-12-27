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

export class ProcessStageCodeTaken extends Schema.TaggedError<
  ProcessStageCodeTaken,
  { readonly brand: unique symbol }
>()('ProcessStageCodeTaken', {}) {}

export class ProcessStageOrderTaken extends Schema.TaggedError<
  ProcessStageOrderTaken,
  { readonly brand: unique symbol }
>()('ProcessStageOrderTaken', {}) {}

export class ChecklistOrderTaken extends Schema.TaggedError<
  ChecklistOrderTaken,
  { readonly brand: unique symbol }
>()('ChecklistOrderTaken', {}) {}
