'use client'
import {ThemeProvider,useTheme} from 'next-themes'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {useState,useEffect,createContext} from 'react'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {Gamepad2,Bell,LibraryBig,Settings,Sun,Moon,House,Download} from 'lucide-react'
import {Toaster} from 'sonner'
import {demo} from '@/lib/model'
import {browser} from '@/lib/db/supabase'
import {useData,type Notice} from '@/lib/client'
export const Signed=createContext(false)
export default function Shell({children}:{children:React.ReactNode}){
const [client]=useState(()=>new QueryClient({defaultOptions:{queries:{staleTime:30000}}}))
return <ThemeProvider attribute="class"><QueryClientProvider client={client}><Frame>{children}</Frame><Toaster/></QueryClientProvider></ThemeProvider>
}
const nav=[['/','Home',House],['/games','Free games',Gamepad2],['/library','Library',LibraryBig],['/notifications','Alerts',Bell],['/settings','Settings',Settings]] as const
function Frame({children}:{children:React.ReactNode}){
const path=usePathname(),{resolvedTheme,setTheme}=useTheme()
const [signed,setSigned]=useState(demo)
const [install,setInstall]=useState<Event&{prompt?:()=>void}>()
const unread=useData<Notice[]>('notifications',signed).data?.filter(n=>!n.is_read).length
useEffect(()=>{
navigator.serviceWorker?.register('/sw.js').catch(()=>console.warn('Offline mode unavailable'))
const offer=(e:Event)=>{e.preventDefault();setInstall(e)}
window.addEventListener('beforeinstallprompt',offer)
const sub=demo?null:browser().auth.onAuthStateChange((_,s)=>setSigned(!!s))
return ()=>{sub?.data.subscription.unsubscribe();window.removeEventListener('beforeinstallprompt',offer)}
},[])
return <Signed.Provider value={signed}><a href="#main" className="skip">Skip to content</a>
<header><div className="wrap row"><Link href="/" className="brand"><Gamepad2 size={32} strokeWidth={2.6}/>FreeGame<span>Alert</span></Link>
<nav>{nav.map(([href,label,I])=><Link key={href} href={href} aria-current={path===href?'page':undefined}><I size={17}/>{label}{href==='/notifications'&&!!unread&&<i aria-label="Unread alerts"/>}</Link>)}</nav>
<button aria-label="Toggle theme" className="theme" onClick={()=>setTheme(resolvedTheme==='dark'?'light':'dark')}><Sun/><Moon/></button>
{signed&&!demo?<button onClick={async()=>{await browser().auth.signOut();location.assign(location.origin+'/')}}>Sign out</button>:<Link className="btn" href="/login">{demo?'Demo':'Sign in'}</Link>}</div></header>
<main id="main" className="wrap">{children}</main>
<footer className="wrap row"><span>© FreeGameAlert</span><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>{install&&<button onClick={()=>{install.prompt?.();setInstall(undefined)}}><Download/> Install</button>}</footer></Signed.Provider>
}
