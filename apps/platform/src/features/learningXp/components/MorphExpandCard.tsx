import { Button } from '@inzpro/ui/components/button'
import { XIcon } from 'lucide-react'
import { AnimatePresence, motion, type Transition, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

const escapeKey = 'Escape'
const tabKey = 'Tab'

const expandTransition = {
  type: 'tween',
  duration: 0.25,
  ease: [0.23, 1, 0.32, 1],
} satisfies Transition

const collapseTransition = { ...expandTransition, duration: 0.21 } satisfies Transition
const fadeTransition = { ...expandTransition, duration: 0.15 } satisfies Transition

type MorphExpandCardProps = {
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  summary: ReactNode
  children: ReactNode
  className: string
}

export const MorphExpandCard = ({
  label,
  open,
  onOpenChange,
  summary,
  children,
  className,
}: MorphExpandCardProps) => {
  const layoutId = useId()
  const reduceMotion = useReducedMotion()
  const sharedLayoutId = reduceMotion ? undefined : layoutId
  const trigger = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) {
      closeButton.current?.focus({ preventScroll: true })
    }
  }, [open])

  const close = () => onOpenChange(false)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === escapeKey) {
      event.preventDefault()
      close()
    }

    if (event.key === tabKey) {
      event.preventDefault()
      closeButton.current?.focus({ preventScroll: true })
    }
  }

  return (
    <>
      <motion.button
        ref={trigger}
        type="button"
        layoutId={sharedLayoutId}
        transition={collapseTransition}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => onOpenChange(true)}
        className={className}
      >
        {summary}
      </motion.button>
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence onExitComplete={() => trigger.current?.focus({ preventScroll: true })}>
            {open && (
              <div className="fixed inset-0 z-50">
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  onClick={close}
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                  <motion.div
                    layoutId={sharedLayoutId}
                    initial={reduceMotion ? { opacity: 0 } : false}
                    animate={reduceMotion ? { opacity: 1 } : undefined}
                    exit={reduceMotion ? { opacity: 0 } : undefined}
                    transition={reduceMotion ? fadeTransition : expandTransition}
                    role="dialog"
                    aria-modal="true"
                    aria-label={label}
                    onKeyDown={handleKeyDown}
                    className="bg-card text-card-foreground pointer-events-auto relative flex max-h-[85dvh] w-full max-w-100 flex-col overflow-hidden rounded-2xl border shadow-xl"
                  >
                    <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
                    <Button
                      ref={closeButton}
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute end-3 top-3"
                      onClick={close}
                    >
                      <XIcon />
                      <span className="sr-only">Zamknij</span>
                    </Button>
                  </motion.div>
                </div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  )
}
