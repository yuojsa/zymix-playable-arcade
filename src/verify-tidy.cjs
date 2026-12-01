// Drive original Tidy Mania layouts through Chrome's native touch input. Accepts a games/ URL.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
let puppeteer;
try{puppeteer=require('puppeteer');}
catch{puppeteer=require(path.join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'puppeteer'));}
const base=process.argv[2]||pathToFileURL(path.join(__dirname,'../games/')).href;

async function play(page,level,viewport){
  await page.goto('about:blank');await page.setViewport({...viewport,isMobile:true,hasTouch:true,deviceScaleFactor:3});
  await page.goto(base+'tidy.html#level-'+level);await page.waitForSelector('#boot[hidden]');
  await page.waitForFunction(()=>document.querySelector('[data-free="1"]'));
  await page.waitForTimeout(350);
  await page.evaluate(()=>{
    window.sampleTidyMasks=async()=>{
      const masks=new Map();
      for(const im of document.querySelectorAll('#board .room-pile img')){
        if(masks.has(im.src))continue;
        await im.decode();
        const c=document.createElement('canvas');c.width=c.height=104;
        const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,104,104);
        masks.set(im.src,g.getImageData(0,0,104,104).data);
      }
      return masks;
    };
  });
  await page.evaluate(async()=>{window.opaqueImages=await window.sampleTidyMasks();});
  const expected=level===1?25:20;let pickups=0,passThrough=0,blankChecked=false;
  for(let turn=0;turn<expected;turn++){
    await page.$eval('#board',b=>b.scrollIntoView({block:'center'}));
    const maxScroll=await page.$eval('#board',b=>b.scrollWidth-b.clientWidth);
    let target=null;
    for(const scroll of [...new Set([0,Math.round(maxScroll/2),maxScroll])]){
      await page.$eval('#board',(b,left)=>{b.scrollLeft=left;},scroll);
      const candidate=await page.evaluate((allowBlank)=>{
      const board=document.querySelector('#board'),panel=board.getBoundingClientRect();
      const boxes=[...document.querySelectorAll('.packing-box')].map(n=>n.dataset.type);
      const pile=[...board.querySelectorAll('button')].map((el,index)=>{
        if(el.hidden)return null;
        const css=getComputedStyle(el),b=el.getBoundingClientRect(),m=new DOMMatrix(css.transform);
        return {el,index,free:el.dataset.free==='1',type:el.dataset.type,cx:b.left+b.width/2,cy:b.top+b.height/2,
          width:parseFloat(css.width),height:parseFloat(css.height),m,pixels:window.opaqueImages.get(el.querySelector('img').src)};
      }).filter(Boolean);
      // Work independently from the game's click routing, using visible bitmaps and DOM transforms.
      const alpha=(item,x,y)=>{
        const dx=x-item.cx,dy=y-item.cy,m=item.m,det=m.a*m.d-m.b*m.c;
        const u=(m.d*dx-m.c*dy)/det/item.width+.5,v=(-m.b*dx+m.a*dy)/det/item.height+.5;
        if(u<0||v<0||u>=1||v>=1)return 0;
        return item.pixels[(Math.floor(v*104)*104+Math.floor(u*104))*4+3];
      };
      let best=null;
      const left=Math.max(2,Math.ceil(panel.left+5)),right=Math.min(innerWidth-2,Math.floor(panel.right-5));
      const top=Math.max(2,Math.ceil(panel.top+5)),bottom=Math.min(innerHeight-2,Math.floor(panel.bottom-5));
      for(let y=top;y<bottom;y+=2)for(let x=left;x<right;x+=2){
        const upper=document.elementFromPoint(x,y)?.closest('.room-pile');
        if(!upper)continue;
        let found=null;
        for(let i=pile.length-1;i>=0;i--)if(alpha(pile[i],x,y)>20){found=pile[i];break;}
        if(!found){
          if(allowBlank&&[[-2,0],[2,0],[0,-2],[0,2]].every(([dx,dy])=>pile.every(v=>alpha(v,x+dx,y+dy)<15)))return {x,y,blank:true};
          continue;
        }
        if(!found.free||alpha(found,x,y)<190)continue;
        if(![[-.7,0],[.7,0],[0,-.7],[0,.7]].every(([dx,dy])=>alpha(found,x+dx,y+dy)>75&&pile.every(v=>v.index<=found.index||alpha(v,x+dx,y+dy)<18)))continue;
        const pass=upper!==found.el;
        const rank=(boxes.includes(found.type)?100:0)+(pass?10:0)+found.index/100;
        if(!best||rank>best.rank)best={x,y,index:found.index,pass,rank,blank:false};
      }
      return best;
      },!blankChecked);
      if(candidate&&(!target||candidate.blank||candidate.rank>target.rank))target={...candidate,scroll};
      if(target?.blank)break;
    }
    assert.ok(target,'No accessible opaque item could be reached');
    await page.$eval('#board',(b,x)=>{b.scrollLeft=x;},target.scroll);
    if(target.blank){
      const before=await page.$$eval('#board button:not([hidden])',els=>els.length);
      await page.touchscreen.tap(target.x,target.y);
      assert.equal(await page.$$eval('#board button:not([hidden])',els=>els.length),before,'Transparent padding picked an item');
      blankChecked=true;turn--;continue;
    }
    await page.touchscreen.tap(target.x,target.y);
    await page.waitForFunction(i=>document.querySelectorAll('#board button')[i].hidden,{timeout:1500},target.index);
    pickups++;if(target.pass)passThrough++;
    if(await page.$('dialog[open]'))break;
  }
  assert.equal(pickups,expected);assert.ok(blankChecked);
  assert.match(await page.$eval('#result',r=>r.textContent),/cleared/i);
  assert.deepEqual(await page.$$eval('#board button:not([hidden])',els=>els.length),0);
  return {pickups,passThrough};
}
(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let transparentHits=0;for(const viewport of [{width:320,height:568},{width:390,height:844},{width:640,height:360}]){
    for(const level of [1,2,3]){
      const r=await play(page,level,viewport);transparentHits+=r.passThrough;
      console.log('PASS Tidy',viewport.width+'×'+viewport.height,'level',level,r.pickups+' pickups, '+r.passThrough+' through upper transparent pixels');
    }
  }
  assert.ok(transparentHits>0,'No transparent overlap was exercised');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
