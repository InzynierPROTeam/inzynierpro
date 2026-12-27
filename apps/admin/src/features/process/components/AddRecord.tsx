import { Button } from '@inzpro/ui/components/button'
import { Plus } from 'lucide-react'
import { useState } from 'react'

type AddRecordProps = {
  label: string
  children: (close: VoidFunction) => React.ReactNode
}

export const AddRecord = ({ label, children }: AddRecordProps) => {
  const [adding, setAdding] = useState(false)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Button
        variant="outline"
        className="self-start"
        aria-expanded={adding}
        onClick={() => setAdding(open => !open)}
      >
        <Plus />
        {label}
      </Button>
      {adding && children(() => setAdding(false))}
    </div>
  )
}
