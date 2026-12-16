import {FrostprintLedgerD1,handleFrostprintLedger} from './server/frostprint-ledger-api.mjs';
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/api/frostprint-ledger/')){
   if(!env.DB)return Response.json({error:'霜笺寻印暂不可用。'},{status:503});
   return handleFrostprintLedger(req,new FrostprintLedgerD1(env.DB));
  }
  if(u.pathname==='/')return Response.redirect(new URL('/frostprint-ledger/',u).href,302);
  if(!u.pathname.startsWith('/frostprint-ledger/'))return new Response('没有这个入口。',{status:404});
  const r=await env.ASSETS.fetch(req);
  const h=new Headers(r.headers);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');
  return new Response(r.body,{status:r.status,headers:h});
 }
};
