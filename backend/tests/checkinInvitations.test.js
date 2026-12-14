import test from 'node:test'
import assert from 'node:assert/strict'
import { listCheckinInvitations } from '../src/services/checkinInvitations.js'
import { requireRoles } from '../src/middleware/auth.js'

function createSupabaseStub(rows, queryError = null) {
  const calls = {}
  const client = {
    from(table) {
      calls.table = table
      return {
        select(columns) {
          calls.columns = columns
          return this
        },
        eq(column, value) {
          calls.filter = { column, value }
          return this
        },
        order(column, options) {
          calls.order = { column, options }
          return Promise.resolve({
            data: rows.filter(row => row[calls.filter.column] === calls.filter.value),
            error: queryError
          })
        }
      }
    }
  }

  return { client, calls }
}

test('check-in invitation list is restricted to the requested event and required fields', async () => {
  const rows = [
    { evenement_id: 'event-1', id: 'inv-1', token: 'token-1' },
    { evenement_id: 'event-2', id: 'inv-2', token: 'token-2' }
  ]
  const { client, calls } = createSupabaseStub(rows)

  const invitations = await listCheckinInvitations(client, 'event-1')

  assert.deepEqual(invitations, [rows[0]])
  assert.equal(calls.table, 'invitations')
  assert.deepEqual(calls.filter, { column: 'evenement_id', value: 'event-1' })
  assert.deepEqual(calls.order, { column: 'created_at', options: { ascending: false } })
  assert.match(calls.columns, /token/)
  assert.match(calls.columns, /prenom, nom, email, telephone, organisation, titre_poste, categorie/)
  assert.doesNotMatch(calls.columns, /notes_rsvp|expires_at|revoked_at/)
})

test('check-in invitation query errors are surfaced', async () => {
  const queryError = new Error('database unavailable')
  const { client } = createSupabaseStub([], queryError)

  await assert.rejects(() => listCheckinInvitations(client, 'event-1'), queryError)
})

test('check-in access allows accueil and rejects other roles', () => {
  const authorize = requireRoles('super_admin', 'admin', 'accueil')
  let accueilPassed = false
  authorize({ user: { role: 'accueil' } }, {}, () => { accueilPassed = true })
  assert.equal(accueilPassed, true)

  let forbiddenStatus = 0
  authorize(
    { user: { role: 'lecteur' } },
    { status(code) { forbiddenStatus = code; return this }, json() {} },
    () => assert.fail('lecteur must not be authorized')
  )
  assert.equal(forbiddenStatus, 403)
})
