// Each mini-game uses a 360 × 284 logical stage. Input and collision coordinates
// stay the same on wide screens, phones, and high-density canvases.
function startAction() {
  const level = typeof campaignLevel === "number" ? Math.max(1, Math.min(3, campaignLevel)) : 1;
  grid(1);
  document.body.classList.add('action-game');
  const stageStyle=document.createElement('style');
  stageStyle.textContent=`
    .action-game canvas{display:block;aspect-ratio:360/284;touch-action:none}
    .action-game #actions{gap:5px}
    .action-game #actions button{min-width:44px;min-height:44px;touch-action:manipulation}
    @media(max-height:680px){
      .action-game section>p{display:none}
      .action-game .game-title{margin-bottom:8px}
      .action-game #actions{margin:8px 0}
    }
    @media(max-height:460px) and (min-width:590px){
      .action-game header{padding-bottom:0}
      .action-game section{align-content:center;padding:3px 12px;gap:0 12px;grid-template-columns: minmax(220px, .9fr) minmax(0,1.22fr)}
      .action-game #board{max-width:min(410px,calc((100svh - 88px)*1.2676));min-height:0}
      .action-game #actions{margin:4px 0}
      .action-game #status{font-size:14px;line-height:1.28}
      .action-game #restart-stage{margin-top:3px}
      .action-game footer a{padding:3px 8px}
    }
  `;
  document.head.append(stageStyle);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', document.querySelector('h1').textContent + ' playfield');
  board.style.padding = '0';
  board.style.display = 'block';
  board.append(canvas);
  const ctx = canvas.getContext('2d');
  const W = 360, H = 284;
  let time = 0, last = 0, done = false;
  let wake = false, impact = null, message = null, suspended = false;
  const resetInputs=[];
  function suspend(){
    if(done||!wake)return;
    suspended=true;last=0;
    for(const reset of resetInputs)reset();
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  const orientation=matchMedia('(orientation: landscape)');
  orientation.addEventListener('change',suspend);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const demo = {
    pitch:[105,231,'Tap open grass to move'],football:[180,165,'Tap near the ball to run'],
    charge:[120,250,'Hold · release on green'],prank:[157,192,'Tap to jump'],
    alien:[165,197,'Tap to begin'],runner:[80,208,'Tap a side to change lane']
  }[mode];
  const wakeUp = () => {wake=true;suspended=false};
  function sound(){if(typeof playGameSound==='function')playGameSound('move')}
  actions.addEventListener('pointerdown',wakeUp,{capture:true});
  canvas.addEventListener('pointerdown',wakeUp,{capture:true});
  window.addEventListener('keydown',wakeUp);
  function burst(x,y,color,caption=''){
    impact={x,y,color,t:time};
    if(caption)message={caption,t:time};
  }
  function foreground(){
    if(suspended){
      box(72,118,216,38,'#102944ee',15);
      text('Tap to resume',180,144,17);
      return;
    }
    if(!wake){
      const [x,y,hint]=demo, phase=reduced?.5:(time%1.45)/1.45;
      ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.globalAlpha=.9-phase*.6;
      ctx.beginPath();ctx.arc(x,y,8+phase*10,0,Math.PI*2);ctx.stroke();ctx.restore();
      if(mode==='pitch')sprite('touchHand',x+3+phase*4,y+3,24,28);
      ctx.font='800 12px system-ui';const w=ctx.measureText(hint).width+24;
      box(180-w/2-5,47,w+10,25,'#102944e8',11);text(hint,180,64,13);
    }
    if(impact && time-impact.t<.44 && !reduced){
      const p=(time-impact.t)/.44;
      ctx.save();ctx.globalAlpha=1-p;
      for(let i=0;i<10;i++){const a=i*Math.PI/5;disc(impact.x+Math.cos(a)*p*30,impact.y+Math.sin(a)*p*28,3*(1-p)+1,impact.color)}
      ctx.restore();
    }
    if(message&&time-message.t<.72){
      const p=(time-message.t)/.72;
      ctx.save();ctx.globalAlpha=Math.min(1,(1-p)*5);
      const w=Math.min(250,message.caption.length*11+26);box(180-w/2,92,w,34,'#15273de6',13);
      text(message.caption,180,115,18,'#fff6a8');ctx.restore();
    }
  }
  function followDrag(steer){
    let finger=null; resetInputs.push(()=>{finger=null});
    canvas.onpointerdown=e=>{if(finger!==null)return;finger=e.pointerId;canvas.setPointerCapture(e.pointerId);steer(e)};
    canvas.onpointermove=e=>{if(e.pointerId===finger)steer(e)};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===finger)finger=null};
  }
  const art = {};
  for (const [key,uri] of Object.entries(PUZZLE_ART)) {
    art[key] = new Image();
    art[key].src = uri;
  }
  window.firstFrameAssets=Object.values(art).map(im=>im.decode().catch(()=>{}));
  function sprite(key, x, y, w, h) {
    const im = art[key];
    if (im?.complete && im.naturalWidth) ctx.drawImage(im, x, y, w, h);
  }
  function box(x,y,w,h,color,r=0) {
    ctx.fillStyle=color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x,y,w,h,r);
    else ctx.rect(x,y,w,h);
    ctx.fill();
  }
  function disc(x,y,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  function text(s,x,y,size=13,color='#fff',align='center') {
    ctx.font='800 '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
  }
  function hud(s) {
    ctx.font='800 14px system-ui'; const w=ctx.measureText(s).width+24;
    box(10,10,w,26,'#142239e6',13);text(s,10+w/2,28,14);
  }
  function path(points, color) {
    ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  }
  function end(win) { if (!done) {done=true;finish(win)} }
  function action(label, fn) {const b=btn(label,fn,actions);b.style.minHeight='44px'; return b}
  function keys(map) {window.addEventListener('keydown',e=>{if(!done && !e.repeat && map[e.key] && !(e.key===' ' && document.activeElement?.tagName==='BUTTON')){e.preventDefault();map[e.key]()}})}
  function pointerX(e) {const r=canvas.getBoundingClientRect();return (e.clientX-r.left)*W/r.width}
  function ball(x,y,r) {disc(x,y,r,'#fffefa');disc(x,y,r*.35,'#26384b');disc(x-r*.56,y-r*.4,r*.18,'#26384b');disc(x+r*.56,y+r*.4,r*.2,'#26384b')}
  // Field coordinates serve both the tap-to-run controls and the touch buttons.
  function pitchMatch() {
    let remaining=[22,30,38][level-1],clockStarted=false,heading={x:0,y:-1},slideUntil=0;
    let ours=0,theirs=0,owner,partner,target,defenders,loose,shot,pause=0,active=false;
    let sprintUntil=0, sprintReady=0;
    function reset(){
      sprintUntil=0;sprintReady=0;owner={x:105,y:240};partner={x:248,y:181};
      defenders=Array.from({length:level},(_,i)=>({x:103+85*i,y:133+(i%2)*13}));
      target={...owner};loose=null;shot=null;active=false;
    }
    reset();
    const keeper=()=>180+Math.sin(time*(1+.25*level))*65;
    function direct(x,y){
      if(done||time<pause||shot)return;
      active=true;clockStarted=true;
      const dx=x-owner.x,dy=y-owner.y,length=Math.hypot(dx,dy);
      if(length>1)heading={x:dx/length,y:dy/length};
      target={x:Math.max(22,Math.min(338,x)),y:Math.max(58,Math.min(252,y))};
    }
    function move(dx,dy){direct(target.x+dx,target.y+dy)}
    function sprint(){
      if(done||shot||time<pause||!loose)return;
      if(time<sprintUntil){slideUntil=time+.35;target={x:loose.x,y:loose.y};burst(owner.x,owner.y,'#a2efca','Slide tackle');return}
      if(time<sprintReady)return;
      active=true;clockStarted=true;sprintUntil=time+1;sprintReady=time+2;
      target={x:loose.x,y:loose.y};burst(owner.x,owner.y,'#a2efca','Sprint!');

    }
    function pass(){
      if(done||time<pause||shot)return;
      if(loose){direct(loose.x,loose.y);say('Chase down the loose ball.');return}
      active=true;clockStarted=true;
      shot={type:'pass',from:{...owner},to:{...partner},t:time};sound();
      say('Switching the play!');
    }
    function kick(){
      if(done||time<pause||shot||loose)return;
      active=true;clockStarted=true;
      const distance=235;
      const to={x:owner.x+heading.x*distance,y:owner.y+heading.y*distance};
      const crossing=heading.y<0?(45-owner.y)/heading.y:Infinity;
      if(crossing>0&&crossing<=distance){to.x=owner.x+heading.x*crossing;to.y=45}
      shot={type:'goal',from:{...owner},to,t:time};sound();say('Shot away!');

    }
    function tally(own){
      burst(180,52,own?'#ffdf65':'#ff765e',own?'GOAL!':'Counterattack');
      if(own)ours++;else theirs++;
      say(own?'Goal! Set up the next attack.':'Counterattack goal. Your kickoff.');
      reset();pause=time+.65;
      heading={x:0,y:-1};
    }
    function chase(p,q,speed,dt){
      const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
      const ratio=Math.min(1,speed*dt/(d||1));p.x+=dx*ratio;p.y+=dy*ratio;
    }
    for(const [label,dx,dy] of [['←',-49,0],['↑',0,-52],['↓',0,52],['→',49,0]])action(label,()=>move(dx,dy));
    action('Pass',pass);action('Shoot',kick);
    const dash=action('Sprint',sprint);
    dash.style.backgroundImage='url('+PUZZLE_ART.sprint+')';
    dash.style.cssText+=';background-size:36px 36px;background-repeat:no-repeat;background-position:center;color:transparent';
    dash.setAttribute('aria-label','Sprint or slide tackle');
    keys({ArrowLeft:()=>move(-49,0),ArrowRight:()=>move(49,0),ArrowUp:()=>move(0,-52),ArrowDown:()=>move(0,52),p:pass,a:sprint,' ':kick});
    followDrag(e=>{const rect=canvas.getBoundingClientRect();direct(pointerX(e),(e.clientY-rect.top)*H/rect.height)});
    say('Tap to dribble and face the goal. Pass or shoot. Win on the whistle.');
    return dt=>{
      if(clockStarted){remaining=Math.max(0,remaining-dt);if(remaining===0){end(ours>theirs);return}}
      dash.disabled=!loose||(time>=sprintUntil&&time<sprintReady)||!!shot;
      if(active&&!shot&&time>=pause){
        chase(owner,target,time<sprintUntil?218:119,dt);
        if(!loose){
          const wing={x:owner.x<180?265:85,y:Math.max(87,owner.y-65)};chase(partner,wing,72,dt);
          defenders.forEach((d,i)=>chase(d,{x:owner.x+(i?30*(i%2?1:-1):0),y:owner.y-8*i},25+level*6,dt));
          if(time>=sprintUntil && defenders.some(d=>Math.hypot(d.x-owner.x,d.y-owner.y)<13)){loose={x:owner.x+17,y:owner.y+12,t:time,carrier:defenders.reduce((a,b)=>Math.hypot(a.x-owner.x,a.y-owner.y)<Math.hypot(b.x-owner.x,b.y-owner.y)?a:b)};burst(owner.x,owner.y,'#ffab73','Tackle!');say('Tackled! Tap the loose ball to recover it.')}
        }else{
          if(loose.carrier){chase(loose.carrier,{x:180,y:264},33+level*5,dt);loose.x=loose.carrier.x;loose.y=loose.carrier.y+3}
          if(time-loose.t>.22&&Math.hypot(owner.x-loose.x,owner.y-loose.y)<(time<slideUntil?35:19)){loose=null;defenders.forEach(d=>d.y-=21);say('Possession won back!')}
          else if(loose.carrier&&loose.y>255)tally(false);
        }
      }
      box(0,0,W,H,'#35bd81');ctx.save();ctx.translate(W,0);ctx.rotate(Math.PI/2);sprite('pitch',22,6,244,348);ctx.restore();
      box(16,52,328,88,'#fbffce29');box(16,140,328,1,'#e7f5bbaa');
      box(83,36,194,15,'#f4fff490');for(let i=0;i<20;i++)box(83+i*10,36,1,15,'white');
      box(80,35,200,3,'white');box(80,35,3,20,'white');box(277,35,3,20,'white');
      if(active&&Math.hypot(target.x-owner.x,target.y-owner.y)>12){disc(target.x,target.y,7,'#ffffff77');disc(target.x,target.y,3,'white')}
      const drawPlayer=(p,kit)=>{
        const running=active&&!shot;
        const frame=kit==='blue'?(running&&Math.floor(time*8)%2?'blueB':'blueA'):kit;
        const bob=running&&kit!=='yellow'?Math.sin(time*14+p.x)*1.2:0;
        ctx.save();ctx.fillStyle='#183e5740';ctx.beginPath();ctx.ellipse(p.x,p.y,9,3,0,0,Math.PI*2);ctx.fill();ctx.restore();
        sprite(frame,p.x-10,p.y-31+bob,20,31);
        if(kit!=='blue')sprite('pitchFace',p.x-3.4,p.y-26+bob,7,5);
      };
      if(!active && !shot)sprite('kickoff',107,163,146,23);
      if(time<sprintUntil){for(let i=1;i<=3;i++)disc(owner.x-i*2,owner.y+7*i,5-i,'#e9f6bd')}
      drawPlayer({x:keeper(),y:65},'yellow');defenders.forEach(d=>drawPlayer(d,'redA'));drawPlayer(partner,'blue');drawPlayer(owner,'blue');path([[owner.x-4,owner.y-37],[owner.x+4,owner.y-37],[owner.x,owner.y-32]],'#fff58d');
      if(shot){
        const flight=shot.type==='pass'?.46:.51,p=Math.min(1,(time-shot.t)/flight);
        const x=shot.from.x+(shot.to.x-shot.from.x)*p,y=shot.from.y+(shot.to.y-shot.from.y)*p;
        ball(x,y-12*Math.sin(Math.PI*p),5.5);
        if(p===1){
          if(shot.type==='pass'){[owner,partner]=[partner,owner];target={...owner};shot=null;say('Pass complete. Carry forward or switch again.')}
          else if(shot.to.y!==45||shot.to.x<83||shot.to.x>277){loose={x:Math.max(28,Math.min(332,shot.to.x)),y:Math.max(67,Math.min(250,shot.to.y)),t:time};shot=null;say('Loose ball. Tap to recover it.')}
          else if(Math.abs(keeper()-shot.to.x)<26){loose={x:180,y:116,t:time};shot=null;active=true;say('Keeper parries! Chase the rebound.')}
          else tally(true);
        }
      }else{const b=loose||owner;ball(b.x+4,b.y+1,5.5)}
      hud('BLUE '+ours+' : '+theirs+' RED   •   0:'+String(Math.ceil(remaining)).padStart(2,'0'));
    };
  }
  // A side-on duel, with a free ball at kickoff, tackles and separate flat/lob trajectories.
  function streetFootball(){
    const ground=222, radius=7, gravity=370;
    let own=0,away=0,matchLeft=90,started=false,preparing=0;
    let px,op,sphere,jumpAt,walkTo,dir=1,held=0,freezeEnd=0,freezeReady=0,kickPose=0,rivalKick=0,rivalJump=-10;
    resetInputs.push(()=>{held=0;walkTo=px});
    function kickoff(){
      px=62;op=281;walkTo=px;dir=1;held=0;jumpAt=-10;rivalJump=-10;
      sphere={x:180,y:102,vx:0,vy:0};rivalKick=time+1;
    }
    kickoff();
    function steer(x){
      if(done||time<preparing)return;started=true;
      if(Math.abs(x-px)>1)dir=Math.sign(x-px);
      walkTo=Math.max(18,Math.min(342,x));
    }
    function jump(){
      if(done||time<preparing||time-jumpAt<.8)return;started=true;jumpAt=time;
    }
    function rise(start){const p=(time-start)/.8;return p>0&&p<1?Math.sin(Math.PI*p)*62:0}
    function contact(x,up){
      const dx=Math.abs(x-sphere.x),above=ground-up-sphere.y;
      return dx<25 && ((above>=-6&&above<27)||(above>=36&&above<68));
    }
    function kick(lob){
      if(done||time<preparing||time<kickPose)return;
      started=true;kickPose=time+.25;
      if(!contact(px,rise(jumpAt))){say('Move within head or foot range of the ball.');return}
      sphere.vx=dir*(lob?202:287);sphere.vy=lob?-202:0;
      sphere.x=px+dir*19;burst(sphere.x,sphere.y,'#fff4ae');sound();
      say(lob?'Lob!':'Flat kick!');
    }
    function goal(home){
      if(home)own++;else away++;
      burst(home?337:18,186,'#fff0a2',home?'GOAL!':'Rival scores');
      if(own===3||away===3){end(own===3);return}
      preparing=time+1;kickoff();say('Kickoff · first to three goals.');
    }
    function holdDirection(label,d){
      const b=action(label,()=>{});
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held=d;steer(px+d*45)};
      const stop=()=>{if(held===d){held=0;walkTo=px}};
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=stop;
      b.onclick=e=>{if(e.detail===0)steer(px+d*45)};
    }
    holdDirection('←',-1);holdDirection('→',1);action('Jump',jump);
    action('Low kick',()=>kick(false));action('Lob',()=>kick(true));
    function freeze(){
      if(done||time<preparing||time<freezeReady)return;
      started=true;freezeEnd=time+5;freezeReady=time+10;
      burst(op,ground-35,'#c4f1ff','Frost!');say('Hassan froze the rival for five seconds.');
    }
    const skill=action('Frost',freeze);
    skill.setAttribute('aria-label','Frost: freeze the rival');
    skill.style.cssText+=';background: white url('+PUZZLE_ART.frost+') center/30px no-repeat;color:transparent';
    followDrag(e=>steer(pointerX(e)));
    keys({ArrowLeft:()=>steer(px-42),ArrowRight:()=>steer(px+42),ArrowUp:jump,' ':()=>kick(false),l:()=>kick(true),f:freeze});
    say('Run to the ball. Kick flat or lob from head or foot range. First to three wins.');
    return dt=>{
      skill.disabled=time<freezeReady;
      if(started&&time>=preparing){
        matchLeft=Math.max(0,matchLeft-dt);if(matchLeft===0){end(own>away);return}
        if(held)steer(px+held*45);
        const before=px;px+=Math.sign(walkTo-px)*Math.min(Math.abs(walkTo-px),128*dt);
        const target=Math.max(20,Math.min(338,sphere.x+6));
        if(time>=freezeEnd){
          op+=Math.sign(target-op)*Math.min(Math.abs(target-op),(29+level*6)*dt);
          if(level>1&&sphere.y<156&&Math.abs(op-sphere.x)<26&&time-rivalJump>1.35)rivalJump=time;
          if(contact(op,rise(rivalJump))&&time>=rivalKick){
            sphere.vx=-(125+level*10);sphere.vy=level===3?-95:-35;
            sphere.x=op-19;rivalKick=time+1.15;
          }
        }
        const nearGround=sphere.y>ground-22;
        if(nearGround&&rise(jumpAt)<16&&Math.abs(sphere.x-px)<19&&
          Math.sign(px-before)===Math.sign(sphere.x-px)&&Math.abs(sphere.vx)<140){
          sphere.vx=(px-before)/(dt||1)*1.04;sphere.x=px+dir*18;
        }
        sphere.x+=sphere.vx*dt;sphere.y+=sphere.vy*dt;sphere.vy+=gravity*dt;
        if(sphere.y>ground-radius){
          sphere.y=ground-radius;sphere.vy=Math.abs(sphere.vy)>38?-Math.abs(sphere.vy)*.39:0;
          sphere.vx*=Math.pow(.47,dt);
        }
        if(sphere.x<10||sphere.x>350){
          if(sphere.y>149&&sphere.y<=ground){goal(sphere.x>350)}
          else{sphere.x=Math.max(10,Math.min(350,sphere.x));sphere.vx*=-.62}
        }
      }
      sprite('arena',0,0,W,H);box(0,222,W,4,'#eff6d8');
      sprite('net',326,147,34,76);
      ctx.save();ctx.translate(34,0);ctx.scale(-1,1);sprite('net',0,147,34,76);ctx.restore();
      const up=rise(jumpAt),moving=started&&Math.abs(walkTo-px)>2;
      const pose=time<kickPose?'homeKick':up?'homeJump':moving?'homeRun':'homeIdle';
      disc(px,ground+1,12,'#31435840');ctx.save();ctx.translate(px,ground-up);ctx.scale(-dir,1);
      sprite(pose,-20,-59,40,59);ctx.restore();
      sprite(started&&time>=freezeEnd?'awayRun':'awayIdle',op-19,ground-56-rise(rivalJump),38,56);
      if(time<freezeEnd){ctx.save();ctx.globalAlpha=.64;sprite('frost',op-24,ground-52,48,48);ctx.restore()}
      if(Math.abs(sphere.vx)>100)for(let j=3;j>0;j--)disc(sphere.x-sphere.vx*.013*j,sphere.y-sphere.vy*.013*j,5-j,'#ffffff94');
      sprite('ball',sphere.x-radius,sphere.y-radius,radius*2,radius*2);sprite('netFront',326,147,34,76);
      hud('YOU '+own+' : '+away+' RIVAL   •   '+Math.ceil(matchLeft)+'s');
    };
  }
  function jumpCharge() {
    const platforms=[[150,184,161,170,152,195],[159,188,173,176,153,194,165,157],[161,193,154,173,170,195,157,156,166,202]][level-1];
    const tolerance=[27,22,18][level-1];let points=0,chainValue=0, round=0,hold=null,flight=null,feedback='',chargingFinger=null;
    resetInputs.push(()=>{hold=null;chargingFinger=null});
    function power(){return Math.min(1,(time-hold)/1.25)}
    function press(){if(!done&&hold===null&&!flight){hold=time;feedback='';say('Release inside the green band.')}} 
    function release(){if(hold===null)return;flight={t:time,d:power()*234};hold=null}
    let b=action('Hold to charge',()=>{});b.style.touchAction='none';
    for(const el of [canvas,b]){
      el.onpointerdown=e=>{if(chargingFinger!==null)return;chargingFinger=e.pointerId;el.setPointerCapture(e.pointerId);press()};
      el.onpointerup=e=>{if(chargingFinger!==e.pointerId)return;chargingFinger=null;release()};
      el.onpointercancel=el.onlostpointercapture=e=>{if(chargingFinger===e.pointerId){chargingFinger=null;hold=null}};
    }
    window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)press()}});
    window.addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();release()}});
    say('Hold anywhere, then release to jump.');
    return ()=>{
      box(0,0,W,H,'#e6e2d7');
      for(let i=0;i<6;i++){disc(35+i*71,65+(i%2)*22,21,'#f3f0e7')}
      const gap=platforms[round]||160,sign=(round%4===1||round%4===2)?-1:1,x0=sign<0?292:68,y0=211,y1=165;
      const compression=hold===null?0:power()*6;
      sprite('box'+(round%6),x0-43,y0-18+compression,86,72-compression);
      sprite('box'+((round+1)%6),x0+sign*gap-42,y1-18,84,71);
      ctx.save();ctx.strokeStyle='#f9ffff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x0+sign*gap,y1,8,3.6,0,0,Math.PI*2);ctx.stroke();ctx.restore();
      let x=x0,y=y0,squash=0;
      if(hold!==null)squash=power()*6;
      if(flight){
        const p=Math.min(1,(time-flight.t)/.62);x+=sign*flight.d*p;y-=46*p+79*Math.sin(p*Math.PI);
        if(p===1){const flightDistance=flight.d;let success=Math.abs(flightDistance-gap)<tolerance;flight=null;
          if(success){
            const centered=Math.abs(flightDistance-gap)<8;
            chainValue=centered?Math.max(1,chainValue)*2:1;points+=chainValue;
            burst(x,y,'#f2cb6b',(centered?'Perfect ':'Land ')+'+'+chainValue);sound();
            round++;feedback=(centered?'Centered! ':'Landed! ')+'+'+chainValue+' points.';say(feedback);
            if(round===platforms.length)end(true);
          }
          else if(flightDistance<=27){feedback='Still on the starting box.';say(feedback)}
          else{chainValue=0;say('Missed the platform.');end(false)}
        }
      }
      disc(x,y-1,12,'#51516e44');sprite('pawn',x-10-squash/2,y-42+squash,20+squash,42-squash);
      hud('LANDINGS  '+round+' / '+platforms.length+'    •    SCORE '+points);
      box(42,252,276,15,'#b5b4af',7);
      box(42+(gap-tolerance)/234*276,252,2*tolerance/234*276,15,'#53ab78',4);
      const meter=hold===null?0:power();disc(42+meter*276,259,8,'#393250');
      if(feedback&&!flight&&hold===null)text(feedback,180,99,18,'#504560');
    };
  }
  function runner() {
    // Ordered positions come from the nested prefab placements in the original three-road map.
    const events=actionCourses.runner[level-1];
    const speed=[5.7,6.5,7.4][level-1],finishLine=events.at(-1)[0]+5;
    let lane=1,visual=1,dist=0,index=0,coins=0,started=false,jumpAt=-5,duckUntil=-5;
    function move(n){started=true;lane=Math.max(0,Math.min(2,lane+n))}
    function jump(){if(done||time-jumpAt<.7)return;started=true;jumpAt=time;duckUntil=-1}
    function duck(){if(done)return;started=true;jumpAt=-5;duckUntil=time+.5}
    action('← Left',()=>move(-1));action('Run',()=>move(0));action('Right →',()=>move(1));
    action('Jump',jump);action('Slide',duck);
    keys({ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowUp:jump,ArrowDown:duck,' ':jump});
    let first=null;
    resetInputs.push(()=>{first=null});
    canvas.onpointerdown=e=>{if(first)return;first={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
    canvas.onpointerup=e=>{
      if(!first||first.id!==e.pointerId)return;
      const dx=e.clientX-first.x,dy=e.clientY-first.y;first=null;
      if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){if(dy<0)jump();else duck()}
      else move(Math.abs(dx)>18?Math.sign(dx):pointerX(e)<180?-1:1);
    };
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(first?.id===e.pointerId)first=null};
    say('Run to the end of the street. Swipe sideways, up to jump or down to slide.');
    const roadX=(l,q)=>180+(l-1)*(12+105*q);
    return dt=>{
      if(started)dist+=dt*speed;
      const air=time-jumpAt, rise=air>=0&&air<.7?Math.sin(air/.7*Math.PI)*59:0;
      const low=time<duckUntil;
      while(index<events.length&&events[index][0]<=dist){
        const [,l,kind]=events[index++];
        if(l!==lane)continue;
        if(kind==='gold'){coins++;burst(roadX(l,.92),202,'#ffe264');sound()}
        else if(kind==='car'||(kind==='fence'&&rise<18)||(kind==='bar'&&!low)){end(false);return}
      }
      box(0,0,W,H,'#9ee7f1');disc(282,45,17,'#fff3c3');
      box(0,99,W,185,'#a5caa4');
      path([[150,99],[210,99],[350,284],[10,284]],'#6c7887');
      for(let j=0;j<4;j++){
        const q=((j+dist/15)%4)/4,sz=20+q*q*107,baseY=99+q*q*143;
        sprite(j%2?'house':'houseB',145-q*q*152-sz*.7,baseY-sz,sz*.72,sz);
        sprite(j%2?'houseB':'house',215+q*q*148,baseY-sz,sz*.72,sz);
      }
      for(let k=0;k<6;k++){
        const q=(((k+dist/6)%6)/6)**1.65;
        for(const l of [.5,1.5])box(roadX(l,q),101+182*q,1+q*3,2+q*8,'#fff4dc');
      }
      for(let j=events.length-1;j>=index;j--){
        const [z,l,kind]=events[j],ahead=z-dist;if(ahead>29)continue;
        const q=(1-ahead/30)**1.8,x=roadX(l,q),y=101+134*q,w=6+43*q;
        if(kind==='gold')sprite('ring',x-w*.20,y-w*.43,w*.4,w*.4);
        else if(kind==='car')sprite('car',x-w*.63,y-w*1.06,w*1.26,w*1.06);
        else if(kind==='bar'){
          box(x-w*.6,y-w*.94,w*.14,w*.94,'#35617a',1);box(x+w*.47,y-w*.94,w*.14,w*.94,'#35617a',1);
          box(x-w*.61,y-w*.95,w*1.23,w*.27,'#ff914f',2);
        }else{box(x-w*.55,y-w*.52,w*1.1,w*.52,'#ed7f52',2);box(x-w*.55,y-w*.42,w*1.1,w*.11,'#fff0a6')}
      }
      visual+=(lane-visual)*Math.min(1,dt*14);
      const dx=roadX(visual,.96),h=low?32:62;
      ctx.save();ctx.globalAlpha=.28;disc(dx,245,13,'#1c3041');ctx.restore();
      sprite(started&&Math.floor(dist*2)%2?'dogRunB':'dogRun',dx-20,246-h-rise,40,h);
      hud(Math.min(Math.floor(dist),Math.ceil(finishLine))+' m / '+Math.ceil(finishLine)+' m   •   GOLD '+coins);
      if(dist>=finishLine)end(true);
    };
  }
  function trapRun() {
    const track=actionCourses.prank[level-1],speed=[108,119,131][level-1];
    const exit=track.at(-1)[0]+125;
    let distance=0,jumping=null,dir=0,facing=1,foothold=null,restoreAt=0,checkpoint=false;
    function leftRight(label,d){
      const b=action(label,()=>{});
      b.onpointerdown=e=>{if(done)return;b.setPointerCapture(e.pointerId);dir=d;facing=d};
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(dir===d)dir=0};
    }
    leftRight('←',-1);leftRight('→',1);
    function jump(){if(done||jumping!==null)return;jumping=time;sound()}
    const jumpButton=action('Jump',jump);jumpButton.onpointerdown=jump;
    canvas.onpointerdown=jump;keys({' ':jump,ArrowUp:jump});
    window.addEventListener('keydown',e=>{if(!done&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();dir=e.key==='ArrowLeft'?-1:1;facing=dir}});
    window.addEventListener('keyup',e=>{if((e.key==='ArrowLeft'&&dir<0)||(e.key==='ArrowRight'&&dir>0))dir=0});
    resetInputs.push(()=>{dir=0});
    say('Hold an arrow to walk. Press Jump with another finger. Reach the door.');
    const flagX=track[Math.floor(track.length/2)][0]-55,fallStarts=new Map();
    function hit(){
      if(checkpoint&&foothold===null){foothold=time;restoreAt=flagX;dir=0;say('Back to the flag. Hold an arrow to continue.')}
      else if(foothold===null)end(false);
    }
    return dt=>{
      if(foothold!==null){if(time-foothold<.32)dt=0;else{distance=restoreAt;jumping=null;foothold=null;fallStarts.clear()}}
      distance=Math.max(0,Math.min(exit,distance+dt*dir*speed));
      if(distance>=flagX&&!checkpoint){checkpoint=true;burst(65,171,'#ffd97c','Checkpoint')}
      let height=0;
      if(jumping!==null){const p=(time-jumping)/.78;if(p>=1)jumping=null;else height=78*4*p*(1-p)}
      box(0,0,W,H,'#d7e8ec');
      for(let i=0;i<5;i++)sprite('cloud',((i*117-distance*.13+560)%560)-80,42+(i%3)*15,72,32);
      for(let i=0;i<6;i++)sprite('tree',((i*93-distance*.48+558)%558)-42,157,40,52);
      const offset=distance-65;
      for(let i=-1;i<9;i++)sprite('ground',i*48-distance%48,211,49,85);
      for(const [pos,kind] of track){
        const x=pos-offset;if(x< -45||x>410)continue;
        if(kind==='gap'){
          box(x-20,209,42,75,'#3e4d63');box(x-20,209,42,5,'#243141');
          if(Math.abs(pos-distance)<19&&height<11)hit();
        }else if(kind==='stone'){
          // An approaching player triggers the falling stone, which becomes solid at ground level.
          if(distance>=pos-105&&!fallStarts.has(pos))fallStarts.set(pos,time);
          const approach=fallStarts.has(pos)?Math.min(1,(time-fallStarts.get(pos))/.52):0;
          const bottom=52+159*approach*approach;
          sprite('stone',x-13,bottom-26,26,26);
          if(Math.abs(pos-distance)<16&&height<22&&bottom>170)hit();
        }else{
          const hover=kind==='jumper'?8*Math.max(0,Math.sin(time*3)):0;
          sprite(kind==='spike'?'enemy':'critter',x-14,186-hover,28,26);
          if(Math.abs(pos-distance)<14&&height<20+hover)hit();
        }
      }
      sprite('checkpoint',flagX-offset,166,23,45);sprite('door',exit-offset-17,152,43,60);
      ctx.save();ctx.translate(65,211-height);ctx.scale(facing,1);sprite('hero',-15,-41,30,41);ctx.restore();
      hud(checkpoint?'CHECKPOINT SAVED':'REACH THE DOOR');
      if(distance>=exit)end(true);
    };
  }
  function stackEscape(){
    const waves=actionCourses.alien[level-1],floorGoal=waves.length;
    let count=0,started=null,jumping=null,walk=null;
    const palette=['#6bbd98','#6ac1d5','#c4a56b','#c495d3'];
    function jump(){
      if(done||walk!==null)return;
      if(started===null){started=time;say('Jump just before a block reaches the tower.');return}
      if(jumping===null)jumping=time;
    }
    action('Start / jump',jump);keys({' ':jump,ArrowUp:jump});canvas.onpointerdown=jump;
    say('Climb the arriving blocks and enter the door at the top.');
    function slab(left,y,width,type,i){
      box(left,y,width,20,palette[i%4],4);
      ctx.save();ctx.globalAlpha=.65;sprite(type==='rocket'?'crate':'block',left,y,width,20);ctx.restore();
    }
    return ()=>{
      sprite('alienSky',0,0,W,H);
      const camera=Math.max(0,count-6)*21,surface=235-count*21+camera;
      box(0,235+camera,W,49,'#283c49');box(0,235+camera,W,5,'#87b286');
      const width=w=>w[2]*(w[0]==='double'?2:1)*8;
      for(let i=0;i<count;i++){const w=width(waves[i]);slab(180-w/2,214-i*21+camera,w,waves[i][0],i)}
      const doorY=235-floorGoal*21+camera;
      sprite(walk===null?'door':'door_open',188,doorY-45,37,45);
      let up=0;
      if(jumping!==null){const p=(time-jumping)/.8;if(p>=1)jumping=null;else up=70*4*p*(1-p)}
      if(started!==null && count<floorGoal){
        const wave=waves[count], [type,dir,,firstSpeed,secondSpeed,delay]=wave;
        const duration=delay*2.4, progress=Math.max(0,Math.min(1,(time-started)/duration));
        const w=width(wave),target=180-w/2,from=dir===1?-w:360;
        let travel=progress;
        if(type==='rocket'){
          const split=.62, boost=secondSpeed/firstSpeed;
          travel=(Math.min(progress,split)+Math.max(0,progress-split)*boost)/(split+(1-split)*boost);
        }
        const x=from+(target-from)*travel;
        if(progress<.22){ctx.save();ctx.translate(dir===1?24:336,surface-25);ctx.scale(dir,1);sprite('warn',-12,-8,24,16);ctx.restore()}
        if(type==='double'){
          const leftEnd=180-w/2;
          slab(-w/2+(leftEnd+w/2)*progress,surface-21,w/2,type,count);
          const rightProgress=Math.min(1,progress*(1+Math.min(.06,Math.abs(secondSpeed/firstSpeed-1))));
          slab(360+(180-360)*rightProgress,surface-21,w/2,type,count);
        }else{
          if((type==='rocket'&&progress>.62)||type==='fast'){const tail=dir===1?x:x+w;
            path([[tail,surface-19],[tail-dir*(13+4*Math.sin(time*30)),surface-11],[tail,surface-6]],'#ff9641')}
          slab(x,surface-21,w,type,count);
        }
        if(progress===1){
          if(up<22){end(false);return}
          burst(178,surface-12,palette[count%4]);sound();count++;jumping=null;started=time+.1;
          say('Landed! '+count+' / '+floorGoal);if(count===floorGoal)walk=time;
        }
      }
      const stride=walk===null?0:Math.min(1,(time-walk)/.48);
      sprite('alien',163+stride*27,surface-41-up,34,41);
      hud('TOWER  '+count+' / '+floorGoal);
      if(walk!==null&&stride===1)end(true);
    };
  }
  const stage = ({pitch:pitchMatch,football:streetFootball,charge:jumpCharge,runner,prank:trapRun,alien:stackEscape})[mode]();
  function frame(now){
    const scale=Math.min(3,window.devicePixelRatio||1);
    const width=Math.max(1,Math.round(canvas.clientWidth*scale));
    if(canvas.width!==width||canvas.height!==Math.round(width*H/W)){
      canvas.width=width;canvas.height=Math.round(width*H/W);
    }
    const dt=(document.hidden||suspended)?0:Math.min(.045,(now-(last||now))/1000);
    last=now;time+=dt;ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    stage(dt);foreground();if(!done)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Each list preserves the order of source track objects or tower waves.
const actionCourses = {"runner":[[[4.1,0,"gold"],[4.1,2,"gold"],[6,1,"fence"],[11,0,"bar"],[11,2,"bar"],[20.0,1,"gold"],[26,2,"fence"],[26.4,0,"gold"],[34.8,1,"gold"],[45.0,1,"gold"],[47.7,2,"gold"],[51,1,"fence"],[65.7,1,"gold"],[66,2,"fence"],[73.8,1,"gold"],[77.9,2,"gold"],[81,1,"bar"]],[[3.6,0,"gold"],[9.0,1,"gold"],[9.5,0,"fence"],[16,1,"bar"],[17.6,2,"car"],[23.0,0,"gold"],[24.7,2,"car"],[31.2,2,"car"],[34.0,0,"gold"],[36,1,"fence"],[36,1,"fence"],[44.4,1,"gold"],[46,1,"car"],[50.4,2,"gold"],[50.5,1,"gold"],[51,0,"car"],[64.0,0,"car"],[65.0,2,"gold"],[65.6,1,"car"],[71,2,"fence"],[74.0,1,"car"],[79.2,2,"gold"]],[[6,2,"gold"],[7.6,0,"gold"],[8.0,1,"gold"],[17.8,2,"car"],[21,1,"fence"],[24.8,2,"car"],[25.7,1,"gold"],[27.2,0,"car"],[34.3,0,"car"],[39.5,2,"gold"],[41.6,2,"gold"],[43.7,1,"gold"],[47.6,0,"gold"],[49.7,1,"fence"],[51.7,2,"car"],[58.1,0,"car"],[58.2,2,"car"],[59.5,0,"gold"],[64.8,2,"car"],[65.1,0,"car"],[70.4,1,"car"],[71.3,2,"car"],[75.0,0,"gold"],[81,0,"fence"],[83.5,0,"gold"],[86,2,"gold"],[96.5,1,"car"],[99.9,0,"gold"],[99.9,2,"gold"],[103.6,1,"car"],[104.1,1,"gold"],[106,0,"fence"],[106,2,"fence"],[110.1,1,"car"],[116.6,1,"car"]]],"prank":[[[175,"spike"],[337,"critter"],[485,"gap"],[658,"gap"],[858,"spike"]],[[165,"spike"],[322,"gap"],[499,"critter"],[657,"critter"],[812,"gap"],[1008,"spike"],[1149,"spike"]],[[170,"gap"],[316,"gap"],[480,"jumper"],[636,"jumper"],[790,"jumper"],[946,"gap"],[1084,"spike"],[1246,"stone"],[1403,"jumper"]]],"alien":[[["normal",-1,8,776,0,0.58],["normal",1,8,859,0,0.55],["normal",1,10,764,0,0.52],["normal",1,8,839,0,0.51],["normal",1,8,834,0,0.6],["normal",1,8,873,0,0.68],["normal",1,10,769,0,0.59],["normal",1,9,860,0,0.52]],[["normal",-1,9,843,0,0.61],["normal",-1,10,856,0,0.61],["normal",-1,7,836,0,0.56],["normal",1,9,828,0,0.48],["normal",1,7,813,0,0.64],["normal",1,9,851,0,0.53],["normal",1,10,885,0,0.58],["normal",1,10,924,0,0.66],["normal",-1,10,869,0,0.52],["normal",-1,9,944,0,0.55]],[["normal",1,10,994,0,0.51],["normal",1,10,919,0,0.53],["double",1,4,866,823,0.6],["double",1,4,871,966,0.58],["double",-1,4,1001,1057,0.54],["double",-1,4,981,942,0.57],["rocket",1,4,635,1360,0.62],["normal",-1,9,900,0,0.5],["normal",1,8,995,0,0.62],["double",-1,4,970,996,0.5],["double",-1,4,882,764,0.52],["rocket",1,4,685,1528,0.5],["fast",-1,5,1270,0,0.49]]]};
