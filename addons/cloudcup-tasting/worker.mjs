import {CloudcupTastingD1,handleCloudcupTasting} from './server/cloudcup-tasting-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/cloudcup-tasting/')){
   if(!env.DB)return Response.json({error:'云盏茶席暂不可用。'},{status:503});
   return handleCloudcupTasting(req,new CloudcupTastingD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/cloudcup-tasting/',u).href,302);
  if(!u.pathname.startsWith('/cloudcup-tasting/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
