import test from 'node:test'
import assert from 'node:assert/strict'
import {service,stats} from '../server.mjs'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'

const rows=['goal','type','start','day'].map((f,i)=>['a',String(i+1),'first',f,i===3?'20819':'-1',['Oku','weekly','20819','1'][i]])
test('İstanbul haftası ve seri',()=>{
  assert.deepEqual(stats(rows,20820),[{goal:'Oku',week:1,marks:['idle','idle','idle','idle','done','now','idle'],target:4,streak:1,total:1,done:false}])
  assert.equal(stats(rows,20822)[0].week,0)
})
test('İki hesap, davet, çevrimdışı geri alma ve ayrılma',async t=>{
  const server=await service({url:'file:'+await mkdtemp(tmpdir()+'/zk-')+'/test.sqlite'})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  async function post(key,action,values={},expected=200){
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/sync',{
      method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},
      body:JSON.stringify({action,...values})})
    const data=await res.json()
    assert.equal(res.status,expected,data.error)
    return data
  }
  const {key:a}=await post('','new',{rows})
  const {key:b}=await post('','new')
  const {key:c}=await post('','new')
  const revoked=await post(a,'invite')
  assert.equal((await post(a,'sync')).pending,true)
  assert.equal((await post(a,'leave')).pending,false)
  await post(b,'join',{code:revoked.invite},400)
  const {invite:code}=await post(a,'invite')
  await post(a,'join',{code},400)
  await post(code,'sync',{},400)
  assert.equal((await post(b,'join',{code})).partner[0].goal,'Oku')
  await post(c,'join',{code},400)
  assert.deepEqual((await post(a,'sync')).partner,[])
  const undo=structuredClone(rows)
  undo[3]=['b','5','first','day','20819','0']
  await post(a,'sync',{rows:undo})
  assert.deepEqual((await post(a,'sync',{rows})).rows.sort(),undo.sort())
  assert.equal((await post(b,'sync',{rows})).partner[0].total,0)
  assert.equal((await post(a,'sync')).partner[0].goal,'Oku')
  await post(b,'leave')
  assert.equal((await post(a,'sync')).partner,undefined)
  await post(a,'sync',{rows:rows.slice(1)},400)
})
