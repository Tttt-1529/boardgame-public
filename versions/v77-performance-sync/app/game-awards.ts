import{useEffect}from'react';import{presentAwards,clearAwards}from'../public/game-awards.mjs';
export function useGameAwards(kind:string,game:any,key:any='',ready=true){useEffect(()=>{presentAwards({kind,game,key,ready});},[kind,game,key,ready]);useEffect(()=>()=>clearAwards(kind),[kind]);}
