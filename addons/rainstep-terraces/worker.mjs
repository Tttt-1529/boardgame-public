import {RainstepTerracesD1,handleRainstepTerraces} from './server/rainstep-terraces-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/rainstep-terraces/')){
   if(!env.DB)return Response.json({error:'雨阶花台暂不可用。'},{status:503});
   return handleRainstepTerraces(req,new RainstepTerracesD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/rainstep-terraces/',u).href,302);
  if(!u.pathname.startsWith('/rainstep-terraces/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
