import { ProgressiveBlur } from '@inzpro/ui/components/progressive-blur'
import { Outlet } from '@tanstack/react-router'
import { BricksFlightLayer } from '~platform/features/learningXp/components/BricksFlightLayer'

import { Footer } from './components/Footer'
import { Header } from './components/Header'

export const AppLayout = () => (
  <>
    <Header />
    <div className="layout-section isolate min-h-0 flex-1 overflow-x-hidden p-0!">
      <main className="ml-78 flex min-w-0 flex-1 flex-col overflow-x-hidden pt-4 pb-12 max-lg:ml-0">
        <Outlet />
      </main>
    </div>
    <Footer />
    <ProgressiveBlur
      position="bottom"
      className="fixed [--progressive-blur-color:var(--background)] [--progressive-blur-size:2rem]"
    />
    <BricksFlightLayer />
  </>
)
