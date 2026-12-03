import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { hasExamAccess } from '@inzpro/utils/exam-access'

import { materialUpdateRouteApi } from '../utils'
import { ChangedOralQuestionList } from './ChangedOralQuestionList'
import { ChangedWrittenQuestionList } from './ChangedWrittenQuestionList'

export const MaterialUpdateSection = () => {
  const { selectedPath } = materialUpdateRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-8">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Zmiany w materiale</SectionHeaderTitle>
          <SectionHeaderDescription>
            {`Pytania zmienione na ścieżce ${selectedPath.specialization.name}. Nauka trwa bez przerw, a nowe wersje pojawią się w kolejnych sesjach.`}
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      {hasExamAccess(selectedPath.accessScope, writtenExamAccess) && <ChangedWrittenQuestionList />}
      {hasExamAccess(selectedPath.accessScope, oralExamAccess) && <ChangedOralQuestionList />}
    </section>
  )
}
