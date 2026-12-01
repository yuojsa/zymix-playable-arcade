// Smoke-play all three stages of the six studio games using their visible controls.
// Pass a Pages or local games/ URL to check a particular build.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
let puppeteer;
try {puppeteer=require('puppeteer');}
catch {puppeteer=require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'));}
const base=process.argv[2]||pathToFileURL(path.join(__dirname,'../games/')).href;
const matchMoves={"sweets":[[[19,27],[27,28],[53,54],[27,35]],[[19,26],[32,33],[8,9],[16,17],[22,23]],[[35,36],[51,52],[17,18],[26,34],[45,46],[36,37],[37,45]]],"jelly":[[[27,28],[39,40],[47,48],[38,39],[32,41],[54,55]],[[78,79],[57,66],[59,60],[48,57],[58,59],[38,47],[35,44]],[[24,25],[43,52],[52,61],[61,70],[48,49],[39,48]]]};
const numberMoves=["001203220210020020210022112222000", "3033320020002202221200122002102200200202221211220012220222112200212000012012021021222210112200212020121222012000212000", "022322220112220020222221220220220120202022210120200221201221200220202212202122200201201212011220212022210212201211221220022022200021202221210120002112001022212012112212121122220022012001111222021221120012002120120201211220101211111122120022002220212020022212212012200022021222021211212112221111222002122022202120202121012202122122001211210121200121201112200022122021122221222012212001122122112211122211022011111220200212122212122120221220021121120011121212122202020101202120003212022022122022121201012120021200222100121222010012111200212002220120112211200121220010021221101221221222221122111202012001022012012111212111122012212221110122111122222012002222121200122101002211212112100022201122012012220122202011200201210222101201120002120221222122222121122112102112200122202212200121112010221212011211122220021211220221212122120201120212211121222112222201212122021102020202121221122012021121222211012010212202210021112012220202021201202020021012000"];
const parkingMoves=[[[0,1],[1,-1],[2,-1],[3,1]],[[1,-1],[2,1],[4,1],[3,1],[0,1]],[[0,1],[3,1],[2,-1],[4,1],[1,-1],[0,1]]];
const answers=['372164895918325764654987312283751946465239178791846253136598427849672531527413689','349712856265843917718596342957681423432975168681324579896157234174239685523468791','269138457873452691451679382647293518198567243532841769715386924986724135324915876'];

async function verify(page,mode,level) {
  await page.goto('about:blank');
  await page.goto(base+mode+'.html#level-'+level);
  await page.waitForSelector('#board[data-studio]');
  const errors=await page.evaluate(async ({mode,level,matchMoves,numberMoves,parkingMoves,answers})=>{
    const buttons=()=>[...document.querySelectorAll('#board button')];
    const controls=()=>[...document.querySelectorAll('#actions button')];
    const dialog=document.querySelector('dialog');
    let decisions=0;
    const wait=async(test)=>{
      const end=Date.now()+4000;
      while(!test()){if(Date.now()>end)throw new Error('Timed out: '+document.querySelector('#status').textContent);await new Promise(r=>setTimeout(r,10));}
    };
    const press=el=>{if(!el||el.disabled)throw new Error('Unavailable control');el.click();};
    if(matchMoves[mode]){
      for(const [a,b] of matchMoves[mode][level-1]){
        press(buttons()[a]);press(buttons()[b]);decisions++;
        await wait(()=>dialog.open||document.querySelector('#board').getAttribute('aria-busy')==='false');
      }
    }else if(mode==='sudoku'){
      while(!dialog.open){
        const i=buttons().findIndex(b=>!b.disabled&&b.dataset.solved==='false');
        press(buttons()[i]);press(controls()[Number(answers[level-1][i])-1]);decisions++;
      }
    }else if(mode==='parking'){
      for(const [id,sign] of parkingMoves[level-1]){
        const car=document.querySelector('[data-car="'+id+'"]');
        if(sign>0)press(car);
        else car.dispatchEvent(new KeyboardEvent('keydown',{key:['ArrowDown','ArrowLeft','ArrowUp','ArrowRight'][Number(car.dataset.angle)/90],bubbles:true}));
        decisions++;await wait(()=>dialog.open||document.querySelector('#board').getAttribute('aria-busy')==='false');
      }
    }else if(mode==='idle'){
      const goals=[[3],[2,3],[2,2,3]][level-1];
      const delay=()=>new Promise(r=>setTimeout(r,20));
      for(let phase=0;phase<goals.length;phase++){
        let tries=0;
        while(!dialog.open&&tries++<2500){
          const card=buttons()[phase];
          if(!card)throw new Error('Missing store');
          const open=card.textContent.includes('Open ·');
          if(open||!card.classList.contains('on')||card.textContent.includes('Collect +')){
            const before=card.textContent;press(card);if(before!==buttons()[phase].textContent)decisions++;
          }
          const get=key=>document.querySelector('[data-invest="'+key+'"]');
          const lv=Number(buttons()[phase].textContent.match(/Lv (\d+)/)?.[1]||0);
          if(!lv){await delay();continue;}
          const hire=get('hire'),upgrade=get('upgrade');
          if(hire&&!hire.disabled){press(hire);decisions++;}
          else if(lv<goals[phase]&&upgrade&&!upgrade.disabled){press(upgrade);decisions++;}
          if(lv>=goals[phase]&&get('hire')?.textContent==='Clerk assigned')break;
          await delay();
        }
      }
    }else if(mode==='numbers'){
      for(const d of numberMoves[level-1]){
        press(controls()[Number(d)]);decisions++;
        await wait(()=>dialog.open||document.querySelector('#status').textContent.endsWith(decisions+' slides'));
      }
      if(level<3){
        const same=[...document.querySelectorAll('#board [data-value]')].map(i=>i.dataset.value).join(',');
        if(!document.querySelector('#continue-board'))throw Error('Missing same-board continuation');
        const result=document.querySelector('#result').textContent;
        press(document.querySelector('#continue-board'));
        if(dialog.open||!document.querySelector('#status').textContent.includes('2048')||
          [...document.querySelectorAll('#board [data-value]')].map(i=>i.dataset.value).join(',')!==same)throw Error('Lost board on continuation');
        return {decisions,result,broken:[],overflow:0};
      }
    }
    await wait(()=>dialog.open);
    if(mode==='numbers')decisions=Number(document.querySelector('#status').textContent.match(/(\d+) slides/)[1]);
    return {decisions,result:document.querySelector('#result').textContent,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.alt),overflow:document.documentElement.scrollWidth-innerWidth};
  }, {mode,level,matchMoves,numberMoves,parkingMoves,answers});
  assert.match(errors.result,/cleared/i);assert.deepEqual(errors.broken,[]);assert.ok(errors.overflow<=1);assert.ok(errors.decisions>=4);return errors.decisions;
}

(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage(),issues=[];
  page.on('pageerror',e=>issues.push(String(e)));await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await page.evaluateOnNewDocument(()=>{
    if(location.pathname.endsWith('/idle.html')){
      const now=performance.now.bind(performance);
      Object.defineProperty(performance,'now',{value:()=>now()*8});
      const interval=window.setInterval.bind(window);window.setInterval=(fn,ms,...args)=>interval(fn,Math.max(8,ms/8),...args);
    }
    const timeout=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>timeout(fn,ms>90?Math.ceil(ms/18):ms,...args);
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){const active=animate.call(this,frames,options);active.playbackRate=20;return active;};
  });
  for(const mode of ['sweets','jelly','parking','sudoku','idle','numbers'])for(let l=1;l<=3;l++){
    try{const decisions=await verify(page,mode,l);console.log('PASS',mode,l,decisions,matchMoves[mode]?'valid swaps':'gameplay actions');}
    catch(e){throw new Error(mode+' level '+l+' — '+e.message);}
  }
  assert.deepEqual(issues,[]);console.log('PASS 18 complete stage runs');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
