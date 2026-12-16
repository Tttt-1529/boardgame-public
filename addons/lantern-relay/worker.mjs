import {LanternRelayD1,handleLanternRelay} from './server/lantern-relay-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/lantern-relay/')){
   if(!env.DB)return Response.json({error:'灯信牌桌暂不可用。'},{status:503});
   return handleLanternRelay(req,new LanternRelayD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/lantern-relay/',u).href,302);
  if(!u.pathname.startsWith('/lantern-relay/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
