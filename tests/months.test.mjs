import {test} from 'node:test'
import assert from 'node:assert/strict'
import {monthCounts} from '../src/shared/months.js'
import {records} from '../src/shared/model.js'
test('every enrolment appears in exactly one calendar month', () => {
  const m = monthCounts(records)
  assert.equal(m.length,12)
  assert.deepEqual(m,m.map((_,i)=>records.filter(r=>Number(r.enrolled.slice(5,7))===i+1).length))
  assert.equal(m.reduce((n,x)=>n+x),5000)
  assert.equal(monthCounts([{enrolled:'2026-12-31'}])[11],1)
})
