import { allPermissions, type Permission } from '@inzpro/domain/common/permission'
import { adminRole, isAdmin, teamRoles, type TeamRole } from '@inzpro/domain/common/role'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { FieldDescription, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { permissionNames, roleNames, staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import type { AccessDraft } from '../validation'

type RoleFieldProps = {
  role: TeamRole
  onRoleChange: (role: TeamRole) => void
  disabled: boolean
}

const RoleField: React.FC<RoleFieldProps> = ({ role, onRoleChange, disabled }) => {
  return (
    <FieldSet>
      <FieldLegend variant="label">{m['team.role']()}</FieldLegend>
      <RadioGroup<TeamRole>
        value={role}
        onValueChange={onRoleChange}
        disabled={disabled}
      >
        {teamRoles.map(candidate => (
          <Label key={candidate}>
            <RadioGroupItem value={candidate} />
            {roleNames[candidate]()}
          </Label>
        ))}
      </RadioGroup>
    </FieldSet>
  )
}

type PermissionFieldProps = {
  selected: ReadonlyArray<Permission>
  onSelectedChange: (selected: ReadonlyArray<Permission>) => void
  disabled: boolean
}

const PermissionField: React.FC<PermissionFieldProps> = ({
  selected,
  onSelectedChange,
  disabled,
}) => {
  const toggle = (permission: Permission) => (checked: boolean) =>
    onSelectedChange(
      allPermissions.filter(candidate =>
        candidate === permission ? checked : selected.includes(candidate),
      ),
    )

  return (
    <FieldSet>
      <FieldLegend variant="label">{m['team.permissions']()}</FieldLegend>
      {allPermissions.map(permission => (
        <Label key={permission}>
          <Checkbox
            checked={selected.includes(permission)}
            onCheckedChange={toggle(permission)}
            disabled={disabled}
          />
          {permissionNames[permission]()}
        </Label>
      ))}
    </FieldSet>
  )
}

type AccessFieldsProps = {
  value: AccessDraft
  onValueChange: (value: AccessDraft) => void
  disabled: boolean
}

export const AccessFields: React.FC<AccessFieldsProps> = ({ value, onValueChange, disabled }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <>
      {isAdmin(session) && (
        <RoleField
          role={value.role}
          onRoleChange={role => onValueChange({ ...value, role })}
          disabled={disabled}
        />
      )}
      {value.role === adminRole ? (
        <FieldDescription>{m['team.adminHasAll']()}</FieldDescription>
      ) : (
        <PermissionField
          selected={value.permissions}
          onSelectedChange={permissions => onValueChange({ ...value, permissions })}
          disabled={disabled}
        />
      )}
    </>
  )
}
