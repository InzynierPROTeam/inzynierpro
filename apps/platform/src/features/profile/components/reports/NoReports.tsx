import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Flag } from 'lucide-react'

export const NoReports = () => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Flag />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie masz jeszcze zgłoszeń</EmptyTitle>
        <EmptyDescription>
          Błąd w pytaniu zgłosisz po udzieleniu odpowiedzi, przy wyjaśnieniu. Pytania z egzaminu
          zgłosisz przyciskiem powyżej, a problem lub pomysł dotyczący aplikacji – z menu konta.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)
