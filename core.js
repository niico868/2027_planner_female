// Core: saved items, undo, money and date maths, sound, small UI helpers. Every page reads from the one `items` map.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],id=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),num=x=>{const n=parseFloat(String(x).replace(/,/g,''));return isFinite(n)?Math.max(0,n):0},r2=x=>Math.round(x*100)/100,sum=(l,f)=>l.reduce((a,x)=>a+f(x),0);
// Four looks: full glass, solid cards, still pictures, or automatic. Automatic starts from the computer's size, then steps down if the screen is measurably struggling.
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}return null},fxGet=()=>ls('fx27')||'auto';
const fxLevel=()=>{const f=fxGet();return f!=='auto'?f:ls('fxauto')||((navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4?'smooth':'full')};
let LITE=false;const STILL=fxLevel()==='still',RM=STILL||matchMedia('(prefers-reduced-motion:reduce)').matches;
function fxSet(v){if(v)ls('fx27',v);const l=fxLevel();LITE=l!=='full';document.documentElement.toggleAttribute('data-lite',LITE);document.documentElement.toggleAttribute('data-still',STILL)}fxSet();
// 3D is the heaviest part, so slow mode never loads it and shows pictures instead
if(STILL)window.noGL=1;else{const s=document.createElement('script');s.type='module';s.src='three-bits.js';document.head.append(s)}
// dates (always local)
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c||1)},add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const today=()=>iso(new Date()),fmt=(s,o)=>D(s).toLocaleDateString('en',o),wk=s=>add(s,-((D(s).getDay()+6)%7)),days=(a,b)=>Math.round((D(b)-D(a))/864e5),dim=m=>{const[y,k]=m.split('-').map(Number);return new Date(y,k,0).getDate()};
const mins=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()},clock=m=>{const h=Math.floor(m/60),k=m%60;return(h%12||12)+(k?':'+String(k).padStart(2,'0'):'')+(h<12?' AM':' PM')};
const START='2027-01-01',END='2027-12-31',YS=()=>today()<START?START:today();
// ---- the real sky. Sunrise and sunset are worked out on this device from a rounded location, if the person shares one. Nothing is sent anywhere.
function sunTimes(){const l=items.settings?.loc;if(!l)return{rise:360,set:1080};const d=new Date(),rad=Math.PI/180,n=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(d.getFullYear(),0,1))/864e5)+1,g=2*Math.PI/365*(n-.5),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),dc=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g),c=Math.cos(90.833*rad)/(Math.cos(l.a*rad)*Math.cos(dc))-Math.tan(l.a*rad)*Math.tan(dc),noon=720-4*l.o-eq-d.getTimezoneOffset();
 if(c>=1)return{rise:noon,set:noon,polar:'night'};if(c<=-1)return{rise:noon-720,set:noon+720,polar:'day'};const h=Math.acos(c)/rad*4;return{rise:noon-h,set:noon+h}}
