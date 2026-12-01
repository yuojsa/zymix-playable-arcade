const board=document.querySelector('#board'), actions=document.querySelector('#actions'), statusLine=document.querySelector('#status');
function say(message){statusLine.textContent=message}
function grid(columns){board.replaceChildren();board.style.gridTemplateColumns='repeat('+columns+',minmax(0,1fr))';actions.replaceChildren()}
function btn(label,fn,parent=board,active=false){const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(active)b.className='on';parent.append(b);return b}
// Shared presentation for the self-contained puzzle boards.
function puzzleTheme(css) {
    const style = document.createElement('style');
    style.textContent = `
        #board { isolation:isolate; position:relative; overflow:hidden; }
        #board button { -webkit-tap-highlight-color:transparent; }
        @media (prefers-reduced-motion:no-preference){ #board { animation:pond-arrive .36s ease-out both } @keyframes pond-arrive{from{opacity:.55;transform:translateY(6px)}to{opacity:1;transform:none}} }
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
    const variant = mode === 'blitz' ? 'blitz' : document.title.includes('Falling Block') ? 'fall' : 'wood';
    const side = 4 + campaignLevel, target = campaignLevel + 1;
    const shapes = {
        pair:[[0,0],[1,0]], bar:[[0,0],[1,0],[2,0]], pillar:[[0,0],[0,1]],
        foot:[[0,0],[0,1],[1,1]], elbow:[[0,0],[1,0],[1,1]], square:[[0,0],[1,0],[0,1],[1,1]],
        tee:[[0,0],[1,0],[2,0],[1,1]], dot:[[0,0]]
    };
    const decks = {
        wood:[['pair','foot','dot'],['elbow','pair','bar'],['square','foot','tee','bar']],
        fall:[['pillar','elbow','pair'],['foot','square','pair'],['tee','pillar','square','pair']],
        blitz:[['foot','pair','pillar'],['bar','tee','pair'],['elbow','square','tee','bar']]
    };
    const opening = decks[variant][campaignLevel-1];
    const deck = [...opening,'dot','pair','elbow','pillar','bar','square','tee'];
    let filled=Array(side*side).fill(0), next=0, hand=[], selected=0, cleared=0, score=0;
    const history=[], tileKey=variant==='fall'?'fall':'0';
    // Start with incomplete rows. Subsequent placements persist even when no line clears.
    for(let row=0;row<target;row++){
        const piece=shapes[opening[row]], y=row*2, x=1+(row%2);
        for(let col=0;col<side;col++)filled[y*side+col]=1+(col+row)%3;
        piece.forEach(([dx,dy])=>{if(y+dy<side)filled[(y+dy)*side+x+dx]=0});
    }
    puzzleTheme(`#board{background:${variant==='wood'?'#694735':'#293a6e'};gap:3px;padding:10px}
        #board button{aspect-ratio:1;border-radius:5px;min-width:0;min-height:0;padding:0;background:#ffffff20;box-shadow:inset 0 2px 3px #14233c33}
        #board .occupied,#actions .mini{background-color:#f5b24c;background-image:url("${PUZZLE_ART[tileKey]}");background-size:100% 100%;background-blend-mode:${variant==='fall'?'multiply':'normal'}}
        #board .preview{outline:3px solid #f9cd5f;outline-offset:-3px;background-color:#fff8}
        #actions{gap:8px}#actions .piece{display:grid;min-width:65px;min-height:42px;justify-content:center;align-content:center;grid-auto-columns:12px;grid-auto-rows:12px;gap:2px;background:#f6ecd5;padding:6px;touch-action:none;cursor:grab}
        #actions .piece[aria-pressed=true]{outline:3px solid #b97629}
        #actions .mini{border-radius:2px}
    `);
    function refill(){hand=Array.from({length:3},()=>deck[next++%deck.length]);selected=0}
    function fits(anchor,name) {
        if(!name)return false;
        return shapes[name].every(([dx,dy])=>anchor%side+dx<side && Math.floor(anchor/side)+dy<side && !filled[anchor+dy*side+dx]);
    }
    function currentLines(){
        const lines=[];
        for(let i=0;i<side;i++) {
            for(const line of [Array.from({length:side},(_,j)=>i*side+j),Array.from({length:side},(_,j)=>j*side+i)])
                if(line.every(k=>filled[k]))lines.push(line);
        }
        return lines;
    }
    function place(anchor,slot=selected) {
        const name=hand[slot];
        if(!fits(anchor,name)){say('Choose empty squares that fit the whole piece.');return}
        history.push({filled:filled.slice(),hand:hand.slice(),next,selected,cleared,score});
        shapes[name].forEach(([dx,dy])=>filled[anchor+dy*side+dx]=1+(slot%3));
        const lines=currentLines();score+=shapes[name].length+lines.length*side;
        hand[slot]=null;
        if(hand.every(v=>!v))refill();else selected=hand.findIndex(Boolean);
        draw();
        if(lines.length){
            board.inert=actions.inert=true;
            for(const i of new Set(lines.flat())){filled[i]=0;puzzlePulse(board.children[i],[{transform:'scale(1)',opacity:1},{transform:'scale(.3)',opacity:0}])}
            cleared+=lines.length;
            say(lines.length>1?'Combo! '+lines.length+' lines.':'Line clear!');
            setTimeout(()=>{board.inert=actions.inert=false;settle()},280);
        } else settle();
    }
    function settle(){
        draw();
        if(cleared>=target){finish();return}
        if(!hand.some(name=>name&&filled.some((_,i)=>fits(i,name))))finish(false);
    }
    function undo(){
        const previous=history.pop();if(!previous)return;
        ({filled,hand,next,selected,cleared,score}=previous);draw();
    }
    function draw(){
        grid(side);
        filled.forEach((color,i)=>{
            const b=btn('',()=>place(i));b.dataset.cell=i;
            b.setAttribute('aria-label','Row '+(Math.floor(i/side)+1)+', column '+(i%side+1)+(color?' occupied':' empty'));
            if(color){b.className='occupied';if(variant==='blitz')b.style.backgroundImage='url('+PUZZLE_ART[color-1]+')'}
        });
        hand.forEach((name,slot)=>{
            if(!name)return;
            const piece=btn('',()=>{selected=slot;markSelection()},actions);
            piece.className='piece';piece.dataset.slot=slot;piece.setAttribute('aria-label','Select '+name+' shape');piece.setAttribute('aria-pressed',String(slot===selected));
            shapes[name].forEach(([x,y])=>{const part=document.createElement('span');part.className='mini';part.style.gridArea=(y+1)+'/'+(x+1);piece.append(part)});
            let preview=[];
            const clear=()=>{preview.forEach(i=>board.children[i]?.classList.remove('preview'));preview=[]};
            const under=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
            piece.onpointerdown=e=>{selected=slot;markSelection();piece.setPointerCapture(e.pointerId);e.preventDefault()};
            piece.onpointermove=e=>{
                if(!piece.hasPointerCapture(e.pointerId))return;
                clear();const cell=under(e);if(!cell)return;const anchor=Number(cell.dataset.cell);
                if(fits(anchor,name)){preview=shapes[name].map(([dx,dy])=>anchor+dy*side+dx);preview.forEach(i=>board.children[i].classList.add('preview'))}
            };
            piece.onpointerup=e=>{clear();const cell=under(e);if(cell)place(Number(cell.dataset.cell),slot)};
            piece.onpointercancel=clear;
        });
        btn('Undo',undo,actions).disabled=!history.length;
        say('Lines '+Math.min(cleared,target)+' / '+target+' · Score '+score+' · Select or drag a piece.');
    }
    function markSelection(){actions.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.slot===selected)))}
    refill();draw();
}

function water() {
    const colors=['#ef805b','#8460d5','#22afa0','#4b9dd2'];
    const names=['coral','violet','jade','ocean'];
    const challenges=[
        [[0,1,0],[1,0,1],[]],
        [[0,1,2,0],[1,2,0,1],[2,0,1,2],[],[]],
        [[0,1,3,0],[2,0,1,2],[1,3,2,1],[3,2,0,3],[],[]]
    ];
    let tubes=challenges[campaignLevel-1], selected=-1, steps=0, history=[];
    const capacity=tubes[0].length;
    puzzleTheme(`#board{min-height:270px;background:radial-gradient(ellipse at top,#cdeaff,#8cafcf);align-items:end;gap:8px;padding:28px 12px 38px}
        #board button {background:linear-gradient(90deg,#ffffff85,#deefff44 22%,#fff7 50%,#75a0bf66);border:3px solid #edf9ff;border-top:7px double #e8f8ff;border-radius:7px 7px 26px 26px;height:clamp(96px,25vw,142px);padding:0;display:flex;flex-direction:column-reverse;overflow:hidden;box-shadow:0 6px 0 #4d7b9836}
        #board .on {transform:translateY(-12px);outline:3px solid #486e94;outline-offset:3px}
        #board button span {display:block;height:${87/capacity}%;width:100%;box-shadow:inset 6px 0 #fff2,inset -5px 0 #0001}
        #board button span:last-child {border-top:3px solid #fff5;border-radius:50% 50% 0 0 / 8% 8% 0 0}
    `);
    function select(i) {
        const target=tubes[i];
        if(selected===i){selected=-1;draw();return}
        if(selected<0){if(target.length){selected=i;draw()}return}
        const source=tubes[selected],color=source.at(-1);
        if(target.length===capacity || (target.length && target.at(-1)!==color)){
            say('Choose an empty bottle or match the top color.');return;
        }
        history.push(tubes.map(t=>t.slice()));
        while(source.length && source.at(-1)===color && target.length<capacity)target.push(source.pop());
        steps++;selected=-1;draw();puzzlePulse(board.children[i],[{transform:'rotate(3deg)'},{transform:'rotate(0)'}]);
        if(tubes.every(t=>!t.length || t.length===capacity&&t.every(v=>v===t[0])))finish();
    }
    function draw(){
        grid(tubes.length);
        tubes.forEach((t,i)=>{const b=btn('',()=>select(i),board,selected===i);b.setAttribute('aria-label','Bottle '+(i+1)+': '+(t.map(v=>names[v]).join(', ')||'empty'));t.forEach(v=>{const layer=document.createElement('span');layer.style.backgroundColor=colors[v];b.append(layer)})});
        btn('Undo pour',()=>{if(!history.length)return;tubes=history.pop();selected=-1;steps--;draw()},actions).disabled=!history.length;
        say(selected<0?'Pours · '+steps:'Choose the receiving bottle.');
    }
    draw();
}
function screws() {
    const vertical=(name,x,color)=>({name,x,y:15,w:22,h:68,color,axis:'vertical'});
    const rail=(name,y,color)=>({name,x:11,y,w:78,h:18,color,axis:'horizontal'});
    const layouts=[
        [vertical('Copper',12,'#d68151'),vertical('Blue',66,'#648fce'),rail('Mint',15,'#57b89d')],
        [vertical('Copper',12,'#d68151'),vertical('Blue',66,'#648fce'),rail('Lilac',62,'#a28aba'),rail('Mint',15,'#57b89d')],
        [vertical('Copper',12,'#d68151'),vertical('Blue',66,'#648fce'),rail('Lilac',62,'#a28aba'),rail('Mint',15,'#57b89d'),vertical('Gold',37,'#dfa452')]
    ];
    const plates=layouts[campaignLevel-1];
    const batches=[
        [[0,1],[0,1],[2,2]],
        [[0,1],[0,2],[1,2],[3,3]],
        [[0,1],[0,2],[1,2],[3,0],[3,0]]
    ];
    const paints=['#e5766d','#59a7c8','#ddad4c','#9e7cc8'], marks=['+','−','×','≡'];
    const rackSize=campaignLevel===1?4:3;
    let held=[];
    plates.forEach((p,i)=>{p.pins=batches[campaignLevel-1][plates.length-1-i].slice()});
    puzzleTheme(`#board{display:block!important;aspect-ratio:1.35;min-height:185px;background:radial-gradient(#8494a5 1px,transparent 2px),#34475a;background-size:16px 16px}
        .plate{position:absolute;border-radius:15px;box-shadow:inset 0 3px #fff6,inset 0 -5px #0002,0 5px 7px #17263488}
        .plate button,.plate i{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center}
        #board .plate button{width:clamp(24px,7vw,33px);height:clamp(24px,7vw,33px);border:3px solid #dfe6e8;border-radius:50%;padding:0;font:bold 23px/1 system-ui;box-shadow:inset 1px 2px #fff8,0 3px #414a55;color:#334558}
        #board .plate button:disabled{opacity:1}
        .plate i{width:16px;height:16px;border-radius:50%;background:#313e4f;box-shadow:inset 1px 3px 3px #132537}
        #actions .socket{display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:#b7c1c8;box-shadow:inset 0 2px 4px #56606c66;color:white}
        #actions strong{font-size:14px;margin-right:5px}
    `);
    function pinCenter(p,j){return p.axis==='horizontal'?[j?84:16,50]:[50,j?85:15]}
    function covered(i,j){
        const p=plates[i],[u,v]=pinCenter(p,j),x=p.x+p.w*u/100,y=p.y+p.h*v/100;
        return plates.slice(i+1).some(q=>q.pins.some(n=>n!==null)&&x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h);
    }
    function remove(i,j){
        const plate=plates[i],color=plate.pins[j];if(color===null||covered(i,j))return;
        plate.pins[j]=null;
        if(held.includes(color))held.splice(held.indexOf(color),1);else held.push(color);
        const fallen=!plate.pins.some(n=>n!==null);
        const el=board.querySelector('[data-plate="'+i+'"]');
        board.inert=true;
        puzzlePulse(fallen?el:el.querySelector('[data-pin="'+j+'"]'),fallen?[{transform:'rotate(0)',opacity:1},{transform:'translateY(65%) rotate(13deg)',opacity:0}]:[{opacity:1,rotate:'0deg'},{opacity:0,rotate:'110deg'}]);
        setTimeout(()=>{board.inert=false;draw();if(held.length>=rackSize)finish(false);else if(plates.every(p=>p.pins.every(n=>n===null)))finish()},fallen?270:140);
    }
    function draw(){
        grid(1);
        plates.forEach((p,i)=>{
            if(p.pins.every(n=>n===null))return;
            const plate=document.createElement('div');plate.className='plate';plate.dataset.plate=i;
            Object.assign(plate.style,{left:p.x+'%',top:p.y+'%',width:p.w+'%',height:p.h+'%',backgroundColor:p.color});
            board.append(plate);
            p.pins.forEach((color,j)=>{
                const b=color===null?document.createElement('i'):btn(marks[color],()=>remove(i,j),plate);
                if(color===null)plate.append(b);
                else {b.dataset.pin=j;b.dataset.color=color;b.style.backgroundColor=paints[color];b.disabled=covered(i,j);b.setAttribute('aria-label',p.name+' plate · '+marks[color]+' screw')}
                const [u,v]=pinCenter(p,j);b.style.left=u+'%';b.style.top=v+'%';
            });
        });
        const label=document.createElement('strong');label.textContent='Parts tray';actions.append(label);
        for(let i=0;i<rackSize;i++){const slot=document.createElement('span');slot.className='socket';if(held[i]!==undefined){slot.style.background=paints[held[i]];slot.textContent=marks[held[i]]}actions.append(slot)}
        say(plates.filter(p=>p.pins.every(n=>n===null)).length+' / '+plates.length+' plates · Pair matching screw heads before the tray fills.');
    }
    draw();
}

function yarn() {
    const patterns=[
        {name:'Tulip',rows:['.0.0.','.000.','..1..','.211.','..1..']},
        {name:'Butterfly',rows:['00...00','012.210','.13331.','..232..','.12321.','.11.11.']},
        {name:'Kingfisher',rows:['....33...','...3003..','..311403.','..3121400','.321214..','0322221..','00.12....','...44....']}
    ];
    const colors=['#f4be56','#de85a9','#81be72','#709dd0','#936eb1'], marks=['●','◆','✦','▲','■'];
    const pattern=patterns[campaignLevel-1], side=pattern.rows[0].length,cells=pattern.rows.join('').split(''), painted=new Set();
    const total=cells.filter(s=>s!=='.').length,palette=campaignLevel+2;
    let selected=0,chain=[],strokes=0,input=null;
    puzzleTheme(`#board{gap:2px;background:repeating-linear-gradient(0deg,#e9dbc2 0 2px,#f6ebd6 3px 5px);border:8px solid #bc9367;padding:12px 8px;min-height:0;touch-action:none}
        #board button,#board .gap{aspect-ratio:1;min-width:0;padding:0;color:#534555;border-radius:4px;box-shadow:none;font-size:clamp(10px,3.4vw,18px)}
        #board .stitched,#board .working{color:transparent!important;background-image:repeating-linear-gradient(45deg,transparent 0 3px,#ffffff88 4px 5px,transparent 6px 7px);box-shadow:inset 1px 1px #fff7,inset -1px -2px #0002}
        #actions button{display:flex;align-items:center;gap:4px;padding:6px 9px}#actions img{width:22px;height:27px}
        #board [data-locked=true]{opacity:.6}
    `);
    function neighbors(i){
        const a=[i-side,i+side];if(i%side)a.push(i-1);if(i%side<side-1)a.push(i+1);
        return a;
    }
    function accessible(i){
        return i%side===0||i%side===side-1||neighbors(i).some(j=>cells[j]===undefined||cells[j]==='.'||painted.has(j));
    }
    function extend(i){
        if(!Number.isInteger(i)||cells[i]!==String(selected)||painted.has(i)||chain.includes(i))return false;
        if(chain.length ? !neighbors(chain.at(-1)).includes(i) : !accessible(i))return false;
        chain.push(i);const tile=board.children[i];tile.classList.add('working');tile.style.backgroundColor=colors[selected];return true;
    }
    function tie(){
        if(!chain.length)return;strokes++;chain.forEach(i=>painted.add(i));chain=[];draw();
        if(painted.size===total){board.inert=actions.inert=true;setTimeout(()=>finish(),220)}
    }
    board.onpointerdown=e=>{
        const b=e.target.closest('[data-patch]');if(!b||input!==null)return;const i=+b.dataset.patch;
        if(!extend(i)){say(painted.has(i)?'This stitch is complete.':'Start on a matching outer patch or beside a completed stitch.');return}
        e.preventDefault();input=e.pointerId;board.setPointerCapture(e.pointerId);
    };
    board.onpointermove=e=>{
        if(input!==e.pointerId)return;
        const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-patch]');if(b)extend(+b.dataset.patch);
    };
    board.onpointerup=e=>{if(input===e.pointerId){input=null;tie()}};
    board.onpointercancel=e=>{if(input===e.pointerId){input=null;tie()}};
    function draw(){
        grid(side);
        cells.forEach((s,i)=>{
            if(s==='.'){const gap=document.createElement('span');gap.className='gap';board.append(gap);return}
            const k=Number(s),b=btn(marks[k],e=>{if(e.detail===0&&extend(i))tie()});
            b.dataset.patch=i;b.dataset.kind=k;b.dataset.locked=String(!accessible(i));b.setAttribute('aria-label','Patch '+marks[k]);
            b.style.backgroundColor=painted.has(i)?colors[k]:colors[k]+'66';
            if(painted.has(i)){b.className='stitched';b.setAttribute('aria-label','Stitched patch');}
        });
        marks.slice(0,palette).forEach((mark,i)=>{
            const b=btn(mark,()=>{selected=i;draw()},actions,i===selected);const img=artImage(i%3);
            if(i>2)img.style.filter='hue-rotate('+(i===3?180:95)+'deg)';b.prepend(img);b.setAttribute('aria-label','Spool '+mark);
        });
        say(pattern.name+' · '+painted.size+'/'+total+' stitches · '+strokes+' threads');
    }
    draw();
}

function tray() {
    const pets=mode==='pets', size=campaignLevel===1?3:4, rows=campaignLevel===3?4:3;
    const names=pets?['cat','trophy','car','rabbit','lollipop','rocket']:['lettuce','brush','shears','milk','bucket','harvest'];
    const w=76/size,h=76/rows,tiles=[];
    function tile(c,r,z){tiles.push({x:10+c*w,y:9+r*h,z,gone:false,kind:0})}
    for(let r=0;r<rows;r++)for(let c=0;c<size;c++)tile(c,r,0);
    if(campaignLevel===1){tile(.5,.45,1);tile(1.5,.45,1);tile(1,1.5,1)}
    else{
        for(let r=0;r<2;r++)for(let c=0;c<3;c++)tile(c+.5,r+.5+(campaignLevel===3?.4:0),1);
        if(campaignLevel===3){tile(1,1.3,2);tile(2.1,1.9,2)}
    }
    if(pets)tiles.forEach(t=>t.x=100-w-t.x);
    function overlaps(a,b){return Math.abs(a.x-b.x)<w*.88&&Math.abs(a.y-b.y)<h*.88}
    function covered(t){return tiles.some(above=>above.z>t.z&&!above.gone&&overlaps(t,above))}
    // Deal in one valid removal order. Alternate two kinds per six tiles so the tray requires planning.
    let seed=campaignLevel*809+(pets?34:5);
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const sequence=[],kinds=campaignLevel+3;
    for(let i=0;i<tiles.length/6;i++){const a=(2*i)%kinds,b=(2*i+1)%kinds;sequence.push(a,b,a,b,a,b)}
    sequence.forEach(kind=>{
        const exposed=tiles.filter(t=>!t.gone&&!covered(t));
        const next=exposed[Math.floor(random()*exposed.length)];next.kind=kind;next.gone=true;
    });
    tiles.forEach(t=>t.gone=false);
    const key=i=>i<4?i:'extra'+i;
    let held=[];
    puzzleTheme(`#board{display:block!important;min-height:0;aspect-ratio:1.28;background:${pets?'radial-gradient(ellipse at center,#fff0d9,#edb99b)':'radial-gradient(ellipse at center,#e2e9a8,#9cc374)'}}
        #board button{position:absolute;display:grid;place-items:center;width:${w*.92}%;height:${h*.92}%;padding:3px;border:0;border-radius:${pets?'46%':'12%'};background:${pets?'#fff5e7':'#faffd2'};box-shadow:0 4px 0 ${pets?'#d3a17d':'#6c833c'},0 6px 7px #344d3440}
        ${pets?'':'#board button{background-image:url('+PUZZLE_ART[4]+');background-size:100% 100%}'}
        #board button:disabled{filter:brightness(.72);opacity:1}
        #board button img,#actions img{width:85%;height:86%}
        #actions{border:3px solid ${pets?'#d0a183':'#a19e6e'};border-radius:16px;background:#eee6cf;gap:3px;padding:5px;display:grid;grid-template-columns:repeat(5,1fr)}
        #actions span{display:grid;place-items:center;aspect-ratio:1.35;background:#fff9;border-radius:8px}
    `);
    function take(t){
        if(covered(t))return;
        t.gone=true;held.push(t.kind);held.sort((a,b)=>a-b);
        const matched=held.filter(n=>n===t.kind).length===3;
        if(matched)held=held.filter(n=>n!==t.kind);
        const original=board.querySelector('[data-tile="'+tiles.indexOf(t)+'"]'),from=original.getBoundingClientRect(),to=actions.getBoundingClientRect();
        const ghost=artImage(key(t.kind));document.body.append(ghost);
        Object.assign(ghost.style,{position:'fixed',pointerEvents:'none',width:from.width+'px',height:from.height+'px',left:from.left+'px',top:from.top+'px',objectFit:'contain',zIndex:9});
        if(matchMedia('(prefers-reduced-motion:reduce)').matches)ghost.remove();
        else ghost.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(to.left+to.width*.5-from.left)+'px,'+(to.top-from.top)+'px) scale(.3)',opacity:0}],{duration:270,easing:'ease-in'}).onfinish=()=>ghost.remove();
        draw();if(matched)say('Three '+names[t.kind]+' tiles cleared!');
        if(held.length>=5)finish(false);else if(tiles.every(t=>t.gone))finish();
    }
    function draw(){
        grid(1);
        tiles.forEach((t,i)=>{
            if(t.gone)return;
            const b=btn('',()=>take(t));b.dataset.tile=i;b.dataset.kind=t.kind;b.dataset.layer=t.z;
            b.style.left=t.x+'%';b.style.top=t.y+'%';b.style.zIndex=t.z+1;b.append(artImage(key(t.kind)));b.disabled=covered(t);
            b.setAttribute('aria-label',names[t.kind]+(b.disabled?' · covered':''));
        });
        for(let i=0;i<5;i++){const slot=document.createElement('span');if(i<held.length)slot.append(artImage(key(held[i]),names[held[i]]));actions.append(slot)}
        say('Tray '+held.length+' / 5 · '+tiles.filter(t=>!t.gone).length+' tiles left');
    }
    draw();
}

function fish() {
    const levels=[
        {w:4,h:3,fish:[[2,2,0],[3,1,3],[1,0,1]],reef:[2,9],name:'Sandy cove'},
        {w:5,h:4,fish:[[2,1,0],[2,0,1],[3,2,1],[0,2,1],[2,2,0]],reef:[3,14,17,18],name:'Coral passage'},
        {w:6,h:5,fish:[[0,3,2],[3,2,3],[5,3,2],[4,3,2],[1,1,0],[1,4,3],[3,3,1]],reef:[3,11,14,16,20,24,28,29],name:'Reef maze'}
    ];
    const level=levels[campaignLevel-1], dirs=[[0,-1],[1,0],[0,1],[-1,0]], bearing=['up','right','down','left'];
    const school=level.fish.map(([x,y,d],i)=>({x,y,d,gone:false,skin:['0','amber','rose'][i%3]}));
    const rocks=new Set(level.reef), total=school.length, width=400, height=375;
    const gutter=32, step=Math.min((width-gutter*2)/level.w,(height-74)/level.h);
    const ox=(width-step*level.w)/2, oy=(height-step*level.h)/2+5;
    let selected=null, drag=null, movement=null, rescued=0, example=true, stopped=false, raf=0;
    const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
    puzzleTheme(`#board{display:block!important;min-height:0;padding:0;box-shadow:0 6px 0 #236e79,0 10px 18px #0a5c6e24;border:3px solid #f8e7b4;background:#40b3c0;border-radius:24px}
        #board canvas{display:block;width:100%;border-radius:19px;touch-action:none;aspect-ratio:400 / 375}
        #actions{gap:8px}#actions .fish-count{display:flex;align-items:center;justify-content:center;gap:3px;margin-right:6px;font-weight:800}
        #actions .fish-count img{width:28px;height:19px}#actions button{min-height:38px}
        .fish-access{position:absolute;left:-9999px}.fish-access:focus-within{left:5%;bottom:2%;z-index:2;background:#fff;padding:5px;border-radius:10px}
    `);
    grid(1);
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-label','Fish pond. Swipe a fish towards a clear edge to rescue it.');
    const ratio=Math.min(devicePixelRatio||1,3);
    canvas.width=width*ratio;canvas.height=height*ratio;board.append(canvas);
    const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
    const images={};
    Object.keys(PUZZLE_ART).forEach(key=>{const im=new Image();im.src=PUZZLE_ART[key];images[key]=im;im.onload=()=>{if(!stopped)render(performance.now())}});
    const ready=k=>images[k]?.complete && images[k].naturalWidth>0;
    const center=f=>({x:ox+(f.x+.5)*step,y:oy+(f.y+.5)*step});
    const inside=(x,y)=>x>=0&&y>=0&&x<level.w&&y<level.h;
    function channel(f,d){
        const [dx,dy]=dirs[d];let x=f.x,y=f.y;
        while(true){
            x+=dx;y+=dy;
            if(!inside(x,y))return {open:true,cells:Math.max(Math.abs(x-f.x),Math.abs(y-f.y))};
            if(rocks.has(y*level.w+x)||school.some(other=>!other.gone&&other!==f&&other.x===x&&other.y===y))
                return {open:false,cells:Math.max(Math.abs(x-f.x),Math.abs(y-f.y))};
        }
    }
    const guideFish=school.find(f=>channel(f,f.d).open)||school.find(f=>dirs.some((_,d)=>channel(f,d).open));
    if(guideFish&&!channel(guideFish,guideFish.d).open)guideFish.d=dirs.findIndex((_,d)=>channel(guideFish,d).open);
    function ellipse(x,y,rx,ry,color,angle=0){
        ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
    }
    // Build the quiet seabed once. The water highlights and fish wake move above it.
    const bed=document.createElement('canvas');bed.width=width*ratio;bed.height=height*ratio;
    function drawPond(t){
        ctx.fillStyle='#ead6a0';ctx.fillRect(0,0,width,height);
        if(ready('sand'))ctx.drawImage(images.sand,0,0,width,height);
        ctx.save();ctx.beginPath();ctx.moveTo(-7,60);
        ctx.bezierCurveTo(30,21,82,23,126,14);ctx.bezierCurveTo(228,-4,309,8,363,22);ctx.bezierCurveTo(404,34,399,54,415,64);
        ctx.lineTo(415,320);ctx.bezierCurveTo(359,372,300,355,252,373);ctx.bezierCurveTo(169,386,70,362,30,354);ctx.lineTo(-10,338);ctx.closePath();
        ctx.lineWidth=10;ctx.strokeStyle='#fff9d6';ctx.stroke();ctx.clip();
        const grad=ctx.createLinearGradient(0,0,width,height);grad.addColorStop(0,'#99e4d1');grad.addColorStop(.35,'#54c6c6');grad.addColorStop(.8,'#2895ac');grad.addColorStop(1,'#197e98');
        ctx.fillStyle=grad;ctx.fillRect(0,0,width,height);
        for(let j=0;j<32;j++){
            const x=((j*83)%390)+3,y=((j*127)%335)+25;
            ellipse(x,y,7+(j%7),2+j%3,'#237e9026',j*.63);
        }
        for(let j=0;j<16;j++){
            const x=(j*77)%420-18,y=39+(j*107)%305;
            ctx.strokeStyle='#e3fff73b';ctx.lineWidth=1.15;ctx.beginPath();ctx.moveTo(x,y);
            ctx.bezierCurveTo(x+15,y-7,x+18,y+8,x+38,y+1);ctx.stroke();
        }
        ctx.restore();
        // Mangrove leaves and beach stones frame the water without covering playable cells.
        if(ready('leaves')){ctx.save();ctx.translate(4,1);ctx.rotate(.2);ctx.drawImage(images.leaves,-14,-9,83,43);ctx.restore();ctx.save();ctx.translate(width,height);ctx.rotate(Math.PI);ctx.drawImage(images.leaves,-10,-12,70,39);ctx.restore()}
        for(let j=0;j<10;j++){const x=j<5?60+j*44:38+(j-5)*63;const y=j<5?5+(j%3)*2:height-5-j%3;ellipse(x,y,4+j%4,2+j%3,'#c2b08c',j)}
        for(const r of rocks){
            const x=ox+(r%level.w+.5)*step,y=oy+(Math.floor(r/level.w)+.5)*step,sz=step*.34;
            ellipse(x+3,y+sz*.47,sz*1.13,sz*.55,'#166c865e');
            const stone=ctx.createLinearGradient(x,y-sz,x+8,y+sz);stone.addColorStop(0,'#d3bf9a');stone.addColorStop(.42,'#b4ab93');stone.addColorStop(1,'#748581');
            ctx.fillStyle=stone;ctx.beginPath();ctx.moveTo(x-sz,y+sz*.24);ctx.quadraticCurveTo(x-sz*.93,y-sz*.61,x-sz*.28,y-sz*.69);
            ctx.quadraticCurveTo(x+sz*.33,y-sz*.88,x+sz*.62,y-sz*.35);ctx.quadraticCurveTo(x+sz*1.24,y+sz*.48,x+sz*.58,y+sz*.62);ctx.quadraticCurveTo(x-sz*.49,y+sz*.91,x-sz,y+sz*.24);ctx.fill();
            ctx.strokeStyle='#eddfbd';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-sz*.69,y-sz*.14);ctx.quadraticCurveTo(x-sz*.39,y-sz*.59,x+sz*.13,y-sz*.51);ctx.stroke();
            ellipse(x+sz*.75,y+sz*.58,sz*.35,sz*.19,'#ada994',-.22);
        }
    }
    const started=performance.now();let bedReady=false;
    function trail(f,d,t,demonstration=false){
        const c=center(f),[dx,dy]=dirs[d],available=channel(f,d),length=available.open?available.cells*step+14:Math.max(12,(available.cells-.44)*step);
        ctx.save();ctx.strokeStyle=available.open?'#edffda':'#ffcf92';ctx.lineWidth=3;ctx.lineCap='round';ctx.setLineDash([2,8]);ctx.lineDashOffset=motion?-t/70:0;
        ctx.beginPath();ctx.moveTo(c.x+dx*step*.32,c.y+dy*step*.32);ctx.lineTo(c.x+dx*length,c.y+dy*length);ctx.stroke();ctx.setLineDash([]);
        if(!available.open){const x=c.x+dx*length,y=c.y+dy*length;ctx.beginPath();ctx.moveTo(x-4,y-4);ctx.lineTo(x+4,y+4);ctx.moveTo(x-4,y+4);ctx.lineTo(x+4,y-4);ctx.stroke()}
        if(demonstration){
            const n=motion?((t-started)%1800)/1800:.55,travel=step*.38+Math.min(step*.5,length*.43)*n;
            const x=c.x+dx*travel,y=c.y+dy*travel;
            ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.lineWidth=3;ctx.strokeStyle='#f9fff1';ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(0,0);ctx.lineTo(-5,5);ctx.stroke();ctx.restore();
        }
        ctx.restore();
    }
    function render(t){
        if(stopped)return;
        if(!bedReady||!ready('sand')||!ready('leaves')){
            drawPond(t);
            if(ready('sand')&&ready('leaves')){bed.getContext('2d').drawImage(canvas,0,0);bedReady=true}
        }else{ctx.drawImage(bed,0,0,width,height)}
        for(let j=0;j<11;j++){
            const s=motion?(t/2100+j*.8)%1:.45, x=26+(j*97)%344,y=39+(j*53)%295;
            ctx.strokeStyle='rgba(207,255,242,'+(.23*(1-s))+')';ctx.lineWidth=1.3;
            ctx.beginPath();ctx.ellipse(x,y,3+s*8,1+s*3,0,0,2*Math.PI);ctx.stroke();
        }
        if(!movement){
            if(selected!==null&&!school[selected].gone)trail(school[selected],school[selected].d,t);
            else if(example&&guideFish)trail(guideFish,guideFish.d,t,true);
        }
        let finalMove=false;
        school.forEach((f,i)=>{
            if(f.gone)return;
            const c=center(f),isMoving=movement?.i===i;let x=c.x,y=c.y;
            if(isMoving){
                const p=Math.min(1,(t-movement.start)/movement.duration), offset=movement.open ? (p*p*(3-2*p))*movement.distance : Math.sin(p*Math.PI)*movement.distance;
                x+=dirs[f.d][0]*offset;y+=dirs[f.d][1]*offset;if(p>=1)finalMove=true;
                for(let k=1;k<=3;k++){const n=k*6;ellipse(x-dirs[f.d][0]*n,y-dirs[f.d][1]*n,3+k,1.2,'#dcfff790')}
            }
            if(selected===i&&!isMoving){ctx.strokeStyle='#eaffbc';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,step*.42,step*.32,0,0,2*Math.PI);ctx.stroke()}
            const wiggle=motion?Math.sin(t/350+i)*.045:0;
            ctx.save();ctx.translate(x,y+(motion?Math.sin(t/430+i)*1.25:0));ctx.rotate((f.d-1)*Math.PI/2+wiggle);
            const sw=step*.86,sh=ready(f.skin)?sw*images[f.skin].naturalHeight/images[f.skin].naturalWidth:sw*.45;
            ellipse(2,5,sw*.44,sh*.3,'#176b7940');
            if(ready(f.skin))ctx.drawImage(images[f.skin],-sw/2,-sh/2,sw,sh);
            else {ellipse(0,0,sw*.33,sw*.15,'#d3bf82');ellipse(sw*.21,-2,2,2,'#243c42')}
            ctx.restore();
        });
        if(finalMove){
            const result=movement;movement=null;
            if(result.open){school[result.i].gone=true;rescued++;selected=null;say(rescued===total?'The whole school reached open water.':'Safe! Find an open channel for the next fish.')}
            else say('Blocked. Turn around the reef or free the fish in front.');
            controls();
            if(rescued===total){stopped=true;finish()}
        }
    }
    function loop(t){
        render(t);
        if(!stopped)raf=requestAnimationFrame(loop);
    }
    function launch(i){
        if(i===null||stopped||movement||school[i].gone)return;
        example=false;selected=i;const f=school[i],route=channel(f,f.d);
        const distance=route.open?route.cells*step+step*.9:Math.max(8,(route.cells-.78)*step);
        movement={i,open:route.open,distance,start:performance.now(),duration:motion?(route.open?440+80*route.cells:420):120};
        controls();
    }
    function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height}}
    function findFish(p){
        let nearest=null,best=step*.55;
        school.forEach((f,i)=>{if(f.gone)return;const c=center(f),dist=Math.hypot(c.x-p.x,c.y-p.y);if(dist<best){best=dist;nearest=i}});
        return nearest;
    }
    function direction(start,p){const dx=p.x-start.x,dy=p.y-start.y;if(Math.hypot(dx,dy)<12)return null;return Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0)}
    canvas.onpointerdown=e=>{
        if(movement||stopped||drag)return;
        const p=point(e),i=findFish(p);if(i===null)return;
        e.preventDefault();example=false;selected=i;drag={p,i,id:e.pointerId};canvas.setPointerCapture(e.pointerId);controls();say('Drag toward open water, then release.');
    };
    canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const d=direction(drag.p,point(e));if(d!==null)school[drag.i].d=d};
    canvas.onpointerup=e=>{
        if(!drag||drag.id!==e.pointerId)return;const {p,i}=drag,d=direction(p,point(e));drag=null;
        if(d!==null){school[i].d=d;launch(i)}else{controls();say('Swipe the fish, or turn it and tap Swim.')}
    };
    canvas.onpointercancel=()=>{drag=null};
    const accessible=document.createElement('div');accessible.className='fish-access';board.append(accessible);
    function controls(){
        actions.replaceChildren();accessible.replaceChildren();
        const count=document.createElement('span');count.className='fish-count';count.append(artImage(0),document.createTextNode(rescued+' / '+total));actions.append(count);
        btn('Turn ↻',()=>{example=false;school[selected].d=(school[selected].d+1)%4;controls();say('Facing '+bearing[school[selected].d]+'.')},actions).disabled=selected===null||!!movement;
        btn('Swim',()=>launch(selected),actions).disabled=selected===null||!!movement;
        school.forEach((f,i)=>{if(f.gone)return;const b=btn('Fish '+(i+1)+' · '+bearing[f.d],()=>{selected=i;example=false;controls();actions.querySelector('button').focus()},accessible);b.dataset.fish=i;const c=center(f);b.dataset.x=c.x/width;b.dataset.y=c.y/height});
    }
    controls();say(level.name+' · Swipe a fish through an open channel.');
    raf=requestAnimationFrame(loop);
    window.addEventListener('pagehide',()=>{stopped=true;cancelAnimationFrame(raf)},{once:true});
}

function escapeGrid() {
    const mice=mode==='mice';
    const mouseLevels=[
        {animals:[[1,0,0,1],[3,0,-1,0],[3,3,0,1],[1,3,-1,0]],holes:[0,15,21,23]},
        {animals:[[5,3,-1,0],[5,0,0,1],[2,0,0,1],[3,4,-1,0],[0,0,1,0],[2,4,-1,-1],[1,3,0,1]],holes:[1,12,18,24,29,31,32]},
        {animals:[[3,0,-1,1],[6,4,0,1],[5,5,-1,0],[5,1,-1,0],[2,5,1,-1],[4,2,1,-1],[2,4,-1,-1],[1,3,0,-1],[1,1,1,1],[3,4,1,1]],holes:[1,6,7,13,14,21,35,41,47,48]}
    ];
    const capyLevels=[
        [[3,2,0,1],[1,3,1,0],[2,2,1,0],[2,3,0,-1]],
        [[5,1,0,-1],[2,3,0,1],[4,4,1,0],[2,5,1,0],[0,2,0,1],[3,2,0,1],[5,4,0,-1]],
        [[3,5,0,1],[2,4,0,-1],[5,0,-1,0],[0,2,0,-1],[0,5,0,-1],[1,1,1,0],[3,6,-1,0],[5,4,0,-1],[6,2,0,1],[1,2,0,-1]]
    ];
    const level=mice?mouseLevels[campaignLevel-1]:{animals:capyLevels[campaignLevel-1],holes:[]};
    const size=4+campaignLevel, holes=new Set(level.holes);
    const animals=level.animals.map(([x,y,dx,dy])=>({x,y,dx,dy,gone:false}));
    const idx=(x,y)=>y*size+x;
    const inside=(x,y)=>x>=0&&y>=0&&x<size&&y<size;
    function occupies(a,x,y){return !a.gone&&((a.x===x&&a.y===y)||(!mice&&a.x-a.dx===x&&a.y-a.dy===y))}
    const arrows=a=>['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(Math.atan2(a.dx,-a.dy)/(Math.PI/4))+8)%8];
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
            if(a){b.setAttribute('aria-label',(mice?'Mouse ':'Swimmer ')+arrows(a));if(head){b.className='animal';const img=artImage(0);const deg=Math.atan2(a.dx,-a.dy)*180/Math.PI;img.style.transform='rotate('+deg+'deg)';b.append(img);const ar=document.createElement('small');ar.textContent=arrows(a);b.append(ar)}else{b.className='body';b.textContent='≈'}}
            else if(mice&&holes.has(i))b.append(artImage(1,'Hole'));
            else if(!mice&&[0,20].includes(i))b.append(artImage(i===0?1:2,'Lily pad'));
        }
        say(animals.filter(a=>a.gone).length+' / '+animals.length+(mice?' mice home':' swimmers free'));
    }
    draw();
}
