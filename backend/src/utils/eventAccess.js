export function isEventPast(evenement, now = new Date()) {
  if (!evenement) return false

  const reference = evenement.date_fin || evenement.date_debut
  if (!reference) return false

  const end = new Date(reference)
  const current = new Date(now)
  return !Number.isNaN(end.getTime()) &&
    !Number.isNaN(current.getTime()) &&
    end.getTime() <= current.getTime()
}
