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
    const side = 8, target = campaignLevel + 1;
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
    let filled=Array(side*side).fill(0), next=0, hand=[], selected=0, cleared=0, score=0,combo=-1;
    const collect=variant!=='wood' && campaignLevel>=2;
    const scoreGoal=variant==='wood'?[35,85,150][campaignLevel-1]:13;
    let gems={};
    const history=[], tileKey=variant==='fall'?'fall':'0';
    // Start with incomplete rows. Subsequent placements persist even when no line clears.
    for(let row=0;row<target;row++){
        const piece=shapes[opening[row]], y=row*2, x=1+(row%2);
        for(let col=0;col<side;col++)filled[y*side+col]=1+(col+row)%3;
        piece.forEach(([dx,dy])=>{if(y+dy<side)filled[(y+dy)*side+x+dx]=0});
        if(collect)gems[y*side]=campaignLevel===3?row%2:0;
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
        history.push({filled:filled.slice(),hand:hand.slice(),next,selected,cleared,score,combo,gems:{...gems}});
        shapes[name].forEach(([dx,dy])=>filled[anchor+dy*side+dx]=1+(slot%3));
        playGameSound('move');
        const lines=currentLines();
        combo=lines.length?combo+1:-1;
        score+=shapes[name].length+(variant==='wood'?(lines.length?(2*lines.length-1)*10:0)+Math.max(0,combo)*20:lines.length*side);
        hand[slot]=null;
        if(hand.every(v=>!v))refill();else selected=hand.findIndex(Boolean);
        draw();
        if(lines.length){
            board.inert=actions.inert=true;
            for(const i of new Set(lines.flat())){filled[i]=0;delete gems[i];puzzlePulse(board.children[i],[{transform:'scale(1)',opacity:1},{transform:'scale(.3)',opacity:0}])}
            cleared+=lines.length;
            say(lines.length>1?'Combo! '+lines.length+' lines.':'Line clear!');
            if(variant==='wood'){
                const badge=artImage('score','Nice!');Object.assign(badge.style,{position:'absolute',width:'29%',left:'36%',top:'38%',pointerEvents:'none'});board.append(badge);
                puzzlePulse(badge,[{transform:'scale(.5)',opacity:.3},{transform:'scale(1.15)',opacity:1},{transform:'scale(1)',opacity:1}]);
            }
            setTimeout(()=>{board.inert=actions.inert=false;settle()},280);
        } else settle();
    }
    function settle(){
        draw();
        if(variant!=='wood'&&(collect?!Object.keys(gems).length:score>=scoreGoal)){finish();return}
        if(!hand.some(name=>name&&filled.some((_,i)=>fits(i,name))))finish(false);
    }
    function undo(){
        const previous=history.pop();if(!previous)return;
        ({filled,hand,next,selected,cleared,score,combo,gems}=previous);draw();
    }
    function draw(){
        grid(side);
        filled.forEach((color,i)=>{
            const b=btn('',()=>place(i));b.dataset.cell=i;
            b.setAttribute('aria-label','Row '+(Math.floor(i/side)+1)+', column '+(i%side+1)+(color?' occupied':' empty'));
            if(color){b.className='occupied';if(variant==='blitz')b.style.backgroundImage='url('+PUZZLE_ART[color-1]+')'}
            if(i in gems){const jewel=document.createElement('span');jewel.textContent=gems[i]?'✦':'◆';jewel.style.cssText='display:inline-grid;place-items:center;color:'+(gems[i]?'#9ee7ff':'#ffe69e')+';text-shadow:0 2px 2px #553b63;font-size:1.45em';if(variant==='fall'){jewel.replaceChildren(artImage('ruby','gem'));jewel.firstChild.style.cssText='width:21px;height:21px;filter:hue-rotate('+(gems[i]?150:0)+'deg)'}b.append(jewel)}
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
                if(fits(anchor,name)){
                    preview=shapes[name].map(([dx,dy])=>anchor+dy*side+dx);
                    const projected=new Set(preview);
                    for(let j=0;j<side;j++)for(const line of [Array.from({length:side},(_,k)=>j*side+k),Array.from({length:side},(_,k)=>k*side+j)])
                        if(line.every(k=>filled[k]||projected.has(k)))line.forEach(k=>{if(!preview.includes(k))preview.push(k)});
                    preview.forEach(i=>board.children[i].classList.add('preview'));
                }
            };
            piece.onpointerup=e=>{clear();const cell=under(e);if(cell)place(Number(cell.dataset.cell),slot)};
            piece.onpointercancel=clear;
        });
        if(variant!=='wood')btn('Undo',undo,actions).disabled=!history.length;
        if(variant==='wood'&&score>=scoreGoal)btn('Finish practice',()=>finish(),actions).dataset.milestone='true';
        const remaining=Object.values(gems);
        const task=collect?'Gems left · ◆ '+remaining.filter(v=>v===0).length+(campaignLevel===3?'  ✦ '+remaining.filter(v=>v===1).length:''):'Score '+score+' / '+scoreGoal;
        say(task+' · Lines '+cleared+' · Choose or drag a shape.');
    }
    function markSelection(){actions.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.slot===selected)))}
    refill();draw();
}

