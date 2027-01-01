import {createClient} from '@libsql/client'
import {randomUUID,randomBytes} from 'node:crypto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {service} from '../server.mjs'

test('Turso üzerinden iki hesabı eşleştir, ilerlemeyi oku ve deneme kayıtlarını temizle',async t=>{
  const config={url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN}
  assert.ok(config.url?.startsWith('libsql://') && config.authToken)
  const production=process.env.TEST_VERCEL==='1'
  const server=production ? null : await service(config)
  const ids=[]
  t.after(async()=>{
    server?.close()
    const db=createClient(config)
    try {
      for(const email of ids) {
        const [account]=(await db.execute({sql:'SELECT owner FROM zk_accounts WHERE email=?',args:[email]})).rows
        if(!account) continue
        const id=account.owner
        await db.batch([
          {sql:'DELETE FROM zk_deleted WHERE owner=?',args:[id]},
          {sql:'DELETE FROM zk_hearts WHERE sender=?',args:[id]},
          {sql:'DELETE FROM zk_sessions WHERE owner=?',args:[id]},
          {sql:'DELETE FROM zk_accounts WHERE owner=?',args:[id]},
          {sql:'DELETE FROM zk_preferences WHERE owner=?',args:[id]},
          {sql:'DELETE FROM zk_state WHERE owner=?',args:[id]},
          {sql:'DELETE FROM zk_users WHERE id=?',args:[id]}
        ],'write')
      }
    } finally { db.close() }
  })
  if(server) await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const origin=production?'https://zinciri-kirma-2027.vercel.app':'http://127.0.0.1:'+server.address().port
  async function post(key,action,extra={}){
    const res=await fetch(origin+'/api/sync',{redirect:'error',
      method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},
      body:JSON.stringify({action,...extra})})
    const result=await res.json()
    assert.equal(res.status,200,result.error)
    if(action==='register') ids.push(extra.email)
    return result
  }
  const rows=['goal','start','type','day'].map((field,i)=>['test',String(i+1),'first',field,
    i===3?'20819':'-1',['Deneme','20819','weekly','1'][i]])
  const credentials=()=>({email:randomUUID()+'@example.invalid',password:randomBytes(18).toString('hex')})
  const first=credentials()
  const a=await post('','register',{...first,rows,theme:'skin-8'})
  const b=await post('','register',credentials())
  const session=await post('','login',first)
  assert.equal(session.theme,'skin-8')
  await post(session.key,'logout')
  const {invite}=await post(a.key,'invite')
  const joined=await post(b.key,'join',{code:invite})
  assert.deepEqual(joined.partner,a.mine)
  assert.equal(joined.partnerRefs.length,joined.partner.length)
  assert.deepEqual((await post(b.key,"sync")).partnerRefs,joined.partnerRefs)
  assert.deepEqual((await post(a.key,'sync')).partner,[])
  assert.deepEqual((await post(a.key,'sync')).rows.sort(),rows.sort())
  assert.equal((await post(a.key,'heart')).sent,true)
  assert.equal((await post(b.key,'sync')).received,true)
  const removed=await post(a.key,'sync',{deleted:[['first','test']]})
  assert.deepEqual(removed.rows,[])
  assert.deepEqual((await post(a.key,'sync',{rows})).mine,[])
  assert.deepEqual((await post(b.key,'sync')).partner,[])
  await post(a.key,'leave')
  assert.equal((await post(b.key,'sync')).partner,undefined)
})
