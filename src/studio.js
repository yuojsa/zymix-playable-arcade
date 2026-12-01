// Shared controls for the original-art puzzle, collection and management games.
function studioTile(key, label, move, selected=false, parent=board) {
  const button=btn('',move,parent,selected);
  button.setAttribute('aria-label',label);
  if(key!==null){
    const image=new Image(); image.src=PUZZLE_ART[key]; image.alt=''; image.draggable=false;
    button.append(image);
  }
  return button;
}
function studioLevel() {
  board.dataset.studio=mode;
  if(!document.getElementById('studio-theme')){
    const style=document.createElement('style');style.id='studio-theme';
    style.textContent=`
    #board[data-studio] {position:relative;isolation:isolate}
    #board[data-studio=sweets],#board[data-studio=jelly] {border:4px solid #bc6999;background-color:#ba8fc6;box-shadow:inset 0 0 0 3px #ffe6f1;background-size:cover;overflow:hidden}
    #board[data-studio=jelly] {border-color:#5897bd;background:linear-gradient(150deg,#8dd5e6,#b6adc8)}
    #board[data-studio=sweets] button,#board[data-studio=jelly] button {background:rgba(255,255,255,.8);box-shadow:inset 0 -3px 0 #89537c34;line-height:1;min-height:0}
    #board[data-studio=gym]{background:repeating-linear-gradient(95deg,#d8cbae 0 20px,#d0bfa3 21px 23px);border:4px solid #a38b70}
    #board[data-studio=gym] button{background:#eef0e2;border:2px solid #bdc7a5}
    #board[data-studio=tidy]{border:4px solid #987a59;align-items:end;min-height:245px}
    #board[data-studio=tidy] button{background:#fff8deed;box-shadow:2px 5px 0 #a99277}
    #board[data-studio=numbers]{background:#6e4536;border:5px solid #bc8655}
    #board .street-car{position:relative;overflow:visible;border:0;box-shadow:none;background:none;padding:0;min-height:0}
    #board .street-car .lane-arrow{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:grid;place-content:center;width:23px;height:23px;border-radius:50%;color:white;background:#173851cf;font:bold 18px/1 system-ui}
    #board .market-stall{margin:auto;display:grid;place-items:center;padding:7px 16px;border:2px solid #5e895f;background:#ffffffe8;border-radius:18px;box-shadow:0 4px 0 #407e51}
    .coin-label{background:#ffe27c;padding:3px 10px;margin-top:4px;border-radius:20px;font-size:13px}
    .coin-fly{position:absolute;top:48%;left:10%;padding:4px 12px;color:#473600;background:#ffdf64;border-radius:16px;z-index:2;pointer-events:none}
    .recipe-slip,.gym-ticket{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:12px;background-color:#fff3d5;background-size:100% 100%;color:#342839;text-shadow:0 1px #fff}
    .recipe-slip strong,.gym-ticket strong{background:#fff8e9dc;border-radius:5px;padding:1px 4px}
    #actions button:has(img){display:inline-flex;align-items:center;gap:4px}
    .cookie-edge{grid-column:1/-1;grid-row:1;display:grid;align-items:center;min-height:24px;border-bottom:2px dashed #e9f9ff;background:#8cc9e0;border-radius:5px}
    .cookie-edge img{width:100%;height:24px;object-fit:contain}
    #board[data-studio=tidy] .room-pile{position:absolute;transform:translate(-50%,-50%);width:25%;height:27%;min-height:48px;border:0;background:transparent;box-shadow:none;overflow:visible}
    #board .room-pile:disabled{opacity:0}
    #board .room-pile .pile-item{width:90%;height:90%;position:absolute;top:0;left:4%;object-fit:contain;filter:drop-shadow(2px 4px 2px #39200d70)}
    .pile-depth{position:absolute;bottom:2%;right:3%;border-radius:50%;background:#fffae5;min-width:20px;border:1px solid #8e6c45;font-size:12px}
    .packing-box,.spare-lane,.customer-queue{display:flex;justify-content:center;align-items:center;gap:5px}
    .packing-box,.spare-lane{background:#fff6dfd9;padding:4px 8px;border-radius:10px;font-size:13px}
    .packing-box img:first-child{width:46px}.spare-lane span{display:grid;place-content:center;width:25px;height:27px;background:#b4946e40;border:1px solid #bd9b71;border-radius:5px}
    .spare-lane img{width:25px;height:25px}.gym-ticket{font-size:12px}.supply-icon{width:18px;height:18px}
    #board .merge-target{outline:3px solid #40bb6d;outline-offset:-4px;position:relative}
    #board .merge-target::after{content:'';position:absolute;inset:0;background:var(--selection) center / 100% 100%;pointer-events:none}
    .held-tool{position:fixed;z-index:999;width:75px;height:75px;pointer-events:none;object-fit:contain;transform:translate(-50%,-62%) rotate(-5deg);filter:drop-shadow(2px 5px 3px #2b1c2660)}
    #board .market-stall{position:relative;max-width:76%;background:#fff9e6ce}
    #board .map-building{width:130px;height:100px;object-fit:contain}#board .map-employee{position:absolute;right:-24px;bottom:35px;width:51px;height:70px}
    #board .coin-label{display:flex;align-items:center;gap:3px}#board .coin-label img{width:19px;height:19px}
    #board.island-map{align-items:center;padding:12px 5px;gap:4px}
    #board.island-map .market-stall{width:95%;max-width:100%;padding:6px 2px;min-width:0;font-size:12px}
    #board.island-map .map-building{width:100%;height:86px}
    #board.island-map .map-employee{right:-1%;bottom:42%;width:24px;height:38px}
    #board.island-map progress{width:88%;height:8px;margin:6px 0;accent-color:#39934f}
    .customer-queue{padding-top:3px}.customer-queue img{border-radius:50%;width:31px;height:31px;background:white;border:2px solid #e9f2c8}
    #board .street-car{touch-action:none}#board .lot-fixture{width:100%;height:100%;object-fit:contain;pointer-events:none}
    .score-chip{min-width:88px;text-align:center;background-size:100% 100%;border-radius:8px;padding:7px 10px;color:#fff4e3;text-shadow:0 1px 3px #432b1a;font-size:13px}
    .studio-sub{flex-basis:100%;text-align:center;font-size:13px;color:#486357}
    `;document.head.append(style);
  }
  return typeof campaignLevel === 'undefined' ? 1 : Math.max(1, Math.min(3,campaignLevel));
}
function studioRandom(seed) {
  return () => { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
}
function studioCaption(text,parent=actions) {
  const label=document.createElement('strong');label.textContent=text;parent.append(label);return label;
}
function studioIcon(key,label,parent=actions) {
  const image=new Image();image.src=PUZZLE_ART[key];image.width=32;image.height=32;
  image.alt=label;image.style.objectFit='contain';parent.append(image);return image;
}
function studioGesture(button,index,drop,preview=null) {
  let pointer=null,startX=0,startY=0,ghost=null;
  function release(){
    pointer=null;ghost?.remove();ghost=null;button.style.opacity='';
    board.querySelectorAll('.merge-target').forEach(t=>{t.classList.remove('merge-target');t.style.removeProperty('--selection')});
  }
  button.onpointerdown=e=>{pointer=e.pointerId;startX=e.clientX;startY=e.clientY;button.setPointerCapture(pointer)};
  button.onpointermove=e=>{
    if(!preview||pointer!==e.pointerId)return;
    if(!ghost&&Math.hypot(e.clientX-startX,e.clientY-startY)>6){
      ghost=new Image();ghost.src=PUZZLE_ART[preview.key];ghost.className='held-tool';document.body.append(ghost);button.style.opacity='.45';
      Array.from(board.children).forEach((t,j)=>{if(preview.eligible(j)){t.classList.add('merge-target');t.style.setProperty('--selection','url('+PUZZLE_ART.selected+')')}});
    }
    if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'}
  };
  button.onpointercancel=release;
  button.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    release();
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('#board button');
    const end=Array.from(board.children).indexOf(target);
    if(end>=0&&end!==index){e.preventDefault();drop(index,end)}
  };
}
// Model coordinates use rows from top to bottom. -1 is a cut-out and -2 a biscuit.
class StudioMatchModel {
  constructor(game,level){
    this.game=game;this.level=level;this.sugar=game==='sweets';
    const maps=[
      ['01111110','11111111','11222211','11222211','11222211','11222211','11111111','01111110'],
      ['6666666','6666666','6111116','6111116','6111116','6666666','6666666'],
      ['01111110','01111110','11111111','11111111','11111111','11111111','01111110','01111110']
    ];
    const map=this.sugar?maps[level-1]:Array(9).fill('111111111');
    this.width=map[0].length;this.seed=(this.sugar?(level===1?913:1729):9137)*level;
    this.moves=(this.sugar?[31,25,29]:[14,17,20])[level-1];
    this.mask=Array.from(map.join(''),Number);
    this.cover=this.mask.map(n=>this.sugar&&((level===1&&n===2)||(level===2&&n===1))?1:0);
    this.target=this.sugar?(level===3?[25,25,25,0,0]:[0,0,0,0,0]):
      (level===1?[0,0,30,0,0]:level===2?[0,30,25,0,0]:[0,0,0,0,0]);
    this.tiles=this.mask.map(v=>v?0:-1);this.stripes=new Map();this.score=0;
    if(!this.sugar&&level===3){let count=0;for(let x=1;x<7;x++)for(let y=1;y<7;y++)if(count++<32)this.tiles[(8-y)*9+x]=-2;}
    this.mix();
  }
  random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
  roll(options){
    return options[Math.floor(this.random()*options.length)];
  }
  mix(){
    do{
      this.stripes.clear();
      this.tiles.forEach((v,i)=>{if(v<0)return;
        const w=this.width,allowed=[0,1,2,3,4].filter(n=>!(i%w>=2&&this.tiles[i-1]===n&&this.tiles[i-2]===n)
          &&!(i>=w*2&&this.tiles[i-w]===n&&this.tiles[i-2*w]===n));this.tiles[i]=this.roll(allowed);
      });
    }while(!this.firstMove());
  }
  lines(){
    const w=this.width,runs=[];
    for(let k=0;k<this.tiles.length;k++){
      const value=this.tiles[k];if(value<0)continue;
      for(const step of [1,w]){
        if((step===w||k%w>0)&&this.tiles[k-step]===value)continue;
        const run=[k];let at=k;
        while((step===w||at%w<w-1)&&this.tiles[at+step]===value){at+=step;run.push(at);}
        if(run.length>=3)runs.push({step,run});
      }
    }return runs;
  }
  exchange(a,b){const x=this.stripes.get(a),y=this.stripes.get(b);this.stripes.delete(a);this.stripes.delete(b);
    if(x)this.stripes.set(b,x);if(y)this.stripes.set(a,y);[this.tiles[a],this.tiles[b]]=[this.tiles[b],this.tiles[a]];}
  firstMove(){
    const w=this.width;
    for(let i=0;i<this.tiles.length;i++)for(const j of [i%w<w-1?i+1:-1,i+w]){
      if(j<0||j>=this.tiles.length||this.tiles[i]<0||this.tiles[j]<0||this.tiles[i]===this.tiles[j])continue;
      this.exchange(i,j);const valid=this.lines().length;this.exchange(i,j);if(valid)return [i,j];
    }return null;
  }
  get remaining(){return this.target.reduce((a,b)=>a+b,0)+this.cover.reduce((a,b)=>a+b,0)+this.tiles.filter(v=>v===-2).length;}
  clear(runs,preferred){
    const w=this.width,hit=new Set(runs.flatMap(r=>r.run)),made=new Map();
    for(const {run,step} of runs){
      if(this.sugar&&run.length>=4&&!run.some(i=>this.stripes.has(i))){
        const place=run.includes(preferred)?preferred:run[1];made.set(place,step===1?'horiz':'vert');
      }
    }
    // A stripe lives on the candy, falls with it and fires when that candy is matched.
    for(const i of hit){
      const stripe=this.stripes.get(i);if(!stripe)continue;
      for(let j=0;j<w;j++){const p=stripe==='horiz'?i-i%w+j:i%w+j*w;if(this.tiles[p]>=0)hit.add(p);}
    }
    const biscuits=new Set();
    for(const i of hit){
      const neighbors=[i-w,i+w];if(i%w)neighbors.push(i-1);if(i%w<w-1)neighbors.push(i+1);
      for(const j of neighbors)if(this.tiles[j]===-2)biscuits.add(j);
    }
    if(this.sugar&&this.level===2){
      // Spread jam to the other squares in a matched group when one member is already coated.
      for(const {run} of runs)if(run.some(i=>!this.cover[i]))run.forEach(i=>{this.cover[i]=0;});
    } else hit.forEach(i=>{this.cover[i]=0;});
    for(const i of made.keys())hit.delete(i);
    for(const [i,type] of made)this.stripes.set(i,type);
    for(const i of hit){
      if(!this.sugar)this.score+=[[70,70,100,70,70],[60,100,100,60,60],[100,100,100,100,100]][this.level-1][this.tiles[i]];
      this.target[this.tiles[i]]=Math.max(0,this.target[this.tiles[i]]-1);this.stripes.delete(i);}
    for(const i of biscuits){this.tiles[i]=0;hit.add(i);}
    return {hit,biscuits};
  }
  fall(hit){
    const w=this.width,drops=[];
    for(let x=0;x<w;x++){
      let group=[];
      const fill=()=>{
        const keep=group.filter(i=>!hit.has(i)).map(i=>({i,v:this.tiles[i],stripe:this.stripes.get(i)}));
        group.forEach(i=>this.stripes.delete(i));const missing=group.length-keep.length;
        group.forEach((i,k)=>{if(k<missing){this.tiles[i]=this.roll([0,1,2,3,4]);drops[i]=missing;}
          else{const src=keep[k-missing];this.tiles[i]=src.v;if(src.stripe)this.stripes.set(i,src.stripe);drops[i]=(i-src.i)/w;}});
        group=[];
      };
      for(let i=x;i<this.tiles.length;i+=w){if(this.tiles[i]<0)fill();else group.push(i);}fill();
    }return drops;
  }
}
function studioMatch(){
  const m=new StudioMatchModel(mode,studioLevel()),w=m.width;
  let selected=-1,busy=false,hints=3;
  function settle(preferred,chain){
    const runs=m.lines();
    if(!runs.length){
      busy=false;
      if(!m.remaining){draw();finish(true);return;}
      if(!m.moves){draw();finish(false);return;}
      if(!m.firstMove())m.mix();
      draw();return;
    }
    const {hit,biscuits}=m.clear(runs,preferred);
    biscuits.forEach(i=>studioParticles('crumb',board.children[i].getBoundingClientRect()));
    hit.forEach(i=>board.children[i].classList.add('burst'));
    say((chain>1?'Cascade ×'+chain+' · ':'')+hit.size+' cleared');
    setTimeout(()=>{
      const drops=m.fall(hit);draw();
      if(studioMotion())drops.forEach((n,i)=>{if(n)board.children[i].firstChild.animate(
        [{transform:'translateY(-'+n*100+'%)',opacity:.45},{transform:'translateY(0)',opacity:1}],{duration:170,easing:'ease-out'});});
      setTimeout(()=>settle(-1,chain+1),180);
    },165);
  }
  function swap(a,b){
    if(busy||m.tiles[a]<0||m.tiles[b]<0)return;
    if(Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))!==1){selected=b;draw();return;}
    selected=-1;m.exchange(a,b);
    if(!m.lines().length){m.exchange(a,b);draw();studioShake(board.children[b]);say('Make a line of three.');return;}
    busy=true;m.moves--;playGameSound('move');draw();settle(b,1);
  }
  function draw(){
    grid(w);board.setAttribute('aria-busy',String(busy));board.style.gap='3px';
    if(m.sugar)studioScenery('backdrop',.24);
    m.tiles.forEach((v,i)=>{
      const stripe=m.stripes.get(i),key=v===-1?null:v===-2?'biscuit':stripe?stripe+'-'+v:v;
      const t=studioTile(key,v<0?(v===-2?'Biscuit':'Empty space'):'Piece '+(v+1)+', cell '+(i+1),()=>{
        if(busy||v<0)return;
        if(selected<0){selected=i;draw();}else if(selected===i){selected=-1;draw();}else swap(selected,i);
      },selected===i);
      t.dataset.piece=v;t.disabled=v<0;t.style.cssText='aspect-ratio:1;min-width:0;min-height:0;padding:2px;';
      if(v===-1){t.style.visibility='hidden';return;}
      t.firstChild.style.height='100%';
      if(m.sugar&&m.level<=2){
        const ground=m.level===1&&m.cover[i]?'sugar':m.level===2&&!m.cover[i]?'jam':null;
        if(ground){t.style.backgroundImage='url('+PUZZLE_ART[ground]+')';t.style.backgroundSize='100% 100%';}
      }
      if(v===-2){t.dataset.biscuit='1';t.style.opacity='1';}else studioGesture(t,i,swap);
    });
    const goal=document.createElement('div');goal.className='recipe-slip';actions.append(goal);
    if(m.sugar)goal.style.backgroundImage='url('+PUZZLE_ART.ticket+')';
    if(m.sugar&&m.level===1){studioIcon('sugar','Sugar square',goal);studioCaption('Clear sugar · '+m.remaining,goal);}
    else if(m.sugar&&m.level===2){studioIcon('jam','Jam',goal);studioCaption('Spread jam · '+m.remaining+' left',goal);}
    else if(!m.sugar&&m.level===3){studioIcon('biscuit','Biscuit',goal);studioCaption('Break biscuits · '+m.remaining,goal);}
    else m.target.forEach((n,i)=>{if(n){studioIcon(i,'Target piece '+(i+1),goal);studioCaption('×'+n,goal);}});
    if(!m.sugar)studioCaption('Score '+m.score,goal);
    const hint=btn('Hint · '+hints,()=>{if(busy||!hints)return;const pair=m.firstMove();if(!pair)return;
      hints--;draw();pair.forEach(i=>{board.children[i].style.outline='3px dashed #593783';studioPop(board.children[i]);});},actions);
    hint.disabled=busy||!hints;say(m.moves+' swaps left');
  }
  draw();
}
const TIDY_LEVELS = [{"orders":[[422,5],[376,5],[100,5],[102,6],[103,4]],"items":[["103-2",-122,-498,0,295,326],["103-1",-127,-478,0,238,297],["103-3",-110,-606,0,217,147],["103-6",133,-322,0,310,207],["102-3",-73,-284,0,99,82],["100-6",-156,-218,0,185,134],["100-3",115,165,0,94,81],["100-3",154,163,0,-94,81],["102-1",-22,-79,0,339,362],["102-5",69,-173,0,130,112],["102-6",-79,-600,0,154,105],["100-1",-58,-613,0,186,148],["102-4",-17,-123,0,-80,61],["102-2",-123,-59,0,160,126],["100-2",249,-172,0,138,148],["376-1",260,118,0,131,140],["376-4",104,-263,0,138,111],["422-4",147,-346,0,285,198],["376-3",-281,-85,0,152,200],["422-3",180,-354,0,-251,208],["376-2",-95,-237,0,296,161],["422-5",122,-344,0,217,170],["376-5",-92,-176,0,130,193],["422-1",163,-335,0,258,196],["422-2",155,-322,0,233,207]]},{"orders":[[918,4],[237,4],[278,4],[466,4],[275,4]],"items":[["275-2",49,-204,14,-76,87],["275-1",97,-169,0,-45,73],["275-4",-112,-539,0,-78,90],["275-3",-283,-518,0,74,81],["466-1",-62,-258,-10,-101,98],["466-3",-32,-390,0,103,96],["466-1",-196,-484,0,-101,98],["278-4",55,-244,0,154,108],["278-2",-100,-385,20,120,91],["466-1",-123,-349,0,-101,98],["237-1",-36,-261,0,-61,57],["237-3",161,-352,0,59,56],["278-5",-90,-392,-25,-103,89],["278-2",-129,-195,0,120,91],["237-2",85,-312,9,-57,55],["237-4",50,-329,0,-60,58],["918-4",-172,-128,0,-150,97],["918-3",-6,-361,0,146,110],["918-3",84,-328,0,146,110],["918-3",88,-135,0,-146,110]]},{"orders":[[488,4],[72,4],[450,4],[109,4],[372,4]],"items":[["372-2",65,-229,0,148,94],["372-10",330,-232,0,106,136],["109-7",-135,-523,0,-139,89],["109-4",-468,-350,0,143,102],["372-8",-223,-335,13,162,123],["109-2",-288,-402,0,-142,99],["372-9",335,-313,0,-147,155],["72-3",10,-307,0,-100,67],["450-1",-420,-209,0,-106,85],["109-7",359,-368,10,-139,89],["450-3",-257,-272,0,-116,80],["450-4",-2,-430,0,123,95],["450-1",-329,-169,0,106,85],["488-5",-199,-342,0,76,174],["72-3",277,-375,0,100,67],["72-6",290,-294,0,-90,78],["72-5",330,-385,0,-90,78],["488-4",408,-190,-7,-156,134],["488-6",440,-238,1,-128,130],["488-2",-157,-464,0,98,200]]}];
// First level is hand-authored. Levels 2 and 3 are frozen outputs of TidyMania's seeded LevelGenerator.
function studioTidy(){
  const level=studioLevel(),data=TIDY_LEVELS[level-1],items=data.items;
  const names=[['Magazines','Photos','Snacks','Electronics','Clothes'],['Rulers','Movie tickets','Chocolate','Heels','Candy jars'],['Root carvings','Game consoles','Baby bowls','Hangers','Bouquets']][level-1];
  const boxTypes=data.orders.map(o=>o[0]),boxes=[0,1],packed=Array(5).fill(0),shelf=[];
  let next=2,live=(1<<items.length)-1,ready=false;
  const types=items.map(item=>+item[0].split('-')[0]);
  const bounds={l:Math.min(...items.map(([,x,,,w])=>x-Math.abs(w)/2))-25,r:Math.max(...items.map(([,x,,,w])=>x+Math.abs(w)/2))+25,
    b:Math.min(...items.map(([,,y,,,h])=>y-h/2))-30,t:Math.max(...items.map(([,,y,,,h])=>y+h/2))+110};
  let field=null,masks=[],pointMasks=null,sampleWidth=0,sampleHeight=0,shapeAspect=0;
  const readyImages=new Map();
  function rasterize(){
    // The image rotates after laying out its rectangle in CSS. Rasterize in that same coordinate system.
    if(!field?.clientWidth||!field.clientHeight)return;
    shapeAspect=field.clientWidth/field.clientHeight;
    sampleWidth=level===3?480:320;sampleHeight=Math.max(1,Math.round(sampleWidth/shapeAspect));
    const rasters=items.map(([key,x,y,angle,w,h])=>{
      const canvas=document.createElement('canvas');canvas.width=sampleWidth;canvas.height=sampleHeight;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      const sx=sampleWidth/(bounds.r-bounds.l),sy=sampleHeight/(bounds.t-bounds.b);
      g.translate((x-bounds.l)*sx,(bounds.t-y)*sy);g.rotate(-angle*Math.PI/180);g.scale(Math.sign(w),1);
      g.drawImage(readyImages.get(key),-Math.abs(w)*sx/2,-h*sy/2,Math.abs(w)*sx,h*sy);
      return g.getImageData(0,0,sampleWidth,sampleHeight).data;
    });
    masks=items.map(()=>[]);pointMasks=new Uint32Array(sampleWidth*sampleHeight);
    for(let index=0;index<pointMasks.length;index++){
      let above=0;
      for(let i=items.length-1;i>=0;i--)if(rasters[i][index*4+3]>38){masks[i].push(above);above|=1<<i;}
      pointMasks[index]=above;
    }
  }
  async function hitShapes(){
    await Promise.all([...new Set(items.map(i=>i[0]))].map(async key=>{
      const im=new Image();im.src=PUZZLE_ART[key];await im.decode();readyImages.set(key,im);
    }));
    rasterize();ready=true;draw();
    new ResizeObserver(()=>{
      if(field?.clientHeight&&Math.abs(shapeAspect-field.clientWidth/field.clientHeight)>.015){rasterize();draw();}
    }).observe(board);
  }
  function free(i){const mask=masks[i];return mask&&mask.length&&mask.filter(above=>(above&live)!==0).length<mask.length*.045;}
  board.addEventListener('click',e=>{
    // A keyboard activation is directed at its focused object. A touch must hit opaque artwork.
    if(!e.detail||!ready||!pointMasks)return;
    e.preventDefault();e.stopImmediatePropagation();
    const r=field.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)*sampleWidth/r.width);
    const y=Math.floor((e.clientY-r.top)*sampleHeight/r.height);
    if(x<0||y<0||x>=sampleWidth||y>=sampleHeight)return;
    const hit=pointMasks[y*sampleWidth+x]&live;
    if(hit)take(31-Math.clz32(hit));
  },true);
  function boxFor(type){return boxes.findIndex(order=>order>=0&&boxTypes[order]===type);}
  function add(slot){
    const order=boxes[slot];packed[order]++;
    if(packed[order]===data.orders[order][1])boxes[slot]=next<boxTypes.length?next++:-1;
  }
  function take(i){
    if(!ready||!((live>>i)&1))return;
    if(!free(i)){studioShake(field.children[i]);say('Lift the object covering this one first.');return;}
    playGameSound('move');const rect=field.children[i].getBoundingClientRect();live&=~(1<<i);
    const slot=boxFor(types[i]);if(slot<0)shelf.push(i);else add(slot);
    for(let j=0;j<shelf.length;){const destination=boxFor(types[shelf[j]]);
      if(destination<0){j++;continue;}add(destination);shelf.splice(j,1);j=0;}
    draw();studioTransfer(items[i][0],rect,actions.getBoundingClientRect());
    if(!live&&!shelf.length)finish(true);else if(shelf.length>=5)finish(false);
  }
  function draw(){
    const scrollX=board.scrollLeft;
    grid(1);board.style.cssText+=';display:block;position:relative;aspect-ratio:1.18;padding:0;overflow-x:auto;overflow-y:hidden;touch-action:pan-x pan-y;overscroll-behavior-x:contain';
    field=document.createElement('div');field.className='room-field';board.append(field);
    field.style.cssText='position:relative;height:100%;width:'+(level===3?'175%':'100%')+';background:center / cover url('+PUZZLE_ART['room'+level]+');';
    items.forEach(([key,x,y,angle,w,h],i)=>{
      const b=btn('',()=>take(i),field);b.className='room-pile';b.dataset.item=i;b.hidden=!((live>>i)&1);b.dataset.type=types[i];
      b.dataset.free=ready&&free(i)?'1':'0';b.setAttribute('aria-label',names[boxTypes.indexOf(types[i])]);
      b.style.cssText='padding:0;border:0;overflow:visible;left:'+100*(x-bounds.l)/(bounds.r-bounds.l)+'%;top:'+100*(bounds.t-y)/(bounds.t-bounds.b)+'%;width:'+100*Math.abs(w)/(bounds.r-bounds.l)+'%;height:'+100*h/(bounds.t-bounds.b)+'%;min-height:0;z-index:'+i+';transform:translate(-50%,-50%) rotate('+(-angle)+'deg) scaleX('+Math.sign(w)+')';
      const image=studioIcon(key,'',b);image.style.cssText='width:100%;height:100%;object-fit:fill;filter:drop-shadow(0 2px 1px #402e1c45)';
    });
    board.scrollLeft=scrollX;
    boxes.forEach(order=>{
      if(order<0)return;const panel=document.createElement('div');panel.className='packing-box';panel.dataset.type=boxTypes[order];actions.append(panel);
      studioIcon('box','Packing box',panel);const i=types.indexOf(boxTypes[order]);studioIcon(items[i][0],names[order],panel);
      studioCaption(names[order]+' '+packed[order]+'/'+data.orders[order][1],panel);
    });
    const tray=document.createElement('div');tray.className='spare-lane';actions.append(tray);
    for(let i=0;i<5;i++){const slot=document.createElement('span');tray.append(slot);if(i<shelf.length)studioIcon(items[shelf[i]][0],'On shelf',slot);}
    say(['My study','Whose room?','Messy living room'][level-1]+' · Spare shelf '+shelf.length+'/5'+(level===3?' · Swipe to explore.':''));
  }
  draw();(window.firstFrameAssets??=[]).push(hitShapes());
}
function studioGym(){
  const stage = studioLevel() - 1;
  const names = [
    ['Toolbox handle','Toolbox lid','Empty toolbox'],
    ['Cooler','Portable cooler','Mini fridge'],
    ['Battery','Battery pack','CPU']
  ][stage];
  const orders = [[1,2],[1,2,2],[2,1,2,2]][stage];
  const bagKey = stage === 0 ? 'black-case' : 'blue-case';
  const capacity = stage === 0 ? 10 : 12;
  const width = 4;
  const cells = Array.from({length:12},()=>({tier:-1,lock:''}));
  const source = 0;
  cells[1].tier=0;
  cells[2].tier=0;
  const cartons = [[6],[5,6],[5,6,10]][stage];
  cartons.forEach((pos,j)=>{cells[pos]={tier:j%2,lock:'carton'};});
  let charges=capacity, selected=-1, order=0;
  const key = tier=>stage+'-'+tier;
  function supply(){
    const space=cells.findIndex((slot,i)=>i!==source&&slot.tier<0);
    if(space<0){say('The mats are full. Merge a pair or deliver an order.');return;}
    if(charges===0){charges=capacity;draw();return;}
    const from=board.children[source].getBoundingClientRect();
    cells[space].tier=0;charges--;selected=-1;playGameSound('move');draw();
    studioTransfer(key(0),from,board.children[space].getBoundingClientRect());
  }
  function mergeable(a,b){
    return a!==b&&b!==source&&!cells[a].lock&&cells[b].lock!=='carton'&&cells[a].tier>=0&&cells[a].tier<2&&cells[a].tier===cells[b].tier;
  }
  function move(a,b){
    if(a===source||b===source||a===b||cells[a].tier<0||cells[a].lock)return;
    const target=cells[b],origin=board.children[a].getBoundingClientRect(),art=key(cells[a].tier);
    if(mergeable(a,b)){
      target.tier++;target.lock='';cells[a]={tier:-1,lock:''};
      cells.forEach((slot,i)=>{
        if(slot.lock==='carton'&&Math.abs(i%width-b%width)+Math.abs(Math.floor(i/width)-Math.floor(b/width))===1)slot.lock='web';
      });
    }else if(!target.lock){
      [cells[a],cells[b]]=[cells[b],cells[a]];
    }else{say(target.lock==='carton'?'Merge on a neighboring mat to open this carton.':'Drag an identical item onto the web to free it.');return;}
    selected=-1;playGameSound('move');draw();
    studioTransfer(art,origin,board.children[b].getBoundingClientRect());studioPop(board.children[b]);
  }
  function tap(i){
    if(i===source){supply();return;}
    if(selected>=0&&selected!==i){move(selected,i);return;}
    if(cells[i].lock){say(cells[i].lock==='carton'?'Merge beside this carton to open it.':'Bring an identical item to release this web.');return;}
    selected=selected===i||cells[i].tier<0?-1:i;draw();
  }
  function draw(){
    grid(width);
    cells.forEach((slot,i)=>{
      const bag=i===source,locked=slot.lock,label=bag?(charges?'Supply case':'Get another case'):locked==='carton'?'Sealed carton':names[slot.tier]||'Empty mat';
      const art=bag?bagKey:locked==='carton'?'paper':slot.tier>=0?key(slot.tier):null;
      const tile=studioTile(art,label,()=>tap(i),selected===i);
      tile.dataset.tier=slot.tier;tile.dataset.lock=locked;tile.dataset.bag=bag?'1':'0';
      tile.style.cssText='position:relative;aspect-ratio:1;min-height:0;padding:3px;background:center / 100% 100% url('+PUZZLE_ART.mat+');touch-action:none';
      if(locked==='web'){const web=studioIcon('web','Web',tile);web.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'}
      if(bag||slot.tier>=0&&!locked){
        const badge=studioCaption(bag?(charges?'×'+charges:'Refill'):'Lv '+(slot.tier+1),tile);
        badge.style.cssText='position:absolute;bottom:1px;right:2px;padding:0 3px;border-radius:5px;background:#fff5d8;color:#553b24;font:700 11px/1.35 system-ui';
      }
      if(!bag&&!locked&&slot.tier>=0)studioGesture(tile,i,move,{key:art,eligible:j=>mergeable(i,j)});
    });
    if(order>=orders.length)return;
    const wanted=orders[order],ticket=document.createElement('div');
    ticket.className='gym-ticket';ticket.dataset.wanted=wanted;actions.append(ticket);
    ticket.style.backgroundImage='url('+PUZZLE_ART.order+')';
    studioIcon(key(wanted),'',ticket);studioCaption(names[wanted]+' · '+(order+1)+'/'+orders.length,ticket);
    const found=cells.findIndex((slot,i)=>i!==source&&!slot.lock&&slot.tier===wanted);
    const deliver=btn('Deliver',()=>{
      if(found<0)return;
      const from=board.children[found].getBoundingClientRect(),to=ticket.getBoundingClientRect();
      cells[found]={tier:-1,lock:''};order++;selected=-1;playGameSound('move');draw();studioTransfer(key(wanted),from,to);
      if(order===orders.length)finish(true);
    },actions);
    deliver.disabled=found<0;
    say('Tap the supply case for '+names[0].toLowerCase()+' parts. Merge matching items and deliver the order.');
  }
  draw();
}
// StoreComponent fills its production meter without player input. A clerk collects every completed cycle.
function studioIdle(){
  const level=studioLevel(),names=['Sweet Beverage','Kika Toys','Fortune Express'];
  const requirements=[[3],[2,3],[2,2,3]][level-1],shops=requirements.map((_,i)=>({lv:i===0?1:0,clerk:false,progress:0}));
  const unlock=[0,12,24];let selected=0,wallet=0,settled=false,last=performance.now();
  function yieldFor(i){return (i+1)*(shops[i].lv+1);}
  function upgradeCost(i){return (i+1)*(1+shops[i].lv*3);}
  function hireCost(i){return 5+i*3;}
  function conclude(){
    if(!settled&&shops.every((s,i)=>s.lv>=requirements[i]&&s.clerk)){settled=true;clearInterval(timer);finish(true);}
  }
  function focus(i){
    selected=i;const shop=shops[i];
    if(!shop.lv){
      if(wallet>=unlock[i]){wallet-=unlock[i];shop.lv=1;playGameSound('move');}
    }else if(!shop.clerk&&shop.progress>=1){
      wallet+=yieldFor(i);shop.progress=0;playGameSound('move');studioFly(board,'+'+yieldFor(i));
    }else if(shop.clerk){shop.progress=Math.min(1,shop.progress+.16);}
    draw();conclude();
  }
  function invest(kind){
    const shop=shops[selected],price=kind==='hire'?hireCost(selected):upgradeCost(selected);
    if(!shop.lv||wallet<price||kind==='hire'&&shop.clerk)return;
    wallet-=price;
    if(kind==='hire')shop.clerk=true;else shop.lv++;
    playGameSound('move');draw();studioPop(board.querySelector('[data-shop="'+selected+'"]'));conclude();
  }
  function update(){
    const now=performance.now(),elapsed=Math.min(250,now-last);last=now;
    if(settled||document.hidden||document.querySelector('dialog').open)return;
    let change=false;
    shops.forEach((shop,i)=>{
      if(!shop.lv)return;
      const old=shop.progress;
      shop.progress=Math.min(1,old+elapsed/(1100+i*220));
      if(shop.progress===1&&shop.clerk){wallet+=yieldFor(i);shop.progress=0;change=true;}
      if(shop.progress===1&&old<1)change=true;
      const meter=board.querySelector('[data-shop="'+i+'"] progress');if(meter)meter.value=shop.progress;
    });
    if(change)draw();
  }
  function draw(){
    grid(shops.length);board.classList.add('island-map');studioScenery('map'+level,.16);
    shops.forEach((shop,i)=>{
      const card=btn('',()=>focus(i));card.className='market-stall'+(i===selected?' on':'');card.dataset.shop=i;
      const building=studioIcon('shop'+i,names[i],card);building.className='map-building';
      if(!shop.lv)building.style.filter='grayscale(1)';
      if(shop.clerk)studioIcon(i,'Clerk assigned',card).className='map-employee';
      studioCaption(names[i],card);studioCaption(shop.lv?'Lv '+shop.lv:'Open · '+unlock[i],card).className='coin-label';
      if(shop.lv){
        const meter=document.createElement('progress');meter.max=1;meter.value=shop.progress;meter.setAttribute('aria-label','Production progress');card.append(meter);
        const label=studioCaption(shop.clerk?'Auto +'+yieldFor(i):shop.progress>=1?'Collect +'+yieldFor(i):'Producing…',card);
        label.style.fontSize='11px';
      }
    });
    const here=shops[selected];if(here.lv){
      const upgrade=btn('Upgrade · '+upgradeCost(selected),()=>invest('upgrade'),actions);
      upgrade.disabled=wallet<upgradeCost(selected);upgrade.dataset.invest='upgrade';
      const hire=btn(here.clerk?'Clerk assigned':'Hire clerk · '+hireCost(selected),()=>invest('hire'),actions);
      hire.disabled=here.clerk||wallet<hireCost(selected);hire.dataset.invest='hire';
    }
    const aim=studioCaption('Assign a clerk and reach '+requirements.map((n,i)=>names[i]+' Lv '+n).join(' · '),actions);aim.className='studio-sub';
    say('Wallet '+wallet+' · Tap a full meter to collect. Clerks collect automatically.');
  }
  const timer=setInterval(update,90);draw();
}
// The 9×9 easy and medium boards were generated with the original Sudoku Core/Generator and Core/Sudoku.
function studioSudoku(){
  const level=studioLevel(),size=9,box=3;
  const levels=[
    ['372164895918325764654987312283751946465239178791846253136598427849672531527413689','372164895918325764654987312283751946465239178701846053006590427049672531500413609'],
    ['349712856265843917718596342957681423432975168681324579896157234174239685523468791','340012856265840917718596302057681423002975008601324079096150230004200685523460791'],
    ['269138457873452691451679382647293518198567243532841769715386924986724135324915876','200138400803402001451079380607200018190067043532001760700086024980724135304910076']
  ];
  const [answer,puzzle]=levels[level-1];const cells=Array.from(puzzle,Number);
  let selected=cells.indexOf(0);const history=[];
  function enter(n){
    if(selected<0)return;
    const placed=selected;history.push([placed,cells[placed]]);cells[placed]=n;
    if(Number(answer[placed])!==n){draw();studioShake(board.children[placed]);say('Check the red digit against its row, column and box.');return;}
    playGameSound('move');
    const unfinished=i=>cells[i]!==Number(answer[i]);
    selected=cells.findIndex((_,i)=>i>placed&&unfinished(i));if(selected<0)selected=cells.findIndex((_,i)=>unfinished(i));
    draw();studioPop(board.children[placed]);if(selected<0)finish(true);
  }
  function draw(){
    grid(size);board.classList.add('sudoku');studioScenery('board',.2);board.style.cssText+=';gap:2px;padding:6px;min-height:0';
    cells.forEach((v,i)=>{
      const x=i%size,y=Math.floor(i/size);
      const cell=btn(v||'·',()=>{selected=i;draw()},board,selected===i);
      cell.disabled=Number(puzzle[i])!==0;cell.dataset.value=v;cell.dataset.solved=String(v===Number(answer[i]));cell.setAttribute('aria-label','Row '+(y+1)+', column '+(x+1)+', '+(v||'blank'));
      cell.style.cssText='min-height:0;aspect-ratio:1;padding:0;font-size:clamp(15px,4.4vw,27px);border-radius:3px;box-shadow:none;';
      if((x+1)%box===0&&x<size-1)cell.style.borderRight='2px solid #7383a1';
      if((y+1)%box===0&&y<size-1)cell.style.borderBottom='2px solid #7383a1';
      if((Math.floor(x/box)+Math.floor(y/box))%2===0)cell.classList.add('box-alt');
      if(!v){cell.style.color='#5e4eb7';cell.style.background='#fcf6ce'}
      if(!Number(puzzle[i])&&v)cell.style.color=v===Number(answer[i])?'#1766ad':'#bd3338';
      const sx=selected%size,sy=Math.floor(selected/size);
      if(selected>=0&&(x===sx||y===sy||Math.floor(x/box)===Math.floor(sx/box)&&Math.floor(y/box)===Math.floor(sy/box))){
        cell.classList.add('sudoku-peer');cell.style.backgroundColor=v?'#dce8fa':'#eaf1fa';
      }
      if(selected===i){cell.style.outlineOffset='-3px';cell.style.backgroundImage='url('+PUZZLE_ART.selected+')';cell.style.backgroundSize='100% 100%';}

    });
    for(let n=1;n<=size;n++){const k=btn(n,()=>enter(n),actions);k.style.cssText='min-width:29px;padding:6px 9px;background:#ede8ff'}
    const back=btn('Undo',()=>{const last=history.pop();if(!last)return;const [i,previous]=last;cells[i]=previous;selected=i;draw()},actions);
    back.disabled=!history.length;studioIcon('undo','',back).className='supply-icon';
    const erase=btn('Erase',()=>{if(selected<0||Number(puzzle[selected])||!cells[selected])return;history.push([selected,cells[selected]]);cells[selected]=0;draw()},actions);
    erase.disabled=selected<0||!cells[selected];say('Fill 1–9 · '+cells.filter((v,i)=>v!==Number(answer[i])).length+' cells left');
  }
  draw();
}
const STUDIO_PARKING = [[20,15,[[1,5,3,9,0],[5,5,3,9,180],[12,1,3,9,0],[16,1,3,9,180]],[[9,8,2,2,"cone"],[9,5,2,2,"cone"],[9,2,2,2,"cone"],[9,11,2,2,"mail"],[19,0,1,3,"fence"],[16,0,3,1,"fence"],[15,0,1,3,"fence"],[15,3,1,3,"fence"],[15,6,1,3,"fence"],[19,3,1,3,"fence"],[15,9,1,3,"fence"],[19,6,1,3,"fence"],[19,9,1,3,"fence"],[19,14,1,1,"hydrant"],[5,14,3,1,"fence"],[1,14,3,1,"fence"],[12,0,3,1,"fence"],[11,0,1,3,"fence"],[11,3,1,3,"fence"],[11,6,1,3,"fence"],[11,9,1,3,"fence"],[4,12,1,3,"fence"],[4,9,1,3,"fence"],[4,6,1,3,"fence"],[4,3,1,3,"fence"],[8,12,1,3,"fence"],[0,12,1,3,"fence"],[0,9,1,3,"fence"],[8,9,1,3,"fence"],[8,6,1,3,"fence"],[8,3,1,3,"fence"],[0,6,1,3,"fence"],[0,3,1,3,"fence"],[0,0,1,1,"hydrant"],[11,12,1,1,"bin"],[15,12,1,1,"bin"],[19,12,1,1,"bin"],[8,2,1,1,"bin"],[4,2,1,1,"bin"],[0,2,1,1,"bin"],[9,14,1,1,"hydrant"],[10,0,1,1,"hydrant"]]],[18,15,[[8,11,5,3,270],[14,4,3,6,180],[7,3,6,3,90],[3,8,3,6,0],[1,4,5,3,270]],[[16,13,2,2,"cone"],[14,11,2,2,"cone"],[12,9,2,2,"cone"],[10,7,2,2,"cone"],[3,14,3,1,"fence"],[6,14,3,1,"fence"],[9,14,3,1,"fence"],[12,14,3,1,"fence"],[7,7,2,2,"mail"],[0,14,1,1,"hydrant"],[0,0,1,1,"hydrant"],[17,0,1,1,"hydrant"],[0,9,1,1,"bin"],[6,0,3,1,"fence"],[11,0,3,1,"fence"],[9,0,2,2,"mail"]]],[18,18,[[2,12,3,5,0],[2,5,6,3,270],[9,2,3,9,0],[8,14,6,3,270],[12,6,5,3,90]],[[0,6,1,3,"fence"],[11,0,3,1,"fence"],[3,17,3,1,"fence"],[15,11,2,2,"mail"],[6,17,3,1,"fence"],[0,17,3,1,"fence"],[5,0,3,1,"fence"],[0,9,1,3,"fence"],[15,17,3,1,"fence"],[0,3,1,3,"fence"],[0,0,1,3,"fence"],[8,0,3,1,"fence"],[5,1,2,2,"mail"],[6,10,2,2,"cone"],[15,1,1,1,"hydrant"],[17,1,1,1,"bin"],[15,4,3,1,"fence"],[15,10,3,1,"fence"],[17,11,1,3,"fence"],[17,14,1,3,"fence"],[14,17,1,1,"bin"],[13,17,1,1,"bin"],[17,0,1,1,"bin"]]]];
// Rectangles have already been rotated using FieldElement.GetGridCells. Stop at the last free space after a collision.
function studioParking(){
  const [width,height,layout,obstacles]=STUDIO_PARKING[studioLevel()-1];
  const cars=layout.map(([x,y,w,h,angle],id)=>({x,y,w,h,angle,id,gone:false}));
  const vectors=[[0,-1],[1,0],[0,1],[-1,0]],arrows=['↑','→','↓','←'];let busy=false;
  const intersects=(x,y,w,h,a,b,c,d)=>x<a+c&&x+w>a&&y<b+d&&y+h>b;
  function setRect(node,x,y,w,h){node.style.left=100*x/width+'%';node.style.top=100*y/height+'%';node.style.width=100*w/width+'%';node.style.height=100*h/height+'%';}
  function drive(car,el,sign){
    if(busy)return;
    const [vx,vy]=vectors[car.angle/90],dx=vx*sign,dy=vy*sign;
    let x=car.x,y=car.y,gone=false;
    while(true){
      const nx=x+dx,ny=y+dy;
      if(obstacles.some(b=>intersects(nx,ny,car.w,car.h,...b.slice(0,4)))||
        cars.some(b=>b!==car&&!b.gone&&intersects(nx,ny,car.w,car.h,b.x,b.y,b.w,b.h)))break;
      x=nx;y=ny;
      if(x>=width||y>=height||x+car.w<=0||y+car.h<=0){gone=true;break;}
    }
    if(x===car.x&&y===car.y){studioShake(el);say('Bumper blocked. Swipe the other way or move another vehicle.');return;}
    busy=true;board.setAttribute('aria-busy','true');playGameSound('move');
    const deltaX=(x-car.x)*board.clientWidth/width,deltaY=(y-car.y)*board.clientHeight/height;
    el.animate([{transform:'translate(0,0)'},{transform:'translate('+deltaX+'px,'+deltaY+'px)'}],
      {duration:Math.min(470,160+Math.hypot(deltaX,deltaY)*.65),easing:'ease-in-out',fill:'forwards'}).finished.then(()=>{
        car.x=x;car.y=y;car.gone=gone;busy=false;draw();
        if(cars.every(c=>c.gone))finish(true);else if(!gone)say('Bumper contact. The car stopped at the obstruction.');
      });
  }
  function draw(){
    grid(1);board.classList.add('lot');board.setAttribute('aria-busy',String(busy));
    board.style.cssText+=';display:block;overflow:hidden;position:relative;aspect-ratio:'+width+'/'+height+';min-height:0;padding:0;border:3px solid #92a0a7;background-size:'+100/width+'% '+100/height+'%;';
    cars.filter(c=>!c.gone).forEach(c=>{
      const [dx,dy]=vectors[c.angle/90];let from=null,swiped=false;
      const b=btn('',()=>{if(!swiped)drive(c,b,1);swiped=false});b.dataset.car=c.id;b.dataset.angle=c.angle;b.className='street-car';
      b.style.position='absolute';setRect(b,c.x,c.y,c.w,c.h);
      b.onpointerdown=e=>{from=[e.clientX,e.clientY];swiped=false;if(e.isTrusted)b.setPointerCapture(e.pointerId);};
      b.onpointercancel=()=>{from=null;};
      b.onpointerup=e=>{if(!from)return;const delta=(e.clientX-from[0])*dx+(e.clientY-from[1])*dy;from=null;
        if(Math.abs(delta)>10){swiped=true;drive(c,b,delta>0?1:-1);}};
      b.onkeydown=e=>{if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){
        const v=vectors[['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)],sign=dx*v[0]+dy*v[1];if(sign){e.preventDefault();drive(c,b,sign);}
      }};
      const sprite=studioIcon(c.id%2?'car':'van','',b);
      sprite.style.cssText='position:absolute;top:50%;left:50%;object-fit:fill;pointer-events:none;width:'+(dx?100*c.h/c.w:100)+'%;height:'+(dx?100*c.w/c.h:100)+'%;transform:translate(-50%,-50%) rotate('+c.angle+'deg)';
      studioCaption(arrows[c.angle/90],b).className='lane-arrow';b.setAttribute('aria-label','Car '+(c.id+1)+' · '+arrows[c.angle/90]);
    });
    obstacles.forEach(([x,y,w,h,key])=>{const im=studioIcon(key,key,board);im.className='lot-fixture';im.style.position='absolute';setRect(im,x,y,w,h);
      im.style.objectFit=key==='fence'?'fill':'contain';});
    say('Released '+cars.filter(c=>c.gone).length+' / '+cars.length+' · Swipe along a car to reverse.');
  }
  draw();
}
// Slide every tile once, merge each pair once, then spawn a 2 (90%) or 4 (10%) on an empty square.
function studioSlide(cells,dir){
  const next=cells.slice(),travel=[],merged=new Set();
  for(let k=0;k<4;k++){
    const line=[0,1,2,3].map(j=>dir<2?k*4+j:j*4+k);if(dir%2)line.reverse();
    const occupied=line.filter(i=>cells[i]);line.forEach(i=>{next[i]=0});let gap=0;
    for(let i=0;i<occupied.length;i++){
      const first=occupied[i],target=line[gap++];next[target]=cells[first];travel.push([first,target]);
      if(i+1<occupied.length&&cells[first]===cells[occupied[i+1]]){
        travel.push([occupied[++i],target]);next[target]*=2;merged.add(target);
      }
    }
  }
  return {next,travel,merged};
}
function studioNumbers(){
  const level=studioLevel();let goal=[64,256,2048][level-1];
  const starts=[[0,5],[7,14],[2,12]];const random=studioRandom(8861*level);
  let cells=Array(16).fill(0),moves=0,score=0,start=null,busy=false,history=null,undoLeft=true;
  starts[level-1].forEach(i=>{cells[i]=2});
  function move(dir){
    if(busy)return;
    const {next,travel,merged}=studioSlide(cells,dir);
    if(next.every((v,i)=>v===cells[i]))return;
    busy=true;playGameSound('move');history={cells:cells.slice(),moves,score};
    const gap=board.children[1].offsetLeft-board.children[0].offsetLeft;
    travel.forEach(([from,to])=>{if(from!==to)board.children[from].animate(
      [{transform:'translate(0,0)'},{transform:'translate('+((to%4-from%4)*gap)+'px,'+((Math.floor(to/4)-Math.floor(from/4))*gap)+'px)'}],
      {duration:115,easing:'ease-out',fill:'forwards'})});
    setTimeout(()=>{
      cells=next;moves++;
      const subtotal=[...merged].reduce((sum,i)=>sum+cells[i],0);
      const multiplier=[1,1,1.5,2][Math.min(3,merged.size)];
      const earned=Math.round(subtotal*multiplier);score+=earned;
      const empty=cells.map((n,i)=>n?-1:i).filter(i=>i>=0);
      const spot=empty[Math.floor(random()*empty.length)];cells[spot]=random()<.9?2:4;
      busy=false;draw();if(merged.size>1)studioFly(board,'×'+multiplier+' combo · +'+earned);studioPop(board.children[spot]);merged.forEach(i=>studioPop(board.children[i]));
      if(cells.some(n=>n>=goal)){
        finish(true);
        if(goal<2048){
          const dialog=document.querySelector('dialog'),continueBoard=btn('Keep this board · reach 2048',()=>{
            goal=2048;board.inert=actions.inert=false;dialog.close();continueBoard.remove();draw();
          },dialog);continueBoard.id='continue-board';
        }
      }
      else if([0,1,2,3].every(d=>studioSlide(cells,d).next.every((v,i)=>v===cells[i])))finish(false);
    },120);
  }
  function draw(){
    grid(4);board.classList.add('number-rack');studioScenery('rack',0);cells.forEach(v=>{
      const slot=document.createElement('img');slot.src=PUZZLE_ART[v];slot.alt=v?String(v):'Empty';
      slot.dataset.value=v;slot.style.cssText='display:block;width:100%;border-radius:9px';board.append(slot);
    });
    ['←','→','↑','↓'].forEach((label,d)=>btn(label,()=>move(d),actions));
    const card=studioCaption('SCORE　'+score);card.className='score-chip';card.style.backgroundImage='url('+PUZZLE_ART['score-card']+')';
    const undo=btn('Undo · '+(undoLeft?1:0),()=>{if(busy||!history||!undoLeft)return;
      cells=history.cells;moves=history.moves;score=history.score;undoLeft=false;draw();say('Last slide restored. Build '+goal);
    },actions);undo.disabled=!history||!undoLeft;say('Build '+goal+' · Score '+score+' · '+moves+' slides');
  }
  board.style.touchAction='none';
  board.onpointerdown=e=>{start=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId)};
  board.onpointercancel=()=>start=null;
  board.onpointerup=e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.max(Math.abs(dx),Math.abs(dy))>18)move(Math.abs(dx)>Math.abs(dy)?+(dx>0):2+(dy>0))};
  document.addEventListener('keydown',e=>{const d=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);if(d>=0&&!document.querySelector('dialog').open){e.preventDefault();move(d)}});
  draw();
}
function studioMotion(){return !matchMedia('(prefers-reduced-motion:reduce)').matches}
function studioPop(node){if(node&&studioMotion())node.animate([{transform:'scale(.78)'},{transform:'scale(1.13)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})}
function studioShake(node){if(studioMotion())node.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:220})}
function studioFly(parent,text){
  const label=document.createElement('b');label.textContent=text;label.className='coin-fly';parent.append(label);
  label.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-44px)'}],{duration:500}).finished.then(()=>label.remove());
}
function studioScenery(key,veil=.25){
  if(PUZZLE_ART[key])board.style.backgroundImage='linear-gradient(rgb(255 255 255 / '+veil+'),rgb(255 255 255 / '+veil+')),url('+PUZZLE_ART[key]+')';
  board.style.backgroundSize='cover'; board.style.backgroundPosition='center';
}

function studioTransfer(key,from,to){
  if(!studioMotion())return;
  const icon=new Image();icon.src=PUZZLE_ART[key];
  const x=from.left+from.width/2-16,y=from.top+from.height/2-16;
  const dx=to.left+to.width/2-16-x,dy=to.top+to.height/2-16-y;
  icon.style.cssText='position:fixed;z-index:9;width:32px;height:32px;object-fit:contain;pointer-events:none;left:'+x+'px;top:'+y+'px';
  document.body.append(icon);
  icon.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.7)',opacity:.2}],{duration:300,easing:'ease-out'}).finished.then(()=>icon.remove());
}

function studioParticles(key,rect){
  if(!studioMotion())return;
  for(let i=0;i<5;i++){
    const p=new Image();p.src=PUZZLE_ART[key];p.style.cssText='position:fixed;z-index:8;pointer-events:none;width:13px;height:13px;left:'+(rect.left+rect.width/2)+'px;top:'+(rect.top+rect.height/2)+'px';
    document.body.append(p);const angle=i*Math.PI*.4;
    p.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+Math.cos(angle)*30+'px,'+Math.sin(angle)*23+'px) rotate(80deg)',opacity:0}],{duration:330}).finished.then(()=>p.remove());
  }
}
