const d=window.portfolio,$=s=>document.querySelector(s),dialog=$('dialog[aria-label]')
let en=false
try{en=localStorage.getItem('lang')==='en'}catch{}
let page,items=[],pos=0,year='',series='',slide=0,paused=true,timer,serial=0
const t=(ko,eng)=>en?eng:ko
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icons={
play:'<path d="M6 3L20 12 6 21Z"/>',pause:'<path d="M8 3V21M16 3V21"/>',
zoom:'<circle cx="10" cy="10" r="7"/><path d="M15 15l7 7M6 10h8M10 6v8"/>',
close:'<path d="M3 3L21 21M3 21L21 3"/>',
star:'<path d="M12 0Q13 11 22 12Q13 13 12 24Q11 13 2 12Q11 11 12 0M20 1Q20 5 24 5Q20 5 20 9Q20 5 16 5Q20 5 20 1"/>'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24">${icons[k]||'<path d="M3 21L20 4M5 4H20V19"/>'}</svg>`
const arrow=dir=>`<button class="${dir}" aria-label="${dir==='prev'?t('이전 작품','Previous'):t('다음 작품','Next')}"><svg viewBox="0 0 38 22"><path d="${dir==='prev'?'M37 11H1L11 2M1 11L11 20':'M1 11H37L27 2M37 11L27 20'}"/></svg></button>`
const img=(w,thumb=false)=>`<img draggable="false" ${thumb?'loading="lazy"':''} src="art/${thumb?'t':''}${w.id}.webp" alt="${esc(w.title||t('작품','Artwork'))}">`
const meta=w=>[w.year,w.size,w.medium].filter(Boolean).map(esc).join(' · ')
const num=i=>String(i).padStart(2,'0')
function swipe(el,move){
 let x,y
 el.ontouchstart=e=>{x=e.touches.length===1?e.touches[0].clientX:null;y=e.touches[0].clientY}
 el.ontouchmove=e=>{if(e.touches.length>1)x=null}
 el.ontouchend=e=>{const a=e.changedTouches[0],dx=a.clientX-x
 if(x!==null&&!el.classList.contains('zoom')&&Math.abs(dx)>Math.max(45,Math.abs(a.clientY-y)*1.5))move(dx<0?1:-1)}
}
function view(i){
 pos=(i+items.length)%items.length
 let w=items[pos]
 if(!dialog.open)dialog.showModal()
 $('.viewer').innerHTML=`<div class="tools">${num(pos+1)} / ${num(items.length)}<button class="plus" aria-label="Zoom">${icon('zoom')}</button><button class="close" aria-label="Close">${icon('close')}</button></div><div class="view">${img(w)}</div><div class="bar">${arrow('prev')}<div>${esc(w.title)}<small class="note">${meta(w)}</small></div>${arrow('next')}</div>`
 const area=$('.view')
 $('.plus').onclick=area.onclick=e=>{
 let box=area.getBoundingClientRect(),x=e.currentTarget===area?e.offsetX/box.width:.5,y=e.currentTarget===area?e.offsetY/box.height:.5
 if(area.classList.toggle('zoom'))area.scrollTo(x*area.scrollWidth-box.width/2,y*area.scrollHeight-box.height/2)
 }
 $('.close').onclick=()=>dialog.close()
 $('.close').focus()
 $('.viewer .prev').onclick=()=>view(pos-1)
 $('.viewer .next').onclick=()=>view(pos+1)
 swipe(area,n=>view(pos+n))
}
function play(){
 clearInterval(timer)
 if(page!=='home'||!$('.play'))return
 $('.play').innerHTML=icon(paused?'play':'pause')
 $('.play').ariaLabel=paused?t('자동 재생','Play'):t('일시 정지','Pause')
 if(!paused&&!dialog.open&&!document.hidden)timer=setInterval(()=>change(1),8500)
}
dialog.onclose=play
document.onvisibilitychange=play
function change(n){
 let stage=$('.stage'),token=++serial
 slide=(slide+n+items.length)%items.length
 let w=items[slide],el=new Image()
 el.src='art/'+w.id+'.webp';el.alt=w.title
 const show=()=>{
 if(token!==serial||!stage.isConnected)return
 stage.classList.toggle('reverse',n<0)
 while(stage.children.length>1)stage.firstChild.remove()
 el.className=stage.childElementCount?(n<0?'backward':'forward'):'first'
 stage.append(el)
 $('.caption').innerHTML=esc(w.title)+'<small>'+esc(w.year)+'</small>'
 $('.current').textContent=num(slide+1)
 $('.track i').style.width=100*(slide+1)/items.length+'%'
 play()
 }
 el.decode().then(show,show)
}
function home(){
 items=d.featured.map(id=>d.painting.find(w=>w.id===id)).filter(Boolean)
 if(!items.length)items=d.painting.slice(0,5)
 if(!items.length){$('.showcase').textContent=d.quote[+en];return}
 slide=0
 $('.showcase').innerHTML=`<button class="stage" aria-label="${t('작품 확대','View artwork')}"></button>
 <div class="bar"><button class="caption" aria-live="polite"></button><div class="controls">${arrow('prev')}<span class="current">01</span><span class="track"><i></i></span><span class="total">${num(items.length)}</span>${arrow('next')}<button class="play"></button></div></div>
 <section class="motto">${icon('star')}<blockquote>${esc(d.quote[+en])}</blockquote></section>`
 $('.caption').onclick=$('.stage').onclick=()=>view(slide)
 $('.prev').onclick=()=>change(-1)
 $('.next').onclick=()=>change(1)
 $('.play').onclick=()=>{paused=!paused;play()}
 swipe($('.stage'),change)
 change(0)
}
function gallery(){
 const paint=page==='painting'
 items=d[page].filter(w=>!paint||(!year||(w.year||'?')===year)&&(!series||series===w.series))
 if(paint){
 items.sort((a,b)=>b.year.localeCompare(a.year))
 const filters=(values,active,key)=>`<div class="filters">${['',...values].map(v=>`<button class="${active===v?'active':''}" data-${key}="${esc(v)}">${v==='?'?t('연도 미상','Undated'):esc(v)||(key==='year'?'ALL':t('전체 연작','All series'))}</button>`).join('')}</div>`
 const groups=[...new Set(d.painting.map(w=>w.series).filter(Boolean))]
 $('#filters').innerHTML=filters([...new Set(d.painting.map(w=>w.year||'?'))].sort((a,b)=>(+b||0)-(+a||0)),year,'year')+(groups.length?filters(groups,series,'series'):'')
 $('#filters').onclick=e=>{let v=e.target.dataset;if('year'in v)year=v.year;else if('series'in v)series=v.series;else return;gallery()}
 }
 $('#'+page+' .grid').innerHTML=items.map((w,i)=>`<button class="tile" data-i="${i}"><span class="photo">${img(w,true)}</span><div class="art-name">${esc(w.title)}</div><div class="art-detail">${meta(w)}</div></button>`).join('')||t('해당 작품이 없습니다.','No works found.')
 $('#'+page+' .grid').onclick=e=>{let b=e.target.closest('button');if(b)view(+b.dataset.i)}
}

const all=s=>Array.from(document.querySelectorAll(s))
const paragraphs=txt=>txt.trim().split(/\n+/).map(p=>'<p>'+esc(p.trim())+'</p>').join('')
const socials=$('footer .social-icons').cloneNode(true)
const contactRows=all('#contact .contact-row')
const intro=$('#contact p').innerHTML
const globe=$('.globe'),languages=$('#languages')
function toggleLanguages(open){
 languages.hidden=!open
 globe.setAttribute('aria-expanded',String(open))
}
globe.onclick=()=>toggleLanguages(languages.hidden)
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
 if(!e.target.closest('.language-picker'))toggleLanguages(false)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!languages.hidden){toggleLanguages(false);globe.focus()}
})
function updateText(){
 document.documentElement.lang=en?'en':'ko'
 all('.language button').forEach(b=>{
  b.setAttribute('aria-pressed',b.lang===document.documentElement.lang)
  b.onclick=()=>{if(languages.contains(b)){toggleLanguages(false);globe.focus()}en=b.lang==='en';try{localStorage.setItem('lang',b.lang)}catch{} updateText();render()}
 })
 $('.english-intro').hidden=!en
 const [ph,bio,note]=en?d.english:d.bio
 $('#philosophy').innerHTML=paragraphs(ph)
 $('#biography').innerHTML=paragraphs(bio)
 $('#note').innerHTML=paragraphs(note)
 $('.profile h2').textContent=t('작가 철학','Artist Philosophy')
 $('#artist .prose h2').textContent=t('Artist Biography | 작가 소개','Artist Biography')
 $('#statement h2').textContent=t('Artist Statement | 작가노트','Artist Statement')
 $('#cv').textContent=t('CV | 작가 이력','CV')
 $('#career').innerHTML=d.cv.map(c=>'<h3>'+esc(en?c.head.split('|').pop():c.head)+'</h3>'+c.rows.map(row=>{
  let [date,...title]=row.split(' | ')
  return '<div class="cv-row"><span>'+esc(date)+'</span><span>'+esc(title.join(' | '))+'</span></div>'
 }).join('')).join('')
 $('#entries').innerHTML=d.story.map(s=>'<details><summary><time>'+esc(s.date)+'</time>'+esc(s.type)+' · '+esc(s.title)+'</summary><p>'+esc(s.body)+'</p></details>').join('')+
 '<a href="mailto:'+esc(d.email)+'?subject=Guestbook&body='+encodeURIComponent(t('필명\n감상\n공개 동의 여부','Pen name\nMessage\nPermission to publish'))+'">'+t('방명록 보내기','Send a guestbook message')+'</a><div class="muted">'+t('공개에 동의한 글만 작가가 확인 후 게시합니다.','Only messages with permission are published after review.')+'</div>'
 $('#contact p').innerHTML=t(intro,'For exhibitions, artwork inquiries and collaborations,<br>please get in touch below.')
 const [mail,phone,links,shop]=contactRows
 for(const [row,value,url] of [[mail,d.email,'mailto:'+d.email],[phone,d.phone,'tel:'+d.phone.replace(/[^\d+]/g,'')],[shop,t('마플샵','Marpple Shop'),d.links.Shop]]){
  row.hidden=!url||!value
  row.querySelector(row===shop?'a span':'a').textContent=value
  row.querySelector('a').href=url||''
 }
 const labels={Instagram:'인스타그램',TikTok:'틱톡',Facebook:'페이스북',Brunch:'브런치','E-mail':'메일'}
 for(const bar of all('.social-icons')){
  bar.replaceChildren()
  for(const [name,url] of Object.entries({...d.links,'E-mail':'mailto:'+d.email})){
   if(name==='Shop'||!url)continue
   let a=Array.from(socials.children).find(el=>el.title===name)?.cloneNode(true)
   if(!a){a=document.createElement('a');a.textContent='↗';a.title=name;a.ariaLabel=name}
   if(links.contains(bar)){
    const label=document.createElement('span')
    label.textContent=t(labels[name]||name,name)
    a.removeAttribute('aria-label')
    a.append(label)
   }
   a.href=url;bar.append(a)
  }
 }
}
const zoom=$('#imageZoom')
for(const b of all('.wingdy .zoom-trigger'))b.onclick=()=>{
 const photo=b.querySelector('img'),target=zoom.querySelector('img')
 target.src=photo.src;target.alt=photo.alt;zoom.showModal()
}
zoom.onclick=e=>{if(e.target===zoom||e.target.closest('button'))zoom.close()}
function render(){
 toggleLanguages(false)
 clearInterval(timer);serial++
 if(dialog.open)dialog.close()
 if(zoom.open)zoom.close()
 let [key,anchor]=location.hash.slice(1).split('/')
 const sections=all('main>section')
 page=sections.some(s=>s.id===key)?key:'home'
 for(const s of sections){
  s.hidden=s.id!==page
  for(const v of s.querySelectorAll('video')){if(s.hidden)v.pause();else v.preload='metadata'}
 }
 for(const a of all('nav a'))a.classList.toggle('active',a.hash==='#'+page)
 if(page==='home')home()
 if(page==='painting'||page==='character'){year=series='';gallery()}
 window.scrollTo(0,0)
 if(anchor==='cv'||anchor==='works')document.getElementById(anchor)?.scrollIntoView()
}
window.onhashchange=render
document.onkeydown=e=>{
 if(e.target.closest('video')||zoom.open)return
 const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
 if(dir&&dialog.open)view(pos+dir)
 else if(dir&&page==='home'&&items.length)change(dir)
}
for(const type of ['contextmenu','dragstart'])document.addEventListener(type,e=>{if(e.target.closest('img,.stage,.tile,.view'))e.preventDefault()})
updateText()
render()

// Check the published HTML on entry, return and while the page is visible.
if(location.protocol==='https:' && location.hostname==='agijagihan.github.io'){
 const current=document.querySelector('meta[name="release"]').content
 let checking=false
 async function checkRelease(){
  if(checking||document.hidden||navigator.onLine===false)return
  checking=true
  try{
   const response=await fetch('/?check='+Date.now(),{cache:'no-store'})
   if(!response.ok)return
   const next=(await response.text()).match(/<meta name="release" content="([0-9a-z]+)">/)?.[1]
   if(!next||next<=current||document.hidden||document.querySelector('dialog[open]')||
      Array.from(document.querySelectorAll('video')).some(v=>!v.paused))return
   const url=new URL(location.href)
   if(url.searchParams.get('v')===next)return
   url.searchParams.set('v',next)
   location.replace(url.href)
  }catch{/* Keep the current page usable when offline. */}
  finally{checking=false}
 }
 window.addEventListener('pageshow',checkRelease)
 document.addEventListener('visibilitychange',checkRelease)
 setInterval(checkRelease,60000)
}
