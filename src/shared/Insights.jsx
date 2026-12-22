import {DateTime} from 'luxon'
import {monthCounts} from './months'
import {courses} from './model'

// Only this view needs calendar arithmetic and localized month names.
export default function Insights({rows}) {
  if (!rows.length) return <p>No matching enrolments to analyse.</p>
  const byCourse = new Map(courses.map(c => [c, {count:0, completed:0}]))
  const starts = monthCounts(rows)
  for (const row of rows) {
    const group = byCourse.get(row.course)
    group.count++
    if (row.progress === 100) group.completed++
  }
  const jan = DateTime.utc(2026,1,1).setLocale('en')
  return <div className="insights">
    <p>Completion among {rows.length.toLocaleString('en-US')} matching enrolments</p>
    {[...byCourse].filter(([,g]) => g.count).map(([course,g]) => {
      const rate = (g.completed / g.count * 100).toFixed(1) + '%'
      return <div key={course} className="bar"><span>{course}</span><span className="track"><i style={{width:rate}}/></span><span>{rate}</span></div>
    })}
    <h3>Enrolments by start month</h3>
    <div className="hist">{starts.map((value,i) =>
      <div key={i}>{value}<i style={{height: 55 * value / Math.max(...starts)}}/>{jan.plus({months:i}).toFormat('MMM')}</div>)}</div>
  </div>
}