function water() {
    const colors=['#ef805b','#8460d5','#22afa0','#4b9dd2'];
    const names=['coral','violet','jade','ocean'];
    const challenges=[
        [[2],[2,2,2],[1,0,1],[0,1,1],[0,0]],
        [[0,1,2,0],[1,2,0,1],[2,0,1,2],[],[]],
        [[0,1,3,0],[2,0,1,2],[1,3,2,1],[3,2,0,3],[],[]]
    ];
    let tubes=challenges[campaignLevel-1], selected=-1, steps=0, history=[];
    const capacity=4;
    puzzleTheme(`#board{min-height:250px;background:#4b5369 url("${PUZZLE_ART.backdrop}") center/cover;align-items:end;gap:5px;padding:30px 8px 40px}
        #board button {position:relative;border:0;border-radius:0;height:clamp(115px,31vw,162px);padding:0;background:transparent;box-shadow:none;display:block}
        #board button .liquid{position:absolute;left:9%;right:9%;bottom:5%;height:74%;display:flex;flex-direction:column-reverse;overflow:hidden;border-radius:0 0 22% 22% / 5%}
        #board button .liquid i{height:25%;flex-shrink:0;box-shadow:inset 4px 0 #fff2,inset -4px 0 #0001}
        #board button .liquid i:last-child{border-top:3px solid #fff5;border-radius:50% 50% 0 0 / 9% 9% 0 0}
        #board button::after{content:'';position:absolute;inset:0;background:url("${PUZZLE_ART.glass1}") center/100% 100% no-repeat}
        #board button.sealed::before{content:'';position:absolute;z-index:2;left:27%;right:27%;top:-1%;height:9%;background:url("${PUZZLE_ART.cap}") center/100% 100% no-repeat}
        #board .on{transform:translateY(-12px);outline:none;filter:drop-shadow(0 0 4px #c4f5ff)}
        .pour-stream{position:fixed;height:4px;z-index:8;border-radius:5px;transform-origin:0 50%;pointer-events:none}
    `);
    function select(i) {
        const target=tubes[i];
        if(selected===i){selected=-1;draw();return}
        if(selected<0){if(target.length){selected=i;draw()}return}
        const source=tubes[selected],color=source.at(-1);
        if(target.length===capacity || (target.length && target.at(-1)!==color)){
            say('Choose an empty bottle or match the top color.');return;
        }
        const from=selected;
        history.splice(0,history.length,tubes.map(t=>t.slice()));
        while(source.length && source.at(-1)===color && target.length<capacity)target.push(source.pop());
        if(target.length===capacity&&target.every(v=>v===target[0]))history=[];
        steps++;selected=-1;playGameSound('move');
        const sourceButton=board.children[from],targetButton=board.children[i],a=sourceButton.getBoundingClientRect(),b=targetButton.getBoundingClientRect();
        const delta=b.left-a.left,sign=Math.sign(delta);
        board.inert=actions.inert=true;
        const stream=document.createElement('i');stream.className='pour-stream';document.body.append(stream);
        Object.assign(stream.style,{left:b.left+b.width*.5+'px',top:b.top-8+'px',width:'18px',background:colors[color],transform:'rotate(90deg)'});
        const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
        const secs=reduced?20:360;
        sourceButton.style.zIndex=5;
        if(!reduced)sourceButton.animate([{transform:'translateY(-12px)'},{transform:'translate('+ (delta-sign*a.width*.55)+'px,-23px) rotate('+sign*45+'deg)',offset:.4},{transform:'translate('+ (delta-sign*a.width*.55)+'px,-23px) rotate('+sign*45+'deg)',offset:.7},{transform:'none'}],{duration:secs,easing:'ease-in-out'});
        stream.animate([{opacity:0},{opacity:1,offset:.4},{opacity:1,offset:.7},{opacity:0}],{duration:secs});
        setTimeout(()=>{stream.remove();board.inert=actions.inert=false;draw();if(tubes.every(t=>!t.length || t.length===capacity&&t.every(v=>v===t[0])))finish()},secs);
    }
    function draw(){
        grid(tubes.length);
        tubes.forEach((t,i)=>{const b=btn('',()=>select(i),board,selected===i);b.setAttribute('aria-label','Bottle '+(i+1)+': '+(t.map(v=>names[v]).join(', ')||'empty'));const liquid=document.createElement('span');liquid.className='liquid';b.append(liquid);if(t.length===capacity&&t.every(v=>v===t[0])){b.classList.add('sealed');b.disabled=true}t.forEach(v=>{const layer=document.createElement('i');layer.style.backgroundColor=colors[v];liquid.append(layer)})});
        btn('Undo pour',()=>{if(!history.length)return;tubes=history.pop();selected=-1;steps--;draw()},actions).disabled=!history.length;
        say(selected<0?'Pours · '+steps:'Choose the receiving bottle.');
    }
    draw();
}
function screws() {
    board.classList.add('screw-workbench');
    const vertical=(name,x,color)=>({name,x,y:15,w:22,h:68,color,axis:'vertical'});
    const rail=(name,y,color)=>({name,x:11,y,w:78,h:18,color,axis:'horizontal'});
    const layouts=[
        [vertical('Copper',12,'#d68151'),vertical('Blue',66,'#648fce'),rail('Mint',15,'#57b89d')],
        [vertical('Copper',12,'#d68151'),vertical('Blue',66,'#648fce'),rail('Lilac',62,'#a28aba'),rail('Mint',15,'#57b89d')],
        [vertical('Copper',12,'#d68151'),vertical('Blue',66,'#648fce'),rail('Lilac',62,'#a28aba'),rail('Mint',15,'#57b89d'),vertical('Gold',37,'#dfa452')]
    ];
    const plates=layouts[campaignLevel-1];
    const batches=[
        [[0,1],[0,0],[1,1]],
        [[0,1,0],[2,0],[1,2],[1,2]],
        [[0,1,2],[0,1,0],[2,3],[1,3],[2,3]]
    ];
    const paints=['#e5766d','#59a7c8','#ddad4c','#9e7cc8'], marks=['+','−','×','≡'];
    const rackSize=campaignLevel===1?3:4;
    const boxes=campaignLevel+1;
    let held=[],caseColor=0,packed=0;
    plates.forEach((p,i)=>{p.pins=batches[campaignLevel-1][plates.length-1-i].slice()});
    puzzleTheme(`#board.screw-workbench{display:block!important;aspect-ratio:1.35;min-height:185px;background-color:#345269;background-image:radial-gradient(#93a2b1 1px,transparent 1.5px);background-size:16px 16px}
        .plate{position:absolute;border-radius:15px;box-shadow:inset 0 3px #fff6,inset 0 -5px #0002,0 5px 7px #17263488}
        #board .plate button,#board .plate button:active,#board .plate i{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center}
        #board .plate button{width:clamp(24px,7vw,33px);height:clamp(24px,7vw,33px);border:3px solid #dfe6e8;border-radius:50%;padding:0;font:bold 23px/1 system-ui;box-shadow:inset 1px 2px #fff8,0 3px #414a55;color:#334558}
        #board .plate button:disabled{opacity:1}
        .plate i{width:16px;height:16px;border-radius:50%;background:#313e4f;box-shadow:inset 1px 3px 3px #132537}
        #actions .socket{display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:#b7c1c8;box-shadow:inset 0 2px 4px #56606c66;color:white}
        #actions strong{font-size:14px;margin-right:5px}
        #actions .screw-case{display:flex;align-items:center;justify-content:center;gap:4px;width:108px;height:44px;border-radius:10px;background-image:url("${PUZZLE_ART.case}");background-size:100% 100%;background-blend-mode:multiply;box-shadow:0 4px 0 #56687b80}
        #actions .screw-case i{width:19px;height:19px;background:url("${PUZZLE_ART.hole}") center/contain no-repeat;display:grid;place-items:center;border-radius:50%;color:white;font-style:normal}
        #board .plate{background-image:url("${PUZZLE_ART.plate}");background-size:100% 100%;background-blend-mode:multiply}
        #board .plate button{background-image:url("${PUZZLE_ART.screw}");background-size:100% 100%;background-blend-mode:soft-light}
        #board .plate i{background:url("${PUZZLE_ART.hole}") center/100% 100%}
    `);
    function pinCenter(p,j){const location=p.pins.length===3?[16,50,84][j]:[16,84][j];return p.axis==='horizontal'?[location,50]:[50,location]}
    function covered(i,j){
        const p=plates[i],[u,v]=pinCenter(p,j),x=p.x+p.w*u/100,y=p.y+p.h*v/100;
        return plates.slice(i+1).some(q=>q.pins.some(n=>n!==null)&&x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h);
    }
    function remove(i,j){
        const plate=plates[i],color=plate.pins[j];if(color===null||covered(i,j))return;
        plate.pins[j]=null;
        playGameSound('move');
        if(color===caseColor)packed++;else held.push(color);
        while(packed===3){
            caseColor++;packed=held.filter(n=>n===caseColor).length;held=held.filter(n=>n!==caseColor);
        }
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
        if(caseColor<boxes){
            const box=document.createElement('span');box.className='screw-case';box.style.backgroundColor=paints[caseColor];box.setAttribute('aria-label','Target '+marks[caseColor]+': '+packed+' of 3');actions.append(box);
            for(let n=0;n<3;n++){const socket=document.createElement('i');if(n<packed){socket.style.background=paints[caseColor];socket.textContent=marks[caseColor]}box.append(socket)}
        }
        const label=document.createElement('strong');label.textContent='Spare';actions.append(label);
        for(let i=0;i<rackSize;i++){const slot=document.createElement('span');slot.className='socket';if(held[i]!==undefined){slot.style.background=paints[held[i]];slot.textContent=marks[held[i]]}actions.append(slot)}
        say(plates.filter(p=>p.pins.every(n=>n===null)).length+' / '+plates.length+' plates · Fill each case with three matching screws.');
    }
    draw();
}

