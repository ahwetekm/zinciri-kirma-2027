import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {openSync} from './sync.mjs'
import {shell} from './web-files.mjs'
export {stats} from './sync.mjs'

export async function service(config) {
  const api=await openSync(config)
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    try {
      const path=req.url.split('?')[0]
      if(path==='/api/sync'){
        const init={method:req.method,headers:req.headers}
        if(req.method==='POST') Object.assign(init,{body:req,duplex:'half'})
        const result=await api.handle(new Request('http://localhost/api/sync',init))
        res.writeHead(result.status,Object.fromEntries(result.headers))
        return res.end(Buffer.from(await result.arrayBuffer()))
      }
      const file=path==='/'?'/index.html':path
      if(req.method!=='GET'|| !(file==='/sw.js'||shell.includes(file.slice(1))))
        return res.writeHead(404).end()
      res.setHeader('Content-Type',({webmanifest:'application/manifest+json',png:'image/png',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2'})[file.split('.').pop()])
      res.end(await readFile(new URL('.'+file,import.meta.url)))
    } catch(e) {
      if(!e.status && !(e instanceof SyntaxError)) console.error(e.message)
      res.writeHead(e.status || (e instanceof SyntaxError?400:500)).end(JSON.stringify({error:e.status?e.message:'Eşitleme tamamlanamadı.'}))
    }
  })
  server.on('close',api.close)
  return server
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:authToken,PORT=3000,HOST='127.0.0.1'}=process.env
  if(!url || (!url.startsWith('file:') && !authToken)) throw Error('TURSO_DATABASE_URL ve TURSO_AUTH_TOKEN gerekli.')
  ;(await service({url,authToken})).listen(+PORT,HOST)
}
