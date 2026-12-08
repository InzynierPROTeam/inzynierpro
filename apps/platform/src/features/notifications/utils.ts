export const unreadNotificationsLabel = (unreadCount: number) =>
  unreadCount === 0 ? 'Powiadomienia' : `Powiadomienia, nieprzeczytane: ${unreadCount}`

export const formatUnreadCount = (unreadCount: number) =>
  unreadCount > 99 ? '99+' : `${unreadCount}`