function yarn() {
    // YarnPaintingGameLogic.holdYarn sends an exposed spool to a matching box or a free wait peg.
    // The three-spool box triggers the embroidery automatically.
    const colors=['#f3bf51','#ed88b4','#80bf72','#6ca9dc','#a994d6'];
    const names=['gold','rose','leaf','sky','lilac'], groups=campaignLevel+2,waitCount=4;
    const deals=[
        [[0,1,2],[1,0,2],[0,1,2]],
        [[0,1,3],[1,0,2],[1,2,3],[0,2,3]],
        [[0,2,4],[1,0,3],[2,3,1],[0,4,2],[1,3,4]]
    ];
    const stacks=deals[campaignLevel-1].map(a=>a.slice()),patternNames=['Rainbow heart','Butterfly','Space rocket'];
    let box=0,loaded=0,wait=[],busy=false;
    puzzleTheme(`#board{background:linear-gradient(150deg,#fcf0da,#e7cfa9);display:flex!important;flex-direction:column;gap:9px;align-items:stretch;padding:13px;border:4px solid #a97c52}
        .embroidery{position:relative;width:116px;height:116px;align-self:center;background:repeating-linear-gradient(45deg,#fff7e4 0 2px,#ecdfc8 2px 3px);border:6px ridge #d1a568;overflow:hidden;border-radius:8px}
        #board .embroidery img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0;image-rendering:pixelated}.embroidery .outline{opacity:.16;filter:grayscale(1)}
        .spool-bank{display:grid;grid-template-columns:repeat(${groups},1fr);gap:7px;background:#ae815a;border:4px solid #c7a47a;border-radius:15px;padding:7px}
        .spool-rail{display:flex;flex-direction:column;align-items:center;gap:2px}
        #board .spool-rail button{width:100%;padding:2px 1px;background:#fff3ce;border:1px solid #dac397;border-radius:12px;min-height:29px}
        #board .spool-rail button img{width:29px;height:27px;margin:auto}
        #board .spool-rail button:disabled{opacity:.62;background:#dbc7a9;filter:saturate(.65)}
        .machine,.waiting{display:flex;gap:4px;align-items:center;justify-content:center;padding:6px 8px;border-radius:9px;background:#efdfc5;color:#695239;font-size:12px}
        .machine{border:3px solid var(--thread);background:white}.machine i,.waiting i{width:17px;height:17px;border-radius:50%;background:#d7c3a7;box-shadow:inset 0 2px 2px #79634b66}
        #actions{gap:5px}.spool-thread{position:fixed;height:3px;border-radius:4px;transform-origin:0 50%;pointer-events:none;z-index:8}
    `);
    function swatch(kind){const im=artImage(kind%3,names[kind]);if(kind>2)im.style.filter='hue-rotate('+(kind===3?175:83)+'deg)';return im}
    function processWait(){
        while(box<groups){
            while(loaded<3&&wait.includes(box)){wait.splice(wait.indexOf(box),1);loaded++}
            if(loaded!==3)break;
            box++;loaded=0;
        }
    }
    function take(column){
        if(busy||!stacks[column].length)return;
        const from=board.querySelector('[data-spool="'+column+'"]:not(:disabled)').getBoundingClientRect();
        const kind=stacks[column].shift(),candidate=kind===box;
        const target=actions.querySelector(candidate?'.machine':'.waiting').getBoundingClientRect();
        if(candidate)loaded++;else wait.push(kind);
        const startBox=box;processWait();playGameSound('move');
        const a=[from.left+from.width/2,from.top+from.height/2],b=[target.left+target.width/2,target.top+target.height/2];
        const line=document.createElement('span');line.className='spool-thread';document.body.append(line);
        Object.assign(line.style,{left:a[0]+'px',top:a[1]+'px',backgroundColor:colors[kind],transform:'rotate('+Math.atan2(b[1]-a[1],b[0]-a[0])+'rad)'});
        busy=true;draw();
        const ms=matchMedia('(prefers-reduced-motion:reduce)').matches?30:230;
        line.animate([{width:'0',opacity:1},{width:Math.hypot(b[0]-a[0],b[1]-a[1])+'px',opacity:1,offset:.75},{width:Math.hypot(b[0]-a[0],b[1]-a[1])+'px',opacity:0}],{duration:ms});
        if(startBox!==box)puzzlePulse(board.querySelector('.embroidery'),[{transform:'scale(.93)'},{transform:'scale(1.07)'},{transform:'scale(1)'}]);
        setTimeout(()=>{line.remove();busy=false;draw();if(box===groups)finish();else if(wait.length>=waitCount)finish(false)},ms);
    }
    function draw(){
        grid(1);
        const art=document.createElement('div');art.className='embroidery';art.setAttribute('aria-label',patternNames[campaignLevel-1]+' embroidery');
        const key='pattern'+campaignLevel,outline=artImage(key);outline.className='outline';art.append(outline);
        const stitch=artImage(key);stitch.style.clipPath='inset('+(100*(1-box/groups))+'% 0 0)';art.append(stitch);board.append(art);
        const bank=document.createElement('div');bank.className='spool-bank';board.append(bank);
        stacks.forEach((stack,column)=>{const rail=document.createElement('div');rail.className='spool-rail';bank.append(rail);
            stack.forEach((kind,depth)=>{const b=btn('',()=>take(column),rail);b.dataset.spool=column;b.dataset.kind=kind;b.append(swatch(kind));b.disabled=depth>0||busy;b.setAttribute('aria-label',names[kind]+(depth?' · covered':' spool'));});
        });
        const machine=document.createElement('div');machine.className='machine';machine.style.setProperty('--thread',colors[Math.min(box,groups-1)]);machine.textContent=box<groups?names[box]:'Done';machine.dataset.color=box;actions.append(machine);
        for(let i=0;i<3;i++){const peg=document.createElement('i');if(i<loaded)peg.style.background=colors[box];machine.append(peg)}
        const shelf=document.createElement('div');shelf.className='waiting';shelf.textContent='Wait';actions.append(shelf);
        for(let i=0;i<waitCount;i++){const peg=document.createElement('i');if(i<wait.length)peg.style.background=colors[wait[i]];shelf.append(peg)}
        say(patternNames[campaignLevel-1]+' · '+box+' / '+groups+' color batches stitched');
    }
    draw();
}

