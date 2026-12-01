/* My files: upload PDFs / add links per chapter, stored in the GitHub repo (site/data/materials.json + site/uploads/) */
(()=>{
const REPO='Rexcian-Tester/Cowork-1',BR='main',JPATH='site/data/materials.json',MAXMB=24;
const RAW='https://raw.githubusercontent.com/'+REPO+'/'+BR+'/'+JPATH,GHV='https://github.com/'+REPO+'/blob/'+BR+'/';
const bnN=x=>String(x).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const D=window.DATA;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SUBJ={Phy:"পদার্থবিজ্ঞান",Chem:"রসায়ন",Math:"উচ্চতর গণিত"};
const MISC={id:'_misc',bn:'সাধারণ / অন্যান্য',en:'General',sub:'misc'};
const chapters=()=>Object.entries(D.subjects).flatMap(([s,v])=>v.chapters.map(c=>({id:c.id,bn:c.bn,en:c.en,sub:s})));
const chById=id=>id===MISC.id?MISC:chapters().find(c=>c.id===id);
const tok=()=>{try{return localStorage.getItem('mist.ghtoken')||''}catch(e){return''}};
const setTok=v=>{try{v?localStorage.setItem('mist.ghtoken',v):localStorage.removeItem('mist.ghtoken')}catch(e){}};
const safeUrl=u=>/^https?:\/\//i.test(u)||/^uploads\//.test(u)?u:'#';

/* base64 <-> utf8 */
const enc=str=>{const b=new TextEncoder().encode(str);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s)};
const dec=b64=>new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const fileB64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(new Error('ফাইল পড়া যায়নি'));r.readAsDataURL(f)});
const encPath=p=>p.split('/').map(encodeURIComponent).join('/');

