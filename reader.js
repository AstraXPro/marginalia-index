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
const dialog=$('dialog');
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
