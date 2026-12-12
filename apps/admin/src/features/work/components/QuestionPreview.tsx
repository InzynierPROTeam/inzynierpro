import type { WorkTarget } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@inzpro/ui/components/collapsible'
import { RichText } from '@inzpro/ui/components/rich-text'
import { ChevronDown, CircleCheck } from 'lucide-react'
import { cx } from 'tailwind-variants'
import { m } from '~admin/paraglide/messages.js'

type QuestionPreviewProps = Pick<WorkTarget, 'oralBody' | 'questionText' | 'answers' | 'solution'>

export const QuestionPreview: React.FC<QuestionPreviewProps> = ({
  oralBody,
  questionText,
  answers,
  solution,
}) => (
  <Collapsible className="bg-card flex min-w-0 flex-col rounded-2xl border [overflow-wrap:anywhere]">
    <h3 className="flex">
      <CollapsibleTrigger className="group/question focus-visible:ring-ring/50 hover:bg-muted/50 flex min-w-0 flex-1 items-center justify-between gap-4 rounded-2xl px-4 py-4 text-left font-medium outline-none focus-visible:ring-3">
        <span>{questionText || m['work.oral_question']()}</span>
        <ChevronDown
          aria-hidden
          className="text-muted-foreground ease-out-strong size-4 shrink-0 transition-transform duration-200 group-data-panel-open/question:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
    </h3>
    <CollapsibleContent>
      <div className="flex flex-col gap-4 px-4 pb-4 text-sm">
        {oralBody && (
          <RichText
            content={oralBody.content}
            assets={oralBody.assets}
          />
        )}
        {answers.length > 0 && (
          <ul className="flex flex-col gap-1">
            {answers.map((answer, index) => (
              <li
                key={index}
                className={cx(
                  'flex items-start gap-3 rounded-xl px-3 py-2',
                  answer.correct && 'bg-success/10 font-medium',
                )}
              >
                <span className="text-muted-foreground w-4 shrink-0 text-center">{index + 1}.</span>
                <span className="min-w-0 flex-1">{answer.text}</span>
                {answer.correct && (
                  <CircleCheck
                    aria-label={m['work.correct']()}
                    className="text-success mt-0.5 size-4 shrink-0"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        {solution && (
          <div className="flex flex-col gap-1 border-t pt-4">
            <span className="text-muted-foreground text-xs font-medium">
              {m['work.solution']()}
            </span>
            <RichText
              content={solution.content}
              assets={solution.assets}
            />
          </div>
        )}
      </div>
    </CollapsibleContent>
  </Collapsible>
)
