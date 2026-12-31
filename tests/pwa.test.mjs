import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {service} from '../server.mjs'

test('PWA sunucu dosyaları ve Pages alt dizininde çevrimdışı açılış',async t=>{
  const server=await service({url:'file::memory:'})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const base='http://127.0.0.1:'+server.address().port+'/'
  const scope=base+'zinciri-kirma-2027/'
  const cache=new Map()
  const events={}
  const storage={
    async addAll(requests){
      for(const {url} of requests){
        assert.ok(url.startsWith(scope))
        const file=url.slice(scope.length)
        const response=await fetch(base+file)
        assert.equal(response.status,200,file)
        if(file.endsWith('.png')) assert.equal(response.headers.get('content-type'),'image/png')
        cache.set(url,await response.arrayBuffer())
      }
    },
    match:key=>cache.get(key)
  }
  const worker=await fetch(base+'sw.js')
  assert.match(worker.headers.get('content-type'),/javascript/)
  vm.runInNewContext(await worker.text(),{
    self:{registration:{scope},addEventListener:(type,fn)=>events[type]=fn},
    URL,Request,caches:{open:async()=>storage}
  })
  let install
  events.install({waitUntil:p=>install=p})
  await install
  function offline(path,method='GET'){
    let result
    events.fetch({request:new Request(new URL(path,scope),{method}),respondWith:p=>result=p})
    return result
  }
  const html=Buffer.from(await offline('./')).toString()
  assert.match(html,/apple-touch-icon/)
  for(const [,file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
    assert.ok((await offline(file)).byteLength,file)
  }
  const manifest=JSON.parse(Buffer.from(await offline('manifest.webmanifest')).toString())
  assert.equal(manifest.display,'standalone')
  assert.equal(new URL(manifest.start_url,scope).href,scope)
  for(const icon of manifest.icons){
    const bytes=Buffer.from(await offline(icon.src))
    assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes)
  }
  assert.equal(offline('/api/sync','POST'),undefined)
  assert.equal(offline('.env'),undefined)
  assert.equal((await fetch(base+'.env')).status,404)
})

test('30 benzersiz tema ve 5 koleksiyon',async()=>{
  const {readFile}=await import('node:fs/promises')
  const themes=vm.runInNewContext(await readFile('themes.js','utf8')+'\npalettes')
  assert.equal(themes.length,30)
  assert.equal(new Set(themes.map(t=>t[0])).size,30)
  assert.equal(new Set(themes.map(t=>t[1])).size,30)
  assert.equal(new Set(themes.map(t=>t[2])).size,5)
  for(const theme of themes) for(const color of theme.slice(3,8)) assert.match(color,/^[a-f0-9]{6}$/)
})

test('Temayı değiştirince önceki desen temizlenir ve her motifin çizimi vardır',async()=>{
  const {readFile}=await import('node:fs/promises')
  const {paintTheme,palettes}=vm.runInNewContext(await readFile('themes.js','utf8')+'\n({paintTheme,palettes})')
  const vars={}
  const el={dataset:{},style:{setProperty:(key,value)=>vars[key]=value}}
  for(const theme of [...palettes,palettes[0]]){
    paintTheme(el,theme)
    assert.equal(el.dataset.motif,theme[8])
    if(!theme[8]) assert.equal(vars['--print'],'none')
    else assert.match(decodeURIComponent(vars['--print']),/<path d="M[0-9]/)
  }
})
