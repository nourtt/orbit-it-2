import {useLayoutEffect, useRef, useState} from 'react'
import {RecordRow, Scroller} from './ui'
import {windowRange} from './model'

export default function WindowedGrid({rows, saved, onToggle, filters, Row = RecordRow}) {
  const [scrollTop, setScrollTop] = useState(0)
  const ref = useRef(null)
  useLayoutEffect(() => {
    ref.current.scrollTop = 0
    setScrollTop(0)
  }, [filters])
  const [start, end] = windowRange(rows.length, scrollTop)
  return <Scroller length={rows.length} innerRef={ref} onScroll={e => setScrollTop(e.currentTarget.scrollTop)}>
    {rows.slice(start, end).map((row, offset) => <Row key={row.id} row={row}
      index={start + offset} saved={saved.has(row.id)} onToggle={onToggle}/>)}
  </Scroller>
}
