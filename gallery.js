'use strict';
const $=id=>document.getElementById(id), detail=$('detail'), info=$('info');
const baseTitle=document.title;
let series='all',all=[], visible=[], current, category='全部', onlySaved=false;
let saved=new Set();
try {saved=new Set(JSON.parse(localStorage.getItem('xn.saved')||'[]'))}catch{}
function el(tag,cls,txt){
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(txt!==undefined) node.textContent=txt;
  return node;
}
function save(id){
  if(saved.has(id))saved.delete(id);else saved.add(id);
  try {localStorage.setItem('xn.saved',JSON.stringify([...saved]))} catch{}
  render();
}
function favoriteButton(btn,c){
  const chosen=saved.has(c.id);
  btn.setAttribute('aria-pressed',chosen);
  btn.setAttribute('aria-label',(chosen?'取消收藏':'收藏')+c.name);
}
const feature=document.querySelector('.feature');
let coverStart=0, picks=[];
function showcase(){
  if(!picks.length)return;
  const entries=Array.from({length:Math.min(picks.length,3)},(_,i)=>picks[(coverStart+i)%picks.length]);
  const c=entries[0];
  $('coverName').textContent=c.name;
  $('coverJob').textContent=c.role||c.category;
  $('coverLine').textContent=c.story||c.manuscript||c.face;
  $('pickLabel').textContent=c.manuscript?'馆主新作':'角色手记';
  $('read').href='#'+c.id;
  $('turn').hidden=picks.length<2;
  $('prints').replaceChildren(...entries.map((role,i)=>{
    const a=el('a','snapshot'),img=el('img');
    a.href='#'+role.id;if(role.manuscript)img.className='full';img.src=role.image;img.alt='';
    a.setAttribute('aria-label','查看'+role.name+'的手稿');
    a.append(img,el('span','',role.name));
    return a;
  }));
}
$('turn').onclick=()=>{
  coverStart=(coverStart+(picks.length<=3?1:3))%picks.length;

  showcase();
};
function writeSheet(c){
  const box=$('face');box.replaceChildren();
  if(c.manuscript||!c.face.includes('：'))box.textContent=c.manuscript||c.face;
  else for(const line of c.face.split('；')){
    const i=line.indexOf('：'),row=el('div','entry');
    if(i>0)row.append(el('b','',line.slice(0,i)),el('span','',line.slice(i+1)));
    else row.textContent=line;
    box.append(row);
  }
  box.scrollTop=0;
}
function card(c,index){
  const item=el('article'), btn=el('a','card'), box=el('span','picture'), img=el('img');
  item.dataset.tag=c.category;
  btn.href='#'+c.id;
  img.alt=c.name+'的 AI 肖像';if(c.manuscript)img.className='full';img.src=c.image;
  if(index>=8)img.loading='lazy';
  box.append(img);
  const caption=el('span','caption');
  caption.append(el('b','',c.name),el('small','',[c.gender,c.age?c.age+' 岁':''].filter(Boolean).join(' · ')));
  const sub=el('span','sub');
  sub.append(el('i','',c.category),el('span','',c.role));
  btn.append(box,caption,sub);
  const star=el('button','fav');
  star.id='save-'+c.id;
  star.append($('like').firstElementChild.cloneNode(true));
  favoriteButton(star,c);
  star.onclick=()=>{
    save(c.id);
    ($('save-'+c.id)||$('saved')).focus({preventScroll:true});
  };
  item.append(btn,star);return item;
}
function render(){
  const keys=$('query').value.trim().toLowerCase().split(/\s+/);
  visible=all.filter(c=>(series==='all'||(series==='works')===!!c.manuscript)&&(!onlySaved||saved.has(c.id))&&(category==='全部'||category===c.category)&&keys.every(k=>[c.name,c.category,c.role,c.story,c.gender,c.age,c.face,c.manuscript||''].join(' ').toLowerCase().includes(k)));
  $('count').textContent=visible.length;
  $('saved').setAttribute('aria-pressed',onlySaved);
  $('home').setAttribute('aria-pressed',!onlySaved);
  feature.hidden=onlySaved||!picks.length;
  $('random').disabled=!visible.length;
  document.querySelector('h1').textContent=onlySaved?'我的收藏':'角色图鉴';
  for(const x of $('categories').children)x.setAttribute('aria-pressed',x.textContent===category);
  document.querySelectorAll('[data-show]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.show===series));
  $('grid').replaceChildren(...visible.map(card));
  $('empty').hidden=!!visible.length;
  if(!visible.length){
    const back=el('button','','查看全部角色');
    back.onclick=()=>{category='全部';onlySaved=false;series='all';$('query').value='';render()};
    $('empty').replaceChildren(onlySaved&&!saved.size?'点按肖像上的爱心，把喜欢的角色留在这里。':'没有符合这些条件的角色，换个关键词试试。',back);
  }
}
function setRole(id,replace=false){
  const c=all.find(x=>x.id===id);
  if(!c){if(detail.open)detail.close();document.title=baseTitle;if(id){$('empty').hidden=false;$('empty').textContent='此角色尚未上线或已下架。'} return}
  if(replace)history.replaceState(null,'','#'+id);
  current=c;
  document.title=c.name+' · '+c.role+' | '+baseTitle;
  $('large').src=c.image;$('large').alt=c.name+'的 AI 肖像';
  $('meta').textContent=[c.manuscript?'馆主作品':'示例角色',c.category,c.gender,c.age?c.age+' 岁':''].filter(Boolean).join(' / ');
  for(const key of ['name','role','story','face'])$(key).textContent=c[key];
  $('textTitle').textContent=c.manuscript?'角色手稿':'面部提示词';
  $('sign').textContent=c.name;
  writeSheet(c);
  $('copyFace').lastChild.textContent=c.manuscript?'复制手稿':'复制提示词';
  $('large').classList.toggle('art',!!c.manuscript);
  favoriteButton($('like'),c);
  $('manual').hidden=true;$('feedback').textContent='';
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
  updatePager();
}
function pool(){return visible.includes(current)?visible:all}
function updatePager(){
  const items=pool();
  $('position').textContent=(items.indexOf(current)+1)+' / '+items.length;
  $('prev').disabled=$('next').disabled=items.length<2;
}
function step(d){const a=pool();setRole(a[(a.indexOf(current)+d+a.length)%a.length].id,true)}
function route(){setRole(location.hash.slice(1))}
detail.onclose=()=>{history.replaceState(null,'',location.pathname+location.search);document.title=baseTitle};
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.cross').onclick=()=>d.close();
  d.onclick=e=>{
    if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}
  };
});
$('about').onclick=()=>info.showModal();
$('saved').onclick=()=>{onlySaved=!onlySaved;series='all';category='全部';$('query').value='';render()};
$('home').onclick=()=>{onlySaved=false;category='全部';series='all';$('query').value='';render();window.scrollTo(0,0)};
$('query').oninput=render;
$('random').onclick=()=>{const a=visible.length>1?visible.filter(c=>c!==current):visible;if(a.length)location.hash=a[Math.floor(Math.random()*a.length)].id};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
detail.onkeydown=e=>{if(e.target===$('manual'))return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
$('like').onclick=()=>{save(current.id);favoriteButton($('like'),current);updatePager()};
async function copy(text,notice){
  $('manual').hidden=true;
  try{await navigator.clipboard.writeText(text);$('feedback').textContent=notice}
  catch{$('manual').hidden=false;$('manual').value=text;$('manual').select();$('feedback').textContent='请手动复制下面的内容'}
}
$('share').onclick=()=>copy(location.href,'角色链接已复制');
$('copyFace').onclick=()=>copy(current.manuscript||current.age+'岁'+current.gender+'性，真人正面肖像。'+current.face,current.manuscript?'手稿已复制':'面部提示词已复制');
async function start(){
  const response=await fetch('./characters.json',{cache:'no-cache'});
  if(!response.ok)throw Error('data');
  all=await response.json();
  const used=new Set();
  for(const c of all){
    if(!/^[a-zA-Z0-9_-]+$/.test(c.id)||used.has(c.id)||!/^images\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(c.image))throw Error('card');
    used.add(c.id);
  }
  const preferred=['xn10','xn09','xn12','xn03','xn06','xn07'];
  const byId=new Map(all.map(c=>[c.id,c]));
  picks=[...new Set([...all.filter(c=>c.manuscript),...preferred.map(id=>byId.get(id)).filter(Boolean),...all])];
  showcase();
  $('series').hidden=!all.some(c=>c.manuscript);
  document.querySelectorAll('[data-show]').forEach(btn=>btn.onclick=()=>{series=btn.dataset.show;render()});
  for(const genre of ['全部',...new Set(all.map(c=>c.category))]){
    const btn=el('button','',genre);btn.onclick=()=>{category=genre;render()};
    $('categories').append(btn);
  }
  window.addEventListener('hashchange',route);
  render();route();
}
start().catch(()=>{const retry=el('button','','重新加载');retry.onclick=()=>location.reload();$('empty').hidden=false;$('empty').replaceChildren('暂时无法读取图鉴。',retry)});
