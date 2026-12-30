import {createClient} from '@libsql/client'
import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const hash = value => createHash('sha256').update(value).digest('hex')
function check(ok,message='Geçersiz kayıt.') {
  if (!ok) throw Object.assign(new Error(message),{status:400})
}
function validate(rows) {
  check(Array.isArray(rows))
  const rings=new Map()
  const date=s=>Number.isInteger(+s) && +s>=20819 && +s<=2932896 && String(+s)===s
  for(const row of rows) {
    check(Array.isArray(row) && row.length===6 && row.every(x=>typeof x==='string' && !x.includes('\0')))
    const [writer,tick,id,field,day,value]=row
    check(writer && Buffer.byteLength(writer)<=100 && id && id.length<=100 && /^[1-9]\d{0,14}$/.test(tick))
    check(field==='day'?date(day):day==='-1')
    switch(field) {
      case 'goal': check(value.trim() && Buffer.byteLength(value)<=1024); break
      case 'type': check(['daily','weekly'].includes(value)); break
      case 'start': check(date(value)); break
      case 'day': check(['0','1'].includes(value)); break
      default: check(false)
    }
    if(!rings.has(id)) rings.set(id,new Set())
    rings.get(id).add(field)
  }
  for(const fields of rings.values()) check(['goal','type','start'].every(f=>fields.has(f)))
}

export function stats(rows, today=Math.floor((Date.now()+10800000)/86400000)) {
  const items=new Map()
  for(const [,,id,field,day,value] of rows){
    if(!items.has(id)) items.set(id,{days:new Set()})
    const item=items.get(id)
    if(field!=='day') item[field]=value
    else if(value==='1' && +day<=today) item.days.add(+day)
  }
  return Array.from(items.values(),({goal,type,start,days})=>{
    const complete=[...days].filter(d=>d>=+start)
    const monday=today-(today+3)%7
    const marks=Array.from({length:7},(_,i)=>{
      const d=monday+i
      if(d<+start || d>today) return 'idle'
      return days.has(d)?'done':d===today?'now':'miss'
    })
    const week=marks.filter(mark=>mark==='done').length
    let streak=0
    for(let d=days.has(today)?today:today-1;d>=+start && days.has(d);d--) streak++
    return {goal,week,marks,target:type==='daily'?7:4,streak,total:complete.length,done:today>=+start && days.has(today)}
  })
}

export async function service(config) {
  const db=createClient(config)
  await db.batch([
    'CREATE TABLE IF NOT EXISTS zk_users(id TEXT PRIMARY KEY,peer TEXT UNIQUE,invite TEXT UNIQUE,expires INTEGER)',
    `CREATE TABLE IF NOT EXISTS zk_state(owner TEXT,writer TEXT,tick INTEGER,target TEXT,field TEXT,day INTEGER,value TEXT,
      PRIMARY KEY(owner,target,field,day), UNIQUE(owner,writer,tick))`
  ],'write')
  async function sync(key,{action='sync',code,rows=[]}) {
    check(['new','sync','invite','join','leave'].includes(action))
    validate(rows)
    if(action==='new') key=randomBytes(32).toString('hex')
    check(/^[a-f0-9]{64}$/.test(key),'Kişisel anahtar geçersiz.')
    const me=hash(key)
    const tx=await db.transaction('write')
    const run=async(sql,...args)=>(await tx.execute({sql,args})).rows
    try {
      if(action==='new') await run('INSERT INTO zk_users(id) VALUES(?)',me)
      const [user]=await run('SELECT peer FROM zk_users WHERE id=?',me)
      check(user,'Kişisel anahtar bulunamadı.')
      const result={}
      if(action==='new') result.key=key
      if(action==='invite') {
        check(!user.peer,'Önce mevcut eşleşmeyi bitir.')
        result.invite=randomBytes(12).toString('hex')
        await run('UPDATE zk_users SET invite=?,expires=? WHERE id=?',hash(result.invite),Date.now()+86400000,me)
      }
      if(action==='join') {
        check(typeof code==='string')
        const [other]=await run('SELECT id FROM zk_users WHERE invite=? AND expires>? AND peer IS NULL',hash(code),Date.now())
        check(!user.peer && other && other.id!==me,'Davet geçersiz veya kullanılmış.')
        await run('UPDATE zk_users SET peer=CASE WHEN id=? THEN ? ELSE ? END,invite=NULL WHERE id IN (?,?)',me,other.id,me,me,other.id)
      }
      if(action==='leave') await run('UPDATE zk_users SET peer=NULL,invite=NULL WHERE id=? OR peer=?',me,me)
      if(rows.length) await run(`INSERT INTO zk_state
        SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),
          json_extract(value,'$[3]'),json_extract(value,'$[4]'),json_extract(value,'$[5]')
        FROM json_each(?) WHERE true ON CONFLICT(owner,target,field,day) DO UPDATE SET
          writer=excluded.writer,tick=excluded.tick,value=excluded.value
          WHERE (excluded.tick,excluded.writer)>(zk_state.tick,zk_state.writer)`,me,JSON.stringify(rows))
      const [{peer,pending}]=await run('SELECT peer,invite IS NOT NULL AND expires>? AS pending FROM zk_users WHERE id=?',Date.now(),me)
      result.pending=!!pending
      const get=async id=>(await run('SELECT writer,tick,target,field,day,value FROM zk_state WHERE owner=? ORDER BY target,day',id))
        .map(r=>[r.writer,String(r.tick),r.target,r.field,String(r.day),r.value])
      result.rows=await get(me)
      result.mine=stats(result.rows)
      if(peer) result.partner=stats(await get(peer))
      await tx.commit()
      return result
    } finally { tx.close() }
  }
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    try {
      const path=req.url.split('?')[0]
      if(req.method==='POST' && path==='/api/sync'){
        res.setHeader('Content-Type','application/json')
        check(req.headers['content-type']?.startsWith('application/json'))
        const chunks=[]
        let size=0
        for await(const chunk of req){ size+=chunk.length; check(size<=4000000,'Kayıt çok büyük.'); chunks.push(chunk) }
        const body=JSON.parse(Buffer.concat(chunks).toString())
        check(body && typeof body==='object')
        const data=await sync(req.headers.authorization?.replace(/^Bearer /,''),body)
        return res.end(JSON.stringify(data))
      }
      const file=path==='/'?'/index.html':path
      if(req.method!=='GET'||!/^\/(index\.html|(style|mobile)\.css|manifest\.webmanifest|icons\/icon-(180|192|512)\.png|logo\.svg|(app|cloud|quotes|hand|pwa|sw)\.js|fonts\/[\w-]+\.woff2)$/.test(file))
        return res.writeHead(404).end()
      res.setHeader('Content-Type',({webmanifest:'application/manifest+json',png:'image/png',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2'})[file.split('.').pop()])
      res.end(await readFile(new URL('.'+file,import.meta.url)))
    } catch(e) {
      if(!e.status && !(e instanceof SyntaxError)) console.error(e.message)
      res.writeHead(e.status || (e instanceof SyntaxError?400:500)).end(JSON.stringify({error:e.status?e.message:'Eşitleme tamamlanamadı.'}))
    }
  })
  server.on('close',()=>db.close())
  return server
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:authToken,PORT=3000,HOST='127.0.0.1'}=process.env
  if(!url || (!url.startsWith('file:') && !authToken)) throw Error('TURSO_DATABASE_URL ve TURSO_AUTH_TOKEN gerekli.')
  ;(await service({url,authToken})).listen(+PORT,HOST)
}
