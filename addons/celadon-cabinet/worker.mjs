import {CeladonCabinetD1,handleCeladonCabinet} from './server/celadon-cabinet-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/celadon-cabinet/')){
   if(!env.DB)return Response.json({error:'三釉棋室暂不可用。'},{status:503});
   return handleCeladonCabinet(req,new CeladonCabinetD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/celadon-cabinet/',u).href,302);
  if(!u.pathname.startsWith('/celadon-cabinet/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
