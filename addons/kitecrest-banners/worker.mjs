import {KitecrestBannersD1,handleKitecrestBanners} from './server/kitecrest-banners-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/kitecrest-banners/')){
   if(!env.DB)return Response.json({error:'纸鸢赛场暂不可用。'},{status:503});
   return handleKitecrestBanners(req,new KitecrestBannersD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/kitecrest-banners/',u).href,302);
  if(!u.pathname.startsWith('/kitecrest-banners/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
