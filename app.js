const d=window.portfolio,$=s=>document.querySelector(s),dialog=$('dialog[aria-label]')
let en=false
try{en=localStorage.getItem('lang')==='en'}catch{}
let page,items=[],pos=0,year='',series='',slide=0,serial=0
const t=(ko,eng)=>en?eng:ko
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icons={
close:'<path d="M3 3L21 21M3 21L21 3"/>',
star:'<path d="M12 0Q13 11 22 12Q13 13 12 24Q11 13 2 12Q11 11 12 0M20 1Q20 5 24 5Q20 5 20 9Q20 5 16 5Q20 5 20 1"/>'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24">${icons[k]||'<path d="M3 21L20 4M5 4H20V19"/>'}</svg>`
const arrow=dir=>`<button class="round-arrow ${dir}" type="button" aria-label="${dir==='prev'?t('이전 작품','Previous'):t('다음 작품','Next')}"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" stroke="#888" stroke-width="1" fill="none"/><path d="M10 7.5 14.5 12 10 16.5" stroke="#292929" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button>`
const sold=w=>w.sold?'<span class="sold">SOLD</span>':'<span class="sold sold-empty" aria-hidden="true">SOLD</span>'
const soldDot=w=>w.sold?'<span class="sold-dot" role="img" aria-label="'+t('판매완료','Sold')+'"></span>':''
const asset=(w,p='')=> (d.artBase||'art/')+p+w.id+'.webp'
const detail=w=>asset(w)
const thumbPercent=value=>Number.isInteger(value)&&value>=0&&value<=100?value:50
// Only request gallery images within roughly one row of the viewport.
const thumbObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!target.isConnected||!target.dataset.thumbSrc)continue
  thumbObserver.unobserve(target)
  target.src=target.dataset.thumbSrc
  delete target.dataset.thumbSrc
 }
},{rootMargin:'200px 0px'}):null
const img=(w,thumb=false)=>{
 const edge=artworkEdgeColumns(w.id,thumb&&w.thumbUseDetail!==true)
 const crop=thumb?artworkThumbCrop(w.id,thumbPercent(w.thumbX),thumbPercent(w.thumbY)):null
 return `<img draggable="false" ${edge?`data-edge-right="${edge}"`: ''} ${thumb?`loading="lazy" style="object-position:${thumbPercent(w.thumbX)}% ${thumbPercent(w.thumbY)}%${crop?';'+crop:''}"` : ''} ${thumb&&thumbObserver?'data-thumb-src':'src'}="${esc(thumb&&w.thumbUseDetail!==true?asset(w,'t'):detail(w))}" alt="${esc(w.title||t('작품','Artwork'))}">`
}
const meta=w=>{
 const medium=page==='character'&&w.medium==='Colored Pencil'?'':w.medium
 const size=page==='character'?'':w.size
 return [w.year,size,medium].filter(Boolean).map(esc).join(' · ')
}
const detailMeta=w=>{
 const fields=[w.year,w.size,w.medium].filter(Boolean)
 const lines=fields.map(value=>'<span>'+esc(value)+'</span>').join('')
 return '<small class="note desktop-meta">'+meta(w)+'</small><small class="note mobile-meta">'+lines+'</small>'
}
const num=i=>String(i).padStart(2,'0')
function swipe(el,move){
 let x,y
 el.ontouchstart=e=>{x=e.touches.length===1?e.touches[0].clientX:null;y=e.touches[0].clientY}
 el.ontouchmove=e=>{if(e.touches.length>1)x=null}
 el.ontouchend=e=>{const a=e.changedTouches[0],dx=a.clientX-x
 if(x!==null&&Math.abs(dx)>Math.max(45,Math.abs(a.clientY-y)*1.5))move(dx<0?1:-1)}
}
function artworkURL(work){
 const address=new URL(location.href)
 address.search=''
 const section=page==='character'?'character':'painting'
 address.hash=section+'/work/'+work.id
 return address.href
}
async function copyArtworkLink(work,button){
 const address=artworkURL(work)
 const status=button.nextElementSibling
 clearTimeout(status.dismissTimer)
 try{
  await navigator.clipboard.writeText(address)
  status.textContent=t('이제 카톡이나 메시지에 붙여넣을 수 있어요.','Link copied. Paste it into a message to share.')
  status.dismissTimer=setTimeout(()=>{status.textContent=''},6500)
 }catch{
  const field=document.createElement('input')
  field.type='text';field.readOnly=true;field.value=address
  const label=t('아래 주소를 선택해 복사하세요.','Copy the selected address.')
  field.setAttribute("aria-label",label)
  field.onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()}
  status.replaceChildren(label,field)
  field.focus();field.select()
 }
}
let viewRequest=0
async function view(i){
 const request=++viewRequest
 const target=(i+items.length)%items.length
 const w=items[target]
 const wasOpen=dialog.open
 if(matchMedia('(max-width:700px)').matches){
  const ready=new Image()
  ready.src=detail(w)
  try{await ready.decode()}catch{/* Keep the normal image fallback on load failure. */}
  if(request!==viewRequest||dialog.open!==wasOpen||items[target]!==w)return
 }
 pos=target
 if(!dialog.open)dialog.showModal()
 $('.viewer').innerHTML=`<div class="tools">${num(pos+1)} / ${num(items.length)}<span class="share-controls"><button type="button" class="share-work" aria-live="polite">${t('작품 링크 복사','Copy artwork link')}</button><span class="share-status" role="status"></span></span><button class="close" aria-label="Close">${icon('close')}</button></div><div class="view">${img(w)}</div><div class="bar">${arrow('prev')}<div>${esc(w.title)}${detailMeta(w)}${sold(w)}${w.description?`<small class="work-description">${esc(w.description)}</small>`:''}</div>${arrow('next')}</div>`
 $('.share-work').onclick=e=>copyArtworkLink(w,e.currentTarget)
 const area=$('.view')
 $('.close').onclick=()=>dialog.close()
 $('.close').focus()
 $('.viewer .prev').onclick=()=>view(pos-1)
 $('.viewer .next').onclick=()=>view(pos+1)
 swipe(area,n=>view(pos+n))
}
function change(n){
 let stage=$('.stage'),token=++serial
 slide=(slide+n+items.length)%items.length
 let w=items[slide],el=new Image()
 el.src=detail(w);el.alt=w.title
 const show=()=>{
 if(token!==serial||!stage.isConnected)return
 stage.classList.toggle('reverse',n<0)
 while(stage.children.length>1)stage.firstChild.remove()
 el.className=stage.childElementCount?(n<0?'backward':'forward'):'first'
 stage.append(el)
 $('.slide-announcement').textContent=[w.title,w.year].filter(Boolean).join(' · ')
 $('.current').textContent=num(slide+1)
 $('.track i').style.width=100*(slide+1)/items.length+'%'
 }
 el.decode().then(show,show)
}
function home(){
 items=d.featured.map(id=>d.painting.find(w=>w.id===id)).filter(Boolean).slice(0,5)
 if(!items.length)items=d.painting.slice(0,5)
 if(!items.length){$('.showcase').textContent=d.quote[+en];return}
 slide=0
 $('.showcase').innerHTML=`<button class="stage" aria-label="${t('회화 목록 보기','View paintings')}"></button>
 <div class="bar"><span class="slide-announcement" aria-live="polite"></span><div class="controls">${arrow('prev')}<span class="current">01</span><span class="track"><i></i></span><span class="total">${num(items.length)}</span>${arrow('next')}</div></div>
 <section class="motto"><blockquote>${en?esc(d.quote[1]):esc(d.quote[0]).replace('탐구하며, 보이지','탐구하며, <br class="mobile-break">보이지')}</blockquote></section>`
 $('.stage').onclick=()=>{location.hash='painting'}
 $('.prev').onclick=()=>change(-1)
 $('.next').onclick=()=>change(1)
 change(0)
}
function applyAllOrder(works,order){
 if(!Array.isArray(order)||!order.length)return works
 const ranks=new Map(order.map((id,i)=>[id,i]))
 return works.sort((a,b)=>(ranks.get(a.id)??order.length)-(ranks.get(b.id)??order.length))
}
function revealYear(){
 const strip=$('.year-strip')
 if(!strip?.clientWidth)return
 const active=strip.querySelector('.active')
 if(!active){strip.scrollLeft=0;return}
 const left=active.offsetLeft-strip.scrollLeft
 if(left<0)strip.scrollLeft=active.offsetLeft
 else if(left+active.offsetWidth>strip.clientWidth)strip.scrollLeft+=left+active.offsetWidth-strip.clientWidth
}
window.addEventListener('resize',revealYear)
const illustrationTitles={
 12:'Wingdy, the Fairy of Happy Dreams',23:'Christmas for Everyone',30:'Wingdy’s Kingdom in the Clouds',32:'Wingdy’s Ordeal',33:'My Star',34:'A Vegetable Voyage into Space',35:'The Gingerbread House',36:'The Ladybug Sled',37:'A Rainy-Day Picnic',13:'Tree Planting Day',14:'The Clown',15:'Nap Time',16:'Berry’s Mistake',17:'The Taste of an Apple',18:'A Whale’s Dream',19:'A Cup of Coffee',20:'A Sweet, Cool Summer',21:'Trick or Treat!',22:'A Charming Magic Show',24:'Riding a Paintbrush',25:'A Concert in a Dream',26:'The Road to Dreamland',27:'Gimbap Is Delicious',28:'A Rabbit’s Dream',29:'A Meeting in the Moonlight',31:'A Romance of Flowers and Butterflies',38:'Wingdy and Friends in Winter',39:'Wingdy and Friends Get Ready for Christmas'
}
const storyEnglish=[
 'High above the world we live in, beyond the far reaches of the sky, lies a kingdom hidden in the clouds.',
 'When everyone falls asleep, the guardian angels who live there come down to the clouds and get busy.<br>One day, Wingdy, the youngest of the angels and the fairy of dreams, was taking a blissful nap in Mother Cloud’s arms.',
 'Jealous of the sight, a wicked dark cloud played a trick on Wingdy, who tumbled down to the human world with the rain...',
 'In this unfamiliar world, Wingdy happened to meet two toys, Topping and Berry, each with a story to tell.',
 'After much thought, the three decided to set out together on a journey of dreams,',
 'seeking out those in need of dreams and hope and bringing them small moments of happiness and good fortune.',
 'Smaller than the other siblings, with delicate wings and a body that never grew beyond infancy, Wingdy had been unable to love that small, unchanging self.',
 'But through many adventures and challenges with friends, Wingdy discovered a hidden potential,',
 'gradually learning to find self-understanding and self-love.<br><span class="story-break">Three friends, each carrying a different story and a different hurt, grow together as they discover the world.</span>',
 'And so begins the journey of dreams for Wingdy and friends.'
]
const peopleEnglish=[
 ['Wingdy, the Fairy of Happy Dreams','A dream fairy who shares happy dreams from atop the clouds.<br>A round tummy, plump bottom, plump cheeks and a round face give Wingdy a distinctive charm.<br>Wisps of hair change with each emotion, and a tiny pair of cloud wings can be taken on and off.<br>Wingdy can become anything and travel anywhere, yet at first knows nothing of these remarkable powers.<br>Travelling with Topping and Berry, Wingdy grows in spirit and gradually discovers the boundless possibilities within.'],
 ['Berry, Gentle and Considerate','Berry was a teddy bear who received all the love in the children’s secret hideout.<br>As time passed, the children grew up and left home one by one, leaving Berry alone in the empty hideout.<br>Lost in memories and longing, Berry waited endlessly for the children.<br>Then, as if by a miracle, Topping and Wingdy appeared, and Berry found happiness again.'],
 ['Topping, the Lovable Little Rascal','Topping was one of Santa’s many Christmas presents.<br>On Christmas Day, Topping slipped through a little hole in the gift sack and was accidentally left behind.<br>Never having been loved, Topping struggles to express feelings and can be aloof and easily jealous.<br>Yet Topping is always cheerful and full of energy.<br>Living with friends, Topping gradually learns to get along with others and share in their lives.']
]
const localizedElements=new Map()
function localized(el,english){
 if(!localizedElements.has(el))localizedElements.set(el,el.innerHTML)
 el.innerHTML=en?english:localizedElements.get(el)
}
function characterText(){
 $('.character-tabs').ariaLabel=t('캐릭터','Character')
 for(const link of all('[data-character-tab]'))link.textContent=t(link.dataset.ko,link.dataset.en)
 localized($('.wingdy-story h2'),'The Story of Wingdy &amp; Friends')
 all('.wingdy-story h2 ~ p').slice(0,10).forEach((p,i)=>localized(p,storyEnglish[i]))
 localized($('#panel-people h2'),'Meet the Characters')
 all('.wingdy-person').forEach((row,i)=>{
  const [title,body]=peopleEnglish[i]
  localized(row.querySelector('h3'),title)
  localized(row.querySelector('p'),body)
  row.querySelector('img').alt=row.querySelector('h3').textContent
 })
 localized($('#panel-works h2'),'Colored Pencil Illustrations')
 localized($('#panel-digital h2'),'Digital')
 const films=all('.video-grid figure')
 const more=$('.digital-more')
 const batch=4
 function showFilms(count){
  films.forEach((item,i)=>item.hidden=i>=count)
  more.hidden=count>=films.length
  more.textContent=t('더 보기','View more')
  more.onclick=()=>showFilms(count+batch)
 }
 showFilms(more.dataset.ready?Math.max(batch,films.filter(item=>!item.hidden).length):batch)
 more.dataset.ready="true"
 for(const fig of films){
  const caption=fig.querySelector('figcaption')
  const label=fig.dataset.titleEn||{'media/haechi.mp4':'Happy Haechi','media/dragon.mp4':'May Everything Go Well'}[fig.querySelector('video').dataset.src]
  if(label&&caption)localized(caption,esc(label))
  const watch=fig.querySelector('.watch')
  if(watch&&caption)watch.ariaLabel=t('영상 재생','Play video')+' · '+caption.textContent
 }
}
function characterSection(anchor){
 const active=anchor==='work'?'works':anchor||'story'
 const links=all('[data-character-tab]')
 const selected=links.find(a=>a.dataset.characterTab===active)||links[0]
 for(const a of links){
  document.getElementById(a.getAttribute('aria-controls')).hidden=a!==selected
  if(a===selected)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 return selected.dataset.characterTab
}
function tileTitle(title){
 const match=title?.match(/^(.+?)\s+(\([A-Za-z].*\))$/)
 return match?esc(match[1])+' <span class="title-en">'+esc(match[2])+'</span>':esc(title)
}

function gallery(){
 const paint=page==='painting'
 items=d[page].filter(w=>!paint||(!year||(w.year||'?')===year)&&(!series||series===w.series))
 if(!paint&&en)items=items.map(w=>({...w,title:w.titleEn||illustrationTitles[w.id]||w.title}))
 if(paint){
 items.sort((a,b)=>b.year.localeCompare(a.year))
 if(!year&&!series)applyAllOrder(items,d.paintingAllOrder)
 const filters=(values,active,key)=>`<div class="filters filters-${key}">${['',...values].map(v=>`<button class="${active===v?'active':''}" aria-pressed="${active===v}" data-${key}="${esc(v)}">${v==='?'?t('연도 미상','Undated'):esc(v)||(key==='year'?'ALL':t('전체 연작','All series'))}</button>`).join('')}</div>`
 const groups=[...new Set(d.painting.map(w=>w.series).filter(Boolean))]
 const lastOffset=$('.year-strip')?.scrollLeft||0
 $('#filters').innerHTML=filters([...new Set(d.painting.map(w=>w.year||'?'))].sort((a,b)=>(+b||0)-(+a||0)),year,'year')+(groups.length?filters(groups,series,'series'):'')
 const strip=document.createElement('div')
 strip.className='year-strip'
 strip.append(...document.querySelectorAll('.filters-year button:not(:first-child)'))
 $('.filters-year').append(strip)
 strip.scrollLeft=lastOffset
 revealYear()
 $('#filters').onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const {dataset}=button
  const filter='year' in dataset?'year':'series'
  if(filter==='year')year=dataset.year
  else series=dataset.series
  const restoreFocus=button===document.activeElement
  gallery()
  if(restoreFocus)$('#filters button.active[data-'+filter+']')?.focus({preventScroll:true})
 }
 }
 const grid=$('#'+page+' .grid')
 grid.nextElementSibling?.matches('.more')&&grid.nextElementSibling.remove()
 thumbObserver?.disconnect()
 grid.replaceChildren()
 const more=document.createElement('button')
 more.className='more'
 grid.after(more)
 let offset=0
 function batch(){
 const start=offset
 grid.insertAdjacentHTML('beforeend',items.slice(start,start+12).map((w,j)=>`<button class="tile" data-i="${start+j}"><span class="photo">${img(w,true)}</span><div class="art-name">${soldDot(w)}${tileTitle(w.title)}</div>${paint?'':'<div class="art-detail">'+meta(w)+'</div>'}</button>`).join('')||t('해당 작품이 없습니다.','No works found.'))
 if(thumbObserver)for(const image of grid.querySelectorAll('img[data-thumb-src]'))thumbObserver.observe(image)
 offset=Math.min(start+12,items.length)
 if(offset===items.length)more.remove()
 else more.textContent=t('더 보기','View more')+'  ·  '+offset+' / '+items.length
 if(start)grid.children[start].focus({preventScroll:true})
 }
 more.onclick=batch;batch()
 $('#'+page+' .grid').onclick=e=>{let b=e.target.closest('button');if(b)view(+b.dataset.i)}
}

