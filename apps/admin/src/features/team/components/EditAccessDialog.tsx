import type { ChangeTeamMemberAccessError } from '@inzpro/api-client/modules/staff'
import { ChangeTeamMemberAccessPayload } from '@inzpro/api-contracts/modules/staff/requests'
import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { FieldGroup } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useChangeMemberAccessMutation } from '../hooks/useChangeMemberAccessMutation'
import { memberName, toTeamAccess } from '../utils'
import { AccessDraft } from '../validation'
import { AccessFields } from './AccessFields'

type EditAccessFormProps = {
  member: TeamMember
  onChanged: VoidFunction
}

const EditAccessForm: React.FC<EditAccessFormProps> = ({ member, onChanged }) => {
  const mutation = useChangeMemberAccessMutation(onChanged)

  const access: AccessDraft = {
    role: member.role === adminRole ? adminRole : staffRole,
    permissions: member.permissions,
  }

  const form = useForm({
    defaultValues: { access },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.Struct({ access: AccessDraft })),
    },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(ChangeTeamMemberAccessPayload)({
        access: toTeamAccess(value.access),
      })

      void toast.promise(mutation.mutateAsync({ params: { userId: member.userId }, payload }), {
        loading: { title: m['team.saving']() },
        success: { title: m['team.saved']() },
        error: (error: ChangeTeamMemberAccessError) => ({
          title: Match.value(error).pipe(
            Match.tag('LastAdminRequired', () => m['team.lastAdmin']()),
            Match.tag('AdminRoleRequired', () => m['team.adminRoleRequired']()),
            Match.tag('TeamMemberNotFound', () => m['team.memberNotFound']()),
            Match.orElse(() => m['team.saveFailed']()),
          ),
        }),
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <form
      onSubmit={submitForm}
      noValidate
    >
      <FieldGroup>
        <form.Field name="access">
          {field => (
            <AccessFields
              value={field.state.value}
              onValueChange={field.handleChange}
              disabled={mutation.isPending}
            />
          )}
        </form.Field>
        <DialogFooter>
          <Button
            type="submit"
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" />}
            {m['team.save']()}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

type EditAccessDialogProps = {
  member: TeamMember
  open: boolean
  onClose: VoidFunction
}

export const EditAccessDialog: React.FC<EditAccessDialogProps> = ({ member, open, onClose }) => (
  <Dialog
    open={open}
    onOpenChange={onClose}
  >
    <DialogContent closeLabel={m['common.close']()}>
      <DialogHeader>
        <DialogTitle>{m['team.editAccess']()}</DialogTitle>
        <DialogDescription className="break-words">{memberName(member)}</DialogDescription>
      </DialogHeader>
      <EditAccessForm
        member={member}
        onChanged={onClose}
      />
    </DialogContent>
  </Dialog>
)
