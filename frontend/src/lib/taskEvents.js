import { formatDate } from './format'

// Initials for the avatar circles, for example "Ahmed Bennani" becomes "AB"
export function initials(name) {
  return (
    (name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  )
}

function hashUserId(userId) {
  let hash = 2166136261

  for (let index = 0; index < userId.length; index += 1) {
    hash = Math.imul(hash ^ userId.charCodeAt(index), 16777619)
  }

  return hash >>> 0
}

export function getAvatarColor(userId) {
  const identifier = String(userId ?? '')
  const numericId = Number(identifier)
  let seed

  if (identifier !== '' && Number.isInteger(numericId) && numericId >= 0 && numericId <= 0xffffffff) {
    let value = numericId >>> 0
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d)
    value = Math.imul(value ^ (value >>> 15), 0x846ca68b)
    seed = (value ^ (value >>> 16)) >>> 0
  } else {
    seed = hashUserId(identifier)
  }

  const hue = (seed / 0x100000000) * 360
  return `hsl(${hue} 68% 42%)`
}

// Builds the French sentence for one history entry
export function describeEvent(event) {
  const actor = event.user?.name ?? 'Un utilisateur'
  const data = event.data ?? {}

  switch (event.type) {
    case 'created':
      return `${actor} a créé cette tâche.`
    case 'moved':
      return `${actor} a déplacé cette tâche de « ${data.from} » vers « ${data.to} ».`
    case 'assigned':
      return `${actor} a ajouté ${data.name} à cette tâche.`
    case 'unassigned':
      return `${actor} a retiré ${data.name} de cette tâche.`
    case 'due_changed':
      if (!data.from) return `${actor} a défini l'échéance au ${formatDate(data.to)}.`
      if (!data.to) return `${actor} a retiré l'échéance (${formatDate(data.from)}).`
      return `${actor} a modifié l'échéance de ${formatDate(data.from)} à ${formatDate(data.to)}.`
    case 'comment_deleted':
      if (data.self) return `${actor} a supprimé son commentaire.`
      if (data.author) return `${actor} a supprimé un commentaire de ${data.author}.`
      return `${actor} a supprimé un commentaire.`
    default:
      return `${actor} a effectué une action.`
  }
}

export function formatEventTime(value) {
  return new Date(value).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}