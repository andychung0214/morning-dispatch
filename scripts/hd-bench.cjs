// node scripts/hd-bench.cjs [auto|high|low|all] [取樣秒數] [暖機秒數] [chromium|msedge]
const { chromium } = require('playwright');
const serve = require('../tests/serve.cjs');
const { once } = require('node:events');

const [mode='auto', sample='15', warmup='3', channel='chromium'] = process.argv.slice(2);
if (!['auto','high','low','all'].includes(mode) || +sample < 1 || +warmup < 0 || !Number.isFinite(+sample + +warmup)) {
  throw Error('請指定 auto、high、low 或 all，以及有效的取樣和暖機秒數。');
}
const server=serve();

async function measure(browser, selected) {
  const page=await browser.newPage({viewport:{width:1920,height:1080},screen:{width:1920,height:1080},deviceScaleFactor:1});
  try {
    page.on('pageerror',e=>console.error(e.message));
    await page.goto(`http://127.0.0.1:4174/morning-dispatch/`);
    if(selected!=='auto'){
      await page.getByRole('button',{name:'遊戲設定'}).click();
      await page.getByRole('dialog').locator('.choices').first().getByRole('button').nth(selected==='high'?1:2).click();
      await page.getByRole('button',{name:'完成'}).click();
    }
    const start=Date.now();
    await page.locator('.cta').click();
    await page.waitForSelector('.ride',{timeout:60000});
    const firstMs=Date.now()-start;
    const metrics=await page.evaluate(({ms,skip})=>new Promise((resolve,reject)=>{
      const c=document.querySelector('main > canvas');
      const gl=c.getContext('webgl2');
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      const renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
      const dims=[], times=[];
      const start=performance.now();
      let last=0,first=0;
      const tick=now=>{
        if(!document.querySelector('.ride'))return reject(Error('遊戲已結束或暫停'));
        if(gl.isContextLost())return reject(Error('WebGL 連線中斷'));
        const size=gl.drawingBufferWidth+'x'+gl.drawingBufferHeight;
        if(dims.at(-1)?.size!==size)dims.push({second:Math.max(0,Math.round((now-start)/10)/100),size});
        if(now-start>=skip){
          if(last)times.push(now-last);
          else first=now;
          last=now;
          if(now-first>=ms){
            const sorted=times.toSorted((a,b)=>a-b);
            const round=value=>Math.round(value*100)/100;
            const pct=p=>round(sorted[Math.floor(p*(sorted.length-1))]);
            return resolve({
              renderer, size: [innerWidth,innerHeight],dpr:devicePixelRatio,dims,
              samples:times.length,elapsedSec:round((now-first)/1000),
              fps:round(1000*times.length/(now-first)),meanMs:round((now-first)/times.length),
              p50Ms:pct(.5),p95Ms:pct(.95),p99Ms:pct(.99),maxMs:pct(1),
              slowPctAbove34ms:round(times.filter(t=>t>34).length/times.length*100),
              slowPctAbove50ms:round(times.filter(t=>t>50.2).length/times.length*100),
              progress:document.querySelector('.progress > div')?.style.width
            });
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }),{ms:+sample*1000,skip:+warmup*1000});
    console.log(JSON.stringify({channel,version:browser.version(),mode:selected,firstMs,...metrics}));
  } finally {await page.close();}
}

(async()=>{
  await once(server,'listening');
  const browser=await chromium.launch({channel,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--enable-gpu']});
  try {
    for(const selected of mode==='all'?['auto','high','low']:[mode])await measure(browser,selected);
  } finally {await browser.close();}
})().catch(e=>{ console.error(e);process.exitCode=1; }).finally(()=>server.close());
