// Verify that switching channels and filtering are usable while animations run.
const assert=require('node:assert/strict');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
let puppeteer;
try{puppeteer=require('puppeteer')}catch{puppeteer=require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'))}
async function run(){
  const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN || (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)});
  try{
    for(const reduced of [false,true]){
      const page=await browser.newPage();
      await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
      await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]);
      await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
      await page.$eval('#feature-art',img=>img.decode());
      await page.tap('#next');
      assert.equal(await page.$eval('#feature-title',el=>el.textContent),'Word Link Puzzle');
      assert.equal(await page.$$eval('.outgoing',a=>a.length),reduced?0:1);
      await page.tap('#next');
      await page.waitForFunction(()=>!document.querySelector('.outgoing'));
      assert.ok(await page.$eval('#feature-play',a=>a.href.endsWith('/runner.html')));
      await page.tap('[data-filter="Sports"]');
      assert.equal(await page.$$eval('.game-card:not([hidden])',a=>a.length),2);
      await page.tap('[data-filter="All"]');
      assert.equal(await page.$$eval('.game-card:not([hidden])',a=>a.length),26);
      await page.close();
    }
  }finally{await browser.close()}
  console.log('PASS featured transitions, rapid switching, touch filters and reduced motion');
}
run().catch(e=>{console.error(e);process.exitCode=1});
