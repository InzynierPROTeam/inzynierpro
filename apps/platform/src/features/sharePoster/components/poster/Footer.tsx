import { MAIN_PAGE_URL, POSTER_FOOTER_TITLE } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import { ArrowRight } from 'lucide-react'

import { Typography } from './Typography'

const footerLogoSize = 24

export const Footer = () => (
  <div className={posterClassNames.footer}>
    <Typography
      size="xs"
      className={posterClassNames.footerTitle}
    >
      {POSTER_FOOTER_TITLE}
    </Typography>
    <div className={posterClassNames.ctaPill}>
      <Typography
        size="3xs"
        color="primary"
        className={posterClassNames.cta}
      >
        {MAIN_PAGE_URL}
      </Typography>
      <ArrowRight
        size={footerLogoSize}
        strokeWidth={2}
        className={posterClassNames.ctaIcon}
      />
    </div>
  </div>
)
