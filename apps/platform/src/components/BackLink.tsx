import { Button } from '@inzpro/ui/components/button'
import {
  type AnyRouter,
  type RegisteredRouter,
  type UseLinkPropsOptions,
  useLinkProps,
  useLocation,
  useRouter,
} from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { type BackOrigin, getBackOrigin, subscribeBackOrigins } from '~platform/lib/back-navigation'

const backLabelOf = (router: AnyRouter, href: string | undefined) => {
  if (href === undefined) {
    return undefined
  }

  const [, , destination] = router.getMatchedRoutes(href.split(/[?#]/)[0] ?? href)

  return destination?.options.staticData?.backLabel
}

type BackLinkProps<TTo extends string> = {
  fallback?: UseLinkPropsOptions<RegisteredRouter, string, TTo>
}

export function BackLink<const TTo extends string>({ fallback }: BackLinkProps<TTo>) {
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

  return fallback === undefined ? null : <FallbackBackLink fallback={fallback} />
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
    const { pathname, search, hash } = new URL(origin.href, window.location.origin)

    void router
      .preloadRoute({
        to: pathname,
        search: router.options.parseSearch(search),
        hash: hash.slice(1),
      })
      .catch(() => undefined)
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
          onClick={event => {
            if (
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            ) {
              return
            }

            event.preventDefault()
            const steps = origin.index - location.state.__TSR_index

            if (steps < 0) {
              router.history.go(steps)
            } else {
              router.history.push(origin.href)
            }
          }}
        />
      }
    />
  )
}

type FallbackBackLinkProps<TTo extends string> = {
  fallback: UseLinkPropsOptions<RegisteredRouter, string, TTo>
}

function FallbackBackLink<const TTo extends string>({ fallback }: FallbackBackLinkProps<TTo>) {
  const router = useRouter()
  const linkProps = useLinkProps(fallback)
  const label = backLabelOf(router, linkProps.href) ?? 'Wróć'

  return (
    <BackLinkButton
      label={label}
      link={<a {...linkProps} />}
    />
  )
}
