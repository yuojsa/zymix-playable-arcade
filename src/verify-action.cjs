// Run after building the arcade. Inputs go through Chrome's touch device. Each
// frame advances on a fixed clock so the jump windows can be tested reliably.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs');
let puppeteer;
try { puppeteer = require('puppeteer'); }
catch { puppeteer = require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer')); }

const root = path.resolve(__dirname,'..');
// Fixture values describe the standalone lessons built from source courses.
const courses=JSON.parse(fs.readFileSync(path.join(root,'src/action.js'),'utf8').match(/const actionCourses = (.*);/)[1]);
const gaps=[[150,184,161,170,152,195],[159,188,173,176,153,194,165,157],[161,193,154,173,170,195,157,156,166,202]];
async function play(browser, mode, level) {
  const page=await browser.newPage(),errors=[];
  try {
    const mobile={deviceScaleFactor:3,isMobile:true,hasTouch:true};
    await page.setViewport({width:360,height:640,...mobile});
    page.on('pageerror',e=>errors.push(e.message));
    await page.evaluateOnNewDocument(()=>{
      window.frameAt=1000;
      window.requestAnimationFrame=fn=>{window.nextGameFrame=fn;return 1};
      window.tick=(seconds)=>{
        for(let i=0;i<Math.round(seconds*100);i++)window.nextGameFrame(window.frameAt+=10);
      };
    });
    const url=pathToFileURL(path.join(process.env.ACTION_PAGES||path.join(root,'games'),mode+'.html'));
    url.hash='level-'+level;
    await page.goto(url.href);await page.waitForFunction(()=>typeof window.nextGameFrame==='function');
    await page.waitForFunction(()=>!document.querySelector('#boot')||document.querySelector('#boot').hidden);
    const step=seconds=>page.evaluate(n=>window.tick(n),seconds);
    await step(.01);
    const tap=async label=>{
      const el=await page.evaluateHandle(text=>[...document.querySelectorAll('#actions button')].find(b=>b.textContent===text),label);
      await el.asElement().tap();await el.dispose();
    };
    const canvas=await page.$('canvas');
    async function field(x,y){
      const b=await canvas.boundingBox();
      await page.touchscreen.tap(b.x+b.width*x/360,b.y+b.height*y/284);
    }
    // Check the complete small-screen play surface on level one of each title.
    // Releasing a held charge after a rotation must not launch the character.
    if(level===1){
      const device=await page.target().createCDPSession();
      const inspect=async()=>{
        const fit=await page.evaluate(()=>{
          const canvas=document.querySelector('canvas').getBoundingClientRect();
          const buttons=[...document.querySelectorAll('#actions button')].map(b=>b.getBoundingClientRect());
          return document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight+1
            && canvas.top>=0 && canvas.bottom<=innerHeight
            && buttons.every(b=>b.top>=0&&b.bottom<=innerHeight&&b.width>=44&&b.height>=44);
        });
        assert.ok(fit,mode+' controls and playfield must fit the viewport');
      };
      await inspect();
      if(mode==='charge'){
        const hold=await (await page.$('#actions button')).boundingBox();
        await device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:hold.x+20,y:hold.y+20}]});
        await step(.31);
      }
      await page.setViewport({width:640,height:360,...mobile});
      await page.waitForTimeout(70);await step(.05);await inspect();
      if(mode==='charge'){
        await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        // Simulate a window losing focus with a keyboard still held.
        await page.keyboard.down('Space');await step(.3);
        await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
        await page.keyboard.up('Space');await step(.9);
        assert.ok(!await page.$('dialog[open]'));
      }
      if(mode==='pitch'){
        const rect=await canvas.boundingBox();
        await device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width*.7,y:rect.y+rect.height*.7}]});
        await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
        await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await step(.9);
      }
      await page.setViewport({width:360,height:640,...mobile});
      await page.waitForTimeout(70);await step(.05);await inspect();
    }
    const l=level-1;
    if(mode==='pitch'){
      await tap('Pass');await step(.48);
      await field(330,181);await step(.74);await field(330,100);await step(.75);
      // Aim along the current facing direction, across the far side of the keeper.
      await field(249,45);await step(.02);await tap('Shoot');await step(.6);
      await step([23,31,39][l]);
    }else if(mode==='football'){
      // Chase the freely falling ball, then lob from contact range. No internal state is assigned.
      for(let i=0;i<14&&!await page.$('dialog[open]');i++){
        await field(168,203);await step(.91);
        if(i===0)await tap('Frost');
        await tap('Lob');await step(2.6);
      }
    }else if(mode==='charge'){
      const device=await page.target().createCDPSession();
      const button=await page.$('#actions button');
      await button.evaluate(el=>el.scrollIntoView({block:'center'}));
      const b=await button.boundingBox();
      for(const gap of gaps[l]){
        await device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
        await step(gap/234*1.25);
        await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await step(.65);
      }
    }else if(mode==='runner'){
      const speed=[5.7,6.5,7.4][l],rows=courses.runner[l];
      let lane=1,t=0;await tap('Run');
      // Group neighboring hazards so near-simultaneous cars cannot be dodged by an artificial double tap.
      const groups=[];for(const e of rows.filter(e=>e[2]!=='gold')){
        if(!groups.length||e[0]-groups.at(-1)[0][0]>1.6)groups.push([]);groups.at(-1).push(e);
      }
      for(const g of groups){
        const targetTime=Math.max(t,g[0][0]/speed-.22);await step(targetTime-t);t=targetTime;
        const next=[0,1,2].filter(n=>g.every(e=>e[1]!==n)).sort((a,b)=>Math.abs(a-lane)-Math.abs(b-lane))[0];
        if(next===undefined)throw new Error('No safe lane in the selected road excerpt');
        while(lane<next){await tap('Right →');lane++}while(lane>next){await tap('← Left');lane--}
      }
      await step((rows.at(-1)[0]+5)/speed-t+.2);
    }else if(mode==='prank'){
      const speed=[108,119,131][l], device=await page.target().createCDPSession();
      const button=async label=>{
        const el=await page.evaluateHandle(s=>[...document.querySelectorAll('#actions button')].find(e=>e.textContent===s),label);
        const r=await el.asElement().boundingBox();await el.dispose();return {x:r.x+r.width/2,y:r.y+r.height/2};
      };
      const right={...await button('→'),id:1},jump={...await button('Jump'),id:2};
      const send=(type,touchPoints)=>device.send('Input.dispatchTouchEvent',{type,touchPoints});
      await send('touchStart',[right]);let elapsed=0;
      for(const [x] of courses.prank[l]){
        const trigger=(x-39)/speed;await step(trigger-elapsed);elapsed=trigger;
        await send('touchStart',[right,jump]);await step(.02);elapsed+=.02;await send('touchEnd',[jump]);
      }
      await step(2);await send('touchEnd',[]);
    }else if(mode==='alien'){
      await tap('Start / jump');
      let nextStart=0,elapsed=0;
      for(const wave of courses.alien[l]){
        const arrival=nextStart+wave[5]*2.4;
        const trigger=arrival-.4;
        await step(trigger-elapsed);await tap('Start / jump');await step(.42);
        elapsed=trigger+.42;nextStart=arrival+.11;
      }
      await step(.65);
    }
    assert.deepEqual(errors,[]);
    assert.equal(await page.$eval('#result',e=>e.textContent),'Level '+level+' cleared!',mode+' '+level);
    // The primary action must continue playing, including from a standalone file URL.
    const next=level<3 ? level+1 : level;
    await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.tap('#advance')]);
    await page.waitForFunction(n=>Number(document.querySelector('#level-picker')?.value)===n,{},next);
    assert.ok(page.url().startsWith('file:'));
    console.log(mode+' • level '+level+' cleared with touch input');
  } finally {await page.close()}
}
(async()=>{
  const mac='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||(fs.existsSync(mac)?mac:undefined),args:['--no-sandbox']});
  try{for(const mode of ['pitch','football','charge','runner','prank','alien'])for(const level of [1,2,3])await play(browser,mode,level)}
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
