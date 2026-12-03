import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { UserX } from 'lucide-react'

import { DeleteAccountDialog } from './DeleteAccountDialog'

export const DeleteAccountItem = () => (
  <Item
    variant="background-soft"
    role="listitem"
  >
    <ItemMedia>
      <IconWrapper
        variant="background"
        size="sm"
      >
        <UserX />
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-1">
      <ItemDescription className="text-xs">Konto</ItemDescription>
      <ItemTitle className="line-clamp-none">Usuń konto i swoje dane</ItemTitle>
    </ItemContent>
    <ItemActions>
      <DeleteAccountDialog />
    </ItemActions>
  </Item>
)
