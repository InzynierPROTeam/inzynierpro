import type { PublishWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  cosmeticChange,
  RevisionChangeKind,
  revisionChangeKindValues,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { getWrittenRevisionQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { SideBySide } from '~admin/features/content/components/SideBySide'
import { SubstantiveAfterWithdrawal } from '~admin/features/content/components/SubstantiveAfterWithdrawal'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { usePublishDraftMutation } from '../hooks/usePublishDraftMutation'
import { correctAnswerChanged, revisionDifferences } from '../utils/revisions'
import { questionRouteApi } from '../utils/routes'
import { RevisionContent, RevisionContentSkeleton } from './RevisionContent'

const publicationSchema = (asksChangeKind: boolean) =>
  Schema.Struct({
    version: QuestionDraftVersion,
    changeKind: asksChangeKind
      ? Schema.String.check(
          Schema.makeFilter(Schema.is(RevisionChangeKind), {
            message: m['content.changeKindRequired'](),
          }),
        )
      : Schema.String,
  })

const changeKinds = {
  [cosmeticChange]: {
    name: m['content.changeCosmetic'],
    effect: m['content.cosmeticEffect'],
  },
  [substantiveChange]: {
    name: m['content.changeSubstantive'],
    effect: m['writtenContent.substantiveEffect'],
  },
} satisfies Record<RevisionChangeKind, { name: () => string; effect: () => string }>

type PublishDraftProps = {
  revision: WrittenRevision
  publishedRevisionId: QuestionRevisionId | null
  disabled: boolean
}

export const PublishDraft: React.FC<PublishDraftProps> = ({
  revision,
  publishedRevisionId,
  disabled,
}) => {
  const [open, setOpen] = useState(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
          />
        }
      >
        {m['content.publish']()}
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-4xl"
        closeLabel={m['common.close']()}
      >
        <DialogHeader>
          <DialogTitle>{m['content.publishTitle']()}</DialogTitle>
          <DialogDescription>
            {publishedRevisionId
              ? m['content.publishDescription']()
              : m['content.firstPublication']()}
          </DialogDescription>
        </DialogHeader>
        {publishedRevisionId ? (
          <Republication
            draft={revision}
            publishedRevisionId={publishedRevisionId}
            onPublished={() => setOpen(false)}
          />
        ) : (
          <FirstPublication
            draft={revision}
            onPublished={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

type FirstPublicationProps = {
  draft: WrittenRevision
  onPublished: VoidFunction
}

const FirstPublication: React.FC<FirstPublicationProps> = ({ draft, onPublished }) => (
  <PublicationForm
    draft={draft}
    published={null}
    onPublished={onPublished}
  >
    <RevisionContent revision={draft} />
  </PublicationForm>
)

type RepublicationProps = FirstPublicationProps & { publishedRevisionId: QuestionRevisionId }

const Republication: React.FC<RepublicationProps> = ({
  draft,
  publishedRevisionId,
  onPublished,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()

  return (
    <SuspenseQueryWrapper fallback={<RepublicationSkeleton />}>
      <SuspenseQuery
        options={getWrittenRevisionQueryOptions(apiHttpClient, session.user.id, {
          params: { questionId, revisionId: publishedRevisionId },
        })}
        isDataEmpty={() => false}
      >
        {published => (
          <PublicationForm
            draft={draft}
            published={published}
            onPublished={onPublished}
          >
            <SideBySide
              first={
                <ComparedSide title={m['content.publishedRevision']()}>
                  <RevisionContent revision={published} />
                </ComparedSide>
              }
              second={
                <ComparedSide title={m['content.draft']()}>
                  <RevisionContent
                    revision={draft}
                    changed={revisionDifferences(published, draft)}
                  />
                </ComparedSide>
              }
            />
          </PublicationForm>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ComparedSideProps = {
  title: string
  children: React.ReactNode
}

const ComparedSide: React.FC<ComparedSideProps> = ({ title, children }) => (
  <div className="flex min-w-0 flex-col gap-3">
    <span className="font-medium">{title}</span>
    {children}
  </div>
)

const RepublicationSkeleton = () => (
  <SideBySide
    first={<RevisionContentSkeleton />}
    second={<RevisionContentSkeleton />}
  />
)

type PublicationFormProps = {
  draft: WrittenRevision
  published: WrittenRevision | null
  onPublished: VoidFunction
  children: React.ReactNode
}

const PublicationForm: React.FC<PublicationFormProps> = ({
  draft,
  published,
  onPublished,
  children,
}) => {
  const { questionId } = questionRouteApi.useParams()
  const mutation = usePublishDraftMutation(onPublished)

  const replacesWithdrawn = Boolean(published?.withdrawnAt)

  const chosenChangeKind = (value: string) => {
    if (replacesWithdrawn) {
      return substantiveChange
    }

    return Schema.is(RevisionChangeKind)(value) ? value : null
  }

  const form = useForm({
    defaultValues: { version: draft.version, changeKind: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.toType(publicationSchema(published !== null && !replacesWithdrawn)),
      ),
    },
    onSubmit: ({ value }) => {
      const request = {
        params: { questionId, revisionId: draft.revisionId },
        payload: {
          version: value.version,
          changeKind: chosenChangeKind(value.changeKind),
        },
      }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.publishing']() },
        success: { title: m['content.publicationDone']() },
        error: (error: PublishWrittenDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenDraftConflict', 'WrittenQuestionNotFound', 'ChangeKindMismatch', () =>
              m['content.conflict'](),
            ),
            Match.tag('WrittenDraftNotVerified', () => m['content.publishNotVerified']()),
            Match.tag('DraftVerificationOutdated', () => m['content.verificationOutdated']()),
            Match.tag('WrittenDraftContentInvalid', () =>
              m['writtenContent.explanationRequired'](),
            ),
            Match.orElse(() => m['content.publishFailed']()),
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
      className="flex min-w-0 flex-col gap-5"
      onSubmit={submitForm}
      noValidate
    >
      {children}
      {replacesWithdrawn && (
        <SubstantiveAfterWithdrawal effect={m['writtenContent.substantiveEffect']()} />
      )}
      {published && !replacesWithdrawn && (
        <form.Field name="changeKind">
          {field => (
            <FieldSet data-invalid={!field.state.meta.isValid}>
              <FieldLegend variant="label">{m['content.changeKind']()}</FieldLegend>
              {correctAnswerChanged(published, draft) && (
                <p className="text-sm font-medium">{m['writtenContent.suggestSubstantive']()}</p>
              )}
              <RadioGroup
                aria-label={m['content.changeKind']()}
                value={field.state.value}
                onValueChange={value => field.handleChange(String(value))}
                disabled={mutation.isPending}
              >
                {revisionChangeKindValues.map(changeKind => (
                  <Label
                    key={changeKind}
                    className="items-start"
                  >
                    <RadioGroupItem value={changeKind} />
                    <span className="flex flex-col gap-1">
                      {changeKinds[changeKind].name()}
                      <span className="text-muted-foreground font-normal">
                        {changeKinds[changeKind].effect()}
                      </span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
              {!field.state.meta.isValid && <FieldError errors={field.state.meta.errors} />}
            </FieldSet>
          )}
        </form.Field>
      )}
      <DialogFooter>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
            />
          }
        >
          {m['common.cancel']()}
        </DialogClose>
        <Button
          type="submit"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.publish']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
