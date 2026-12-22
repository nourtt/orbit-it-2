import {DateTime} from 'luxon'

export function monthCounts(rows) {
  const counts = Array(12).fill(0)
  for (const row of rows) {
    const month = DateTime.fromISO(row.enrolled, {zone:'utc'}).month
    counts[month - 1]++
  }
  return counts
}
