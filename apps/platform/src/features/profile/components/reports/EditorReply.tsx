import type React from 'react'

type EditorReplyProps = { reply: string | null }

export const EditorReply: React.FC<EditorReplyProps> = ({ reply }) =>
  reply !== null && (
    <div className="bg-muted flex flex-col gap-0.5 rounded-2xl px-4 py-3 text-sm">
      <p className="text-muted-foreground text-xs">Odpowiedź redakcji</p>
      <p className="wrap-anywhere whitespace-pre-line">{reply}</p>
    </div>
  )
