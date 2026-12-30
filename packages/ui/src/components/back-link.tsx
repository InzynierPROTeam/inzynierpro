import {
  type BackOrigin,
  getBackOrigin,
  subscribeBackOrigins,
} from '@inzpro/react-utils/back-navigation'
import {
  type AnyRouter,
  type RouterHistory,
  type RegisteredRouter,
  type UseLinkPropsOptions,
  useLinkProps,
  useLocation,
  useRouter,
} from '@tanstack/react-router'
import { Predicate } from 'effect'
import { ChevronLeft } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { Button } from '~ui/components/button.js'

export type BackLabel = string | (() => string)

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    backLabel?: BackLabel
  }
}

const internalUrl = (router: AnyRouter, href: string) => {
  const url = new URL(href, router.origin)

  return new URL(router.rewrite?.input?.({ url }) ?? url, router.origin)
}

const backLabelOf = (router: AnyRouter, href: string | undefined) => {
  if (href === undefined) {
    return undefined
  }

  const [, , destination] = router.getMatchedRoutes(internalUrl(router, href).pathname)
  const label = destination?.options.staticData?.backLabel

  return Predicate.isString(label) ? label : label?.()
}

type BackLinkProps<TTo extends string> = {
  fallback?: UseLinkPropsOptions<RegisteredRouter, string, TTo>
  fallbackLabel: string
}

export function BackLink<const TTo extends string>({
  fallback,
  fallbackLabel,
}: BackLinkProps<TTo>) {
  const router = useRouter()
  const location = useLocation()

  const origin = useSyncExternalStore(
    subscribeBackOrigins,
    () => getBackOrigin(location),
    () => undefined,
  )

  const originLabel = backLabelOf(router, origin?.href)

  if (origin !== undefined && originLabel !== undefined) {
    return (
      <OriginBackLink
        origin={origin}
        label={originLabel}
      />
    )
  }

  return fallback === undefined ? null : (
    <FallbackBackLink
      fallback={fallback}
      fallbackLabel={fallbackLabel}
    />
  )
}

type BackLinkButtonProps = { link: React.ReactElement; label: string }

const BackLinkButton: React.FC<BackLinkButtonProps> = ({ link, label }) => (
  <Button
    variant="ghost"
    className="-ml-3 self-start max-lg:-mt-8"
    render={link}
  >
    <ChevronLeft /> {label}
  </Button>
)

type OriginBackLinkProps = { origin: BackOrigin; label: string }

const OriginBackLink: React.FC<OriginBackLinkProps> = ({ origin, label }) => {
  const router = useRouter()
  const location = useLocation()

  const preloadOrigin = () => {
    const { pathname, search, hash } = internalUrl(router, origin.href)

    void router
      .preloadRoute({
        to: pathname,
        search: router.options.parseSearch(search),
        hash: hash.slice(1),
      })
      .catch(() => undefined)
  }

  const navigateBack = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }

    event.preventDefault()
    const navigation: { history: RouterHistory } = router
    const steps = origin.index - location.state.__TSR_index

    if (steps < 0) {
      navigation.history.go(steps)
    } else {
      navigation.history.push(origin.href)
    }
  }

  return (
    <BackLinkButton
      label={label}
      link={
        <a
          href={origin.href}
          onMouseEnter={preloadOrigin}
          onFocus={preloadOrigin}
          onTouchStart={preloadOrigin}
          onClick={navigateBack}
        />
      }
    />
  )
}

type FallbackBackLinkProps<TTo extends string> = {
  fallback: UseLinkPropsOptions<RegisteredRouter, string, TTo>
  fallbackLabel: string
}

function FallbackBackLink<const TTo extends string>({
  fallback,
  fallbackLabel,
}: FallbackBackLinkProps<TTo>) {
  const router = useRouter()
  const linkProps = useLinkProps(fallback)

  return (
    <BackLinkButton
      label={backLabelOf(router, linkProps.href) ?? fallbackLabel}
      link={<a {...linkProps} />}
    />
  )
}
