const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',jpg:'image/jpeg',svg:'image/svg+xml',png:'image/png',txt:'text/plain'}
async function checkStreamC(req,res){
  const match=req.url.match(/^\/api\/streamc\/(embed\d{0,2})\/([a-f0-9]{32})$/)
  if(!match||req.method!=='HEAD'||req.headers['x-mephim']!=='1'||!/^127\.0\.0\.1:\d+$/.test(req.headers.host))return res.writeHead(404).end()
  try{
    const r=await fetch('https://'+match[1]+'.streamc.xyz/embed.php?hash='+match[2],{
      method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(3200)
    })
    const blocked=[401,403,404,410,451].includes(r.status)||/deny|sameorigin/i.test(r.headers.get('x-frame-options'))
    res.writeHead(200,{'X-Blocked':blocked?'yes':'no','Cache-Control':'no-store'}).end()
  }catch{res.writeHead(502).end()}
}
async function catalog(req,res){
  const nc=req.url.startsWith('/api/nc/')
  const [route,query]=req.url.slice(nc?8:9).split('?')
  if(req.method!=='GET'||req.headers['x-mephim']!=='1'||!/^127\.0\.0\.1:\d+$/.test(req.headers.host))return res.writeHead(403).end()
  const allowed=nc
    ? /^(film\/[a-z0-9_-]+|films\/(phim-moi-cap-nhat|search|(?:danh-sach|the-loai|quoc-gia|nam-phat-hanh|ngon-ngu)\/[a-z0-9_-]+))$/
    : /^(taxonomies|tim-kiem|(?:phim|the-loai|quoc-gia|nam)\/[a-z0-9_-]+|phim-(?:moi-cap-nhat|bo|le|chieu-rap|dang-chieu)\/page\/\d+)$/
  if(!allowed.test(route))return res.writeHead(404).end()
  try{
    const url=new URL((nc?'https://phim.nguonc.com/api/':'https://api.xink.pro/api/content/')+route)
    const params=new URLSearchParams(query)
    for(const key of ['q','keyword','page','limit'])if(params.has(key))url.searchParams.set(key,params.get(key).slice(0,120))
    const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9000)})
    if(!response.ok)return res.writeHead(response.status).end()
    const data=await response.json()
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }catch{res.writeHead(502).end()}
}
const server=http.createServer((req,res)=>{
  const pathname=req.url.split('?')[0]
  if(pathname.startsWith('/api/vod/')||pathname.startsWith('/api/nc/'))return catalog(req,res)
  if(pathname.startsWith('/api/streamc/'))return checkStreamC(req,res)
  const file=pathname==='/'?'index.html':pathname.slice(1)
  if(!/^(index\.html|nfilm\.svg|nfilm-180\.png|style\.css|app\.js|hls\.light\.min\.js|hls\.LICENSE\.txt|images\/[a-z0-9-]+\.jpg)$/.test(file))return res.writeHead(404).end()
  fs.readFile(path.join(__dirname,file),(err,body)=>{
    if(err)return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-cache'})
    res.end(body)
  })
})
if(require.main===module){
  const url='http://127.0.0.1:8177/'
  function open(){
    console.log('Mo NFilm: '+url)
    require('node:child_process').exec('start "" '+url,{windowsHide:true},error=>{
      if(error){
        console.error('Khong mo duoc trinh duyet. Hay mo '+url)
        process.exitCode=1
      }
    })
  }
  server.on('error',async error=>{
    if(error.code!=='EADDRINUSE')throw error
    const res=await fetch(url)
    if(!(await res.text()).includes('<title>NFilm</title>'))throw Error('Port 8177 is busy.')
    if(process.argv.includes('--open'))open()
  })
  server.listen(8177,'127.0.0.1',()=>{
    console.log('NFilm: '+url+'   -   Ctrl+C de dung')
    if(process.argv.includes('--open'))open()
  })
}
module.exports=server
