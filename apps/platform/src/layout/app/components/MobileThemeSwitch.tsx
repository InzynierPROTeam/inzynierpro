import type { Theme } from '@inzpro/react-utils/theme'
import { Button } from '@inzpro/ui/components/button'
import { WithThemeSwitch } from '@inzpro/ui/components/theme-switch'
import { useTheme } from '@inzpro/ui/providers/theme-provider'
import { type LucideIcon, Monitor, Moon, Sun } from 'lucide-react'

const themeOptions = {
  light: { label: 'Tryb jasny', icon: Sun },
  dark: { label: 'Tryb ciemny', icon: Moon },
  system: { label: 'Tryb systemowy', icon: Monitor },
} satisfies Record<Theme, { label: string; icon: LucideIcon }>

export const MobileThemeSwitch = () => {
  const { theme } = useTheme()
  const { label, icon: Icon } = themeOptions[theme]

  return (
    <WithThemeSwitch>
      {onToggle => (
        <Button
          variant="secondary"
          size="lg"
          onClick={onToggle}
          aria-label={`${label}. Przełącz motyw`}
          className="text-primary bg-primary-foreground/90 hover:bg-primary-foreground hover:text-primary max-w-6xs w-full rounded-full"
        >
          <Icon />
          {label}
        </Button>
      )}
    </WithThemeSwitch>
  )
}
