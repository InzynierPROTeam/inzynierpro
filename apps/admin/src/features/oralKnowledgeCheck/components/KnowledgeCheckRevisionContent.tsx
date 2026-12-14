import type { KnowledgeCheckRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { Badge } from '@inzpro/ui/components/badge'
import { RichText } from '@inzpro/ui/components/rich-text'
import { m } from '~admin/paraglide/messages.js'

import { knowledgeCheckFormatNames } from '../utils/labels'

type KnowledgeCheckRevisionContentProps = { revision: KnowledgeCheckRevision }

export const KnowledgeCheckRevisionContent: React.FC<KnowledgeCheckRevisionContentProps> = ({
  revision,
}) => (
  <div className="flex min-w-0 flex-col gap-3 wrap-anywhere">
    <Badge
      variant="outline"
      className="self-start"
    >
      {knowledgeCheckFormatNames[revision.format]()}
    </Badge>
    <p>{revision.prompt}</p>
    <ul className="flex flex-col gap-2">
      {revision.options.map(option => (
        <li
          key={option.id}
          className="flex items-start justify-between gap-3 rounded-xl border px-3 py-2"
        >
          <span className="min-w-0">{option.text}</span>
          {option.isCorrect && (
            <Badge variant="secondary">{m['knowledgeCheckContent.correct']()}</Badge>
          )}
        </li>
      ))}
    </ul>
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-muted-foreground text-xs font-medium">
        {m['knowledgeCheckContent.explanation']()}
      </span>
      <RichText
        content={revision.explanation.content}
        assets={revision.explanation.assets}
      />
    </div>
    {revision.withdrawalReason && (
      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-muted-foreground text-xs font-medium">
          {m['content.withdrawReason']()}
        </span>
        {revision.withdrawalReason}
      </div>
    )}
  </div>
)
