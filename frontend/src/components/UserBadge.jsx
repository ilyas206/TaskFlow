import { User, UserShield, UserStar } from "lucide-react";
import { roleLabels } from "../lib/labels";

export default function UserBadge({ user, compact = false, overlay = false }) {
    const sizeClass = compact
        ? overlay
            ? 'size-4 rounded-full border-2 border-card'
            : 'size-6 rounded-md'
        : 'size-8 rounded-xl'
    const positionClass = overlay ? 'absolute -bottom-1 -right-1 z-10' : ''
    const iconSize = compact ? (overlay ? 8 : 12) : 16

    return(
        <span
            title={user.is_admin ? 'Administrateur' : roleLabels[user.role]}
            className={`flex shrink-0 items-center justify-center ${sizeClass} ${positionClass} ${
            user.is_admin
                ? 'bg-amber-100 text-amber-700'
                : user.role === 'manager'
                ? 'bg-brand-50 text-brand-600'
                : 'bg-gray-100 text-ink'
            }`}
        >
            {user.is_admin ? (
            <UserShield size={iconSize} aria-hidden="true" />
            ) : user.role === 'manager' ? (
            <UserStar size={iconSize} aria-hidden="true" />
            ) : (
            <User size={iconSize} aria-hidden="true" />
            )}
        </span>
    )
}