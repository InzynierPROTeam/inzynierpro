import { m } from '~admin/paraglide/messages.js'

type SearchMatch = {
  readonly snippet?: string | undefined
  readonly approximate?: boolean | undefined
}

type SearchSnippetProps = { match: SearchMatch }

export const SearchSnippet = ({ match }: SearchSnippetProps) =>
  match.snippet ? (
    <p className="text-muted-foreground max-w-lg text-sm wrap-anywhere whitespace-normal">
      {match.approximate && <strong>{m.approximateMatch()} </strong>}
      {match.snippet
        .split(/(<b>.*?<\/b>)/gu)
        .map((part, index) =>
          part.startsWith('<b>') ? (
            <mark key={index}>{part.slice('<b>'.length, -'</b>'.length)}</mark>
          ) : (
            part
          ),
        )}
    </p>
  ) : null
