// Run with a local HTTP preview or a published site URL as the first argument.
// The native share sheet is replaced with a recorder; no message leaves the browser.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
let puppeteer;
try {puppeteer=require('puppeteer')} catch {puppeteer=require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'))}
const base=process.argv[2] || 'http://localhost:8000/';
const rows=fs.readFileSync(path.join(__dirname,'catalog.txt'),'utf8').trim().split('\n');
async function check(){
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN || (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),args:['--enable-unsafe-swiftshader','--mute-audio']});
 try{
  const page=await browser.newPage();
  await page.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await page.evaluateOnNewDocument(()=>{
    Object.defineProperty(navigator,'share',{value:async data=>{window.sharedLevel=data.url}});
    window.decodedClips=0;
    const decode=AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData=function(...args){
      const result=decode.apply(this,args);
      result?.then(()=>{window.decodedClips++},()=>{});
      return result;
    };
    window.progressSamples=[];
    new MutationObserver(()=>{
      const bar=document.getElementById('load-progress') || document.getElementById('splash-fill');
      if(!bar)return;
      const value=bar.tagName==='PROGRESS'?bar.value:parseFloat(bar.style.width);
      if(Number.isFinite(value)&&value!==window.progressSamples.at(-1))window.progressSamples.push(value);
    }).observe(document,{subtree:true,attributes:true,childList:true});
  });
  for(const row of rows){
    const [number,title,,mode]=row.split('|');
    const name=number==='10'?'blocks-10':mode,url=new URL('games/'+name+'.html#level-2',base).href;
    await page.goto(url);
    if(mode==='words'){
      await page.waitForFunction(()=>window.cc&&cc.find('Canvas')?.getComponent('PlayableGame')?.levelIndex===1);
    }else{
      await page.waitForFunction(()=>document.querySelector('#boot')?.hidden===true);
      assert.equal(await page.$eval('#level-picker',el=>el.value),'2');
      const before=await page.$eval('#sound-toggle',el=>el.getAttribute('aria-pressed'));
      await page.tap('#sound-toggle');
      assert.notEqual(await page.$eval('#sound-toggle',el=>el.getAttribute('aria-pressed')),before);
      await page.tap('#sound-toggle');
      await page.waitForFunction(()=>window.decodedClips>=2,{timeout:5000});
      assert.equal(await page.evaluate(()=>document.getElementById('load-progress').value),100);
    }
    await page.tap('#level-share');
    assert.equal(await page.evaluate(()=>window.sharedLevel),url);
    console.log('PASS presentation and stage link:',title);
  }
  const cdp=await page.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:30,downloadThroughput:250000,uploadThroughput:250000});
  for(const game of ['pitch','words']){
    await page.goto(new URL('games/'+game+'.html',base).href);
    await page.waitForFunction(()=>document.querySelector('#boot')?.hidden || (window.cc&&cc.director?.getScene()&&document.getElementById('splash')?.style.display==='none'));
    const progress=await page.evaluate(()=>window.progressSamples);
    assert.ok(progress.filter(v=>v>0&&v<100).length>=2,'Missing intermediate load progress: '+game+' '+JSON.stringify(progress));
    console.log('PASS throttled loading:',game,progress);
  }
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
