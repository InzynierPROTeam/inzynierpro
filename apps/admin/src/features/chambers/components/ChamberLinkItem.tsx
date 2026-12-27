import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { ChevronRight } from 'lucide-react'

type ChamberLinkItemProps = {
  title: string
  description?: string
  link: React.ReactElement
}

export const ChamberLinkItem = ({ title, description, link }: ChamberLinkItemProps) => (
  <li>
    <Item
      variant="outline"
      render={link}
    >
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        {description && <ItemDescription>{description}</ItemDescription>}
      </ItemContent>
      <ItemActions>
        <ChevronRight className="size-4" />
      </ItemActions>
    </Item>
  </li>
)
