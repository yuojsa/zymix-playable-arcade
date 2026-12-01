// Smoke-play all three stages of the eight studio games using their visible controls.
// Pass a Pages or local games/ URL to check a particular build.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
let puppeteer;
try {puppeteer=require('puppeteer');}
catch {puppeteer=require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'));}
const base=process.argv[2]||pathToFileURL(path.join(__dirname,'../games/')).href;
const matchMoves={
  sweets:[
    [[7,12],[18,23],[21,22],[6,7]],
    [[21,27],[14,20],[13,14],[6,12],[15,21],[13,14],[19,25],[14,20]],
    [[22,23],[3,4],[4,11],[11,18],[14,15],[33,40],[28,29],[30,37],[38,45],[42,43],[11,18]]
  ],
  jelly:[
    [[3,4],[14,19],[12,13],[12,17],[19,24],[5,6]],
    [[20,21],[1,7],[22,23],[32,33],[16,22],[16,22],[25,26],[17,23]],
    [[11,12],[32,39],[30,37],[29,30],[19,20],[14,21],[37,38],[22,23],[31,32],[38,45],[17,18],[38,45],[46,47],[27,34],[7,8]]
  ]
};
const tidyMoves=[[0,0,1,1,2,2],[0,0,0,1,1,2,1,2,3,2,3,3],[0,2,2,2,2,3,3,3,0,1,1,1,1,3,0,0]];
const gymMoves=[
  [[0,1],[2,3],[1,3],'D'],
  ['D',[1,2],'U','U',[1,2],'D','U',[0,1],'U','U',[0,2],[1,2],'D'],
  ['D','D',[1,3],[3,4],'D','U','U','U',[0,2],[1,2],'D','U','U','D','D']
];
const answers=['1234341221434321','349712856265843917718596342957681423432975168681324579896157234174239685523468791','269138457873452691451679382647293518198567243532841769715386924986724135324915876'];

async function verify(page,mode,level) {
  await page.goto('about:blank');
  await page.goto(base+mode+'.html#level-'+level);
  await page.waitForSelector('#board[data-studio]');
  const errors=await page.evaluate(async ({mode,level,matchMoves,tidyMoves,gymMoves,answers})=>{
    const buttons=()=>[...document.querySelectorAll('#board button')];
    const controls=()=>[...document.querySelectorAll('#actions button')];
    const dialog=document.querySelector('dialog');
    let decisions=0;
    const wait=async(test)=>{
      const end=performance.now()+4000;
      while(!test()){if(performance.now()>end)throw new Error('Timed out: '+document.querySelector('#status').textContent);await new Promise(r=>setTimeout(r,10));}
    };
    const press=el=>{if(!el||el.disabled)throw new Error('Unavailable control');el.click();};
    if(matchMoves[mode]){
      for(const [a,b] of matchMoves[mode][level-1]){
        press(buttons()[a]);press(buttons()[b]);decisions++;
        await wait(()=>dialog.open||document.querySelector('#board').getAttribute('aria-busy')==='false');
      }
    }else if(mode==='gym'){
      for(const move of gymMoves[level-1]){
        decisions++;
        if(Array.isArray(move)){press(buttons()[move[0]]);press(buttons()[move[1]]);}
        else press(controls().find(b=>b.textContent.startsWith(move==='D'?'Deliver':'Unpack')));
      }
    }else if(mode==='tidy'){
      for(const i of tidyMoves[level-1]){press(buttons()[i]);decisions++;}
    }else if(mode==='sudoku'){
      while(!dialog.open){
        const i=buttons().findIndex(b=>!b.disabled);
        press(buttons()[i]);press(controls()[Number(answers[level-1][i])-1]);decisions++;
      }
    }else if(mode==='parking'){
      const count=buttons().length;
      for(let i=count-1;i>=0;i--){
        press(document.querySelector('[data-car="'+i+'"]'));decisions++;
        await wait(()=>!document.querySelector('[data-car="'+i+'"]'));
      }
    }else if(mode==='idle'){
      // Building enough stands for existing staff is the priority in the café.
      let hired=false,expanded=0;
      for(let i=0;i<15&&!dialog.open;i++){
        const [hire,build]=controls();
        if(level===2&&!hired&&!hire.disabled){press(hire);hired=true;decisions++;}
        if(level===3&&expanded<2&&!build.disabled){press(build);expanded++;decisions++;}
        await wait(()=>!buttons()[0].disabled);
        press(buttons()[0]);decisions++;await wait(()=>dialog.open||!buttons()[0].disabled);
      }
    }else if(mode==='numbers'){
      // A three-direction corner strategy grows the board from two starting tiles.
      const plan=[0,3,0,2,0,3,1,3];
      for(let i=0;i<400&&!dialog.open;i++){
        press(controls()[plan[i%plan.length]]);await new Promise(r=>setTimeout(r,22));
      }
    }
    await wait(()=>dialog.open);
    if(mode==='numbers')decisions=Number(document.querySelector('#status').textContent.match(/(\d+) slides/)[1]);
    return {decisions,result:document.querySelector('#result').textContent,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.alt),overflow:document.documentElement.scrollWidth-innerWidth};
  }, {mode,level,matchMoves,tidyMoves,gymMoves,answers});
  assert.match(errors.result,/cleared/i);assert.deepEqual(errors.broken,[]);assert.ok(errors.overflow<=1);assert.ok(errors.decisions>=4);return errors.decisions;
}

(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage(),issues=[];
  page.on('pageerror',e=>issues.push(String(e)));await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await page.evaluateOnNewDocument(()=>{
    const timeout=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>timeout(fn,ms>90?Math.ceil(ms/18):ms,...args);
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){const active=animate.call(this,frames,options);active.playbackRate=20;return active;};
  });
  for(const mode of ['sweets','jelly','parking','sudoku','tidy','gym','idle','numbers'])for(let l=1;l<=3;l++){
    try{const decisions=await verify(page,mode,l);console.log('PASS',mode,l,decisions,matchMoves[mode]?'valid swaps':'gameplay actions');}
    catch(e){throw new Error(mode+' level '+l+' — '+e.message);}
  }
  assert.deepEqual(issues,[]);console.log('PASS 24 complete stage runs');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
