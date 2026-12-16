'use strict';
const GLYPHS={
  cup:'<path d="M6 4h12l-1.4 16.2a1 1 0 0 1-1 .8H8.4a1 1 0 0 1-1-.8z"/><path d="M5 4h14M7 9h10"/>',
  bottle:'<path d="M10 2.5h4V6l2.2 3.2V20a1.5 1.5 0 0 1-1.5 1.5H9.3A1.5 1.5 0 0 1 7.8 20V9.2L10 6z"/><path d="M7.8 13h8.4"/>',
  box:'<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  roll:'<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v11c0 1.7 3.1 3 7 3s7-1.3 7-3v-11"/><ellipse cx="12" cy="6.5" rx="2" ry=".9"/>'
};

const $=(s,r=document)=>r.querySelector(s);
function h(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v);}for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)));}return e;}
function glyph(name){const w=h('span',{class:'glyph','aria-hidden':'true'});w.innerHTML='<svg viewBox="0 0 24 24">'+(GLYPHS[name]||GLYPHS.box)+'</svg>';return w;}
const fmtDay=new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric'});
const fmtTime=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const plural=u=>/(x|s|ch|sh)$/.test(u)?u+'es':u+'s';
const unitName=(n,u)=>n===1?u:plural(u);
const unitText=(n,u)=>n+' '+unitName(n,u);
const HUES=[212,160,24,285,340,48,190,100];
const hue=name=>{let x=0;for(const c of name)x=(x*31+c.charCodeAt(0))%997;return HUES[x%HUES.length];};

let S={products:[],staff:[],logs:[]},tab='log',toastTimer=null,loaded=false,loadFailed=false,online=false,lastSig='',token=null,polling=null;
const TK='spa-team-token';
const status=p=>p.left<=0?'out':(p.left<=p.par?'low':'ok');
const WORD={ok:'OK',low:'Reorder',out:'Out'};
const sortLogs=()=>S.logs.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));

/* ---------- Server calls ---------- */
function readToken(){try{return localStorage.getItem(TK);}catch(e){return null;}}
function saveToken(t){try{t?localStorage.setItem(TK,t):localStorage.removeItem(TK);}catch(e){}}
async function api(action,payload){
  const headers={'x-team-token':token||''};
  let r;
  if(action==='list')r=await fetch('/api/data',{headers,cache:'no-store'});
  else r=await fetch('/api/data',{method:'POST',headers:{...headers,'content-type':'application/json'},body:JSON.stringify({action,...payload})});
  if(r.status===401){token=null;saveToken(null);showGate();throw new Error('auth');}
  if(!r.ok)throw new Error('http '+r.status);
  return r.json();
}
async function loadAll(){
  try{
    const data=await api('list');
    online=true;loadFailed=false;
    const sig=JSON.stringify(data);
    if(!loaded||sig!==lastSig){lastSig=sig;S={products:data.products||[],staff:data.staff||[],logs:data.logs||[]};if(sheet)sheet.p=S.products.find(x=>x.id===sheet.p.id)||sheet.p;loaded=true;renderAll();}
    else renderBadge();
  }catch(e){
    if(e.message==='auth')return;
    online=false;if(!loaded)loadFailed=true;renderAll();
  }
}
async function safe(fn){try{await fn();}catch(e){if(e.message!=='auth')toast('Could not save. Check the connection and try again.');loadAll();}}

function toast(msg,undo){
  const t=$('#toast');clearTimeout(toastTimer);t.replaceChildren(h('span',null,msg));
  if(undo)t.append(h('button',{type:'button',onclick:()=>{t.hidden=true;undo();}},'Undo'));
  t.hidden=false;toastTimer=setTimeout(()=>{t.hidden=true;},undo?8000:4000);
}

