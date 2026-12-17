'use strict';
const $=id=>document.getElementById(id);
const owner='CHUNAI45', project='/repos/'+owner+'/xiaonuo-gallery';
let catalog=[], photo='', editing=null, imageBusy=false, dirty=false, sending=false, pending, generation=0;
const val=id=>$(id).value.trim();
function fields(){
  return {name:val('title'),role:val('job'),story:val('story'),gender:val('sex'),age:val('age'),category:val('tag')};
}
function preview(){
  const c=fields();
  $('meta').textContent=[c.category,c.gender,c.age?c.age+' 岁':'',c.role].filter(Boolean).join(' / ');
  $('name').textContent=c.name||'未命名角色';
  $('intro').textContent=c.story;
  $('text').textContent=val('script');
  $('kind').textContent=editing&&!editing.manuscript?'面部提示词':'角色手稿';
  $('remove').hidden=!editing;
  $('portrait').hidden=!(photo||editing);$('placeholder').hidden=!$('portrait').hidden;
  if(photo||editing)$('portrait').src=photo||editing.image;else $('portrait').removeAttribute('src');
}
function choose(c){
  ++generation;photo='';imageBusy=false;editing=c;dirty=false;$('error').textContent='';
  for(const [key,id] of Object.entries({name:'title',role:'job',gender:'sex',age:'age',story:'story',category:'tag'}))$(id).value=c?c[key]||'':id==='tag'?'都市':'';
  $('upload').value='';$('script').value=c?c.manuscript||c.face:'';
  preview();
}
function menu(){
  $('pick').length=1;
  for(const c of catalog)$('pick').add(new Option((c.manuscript?'作品 · ':'示例 · ')+c.name,c.id));
}
$('pick').onchange=()=>{
  if(dirty&&!confirm('放弃本次未发布的修改？')){$('pick').value=editing?.id||'';return}
  choose(catalog.find(c=>c.id===val('pick'))||null);
};
$('fields').oninput=e=>{if(!['pick','upload'].includes(e.target.id)){dirty=true;preview()}};
$('script').addEventListener('input',()=>{
  const t=val('script'),g=t.match(/【([男女])性角色|性别\s*[：:]\s*([男女])/),a=t.match(/年龄\s*[：:]\s*(\d{1,5})/);
  if(g&&!val('sex'))$('sex').value=g[1]||g[2];
  if(a&&!val('age'))$('age').value=a[1];
});
$('upload').onchange=async()=>{
  const f=$('upload').files[0],turn=++generation;
  imageBusy=true;photo='';$('error').textContent='';
  try{
    if(!f)return;
    if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>16*1024*1024)throw Error('请选择不超过 16 MB 的 JPG、PNG 或 WebP。');
    const src=await createImageBitmap(f);
    try{
      if(turn!==generation)return;
      const scale=Math.min(1,1920/Math.max(src.width,src.height)),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(src.width*scale));canvas.height=Math.max(1,Math.round(src.height*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(src,0,0,canvas.width,canvas.height);
      photo=canvas.toDataURL('image/jpeg',.92);
      if(!photo.startsWith('data:image/jpeg;base64,'))throw Error('此图片不能转换，请重新选择。');
      dirty=true;
    }finally{src.close()}
  }catch(e){if(turn===generation){photo='';$('upload').value='';$('error').textContent=e.name==='Error'?e.message:'图片读取失败，请换一张图片。'}}
  finally{if(turn===generation){imageBusy=false;preview()}}
};
function review(removing){
  try{
    if(imageBusy)throw Error('请等待图像预览完成。');
    const c=fields(),text=val('script');
    if(!removing){
      if(!c.name||!text||(!photo&&!editing))throw Error('请填写名字、上传角色图，并粘贴角色手稿。');
      if(!$('age').checkValidity())throw Error('年龄请填写数字或留空。');
      if(/github_pat_|gh[pousr]_[a-z0-9]{20,}|sk-[a-z0-9_-]{16,}|[a-z]:[\\/]users[\\/]/i.test(JSON.stringify([c,text])))throw Error('内容可能含有密钥或私人路径，请先移除。');
    }
    const id=editing?.id||'xn-'+crypto.randomUUID();
    const record={id,...c,image:photo?'images/'+id+'.jpg':editing?.image};
    if(editing&&!editing.manuscript)record.face=text;else record.manuscript=text;
    pending={record,removing,old:editing,image:photo};
    $('mode').textContent=(removing?'下架':editing?'更新':'发布')+'《'+(removing?editing.name:c.name)+'》';
    $('notice').textContent=removing?'图鉴将移除这位角色。公开提交历史仍会保留之前的版本。':'图片、设定和下方预览的全部文字将公开，并保存在 GitHub 提交历史中。请确认没有私人信息。';
    $('summary').hidden=removing;
    $('summary').textContent=[c.category,c.role,c.gender,c.age&&c.age+' 岁',c.story,text].filter(Boolean).join('\n');
    $('mini').hidden=removing;
    if(!removing)$('mini').src=photo||record.image;
    $('submit').textContent=removing?'确认下架':'发布到 GitHub';
    $('status').textContent='';$('token').value='';
    $('confirm').showModal();$('confirm').scrollTop=0;
  }catch(e){$('error').textContent=e.message}
}
$('review').onclick=()=>review(false);
$('remove').onclick=()=>{if(editing)review(true)};
$('cancel').onclick=()=>$('confirm').close();
$('confirm').oncancel=e=>{if(sending)e.preventDefault()};
$('confirm').onclose=()=>{$('token').value='';pending=null};
window.onpagehide=()=>{$('token').value=''};
window.onbeforeunload=e=>{if(dirty||sending){e.preventDefault();e.returnValue=''}};
async function publish(token,job){
  const call=async(path,method='GET',body)=>{
    let response;
    try{
      response=await fetch('https://api.github.com'+path,{method,redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000),
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
        body:body?JSON.stringify(body):undefined});
    }catch{throw Error('无法确认 GitHub 的响应，请先检查仓库最新提交再重试。')}
    if(!response.ok)throw Error(({401:'令牌无效或已过期。',403:'请核对令牌范围与 Contents 写入权限。',404:'仓库或文件不可访问，请检查授权范围。',409:'内容发生变化，请刷新后重新核对。',422:'提交冲突或数据不符合要求，请刷新核对。'})[response.status]||'GitHub 操作失败，请核对最新提交。');
    return response.json();
  };
  const user=await call('/user');
  if(user.login!==owner)throw Error('仅限 CHUNAI45 账号发布。');
  const base=(await call(project+'/git/ref/heads/main')).object.sha;
  const tree=(await call(project+'/git/commits/'+base)).tree.sha;
  const data=await call(project+'/contents/characters.json?ref='+base);
  const list=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data.content),ch=>ch.charCodeAt(0))));
  const {record,old,image,removing}=job;
  const index=list.findIndex(c=>c.id===record.id);
  if(old?(index<0||JSON.stringify(old)!==JSON.stringify(list[index])):index>=0)throw Error('该角色在服务器上已有变化，刷新后再编辑。');
  if(removing)list.splice(index,1);else if(old)list[index]=record;else list.unshift(record);
  const json=JSON.stringify(list,null,2)+'\n';
  if(new Blob([json]).size>980000)throw Error('图鉴索引容量不足，请先拆分手稿文件。');
  const changes=[{path:'characters.json',mode:'100644',type:'blob',content:json}];
  if(image&&!removing){
    const blob=await call(project+'/git/blobs','POST',{content:image.split(',')[1],encoding:'base64'});
    changes.push({path:record.image,mode:'100644',type:'blob',sha:blob.sha});
  }
  if(old&&(removing||old.image!==record.image)&&/^images\/[a-z0-9_-]+\.(jpg|webp|png)$/i.test(old.image)&&!list.some(c=>c.image===old.image))changes.push({path:old.image,mode:'100644',type:'blob',sha:null});
  const updated=await call(project+'/git/trees','POST',{base_tree:tree,tree:changes});
  const commit=await call(project+'/git/commits','POST',{message:(removing?'下架角色 ':old?'更新角色 ':'发布角色 ')+record.id,parents:[base],tree:updated.sha});
  await call(project+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
  return list;
}
$('submit').onclick=async()=>{
  if(sending||!pending)return;
  let token=val('token');$('token').value='';
  if(!/^github_pat_[a-z0-9_]+$/i.test(token)){$('status').textContent='请使用仅授权分享仓库的细粒度令牌。';return}
  sending=$('submit').disabled=$('cancel').disabled=true;
  $('status').textContent='正在检查账号并提交到 GitHub…';
  try{
    const job=pending;
    catalog=await publish(token,job);
    dirty=false;$('confirm').close();
    $('public').href='./'+(job.removing?'':'#'+job.record.id);
    $('public').textContent=job.removing?'查看图鉴':'查看角色分享页';
    $('done').showModal();
    menu();choose(null);
  }catch(e){$('status').textContent=e instanceof SyntaxError?'请核对仓库中的角色清单。':e.message}
  finally{token='';sending=$('submit').disabled=$('cancel').disabled=false}
};
$('another').onclick=()=>$('done').close();
fetch('./characters.json',{cache:'no-cache'}).then(r=>r.json()).then(arr=>{catalog=arr;menu()}).catch(()=>{$('error').textContent='无法加载已有作品，请刷新重试。'});
preview();
