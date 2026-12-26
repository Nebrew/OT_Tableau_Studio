import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
for (const source of scripts) new Script(source)
const app = scripts.find(s => s.includes('function evaluate(input)'))
// Expose the real functions inside the IIFE before the DOM event bindings.
const boundary = app.indexOf("  document.addEventListener('click'")
assert.ok(boundary > 0)
const api = new Script(app.slice(0, boundary) + `
    return {sample, normalize, winners(data) {
      state = normalize(data)
      return [...evaluate(state.inputs[0]).winners].map(i => visibleCandidates(state.inputs[0])[i].id)
    }}
  })()`).runInNewContext({localStorage: {getItem: () => null}}, {timeout: 3000})

const data = api.normalize(api.sample())
data.inputs[0].label = '/sɛnfd̥/'
const roundtrip = api.normalize(JSON.parse(JSON.stringify(data)))
assert.deepEqual(JSON.parse(JSON.stringify(roundtrip)), JSON.parse(JSON.stringify(data)))
assert.deepEqual(Array.from(api.winners(data)), ['c1'])
data.constraints.unshift(data.constraints.pop())
assert.deepEqual(Array.from(api.winners(data)), ['c2'])
data.constraints.push(data.constraints[0])
assert.throws(() => api.normalize(data), /制約IDが重複/)
console.log('PASS: syntax, IPA JSON round-trip, ranking reversal, duplicate IDs')
