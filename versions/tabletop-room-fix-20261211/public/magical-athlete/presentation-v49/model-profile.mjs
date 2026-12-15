// The models were sculpted against card cameras. Angles here describe the
// model nose or direction of propulsion in that original coordinate system.
const profiles={
 alchemist:[-23,1.38],baba:[-5,1.76],banana:[31,1.55],blimp:[-90,1.48],
 centaur:[166,1.13],cheerleader:[-12,1.39],coach:[-59,1.62],copycat:[0,1.42],
 dicemonger:[33,1.40],duelist:[-58,1.38],egg:[0,1.10],flipflop:[25,1.26],
 genius:[65,1.34],gunk:[44,1.22],hare:[64,1.52],heckler:[29,1.41],
 hugebaby:[3,1.12],hypnotist:[-31,1.52],inchworm:[81,1.57],lackey:[74,1.42],
 leaptoad:[78,1.66],legs:[66,1.78],loser:[77,1.39],magician:[-8,1.49],
 mastermind:[44,1.34],mouth:[0,1.53],party:[29,1.55],rocket:[0,1.32],
 romantic:[62,1.47],scoocher:[55,1.43],sisyphus:[70,1.38],skipper:[86,1.45],
 stickler:[27,1.32],suckerfish:[88,1.49],thirdwheel:[82,1.51],twin:[2,1.57],
};
export function modelProfile(role){
 const [angle,depth]=profiles[role];
 const heading=Math.atan2(Math.sin(angle*Math.PI/180),Math.cos(angle*Math.PI/180)*depth);
 return {heading,depth,portrait:role==='centaur'?-Math.PI*.56:0};
}

export function boardHeading(profile,audience,travel){
 // The assembled rig already subtracts the model's locomotion heading.
 // Cancel that adjustment at rest to show the card-facing view.
 return travel??audience+profile.heading+profile.portrait;
}
