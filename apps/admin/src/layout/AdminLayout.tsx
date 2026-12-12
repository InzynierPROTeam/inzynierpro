import { appName } from '@inzpro/config/app'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@inzpro/ui/components/sidebar'
import { Outlet } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import { AdminSidebar } from './components/AdminSidebar'

export const AdminLayout = () => (
  <SidebarProvider>
    <AdminSidebar />
    <SidebarInset>
      <header className="flex items-center gap-2 border-b px-4 py-2">
        <SidebarTrigger label={m['nav.toggle']()} />
        <span className="font-bold md:hidden">{appName}</span>
      </header>
      <Outlet />
    </SidebarInset>
  </SidebarProvider>
)
