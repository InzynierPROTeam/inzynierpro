import type { AddTeamMemberError } from '@inzpro/api-client/modules/staff'
import { AddTeamMemberPayload } from '@inzpro/api-contracts/modules/staff/requests'
import { Email } from '@inzpro/domain/common/email'
import { staffRole } from '@inzpro/domain/common/role'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useAddMemberMutation } from '../hooks/useAddMemberMutation'
import { toTeamAccess } from '../utils'
import { AccessDraft } from '../validation'
import { AccessFields } from './AccessFields'

type AddMemberFormProps = {
  onAdded: VoidFunction
}

export const AddMemberForm: React.FC<AddMemberFormProps> = ({ onAdded }) => {
  const mutation = useAddMemberMutation(onAdded)
  const access: AccessDraft = { role: staffRole, permissions: [] }

  const form = useForm({
    defaultValues: { email: '', access },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          email: Email.annotate({ message: m['signIn.invalidEmail']() }),
          access: AccessDraft,
        }),
      ),
    },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(AddTeamMemberPayload)({
        email: value.email,
        access: toTeamAccess(value.access),
      })

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['team.adding']() },
        success: { title: m['team.added']() },
        error: (error: AddTeamMemberError) => ({
          title: Match.value(error).pipe(
            Match.tag('AdminRoleRequired', () => m['team.adminRoleRequired']()),
            Match.tag('StaffAccountNotFound', () => m['team.accountNotFound']()),
            Match.tag('TeamMemberExists', () => m['team.memberExists']()),
            Match.orElse(() => m['team.addFailed']()),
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
        <form.Field name="email">
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            const changeEmail = (event: React.ChangeEvent<HTMLInputElement>) =>
              field.handleChange(event.target.value.trim())

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>{m['team.email']()}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="email"
                  autoComplete="off"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={changeEmail}
                  aria-invalid={isInvalid}
                  disabled={mutation.isPending}
                />
                {isInvalid && <FieldError>{field.state.meta.errors[0]?.message}</FieldError>}
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="access">
          {field => (
            <AccessFields
              value={field.state.value}
              onValueChange={field.handleChange}
              disabled={mutation.isPending}
            />
          )}
        </form.Field>
        <Button
          type="submit"
          className="self-start"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['team.add']()}
        </Button>
      </FieldGroup>
    </form>
  )
}
