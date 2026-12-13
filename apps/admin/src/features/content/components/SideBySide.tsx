type SideBySideProps = {
  first: React.ReactNode
  second: React.ReactNode
}

export const SideBySide: React.FC<SideBySideProps> = ({ first, second }) => (
  <div className="flex min-w-0 flex-col gap-6 md:flex-row">
    <div className="min-w-0 md:flex-1">{first}</div>
    <div className="min-w-0 border-t pt-6 md:flex-1 md:border-t-0 md:border-l md:pt-0 md:pl-6">
      {second}
    </div>
  </div>
)
