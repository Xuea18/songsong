import {createRackAudio} from './rackAudio';
// Percentages are relative to the rack, not the viewport. A future DOM rig can
// provide [data-rack-bell][data-layer] elements and bypass the video calibration.
export const rackRows=[
 {name:'upper',y:[.12,.23],xs:[.234,.253,.275,.30,.333,.361,.389,.634,.653,.673,.70,.731,.759,.789],base:72},
 {name:'middle',y:[.32,.50],xs:[.109,.131,.156,.191,.223,.259,.295,.331,.373,.413,.455,.492,.537,.572,.598,.633,.672,.708,.75,.794,.841,.884],base:60},
 {name:'lower',y:[.55,.91],xs:[.094,.169,.245,.322,.395,.467,.573,.656,.75,.837],base:36}
];
export function installRackGlissando(host){
 const video=host.querySelector('video'),canvas=document.createElement('canvas');canvas.className='rack-feedback';canvas.setAttribute('aria-hidden','true');Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:30});host.append(canvas);
 const panel=document.createElement('div');panel.className='rack-controls';panel.setAttribute('role','group');panel.setAttribute('aria-label','编钟刮奏声音设置');panel.innerHTML='<button type="button" aria-pressed="false">静音</button><label>音量 <input aria-label="刮奏音量" type="range" min="0" max="1" step=".01" value=".55"></label><label>混响 <input aria-label="刮奏混响" type="range" min="0" max=".7" step=".01" value=".28"></label>';Object.assign(panel.style,{position:'fixed',top:'76px',right:'16px',zIndex:9999,font:'14px serif',color:'#efd7a0',background:'#100e0bbd',padding:'7px 10px',borderRadius:'4px',display:'none',gap:'12px',alignItems:'center'});panel.querySelectorAll('input').forEach(e=>{e.style.width='75px';e.style.accentColor='#cfa354';});host.append(panel);
 const cue = document.createElement('span');
 cue.className = 'rack-slide-cue';
 cue.textContent = matchMedia('(pointer: coarse)').matches
  ? '手指横向滑过编钟，依次奏响'
  : '鼠标横向滑过编钟，依次奏响';
 panel.append(cue);
 const audio=createRackAudio(),g=canvas.getContext('2d'),off=[],events=[],pulses=[],trail=[];let frame,debug=false,active=false,last=null,seen=new Set(),lastFire=-Infinity,gesture=0,direction=0,muted=false;
 const on=(el,name,fn,opts)=>{el.addEventListener(name,fn,opts);off.push(()=>el.removeEventListener(name,fn,opts));};
 const enabled=()=>Number(host.dataset.time)>49&&getComputedStyle(video).display!=='none';
 const queue=[];let queueTimer,clickStart=null;const originalTouchAction=video.style.touchAction;
 const at=(x,y)=>boxes().find(b=>x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height);
 on(window,'pointermove',e=>{if(clickStart&&Math.hypot(e.clientX-clickStart.x,e.clientY-clickStart.y)>8)clickStart.moved=true;},true);
 function pump(){if(!queue.length)return;if(!enabled()){queue.length=0;return;}const wait=46-(performance.now()-lastFire);if(wait>0){queueTimer=setTimeout(pump,Math.ceil(wait));return;}const {b,force,gesture:stroke,direction:sign}=queue.shift(),now=performance.now();lastFire=now;audio.strike(b.midi,b.layer,force);events.push({id:b.id,midi:b.midi,layer:b.layer,time:now,force,gesture:stroke,direction:sign});if(events.length>500)events.shift();pulses.push({x:b.x+b.width/2,y:b.y+b.height*.65,t:now,force,lower:b.layer==='lower'});if(queue.length)queueTimer=setTimeout(pump,46);}
 function boxes(){const dom=[...host.querySelectorAll('[data-rack-bell][data-layer]')];if(dom.length)return dom.map((el,i)=>({id:el.dataset.rackBell,layer:el.dataset.layer,midi:Number(el.dataset.midi)||60,index:i,...rect(el.getBoundingClientRect())}));
 const r=video.getBoundingClientRect(),scale=Math.max(r.width/(video.videoWidth||1920),r.height/(video.videoHeight||1080)),w=(video.videoWidth||1920)*scale,h=(video.videoHeight||1080)*scale;
 // Measured camera pull-back at 23–29s, normalized from 960×540 captures.
 const keys=[[23,170,158,640,250],[24,181,163,620,240],[25,200,169,585,230],[26,220,180,540,213],[27,247,195,480,190],[28,285,216,400,160],[29,314,233,340,135]],t=Math.max(23,Math.min(29,video.currentTime)),a=keys[Math.min(5,Math.floor(t)-23)],b=keys[Math.min(6,Math.floor(t)-22)],mix=t-a[0],v=a.slice(1).map((n,i)=>n+(b[i+1]-n)*mix);
 const rig={x:r.x+(r.width-w)/2+w*v[0]/960,y:r.y+(r.height-h)/2+h*v[1]/540,width:w*v[2]/960,height:h*v[3]/540};
 return rackRows.flatMap(row=>row.xs.map((x,i)=>{const step=[0,2,4,7,9,12][Math.round(i/(row.xs.length-1)*5)],bw=row.name==='upper'?.024:row.name==='middle'?.033:.065;return{id:`rack-${row.name}-${i}`,layer:row.name,index:i,midi:row.base+step,x:rig.x+(x-bw/2)*rig.width,y:rig.y+row.y[0]*rig.height,width:bw*rig.width,height:(row.y[1]-row.y[0])*rig.height};}));}
 const rect=r=>({x:r.x,y:r.y,width:r.width,height:r.height});
 function reset(){last=null;seen.clear();direction=0;}
 function move(e){if(!enabled()||e.target.closest('.rack-controls,.original-nav')){reset();return;}if(e.pointerType==='touch'&&!active)return;const now=performance.now(),p={x:e.clientX,y:e.clientY,t:now};if(!last){last=p;return;}const dx=p.x-last.x,dy=p.y-last.y,dt=Math.max(1,now-last.t);if(dt>240){seen.clear();gesture++;direction=0;}if(Math.abs(dx)<2||Math.abs(dx)<Math.abs(dy)){last=p;return;}const sign=Math.sign(dx);if(direction&&sign!==direction){seen.clear();gesture++;}direction=sign;
 const hits=boxes().filter(b=>p.y>=b.y&&p.y<=b.y+b.height&&Math.max(last.x,p.x)>=b.x&&Math.min(last.x,p.x)<=b.x+b.width).sort((a,b)=>sign*(a.x-b.x));
 for(const b of hits){if(seen.has(b.id))continue;seen.add(b.id);const force=Math.min(1,Math.max(.18,Math.abs(dx)/dt/1.5)),empty=queue.length===0;queue.push({b,force,gesture,direction:sign});if(empty){clearTimeout(queueTimer);pump();}}
 trail.push(p);last=p;}
 on(window,'pointerdown',e=>{if(e.button!==0||!enabled()||e.target.closest('.rack-controls,.original-nav'))return;audio.unlock();active=true;reset();gesture++;last={x:e.clientX,y:e.clientY,t:performance.now()};clickStart={x:e.clientX,y:e.clientY,id:e.pointerId,bell:at(e.clientX,e.clientY)?.id,moved:false};},true);
 on(window,'pointermove',move,{passive:true});on(window,'pointerup',e=>{const b=at(e.clientX,e.clientY);if(enabled()&&clickStart?.id===e.pointerId&&!clickStart.moved&&b&&b.id===clickStart.bell&&!seen.has(b.id)){const now=performance.now();audio.strike(b.midi,b.layer,.8,3);events.push({id:b.id,midi:b.midi,layer:b.layer,time:now,force:.8,gesture,type:'click',duration:3});pulses.push({x:b.x+b.width/2,y:b.y+b.height*.65,t:now,force:.8,lower:b.layer==='lower'});}clickStart=null;active=false;reset();});on(window,'pointercancel',()=>{clickStart=null;active=false;reset();});on(window,'blur',()=>{clickStart=null;active=false;reset();});
 on(window,'keydown',e=>{if(e.key.toLowerCase()==='d'&&!e.target.closest('input,textarea,[contenteditable]'))debug=!debug;});
 const [volume,reverb]=panel.querySelectorAll('input'),mute=panel.querySelector('button');on(volume,'input',()=>audio.setVolume(Number(volume.value)));on(reverb,'input',()=>audio.setReverb(Number(reverb.value)));on(mute,'click',()=>{audio.unlock();muted=!muted;audio.setMuted(muted);mute.setAttribute('aria-pressed',String(muted));mute.textContent=muted?'取消静音':'静音';});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(now){const dpr=Math.min(devicePixelRatio,2);if(canvas.width!==Math.round(innerWidth*dpr)||canvas.height!==Math.round(innerHeight*dpr)){canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);}g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,innerWidth,innerHeight);const visible=enabled();panel.style.display=visible?'flex':'none';if(visible){if(debug){g.strokeStyle='#f5d278';g.font='12px sans-serif';for(const b of boxes()){g.strokeRect(b.x,b.y,b.width,b.height);g.fillText(`${b.layer} ${b.midi}`,b.x,b.y-3);}}
 for(const p of pulses){const age=(now-p.t)/1000;if(age>1.2)continue;const alpha=Math.max(0,1-age/1.2);g.globalAlpha=alpha;const radius=12+age*55*p.force;g.strokeStyle='#f5cf79';g.shadowColor='#ffc663';g.shadowBlur=16;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,reduced.matches?15:radius,0,Math.PI*2);g.stroke();g.fillStyle='#ffcf72';g.globalAlpha=alpha*.35;g.beginPath();g.arc(p.x,p.y,8+age*8,0,Math.PI*2);g.fill();if(p.lower&&!reduced.matches)for(let i=0;i<14;i++){g.fillRect(p.x+Math.sin(i*7)*age*65,p.y+20-Math.abs(Math.cos(i*3))*age*45,2,2);}}
 if(!reduced.matches){g.shadowBlur=8;g.strokeStyle='#eac27d';for(let i=1;i<trail.length;i++){g.globalAlpha=Math.max(0,1-(now-trail[i].t)/350)*.5;g.beginPath();g.moveTo(trail[i-1].x,trail[i-1].y);g.lineTo(trail[i].x,trail[i].y);g.stroke();}}}else reset();g.globalAlpha=1;g.shadowBlur=0;while(pulses.length&&now-pulses[0].t>1200)pulses.shift();while(trail.length&&now-trail[0].t>350)trail.shift();frame=requestAnimationFrame(draw);}
 video.style.touchAction='pan-y';
 frame=requestAnimationFrame(draw);window.__RACK={boxes,events,enabled,audio:audio.state};
 return()=>{cancelAnimationFrame(frame);clearTimeout(queueTimer);video.style.touchAction=originalTouchAction;off.forEach(fn=>fn());canvas.remove();panel.remove();audio.dispose();delete window.__RACK;};
}

