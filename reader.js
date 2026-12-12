(()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const read=key=>{try{return localStorage.getItem('marginalia:'+key)==='1'}catch{return false}};
const form=$('#index'),buttons=$$('[data-state]'), rows=$$('.entry');
function filter(){
 if(!form)return;
 const {query,shelf,date,mark}=form.elements;
 const terms=query.value.trim().toLowerCase().split(/\s+/);
 let count=0;
 for(const row of rows){
  const x=row.dataset,m=mark.value;
  const state=key=>row.querySelector('[data-state$="-'+key+'"]').getAttribute('aria-pressed')==='true';
  row.hidden=!(terms.every(t=>x.search.includes(t))&&(!shelf.value||x.shelf===shelf.value)&&
    (!date.value||x.date===date.value)&&(!m||(m==='未读'?!state('已读'):state(m))));
  if(!row.hidden)count++;
 }
 $('#matches').textContent=count?count+' 条记录':'没有符合条件的记录。试试重置筛选。';
}
function restore(){
 for(const b of buttons)b.setAttribute('aria-pressed',read(b.dataset.state));
 filter();
}
for(const b of buttons)b.onclick=()=>{
 const on=b.getAttribute('aria-pressed')!=='true';
 b.setAttribute('aria-pressed',on);
 try{localStorage.setItem('marginalia:'+b.dataset.state,on?'1':'0')}
 catch{b.title='当前浏览器无法保存，下次打开时将重置'}
 filter();
};
restore();
addEventListener('pageshow',restore);
addEventListener('storage',restore);
if(form){
 form.addEventListener('input',filter);
 form.onreset=()=>requestAnimationFrame(filter);
 form.onsubmit=ev=>{ev.preventDefault();filter()};
}
const progress=$('progress');
if(progress){
 const update=()=>{progress.value=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)};
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();
}

// Multi-image carousels inside essays
for(const car of $$('[data-carousel]')){
 const slides=[...car.querySelectorAll('.slide')];
 const thumbs=[...car.querySelectorAll('.c-thumb')];
 const count=car.querySelector('.c-count');
 let cur=0;
 const go=n=>{
  cur=(n+slides.length)%slides.length;
  slides.forEach((s,i)=>s.hidden=i!==cur);
  thumbs.forEach((t,i)=>t.setAttribute('aria-pressed',i===cur));
  if(count)count.textContent=(cur+1)+' / '+slides.length;
 };
 car.querySelector('.c-prev').onclick=()=>go(cur-1);
 car.querySelector('.c-next').onclick=()=>go(cur+1);
 thumbs.forEach(t=>t.onclick=()=>go(Number(t.dataset.go)));
}

