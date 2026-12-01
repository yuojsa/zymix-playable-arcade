// Drive the original Cocos letter wheel through Chrome's touch device.
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
let puppeteer;
try {puppeteer=require('puppeteer')} catch {puppeteer=require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'))}
const url=process.argv[2]||pathToFileURL(path.join(__dirname,'../games/words.html')).href;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function play(){
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage(),client=await page.target().createCDPSession(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewport({width:430,height:932,isMobile:true,hasTouch:true,deviceScaleFactor:3});
  await page.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36');
  await page.goto(url);
  await page.waitForFunction(()=>window.cc&&cc.find('Canvas')?.getComponent('PlayableGame')?.wheel.activeTiles.length>0);
  const count=await page.evaluate(()=>cc.find('Canvas').getComponent('PlayableGame').data.length);
  assert.equal(count,9);
  async function drag(word){
    const points=await page.evaluate(word=>{
      const wheel=cc.find('Canvas').getComponent('PlayableGame').wheel, used=[];
      const rect=GameCanvas.getBoundingClientRect(), origin=cc.view.getVisibleOrigin(), view=cc.view.getVisibleSize();
      return Array.from(word,ch=>{
        const tile=wheel.activeTiles.find(n=>!used.includes(n)&&n.getComponentInChildren(cc.Label).string===ch);
        used.push(tile);const pos=tile.convertToWorldSpaceAR(cc.v2());
        return {x:rect.left+(pos.x-origin.x)/view.width*rect.width,y:rect.top+(1-(pos.y-origin.y)/view.height)*rect.height};
      });
    },word);
    const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    await touch('touchStart',points[0]);
    await page.waitForFunction(()=>cc.find('Canvas').getComponent('PlayableGame').wheel.isDragging,{polling:30,timeout:1000});
    for(let i=1;i<points.length;i++){for(let j=1;j<=8;j++){
      const a=points[i-1],b=points[i],t=j/8;
      await touch('touchMove',{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    }
      // Keep the finger over the tile for a rendered frame before changing direction.
      await page.evaluate(()=>new Promise(requestAnimationFrame));
    }
    const chain=await page.evaluate(()=>cc.find('Canvas').getComponent('PlayableGame').wheel.path.map(n=>n.getComponentInChildren(cc.Label).string).join(''));
    if(chain!==word)console.log('Gesture ended at',chain,'expected',word);
    await touch('touchEnd');await pause(520);
  }
  async function submit(word,stage){
    for(let i=0;i<3;i++){
      await drag(word);
      if(await page.evaluate(([word,stage])=>{const game=cc.find('Canvas').getComponent('PlayableGame');return game.levelIndex>stage||game.board.solvedWords.includes(word)},[word,stage]))return;
    }
    throw Error('Word was not accepted: '+word+' at stage '+(stage+1));
  }
  await pause(1200);await submit('TO',0);
  for(let i=0;i<count;i++){
    await page.waitForFunction(i=>{const g=cc.find('Canvas').getComponent('PlayableGame');return g.levelIndex===i&&g.phase===1&&g.wheel.interactable},{polling:150},i);
    const remaining=await page.evaluate(()=>{const g=cc.find('Canvas').getComponent('PlayableGame');return g.data[g.levelIndex].words.map(w=>w.word).filter(w=>!g.board.solvedWords.includes(w))});
    for(const word of remaining)await submit(word,i);
    console.log('PASS Word Link stage',i+1);
  }
  await page.waitForFunction(()=>cc.find('Canvas').getComponent('PlayableGame').popup.isOpen,{polling:200});
  assert.deepEqual(errors,[]);
  assert.ok(!page.url().includes('/download/'));
 }finally{await browser.close()}
}
play().catch(e=>{console.error(e);process.exitCode=1});
