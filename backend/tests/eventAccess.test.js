import test from 'node:test'
import assert from 'node:assert/strict'
import { isEventPast } from '../src/utils/eventAccess.js'

test('isEventPast rejects an event whose end time has passed', () => {
  const evenement = {
    date_debut: '2026-12-10T10:00:00.000Z',
    date_fin: '2026-12-10T12:00:00.000Z'
  }

  assert.equal(isEventPast(evenement, new Date('2026-12-10T12:00:01.000Z')), true)
})

test('isEventPast allows an event that is still active', () => {
  const evenement = {
    date_debut: '2026-12-10T10:00:00.000Z',
    date_fin: '2026-12-10T12:00:00.000Z'
  }

  assert.equal(isEventPast(evenement, new Date('2026-12-10T11:59:59.000Z')), false)
})

test('isEventPast falls back to the start date when no end date exists', () => {
  assert.equal(
    isEventPast({ date_debut: '2026-12-10T12:00:00.000Z' }, new Date('2026-12-10T12:00:00.000Z')),
    true
  )
})
