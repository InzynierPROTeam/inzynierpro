import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { m } from '~admin/paraglide/messages.js'

import type { InterpretationItem } from '../lib/interpretation'
import { readingProblemNames } from '../utils'

type ReadingProblemsProps = {
  item: InterpretationItem
  onVerify: (verified: boolean) => void
}

export const ReadingProblems = ({ item, onVerify }: ReadingProblemsProps) => (
  <div className="border-destructive flex min-w-0 flex-col gap-2 rounded-md border p-3 text-sm">
    <ul className="list-disc ps-4">
      {item.problems.map(problem => (
        <li key={problem}>{readingProblemNames[problem]()}</li>
      ))}
    </ul>
    <Label>
      <Checkbox
        checked={item.verified}
        onCheckedChange={onVerify}
      />
      {m['syllabi.verified']()}
    </Label>
  </div>
)
