import {useLayoutEffect, useRef, useState} from 'react'
import {Dashboard, RecordRow, Summary, Scroller} from '../shared/ui'
import {initialFilters, records, query, summarize, toggle} from '../shared/model'
import WindowedGrid from '../shared/WindowedGrid'
import Insights from '../shared/Insights'

function FullGrid({rows, saved, onToggle, filters}) {
  const ref = useRef(null)
  useLayoutEffect(() => { ref.current.scrollTop = 0 }, [filters])
  return <Scroller length={rows.length} innerRef={ref}>
    {rows.map((row, index) => <RecordRow key={row.id} {...{row, index, onToggle}} saved={saved.has(row.id)}/>)}
  </Scroller>
}

export default function Initial() {
  const [filters, setFilters] = useState(initialFilters)
  const [saved, setSaved] = useState(new Set())
  const rows = query(records, filters, saved)
  const counts = summarize(rows)
  const onToggle = id => setSaved(previous => toggle(previous, id))
  return <Dashboard version="initial" {...{filters, setFilters, rows, counts, saved, onToggle}}
    SummaryView={Summary} Grid={WINDOW_ONLY ? WindowedGrid : FullGrid} Insights={Insights}/>
}
