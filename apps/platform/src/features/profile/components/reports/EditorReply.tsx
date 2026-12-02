import type React from 'react'

type EditorReplyProps = { reply: string | null }

export const EditorReply: React.FC<EditorReplyProps> = ({ reply }) =>
  reply !== null && (
    <p className="text-sm">
      <span className="font-medium">Odpowiedź redakcji:</span> {reply}
    </p>
  )
