import { appName } from '@inzpro/config/app'
import { SHARE_POSTER_LOGO_SIZE } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'

import { Typography } from './Typography'

export const Header = () => (
  <div className={posterClassNames.header}>
    <img
      src="/images/shared/logo-figure.png"
      alt=""
      className={posterClassNames.logo}
      style={{ width: SHARE_POSTER_LOGO_SIZE, height: SHARE_POSTER_LOGO_SIZE }}
    />
    <Typography
      size="xs"
      className={posterClassNames.appName}
    >
      {appName}
    </Typography>
  </div>
)
