import { Schema } from 'effect'

export const userRole = 'user'
export const staffRole = 'staff'
export const adminRole = 'admin'

export const teamRoles = [staffRole, adminRole] as const
export const userRoles = [userRole, ...teamRoles] as const

export const TeamRole = Schema.Literals(teamRoles)

export type TeamRole = typeof TeamRole.Type

export const UserRole = Schema.Literals(userRoles)

export type UserRole = typeof UserRole.Type

export const isTeamRole = (role: UserRole): role is TeamRole => role !== userRole

export const isAdmin = ({ role }: { readonly role: UserRole }) => role === adminRole
