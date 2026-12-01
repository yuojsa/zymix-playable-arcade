// Exercise the public controls with Chrome touch input, including drag pieces and fish.
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
let puppeteer;
try {puppeteer=require('puppeteer');} catch {puppeteer=require(path.join(require('node:child_process').execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'));}
const folder=path.resolve(process.env.GAMES_DIR || path.join(__dirname,'../games'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mouseOrders=[[2,3,0,1],[4,6,0,1,5,2,3],[0,1,9,4,2,8,3,5,7,6]];
const capyOrders=[[0,2,3,1],[0,4,6,2,3,1,5],[1,2,7,8,5,3,4,6,0,9]];
const fishPlans=[[[0,1],[1,3],[2,3]],[[1,3],[0,0],[3,2],[4,0],[2,3]],[[0,3],[2,1],[3,1],[4,0],[5,0],[6,1],[1,2]]];
const starts=[
 [[0,1,0],[1,0,1],[]],[[0,1,2,0],[1,2,0,1],[2,0,1,2],[],[]],
 [[0,1,3,0],[2,0,1,2],[1,3,2,1],[3,2,0,3],[],[]]
];
function solveWater(initial){
 const cap=initial[0].length, queue=[{s:initial,steps:[]}], seen=new Set();
 for(let p=0;p<queue.length;p++){
  const {s,steps}=queue[p];
  if(s.every(t=>!t.length||t.length===cap&&t.every(v=>v===t[0])))return steps;
  for(let i=0;i<s.length;i++)for(let j=0;j<s.length;j++){
   if(i===j||!s[i].length||s[j].length>=cap||s[j].length&&s[j].at(-1)!==s[i].at(-1))continue;
   const n=s.map(t=>[...t]),color=n[i].at(-1);
   while(n[i].length&&n[i].at(-1)===color&&n[j].length<cap)n[j].push(n[i].pop());
   const key=JSON.stringify(n.map(t=>t.join(',')).sort());
   if(!seen.has(key)){seen.add(key);queue.push({s:n,steps:[...steps,[i,j]]})}
  }
 }
 throw Error('Unsolvable water puzzle');
}
function solveTray(tiles) {
 const seen=new Set(), all=2**tiles.length-1;
 function visit(gone,held){
  if(gone===all)return [];
  if(seen.has(gone))return null;seen.add(gone);
  const moves=tiles.filter(t=>!(gone&(1<<t.i))&&!t.above.some(i=>!(gone&(1<<i))));
  moves.sort((a,b)=>held.filter(n=>n===b.kind).length-held.filter(n=>n===a.kind).length);
  for(const t of moves){
   let hand=[...held,t.kind];if(hand.filter(n=>n===t.kind).length===3)hand=hand.filter(n=>n!==t.kind);
   if(hand.length>=5)continue;
   const tail=visit(gone|(1<<t.i),hand);if(tail)return[t.i,...tail];
  }
  return null;
 }
 const plan=visit(0,[]);if(!plan)throw Error('Unsolvable tile stack');return plan;
}
async function game(browser,name){
 const page=await browser.newPage();const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const cdp=await page.target().createCDPSession();
 async function rect(selector){
  return page.$eval(selector,el=>{el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}});
 }
 async function tap(selector){
  const r=await rect(selector);
  await page.touchscreen.tap(r.x+r.w/2,r.y+r.h/2);
 }
 async function swipe(a,b){
  const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  await send('touchStart',a.x,a.y);
  for(let t=1;t<=8;t++)await send('touchMove',a.x+(b.x-a.x)*t/8,a.y+(b.y-a.y)*t/8);
  await send('touchEnd');
 }
 try {
  await page.goto(pathToFileURL(path.join(folder,name+'.html')).href+'#level-1');
  for(let stage=1;stage<=3;stage++){
   await page.waitForFunction(n=>document.querySelector('#level-picker')?.value===String(n),{},stage);
   await sleep(380);
   if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+stage+'.png')})}
   if(['blocks','blocks-10','blitz'].includes(name)){
    const side=4+stage, goal=stage+1;
    if(stage===1){
     // Put a complete shape in open space without clearing, then recover the original board.
     const original=await page.$$eval('.occupied',cells=>cells.length);
     await tap('[data-slot="2"]');await tap('[data-cell="15"]');
     const after=await page.$$eval('.occupied',cells=>cells.length);
     if(after<=original)throw Error('Free placement was discarded');
     await tap('#actions button:last-child');
    }
    for(let n=0;n<goal;n++){
     const piece=await rect('[data-slot="'+(n%3)+'"]'), cell=await rect('[data-cell="'+(2*n*side+1+n%2)+'"]');
     await swipe({x:piece.x+piece.w/2,y:piece.y+piece.h/2},{x:cell.x+cell.w/2,y:cell.y+cell.h/2});await sleep(310);
    }
   }
   if(name==='water'){
    for(const [i,j] of solveWater(starts[stage-1])){await tap('#board button:nth-child('+(i+1)+')');await tap('#board button:nth-child('+(j+1)+')')}
   }
   if(name==='screws'){
    for(let i=stage+1;i>=0;i--)for(let j=0;j<2;j++){
     await tap('[data-plate="'+i+'"] [data-pin="'+j+'"]');await sleep(j?300:165);
    }
   }
   if(name==='yarn'){
    for(let i=0;i<75;i++){
     const next=await page.$eval('#board',b=>{const n=b.querySelector('[data-patch][data-locked="false"]:not(.stitched)');return n?{cell:n.dataset.patch,kind:n.dataset.kind}:null});
     if(!next)break;
     await tap('#actions button:nth-child('+(Number(next.kind)+1)+')');await tap('[data-patch="'+next.cell+'"]');
    }
   }
   if(['pets','sheep'].includes(name)){
    const tiles=await page.$$eval('[data-tile]',els=>els.map(el=>{
     const z=+el.dataset.layer,w=parseFloat(el.style.width)||100*el.offsetWidth/el.offsetParent.clientWidth,h=100*el.offsetHeight/el.offsetParent.clientHeight;
     const near=els.filter(a=>+a.dataset.layer>z&&Math.abs(parseFloat(el.style.left)-parseFloat(a.style.left))<w*.96&&Math.abs(parseFloat(el.style.top)-parseFloat(a.style.top))<h*.96);
     return {i:+el.dataset.tile,kind:+el.dataset.kind,above:near.map(a=>+a.dataset.tile)};
    }));
    for(const i of solveTray(tiles))await tap('[data-tile="'+i+'"]');
   }
   if(name==='fish'){
    if(stage===1){
     const r=await rect('#board canvas'),uv=await page.$eval('[data-fish="0"]',b=>[+b.dataset.x,+b.dataset.y]);
     const a={x:r.x+r.w*uv[0],y:r.y+r.h*uv[1]};
     await swipe(a,{x:a.x,y:a.y-36});
     await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Blocked.'),{timeout:2000});
     if(await page.$$eval('[data-fish]',f=>f.length)!==3)throw Error('A blocked fish left the pond');
    }
    for(const [i,d] of fishPlans[stage-1]){
     const r=await rect('#board canvas'), uv=await page.$eval('[data-fish="'+i+'"]',b=>[+b.dataset.x,+b.dataset.y]);
     const a={x:r.x+r.w*uv[0],y:r.y+r.h*uv[1]}, [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][d];
     await swipe(a,{x:a.x+dx*36,y:a.y+dy*36});await page.waitForFunction(i=>!document.querySelector('[data-fish="'+i+'"]'),{timeout:2500},i);
    }
   }
   if(name==='capy'||name==='mice'){
    const initial=await page.$$eval('#board button',els=>els.map((b,i)=>b.classList.contains('animal')?i:-1).filter(n=>n>=0));
    // Solvers index the authored school, while the rendered buttons are in board order.
    const authored=name==='mice'?[[1,3,18,16],[23,5,2,27,0,26,19],[3,34,40,12,37,18,30,22,8,31]]:[[13,16,12,17],[11,20,28,32,12,15,29],[38,30,5,14,35,8,45,33,20,15]];
    const sequence=(name==='mice'?mouseOrders:capyOrders)[stage-1];
    if(!authored[stage-1].every(n=>initial.includes(n)))throw Error('Missing animal');
    for(const i of sequence){await tap('#board button:nth-child('+(authored[stage-1][i]+1)+')');await sleep(260)}
   }
   await page.waitForFunction(n=>document.querySelector('dialog').open&&document.querySelector('#result').textContent==='Level '+n+' cleared!',{timeout:2800},stage);
   console.log(name,'level',stage,'passed');
   if(stage<3){await tap('#advance');await page.waitForFunction(n=>location.hash==='#level-'+n,{},stage+1)}
  }
  if(errors.length)throw Error(errors.join('\n'));
 }catch(e){throw Error(name+': '+e.message+' · '+await page.$eval('#status',el=>el.textContent).catch(()=>''))}
 finally{await page.close()}
}
(async()=>{
 const options={headless:true,args:['--no-sandbox']};
 if(process.env.CHROME_BIN)options.executablePath=process.env.CHROME_BIN;
 else if(fs.existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))options.executablePath='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
 const browser=await puppeteer.launch(options);
 const names=process.argv.slice(2);if(!names.length)names.push('blocks','blocks-10','blitz','water','screws','yarn','pets','sheep','fish','mice','capy');
 try{
  const results=await Promise.allSettled(names.map(name=>game(browser,name)));
  for(const result of results)if(result.status==='rejected'){console.error(result.reason);process.exitCode=1}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
