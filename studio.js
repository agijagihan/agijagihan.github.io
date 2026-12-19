'use strict'
const $=id=>document.getElementById(id),local=location.protocol==='file:',repo='/repos/agijagihan/agijagihan.github.io'
let token='',head,tree,posts=[],post,busy=false,dirty=false
const message=s=>$('message').textContent=(local?'비공개 연습 · 이 기기에만 저장됩니다.  ':'')+s
const node=(tag,text)=>{let n=document.createElement(tag);n.textContent=text;return n}
const action=(text,fn)=>{let n=node('button',text);n.onclick=fn;return n}
function screen(id){
 for(let el of ['login','list','edit','review','notes','composeNote','reviewNote'])$(el).hidden=el!==id
 document.querySelector('h1').textContent=['notes','composeNote','reviewNote'].includes(id)?'작가노트':'NEWS'
 $('add').hidden=id!=='list';$('logout').hidden=local||id!=='list';window.scrollTo(0,0)
}
async function task(fn){
 if(busy)return
 busy=true
 document.body.inert=true;message('처리 중…')
 try{await fn()}catch(e){message(e.message)}finally{busy=false;document.body.inert=false}
}
async function api(path,body,method='POST'){
 if(local||location.origin!=='https://agijagihan.github.io')throw Error('공식 주소에서만 로그인할 수 있습니다.')
 const r=await fetch('https://api.github.com'+path,{method:body?method:'GET',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error([409,422].includes(r.status)?'변경 충돌입니다. 임시저장 후 다시 로그인하세요.':'GitHub 연결과 토큰 권한을 확인하세요. '+r.status)
 return r.json()
}
const git=(path,...args)=>api(repo+'/git/'+path,...args)
const stamp=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
const draftKey=local?'practiceDraft':'studioDraft'
$('enter').onclick=()=>task(async()=>{
 token=$('key').value.trim();$('key').value=''
 if((await api('/user')).login.toLowerCase()!=='agijagihan'){token='';throw Error('작가 계정으로 로그인하세요.')}
 const commit=await api(repo+'/commits/main')
 head=commit.sha;tree=commit.commit.tree.sha
 const file=await api(repo+'/contents/stories.json?ref='+head)
 if(!file.content)throw Error('글 목록 용량을 점검해 주세요.')
 posts=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
 list()
})
$('logout').onclick=()=>{token='';location.reload()}
async function save(next){
 if(local){localStorage.setItem('practicePosts',JSON.stringify(next));posts=next;return}
 const files=[]
 for(const item of next){
 item.photos??=[]
 if(item.section==='notice'||item.format==='text')item.photos=item.photos.filter(p=>!p.startsWith('data:'))
 for(let i=0;i<item.photos.length;i++){
 const p=item.photos[i]
 if(!p.startsWith('data:'))continue
 const path='media/stories/'+crypto.randomUUID()+(p.startsWith('data:image/jpeg')?'.jpg':'.webp')
 const blob=await git('blobs',{encoding:'base64',content:p.split(',')[1]})
 files.push({path,mode:'100644',type:'blob',sha:blob.sha})
 item.photos[i]=path
 }
 }
 const content=JSON.stringify(next,null,2)
 if(new Blob([content]).size>900000)throw Error('글 목록이 커졌습니다. 임시저장 후 연도별 분리를 진행하세요.')
 files.push({path:'stories.json',mode:'100644',type:'blob',content})
 const root=await git('trees',{base_tree:tree,tree:files})
 const commit=await git('commits',{message:'NEWS '+stamp(),tree:root.sha,parents:[head]})
 await git('refs/heads/main',{sha:commit.sha,force:false},'PATCH')
 head=commit.sha;tree=root.sha;posts=next
}
function list(msg=''){
 dirty=false;screen('list');message(msg)
 let box=$('list');box.replaceChildren()
 if(localStorage.getItem(draftKey))box.append(action('임시저장 글 이어쓰기',()=>edit(JSON.parse(localStorage.getItem(draftKey)))))
 box.append(action('작가노트 관리',openNotes))
 if(!posts.length)box.append(node('p','＋ 글쓰기로 첫 소식을 남겨 보세요.'))
 const dateKey=value=>{const m=String(value||'').match(/^(\d{4})[./-](\d{1,2})(?:[./-](\d{1,2}))?/);return m?Number(m[1])*10000+Number(m[2])*100+Number(m[3]||0):0}
 for(const w of [...posts].sort((a,b)=>a.section===b.section&&a.section==='notice'?Number(!!b.pinned)-Number(!!a.pinned)||dateKey(b.date)-dateKey(a.date):dateKey(b.date)-dateKey(a.date))){
 let row=node('div','');row.className='row'
 const sectionLabel={notice:'공지사항',exhibition:'전시소식',other:'기타사항'}[w.section]||'기타사항',meta=[sectionLabel,w.pinned?'상단 고정':'',w.date,w.type].filter(Boolean).join(' · ')
 const label=node('div',w.title);label.prepend(node('small',meta),node('br',''))
 row.append(label)
 for(const [title,path,fn] of [
 ['수정','M4 20l5-1L21 7l-4-4L5 15Z M14 6l4 4',()=>edit(w)],
 ['삭제','M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',()=>{if(confirm(w.title+' 글을 '+(local?'연습 목록':'공개 홈페이지')+'에서 삭제할까요?'))task(async()=>{await save(posts.filter(x=>x.id!==w.id));list('삭제했습니다.')})}]
 ]){
 let b=action('',fn);b.title=title;b.ariaLabel=title;b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>';row.append(b)
 }
 box.append(row)
 }
}
function edit(item){
 post=structuredClone(item);post.photos??=[];post.date??=stamp()
 if(!['notice','exhibition','other'].includes(post.section))post.section=['전시','개인전','단체전','미술관 초대전'].includes(post.type)?'exhibition':'other'
 post.format??=(post.photos.length?'image':'text');screen('edit');message('')
 for(const k of ['section','format','date','type','title','body','link'])$(k).value=post[k]||''
 $('pinned').checked=!!post.pinned
 updatePostControls()
 thumbs()
}
$('add').onclick=()=>edit({id:crypto.randomUUID(),section:'exhibition',format:'image',date:stamp(),type:'전시',title:'',body:'',link:'',photos:[]})
function updatePostControls(){
 const isNotice=$('section').value==='notice'
 $('formatBox').hidden=isNotice
 $('typeBox').hidden=isNotice
 $('pinBox').hidden=!isNotice
 $('photoBox').hidden=isNotice||$('format').value!=='image'
 $('thumbs').hidden=isNotice||$('format').value!=='image'
}
$('section').onchange=()=>{
 const previous=post.section,next=$('section').value
 if(next==='notice')$('format').value='text'
 else if(previous==='notice')$('format').value='image'
 post.section=next;post.format=$('format').value
 updatePostControls();dirty=true
}
$('format').onchange=()=>{updatePostControls();dirty=true}
function image(p){
 const n=new Image()
 if(/^data:image\/(webp|jpeg);base64,|^media\/stories\/[a-z0-9-]+\.(webp|jpg)$/.test(p))n.src=p
 return n
}
function thumbs(){
 $('thumbs').replaceChildren()
 post.photos.forEach((p,i)=>$('thumbs').append(image(p),action('제거',()=>{post.photos.splice(i,1);dirty=true;thumbs()})))
}
$('files').onchange=()=>task(async()=>{
 const files=[...$('files').files];$('files').value=''
 if(post.photos.length+files.length>5)throw Error('한 글에 사진은 5장까지 가능합니다.')
 for(const f of files){
 const im=await createImageBitmap(f),scale=Math.min(1,960/Math.max(im.width,im.height)),c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale))
 const ctx=c.getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(im,0,0,c.width,c.height);im.close()
 let url=c.toDataURL('image/webp',.82)
 if(!url.startsWith('data:image/webp'))url=c.toDataURL('image/jpeg',.82)
 post.photos.push(url);dirty=true;thumbs()
 }
 message('')
})
$('edit').oninput=()=>dirty=true
$('pinned').onchange=()=>dirty=true
onbeforeunload=e=>{if(dirty||busy){e.preventDefault();e.returnValue=true}}
function collect(){for(const k of ['section','format','date','type','title','body','link'])post[k]=$(k).value.trim();post.pinned=post.section==='notice'&&$('pinned').checked}
$('cancel').onclick=()=>{if(!dirty||confirm('저장하지 않고 나갈까요?'))list()}
$('draft').onclick=()=>{
 collect()
 if(!local)post.draftHead??=head
 if(localStorage.getItem(draftKey)&&JSON.parse(localStorage.getItem(draftKey)).id!==post.id&&!confirm('기존 임시저장 글을 바꿀까요?'))return
 try{localStorage.setItem(draftKey,JSON.stringify(post));dirty=false;message('현재 브라우저에 임시저장했습니다.')}catch{message('기기 저장 공간이 부족합니다. 사진을 줄여 주세요.')}
}
$('preview').onclick=()=>{
 collect()
 if(!post.title)return message('제목을 입력해 주세요.')
 if(!post.date)return message('등록 날짜를 입력해 주세요.')
 if(post.link){try{const u=new URL(post.link);if(!['https:','http:'].includes(u.protocol))throw Error()}catch{return message('링크는 http 또는 https 주소를 입력해 주세요.')}}
 const article=document.querySelector('#review article');article.replaceChildren();article.className=post.section==='notice'?'preview-notice':'preview-artist'
 const areaName={notice:'공지사항 · NOTICE',exhibition:'전시소식 · EXHIBITIONS',other:'기타사항 · OTHER NEWS'}[post.section]||'기타사항 · OTHER NEWS'
 const info=node('small',areaName+' · '+post.date+(post.section!=='notice'&&post.type?' · '+post.type:''))
 article.append(info,node('h2',post.title))
 const showImage=post.section!=='notice'&&post.format!=='text'&&post.photos.length>0
 if(showImage){const box=node('div','');box.className='preview-image';box.append(image(post.photos[0]));article.append(box)}
 if(post.body)article.append(node('p',post.body))
 if(post.link){const a=node('a',post.section==='notice'?'자세히 보기 ↗':({전시:'전시소식 ↗',개인전:'전시소식 ↗',단체전:'전시소식 ↗','미술관 초대전':'전시소식 ↗','수상·작가 선정':'수상·선정 소식 ↗','기업·기관 협업':'협업 소식 ↗','아트북·출판':'출판 소식 ↗','언론·인터뷰':'보도·인터뷰 ↗'}[post.type]||'작가소식 ↗'));a.href=post.link;a.target='_blank';a.rel='noopener noreferrer';article.append(a)}
 screen('review');message('미리보기')
}
$('back').onclick=()=>{screen('edit');message('')}
$('publish').onclick=()=>{
 if(!confirm(local?'연습 목록에 등록할까요?':'이 글과 사진을 공식 홈페이지에 공개할까요?'))return
 task(async()=>{
 if(!local&&post.draftHead&&post.draftHead!==head&&posts.some(w=>w.id===post.id))throw Error('임시저장 이후 사이트 변경이 있습니다. 글을 복사해 최신 글에 다시 적용하세요.')
 const ready=structuredClone(post);delete ready.draftHead
 await save([ready,...posts.filter(w=>w.id!==post.id)])
 if(JSON.parse(localStorage.getItem(draftKey)||'null')?.id===post.id)localStorage.removeItem(draftKey)
 list(local?'연습 등록 완료':'GitHub 저장 완료 · 배포 후 NEWS에서 확인해 주세요.')
 })
}
let portfolio,editing,staged
const practiceKey='practiceStatements1'
async function readAtHead(path){
 const file=await api(repo+'/contents/'+path+'?ref='+head)
 if(!file.content)throw Error('파일 용량을 확인하세요.')
 return new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))
}
function currentNote(){
 return {label:portfolio.noteLabel||'',ko:portfolio.bio[2],en:portfolio.english[2],lineBreaks:{ko:!!portfolio.artistLineBreaks?.bio?.[2],en:!!portfolio.artistLineBreaks?.english?.[2]}}
}
function noteList(msg=''){
 screen('notes');dirty=false;message(msg)
 const box=$('notes')
 box.replaceChildren(action('← 작업실',()=>list()),node('h2','현재 작가노트'))
 const controls=node('div','');controls.className='actions'
 controls.append(action('현재 글 수정',()=>writeNote(-1)),action('＋ 새로 작성',()=>writeNote(-2)))
 box.append(controls,node('p','새 글을 등록하면 현재 글은 자동으로 이전 작가노트에 보관됩니다.'))
 const text=node('article',portfolio.bio[2]);box.append(text)
 if(portfolio.noteHistory.length)box.append(node('h2','이전 작가노트'))
 portfolio.noteHistory.forEach((w,i)=>{
 const row=node('div','');row.className='row'
 const item=node('div',''),detail=node('details','')
 detail.append(node('summary',w.label),node('article',w.ko));item.append(detail)
 row.append(item,action('수정',()=>writeNote(i)),action('삭제',()=>{
 staged=structuredClone(portfolio);staged.noteHistory.splice(i,1)
 reviewNote(w,'이전 글 삭제',()=>noteList(),true)
 }))
 box.append(row)
 })
 if(local)box.append(action('연습 초기화',()=>{if(confirm('작가노트 연습만 초기화할까요?')){localStorage.removeItem(practiceKey);openNotes()}}))
}
function openNotes(){
 task(async()=>{
 portfolio=local?JSON.parse(localStorage.getItem(practiceKey)||'null')||structuredClone(window.portfolio):JSON.parse((await readAtHead('content.js')).split(/^[^=]*=\s*/)[1])
 portfolio.noteHistory??=[]
 noteList()
 })
}
function writeNote(i){
 editing=i;screen('composeNote');message('')
 const entry=i===-2?{label:stamp(),ko:'',en:''}:i===-1?currentNote():portfolio.noteHistory[i]
 $('noteHeading').textContent=i===-2?'새 작가노트':i===-1?'현재 글 수정':'이전 글 수정'
 $('oldLabelBox').hidden=i!==-2
 $('oldLabel').value=portfolio.noteLabel||''
 $('noteLabel').value=entry.label
 $('koNote').value=entry.ko
 $('enNote').value=entry.en
}
$('composeNote').oninput=()=>dirty=true
$('leaveNote').onclick=()=>{if(!dirty||confirm('작성 중인 변경을 취소할까요?'))noteList()}
$('checkNote').onclick=()=>{
 const w={label:$('noteLabel').value.trim(),ko:$('koNote').value.trim(),en:$('enNote').value.trim()}
 if(!w.ko||!w.en)return message('한국어와 영어 원고를 모두 입력해 주세요.')
 if(editing>=0&&!w.label)return message('이전 글의 제목이나 연도를 입력해 주세요.')
 staged=structuredClone(portfolio)
 if(editing===-2){
 const label=$('oldLabel').value.trim()
 if(!label)return message('기존 글을 보관할 제목이나 연도를 입력해 주세요.')
 staged.noteHistory.unshift({...currentNote(),label})
 }
 if(editing>=0)staged.noteHistory[editing]={...staged.noteHistory[editing],...w}
 else{staged.bio[2]=w.ko;staged.english[2]=w.en;staged.noteLabel=w.label}
 reviewNote(w,$('noteHeading').textContent,()=>screen('composeNote'))
}
function reviewNote(w,title,back,remove=false){
 screen('reviewNote');message('미리보기')
 const box=$('noteResult')
 box.replaceChildren(node('h2',title),node('small',w.label),node('article',w.ko),node('hr',''),node('article',w.en))
 if(!remove&&editing===-2)box.prepend(node('p','이전 글로 보관 · '+staged.noteHistory[0].label))
 $('returnNote').onclick=back
 $('saveNote').textContent=remove?'삭제':local?'연습 등록':'공개 등록'
 $('saveNote').onclick=()=>{
 if(!confirm((local?'연습본에만':'공식 홈페이지에')+' 이 변경을 반영할까요?'))return
 task(async()=>{
 if(local)localStorage.setItem(practiceKey,JSON.stringify(staged))
 else{
 const html=await readAtHead('index.html')
 const release=html.match(/<meta name="release" content="(\d{8}[a-z]+)">/)?.[1]
 if(!release)throw Error('홈페이지 버전을 확인하세요.')
 const today=stamp().replaceAll('-','')
 const version=today>release.slice(0,8)?today+'a':release+'a'
 const content='window.portfolio = '+JSON.stringify(staged,null,2)
 if(new Blob([content]).size>900000)throw Error('원고 저장 용량을 확인해 주세요.')
 const files=[['content.js',content],['index.html',html.replaceAll(release,version)]].map(([path,content])=>({path,content,type:'blob',mode:'100644'}))
 const root=await git('trees',{base_tree:tree,tree:files})
 const commit=await git('commits',{message:'Artist statement '+version,tree:root.sha,parents:[head]})
 await git('refs/heads/main',{sha:commit.sha,force:false},'PATCH')
 head=commit.sha;tree=root.sha
 }
 portfolio=staged;noteList(local?'연습 저장 완료':'GitHub에 저장했습니다. 배포 후 확인하세요.')
 })
 }
}
if(local){posts=JSON.parse(localStorage.getItem('practicePosts')||'[]');list()}
