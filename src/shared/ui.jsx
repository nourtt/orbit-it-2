import {useRef, useEffect, useState, useLayoutEffect} from 'react'
import {ArrowDown, ArrowUp, ArrowUpDown, Search, Star, ChevronDown,
  ChartNoAxesColumn, CheckCheck, CircleDashed, TriangleAlert, UsersRound, X, Orbit} from 'lucide-react'
import {courses, states, initialFilters, HEIGHT, VIEWPORT} from './model'

const format = n => n.toLocaleString('en-US')
const icons = [UsersRound, CheckCheck, CircleDashed, TriangleAlert]
const labels = ['Enrolments', ...states]
export function Summary({counts}) {
  return <div className="summary" aria-label="Summary of matching records">
    {counts.map((n, i) => {
      const Icon = icons[i]
      return <section className={'card tint' + i} key={i}>
        <div className="label"><Icon size={17}/>{labels[i]}</div>
        <div className="value">{format(n)}<span>{i === 0 ? (n === 1 ? 'record' : 'records') :
          counts[0] ? (n / counts[0] * 100).toFixed(1) + '%' : '—'}</span></div>
        {i === 0 && <i className="ring"/>}
      </section>
    })}
  </div>
}

export function RecordRow({row, saved, onToggle, index}) {
  if (PROFILE) window.metrics.rows++
  const {code, progress, name, course, status, enrolled, id} = row
  return <div role="row" data-row={id} aria-rowindex={index + 2} className={'line data tint' + (states.indexOf(status) + 1)}
    style={{top: index * HEIGHT, height: HEIGHT}}>
    <div role="cell" className="person"><span aria-hidden="true" className={'avatar color' + (id % 5)}>
      {name.split(' ').map(s => s[0]).join('')}</span><div>{name}<small>{code}</small></div></div>
    <div role="cell">{course}</div>
    <div role="cell" className="date">{enrolled}</div>
    <div role="cell" className="progress"><span><i style={{width: progress + '%'}}/></span>{progress}%</div>
    <div role="cell"><span className="status">{status}</span></div>
    <div role="cell"><button className="star" aria-label={'Save ' + code} aria-pressed={saved}
      onClick={() => onToggle(id)}><Star size={17} fill={saved ? 'currentColor' : 'none'}/></button></div>
  </div>
}

function Picker({items, value, change, label}) {
  return <label className="picker"><select value={value} aria-label={label}
    onChange={e => change(e.target.value)}>
    <option value="">{label}</option>
    {items.map(s => <option key={s}>{s}</option>)}
  </select><ChevronDown size={14}/></label>
}
const columns = [['name','Student'], ['course','Course'], ['enrolled','Enrolled'], ['progress','Progress'], ['status','Status']]
export function Dashboard({version, filters, setFilters, saved, rows, counts, SummaryView, Grid, Insights, onToggle}) {
  useLayoutEffect(() => { performance.mark('orbit-mounted') }, [])
  const [panel, setPanel] = useState(false)
  const dialog = useRef(null)
  useEffect(() => {if (panel) dialog.current.showModal()}, [panel])
  const change = patch => setFilters(f => ({...f, ...patch}))
  const {asc, order, q, course, status, savedOnly} = filters
  return <>
    <header><div className="wrap top">
      <div className="brand"><span><Orbit size={23}/></span>Orbit IT</div>
      <span className="sub">Academic analytics</span>
      <nav aria-label="Application version">{['initial','optimized'].map(v =>
        <a key={v} href={'../' + v + '/'} aria-current={version === v ? 'page' : undefined}>{v === 'initial' ? 'Initial' : 'Optimized'}</a>)}</nav>
    </div></header>
    <main className="wrap">
      <div className="heading"><div><h1>Course completion</h1><p>IT programme, 2026 cohort <span className="divider"/> 21 December 2026</p></div>
        <button className="primary" onClick={() => setPanel(true)}><ChartNoAxesColumn size={17}/>Course insights</button></div>
      <SummaryView counts={counts}/>
      <div className="sheet">
        <div className="toolbar">
          <label className="search"><Search size={17}/><input type="search" aria-label="Search records"
           placeholder="Search student, ID or course" value={q} onChange={e => change({q:e.target.value})}/></label>
          <Picker items={courses} label="All courses" value={course} change={course => change({course})}/>
          <Picker items={states} label="All statuses" value={status} change={status => change({status})}/>
          <button className="saved" aria-pressed={savedOnly} onClick={() => change({savedOnly:!savedOnly})}>
            <Star size={15}/>Saved ({saved.size})</button>
          <button className="reset" onClick={() => setFilters({...initialFilters})}>Reset</button>
        </div>
        <div className="horizontal"><div role="table" aria-label="Course enrolments" aria-rowcount={rows.length + 1}>
          <div role="row" className="line head" aria-rowindex={1}>
            {columns.map(([key, label]) => {
              const active = order === key
              const Arrow = !active ? ArrowUpDown : asc ? ArrowUp : ArrowDown
              return <div role="columnheader" key={key} aria-sort={!active ? 'none' : asc ? 'ascending' : 'descending'}>
                <button onClick={() => change({order:key, asc:active ? !asc : true})}>{label}<Arrow size={13}/></button>
              </div>
            })}
            <div role="columnheader" aria-label="Saved"/>
          </div>
          <Grid {...{rows, saved, filters, onToggle}}/>
        </div></div>
        <footer><span role="status">{format(rows.length)} matching {rows.length === 1 ? 'record' : 'records'}</span>
          <span>At risk means below 40% progress after at least 90 days.</span></footer>
      </div>
    </main>
    {panel && <dialog ref={dialog} onClose={() => setPanel(false)}>
      <div className="dialog-head"><h2>Course insights</h2><button aria-label="Close insights" onClick={() => dialog.current.close()}><X size={20}/></button></div>
      <Insights rows={rows}/>
    </dialog>}
  </>
}

export function Scroller({children, length, onScroll, innerRef}) {
  return <div className="viewport" tabIndex={0} aria-label="Scroll through enrolments" ref={innerRef}
    role="rowgroup" style={{height:VIEWPORT}} onScroll={onScroll}>
    {length ? <div role="presentation" className="spacer" style={{height:length * HEIGHT}}>{children}</div> :
      <div className="empty">No records match. Try another search or reset the filters.</div>}
  </div>
}