function skyAt(m=mins()){const{rise:r,set:s,polar}=sunTimes(),up=polar?polar==='day':m>=r&&m<=s,len=Math.max(1,s-r),p=up?clamp((m-r)/len,0,1):clamp(((m-s+1440)%1440)/Math.max(1,1440-len),0,1),edge=polar==='day'?999:polar==='night'?-999:up?Math.min(m-r,s-m):-Math.min((r-m+1440)%1440,(m-s+1440)%1440);return{up,p,edge,r,s,polar,x:70+460*p,y:232-Math.sin(Math.PI*p)*(up?182:150)}}
const hex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
function skyTint(e){const K=[[-70,'#4b4596','#9a7fc4'],[-20,'#a887cf','#ff9fa6'],[12,'#ffc3b4','#ffd29a'],[60,'#ffe3dc','#fff0cf'],[130,'#ffffff','#ffffff']];if(e<=K[0][0])return K[0].slice(1);for(let i=1;i<K.length;i++)if(e<=K[i][0]){const t=(e-K[i-1][0])/(K[i][0]-K[i-1][0]);return[hex(K[i-1][1],K[i][1],t),hex(K[i-1][2],K[i][2],t)]}return K[4].slice(1)}
// One painted lagoon, 600 by 335. The hills are a clip path, so the sun and moon rise from behind them. `cls` lets a film animate the orb.
function skyScene(n,k,cls=''){const[a,c]=skyTint(k.edge),dark=clamp((-k.edge-15)/50,0,1),low=clamp(1-k.edge/90,0,1),HILL='M-40-60H640V196L600 197L570 194L530 202L480 206L440 210L400 218L345 219L300 220L260 216L200 205L160 211L100 199L50 194L0 196L-40 200Z';
 const orb=k.up?`<circle r="120" fill="url(#${n}g)" opacity="${(.55+.3*low).toFixed(2)}"/><circle r="${(25+low*8).toFixed(1)}" fill="url(#${n}s)"/>`:`<circle r="70" fill="url(#${n}m)" opacity=".5"/><path d="M8-22A23 23 0 1 0 20 12A19 19 0 1 1 8-22Z" fill="#fff6dc"/>`;
 return`<defs><radialGradient id="${n}s"><stop stop-color="#fffef4"/><stop offset=".6" stop-color="${hex('#fff0b0','#ffd58a',low)}"/><stop offset="1" stop-color="${hex('#ffd873','#ff9f6b',low)}"/></radialGradient><radialGradient id="${n}g"><stop stop-color="${hex('#fff6cf','#ffd2a0',low)}"/><stop offset=".35" stop-color="${hex('#fff0b8','#ffb98c',low)}" stop-opacity=".45"/><stop offset="1" stop-color="#ffe6a8" stop-opacity="0"/></radialGradient><radialGradient id="${n}m"><stop stop-color="#fff3d6" stop-opacity=".7"/><stop offset="1" stop-color="#cfc4ff" stop-opacity="0"/></radialGradient><linearGradient id="${n}t" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".68" stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient><linearGradient id="${n}w" x2="0" y2="1"><stop stop-color="${k.up?hex('#fffbe0','#ffd9a0',low):'#f3e6ff'}" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${n}h"><path d="${HILL}"/></clipPath></defs>
 <image href="sky-noon.webp" width="600" height="335"/><rect x="-60" y="-60" width="720" height="460" fill="url(#${n}t)" style="mix-blend-mode:multiply"/>
 ${dark?`<g fill="#fff" opacity="${dark.toFixed(2)}">${Array.from({length:34},(_,i)=>`<circle cx="${(i*97.3)%600|0}" cy="${8+(i*53.7)%150|0}" r="${[.9,1.3,1.8][i%3]}" opacity="${[.5,.75,1][i%3]}"/>`).join('')}</g>`:''}
 <g clip-path="url(#${n}h)"><g class="${cls}" ${cls?'':`transform="translate(${k.x.toFixed(1)} ${k.y.toFixed(1)})"`}>${orb}</g></g>
 <g fill="url(#${n}w)" class="${cls?cls+'w':''}">${[0,1,2,3,4,5].map(i=>`<ellipse cx="${(k.x+[0,-5,4,-3,6,0][i]).toFixed(1)}" cy="${248+i*13}" rx="${34-i*2.6+low*14}" ry="${2.2+i*.35}" opacity="${(.95-i*.13).toFixed(2)}"/>`).join('')}</g>`}
