import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'

type SessionChoiceProps = {
  session: SyllabusOptions['sessions'][number]
  selected: ReadonlyArray<ExamSessionId>
  onChange: (selected: Array<ExamSessionId>) => void
}

export const SessionChoice = ({ session, selected, onChange }: SessionChoiceProps) => {
  const toggle = (checked: boolean) =>
    onChange(checked ? [...selected, session.id] : selected.filter(id => id !== session.id))

  return (
    <Label>
      <Checkbox
        checked={selected.includes(session.id)}
        onCheckedChange={toggle}
      />
      {session.name}
    </Label>
  )
}
