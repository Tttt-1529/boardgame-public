import {redirect} from 'next/navigation';
export default async function Legacy({searchParams}:{searchParams:Promise<{room?:string;local?:string}>}){const p=await searchParams;redirect('/exploding-kittens'+(p.room?'?room='+encodeURIComponent(p.room):p.local==='1'?'?local=1':'?new=1'));}