function petBowl() {
    const totalGroups=[3,12,9][campaignLevel-1], targetOnBoard=[9,12,15][campaignLevel-1];
    const names=['cat','trophy','car','rabbit','lollipop','rocket'];
    let seed=campaignLevel*4193,remaining=[30,350,118][campaignLevel-1],held=[],ended=false,serial=0;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const queued=[],priority=[],balls=[];
    const skin=kind=>kind<4?kind:'extra'+kind;
    for(let g=0;g<totalGroups;g+=3){
        const three=campaignLevel===1?[0,1,2]:Array.from({length:3},(_,i)=>1+(g+i+(campaignLevel===3?1:0))%5);
        const batch=three.flatMap(kind=>[kind,kind,kind]);
        for(let j=batch.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[batch[j],batch[k]]=[batch[k],batch[j]]}
        queued.push(...batch);
    }
    puzzleTheme(`#board{display:block!important;position:relative;aspect-ratio:1.25;min-height:0;border:6px solid #deb28e;border-bottom:11px solid #bb8664;background:#f8dbc5 radial-gradient(ellipse at 50% 17%,#fff8e8,#f7d7bb 80%)}
        #board::after{content:'';pointer-events:none;position:absolute;left:0;right:0;bottom:0;height:22%;background:linear-gradient(0deg,#dbac8355,transparent);z-index:0}
        #board button.toy{position:absolute;display:grid;place-items:center;z-index:1;margin:0;padding:2px;border:0;border-radius:50%;background:transparent;box-shadow:none;touch-action:manipulation;filter:drop-shadow(0 3px 1px #99654851)}
        #board button.toy img{width:100%;height:100%;max-height:none;object-fit:contain}
        #actions{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;padding:5px;background:#dfba97;border:3px solid #bb8965;border-radius:13px}
        #actions .toy-slot{display:grid;place-items:center;aspect-ratio:1;border-radius:8px;background:#fff0d7;box-shadow:inset 0 2px 4px #af855f44}
        #actions .toy-slot img{width:91%;height:91%;object-fit:contain}
    `);
    grid(1);
    const width=360,height=288,r=[27,21,22][campaignLevel-1];
    function drawTray(){
        actions.replaceChildren();
        for(let i=0;i<7;i++){
            const slot=document.createElement('span');slot.className='toy-slot';
            if(i<held.length)slot.append(artImage(skin(held[i]),names[held[i]]));actions.append(slot);
        }
    }
    function hud(){say(Math.ceil(remaining)+'s · '+(queued.length+priority.length+balls.length+held.length)+' toys left · Tray '+held.length+' / 7')}
    function requestDrop(){if(queued.length)priority.push(queued.shift())}
    function select(ball){
        if(ended||!balls.includes(ball)||ball.y<0)return;
        const from=ball.el.getBoundingClientRect(),kind=ball.kind,last=held.lastIndexOf(kind);
        held.splice(last<0?held.length:last+1,0,kind);playGameSound('move');
        const targetIndex=held.lastIndexOf(kind);
        const to=actions.children[targetIndex].getBoundingClientRect();
        const ghost=artImage(skin(kind));document.body.append(ghost);
        Object.assign(ghost.style,{position:'fixed',left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px',zIndex:8,pointerEvents:'none',objectFit:'contain'});
        const animation=ghost.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scale(.52)',opacity:.35}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?30:245,easing:'ease-in'});
        animation.onfinish=()=>ghost.remove();
        balls.splice(balls.indexOf(ball),1);ball.el.remove();requestDrop();
        if(held.filter(n=>n===kind).length===3)held=held.filter(n=>n!==kind);
        drawTray();hud();
        if(held.length===7){ended=true;setTimeout(()=>finish(false),250)}
        else if(!balls.length&&!priority.length&&!queued.length&&!held.length){ended=true;setTimeout(()=>finish(),250)}
    }
    function spawn(y=null){
        if(!priority.length)return;
        const kind=priority.shift(),el=btn('',e=>{if(e.detail===0)select(ball)});
        const ball={id:serial++,kind,x:r+random()*(width-2*r),y:y??-r,vx:(random()-.5)*28,vy:30,spin:(random()-.5)*.45,el};
        el.className='toy';el.style.width=2*r/width*100+'%';el.style.height=2*r/height*100+'%';el.dataset.toy=ball.id;el.dataset.kind=kind;
        el.setAttribute('aria-label',names[kind]);el.append(artImage(skin(kind)));el.onpointerdown=e=>{if(e.button===0){e.preventDefault();select(ball)}};balls.push(ball);
    }
    function advance(dt){
        for(const b of balls){b.vy+=820*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=.995}
        for(let iteration=0;iteration<4;iteration++){
            balls.forEach((a,i)=>{
                for(let j=i+1;j<balls.length;j++){
                    const b=balls[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.001,Math.hypot(dx,dy)),overlap=2*r-d;
                    if(overlap<=0)continue;const nx=dx/d,ny=dy/d;
                    a.x-=nx*overlap*.5;a.y-=ny*overlap*.5;b.x+=nx*overlap*.5;b.y+=ny*overlap*.5;
                    const approach=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
                    if(approach>0){const impact=approach*.55;a.vx-=impact*nx;a.vy-=impact*ny;b.vx+=impact*nx;b.vy+=impact*ny}
                }
                const floor=height-r-9*(Math.abs(a.x-width/2)/(width/2))**3;
                if(a.y>floor){a.y=floor;a.vy=-Math.max(0,a.vy)*.15;a.vx*=.88}
                if(a.x<r||a.x>width-r){a.x=Math.max(r,Math.min(width-r,a.x));a.vx*=-.35}
            });
        }
        balls.forEach(b=>{
            b.spin=Math.max(-.55,Math.min(.55,b.spin+b.vx*dt*.007));b.el.style.left=(b.x-r)/width*100+'%';b.el.style.top=(b.y-r)/height*100+'%';
            b.el.style.transform='rotate('+b.spin+'rad)';
        });
    }
    for(let i=0;i<targetOnBoard;i++)requestDrop();
    for(let i=0;i<3;i++)spawn(40+i*55);
    drawTray();advance(.01);hud();
    let previous=performance.now(),dropClock=0,shown=remaining;
    function frame(now){
        if(ended)return;
        const dt=Math.max(0,(now-previous)/1000);previous=now;
        if(!document.hidden){
            remaining=Math.max(0,remaining-dt);dropClock+=dt;
            if(dropClock>.11){spawn();dropClock=0}
            const sim=Math.min(dt,.05);for(let i=0;i<3;i++)advance(sim/3);
            if(Math.ceil(remaining)!==shown){shown=Math.ceil(remaining);hud()}
            if(remaining<=0){ended=true;finish(false);return}
        }
        requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange',()=>{previous=performance.now()});
    window.addEventListener('pagehide',()=>{ended=true},{once:true});
    requestAnimationFrame(frame);
}

function tray() {
    if(mode==='pets')return petBowl();
    const size=campaignLevel===1?3:4, rows=campaignLevel===3?4:3;
    const names=['lettuce','brush','shears','milk','bucket','harvest'];
    const w=76/size,h=76/rows,tiles=[];
    function tile(c,r,z){tiles.push({x:10+c*w,y:9+r*h,z,gone:false,kind:0})}
    for(let r=0;r<rows;r++)for(let c=0;c<size;c++)tile(c,r,0);
    if(campaignLevel===1){tile(.5,.45,1);tile(1.5,.45,1);tile(1,1.5,1)}
    else{
        for(let r=0;r<2;r++)for(let c=0;c<3;c++)tile(c+.5,r+.5+(campaignLevel===3?.4:0),1);
        if(campaignLevel===3){tile(1,1.3,2);tile(2.1,1.9,2)}
    }
    function overlaps(a,b){return Math.abs(a.x-b.x)<w*.88&&Math.abs(a.y-b.y)<h*.88}
    function covered(t){return tiles.some(above=>above.z>t.z&&!above.gone&&overlaps(t,above))}
    // Deal in one valid removal order. Alternate two kinds per six tiles so the tray requires planning.
    let seed=campaignLevel*809+5;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const sequence=[],kinds=campaignLevel+3;
    for(let i=0;i<tiles.length/6;i++){const a=(2*i)%kinds,b=(2*i+1)%kinds;sequence.push(a,b,a,b,a,b)}
    sequence.forEach(kind=>{
        const exposed=tiles.filter(t=>!t.gone&&!covered(t));
        const next=exposed[Math.floor(random()*exposed.length)];next.kind=kind;next.gone=true;
    });
    tiles.forEach(t=>t.gone=false);
    const key=i=>i<4?i:'extra'+i;
    let held=[],ended=false;
    const rackSize=7;
    puzzleTheme(`#board{display:block!important;min-height:0;aspect-ratio:1.28;background:radial-gradient(ellipse at center,#e2e9a8,#9cc374)}
        #board button{position:absolute;display:grid;place-items:center;width:${w*.92}%;height:${h*.92}%;padding:3px;border:0;border-radius:12%;background:#faffd2;box-shadow:0 4px 0 #6c833c,0 6px 7px #344d3440}
        #board button{background-image:url("${PUZZLE_ART[4]}");background-size:100% 100%}
        #board button:disabled{filter:brightness(.72);opacity:1}
        #board button img,#actions img{width:85%;height:86%}
        #actions{border:3px solid #a19e6e;border-radius:16px;background:#eee6cf;gap:3px;padding:5px;display:grid;grid-template-columns:repeat(7,1fr)}
        #actions span{display:grid;place-items:center;aspect-ratio:1.35;background:#fff9;border-radius:8px}
    `);
    function take(t){
        if(ended||covered(t))return;
        playGameSound('move');t.gone=true;const lastMatch=held.lastIndexOf(t.kind);held.splice(lastMatch<0?held.length:lastMatch+1,0,t.kind);
        const matched=held.filter(n=>n===t.kind).length===3;
        if(matched)held=held.filter(n=>n!==t.kind);
        const original=board.querySelector('[data-tile="'+tiles.indexOf(t)+'"]'),from=original.getBoundingClientRect(),to=actions.getBoundingClientRect();
        const ghost=artImage(key(t.kind));document.body.append(ghost);
        Object.assign(ghost.style,{position:'fixed',pointerEvents:'none',width:from.width+'px',height:from.height+'px',left:from.left+'px',top:from.top+'px',objectFit:'contain',zIndex:9});
        if(matchMedia('(prefers-reduced-motion:reduce)').matches)ghost.remove();
        else ghost.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(to.left+to.width*.5-from.left)+'px,'+(to.top-from.top)+'px) scale(.3)',opacity:0}],{duration:270,easing:'ease-in'}).onfinish=()=>ghost.remove();
        draw();if(matched)say('Three '+names[t.kind]+' tiles cleared!');
        if(matched){[...actions.children].forEach(slot=>puzzlePulse(slot,[{backgroundColor:'#fff4ad'},{backgroundColor:'#fff9'}]))}
        if(held.length>=rackSize){ended=true;finish(false)}else if(tiles.every(t=>t.gone)){ended=true;finish()}
    }
    function draw(){
        grid(1);
        tiles.forEach((t,i)=>{
            if(t.gone)return;
            const b=btn('',()=>take(t));b.dataset.tile=i;b.dataset.kind=t.kind;b.dataset.layer=t.z;
            b.style.left=t.x+'%';b.style.top=t.y+'%';b.style.zIndex=t.z+1;b.append(artImage(key(t.kind)));b.disabled=covered(t);
            b.setAttribute('aria-label',names[t.kind]+(b.disabled?' · covered':''));
        });
        for(let i=0;i<rackSize;i++){const slot=document.createElement('span');if(i<held.length)slot.append(artImage(key(held[i]),names[held[i]]));actions.append(slot)}
        say('Tray '+held.length+' / '+rackSize+' · '+tiles.filter(t=>!t.gone).length+' tiles left');
    }
    draw();
}

