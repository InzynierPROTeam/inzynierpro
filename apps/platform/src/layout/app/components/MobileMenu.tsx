import { SocialsLinks } from '@inzpro/config/social'
import { useMobileMenu } from '@inzpro/ui/hooks/use-mobile-menu'
import { ClientOnly } from '@tanstack/react-router'
import { createPortal } from 'react-dom'
import { cx } from 'tailwind-variants'
import { Icon } from '~platform/components/Icon'
import { SocialIcon } from '~platform/components/SocialIcon'
import { Hamburger } from '~platform/layout/components/Hamburger'

import { MobileThemeSwitch } from './MobileThemeSwitch'
import { NavLinks } from './NavLinks'

function MobileMenuPortal({ children }: React.PropsWithChildren) {
  return createPortal(children, document.body)
}

export const MobileMenu = () => {
  const {
    isOpen,
    setIsOpen,
    touchStart,
    handleTouchEnd,
    handleTouchMove,
    handleTouchStart,
    style,
  } = useMobileMenu('right')

  return (
    <>
      <ClientOnly>
        <MobileMenuPortal>
          <nav
            id="app-mobile-menu"
            aria-label="Nawigacja mobilna"
            aria-hidden={!isOpen}
            inert={!isOpen}
            className={cx(
              'gradient-brand text-primary-foreground border-border touch-none overflow-x-hidden overflow-y-auto rounded-3xl border bg-linear-to-br',
              'fixed hidden flex-1 flex-col items-center justify-center gap-6 py-8 pt-4 max-lg:flex',
              'top-[calc(var(--spacing)*20+var(--spacing)*6*2)] z-100 max-md:top-[calc(var(--spacing)*18+var(--spacing)*6*2)]',
              'h-[calc(100dvh-var(--spacing)*20-var(--spacing)*6*3)] max-md:h-[calc(100dvh-var(--spacing)*18-var(--spacing)*6*3)]',
              'left-10 max-md:left-8 max-sm:left-6',
              'w-[calc(100vw-var(--spacing)*10*2)] max-md:w-[calc(100vw-var(--spacing)*8*2)] max-sm:w-[calc(100vw-var(--spacing)*6*2)]',
              !touchStart && 'transition-all ease-in-out',
            )}
            style={style}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <NavLinks
              mobile
              onNavigate={() => setIsOpen(false)}
            />
            <MobileThemeSwitch />
            <div className="flex gap-x-4">
              <SocialIcon
                href={SocialsLinks.Instagram}
                icon={
                  <Icon
                    name="Instagram"
                    className="fill-primary size-5"
                  />
                }
                label="Instagram"
                className="text-primary bg-primary-foreground/90 hover:bg-primary-foreground"
              />
              <SocialIcon
                href={SocialsLinks.Facebook}
                icon={
                  <Icon
                    name="Facebook"
                    className="size-5"
                  />
                }
                label="Facebook"
                className="text-primary bg-primary-foreground/90 hover:bg-primary-foreground"
              />
              <SocialIcon
                href={SocialsLinks.TikTok}
                icon={
                  <Icon
                    name="Tiktok"
                    className="size-4.25"
                  />
                }
                label="TikTok"
                className="text-primary bg-primary-foreground/90 hover:bg-primary-foreground"
              />
            </div>
          </nav>
        </MobileMenuPortal>
      </ClientOnly>
      <Hamburger
        isOpen={isOpen}
        onToggle={() => setIsOpen(prev => !prev)}
        menuId="app-mobile-menu"
      />
    </>
  )
}