// In-page full-viewport zoomable lightbox for article plates & carousel slides
const zbox=$('#zoombox');
if(zbox){
 const triggers=$$('.img-zoom');
 const zImg=$('#z-img'),zStage=$('#z-stage'),zPct=$('#z-pct');
 const zTitle=$('#z-title'),zCredit=$('#z-credit'),zCap=$('#z-cap'),zCab=$('#z-cab');
 const zPrev=$('#z-prev'),zNext=$('#z-next'),zFs=$('#z-fs');
 let idx=0,scale=1,baseW=0,dragged=false,isDown=false,startX=0,startY=0,scrollL=0,scrollT=0;
 function applyScale(s,focusX,focusY){
  const prevScale=scale;
  scale=Math.max(0.5,Math.min(3.5,Math.round(s*100)/100));
  zPct.textContent=Math.round(scale*100)+'%';
  if(scale>1.01){
   const w=baseW||zImg.clientWidth||zImg.naturalWidth||900;
   zStage.classList.add('zoomed');
   zImg.style.width=Math.round(w*scale)+'px';
   if(typeof focusX==='number'&&typeof focusY==='number'){
    const ratio=scale/prevScale;
    const rect=zStage.getBoundingClientRect();
    const cx=focusX-rect.left+zStage.scrollLeft;
    const cy=focusY-rect.top+zStage.scrollTop;
    zStage.scrollLeft=Math.max(0,cx*ratio-(focusX-rect.left));
    zStage.scrollTop=Math.max(0,cy*ratio-(focusY-rect.top));
   }
  }else if(scale<0.99){
   const w=baseW||zImg.clientWidth||900;
   zStage.classList.remove('zoomed');
   zImg.style.width=Math.round(w*scale)+'px';
  }else{
   zStage.classList.remove('zoomed');
   zImg.style.width='';
   zStage.scrollTop=0;zStage.scrollLeft=0;
  }
 }
 function openAt(i){
  idx=(i+triggers.length)%triggers.length;
  const b=triggers[idx];
  const d=b.dataset;
  scale=1;baseW=0;
  zStage.classList.remove('zoomed','dragging');
  zImg.style.width='';
  zPct.textContent='100%';
  zImg.onload=()=>{baseW=zImg.clientWidth||zImg.naturalWidth};
  zImg.src=d.full;
  zImg.alt=d.title||'';
  zTitle.textContent=d.title||'';
  zCredit.textContent=d.credit||'';
  zCap.textContent=d.caption||'';
  if(d.cabinet){zCab.href=d.cabinet;zCab.hidden=false}else{zCab.hidden=true}
  zPrev.hidden=zNext.hidden=triggers.length<2;
  if(!zbox.open)zbox.showModal();
  zStage.scrollTop=0;zStage.scrollLeft=0;
 }
 triggers.forEach((b,i)=>b.onclick=()=>openAt(i));
 $('#z-in').onclick=()=>applyScale(scale+0.35);
 $('#z-out').onclick=()=>applyScale(scale-0.35);
 $('#z-reset').onclick=()=>applyScale(1);
 zPrev.onclick=()=>openAt(idx-1);
 zNext.onclick=()=>openAt(idx+1);
 $('#z-close').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});zbox.close()};
 if(zFs){
  zFs.onclick=()=>{
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
   else if(zbox.requestFullscreen)zbox.requestFullscreen().catch(()=>{});
  };
  document.addEventListener('fullscreenchange',()=>{
   zFs.textContent=document.fullscreenElement?'退出全屏':'全屏';
  });
 }
 // Drag-to-pan when zoomed; short click toggles 100% <-> 200% centered on click point
 zStage.addEventListener('mousedown',ev=>{
  if(ev.button!==0||scale<=1.01)return;
  isDown=true;dragged=false;
  startX=ev.clientX;startY=ev.clientY;
  scrollL=zStage.scrollLeft;scrollT=zStage.scrollTop;
  zStage.classList.add('dragging');
 });
 addEventListener('mousemove',ev=>{
  if(!isDown)return;
  const dx=ev.clientX-startX,dy=ev.clientY-startY;
  if(Math.abs(dx)>4||Math.abs(dy)>4)dragged=true;
  if(dragged){zStage.scrollLeft=scrollL-dx;zStage.scrollTop=scrollT-dy}
 });
 addEventListener('mouseup',()=>{
  if(!isDown)return;
  isDown=false;zStage.classList.remove('dragging');
 });
 zImg.onclick=ev=>{
  if(dragged){dragged=false;return}
  if(scale>1.05)applyScale(1);
  else applyScale(2,ev.clientX,ev.clientY);
 };
 // Only Ctrl+wheel zooms; normal mousewheel/trackpad scrolls & pans the enlarged image naturally!
 zStage.addEventListener('wheel',ev=>{
  if(!ev.ctrlKey)return;
  ev.preventDefault();
  applyScale(scale+(ev.deltaY<0?0.25:-0.25),ev.clientX,ev.clientY);
 },{passive:false});
 zbox.onclose=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 zbox.onkeydown=ev=>{
  if(ev.key==='+'||ev.key==='='){ev.preventDefault();applyScale(scale+0.35)}
  if(ev.key==='-'){ev.preventDefault();applyScale(scale-0.35)}
  if(ev.key==='0'){ev.preventDefault();applyScale(1)}
  if(ev.key==='ArrowRight'&&triggers.length>1){ev.preventDefault();openAt(idx+1)}
  if(ev.key==='ArrowLeft'&&triggers.length>1){ev.preventDefault();openAt(idx-1)}
 };
}

// Cabinet (Wunderkammer) gallery dialog
const dialog=$('dialog:not(#zoombox)');
if(!dialog)return;
const tiles=$$('.tile'),viewer=$('#viewer'),kinds=$$('[data-kind]');
let active,prior;
const visible=()=>tiles.filter(t=>!t.hidden);
function group(btn){
 for(const b of kinds)b.setAttribute('aria-pressed',b===btn);
 for(const t of tiles)t.hidden=!!btn.dataset.kind&&btn.dataset.kind!==t.dataset.type;
}
for(const b of kinds)b.onclick=()=>group(b);
function show(t){
 if(!t)return;
 if(t.hidden)group(kinds[0]);
 active=t;
 const image=t.querySelector('img').cloneNode(), a=t.querySelector('.open');
 image.loading='eager';image.src=a.href;
 const full=document.createElement('a');full.href=a.href;full.target='_blank';full.rel='noopener';full.append(image);
 const meta=t.querySelector('.label').cloneNode(true), h=document.createElement('h2');
 h.textContent=a.textContent;
 meta.prepend(h);
 viewer.replaceChildren(full,meta);
 if(!dialog.open){prior=document.activeElement;dialog.showModal()}
 dialog.scrollTop=0;
 try{history.replaceState(null,'','#'+t.id)}catch{}
}
function turn(by){
 const xs=visible(),i=xs.indexOf(active);
 show(xs[(i+by+xs.length)%xs.length]);
}
function random(){
 const xs=visible().filter(t=>t!==active);
 show(xs[Math.floor(Math.random()*xs.length)]||active);
}
function follow(){
 if(location.hash==='#random'){random();return}
 const tile=tiles.find(t=>'#'+t.id===location.hash);
 if(tile)show(tile);
 else if(dialog.open)dialog.close();
}
for(const t of tiles)t.querySelector('.open').onclick=ev=>{
 if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
 ev.preventDefault();show(t);
};
$('#prev').onclick=()=>turn(-1);$('#next').onclick=()=>turn(1);
$('#random').onclick=$('#shuffle').onclick=random;
$('#close').onclick=()=>dialog.close();
dialog.onclick=ev=>{if(ev.target===dialog)dialog.close()};
dialog.onkeydown=ev=>{
 if(ev.key==='ArrowRight')turn(1);
 if(ev.key==='ArrowLeft')turn(-1);
};
dialog.onclose=()=>{
 viewer.replaceChildren();
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 if(prior===document.body&&active)active.querySelector('.open').focus();
};
addEventListener('hashchange',follow);follow();
})();
