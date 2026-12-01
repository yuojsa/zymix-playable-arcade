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
const tracks = [
  [180,347,545,717,940],
  [175,328,500,650,805,978,1150],
  [190,335,475,617,760,927,1062,1222,1364]
];
const road = [
  [1,0,2,1,0,2,1,2,0,1,2,0],
  [0,2,1,2,0,1,2,0,1,0,2,1,0,1,2,0],
  [2,0,1,2,1,0,1,2,0,2,1,0,2,0,1,2,0,1,2,0]
];
const gaps = [
  [105,184,138,160,112,195],
  [119,188,143,176,103,194,150,127],
  [138,183,91,173,120,195,157,100,166,202]
];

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
      for(let i=0;i<12 && !await page.$('dialog[open]');i++){
        await tap('Pass');await step(.47);
        await field(330,181);await step(.73);await field(330,100);await step(.72);
        await tap('Shoot');await step(1.24);
      }
    }else if(mode==='football'){
      for(let i=0;i<12 && !await page.$('dialog[open]');i++){
        await field(309,205);await step(1.13);await tap('Jump');await step(.84);
        await tap('Low kick');await step(1.3);
      }
    }else if(mode==='charge'){
      const device=await page.target().createCDPSession();
      const button=await page.$('#actions button');
      await button.evaluate(el=>el.scrollIntoView({block:'center'}));
      const b=await button.boundingBox();
      for(const [i,base] of gaps[l].entries()){
        const now=await page.evaluate(()=>(window.frameAt-1000)/1000);
        let gap=base;
        for(let k=0;k<4;k++)gap=base+Math.sin((now+gap/234*1.25+.62)*(.8+level*.2)+i)*[0,9,16][l];
        await device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
        await step(gap/234*1.25);
        await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await step(.65);
      }
    }else if(mode==='runner'){
      let lane=1;await tap('Run');
      for(const [i,hazard] of road[l].entries()){
        const target=(hazard+(i%3===0?2:1))%3;
        while(lane<target){await tap('Right →');lane++}
        while(lane>target){await tap('← Left');lane--}
        await step([1.42,1.20,1.03][l]+.013);
      }
    }else if(mode==='prank'){
      const speed=[108,119,131][l];await tap('Jump');let elapsed=0;
      for(const x of tracks[l]){
        const trigger=(x-39)/speed;
        await step(trigger-elapsed);elapsed=trigger;await tap('Jump');
      }
      await step(2);
    }else if(mode==='alien'){
      await tap('Start / jump');
      for(let i=0;i<[7,10,13][l];i++){
        const duration=[1.62,1.39,1.15][l]+(i%3===1?-.11:.06);
        await step(duration+(i?.12:0)-.4);await tap('Start / jump');await step(.42);
      }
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
