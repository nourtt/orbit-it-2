import {createRoot} from 'react-dom/client'
import {Profiler} from 'react'
import App from 'application'
import './shared/style.css'

const root = createRoot(document.getElementById('app'))
if (PROFILE) {
  window.metrics = {rows:0, commits:[]}
  const log = (id, phase, actualDuration, baseDuration, startTime, commitTime) => {
    const m = window.metrics
    m.commits.push({phase, actualDuration, baseDuration, startTime, commitTime, rows:m.rows})
    m.rows = 0
  }
  root.render(<Profiler id="Dashboard" onRender={log}><App/></Profiler>)
} else root.render(<App/>)
