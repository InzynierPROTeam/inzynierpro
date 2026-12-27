import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Inbox } from 'lucide-react'

type EmptyMessageProps = { title: string }

export const EmptyMessage = ({ title }: EmptyMessageProps) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Inbox />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
