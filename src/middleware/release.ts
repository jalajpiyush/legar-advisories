import type {RequestHandler} from 'express'
import path from 'node:path'

export function invited(uid:string,env=process.env){
 if(env.NODE_ENV!=="production")return true
 return [env.ADMIN_UIDS,env.WORKSPACE_UIDS].some(group=>group?.split(",").some(v=>v.trim()===uid && !!uid))
}
export function releaseSettings(env=process.env){
 const production=env.NODE_ENV==="production"
 const port=Number(env.PORT||3000)
 if(!Number.isInteger(port)||port<1||port>65535)throw Error("Invalid PORT")
 if(production){
  if(!env.DESK_DB||!path.isAbsolute(env.DESK_DB)||path.resolve(env.DESK_DB).startsWith(path.resolve("dist")+path.sep))throw Error("Set DESK_DB outside the public directory")
  if(!env.ADMIN_UIDS?.trim()||env.ADMIN_KEY_FILE)throw Error("Set ADMIN_UIDS and disable bootstrap keys")
  if(env.FIREBASE_AUTH_EMULATOR_HOST||env.FIRESTORE_EMULATOR_HOST)throw Error("Emulators disabled in production")
  if(!env.PUBLIC_ORIGIN||new URL(env.PUBLIC_ORIGIN).origin!==env.PUBLIC_ORIGIN||!env.PUBLIC_ORIGIN.startsWith("https://"))throw Error("Set canonical HTTPS PUBLIC_ORIGIN")
  if(!env.OPENAI_API_KEY?.trim())throw Error("Configure the server OpenAI credential")
 }
 return {production,port,host:production?env.HOST||"127.0.0.1":"127.0.0.1"}
}
export function limit(max:number):RequestHandler{
 const counters=new Map<string,number>()
 let windowEnd=0
 return (req,res,next)=>{
  const now=Date.now()
  if(now>=windowEnd){counters.clear();windowEnd=now+60000}
  const key=req.ip||"unknown"
  const used=counters.get(key)||0
  if(used>=max||counters.size>=20000){
   res.set("Retry-After",String(Math.ceil((windowEnd-now)/1000))).status(429).json({error:"Too many requests. Retry shortly."})
   return
  }
  counters.set(key,used+1)
  next()
 }
}