// colours
const COL=['#e8618f','#efb63a','#4fb5b0','#8d8fe6','#f0906f','#7fb795','#d77fc4','#6fb0e0'];
// ---- items
let items={},ready=false,db=null,seq=0,chain=Promise.resolve(),batch=null;
const set=()=>items.settings||{k:'set'},of=(k,f)=>Object.entries(items).filter(([,v])=>v&&v.k===k&&(!f||f(v))).map(([i,v])=>({...v,id:i})).sort((a,b)=>(a.at||0)-(b.at||0));
const cur=()=>String(set().cur||'$').replace(/[<>&"']/g,''),money=(n,d)=>{const x=d===0?Math.round(n):r2(n),k=Math.abs(x)%1>.004?2:0;return(x<0?'-':'')+cur()+Math.abs(x).toLocaleString('en',{minimumFractionDigits:k,maximumFractionDigits:k})},nf=n=>(Math.abs(n)<1000?Math.round(n*10)/10:Math.round(n)).toLocaleString('en');
// Everything lives in this browser's own database on this device. Nothing is ever sent anywhere.
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('planner-2027',1);q.onupgradeneeded=()=>q.result.createObjectStore('items');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);q.onblocked=()=>j(0)});
const tx=f=>new Promise((r,j)=>{const t=db.transaction('items','readwrite');f(t.objectStore('items'));t.oncomplete=()=>{tabs27?.postMessage(1);r()};t.onerror=t.onabort=()=>j(t.error)});
// A second, separate database holds one safety copy, made before anything that replaces or converts what's saved.
const SCHEMA=1,sdb=()=>new Promise((r,j)=>{const q=indexedDB.open('planner-2027-safety',1);q.onupgradeneeded=()=>q.result.createObjectStore('copy');q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>j(q.error)});
const safety=async(mode,v)=>{const d=await sdb();try{return await new Promise((r,j)=>{const t=d.transaction('copy',mode==='get'?'readonly':'readwrite'),s=t.objectStore('copy'),q=mode==='get'?s.get('last'):mode==='put'?s.put(JSON.parse(JSON.stringify(v)),'last'):s.clear();t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>j(t.error)})}finally{d.close()}};
const hasOwnData=o=>Object.values(o).some(v=>v.k!=='guide'&&v.k!=='set');
const keepSafe=why=>hasOwnData(items)?safety('put',{when:new Date().toISOString(),why,schema:set().v||1,items}):Promise.resolve();
// When a later version stores things differently, add its step here: UPGRADE[2]=o=>{...}. The safety copy is made first, and if a step fails nothing is changed.
const UPGRADE={};
async function upgrade(){const from=set().v||1;if(from>=SCHEMA)return;await keepSafe('before an update');const n=JSON.parse(JSON.stringify(items));for(let v=from+1;v<=SCHEMA;v++)UPGRADE[v]?.(n);n.settings={k:'set',...n.settings,v:SCHEMA};await all(n);items=n}
const tabs27='BroadcastChannel'in window?new BroadcastChannel('planner-2027'):null;
const load=()=>new Promise((r,j)=>{const o={},q=db.transaction('items').objectStore('items').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return r(o);o[c.key]=c.value;c.continue()};q.onerror=()=>j(q.error)});
const all=n=>db?tx(s=>{s.clear();for(const[i,v]of Object.entries(n))s.put(JSON.parse(JSON.stringify(v)),i)}):Promise.resolve();
function save(i,v){if(!db)return;const c=v&&JSON.parse(JSON.stringify(v));chain=chain.then(()=>tx(s=>c?s.put(c,i):s.delete(i))).catch(()=>toast('That didn’t save. This device may be out of space.'))}
const later={};function put(i,v,lazy){if(!ready){toast('Your planner is still opening. Try again in a moment.');return false}
 if(batch&&!(i in batch))batch[i]=items[i]??null;
 if(v){delete v.id;items[i]=v}else delete items[i];
 clearTimeout(later[i]);if(lazy)later[i]=setTimeout(()=>save(i,items[i]||null),500);else save(i,v);
 queue();return true}
const nid=k=>k+Date.now().toString(36)+(seq++),make=v=>{const i=nid(v.k);return put(i,{...v,at:Date.now()+seq*.001})?i:null},up=(i,v,l)=>items[i]&&put(i,{...items[i],...v},l),conf=(v,l)=>put('settings',{...set(),k:'set',...v},l);
// Groups changes so one tap of Undo takes back everything the action touched, on every page.
function act(label,fn){batch={};let out;try{out=fn()}finally{var b=batch;batch=null}
 if(out!==false&&Object.keys(b).length&&label)toast(label,()=>{for(const[i,v]of Object.entries(b))put(i,v);snd('back')});return out}
