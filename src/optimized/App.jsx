import {memo, useMemo, useCallback, useState, lazy, Suspense} from 'react'
import {Dashboard, RecordRow, Summary} from '../shared/ui'
import {initialFilters, records, query, summarize, toggle} from '../shared/model'

import WindowedGrid from '../shared/WindowedGrid'

const LazyInsights = lazy(() => import('../shared/Insights'))
const StableSummary = memo(Summary)
const StableRow = memo(RecordRow)

function Insights(props) {
  return <Suspense fallback={<p role="status">Loading insights…</p>}><LazyInsights {...props}/></Suspense>
}

function MemoGrid(props) {
  return <WindowedGrid {...props} Row={StableRow}/>
}

export default function Optimized() {
  const [filters, setFilters] = useState(initialFilters)
  const [saved, setSaved] = useState(new Set())
  // Saving a row only affects membership when the Saved filter is active.
  const membership = filters.savedOnly ? saved : null
  const rows = useMemo(() => query(records, filters, membership), [filters, membership])
  const counts = useMemo(() => summarize(rows), [rows])
  const onToggle = useCallback(id => setSaved(previous => toggle(previous, id)), [])
  return <Dashboard version="optimized" {...{filters, setFilters, rows, counts, saved, onToggle}}
    SummaryView={StableSummary} Grid={MemoGrid} Insights={Insights}/>
}
