import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

type EditionPdfProps = { url: string }

export const EditionPdf = ({ url }: EditionPdfProps) => {
  const [shown] = useState(url)

  return (
    <div className="flex min-w-0 flex-col gap-2 xl:sticky xl:top-4">
      <a
        href={url}
        className="self-start text-sm underline"
        target="_blank"
        rel="noreferrer"
      >
        {m['syllabi.openPdf']()}
      </a>
      <iframe
        src={shown}
        title={m['syllabi.originalPdf']()}
        className="h-[60vh] w-full rounded-md border xl:h-[85vh]"
      />
    </div>
  )
}
