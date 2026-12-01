const board=document.querySelector('#board'), actions=document.querySelector('#actions'), statusLine=document.querySelector('#status');
function say(message){statusLine.textContent=message}
function grid(columns){board.replaceChildren();board.style.gridTemplateColumns='repeat('+columns+',minmax(0,1fr))';actions.replaceChildren()}
function btn(label,fn,parent=board,active=false){const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(active)b.className='on';parent.append(b);return b}
function finish(win=true){const d=document.querySelector('dialog');if(d.open)return;document.querySelector('#result').textContent=win?'Challenge complete!':'Try another run';document.querySelector('#ending').textContent=win?'Play the full game in ZYMIX.':'Restart to try this challenge again.';d.showModal()}
// Shared presentation for the self-contained puzzle boards.
function puzzleTheme(css) {
    const style = document.createElement('style');
    style.textContent = `
        #board { isolation:isolate; position:relative; overflow:hidden; }
        #board button { -webkit-tap-highlight-color:transparent; }
        #board img, #actions img { pointer-events:none; user-select:none; object-fit:contain; }
        #board button:focus-visible { outline:3px solid #1978ff; outline-offset:-3px; }
        @media (prefers-reduced-motion:no-preference) {
            #status { animation:notice-in .22s ease-out; }
            @keyframes notice-in { from { opacity:.5; transform:translateY(3px) } }
        }
    ` + css;
    document.head.append(style);
}
function artImage(key, alt='') {
    const image = document.createElement('img');
    image.src = PUZZLE_ART[key];
    image.alt = alt;
    image.draggable = false;
    return image;
}
function puzzlePulse(el, frames) {
    if (!window.matchMedia('(prefers-reduced-motion:reduce)').matches)
        el.animate(frames, {duration:280, easing:'ease-out'});
}
function blocks() {
    const wooden = mode !== 'blitz' && !document.title.includes('Falling Block');
    const falling = document.title.includes('Falling Block');
    const tileKey = falling ? 'fall' : '0';
    const variants = wooden ? [[0,1],[0,5,6]] : falling ? [[0,5],[0,1,6]] : [[0,1,5],[0,1,2]];
    let stage = 0, filled, shape, preview = [];
    puzzleTheme(`#board{background:${wooden?'#694735':'#293a6e'};gap:4px;padding:12px}
        #board button {aspect-ratio:1;border-radius:6px;min-width:0;padding:0;background:#ffffff20;box-shadow:inset 0 2px 3px #14233c33}
        #board .occupied,#actions .mini{background-color:#f5b24c;background-image:url("${PUZZLE_ART[tileKey]}");background-size:100% 100%;background-blend-mode:${falling?'multiply':'normal'};box-shadow:inset 0 0 0 1px #ffffff65}
        #board .preview{outline:3px solid #f9cd5f;outline-offset:-3px;background-color:#fff8}
        #actions .piece {display:grid;grid-template-columns:repeat(3,18px);grid-auto-rows:18px;gap:2px;background:#f6ecd5;padding:10px 13px;touch-action:none;cursor:grab}
        #actions .mini{border-radius:3px}
    `);
    function setStage() {
        shape = variants[stage];
        const anchor = [11,6][stage], target = shape.map(n=>n+anchor);
        filled = Array.from({length:25},(_,i)=>{
            const fullRow = Math.floor(i/5) === Math.floor(anchor/5);
            return !target.includes(i) && (fullRow || [0,4,20,23].includes(i));
        });
        draw();
    }
    function fits(anchor) {
        return shape.every(n => anchor%5+n%5<5 && anchor+n<25 && !filled[anchor+n]);
    }
    function place(anchor) {
        if (!fits(anchor)) { say('The piece needs empty squares.'); return; }
        const previous=filled.slice();
        shape.forEach(n=>filled[anchor+n]=true);
        const lines = new Set();
        for(let i=0;i<5;i++) {
            for (const line of [Array.from({length:5},(_,j)=>i*5+j),Array.from({length:5},(_,j)=>j*5+i)])
                if(line.every(id=>filled[id])) line.forEach(id=>lines.add(id));
        }
        if (!lines.size) {
            filled=previous;
            say('That fits. Find a spot that completes a line.');
            return;
        }
        lines.forEach(i=>{const cell=board.children[i];cell.classList.add('occupied');puzzlePulse(cell,[{opacity:1,transform:'scale(1)'},{opacity:.1,transform:'scale(.4)'}]);});
        board.inert=actions.inert=true;
        say('Line clear!');
        setTimeout(()=>{board.inert=actions.inert=false;if(++stage===variants.length)finish();else setStage()},300);
    }
    function draw() {
        grid(5);
        filled.forEach((value,i)=>{
            const b=btn('',()=>place(i));b.setAttribute('aria-label','Row '+(Math.floor(i/5)+1)+', column '+(i%5+1));
            b.dataset.cell=i;
            if(value){b.className='occupied';if(mode==='blitz')b.style.backgroundImage='url('+PUZZLE_ART[(i+stage)%3]+')'}
        });
        const piece=btn('',()=>say('Tap an empty square for the piece’s upper-left corner.'),actions);
        piece.className='piece';piece.setAttribute('aria-label','Drag the next piece');
        shape.forEach(n=>{const part=document.createElement('span');part.className='mini';part.style.gridArea=(1+Math.floor(n/5))+'/'+(1+n%5);piece.append(part)});
        const clearPreview=()=>{preview.forEach(i=>board.children[i]?.classList.remove('preview'));preview=[]};
        const under=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
        piece.onpointerdown=e=>{piece.setPointerCapture(e.pointerId);e.preventDefault()};
        piece.onpointermove=e=>{
            if(!piece.hasPointerCapture(e.pointerId))return;
            clearPreview();const cell=under(e);if(!cell)return;const i=Number(cell.dataset.cell);
            if(fits(i)) { preview=shape.map(n=>n+i);preview.forEach(k=>board.children[k].classList.add('preview')); }
        };
        piece.onpointerup=e=>{clearPreview();const cell=under(e);if(cell)place(Number(cell.dataset.cell))};
        piece.onpointercancel=clearPreview;
        say('Line '+(stage+1)+' of 2 · Drag the piece or tap its upper-left square.');
    }
    setStage();
}
function water() {
    const colors=['#ef805b','#8460d5','#22afa0'];
    const names=['coral','violet','jade'];
    let tubes=[[0,1,0],[1,2,1],[2,0,2],[],[]], selected=-1, steps=0, history=[];
    puzzleTheme(`#board{min-height:270px;background:radial-gradient(ellipse at top,#cdeaff,#8cafcf);align-items:end;gap:8px;padding:28px 12px 38px}
        #board button {background:linear-gradient(90deg,#ffffff85,#deefff44 22%,#fff7 50%,#75a0bf66);border:3px solid #edf9ff;border-top:7px double #e8f8ff;border-radius:7px 7px 26px 26px;height:clamp(96px,25vw,142px);padding:0;display:flex;flex-direction:column-reverse;overflow:hidden;box-shadow:0 6px 0 #4d7b9836}
        #board .on {transform:translateY(-12px);outline:3px solid #486e94;outline-offset:3px}
        #board button span {display:block;height:29%;width:100%;box-shadow:inset 6px 0 #fff2,inset -5px 0 #0001}
        #board button span:last-child {border-top:3px solid #fff5;border-radius:50% 50% 0 0 / 8% 8% 0 0}
    `);
    function select(i) {
        const target=tubes[i];
        if(selected===i){selected=-1;draw();return}
        if(selected<0){if(target.length){selected=i;draw()}return}
        const source=tubes[selected],color=source.at(-1);
        if(target.length===3 || (target.length && target.at(-1)!==color)){
            say('Choose an empty bottle or match the top color.');return;
        }
        history.push(tubes.map(t=>t.slice()));
        while(source.length && source.at(-1)===color && target.length<3)target.push(source.pop());
        steps++;selected=-1;draw();puzzlePulse(board.children[i],[{transform:'rotate(3deg)'},{transform:'rotate(0)'}]);
        if(tubes.every(t=>!t.length || t.length===3&&t.every(v=>v===t[0])))finish();
    }
    function draw(){
        grid(5);
        tubes.forEach((t,i)=>{const b=btn('',()=>select(i),board,selected===i);b.setAttribute('aria-label','Bottle '+(i+1)+': '+(t.map(v=>names[v]).join(', ')||'empty'));t.forEach(v=>{const layer=document.createElement('span');layer.style.backgroundColor=colors[v];b.append(layer)})});
        btn('Undo pour',()=>{if(!history.length)return;tubes=history.pop();selected=-1;steps--;draw()},actions).disabled=!history.length;
        say(selected<0?'Pours · '+steps:'Choose the receiving bottle.');
    }
    draw();
}
function screws() {
    // Every plate has two fixing points. The front rail physically covers the inner pair.
    const plates=[
        {name:'Copper',x:12,y:23,w:32,h:59,color:'#d68151',axis:'vertical',pins:[true,true]},
        {name:'Blue',x:57,y:23,w:32,h:59,color:'#648fce',axis:'vertical',pins:[true,true]},
        {name:'Mint',x:12,y:20,w:77,h:25,color:'#57b89d',axis:'horizontal',pins:[true,true]}
    ];
    puzzleTheme(`#board{display:block!important;aspect-ratio:1.3;min-height:185px;background:radial-gradient(#6d819a 1px,transparent 2px),#33475d;background-size:18px 18px}
        .plate{position:absolute;border-radius:17px;box-shadow:inset 0 3px #fff6,inset 0 -5px #0002,0 6px 7px #17263488;display:flex;align-items:center;justify-content:space-between;padding:9px 6px}
        .plate.vertical{flex-direction:column}.plate.horizontal{padding:5px 8%}
        .plate button{border-radius:100%;border:3px solid #b9c2c6;box-shadow:inset 1px 3px #fff8,0 3px #414a55;background:linear-gradient(135deg,#f8fafc,#95a2ae);width:34px;height:34px;line-height:1;font-size:22px;padding:0}
        .plate i{width:24px;height:24px;border-radius:50%;background:#313e4f;box-shadow:inset 1px 3px 3px #132537}
    `);
    function draw(){
        grid(1);
        plates.forEach((p,i)=>{
            if(!p.pins.some(Boolean))return;
            const plate=document.createElement('div');plate.className='plate '+p.axis;
            Object.assign(plate.style,{left:p.x+'%',top:p.y+'%',width:p.w+'%',height:p.h+'%',backgroundColor:p.color});
            board.append(plate);
            p.pins.forEach((present,j)=>{
                if(!present){plate.append(document.createElement('i'));return}
                const covered=i<2 && j===0 && plates[2].pins.some(Boolean);
                const b=btn('✚',()=>{
                    p.pins[j]=false;
                    if(!p.pins.some(Boolean)){
                        board.inert=true;
                        puzzlePulse(plate,[{transform:'rotate(0)',opacity:1},{transform:'translateY(55%) rotate(13deg)',opacity:0}]);
                        setTimeout(()=>{board.inert=false;draw();if(!plates.some(x=>x.pins.some(Boolean)))finish()},270);
                    } else draw();
                },plate);
                b.disabled=covered;b.setAttribute('aria-label',p.name+' screw '+(j+1));
            });
        });
        say(plates.filter(p=>!p.pins.some(Boolean)).length+' / 3 plates released');
    }
    draw();
}
function yarn() {
    // The paired wings share colors. Each patch fills with diagonal rows of stitches.
    const design=['11...11','102.201','.12021.','..222..','.12021.','.11.11.'];
    const colors=['#d981b9','#e6a044','#688ecc'], marks=['●','◆','✦'];
    const cells=design.join('').split(''), painted=new Set();
    let selected=0;
    puzzleTheme(`#board{gap:2px;background:repeating-linear-gradient(0deg,#e9dbc2 0 2px,#f6ebd6 3px 5px);border:8px solid #c29665;padding:14px 9px;min-height:0}
        #board button,#board .gap{aspect-ratio:1;padding:0;color:#524756;border-radius:3px;box-shadow:none}
        #board .stitched{color:transparent!important;background-image:repeating-linear-gradient(45deg,transparent 0 4px,#ffffff80 5px 6px,transparent 7px 9px);box-shadow:inset 1px 1px #fff7,inset -1px -2px #0002}
        #actions button{display:flex;align-items:center;gap:6px;padding:6px 13px}
        #actions img{width:30px;height:31px}
    `);
    function stitch(i){
        if(painted.has(i))return;
        if(Number(cells[i])!==selected){say('Match the symbol on the spool to the patch.');return}
        const queue=[i];painted.add(i);
        // A continuous colored patch fills in one gesture.
        for(let p=0;p<queue.length;p++) {
            const k=queue[p];for(const d of [-7,7,-1,1]){
                const j=k+d;if(Math.abs(d)===1&&Math.floor(j/7)!==Math.floor(k/7))continue;
                if(cells[j]===cells[i]&&!painted.has(j)){painted.add(j);queue.push(j)}
            }
        }
        draw();queue.forEach(k=>puzzlePulse(board.children[k],[{transform:'scale(.55)'},{transform:'scale(1)'}]));
        if(!cells.some((s,k)=>s!=='.'&&!painted.has(k)))finish();
    }
    function draw(){
        grid(7);
        cells.forEach((s,i)=>{
            if(s==='.'){const gap=document.createElement('span');gap.className='gap';board.append(gap);return}
            const k=Number(s),b=btn(marks[k],()=>stitch(i));b.setAttribute('aria-label','Patch '+marks[k]);
            b.style.backgroundColor=painted.has(i)?colors[k]:colors[k]+'50';
            if(painted.has(i)){b.className='stitched';b.setAttribute('aria-label','Stitched patch');}
        });
        marks.forEach((mark,i)=>{const b=btn(mark,()=>{selected=i;draw()},actions,i===selected);b.prepend(artImage(i));b.setAttribute('aria-label','Spool '+mark)});
        say('Butterfly pattern · '+painted.size+' / '+cells.filter(s=>s!=='.').length+' stitches');
    }
    draw();
}
function tray() {
    const pets=mode==='pets';
    const names=pets?['cat','trophy','car','rabbit']:['lettuce','brush','shears','milk'];
    const types=[0,1,2,3,1,2,3,0,2,3,0,1];
    const positions=[[10,12],[35,12],[60,12],[10,38],[35,38],[60,38],[10,64],[35,64],[60,64],[22,22],[48,22],[35,51]];
    const tiles=types.map((kind,i)=>({kind,x:positions[i][0],y:positions[i][1],top:i>=9,gone:false}));
    let held=[];
    puzzleTheme(`#board{display:block!important;min-height:0;aspect-ratio:1.4;background:${pets?'radial-gradient(ellipse at center,#fff0d9,#edb99b)':'radial-gradient(ellipse at center,#e2e9a8,#9cc374)'}}
        #board button{position:absolute;display:grid;place-items:center;width:23%;height:25%;padding:3px;border:0;border-radius:${pets?'46%':'12%'};background:${pets?'#fff5e7':'#faffd2'};box-shadow:0 4px 0 ${pets?'#d3a17d':'#6c833c'},0 6px 7px #344d3440}
        ${pets?'':'#board button{background-image:url('+PUZZLE_ART[4]+');background-size:100% 100%}'}
        #board button:disabled{filter:brightness(.72);opacity:1}
        #board img,#actions img{width:84%;height:84%}
        #actions{border:3px solid ${pets?'#d0a183':'#a19e6e'};border-radius:16px;background:#eee6cf;gap:3px;padding:5px;display:grid;grid-template-columns:repeat(5,1fr)}
        #actions span{display:grid;place-items:center;aspect-ratio:1.2;background:#fff9;border-radius:8px}
    `);
    function covered(tile){return !tile.top&&tiles.some(t=>t.top&&!t.gone&&Math.abs(t.x-tile.x)<22&&Math.abs(t.y-tile.y)<24)}
    function take(tile){
        if(covered(tile))return;
        tile.gone=true;held.push(tile.kind);held.sort((a,b)=>a-b);
        const triple=held.filter(n=>n===tile.kind).length===3;
        if(triple)held=held.filter(n=>n!==tile.kind);
        draw();if(triple)say('Three '+names[tile.kind]+' tiles cleared!');
        if(held.length>=5)finish(false);else if(tiles.every(t=>t.gone))finish();
    }
    function draw(){
        grid(1);tiles.forEach((t,i)=>{if(t.gone)return;const b=btn('',()=>take(t));b.dataset.tile=i;b.dataset.kind=t.kind;
            b.style.left=t.x+'%';b.style.top=t.y+'%';b.style.zIndex=t.top?'2':'1';b.append(artImage(t.kind));b.disabled=covered(t);
            b.setAttribute('aria-label',names[t.kind]+(b.disabled?' · covered':''));});
        for(let i=0;i<5;i++){const slot=document.createElement('span');if(i<held.length)slot.append(artImage(held[i],names[held[i]]));actions.append(slot)}
        say('Tray '+held.length+' / 5 · '+tiles.filter(t=>!t.gone).length+' tiles left');
    }
    draw();
}
function fish() {
    const width=4,height=3,dirs=[[0,-1],[1,0],[0,1],[-1,0]],arrows=['↑','→','↓','←'];
    const swimmers=[{x:0,y:1,d:1},{x:2,y:1,d:1},{x:3,y:0,d:3}];
    const reefs=new Set([0,10,7]);
    let selected=0;
    puzzleTheme(`#board{gap:4px;background:linear-gradient(#b4e4db,#59b7bd);padding:12px}
        #board button{aspect-ratio:1.12;position:relative;display:grid;place-items:center;padding:0;border-radius:45%;color:#175d6a;background:#e8fffd50;box-shadow:none}
        #board button:disabled{opacity:1}
        #board .reef{background:radial-gradient(at 35% 25%,#d6b785,#8b726d 80%);border:5px solid #a4dbd2;color:#68570e}
        #board img{width:70%;height:65%}#board small{position:absolute;right:5px;bottom:3px;background:#fff;border-radius:100%;width:20px;color:#135568}
    `);
    function release(){
        const f=swimmers[selected];let x=f.x+dirs[f.d][0],y=f.y+dirs[f.d][1];
        while(x>=0&&y>=0&&x<width&&y<height){
            if(reefs.has(y*width+x)||swimmers.some(s=>!s.gone&&s.x===x&&s.y===y)){
                say('The channel is blocked. Turn the fish or free a neighbor.');return;
            }
            x+=dirs[f.d][0];y+=dirs[f.d][1];
        }
        f.gone=true;selected=swimmers.findIndex(s=>!s.gone);draw();if(selected<0)finish();
    }
    function draw(){
        grid(width);
        for(let i=0;i<width*height;i++){
            const j=swimmers.findIndex(f=>!f.gone&&f.x===i%width&&f.y===Math.floor(i/width));
            const b=btn('',()=>{selected=j;draw()},board,j>=0&&j===selected);
            if(j>=0){const img=artImage(0);img.style.transform='rotate('+(swimmers[j].d*90-30)+'deg)';b.append(img);const arrow=document.createElement('small');arrow.textContent=arrows[swimmers[j].d];b.append(arrow);b.setAttribute('aria-label','Fish facing '+arrows[swimmers[j].d])}
            else {b.disabled=true;if(reefs.has(i)){b.className='reef';b.textContent='⌁'}else b.textContent='∿'}
        }
        if(selected>=0){btn('Turn ↻',()=>{swimmers[selected].d=(swimmers[selected].d+1)%4;draw()},actions);btn('Release fish',release,actions)}
        say(swimmers.filter(s=>s.gone).length+' / 3 fish rescued');
    }
    draw();
}
function escapeGrid() {
    const mice=mode==='mice', size=5;
    // Capybaras occupy their head cell and the cell immediately behind.
    const animals=(mice?[
        [0,1,1,0],[2,1,0,1],[2,3,1,0],[3,0,0,1]
    ]:[
        [1,1,1,0],[3,1,0,1],[3,3,1,0],[1,3,0,-1]
    ]).map(([x,y,dx,dy])=>({x,y,dx,dy,gone:false}));
    const holes=new Set([9,22,19,23]);
    const idx=(x,y)=>y*size+x;
    const inside=(x,y)=>x>=0&&y>=0&&x<size&&y<size;
    function occupies(a,x,y){return !a.gone&&((a.x===x&&a.y===y)||(!mice&&a.x-a.dx===x&&a.y-a.dy===y))}
    const arrows=a=>a.dx===1?'→':a.dx===-1?'←':a.dy===1?'↓':'↑';
    puzzleTheme(`#board{background:${mice?'radial-gradient(ellipse at top,#eed69d,#c5a375)':'radial-gradient(ellipse at top,#aeebdd,#52bcbf)'};gap:2px;padding:10px}
        #board button{padding:0;aspect-ratio:1;border-radius:35%;background:#fff2;box-shadow:none;position:relative;display:grid;place-items:center}
        #board button:disabled{opacity:1}
        #board img{width:82%;height:85%}
        #board .animal{background:#ffffff75}
        #board .body{background:#a4e2d2}
        #board small{background:#fff;color:#28394b;position:absolute;right:0;bottom:0;border-radius:9px;min-width:18px;line-height:18px}
    `);
    function move(a){
        let x=a.x,y=a.y,foundHole=null;
        while(true){
            x+=a.dx;y+=a.dy;
            if(!inside(x,y))break;
            if(animals.some(other=>other!==a&&occupies(other,x,y))){
                say(mice?'A mouse blocks this tunnel.':'Another swimmer is in the way.');
                puzzlePulse(board.children[idx(a.x,a.y)],[{transform:'translateX(0)'},{transform:'translateX(5px)'},{transform:'translateX(-3px)'},{transform:'translateX(0)'}]);return;
            }
            if(mice&&holes.has(idx(x,y))){foundHole=idx(x,y);break}
        }
        if(mice&&foundHole===null){finish(false);return}
        a.gone=true;if(mice)holes.delete(foundHole);
        const cell=board.children[idx(a.x,a.y)];
        puzzlePulse(cell,[{transform:'translate(0,0)',opacity:1},{transform:'translate('+a.dx*75+'%,'+a.dy*75+'%)',opacity:0}]);
        board.inert=true;
        setTimeout(()=>{board.inert=false;draw();if(animals.every(an=>an.gone))finish()},240);
    }
    function draw(){
        grid(size);
        for(let i=0;i<size*size;i++){
            const x=i%size,y=Math.floor(i/size),a=animals.find(a=>occupies(a,x,y)),head=a&&a.x===x&&a.y===y;
            const b=btn('',()=>move(a));b.disabled=!a;
            if(a){b.setAttribute('aria-label',(mice?'Mouse ':'Swimmer ')+arrows(a));if(head){b.className='animal';const img=artImage(0);const deg=a.dx?90*a.dx:a.dy>0?180:0;img.style.transform='rotate('+deg+'deg)';b.append(img);const ar=document.createElement('small');ar.textContent=arrows(a);b.append(ar)}else{b.className='body';b.textContent='≈'}}
            else if(mice&&holes.has(i))b.append(artImage(1,'Hole'));
            else if(!mice&&[0,20].includes(i))b.append(artImage(i===0?1:2,'Lily pad'));
        }
        say(animals.filter(a=>a.gone).length+' / '+animals.length+(mice?' mice home':' swimmers free'));
    }
    draw();
}