let q=0;function queue(){if(!q)q=requestAnimationFrame(()=>{q=0;draw()})}
// ---- UI helpers
let tT;function toast(t,undo){clearTimeout(tT);const e=id('toast');e.children[0].textContent=t;e.children[1].hidden=!undo;e.children[1].onclick=()=>{e.classList.remove('on');undo&&undo()};e.classList.add('on');tT=setTimeout(()=>e.classList.remove('on'),undo?7000:3600)}
const txt=(i,v)=>{const e=id(i);if(e&&e.textContent!==String(v))e.textContent=v};
const htm=(i,v)=>{const e=id(i);if(e&&e._h!==v){const a=document.activeElement,f=a&&e.contains(a)?a.dataset.f||a.id:0;e._h=v;e.innerHTML=v;if(f)(e.querySelector(`[data-f="${CSS.escape(f)}"]`)||id(f))?.focus({preventScroll:true})}};
// Numbers glide from what they were to what they are.
const cnt={};function count(i,v,f=nf){const e=id(i);if(!e)return;let c=cnt[i];if(!c||c.e!==e)c=cnt[i]={e,v:c?c.t:0,t:null};if(c.t===v&&c.f===f(v))return;c.t=v;c.f=f(v);e.setAttribute('aria-label',f(v));cancelAnimationFrame(c.r);
 if(RM||e.dataset.live){c.v=v;e.textContent=f(v);return}const a=c.v,t0=performance.now(),dur=700;const st=t=>{const p=clamp((t-t0)/dur,0,1),k=1-(1-p)**4;c.v=a+(v-a)*k;e.textContent=f(p<1?(Math.abs(v-a)>30?Math.round(c.v):r2(c.v)):v);if(p<1)c.r=requestAnimationFrame(st)};c.r=requestAnimationFrame(st)}
