const d=window.portfolio,$=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const pages={artist:'Artist',statement:'Statement & CV',painting:'Painting',character:'Character',story:'Story',contact:'Contact'}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let en=localStorage.getItem('lang')==='en',page,items=[],pos=0,slide=0,paused=true,timer,year='',series='',serial=0
const t=(ko,eng)=>en?eng:ko
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icons={
Instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.6" r=".5"/>',
TikTok:'<path stroke-width="3" d="M14 3v13a5 5 0 1 1-5-5M14 3q1 6 7 6"/>',
Facebook:'<path fill="currentColor" d="M10 22V13H7V10H10V7Q10 2 15 2H18V5H16Q14 5 14 7V10H18L17 13H14V22Z"/>',
Brunch:'<path d="M13 2Q10 8 7 20M10 12C20 0 21 20 8 20" stroke-width="2"/>',
Email:'<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M2 6l10 8 10-8"/>',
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
 if(!items.length){main.textContent=d.quote[+en];return}
 slide=0
 main.innerHTML=`<button class="stage" aria-label="${t('작품 확대','View artwork')}"></button>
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
 const filters=(values,active,key)=>`<div class="filter">${['',...values].map(v=>`<button class="${active===v?'active':''}" data-${key}="${esc(v)}">${v==='?'?t('연도 미상','Undated'):esc(v)||(key==='year'?'All':t('전체 연작','All series'))}</button>`).join('')}</div>`
 const groups=[...new Set(d.painting.map(w=>w.series).filter(Boolean))]
 $('#filters').innerHTML=filters([...new Set(d.painting.map(w=>w.year||'?'))].sort((a,b)=>(+b||0)-(+a||0)),year,'year')+(groups.length?filters(groups,series,'series'):'')
 $('#filters').onclick=e=>{let v=e.target.dataset;if('year'in v)year=v.year;else if('series'in v)series=v.series;else return;gallery()}
 }
 $('.grid').innerHTML=items.map((w,i)=>`<button class="tile" data-i="${i}"><span>${img(w,true)}</span>${esc(w.title)}<small>${meta(w)}</small></button>`).join('')||t('해당 작품이 없습니다.','No works found.')
 $('.grid').onclick=e=>{let b=e.target.closest('button');if(b)view(+b.dataset.i)}
}
function content(){
 let [ph,bio,note]=(en?d.english:d.bio).map(esc)
 switch(page){
 case 'artist':return `<div class="narrow"><div class="profile"><img src="art/1.webp" alt="한연진"><div><div class="label">Painter · Republic of Korea</div><h2>HAN YEON JIN</h2>한연진 &nbsp; / &nbsp; agijagiHAN (아기자기한)<h3 style="margin:32px 0 12px">${t('작가 철학','Philosophy')}</h3><p class="copy">${ph}</p></div></div><div class="prose"><h2>Artist Biography</h2><p class="copy">${bio}</p><a class="more" href="#statement">Statement & CV &nbsp; →</a></div></div>`
 case 'statement':return `<div class="narrow"><a href="#statement/cv" class="more">${t('작가 이력 보기','View CV')} ↓</a><div class="prose"><h2>Artist Statement</h2><p class="copy">${note}</p></div><h2 id="cv">Curriculum Vitae</h2>${d.cv.map((c,i)=>`<details ${i?'':'open'}><summary>${esc(en?c.head.split('|').pop():c.head)}</summary>${c.rows.map(row=>{let [date,...title]=row.split(' | ');return `<p><time>${esc(date)}</time>${esc(title.join(' | '))}</p>`}).join('')}</details>`).join('')}</div>`
 case 'painting':return '<div id="filters"></div><div class="grid"></div>'
 case 'character':return `<div class="narrow"><a href="#character/works" class="more">Illustrations ↓</a><img width="2100" src="art/wingdy.webp" alt="행복한 꿈의 요정 윙디와 친구들 캐릭터 스토리 · Wingdy, Berry & Topping">${en?'<p class="copy">A jealous rain cloud sends Wingdy, a little dream fairy, tumbling down to Earth. With Topping, a lost Christmas toy, and Berry, a teddy bear waiting for children long grown up, Wingdy sets out to bring dreams and hope to others. Along the way the three friends learn to love themselves.</p>':''}</div><h2 id="works">Illustrations</h2><div class="grid"></div>`
 case 'story':return `<div class="narrow">${d.story.map(s=>`<details><summary><span><small class="note">${esc(s.date)} · ${esc(s.type)}</small>${esc(s.title)}</span></summary><p>${esc(s.body)}</p></details>`).join('')}<h2>Guestbook</h2>${t('감상과 공개용 필명을 이메일로 보내주세요. 공개에 동의한 글만 작가가 확인 후 게시합니다.','Send a note with a pen name. Only approved messages with permission will be published.')}<br><a class="more" href="mailto:${esc(d.email)}?subject=Guestbook&body=${encodeURIComponent(t('필명\n감상\n공개 동의 여부','Pen name\nMessage\nPermission to publish'))}">${t('방명록 보내기','Send a note')} ↗</a></div>`
 case 'contact':return `<div class="contact"><h2>Exhibitions · Artwork Inquiries · Collaborations</h2><p>${t('전시, 작품 구매 및 협업 관련 문의는 아래 연락처로 부탁드립니다.','Please get in touch for exhibitions, acquisitions and collaborations.')}</p><br>${Object.entries({'E-mail':'mailto:'+d.email,Phone:'tel:'+d.phone,...d.links}).map(([key,url])=>`<div class="row">${esc(key)}<a href="${esc(url)}">${esc(url.startsWith('http')?(key==='Shop'?'Marpple Shop':url.split('/').pop()):url.split(':')[1])} ↗</a></div>`).join('')}</div>`
 }
}
function menu(open){$('#nav').classList.toggle('open',open);$('#menu').ariaExpanded=String(open)}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'))
function render(){
 clearInterval(timer);serial++;menu(false)
 if(dialog.open)dialog.close()
 let [key,anchor]=location.hash.slice(1).split('/')
 page=Object.hasOwn(pages,key)?key:'home'
 document.documentElement.lang=en?'en':'ko'
 document.title=(pages[page]?pages[page]+' — ':'')+'한연진 HAN YEON JIN · agijagiHAN'
 $('#nav').innerHTML=Object.entries(pages).map(([k,v])=>`<a class="${page===k?'active':''}" href="#${k}">${v}</a>`).join('')
 document.querySelectorAll('.langs button').forEach(b=>{b.classList.toggle('active',b.lang===document.documentElement.lang);b.onclick=()=>{en=b.lang==='en';localStorage.setItem('lang',b.lang);route()}})
 if(page==='home')home()
 else{
 main.innerHTML=`<section class="page"><h1>${pages[page]}</h1>${content()}</section>`
 if(['painting','character'].includes(page)){year=series='';gallery()}
 }
 $('footer').innerHTML=`<div class="icons">${Object.entries({...d.links,Email:'mailto:'+d.email}).filter(([k])=>k!=='Shop').map(([k,u])=>`<a href="${esc(u)}" title="${esc(k)}" aria-label="${esc(k)}">${icon(k)}</a>`).join('')}</div>All artworks © HAN YEON JIN All rights reserved.<br>${t('작품의 무단 복제 및 사용을 금합니다.','Unauthorized reproduction or use is prohibited.')}`
 window.scrollTo(0,0)
 if(anchor==='cv'||anchor==='works'){const target=document.getElementById(anchor);target?.scrollIntoView();if(anchor==='works')$('.narrow img')?.addEventListener('load',()=>target?.scrollIntoView(),{once:true})}
}
function route(){
 if(document.startViewTransition&&!reduced.matches)document.startViewTransition(render)
 else render()
}
window.onhashchange=route
document.onclick=e=>{if(e.target.closest('a'))menu(false)}
document.onkeydown=e=>{
 if(e.key==='Escape')menu(false)
 const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
 if(dir&&dialog.open)view(pos+dir)
 else if(dir&&page==='home'&&items.length)change(dir)
}
for(let type of ['contextmenu','dragstart'])document.addEventListener(type,e=>{if(e.target.closest('img,.stage,.tile,.view'))e.preventDefault()})
render()
