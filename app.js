const main = document.querySelector('main')
const form = document.querySelector('form')
const localServer=location.protocol==='http:'&&location.hostname==='127.0.0.1'
const providers={kk:'KKPhim',vs:'VSMov',vod:'VodPhim',nc:'Nguồn C'}
const requested=new URLSearchParams(location.search).get('source')
if(requested&&!Object.hasOwn(providers,requested)){
  const old=location.hash.match(/^#(?:film|watch)\/([a-z0-9_-]+)/i)
  const url=new URL(location.href)
  url.searchParams.delete('source')
  if(old)url.hash='all/'+encodeURIComponent(old[1].replace(/[-_]+/g,' '))
  history.replaceState(null,'',url)
}
const provider=Object.hasOwn(providers,requested)?requested:'kk'
const isKK=provider==='kk'
const isNC=provider==='nc'
const isVod=provider==='vod'
const providerName=providers[provider]
const selector=document.getElementById('provider')
selector.replaceChildren(...Object.entries(providers).map(([id,label])=>new Option(label,id)))
selector.value=provider
selector.previousElementSibling.textContent=providerName
const sourceURL=(id,hash)=>id===provider?hash:location.pathname+(id==='kk'?'':'?source='+encodeURIComponent(id))+hash
const cinemaLink=document.querySelector('.cinema')
const filterLink=document.querySelector('.filter-link')
if(!isKK){
  filterLink.href=sourceURL('kk','#filter')
  filterLink.title='Lọc phim trên KKPhim'
  if(!isVod){
    cinemaLink.href=sourceURL('kk','#phim-chieu-rap')
    cinemaLink.title='Phim chiếu rạp trên KKPhim'
  }
}
function otherSources(hash,action){
  return Object.keys(providers).filter(id=>id!==provider).map(id=>
    `<a class="switch-source" href="${esc(sourceURL(id,hash))}">${action} ${providers[id]}</a>`).join(' ')
}
const movieID=m=>(m.provider||'vs')+':'+m.slug
const available=m=>Object.hasOwn(providers,m.provider||'vs')
const movieURL=(m,mode)=>available(m)?sourceURL(m.provider||'vs','#'+mode+'/'+m.slug):
  '#all/'+encodeURIComponent(m.original_name||m.name||m.slug)
let alternate='#home'
selector.onchange=()=>{location.href=sourceURL(selector.value,alternate)}
window.addEventListener('pageshow',()=>selector.value=provider)
const labels = {'phim-moi-cap-nhat':'Phim mới cập nhật','phim-le':'Phim lẻ','phim-bo':'Phim bộ'}
const picks = [
  ['hanh-tinh-cat-phan-hai','Hành Tinh Cát: Phần Hai','Dune: Part Two',2024,166,'Khoa học viễn tưởng, Phiêu lưu, Hành động','Paul Atreides cùng Chani và người Fremen bước vào cuộc chiến trả thù cho gia tộc. Giữa tình yêu và số phận của cả vũ trụ, Paul phải ngăn chặn một tương lai kinh hoàng chỉ mình anh nhìn thấy.'],
  ['cay-co-thu-dieu-ky','Cây Cổ Thụ Diệu Kỳ','The Magic Faraway Tree',2026,110,'Gia đình, Giả tưởng, Phiêu lưu','Khi chuyển về miền quê, ba đứa trẻ phát hiện một cái cây khổng lồ dẫn đến những vùng đất kỳ diệu trên mây.'],
  ['nguoi-doi-vach-tran-su-that-178678786142926','Người Dơi','The Batman',2022,177,'Hành động, Hình sự, Bí ẩn','Một chuỗi án mạng đưa Người Dơi vào thế giới ngầm Gotham, nơi những manh mối hé lộ bí mật của chính gia đình anh.'],
  ['nghe-thay-tinh-yeu-cua-em','Nghe Thấy Tình Yêu Của Em','All I Hear Is You',2026,45,'Chính kịch, Lãng mạn','Nhạc sĩ Fang Haosheng trở về nhà sau khi gặp vấn đề về thính lực và bị cuốn vào cuộc tranh giành quyền lực trong công ty gia đình.'],
  ['oppenheimer','Oppenheimer','Christopher Nolan',2023,181,'Chính kịch, Lịch sử','Nhà vật lý J. Robert Oppenheimer dẫn dắt một nhóm nhà khoa học trong dự án Manhattan và phải đối diện với hệ quả từ phát minh của mình.']
]
const icons = {
  play:'<path fill="currentColor" d="M5 3L20 12L5 21Z"/>',
  save:'<path d="M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17L5 22Z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7v.5"/>',
  star:'<path d="M12 1l3.3 7 7.7 1-5.6 5.4L19 22l-7-3.7L5 22l1.6-7.6L1 9l7.7-1Z"/>'
}
const svg = key => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const slugOK = s => typeof s === 'string' && /^[a-z0-9_-]+$/i.test(s)
const thumb = m => (['kk','vod'].includes(m.provider) && m.poster_url) || m.thumb_url_webp || m.thumb_url || m.poster_url || ''
const spare = m => ['kk','vod'].includes(m.provider)?m.thumb_url:m.poster_url||m.thumb_url
const currentYear=new Date().getFullYear()
for(let y=currentYear;y>=1900;y--)labels['nam-phat-hanh/'+y]='Phim năm '+y
let saved = []
try { saved = JSON.parse(localStorage.getItem('mephim') || '[]').filter(m=>slugOK(m?.slug)) } catch {}
const years=new Map(picks.map(([slug,,,year])=>[slug,year]))
const year=m=>years.get(m.slug)||Number(m.year)||0
function summary(m){
  const {slug,name,original_name,quality,modified,current_episode,poster_url}=m
  return {provider:m.provider||provider,slug,name,original_name,quality,modified,current_episode,poster_url,year:year(m),
    language:m.language||m.lang,rating:m.tmdb?.vote_count>0?m.tmdb.vote_average:null,votes:Number(m.tmdb?.vote_count)||0,thumb_url:m.thumb_url,thumb_url_webp:m.thumb_url_webp}
}
let recent=[]
try{
  const data=JSON.parse(localStorage.getItem('mephim-opens')||'[]')
  if(Array.isArray(data))recent=data
}catch{}
const sorts={updated:'Mới cập nhật',new:'Mới nhất',old:'Cũ nhất',hot:'Hot trên máy này',az:'Tên A–Z',za:'Tên Z–A'}
const collator=new Intl.Collator('vi',{numeric:true,sensitivity:'accent'})
function sortBar(key,sort){
  const options=key==='saved'?{saved:'Mới lưu',...sorts}:sorts
  const bar=document.createElement('div')
  bar.className='sorts'
  bar.innerHTML=Object.entries(options).map(([id,label])=>
    `<a href="#${esc(key)}?sort=${id}" ${sort===id?'aria-current="true"':''}>${label}</a>`).join('')
  if(key==='phim-moi-cap-nhat'||key.startsWith('nam-phat-hanh/')){
    const select=document.createElement('select')
    select.setAttribute('aria-label','Năm phát hành')
    select.add(new Option('Tất cả năm','phim-moi-cap-nhat'))
    for(let y=currentYear;y>=1900;y--)select.add(new Option(y,'nam-phat-hanh/'+y))
    select.value=key
    select.onchange=()=>location.hash=select.value+'?sort='+sort
    bar.append(select)
  }
  return bar
}
function showGrid(box,items,sort,total){
  const counts=new Map()
  let note=''
  if(sort==='popular'){
    items.sort((a,b)=>b.votes-a.votes)
    note=' · Theo số lượt đánh giá TMDB trong các phim đã tải'
  }else if(sort==='hot'){
    for(const m of recent)counts.set(movieID(m),(counts.get(movieID(m))||0)+1)
    items.sort((a,b)=>(counts.get(movieID(b))||0)-(counts.get(movieID(a))||0))
    note=' · Theo số lần mở trang xem trong 7 ngày trên máy này'
  }else if(sort==='new'||sort==='old'){
    note=' · Theo năm phát hành'
    items.sort((a,b)=>{
      const x=year(a),y=year(b)
      return x&&y && sort==='old'?x-y:y-x
    })
  }else if(sort==='az'||sort==='za'){
    items.sort((a,b)=>collator.compare(a.name,b.name)*(sort==='az'?1:-1))
  }else if(sort==='updated'){
    items.sort((a,b)=>(Date.parse(b.modified)||0)-(Date.parse(a.modified)||0))
  }
  const count=total>=items.length?`Hiển thị ${items.length} / ${total.toLocaleString('vi-VN')} phim`:`${items.length} phim đã tải`
  box.innerHTML=`<p class="summary" role="status">${count}${note}</p>`+grid(items,counts)
}
let request
const cache = new Map()
const blockedLinks=new Set()
async function checkBlocked(url,signal){
  if(!localServer)return false
  const match=url?.match(/^https:\/\/(embed\d{0,2})\.streamc\.xyz\/embed\.php\?hash=([a-f0-9]{32})$/)
  if(!match)return false
  if(blockedLinks.has(url))return true
  try{
    const res=await fetch('/api/streamc/'+match[1]+'/'+match[2],{method:'HEAD',headers:{'X-MePhim':'1'},signal})
    if(res.headers.get('X-Blocked')==='yes')blockedLinks.add(url)
  }catch{}
  return blockedLinks.has(url)
}
function detailPath(id,slug){
  return (id==='nc'?'film/':'phim/')+slug
}
async function movieData(slug,signal,id=provider){
  return (await api(detailPath(id,slug),signal,id)).movie
}
const endpoints={
  kk:'https://phimapi.com/',vs:'https://vsmov.com/api/',
  nc:localServer?'/api/nc/':'https://phim.nguonc.com/api/',
  vod:localServer?'/api/vod/':'https://api.xink.pro/api/content/'
}
function normalizeNguonC(data){
  if(data.status==='error')throw Object.assign(Error(),{status:404})
  if(data.items){
    data.pagination={totalPages:data.paginate?.total_page}
    for(const item of data.items){
      item.origin_name=item.original_name
      item.episode_current=item.current_episode
      item.modified={time:item.modified}
    }
  }
  if(data.movie){
    const m=data.movie
    m.origin_name=m.original_name
    m.content=m.description
    m.lang=m.language
    m.episode_current=m.current_episode
    m.actor=m.casts
    m.modified={time:m.modified}
    m.category=Object.values(m.category||{}).find(c=>c?.group?.name==='Thể loại')?.list||[]
    data.episodes=(m.episodes||[]).map(server=>({
      server_name:server.server_name,
      server_data:(server.items||[]).map(e=>({name:e.name,slug:e.slug,link_embed:e.embed,link_m3u8:e.m3u8}))
    }))
  }
}
async function api(path,signal,id=provider){
  const url=endpoints[id]+path
  if(signal.aborted)throw signal.reason
  const hit=cache.get(url)
  if(hit && Date.now()-hit.time<120000)return hit.data
  const controller=new AbortController()
  const cancel=()=>controller.abort()
  signal.addEventListener('abort',cancel)
  const timer=setTimeout(cancel,15000)
  try {
    const res = await fetch(url,{signal:controller.signal,headers:url.startsWith('/')?{'X-MePhim':'1'}:{}})
    if (!res.ok) {
      const wait=res.headers.get('Retry-After')
      const seconds=Number(wait)||Math.ceil((Date.parse(wait)-Date.now())/1000)||30
      throw Object.assign(Error(),{status:res.status,seconds:Math.max(1,seconds)})
    }
    const data=await res.json()
    if(id==='nc')normalizeNguonC(data)
    if(data.status===false)throw Object.assign(Error(),{status:404})
    if(id==='kk' && Array.isArray(data.data?.items)){
      data.items=data.data.items
      data.pagination=data.data.params?.pagination
      const cdn=data.data.APP_DOMAIN_CDN_IMAGE||'https://phimimg.com'
      for(const m of data.items){
        for(const field of ['thumb_url','poster_url']){
          if(m[field])m[field]=new URL(m[field],cdn+'/').href
        }
      }
    }
    if(data.movie){
      data.movie.provider=id
      const m=data.movie
      m.description=m.content
      if(/^\d+$/.test(m.time))m.time+=' phút'
      m.language=m.lang
      m.casts=Array.isArray(m.actor)?m.actor.join(', '):m.actor
      m.original_name=m.origin_name
      m.current_episode=m.episode_current
      m.modified=m.modified?.time
      m.episodes=(data.episodes||[]).map(server=>({
        server_name:server.server_name?.replace(/\s+/g,' ').trim(),
        items:(server.server_data||[]).map(ep=>({name:ep.name,slug:ep.slug,embed:ep.link_embed,m3u8:ep.link_m3u8,mp4:ep.link_mp4}))
      }))
    }
    if(data.movie?.slug || Array.isArray(data.items)){
      if(cache.size>=10) cache.delete(cache.keys().next().value)
      cache.set(url,{time:Date.now(),data})
    }
    return data
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort',cancel)
  }
}
const catalogMenus=[]
function setup(id,prefix,items){
  const el=document.getElementById(id)
  el.add(new Option(el.getAttribute('aria-label'),''))
  for(const {slug,name} of items){
    if(!slugOK(slug))continue
    const key=prefix+'/'+slug
    labels[key]=name
    el.add(new Option(name,key))
  }
  el.onchange=()=>{if(el.value)location.hash=el.value;el.selectedIndex=0}
}
labels['tv-shows']=isKK||isNC?'TV Shows':'Truyền hình thực tế'
document.querySelector('nav [href="#tv-shows"]').textContent=isKK||isNC?'TV Shows':'TV thực tế'
if(isKK||isVod)labels['phim-chieu-rap']='Phim chiếu rạp'
if(isKK)labels['hoat-hinh']='Hoạt hình'
if(provider==='vs')labels['thinh-hanh']='Thịnh hành trên '+providerName
if(isVod){
  const ongoing=document.querySelector('nav [href="#tv-shows"]')
  ongoing.href='#phim-dang-chieu'
  ongoing.textContent=labels['phim-dang-chieu']='Đang chiếu'
  delete labels['tv-shows']
  document.getElementById('language').parentElement.hidden=true
  api('taxonomies',new AbortController().signal).then(d=>{
    setup('genre','the-loai',d.categories)
    setup('country','quoc-gia',d.countries)
  }).catch(()=>{for(const id of ['genre','country'])document.getElementById(id).parentElement.hidden=true})
}else{
  setup('language','ngon-ngu',[{name:isKK||isNC?'Vietsub':'Vietsub · Subteam',slug:'vietsub'},{name:'Thuyết minh',slug:'thuyet-minh'},{name:'Lồng tiếng',slug:'long-tieng'}])
  for(const [id,path] of [['genre','the-loai'],['country','quoc-gia']]){
    const select=document.getElementById(id)
    const fallback=path==='the-loai'?['Hành động','Hoạt hình','Hài','Kinh dị','Gia đình']:['Việt Nam','Nhật Bản','Trung Quốc','Hàn Quốc','Mỹ']
    const fill=items=>{select.replaceChildren();setup(id,path,items)}
    if(isNC){
      const names=id==='genre'?'Hành động,Phiêu lưu,Hoạt hình,Phim hài,Hình sự,Tài liệu,Chính kịch,Gia đình,Giả tưởng,Lịch sử,Kinh dị,Phim nhạc,Bí ẩn,Lãng mạn,Khoa học viễn tưởng,Gây cấn,Chiến tranh,Tâm lý,Tình cảm,Cổ trang,Miền Tây':'Nhật Bản,Trung Quốc,Mỹ,Hàn Quốc,Anh,Hồng Kông,Pháp,Thái Lan,Canada,Đức,Ấn Độ,Tây Ban Nha,Việt Nam,Italy,Úc,Đài Loan,Philippines,Bỉ,Brazil,Nga'
      fallback.splice(0,fallback.length,...names.split(','))
    }
    fill(fallback.map(name=>({name,slug:name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replaceAll(' ','-')})))
    if(!isNC)catalogMenus.push(api(path,new AbortController().signal).then(d=>fill(d.data.items)).catch(()=>{}))
  }
}
form.onsubmit = e=>{
  e.preventDefault()
  let q = form.querySelector('input').value.trim()
  const id=q.match(/^(?:(?:https?:\/\/)?(?:(?:www|m)\.)?imdb\.com\/title\/)?(tt\d{7,10})(?:[/?#].*)?$/i)?.[1]
  if(id){location.hash='imdb/'+id.toLowerCase();return}
  q=q.slice(0,120)
  if(!isNC && q.toLowerCase()==='cây thần kỳ ở vùng đất xa xôi')q='The Magic Faraway Tree'
  if(q) location.hash='search/'+encodeURIComponent(q)
}
function actions(m){
  const last=recent.find(r=>movieID(r)===movieID(m))
  const on = saved.some(x=>movieID(x)===movieID(m))
  return `<div class="actions"><a class="btn" href="${movieURL(m,'watch')}">${svg('play')} ${last?.label?'Xem tiếp · '+esc(last.label):'Xem ngay'}</a>
    <button class="save ${on?'on':''}" aria-pressed="${on}" aria-label="Lưu vào tủ phim" title="${on?'Bỏ lưu':'Lưu vào tủ phim'}">${svg('save')}</button>
    <a class="btn detail" title="Chi tiết phim" aria-label="Chi tiết phim" href="${movieURL(m,'film')}">${svg('info')}</a></div>`
}
function storeSaved(next){
  try {localStorage.setItem('mephim',JSON.stringify(next))}
  catch {alert('Không thể lưu phim. Hãy kiểm tra bộ nhớ trình duyệt.');return false}
  saved=next
  return true
}
function bindSave(m){
  main.querySelector('.save').onclick = e=>{
    const next = saved.filter(x=>movieID(x)!==movieID(m))
    if(next.length===saved.length) next.unshift(summary(m))
    if(!storeSaved(next))return
    e.currentTarget.parentElement.outerHTML=actions(m)
    bindSave(m)
  }
}
function meta(m, genres){
  return `<h1>${esc(m.name)}</h1><div class="sub">${esc(m.original_name)}</div>
    <div class="meta"><b>${esc(m.quality || 'HD')}</b>${[m.year,m.time,m.language].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('')}</div>
    <div class="types">${genres.map(g=>`<span>${esc(g)}</span>`).join('')}</div>
    <p>${esc((m.description||'').replace(/<[^>]*>/g,'').replace(/^Giới thiệu: /,''))}</p>`
}
function hero(i){
  const [slug,name,original_name,year,min,genres,description]=picks[i]
  const source=slug==='nghe-thay-tinh-yeu-cua-em'?'vs':provider
  const id=isKK && slug.startsWith('nguoi-doi-')?'nguoi-doi-2022':slug
  const m={provider:source,slug:id,name,original_name,year,time:min+' phút',language:'Vietsub',description,thumb_url:'images/'+slug+'-1440.jpg'}
  const box=main.querySelector('.hero')
  box.innerHTML=`<img class="back" fetchpriority="high" src="${m.thumb_url}" alt="">
    <div class="copy"><div class="eyebrow">${svg('star')} Phim nổi bật</div>${meta(m,genres.split(', '))}${actions(m)}</div>
    <div class="slides">${picks.map(([s,n],j)=>`<button aria-label="${n}" aria-pressed="${i===j}"><img alt="" src="images/${s}-180.jpg"></button>`).join('')}</div>`
  box.querySelectorAll('.slides button').forEach((b,j)=>b.onclick=()=>{hero(j);box.querySelectorAll('.slides button')[j].focus({preventScroll:true})})
  bindSave(m)
}
function formatInfo(m){
  return [m.quality,m.language||m.lang].filter(Boolean).join(' · ')
}
function grid(items,counts){
  return `<div class="grid">${items.filter(m=>slugOK(m.slug)).map(m=>{
    const retired=!available(m)
    const ep = retired?'Tìm lại':/^tập \d+/i.test(m.current_episode)?m.current_episode:m.rating?'★ '+m.rating:m.quality || m.year || 'Phim'
    const info=retired?'Nguồn đã ngừng':counts&&formatInfo(m)!==ep?formatInfo(m):''
    const card=`<a class="card" href="${movieURL(m,'film')}"><div class="cover">
      <img loading="lazy" decoding="async" src="${esc(thumb(m))}" data-alt="${esc(spare(m))}" alt="${esc(m.name)}">
      <span class="badge">${esc(ep)}</span></div>
      <strong>${esc(m.name)}</strong><small>${year(m)||'—'} · ${esc(m.original_name)}${!retired&&(m.provider||'vs')!==provider?' · '+esc(providers[m.provider||'vs']):''}</small>
      ${info?`<small title="${esc(info)}">${esc(info)}</small>`:''}${counts?.size?`<small class="score">${counts.get(movieID(m))||0} lần mở</small>`:''}</a>`
    return retired&&location.hash.startsWith('#saved')?`<div>${card}<button data-forget="${esc(movieID(m))}">Bỏ lưu</button></div>`:card
  }).join('')}</div>`
}
main.addEventListener('error',e=>{
  const img=e.target
  if(img.dataset?.alt && img.src!==img.dataset.alt){img.src=img.dataset.alt;delete img.dataset.alt}
  else if(img.matches('.cover img,.info img'))img.hidden=true
},true)
const head = (name,link='')=>`<div class="head"><h2>${esc(name)}</h2>${link?`<a class="more" href="#${link}">Xem tất cả</a>`:''}</div>`
function retry(box,error,again=render,existingButton){
  const messages={
    401:providerName+' không chấp nhận khóa truy cập (401).',
    502:'Không kết nối được với '+providerName+' (502).',
    503:providerName+' đang tạm ngừng phục vụ (503).',
    403:providerName+' từ chối truy cập (403).',
    404:'Không tìm thấy phim hoặc bộ lọc (404).',
    422:'Tham số không hợp lệ (422). Hãy kiểm tra từ khóa hoặc bộ lọc.',
    429:`Quá nhiều yêu cầu (429). Hãy chờ ${error.seconds} giây.`
  }
  box.innerHTML='<span role="alert"></span>'
  box.firstChild.textContent=messages[error.status]||'Không tải được dữ liệu từ '+providerName+'.'
  if(isNC||isVod)box.insertAdjacentHTML('beforeend',' '+otherSources(alternate,'Mở'))
  const button=existingButton||document.createElement('button')
  if(!existingButton){
    button.textContent='Thử lại'
    button.onclick=again
    box.append(' ',button)
  }
  button.disabled=false
  if(error.status===429){
    button.disabled=true
    setTimeout(()=>button.disabled=false,error.seconds*1000)
  }
}
function searchPath(id,q){
  const prefix={kk:'v1/api/tim-kiem?keyword=',vs:'tim-kiem?keyword=',nc:'films/search?keyword=',vod:'tim-kiem?q='}
  return prefix[id]+encodeURIComponent(q)+'&'
}
const filterTypes={'phim-moi-cap-nhat':'Tất cả','phim-chieu-rap':'Chiếu rạp','phim-le':'Phim lẻ','phim-bo':'Phim bộ','hoat-hinh':'Hoạt hình','tv-shows':'TV Shows'}
const filterSorts={updated:sorts.updated,popular:'Hot nhất · TMDB',new:sorts.new,old:sorts.old,az:sorts.az,za:sorts.za,hot:sorts.hot}
let moreGenres=false
function filterPanel(key,query,signal){
  const type=key==='phim-chieu-rap'?key:Object.hasOwn(filterTypes,query.get('type'))?query.get('type'):'phim-moi-cap-nhat'
  const sort=Object.hasOwn(filterSorts,query.get('sort'))?query.get('sort'):'updated'
  const genres=[...new Set((query.get('category')||'').split(',').filter(slugOK))].slice(0,30)
  const params=new URLSearchParams()
  if(genres.length)params.set('category',genres.join(','))
  const country=query.get('country')
  if(slugOK(country))params.set('country',country)
  const year=query.get('year')
  if(/^\d{4}$/.test(year)&&year>=1900&&year<=currentYear)params.set('year',year)
  const lang=query.get('sort_lang')
  if(['vietsub','long-tieng','thuyet-minh'].includes(lang))params.set('sort_lang',lang)
  function url(field,value){
    const next=new URLSearchParams(params)
    if(sort!=='updated')next.set('sort',sort)
    if(field!=='type'&&field)(value&&value!=='updated')?next.set(field,value):next.delete(field)
    const selected=field==='type'?value:type
    const cinema=selected==='phim-chieu-rap'
    if(!cinema&&selected!=='phim-moi-cap-nhat')next.set('type',selected)
    return (cinema?'#phim-chieu-rap':'#filter')+(next.size?'?'+next:'')
  }
  const panel=document.createElement('section')
  panel.className='filters'
  panel.setAttribute('aria-label','Bộ lọc phim')
  const chip=(name,href,on)=>`<a href="${esc(href)}" ${on?'aria-current="true"':''}>${esc(name)}</a>`
  panel.innerHTML=`<div class="filter-row"><b>Loại phim</b><div class="chips">${Object.entries(filterTypes).map(([id,name])=>chip(name,url('type',id),type===id)).join('')}</div></div>
    <div class="filter-row"><b>Thể loại</b><div class="chips genres"></div></div>
    <div class="filter-fields"></div>`
  const fields=panel.querySelector('.filter-fields')
  function field(key,label,options,value){
    const wrap=document.createElement('label')
    wrap.textContent=label
    const select=document.createElement('select')
    select.name=key
    select.setAttribute('aria-label',label)
    for(const [id,name] of options)select.add(new Option(name,id))
    if(value)select.value=value
    select.onchange=()=>location.hash=url(key,select.value)
    wrap.append(select)
    fields.append(wrap)
    return select
  }
  const years=[['','Tất cả năm']]
  for(let y=currentYear;y>=1900;y--)years.push([y,y])
  const options=id=>Array.from(document.getElementById(id).options).slice(1).map(o=>[o.value.split('/')[1],o.text])
  const countries=field('country','Quốc gia',[['','Tất cả quốc gia']],country)
  field('year','Năm sản xuất',years,year)
  field('sort_lang','Ngôn ngữ',[['','Tất cả ngôn ngữ'],...options('language')],lang)
  field('sort','Sắp xếp',Object.entries(filterSorts),sort)
  function fill(){
    if(signal.aborted)return
    const choices=new Map(options('genre'))
    for(const id of genres)if(!choices.has(id))choices.set(id,id.replaceAll('-',' '))
    const preferred=['hanh-dong','tinh-cam','hai-huoc','kinh-di','co-trang','vien-tuong','hinh-su','tam-ly']
    const ordered=[...new Set([...preferred,...choices.keys()])].filter(id=>choices.has(id))
    const chips=panel.querySelector('.genres')
    function drawGenres(){
      const shown=ordered.filter((id,i)=>moreGenres||i<8||genres.includes(id))
      chips.innerHTML=chip('Tất cả',url('category',''),!genres.length)+shown.map(id=>{
        const on=genres.includes(id)
        const selection=on?genres.filter(g=>g!==id):[...genres,id]
        return chip(choices.get(id),url('category',selection.join(',')),on)
      }).join('')
      if(ordered.length>8){
        const toggle=document.createElement('button')
        toggle.textContent=moreGenres?'Thu gọn':'+ Thêm'
        toggle.setAttribute('aria-expanded',moreGenres)
        toggle.onclick=()=>{moreGenres=!moreGenres;drawGenres();chips.querySelector('button').focus({preventScroll:true})}
        chips.append(toggle)
      }
    }
    drawGenres()
    const list=new Map(options('country'))
    if(country&&params.has('country')&&!list.has(country))list.set(country,country.replaceAll('-',' '))
    countries.length=1
    for(const [id,name] of list)countries.add(new Option(name,id))
    countries.value=params.get('country')||''
  }
  fill()
  Promise.all(catalogMenus).then(fill)
  return {type,sort,panel,params}
}
function listPath(key,q,sort,params){
  const order=isKK && (sort==='new'||sort==='old')?'sort_field=year&sort_type='+(sort==='new'?'desc':'asc')+'&':''
  if(key.startsWith('search/'))return searchPath(provider,q)+order+'page='
  if(isNC)return 'films/'+(['phim-le','phim-bo','tv-shows'].includes(key)?'danh-sach/':'')+key+'?page='
  if(isVod)return key.includes('/')?key.replace('nam-phat-hanh/','nam/')+'?page=':key+'/page/'
  const routes=isKK?{'phim-moi-cap-nhat':'danh-sach'}:{'tv-shows':'the-loai/truyen-hinh-thuc-te','ngon-ngu/vietsub':'danh-sach/subteam'}
  const catalog=routes[key]||(!key.includes('/')?'danh-sach/'+key:key.replace('nam-phat-hanh/','nam/').replace('ngon-ngu/',isKK?'danh-sach/phim-':'danh-sach/'))
  return (isKK?'v1/api/':'')+catalog+'?'+(params?.size?params+'&':'')+order+'page='
}
let lastList
async function list(box,key,page,home,signal,sort='updated',filters){
  const search=key.startsWith('search/')
  const q=search?decodeURIComponent(key.slice(7)):''
  if(search)form.querySelector('input').value=q
  const path=listPath(key,q,sort,filters?.params)
  const title=filters&&key==='phim-moi-cap-nhat'?'Lọc phim':labels[key]||key.split('/').pop().replaceAll('-',' ')
  box.innerHTML=head(search?'Kết quả cho “'+q+'”':title,home?key:'')
  if(search)box.insertAdjacentHTML('beforeend',`<a class="all-link" href="#all/${esc(encodeURIComponent(q))}">Tìm trên cả ${Object.keys(providers).length} nguồn →</a>`)
  if(filters){
    document.title=title+' | MêPhim'
    box.firstChild.insertAdjacentHTML('beforeend','<a class="reset-filters" href="#filter">Đặt lại</a>')
    box.append(filters.panel)
  }else if(!home){
    if(isVod&&key==='phim-chieu-rap')box.firstChild.insertAdjacentHTML('beforeend','<a class="all-link" href="'+esc(sourceURL('kk','#phim-chieu-rap'))+'">Lọc trên KKPhim</a>')
    box.append(sortBar(key,sort))
  }
  const results=document.createElement('div')
  const pages=document.createElement('div')
  pages.className='pages'
  box.append(results,pages)
  const state=!home && lastList?.path===path && lastList.start===page && Date.now()-lastList.time<120000?
    lastList:{path,start:page,time:Date.now(),items:new Map(),next:page,total:0}
  if(!home)lastList=state
  function draw(){
    const items=[...state.items.values()]
    if(!items.length){
      results.innerHTML=filters?'<p role="status">Không tìm thấy phim phù hợp. Hãy bỏ bớt tiêu chí hoặc <a class="reset-filters" href="#filter">đặt lại bộ lọc</a>.</p>':'<p>Không tìm thấy phim.</p>'+(search?otherSources(alternate,'Tìm trên'):'')
      pages.replaceChildren()
      return
    }
    if(home){results.innerHTML=grid(items.slice(0,6));pages.remove();return}
    showGrid(results,items,sort,state.count)
    pages.innerHTML=state.next<=state.total?
      `<button>Tải thêm phim</button><span>Trang ${state.next-1} / ${state.total}</span>`:''
    if(pages.firstChild)pages.firstChild.onclick=load
  }
  async function load(){
    pages.textContent='Đang tải phim…'
    try{
      const {items,pagination}=await api(path+state.next,signal)
      if(signal.aborted)return
      if(!Array.isArray(items))throw Error()
      const before=state.items.size
      for(const m of items)if(slugOK(m?.slug))state.items.set(m.slug,summary({...m,original_name:m.origin_name,current_episode:m.episode_current,modified:m.modified?.time}))
      state.total=before===state.items.size?0:Number(pagination?.totalPages)||0
      state.count=Number(pagination?.totalItems)
      state.next++
      draw()
    }catch(error){
      if(!signal.aborted)retry(pages,error,load)
    }
  }
  if(state.items.size)draw()
  else await load()
}
// Match the same title and season across independent catalogs.
function episodeNumber(label){
  const match=String(label).trim().match(/^(?:(?:tập|tap|episode|ep)[ -]*)?(\d+)$/i)
  return match?Number(match[1]):null
}
function normalized(value){
  return String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^\p{L}\p{N}]/gu,'')
}
const movieType=m=>m.tmdb?.type||({single:'movie',movie:'movie',tv:'tv',series:'tv'})[m.type]
const seasonPattern=/(?:phần|mùa|season)\s*(\d+)\b/i
const seasonOf=m=>Number(m.tmdb?.season??m.season??m.name?.match(seasonPattern)?.[1]??m.origin_name?.match(seasonPattern)?.[1]??1)
const baseTitle=s=>String(s||'').replace(/[\[(]?\s*(?:phần|mùa|season)\s*\d+\b\s*[\])]?\s*/i,' ').replace(/^\s*[-:]\s*|\s*[-:]\s*$/g,'').trim()
function matchScore(a,b){
  if(movieType(a)&&movieType(b)&&movieType(a)!==movieType(b))return 0
  if(!a.seasonYears&&seasonOf(a)!==seasonOf(b))return 0
  if(a.imdb?.id&&b.imdb?.id)return a.imdb.id===b.imdb.id?4:0
  const tmdb=m=>m.tmdb?.id||m.tmdb_id
  if(tmdb(a)&&tmdb(b))return String(tmdb(a))===String(tmdb(b))?3:0
  const yearA=a.seasonYears?.get(seasonOf(b))||a.year
  if(!yearA||Number(yearA)!==Number(b.year))return 0
  const clean=s=>normalized(movieType(a)==='tv'||movieType(b)==='tv'?baseTitle(s):s)
  if(a.origin_name&&clean(a.origin_name)===clean(b.origin_name))return 2
  const titles=m=>[m.name,m.origin_name].map(clean).filter(Boolean)
  return titles(a).some(t=>titles(b).includes(t))?1:0
}
const imdbCache=new Map()
async function imdbResults(id,signal){
  form.querySelector('input').value=id
  let title=imdbCache.get(id)
  if(!title){
    const limit=AbortSignal.any([signal,AbortSignal.timeout(6500)])
    const results=await Promise.allSettled(['series','movie'].map(async type=>{
      const r=await fetch('https://v3-cinemeta.strem.io/meta/'+type+'/'+id+'.json',{signal:limit})
      if(!r.ok)throw Error()
      const {meta}=await r.json()
      if(meta?.imdb_id!==id||!meta.name||!parseInt(meta.year)||meta.type!==type)return
      const seasonYears=type==='series'?new Map():null
      if(seasonYears)for(const v of meta.videos||[]){
        const y=parseInt(v.released)
        if(y&&(!seasonYears.has(v.season)||y<seasonYears.get(v.season)))seasonYears.set(v.season,y)
      }
      return {origin_name:meta.name,imdb:{id},tmdb_id:meta.moviedb_id,type,year:parseInt(meta.year),seasonYears}
    }))
    if(signal.aborted)return
    title=results.find(r=>r.value)?.value
    if(!title){
      main.innerHTML=head('IMDb · '+id)+'<p role="alert">Chưa tra được mã này trên Cinemeta. Hãy kiểm tra mã hoặc tìm bằng tên phim.</p><button>Thử lại</button>'
      main.querySelector('button').onclick=render
      return
    }
    if(imdbCache.size>=20)imdbCache.delete(imdbCache.keys().next().value)
    imdbCache.set(id,title)
  }
  await allResults(title.origin_name,signal,title)
}
async function allResults(q,signal,title){
  form.querySelector('input').value=title?.imdb.id||q
  main.innerHTML=head(title?q+' ('+title.year+') · IMDb':'Tất cả nguồn · '+q)+'<p class="summary" role="status"></p><div class="grid"></div>'
  const status=main.querySelector('[role=status]')
  const gridBox=main.querySelector('.grid')
  const sources=Object.keys(providers)
  const entries=[]
  let pending=sources.length,responded=0
  function progress(){
    status.textContent=entries.length+(title?.type==='series'?' mùa':' phim')+' · '+(pending?'Đang tìm trên '+pending+' nguồn…':responded+'/'+sources.length+' nguồn phản hồi · Kết quả trang đầu')
    if(!pending&&title){
      const link=document.createElement('a')
      link.href='#all/'+encodeURIComponent(q)
      link.className='all-link'
      link.textContent='Xem cả kết quả theo tên'
      status.append(' ',link)
    }
  }
  progress()
  const limit=AbortSignal.any([signal,AbortSignal.timeout(8500)])
  await Promise.allSettled(sources.map(async id=>{
    try{
      const {items}=await api(searchPath(id,q)+'1',limit,id)
      if(limit.aborted||!Array.isArray(items))return
      responded++
      for(const m of items){
        if(!slugOK(m.slug)||(title&&!matchScore(title,m)))continue
        let entry=entries.find(e=>e.items.every(item=>matchScore(item,m)))
        if(!entry){
          const box=document.createElement('div')
          const links=document.createElement('div')
          links.className='catalog-links'
          box.append(links)
          gridBox.append(box)
          if(title?.type==='series')box.style.order=seasonOf(m)
          entry={items:[],links,box,priority:Infinity}
          entries.push(entry)
        }
        entry.items.push(m)
        const priority=sources.indexOf(id)
        if(priority<entry.priority){
          const holder=document.createElement('div')
          holder.innerHTML=grid([{...m,provider:id,original_name:m.origin_name,current_episode:m.episode_current}])
          entry.box.replaceChildren(holder.querySelector('.card'),entry.links)
          entry.priority=priority
        }
        const link=document.createElement('a')
        link.href=movieURL({...m,provider:id},'film')
        link.textContent=[providers[id],formatInfo(m)].filter(Boolean).join(' · ')
        link.style.order=priority
        entry.links.append(link)
      }
    }finally{
      pending--
      progress()
    }
  }))
}
async function matchedMovie(m,id,signal){
  const name=m.origin_name||m.name
  const q=movieType(m)==='tv'?baseTitle(name)||name:name
  const candidates=(await api(searchPath(id,q)+'1',signal,id)).items||[]
  const ranked=candidates.filter(item=>slugOK(item.slug)&&matchScore(m,item))
    .sort((a,b)=>matchScore(m,b)-matchScore(m,a))
  const slugs=new Set(ranked.slice(0,3).map(item=>item.slug))
  if(!slugs.size)slugs.add(m.slug)
  for(const slug of slugs){
    try{
      const match=await movieData(slug,signal,id)
      if(slugOK(match?.slug)&&matchScore(m,match)&&match.episodes.some(s=>s.items.some(playback)))return match
    }catch(e){if(signal.aborted||e.status!==404)throw e}
  }
}
function sourcePicker(m,watch){
  const panel=main.querySelector('.matches')
  const button=panel.querySelector('button')
  const results=panel.querySelector('.match-results')
  const status=panel.querySelector('small')
  let current=null
  const found=[]
  function draw(){
    results.replaceChildren()
    for(const film of found){
      const servers=film.episodes.filter(s=>s.items.some(ep=>
        (current===null||episodeNumber(ep.name)===current)&&playback(ep)&&!blockedLinks.has(ep.embed)))
      if(!servers.length)continue
      const a=document.createElement('a')
      a.href=movieURL(film,watch?'watch':'film')+(watch&&current!==null?'?ep='+current:'')
      const names=[...new Set(servers.map(s=>s.server_name))].join(', ')
      a.textContent=[providers[film.provider],film.quality,names,film.provider==='vod'?'Có thể cần xác minh':''].filter(Boolean).join(' · ')
      results.append(a)
    }
    if(!button.disabled)status.textContent=results.children.length?'Chọn bản phim để mở.':'Chưa tìm thấy bản trùng khớp có tập phát.'
  }
  button.onclick=async()=>{
    button.disabled=true
    status.textContent='Đang đối chiếu các nguồn…'
    found.length=0
    results.replaceChildren()
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(8500)])
    await Promise.allSettled(Object.keys(providers).filter(id=>id!==provider).map(async id=>{
      const match=await matchedMovie(m,id,signal)
      if(match&&id==='nc'){
        const ep=match.episodes.flatMap(s=>s.items).find(e=>current===null||episodeNumber(e.name)===current)
        await checkBlocked(ep?.embed,signal)
      }
      if(match&&!signal.aborted){
        found.push(match)
        draw()
      }
    }))
    button.disabled=false
    button.textContent='Tìm lại'
    draw()
  }
  return label=>{
    current=episodeNumber(label)
    if(found.length)draw()
  }
}
let hlsLibrary
let activeHls
function stopHls(){
  activeHls?.destroy()
  activeHls=null
}
async function startHls(media,url,failed){
  if(!window.MediaSource && media.canPlayType('application/vnd.apple.mpegurl')){
    media.src=url
    return
  }
  if(!hlsLibrary)hlsLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='hls.light.min.js'
    script.onload=resolve
    script.onerror=()=>{hlsLibrary=null;reject(Error())}
    document.head.append(script)
  })
  try{
    await hlsLibrary
    if(!media.isConnected)return
    if(!window.Hls?.isSupported())return failed()
    const hls=activeHls=new Hls({maxBufferLength:12,maxMaxBufferLength:24,backBufferLength:10,capLevelToPlayerSize:true})
    hls.on(Hls.Events.ERROR,(_,e)=>{if(e.fatal && hls===activeHls)failed()})
    hls.loadSource(url)
    hls.attachMedia(media)
  }catch{if(media.isConnected)failed()}
}
function playback(ep){
  for(const value of [ep?.mp4,ep?.embed,ep?.m3u8]){
    if(typeof value!=='string')continue
    let url
    try{url=new URL(value)}catch{continue}
    if(url.protocol!=='https:')continue
    const hls=value===ep.m3u8 || /\.m3u8$/i.test(url.pathname)
    return {url:url.href,hls:hls?url.href:/^https:\/\//i.test(ep.m3u8)?ep.m3u8:null,video:hls || value===ep.mp4 || /\.(mp4|webm)$/i.test(url.pathname)}
  }
}
function references(m){
  const links=[]
  const t=m.tmdb
  if(/^\d+$/.test(t?.id) && ['tv','movie'].includes(t.type)){
    const season=t.type==='tv' && Number.isInteger(t.season)?'/season/'+t.season:''
    links.push(`<a target="_blank" rel="noopener" href="https://www.themoviedb.org/${t.type}/${t.id}${season}">TMDB · ${t.id}${season?' · Mùa '+t.season:''} ↗</a>`)
  }
  const id=m.imdb?.id
  if(/^tt\d+$/.test(id))links.push(`<a target="_blank" rel="noopener" href="https://www.imdb.com/title/${id}/">IMDb · ${id} ↗</a>`)
  return links.length?'<div class="refs">'+links.join('')+'</div>':''
}
function movie(m,watch,refresh=false){
  stopHls()
  const pick=(isKK||provider==='vs') && picks.find(p=>p[0]===m.slug)
  if(pick)m={...m,year:pick[3],time:pick[4]+' phút'}
  document.title=m.name+' | MêPhim'
  alternate='#search/'+encodeURIComponent(m.origin_name||m.name)
  const other=`<div class="matches"><button>Tìm bản khác</button><small role="status"></small><div class="match-results"></div></div>`
  const servers=Array.isArray(m.episodes)?m.episodes:[]
  if(!watch){
    const genres=Array.isArray(m.category)?m.category:[]
    main.innerHTML=`<section class="info"><img src="${esc(thumb(m))}" data-alt="${esc(spare(m))}" alt=""><div>
      ${meta(m,genres.map(g=>g.name))}<p>${esc([m.current_episode,m.casts].filter(Boolean).join(' · '))}</p>${references(m)}${actions(m)}${other}</div></section>`
    bindSave(m)
    sourcePicker(m,false)
    return
  }
  main.innerHTML=head(m.name)+`<div class="watchbar">
    <a href="${movieURL(m,'film')}">← Chi tiết phim</a>
    ${isVod?'':`<a class="source" target="_blank" rel="noopener" href="${isKK?'https://kkphim1.com':isNC?'https://phim.nguonc.com':'https://vsmov.com'}/phim/${m.slug}">Trang phim ${providerName} ↗</a>`}
    </div>${other}<div id="player"><p>Phim chưa có tập phát.</p></div>`
  const matchEpisode=sourcePicker(m,true)
  const player=main.querySelector('#player')
  const sources=[]
  for(const server of servers){
    if(!Array.isArray(server?.items))continue
    const items=[]
    for(const ep of server.items){
      const src=playback(ep)
      if(!src)continue
      const label=/^\d+$/.test(ep.name)?'Tập '+ep.name:ep.name||'Xem phim'
      items.push({src,label,key:ep.slug||label})
    }
    if(items.length)sources.push({name:server.server_name||'Nguồn '+(sources.length+1),items})
  }
  if(!sources.length){
    main.querySelector('.matches button').click()
    return
  }
  const previous=recent.find(r=>movieID(r)===movieID(m))
  const requestedEp=new URLSearchParams(location.hash.split('?')[1]).get('ep')
  const wanted=requestedEp && !refresh?sources.flatMap(s=>s.items).find(ep=>episodeNumber(ep.label)===Number(requestedEp)):null
  let current=wanted?.key||previous?.episode
  player.innerHTML=`<div class="controls">
    <select aria-label="Máy chủ"></select>
    <button class="prev">← Tập trước</button>
    <strong aria-live="polite"></strong>
    <button class="next">Tập sau →</button>
    <button class="mode" hidden>Phát nhẹ</button>
    <button class="reload">Tải lại tập</button>
    <a class="direct" target="_blank" rel="noopener">Mở tập ↗</a>
    </div><div class="screen"></div><p class="hint"></p><div class="episodes"></div>`
  const select=player.querySelector('select')
  const group=player.querySelector('.episodes')
  const screen=player.querySelector('.screen')
  const hint=player.querySelector('.hint')
  const prev=player.querySelector('.prev')
  const next=player.querySelector('.next')
  const direct=player.querySelector('.direct')
  const mode=player.querySelector('.mode')
  let lightweight=false
  sources.forEach((s,i)=>select.add(new Option(s.name,i)))
  const matches=s=>s.items.some(e=>e.key===current)
  select.selectedIndex=Math.max(0,sources.findIndex(s=>s.name===previous?.server && matches(s)))
  if(current && !matches(sources[select.selectedIndex])){
    select.selectedIndex=Math.max(0,sources.findIndex(matches))
  }
  const single=providerName+' chỉ có một máy chủ cho tập này.'
  function chooseServer(){
    const server=sources[select.selectedIndex]
    const items=server.items
    group.replaceChildren()
    function play(index){
      const ep=items[index]
      stopHls()
      current=ep.key
      matchEpisode(ep.label)
      Object.assign(entry,{server:server.name,episode:ep.key,label:ep.label})
      try{localStorage.setItem('mephim-opens',JSON.stringify(recent))}catch{}
      group.querySelector('.selected')?.classList.remove('selected')
      group.children[index].classList.add('selected')
      prev.disabled=index===0
      next.disabled=index===items.length-1
      prev.onclick=()=>play(index-1)
      next.onclick=()=>play(index+1)
      player.querySelector('strong').textContent=ep.label
      const alternatives=sources.some(s=>s!==server && matches(s))
      const advice=alternatives?'Chọn máy chủ khác để thử lại cùng tập.':single
      hint.textContent=ep.src.video?'':providerName+' · '+server.name+' · '+ep.label
      direct.href=ep.src.url
      direct.hidden=false
      const useHls=ep.src.hls && (lightweight||ep.src.video)
      mode.hidden=!ep.src.hls||ep.src.video
      mode.textContent=useHls?'Trình phát gốc':'Phát nhẹ'
      mode.onclick=()=>{lightweight=!lightweight;play(index)}
      if(isNC&&!ep.src.video){
        const selected=current
        hint.textContent='Nếu StreamC từ chối kết nối, chọn bản từ nguồn khác ở trên.'
        checkBlocked(ep.src.url,request.signal).then(blocked=>{
          if(!blocked||current!==selected||direct.href!==ep.src.url||!screen.isConnected)return
          direct.hidden=true
          screen.innerHTML='<p>StreamC từ chối phát tập này. Chọn bản khác ở trên hoặc thử lại sau.</p>'
          hint.textContent=''
        })
      }
      if(isVod)hint.textContent='Nếu trình phát chờ xác minh quá lâu, chọn Tìm bản khác ở trên.'
      if(location.protocol==='file:' && !ep.src.video){
        screen.innerHTML='<p>Để xem ngay trên trang, mở tệp <b>Mo-MePhim.cmd</b> trong thư mục MêPhim rồi vào <a href="http://127.0.0.1:8177/'+(isKK?'':'?source='+provider)+'#watch/'+m.slug+'">trình phát trên máy</a>. Bạn cũng có thể chọn “Mở tập” ở trên.</p>'
        hint.textContent=''
        return
      }
      screen.innerHTML=(ep.src.video||useHls)?'<video controls playsinline preload="metadata"></video>':
        '<iframe sandbox="allow-scripts allow-same-origin allow-presentation" allow="fullscreen; autoplay; picture-in-picture" allowfullscreen></iframe>'
      const media=screen.firstChild
      media.title=m.name+' · '+ep.label
      media.onerror=()=>{hint.textContent='Không tải được video. '+advice}
      if(useHls){
        hint.textContent='Phát trực tiếp · '+server.name+' · '+ep.label
        media.onerror=()=>{
          if(!media.isConnected)return
          stopHls()
          hint.textContent=mode.hidden?'Không tải được video. '+advice:'Không tải được HLS. Chọn Trình phát gốc để thử lại.'
        }
        startHls(media,ep.src.hls,media.onerror)
      }else media.src=ep.src.url
      window.scrollTo(0,0)
    }
    items.forEach((ep,i)=>{
      const button=document.createElement('button')
      button.textContent=ep.label
      button.onclick=()=>play(i)
      group.append(button)
    })
    const index=items.findIndex(e=>e.key===current)
    const missing=current && index<0
    play(Math.max(0,index))
    if(missing)hint.textContent='Máy chủ này không có tập đã chọn. Đang mở '+items[0].label+'.'
  }
  select.onchange=chooseServer
  const button=player.querySelector('.reload')
  button.onclick=async()=>{
    if(button.disabled)return
    button.disabled=true
    hint.textContent='Đang lấy lại nguồn phát…'
    if(isNC)blockedLinks.delete(direct.href)
    const {signal}=request
    cache.delete(endpoints[provider]+detailPath(provider,m.slug))
    try{
      const updated=await movieData(m.slug,signal)
      if(updated?.slug!==m.slug || !updated.episodes?.some(s=>s?.items?.some(playback)))throw Error()
      if(!signal.aborted)movie(updated,true,true)
    }catch(error){
      if(!signal.aborted)retry(hint,error,null,button)
    }
  }
  const entry=refresh && previous?previous:{...summary(m),at:Date.now()}
  if(entry!==previous)recent.unshift(entry)
  chooseServer()
  if((isNC||isVod)&&!refresh)main.querySelector('.matches button').click()
}
async function render(){
  stopHls()
  request?.abort()
  request=new AbortController()
  const {signal}=request
  const [key,params]=location.hash.slice(1).split('?')
  recent=recent.filter(r=>slugOK(r?.slug) && r.at>Date.now()-7*86400000)
  const query=new URLSearchParams(params)
  const page=Math.max(1,parseInt(query.get('page'))||1)
  const choice=query.get('sort')
  const sort=Object.hasOwn(sorts,choice)?choice:key==='saved'?'saved':'updated'
  const [mode,slug]=key.split('/')
  alternate=['the-loai','quoc-gia','nam-phat-hanh','ngon-ngu','thinh-hanh','phim-chieu-rap','phim-dang-chieu','hoat-hinh','tv-shows','watch','film'].includes(mode)?'#home':location.hash||'#home'
  window.scrollTo(0,0)
  document.title='MêPhim'
  document.querySelectorAll('header a').forEach(a=>a.classList.toggle('active',a.hash==='#'+(key||'home')))
  if(mode!=='search')form.reset()
  main.innerHTML='<p>Đang tải phim…</p>'
  try{
    if(isKK&&(key==='filter'||key==='phim-chieu-rap')){
      const filters=filterPanel(key,query,signal)
      alternate=key==='phim-chieu-rap'?'#phim-chieu-rap':'#home'
      await list(main,filters.type,page,false,signal,filters.sort,filters)
    }else if(['film','watch'].includes(mode) && slugOK(slug)){
      const m=await movieData(!isNC && slug==='cay-than-ky-o-vung-dat-xa-xoi'?'cay-co-thu-dieu-ky':slug,signal)
      if(!slugOK(m?.slug))throw Error()
      if(!signal.aborted)movie(m,mode==='watch')
    }else if(mode==='imdb'&&/^tt\d{7,10}$/.test(slug)){
      await imdbResults(slug,signal)
    }else if(mode==='all'&&slug){
      await allResults(decodeURIComponent(slug),signal)
    }else if(key==='saved'){
      main.innerHTML=head('Tủ phim')
      if(saved.length){
        main.append(sortBar(key,sort),document.createElement('div'))
        showGrid(main.lastElementChild,saved.slice(),sort)
        for(const btn of main.querySelectorAll('[data-forget]'))btn.onclick=()=>{
          if(storeSaved(saved.filter(m=>movieID(m)!==btn.dataset.forget)))render()
        }
      }else main.insertAdjacentHTML('beforeend','<p>Bấm biểu tượng đánh dấu trên phim để lưu vào đây.</p>')
    }else if(key==='hot'){
      main.innerHTML=head('Hot trên máy này')+'<div></div>'
      if(recent.length){
        showGrid(main.lastElementChild,[...new Map(recent.map(m=>[movieID(m),m])).values()],'hot')
        const clear=document.createElement('button')
        clear.textContent='Xóa lịch sử mở phim'
        clear.onclick=()=>{
          if(!confirm('Xóa lịch sử mở phim trên máy này?'))return
          try{localStorage.removeItem('mephim-opens')}catch{}
          recent=[]
          render()
        }
        main.append(clear)
      }else main.lastElementChild.textContent='Chưa có phim nào được mở trên máy này trong 7 ngày qua.'
    }else if(Object.hasOwn(labels,key)||/^(the-loai|quoc-gia)\/[a-z0-9-]+$/.test(key)||key.startsWith('search/')){
      await list(main,key,page,false,signal,sort)
    }else if(isNC||isVod){
      await list(main,'phim-moi-cap-nhat',page,false,signal,sort)
    }else{
      main.innerHTML='<section class="hero"></section>'
      hero(0)
      const shortcuts=sortBar('phim-moi-cap-nhat','updated')
      shortcuts.querySelector('[href$="=hot"]').href='#hot'
      if(isKK)shortcuts.insertAdjacentHTML('beforeend','<a href="#hoat-hinh">Hoạt hình</a>')
      main.append(shortcuts)
      for(const k of ['phim-moi-cap-nhat',isKK?'phim-chieu-rap':'thinh-hanh','phim-le','phim-bo']){
        const section=document.createElement('section')
        main.append(section)
        list(section,k,1,true,signal)
      }
    }
  }catch(error){if(!signal.aborted)retry(main,error)}
}
window.addEventListener('hashchange',render)
render()
