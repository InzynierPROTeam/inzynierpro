import { appName } from '@inzpro/config/app'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@inzpro/ui/components/sidebar'
import { ThemeSwitchButton } from '@inzpro/ui/components/theme-switch'
import { Link } from '@tanstack/react-router'
import { LanguageSwitcher } from '~admin/components/LanguageSwitcher'
import { SignOutButton } from '~admin/features/auth/components/SignOutButton'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'
import { rootPath } from '~admin/utils/pathnames'

import { visibleGroups } from '../utils'

export const AdminSidebar = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { setOpenMobile } = useSidebar()

  const closeDrawer = () => setOpenMobile(false)

  return (
    <Sidebar label={m['nav.label']()}>
      <SidebarHeader className="px-5 pt-4">
        <p className="flex flex-col">
          <span className="font-bold">{appName}</span>
          <span className="text-muted-foreground text-xs">{m['app.title']()}</span>
        </p>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={m['nav.label']()}>
          {visibleGroups(session).map(({ label: groupLabel, sections }) => (
            <SidebarGroup key={sections[0]?.to}>
              {groupLabel && <SidebarGroupLabel>{groupLabel()}</SidebarGroupLabel>}
              <SidebarMenu>
                {sections.map(({ to, label, icon: SectionIcon }) => (
                  <SidebarMenuItem key={to}>
                    <SidebarMenuButton
                      render={
                        <Link
                          to={to}
                          onClick={closeDrawer}
                          activeOptions={{ exact: to === rootPath }}
                          activeProps={{ 'data-active': '' }}
                        />
                      }
                    >
                      <SectionIcon />
                      <span>{label()}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter className="items-start gap-3 p-4">
        <p className="text-muted-foreground w-full px-3 text-xs break-all">{session.user.email}</p>
        <LanguageSwitcher />
        <ThemeSwitchButton label={m['theme.toggle']()} />
        <SignOutButton />
      </SidebarFooter>
    </Sidebar>
  )
}
