import {ARCADE,createArcade,arcadeOptions,arcadePlay,arcadeView,arcadeCopy,arcadeLabel} from './arcade.mjs';
const $=k=>document.getElementById(k),tabs=$('tabs'),result=$('score'),choices=$('choice');
let a;
function button(label,cb,key){const b=document.createElement('button');b.type='button';if(key)b.dataset.arcadePick=key;b.textContent=label;b.onclick=cb;return b;}
function draw(){
 $('hud').innerHTML=arcadeCopy(arcadeView(a,true));choices.replaceChildren();
 for(const x of arcadeOptions(a))choices.append(button(arcadeLabel(x),()=>{arcadePlay(a,x);draw();},x.key));
 result.textContent=a.finished?'练习结束：得分 '+a.points+'，模拟奖金 '+a.reward:'';
 if(a.finished)choices.append(button('再玩一轮',()=>choose(a.kind),'retry'));
 document.body.dataset.arcade=a.kind;
 for(const node of tabs.children)node.classList.toggle('selected',node.dataset.arcadePick===a.kind);
}
function choose(key){a=createArcade(key,n=>Math.floor(Math.random()*n));draw();}
for(const [key,info] of Object.entries(ARCADE))tabs.append(button(info.icon+' '+info.label,()=>choose(key),key));
const requested=new URLSearchParams(location.search).get('game');choose(Object.hasOwn(ARCADE,requested)?requested:'dolls');
