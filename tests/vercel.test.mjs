import {test} from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/sync.mjs'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'

test('Vercel Node API ortam ayarları ve hesap erişimi',async()=>{
  const url='https://test.invalid/api/sync'
  delete process.env.TURSO_AUTH_TOKEN
  assert.equal((await handler.fetch(new Request(url))).status,503)
  process.env.TURSO_DATABASE_URL='file:'+await mkdtemp(tmpdir()+'/pwa-')+'/api.sqlite'
  process.env.TURSO_AUTH_TOKEN='local'
  const post=(action,key='')=>handler.fetch(new Request(url,{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
    body:JSON.stringify({action,email:"test@example.org",password:"123"})
  }))
  const res=await post('register')
  assert.equal(res.status,200)
  assert.equal(res.headers.get('cache-control'),'no-store')
  assert.equal((await post('sync',(await res.json()).key)).status,200)
  assert.equal((await post('sync')).status,401)
})