/* ---------- PIN gate ---------- */
function showGate(){closeSheet();$('#gate').hidden=false;$('#pin').value='';$('#pin-err').textContent='';setTimeout(()=>$('#pin').focus(),50);stopPolling();}
$('#gate-form').addEventListener('submit',async e=>{
  e.preventDefault();const pin=$('#pin').value.trim(),err=$('#pin-err'),btn=$('#gate-form button');
  if(!pin){err.textContent='Type the PIN first.';return;}
  btn.disabled=true;err.textContent='';
  try{
    const r=await fetch('/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin})});
    if(r.status===401){err.textContent='That PIN did not work. Check it and try again.';return;}
    if(!r.ok){err.textContent='Could not check the PIN right now. Try again in a minute.';return;}
    token=(await r.json()).token;saveToken(token);$('#gate').hidden=true;startApp();
  }catch(x){err.textContent='No connection. Try again.';}
  finally{btn.disabled=false;}
});

/* ---------- Log it ---------- */
function viewLog(){
  const frag=document.createDocumentFragment();
  const out=S.products.filter(p=>status(p)==='out'),low=S.products.filter(p=>status(p)==='low');
  if(out.length||low.length){
    const parts=[];if(out.length)parts.push(out.length+' out');if(low.length)parts.push(low.length+' to reorder');
    frag.append(h('button',{type:'button',class:'banner'+(out.length?' out':''),onclick:()=>go('stock')},h('span',null,parts.join(' · ')),h('span',null,'See list')));
  }
  if(!S.products.length){frag.append(h('div',{class:'empty'},'No items yet. Open Setup to add the first one.'));return frag;}
  const grid=h('div',{class:'grid'});
  [...S.products].sort((a,b)=>a.name.localeCompare(b.name)).forEach(p=>{
    const st=status(p);
    grid.append(h('button',{type:'button',class:'tile '+st,onclick:()=>openSheet(p,'open'),'aria-label':'Log '+p.name},
      glyph(p.glyph),h('span',{class:'tname'},p.name),
      h('span',{class:'tleft'},h('b',null,unitText(p.left,p.unit)),' left',st!=='ok'&&h('span',{class:'pill '+st},WORD[st]))));
  });
  frag.append(grid);return frag;
}

/* ---------- Bottom sheet ---------- */
let sheet=null;
function openSheet(p,m){
  sheet={p,m,staff:null,n:m==='open'?Math.max(0,p.left-1):p.left};
  const el=$('#sheet');el.replaceChildren();
  const chips=h('div',{class:'chips',role:'group','aria-label':'Your name'});
  S.staff.forEach(s=>chips.append(h('button',{type:'button',class:'chip','aria-pressed':'false','data-name':s.name,onclick:()=>{sheet.staff=s.name;refreshSheet();}},
    h('span',{class:'av',style:'background:hsl('+hue(s.name)+' 55% 42%)'},s.name[0].toUpperCase()),s.name)));
  if(!S.staff.length)chips.append(h('span',{class:'meta'},'No names yet. Add them in Setup.'));
  const num=h('b',{id:'sheet-num','aria-live':'polite'}),unit=h('span',{id:'sheet-unit'});
  const bump=d=>()=>{sheet.n=Math.max(0,Math.min(999,sheet.n+d));refreshSheet();};
  el.append(
    h('h3',{id:'sheet-title'},m==='open'?p.name:'Restocked: '+p.name),
    h('div',{class:'meta'},m==='open'?'You opened a new one.':'New stock arrived.'),
    h('div',{class:'step'},'1. Who are you?'),chips,
    h('div',{class:'step'},m==='open'?'2. How many are left now?':'2. How many do we have now?'),
    h('div',{class:'stepper'},h('button',{type:'button','aria-label':'One less',onclick:bump(-1)},'\u2212'),h('div',{class:'num'},num,unit),h('button',{type:'button','aria-label':'One more',onclick:bump(1)},'+')),
    h('button',{type:'button',class:'done',id:'sheet-done',onclick:commit}),
    h('button',{type:'button',class:'cancel',onclick:closeSheet},'Cancel')
  );
  $('#scrim').hidden=false;document.body.classList.add('lock');refreshSheet();
  const first=$('.chip',el)||$('.done',el);first&&first.focus();
}
function refreshSheet(){
  if(!sheet)return;
  document.querySelectorAll('#sheet .chip').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.name===sheet.staff)));
  $('#sheet-num').textContent=sheet.n;$('#sheet-unit').textContent=unitName(sheet.n,sheet.p.unit)+' left';
  const d=$('#sheet-done');d.disabled=!sheet.staff;d.textContent=sheet.staff?'Done':'Pick your name first';
}
function closeSheet(){sheet=null;$('#scrim').hidden=true;document.body.classList.remove('lock');}
async function commit(){
  if(!sheet||!sheet.staff)return;
  const {p,m,staff,n}=sheet,prev=p.left;
  const log={id:uid('l'),productId:p.id,productName:p.name,staff,type:m==='open'?'open':'restock',left:n,unit:p.unit,at:new Date().toISOString()};
  p.left=n;S.logs.unshift(log);closeSheet();renderAll();
  const undo=async()=>{
    const q=S.products.find(x=>x.id===p.id);if(q)q.left=prev;S.logs=S.logs.filter(l=>l.id!==log.id);renderAll();
    safe(async()=>{await api('undoLog',{logId:log.id,productId:p.id,prev});loadAll();});
  };
  try{await api('log',{log:{id:log.id,productId:p.id,staff,type:log.type,left:n}});}
  catch(e){p.left=prev;S.logs=S.logs.filter(l=>l.id!==log.id);renderAll();if(e.message!=='auth')toast('Could not save. Check the connection and try again.');return;}
  const st=status(p);
  toast(m==='open'?p.name+': '+unitText(n,p.unit)+' left'+(st==='out'?'. Out! Tell a manager.':st==='low'?'. Added to the reorder list.':'.'):'Saved. '+unitText(n,p.unit)+' of '+p.name+' now.',undo);
}

