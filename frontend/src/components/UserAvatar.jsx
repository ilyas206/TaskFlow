import { getAvatarColor, initials } from '../lib/taskEvents'
import { roleLabels } from '../lib/labels'
import UserBadge from './UserBadge'

export default function UserAvatar({ user, sizeClass = 'size-8' }) {
  const role = user?.is_admin ? 'Administrateur' : roleLabels[user?.role]

  return (
    <span
      role="img"
      aria-label={[user?.name ?? 'Utilisateur', role].filter(Boolean).join(', ')}
      className={`relative flex ${sizeClass} shrink-0`}
    >
      <span
        title={user?.name}
        aria-hidden="true"
        className={`flex ${sizeClass} items-center justify-center rounded-full text-xs font-semibold text-white`}
        style={{ backgroundColor: getAvatarColor(user?.id ?? user?.name) }}
      >
        {initials(user?.name)}
      </span>
      <UserBadge user={user} compact overlay />
    </span>
  )
}