async function gh(path,opt={}){
  const r=await fetch('https://api.github.com/repos/'+REPO+path,{cache:'no-store',...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+tok(),'X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(!r.ok){let m='';try{m=(await r.json()).message||''}catch(e){}const e=new Error(r.status+(m?' · '+m:''));e.status=r.status;throw e}
  return r.status===204?null:r.json();
}
const norm=l=>(l&&Array.isArray(l.items))?l:null;
async function readRemote(){
  try{const f=await gh('/contents/'+JPATH+'?ref='+BR);return{sha:f.sha,list:norm(JSON.parse(dec(f.content)))||{items:[]}}}
  catch(e){if(e.status===404)return{sha:undefined,list:{items:[]}};throw e}
}
async function saveList(mut,msg){
  for(let i=0;i<3;i++){
    const {sha,list}=await readRemote();
    mut(list);list.updated=Date.now();
    try{await gh('/contents/'+JPATH,{method:'PUT',body:JSON.stringify({message:msg,content:enc(JSON.stringify(list,null,1)+'\n'),sha,branch:BR})});return list}
    catch(e){if((e.status===409||e.status===422)&&i<2)continue;throw e}
  }
}
const errMsg=e=>e.status===401?'টোকেন ভুল বা মেয়াদ শেষ। নতুন টোকেন দাও।':e.status===403||e.status===404?'টোকেনে এই রিপোর Contents: Read and write পারমিশন নেই।':'সমস্যা হয়েছে: '+e.message;

/* data */
let LIST=null,loading=null;
function load(force){
  if(LIST&&!force)return Promise.resolve(LIST);
  if(loading)return loading;
  const p=tok()?readRemote().then(r=>r.list).catch(()=>null):Promise.resolve(null);
  const get=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(norm).catch(()=>null);
  loading=p.then(l=>l||Promise.all([get('data/materials.json?t='+Date.now()),get(RAW+'?t='+Date.now())]).then(([a,b])=>!a?b:!b?a:((b.updated||0)>(a.updated||0)?b:a)))
    .then(l=>{LIST=norm(l)||{items:[]};loading=null;refresh();return LIST});
  return loading;
}
const itemsOf=id=>(LIST?LIST.items:[]).filter(x=>x.ch===id);

/* render */
function itemHTML(x){
  const ic=x.type==='link'?(/drive\.google|docs\.google/.test(x.url)?'🟢':'🔗'):'📄';
  return `<span class="mat-it"><a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener"${x.type==='file'&&x.path?` data-gh="${esc(GHV+encPath(x.path))}"`:''}>${ic} ${esc(x.title)}</a>${tok()?`<button class="mat-del" data-mdel="${esc(x.id)}" title="মুছে ফেলো" aria-label="মুছে ফেলো">✕</button>`:''}</span>`;
}
function fill(box){
  const id=box.dataset.mat,its=itemsOf(id);
  const l=box.querySelector('.mat-list');
  l.innerHTML=!LIST?'<span class="muted">লোড হচ্ছে…</span>':its.length?its.map(itemHTML).join(''):'<span class="muted">এখনো কিছু যোগ করা হয়নি</span>';
}
function refresh(){decorate();document.querySelectorAll('[data-mat]').forEach(fill);const n=$('#mat-count');if(n&&LIST)n.textContent=LIST.items.length}
function boxHTML(c,compact){
  return `<div class="card mat${compact?' compact':''}" data-mat="${esc(c.id)}">
    <div class="row">${compact?`<a class="mat-ch" href="${c.id===MISC.id?'#/files':'#/c/'+encodeURIComponent(c.id)}">${esc(c.bn)}</a>`:'<b class="mat-h">📎 আমার ফাইল ও লিংক</b>'}<span class="sp"></span><button class="btn sm primary" data-madd="${esc(c.id)}">＋ যোগ করো</button></div>
    <div class="mat-list"></div></div>`;
}
function chapter(id){
  const c=chById(id),hd=document.querySelector('.chead');if(!c||!hd)return;
  hd.insertAdjacentHTML('afterend',boxHTML(c,false));
  refresh();load();
}
function page(app){
  const subs=Object.keys(D.subjects);
  app.innerHTML=`<div class="fade">
    <div class="crumbs"><a href="#/">হোম</a> › আমার ফাইল</div>
    <div class="card chead"><span class="eyebrow">My files · <span id="mat-count">…</span> items</span>
      <h1>আমার ফাইল ও লিংক</h1>
      <p class="lede">যেকোনো ডিভাইস থেকে অধ্যায়ের নিচে PDF আপলোড করো বা Google Drive লিংক দাও। নতুন ফাইল সাথে সাথেই খোলা যায়; অন্য ডিভাইসে তালিকায় দেখাতে ৩-৫ মিনিট লাগতে পারে।</p>
      <div class="row" style="margin-top:10px">${tok()?'<span class="badge rev">✓ এই ডিভাইসে আপলোড চালু</span><span class="sp"></span><button class="btn sm" data-mtokoff>টোকেন সরাও</button>':'<span class="muted">আপলোড করতে প্রথমবার এই ডিভাইসে GitHub টোকেন দিতে হবে (＋ চাপলেই নির্দেশনা আসবে)।</span>'}</div>
    </div>
    <h2 class="mat-sub">${MISC.bn}</h2>${boxHTML(MISC,true)}
    ${subs.map(s=>`<h2 class="mat-sub">${SUBJ[s]||s}</h2>`+D.subjects[s].chapters.map(c=>boxHTML({id:c.id,bn:c.bn},true)).join('')).join('')}
  </div>`;
  refresh();load();
}

/* dialog */
const dlg=document.createElement('dialog');dlg.className='matdlg';
const opts=`<option value="${MISC.id}">${MISC.bn}</option>`+Object.keys(D.subjects).map(s=>`<optgroup label="${SUBJ[s]||s}">${D.subjects[s].chapters.map(c=>`<option value="${esc(c.id)}">${esc(c.bn)} (${esc(c.en)})</option>`).join('')}</optgroup>`).join('');
dlg.innerHTML=`<div class="mat-tok">
    <h3>প্রথমবার: এই ডিভাইসে আপলোড চালু করো</h3>
    <ol>
      <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub-এ নতুন Fine-grained token বানাও ↗</a></li>
      <li>Repository access → <b>Only select repositories</b> → <b>Cowork-1</b></li>
      <li>Permissions → Repository → <b>Contents: Read and write</b></li>
      <li>Expiration যত দূর চাও দাও (যেমন পরীক্ষা পর্যন্ত) → Generate → টোকেন কপি করে নিচে বসাও</li>
    </ol>
    <input type="password" class="mat-in" id="mat-tokin" placeholder="github_pat_..." autocomplete="off">
    <p class="mat-msg" id="mat-tokmsg"></p>
    <div class="row"><button type="button" class="btn" data-mclose>বাতিল</button><span class="sp"></span><button type="button" class="btn primary" id="mat-toksave">সেভ করো</button></div>
  </div>
  <form class="mat-form" id="mat-form">
    <h3>ফাইল বা লিংক যোগ করো</h3>
    <label>অধ্যায়<select class="mat-in" name="ch">${opts}</select></label>
    <div class="mat-kind"><label><input type="radio" name="kind" value="file" checked> PDF / ফাইল আপলোড</label><label><input type="radio" name="kind" value="link"> লিংক (Google Drive ইত্যাদি)</label></div>
    <input class="mat-in" type="file" name="file" accept="application/pdf,image/*">
    <input class="mat-in" type="url" name="url" placeholder="https://drive.google.com/..." hidden>
    <label>শিরোনাম<input class="mat-in" name="title" maxlength="120" placeholder="যেমন: রিভিশন শিট ২ (খালি রাখলে ফাইলের নাম)"></label>
    <p class="mat-msg" id="mat-msg"></p>
    <div class="row"><button type="button" class="btn" data-mclose>বাতিল</button><span class="sp"></span><button type="submit" class="btn primary" id="mat-go">যোগ করো</button></div>
  </form>`;
document.body.appendChild(dlg);
const form=$('#mat-form',dlg),msg=$('#mat-msg',dlg);
let busy=false;
function openDlg(ch){
  const has=!!tok();
  $('.mat-tok',dlg).hidden=has;form.hidden=!has;
  $('#mat-tokmsg',dlg).textContent='';msg.textContent='';
  if(has){form.reset();form.ch.value=ch&&chById(ch)?ch:MISC.id;kindSync()}
  dlg.dataset.ch=ch||'';
  if(!dlg.open){if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')}
}
const closeDlg=()=>{if(busy)return;dlg.close?dlg.close():dlg.removeAttribute('open')};
function kindSync(){const f=form.kind.value==='file';form.file.hidden=!f;form.url.hidden=f}
form.addEventListener('change',e=>{if(e.target.name==='kind')kindSync()});
dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()});

$('#mat-toksave',dlg).onclick=async()=>{
  const v=$('#mat-tokin',dlg).value.trim(),m=$('#mat-tokmsg',dlg);
  if(!v){m.textContent='টোকেন বসাও';return}
  const old=tok();setTok(v);m.textContent='যাচাই করা হচ্ছে…';
  try{await gh('');m.textContent='';$('#mat-tokin',dlg).value='';LIST=null;load(true);openDlg(dlg.dataset.ch);rerenderFilesPage()}
  catch(e){setTok(old);m.textContent=e.status===401?'টোকেন সঠিক নয়।':e.status===404||e.status===403?'টোকেন Cowork-1 রিপো দেখতে পারছে না। Repository access ঠিক করো।':'যাচাই করা যায়নি: '+e.message}
};

form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const ch=chById(form.ch.value),kind=form.kind.value;let title=form.elements.title.value.trim();
  const go=$('#mat-go',dlg);
  const done=t=>{busy=false;go.disabled=false;msg.textContent=t};
  try{
    busy=true;go.disabled=true;
    const now=new Date(),stamp=now.toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15);
    let item={id:stamp+'-'+Math.random().toString(36).slice(2,6),ch:ch.id,title:'',type:kind,url:'',added:now.toISOString()};
    if(kind==='file'){
      const f=form.file.files[0];
      if(!f)return done('একটি ফাইল বেছে নাও');
      if(f.size>MAXMB*1024*1024)return done(`ফাইল ${MAXMB} MB-এর বেশি। Google Drive-এ রেখে লিংক দাও।`);
      const ext=((f.name.match(/\.([a-z0-9]{1,5})$/i)||[])[1]||'pdf').toLowerCase();
      const slug=(ch.en||'file').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'file';
      const path=`site/uploads/${ch.sub.toLowerCase()}/${slug}-${stamp}.${ext}`;
      msg.textContent='আপলোড হচ্ছে… (বড় ফাইলে একটু সময় লাগবে)';
      const b64=await fileB64(f);
      await gh('/contents/'+encPath(path),{method:'PUT',body:JSON.stringify({message:`Upload ${ch.en}: ${f.name}`,content:b64,branch:BR})});
      item.path=path;item.url=path.replace(/^site\//,'');
      title=title||f.name.replace(/\.[^.]+$/,'');
    }else{
      const u=form.url.value.trim();
      if(!/^https?:\/\/\S+$/i.test(u))return done('সঠিক লিংক দাও (https:// দিয়ে শুরু)');
      item.url=u;title=title||'লিংক';
    }
    item.title=title.slice(0,120);
    msg.textContent='তালিকা সেভ হচ্ছে…';
    LIST=(await saveList(l=>l.items.push(item),`Add material: ${ch.en} - ${item.title}`));
    refresh();busy=false;go.disabled=false;closeDlg();
    toast('✓ যোগ হয়েছে। এখনই খোলা যাবে; অন্য ডিভাইসে দেখাতে ৩-৫ মিনিট লাগতে পারে।');
  }catch(err){done(errMsg(err))}
});

