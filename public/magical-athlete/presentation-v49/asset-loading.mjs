// Warm the actual current track and models first when rejoining a live race.
export function warmPlan(roster,course,active){
 const roleIds=active&&new Set(active);
 return {
  courses:course===0||course===1?[course]:[0,1],
  roles:roster.flatMap((role,i)=>!roleIds||roleIds.has(role.id)?[i]:[]),
 };
}
// Browsers can suspend animation frames in a hidden or unfocused tab.
// Loading yields without tying resource progress to animation visibility.
export function yieldFrame(maxWait=90){
 return new Promise(resolve=>{
  let timer;
  const frame=requestAnimationFrame(()=>{
   clearTimeout(timer);
   resolve();
  });
  timer=setTimeout(()=>{
   cancelAnimationFrame(frame);
   resolve();
  },maxWait);
 });
}
