import assert from 'node:assert/strict'
import test from 'node:test'
import { indiaToday, leaseStatus, rentalQueue } from '../src/lib/lease.ts'

test('lease follow-ups use the Indian calendar, including the last day and day 30', () => {
  assert.equal(indiaToday(new Date('2026-12-13T18:29:59Z')), '2026-12-13')
  const today = indiaToday(new Date('2026-12-13T18:30:00Z'))
  assert.equal(today, '2026-12-14')
  assert.equal(leaseStatus('2026-12-13', today), 'overdue')
  assert.equal(leaseStatus(today, today), 'soon')
  assert.equal(leaseStatus('2027-01-13', today), 'soon')
  assert.equal(leaseStatus('2027-01-14', today), 'later')
  assert.equal(leaseStatus(null, today), 'missing')
})

test('past dates and nearest renewals come before undated or later leases', () => {
  const dates = [null, '2028-03-31', '2028-03-02', '2028-02-28', '2028-02-29']
  const rows = dates.map((leaseEndDate) => ({ leaseEndDate }))
  const queue = rentalQueue(rows, '2028-02-29')
  assert.deepEqual(
    queue.map(({ rental }) => rental.leaseEndDate),
    ['2028-02-28', '2028-02-29', '2028-03-02', null, '2028-03-31'],
  )
  assert.equal(rows[0].leaseEndDate, null)
})
