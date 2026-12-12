import { ThemeSwitchButton } from '@inzpro/ui/components/theme-switch'
import { Outlet } from '@tanstack/react-router'
import { LanguageSwitcher } from '~admin/components/LanguageSwitcher'
import { m } from '~admin/paraglide/messages.js'

type FocusedLayoutProps = {
  children?: React.ReactNode
}

export const FocusedLayout: React.FC<FocusedLayoutProps> = ({ children = <Outlet /> }) => (
  <div className="flex min-h-dvh w-full flex-col">
    <header className="flex items-center justify-end gap-2 px-4 py-3">
      <LanguageSwitcher />
      <ThemeSwitchButton label={m['theme.toggle']()} />
    </header>
    <main className="flex flex-1 flex-col">{children}</main>
  </div>
)