function fish() {
    // Source coordinates from runPigLvlData.json, expressed in 127.5-unit pad spacings.
    // Keep all four tutorial fish. The next two trials retain local groups from the original layouts.
    const levels=[
        {"w":4.767,"h":5.3,"fish":[[0.644,0.646,1.333,2.95],[0.644,4.646,0.0,2.032],[1.515,3.148,1.333,1.256],[4.111,2.646,2.0,1.256]],"pads":[[0.65,0.65],[0.65,1.65],[0.65,2.65],[0.65,3.65],[0.65,4.65],[1.517,1.15],[1.517,2.15],[1.517,3.15],[1.517,4.15],[2.383,0.65],[2.383,1.65],[2.383,2.65],[2.383,3.65],[2.383,4.65],[3.25,1.15],[3.25,2.15],[3.25,3.15],[3.25,4.15],[4.117,1.65],[4.117,2.65],[4.117,3.65]],"radius":0.471,"name":"First rescue"},
        {"w":6.5,"h":7.3,"fish":[[0.66,0.65,2.0,2.977],[1.523,1.152,1.333,2.977],[2.393,0.65,1.333,1.177],[2.393,2.65,3.333,1.177],[3.256,3.152,1.333,1.177],[4.989,4.148,0.0,1.911],[4.989,5.152,3.333,3.844]],"pads":[[0.65,0.65],[0.65,1.65],[0.65,2.65],[0.65,3.65],[1.517,1.15],[1.517,2.15],[1.517,3.15],[1.517,4.15],[1.517,5.15],[1.517,6.15],[2.383,0.65],[2.383,1.65],[2.383,2.65],[2.383,3.65],[2.383,4.65],[2.383,5.65],[2.383,6.65],[3.25,1.15],[3.25,2.15],[3.25,3.15],[3.25,4.15],[3.25,5.15],[3.25,6.15],[4.117,0.65],[4.117,1.65],[4.117,2.65],[4.117,3.65],[4.117,4.65],[4.117,5.65],[4.117,6.65],[4.983,1.15],[4.983,2.15],[4.983,3.15],[4.983,4.15],[4.983,5.15],[4.983,6.15],[5.85,1.65],[5.85,2.65],[5.85,3.65],[5.85,4.65],[5.85,5.65],[5.85,6.65]],"radius":0.51,"name":"Crossing channels"},
        {"w":8.233,"h":8.3,"fish":[[4.119,0.652,2.0,2.977],[5.852,4.652,2.0,1.177],[2.386,4.652,2.0,1.177],[4.119,4.652,2.0,2.977],[3.256,6.15,0.0,1.177],[4.99,6.15,0.0,1.177],[3.256,4.15,0.0,1.911],[4.99,4.15,0.0,1.911],[5.852,3.649,0.0,1.177],[2.386,3.649,0.0,1.177]],"pads":[[0.65,0.65],[0.65,4.65],[1.517,1.15],[1.517,2.15],[1.517,3.15],[1.517,4.15],[1.517,5.15],[1.517,6.15],[2.383,0.65],[2.383,1.65],[2.383,2.65],[2.383,3.65],[2.383,4.65],[2.383,5.65],[2.383,6.65],[2.383,7.65],[3.25,1.15],[3.25,2.15],[3.25,3.15],[3.25,4.15],[3.25,5.15],[3.25,6.15],[3.25,7.15],[4.117,0.65],[4.117,1.65],[4.117,2.65],[4.117,3.65],[4.117,4.65],[4.117,5.65],[4.117,6.65],[4.117,7.65],[4.983,1.15],[4.983,2.15],[4.983,3.15],[4.983,4.15],[4.983,5.15],[4.983,6.15],[4.983,7.15],[5.85,0.65],[5.85,1.65],[5.85,2.65],[5.85,3.65],[5.85,4.65],[5.85,5.65],[5.85,6.65],[5.85,7.65],[6.717,1.15],[6.717,2.15],[6.717,3.15],[6.717,4.15],[6.717,5.15],[6.717,6.15],[7.583,0.65],[7.583,4.65]],"radius":0.507,"name":"Crowded cove"}
    ];
    const level=levels[campaignLevel-1],bearing=['up','right','down','left'];
    const school=level.fish.map(([x,y,d,len],i)=>({x,y,d,len,gone:false,skin:['0','amber','rose'][i%3]}));
    const total=school.length,width=400,height=375,step=Math.min(355/level.w,321/level.h);
    const ox=(width-step*level.w)/2,oy=(height-step*level.h)/2;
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
    (window.firstFrameAssets ||= []).push(...Object.values(images).map(image=>image.decode().catch(()=>{})));
    const ready=k=>images[k]?.complete && images[k].naturalWidth>0;
    function vector(angle){const r=angle*Math.PI/2;return [Math.sin(r),-Math.cos(r)]}
    const pivot=f=>({x:ox+f.x*step,y:oy+f.y*step});
    function center(f){const p=pivot(f),[dx,dy]=vector(f.d);return {x:p.x+dx*f.len*step/2,y:p.y+dy*f.len*step/2}}
    function segmentDistance(f,angle,x,y){
        const [dx,dy]=vector(angle),projection=Math.min(f.len,Math.max(0,(x-f.x)*dx+(y-f.y)*dy));
        return Math.hypot(x-f.x-projection*dx,y-f.y-projection*dy);
    }
    function occupiedByOthers(f){
        return level.pads.filter(([x,y])=>school.some(other=>other!==f&&!other.gone&&segmentDistance(other,other.d,x,y)<level.radius));
    }
    function channel(f,angle){
        const [dx,dy]=vector(angle),p=pivot(f);
        const ex=Math.abs(dx)<1e-7?Infinity:(dx>0?width-p.x:-p.x)/dx/step;
        const ey=Math.abs(dy)<1e-7?Infinity:(dy>0?height-p.y:-p.y)/dy/step;
        const edge=Math.min(ex,ey);let first=Infinity;
        for(const [x,y] of occupiedByOthers(f)){
            const vx=x-f.x,vy=y-f.y,along=vx*dx+vy*dy,side=Math.abs(vx*dy-vy*dx);
            if(along>0&&side<level.radius)first=Math.min(first,along-Math.sqrt(level.radius**2-side**2));
        }
        return {open:first===Infinity,cells:first===Infinity?edge:first};
    }
    const guideFish=school.find(f=>channel(f,f.d).open);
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
        for(const [cx,cy] of level.pads){
            const x=ox+cx*step,y=oy+cy*step,sz=step*.19;
            ellipse(x+1,y+2,sz,sz*.77,'#277e794a');
            if(ready('paw'))ctx.drawImage(images.paw,x-sz,y-sz*.8,sz*2,sz*1.6);
            else ellipse(x,y,sz,sz*.8,'#e3c391');
        }
    }
    const started=performance.now();let bedReady=false;
    function trail(f,d,t,demonstration=false){
        const c=pivot(f),[dx,dy]=vector(d),available=channel(f,d),length=available.open?available.cells*step+14:Math.max(9,available.cells*step);
        ctx.save();ctx.strokeStyle=available.open?'#edffda':'#ffcf92';ctx.lineWidth=3;ctx.lineCap='round';ctx.setLineDash([2,8]);ctx.lineDashOffset=motion?-t/70:0;
        ctx.beginPath();ctx.moveTo(c.x+dx*f.len*step,c.y+dy*f.len*step);ctx.lineTo(c.x+dx*length,c.y+dy*length);ctx.stroke();ctx.setLineDash([]);
        if(!available.open){const x=c.x+dx*length,y=c.y+dy*length;ctx.beginPath();ctx.moveTo(x-4,y-4);ctx.lineTo(x+4,y+4);ctx.moveTo(x-4,y+4);ctx.lineTo(x+4,y-4);ctx.stroke()}
        if(demonstration){
            const n=motion?((t-started)%1800)/1800:.55,travel=step*(f.len+.06)+Math.min(step*.45,length*.2)*n;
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
            if(selected!==null&&!school[selected].gone){
                const f=school[selected],c=pivot(f);
                if(drag)for(const slot of standingAngles(f)){
                    const [dx,dy]=vector(slot),x=c.x+dx*step*f.len,y=c.y+dy*step*f.len;
                    if(ready('paw')){ctx.save();ctx.globalAlpha=.68;ctx.drawImage(images.paw,x-5,y-5,10,10);ctx.restore()}
                }
                trail(f,f.d,t);
            }
            else if(example&&guideFish)trail(guideFish,guideFish.d,t,true);
        }
        let finalMove=false;
        school.forEach((f,i)=>{
            if(f.gone)return;
            const c=center(f),isMoving=movement?.i===i;let x=c.x,y=c.y;
            if(isMoving){
                const p=Math.min(1,(t-movement.start)/movement.duration), offset=movement.open ? (p*p*(3-2*p))*movement.distance : Math.sin(p*Math.PI)*movement.distance;
                const [dx,dy]=vector(f.d);x+=dx*offset;y+=dy*offset;if(p>=1)finalMove=true;
                for(let k=1;k<=3;k++){const n=k*6;ellipse(x-dx*n,y-dy*n,3+k,1.2,'#dcfff790')}
            }
            if(selected===i&&!isMoving){ctx.strokeStyle='#eaffbc';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,step*.42,step*.32,0,0,2*Math.PI);ctx.stroke()}
            const wiggle=motion?Math.sin(t/350+i)*.045:0;
            ctx.save();ctx.translate(x,y+(motion?Math.sin(t/430+i)*1.25:0));ctx.rotate((f.d-1)*Math.PI/2+wiggle);
            const sw=(f.len+.28)*step,sh=Math.min(step*.52,sw*.36);
            ellipse(2,5,sw*.44,sh*.3,'#176b7940');
            if(ready(f.skin)){
                const image=images[f.skin],fin=Math.round(image.naturalWidth*.24),ratio=fin/image.naturalWidth,tail=sw*ratio,pivot=-sw/2+tail;
                ctx.save();ctx.translate(pivot,0);ctx.rotate(motion?Math.sin(t/(isMoving?70:175)+i)*(isMoving?.16:.07):0);
                ctx.drawImage(image,0,0,fin,image.naturalHeight,-tail,-sh/2,tail+.35,sh);ctx.restore();
                ctx.drawImage(image,fin,0,image.naturalWidth-fin,image.naturalHeight,pivot,-sh/2,sw-tail,sh);
            }
            else {ellipse(0,0,sw*.33,sw*.15,'#d3bf82');ellipse(sw*.21,-2,2,2,'#243c42')}
            ctx.restore();
        });
        if(finalMove){
            const result=movement;movement=null;
            if(result.open){playGameSound('move');school[result.i].gone=true;rescued++;selected=null;say(rescued===total?'The whole school reached open water.':'Safe! Find an open channel for the next fish.')}
            else say('Blocked. Turn onto another sand spot or rescue the fish ahead.');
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
        const distance=route.open?(route.cells+f.len+.4)*step:Math.max(5,Math.min(step*.24,(route.cells-f.len)*step));
        movement={i,open:route.open,distance,start:performance.now(),duration:motion?(route.open?440+80*route.cells:420):120};
        controls();
    }
    function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height}}
    function findFish(p){
        let nearest=null,best=step*.55;
        school.forEach((f,i)=>{if(f.gone)return;const dist=segmentDistance(f,f.d,(p.x-ox)/step,(p.y-oy)/step)*step;if(dist<best){best=dist;nearest=i}});
        return nearest;
    }
    // As in onTouchEnd, the fish rotates continuously under the finger and settles onto a free standing point.
    function allowed(f,angle){return !occupiedByOthers(f).some(([x,y])=>segmentDistance(f,angle,x,y)<level.radius-.015)}
    function steer(f,from,to){
        let delta=(to-from+6)%4-2;
        const increments=Math.max(1,Math.ceil(Math.abs(delta)*36));let last=from;
        for(let i=1;i<=increments;i++){
            const heading=(from+delta*i/increments+4)%4;
            if(!allowed(f,heading))break;last=heading;
        }
        return last;
    }
    function standingAngles(f){
        const result=[];
        for(const [x,y] of level.pads){
            const dx=x-f.x,dy=y-f.y,len=Math.hypot(dx,dy);
            if(Math.abs(len-f.len)>level.radius)continue;
            const a=(Math.atan2(dx,-dy)*2/Math.PI+4)%4;
            if(allowed(f,a))result.push(a);
        }
        return result;
    }
    function snapAngle(f,angle,previous){
        const distance=v=>Math.min(Math.abs(v-angle),4-Math.abs(v-angle));
        const sites=standingAngles(f).filter(a=>Math.abs(steer(f,angle,a)-a)<.025);
        return sites.length?sites.reduce((best,v)=>distance(v)<distance(best)?v:best,sites[0]):previous;
    }
    function direction(start,p){const dx=p.x-start.x,dy=p.y-start.y;if(Math.hypot(dx,dy)<12)return null;return (Math.atan2(dx,-dy)*2/Math.PI+4)%4}
    canvas.onpointerdown=e=>{
        if(movement||stopped||drag)return;
        const p=point(e),i=findFish(p);if(i===null)return;
        e.preventDefault();example=false;selected=i;drag={p,i,id:e.pointerId,previous:school[i].d};canvas.setPointerCapture(e.pointerId);controls();say('Drag toward open water, then release.');
    };
    canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const d=direction(drag.p,point(e));if(d!==null){const f=school[drag.i];f.d=steer(f,f.d,d)}};
    canvas.onpointerup=e=>{
        if(!drag||drag.id!==e.pointerId)return;const {p,i,previous}=drag,d=direction(p,point(e));drag=null;
        if(d!==null){const f=school[i];f.d=snapAngle(f,steer(f,f.d,d),previous)}launch(i);
    };
    canvas.onpointercancel=()=>{drag=null};
    const accessible=document.createElement('div');accessible.className='fish-access';board.append(accessible);
    function controls(){
        actions.replaceChildren();accessible.replaceChildren();
        const count=document.createElement('span');count.className='fish-count';count.append(artImage(0),document.createTextNode(rescued+' / '+total));actions.append(count);
        btn('Turn ↻',()=>{example=false;const f=school[selected],sites=standingAngles(f).filter(a=>Math.abs(steer(f,f.d,a)-a)<.025).sort((a,b)=>(a-f.d+4)%4-(b-f.d+4)%4);if(sites.length)f.d=sites.find(a=>(a-f.d+4)%4>.04)??sites[0];controls();say('Facing '+bearing[Math.round(school[selected].d)%4]+'.')},actions).disabled=selected===null||!!movement;
        btn('Swim',()=>launch(selected),actions).disabled=selected===null||!!movement;
        school.forEach((f,i)=>{if(f.gone)return;const b=btn('Fish '+(i+1)+' · '+bearing[Math.round(f.d)%4],()=>{selected=i;example=false;controls();actions.querySelector('button').focus()},accessible);b.dataset.fish=i;const c=center(f);b.dataset.x=c.x/width;b.dataset.y=c.y/height});
    }
    controls();say(level.name+' · Swipe a fish through an open channel.');
    raf=requestAnimationFrame(loop);
    window.addEventListener('pagehide',()=>{stopped=true;cancelAnimationFrame(raf)},{once:true});
}

