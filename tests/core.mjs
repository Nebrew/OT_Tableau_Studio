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
    return {sample, normalize, editLibrary, validateLibrary, loadLibrary, withSources,
      snapshot(data,entry){libraryData=data;return snapshotForLibrary(entry)}, winners(data) {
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

const empty = api.loadLibrary()
assert.equal(empty.constraints.length, 0)
assert.equal(empty.sources.length, 0)
assert.doesNotMatch(html, /ROA_LIBRARY_SEED|初期30件|[よね][。！]|だよ[：:]/)
const fields = {display_name:'TEST',authors:'A',year_reference:'2000',title:'T',print_pages:'42',definition_jp:'ʔ',user_note:'memo'}
assert.throws(()=>api.editLibrary(empty,'',{...fields,display_name:'  '}),/制約名/)
const first = api.editLibrary(empty,'',fields)
const second = api.editLibrary(first.data,'',{...fields,display_name:'TEST2'})
const lib = api.validateLibrary(JSON.parse(JSON.stringify(second.data)))
assert.equal(lib.sources.length,1)
const copy = api.snapshot(lib,lib.constraints[0])
const edited = api.editLibrary(lib,first.item.id,{...fields,title:'U',definition_jp:'ŋ'})
assert.equal(edited.item.id,first.item.id)
assert.equal(edited.data.sources.length,2)
assert.equal(copy.title,'T')
assert.equal(copy.definition_jp,'ʔ')
assert.equal(copy.print_pages,'42')
assert.equal(copy.user_note,'memo')
const remaining = api.withSources(edited.data,[second.item],edited.item)
assert.equal(api.validateLibrary(remaining).sources.length,1)
assert.equal(api.withSources(remaining,[],second.item).sources.length,0)
assert.throws(()=>api.validateLibrary({...lib,sources:[]}),/項目ID/)
console.log('PASS: empty library, create, edit, shared citations, JSON, snapshot, deletion')
