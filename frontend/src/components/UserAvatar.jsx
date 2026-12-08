import { getAvatarColor, initials } from '../lib/taskEvents'
import UserBadge from './UserBadge'

export default function UserAvatar({ user, sizeClass = 'size-8' }) {
  return (
    <span className={`relative flex ${sizeClass} shrink-0`}>
      <span
        title={user?.name}
        className={`flex ${sizeClass} items-center justify-center rounded-full text-xs font-semibold text-white`}
        style={{ backgroundColor: getAvatarColor(user?.id ?? user?.name) }}
      >
        {initials(user?.name)}
      </span>
      <UserBadge user={user} compact overlay />
    </span>
  )
}
