import './interactionHints.css';

// Read-only adapter: never intercept the instrument's gesture or audio handlers.
export function installInteractionHints(host) {
 const viewport=host.querySelector('.part5-viewport');
 const card=document.createElement('aside');card.className='interaction-hints';card.setAttribute('aria-label','交互操作提示');viewport.append(card);
 const zh=['鼠标就是槌子','知道了',['钟架','鼠标滑过，音阶响起 · 单击某个钟，单音响起'],['大钟','单击 敲钟 · 长按 长鸣 · 双击 放大/还原'],['画面','按住拖动 环视 · 右键 放大镜 · 滚轮 切引文 · ←→ 翻页 · 1–5 换章'],['乐悬','单击引文 · 单击舞者'],'单击 敲钟 · 长按 长鸣 · 双击 放大 · 按住空白处拖动查看 · 右键 放大镜','双击 还原'];
 const en=['Your mouse is the mallet','Got it',['Rack','Sweep to play a scale · Click a bell for one note'],['Bell','Click to strike · Hold to sustain · Double-click to zoom/restore'],['View','Drag to look · Right-click lens · Wheel quotes · Arrows pages · 1–5 chapters'],['Chimes','Click quotation · Click dancers'],'Click strike · Hold sustain · Double-click zoom · Drag blank space to look · Right-click lens','Double-click to restore'];
 let scene='',pending=false,lastExpand=-Infinity,expandedAt=0,collapseAt=Infinity,collapsed=false,hoverRow=-1,hoverUntil=0,anchor=null,hoverTimer,frame,language='',markup='',offset=0,down=false;
 const off=[];const on=(target,event,fn)=>{target.addEventListener(event,fn,{passive:true});off.push(()=>target.removeEventListener(event,fn));};
 const visible=el=>{if(!el)return false;const r=el.getBoundingClientRect();if(!r.width||!r.height||r.bottom<=0||r.right<=0||r.top>=innerHeight||r.left>=innerWidth)return false;for(let p=el;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}return true;};
 const state=()=>window.__EXP_B?.state()||{};
 const interact=()=>{if(scene&&collapseAt===Infinity)collapseAt=performance.now()+2000;};
 const expand=()=>{collapsed=false;expandedAt=performance.now();lastExpand=expandedAt;collapseAt=Infinity;pending=false;};
 const observer=new MutationObserver(()=>{if(!viewport.contains(card))viewport.append(card);});observer.observe(viewport,{childList:true,subtree:true});
 on(card,'click',e=>{if(e.target.closest('[data-expand]'))expand();if(e.target.closest('[data-close]')){collapsed=true;pending=false;}});
 on(window,'keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.key.toLowerCase()==='h'&&scene)expand();else if(/^(Arrow|[1-5])/.test(e.key))interact();});
 on(window,'pointerdown',e=>{if(e.target.closest('.interaction-hints'))return;down=true;interact();});
 on(window,'pointerup',()=>{down=false;});on(window,'pointercancel',()=>{down=false;});on(window,'blur',()=>{down=false;});on(host,'wheel',interact);
 on(window,'pointermove',e=>{
  const hit=window.__EXP_B?.hit(e.clientX,e.clientY);
  const rack=window.__RACK;const rackHit=rack?.enabled()&&rack.boxes().some(r=>e.clientX>=r.x&&e.clientX<=r.x+r.width&&e.clientY>=r.y&&e.clientY<=r.y+r.height);
  const row=e.target.closest('.rites_part5_chime_series')?3:hit?1:rackHit?0:2;
  if(anchor&&anchor.row===row&&Math.hypot(e.clientX-anchor.x,e.clientY-anchor.y)<8)return;
  clearTimeout(hoverTimer);anchor={x:e.clientX,y:e.clientY,row};hoverTimer=setTimeout(()=>{hoverRow=row;hoverUntil=performance.now()+2000;},300);
  if(rackHit)interact();
 });
 function tick(now){
  const s=state(),bells=(window.__EXP_B?.bells||[]).filter(b=>b.shown),domBells=[...host.querySelectorAll('.b-bell')].filter(visible);
  const xuan=host.querySelector('.rites_part5_chime_series');
  const next=window.__RACK?.enabled()?'rack':visible(xuan)&&!xuan.inert?'xuan':bells.length?'bell:'+bells.map(b=>b.id).join(','):domBells.length?'bell:'+domBells.map(b=>b.dataset.bell).join(','):'';
  if(next!==scene){scene=next;pending=!!next;collapsed=true;collapseAt=Infinity;hoverRow=-1;}
  const busy=down||s.pressed||s.drag||s.zoom;
  if(pending&&!busy&&now-lastExpand>=30000)expand();
  if(now>=collapseAt)collapsed=true;
  const touch=matchMedia('(hover: none), (pointer: coarse)').matches;
  card.classList.toggle('is-visible',!!scene&&!touch);
  card.classList.toggle('is-dim',!collapsed&&now-expandedAt>=6000);
  card.classList.toggle('is-collapsed',collapsed||!!s.zoom);
  language=document.documentElement.lang.toLowerCase().startsWith('en')?'en':'zh';const t=language==='en'?en:zh;
  const active=now<hoverUntil?hoverRow:scene==='xuan'?3:scene==='rack'?0:-1;
  const summary=scene==='xuan'?(language==='en'?'Click quotation · Click dancers':'单击引文 · 单击舞者'):scene==='rack'?(language==='en'?'Sweep to play a scale · Click a bell for one note':'鼠标滑过，音阶响起 · 单击某个钟，单音响起'):t[6];
  const html=s.zoom?`<span>${t[7]}</span>`:collapsed?`<span>${summary}</span><button data-expand aria-label="${language==='en'?'Expand help':'展开提示'}">?</button>`:`<header><strong>${t[0]}</strong><button data-close>${t[1]}</button></header>${t.slice(2,6).map(([label,body],i)=>`<div class="hint-row ${active===i?'lit':active>=0?'muted':''}"><span>${label}</span> ${body}</div>`).join('')}`;
  if(html!==markup){card.innerHTML=html;markup=html;}
  // Only the permitted three 8px upward steps; keep the resulting session slot.
  if(scene&&!touch&&offset<24){const r=card.getBoundingClientRect();const overlap=[...bells.map(b=>b.el),...domBells].some(el=>{const b=el.getBoundingClientRect();return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;});if(overlap){offset+=8;card.style.bottom=`${16+offset}px`;}}
  frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 return()=>{cancelAnimationFrame(frame);clearTimeout(hoverTimer);observer.disconnect();off.forEach(f=>f());card.remove();};
}



