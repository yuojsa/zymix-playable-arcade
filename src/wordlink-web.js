// Browser edition of the existing Cocos PlayableGame. Called before the scene starts.
function configureWordLink(Game, Phase, extraLevels) {
  const prototype=Game.prototype;
  const originalLoad=prototype.onLoad;
  const originalEnter=prototype.enterLevel;
  const storageKey='zymix-wordlink-web-stage-v2';
  const picker=document.querySelector('#word-level');
  function save(index){try{localStorage.setItem(storageKey,String(index))}catch{}}
  function startingIndex(count){
    let value=Number(location.hash.match(/^#level-([1-9])$/)?.[1])-1;
    if(!Number.isInteger(value))try{value=Number(localStorage.getItem(storageKey))}catch{}
    return Number.isInteger(value)&&value>=0&&value<count?value:0;
  }
  function switchLevel(index){
    save(index);location.replace('#level-'+(index+1));location.reload();
  }
  prototype.onLoad=function(){
    this.levels=this.levels.concat(extraLevels);
    originalLoad.call(this);
    picker.replaceChildren();
    this.data.forEach((_,i)=>picker.add(new Option('关卡 '+(i+1)+' / '+this.data.length,String(i))));
    picker.onchange=()=>switchLevel(Number(picker.value));
  };
  function connectPointerWheel(game){
    if(!window.PointerEvent)return;
    const wheel=game.wheel,canvas=document.querySelector('#GameCanvas'),root=cc.Canvas.instance.node;
    const events=cc.Node.EventType;
    // Cocos still owns its HUD and popups. Only the wheel uses browser pointer capture.
    for(const [event,fn] of [[events.TOUCH_START,wheel.onTouchStart],[events.TOUCH_MOVE,wheel.onTouchMove],[events.TOUCH_END,wheel.onTouchEnd],[events.TOUCH_CANCEL,wheel.onTouchEnd]]){
      root.off(event,fn,wheel);
    }
    let active=null;
    function toEvent(e){
      const r=canvas.getBoundingClientRect(),size=cc.view.getVisibleSize(),origin=cc.view.getVisibleOrigin();
      const point=cc.v2(origin.x+(e.clientX-r.left)*size.width/r.width,origin.y+(r.bottom-e.clientY)*size.height/r.height);
      return {getLocation:()=>point};
    }
    function down(e){
      if(active!==null||!wheel.interactable||game.paused||game.popup.isOpen||e.button!==0)return;
      wheel.onTouchStart(toEvent(e));
      if(wheel.isDragging){active=e.pointerId;canvas.setPointerCapture(active);}
    }
    function move(e){
      if(e.pointerId!==active)return;
      for(const sample of (e.getCoalescedEvents?.()||[]))wheel.onTouchMove(toEvent(sample));
      wheel.onTouchMove(toEvent(e));
    }
    function end(e){
      if(e.pointerId!==active)return;
      move(e);active=null;wheel.onTouchEnd();
    }
    function cancel(e){
      if(active===null||(e.pointerId!==undefined&&e.pointerId!==active))return;
      active=null;const enabled=wheel.interactable;wheel.interactable=false;
      wheel.onTouchEnd();wheel.interactable=enabled;wheel.clearPreview();
    }
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',cancel);
    canvas.addEventListener('lostpointercapture',cancel);window.addEventListener('blur',cancel);
    game.detachPointerWheel=()=>{
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',cancel);
      canvas.removeEventListener('lostpointercapture',cancel);window.removeEventListener('blur',cancel);
    };
  }
  const originalDestroy=prototype.onDestroy;
  prototype.onDestroy=function(){this.detachPointerWheel?.();originalDestroy?.call(this)};
  prototype.start=function(){
    connectPointerWheel(this);
    const index=startingIndex(this.data.length);
    this.updateHintLabel();
    if(!index){this.startTutorial();return}
    this.wheel.showTip(false);this.hud.collapseBanner();this.startLevel(index);
  };
  prototype.enterLevel=function(index){
    originalEnter.call(this,index);this.extrasFound=[];picker.value=String(index);save(index);
    if(location.hash)history.replaceState(null,'','#level-'+(index+1));
  };
  prototype.onTrialInfo=function(){
    if(this.popup.isOpen)return;
    this.pause();
    this.popup.show({title:'连线拼词',desc:'从一个字母划向下一个字母，拼出填字盘里的所有单词。每个字母块在同一个词里只能用一次。',primary:'继续游戏',onPrimary:()=>this.popup.hide(()=>this.resume())});
  };
  prototype.finishTrial=function(){
    this.phase=Phase.Ended;
    this.popup.show({title:'全部关卡通关！',desc:'已完成 '+this.data.length+' 关',info:'用时 '+this.formatTime(this.playSeconds),stars:true,primary:'从第一关再玩',secondary:'回到游戏列表',onPrimary:()=>switchLevel(0),onSecondary:()=>location.assign('../index.html')});
  };
}