// "+$300" that floats off the thing you touched
function float(e,t,c){if(RM)return;const r=(e?.getBoundingClientRect?.()||{left:innerWidth/2,top:innerHeight/2,width:0}),w=document.createElement('b');w.className='wash';w.textContent=t;w.style.cssText=`left:${clamp(r.left+r.width/2-30,8,innerWidth-120)}px;top:${Math.max(60,r.top)}px;--c:${c||'var(--rose)'}`;document.body.append(w);w.animate([{opacity:0,transform:'translateY(8px) scale(.8)'},{opacity:1,transform:'translateY(-18px) scale(1.1)',offset:.3},{opacity:0,transform:'translateY(-70px)'}],{duration:1300,easing:'ease-out'}).onfinish=()=>w.remove()}
function coins(from,to,n=9,done){if(RM||!from||!to){done?.();return}const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();let left=n;for(let i=0;i<n;i++){const c=document.createElement('i');c.className='coin';c.style.left=a.left+a.width/2-13+'px';c.style.top=a.top+a.height/2-13+'px';document.body.append(c);const x=b.left+b.width/2-a.left-a.width/2,y=b.top+b.height/2-a.top-a.height/2,s=(Math.random()-.5)*150;c.animate([{transform:'none'},{transform:`translate(${s}px,${-70-Math.random()*70}px) rotateY(280deg)`,offset:.35},{transform:`translate(${x}px,${y}px) rotateY(720deg) scale(.6)`,opacity:1}],{duration:800+i*55,easing:'cubic-bezier(.4,0,.4,1)',fill:'forwards'}).onfinish=()=>{c.remove();snd('coin',i);if(!--left)done?.()}}}
const I={home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',plan:'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',money:'M12 3v18M16.5 7.5C16 6 14.300 5.500 12 5.500c-2.500 0-4.500 1.200-4.500 3.200 0 4.300 9.300 2.300 9.300 6.600 0 2-2 3.200-4.800 3.200-2.600 0-4.500-1-5-2.800',me:'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z',dream:'M12 3l2.200 6.200L20 12l-5.800 2.800L12 21l-2.200-6.200L4 12l5.800-2.800z',plus:'M12 5v14M5 12h14',minus:'M5 12h14',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M6 6l12 12M18 6L6 18',edit:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',snd:'M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M18.800 6.500a8 8 0 0 1 0 11',mute:'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4',gear:'M4 7h10M18 7h2M4 17h2M10 17h10M14 4.500v5M6 14.500v5',play:'M8 5l11 7-11 7z',pause:'M8 5v14M16 5v14',redo:'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4',grip:'M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01',photo:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9v.01',type:'M5 7V5h14v2M12 5v14M9 19h6',mix:'M4 7h3l9 10h4M4 17h3l2.500-2.800M14 9.500L16 7h4M18 5l2 2-2 2M18 15l2 2-2 2',dl:'M12 4v11M7 11l5 5 5-5M5 20h14',die:'M5 5h14v14H5zM9 9v.01M15 15v.01M12 12v.01',trash:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',brush:'M20 4L10 14M10 14c-3 0-3 4-6 5 4 2 9 0 8-3.500z',flame:'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2.500 1.500 2.500C11 9 10 6 12 3z',link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',hand:'M8 12V6a1.500 1.500 0 0 1 3 0v5-7a1.500 1.500 0 0 1 3 0v7-5a1.500 1.500 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4-2-7-7a1.500 1.500 0 0 1 2.500-1.500z'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const b=(a,t,o={})=>`<button type="button" class="b ${o.c||''}" data-a="${a}"${o.i!==undefined?` data-i="${esc(o.i)}"`:''}${o.n!==undefined?` data-n="${esc(o.n)}"`:''}${o.l?` aria-label="${esc(o.l)}"`:''} data-f="${a}${esc(o.i??'')}${esc(o.n??'')}"${o.x||''}>${o.g?ic(o.g):''}${t||''}</button>`;
const ring=(p,c)=>`<svg class="ring" viewBox="0 0 46 46" aria-hidden="true" style="--c:${c||'var(--rose)'}"><circle class="t" cx="23" cy="23" r="18"/><circle class="v" cx="23" cy="23" r="18" stroke-dasharray="113.1" stroke-dashoffset="${113.1*(1-clamp(p,0,1))}" ${p<=0?'opacity="0"':''}/></svg>`;
const bar=(a,t,c)=>`<div class="bar" role="img" aria-label="${t?Math.floor(clamp(a/t,0,1)*100):0}% there" style="--c:${c||'var(--rose)'}"><i style="width:${t?clamp(a/t,0,1)*100:0}%"></i></div>`;
const chk=(a,i,on,l,c)=>`<input type="checkbox" class="ck" data-a="${a}" data-i="${esc(i)}" data-f="${a}${esc(i)}"${on?' checked':''} aria-label="${esc(l)}"${c?` style="--c:${c}"`:''}>`;
// A form in a dialog. fields: [name,label,type,options]
let onSave,onCancel,okd;function ask(title,fields,v,ok,del,note){if(!ready)return toast('Your planner is still opening. Try again in a moment.');
 id('dt').textContent=title;id('dn').textContent=note||'';id('dn').hidden=!note;
 id('dfs').innerHTML=fields.map(([n,l,t='text',o,hint])=>`<label>${l}`+(t==='select'?`<select id="f-${n}">${o.map(([a,c])=>`<option value="${esc(a)}"${String(v[n])===String(a)?' selected':''}>${esc(c)}</option>`).join('')}</select>`:t==='area'?`<textarea id="f-${n}" rows="4" maxlength="4000">${esc(v[n]??'')}</textarea>`:`<input id="f-${n}" type="${t}" value="${esc(v[n]??'')}" ${t==='number'?'min="0" step="any" inputmode="decimal"':t==='text'?'maxlength="200"':''} ${o==='req'?'required':''} autocomplete="off">`)+(hint?`<small class="hint">${hint}</small>`:'')+`</label>`).join('');
 onCancel=null;okd=false;onSave=()=>{const r={};for(const[n,,t]of fields){const x=id('f-'+n).value;r[n]=t==='number'?num(x):x.trim()}ok(r)};
 id('ddel').hidden=!del;id('ddel').onclick=()=>{id('dlg').close();del()};id('dlg').showModal()}
const rm=(i,l='Removed')=>act(l,()=>put(i,null));
// Follow a pointer: start on down, get dx/dy while it moves.
function drag(e,move,end){const x=e.clientX,y=e.clientY,p=e.pointerId;let moved=false;const m=v=>{if(v.pointerId!==p)return;if(Math.hypot(v.clientX-x,v.clientY-y)>5)moved=true;move(v.clientX-x,v.clientY-y,v,moved)},u=v=>{if(v.pointerId!==p)return;removeEventListener('pointermove',m);removeEventListener('pointerup',u);removeEventListener('pointercancel',u);end?.(v,moved,v.type==='pointercancel')};addEventListener('pointermove',m);addEventListener('pointerup',u);addEventListener('pointercancel',u)}
// ---- sound: all made in the browser, off until switched on
let AC,sndOn=false;const actx=()=>{AC??=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC};
function tone(f,o={}){const c=actx(),t=c.currentTime+(o.w||0),g=c.createGain(),v=o.v??.12,d=o.d??.5;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0004,t+d);g.connect(c.destination);for(const[m,a]of o.h||[[1,1],[2.01,.3]]){const s=c.createOscillator(),k=c.createGain();s.frequency.setValueAtTime(f*m*(o.b||1),t);if(o.b)s.frequency.exponentialRampToValueAtTime(f*m,t+.09);k.gain.value=a;s.connect(k).connect(g);s.start(t);s.stop(t+d+.05)}}
const SCALE=[523.25,587.33,659.25,783.99,880,1046.5,1174.7,1318.5];
const chime=(i,w=0,v=.13)=>tone(SCALE[i%8],{w,v,d:1.5,h:[[1,1],[2.02,.42],[3.01,.18],[5.4,.07]]});
function snd(n,i=0){if(!sndOn)return;try{({tap:()=>tone(620,{v:.04,d:.07}),tick:()=>tone(1500,{v:.018,d:.03,h:[[1,1]]}),coin:()=>tone(1180+i*50,{v:.045,d:.28,h:[[1,1],[2.7,.4]]}),up:()=>[0,2,4].forEach((k,j)=>chime(k,j*.07,.08)),back:()=>tone(330,{v:.07,d:.25}),down:()=>[3,1].forEach((k,j)=>tone(SCALE[k]/2,{w:j*.1,v:.07,d:.3})),win:()=>[0,2,4,5].forEach((k,j)=>chime(k,j*.09,.09)),pop:()=>tone(260,{v:.12,d:.14,b:2.4}),sand:()=>{const c=actx(),l=.16,u=c.createBuffer(1,c.sampleRate*l,c.sampleRate),a=u.getChannelData(0);for(let k=0;k<a.length;k++)a[k]=(Math.random()*2-1)*(1-k/a.length);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=3200;g.gain.value=.05;s.buffer=u;s.connect(f).connect(g).connect(c.destination);s.start()}})[n]?.()}catch{}}
// ---- money maths
const inM=m=>of('entry',e=>e.date.startsWith(m)),tot=(l,d)=>r2(sum(l.filter(e=>e.dir===d),e=>e.amt));
const legacy=()=>r2(sum(of('stream'),s=>num(s.price)*num(s.sold))),earnedYear=()=>r2(legacy()+tot(of('entry',e=>e.date.startsWith('2027')),1));
const mTarget=m=>num(set()['mg'+m])||(set().goal?Math.round(num(set().goal)/12):0);
// A new source starts at 0% so it never disturbs a split already set; a removed one leaves its share to the largest.
const shares=()=>{const l=of('stream').slice(0,8);if(!l.length)return[];let s=l.map(x=>x.share);if(s.every(x=>x==null)){const k=Math.floor(100/l.length/5)*5;s=l.map((_,i)=>i?k:100-k*(l.length-1))}else{s=s.map(x=>num(x));const d=100-sum(s,x=>x);if(d){const j=s.indexOf(Math.max(...s));s[j]=Math.max(0,s[j]+d)}}return l.map((x,i)=>({...x,share:s[i]}))};
const potVal=p=>p.kind==='invest'?num(p.value):num(p.saved);
// Money moving into or out of a savings pot also lands on the Money page, so nothing is counted twice or lost.
function toPot(pid,amt,note){const p=items[pid];if(!p)return false;amt=r2(amt);if(-amt>potVal(p)+.001){toast('That’s more than is in there.');return false}
 up(pid,{saved:r2(Math.max(0,num(p.saved)+amt)),...(p.kind==='invest'?{value:r2(num(p.value)+amt)}:{})});make({k:'entry',dir:0,amt,date:today(),note:note||p.name,pot:pid});
 if(p.target&&potVal(items[pid])>=p.target&&potVal(p)<p.target)setTimeout(()=>{snd('win');toast(p.name+' is fully saved. Light a lantern for it?')},900);return true}
