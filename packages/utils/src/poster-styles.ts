export const posterTypographyClassNames = {
  size: {
    '3xs': 'text-[24px]',
    '2xs': 'text-[30px]',
    xs: 'text-[36px]',
    sm: 'text-[42px]',
    md: 'text-[48px]',
    lg: 'text-[54px]',
    xl: 'text-[60px]',
    '2xl': 'text-[72px]',
    '3xl': 'text-[90px]',
  },
  color: {
    primary: 'text-primary',
    'primary-soft': 'text-primary/70',
    'primary-foreground': 'text-primary-foreground',
    'primary-foreground-soft': 'text-primary-foreground/70',
  },
} as const

export const posterClassNames = {
  safeArea:
    'gradient-brand bg-linear-to-br text-primary-foreground font-poster relative flex flex-col overflow-hidden p-20',
  layout: 'justify-between',
  header: 'flex flex-row items-start justify-between',
  logo: 'object-contain',
  appName: 'leading-loose font-bold tracking-wider',
  hashtags: 'leading-relaxed tracking-wide',
  cta: 'leading-tight font-bold tracking-wider',
  ctaPill:
    'bg-primary-foreground flex flex-row items-center gap-4 self-center rounded-full px-[30px] py-[15px]',
  ctaIcon: 'text-primary size-6',
  streakBody: 'flex flex-col items-center pb-20',
  streakValue: 'text-center text-[300px] leading-snug font-black',
  streakSubtitle: '-mt-12 text-center leading-tight font-bold',
  streakDescription: 'mt-4 text-center leading-tight tracking-wide',
  examResultBody: 'flex flex-col items-center gap-5 pb-20',
  examResultValue: 'text-center text-[220px] leading-snug font-bold',
  examResultStatus: 'text-center leading-tight font-bold',
  examResultCorrectAnswers: 'text-center leading-tight font-semibold',
  examResultPath: 'text-center leading-tight',
  examResultDescription: 'text-center leading-tight tracking-wide',
  footer: '-mb-15 flex flex-col items-center gap-6 py-8',
  footerTitle: 'text-center leading-tight font-semibold',
} as const
