// The board is rebuilt after a move. All state belongs to the active challenge.
function studioTile(key, label, move, selected=false, parent=board) {
  const button=btn('',move,parent,selected);
  button.setAttribute('aria-label',label);
  if(key!==null){
    const image=new Image();
    image.src=PUZZLE_ART[key];
    image.alt='';
    image.draggable=false;
    button.append(image);
  }
  return button;
}
function studioMatch(){
  const width=5, templates=[
    [0,1,0,2,3, 2,0,1,3,1, 1,2,3,1,2, 3,1,2,0,3, 2,0,1,3,0],
    [2,0,3,1,2, 0,1,2,3,0, 1,2,1,0,2, 3,1,0,2,3, 0,3,2,1,0]
  ];
  let level=0,tiles=templates[0].slice(),selected=-1,busy=false,drag=-1;
  function matches(){
    const set=new Set();
    for(let i=0;i<tiles.length;i++)for(const step of [1,width]){
      if(step===1&&i%width>width-3)continue;
      if(tiles[i]===tiles[i+step]&&tiles[i]===tiles[i+2*step])
        [i,i+step,i+2*step].forEach(j=>set.add(j));
    }
    return set;
  }
  function swap(a,b){
    selected=-1;
    if(Math.abs(a%width-b%width)+Math.abs((a/width|0)-(b/width|0))!==1){draw();return}
    [tiles[a],tiles[b]]=[tiles[b],tiles[a]];
    const hit=matches();
    if(!hit.size){[tiles[a],tiles[b]]=[tiles[b],tiles[a]];draw();say('Only a swap that makes three will stick.');return}
    busy=true;draw();
    hit.forEach(i=>board.children[i].classList.add('burst'));
    say(hit.size+' cleared!');
    setTimeout(()=>{level++;if(level===templates.length){finish();return}tiles=templates[level].slice();busy=false;draw()},430);
  }
  function draw(){
    grid(width);say('Board '+(level+1)+' / 2 · Make a match.');
    tiles.forEach((v,i)=>{
      const tile=studioTile(v,'Piece '+(v+1)+', row '+(1+(i/width|0))+', column '+(1+i%width),()=>{
        if(busy)return;
        if(selected<0){selected=i;draw()}else swap(selected,i);
      },selected===i);
      tile.onpointerdown=e=>{drag=i;tile.setPointerCapture(e.pointerId)};
      tile.onpointerup=e=>{const other=document.elementFromPoint(e.clientX,e.clientY)?.closest('#board button');
        const j=Array.from(board.children).indexOf(other);
        if(!busy&&drag===i&&j>=0&&i!==j){e.preventDefault();swap(i,j)}drag=-1};
    });
  }draw();
}
function studioTidy(){
  const items=[0,3,2,1,3,0,1,2],orders=[0,1,2,3];
  let pending=[],order=0,packed=0;
  function pack(){
    const target=orders[order];
    pending=pending.filter(v=>{if(v!==target)return true;packed++;return false});
    if(packed===2){order++;packed=0;if(order<orders.length)pack()}
  }
  function draw(){
    grid(4);items.forEach((v,i)=>{
      const b=studioTile(v<0?null:v,v<0?'Empty':'Collect item '+(v+1),()=>{
        pending.push(v);items[i]=-1;pack();draw();
        if(order===orders.length)finish();else if(pending.length>=3)finish(false);
      });b.disabled=v<0;
    });
    if(order<orders.length){
      const label=document.createElement('strong');label.textContent='Box '+(order+1)+'/4 · '+packed+'/2';actions.append(label);
      const img=new Image();img.src=PUZZLE_ART[orders[order]];img.alt='Current order';img.width=48;actions.append(img);
    }
    say('Spare shelf · '+pending.length+' / 3');
  }draw();
}
function studioGym(){
  let pieces=[0,0,0,0],chosen=-1,drag=-1;
  function merge(i,j){
    if(i===j||pieces[i]<0||pieces[j]<0||pieces[i]!==pieces[j])return;
    pieces[i]=-1;pieces[j]++;chosen=-1;draw();
    if(pieces[j]===2)finish();else say('Upgrade complete. Build another matching piece.');
  }
  function draw(){
    grid(2);pieces.forEach((v,i)=>{
      const b=studioTile(v<0?null:v,'Equipment tier '+(v+1),()=>{if(chosen<0){chosen=i;draw()}else if(chosen!==i&&pieces[chosen]===v)merge(chosen,i);else{chosen=i;draw()}},chosen===i);
      b.disabled=v<0;
      b.onpointerdown=e=>{drag=i;b.setPointerCapture(e.pointerId)};
      b.onpointerup=e=>{const j=Array.from(board.children).indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('button'));if(j>=0&&drag!==j)merge(drag,j);drag=-1};
    });
  }draw();say('Tap or drag matching pieces together.');
}
function studioIdle(){
  let wallet=0,income=1,till=1;
  const shops=['Fruit cart','Juice stall','Island café'];
  grid(1);
  const stall=document.createElement('div');stall.className='stall';board.append(stall);
  const portrait=new Image();portrait.alt='Stall keeper';stall.append(portrait);
  const sign=document.createElement('strong');stall.append(sign);
  const collect=btn('',()=>{wallet+=till;till=0;paint()},actions);
  const upgrade=btn('',()=>{const cost=income===1?3:6;if(wallet<cost){say('Collect '+(cost-wallet)+' more coins to expand.');return}
    wallet-=cost;income++;paint();if(income===3)finish()},actions);
  function paint(){portrait.src=PUZZLE_ART[income-1];sign.textContent=shops[income-1];collect.textContent='Collect · '+till+' 🪙';upgrade.textContent=income===1?'Build juice stall · 3 🪙':'Open café · 6 🪙';say('Wallet '+wallet+' · Income '+income+' / second')}
  paint();setInterval(()=>{if(!document.hidden&&income<3){till+=income;paint()}},1000);
}
function studioSudoku(){
  const answer=[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1];
  const gaps=[[1,7,10,12],[0,3,5,8,11,14]];
  let stage=0,cells,selected;
  function reset(){cells=answer.map((v,i)=>gaps[stage].includes(i)?0:v);selected=cells.indexOf(0);draw()}
  function draw(){
    grid(4);board.classList.add('sudoku');
    cells.forEach((v,i)=>{let b=btn(v||'·',()=>{selected=i;draw()},board,selected===i);b.disabled=!!v;b.classList.toggle('box-alt',((i%4>>1)+(i>>3))%2===0);b.setAttribute('aria-label','Row '+(1+(i>>2))+', column '+(1+i%4)+', '+(v||'blank'))});
    [1,2,3,4].forEach(n=>btn(n,()=>{if(answer[selected]!==n){say('That number repeats in this row, column or box.');return}
      cells[selected]=n;selected=cells.indexOf(0);
      if(selected<0){if(stage===1){draw();finish();return}stage++;reset()}else draw();
    },actions));say('Grid '+(stage+1)+' / 2 · '+cells.filter(n=>!n).length+' blanks');
  }reset();
}
function studioParking(){
  let freed=0;
  const cars=[
    {x:0,y:2,w:2,h:1,d:'→',color:'#ef604a'},
    {x:2,y:1,w:1,h:2,d:'↓',color:'#439bd3'},
    {x:2,y:3,w:2,h:1,d:'→',color:'#eaaa33'},
    {x:4,y:2,w:1,h:2,d:'↑',color:'#57aa89'}
  ];
  function occupied(x,y){return cars.find(c=>!c.gone&&x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h)}
  function leave(c){
    const [dx,dy]=c.d==='→'?[1,0]:[0,c.d==='↑'?-1:1];
    let x=c.x+(dx?c.w:0),y=c.y+(dy>0?c.h:dy);
    while(x>=0&&y>=0&&x<5&&y<5){if(occupied(x,y)){say('Another car is blocking that lane.');return}x+=dx;y+=dy}
    c.gone=true;freed++;draw();if(freed===cars.length)finish();
  }
  function draw(){
    grid(5);board.classList.add('lot');board.style.gridTemplateRows='repeat(5,1fr)';
    cars.filter(c=>!c.gone).forEach(c=>{let b=btn(c.d,()=>leave(c));b.className='car';b.style.cssText='grid-column:'+(c.x+1)+' / span '+c.w+';grid-row:'+(c.y+1)+' / span '+c.h+';--paint:'+c.color;b.setAttribute('aria-label','Drive '+c.d+' from row '+(c.y+1));});
    say('Cars out · '+freed+' / '+cars.length);
  }draw();
}
function studioNumbers(){
  let cells=[2,2,4,8,...Array(12).fill(0)],turn=0,start=null;
  function slide(dir){
    const next=cells.slice();
    for(let k=0;k<4;k++){
      const line=[0,1,2,3].map(j=>dir<2?k*4+j:j*4+k);
      if(dir%2)line.reverse();
      const values=line.map(i=>cells[i]).filter(Boolean),merged=[];
      for(let i=0;i<values.length;i++){
        let n=values[i];if(n===values[i+1]){n*=2;i++}merged.push(n);
      }
      line.forEach((id,i)=>next[id]=merged[i]||0);
    }
    return next;
  }
  function move(dir){
    const next=slide(dir);if(next.every((v,i)=>v===cells[i]))return;
    cells=next;
    const empty=cells.map((v,i)=>v?-1:i).filter(i=>i>=0);
    if(empty.length)cells[empty[turn++%empty.length]]=2;
    draw();if(cells.includes(16))finish();
    else if([0,1,2,3].every(d=>slide(d).every((v,i)=>v===cells[i])))finish(false);
  }
  function draw(){
    grid(4);cells.forEach(v=>{let slot=document.createElement('img');slot.src=PUZZLE_ART[v];slot.alt=v?String(v):'Empty';slot.style.cssText='display:block;width:100%;border-radius:9px';board.append(slot)});
    ['←','→','↑','↓'].forEach((label,d)=>btn(label,()=>move(d),actions));say('Target · 16');
  }
  board.style.touchAction='none';
  board.onpointerdown=e=>{start=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId)};
  board.onpointercancel=()=>start=null;
  board.onpointerup=e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.max(Math.abs(dx),Math.abs(dy))>18)move(Math.abs(dx)>Math.abs(dy)?+(dx>0):2+(dy>0))};
  window.addEventListener('keydown',e=>{const d=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);if(d>=0&&!document.querySelector('dialog').open){e.preventDefault();move(d)}});draw();
}
