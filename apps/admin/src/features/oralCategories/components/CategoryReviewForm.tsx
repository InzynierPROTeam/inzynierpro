import { CategoryReviewPayload } from '@inzpro/api-contracts/modules/oral-categories/requests'
import type {
  CategoryReview,
  ManagedOralCategories,
} from '@inzpro/api-contracts/modules/oral-categories/responses'
import type { Uuid } from '@inzpro/domain/common/id'
import {
  documentOralCategory,
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Button } from '@inzpro/ui/components/button'
import { Input } from '@inzpro/ui/components/input'
import { toast } from '@inzpro/ui/components/toast'
import { joinWithDivider } from '@inzpro/utils/string'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema } from 'effect'
import { MoveButtons } from '~admin/components/MoveButtons'
import { SelectField } from '~admin/components/SelectField'
import { DocumentField } from '~admin/features/content/components/DocumentField'
import { PathTree } from '~admin/features/content/components/PathTree'
import { m } from '~admin/paraglide/messages.js'
import { movedBy } from '~admin/utils/moved-by'

import { useApproveCategoryReviewMutation } from '../hooks/useApproveCategoryReviewMutation'

type Props = { id: Uuid; review: CategoryReview; catalogue: ManagedOralCategories }

export const CategoryReviewForm = ({ id, review, catalogue }: Props) => {
  const mutation = useApproveCategoryReviewMutation(id)

  const defaultValues: CategoryReviewPayload = {
    roots: review.roots.map(({ id: rootId, name, documentId, pathIds }) => ({
      id: rootId,
      name,
      documentId,
      pathIds,
      targetId: null,
    })),
    children: review.children.map(({ id: childId, name }) => ({
      id: childId,
      name,
      targetId: null,
    })),
  }

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(CategoryReviewPayload)) },
    onSubmit: ({ value }) => {
      void toast.promise(mutation.mutateAsync(value), {
        loading: { title: m['oralCategories.saving']() },
        success: { title: m['oralCategories.approved']() },
        error: { title: m['oralCategories.error']() },
      })
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  const create = { value: '', label: m['oralCategories.createOrMerge']() }

  return (
    <form
      className="flex max-w-3xl min-w-0 flex-col gap-4"
      onSubmit={submit}
    >
      <p className="text-muted-foreground text-sm">{m['oralCategories.mergeHint']()}</p>
      <form.Field name="roots">
        {field => (
          <>
            {field.state.value.map((row, index) => {
              const source = review.roots.find(root => root.id === row.id)

              if (!source) {
                return null
              }

              const move = (offset: number) =>
                field.handleChange(movedBy(field.state.value, index, offset))

              const update = (patch: Partial<typeof row>) =>
                field.handleChange(rows =>
                  rows.map(root => (root.id === row.id ? { ...root, ...patch } : root)),
                )

              const choices = catalogue.categories.filter(
                root =>
                  root.kind === source.kind &&
                  (!source.documentId || source.documentId === root.documentId),
              )

              const mapRoot = (value: string) =>
                update({ targetId: value ? OralQuestionCategoryId.make(value) : null })

              const mapDocument = (value: string) =>
                update({ documentId: value ? ReferenceDocumentId.make(value) : null })

              return (
                <fieldset
                  key={row.id}
                  className="flex min-w-0 flex-col gap-3 rounded-xl border p-4"
                >
                  <legend className="wrap-anywhere">
                    {joinWithDivider(
                      [
                        source.name,
                        source.documentTitle ??
                          (source.kind === documentOralCategory
                            ? m['oralCategories.document']()
                            : m['oralCategories.topic']()),
                      ],
                      ' · ',
                    )}
                  </legend>
                  <div className="flex items-center gap-2">
                    <Input
                      aria-label={m['oralCategories.name']()}
                      value={row.name}
                      required
                      disabled={!!row.targetId}
                      onChange={event => update({ name: event.target.value })}
                    />
                    <MoveButtons
                      first={index === 0}
                      last={index === field.state.value.length - 1}
                      pending={mutation.isPending}
                      upLabel={m['oralCategories.moveUp']({ name: row.name })}
                      downLabel={m['oralCategories.moveDown']({ name: row.name })}
                      onMove={move}
                    />
                  </div>
                  <SelectField
                    label={m['oralCategories.mapRoot']()}
                    value={row.targetId ?? ''}
                    items={[create, ...choices.map(root => ({ value: root.id, label: root.name }))]}
                    onChange={mapRoot}
                  />
                  {source.kind === documentOralCategory ? (
                    !source.documentId &&
                    !row.targetId && (
                      <DocumentField
                        disabled={mutation.isPending}
                        value={row.documentId ?? ''}
                        invalid={!row.documentId}
                        errors={
                          row.documentId ? [] : [{ message: m['oralCategories.missingDocument']() }]
                        }
                        onChange={mapDocument}
                      />
                    )
                  ) : (
                    <PathTree
                      paths={catalogue.paths}
                      value={row.pathIds}
                      disabled={mutation.isPending}
                      onValueChange={pathIds => update({ pathIds })}
                    />
                  )}
                </fieldset>
              )
            })}
          </>
        )}
      </form.Field>
      <form.Subscribe selector={state => state.values.roots}>
        {roots => (
          <form.Field name="children">
            {field => (
              <>
                {field.state.value.map((row, index) => {
                  const source = review.children.find(child => child.id === row.id)
                  const root = roots.find(entry => entry.id === source?.categoryId)

                  const parent = catalogue.categories.find(
                    entry =>
                      entry.id === (root?.targetId ?? source?.categoryId) ||
                      (!!root?.documentId && entry.documentId === root.documentId),
                  )

                  const move = (offset: number) =>
                    field.handleChange(movedBy(field.state.value, index, offset))

                  const update = (patch: Partial<typeof row>) =>
                    field.handleChange(rows =>
                      rows.map(child => (child.id === row.id ? { ...child, ...patch } : child)),
                    )

                  const mapChild = (value: string) =>
                    update({ targetId: value ? OralSubcategoryId.make(value) : null })

                  return (
                    <fieldset
                      key={row.id}
                      className="flex min-w-0 flex-col gap-2 rounded-xl border p-4"
                    >
                      <legend className="wrap-anywhere">
                        {parent?.name ?? root?.name} / {source?.name}
                      </legend>
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={m['oralCategories.name']()}
                          value={row.name}
                          required
                          disabled={!!row.targetId}
                          onChange={event => update({ name: event.target.value })}
                        />
                        <MoveButtons
                          first={index === 0}
                          last={index === field.state.value.length - 1}
                          pending={mutation.isPending}
                          upLabel={m['oralCategories.moveUp']({ name: row.name })}
                          downLabel={m['oralCategories.moveDown']({ name: row.name })}
                          onMove={move}
                        />
                      </div>
                      <SelectField
                        label={m['oralCategories.mapChild']()}
                        value={row.targetId ?? ''}
                        items={[
                          create,
                          ...(parent?.children ?? []).map(child => ({
                            value: child.id,
                            label: child.name,
                          })),
                        ]}
                        onChange={mapChild}
                      />
                      {!row.targetId && (
                        <p className="text-muted-foreground text-sm">
                          {m['oralCategories.warning']()}
                        </p>
                      )}
                    </fieldset>
                  )
                })}
              </>
            )}
          </form.Field>
        )}
      </form.Subscribe>
      <form.Subscribe selector={state => state.isValid}>
        {valid => !valid && <p role="alert">{m['oralCategories.error']()}</p>}
      </form.Subscribe>
      <Button
        className="self-start"
        type="submit"
        disabled={mutation.isPending}
      >
        {m['oralCategories.approve']()}
      </Button>
    </form>
  )
}