/* ---------- Stock ---------- */
function cadence(p){
  const t=S.logs.filter(l=>l.productId===p.id&&l.type==='open').map(l=>Date.parse(l.at)).sort((a,b)=>a-b);
  if(t.length<2)return null;return (t[t.length-1]-t[0])/(t.length-1)/864e5;
}
const rank={out:0,low:1,ok:2};
function viewStock(){
  const frag=document.createDocumentFragment();
  const need=S.products.filter(p=>status(p)!=='ok').sort((a,b)=>rank[status(a)]-rank[status(b)]||a.name.localeCompare(b.name));
  if(need.length){
    const card=h('div',{class:'card'},h('div',{class:'row'},h('div',{class:'rname'},'Reorder list'),
      h('button',{type:'button',class:'btn primary small',onclick:()=>copyList(need)},'Copy list')));
    need.forEach(p=>card.append(h('div',{class:'row'},h('div',null,h('div',{style:'font-weight:700'},p.name),h('div',{class:'meta'},unitText(p.left,p.unit)+' left, reorder at '+p.par)),h('span',{class:'pill '+status(p)},WORD[status(p)]))));
    frag.append(card);
  }else if(S.products.length){frag.append(h('div',{class:'card'},h('b',null,'Everything is above its reorder level.')));}
  if(!S.products.length){frag.append(h('div',{class:'empty'},'No items yet. Open Setup to add the first one.'));return frag;}
  frag.append(h('h2',null,'All items'));
  const card=h('div',{class:'card'});
  [...S.products].sort((a,b)=>rank[status(a)]-rank[status(b)]||a.name.localeCompare(b.name)).forEach(p=>{
    const st=status(p),cap=Math.max(p.par*3,p.left,1),last=S.logs.find(l=>l.productId===p.id&&l.type==='open'),c=cadence(p);
    const bits=[];
    if(c!=null)bits.push(c<1.5?'Opened about daily':'Opened about every '+Math.round(c)+' days');
    if(last)bits.push('Last: '+last.staff+', '+fmtDay.format(new Date(last.at)));
    card.append(h('div',{class:'row'},
      h('div',null,h('div',{class:'rname'},p.name),h('div',{class:'meta'},bits.join(' · ')||'Not opened yet')),
      h('div',null,h('div',{class:'big'},p.left+' ',h('span',{class:'meta'},unitName(p.left,p.unit))),h('div',{style:'text-align:right;margin-top:4px'},h('span',{class:'pill '+st},WORD[st]))),
      h('div',{class:'bar '+st,'aria-hidden':'true'},h('i',{style:'width:'+Math.min(100,Math.round(p.left/cap*100))+'%'})),
      h('div',{class:'actions',style:'grid-column:1/-1'},h('button',{type:'button',class:'btn small',onclick:()=>openSheet(p,'restock')},'Restocked'))));
  });
  frag.append(card);return frag;
}
async function copyList(items){
  const d=fmtDay.format(new Date());
  const text='Reorder list ('+d+')\n'+items.map(p=>'- '+p.name+': '+unitText(p.left,p.unit)+' left (reorder at '+p.par+')').join('\n');
  try{await navigator.clipboard.writeText(text);toast('Reorder list copied.');}catch(e){toast('Could not copy. Read the list on screen instead.');}
}

