import test from 'node:test'
import assert from 'node:assert/strict'
import {records, courses, states, initialFilters, query, summarize, toggle, HEIGHT, VIEWPORT, windowRange, generate} from '../src/shared/model.js'

test('fixture is deterministic and IDs are unique', () => {
  assert.deepEqual(records,generate())
  assert.equal(new Set(records.map(r => r.id)).size,5000)
  for (const r of records) {
    assert.equal(r.status === 'Completed', r.progress === 100)
    assert.ok(states.includes(r.status) && courses.includes(r.course))
  }
})
test('search and sort retain the same row objects and do not change the input', () => {
  const f = {...initialFilters, q:'  daTabase systems ', order:'progress', asc:false}
  const rows = query(records,f,null)
  assert.equal(rows.length,records.filter(r=>r.course==='Database Systems').length)
  rows.forEach((r,i) => {
    assert.equal(r,records[r.id-1])
    if (i) assert.ok(rows[i-1].progress >= r.progress)
  })
  assert.deepEqual(query(records,{...initialFilters,q:'IT-00002'},null),[records[1]])
})
test('all combinations of course and status agree with a reference filter', () => {
  for (const course of courses) for (const status of states) {
    const rows = query(records,{...initialFilters,course,status},null)
    assert.deepEqual(rows,records.filter(r=>r.course===course && r.status===status))
    assert.equal(summarize(rows)[states.indexOf(status)+1], rows.length)
  }
  assert.deepEqual(summarize([]),[0,0,0,0])
})
test('saving is immutable and survives filtering', () => {
  const empty=new Set(), saved=toggle(empty,1)
  const f={...initialFilters,savedOnly:true}
  assert.deepEqual(query(records,f,saved),[records[0]])
  assert.equal(empty.size,0)
  assert.deepEqual(query(records,f,toggle(saved,1)),[])
  assert.equal(saved.size,1)
})
test('the window covers every visible row and never exceeds 16 rows', () => {
  for(const count of [0,1,7,8,11,5000]) for(let y=0;y<=count*HEIGHT+100;y+=13) {
    const [a,b]=windowRange(count,y)
    const top=Math.min(y,Math.max(0,count*HEIGHT-VIEWPORT))
    assert.ok(a>=0 && b<=count && a<=b && b-a<=16)
    assert.ok(a<=Math.floor(top/HEIGHT) && b>=Math.min(count, Math.ceil((top+VIEWPORT)/HEIGHT)))
  }
  assert.deepEqual(windowRange(5000,0),[0,11])
  assert.deepEqual(windowRange(5000,1e6),[4989,5000])
})
