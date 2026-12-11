import { badgeRewards } from '@inzpro/domain/modules/learning-xp/badge'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import {
  Award,
  ClipboardCheck,
  Flag,
  ListChecks,
  type LucideIcon,
  Mic2,
  PenLine,
} from 'lucide-react'

type BricksRule = {
  title: string
  description: string
  bricks: string
  icon: LucideIcon
}

const badgeAmounts = Object.values(badgeRewards)

const bricksRules: ReadonlyArray<BricksRule> = [
  {
    title: 'Odpowiedź w nauce pisemnej',
    description:
      '+2 za poprawną bez podpowiedzi, +1 za poprawną z notatką, +1 za powtórkę w zaplanowanym terminie',
    bricks: '1',
    icon: PenLine,
  },
  {
    title: 'Samoocena w nauce ustnej',
    description: 'Za każde pytanie, które ocenisz po odpowiedzi',
    bricks: '2',
    icon: Mic2,
  },
  {
    title: 'Pytanie w mini-quizie',
    description: '+1 za poprawną odpowiedź',
    bricks: '1',
    icon: ListChecks,
  },
  {
    title: 'Odpowiedź w egzaminie próbnym',
    description: '+1 za poprawną odpowiedź',
    bricks: '1',
    icon: ClipboardCheck,
  },
  {
    title: 'Ukończony egzamin próbny',
    description: '+10 za zdany egzamin. Liczą się do 3 egzaminów dziennie',
    bricks: '10',
    icon: ClipboardCheck,
  },
  {
    title: 'Przejście całego materiału',
    description: 'Gdy przejdziesz cały materiał pisemny lub ustny ścieżki',
    bricks: '1000',
    icon: Flag,
  },
  {
    title: 'Nowa odznaka',
    description:
      'Nagroda zależy od odznaki. Jej wysokość sprawdzisz w zakładce Odznaki i cegiełki.',
    bricks: `${Math.min(...badgeAmounts)}–${Math.max(...badgeAmounts)}`,
    icon: Award,
  },
]

export const BricksRulesSection = () => (
  <section
    aria-labelledby="bricks-rules-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="bricks-rules-title"
          render={<h2 />}
        >
          Jak zbierać cegiełki
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Cegiełki liczą się do rankingu i zostają po resecie ścieżki. To samo pytanie daje je raz
          dziennie.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <ItemGroup
      render={<ul />}
      className="grid @2xl:grid-cols-2"
    >
      {bricksRules.map(({ title, description, bricks, icon: Icon }) => (
        <Item
          key={title}
          render={<li />}
          variant="background-soft"
        >
          <ItemMedia>
            <IconWrapper
              variant="background"
              size="sm"
            >
              <Icon />
            </IconWrapper>
          </ItemMedia>
          <ItemContent className="gap-1">
            <ItemTitle className="line-clamp-none">{title}</ItemTitle>
            <ItemDescription className="line-clamp-none text-xs">{description}</ItemDescription>
          </ItemContent>
          <ItemActions className="text-primary font-semibold tabular-nums">+{bricks}</ItemActions>
        </Item>
      ))}
    </ItemGroup>
  </section>
)
