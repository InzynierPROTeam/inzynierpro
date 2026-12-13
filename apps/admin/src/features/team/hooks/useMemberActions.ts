import { createContext, use } from 'react'

import type { MemberDialog } from '../components/MemberDialogs'

type MemberActionsContextValue = {
  openDialog: (dialog: MemberDialog) => void
}

export const MemberActionsContext = createContext<MemberActionsContextValue | null>(null)

export const useMemberActions = () => {
  const context = use(MemberActionsContext)

  if (!context) {
    throw new Error('MemberActionItems must be rendered inside MemberActions')
  }

  return context
}
