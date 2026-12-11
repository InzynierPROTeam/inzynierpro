import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Award } from 'lucide-react'

import { RankingTile } from './RankingTile'
import { StartLinkTile } from './StartLinkTile'

export const LearningAchievementsSection = () => (
  <section
    aria-labelledby="start-achievements-title"
    className="app-layout-section @container gap-8"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="start-achievements-title"
          render={<h2 />}
        >
          Odznaki i ranking
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Odkrywaj odznaki za postępy w nauce i porównuj swój wynik z innymi osobami z Twojej sesji.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <div className="flex flex-col gap-6 @2xl:flex-row">
      <StartLinkTile
        title="Moje odznaki"
        icon={<Award />}
        to="/profil/odznaki"
        preload={false}
        className="@2xl:flex-1"
      >
        <CardContent>
          <CardDescription>
            Zobacz zdobyte odznaki i sprawdź, jak odblokować kolejne.
          </CardDescription>
        </CardContent>
      </StartLinkTile>
      <RankingTile />
    </div>
  </section>
)