function escapeGrid() {
    const mice=mode==='mice';
    const mouseLevels=[
        {animals:[[0,1,1,0],[0,2,1,0],[2,0,0,1]],holes:[7,12,14]},
        {animals:[[5,3,-1,0],[5,0,0,1],[2,0,0,1],[3,4,-1,0],[0,0,1,0],[2,4,-1,-1],[1,3,0,1]],holes:[1,12,18,24,29,31,32]},
        {animals:[[3,0,-1,1],[6,4,0,1],[5,5,-1,0],[5,1,-1,0],[2,5,1,-1],[4,2,1,-1],[2,4,-1,-1],[1,3,0,-1],[1,1,1,1],[3,4,1,1]],holes:[1,6,7,13,14,21,35,41,47,48]}
    ];
    const capyLevels=[
        [[3,1,0,-1],[2,3,-1,0],[1,1,-1,0],[1,2,-1,0],[0,1,0,-1],[0,3,-1,0]],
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
        #board .animal{background:transparent;z-index:1}#board .body{background:transparent;color:transparent}
        #board button{border-radius:0;background:transparent}
        #board .animal img{filter:drop-shadow(1px 3px 1px #224f4e38)}
        ${mice?'#board{background-image:radial-gradient(#bc976d66 1px,transparent 1.5px),radial-gradient(ellipse at top,#eadcb3,#caa57c);background-size:18px 17px,cover}':'#board{background-image:url("'+PUZZLE_ART.pool+'");background-size:100% 100%;background-color:#87d4de}'}
        #board .animal small{color:#26444b;background:#fffbdfdd;border:1px solid #79959a99}
        #board button:disabled{opacity:1}
        .running-piece{pointer-events:none;position:fixed;z-index:8;object-fit:contain}
        #board small{background:#fff;color:#28394b;position:absolute;right:0;bottom:0;border-radius:9px;min-width:18px;line-height:18px}
    `);
    function runAnimation(a,toX,toY,dive,after){
        const cell=board.children[idx(a.x,a.y)],image=cell.querySelector('img'),r=image.getBoundingClientRect(),q=cell.getBoundingClientRect();
        const next=board.children[1].getBoundingClientRect(),first=board.children[0].getBoundingClientRect();
        const pitchX=next.left-first.left,pitchY=board.children[size].getBoundingClientRect().top-first.top;
        const ghost=artImage(0);ghost.className='running-piece';Object.assign(ghost.style,{left:q.left+'px',top:q.top+'px',width:q.width+'px',height:q.height+'px'});
        document.body.append(ghost);image.style.visibility='hidden';if(cell.lastElementChild!==image)cell.lastElementChild.style.visibility='hidden';
        const dx=(toX-a.x)*pitchX,dy=(toY-a.y)*pitchY,deg=Math.atan2(a.dx,-a.dy)*180/Math.PI;
        const base=([x,y],scale=1)=>'translate('+x+'px,'+y+'px) rotate('+deg+'deg) scale('+scale+')';
        const frames=[{transform:base([0,0]),opacity:1},{transform:base([dx*.72,dy*.72]),opacity:1,offset:.7},{transform:base([dx,dy],dive?.2:.94),opacity:dive?0:1}];
        const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?50:Math.min(520,160+Math.hypot(dx,dy)*.75);
        board.inert=true;
        const animation=ghost.animate(frames,{duration,easing:dive?'ease-in':'ease-out',fill:'forwards'});
        animation.onfinish=()=>{ghost.remove();board.inert=false;after()};
    }
    function move(a){
        let x=a.x,y=a.y,foundHole=null;
        while(true){
            x+=a.dx;y+=a.dy;
            if(!inside(x,y))break;
            if(animals.some(other=>other!==a&&occupies(other,x,y))){
                const lastX=x-a.dx,lastY=y-a.dy;
                if(!mice&&(lastX!==a.x||lastY!==a.y)){
                    playGameSound('move');runAnimation(a,lastX,lastY,false,()=>{a.x=lastX;a.y=lastY;draw();say('Stopped behind another swimmer. Clear its lane first.')});
                }else{
                    say(mice?'A mouse blocks this tunnel.':'Another swimmer is in the way.');
                    puzzlePulse(board.children[idx(a.x,a.y)],[{transform:'translate(0,0)'},{transform:'translate('+a.dx*5+'px,'+a.dy*5+'px)'},{transform:'translate(0,0)'}]);
                }
                return;
            }
            if(mice&&holes.has(idx(x,y))){foundHole=idx(x,y);break}
        }
        if(mice&&foundHole===null){runAnimation(a,x,y,true,()=>finish(false));return}
        playGameSound('move');runAnimation(a,x,y,true,()=>{
            a.gone=true;if(mice)holes.delete(foundHole);
            draw();if(animals.every(an=>an.gone))finish();
        });
    }
    function draw(){
        grid(size);
        for(let i=0;i<size*size;i++){
            const x=i%size,y=Math.floor(i/size),a=animals.find(a=>occupies(a,x,y)),head=a&&a.x===x&&a.y===y;
            const b=btn('',()=>move(a));b.disabled=!a;
            if(a){b.setAttribute('aria-label',(mice?'Mouse ':'Swimmer ')+arrows(a));if(head){b.className='animal';b.dataset.dx=a.dx;b.dataset.dy=a.dy;const img=artImage(0);const deg=Math.atan2(a.dx,-a.dy)*180/Math.PI;img.style.transform='rotate('+deg+'deg)';b.append(img);const ar=document.createElement('small');ar.textContent=arrows(a);b.append(ar)}else{b.className='body';b.textContent='≈'}}
            else if(mice&&holes.has(i))b.append(artImage(1,'Hole'));
            else if(!mice&&[0,size*(size-1)].includes(i))b.append(artImage(i===0?1:2,'Lily pad'));
        }
        say(animals.filter(a=>a.gone).length+' / '+animals.length+(mice?' mice home':' swimmers free'));
    }
    draw();
}
