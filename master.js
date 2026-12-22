;(()=>{
'use strict'
const api='https://script.google.com/macros/s/AKfycbx3PS9D_vw5YpCTe67yNADrq2zoIDgubMO2mKoLrqiocxE5Cr7VIAX9BTRUy6iu6qoi/exec'
const dialog=$('#master'),original=window.SITE_DATA
const labels={title:'Заголовок вкладки',brand:'Название в шапке',town:'Город на фото',origin:'Подпись над заголовком',navPrice:'Меню · прайс',navFlavours:'Меню · начинки',navContacts:'Меню · контакты',vkLabel:'Кнопка ВКонтакте',show:'Переход к прайсу',pdf:'Скачать прайс',heading:'Заголовок прайса',grid:'Режим фото',list:'Режим списка',download:'Кнопка под каталогом',flavours:'Заголовок начинок',caution:'Примечание под начинками',footer:'Название внизу',tagline:'Подпись внизу',ask:'Кнопка вопроса',ingredient:'Заголовок состава',note:'Примечание в карточке и прайсе',jpg:'Кнопка скачивания фото',jpgNote:'Подпись на фотографии',enquire:'Вопрос в карточке',qtitle:'Заголовок формы',general:'Тема вопроса',name:'Поле имени',phone:'Поле телефона',comment:'Поле вопроса',send:'Кнопка отправки',success:'Ответ после отправки',gallery:'Кнопка галереи',order:'Кнопка заказа внизу',otitle:'Заголовок формы заказа',ocomment:'Поле в форме заказа',ogeneral:'Тема заказа',info:'Заголовок «Информация» внизу'}
const msgs={bad_password:'Неверный пароль.',auth:'Войдите снова. Черновик останется в этом браузере.',locked:'Слишком много попыток. Попробуйте через 15 минут.',weak:'Новый пароль должен отличаться от текущего и содержать от 12 символов.',no_gh_token:'Публикация ещё не настроена.',access:'Проверьте права публикации на GitHub.',bad_data:'Проверьте заполнение полей и цены.',bad_file:'Не удалось сохранить фото. Выберите его повторно.',busy:'Другая публикация ещё выполняется. Повторите чуть позже.',too_big:'Слишком большой объём текста.',too_many_files:'Загрузите до 20 фото за одну публикацию.',conflict:'Сайт уже изменился с другого устройства. Сохраните нужный текст и загрузите свежую версию. Правки на сайте не затронуты.',server:'Не удалось записать изменения. Проверьте сайт через минуту и попробуйте снова.'}
let album,armed='',session='',work,base=upgrade(structuredClone(original)),tab='Товары',selected,theme,uploads={},busy=false,dirty=false
let db,chain=Promise.resolve(),timer
const active=()=>work.products.filter(x=>!x.hidden)
const photoPaths=d=>[d.logo,d.taste,...d.themes.map(t=>t.img),...d.products.map(p=>p.img),...(d.albums||[]).flatMap(a=>[a.cover,...a.photos]),...(d.info||[]).flatMap(x=>x.photos||[])].filter(Boolean)
const image=path=>uploads[path]||pendingImages[path]||path
const newId=()=>crypto.randomUUID().replaceAll('-','')
const clone=d=>structuredClone(d)
function resolve(d){
 const result=clone(d)
 result.logo=image(result.logo)
 result.taste=image(result.taste)
 for(const x of [...result.products,...result.themes])x.img=image(x.img)
 for(const p of result.products)p.photosBySize=p.photosBySize.map(image)
 for(const a of result.albums||[]){a.cover=image(a.cover);a.photos=a.photos.map(image)}
 for(const x of result.info||[])if(x.photos)x.photos=x.photos.map(image)
 return result
}
async function request(a,data={}){
 let response
 try{
  response=await fetch(api,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({a,token:session,...data}),signal:AbortSignal.timeout(a==='save'?180000:35000)})
  if(!response.ok)throw Error()
  response=await response.json()
 }catch{throw Error('Нет ответа сервера. Проверьте соединение и свежую версию сайта перед повторной публикацией.')}
 if(!response.ok){
  if(response.err==='auth')session=''
  const e=Error(msgs[response.err]||msgs.server);e.code=response.err;throw e
 }
 return response
}
function storage(action,value){
 chain=chain.catch(()=>{}).then(async()=>{
  if(!db)db=await new Promise((ok,no)=>{
   const r=indexedDB.open('tesamyekonfety-editor',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('drafts')
   r.onerror=()=>no(r.error)
   r.onsuccess=()=>ok(r.result)
  })
  return new Promise((ok,no)=>{
   const tx=db.transaction('drafts','readwrite'),s=tx.objectStore('drafts')
   const r=action==='put'?s.put(value,'latest'):action==='delete'?s.delete('latest'):s.get('latest')
   tx.oncomplete=()=>ok(r.result)
   tx.onabort=()=>no(tx.error)
  })
 })
 return chain
}
function status(text,bad=false){
 const el=$('#mstatus')
 if(el){el.textContent=text;el.classList.toggle('bad',bad)}
}
function persist(){
 clearTimeout(timer)
 upgrade(work)
 const paths=new Set(photoPaths(work))
 for(const k in uploads)if(!paths.has(k))delete uploads[k]
 return storage('put',clone({work,uploads})).catch(()=>status('Браузер не сохранил черновик. Не закрывайте страницу до публикации.',true))
}
function change(){
 dirty=true;
 status('Черновик · посетители пока видят прежнюю версию')
 clearTimeout(timer)
 timer=setTimeout(persist,350)
}
async function run(fn){
 if(busy)return
 busy=true
 dialog.classList.add('waiting')
 try{await fn()}catch(e){
  if(e.code==='auth'){if(work&&dirty)await persist();showLogin()}
  status(e.message,true)
 }finally{busy=false;dialog.classList.remove('waiting')}
}
function showLogin(){
 dialog.className=''
 dialog.innerHTML='<button class="close" aria-label="Закрыть" type="button">×</button><h2 id="masterTitle">Вход для мастера</h2><form id="login"><label>Пароль<input name="pw" autocomplete="current-password" maxlength="150" type="password" required></label><button class="btn">Войти</button></form><p id="mstatus" role="status"></p>'
 if(!dialog.open)dialog.showModal()
 dialog.querySelector('.close').onclick=()=>{if(!busy){dialog.close();dialog.replaceChildren()}}
 $('#login').onsubmit=e=>{
  e.preventDefault()
  const f=e.currentTarget
  run(async()=>{
   status('Проверяем пароль…')
   const r=await request('login',{pw:f.elements.pw.value})
   f.reset();session=r.token
   let saved
   try{saved=await storage('get')}catch{}
   work=clone(base);uploads={};dirty=false
   if(saved?.work?.rev===base.rev&&saved.work.albums&&saved.work.info){work=upgrade(saved.work);uploads=saved.uploads;dirty=true}
   selected=work.products[0].id;theme=work.theme
   openPanel()
   if(saved&&saved.work.rev!==base.rev)status('Открыта актуальная версия. Локальный черновик от другой версии не применён.',true)
   else if(dirty)status('Восстановлен неопубликованный черновик.')
  })
 }
}
function logout(){
 if(busy)return
 clearTimeout(timer)
 if(work&&dirty)persist()
 session='';work=null;uploads={};dirty=false;tab='Товары'
 dialog.close()
 dialog.replaceChildren()
 $('#preview').hidden=true
 document.body.classList.remove('mastering')
 render(safeBase())
}
function el(tag,content,cls){
 const e=document.createElement(tag)
 if(content!=null)e.textContent=content
 if(cls)e.className=cls
 return e
}
function btn(label,fn,cls='m-btn'){
 const b=el('button',label,cls)
 b.type='button';b.onclick=fn
 return b
}
function group(...nodes){const e=el('div',null,'m-row');e.append(...nodes);return e}
function field(name,obj,key,kind='text',limit=500,after){
 const label=el('label',name)
 const input=el(kind==='area'?'textarea':Array.isArray(kind)?'select':'input')
 if(kind==='area')input.rows=3
 else if(Array.isArray(kind))for(const item of kind)input.add(new Option(...(Array.isArray(item)?[item[1],item[0]]:[item,item])))
 else input.type=kind
 if(kind==='checkbox'){
  label.className='m-check'
  input.checked=obj[key]
 }else{
  input.value=obj[key]??''
  input.maxLength=limit
  if(kind==='number'){input.min='1';input.max='9999999';input.inputMode='numeric'}
 }
 input.oninput=()=>{
  obj[key]=kind==='checkbox'?input.checked:kind==='number'?Number(input.value):input.value
  change()
  if(after)after()
 }
 label.append(input)
 return label
}
function picker(name,items,value,fn){
 const l=el('label',name),s=el('select')
 for(const [id,title] of items)s.add(new Option(title,id))
 s.value=value;s.onchange=()=>fn(s.value)
 l.append(s);return l
}
async function resize(file){
 const img=new Image(),url=URL.createObjectURL(file)
 try{
  img.src=url
  await img.decode().catch(()=>{throw Error('Выберите фото в формате JPG, PNG или WebP.')})
  const c=document.createElement('canvas'),x=c.getContext('2d')
  const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
  c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale))
  x.fillStyle='white';x.fillRect(0,0,c.width,c.height)
  x.drawImage(img,0,0,c.width,c.height)
  for(const q of [.89,.8,.68,.55]){
   const encoded=c.toDataURL('image/jpeg',q)
   if(encoded.length<1700000)return encoded
  }
  throw Error('Фото слишком большое. Попробуйте уменьшить его.')
 }finally{URL.revokeObjectURL(url)}
}
function photo(title,obj,key,fallback=''){
 const e=el('div',null,'m-photo')
 const input=el('input')
 input.type='file';input.accept='image/jpeg,image/png,image/webp';input.hidden=true
 input.onchange=()=>run(async()=>{
  if(!input.files[0])return
  const path='img/u/'+newId()+'.jpg'
  uploads[path]=await resize(input.files[0])
  obj[key]=path;change();section(true)
 })
 if(obj[key]){const img=el('img');img.src=image(obj[key]);img.alt=title;e.append(img)}
 e.append(input,btn(title,()=>input.click()))
 if(fallback&&obj[key])e.append(btn(fallback,()=>{obj[key]='';change();section(true)}))
 return e
}
function pickPhoto(title,obj,key,done){
 const list=[...new Set((work.albums||[]).flatMap(a=>[a.cover,...a.photos]).filter(Boolean))]
 const e=el('div',null,'m-pick')
 e.append(el('h3',title))
 if(!list.length){e.append(el('p','В галерее пока нет фото. Добавьте их во вкладке Галерея.','m-help'));return e}
 const grid=el('div',null,'m-pick-grid')
 for(const path of list){
  const b=el('button',null,'m-pick-item');b.type='button'
  b.setAttribute('aria-pressed',obj[key]===path)
  const img=el('img');img.src=image(path);img.alt='';img.loading='lazy';b.append(img)
  b.setAttribute('aria-label','Фото '+(grid.childElementCount+1))
  b.onclick=()=>{obj[key]=path;change();if(done)done();section(true)}
  grid.append(b)
 }
 e.append(grid)
 return e
}
function move(list,item,delta){
 const i=list.indexOf(item)
 if(i+delta<0||i+delta>=list.length)return
 list.splice(i,1);list.splice(i+delta,0,item);change();section(true)
}
function reorder(list,p,remove){
 const prev=btn('↑ Выше',()=>move(list,p,-1)),next=btn('↓ Ниже',()=>move(list,p,1))
 prev.disabled=list[0]===p;next.disabled=list.at(-1)===p
 return group(prev,next,btn('Удалить',remove,'m-btn danger'))
}
function redirectThemes(item){
 const replacement=active().find(x=>x!==item)
 if(!replacement)return false
 for(const t of work.themes)if(t.product===item.id)t.product=replacement.id
 return true
}
let choosingPhoto=null
function editProduct(panel){
 const p=work.products.find(x=>x.id===selected)||work.products[0]
 selected=p.id
 const select=picker('Товар',work.products.map(x=>[x.id,(x.hidden?'Скрыт · ':'')+x.name]),selected,id=>{selected=id;section()})
 function add(duplicate){
  if(work.products.length>=100){status('В каталоге уже 100 товаров.',true);return}
  const item=duplicate?{...clone(p),name:p.name+' · копия'}:{name:'Новый товар',img:'',description:'',ingredients:'',unit:'шт.',prefix:'',qty:1,sizes:[1],prices:[0],photosBySize:['']}
  item.id='p'+newId();item.hidden=false
  work.products.push(item);selected=item.id;change();section()
 }
 panel.append(group(select,btn('+ Добавить',()=>add(false)),btn('Копия',()=>add(true))))
 panel.append(photo('Выбрать главное фото',p,'img'),field('Название',p,'name','text',90,()=>{select.lastChild.selectedOptions[0].textContent=p.name}),
 field('Описание',p,'description','area',3000),field('Состав и начинка',p,'ingredients','area',3000))
 panel.append(el('h3','Упаковка и цены'),group(field('Единица',p,'unit',['шт.','г','кг','мл','л','набор','уп.']),field('Как указать цену',p,'prefix',[['','Точно'],['от','От'],['до','До']])))
 panel.append(el('p','Кружок задаёт количество и цену на обложке сайта. Карточка открывается на 4 шт. Если такого варианта нет, выбран самый маленький размер.','m-help'))

 panel.append(el('p','В каталоге видно главное фото. Рядом с ценой можно выбрать из галереи фото для конкретного размера. Если его нет, покупатель увидит главное фото.','m-help'))
 panel.append(el('p','Прайс PDF собирается автоматически из товаров, цен и скидок. После публикации нажмите «Скачать прайс» на сайте. Загружать файл отдельно не нужно.','m-help'))
 p.sizes.forEach((value,i)=>{
  const radio=el('input')
  radio.type='radio';radio.name='defaultSize';radio.checked=p.qty===value;radio.setAttribute('aria-label','Размер на обложке — '+unit(p,value))
  radio.onchange=()=>{p.qty=p.sizes[i];change()}
  const del=btn('×',()=>{
   choosingPhoto=null;p.sizes.splice(i,1);p.prices.splice(i,1);p.photosBySize.splice(i,1)
   if(!p.sizes.includes(p.qty))p.qty=p.sizes[0]
   change();section(true)
  })
  del.setAttribute('aria-label','Удалить размер '+(i+1));del.disabled=p.sizes.length===1
  const row=group(radio,field('Кол-во',p.sizes,i,'number',7,()=>{if(radio.checked)p.qty=p.sizes[i]}),field('Цена, ₽',p.prices,i,'number',7),del)
  const key=p.id+'-'+i
  const path=p.photosBySize[i]
  const toggle=btn(path?'':'Фото',()=>{choosingPhoto=choosingPhoto===key?null:key;section(true)},'m-variant')
  toggle.setAttribute('aria-label','Фото для '+unit(p,value))
  toggle.setAttribute('aria-expanded',choosingPhoto===key)
  if(path){const img=el('img');img.src=image(path);img.alt='';toggle.append(img)}
  row.insertBefore(toggle,del)
  row.classList.add('m-size');panel.append(row)
  if(choosingPhoto===key){
   const done=()=>{choosingPhoto=null}
   const picker=pickPhoto('Фото для '+unit(p,value),p.photosBySize,i,done)
   if(path)picker.append(btn('Вернуть главное фото',()=>{p.photosBySize[i]='';done();change();section(true)}))
   panel.append(picker)
  }
 })
 if(p.sizes.length<24)panel.append(btn('+ Размер',()=>{p.sizes.push(Math.max(...p.sizes)+1);p.prices.push(0);p.photosBySize.push('');change();section(true)}))
 panel.append(el('h3','Новинка и скидка'),field('Метка «Новинка» на фото товара',p,'isNew','checkbox'),field('Скидка на товар',p,'sale','checkbox',0,()=>section(true)))
 if(p.sale){
  const pct=field('Скидка, %',p,'salePct','number',2)
  const pin=pct.querySelector('input');pin.max='99'
  const until=field('Действует до (включительно)',p,'saleUntil','date',10)
  const row=group(pct,until,btn('Без даты',()=>{p.saleUntil='';change();section(true)}))
  row.classList.add('m-sale')
  panel.append(row,el('p',p.saleUntil&&p.saleUntil<today()?'Срок скидки прошёл, посетители видят обычную цену. Поставьте новую дату или снимите галочку.':'Цены на сайте, в прайсе PDF и в заявке пересчитаются со скидкой. После этой даты скидка исчезнет сама, обычная цена вернётся. Без даты скидка действует, пока не снимете галочку.','m-help'))
 }
 panel.append(field('Скрыть товар из витрины и прайса',p,'hidden','checkbox',0,()=>{
  if(p.hidden&&!redirectThemes(p)){p.hidden=false;status('Нужен хотя бы один открытый товар.',true)}
  section(true)
 }))
 panel.append(reorder(work.products,p,()=>{
  if(work.products.length===1||!active().some(x=>x!==p)){status('Оставьте хотя бы один открытый товар.',true);return}
  if(!confirm('Удалить товар «'+p.name+'»? Проверьте связанные обложки перед публикацией.'))return
  redirectThemes(p)
  work.products.splice(work.products.indexOf(p),1)
  selected=active()[0].id;change();section()
 }))
}
function editThemes(panel){
 const t=work.themes.find(x=>x.id===theme)
 const names=work.themes.map(x=>[x.id,x.label])
 panel.append(field('Тема при открытии сайта',work,'theme',names),field('Показывать посетителям переключатель тем',work,'showThemes','checkbox'),el('h3','Обложка и палитра'),
 picker('Какую тему изменить',names,theme,id=>{theme=id;section()}),field('Название темы',t,'label','text',50),
 field('Товар на обложке',t,'product',active().map(p=>[p.id,p.name])),el('p','Товар на обложке открывается по кнопке с ценой. Картинку можно взять любую из галереи или загрузить свою, по умолчанию стоит фото товара.','m-help'),
 photo('Загрузить фон',t,'img','Вернуть фото товара'),pickPhoto('Или выберите фото из галереи',t,'img'),field('Заголовок',t,'title','area',100),field('Подпись',t,'text','area'))
 const colors=group(...['Основной','Текст','Кнопки','Акцент','Страница','Подложка'].map((name,i)=>field(name,t.colors,i,'color')))
 colors.classList.add('m-colors')
 panel.append(colors,btn('Вернуть опубликованные цвета',()=>{t.colors=[...base.themes.find(x=>x.id===t.id).colors];change();section(true)}))
}
function editFlavours(panel){
 panel.append(field('Показывать раздел',work,'showFlavours','checkbox'),photo('Изменить фото раздела',work,'taste'),field('Заголовок раздела',work.text,'flavours'),field('Примечание',work.text,'caution','area'))
 work.flavours.forEach((f,i)=>{
  panel.append(el('h3','Начинка '+(i+1)),field('Название начинки',f,'title','text',90),field('Описание начинки',f,'text','area',3000),reorder(work.flavours,f,()=>{
   if(!confirm('Удалить начинку?'))return
   work.flavours.splice(i,1);change();section(true)
  }))
 })
 if(work.flavours.length<50)panel.append(btn('+ Добавить начинку',()=>{work.flavours.push({title:'Новая начинка',text:''});change();section(true);panel.scrollTop=panel.scrollHeight}))
}
function validate(){
 upgrade(work)
 for(const item of work.menu){
  if(!item.title.trim())throw Error('Заполните название каждого пункта меню.')
  if(item.target.startsWith('custom-')&&!item.text.trim())throw Error('Заполните текст страницы «'+item.title+'» в меню.')
 }
 if(!active().length)throw Error('Оставьте в каталоге хотя бы один открытый товар.')
 for(const p of work.products){
  const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=9999999
  if(!p.name.trim()||!p.img||p.name.length>90)throw Error('Проверьте название и фото товара «'+p.name+'».')
  if(p.sale&&(!Number.isSafeInteger(p.salePct)||p.salePct<1||p.salePct>99))throw Error('Укажите скидку для «'+p.name+'» целым числом от 1 до 99 %.')
  if(p.saleUntil&&!/^\d{4}-\d{2}-\d{2}$/.test(p.saleUntil))throw Error('Проверьте дату скидки «'+p.name+'».')
  if(!p.sizes.every(valid)||!p.prices.every(valid)||!p.sizes.includes(p.qty)||new Set(p.sizes).size!==p.sizes.length)throw Error('Проверьте размеры и цены «'+p.name+'». Укажите целые положительные числа без повторов размеров.')
 }
 if(!/^\+?[\d\s()-]+$/.test(work.phone)||!/^([78]?\d{10})$/.test(work.phone.replace(/\D/g,'')))throw Error('Проверьте номер в разделе «Контакты».')
 if(work.showVk!==false&&!/^https:\/\/(?:vk\.ru|vk\.com)\/[a-z\d_.-]+$/i.test(work.vk))throw Error('Укажите ссылку на группу вида https://vk.ru/адрес.')
 for(const [k,v] of Object.entries(work.text))if(!v.trim())throw Error('Заполните поле «'+labels[k]+'».')
 for(const a of work.albums)if(!a.title.trim())throw Error('Укажите название каждого альбома в галерее.')
 if(work.albums.reduce((n,a)=>n+a.photos.length,0)>1000)throw Error('В галерее можно хранить до 1000 фото.')
 for(const x of work.info)if((x.photos||[]).length>100)throw Error('На странице «'+x.title+'» можно разместить до 100 фото.')
 for(const x of work.info)if(!x.title.trim())throw Error('Укажите заголовок страницы в разделе «Информация».')
 if(work.flavours.some(f=>!f.title.trim()))throw Error('Укажите названия начинок.')
 if(work.themes.some(t=>!t.title.trim()||!t.label.trim()||!active().some(p=>p.id===t.product)))throw Error('Проверьте названия, заголовки и товары на обложках.')
}
const pendingImages={}
function editGallery(panel){
 work.albums=work.albums||[]
 const list=work.albums
 const a=list.find(x=>x.id===album)||list[0]
 album=a?.id
 const create=btn('+ Новый альбом',()=>{
  if(list.length>=60){status('В галерее уже 60 альбомов.',true);return}
  const item={id:'a'+newId().slice(0,12),title:'Новый альбом',cover:'',photos:[]}
  list.push(item);album=item.id;change();section()
 })
 panel.append(el('p','Альбомы видны посетителям по кнопке «Галерея» рядом с прайсом. Пустые альбомы не показываются.','m-help'))
 if(!a){panel.append(create);return}
 panel.append(group(picker('Альбом',list.map(x=>[x.id,x.title+' · '+x.photos.length+' фото']),album,id=>{album=id;armed='';section()}),create))
 panel.append(field('Название альбома',a,'title','text',90))
 const input=el('input')
 input.type='file';input.accept='image/jpeg,image/png,image/webp';input.multiple=true;input.hidden=true
 input.onchange=()=>run(async()=>{
  const files=[...input.files]
  if(a.photos.length+files.length>400)throw Error('В альбоме слишком много фото.')
  let n=0
  for(const f of files){
   status('Готовим фото '+(++n)+' из '+files.length+'…')
   const path='img/u/'+newId()+'.jpg'
   uploads[path]=await resize(f)
   a.photos.push(path)
  }
  if(!a.cover)a.cover=a.photos[0]
  change();section(true)
  if(Object.keys(uploads).length>20)status('Новых фото больше 20. Публикуйте частями: не больше 20 новых фото за одну публикацию.',true)
 })
 panel.append(input,group(btn('+ Добавить фото',()=>input.click()),el('span','Можно выбрать несколько сразу. За одну публикацию до 20 новых фото.','m-help')))
 const grid=el('div',null,'m-shots')
 a.photos.forEach((path,i)=>{
  const cell=el('div',null,'m-shot'+(a.cover===path?' m-main':''))
  const img=el('img');img.src=image(path);img.alt='Фото '+(i+1)
  const prev=btn('←',()=>{a.photos.splice(i,1);a.photos.splice(i-1,0,path);change();section(true)})
  const next=btn('→',()=>{a.photos.splice(i,1);a.photos.splice(i+1,0,path);change();section(true)})
  prev.disabled=i===0;next.disabled=i===a.photos.length-1
  prev.setAttribute('aria-label','Фото '+(i+1)+' левее');next.setAttribute('aria-label','Фото '+(i+1)+' правее')
  const star=btn(a.cover===path?'Обложка':'На обложку',()=>{a.cover=path;change();section(true)})
  star.disabled=a.cover===path
  const del=btn('×',()=>{a.photos.splice(i,1);if(a.cover===path)a.cover=a.photos[0]||'';change();section(true)},'m-btn danger')
  del.setAttribute('aria-label','Удалить фото '+(i+1))
  cell.append(img,group(prev,next,del),star)
  grid.append(cell)
 })
 if(a.photos.length)panel.append(grid);else panel.append(el('p','В альбоме пока нет фото.','m-help'))
 const i=list.indexOf(a)
 const up=btn('↑ Альбом выше',()=>{list.splice(i,1);list.splice(i-1,0,a);change();section(true)}),down=btn('↓ Альбом ниже',()=>{list.splice(i,1);list.splice(i+1,0,a);change();section(true)})
 up.disabled=i===0;down.disabled=i===list.length-1
 const sure=armed===a.id
 const del=btn(sure?'Точно удалить альбом? Нажмите ещё раз':'Удалить альбом',()=>{
  if(!sure){armed=a.id;section(true);return}
  armed='';list.splice(i,1);album=list[0]?.id;change();section()
 },'m-btn danger')
 panel.append(el('h3','Порядок и удаление'),group(up,down,del))
 if(sure)panel.append(btn('Не удалять',()=>{armed='';section(true)}))
}
function editMenu(panel){
 panel.append(el('p','Эти пункты открываются кнопкой «Меню» вверху сайта. Выберите раздел или создайте свою страницу. Скрытые и пустые разделы в меню не появятся. Новости редактируются во вкладке «Информация».','m-help'))
 const list=work.menu
 for(const item of list){
  const box=el('div',null,'m-menu-item')
  const custom=item.target.startsWith('custom-')
  const options=[...menuOptions(work),['custom','Своя страница']]
  const destination=picker('Куда ведёт',options,custom?'custom':item.target,value=>{
   item.target=value==='custom'?'custom-'+newId():value
   if(value==='custom')item.text=item.text||''
   change();section(true)
  })
  box.append(group(field('Название пункта',item,'title','text',90),destination))
  if(custom)box.append(field('Текст страницы',item,'text','area',6000))
  box.append(reorder(list,item,()=>{
   if(item.text&&!confirm('Удалить пункт вместе с текстом страницы?'))return
   list.splice(list.indexOf(item),1);change();section(true)
  }))
  panel.append(box)
 }
 panel.append(btn('+ Добавить пункт',()=>{
  list.push({target:'custom-'+newId(),title:'',text:''})
  change();section()
  panel.querySelector('.m-menu-item:last-of-type input').focus()
  panel.scrollTop=panel.scrollHeight
 }))
}
function editInfo(panel){
 panel.append(el('p','Первая страница открывается из шапки сайта. Остальные ссылки находятся внизу в блоке «Информация». Пустая страница без текста и фото посетителям не показывается. Пустая строка между абзацами начинает новый абзац. Текст можно вставить из заметок или Word.','m-help'))
 for(const x of work.info){
  const area=field('Текст страницы',x,'text','area',6000)
  area.querySelector('textarea').rows=12
  panel.append(el('h3',x.title||'Страница'),field('Заголовок',x,'title','text',90),area)
  if(x.photos)panel.append(infoPhotos(x))
  panel.append(field('Скрыть страницу',x,'hidden','checkbox'))
 }
}
function infoPhotos(x){
 const box=el('div')
 const input=el('input')
 input.type='file';input.accept='image/jpeg,image/png,image/webp';input.multiple=true;input.hidden=true
 input.onchange=()=>run(async()=>{
  const files=[...input.files]
  if(x.photos.length+files.length>100)throw Error('На странице можно разместить до 100 фото.')
  let n=0
  for(const f of files){
   status('Готовим фото '+(++n)+' из '+files.length+'…')
   const path='img/u/'+newId()+'.jpg'
   uploads[path]=await resize(f)
   x.photos.push(path)
  }
  change();section(true)
  if(Object.keys(uploads).length>20)status('Новых фото больше 20. Публикуйте частями: не больше 20 новых фото за одну публикацию.',true)
 })
 box.append(input,group(btn('+ Добавить фото',()=>input.click()),el('span','Фото появятся под текстом страницы, по нажатию открываются крупно.','m-help')))
 const grid=el('div',null,'m-shots')
 x.photos.forEach((path,i)=>{
  const cell=el('div',null,'m-shot')
  const img=el('img');img.src=image(path);img.alt='Фото '+(i+1)
  const prev=btn('←',()=>{x.photos.splice(i,1);x.photos.splice(i-1,0,path);change();section(true)})
  const next=btn('→',()=>{x.photos.splice(i,1);x.photos.splice(i+1,0,path);change();section(true)})
  prev.disabled=i===0;next.disabled=i===x.photos.length-1
  const del=btn('×',()=>{x.photos.splice(i,1);change();section(true)},'m-btn danger')
  del.setAttribute('aria-label','Удалить фото '+(i+1))
  cell.append(img,group(prev,next,del))
  grid.append(cell)
 })
 if(x.photos.length)box.append(grid)
 return box
}
function safeBase(){
 return resolve(base)
}
function editAccount(panel){
 const f=el('form')
 f.innerHTML='<h3>Смена пароля</h3><label>Текущий пароль<input name="pw" autocomplete="current-password" type="password" maxlength="150" required></label><label>Новый пароль, от 12 символов<input name="next" autocomplete="new-password" type="password" minlength="12" maxlength="150" required></label><label>Повторите новый пароль<input name="again" autocomplete="new-password" type="password" minlength="12" maxlength="150" required></label><button class="m-btn">Сменить пароль</button>'
 f.onsubmit=e=>{
  e.preventDefault()
  run(async()=>{
   if(f.elements.next.value!==f.elements.again.value)throw Error('Новые пароли не совпадают.')
   status('Меняем пароль…')
   const r=await request('password',{pw:f.elements.pw.value,next:f.elements.next.value})
   session=r.token;f.reset();status('Пароль изменён. Остальные сеансы завершены.')
  })
 }
 panel.append(f,el('h3','Управление черновиком'),btn('Отменить все неопубликованные правки',()=>{
  if(!confirm('Стереть черновик на этом устройстве? Опубликованный сайт не изменится.'))return
  clearTimeout(timer);storage('delete').catch(()=>{})
  work=clone(base);selected=active()[0].id;theme=work.theme;uploads={};dirty=false
  status('Восстановлена версия '+base.rev);section()
 }),btn('Загрузить свежую версию сайта',()=>{
  if(!dirty||confirm('После обновления черновик от старой версии нельзя будет применить. Продолжить?'))location.reload()
 }))
}
function section(keep=false){
 const panel=$('#mfields'),y=keep?panel.scrollTop:0
 panel.replaceChildren()
 for(const b of dialog.querySelectorAll('.mtabs button'))b.setAttribute('aria-pressed',b.textContent===tab)
 if(tab==='Товары')editProduct(panel)
 if(tab==='Темы')editThemes(panel)
 if(tab==='Начинки')editFlavours(panel)
 if(tab==='Галерея')editGallery(panel)
 if(tab==='Меню')editMenu(panel)
 if(tab==='Информация')editInfo(panel)
 if(tab==='Контакты')panel.append(field('Телефон',work,'phone','tel',28),field('Показывать ссылку на ВКонтакте',work,'showVk','checkbox'),field('Ссылка на группу ВКонтакте',work,'vk','url',180),field('Город',work.text,'town'),field('Подпись над заголовком',work.text,'origin'),field('Название внизу',work.text,'footer'),field('Подпись внизу',work.text,'tagline'))
 if(tab==='Тексты'){
  panel.append(photo('Загрузить логотип',work,'logo','Вернуть значок конфеты'),field('Шрифт заголовков',work,'font',[['prata','Prata'],['golos','Golos Text']]),field('Сразу показывать все цены списком',work,'list','checkbox'))
  for(const [key,name] of Object.entries(labels)){
   if(['navPrice','navFlavours','navContacts','order','otitle','ogeneral','ocomment','enquire','town','origin','footer','tagline','caution','flavours'].includes(key))continue
   panel.append(field(name,work.text,key,['title','note','success'].includes(key)?'area':'text'))
  }
 }
 if(tab==='Пароль')editAccount(panel)
 panel.scrollTop=y
}
async function publish(){
 validate()
 if(!dirty){status('Все изменения уже опубликованы.');return}
 clearTimeout(timer)
 await persist()
 const files=Object.entries(uploads).map(([path,data])=>({path,b64:data.split(',')[1]}))
 if(files.length>20)throw Error(msgs.too_many_files)
 const gate=$('#mfields')
 gate.inert=true
 status('Публикуем изменения. Дождитесь ответа сервера…')
 try{
  const result=await request('save',{data:work,files,base:work.rev})
  work.rev=result.rev
  base=clone(work);dirty=false
  Object.assign(pendingImages,uploads)
  uploads={}
  await storage('delete').catch(()=>{})
  render(safeBase(),work.theme)
  section(true)
  status('Версия '+base.rev+' отправлена на сайт. Обновление у посетителей может занять несколько минут.')
 }finally{gate.inert=false}
}
function openPanel(){
 dialog.className='manager'
 dialog.innerHTML='<div class="mtop"><h2 id="masterTitle">Режим мастера</h2><button id="leave">Выйти</button><button id="try">Предпросмотр</button><button id="publish" class="btn">Опубликовать</button></div><p id="mstatus" role="status"></p><div class="mtabs"></div><div id="mfields"></div>'
 if(!dialog.open)dialog.showModal()
 document.querySelectorAll('#master button').forEach(b=>b.type='button')
 for(const t of ['Товары','Галерея','Меню','Темы','Начинки','Информация','Контакты','Тексты','Пароль']){
  $('.mtabs').append(btn(t,()=>{tab=t;section()}))
 }
 $('#leave').onclick=logout
 $('#try').onclick=()=>run(async()=>{
  validate()
  if(dirty)await persist()
  dialog.close()
  $('#preview').hidden=false
  document.body.classList.add('mastering')
  render(resolve(work),tab==='Темы'?theme:work.theme)
  if(tab==='Товары'){
   const p=get(selected)
   if(p)openProduct(p)
  }
  window.scrollTo(0,0)
 })
 $('#publish').onclick=()=>run(publish)
 status(dirty?'Черновик · посетители пока видят прежнюю версию':'На сайте версия '+base.rev)
 section()
}
$('#backEdit').onclick=()=>{ $('#preview').hidden=true;openPanel() }
$('#editor').onclick=()=>session?$('#backEdit').click():showLogin()
dialog.addEventListener('cancel',e=>{
 e.preventDefault()
 if(busy)return
 if(session)logout()
 else{dialog.close();dialog.replaceChildren()}
})
window.addEventListener('pagehide',()=>{if(dirty&&work)persist()})
if(location.hash==='#master')showLogin()
})()
