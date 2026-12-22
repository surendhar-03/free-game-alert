import {settings,demo} from '@/lib/model'
import {server} from '@/lib/db/server'
async function handle(req:Request){
if(demo)return new Response(null,{status:401})
const db=await server()
const {data:{user}}=await db.auth.getUser()
if(!user)return new Response(null,{status:401})
if(req.method==='PATCH'){
const parsed=settings.partial().safeParse(await req.json().catch(()=>null))
if(!parsed.success)return new Response(null,{status:400})
await db.from('user_settings').upsert({...parsed.data,user_id:user.id},{onConflict:'user_id'}).throwOnError()
}
return Response.json((await db.from('user_settings').select('*').eq('user_id',user.id).maybeSingle().throwOnError()).data)
}
export {handle as GET,handle as PATCH}