import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Button } from '@inzpro/ui/components/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@inzpro/ui/components/collapsible'
import { ChevronDown } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { KnowledgeCheckRevisions } from './KnowledgeCheckRevisions'

type KnowledgeCheckHistoryProps = {
  checkId: OralKnowledgeCheckId
  currentRevisionId: OralKnowledgeCheckRevisionId
}

export const KnowledgeCheckHistory: React.FC<KnowledgeCheckHistoryProps> = ({
  checkId,
  currentRevisionId,
}) => (
  <Collapsible className="flex min-w-0 flex-col gap-2">
    <CollapsibleTrigger
      render={
        <Button
          type="button"
          variant="ghost"
          className="group/history self-start"
        />
      }
    >
      {m['content.history']()}
      <ChevronDown
        aria-hidden
        className="ease-out-strong transition-transform duration-200 group-data-panel-open/history:rotate-180 motion-reduce:transition-none"
      />
    </CollapsibleTrigger>
    <CollapsibleContent>
      <KnowledgeCheckRevisions
        checkId={checkId}
        currentRevisionId={currentRevisionId}
      />
    </CollapsibleContent>
  </Collapsible>
)