/* ---------- History ---------- */
function viewHistory(){
  const frag=document.createDocumentFragment();
  if(!S.logs.length){frag.append(h('div',{class:'empty'},'Nothing logged yet.'));return frag;}
  let day='',card=null;
  S.logs.slice(0,120).forEach(l=>{
    const d=new Date(l.at),label=fmtDay.format(d);
    if(label!==day){day=label;frag.append(h('div',{class:'day'},label));card=h('div',{class:'card',style:'margin-top:0;padding-top:4px;padding-bottom:4px'});frag.append(card);}
    const p=S.products.find(x=>x.id===l.productId),name=l.productName||(p?p.name:'Item'),unit=l.unit||(p?p.unit:'');
    card.append(h('div',{class:'entry'},h('time',{datetime:l.at},fmtTime.format(d)),
      h('div',null,h('b',null,l.staff),l.type==='restock'?' restocked ':' opened ',name),
      h('span',{class:'after'},l.left==null?'':(l.type==='restock'?'now ':'')+unitText(l.left,unit)+(l.type==='restock'?'':' left'))));
  });
  return frag;
}

/* ---------- Setup ---------- */
function twoTap(label,fn){
  const b=h('button',{type:'button',class:'btn small'},label);let armed=null;
  b.addEventListener('click',()=>{
    if(armed){clearTimeout(armed);armed=null;fn();return;}
    b.textContent='Tap again to remove';b.classList.add('danger');
    armed=setTimeout(()=>{armed=null;b.textContent=label;b.classList.remove('danger');},3000);
  });
  return b;
}
function viewSetup(){
  const frag=document.createDocumentFragment();
  frag.append(h('h2',null,'Items and reorder levels'));
  const items=h('div',{class:'card'});
  if(!S.products.length)items.append(h('div',{class:'meta'},'No items yet.'));
  [...S.products].sort((a,b)=>a.name.localeCompare(b.name)).forEach(p=>{
    const val=h('span',null,p.par);
    const step=d=>()=>{p.par=Math.max(0,Math.min(99,p.par+d));val.textContent=p.par;safe(()=>api('setPar',{id:p.id,par:p.par}));};
    items.append(h('div',{class:'row'},
      h('div',null,h('div',{style:'font-weight:700'},p.name),h('div',{class:'meta'},'Reorder when '+plural(p.unit)+' left is at or below')),
      h('div',{class:'mini'},h('button',{type:'button','aria-label':'Lower reorder level for '+p.name,onclick:step(-1)},'\u2212'),val,h('button',{type:'button','aria-label':'Raise reorder level for '+p.name,onclick:step(1)},'+')),
      h('div',{style:'grid-column:1/-1'},twoTap('Remove item',()=>{S.products=S.products.filter(x=>x.id!==p.id);renderAll();safe(()=>api('removeProduct',{id:p.id}));}))));
  });
  frag.append(items);

  frag.append(h('h2',null,'Add an item'));
  const f=h('form',{class:'add',id:'add-form'},
    h('label',{class:'full'},'Name',h('input',{id:'add-name',maxlength:'40',placeholder:'Example: Face cream',autocomplete:'off'})),
    h('label',null,'One of them is a',h('select',{id:'add-unit'},['box','pack','bottle','roll','tub','jug'].map(u=>h('option',{value:u},u)))),
    h('label',null,'Icon',h('select',{id:'add-glyph'},[['box','Box'],['bottle','Bottle'],['cup','Cups'],['roll','Roll']].map(([v,t])=>h('option',{value:v},t)))),
    h('label',null,'How many now',h('input',{id:'add-count',type:'number',inputmode:'numeric',min:'0',max:'999',value:'1'})),
    h('label',null,'Reorder at',h('input',{id:'add-par',type:'number',inputmode:'numeric',min:'0',max:'99',value:'1'})),
    h('button',{type:'submit',class:'btn primary full'},'Add item'));
  f.addEventListener('submit',e=>{
    e.preventDefault();const name=$('#add-name').value.trim();
    if(!name){toast('Type a name for the item first.');$('#add-name').focus();return;}
    const p={id:uid('p'),name,unit:$('#add-unit').value,glyph:$('#add-glyph').value,left:Math.max(0,Math.min(999,parseInt($('#add-count').value)||0)),par:Math.max(0,Math.min(99,parseInt($('#add-par').value)||0))};
    S.products.push(p);renderAll();safe(()=>api('addProduct',{product:p}));toast(name+' added.');
  });
  frag.append(h('div',{class:'card'},f));

  frag.append(h('h2',null,'Names'));
  const names=h('div',{class:'card'});const list=h('div',{class:'names'});
  S.staff.forEach(s=>list.append(h('span',{class:'btn small',style:'cursor:default'},h('span',{class:'av',style:'width:28px;height:28px;font-size:14px;background:hsl('+hue(s.name)+' 55% 42%)'},s.name[0].toUpperCase()),s.name,
    twoTap('\u00d7',()=>{S.staff=S.staff.filter(x=>x.id!==s.id);renderAll();safe(()=>api('removeStaff',{id:s.id}));}))));
  names.append(list);
  const sf=h('form',{class:'actions',style:'margin-top:12px'},h('input',{id:'add-staff',maxlength:'24',placeholder:'New name','aria-label':'New name',style:'flex:1;min-width:140px',autocomplete:'off'}),h('button',{type:'submit',class:'btn primary'},'Add name'));
  sf.addEventListener('submit',e=>{e.preventDefault();const n=$('#add-staff').value.trim();if(!n)return;if(S.staff.some(x=>x.name.toLowerCase()===n.toLowerCase())){toast(n+' is already on the list.');return;}
    const s={id:uid('s'),name:n};S.staff.push(s);renderAll();safe(()=>api('addStaff',{staff:s}));});
  names.append(sf);frag.append(names);

  frag.append(h('button',{type:'button',class:'btn small signout',onclick:()=>{token=null;saveToken(null);showGate();}},'Sign out of this device'));
  return frag;
}

