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
function studioGesture(button,index,drop) {
  let pointer=null;
  button.onpointerdown=e=>{pointer=e.pointerId;button.setPointerCapture(pointer)};
  button.onpointercancel=()=>{pointer=null};
  button.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('#board button');
    const end=Array.from(board.children).indexOf(target);
    if(end>=0&&end!==index){e.preventDefault();drop(index,end)}
  };
}
// Sugar Trip collects specific sweets. Jelly Smash removes the glaze underneath matched pieces.
function studioMatch(){
  const level=studioLevel(),size=level+4,isSugar=mode==='sweets';
  const palette=level===1&&isSugar?[0,1,2,3]:[0,1,2,3,4];
  const random=studioRandom((isSugar?1729:9137)*level);
  const recipes=[
    [[3,0,0,0],[0,4,0,0],[0,0,4,0],[3,0,0,3]],
    [[4,0,0,0,0],[0,3,0,3,0],[0,0,5,0,0],[0,3,0,0,3],[3,0,0,4,0],[0,0,4,0,3]],
    [[4,0,0,3,0],[0,3,4,0,0],[0,0,0,4,3],[4,3,0,0,0],[0,0,5,0,3],[0,3,0,4,0],[4,0,0,0,4],[0,4,4,0,0]]
  ][level-1];
  let order=0,demand=recipes[0].slice();
  const glaze=new Map();
  if(!isSugar)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x;
    if((x+y)%2===0&&!(level===1&&[0,4,20].includes(i))){
      glaze.set(i,1+Number(level>=2&&(x*y)%3===0)+Number(level===3&&(x+y)%4===0));
    }
  }
  let moves=(isSugar?[18,26,34]:[17,25,34])[level-1],selected=-1,busy=false,tiles=[],hints=3;
  const candyNames=isSugar?['first sweet','second sweet','third sweet','fourth sweet','fifth sweet']:['purple jelly','green jelly','blue jelly','orange jelly','star jelly'];
  function matches(){
    const hit=new Set();
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x;
      if(x>=2&&tiles[i]===tiles[i-1]&&tiles[i]===tiles[i-2]) [i,i-1,i-2].forEach(n=>hit.add(n));
      if(y>=2&&tiles[i]===tiles[i-size]&&tiles[i]===tiles[i-2*size]) [i,i-size,i-2*size].forEach(n=>hit.add(n));
    }
    return hit;
  }
  function exchange(a,b){[tiles[a],tiles[b]]=[tiles[b],tiles[a]]}
  function findSwap(){
    for(let i=0;i<tiles.length;i++)for(const j of [i%size<size-1?i+1:-1,i+size]){
      if(j<0||j>=tiles.length||tiles[i]===tiles[j])continue;
      exchange(i,j);const valid=matches().size>0;exchange(i,j);
      if(valid)return [i,j];
    }
    return null;
  }
  function fresh(){
    do{
      tiles=[];
      for(let i=0;i<size*size;i++) {
        const valid=palette.filter(n=>!(i%size>=2&&tiles[i-1]===n&&tiles[i-2]===n)
          &&!(i>=size*2&&tiles[i-size]===n&&tiles[i-2*size]===n));
        tiles.push(valid[Math.floor(random()*valid.length)]);
      }
    }while(!findSwap());
  }
  function settle(hit){
    const drops=[];
    for(let x=0;x<size;x++){
      let dest=size-1;
      for(let y=size-1;y>=0;y--)if(!hit.has(y*size+x)){
        drops[dest*size+x]=dest-y;tiles[dest--*size+x]=tiles[y*size+x];
      }
      const depth=dest+1;
      while(dest>=0){drops[dest*size+x]=depth;tiles[dest--*size+x]=Math.floor(random()*palette.length)}
    }
    return drops;
  }
  function cascade(chain){
    const hit=matches();
    if(!hit.size){
      busy=false;
      // A fresh ticket reaches the counter only after the previous swap and all its cascades settle.
      const served=isSugar&&demand.every(n=>n===0);
      if(served)order++;
      if(isSugar?order===recipes.length:glaze.size===0){draw();finish(true);return}
      if(served)demand=recipes[order].slice();
      if(!moves){draw();finish(false);return}
      if(!findSwap()){fresh();draw();say('Fresh mix · No swaps were available.');return}
      draw();if(served){studioPop(actions.firstChild);say('Order packed! Next order · '+moves+' swaps left')}
      return;
    }
    hit.forEach(i=>{
      if(isSugar)demand[tiles[i]]=Math.max(0,demand[tiles[i]]-1);
      else if(glaze.has(i)){
        const layers=glaze.get(i)-1;
        if(layers)glaze.set(i,layers);else glaze.delete(i);
      }
    });
    draw();hit.forEach(i=>board.children[i].classList.add('burst'));
    say((chain>1?'Cascade ×'+chain+' · ':'')+hit.size+' cleared');
    setTimeout(()=>{
      const drops=settle(hit);draw();
      if(studioMotion())drops.forEach((depth,i)=>{if(depth)board.children[i].firstChild.animate(
        [{transform:'translateY(-'+(depth*105)+'%)',opacity:.65},{transform:'translateY(0)',opacity:1}],
        {duration:205,easing:'cubic-bezier(.3,.1,.4,1)'})});
      setTimeout(()=>cascade(chain+1),220);
    },190);
  }
  function swap(a,b){
    if(busy)return;
    if(Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))!==1){selected=b;draw();return}
    exchange(a,b);selected=-1;
    if(!matches().size){exchange(a,b);draw();say('Swap neighbors to form a line of three.');return}
    moves--;busy=true;cascade(1);
  }
  function draw(){
    grid(size);board.setAttribute('aria-busy',String(busy));if(isSugar)studioScenery('backdrop',.22);
    board.style.gap=level===3?'3px':'5px';
    tiles.forEach((v,i)=>{
      const tile=studioTile(v,candyNames[v]+', cell '+(i+1)+(glaze.has(i)?', frosted':''),()=>{
        if(busy)return;
        if(selected<0){selected=i;draw()}else if(selected===i){selected=-1;draw()}else swap(selected,i);
      },i===selected);
      tile.dataset.piece=v;tile.style.aspectRatio='1';tile.style.minWidth='0';
      tile.firstChild.style.height='100%';
      if(glaze.has(i)){
        const depth=glaze.get(i);tile.dataset.frost=depth;tile.style.position='relative';
        tile.style.background=['','#b6e8ff','#99cff5','#99b0e4'][depth];
        tile.style.boxShadow='inset 0 0 0 '+(2+depth)+'px #4998c0';
        const layer=studioCaption(depth,tile);layer.setAttribute('aria-hidden','true');
        layer.style.cssText='position:absolute;bottom:1px;right:1px;min-width:14px;padding:1px 3px;border-radius:4px;background:#216588;color:white;font:bold 10px/1.1 system-ui';
      }
      studioGesture(tile,i,swap);
    });
    if(isSugar){studioCaption('Order '+Math.min(order+1,recipes.length)+' / '+recipes.length);demand.forEach((n,k)=>{if(n){studioIcon(k,candyNames[k]);studioCaption('×'+n)}})}
    else studioCaption('Ice layers left · '+[...glaze.values()].reduce((a,b)=>a+b,0));
    const hint=btn('Hint · '+hints,()=>{
      if(busy||!hints)return;
      const pair=findSwap();if(!pair)return;
      hints--;draw();pair.forEach(i=>{const t=board.children[i];t.style.outline='3px dashed #532a8e';t.style.outlineOffset='-3px';studioPop(t)});
      say('Swap the two outlined pieces.');
    },actions);hint.disabled=busy||!hints;
    say(moves+' swaps left');
  }
  fresh();draw();
}
// The top object of each stack can be lifted. The shelf automatically feeds each new order.
function studioTidy(){
  const level=studioLevel();
  const levels=[
    {stacks:[[0,1],[0,2],[1,2]],orders:[0,1,2],each:2,limit:3},
    {stacks:[[1,0,3],[2,0,1],[0,3,2],[1,2,3]],orders:[0,1,2,3],each:3,limit:4},
    {stacks:[[3,3,2,2],[1,2,3,1],[0,2,3,0],[1,0,0,1]],orders:[0,3,1,2],each:4,limit:5}
  ];
  const {stacks,orders,each,limit}=levels[level-1];let shelf=[],order=0,packed=0;
  function pack(){
    while(order<orders.length){
      const target=orders[order];
      shelf=shelf.filter(n=>{if(n!==target)return true;packed++;return false});
      if(packed!==each)return;
      order++;packed=0;
    }
  }
  function lift(i){
    const picked=stacks[i][0],from=board.children[i].getBoundingClientRect();
    shelf.push(stacks[i].shift());pack();draw();studioTransfer(picked,from,actions.getBoundingClientRect());
    if(order===orders.length)finish(true);else if(shelf.length>=limit)finish(false);
  }
  function draw(){
    grid(stacks.length);studioScenery('room'+level,.08);
    stacks.forEach((stack,i)=>{
      const button=studioTile(stack.length?stack[0]:null,'Lift from pile '+(i+1),()=>lift(i));
      button.disabled=!stack.length;button.dataset.top=stack[0]??'';
      if(stack.length){studioCaption(stack.length+' left',button).style.fontSize='11px';
        if(stack.length>1){const next=studioIcon(stack[1],'Next in pile',button);next.style.cssText='width:24px;height:24px;opacity:.7;margin:5px auto 0'}}
    });
    if(order<orders.length){studioCaption('Box '+(order+1)+'/'+orders.length);studioIcon(orders[order],'Requested item');studioCaption(packed+'/'+each)}
    const tray=document.createElement('div');tray.style.cssText='flex-basis:100%;text-align:center;min-height:28px';actions.append(tray);
    shelf.forEach(k=>studioIcon(k,'On spare shelf',tray));say('Spare shelf · '+shelf.length+' / '+limit+' slots');
  }draw();
}
// Supply is finite. Fulfil each customer's order before merging away a needed tier.
function studioGym(){
  const level=studioLevel();
  const stages=[
    {cells:[0,0,0,0],supply:[],orders:[2]},
    {cells:[1,0,0,-1,-1,-1],supply:[0,1,0,0,0],orders:[1,2,2]},
    {cells:[1,0,2,0,1,-1],supply:[0,1,0,2,1,0,1,0],orders:[2,1,2,2,1,2]}
  ];
  const {cells,supply,orders}=stages[level-1];
  let selected=-1,order=0;
  function refresh(){
    selected=-1;draw();
    if(order===orders.length){finish(true);return}
    const canMerge=cells.some((v,i)=>v>=0&&v<2&&cells.indexOf(v)!==i);
    if(!cells.includes(orders[order])&&!canMerge&&(!supply.length||!cells.includes(-1)))finish(false);
  }
  function merge(a,b){
    if(a===b||cells[a]<0||cells[a]!==cells[b]||cells[a]>=2){selected=b;draw();return}
    const from=board.children[a].getBoundingClientRect(),old=cells[a];
    cells[b]++;cells[a]=-1;refresh();studioTransfer(old,from,board.children[b].getBoundingClientRect());studioPop(board.children[b]);
  }
  function draw(){
    grid(level===1?2:3);
    cells.forEach((v,i)=>{
      const t=studioTile(v<0?null:v,v<0?'Empty mat':'Tier '+(v+1)+' equipment',()=>{
        if(selected<0){selected=i;draw()}else merge(selected,i);
      },selected===i);
      t.dataset.tier=v;t.disabled=v<0;studioGesture(t,i,merge);
      if(v>=0)studioCaption('Tier '+(v+1),t).style.fontSize='12px';
    });
    if(order>=orders.length)return;
    const requested=orders[order];
    const delivery=btn('Deliver tier '+(requested+1),()=>{cells[cells.indexOf(requested)]=-1;order++;refresh()},actions);
    delivery.disabled=!cells.includes(requested);
    if(supply.length){const add=btn('Unpack tier '+(supply[0]+1),()=>{cells[cells.indexOf(-1)]=supply.shift();refresh()},actions);add.disabled=!cells.includes(-1)}
    say('Order '+(order+1)+'/'+orders.length+' · '+supply.length+' in storage. Merge equal tiers or deliver the requested equipment.');
  }draw();
}
// Staff and stands constrain one another. Each collection is one business shift.
function studioIdle(){
  const level=studioLevel(), names=['Fruit pier','Market square','Island café'];
  let shifts=[8,10,13][level-1], staff=[1,1,2][level-1], stalls=[1,2,1][level-1], wallet=0, waiting=false;
  const goal=[15,33,45][level-1];
  function revenue(){return Math.min(staff*3,stalls*2)}
  function buy(kind){
    const cost=3+2*(kind==='staff'?staff:stalls);
    if(wallet<cost)return;
    wallet-=cost;if(kind==='staff')staff++;else stalls++;
    draw();studioPop(board.firstChild);
  }
  function collect(){
    if(waiting||!shifts)return;
    const take=revenue();wallet+=take;shifts--;
    if(wallet>=goal){draw();finish(true);return}
    if(!shifts){draw();finish(false);return}
    waiting=true;draw();studioFly(board,'+'+take+' coins');setTimeout(()=>{waiting=false;draw()},600);
  }
  function draw(){
    grid(1);board.classList.add('island-map');studioScenery('map'+level,.12);
    const stall=btn('',collect);stall.className='market-stall';stall.disabled=waiting||!shifts;
    const clerk=studioIcon(Math.min(2,staff-1),'Stall keeper',stall);
    clerk.style.cssText='width:100%;height:clamp(95px,17vh,145px);object-fit:contain';
    studioCaption(names[level-1],stall);const coin=studioCaption(waiting?'Serving…':'Collect '+revenue()+' coins',stall);coin.className='coin-label';
    const hire=btn('Hire clerk · '+(3+2*staff),()=>buy('staff'),actions);hire.disabled=wallet<3+2*staff;
    const build=btn('Add stand · '+(3+2*stalls),()=>buy('stall'),actions);build.disabled=wallet<3+2*stalls;
    studioCaption('Staff serves '+staff*3+' · Stands hold '+stalls*2,actions).className='studio-sub';
    say('Save '+goal+' coins · Wallet '+wallet+' · '+shifts+' shifts left');
  }draw();
}
// The 9×9 easy and medium boards were generated with the original Sudoku Core/Generator and Core/Sudoku.
function studioSudoku(){
  const level=studioLevel(), size=level===1?4:9, box=Math.sqrt(size);
  const levels=[
    ['1234341221434321','1034341021030321'],
    ['349712856265843917718596342957681423432975168681324579896157234174239685523468791','340012856265840917718596302057681423002975008601324079096150230004200685523460791'],
    ['269138457873452691451679382647293518198567243532841769715386924986724135324915876','200138400803402001451079380607200018190067043532001760700086024980724135304910076']
  ];
  const [answer,puzzle]=levels[level-1];const cells=Array.from(puzzle,Number);
  let selected=cells.indexOf(0),mistakes=0;
  function enter(n){
    if(selected<0)return;
    if(Number(answer[selected])!==n){
      mistakes++;draw();studioShake(board.children[selected]);say('Try another digit · '+(3-mistakes)+' mistakes left');
      if(mistakes===3)finish(false);return;
    }
    const placed=selected;cells[placed]=n;
    selected=cells.indexOf(0,placed+1);if(selected<0)selected=cells.indexOf(0);
    draw();studioPop(board.children[placed]);if(selected<0)finish(true);
  }
  function draw(){
    grid(size);board.classList.add('sudoku');studioScenery('board',.2);board.style.cssText+=';gap:2px;padding:6px;min-height:0';
    cells.forEach((v,i)=>{
      const x=i%size,y=Math.floor(i/size);
      const cell=btn(v||'·',()=>{selected=i;draw()},board,selected===i);
      cell.disabled=!!v;cell.dataset.value=v;cell.setAttribute('aria-label','Row '+(y+1)+', column '+(x+1)+', '+(v||'blank'));
      cell.style.cssText='min-height:0;aspect-ratio:1;padding:0;font-size:clamp(15px,4.4vw,27px);border-radius:3px;box-shadow:none;';
      if((x+1)%box===0&&x<size-1)cell.style.borderRight='2px solid #7383a1';
      if((y+1)%box===0&&y<size-1)cell.style.borderBottom='2px solid #7383a1';
      if((Math.floor(x/box)+Math.floor(y/box))%2===0)cell.classList.add('box-alt');
      if(!v){cell.style.color='#5e4eb7';cell.style.background='#fcf6ce'}
      if(!Number(puzzle[i])&&v)cell.style.color='#187760';
      if(selected===i)cell.style.outlineOffset='-3px';
    });
    for(let n=1;n<=size;n++){const k=btn(n,()=>enter(n),actions);k.style.cssText='min-width:29px;padding:6px 9px;background:#ede8ff'}
    say('Fill 1–'+size+' · '+cells.filter(v=>!v).length+' blanks · '+(3-mistakes)+' mistakes left');
  }
  draw();
}
function studioParking(){
  const level=studioLevel(), size=level+4;
  // Cars are supplied as [front x, front y, direction]. Reversing each list is a valid exit order.
  const maps=[
    [[3,2,'U'],[2,3,'U'],[2,1,'R'],[4,1,'R']],
    [[3,3,'L'],[1,1,'D'],[5,4,'U'],[1,4,'L'],[0,3,'U'],[1,2,'R'],[5,2,'U']],
    [[3,5,'D'],[2,0,'R'],[1,2,'R'],[2,1,'R'],[4,0,'R'],[4,1,'R'],[6,1,'D'],[5,2,'D'],[5,4,'D'],[1,6,'R'],[6,6,'R']]
  ];
  const vectors={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]}, arrows={U:'↑',D:'↓',L:'←',R:'→'};
  const cars=maps[level-1].map(([x,y,d],id)=>({x,y,d,id,gone:false}));
  let slips=0,busy=false;
  function drive(c,button){
    if(busy)return;
    const [dx,dy]=vectors[c.d];
    for(let x=c.x+dx,y=c.y+dy;x>=0&&y>=0&&x<size&&y<size;x+=dx,y+=dy){
      if(cars.some(o=>{
        const [ox,oy]=vectors[o.d];
        return o!==c&&!o.gone&&((o.x===x&&o.y===y)||(o.x-ox===x&&o.y-oy===y))
      })){slips++;studioShake(button);say('Lane blocked · '+(4-slips)+' bumper checks left');if(slips===4)finish(false);return}
    }
    busy=true;const distance=board.clientWidth;
    const animation=button.animate([{transform:'translate(0,0)'},{transform:'translate('+dx*distance+'px,'+dy*distance+'px)'}],{duration:240,easing:'ease-in',fill:'forwards'});
    animation.finished.then(()=>{c.gone=true;busy=false;draw();if(cars.every(o=>o.gone))finish(true)});
  }
  function draw(){
    grid(size);board.classList.add('lot');
    board.style.cssText+=';overflow:hidden;position:relative;grid-template-rows:repeat('+size+',1fr);aspect-ratio:1;min-height:0;align-content:stretch;padding:7px;gap:2px;background-size:'+100/size+'% '+100/size+'%;';
    cars.filter(c=>!c.gone).forEach(c=>{
      const [dx,dy]=vectors[c.d], x=Math.min(c.x,c.x-dx),y=Math.min(c.y,c.y-dy);
      const b=btn('',()=>drive(c,b));b.dataset.car=c.id;b.className='street-car';
      b.style.cssText='grid-column:'+(x+1)+' / span '+(1+Math.abs(dx))+';grid-row:'+(y+1)+' / span '+(1+Math.abs(dy))+';';
      const sprite=studioIcon(c.id%2?'car':'van','',b);
      sprite.style.cssText='position:absolute;top:50%;left:50%;width:'+(dx?'48%':'100%')+';height:'+(dx?'190%':'100%')+';transform:translate(-50%,-50%) rotate('+({U:0,R:90,D:180,L:270}[c.d])+'deg);object-fit:fill';
      const arrow=studioCaption(arrows[c.d],b);arrow.className='lane-arrow';
      b.setAttribute('aria-label','Drive '+arrows[c.d]+' from row '+(c.y+1)+', column '+(c.x+1));
    });
    say('Released '+cars.filter(c=>c.gone).length+' / '+cars.length+' · '+(4-slips)+' bumper checks left');
  }draw();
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
  const level=studioLevel(),goal=[8,16,32][level-1];
  const starts=[[0,5],[7,14],[2,12]];const random=studioRandom(8861*level);
  let cells=Array(16).fill(0),moves=0,score=0,start=null,busy=false,history=null,undoLeft=true;
  starts[level-1].forEach(i=>{cells[i]=2});
  function move(dir){
    if(busy)return;
    const {next,travel,merged}=studioSlide(cells,dir);
    if(next.every((v,i)=>v===cells[i]))return;
    busy=true;history={cells:cells.slice(),moves,score};
    const gap=board.children[1].offsetLeft-board.children[0].offsetLeft;
    travel.forEach(([from,to])=>{if(from!==to)board.children[from].animate(
      [{transform:'translate(0,0)'},{transform:'translate('+((to%4-from%4)*gap)+'px,'+((Math.floor(to/4)-Math.floor(from/4))*gap)+'px)'}],
      {duration:115,easing:'ease-out',fill:'forwards'})});
    setTimeout(()=>{
      cells=next;moves++;merged.forEach(i=>{score+=cells[i]});
      const empty=cells.map((n,i)=>n?-1:i).filter(i=>i>=0);
      const spot=empty[Math.floor(random()*empty.length)];cells[spot]=random()<.9?2:4;
      busy=false;draw();studioPop(board.children[spot]);merged.forEach(i=>studioPop(board.children[i]));
      if(cells.some(n=>n>=goal))finish(true);
      else if([0,1,2,3].every(d=>studioSlide(cells,d).next.every((v,i)=>v===cells[i])))finish(false);
    },120);
  }
  function draw(){
    grid(4);board.classList.add('number-rack');cells.forEach(v=>{
      const slot=document.createElement('img');slot.src=PUZZLE_ART[v];slot.alt=v?String(v):'Empty';
      slot.dataset.value=v;slot.style.cssText='display:block;width:100%;border-radius:9px';board.append(slot);
    });
    ['←','→','↑','↓'].forEach((label,d)=>btn(label,()=>move(d),actions));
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
