import { formatDate } from '@inzpro/utils/date'
import { PublicationBadge } from '~admin/features/chambers/components/PublicationBadge'
import { m } from '~admin/paraglide/messages.js'

type RecordCardProps = {
  title: string
  summary: string
  published?: boolean
  checkedAt: string
  actions: React.ReactNode
}

export const RecordCard = ({ title, summary, published, checkedAt, actions }: RecordCardProps) => (
  <li className="flex min-w-0 flex-col gap-3 rounded-xl border p-4">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-medium wrap-anywhere">{title}</h3>
        <p className="text-muted-foreground text-sm wrap-anywhere">{summary}</p>
        <p className="text-muted-foreground text-sm">
          {m['records.checkedAt']({ date: formatDate(checkedAt) })}
        </p>
      </div>
      {published !== undefined && <PublicationBadge published={published} />}
    </div>
    <div className="flex flex-wrap gap-2">{actions}</div>
  </li>
)
