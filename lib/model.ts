import {z} from 'zod'
export const demo=process.env.NEXT_PUBLIC_DEMO==='true'
export const stores={epic:'Epic Games',steam:'Steam',gog:'GOG'}
export const platforms=z.enum(['epic','steam','gog'])
export const regions=z.enum(['IN','US','GB','DE','CA','AU'])
export const channels=z.enum(['email','push','telegram','discord'])
export const webhook=z.string().max(300).regex(/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/)
export const settings=z.strictObject({region:regions,platforms:z.array(platforms).max(3),email_enabled:z.boolean(),push_enabled:z.boolean(),telegram_chat_id:z.string().regex(/^-?\d{1,20}$/).nullable(),discord_webhook_url:webhook.nullable(),expiry_reminders:z.boolean(),digest_enabled:z.boolean(),quiet_start:z.int().min(0).max(23),quiet_end:z.int().min(0).max(23)})
export type Prefs=z.infer<typeof settings>
export const defaults:Prefs={platforms:platforms.options,region:'IN',email_enabled:false,push_enabled:false,expiry_reminders:true,digest_enabled:false,telegram_chat_id:null,discord_webhook_url:null,quiet_start:0,quiet_end:0}
export type Game={id:string,title:string,description:string,platform:keyof typeof stores,image_url:string,store_url:string,original_price:number|null,currency:string,free_end:string|null}
export const windowMs=48*3600000
export function left(end:string|null,now:number){return end?Date.parse(end)-now:Infinity}