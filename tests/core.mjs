import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
for (const source of scripts) new Script(source)
const app = scripts.find(s => s.includes('function evaluate(input)'))
// Expose the real functions inside the IIFE before the DOM event bindings.
const boundary = app.lastIndexOf("  document.addEventListener('click'")
assert.ok(boundary > 0)
const api = new Script(app.slice(0, boundary) + `
    return {historyTest(){render=()=>{};notify=()=>{};state=normalize(sample());last=JSON.stringify(state);const x=state.inputs[0];x.memo="note";checkpoint(JSON.stringify(state),null,0);state.activeInputId=state.inputs[1].id;checkpoint(JSON.stringify(state),null,1);const size=past.length;restore99(true);const undone=state.inputs[0].memo;restore99(false);return [size,undone,state.inputs[0].memo]},sample, samplePartial, append99, cloneInput99, zip99, checkpoint, past, future, normalize, editLibrary, validateLibrary, loadLibrary, withSources,
      snapshot(data,entry){libraryData=data;return snapshotForLibrary(entry)}, winners(data) {
      state = normalize(data)
      return [...evaluate(state.inputs[0]).winners].map(i => visibleCandidates(state.inputs[0])[i].id)
    }}
  })()`).runInNewContext({TextEncoder,Blob,localStorage: {getItem: () => null}}, {timeout: 3000})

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

assert.deepEqual(Array.from(api.historyTest()),[1,'','note'])
const base=api.normalize(api.sample())
base.inputs[0].memo='ʔ'
base.inputs[0].tableauOverrides.max='mask'
const clone=api.cloneInput99(base.inputs[0])
assert.notEqual(clone.id,base.inputs[0].id)
assert.notEqual(clone.candidates[0].id,base.inputs[0].candidates[0].id)
clone.candidates[0].violations.max=777
assert.notEqual(base.inputs[0].candidates[0].violations.max,777)
const joined=api.append99(base,api.normalize(base))
assert.equal(joined.inputs.length,base.inputs.length*2)
assert.equal(joined.inputs[base.inputs.length].memo,'ʔ')
assert.equal(joined.inputs[base.inputs.length].tableauOverrides.max,'mask')
assert.throws(()=>api.append99(base,api.normalize(api.samplePartial())))
const bytes=new TextEncoder().encode('test')
const zip=api.zip99([{name:'001-ŋ.svg',data:bytes},{name:'002-ʔ.svg',data:bytes}])
assert.equal(new DataView(await zip.arrayBuffer()).getUint32(0,true),0x04034b50)
console.log('PASS: history, clone isolation, merge, ZIP')
