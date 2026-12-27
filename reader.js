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

// Editorial Catalogue CMS (unified curated long-form topic bank)
(()=>{
'use strict';
const q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>[...r.querySelectorAll(s)];
const board=q('#cms-board');
if(!board)return;
const cards=qa('.cms-card',board);
const tabs=qa('.cms-tab');
const seriesSel=q('#cms-series');
const qIn=q('#cms-q'),volSel=q('#cms-vol'),stSel=q('#cms-status'),stats=q('#cms-stats');
let view='all';
const volumeGroups=qa('optgroup',volSel).map(group=>group.cloneNode(true));
const publishedCard=c=>c.dataset.published==='1';

function updateVolumes(){
 const selection=volSel.value;
 const series=seriesSel?.value;
 volSel.replaceChildren(new Option('全部分辑',''),...volumeGroups
  .filter(group=>!series||group.dataset.series===series)
  .map(group=>group.cloneNode(true)));
 volSel.value=qa('option',volSel).some(option=>option.value===selection)?selection:'';
}

const getFlag=(id,k)=>{try{return localStorage.getItem('marginalia:cms:'+id+':'+k)==='1'}catch{return false}};
const setFlag=(id,k,v)=>{try{if(v)localStorage.setItem('marginalia:cms:'+id+':'+k,'1');else localStorage.removeItem('marginalia:cms:'+id+':'+k)}catch{}};
const isDoneCard=c=>c.dataset.published==='1'||getFlag(c.dataset.id,'done');

function syncCard(c){
 const id=c.dataset.id;
 const star=getFlag(id,'star'),done=isDoneCard(c),pub=c.dataset.published==='1';
 c.classList.toggle('is-star',star);
 c.classList.toggle('is-done',done);
 const bs=q('[data-act="star"]',c),bd=q('[data-act="done"]',c);
 if(bs){bs.setAttribute('aria-pressed',star?'true':'false');bs.textContent=star?'★ 已标优先':'☆ 优先'}
 if(bd&&!pub){bd.setAttribute('aria-pressed',done?'true':'false');bd.textContent=done?'✓ 已标为已写':'○ 标为已写'}
}

function render(){
 const words=(qIn?.value||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
 const series=seriesSel?.value||'';
 const vol=volSel?.value||'';
 const st=stSel?.value||'';
 let shown=0,stars=0,written=0,published=0;
 for(const c of cards){
  const id=c.dataset.id;
  const star=getFlag(id,'star'),done=isDoneCard(c),pick=c.dataset.pick==='1';
  if(star)stars++;
  const pub=publishedCard(c);
  if(pub)published++;
  if(!pub&&done)written++;
  const okView=(view==='all'||(view==='pick'&&pick)||(view==='todo'&&!done)||(view==='done'&&pub));
  const okVol=(!vol||c.dataset.vol===vol);
  const okSeries=!series||c.dataset.series===series;
  const okQ=words.every(word=>c.dataset.search.includes(word));
  const okSt=(!st||(st==='star'&&star)||(st==='done'&&pub)||(st==='written'&&done&&!pub)||(st==='todo'&&!done)||(st==='pick'&&pick));
  const ok=okView&&okSeries&&okVol&&okQ&&okSt;
  c.hidden=!ok;
  if(ok)shown++;
 }
 if(stats)stats.textContent=`当前显示 ${shown} / ${cards.length} 题　·　已标优先 ${stars}　·　个人已写 ${written}　·　已刊归档 ${published}　（个人标记保存在当前浏览器）`;
}

cards.forEach(c=>{
 syncCard(c);
 const bs=q('[data-act="star"]',c),bd=q('[data-act="done"]',c),cp=q('[data-act="copy"]',c);
 if(bs)bs.onclick=()=>{
  const id=c.dataset.id;setFlag(id,'star',!getFlag(id,'star'));syncCard(c);render();
 };
 if(bd)bd.onclick=()=>{
  const id=c.dataset.id;setFlag(id,'done',!getFlag(id,'done'));syncCard(c);render();
 };
 if(cp)cp.onclick=()=>{
  const id=c.dataset.id,title=c.dataset.title;
  const refs=qa(".cms-refs a",c).map(a=>a.textContent.replace(/ ↗$/,"")+" "+a.href).join("\n");
  const brief=q(".cms-summary",c)?.textContent||"";
  const prompt=c.dataset.series==="erudite"
   ? `请为《观风录》写一篇一万字级的博雅随笔，选题 ${id}《${title}》。从实物、图像或文献开篇，保留好奇、幽默和旁逸斜出的空间。核对拟题中的人物、年代和引语，区分史实与传说，注明资料与图像授权。\n\n${brief}\n\n${refs}`
   : `请按《观风录 · The Marginalia》一万字级深度专栏与公版博物馆配图标准，依据选题总目 ${id}《${title}》核验原始档案与反例后撰稿并上线。`;
  if(navigator.clipboard?.writeText){
   navigator.clipboard.writeText(prompt).then(()=>{
    const old=cp.textContent;cp.textContent='已复制约稿词 ✓';setTimeout(()=>cp.textContent=old,1500);
   }).catch(()=>{window.prompt('复制约稿词：',prompt)});
  }else{window.prompt('复制约稿词：',prompt)}
 };
});

tabs.forEach(t=>t.onclick=()=>{
 view=t.dataset.view||'all';
 tabs.forEach(x=>x.setAttribute('aria-pressed',x===t?'true':'false'));
 render();
});
[qIn,volSel,stSel].forEach(el=>{if(el)el.oninput=el.onchange=render});
if(seriesSel)seriesSel.onchange=()=>{updateVolumes();render()};

function resetFilters(){
 view='all';tabs.forEach(x=>x.setAttribute('aria-pressed',x.dataset.view==='all'?'true':'false'));
 if(qIn)qIn.value='';if(volSel)volSel.value='';if(stSel)stSel.value='';
 if(seriesSel){seriesSel.value='';updateVolumes()}
 render();
}
const rst=q('#cms-reset');
if(rst)rst.onclick=resetFilters;

function selectLinkedCard(){
 const id=location.hash.slice(1).toUpperCase();
 if(!/^[CE]\d{3}$/.test(id))return;
 const card=document.getElementById(id);
 if(!card)return;
 if(card.hidden)resetFilters();
 requestAnimationFrame(()=>card.scrollIntoView({block:'start'}));
}
window.addEventListener('hashchange',selectLinkedCard);

const rnd=q('#cms-random');
if(rnd)rnd.onclick=()=>{
 const pool=cards.filter(c=>!c.hidden&&!isDoneCard(c));
 const list=pool.length?pool:cards.filter(c=>!c.hidden);
 if(!list.length)return;
 const pick=list[Math.floor(Math.random()*list.length)];
 cards.forEach(c=>c.classList.remove('is-flash'));
 pick.classList.add('is-flash');
 pick.scrollIntoView({behavior:'smooth',block:'center'});
 setTimeout(()=>pick.classList.remove('is-flash'),3500);
};

const expBtn=q('#cms-export');
if(expBtn)expBtn.onclick=()=>{
 const data={};
 cards.forEach(c=>{
  const id=c.dataset.id,s=getFlag(id,'star'),d=getFlag(id,'done');
  if(s||d)data[id]={star:s,done:d};
 });
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='marginalia-catalogue-progress.json';a.click();URL.revokeObjectURL(a.href);
};

const impIn=q('#cms-import');
if(impIn)impIn.onchange=ev=>{
 const f=ev.target.files?.[0];if(!f)return;
 f.text().then(txt=>{
  const data=JSON.parse(txt);
  Object.entries(data).forEach(([id,v])=>{
   setFlag(id,'star',!!v.star);setFlag(id,'done',!!v.done);
  });
  cards.forEach(syncCard);render();
 }).catch(()=>alert('JSON 格式无法解析'));
 impIn.value='';
};

render();
selectLinkedCard();
})();


/* Ultra-Capitalism Volume Filter (self-contained) */
(()=>{
 const root=document.getElementById('ultra-capitalism');
 if(!root)return;
 const tabs=[...root.querySelectorAll('.uc-tab')];
 const vols=[...root.querySelectorAll('.uc-vol')];
 tabs.forEach(btn=>{
  btn.onclick=()=>{
   const target=btn.dataset.ucFilter;
   tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
   vols.forEach(v=>{
    v.classList.toggle('is-hidden',target!=='all'&&v.dataset.ucVol!==target);
   });
  };
 });
})();
