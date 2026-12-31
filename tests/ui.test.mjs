import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'

test('Arka plan eşitlemesi yazılan davet kodunu korur, eşleşince temizler',async()=>{
  const nodes=new Map()
  function $(id){
    if(!nodes.has(id)) nodes.set(id,{value:'',querySelectorAll:()=>[],addEventListener(){},replaceChildren(){},append(){}})
    return nodes.get(id)
  }
  let partner
  const account={key:'test',rows:[],email:'a@example.invalid'}
  const localStorage={getItem:()=>JSON.stringify(account),setItem(){}}
  let refresh
  const context={$,location:{hostname:'localhost',protocol:'https:'},isSecureContext:true,
    document:{addEventListener(){},dispatchEvent(){},createElement:()=>({})},
    window:{addEventListener(){}},setInterval(fn){refresh=fn},volatile:false,read:()=>({items:[]}),
    CustomEvent:class{},localStorage,AbortSignal,navigator:{onLine:true},
    fetch:async()=>({ok:true,json:async()=>({rows:[],partner})})}
  const source=await readFile('cloud.js','utf8')
  $('code').value='abcdef'
  vm.runInNewContext(source,context)
  await new Promise(resolve=>setImmediate(resolve))
  assert.match($('cloudStatus').textContent,/Son eşitleme/)
  assert.equal($('code').value,'abcdef')
  partner=[]
  refresh()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal($('code').value,'')
  assert.equal($('pairing').hidden,true)
})
