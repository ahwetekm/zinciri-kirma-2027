import {createClient} from '@libsql/client'
import {createHash} from 'node:crypto'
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
      for(const id of ids) {
        await db.batch([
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
    if(result.key) ids.push(createHash('sha256').update(result.key).digest('hex'))
    return result
  }
  const rows=['goal','start','type','day'].map((field,i)=>['test',String(i+1),'first',field,
    i===3?'20819':'-1',['Deneme','20819','weekly','1'][i]])
  const a=await post('','new',{rows})
  const b=await post('','new')
  const {invite}=await post(a.key,'invite')
  const joined=await post(b.key,'join',{code:invite})
  assert.deepEqual(joined.partner,a.mine)
  assert.deepEqual((await post(a.key,'sync')).partner,[])
  assert.deepEqual((await post(a.key,'sync')).rows.sort(),rows.sort())
  await post(a.key,'leave')
  assert.equal((await post(b.key,'sync')).partner,undefined)
})
