const messages = {
  401: 'Votre session a expiré. Reconnectez-vous pour continuer.',
  403: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
  404: 'La ressource demandée est introuvable ou a été supprimée.',
  409: "Cette action n'est pas possible dans l'état actuel des données.",
  422: 'Les informations saisies sont invalides. Vérifiez les champs signalés.',
  429: 'Trop de tentatives. Veuillez patienter avant de réessayer.',
  500: 'Une erreur est survenue sur le serveur. Réessayez dans quelques instants.',
  502: 'Le serveur est temporairement indisponible. Réessayez dans quelques instants.',
  503: 'Le serveur est temporairement indisponible. Réessayez dans quelques instants.',
  504: 'Le serveur met trop de temps à répondre. Réessayez dans quelques instants.',
}

const genericBackendMessages = new Set([
  'The given data was invalid.',
  'Unauthenticated.',
  'Forbidden.',
  'Not Found.',
])

export function getFieldErrors(error) {
  const fieldErrors = error?.response?.data?.errors
  if (!fieldErrors || typeof fieldErrors !== 'object' || Array.isArray(fieldErrors)) return {}

  return Object.fromEntries(
    Object.entries(fieldErrors)
      .map(([field, messages]) => [
        field,
        (Array.isArray(messages) ? messages : [messages])
          .filter((message) => typeof message === 'string'),
      ])
      .filter(([, fieldMessages]) => fieldMessages.length > 0)
  )
}

export function getFieldError(error, field) {
  return Object.entries(getFieldErrors(error))
    .filter(([name]) => name === field || name.startsWith(`${field}.`))
    .flatMap(([, messages]) => messages)
    .join(' ')
}

// Prefer the specific French message returned by the API, with clear fallbacks.
export function getErrorMessage(error) {
  if (!error?.response) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
  }

  if (error.response.status >= 500) {
    return messages[error.response.status] ?? 'Une erreur est survenue sur le serveur. Réessayez dans quelques instants.'
  }

  const message = error.response.data?.message
  if (typeof message === 'string' && !genericBackendMessages.has(message)) {
    return message
  }

  const firstFieldError = Object.values(getFieldErrors(error)).flat()[0]
  if (firstFieldError) return firstFieldError

  return messages[error.response.status] ?? 'Une erreur inattendue est survenue. Réessayez.'
}
