import { Schema } from 'effect'

export const teamNameColumn = 'name'
export const teamEmailColumn = 'email'
export const teamSortColumns = [teamNameColumn, teamEmailColumn] as const

export const TeamSortColumn = Schema.Literals(teamSortColumns)

export type TeamSortColumn = typeof TeamSortColumn.Type

export const accessChangedAtColumn = 'changedAt' as const
export const accessHistorySortColumns = [accessChangedAtColumn] as const

export const AccessHistorySortColumn = Schema.Literals(accessHistorySortColumns)

export type AccessHistorySortColumn = typeof AccessHistorySortColumn.Type

export const maximumTeamSearchLength = 100
