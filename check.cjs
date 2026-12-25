// Run with playwright-core available and Chrome installed. Requires the live API.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const server=require('./server.cjs')
;(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port+'/'
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage()
    p.setDefaultTimeout(15000)
    await p.goto(url)
    await p.waitForSelector('.card')
    assert.equal(await p.title(),'NFilm')
    assert.equal(await p.locator('.logo').textContent(),'NFilm')
    await p.locator('.logo img').evaluate(img=>img.decode())
    assert.equal((await fetch(url+'nfilm-180.png')).headers.get('content-type'),'image/png')
    await p.click('nav .cinema')
    await p.waitForSelector('.filters + div .card')
    assert.equal(await p.title(),'Phim chiếu rạp | NFilm')
    assert.equal(await p.locator('.chips:first-of-type [aria-current]').first().innerText(),'Chiếu rạp')
    const cinemaCount=await p.locator('.card').count()
    await p.click('.pages button')
    await p.waitForFunction(n=>document.querySelectorAll('.card').length>n,cinemaCount)
    await p.click('.genres button')
    assert(await p.locator('.genres a').count()>9)
    await p.click('.genres a:text("Hành Động")')
    await p.click('.genres a:text("Hài Hước")')
    await p.selectOption('.filters [name=country]','au-my')
    await p.selectOption('.filters [name=year]','2024')
    await p.selectOption('.filters [name=sort_lang]','vietsub')
    await p.waitForSelector('.filters + div .card')
    const combined=p.url()
    assert.match(combined,/#phim-chieu-rap\?category=hanh-dong%2Chai-huoc&country=au-my&year=2024&sort_lang=vietsub/)
    await p.reload()
    await p.waitForSelector('.filters + div .card')
    assert.equal(await p.locator('.genres [aria-current]').count(),2)
    assert((await p.locator('.card small:first-of-type').allTextContents()).every(t=>t.startsWith('2024')))
    await p.selectOption('.filters [name=sort]','popular')
    await p.waitForSelector('.summary:text("TMDB")')
    await p.selectOption('.filters [name=year]','1900')
    await p.waitForSelector('[role=status]:text("Không tìm thấy")')
    await p.click('.head .reset-filters')
    await p.waitForSelector('.filters + div .card')
    assert.equal(p.url(),url+'#filter')
    assert.equal(await p.locator('.filters [name=year]').inputValue(),'')
    await p.click('.logo')
    await p.click('.save')
    await p.click('.library')
    await p.click('.card')
    await p.click('.info .btn')
    await p.waitForSelector('iframe')
    assert.match(await p.title(),/ \| NFilm$/)
    assert.match(await p.locator('a.source').getAttribute('href'),/hanh-tinh-cat-phan-hai$/)
    await p.fill('input','dune')
    await p.press('input','Enter')
    await p.waitForSelector('.card')
    assert.match(await p.locator('main').innerText(),/Hành Tinh Cát/)
    await p.setViewportSize({width:375,height:812})
    await p.click('.logo')
    await p.waitForSelector('.hero')
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
    await p.goto(url+'#watch/cong-su-hoan-hao-phan-2')
    await p.locator('.episodes button').nth(1).click()
    assert.equal(await p.locator('.selected').textContent(),'Tập 02')
    assert.equal(await p.locator('.direct').getAttribute('href'),await p.locator('iframe').getAttribute('src'))
    await p.click('.logo')
    await p.click('[href="#hot"]')
    await p.waitForSelector('.score')
    assert.equal(await p.locator('.score').count(),2)
    await p.click('[href="#phim-le"]')
    await p.waitForSelector('.card')
    const before=await p.locator('.card').count()
    await p.route('**/phim-le?page=2',route=>route.abort(),{times:1})
    await p.click('.pages button')
    await p.waitForSelector('.pages button:text("Thử lại")')
    assert.equal(await p.locator('.card').count(),before)
    await p.click('.pages button')
    await p.waitForFunction(n=>document.querySelectorAll('.card').length>n,before)
    assert(await p.locator('.card').count()>before)
    for(const key of ['new','old','az','za','updated','hot']){
      await p.click('[href$="sort='+key+'"]')
      await p.waitForSelector('[aria-current][href$="sort='+key+'"]')
      await p.waitForSelector('.card')
      if(!['new','old'].includes(key))assert(await p.locator('.card').count()>=before)
      if(key==='old'||key==='new'){
        const years=(await p.locator('.card small:first-of-type').allTextContents()).map(t=>parseInt(t)).filter(Boolean)
        assert(years.length>1)
        assert.deepEqual(years,years.slice().sort((a,b)=>key==='old'?a-b:b-a))
      }
      if(key==='az'||key==='za'){
        const titles=await p.locator('.card strong').allTextContents()
        const cmp=new Intl.Collator('vi',{numeric:true,sensitivity:'accent'}).compare
        assert.deepEqual(titles,titles.slice().sort((a,b)=>key==='az'?cmp(a,b):cmp(b,a)))
      }
    }
    await p.click('.logo')
    await p.selectOption('.sorts select','nam-phat-hanh/1997')
    await p.waitForSelector('h2:text("Phim năm 1997")')
    await p.waitForSelector('.card')
    assert.match(await p.locator('.card small').first().innerText(),/1997/)
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
    await p.route('https://phimapi.com/phim/empty',route=>route.fulfill({
      headers:{'access-control-allow-origin':'*'},
      json:{movie:{slug:'empty',name:'Test'},episodes:[{server_data:[{link_embed:'invalid'}]}]}
    }))
    await p.goto(url+'#watch/empty')
    await p.waitForSelector('#player p')
    assert.equal(await p.locator('iframe').count(),0)
    await p.route('https://example.org/test.mp4',route=>route.abort())
    await p.route('https://phimapi.com/phim/direct',route=>route.fulfill({
      headers:{'access-control-allow-origin':'*'},
      json:{movie:{slug:'direct',name:'Test'},episodes:[{server_data:[{link_embed:'https://example.org/test.mp4'}]}]}
    }))
    await p.goto(url+'#watch/direct')
    await p.waitForSelector('video[controls]')
    await p.click('.reload')
    assert.equal(await p.locator('video').getAttribute('src'),'https://example.org/test.mp4')
    const silentClip=await p.evaluate(async()=>{
      const canvas=document.createElement('canvas')
      document.body.append(canvas)
      const ctx=canvas.getContext('2d')
      const stream=canvas.captureStream(10)
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'})
      const chunks=[]
      recorder.ondataavailable=e=>chunks.push(e.data)
      const done=new Promise(resolve=>recorder.onstop=resolve)
      recorder.start()
      for(let i=0;i<20;i++){
        ctx.fillStyle=i%2?'blue':'orange';ctx.fillRect(0,0,300,150);stream.getVideoTracks()[0].requestFrame()
        await new Promise(resolve=>setTimeout(resolve,120))
      }
      recorder.stop()
      await done
      stream.getTracks().forEach(t=>t.stop())
      canvas.remove()
      return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))
    })
    await p.route('https://example.org/clip.webm',r=>r.fulfill({
      status:206,contentType:'video/webm',body:Buffer.from(silentClip),
      headers:{'content-range':'bytes 0-'+(silentClip.length-1)+'/'+silentClip.length,'accept-ranges':'bytes'}
    }))
    await p.route('https://phimapi.com/phim/clip',r=>r.fulfill({
      headers:{'access-control-allow-origin':'*'},
      json:{movie:{slug:'clip',name:'Clip'},episodes:[{server_data:[{link_embed:'https://example.org/clip.webm'}]}]}
    }))
    await p.goto(url+'#watch/clip')
    await p.waitForSelector('video[src$="clip.webm"]')
    await p.locator('video').evaluate(async v=>{
      v.muted=true
      try{await v.play()}catch(e){throw Error(v.error?.message||e.message)}
    })
    await p.waitForFunction(()=>document.querySelector('video').currentTime>0.05)
    await p.click('nav a[href="#tv-shows"]')
    await p.waitForSelector('.card')
    for(const lang of ['vietsub','thuyet-minh','long-tieng']){
      await p.selectOption('#language','ngon-ngu/'+lang)
      await p.waitForSelector('.card')
    }
    const headers={'access-control-allow-origin':'*'}
    for(const status of [404,422,429]){
      await p.route('https://phimapi.com/phim/error'+status,r=>r.fulfill({status,headers,body:'{}'}))
      await p.goto(url+'#film/error'+status)
      await p.waitForSelector('[role=alert]:text("'+status+'")')
      assert.equal(await p.locator('main button').isDisabled(),status===429)
    }
    let loads=0
    await p.route('https://example.org/embed/**',r=>r.fulfill({body:'player'}))
    await p.route('https://phimapi.com/phim/series',r=>{
      loads++
      return r.fulfill({headers,json:{movie:{slug:'series',name:'Series',tmdb:{id:1,type:'tv',season:0},imdb:{id:'tt123'}},
        episodes:['A','B'].map(server_name=>({server_name,server_data:[1,2].map(name=>({
          name,slug:'ep-'+name,link_embed:'https://example.org/embed/'+server_name+name+'?v='+loads
        }))}))}})
    })
    await p.goto(url+'#film/series')
    await p.waitForSelector('.refs a')
    assert.equal(await p.locator('.refs a').count(),2)
    await p.click('.info .btn')
    await p.click('.next')
    await p.selectOption('.controls select','1')
    assert.match(await p.locator('iframe').getAttribute('src'),/B2/)
    await p.reload()
    await p.waitForSelector('iframe[src*="B2"]')
    assert(await p.isDisabled('.next'))
    await p.click('.prev')
    await p.click('.reload')
    await p.waitForSelector('iframe[src*="B1?v=3"]')
    assert.equal(await p.locator('video,iframe').count(),1)
    for(const width of [320,375,768,1201,1366]){
      await p.setViewportSize({width,height:800})
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+width)
    }
    await p.goto(url)
    await p.selectOption('#provider','vs')
    await p.waitForSelector('.card')
    assert.equal(await p.locator('#provider').inputValue(),'vs')
    await p.click('.save')
    await p.selectOption('#provider','kk')
    await p.waitForSelector('.hero')
    await p.click('.library')
    await p.waitForSelector('.card')
    assert.equal(await p.locator('.card').count(),2)
    await p.click('.card[href*="source=vs"]')
    await p.waitForSelector('.info')
    assert.equal(await p.locator('#provider').inputValue(),'vs')
    assert.deepEqual(await p.locator('#provider option').evaluateAll(nodes=>nodes.map(n=>n.value)),['kk','vs','vod','nc'])
    assert.equal((await fetch(url+'api/kp/movies')).status,404)
    await p.evaluate(()=>{
      const saved=JSON.parse(localStorage.getItem('mephim'))
      saved.push({provider:'kp',name:'Cũ',original_name:'Demo',slug:'cu'})
      localStorage.setItem('mephim',JSON.stringify(saved))
    })
    await p.goto(url+'?source=kp#saved')
    await p.waitForSelector('[data-forget]')
    assert.equal(await p.locator('.card:has-text("Tìm lại")').getAttribute('href'),'#all/Demo')
    await p.click('[data-forget]')
    assert.equal(await p.locator('.card').count(),2)
    const series={name:'Demo',origin_name:'Demo',year:2025,slug:'demo',tmdb:{type:'tv',id:101,season:1}}
    const nc=origin=>({status:'success',movie:{...series,original_name:'Demo',episodes:[{
      server_name:'Vietsub',items:[1,2].map(n=>({name:String(n),slug:'tap-'+n,embed:origin+n}))
    }]}})
    await p.route('**/api/nc/film/demo',r=>r.fulfill({json:nc('https://example.org/embed/nc')}))
    await p.route('**/api/nc/films/search**',r=>r.fulfill({json:{items:[{...series,original_name:'Demo'}]}}))
    await p.route('**/api/vod/tim-kiem**',r=>r.fulfill({json:{items:[series]}}))
    await p.route('**/api/vod/phim/demo',r=>r.fulfill({json:{movie:series,episodes:[{
      server_name:'Dub',server_data:[1,2].map(n=>({name:'Tập 0'+n,slug:String(n),link_embed:'https://example.org/embed/vod'+n}))
    }]}}))
    await p.route('https://phimapi.com/v1/api/tim-kiem**',r=>r.fulfill({headers,json:{data:{items:[{...series,tmdb:{...series.tmdb,season:2}}]}}}))
    await p.route('https://phimapi.com/phim/demo',r=>r.fulfill({status:404,headers}))
    await p.route('https://vsmov.com/api/tim-kiem**',r=>r.fulfill({status:503,headers}))
    await p.goto(url+'?source=nc#all/Demo')
    await p.waitForSelector('[role=status]:text("3/4")')
    assert.equal(await p.locator('.catalog-links').count(),2)
    await p.route('https://v3-cinemeta.strem.io/meta/**',r=>r.fulfill({headers,json:{
      meta:r.request().url().includes('/series/')?{type:'series',imdb_id:'tt1234567',moviedb_id:101,name:'Demo',year:'2025–'}:null
    }}))
    await p.fill('input','https://www.imdb.com/title/tt1234567/?ref_=abc')
    await p.press('input','Enter')
    await p.waitForSelector('h2:text("Demo (2025) · IMDb")')
    await p.waitForSelector('[role=status]:text("3/4")')
    assert.equal(await p.locator('.catalog-links').count(),2)
    assert.equal(await p.locator('.card[href*="source=vod"]').count(),1)
    await p.fill('input','tt9999999')
    await p.press('input','Enter')
    await p.waitForSelector('[role=alert]:text("Cinemeta")')
    await p.goto(url+'?source=nc#watch/demo')
    await p.click('.next')
    await p.click('.match-results a:text("VodPhim")')
    await p.waitForSelector('iframe[src$="vod2"]')
    assert.equal(await p.locator('.selected').textContent(),'Tập 02')
    console.log('OK: KKPhim, VSMov, Nguon C, VodPhim, merged results, season matching, episode handoff, playback controls')
  }finally{server.close();await browser.close()}
})()


