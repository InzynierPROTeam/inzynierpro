import type {
  QuestionReference,
  ResolvedRichContent,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { Button } from '@inzpro/ui/components/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@inzpro/ui/components/collapsible'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Item, ItemActions, ItemContent, ItemMedia } from '@inzpro/ui/components/item'
import { RichText } from '@inzpro/ui/components/rich-text'
import { ChevronDown, Lightbulb } from 'lucide-react'
import type React from 'react'
import { cn } from 'tailwind-variants'
import { QuestionReferences } from '~platform/features/sources/components/QuestionReferences'

export const SessionAnswerExplanation: React.FC<React.ComponentProps<typeof Item>> = ({
  children,
  ...props
}) => (
  <Item
    variant="outline"
    {...props}
  >
    <ItemMedia className="typeset h-lh self-start">
      <IconWrapper size="sm">
        <Lightbulb />
      </IconWrapper>
    </ItemMedia>
    {children}
  </Item>
)

type SessionAnswerExplanationContentProps = { explanation: ResolvedRichContent }

export const SessionAnswerExplanationContent: React.FC<SessionAnswerExplanationContentProps> = ({
  explanation,
}) => (
  <ItemContent>
    <RichText
      content={explanation.content}
      assets={explanation.assets}
    />
  </ItemContent>
)

export const SessionAnswerExplanationActions: React.FC<
  React.ComponentProps<typeof ItemActions>
> = ({ className, ...props }) => (
  <ItemActions
    className={cn('basis-full justify-end', className)}
    {...props}
  />
)

type SessionAnswerExplanationMoreProps = { references: ReadonlyArray<QuestionReference> }

export const SessionAnswerExplanationMore: React.FC<SessionAnswerExplanationMoreProps> = ({
  references,
}) =>
  references.length > 0 && (
    <Collapsible className="flex basis-full flex-col">
      <CollapsibleTrigger
        className="group/explanation-more self-start"
        render={
          <Button
            variant="ghost"
            size="sm"
          />
        }
      >
        <span className="group-data-panel-open/explanation-more:hidden">Pokaż więcej</span>
        <span className="hidden group-data-panel-open/explanation-more:inline">Pokaż mniej</span>
        <ChevronDown className="ease-out-strong transition-transform duration-200 group-data-panel-open/explanation-more:rotate-180 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="pt-3">
          <QuestionReferences references={references} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
