import {installPlayer,legacySeats,playerDestination} from './player-session.mjs';

const params=new URLSearchParams(location.search);
const form=document.querySelector('form'),field=form.elements.name,button=form.querySelector('button'),status=document.querySelector('#status');
field.value=params.get('name')??localStorage.getItem('board-player-name')??'';
if(params.has('replaced'))status.textContent='此用户名已在另一终端登录。';
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const name=field.value.trim();
 if(!name||button.disabled)return;
 button.disabled=true;
 status.textContent='';
 try{
  const response=await fetch('/api/player/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,legacySeats:legacySeats()})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  installPlayer(data);
  location.replace(playerDestination(params.get('next'),data.seats,data.unavailableRooms));
 }catch(error){
  status.textContent=error.message||'暂时无法登录，请重试';
  button.disabled=false;
 }
});
