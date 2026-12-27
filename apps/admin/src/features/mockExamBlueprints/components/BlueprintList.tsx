import type { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { Card, CardContent } from '@inzpro/ui/components/card'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

type BlueprintListProps = { data: ManagedExamBlueprints }

export const BlueprintList = ({ data }: BlueprintListProps) => {
  const pathNames = new Map(data.paths.map(path => [path.id, path.name]))

  return data.blueprints.length === 0 ? (
    <p className="text-muted-foreground text-sm">{m['mockExamBlueprints.empty']()}</p>
  ) : (
    <Card>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {data.blueprints.map(blueprint => (
            <li
              key={blueprint.id}
              className="flex min-w-0 flex-col py-3 text-sm wrap-anywhere"
            >
              <Link
                to="/mock-exam-blueprints/$blueprintId"
                params={{ blueprintId: blueprint.id }}
                className="font-medium underline-offset-4 hover:underline"
              >
                {joinWithDivider(blueprint.sections.map(({ name }) => name))}
              </Link>
              <span className="text-muted-foreground">
                {m['mockExamBlueprints.summary']({
                  version: blueprint.version,
                  minutes: blueprint.durationMinutes,
                  threshold: blueprint.passThreshold,
                  questions: blueprint.sections.reduce(
                    (total, section) => total + section.questionCount,
                    0,
                  ),
                })}
              </span>
              <span className="text-muted-foreground">
                {blueprint.pathIds.length === 0
                  ? m['mockExamBlueprints.unassigned']()
                  : joinWithDivider(blueprint.pathIds.map(pathId => pathNames.get(pathId)))}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
