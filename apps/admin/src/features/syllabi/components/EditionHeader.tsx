import type { SyllabusEditionDetails } from '@inzpro/api-contracts/modules/syllabi/responses'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

type EditionHeaderProps = { details: SyllabusEditionDetails }

export const EditionHeader = ({ details }: EditionHeaderProps) => (
  <SectionHeader>
    <SectionHeaderContent>
      <SectionHeaderTitle render={<h1 />}>
        {joinWithDivider([details.series.name, details.edition.number], ' · ')}
      </SectionHeaderTitle>
      <p className="text-muted-foreground">
        {joinWithDivider(
          [
            m['syllabi.stateDateOn']({
              date: formatDate(details.edition.stateDate, undefined, getLocale()),
            }),
            details.interpretation
              ? m['syllabi.version']({ version: details.interpretation.version })
              : m['syllabi.notInterpreted'](),
          ],
          ' · ',
        )}
      </p>
    </SectionHeaderContent>
  </SectionHeader>
)
