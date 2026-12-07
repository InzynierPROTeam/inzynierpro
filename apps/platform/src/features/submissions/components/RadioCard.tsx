import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { RadioGroupItemRaw } from '@inzpro/ui/components/radio-group'
import type { LucideIcon } from 'lucide-react'
import type React from 'react'

type RadioCardProps = {
  value: string
  label: string
  icon: LucideIcon
}

export const RadioCard: React.FC<RadioCardProps> = ({ value, label, icon: Icon }) => (
  <RadioGroupItemRaw
    value={value}
    className="border-border bg-card/60 hover:not-data-checked:border-primary/40 data-checked:border-primary data-checked:bg-card flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-start transition-[border-color,background-color] duration-200 ease-out max-sm:gap-2 max-sm:p-3"
  >
    <IconWrapper
      size="sm"
      variant="primary-soft"
    >
      <Icon aria-hidden="true" />
    </IconWrapper>
    <span className="text-sm font-medium">{label}</span>
  </RadioGroupItemRaw>
)
