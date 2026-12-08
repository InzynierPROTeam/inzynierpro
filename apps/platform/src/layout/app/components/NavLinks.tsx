import { Link } from '@tanstack/react-router'
import {
  Building2,
  BookOpen,
  Home,
  Library,
  Mic2,
  PenLine,
  Smartphone,
  Trophy,
  User2,
} from 'lucide-react'
import { cx } from 'tailwind-variants'
import { ExternalLink } from '~platform/components/ExternalLink'
import { ExternalLinks } from '~platform/config/app'

const mobileLinkClassName =
  'group relative flex items-center gap-1 text-current/80 transition-colors duration-150 hover:text-current before:pointer-events-none before:absolute before:-bottom-1 before:left-0 before:h-px before:w-full before:origin-right before:scale-x-0 before:bg-current before:transition-transform before:duration-300 hover:before:origin-left hover:before:scale-x-100 data-[status=active]:text-primary-foreground data-[status=active]:before:scale-x-100'

const desktopLinkClassName =
  'text-foreground/70 hover:bg-muted/70 -mx-3 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium'

const links = [
  { to: '/start', label: 'Start', icon: Home },
  { to: '/pisemny', label: 'Egzamin pisemny', icon: PenLine },
  { to: '/ustny', label: 'Egzamin ustny', icon: Mic2 },
  { to: '/zrodla', label: 'Źródła', icon: Library },
  { to: '/moja-izba', label: 'Moja izba', icon: Building2 },
  { to: '/ranking', label: 'Ranking', icon: Trophy },
  { to: '/profil', label: 'Konto', icon: User2 },
] as const

const itemClassName = (mobile: boolean) => cx(!mobile && 'py-2.5 first:pt-0 last:pb-0')

type NavLinksProps = {
  onNavigate?: () => void
  mobile?: boolean
}

export const NavLinks = ({ onNavigate, mobile = false }: NavLinksProps) => (
  <ul className={cx('flex flex-col', mobile ? 'gap-4' : 'divide-border divide-y')}>
    {links.map(({ to, label, icon: Icon }) => (
      <li
        key={to}
        className={itemClassName(mobile)}
      >
        <Link
          to={to}
          onClick={onNavigate}
          className={cx(
            mobile ? mobileLinkClassName : desktopLinkClassName,
            !mobile && 'data-[status=active]:bg-muted data-[status=active]:text-foreground',
          )}
        >
          <Icon className={cx(mobile ? 'size-4' : 'size-5')} />
          {label}
        </Link>
      </li>
    ))}
    <li className={itemClassName(mobile)}>
      <ExternalLink
        href={ExternalLinks.knowledge}
        onClick={onNavigate}
        className={cx(mobile ? mobileLinkClassName : desktopLinkClassName)}
      >
        <BookOpen className={cx(mobile ? 'size-4' : 'size-5')} />
        Baza wiedzy
      </ExternalLink>
    </li>
    <li className={itemClassName(mobile)}>
      <ExternalLink
        href={ExternalLinks.mobileApp}
        onClick={onNavigate}
        className={cx(mobile ? mobileLinkClassName : desktopLinkClassName)}
      >
        <Smartphone className={cx(mobile ? 'size-4' : 'size-5')} />
        Aplikacja mobilna
      </ExternalLink>
    </li>
  </ul>
)
