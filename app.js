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
 const gallery=new Set((d.albums||[]).flatMap(a=>a.photos))
 for(const p of d.products){
  if(!Array.isArray(p.photosBySize))p.photosBySize=[]
  p.photosBySize.length=p.sizes.length
  p.sizes.forEach((_,i)=>{if(!gallery.has(p.photosBySize[i]))p.photosBySize[i]=''})
  if(typeof p.isNew!=='boolean')p.isNew=false
  if(typeof p.sale!=='boolean')p.sale=false
  if(!Number.isSafeInteger(p.salePct))p.salePct=10
  if(typeof p.saleUntil!=='string')p.saleUntil=''
 }
 d.info=d.info||[]
 if(!d.info.some(x=>x.id==='o-nas'))d.info.unshift({id:'o-nas',title:'О нас',text:'',photos:[],hidden:false})
 for(const x of d.info)if(x.id==='o-nas'&&!Array.isArray(x.photos))x.photos=[]
 if(!Array.isArray(d.menu))d.menu=menuOptions(d).map(([target,title])=>({target,title}))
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
 const featured='На фото '+caption(p,p.qty)
 $('#featured').innerHTML=featured+icon('open')
 $('#featured').setAttribute('aria-label',p.name+'. '+featured+'. Выбрать размер')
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
 $('#flavours').hidden=!data.showFlavours
 drawMenu()
 if(document.body.classList.contains('mastering')){
  if(!visitorCart){visitorCart=cart;cart=[]}
 }else if(visitorCart){cart=visitorCart;visitorCart=null}
 showCartCount(cart.filter(validLine))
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
const pages=()=>[...site.info,...site.menu.filter(x=>x.target.startsWith('custom-')).map(x=>({id:x.target,title:x.title,text:x.text||''}))].filter(x=>!x.hidden&&x.title.trim()&&(x.text.trim()||(x.photos||[]).length))
function menuOptions(d){
 return [['price',d.text.navPrice],['list',d.text.list],['gallery',d.text.gallery],['flavours',d.text.navFlavours],
  ...d.info.filter(x=>x.id!=='o-nas').map(x=>[x.id,x.title]),['contacts',d.text.navContacts]]
}
function toggleMenu(open){
 $('#menuList').hidden=!open
 $('#menuToggle').setAttribute('aria-expanded',open)
}
$('#menuToggle').onclick=()=>toggleMenu($('#menuList').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))toggleMenu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('#menuList').hidden){toggleMenu(false);$('#menuToggle').focus()}
})
$('.menu').addEventListener('focusout',e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))toggleMenu(false)})
function drawMenu(){
 const top=pages().find(x=>x.id==='o-nas')
 $('#news').hidden=!top
 $('#news').textContent=top?.title||''
 // Show the offer only while this announcement is published.
 const offer=top?.text.trim().match(/^Скидка\s+([1-9]\d?)\s*%\s+на первый заказ(?:\s*\(бессрочна\))?[.!]?$/iu)
 $('#welcome').hidden=$('#firstOrder').hidden=!offer
 if(offer){
  $('#welcome span').textContent='Скидка '+offer[1]+'% на первый заказ'
  $('#firstOrder').textContent='Первый заказ? Скидку '+offer[1]+'% учтём при подтверждении.'
 }
 const menu=$('#menuList')
 toggleMenu(false)
 menu.replaceChildren()
 for(const item of site.menu){
  const {target,title}=item
  if(target==='flavours'&&!site.showFlavours||target==='gallery'&&!albums().length)continue
  const catalog=['price','list','gallery'].includes(target)
  if(!catalog&&!['flavours','contacts'].includes(target)&&!pages().some(x=>x.id===target))continue
  const a=document.createElement('a')
  a.href='#'+(catalog?'price':target)
  a.textContent=title
  a.onclick=()=>{
   toggleMenu(false)
   if(catalog)show(target==='price'?'grid':target)
  }
  menu.append(a)
 }
 $('.menu').hidden=!menu.childElementCount
}
function drawInfo(){
 const list=pages().filter(x=>x.id!=='o-nas'&&!x.id.startsWith('custom-'))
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
  const pq=p.sizes.length===1?p.sizes[0]:p.sizes[p.prices.indexOf(pick)]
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
  if(!d.querySelector('.close').disabled&&e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 })
})
const variantPhoto=(p,q)=>p.photosBySize[p.sizes.indexOf(q)]||p.img
const cartKey='tesamyekonfety-cart-v1'
let cart=[],visitorCart=null
try{
 const saved=JSON.parse(localStorage.getItem(cartKey))
 if(Array.isArray(saved))cart=saved.filter(x=>x&&Number.isSafeInteger(x.count)&&x.count>0)
}catch{}
const validLine=x=>get(x.id)?.sizes.includes(x.q)&&get(x.id).unit===x.unit
const lineSum=x=>cut(get(x.id),listPrice(get(x.id),x.q))*x.count
function showCartCount(lines){
 const count=lines.reduce((n,x)=>n+x.count,0)
 $('#basketCount').textContent=count
 $('#basket').classList.toggle('many',count>99)
}
function updateCart(){
 showCartCount(cart)
 if(visitorCart)return
 try{localStorage.setItem(cartKey,JSON.stringify(cart))}catch{}
}
function counter(count,onchange){
 const box=document.createElement('div')
 box.className='quantity'
 box.innerHTML='<button aria-label="Уменьшить количество">−</button><input type="number" inputmode="numeric" min="1" step="1" max="9999" aria-label="Количество"><button aria-label="Увеличить количество">+</button>'
 const [minus,input,plus]=box.children
 function set(n){
  input.value=Math.min(9999,Math.max(1,Math.trunc(n)||1))
  minus.disabled=input.valueAsNumber===1
  plus.disabled=input.valueAsNumber===9999
 }
 set(count)
 function apply(n){set(n);onchange(input.valueAsNumber)}
 minus.onclick=()=>apply(input.valueAsNumber-1)
 plus.onclick=()=>apply(input.valueAsNumber+1)
 input.oninput=()=>{if(input.value&&input.validity.valid)apply(input.valueAsNumber)}
 input.onchange=()=>apply(input.valueAsNumber)
 input.onblur=()=>apply(input.valueAsNumber)
 return box
}
function orderInfo(){
 const rows=cart.map(x=>{
  const p=get(x.id)
  return p.name.trim()+' '+unit(p,x.q)+' × '+x.count
 })
 const prefixes=new Set(cart.map(x=>get(x.id).prefix).filter(Boolean))
 const prefix=prefixes.size>1?'≈':Array.from(prefixes)[0]
 const total=(prefix?prefix+' ':'')+rub(cart.reduce((sum,x)=>sum+lineSum(x),0))
 const result='Итого '+total
 const full=rows.map((row,i)=>{
  const {prefix}=get(cart[i].id)
  return row+' = '+(prefix?prefix+' ':'')+rub(lineSum(cart[i]))
 }).join(' • ')+' • '+result
 // The order endpoint keeps up to 500 characters per field.
 const groups=new Map()
 for(const x of cart){
  if(!groups.has(x.id))groups.set(x.id,[])
  groups.get(x.id).push(unit(get(x.id),x.q)+' × '+x.count)
 }
 const compact=Array.from(groups,([id,sizes])=>get(id).name.trim()+' '+sizes.join(', ')).join(' • ')+' • '+result
 return {total,details:full.length<=500?full:compact,estimate:!!prefix}
}
function drawCart(){
 const rows=$('#cartRows')
 rows.replaceChildren()
 $('#emptyCart').hidden=!!cart.length
 $('#cartSummary').hidden=!cart.length
 $('#continue').textContent=cart.length?'Продолжить покупки':'Выбрать конфеты'
 function recalc(){
  updateCart()
  const {total,details,estimate}=orderInfo()
  $('#sum').textContent=total
  $('#checkout').disabled=details.length>500
  $('#cartNote').textContent=details.length>500?'Слишком много разных позиций для одной заявки. Разделите заказ на две части.':estimate&&$('#firstOrder').hidden?'Точную сумму уточним при подтверждении заказа.':''
 }
 for(const x of cart){
  const p=get(x.id),row=document.createElement('div')
  row.className='cartRow'
  row.innerHTML='<img alt=""><div><strong></strong><small></small></div><b></b><button class="remove" title="Удалить"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button>'
  row.querySelector('.remove').setAttribute('aria-label','Удалить '+p.name+' '+unit(p,x.q))
  row.querySelector('img').src=variantPhoto(p,x.q)
  row.querySelector('strong').textContent=p.name
  row.querySelector('small').textContent=unit(p,x.q)+' · '+price(p,x.q)
  const amount=()=>row.querySelector('b').textContent=(p.prefix?p.prefix+' ':'')+rub(lineSum(x))
  amount()
  const control=counter(x.count,n=>{x.count=n;amount();recalc()})
  control.querySelector('input').setAttribute('aria-label','Количество — '+p.name+' '+unit(p,x.q))
  row.append(control)
  row.querySelector('.remove').onclick=()=>{cart.splice(cart.indexOf(x),1);drawCart()}
  rows.append(row)
 }
 recalc()
}
$('#basket').onclick=()=>{
 cart=cart.filter(validLine)
 drawCart()
 $('#cart').showModal()
 $('#cart').scrollTop=0
}
$('#continue').onclick=()=>{
 $('#cart').close()
 if(view==='gallery')show('grid')
 $('#price').scrollIntoView()
}
$('#checkout').onclick=()=>{
 if(!cart.length)return
 const {details}=orderInfo()
 if(details.length>500)return
 $('#cart').close()
 ask(details,'order')
}
function addToCart(p,q,count){
 cart=cart.filter(validLine)
 const match=cart.find(x=>x.id===p.id&&x.q===q&&x.unit===p.unit)
 if(match&&match.count+count>9999){
  $('#addError').textContent='В корзине уже '+match.count+'. Максимум 9999 одного варианта.'
  return
 }
 if(match)match.count+=count
 else cart.push({id:p.id,q,unit:p.unit,count})
 $('#product').close()
 $('#basket').click()
}
function openProduct(p){
 let q=p.unit==='шт.'&&p.sizes.includes(4)?4:Math.min(...p.sizes),count=1
 $('#detail').innerHTML='<button class="photo" aria-label="Увеличить фото"><img alt=""><img class="photoBg" alt="" aria-hidden="true"><span>'+icon('open')+'</span></button><div class="info">'+(p.isNew?'<span class="badges"><i class="new">Новинка</i></span>':'')+badges(p)+'<h2 id="productTitle">'+escapeText(p.name)+'</h2>'+(saleOn(p)?'<p class="saleline">'+escapeText(saleText(p))+'</p>':'')+
  '<div class="sizes" role="group" aria-label="Размер набора"></div><div class="total"><div class="linePrice"><small>Сумма</small><b aria-live="polite"></b></div></div><button id="addCart" class="btn">'+$('#basket svg').outerHTML+'Добавить в корзину</button><div id="addError" role="status"></div>'+
  '<p id="description"></p><p><strong>'+escapeText(site.text.ingredient)+'</strong><br><span id="ingredients"></span></p><small>'+escapeText(site.text.note)+'</small><button id="jpg">'+icon('down')+escapeText(site.text.jpg)+'</button></div>'
 $('.photo').onclick=()=>zoom([variantPhoto(p,q)],0,p.name+' '+unit(p,q))
 $('#description').textContent=p.description
 $('#ingredients').textContent=p.ingredients
 $('.info .total').prepend(counter(count,n=>{count=n;amount()}))
 function amount(){
  $('#addError').textContent=''
  $('.info .total b').innerHTML=(saleOn(p)?'<s>'+rub(listPrice(p,q)*count)+'</s> ':'')+(p.prefix?p.prefix+' ':'')+rub(cut(p,listPrice(p,q))*count)
 }
 function select(n){
  q=n
  $('.photoBg').src=$('.photo img').src=variantPhoto(p,q)
  $('.photo img').alt=p.name+' '+unit(p,q)
  $('.photo').setAttribute('aria-label','Увеличить фото — '+p.name+' '+unit(p,q))
  Array.from($('.sizes').children).forEach((b,i)=>b.setAttribute('aria-pressed',p.sizes[i]===q))
  amount()
 }
 for(const n of p.sizes){
  const b=document.createElement('button')
  b.textContent=unit(p,n)
  if(p.sizes.length>1){
   const cost=document.createElement('span')
   cost.textContent=price(p,n)
   b.append(cost)
  }
  b.onclick=()=>select(n)
  $('.sizes').append(b)
 }
 select(q)
 $('#jpg').onclick=()=>savePhoto(p,q)
 $('#addCart').onclick=()=>addToCart(p,q,count)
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
 const img=new Image()
 img.src=variantPhoto(p,q)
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
 if(formKind!==kind)form.elements.comment.value=''
 formKind=kind
 const t=site.text,o=kind==='order'
 $('#qtitle').textContent=o?'Оформление заказа':t.qtitle
 form.elements.name.parentNode.firstChild.nodeValue=o?'ФИО':t.name
 $('#leadNote').hidden=false
 $('#backCart').hidden=!o
 $('#commentLabel').firstChild.nodeValue=o?'Комментарий к заказу':t.comment
 $('#subject').textContent=o?subject.replaceAll(' • ','\n'):subject
 $('#status').textContent=''
 $('#lead').hidden=false
 $('#question').showModal()
 $('#question').scrollTop=0
}
$('#ask').onclick=()=>ask(site.text.general)
$('#backCart').onclick=()=>{$('#question').close();$('#basket').click()}
const form=$('#lead')
form.oninput=()=>{if(!form.querySelector('button').disabled)$('#status').textContent=''}
form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button'),status=$('#status')
 if(button.disabled)return
 const value=n=>form.elements[n].value.trim().replace(/\s+/g,' ')
 const name=value('name'),phone=value('phone')
 function invalid(field,message){status.textContent=message;form.elements[field].focus()}
 if(!/\p{L}/u.test(name)||name.length<2)return invalid('name','Укажите имя.')
 if(!/^\+?[\d\s()-]+$/.test(phone)||!/^([78]?\d{10})$/.test(phone.replace(/\D/g,'')))return invalid('phone','Укажите номер с кодом города или оператора.')
 const data={site:location.hostname,kind:formKind,name,phone:phone.replace(/\D/g,'').length===10?'+7'+phone:phone,details:$('#subject').textContent.replaceAll('\n',' • ').replace(/\s+/g,' '),comment:value('comment'),website:value('website')}
 if(document.body.classList.contains('mastering')){status.textContent='В предпросмотре заявки не отправляются.';return}
 button.disabled=true
 $('#backCart').disabled=true
 $('#question .close').disabled=true
 $('#question').oncancel=e=>e.preventDefault()
 status.textContent='Отправляем…'
 try{
  const r=await fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)})
  if(!r.ok||!(await r.json()).ok)throw Error()
  if(data.kind==='order'){cart=[];updateCart()}
  $('#backCart').hidden=$('#leadNote').hidden=true
  form.reset()
  form.hidden=true
  status.textContent=site.text.success
  if(window.goal)goal('lead',{kind:formKind})
 }catch{
  status.textContent='Не удалось отправить. Попробуйте ещё раз или позвоните по номеру '+site.phone+'.'
 }finally{
  button.disabled=$('#backCart').disabled=$('#question .close').disabled=false
  $('#question').oncancel=null
 }
}
render(site)
