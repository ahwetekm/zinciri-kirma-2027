import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'

export const hash=value=>createHash('sha256').update(value).digest('hex')
const derive=promisify(scrypt)
const random=()=>randomBytes(32).toString('hex')
const lifetime=30*86400000
export const schema=[
  'CREATE TABLE IF NOT EXISTS zk_accounts(owner TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,digest TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS zk_sessions(token TEXT PRIMARY KEY,owner TEXT NOT NULL,expires INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS zk_sessions_expiry ON zk_sessions(expires)',
  'CREATE TABLE IF NOT EXISTS zk_attempts(bucket TEXT PRIMARY KEY,until_ms INTEGER NOT NULL,attempts INTEGER NOT NULL)'
]
function requireAuth(condition,message='Oturum sona erdi. Yeniden giriş yap.',status=401){
  if(!condition) throw Object.assign(new Error(message),{status})
}
async function limit(db,email,ip){
  const now=Date.now()
  const until=now+900000
  const result=await db.batch([
    {sql:'DELETE FROM zk_attempts WHERE until_ms<=?',args:[now]},
    {sql:'DELETE FROM zk_sessions WHERE expires<=?',args:[now]},
    ...['email:'+email,'ip:'+ip].map(bucket=>({
      sql:`INSERT INTO zk_attempts VALUES(?,?,1)
           ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts`,
      args:[hash(bucket),until]
    }))
  ],'write')
  requireAuth(result[2].rows[0].attempts<=12 && result[3].rows[0].attempts<=60,
    'Çok fazla deneme. 15 dakika sonra tekrar dene.',429)
}

// Password work runs before the write transaction, so other devices can keep syncing.
export async function credentials(db,action,body,ip){
  if(!['register','login'].includes(action)) return null
  const email=typeof body.email==='string'?body.email.trim().toLowerCase():''
  requireAuth(email.length<=254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email),'Geçerli bir e-posta adresi gir.',400)
  const password=body.password
  requireAuth(typeof password==='string' && password.length>0 && Buffer.byteLength(password)<=1024,
    'Şifre gir (en fazla 1024 bayt).',400)
  await limit(db,email,ip)
  const [account]=(await db.execute({sql:'SELECT * FROM zk_accounts WHERE email=?',args:[email]})).rows
  const salt=account?.salt || randomBytes(16).toString('hex')
  const digest=await derive(password,salt,32,{N:131072,r:8,p:1,maxmem:160*1024*1024})
  if(action==='login'){
    requireAuth(account && timingSafeEqual(digest,Buffer.from(account.digest,'hex')),'E-posta veya şifre hatalı.')
  }
  return {email,salt,digest:digest.toString('hex'),owner:account?.owner}
}

export async function identify(run,action,key,auth){
  const valid=typeof key==='string' && /^[a-f0-9]{64}$/.test(key)
  const id=valid?hash(key):null
  if(auth){
    let owner=auth.owner
    if(action==='register'){
      if(key){
        requireAuth(valid && (await run('SELECT id FROM zk_users WHERE id=?',id)).length)
        owner=id
      } else {
        owner=random()
        await run('INSERT INTO zk_users(id) VALUES(?)',owner)
      }
      const inserted=await run('INSERT OR IGNORE INTO zk_accounts VALUES(?,?,?,?) RETURNING owner',
        owner,auth.email,auth.salt,auth.digest)
      requireAuth(inserted.length,'Hesap oluşturulamadı. Zaten kayıtlıysan giriş yap.',409)
    }
    const token=random()
    await run('INSERT INTO zk_sessions VALUES(?,?,?)',hash(token),owner,Date.now()+lifetime)
    return {me:owner,result:{email:auth.email,key:token}}
  }
  requireAuth(valid)
  const [session]=await run(`SELECT s.owner,a.email FROM zk_sessions s JOIN zk_accounts a ON s.owner=a.owner
    WHERE s.token=? AND s.expires>?`,id,Date.now())
  if(session){
    if(action==='logout') await run('DELETE FROM zk_sessions WHERE token=?',id)
    return {me:session.owner,result:{email:session.email}}
  }
  // A legacy key can only access an account that has not yet been migrated.
  const [legacy]=await run('SELECT id FROM zk_users WHERE id=? AND NOT EXISTS(SELECT 1 FROM zk_accounts WHERE owner=?)',id,id)
  requireAuth(legacy)
  return {me:id,result:{legacy:true}}
}
