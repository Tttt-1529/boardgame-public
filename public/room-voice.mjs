const restricted=new Set(['werewolf','avalon','cheese-thief','werewords']);

export function createRoomVoice(fetchRoom){
 const dock=document.createElement('section'),controls=document.createElement('div'),status=document.createElement('small');
 dock.className='room-voice-dock shared-room-voice';dock.setAttribute('aria-label','桌内语音');
 controls.className='room-voice-controls';status.className='room-voice-status';status.setAttribute('role','status');
 function button(kind,label){
  const node=document.createElement('button');
  node.className='room-voice-button';node.type='button';node.dataset.voiceControl=kind;
  node.setAttribute('aria-label',label);
  node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/voice-controls.svg#'+kind+'"/><path class="voice-off-slash" d="m4 4 16 16"/></svg>';
  return node;
 }
 const mic=button('microphone','麦克风'),listen=button('speaker','扬声器');
 controls.append(mic,listen);dock.append(controls,status);
 let room=null,key='',stream=null,closed=false,scope=0,capture=0,recorder,timer,cursor=-1,listening=false,polling=false,playing=null,queue=[],opening=false;
 const render=()=>{
  mic.disabled=opening;mic.setAttribute('aria-busy',String(opening));
  mic.title=stream?'关闭麦克风':'开启麦克风';mic.setAttribute('aria-pressed',String(!!stream));
  listen.title=listening?'关闭扬声器':'开启扬声器';listen.setAttribute('aria-pressed',String(listening));
 };
 function request(method,body){
  const url='/api/room-hub/voice?number='+room.number+'&after='+cursor;
  return fetchRoom(url,{method,headers:{Authorization:'Bearer '+room.token,...(body&&{'Content-Type':'application/json'})},
   cache:'no-store',signal:AbortSignal.timeout(6500),...(body&&{body:JSON.stringify(body)})});
 }
 function clearPlayback(){
  queue=[];
  if(playing){playing.audio.pause();URL.revokeObjectURL(playing.url);playing=null;}
 }
 function stopMic(){
  capture++;opening=false;clearTimeout(timer);
  stream?.getTracks().forEach(track=>track.stop());stream=null;
  recorder=null;render();
 }
 function playNext(){
  if(playing||!listening||!queue.length)return;
  const chunk=queue.shift(),bytes=Uint8Array.from(atob(chunk.audio),c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:chunk.mime})),audio=new Audio(url);
  playing={url,audio};
  const finish=()=>{if(playing?.audio!==audio)return;URL.revokeObjectURL(url);playing=null;playNext();};
  audio.onended=audio.onerror=finish;
  void audio.play().catch(()=>{finish();status.textContent='请重新点击收听';});
 }
 async function poll(){
  if(!room||!listening||polling)return;
  const connection=scope;polling=true;
  try{
   const response=await request('GET');
   if(!response.ok||connection!==scope||!listening)return;
   const data=await response.json();
   if(connection!==scope||!listening)return;
   if(data.seq<cursor)clearPlayback();
   cursor=data.seq;queue.push(...data.chunks);queue=queue.slice(-8);playNext();
  }catch{}finally{polling=false;}
 }
 function record(turn,mime){
  if(turn!==capture||!stream)return;
  const device=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:24000}),parts=[];
  recorder=device;
  device.ondataavailable=event=>{if(event.data.size)parts.push(event.data);};
  device.onerror=()=>{if(turn===capture){stopMic();status.textContent='录音中断';}};
  device.onstop=async()=>{
   if(turn!==capture||!room)return;
   const blob=new Blob(parts,{type:mime});
   try{
    if(blob.size>0&&blob.size<33000){
     const bytes=new Uint8Array(await blob.arrayBuffer());
     if(turn!==capture)return;
     const result=await request('POST',{mime,audio:btoa(String.fromCharCode(...bytes))});
     if(!result.ok&&result.status!==429)throw Error('语音连接中断');
    }
   }catch{if(turn===capture)status.textContent='语音正在重连';}
   if(turn===capture)record(turn,mime);
  };
  device.start();timer=setTimeout(()=>{if(recorder===device&&device.state==='recording')device.stop();},780);
 }
 mic.onclick=async()=>{
  status.textContent='';
  if(closed||!room)return;
  if(stream){stopMic();return;}
  if(opening)return;
  const turn=++capture;opening=true;render();
  try{
   const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'].find(type=>window.MediaRecorder?.isTypeSupported(type));
   if(!mime||!navigator.mediaDevices?.getUserMedia)throw Error('浏览器不支持开麦');
   const opened=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
   if(turn!==capture||!room){opened.getTracks().forEach(track=>track.stop());return;}
   stream=opened;opening=false;
   for(const track of opened.getAudioTracks())track.onended=()=>{if(turn===capture)stopMic();};
   render();record(turn,mime);
  }catch(error){
   if(turn!==capture)return;
   stopMic();status.textContent=error.name==='NotAllowedError'?'请允许使用麦克风':error.message;
  }
 };
 listen.onclick=()=>{if(closed||!room)return;scope++;status.textContent='';listening=!listening;cursor=-1;if(!listening)clearPlayback();render();void poll();};
 const pollTimer=setInterval(poll,680);
 const release=()=>{scope++;stopMic();clearPlayback();listening=false;cursor=-1;render();};
 window.addEventListener('pagehide',release);
 render();
 return {
  update(model,token){
   const next=!closed&&model&&token&&!restricted.has(model.game)?model.number+':'+model.game+':'+(model.revision??''):'';
   if(next!==key||room?.token!==token){release();status.textContent='';}
   room=next?{number:model.number,token}:null;key=next;
   if(!room){dock.remove();return null;}
   return dock;
  },
  close(){closed=true;room=null;key='';release();clearInterval(pollTimer);window.removeEventListener('pagehide',release);dock.remove();},
 };
}
