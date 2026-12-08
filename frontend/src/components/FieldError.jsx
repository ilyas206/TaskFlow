import { getFieldError } from '../lib/errors'

export default function FieldError({ error, field }) {
  const message = getFieldError(error, field)
  if (!message) return null

  return <p role="alert" className="text-xs text-red-600 sm:text-sm">{message}</p>
}