async function del(id){
  const x=(LIST?LIST.items:[]).find(i=>i.id===id);if(!x)return;
  if(!confirm(`"${x.title}" মুছে ফেলবে?${x.path?' (আপলোড করা ফাইলটিও মুছে যাবে)':''}`))return;
  try{
    LIST=(await saveList(l=>{l.items=l.items.filter(i=>i.id!==id)},`Remove material: ${x.title}`));refresh();
    if(x.path){try{const f=await gh('/contents/'+encPath(x.path)+'?ref='+BR);await gh('/contents/'+encPath(x.path),{method:'DELETE',body:JSON.stringify({message:`Delete upload ${x.path}`,sha:f.sha,branch:BR})})}catch(e){}}
    toast('মুছে ফেলা হয়েছে');
  }catch(e){alert(errMsg(e))}
}
function toast(t){const el=document.createElement('div');el.className='mat-toast';el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),4000)}
function rerenderFilesPage(){if(/^#\/files/.test(location.hash))page($('#app'))}

document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-gh]');if(!a||e.ctrlKey||e.metaKey)return;
  e.preventDefault();const site=a.href,alt=a.dataset.gh;
  let w=null;try{w=window.open('about:blank','_blank')}catch(err){}
  fetch(site,{method:'HEAD',cache:'no-store'}).then(r=>r.ok,()=>false).then(ok=>{const u=ok?site:alt;if(w&&!w.closed){try{w.opener=null}catch(err){}w.location.href=u}else location.href=u});
});
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-madd],[data-mdel],[data-mclose],[data-mtokoff]');if(!t)return;
  if(t.dataset.madd!==undefined){e.preventDefault();openDlg(t.dataset.madd)}
  else if(t.dataset.mdel!==undefined){e.preventDefault();del(t.dataset.mdel)}
  else if(t.hasAttribute('data-mclose'))closeDlg();
  else if(t.hasAttribute('data-mtokoff')){if(confirm('এই ডিভাইস থেকে আপলোড টোকেন সরাবে?')){setTok('');LIST=null;rerenderFilesPage()}}
});

