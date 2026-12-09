import { ProgressiveBlur } from '@inzpro/ui/components/progressive-blur'
import { ThemeSwitchButton } from '@inzpro/ui/components/theme-switch'
import { Link } from '@tanstack/react-router'
import { appName } from '~platform/config/app'
import { layoutHeaderSlotId } from '~platform/config/layout'
import { LearningXpTotal } from '~platform/features/learningXp/components/LearningXpTotal'
import { NotificationBell } from '~platform/features/notifications/components/NotificationBell'
import { StreakButton } from '~platform/features/streak/components/StreakButton'
import { LogoHorizontal, Logo } from '~platform/layout/components/Logo'
import { ProfileButton } from '~platform/layout/components/ProfileButton'

import { MobileMenu } from './MobileMenu'
import { Sidebar } from './Sidebar'

export const Header = () => (
  <header className="layout-container sticky top-0 isolate z-30">
    <ProgressiveBlur
      position="top"
      className="relative -z-10 -mb-7 [--progressive-blur-color:var(--background)] [--progressive-blur-size:3rem]"
    />
    <nav
      aria-label="Główna nawigacja"
      className="layout-section relative px-8! py-0! max-md:px-6! max-sm:px-4!"
    >
      <Sidebar />
      <div className="border-border bg-background/50 grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-3xl border px-10 backdrop-blur-lg max-md:h-18 max-md:px-8 max-sm:gap-3 max-sm:px-5">
        <div className="flex items-center gap-3 justify-self-start max-lg:order-3 max-lg:justify-self-end">
          <div className="hidden max-lg:flex">
            <NotificationBell />
          </div>
          <MobileMenu />
          <Link
            to="/start"
            className="max-lg:hidden"
            aria-label={appName}
          >
            <LogoHorizontal />
          </Link>
        </div>

        <div className="max-lg:order-2">
          <Link
            to="/start"
            className="hidden max-lg:inline"
            aria-label={appName}
          >
            <Logo className="size-8" />
          </Link>
        </div>
        <div className="flex h-min items-center gap-2 justify-self-end max-lg:order-1 max-lg:flex-row-reverse max-lg:justify-self-start max-sm:gap-1.5">
          <LearningXpTotal className="max-lg:hidden" />
          <StreakButton />
          <div className="flex max-lg:hidden">
            <NotificationBell />
          </div>
          <ThemeSwitchButton className="max-lg:hidden" />
          <ProfileButton />
        </div>
      </div>
    </nav>
    <div
      id={layoutHeaderSlotId}
      className="absolute inset-x-0 top-full -z-10"
    />
  </header>
)
