// Each page is rendered with the visitor's local Cyrillic fonts. No order data is sent.
function packPDF(pages){
 const chunks=[],offsets=[0],bytes=new TextEncoder()
 let size=0
 function put(v){const b=typeof v==='string'?bytes.encode(v):v;chunks.push(b);size+=b.length}
 function obj(n,text){offsets[n]=size;put(n+' 0 obj\n'+text+'\n')}
 put('%PDF-1.4\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj')
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>\nendobj')
 pages.forEach((jpg,i)=>{
  const n=3+i*3,cmd='q 595 0 0 842 0 0 cm /Image Do Q\n'
  obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Image '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>\nendobj')
  obj(n+1,'<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /Width 1240 /Height 1754 /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream')
  put(jpg);put('\nendstream\nendobj\n')
  obj(n+2,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream\nendobj')
 })
 const start=size
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const n of offsets.slice(1))put(String(n).padStart(10,'0')+' 00000 n \n')
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF')
 return new Blob(chunks,{type:'application/pdf'})
}
async function pricePDF(data){
 const c=document.createElement('canvas'),x=c.getContext('2d')
 c.width=1240;c.height=1754
 await document.fonts.ready
 const t=data.text,pages=[],ink='#431524',accent='#931531'
 const text=(s,a,b,max,size,weight=400,color=ink)=>{
  x.fillStyle=color;x.font=weight+' '+size+'px "Golos Text",Arial';x.fillText(s,a,b,max)
 }
 function lines(str,max){
  x.font='23px "Golos Text",Arial'
  const out=[]
  let line=''
  for(const word of str.trim().split(/\s+/)){
   const next=line?line+' '+word:word
   if(x.measureText(next).width>max&&line){out.push(line);line=''}
   if(x.measureText(word).width>max){
    for(const letter of word){
     if(x.measureText(line+letter).width>max){out.push(line);line=''}
     line+=letter
    }
   }else line+=line?' '+word:word
  }
  if(line)out.push(line)
  return out
 }
 let y
 function begin(){
  x.fillStyle='#fffbf6';x.fillRect(0,0,c.width,c.height)
  text(t.brand,54,83,660,51,600,accent)
  text(t.heading,764,83,420,32,500)
  y=135
 }
 function finish(){
  text(t.note,54,1620,1120,22)
  if(data.showVk!==false&&data.vk)text(data.vk.slice(8),54,1694,522,30,600)
  text(data.phone,636,1694,430,30,600)
  text(String(pages.length+1),1130,1694,65,28)
  const raw=atob(c.toDataURL('image/jpeg',.91).split(',')[1])
  pages.push(Uint8Array.from(raw,ch=>ch.charCodeAt(0)))
 }
 begin()
 for(const p of data.products.filter(p=>!p.hidden)){
  const img=new Image()
  img.src=p.img
  await img.decode()
  const wrapped=lines(p.ingredients,892)
  const rows=Math.ceil(p.sizes.length/6),height=Math.max(233,99+wrapped.length*29+rows*73)
  if(y+height>1578&&y>135){finish();begin()}
  x.fillStyle='#d5b9b1';x.fillRect(54,y,1130,2)
  const side=Math.min(img.naturalWidth,img.naturalHeight)
  x.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,54,y+20,190,190)
  text(p.name+(p.isNew?'  · Новинка':'')+(saleOn(p)?'  · '+saleText(p):''),277,y+48,903,34,600,accent)
  wrapped.forEach((s,i)=>text(s,277,y+86+i*29,895,23))
  p.sizes.forEach((q,i)=>{
   const a=277+i%6*153,b=y+112+wrapped.length*29+Math.floor(i/6)*73
   text(unit(p,q),a,b,142,21)
   text(price(p,q),a,b+32,142,26,600,accent)
  })
  y+=height
 }
 finish()
 return packPDF(pages)
}
let makingPDF=false
document.querySelectorAll('[data-pdf]').forEach(a=>a.onclick=async e=>{
 e.preventDefault()
 if(makingPDF)return
 makingPDF=true
 const info=$('#progress')
 info.hidden=false;info.textContent='Готовим прайс…'
 try{
  const url=URL.createObjectURL(await pricePDF(site))
  download(url,site.text.brand+'.pdf')
  setTimeout(()=>URL.revokeObjectURL(url),60000)
  info.hidden=true
 }catch{
  info.textContent='Не удалось создать PDF. Обновите страницу и попробуйте ещё раз.'
  setTimeout(()=>info.hidden=true,5500)
 }finally{makingPDF=false}
})
