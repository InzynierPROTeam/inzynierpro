import type { ScopedPath, SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { depthNames, unspecifiedDepth } from '../utils'

type PathVersionsProps = {
  versions: ScopedPath['versions']
  documents: ScopedPath['documents']
  sessions: SyllabusOptions['sessions']
}

export const PathVersions = ({ versions, documents, sessions }: PathVersionsProps) => {
  const sessionNames = new Map(
    sessions.map(session => [
      session.id,
      joinWithDivider([session.name, formatDate(session.writtenAt, undefined, getLocale())], ' '),
    ]),
  )

  const abbreviations = new Map(documents.map(document => [document.id, document.abbreviation]))

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 className="font-medium">{m['syllabi.pathLists']()}</h2>
      {versions.map(version => (
        <Card key={version.version}>
          <CardHeader>
            <CardTitle>
              <h3>{version.label}</h3>
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {version.sessionIds.length === 0
                ? m['syllabi.noListSessions']()
                : m['syllabi.listSessions']({
                    sessions: version.sessionIds.map(id => sessionNames.get(id)).join(', '),
                  })}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-1.5">
            <p className="text-sm">
              {m['syllabi.listDocuments']({ count: version.documents.length })}
            </p>
            <ul className="text-muted-foreground flex flex-col gap-1 text-sm">
              {version.documents.map(listed => (
                <li key={listed.documentId}>
                  {joinWithDivider(
                    [
                      abbreviations.get(listed.documentId),
                      listed.depth === null ? null : depthNames[listed.depth ?? unspecifiedDepth](),
                      listed.partialScope,
                    ],
                    ' · ',
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
