import { FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { m } from '~admin/paraglide/messages.js'

type SubstantiveAfterWithdrawalProps = { effect: string }

export const SubstantiveAfterWithdrawal: React.FC<SubstantiveAfterWithdrawalProps> = ({
  effect,
}) => (
  <FieldSet>
    <FieldLegend variant="label">{m['content.changeKind']()}</FieldLegend>
    <p className="text-sm font-medium">{m['content.substantiveAfterWithdrawal']()}</p>
    <p className="text-muted-foreground text-sm">{effect}</p>
  </FieldSet>
)
