import {openSync} from '../sync.mjs'

let pending
export default {
  async fetch(request){
    const {TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:authToken}=process.env
    try {
      if(!url || !authToken) throw new Error('Eksik bağlantı ayarları')
      pending ??= openSync({url,authToken})
      const api=await pending
      return api.handle(request)
    } catch {
      pending=undefined
      return Response.json({error:'Eşitleme sunucusuna ulaşılamadı.'},
        {status:503,headers:{'Cache-Control':'no-store'}})
    }
  }
}
