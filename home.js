'use strict';
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
const url = document.querySelector('link[rel="canonical"]').href;
const angles = [
  ['ocean','轨道巡航','hero','洄光号在蓝色行星上空航行，八座圆舱围绕一座玻璃穹顶'],
  ['rear','舰尾视角','rear','从对接港上方望向舰艏，舰尾两台主推进器亮起'],
  ['ventral','舰腹视角','ventral','从下方观察舰腹与中央龙骨']
];
let angle=0;
function rotate(step){
  angle=(angle+step+3)%3;
  const [asset,title,view,description]=angles[angle], craft=$('craft'), v=angle;
  const src='media/ship-'+asset;
  const im=new Image();
  im.alt=description; im.draggable=false; im.src=src+(matchMedia('(max-width:720px)').matches?'-s':'')+'.webp';
  im.onerror=()=>{ if(v===angle)craft.classList.remove('changing') };
  im.onload=()=>{
    if(v!==angle)return;
    im.onload=null;
    const pic=document.createElement('picture'),source=document.createElement('source');
    source.media='(max-width: 720px)';source.srcset=src+'-s.webp';
    pic.append(source,im); im.src=src+'.webp';
    craft.replaceChildren(pic);
    craft.setAttribute('aria-label','从'+title+'进入三维探索');
    $('angle-label').textContent=title;
    document.querySelector('.meter').dataset.at=String(v);
    craft.href=$('board').href='explore.html'+(view==='hero'?'':'#'+view);
    craft.classList.remove('changing');
  };
  craft.classList.add('changing');
}
$('angle-prev').onclick=()=>rotate(-1);
$('angle-next').onclick=()=>rotate(1);
const vid=$('film'),cover=$('cover'),quality=$('quality'),cuts=all('.jump');
cover.hidden=false;
quality.value=matchMedia('(max-width:780px)').matches?'compact':'tour';
let pending=null;
function mark(){
  const time=pending??vid.currentTime;
  let current=cuts[0];
  for(const b of cuts)if(time+0.005>=Number(b.dataset.time))current=b;
  for(const b of cuts)b.setAttribute('aria-current',String(current===b));
  $('shot').textContent=current.dataset.title;
  $('stamp').textContent='00:'+String(Math.floor(time)).padStart(2,'0');
}
function jump(t,play=true){
  if(t!=null)pending=t;
  $('retry').hidden=true;
  cover.hidden=true;
  if(vid.readyState>=1 && pending!==null){
    vid.currentTime=pending;
    pending=null;
  }
  if(play)vid.play().catch(e=>{
    if(e.name==='NotAllowedError')cover.hidden=false;
    else if(e.name!=='AbortError')$('retry').hidden=false;
  });
  mark();
}
vid.addEventListener('loadedmetadata',()=>{
  quality.value=vid.currentSrc.endsWith('compact.mp4')?'compact':'tour';
  if(pending!==null){vid.currentTime=pending;pending=null}
  mark();
});
vid.addEventListener('error',()=>{$('retry').hidden=false;cover.hidden=true});
vid.addEventListener('play',()=>{cover.hidden=true;$('retry').hidden=true});
for(const name of ['timeupdate','seeked','ended'])vid.addEventListener(name,mark);
function viewFilm(){
  const area=document.querySelector('.cinema').getBoundingClientRect();
  if(area.top < -1 || area.bottom>innerHeight+3)document.querySelector('.cinema').scrollIntoView({block:'center'});
}
$('watch').onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  if(location.hash!=='#tour')history.pushState(null,'','#tour');
  if(innerHeight>document.querySelector('.cinema').clientHeight+235)$('tour').scrollIntoView();
  else viewFilm();
  jump(0);
};
cover.onclick=()=>jump(null);
for(const b of cuts)b.onclick=()=>{jump(Number(b.dataset.time));viewFilm()};
quality.onchange=()=>{
  const time=pending??vid.currentTime,playing=!vid.paused;
  const initial=!cover.hidden;
  vid.src='media/'+quality.value+'.mp4';
  vid.preload=initial?'none':'metadata';
  vid.load();
  if(!initial)jump(time,playing);
};
mark();

const photoList=all('.photo'),box=$('lightbox'),image=$('photo'),share=$('share-dialog');
let shown=[],selected=0;
function filter(group){
  for(const b of all('.filters button'))b.setAttribute('aria-pressed',String(group===b.dataset.set));
  $('pictures').dataset.at=group;
  shown=photoList.filter(item=>{
    const yes=group===item.dataset.group;
    item.hidden=!yes;item.classList.toggle('seen',yes);
    return yes;
  });
  $('photo-count').textContent=shown.length+' 幅图';
}
for(const b of all('.filters button'))b.onclick=()=>filter(b.dataset.set);
filter('rooms');
function inspect(i){
  selected=(i+shown.length)%shown.length;
  const hit=shown[selected],data=hit.dataset;
  $('img-index').textContent=[selected+1,shown.length].map(n=>String(n).padStart(2,'0')).join('  /  ');
  $('img-name').textContent=data.name;
  $('img-note').textContent=data.note;
  $('raw').href=hit.href;
  $('view-room').href='explore.html#'+data.view;
  $('image-message').textContent='正在打开高清图…';
  image.alt=data.name;
  image.style.opacity=0;
  image.onload=()=>{image.style.opacity=1;$('image-message').textContent=''};
  image.onerror=()=>{$('image-message').textContent='高清图加载失败，请点右上方打开原图。'};
  image.src=hit.href;
  if(!box.open)box.showModal();
}
for(const a of photoList)a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||!box.showModal)return;
  e.preventDefault();vid.pause();inspect(shown.indexOf(a));
};
$('next-photo').onclick=()=>inspect(selected+1);
$('back-photo').onclick=()=>inspect(selected-1);
box.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();inspect(selected+(e.key==='ArrowRight'?1:-1))}
});
let drag;
const large=document.querySelector('.large');
large.addEventListener('pointerdown',e=>{if(e.isPrimary)drag=[e.clientX,e.clientY];else drag=null});
large.addEventListener('pointercancel',()=>{drag=null});
large.addEventListener('pointerup',e=>{
  if(!drag||!e.isPrimary)return;
  const d=e.clientX-drag[0],m=e.clientY-drag[1];
  if(Math.abs(d)>52&&Math.abs(d)>2*Math.abs(m))inspect(selected+(d<0?1:-1));
  drag=null;
});
for(const button of all('.close'))button.onclick=()=>button.closest('dialog').close();
for(const b of all('.share-open'))b.onclick=()=>{
  vid.pause();
  if(!share.showModal){prompt('洄光号网址',url);return}
  $('copied').textContent='';
  $('native').hidden=typeof navigator.share!=='function';
  share.showModal();
};
share.addEventListener('click',e=>{
  if(e.target!==share)return;
  const r=share.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)share.close();
});
$('copy-link').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);$('copied').textContent='网址已复制'}
  catch{
    const range=document.createRange(),sel=window.getSelection();
    range.selectNodeContents(document.querySelector('.share-url'));
    sel.removeAllRanges();sel.addRange(range);
    let copied=false;
    try{copied=document.execCommand('copy')}catch{}
    $('copied').textContent=copied?'网址已复制':'请长按或手动复制上方网址';
  }
};
$('native').onclick=async()=>{
  try{await navigator.share({title:'洄光号 · 深空探索船',text:'登上洄光号，掀开舱顶，逛逛八座圆舱。',url})}
  catch(e){if(e.name!=='AbortError')$('copied').textContent='请改用复制网址或保存海报'}
};
window.addEventListener('pagehide',()=>vid.pause());
