import { getCookie, setCookie } from '@inzpro/browser-utils/cookie'
import { mergeProps, renderElement, type RenderProp } from '@ui-sdk/react/primitive'
import { Duration } from 'effect'
import { PanelLeftIcon } from 'lucide-react'
import * as React from 'react'
import { cn } from 'tailwind-variants'

import { useIsMobile } from '../hooks/use-mobile.js'
import { Button, type ButtonProps } from './button.js'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './sheet.js'

const openCookieName = 'sidebar_state'

const openCookieMaxAge = Duration.days(365)

const keyboardShortcut = 'b'

const readStoredOpen = () => {
  const stored = getCookie(openCookieName)

  return stored === null ? undefined : stored === String(true)
}

type SidebarContextValue = {
  state: 'expanded' | 'collapsed'
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null)

function useSidebar() {
  const context = React.use(SidebarContext)

  if (context === null) {
    throw new Error('useSidebar must be used within a SidebarProvider.')
  }

  return context
}

type SidebarProviderProps = React.ComponentProps<'div'>

function SidebarProvider({ className, children, ...props }: SidebarProviderProps) {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = React.useState(false)
  const [open, setOpen] = React.useState(() => readStoredOpen() ?? true)

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile(current => !current)

      return
    }

    setCookie(openCookieName, String(!open), { maxAge: openCookieMaxAge })
    setOpen(!open)
  }, [isMobile, open])

  React.useEffect(() => {
    const toggleOnShortcut = (event: KeyboardEvent) => {
      if (event.key === keyboardShortcut && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener('keydown', toggleOnShortcut)

    return () => window.removeEventListener('keydown', toggleOnShortcut)
  }, [toggleSidebar])

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      state: open ? 'expanded' : 'collapsed',
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [open, isMobile, openMobile, toggleSidebar],
  )

  return (
    <SidebarContext value={value}>
      <div
        data-slot="sidebar-wrapper"
        className={cn(
          'group/sidebar-wrapper flex min-h-svh w-full [--sidebar-width:16rem]',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarContext>
  )
}

type SidebarProps = React.ComponentProps<'div'> & {
  label: string
}

function Sidebar({ label, className, children, ...props }: SidebarProps) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar()

  if (isMobile) {
    return (
      <Sheet
        open={openMobile}
        onOpenChange={setOpenMobile}
      >
        <SheetContent
          data-slot="sidebar"
          side="left"
          showCloseButton={false}
          className={cn(
            'bg-sidebar text-sidebar-foreground p-0 [--sidebar-width:18rem] data-[side=left]:w-(--sidebar-width)',
            className,
          )}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{label}</SheetTitle>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      data-slot="sidebar"
      data-state={state}
      className="group text-sidebar-foreground hidden md:block"
    >
      <div
        data-slot="sidebar-gap"
        className="relative w-(--sidebar-width) transition-[width] duration-200 ease-linear group-data-[state=collapsed]:w-0"
      />
      <div
        data-slot="sidebar-container"
        className={cn(
          'bg-sidebar fixed inset-y-0 start-0 z-10 flex h-svh w-(--sidebar-width) flex-col border-e transition-[inset-inline-start,visibility] duration-200 ease-linear group-data-[state=collapsed]:invisible group-data-[state=collapsed]:start-[calc(var(--sidebar-width)*-1)]',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </div>
  )
}

type SidebarTriggerProps = ButtonProps & {
  label: string
}

function SidebarTrigger({ label, onClick, ...props }: SidebarTriggerProps) {
  const { toggleSidebar } = useSidebar()

  const toggle: NonNullable<ButtonProps['onClick']> = (event, details) => {
    onClick?.(event, details)
    toggleSidebar()
  }

  return (
    <Button
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      onClick={toggle}
      {...props}
    >
      <PanelLeftIcon className="rtl:rotate-180" />
      <span className="sr-only">{label}</span>
    </Button>
  )
}

function SidebarInset({ className, ...props }: React.ComponentProps<'main'>) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn('bg-background relative flex w-full min-w-0 flex-1 flex-col', className)}
      {...props}
    />
  )
}

function SidebarHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn('flex flex-col gap-2 p-2', className)}
      {...props}
    />
  )
}

function SidebarFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('flex flex-col gap-2 p-2', className)}
      {...props}
    />
  )
}

function SidebarContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn('flex min-h-0 flex-1 flex-col gap-2 overflow-auto', className)}
      {...props}
    />
  )
}

function SidebarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-group"
      className={cn('relative flex w-full min-w-0 flex-col p-2', className)}
      {...props}
    />
  )
}

function SidebarGroupLabel({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot="sidebar-group-label"
      className={cn('text-muted-foreground px-3 pb-1 text-xs font-medium', className)}
      {...props}
    />
  )
}

function SidebarMenu({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu"
      className={cn('flex w-full min-w-0 flex-col gap-0.5', className)}
      {...props}
    />
  )
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="sidebar-menu-item"
      className={cn('relative', className)}
      {...props}
    />
  )
}

type SidebarMenuButtonProps = React.ComponentProps<'button'> & {
  render?: RenderProp
}

function SidebarMenuButton({ render, className, ...props }: SidebarMenuButtonProps) {
  return renderElement(
    'button',
    mergeProps(
      { 'data-slot': 'sidebar-menu-button' },
      {
        className: cn(
          'ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground flex h-9 w-full items-center gap-2 overflow-hidden rounded-xl px-3 py-2 text-start text-sm outline-hidden focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 data-active:font-medium [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate',
          className,
        ),
      },
      props,
    ),
    render,
  )
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
}
