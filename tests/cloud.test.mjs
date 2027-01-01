import test from 'node:test'
import {createHash,randomBytes} from 'node:crypto'
import {createClient} from '@libsql/client'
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
  const url='file:'+await mkdtemp(tmpdir()+'/zk-')+'/test.sqlite'
  const server=await service({url})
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
  const account={email:'person@example.com',password:'123'}
  await post('','new',{},400)
  await post('','register',{...account,password:''},400)
  const {key:a}=await post('','register',{...account,rows,theme:'skin-5'})
  await post('','register',account,409)
  await post('','login',{...account,password:'456'},401)
  const second=await post('','login',{...account,email:' Person@EXAMPLE.COM '})
  assert.notEqual(second.key,a)
  assert.equal(second.theme,'skin-5')
  assert.equal(second.rows.length,4)
  await post(second.key,'sync',{theme:'skin-28'})
  assert.equal((await post(a,'sync')).theme,'skin-28')
  await post(second.key,'logout')
  await post(second.key,'sync',{},401)
  const {key:b}=await post('','register',{...account,email:'b@example.com'})
  const {key:c}=await post('','register',{...account,email:'c@example.com'})
  const db=createClient({url})
  const legacy=randomBytes(32).toString('hex')
  const id=createHash('sha256').update(legacy).digest('hex')
  await db.execute({sql:'INSERT INTO zk_users(id) VALUES(?)',args:[id]})
  assert.equal((await post(legacy,'sync',{rows})).legacy,true)
  const moved=await post(legacy,'register',{...account,email:'old@example.com'})
  assert.equal(moved.rows.length,4)
  await post(legacy,'sync',{},401)
  assert.equal((await post(moved.key,'sync')).rows.length,4)
  db.close()
  const revoked=await post(a,'invite')
  assert.equal((await post(a,'sync')).pending,true)
  assert.equal((await post(a,'leave')).pending,false)
  await post(b,'join',{code:revoked.invite},400)
  await post(a,'heart',{},400)
  const {invite:code}=await post(a,'invite')
  await post(a,'join',{code},400)
  await post(code,'sync',{},401)
  assert.equal((await post(b,'join',{code})).partner[0].goal,'Oku')
  await post(c,'join',{code},400)
  assert.deepEqual((await post(a,'sync')).partner,[])
  assert.equal((await post(a,'heart')).sent,true)
  assert.equal((await post(a,'heart')).sent,true)
  assert.equal((await post(b,'sync')).received,true)
  assert.equal((await post(c,'sync')).received,undefined)
  assert.equal((await post(b,'heart')).sent,true)
  const undo=structuredClone(rows)
  undo[3]=['b','5','first','day','20819','0']
  await post(a,'sync',{rows:undo})
  assert.deepEqual((await post(a,'sync',{rows})).rows.sort(),undo.sort())
  assert.equal((await post(b,'sync',{rows})).partner[0].total,0)
  assert.equal((await post(a,'sync')).partner[0].goal,'Oku')
  await post(b,'leave')
  assert.equal((await post(a,'sync')).partner,undefined)
  assert.equal((await post(a,'sync')).received,undefined)
  const next=await post(a,'invite')
  assert.equal((await post(c,'join',{code:next.invite})).received,false)
  await post(a,'sync',{rows:rows.slice(1)},400)
})

test('Eşin yeni halka eklemesi seçili halkanın kimliğini değiştirmez',async t=>{
  const server=await service({url:'file:'+await mkdtemp(tmpdir()+'/zk-')+'/refs.sqlite'})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  async function post(key,action,values={}){
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/sync',{
      method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},
      body:JSON.stringify({action,...values})})
    const data=await res.json()
    assert.equal(res.status,200,data.error)
    return data
  }
  const {key:a}=await post('','register',{email:'a@example.invalid',password:'123',rows})
  const {key:b}=await post('','register',{email:'b@example.invalid',password:'123'})
  const {invite:code}=await post(a,'invite')
  const joined=await post(b,'join',{code})
  const [ref]=joined.partnerRefs
  assert.ok(ref)
  const extra=rows.map(row=>row.with(0,'other-writer').with(2,'another'))
  await post(a,'sync',{rows:extra})
  const next=await post(b,'sync')
  assert.equal(next.partnerRefs[1],ref)
  assert.notEqual(next.partnerRefs[0],ref)
  assert.equal(next.partner.length,2)
  assert.equal((await post(a,'sync',{deleted:[['first','unrelated']]})).mine.length,2)
  const deleted=[['first','a']]
  assert.deepEqual((await post(b,'sync',{deleted})).deleted,[])
  const removed=await post(a,'sync',{deleted})
  assert.deepEqual(removed.deleted,['first'])
  assert.deepEqual(removed.rows.sort(),extra.sort())
  assert.deepEqual((await post(b,'sync')).partnerRefs,[next.partnerRefs[0]])
  assert.deepEqual((await post(a,'sync',{rows,deleted})).rows.sort(),extra.sort())
  await post(a,'sync',{deleted:[['another','other-writer']]})
  assert.deepEqual((await post(a,'sync',{rows:[...rows,...extra]})).rows,[])
  assert.deepEqual((await post(b,'sync')).partner,[])
  const fresh=rows.map(row=>row.with(0,'new-writer').with(2,'new'))
  assert.equal((await post(a,'sync',{rows:fresh})).mine.length,1)
  await post(b,'leave')
  assert.equal((await post(b,'sync')).partnerRefs,undefined)
})
