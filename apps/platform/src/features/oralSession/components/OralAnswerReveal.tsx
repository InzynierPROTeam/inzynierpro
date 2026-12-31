import type {
  QuestionReference,
  ResolvedRichContent,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@inzpro/ui/components/collapsible'
import { RichText } from '@inzpro/ui/components/rich-text'
import { ChevronDown } from 'lucide-react'
import type React from 'react'
import { oralAnswerVisibilityStore } from '~platform/features/oralSession/stores'

import { useOralAnswerVisibility } from '../hooks/useOralAnswerVisibility'
import { OralAnswerExpansion } from './OralAnswerExpansion'
import { OralAnswerReferences } from './OralAnswerReferences'

type OralAnswerRevealProps = {
  expansion: ResolvedRichContent | null
  answer: ResolvedRichContent
  references: ReadonlyArray<QuestionReference>
}

export const OralAnswerReveal: React.FC<OralAnswerRevealProps> = ({
  answer,
  expansion,
  references,
}) => {
  const isVisible = useOralAnswerVisibility()

  return (
    <Collapsible
      open={isVisible}
      onOpenChange={oralAnswerVisibilityStore.set}
    >
      <h3 className="flex">
        <CollapsibleTrigger className="group/answer focus-visible:ring-ring/50 flex flex-1 items-center justify-between gap-4 rounded-md py-2 text-left font-medium outline-none focus-visible:ring-3">
          <span>
            Odpowiedź{' '}
            {!isVisible && (
              <span className="text-muted-foreground font-normal">(kliknij, aby rozwinąć)</span>
            )}
          </span>
          <ChevronDown
            aria-hidden
            className="text-muted-foreground ease-out-strong size-4 shrink-0 transition-transform duration-200 group-data-panel-open/answer:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
      </h3>
      <CollapsibleContent>
        <div className="flex flex-col gap-4 pt-3">
          <RichText
            content={answer.content}
            assets={answer.assets}
          />
          {expansion && <OralAnswerExpansion expansion={expansion} />}
          <OralAnswerReferences references={references} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