const all=s=>Array.from(document.querySelectorAll(s))
const paragraphs=txt=>txt.trim().split(/\n+/).map(p=>'<p>'+esc(p.trim())+'</p>').join('')
const socials=$('footer .social-icons').cloneNode(true)
const contactArea=$('#contact')
const message=contactArea.querySelector('.contact-message-text')||contactArea.querySelector('p')
const intro=message?.textContent||''
const globe=$('.globe'),languages=$('#languages')
const menuToggle=$('.menu-toggle')
function setMenu(open){
 menuToggle.setAttribute('aria-expanded',String(open))
 if(open)toggleLanguages(false)
}
menuToggle.onclick=()=>setMenu(menuToggle.getAttribute('aria-expanded')!=='true')
// Commit mobile navigation and collapse the menu in the same paint.
$('header').addEventListener('click',event=>{
 const link=event.target.closest('a[href^="#"]')
 if(!link||!matchMedia('(max-width:700px)').matches||event.defaultPrevented||
    event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
 if(link.hash!==location.hash){
  history.pushState(null,'',link.hash)
  render()
 }
 event.preventDefault()
 setMenu(false)
 window.scrollTo(0,0)
})
document.addEventListener('click',event=>{
 if(!menuToggle.contains(event.target))setMenu(false)
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&menuToggle.getAttribute('aria-expanded')==='true'){
  setMenu(false)
  menuToggle.focus()
 }
})
matchMedia('(max-width:700px)').addEventListener('change',()=>setMenu(false))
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
let posts=null
async function loadPosts(){
 if(posts||location.protocol==='file:')return
 try{
 const response=await fetch('stories.json',{cache:'no-cache'})
 if(!response.ok)throw Error()
 const result=await response.json()
 if(Array.isArray(result)){posts=result;updateText()}
 }catch{if(page==='story')$('#entries').insertAdjacentText('afterbegin',t('새 글을 불러오지 못했습니다. ','Unable to load recent posts. '))}
}
const proseScreen=matchMedia('(max-width:700px)')
proseScreen.addEventListener('change',()=>updateText())
function updateText(){
 document.documentElement.lang=en?'en':'ko'
 $('.artist-tabs').setAttribute('aria-label',t('작가 정보','Artist information'))
 $('[data-artist-tab="bio"]').textContent=t('작가 소개','Biography')
 $('[data-artist-tab="statement"]').textContent=t('작가 노트','Statement')
 $('[data-artist-tab="cv"]').textContent=t('작가 이력','CV')
 all('.language button').forEach(b=>{
  b.setAttribute('aria-pressed',b.lang===document.documentElement.lang)
  b.onclick=()=>{if(languages.contains(b)){toggleLanguages(false);globe.focus()}en=b.lang==='en';try{localStorage.setItem('lang',b.lang)}catch{} updateText();render()}
 })
 characterText()
 const languageKey=en?'english':'bio'
 const spacing=d.artistSpacing?.[proseScreen.matches?'mobile':'desktop']?.[languageKey]
 const lineBreaks={...d.artistLineBreaks?.[languageKey]}
 const [ph,bio,note]=d[languageKey].map((text,i)=>{
  const custom=spacing?.[i]
  const use=typeof custom==='string' && custom.replace(/[ \n]/g,'')===text.replace(/[ \n]/g,'')
  if(i<3) $(['#philosophy','#biography','#note'][i]).classList.toggle('custom-spacing',use)
  if(use) lineBreaks[i]=true
  return use?custom:text
 })
 const artistText=(index,text,legacy)=>lineBreaks?.[index]?
  '<div class="artist-plain-text">'+esc(text)+'</div>':legacy(text)
 if(lineBreaks?.[0]){
  $('#philosophy').innerHTML='<div class="artist-plain-text">'+ph.split(/\n{2,}/).map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>'
 }else{
 $('#philosophy').innerHTML=artistText(0,ph,text=>esc(text.trim().replace(/\s*\n\s*/g,' ')))
 }
 for(const [index,selector,text] of [[1,'#biography',bio],[2,'#note',note]]){
  const markup=artistText(index,text,paragraphs)
  $(selector).innerHTML=lineBreaks?.[index]?markup.replace(/\n{2,}/g,'<span class="paragraph-space">$&</span>'):markup
 }
 const history=d.noteHistory||[]
 $('#noteArchive').innerHTML=history.length?'<details><summary>'+t('이전 작가 노트 보기','Previous statements')+'</summary>'+history.map(w=>'<details><summary>'+esc(w.label)+'</summary>'+(w.lineBreaks?.[en?'en':'ko']?'<div class="artist-plain-text">'+esc(en?w.en:w.ko)+'</div>':paragraphs(en?w.en:w.ko))+'</details>').join('')+'</details>':''

 $('#artist .prose h2').innerHTML=en?'Artist Biography':'작가 소개 <span class="english-subtitle">Artist Biography</span>'
 $('#artist-statement h2').innerHTML=en?'Artist Statement':'작가 노트 <span class="english-subtitle">Artist Statement</span>'
 $('#cv').innerHTML=en?'Curriculum Vitae':'작가 이력 <span class="english-subtitle">Curriculum Vitae</span>'
 $('#career').innerHTML=d.cv.map(c=>'<div class="cv-group"><h3>'+esc(en?c.head.split('|').pop():c.head).replace(/\s*\|\s*(.*)$/,'<small>$1</small>')+'</h3><div>'+c.rows.map(row=>{
  let [date,...title]=row.split(' | ')
  const entry=title.join(' | ')
  const primary=entry.match(/^.*?》/)?.[0] ||
   (/전시|개인전|단체전|아트페어|Exhibitions|Art Fairs/i.test(c.head)
    ?entry.split(/, | \(|(?<=아트북 전시) /)[0]
    :entry.split(/(?<=상|입선|특선), |(?<=특별상)(?=\()/)[0])
  const suffix=entry.slice(primary.length)
  const extra=proseScreen.matches?suffix.replace(/^\s*,\s*/,''):suffix
  return '<div class="cv-row"><span>'+esc(date)+'</span><span><strong>'+esc(primary)+'</strong>'+(extra?'<small>'+esc(extra)+'</small>':'')+'</span></div>'
 }).join('')+'</div></div>').join('')
 const records=(posts||[]).map(w=>en?{...w,title:w.titleEn||w.title,body:w.bodyEn||w.body}:w)

 const newsDateKey=value=>{const m=String(value||'').match(/^(\d{4})[./-](\d{1,2})(?:[./-](\d{1,2}))?/);return m?Number(m[1])*10000+Number(m[2])*100+Number(m[3]||0):0}
 const noticeSort=(a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||newsDateKey(b.date)-newsDateKey(a.date)
 const notices=records.filter(w=>w.section==='notice'&&(!w.mobileOnly||proseScreen.matches)).sort(noticeSort)
 const noticeArea=$('#news-notices'),noticeList=$('#notice-list'),noticeMore=$('#notice-more')
 noticeArea.hidden=false
 noticeList.replaceChildren()
 let noticeShown=Math.min(3,notices.length)
 const drawNotices=()=>{
  const slice=notices.slice(0,noticeShown)
  noticeList.innerHTML=slice.map(s=>{
   const url=/^https?:\/\//i.test(s.link||'')?s.link:''
   if(!s.body&&!url)return '<div class="news-notice schedule">'+esc(s.title)+'</div>'
   return '<details class="news-notice"><summary><span class="notice-title">'+(s.pinned?'<span class="notice-pin">'+t('고정','Pinned')+'</span>':'')+esc(s.title)+'</span><time class="notice-date">'+esc(s.date)+'</time></summary>'+(s.body?'<div class="notice-body">'+esc(s.body)+'</div>':'')+(url?'<div class="notice-body"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+t('자세히 보기','Read more')+'</a></div>':'')+'</details>'
  }).join('')
  if(!notices.length&&posts)noticeList.textContent=t('현재 소식이 없습니다.','There is no news at the moment.')
  noticeMore.hidden=noticeShown>=notices.length
 }
 drawNotices()
 noticeMore.textContent=t('더보기 +','Show more +')
 noticeMore.onclick=()=>{noticeShown=Math.min(noticeShown+3,notices.length);drawNotices()}
 $('#news-notices .news-section-title').innerHTML=t('공지 사항 <span>Notice</span>','Notice')
 $('#artist-news .news-section-title').innerHTML=t('작가 소식 <span>Artist News</span>','Artist News')
 const news=records.filter(w=>w.section!=='notice'&&w.type!=='방명록')
 news.sort((a,b)=>newsDateKey(b.date)-newsDateKey(a.date))
 const categoryLabels={
  '전시':['전시소식','Exhibition'], '개인전':['전시소식','Exhibition'], '단체전':['전시소식','Exhibition'], '미술관 초대전':['전시소식','Exhibition'],
  '수상·작가 선정':['수상·선정 소식','Awards & selection'], '기업·기관 협업':['협업 소식','Collaborations'], '아트북·출판':['출판 소식','Publications'], '언론·인터뷰':['보도·인터뷰','Press & interviews'], '기타 소식':['기타사항','Other news']
 }
 const renderCards=(items)=>{
  const area=$('#artist-news'),section=$('#entries');area.hidden=!items.length;section.replaceChildren()
  const grid=document.createElement('div');grid.className='news-grid'
  grid.innerHTML=items.map(s=>{
  const url=/^https?:\/\//i.test(s.link||'')?s.link:'',photos=(s.photos||[]).filter(p=>/^media\/stories\/[a-z0-9-]+\.(webp|jpg)$/.test(p)),showImage=s.format!=='text'&&photos.length>0
  const linkLabel=(categoryLabels[s.type]||['작가소식','Artist news'])[en?1:0]
  const image=showImage?'<button class="news-image-button" type="button" aria-label="'+esc(s.title)+t(' 전체 이미지 보기',' — View full image')+'"><img class="news-thumb'+(photos[0].includes('hyehwa-art-fair')?' news-thumb-hyehwa':'')+'" loading="lazy" draggable="false" alt="'+esc(s.title)+'" src="'+photos[0]+'"></button>':'<div class="news-image-placeholder" aria-hidden="true"></div>'
  return '<article class="news-card">'+image+'<div class="news-copy"><time class="news-date">'+esc(s.date)+'</time><h2>'+esc(s.title)+'</h2>'+(s.body?'<p class="news-body">'+esc(s.body)+'</p>':'')+(url?'<a class="news-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+linkLabel+'</a>':'')+'</div></article>'
  }).join('')
  section.append(grid)
  let shown=3;const cards=[...grid.children];cards.slice(shown).forEach(card=>card.hidden=true)
  if(cards.length>shown){const more=document.createElement('button');more.className='news-more';more.type='button';more.textContent=t('더보기 +','Show more +');more.onclick=()=>{const next=shown+3;cards.slice(shown,next).forEach(card=>card.hidden=false);shown=next;if(shown>=cards.length)more.remove()};section.append(more)}
 }
 renderCards(news)
 const newsDialog=$('#newsImageDialog'),largeNewsImage=newsDialog.querySelector('img')
 all('#entries .news-image-button').forEach(button=>button.onclick=()=>{const thumb=button.querySelector('img');largeNewsImage.src=thumb.src;largeNewsImage.alt=thumb.alt;newsDialog.showModal();document.documentElement.classList.add('news-image-open')})
 $('#newsImageClose').onclick=()=>newsDialog.close()
 newsDialog.onclick=e=>{if(e.target===newsDialog)newsDialog.close()}
 newsDialog.onclose=()=>document.documentElement.classList.remove('news-image-open')
 if(message)message.innerHTML=t(esc(intro).replace(' DM이나',' <br class="contact-break">DM이나'),'For exhibitions, artwork purchases, collaborations, and commissions, please contact me by DM, email, or phone.')
 const mail=contactArea.querySelector('.contact-email,a[href^="mailto:"]')
 const phone=contactArea.querySelector('.contact-phone,a[href^="tel:"]')
 for(const [link,value,url] of [[mail,d.email,'mailto:'+d.email],[phone,d.phone,'tel:'+d.phone.replace(/[^\d+]/g,'')]]){
  if(!link)continue
  link.hidden=!value;link.href=url
  const address=link.querySelector('.contact-email-address')
  if(address){
   address.textContent=value
   const envelope=socials.querySelector('a[title="E-mail"] svg')?.cloneNode(true)
   if(envelope)link.querySelector('.contact-mail-icon').replaceChildren(envelope)
  }else link.textContent=value
 }
 const {Shop,...socialLinks}=d.links
 const footer=$('footer .social-icons')
 footer.replaceChildren()
 for(const [name,url] of Object.entries({...socialLinks,'E-mail':d.email?'mailto:'+d.email:''})){
  if(!url)continue
  const anchor=Array.from(socials.children).find(el=>el.title===name)?.cloneNode(true)||document.createElement('a')
  anchor.href=url;anchor.title=name
  if(!anchor.childElementCount)anchor.textContent=name
  footer.append(anchor)
 }
 const channels=contactArea.querySelector('.contact-channel-links')
 if(channels){
  const labels={Instagram:'인스타그램',TikTok:'틱톡',YouTube:'유튜브',Brunch:'브런치',Facebook:'페이스북'}
  const order=[...new Set([...Object.keys(labels),...Object.keys(socialLinks)])]
  channels.replaceChildren()
  channels.setAttribute('aria-label',t('온라인 채널','Online channels'))
  for(const name of order){
   const url=socialLinks[name]
   if(!url)continue
   const anchor=document.createElement('a')
   anchor.href=url;anchor.textContent=t(labels[name]||name,name)
   channels.append(anchor)
  }
  if(Shop){
   const anchor=document.createElement('a')
   anchor.className='contact-shop-link';anchor.href=Shop
   anchor.textContent=t('마플샵','Marpple Shop');channels.append(anchor)
  }
  channels.hidden=!channels.childElementCount
 }
 const qr=contactArea.querySelector('.contact-qr')
 if(qr){
  qr.hidden=qr.dataset.qrUrl!==socialLinks.Instagram
  qr.querySelector('a').setAttribute('aria-label',t('인스타그램 열기','Open Instagram'))
  qr.querySelector('figcaption').textContent=t('인스타그램 QR','Instagram QR')
 }

}
function render(){
 viewRequest++
 setMenu(false)
 toggleLanguages(false)
 serial++
 if(dialog.open)dialog.close()

 const previousPage=page
 let [key,anchor,workId]=location.hash.slice(1).split('/')
 if(key==='statement'||key==='cv'){
  anchor=key==='cv'||anchor==='cv'?'cv':'statement'
  key='artist'
 }
 const artistTab=anchor==='statement'||anchor==='cv'?anchor:'bio'
 for(const link of all('[data-artist-tab]')){
  const active=link.dataset.artistTab===artistTab
  document.getElementById(link.getAttribute('aria-controls')).hidden=!active
  if(active)link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 }
 const panel=key==='character'?characterSection(anchor):null
 const sections=all('main>section')
 page=sections.some(s=>s.id===key)?key:'home'
 for(const s of sections){
  s.hidden=s.id!==page
  for(const v of s.querySelectorAll('video')){if(s.hidden||v.closest('section[hidden]'))v.pause();else if(!v.hasAttribute('src')){
   if(!v.previousElementSibling){
    const b=document.createElement('button'),image=document.createElement('img'),play=document.createElement('span')
    b.className='watch';b.type='button'
    image.loading='lazy';image.src=v.dataset.poster;image.alt='';image.draggable=false
    play.textContent='▶';play.setAttribute('aria-hidden','true')
    b.append(image,play);v.before(b);v.hidden=true
    b.onclick=()=>{v.src=v.dataset.src;v.hidden=false;b.remove();v.play().catch(()=>{})}
   }
   v.previousElementSibling.setAttribute('aria-label',t('영상 재생','Play video')+' · '+v.parentElement.querySelector('figcaption').textContent)
  }}
 }
 for(const a of all('header nav a'))a.classList.toggle('active',a.hash==='#'+page)
 if(page==='story')loadPosts()
 if(page==='home')home()
 if(page==='painting'||(page==='character'&&panel==='works')){year=series='';gallery()}
 if(page!=='artist'||previousPage!=='artist')window.scrollTo(0,0)

 if((page==='painting'||page==='character')&&anchor==='work'){
  const artwork=items.findIndex(item=>String(item.id)===workId)
  if(artwork>=0)view(artwork)
 }
}
window.onhashchange=render
document.onkeydown=e=>{
 if(e.target.closest('video'))return
 const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
 if(dir&&dialog.open)view(pos+dir)
 else if(dir&&page==='home'&&items.length)change(dir)
}
for(const type of ['contextmenu','dragstart'])document.addEventListener(type,e=>{if(e.target.closest('img,.stage,.tile,.view,.character-picture'))e.preventDefault()})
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
