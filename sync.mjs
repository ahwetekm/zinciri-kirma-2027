import {createClient} from '@libsql/client'
import {randomBytes} from 'node:crypto'
import {schema,credentials,identify,hash} from './auth.mjs'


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

export async function openSync(config) {
  const db=createClient(config)
  await db.batch([
    ...schema,
    'CREATE TABLE IF NOT EXISTS zk_deleted(owner TEXT,target TEXT,PRIMARY KEY(owner,target))',
    'CREATE TABLE IF NOT EXISTS zk_hearts(sender TEXT PRIMARY KEY,recipient TEXT NOT NULL,day INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS zk_preferences(owner TEXT PRIMARY KEY,theme TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS zk_users(id TEXT PRIMARY KEY,peer TEXT UNIQUE,invite TEXT UNIQUE,expires INTEGER)',
    `CREATE TABLE IF NOT EXISTS zk_state(owner TEXT,writer TEXT,tick INTEGER,target TEXT,field TEXT,day INTEGER,value TEXT,
      PRIMARY KEY(owner,target,field,day), UNIQUE(owner,writer,tick))`
  ],'write')
  async function sync(key,body,ip) {
    const {action='sync',code,rows=[]}=body
    check(['register','login','logout','sync','heart','invite','join','leave'].includes(action),'Uygulamayı güncelle ve e-posta ile giriş yap.')
    validate(rows)
    // Only a device that has seen this specific creation can remove it.
    const deleted=body.deleted??[]
    check(Array.isArray(deleted) && deleted.every(pair=>Array.isArray(pair) && pair.length===2 &&
      pair.every(v=>typeof v==='string' && v.length>0 && v.length<=100)))
    const auth=await credentials(db,action,body,ip)
    const tx=await db.transaction('write')
    const run=async(sql,...args)=>(await tx.execute({sql,args})).rows
    try {
      const {me,result}=await identify(run,action,key,auth)
      const [user]=await run('SELECT peer FROM zk_users WHERE id=?',me)
      check(user)
      if(body.theme!==undefined){
        check(typeof body.theme==='string' && /^(light|dark|skin-(?:[1-9]|1[0-9]|2[0-8]))$/.test(body.theme),'Geçersiz tema.')
        await run('INSERT INTO zk_preferences VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET theme=excluded.theme',me,body.theme)
      }
      result.theme=(await run('SELECT theme FROM zk_preferences WHERE owner=?',me))[0]?.theme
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
      const day=Math.floor((Date.now()+10800000)/86400000)
      if(action==='heart'){
        check(user.peer,'Önce eşinle eşleş.')
        await run(`INSERT INTO zk_hearts VALUES(?,?,?) ON CONFLICT(sender)
          DO UPDATE SET day=excluded.day,recipient=excluded.recipient WHERE zk_hearts.day<excluded.day`,me,user.peer,day)
      }
      if(action==='leave'){
        await run('DELETE FROM zk_hearts WHERE sender=? OR recipient=?',me,me)
        await run('UPDATE zk_users SET peer=NULL,invite=NULL WHERE id=? OR peer=?',me,me)
      }
      if(deleted.length){
        await run(`INSERT OR IGNORE INTO zk_deleted
          SELECT s.owner,s.target FROM zk_state s JOIN json_each(?) d
          ON s.target=json_extract(d.value,'$[0]') AND s.writer=json_extract(d.value,'$[1]')
          WHERE s.owner=? AND s.field='start'`,JSON.stringify(deleted),me)
        await run('DELETE FROM zk_state WHERE owner=? AND target IN (SELECT target FROM zk_deleted WHERE owner=?)',me,me)
      }
      result.deleted=(await run('SELECT target FROM zk_deleted WHERE owner=?',me)).map(row=>row.target)
      const removed=new Set(result.deleted)
      const live=rows.filter(row=>!removed.has(row[2]))
      if(live.length) await run(`INSERT INTO zk_state
        SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),
          json_extract(value,'$[3]'),json_extract(value,'$[4]'),json_extract(value,'$[5]')
        FROM json_each(?) WHERE true ON CONFLICT(owner,target,field,day) DO UPDATE SET
          writer=excluded.writer,tick=excluded.tick,value=excluded.value
          WHERE (excluded.tick,excluded.writer)>(zk_state.tick,zk_state.writer)`,me,JSON.stringify(live))
      const [{peer,pending}]=await run('SELECT peer,invite IS NOT NULL AND expires>? AS pending FROM zk_users WHERE id=?',Date.now(),me)
      result.pending=!!pending
      const get=async id=>(await run('SELECT writer,tick,target,field,day,value FROM zk_state WHERE owner=? ORDER BY target,day',id))
        .map(r=>[r.writer,String(r.tick),r.target,r.field,String(r.day),r.value])
      result.rows=await get(me)
      result.day=day
      result.mine=stats(result.rows,day)
      if(peer){
        const shared=await get(peer)
        result.partner=stats(shared,day)
        // Same insertion order as stats(), without exposing account or device IDs.
        result.partnerRefs=[...new Set(shared.map(row=>row[2]))].map(id=>hash(JSON.stringify([me,peer,id])))
        const hearts=await run('SELECT sender FROM zk_hearts WHERE day=? AND ((sender=? AND recipient=?) OR (sender=? AND recipient=?))',day,me,peer,peer,me)
        result.sent=hearts.some(row=>row.sender===me)
        result.received=hearts.some(row=>row.sender===peer)
      }
      await tx.commit()
      return result
    } finally { tx.close() }
  }
  return {
    close:()=>db.close(),
    async handle(request){
      const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
      if(request.method!=='POST') return reply({error:'POST gerekli.'},405)
      try {
        check(request.headers.get('content-type')?.split(';')[0]==='application/json')
        check(request.body)
        const chunks=[]
        let size=0
        for await(const chunk of request.body){
          size+=chunk.byteLength
          check(size<=4000000,'Kayıt çok büyük.')
          chunks.push(chunk)
        }
        const body=JSON.parse(Buffer.concat(chunks).toString())
        check(body && typeof body==='object' && !Array.isArray(body))
        const key=request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
        return reply(await sync(key,body,request.headers.get('x-vercel-forwarded-for') || 'local'))
      } catch(e) {
        const status=[400,401,409,429].includes(e.status) ? e.status : e instanceof SyntaxError ? 400 : 500
        if(status===500) console.error('Eşitleme hatası',e.code || e.name)
        return reply({error:status!==500?e.message:'Eşitleme tamamlanamadı.'},status)
      }
    }
  }
}
