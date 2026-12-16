import {GearstampDispatchD1,handleGearstampDispatch} from './server/gearstamp-dispatch-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/gearstamp-dispatch/')){
   if(!env.DB)return Response.json({error:'齿印巡厂暂不可用。'},{status:503});
   return handleGearstampDispatch(req,new GearstampDispatchD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/gearstamp-dispatch/',u).href,302);
  if(!u.pathname.startsWith('/gearstamp-dispatch/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
