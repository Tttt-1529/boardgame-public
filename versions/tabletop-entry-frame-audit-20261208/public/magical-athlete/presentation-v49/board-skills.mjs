const profiles={
 alchemist:[.10,-.4,.32,.07,0xffc954],baba:[.17,.22,-.55,.13,0x9a8dea],banana:[.12,.2,.73,.17,0xffd148],
 blimp:[.55,-.15,.13,.14,0x9ed6f2],centaur:[.27,-.52,.19,.12,0xff987c],cheerleader:[.58,-.17,.24,.06,0xf996bb],
 coach:[.13,.35,.16,.12,0x9ce6a6],copycat:[.18,.08,1.7,.1,0x8cc7ec],dicemonger:[.27,-.18,.34,.16,0xead49e],
 duelist:[.18,-.5,-.48,.09,0xf09689],egg:[.38,.05,.42,.14,0xffe4b1],flipflop:[.38,1.4,.17,.11,0xacf1ce],
 genius:[.31,-.37,.07,.17,0xcba5fd],gunk:[.04,.13,.10,.36,0xa7de73],hare:[.62,.34,.09,.05,0x9beda5],
 heckler:[.23,-.36,.38,.12,0xf5be78],hugebaby:[.16,.27,-.18,.31,0xf0a3bb],hypnotist:[.34,-.32,.22,.07,0xa6a8ff],
 inchworm:[.05,.12,.52,.39,0xb6dd9d],lackey:[.21,.51,-.15,.1,0xfad89a],leaptoad:[.71,.35,.16,.12,0xa6eb88],
 legs:[.44,.19,-.34,.08,0xd8a6f5],loser:[.17,.39,.1,.22,0xf7af9b],magician:[.39,-.28,1.15,.13,0xc39df9],
 mastermind:[.15,-.44,.16,.02,0x94cafa],mouth:[.12,-.25,0,.07,0xff956f],party:[.49,-.09,.62,.16,0xf595dc],
 rocket:[.72,-.63,-.13,.08,0xff965d],romantic:[.32,-.07,.42,.1,0xf8a0bd],scoocher:[.15,.12,-.34,.20,0xa6dee9],
 sisyphus:[.12,.68,.11,.16,0xe6b393],skipper:[.31,.17,-.48,.07,0xb2e0ff],stickler:[.06,-.28,.08,.04,0xeab392],
 suckerfish:[.18,.48,.28,.18,0x84ddd1],thirdwheel:[.42,.73,-.12,.09,0x9ae1eb],twin:[.46,-.15,1.35,.1,0xe0b5f9],
};
export const skillProfile=id=>profiles[id]??profiles.coach;
export function boardPose(id,progress){
 const [lift,tilt,roll,squash,color]=skillProfile(id);
 const p=Math.max(0,Math.min(1,progress)),beat=Math.sin(Math.PI*p),sway=Math.sin(p*Math.PI*2);
 return {lift:lift*beat,tilt:tilt*beat,roll:roll*sway*.65,squash:1-squash*beat,color,envelope:beat};
}
