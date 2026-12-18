import { world, height } from './world.js';
const $=id=>document.getElementById(id);
const canvas=$('world'), pad=$('pad');
const state={};
let phase='preview', elapsed=0, clock=0, carry=0, pointer=null, toastUntil=0;
function reset(){
  Object.assign(state,{x:0,z:-8,y:3.2,vx:0,vz:0,spinX:0,spinZ:0,falling:0,
    bird:'hover',bx:0,bz:1.6,by:2,yaw:0,aimTime:0,dx:0,dz:1,hit:false});
  elapsed=0; carry=0; pointer=null; toastUntil=0; $('message').textContent='';
}
function start(){
  reset();phase='play';$('panel').hidden=true;pad.hidden=false;
  $('hud').hidden=false;$('restart').hidden=false;
}
function toast(text,seconds){
  $('message').textContent=text;toastUntil=clock+seconds;
}
function finish(){
  phase='won'; pointer=null;pad.hidden=true;$('panel').hidden=false;$('message').textContent='';
  $('kicker').textContent='ZIEL ERREICHT';$('title').textContent='Im Ziel!';
  $('description').textContent='Deine Fahrt: '+elapsed.toFixed(1).replace('.',',')+' Sekunden.';
  $('start').innerHTML='Noch einmal <b>↗</b>';
}
function steer(dx,dy){
  if(phase!=='play'||state.falling)return;
  // Camera-right and forward unit vectors projected onto the course plane.
  state.vx+=(.84*dx+.54*dy)*.040;
  state.vz+=(.54*dx-.84*dy)*.040;
  const speed=Math.hypot(state.vx,state.vz);
  if(speed>6){state.vx*=6/speed;state.vz*=6/speed;}
}
pad.addEventListener('pointerdown',e=>{
  if(pointer||!e.isPrimary)return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY};pad.setPointerCapture(e.pointerId);
});
pad.addEventListener('pointermove',e=>{
  if(pointer?.id!==e.pointerId)return;
  steer(e.clientX-pointer.x,e.clientY-pointer.y);pointer.x=e.clientX;pointer.y=e.clientY;
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])
  pad.addEventListener(event,e=>{if(pointer?.id===e.pointerId)pointer=null;});
const s=state;
function birdStep(dt){
  if(s.bird==='hover'&&s.z>4){s.bird='aim';s.aimTime=1.05;toast('Der Vogel zielt …',1);}
  if(s.bird==='aim'){
    const dx=s.x-s.bx,dz=s.z-s.bz,len=Math.hypot(dx,dz)||1;
    s.dx=dx/len;s.dz=dz/len;s.yaw=Math.atan2(s.dx,s.dz);s.aimTime-=dt;
    s.by=Math.max(.56,s.by-1.6*dt);
    if(s.aimTime<=0)s.bird='dive';
  } else if(s.bird==='dive'){
    s.bx+=s.dx*9*dt;s.bz+=s.dz*9*dt;
    if(!s.hit&&Math.hypot(s.bx-s.x,s.bz-s.z)<.87){
      s.hit=true;s.vx+=s.x<s.bx?-2.8:2.8;s.vz+=.4;toast('Angestupst! Gegenwischen hilft.',2);
    }
    const tipZ=s.bz+1.4*s.dz,tipX=s.bx+1.4*s.dx;
    if(tipZ>=10 && tipX>=-10 && tipX<=4){s.bird='stuck';if(!s.hit)toast('Schnabel steckt fest!',2);}
    else if(Math.abs(s.bx)>24 || Math.abs(s.bz)>24)s.bird='away';
  }
}
function step(dt){
  if(phase!=='play')return;
  elapsed+=dt;
  if(s.falling){
    s.falling+=dt;s.y-=dt*(4+10*s.falling);
    if(s.falling>.72){reset();toast('Zurück an der Rampe',1.3);}
    return;
  }
  if(s.z> -6 && s.z<4)s.vz+=1.38*dt;
  const drag=Math.exp(-.46*dt);s.vx*=drag;s.vz*=drag;
  s.x+=s.vx*dt;s.z+=s.vz*dt;
  if(s.z>9.54&&s.z<10.4&&s.x>=-10&&s.x<=4){s.z=9.54;s.vz=-Math.abs(s.vz)*.38;}
  s.spinX+=s.vz*dt/.46;s.spinZ-=s.vx*dt/.46;s.y=height(s.z);
  const supported=s.z>=-10 && s.z<=10 && s.x<=4 && s.x>=(s.z>=4?-16:-4);
  if(!supported){s.falling=.001;toast('Über die Kante!',.72);return;}
  birdStep(dt);
  if(s.x< -14 && s.z>=4)finish();
}
function updateHud(){
  $('time').textContent=elapsed.toFixed(1).replace('.',',')+' s';
  $('section').textContent=s.z< -6?'STARTRAMPE':s.z<4?'GEFÄLLE':s.x< -4?'ZIELGERADE':'SCHNABELKURVE';
  // Read-only observation of the rendered objects for UI regression tests.
  canvas.dataset.x=s.x.toFixed(3);canvas.dataset.z=s.z.toFixed(3);
  canvas.dataset.bird=s.bird;canvas.dataset.hit=String(s.hit);
}
reset();
try{
  const {engine,draw}=world(canvas);
  $('start').onclick=start;$('restart').onclick=start;
  engine.runRenderLoop(()=>{
    const dt=document.hidden?0:Math.min(.08,engine.getDeltaTime()/1000);
    clock+=dt;carry+=dt;
    while(carry>=1/120){carry-=1/120;step(1/120);}
    if(clock>toastUntil)$('message').textContent='';
    updateHud();draw(s,clock,phase==='preview');
    $('start').disabled=false;
  });
}catch(error){
  $('description').textContent='Die 3D-Ansicht konnte nicht starten. Bitte prüfe WebGL in Safari und lade die Seite erneut.';
  throw error;
}
