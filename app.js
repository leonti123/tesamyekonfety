const $ = s=>document.querySelector(s)
let site=window.SITE_DATA, products, themes, currentTheme, view='grid', formKind='ask'
const get=id=>products.find(p=>p.id===id)
const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const unit=(p,q)=>q+' '+p.unit
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const saleOn=p=>!!p.sale&&p.salePct>0&&p.salePct<100&&(!p.saleUntil||p.saleUntil>=today())
const saleDate=p=>p.saleUntil?p.saleUntil.slice(8,10)+'.'+p.saleUntil.slice(5,7):''
const saleText=p=>'Скидка '+p.salePct+'%'+(p.saleUntil?' до '+saleDate(p):'')
const rub=n=>n.toLocaleString('ru-RU')+' ₽'
const listPrice=(p,q)=>p.prices[p.sizes.indexOf(q)]
const cut=(p,n)=>saleOn(p)?Math.round(n*(100-p.salePct)/100):n
const price=(p,q)=>(p.prefix?p.prefix+' ':'')+rub(cut(p,listPrice(p,q)))
const old=(p,q)=>saleOn(p)?'<s>'+rub(listPrice(p,q))+'</s> ':''
const ribbon=p=>p.isNew?'<span class="ribbon">Новинка</span>':''
const badges=p=>(saleOn(p))?'<span class="badges">'+(saleOn(p)?'<i class="sale">−'+p.salePct+'%'+(p.saleUntil?' до '+saleDate(p):'')+'</i>':'')+'</span>':''
function upgrade(d){
 for(const p of d.products){
  if(typeof p.isNew!=='boolean')p.isNew=false
  if(typeof p.sale!=='boolean')p.sale=false
  if(!Number.isSafeInteger(p.salePct))p.salePct=10
  if(typeof p.saleUntil!=='string')p.saleUntil=''
 }
 d.info=d.info||[]
 if(!d.info.some(x=>x.id==='o-nas'))d.info.unshift({id:'o-nas',title:'О нас',text:'',photos:[],hidden:false})
 for(const x of d.info)if(x.id==='o-nas'&&!Array.isArray(x.photos))x.photos=[]
 return d
}
upgrade(site)
const caption=(p,q)=>unit(p,q)+' · '+price(p,q)
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
function setTheme(index){
 const t=themes[index],p=get(t.product)
 currentTheme=t.id
 document.body.dataset.theme=t.id
 ;['deep','ink','action','gold','paper','soft'].forEach((key,i)=>document.body.style.setProperty('--'+key,t.colors[i]))
 $('.cover').src=t.img||p.img
 $('.cover').alt=p.name
 $('.origin').innerHTML=icon(t.id)+escapeText(site.text.origin)
 $('h1').textContent=t.title
 $('#subtitle').textContent=t.text
 $('#featured').innerHTML=caption(p,p.qty)+icon('open')
 $('#featured').setAttribute('aria-label',p.name+', '+caption(p,p.qty))
 $('#featured').onclick=()=>openProduct(p)
 Array.from($('#themes').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===index))
}
function render(data,theme){
 site=upgrade(data)
 const t=data.text
 products=data.products.filter(p=>!p.hidden)
 themes=data.themes
 document.title=t.title
 const set=(sel,k)=>$(sel).textContent=t[k]
 $('.brand').innerHTML=(data.logo?'<img alt="" src="'+escapeText(data.logo)+'">':icon('candy'))+escapeText(t.brand)
 const link=$('.vk')
 link.hidden=data.showVk===false
 link.href=data.vk||'#'
 link.innerHTML=escapeText(t.vkLabel)+icon('open')
 document.body.style.setProperty('--serif',data.font==='prata'?'Prata,Georgia,serif':'"Golos Text",Arial,sans-serif')
 const nav=document.querySelectorAll('nav a')
 ;[t.navPrice,t.navFlavours,t.navContacts].forEach((x,i)=>nav[i].textContent=x)
 nav[1].hidden=$('#flavours').hidden=!data.showFlavours
 const showThemes=data.showThemes||document.body.classList.contains('mastering')
 $('.themes').hidden=!showThemes
 $('#themes').replaceChildren()
 themes.forEach(({id,label},i)=>{
  const btn=document.createElement('button')
  btn.innerHTML=icon(id)+'<span>'+escapeText(label)+'</span>'
  btn.onclick=()=>{
   setTheme(i)
   if(!data.showThemes)return
   const url=new URL(location.href)
   url.searchParams.set('theme',id)
   history.replaceState(null,'',url)
  }
  $('#themes').append(btn)
 })
 const id=theme||(data.showThemes&&new URLSearchParams(location.search).get('theme'))||site.theme
 setTheme(Math.max(0,themes.findIndex(t=>t.id===id)))
 $('#zoom img').src=products[0].img
 $('#tastes').src=data.taste
 $('#tastes').alt=t.flavours
 set('.actions .btn','show')
 $('.pdf').innerHTML=icon('down')+escapeText(t.pdf)+' <small>PDF</small>'
 set('.heading h2','heading')
 for(const k of ['grid','list'])$('#'+k).lastChild.nodeValue=t[k]
 $('#gal').lastChild.nodeValue=t.gallery||'Галерея'
 $('#gal').hidden=!albums().length
 $('.after a').innerHTML=icon('down')+escapeText(t.download)
 set('#flavours h2','flavours')
 $('dl').innerHTML=data.flavours.map(f=>'<dt>'+escapeText(f.title)+'</dt><dd>'+escapeText(f.text)+'</dd>').join('')
 set('#flavours p','caution')
 set('footer h2','footer')
 set('footer p','tagline')
 $('footer a').textContent=data.phone
 $('footer a').href='tel:'+data.phone.replace(/[^+0-9]/g,'')
 set('#ask','ask')
 $('#order').textContent=t.order||'Сделать заказ'
 $('#infoTitle').textContent=t.info||'Информация'
 drawInfo()
 for(const k of ['name','phone','comment'])form.elements[k].parentNode.firstChild.nodeValue=t[k]
 $('#lead button').textContent=/тестов/i.test(t.send)?'Отправить':t.send
 if(view==='gallery'&&!albums().length)view='grid'
 if(view!=='gallery')view=data.list?'list':'grid'
 show(view)
 route()
}
const albums=()=>(site.albums||[]).filter(a=>a.photos.length)
function show(v){
 view=v
 for(const k of ['grid','list','gal'])$('#'+k).setAttribute('aria-pressed',k===(v==='gallery'?'gal':v))
 const g=v==='gallery'
 $('#items').hidden=g
 $('#gallery').hidden=!g
 $('.after').hidden=g
 if(g)drawGallery();else draw(v==='list')
}
function drawGallery(){
 $('#gallery').replaceChildren()
 for(const a of albums()){
  const b=document.createElement('button')
  b.className='card album'
  const cover=a.photos.includes(a.cover)?a.cover:a.photos[0]
  b.innerHTML='<span class="frame"><img loading="lazy" alt="" src="'+escapeText(cover)+'"></span><span class="label">'+escapeText(a.title)+icon('open')+'</span><span class="cost">'+a.photos.length+' фото</span>'
  b.onclick=()=>openAlbum(a)
  $('#gallery').append(b)
 }
}
function openAlbum(a){
 $('#albumTitle').textContent=a.title
 $('#album .sub').textContent=a.photos.length+' фото'
 $('#album .shots').replaceChildren()
 a.photos.forEach((src,i)=>{
  const b=document.createElement('button')
  b.setAttribute('aria-label','Фото '+(i+1)+' из '+a.photos.length)
  b.innerHTML='<img loading="lazy" alt="" src="'+escapeText(src)+'">'
  b.onclick=()=>zoom(a.photos,i,a.title)
  $('#album .shots').append(b)
 })
 $('#album').showModal()
 $('#album').scrollTop=0
}
let shots=[],shot=0,shotTitle=''
function zoom(list,i,title){
 shots=list;shotTitle=title
 const many=list.length>1
 for(const s of ['.prev','.next','.count'])$('#zoom '+s).hidden=!many
 step(i)
 if(!$('#zoom').open)$('#zoom').showModal()
}
function step(to){
 shot=(to+shots.length)%shots.length
 $('#zoom img').src=shots[shot]
 $('#zoom img').alt=shotTitle+', фото '+(shot+1)
 $('#zoom .count').textContent=(shot+1)+' / '+shots.length
}
$('#zoom .prev').onclick=()=>step(shot-1)
$('#zoom .next').onclick=()=>step(shot+1)
$('#zoom').addEventListener('keydown',e=>{
 if(shots.length<2)return
 if(e.key==='ArrowLeft')step(shot-1)
 if(e.key==='ArrowRight')step(shot+1)
})
let touchX=null
$('#zoom').addEventListener('touchstart',e=>{touchX=e.touches[0].clientX},{passive:true})
$('#zoom').addEventListener('touchend',e=>{
 if(touchX===null||shots.length<2)return
 const dx=e.changedTouches[0].clientX-touchX;touchX=null
 if(Math.abs(dx)>45)step(shot+(dx<0?1:-1))
})
$('#zoom').addEventListener('close',()=>{shots=[];for(const s of ['.prev','.next','.count'])$('#zoom '+s).hidden=true})
const pages=()=>(site.info||[]).filter(x=>!x.hidden&&x.title.trim()&&(x.text.trim()||(x.photos||[]).length))
function drawInfo(){
 const list=pages()
 $('.infolinks').hidden=!list.length
 $('#infoList').innerHTML=list.map(x=>'<li><a href="#'+escapeText(x.id)+'">'+escapeText(x.title)+'</a></li>').join('')
}
function route(){
 const x=pages().find(x=>'#'+x.id===location.hash)
 if(!x){if($('#page').open)$('#page').close();return}
 $('#pageTitle').textContent=x.title
 $('#pageText').replaceChildren(...x.text.split(/\n\s*\n/).filter(s=>s.trim()).map(s=>{const p=document.createElement('p');p.textContent=s.trim();return p}))
 const pics=x.photos||[]
 $('#pagePhotos').replaceChildren(...pics.map((src,i)=>{
  const b=document.createElement('button')
  b.type='button';b.setAttribute('aria-label','Фото '+(i+1)+' из '+pics.length)
  b.innerHTML='<img loading="lazy" alt="" src="'+escapeText(src)+'">'
  b.onclick=()=>zoom(pics,i,x.title)
  return b
 }))
 $('#pagePhotos').hidden=!pics.length
 if(!$('#page').open)$('#page').showModal()
 $('#page').scrollTop=0
}
window.addEventListener('hashchange',route)
function leavePage(){
 if(pages().some(x=>'#'+x.id===location.hash))history.replaceState(null,'',location.pathname+location.search)
}
$('#page').addEventListener('close',leavePage)
$('#pageBack').onclick=()=>$('#page').close()
function draw(rows){
 $('#items').classList.toggle('rows',rows)
 $('#items').replaceChildren()
 for(const p of products){
  const btn=document.createElement('button')
  btn.className='card'+(p.isNew?' is-new':'')
  const pick=p.prefix==='до'?Math.max(...p.prices):Math.min(...p.prices)
  const pq=p.sizes.length===1?p.qty:p.sizes[p.prices.indexOf(pick)]
  const cost=p.sizes.length===1?unit(p,pq)+' · '+old(p,pq)+price(p,pq):(p.prefix?'':'от ')+old(p,pq)+price(p,pq)
  const matrix=p.sizes.map(q=>'<span>'+unit(p,q)+'<b>'+old(p,q)+price(p,q)+'</b></span>').join('')
  btn.innerHTML='<span class="frame"><img alt="" src="'+escapeText(p.img)+'">'+ribbon(p)+badges(p)+'</span><span class="label">'+escapeText(p.name)+icon('open')+'</span>'+(rows?'<span class="matrix">'+matrix+'</span>':'<span class="cost">'+cost+'</span>')
  btn.onclick=()=>openProduct(p)
  $('#items').append(btn)
 }
}
$('#grid').onclick=()=>show('grid')
$('#list').onclick=()=>show('list')
$('#gal').onclick=()=>show('gallery')
document.querySelectorAll('dialog:not(#master)').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 })
})
function openProduct(p){
 let q=p.qty
 $('#detail').innerHTML='<button class="photo" aria-label="Увеличить фото"><img alt="'+escapeText(p.name)+'" src="'+escapeText(p.img)+'"><span>'+icon("open")+'</span></button><div class="info">'+(p.isNew?'<span class="badges"><i class="new">Новинка</i></span>':'')+badges(p)+'<h2 id="productTitle">'+escapeText(p.name)+'</h2>'+(saleOn(p)?'<p class="saleline">'+escapeText(saleText(p))+'</p>':'')+'<p id="description"></p><p><strong>'+escapeText(site.text.ingredient)+'</strong><br><span id="ingredients"></span></p><small>'+escapeText(site.text.note)+'</small><div class="sizes" role="group" aria-label="Размер набора"></div><div class="total" aria-live="polite"></div><button id="jpg" class="btn">'+icon('down')+''+escapeText(site.text.jpg)+'</button><button id="enquire">'+escapeText(site.text.enquire)+'</button></div>'
 $('.photo').onclick=()=>zoom([p.img],0,p.name)
 $('#description').textContent=p.description
 $('#ingredients').textContent=p.ingredients
 function select(n){
  q=n
  Array.from($('.sizes').children).forEach((b,i)=>b.setAttribute('aria-pressed',p.sizes[i]===q))
  $('.total').innerHTML='<span>'+unit(p,q)+'</span><b>'+old(p,q)+price(p,q)+'</b>'
 }
 for(const n of p.sizes){
  const b=document.createElement('button')
  b.textContent=unit(p,n)
  b.onclick=()=>select(n)
  $('.sizes').append(b)
 }
 select(q)
 $('#jpg').onclick=()=>savePhoto(p,q)
 $('#enquire').onclick=()=>{$('#product').close();ask(p.name+', '+caption(p,q)+(saleOn(p)?' ('+saleText(p).toLowerCase()+')':''),'order')}
 $('#product').showModal()
 $('#product').scrollTop=0
}
function download(url,name){
 const link=document.createElement('a')
 link.href=url
 link.download=name
 document.body.append(link)
 link.click()
 link.remove()
}
async function savePhoto(p,q){
 const img=$('.photo img')
 await Promise.all([img.decode(),document.fonts.ready])
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.width=1080
 const scale=Math.min(1080/img.naturalWidth,1380/img.naturalHeight)
 const w=img.naturalWidth*scale,h=Math.round(img.naturalHeight*scale)
 c.height=h+382
 ctx.fillStyle='#fffbf6'
 ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(img,(1080-w)/2,0,w,h)
 ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--deep').trim()
 ctx.textAlign='center'
 ctx.font='44px "Golos Text"'
 ctx.fillText(site.text.brand+'  ·  '+site.text.town,540,h+70,1000)
 ctx.font='68px Prata'
 ctx.fillText(p.name,540,h+170,1000)
 ctx.font='600 64px "Golos Text"'
 ctx.fillText(caption(p,q)+(saleOn(p)?'  ·  −'+p.salePct+'%':''),540,h+258,1000)
 ctx.font='35px "Golos Text"'
 ctx.fillText(site.text.jpgNote+(site.showVk!==false&&site.vk?'   ·   '+site.vk.slice(8):'   ·   '+site.phone),540,h+334,1000)
 download(c.toDataURL('image/jpeg',.91),p.id+'-'+q+'.jpg')
}
function ask(subject,kind='ask'){
 formKind=kind
 const t=site.text,o=kind==='order'
 $('#qtitle').textContent=o?t.otitle||'Сделать заказ':t.qtitle
 $('#commentLabel').firstChild.nodeValue=o?t.ocomment||'Что хотите заказать':t.comment
 $('#subject').textContent=subject
 $('#status').textContent=''
 $('#lead').hidden=false
 $('#question').showModal()
 $('#question').scrollTop=0
}
$('#ask').onclick=()=>ask(site.text.general)
$('#order').onclick=()=>ask(site.text.ogeneral||'Заказ конфет','order')
const form=$('#lead')
form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button'),status=$('#status')
 if(button.disabled)return
 const value=n=>form.elements[n].value.trim().replace(/\s+/g,' ')
 const name=value('name'),phone=value('phone')
 function invalid(field,message){status.textContent=message;form.elements[field].focus()}
 if(!/\p{L}/u.test(name)||name.length<2)return invalid('name','Укажите имя.')
 if(!/^\+?[\d\s()-]+$/.test(phone)||!/^([78]?\d{10})$/.test(phone.replace(/\D/g,'')))return invalid('phone','Укажите номер с кодом города или оператора.')
 const data={site:location.hostname,kind:formKind,name,phone,details:$('#subject').textContent.replace(/\s+/g,' '),comment:value('comment'),website:value('website')}
 button.disabled=true
 status.textContent='Отправляем…'
 try{
  const r=await fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)})
  if(!r.ok||!(await r.json()).ok)throw Error()
  form.reset()
  form.hidden=true
  status.textContent=site.text.success
  if(window.goal)goal('lead',{kind:formKind})
 }catch{
  status.textContent='Не удалось отправить. Попробуйте ещё раз или позвоните по номеру '+site.phone+'.'
 }finally{button.disabled=false}
}
render(site)