let CUR=null;
function subject(s){CUR=s;decorate();load()}
function decorate(){
  const s=CUR,v=D.subjects[s],app=$('#app');
  if(!s||!v||!LIST||location.hash.split('/')[2]!==s||!app.querySelector('.c-'+s))return;
  const lab=n=>'📎 '+bnN(n)+'টি আপলোড করা ফাইল/লিংক';
  app.querySelectorAll('a.rc-card:not(.mat-extra)').forEach(a=>{
    const n=itemsOf(decodeURIComponent((a.getAttribute('href')||'').replace('#/c/',''))).length;
    let m=a.querySelector('.mat-n');
    if(n){if(!m){m=document.createElement('div');m.className='meta mat-n';a.appendChild(m)}m.textContent=lab(n)}else if(m)m.remove();
  });
  app.querySelectorAll('.mat-extra').forEach(e=>e.remove());
  const chs=v.chapters.filter(c=>!c.rev&&itemsOf(c.id).length);
  if(chs.length){
    let grid=app.querySelector('.rcards');
    if(!grid){const em=app.querySelector('.card.empty');if(!em)return;grid=document.createElement('div');grid.className='rcards';em.replaceWith(grid)}
    grid.insertAdjacentHTML('beforeend',chs.map(c=>{const its=itemsOf(c.id);return `<a class="card rc-card mat-extra" href="#/c/${encodeURIComponent(c.id)}"><div class="eyebrow">${esc(c.paper)}${c.no?' · অধ্যায় '+bnN(c.no):''}</div><h3>${esc(c.bn)}</h3><div class="meta mat-n">${lab(its.length)}</div><div class="meta">${its.slice(0,3).map(x=>esc(x.title)).join(' · ')}</div></a>`}).join(''));
  }
  app.querySelectorAll('.allch a').forEach(a=>{
    const n=itemsOf(decodeURIComponent((a.getAttribute('href')||'').replace('#/c/',''))).length,b=a.querySelector('.badge.soon,.badge.mat-b');
    if(b&&n){b.className='badge rev mat-b';b.textContent='📎 ফাইল আছে'}else if(b&&!n&&b.classList.contains('mat-b')){b.className='badge soon';b.textContent='শীঘ্রই'}
  });
}
window.MAT={page,chapter,subject};
})();
