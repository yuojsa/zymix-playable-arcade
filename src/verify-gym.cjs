// Drive the three merge-order presets with native phone touch input.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
let puppeteer;
try { puppeteer = require('puppeteer'); }
catch { puppeteer = require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer')); }
const url = process.argv[2] || pathToFileURL(path.join(__dirname,'../games/gym.html')).href;
async function verify(browser,level) {
  const page = await browser.newPage();
  try {
    await page.setViewport({width:360,height:740,isMobile:true,hasTouch:true});
    await page.goto(url+'#level-'+level);
    await page.waitForSelector('#boot',{hidden:true});
    const locator = i => '#board button:nth-child('+(i+1)+')';
    await page.$eval('#board',el=>el.scrollIntoView({block:'center'}));
    const client = await page.target().createCDPSession();
    async function drag(a,b) {
      const points=await Promise.all([a,b].map(i=>page.$eval(locator(i),el=>{
        const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
      })));
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points[0]]});
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[points[1]]});
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await drag(1,2);
    assert.equal(await page.$eval(locator(6),el=>el.dataset.lock),'web');
    let delivered=0;
    for(let i=0;i<85;i++){
      if(await page.$('#result-panel[open]'))break;
      if(await page.$('#actions button:enabled')){
        await page.tap('#actions button:enabled');delivered++;continue;
      }
      const cells=await page.$$eval('#board button',tiles=>tiles.map(t=>({tier:+t.dataset.tier,lock:t.dataset.lock})));
      const wanted=await page.$eval('.gym-ticket',e=>+e.dataset.wanted);
      let pair;
      for(let tier=wanted-1;tier>=0&&!pair;tier--){
        const a=cells.findIndex(c=>c.tier===tier&&!c.lock);
        if(a<0)continue;
        const candidates=cells.map((c,j)=>j).filter(j=>j!==a&&cells[j].tier===tier&&cells[j].lock!=='carton');
        candidates.sort((i,j)=>Number(cells[j].lock==='web')-Number(cells[i].lock==='web'));
        if(candidates.length)pair=[a,candidates[0]];
      }
      if(pair){await page.tap(locator(pair[0]));await page.tap(locator(pair[1]));}
      else await page.tap('[data-bag="1"]');
    }
    assert.equal(delivered,[2,3,4][level-1]);
    assert.ok(await page.$('#result-panel[open]'));
    console.log('Gym touch orders completed',level,delivered);
  } finally { await page.close(); }
}
(async()=>{
  const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),args:['--no-sandbox']});
  try {for(const level of [1,2,3])await verify(browser,level);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