/* ---------- Shell ---------- */
const VIEWS={log:viewLog,stock:viewStock,history:viewHistory,setup:viewSetup};
const SUBS={log:'Tap the item you just opened.',stock:'What we have, and what to order.',history:'Everything that was logged, newest first.',setup:'Items, reorder levels and names.'};
function go(t){tab=t;renderAll();window.scrollTo(0,0);}
function renderBadge(){const m=$('#mode');m.textContent=online?'Live':'Offline, retrying';m.className='badge'+(online?'':' demo');}
function renderAll(){
  sortLogs();
  document.querySelectorAll('nav button').forEach(b=>b.getAttribute('data-tab')===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $('#sub').textContent=SUBS[tab];renderBadge();
  const a=document.activeElement,keep=a&&a.id&&$('#main').contains(a)?a.id:null,val=keep?a.value:null;
  let view;
  if(!loaded)view=h('div',{class:'empty'},loadFailed?h('span',null,'Could not reach the supply list. ',h('button',{type:'button',class:'btn small',onclick:loadAll},'Try again')):'Loading the supply list…');
  else view=VIEWS[tab]();
  $('#main').replaceChildren(view);
  if(keep){const n=document.getElementById(keep);if(n){if(val!=null&&n.tagName==='INPUT')n.value=val;n.focus();}}
}
document.querySelector('nav').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)go(b.dataset.tab);});
$('#scrim').addEventListener('click',e=>{if(e.target.id==='scrim')closeSheet();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet)closeSheet();});

/* ---------- Start ---------- */
function stopPolling(){clearInterval(polling);polling=null;}
function startApp(){
  renderAll();loadAll();stopPolling();
  polling=setInterval(()=>{if(!document.hidden&&!sheet&&token)loadAll();},20000);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token&&!sheet)loadAll();});
token=readToken();
if(token)startApp();else{renderAll();showGate();}
