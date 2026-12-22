export const courses = [
  'Algorithms', 'Database Systems', 'Web Development', 'Machine Learning',
  'Computer Networks', 'Cloud Computing', 'Software Testing', 'Cybersecurity'
]
const first = 'Amina Alikhan Aigerim Dias Samal Arman Ayana Amir Dana Alina Nurlan Aidana Timur Diana Almas Mira Asel Ilyas Medina Adil Kamila Damir Aliya Iman'.split(' ')
const last = 'Sadyk Omar Zhaksylyk Ibray Nurlybek Kim Akhmet Baizhan Ulan Kassen Serik Aitov Lee Beket Askar Zhan Kairov Iskakov Shakir Nurtay Sapar Temir'.split(' ')
export const states = ['Completed', 'In progress', 'At risk']
export const initialFilters = {q: '', course: '', status: '', order: 'id', asc: true, savedOnly: false}

export function generate(count = 5000, seed = 896) {
  // A local seed makes independent builds produce identical enrolments.
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  const pick = values => values[Math.floor(rand() * values.length)]
  return Array.from({length: count}, (_, i) => {
    const id = i + 1
    const name = pick(first) + ' ' + pick(last)
    const course = pick(courses)
    const start = Math.floor(rand() * 305)
    const age = 354 - start
    const score = rand()
    const completed = score < (0.81 - courses.indexOf(course) * 0.026) * Math.min(1, age / 115)
    const progress = completed ? 100 : 5 + Math.floor(rand() * 91)
    // A review flag is a simple rule, not a predictive model.
    const status = completed ? states[0] : age >= 90 && progress < 40 ? states[2] : states[1]
    const enrolled = new Date(Date.UTC(2026, 0, 1 + start)).toISOString().slice(0, 10)
    return {id, code: 'IT-' + String(id).padStart(5, '0'), name, course, enrolled, progress, status}
  })
}

export const records = generate()
export function query(rows, filters, saved) {
  const {q, course, status, savedOnly, order, asc} = filters
  const needle = q.toLowerCase().trim()
  const result = rows.filter(row =>
    (!course || course === row.course) && (!status || row.status === status) &&
    (!savedOnly || saved.has(row.id)) &&
    (!needle || (row.name + ' ' + row.code + ' ' + row.course).toLowerCase().includes(needle)))
  return result.sort((a, b) => {
    const x = a[order], y = b[order]
    const comparison = typeof x === 'number' ? x - y : x.localeCompare(y, 'en')
    return (asc ? comparison : -comparison) || a.id - b.id
  })
}
export function summarize(rows) {
  const counts = Object.fromEntries(states.map(s => [s, 0]))
  for (const row of rows) counts[row.status]++
  return [rows.length, ...states.map(s => counts[s])]
}
export function toggle(previous, id) {
  const updated = new Set(previous)
  if (updated.has(id)) updated.delete(id)
  else updated.add(id)
  return updated
}
export const HEIGHT = 58, VIEWPORT = 406, BUFFER = 4
export function windowRange(total, scrollTop) {
  const y = Math.max(0, Math.min(scrollTop, total * HEIGHT - VIEWPORT))
  return [Math.max(0, Math.floor(y / HEIGHT) - BUFFER),
    Math.min(total, Math.ceil((y + VIEWPORT) / HEIGHT) + BUFFER)]
}
