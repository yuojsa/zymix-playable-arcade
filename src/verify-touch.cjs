// Use native Chrome touch events on both orientations. Run after building.
// Optional argument points to a local or published games/ URL.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
let puppeteer;
try { puppeteer = require('puppeteer'); }
catch { puppeteer = require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer')); }

const base = process.argv[2] || pathToFileURL(path.join(__dirname,'../games/')).href;

async function testInput(browser,mode,viewport) {
  const page=await browser.newPage();
  try {
    await page.setViewport({...viewport,isMobile:true,hasTouch:true,deviceScaleFactor:3});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const level=(mode==='sweets'||mode==='jelly')?2:1;
    const url=base+mode+'.html#level-'+level;
    await page.goto(url);
    await page.waitForSelector('#board[data-studio]');
    await page.waitForTimeout(330);
    // Trusted clicks on control panels are allowed only when the test expressly taps them.
    await page.evaluate(()=>{
      window.pressedControls=[];
      document.addEventListener('click',e=>{
        if(e.isTrusted && e.target.closest('#actions, #restart-stage, footer, header, dialog'))
          window.pressedControls.push(e.target.textContent.trim());
      },true);
    });
    const device=await page.target().createCDPSession();
    const status=()=>page.$eval('#status',e=>e.textContent);
    const cell=i=>'#board > :nth-child('+(i+1)+')';
    async function center(selector){
      const el=await page.$(selector);
      assert.ok(el,selector);
      const r=await el.boundingBox();
      return {x:r.x+r.width/2,y:r.y+r.height/2};
    }
    async function drag(first,last) {
      // Keep both squares in view without generating a scrolling touch gesture.
      await page.$eval('#board',el=>el.scrollIntoView({block:'center'}));
      const from=await center(first),to=await center(last);
      assert.ok(from.y>0&&to.y>0&&from.y<viewport.height&&to.y<viewport.height,'both touch points in viewport');
      const send=(type,points)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await send('touchStart',[from]);
      for(let i=1;i<=6;i++){
        await send('touchMove',[{x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6}]);
      }
      await send('touchEnd',[]);
    }
    const tap=async selector=>{const el=await page.$(selector);assert.ok(el,selector);await el.tap()};
    const controlsExpected=[];
    if(mode==='sweets'||mode==='jelly'){
      const pair=mode==='sweets'?[19,26]:[78,79];
      const swaps=Number((await status()).match(/(\d+) swaps left/)[1]);
      const hintBefore=await page.$eval('#actions button',b=>b.textContent);
      assert.match(hintBefore,/^Hint · \d+$/);
      const before=await page.$$eval('#board button',tiles=>tiles.map(t=>t.dataset.piece).join(''));
      await drag(cell(pair[0]),cell(pair[1]));
      await page.waitForFunction(n=>document.querySelector('#board').getAttribute('aria-busy')==='false'
        && document.querySelector('#status').textContent===(n-1)+' swaps left',{timeout:5000},swaps);
      assert.notEqual(await page.$$eval('#board button',tiles=>tiles.map(t=>t.dataset.piece).join('')),before);
      assert.equal(await page.$('#board .on'),null,'finger release must not select another candy');
      assert.equal(await page.$eval('#actions button',b=>b.textContent),hintBefore,'dragging must not use a hint');
    }else if(mode==='numbers'){
      await drag(cell(6),cell(4));
      await page.waitForFunction(()=>document.querySelector('#status').textContent.endsWith('1 slides'));
      const pieces=await page.$$eval('#board img',els=>els.map(el=>+el.dataset.value));
      assert.equal(pieces[0],2);assert.equal(pieces[4],2);
      assert.equal(pieces.filter(Boolean).length,3,'exactly one new tile after one slide');
      assert.match(await page.$eval('#actions button:last-child',b=>b.textContent),/Undo · 1/);
    }else if(mode==='parking'){
      await tap('[data-car="0"]');await page.waitForFunction(()=>!document.querySelector('[data-car="0"]'));
      assert.equal(await page.$$eval('#board button',els=>els.length),3);
      assert.match(await status(),/Released 1 \/ 4/);
    }else if(mode==='sudoku'){
      const i=await page.$$eval('#board button',els=>els.findIndex(b=>!b.disabled));
      const n=Number('372164895918325764654987312283751946465239178791846253136598427849672531527413689'[i]);
      await tap(cell(i));await tap('#actions button:nth-child('+n+')');controlsExpected.push(String(n));
      assert.equal(await page.$eval(cell(i),el=>el.dataset.value),String(n));assert.match(await status(),/8 cells left/);
    }else if(mode==='idle'){
      await page.waitForFunction(()=>document.querySelector('.market-stall').textContent.includes('Collect +'));
      await tap('.market-stall');assert.match(await status(),/Wallet 2/);
      assert.equal(await page.$eval('[data-invest=upgrade]',e=>e.disabled),true);
    }
    assert.equal(page.url(),url);
    assert.equal(await page.$('dialog[open]'),null,'a single touch must not launch or restart another stage');
    assert.deepEqual(await page.evaluate(()=>window.pressedControls),controlsExpected);
    assert.deepEqual(errors,[]);
    console.log('PASS native touch',viewport.width+'×'+viewport.height,mode);
  } finally {await page.close()}
}

(async()=>{
  const browser=await puppeteer.launch({headless:true,args:['--no-sandbox'],executablePath:process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)});
  try {
    for(const size of [{width:360,height:640},{width:640,height:360}]){
      for(const mode of ['sweets','jelly','numbers','parking','sudoku','idle']){
        try{await testInput(browser,mode,size)}
        catch(e){throw new Error(mode+' '+size.width+'×'+size.height+': '+e.message,{cause:e})}
      }
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