function moneyIn(amt,o={}){make({k:'entry',dir:1,amt:r2(amt),date:o.date||today(),note:o.note||'',stream:o.stream||''})}
// pace over a month: where you should be by today
function pace(m){const t=mTarget(m),got=tot(inM(m),1),n=dim(m),td=today(),d=td.slice(0,7)===m?+td.slice(8):td>m?n:0;return{t,got,n,d,exp:t*d/n,left:Math.max(0,r2(t-got)),gap:r2(got-t*d/n)}}
// ---- goals
const postsDone=()=>of('post',p=>+p.stage===3).length;
function goals(){const s=set(),l=[];if(num(s.folGoal))l.push({id:'fol',name:'Followers',now:num(s.fol),target:num(s.folGoal),start:num(s.folStart??s.fol),since:s.folSince||START,log:s.folLog||[],unit:''});
 for(const g of of('goal')){const now=g.auto==='posts'?postsDone():num(g.now);l.push({...g,now})}return l.map((g,i)=>({...g,c:COL[i%8]}))}
function heading(g){const L=[...(g.log||[])].sort((a,b)=>a.d<b.d?-1:1),t=today(),cut=add(t,-28);let a=L.filter(x=>x.d<=cut).pop()||L[0];if(!a||a.d>=t){if(g.auto==='posts'){const p=of('post',x=>+x.stage===3&&x.done>=cut).length;return p/28}return null}return Math.max(0,(g.now-a.v)/Math.max(1,days(a.d,t)))}
function logGoal(g,v){const e={d:today(),v};if(g.id==='fol'){const L=(set().folLog||[]).filter(x=>x.d!==e.d);if(!L.length)L.push({d:add(today(),-1),v:num(set().fol)});conf({fol:v,folLog:[...L.slice(-60),e],folStart:set().folStart??num(set().fol)})}else{const o=items[g.id],L=(o.log||[]).filter(x=>x.d!==e.d);if(!L.length)L.push({d:add(today(),-1),v:num(o.now)});up(g.id,{now:v,log:[...L.slice(-60),e]})}}
// ---- habits
const habits=()=>of('habit'),hit=(h,d)=>!!items['hit-'+h+'-'+d],mainHabit=()=>items[set().mainHabit]?.k==='habit'?set().mainHabit:habits()[0]?.id;
const strengths={};function strength(h){const f=of('hit',x=>x.h===h.id).map(x=>x.date).sort()[0];if(!f)return 0;let s=0;const S=new Set(of('hit',x=>x.h===h.id).map(x=>x.date)),t=today();for(let d=f;d<=t;d=add(d,1)){if(S.has(d))s+=(100-s)*.08;else if(d!==t)s*=.95}return Math.round(s)}
function streak(h,from=today()){if(!h)return 0;let d=from,n=0;if(!hit(h,d))d=add(d,-1);while(hit(h,d)){n++;d=add(d,-1)}return n}
function toggleHit(h,d,el){const i='hit-'+h+'-'+d,on=!items[i];put(i,on?{k:'hit',h,date:d,at:Date.now()}:null);const n=habits().findIndex(x=>x.id===h);if(on){if(sndOn)chime(n);const all=habits().every(x=>hit(x.id,d));if(all&&habits().length>1){snd('win');toast('Everything in one day. The pearl starfish is yours.')}}else snd('back');return on}
// The necklace sponsor. Paste the shop address between the quotes in `url` and the line becomes a link.
const SPONSOR={name:'Calyx Custom Jewelry',url:'https://www.etsy.com/shop/CalyxCustomJewelry?etsrc=sdt',insta:'https://www.instagram.com/calyxcustomjewelry'};
const sponsorLine=()=>`<div class="spon"><a href="${esc(SPONSOR.url)}" target="_blank" rel="noopener sponsored">Sponsored by ${esc(SPONSOR.name)}</a><a class="spl" href="${esc(SPONSOR.insta)}" target="_blank" rel="noopener sponsored" aria-label="Calyx on Instagram" title="Calyx on Instagram"><img src="calyx-logo.webp" width="74" height="24" alt=""></a></div>`;
const CHARMS={starfish:'Pearl starfish',seahorse:'Seahorse',fishbone:'Fishbone',pearlcross:'Pearl cross',turtle:'Turtle',blossom:'Pink blossom',cherries:'Cherries',snowberry:'Crystal strawberry',strawberry:'Red strawberry',crab:'Turquoise crab',sun:'Moonstone sun',butterfly:'Crystal butterfly',ladybug:'Ladybug',donut:'Pink donut',watermelon:'Watermelon','sea-heart':'Turquoise heart',monstera:'Monstera leaf','evil-eye':'Evil eye','polka-star':'Polka star',chili:'Red chili',lips:'Ruby lips'};
const charmOf=h=>Object.hasOwn(CHARMS,h.charm)?h.charm:Object.keys(CHARMS)[1+habits().findIndex(x=>x.id===h.id)%20]||'seahorse',cimg=(n,s=44)=>`<img src="charms/${n}.webp" width="${s}" height="${s}" alt="" draggable="false">`;
// ---- type it, and it files itself
const WD=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],MO=['january','february','march','april','may','june','july','august','september','october','november','december'];
function parse(s){let t=s.trim(),m;if(!t)return null;
 if(m=t.match(/^win[:\s]+(.+)/i))return{t:'win',text:m[1]};
 if(m=t.match(/^([+-])\s*[^\d\s]{0,3}\s*([\d,]+(?:\.\d+)?)\s*(.*)$/))return num(m[2])?{t:m[1]==='+'?'in':'out',amt:num(m[2]),note:m[3]}:null;
 let date=today(),start=null,len=30,dated=false;const h24=(h,p)=>+h%12+(/p/i.test(p)?12:0);
 const cut=r=>{const k=t.match(r);if(k)t=(t.slice(0,k.index)+' '+t.slice(k.index+k[0].length)).replace(/\s+/g,' ').trim();return k};
 if(m=cut(/\b(?:from\s+|at\s+)?(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/i)){const e=h24(m[4],m[6])*60+(+m[5]||0);start=h24(m[1],m[3]||m[6])*60+(+m[2]||0);if(start>=e)start=h24(m[1],'am')*60+(+m[2]||0);len=Math.max(15,e-start)}
 else if(m=cut(/\b(?:at\s+)?(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/i))start=h24(m[1],m[3])*60+(+m[2]||0);else if(m=cut(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/))start=+m[1]*60+ +m[2];
 const M='(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)',N='(\\d{1,2})(?:st|nd|rd|th)?',md=(a,d)=>{const y=new Date().getFullYear(),k=MO.findIndex(x=>x.startsWith(a.toLowerCase().slice(0,3)));if(+d<1||+d>31)return;let x=iso(new Date(y,k,+d));if(x<today())x=iso(new Date(y+1,k,+d));date=x;dated=true},wd=w=>{date=add(date,((WD.findIndex(x=>x.startsWith(w.toLowerCase().slice(0,3)))-new Date().getDay()+7)%7)||7);dated=true};
 if(cut(/\btomorrow\b/i)){date=add(date,1);dated=true}else if(cut(/\b(?:today|tonight)\b/i))dated=true;
 else if(m=cut(new RegExp(`\\b(?:on\\s+)?${M}\\s+${N}\\b(?!\\s+[a-z])`,'i')))md(m[1],m[2]);else if(m=cut(new RegExp(`\\b(?:on\\s+)?${N}\\s+${M}\\b`,'i')))md(m[2],m[1]);
 else if(m=cut(new RegExp(`\\b(?:on\\s+|next\\s+|this\\s+)?(${WD.join('|')})\\b`,'i')))wd(m[1]);
 // short names (sun, sat, wed) only count at the end, or after on / next / this, so "sun cream" stays sun cream
 else if((m=cut(/\b(?:on|next|this)\s+(sun|mon|tues?|wed|thu(?:rs)?|fri|sat)\b/i))||(m=cut(/\s(sun|mon|tues?|wed|thu(?:rs)?|fri|sat)$/i)))wd(m[1]);
 return{t:dated||start!=null?'todo':'dump',text:t||s.trim(),date,start,len}}
const readBack=p=>!p?'':p.t==='win'?'Lights a lantern: '+p.text:p.t==='in'?money(p.amt)+' in'+(p.note?', '+p.note:''):p.t==='out'?money(p.amt)+' out'+(p.note?', '+p.note:''):p.t==='todo'?`${p.text}: ${fmt(p.date,{weekday:'long',month:'short',day:'numeric'})}${p.start!=null?' at '+clock(p.start):''}`:'Goes to your brain dump';
// On small screens the number you're changing may be off screen, so show it by your thumb.
let lvT;function live(t,el){const e=id('live');if(!e)return;const r=el?.getBoundingClientRect();if(r&&r.top>60&&r.bottom<innerHeight-90){e.classList.remove('on');return}e.textContent=t;e.classList.add('on');clearTimeout(lvT);lvT=setTimeout(()=>e.classList.remove('on'),1800)}
