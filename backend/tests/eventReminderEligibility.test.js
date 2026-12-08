import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isBeforeEventDay,
  isConfirmedAttendanceReminderEligible
} from '../src/utils/eventReminderEligibility.js'

test('allows reminders only before the event calendar day', () => {
  const eventStart = '2026-11-12T18:00:00.000Z'

  assert.equal(isBeforeEventDay(eventStart, new Date('2026-11-11T23:59:59.000Z')), true)
  assert.equal(isBeforeEventDay(eventStart, new Date('2026-11-12T00:00:00.000Z')), false)
  assert.equal(isBeforeEventDay(eventStart, new Date('2026-11-13T00:00:00.000Z')), false)
})

test('rejects missing or invalid event dates', () => {
  assert.equal(isBeforeEventDay(null, new Date('2026-11-11T00:00:00.000Z')), false)
  assert.equal(isBeforeEventDay('not-a-date', new Date('2026-11-11T00:00:00.000Z')), false)
})

test('allows manual attendance reminders only for confirmed attendees before event day', () => {
  const now = new Date('2026-11-11T12:00:00.000Z')
  const invitation = {
    statut: 'inscrit',
    evenements: { date_debut: '2026-11-12T18:00:00.000Z' }
  }

  assert.equal(isConfirmedAttendanceReminderEligible(invitation, now), true)
  assert.equal(isConfirmedAttendanceReminderEligible({ ...invitation, statut: 'envoye' }, now), false)
  assert.equal(isConfirmedAttendanceReminderEligible({
    ...invitation,
    evenements: { date_debut: '2026-11-11T18:00:00.000Z' }
  }, now), false)
})
