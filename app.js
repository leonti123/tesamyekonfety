const $ = s=>document.querySelector(s)
const get = id=>products.find(p=>p.id===id)
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const unit = (p,q)=>q+' '+(p.id==='walnut'?'г':'шт.')
const price = (p,q)=>(p.id==='winter'?'до ':'')+p.prices[p.sizes.indexOf(q)].toLocaleString('ru-RU')+' ₽'
const caption = (p,q)=>unit(p,q)+' · '+price(p,q)
const themes = [
 ['candy','Стандартный','mix','Шоколадное<br>ассорти','В красной коробке 16 конфет. Выберите любимые начинки и свой размер набора.'],
 ['snow','Новый год и Рождество','winter','Зимняя сказка','Шоколадные фигуры с кедровым пралине или яблоком и корицей к зимним праздникам.'],
 ['book','День знаний','medals','Медианты<br>к 1 сентября','Шоколадные медальоны с орехами и ягодами для учителя или всего класса.'],
 ['flower','8 марта','peony','Пионы<br>к 8 марта','Четыре цветка из молочного шоколада в одной коробке. Начинку можно выбрать.'],
 ['star','23 февраля','nuts','Орешки<br>к 23 февраля','Под шоколадной скорлупкой грецкий орех и мягкий сливочный ганаш.']
]
let drafts={}
const key='tesamyekonfety-v1'
try{drafts=JSON.parse(localStorage.getItem(key))||{}}catch{}
const copy=p=>drafts[p.id]||descriptions[p.id]||p
function setTheme(index){
 const [id,label,product,title,text]=themes[index],p=get(product)
 document.body.dataset.theme=id
 $('.cover').src=photos[p.id]
 $('.cover').alt=p.name
 $('.origin').innerHTML=icon(id)+'Ручная работа в Твери'
 $('h1').innerHTML=title
 $('#subtitle').textContent=text
 $('#featured').innerHTML=caption(p,p.qty)+icon('open')
 $('#featured').setAttribute('aria-label',p.name+', '+caption(p,p.qty))
 $('#featured').onclick=()=>openProduct(p)
 Array.from($('#themes').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===index))
}
themes.forEach(([id,label],i)=>{
 const btn=document.createElement('button')
 btn.innerHTML=icon(id)+'<span>'+label+'</span>'
 btn.onclick=()=>{
  setTheme(i)
  if(location.protocol.startsWith('http')){
   const url=new URL(location.href)
   if(i)url.searchParams.set('theme',id)
   else url.searchParams.delete('theme')
   history.replaceState(null,'',url)
  }
 }
 $('#themes').append(btn)
})
setTheme(Math.max(0,themes.findIndex(t=>t[0]===new URLSearchParams(location.search).get('theme'))))
$('#zoom img').src=photos.mix
$('#tastes').src=photos.taste
function draw(rows){
 $('#grid').setAttribute('aria-pressed',!rows)
 $('#list').setAttribute('aria-pressed',rows)
 $('#items').classList.toggle('rows',rows)
 $('#items').replaceChildren()
 for(const p of products){
  const btn=document.createElement('button')
  btn.className='card'
  const cost=p.id==='winter'?'до 1 000 ₽':p.sizes.length>1?'от '+price(p,p.sizes[0]):caption(p,p.qty)
  const matrix=p.sizes.map(q=>'<span>'+unit(p,q)+'<b>'+price(p,q)+'</b></span>').join('')
  btn.innerHTML='<span class="frame"><img alt="" src="'+photos[p.id]+'"></span><span class="label">'+p.name+icon('open')+'</span>'+(rows?'<span class="matrix">'+matrix+'</span>':'<span class="cost">'+cost+'</span>')
  btn.onclick=()=>openProduct(p)
  $('#items').append(btn)
 }
}
$('#grid').onclick=()=>draw(false)
$('#list').onclick=()=>draw(true)
draw(false)
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 })
})
function openProduct(p){
 let q=p.qty
 $('#detail').innerHTML='<button class="photo" aria-label="Увеличить фото"><img alt="'+p.name+'" src="'+photos[p.id]+'"><span>'+icon("open")+'</span></button><div class="info"><h2 id="productTitle">'+p.name+'</h2><p id="description"></p><p><strong>Состав и начинка</strong><br><span id="ingredients"></span></p><small>На фото пример оформления. Полный состав уточните при заказе.</small><div class="sizes" role="group" aria-label="Размер набора"></div><div class="total" aria-live="polite"></div><button id="jpg" class="btn">'+icon('down')+'Скачать фото с ценой</button><button id="enquire">Спросить о наборе</button></div>'
 $('.photo').onclick=()=>{
  $('#zoom img').src=photos[p.id]
  $('#zoom img').alt=p.name
  $('#zoom').showModal()
 }
 $('#description').textContent=copy(p).description
 $('#ingredients').textContent=copy(p).ingredients
 function select(n){
  q=n
  Array.from($('.sizes').children).forEach((b,i)=>b.setAttribute('aria-pressed',p.sizes[i]===q))
  $('.total').innerHTML='<span>'+unit(p,q)+'</span><b>'+price(p,q)+'</b>'
 }
 for(const n of p.sizes){
  const b=document.createElement('button')
  b.textContent=unit(p,n)
  b.onclick=()=>select(n)
  $('.sizes').append(b)
 }
 select(q)
 $('#jpg').onclick=()=>savePhoto(p,q)
 $('#enquire').onclick=()=>{$('#product').close();ask(p.name+', '+caption(p,q))}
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
 ctx.fillText('ТеСамыеКонфеты  ·  Тверь',540,h+70)
 ctx.font='68px Prata'
 ctx.fillText(p.name,540,h+170,1000)
 ctx.font='600 64px "Golos Text"'
 ctx.fillText(caption(p,q),540,h+258)
 ctx.font='35px "Golos Text"'
 ctx.fillText('Пример оформления   ·   vk.ru/tesamyekonfety',540,h+334)
 download(c.toDataURL('image/jpeg',.91),p.id+'-'+q+'.jpg')
}
function ask(subject){
 $('#subject').textContent=subject
 $('#status').textContent=''
 $('#lead').hidden=false
 $('#question').showModal()
 $('#question').scrollTop=0
}
$('#ask').onclick=()=>ask('Вопрос о конфетах')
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
 const data={site:location.hostname,name,phone,details:'Макет tesamyekonfety, '+$('#subject').textContent+', оформление '+themes.find(t=>t[0]===document.body.dataset.theme)[1],comment:value('comment'),website:value('website')}
 button.disabled=true
 status.textContent='Отправляем…'
 try{
  const r=await fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)})
  if(!r.ok||!(await r.json()).ok)throw Error()
  form.reset()
  form.hidden=true
  status.textContent='Спасибо, заявка принята!'
 }catch{
  status.textContent='Не удалось отправить. Попробуйте ещё раз или позвоните по номеру +7 910 833-36-27.'
 }finally{button.disabled=false}
}
const choose=$('#choose')
products.forEach(p=>choose.add(new Option(p.name,p.id)))
function populate(){
 const c=copy(get(choose.value))
 $('#desc').value=c.description
 $('#ing').value=c.ingredients
 $('#saved').textContent=''
}
choose.onchange=populate
$('#editor').onclick=()=>{populate();$('#edit').showModal()}
function persist(message){
 try{localStorage.setItem(key,JSON.stringify(drafts));$('#saved').textContent=message}
 catch{$('#saved').textContent='Браузер блокирует сохранение. Скачайте файл до закрытия страницы.'}
}
$('#change').onsubmit=e=>{
 e.preventDefault()
 const description=$('#desc').value.trim(),ingredients=$('#ing').value.trim()
 if(!description||!ingredients){$('#saved').textContent='Заполните оба поля.';return}
 drafts[choose.value]={description,ingredients}
 persist('Сохранено в этом браузере. Откройте карточку, чтобы увидеть изменения.')
}
$('#restore').onclick=()=>{
 delete drafts[choose.value]
 populate()
 persist('Исходный текст восстановлен.')
}
$('#export').onclick=()=>{
 const data=JSON.stringify({...descriptions,...drafts},null,2)
 download('data:text/javascript;charset=utf-8,'+encodeURIComponent('const descriptions = '+data+';\n'),'descriptions.js')
}
