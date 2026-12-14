// Lease end dates are calendar dates in India, regardless of the agent's device.
const calendar = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Kolkata',
})

export function indiaToday(now = new Date()) {
  const parts = calendar.formatToParts(now)
  return ['year', 'month', 'day']
    .map((field) => parts.find((item) => item.type === field)?.value)
    .join('-')
}

export const followUpDays = 30

export function leaseStatus(
  endDate: string | null,
  today: string,
): 'overdue' | 'soon' | 'missing' | 'later' {
  if (!endDate) return 'missing'
  const days = (Date.parse(endDate) - Date.parse(today)) / 86_400_000
  if (days < 0) return 'overdue'
  if (days <= followUpDays) return 'soon'
  return 'later'
}

// Review past and imminent dates first, then collect missing dates.
export function rentalQueue<T extends { leaseEndDate: string | null }>(
  rentals: T[],
  today: string,
) {
  const priority = { overdue: 0, soon: 1, missing: 2, later: 3 }
  return rentals
    .map((rental) => ({
      rental,
      status: leaseStatus(rental.leaseEndDate, today),
    }))
    .sort(
      (a, b) =>
        priority[a.status] - priority[b.status] ||
        (a.rental.leaseEndDate || '').localeCompare(
          b.rental.leaseEndDate || '',
        ),
    )
}
