// Attach the DevTools backend before the profiling renderer is imported.
// Keep all profiler messages inside this page. No extension or socket is required.
const backend = window.ReactDevToolsBackend
backend.initialize()
let receive, rendererID
window.devtoolsProfile = null
backend.connectWithCustomMessagingProtocol({
  onSubscribe(listener) { receive = listener },
  onUnsubscribe() { receive = undefined },
  onMessage(event, payload) {
    if (event === 'operations') rendererID = payload[0]
    if (event === 'profilingData') window.devtoolsProfile = payload
  }
})
window.recordCommit = () => receive({event:'startProfiling',
  payload:{recordChangeDescriptions:false, recordTimeline:false}})
window.finishRecording = () => {
  receive({event:'stopProfiling'})
  receive({event:'getProfilingData',payload:{rendererID:rendererID || 1}})
}
