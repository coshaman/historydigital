import {riverStories,riverSources,chapterUrl} from '../data/river-stories.mjs';
import {nextGuidedWalkStep} from './quest-guidance.mjs';

const delta={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function adjacent(p,d){const [x,y]=delta[d];return {x:p.x+x,y:p.y+y};}
function floor(map,p){
  return p.x>0&&p.x<map.width-1&&p.y>0&&p.y<map.height-1&&
    map.layers.find(l=>l.name==='Collision').data[p.y*map.width+p.x]===0;
}
function nearest(map,point){
  let best=null;
  for(let y=1;y<map.height-1;y++) for(let x=1;x<map.width-1;x++)
    if(floor(map,{x,y})&&(!best||distance(point,{x,y})<distance(point,best)))best={x,y};
  return best;
}
export function episodeMaps(maps){
  const id='raskolnikov-tavern';
  const bar=structuredClone(maps[id]);
  const grid=bar.layers.find(l=>l.name==='Collision');
  for(let y=1;y<bar.height-1;y++)for(let x=1;x<bar.width-1;x++)
    grid.data[y*bar.width+x]=Number(y<6||y===9&&x>=3&&x<=5||y===12&&x>=15&&x<=19||y===15&&x>=6&&x<=9);
  return {...maps,[id]:bar};
}
export function setStage(run,maps){
  const scene=riverStories[run.id].steps[run.step],map=maps[scene.map];
  const target=nearest(map,scene);
  const pos=run.map===scene.map && distance(run.pos,target)>3 ? run.pos :
    nearest(map,{x:target.x<map.width/2?map.width-4:3,y:map.height<10?3:12});
  const guard=nearest(map,{x:pos.x<target.x?pos.x+4:pos.x-4,y:pos.y-4});
  Object.assign(run,{pos,target,guard,map:scene.map,turn:0,facing:'down',origin:pos,guardStart:guard});
  return run;
}
export function freshRun(id,maps){
  return setStage({id,step:0,flags:{},log:[],caught:0},maps);
}
function projection(run,map){
  return {world:{currentMapId:map.mapId},hosts:{},player:{position:run.pos}};
}
function advanceNpc(map,from,to){
  const route=nextGuidedWalkStep(projection({pos:from},map),map,{...to,mapId:map.mapId,kind:'ground'});
  return route.direction?adjacent(from,route.direction):from;
}
export function advanceRun(run,map,direction){
  const scene=riverStories[run.id].steps[run.step];
  const next=adjacent(run.pos,direction);
  if(!floor(map,next))return 'wall';
  run.facing=direction;run.pos=next;run.turn++;
  if(scene.flee && run.turn%2 && run.turn<=18){
    const x=run.target.x<12?3:map.width-3;
    run.target=advanceNpc(map,run.target,{x,y:run.turn<9?16:9});
  }
  if(scene.pursuer && run.turn%3!==0){
    run.guard=advanceNpc(map,run.guard,run.pos);
    if(distance(run.guard,run.pos)<=1 && distance(run.pos,run.target)>1){
      run.caught++;run.turn=0;run.pos=run.origin;run.guard=run.guardStart;
      return 'caught';
    }
  }
  return 'walk';
}
export function conclusion(run){
  const f=run.flags;
  if(run.id==='crime')return (f.friend?'소냐와 리자베타가 마주 앉던 방이 떠올랐다.':'소냐가 나사로의 이름을 읽던 목소리가 문득 귀에 되살아났다.')+
    (f.pride?' 그 방에서 나는 끝끝내 내 얘기만 했다. 오늘은 이 사람이 어떻게 겨울을 났는지 묻고 싶었다.':' 그날 내 말을 다 듣고도 소냐는 내 손을 놓지 않았다. 오늘은 내가 먼저 그 손을 잡았다.')+
    (f.letter?' 편지는 다시 접어 가슴에 넣었다.':'');
  if(run.id==='bread')return (f.share?'올가와 빵을 나눠 먹었다.':'빵은 찬장에 넣어 두었다.')+(f.bread===2?' 한 덩이는 내일 아침 몫이다.':' 주머니는 비었지만 방 안에 빵 냄새가 가득했다.');
  if(run.id==='press')return f.trust?'두 사람이 밤새 부어 만든 새 활자로 아침판을 찍었다.':'작은 활자로 제목을 짜자 첫 면에 한 줄이 더 들어갔다.';
  if(run.id==='purse')return (f.escort?'스테판은 직접 봉투를 돌려주었다. ':'소년은 문밖에 숨어 있었다. ')+(f.trust?'아버지 몫까지 여덟 봉투가 부두로 돌아갔다.':'일곱 봉투가 나갔다. 소년의 아버지는 부두에 남았다.');
  return f.trust?'여관 부엌에서 이반과 늦은 저녁을 먹었다.':'모자를 돌리자 창가에서 동전이 하나둘 날아왔다.';
}

// An episode owns only its cast and its clock. Never move an 1840s resident into the novel.
export function riverPlay({getState,maps,cards,renderer,hud,save,refresh,requestRender,readSource}){
  maps=episodeMaps(maps);
  const $=s=>document.querySelector(s),shell=$('.game-shell');
  const memory=()=>getState().player.river??={runs:{},active:null};
  const current=()=>getState().player.river?.runs[getState().player.river.active];
  const card=id=>cards.find(c=>c.id===id);
  const story=()=>riverStories[current().id],stage=()=>story().steps[current().step];
  let timer,approach,moveTime=0,replyOpen=false;
  const stop=()=>{clearTimeout(timer);timer=null;};
  function resetView(){
    $('.lower').classList.remove('is-talking');
    $('#dialogue-speaker').hidden=true;$('#dialogue-history').hidden=true;
    $('#actions').className='actions';$('#actions').replaceChildren();
  }
  function panel(title,line,items,portrait){
    stop();resetView();
    if(portrait){
      $('.lower').classList.add('is-talking');$('#dialogue-speaker').hidden=false;
      $('#dialogue-portrait').src='./rpg/'+card(portrait).portrait.file;
      $('#dialogue-portrait').alt=title;$('#dialogue-speaker-name').textContent=title;
    }
    $('#headline').textContent=title;$('#journal-text').textContent=line;
    for(const {label,run,detail} of items){
      const b=document.createElement('button');b.type='button';b.textContent=label;
      if(detail){const small=document.createElement('small');small.textContent=detail;b.append(small);}
      b.onclick=run;$('#actions').append(b);
    }
    hud.present(title,line);requestRender();
  }
  function field(){
    replyOpen=false;resetView();hud.hide();sync();
  }
  function leave(){
    stop();clearTimeout(approach);replyOpen=false;
    memory().active=null;save();shell.classList.remove('episode');$('#story-go').hidden=true;$('#story-journal').hidden=true;
    resetView();hud.hide();refresh();
  }
  function board(){
    panel('거리의 의뢰','',Object.entries(riverStories).filter(([id])=>id!=='crime').map(([id,s])=>{
      const r=memory().runs[id];
      return {label:s.title+(r?.done?'  ✓':r?'  · 이어서':''),detail:s.intro,run:()=>start(id)};
    }));
  }
  function offers(){
    const state=getState();
    if(state.world.activeRealm||state.historicalSession||state.endingId||current())return [];
    return Object.entries(riverStories).flatMap(([id,job])=>{
      if(id==='crime'||state.player.river?.runs[id]?.done)return [];
      const person=state.hosts[job.steps[0].sprite];
      if(!person?.historicalAliveAndPresent||person.mapId!==state.world.currentMapId||person.id===state.player.embodiment)return [];
      return [{...person.position,id,name:job.title,text:'!  '+job.steps[0].who,color:'#b1f4df'}];
    });
  }
  function start(id){
    memory().active=id;
    if(!current()||current().done){
      const replay=!!current();
      memory().runs[id]={...freshRun(id,maps),replay};
    }
    sync();save();
    const r=current();
    panel(story().title,r.log.length?r.log.at(-1).reply:story().intro,[
      {label:stage().task,run:field},
      ...(id==='crime'?[{label:'술집 장면 원문과 번역',run:readSource}]:[]),
      {label:'거리로 돌아가기',run:leave}]);
  }
  function sync(){
    const r=current();
    if(!r)return;
    const s=stage();shell.classList.add('episode');
    $('#story-go').hidden=false;$('#story-journal').hidden=false;
    $('#mapname').textContent=s.place;$('#bodyname').textContent=card(story().lead).displayNameKo;
    $('#mission-tracker').hidden=false;$('#mission-title').textContent=story().title;
    $('#mission-progress').textContent=(r.step+1)+' / '+story().steps.length;
    $('#mission-action').textContent=s.task;
    $('#mission-walk').hidden=false;
    $('#mission-walk').textContent=timer?'멈추기':distance(r.pos,r.target)<=1?'지금 살펴보기':s.pursuer?'길목까지 달리기':'다가가기';
    $('#calendar-date').textContent=r.id==='crime'?'도스토옙스키 · 1866':getState().world.date;
    $('#story-go').textContent='나가기';
    requestRender();
    clearTimeout(approach);
    if(s.approach&&!hud.open&&distance(r.pos,r.target)>1)approach=setTimeout(()=>{
      if(document.hidden||hud.open||$('dialog[open]'))return sync();
      r.target=advanceNpc(maps[s.map],r.target,r.pos);sync();
      if(distance(r.pos,r.target)<=1)interact();
    },400);
  }
  function draw(time){
    const r=current(),s=stage(),map=maps[s.map],cast=[],hosts={};
    const add=(id,position,name,facing='down')=>{
      const c=card(id);
      hosts[id]={id,mapId:s.map,position,historicalAliveAndPresent:true,facing};
      cast.push({...c,displayNameKo:name||c.displayNameKo});
    };
    add(story().lead,r.pos,null,r.facing);
    if(s.sprite)add(s.sprite,r.target,s.who,r.pos.x<r.target.x?'left':'right');
    if(s.map==='raskolnikov-tavern'){
      add('innkeeper_irina',{x:11,y:6},'주인');
      add('student_vasily',{x:4,y:10},'학생','up');
      add('porter_gavrila',{x:18,y:13},'짐꾼','left');
    }
    if(s.pursuer)add(s.pursuer,r.guard,'!',r.guard.x>r.pos.x?'left':'right');
    if(s.companion)add(s.companion,nearest(map,{...r.pos,x:r.pos.x-1}));
    const base=getState();
    const view={...base,world:{...base.world,currentMapId:s.map,livingEventStates:{},date:r.id==='crime'?'1866-07-01':base.world.date},
      player:{...base.player,embodiment:story().lead,position:r.pos},hosts};
    const marks=[];
    if(s.approach&&!hud.open&&distance(r.pos,r.target)>2)
      marks.push({...r.target,text:r.id==='crime'?'실례합니다.':r.id==='purse'?'파벨!':'학생 양반!'});
    if(!s.sprite)marks.push({...r.target,text:s.search?'바퀴 자국':s.place});
    if(s.pursuer)marks.push({...r.guard,text:'추적 중',color:'#ffa591'});
    renderer.draw(view,map,time,moveTime,{cast,marks,pinned:true,dialogueActive:hud.open,target:{mapId:s.map,...r.target,npcId:s.sprite}});
  }
  function move(d){
    if(hud.open)return;
    const result=advanceRun(current(),maps[stage().map],d);
    if(result==='caught'){
      stop();
      panel('길목이 막혔다','뒤따라온 발소리가 바로 등 뒤에서 멎었다. 이번에는 반대편으로 돌아가자.',[{label:'다시 달리기',run:field},{label:'잠시 나가기',run:leave}]);
    }else if(result==='wall')stop();
    else moveTime=performance.now();
    sync();
    return result;
  }
  function walk(point){
    if(timer){stop();sync();return;}
    if(hud.open)return;
    const r=current(),map=maps[r.map];
    const go=()=>{
      timer=null;
      if(hud.open||!current()||document.hidden||$('dialog[open]')){sync();return;}
      const target=point??r.target;
      const next=nextGuidedWalkStep(projection(r,map),map,{...target,mapId:r.map,kind:point?'ground':'object'});
      if(!next.direction){
        if(!point&&distance(r.pos,r.target)<=1)interact();
        else if(next.status==='BLOCKED')hud.notice('그쪽은 막혀 있습니다.');
        sync();return;
      }
      if(move(next.direction)==='walk'){timer=setTimeout(go,135);sync();}
    };
    go();
  }
  function finish(){
    const r=current(),f=r.flags;
    r.done=true;
    if(r.id!=='crime'&&!r.replay){
      const actor=getState().hosts[story().lead];
      const net=(f.pay||0)-(f.cost||0);
      if(actor?.money&&Number.isFinite(actor.money.amount)){
        const before=actor.money.amount;
        actor.money.amount=Math.max(0,before+net);
        r.balance=actor.money.amount-before;
      }
      if(actor){
        actor.situationNotes??=[];
        actor.situationNotes.push(story().title+' · '+conclusion(r));
      }
    }
    const result=conclusion(r);
    memory().active=null;save();memory().active=r.id;
    replyOpen=true;
    panel(story().title+' · 끝',result+(r.balance?'\n'+card(story().lead).displayNameKo+'  '+(r.balance>0?'+':'')+r.balance+' 코페이카':''),[
      {label:'거리로 돌아가기',run:leave},{label:'내가 지나온 길',run:journal}
    ]);
  }
  function interact(){
    if(hud.open)return;
    stop();
    const r=current(),s=stage();
    if(r.done)return leave();
    if(distance(r.pos,r.target)>1){hud.notice(s.task+' · '+distance(r.pos,r.target)+'칸');return;}
    if(s.search&&!r.found){
      panel('바퀴 자국','바퀴가 지나간 두 줄 사이에 금속 조각이 세 개나 박혀 있다.',[
        {label:'둥근 조각',run:()=>hud.notice('구멍이 둘 뚫린 단추다.')},
        {label:'검게 물든 네모난 조각',run:()=>{r.found=true;field();interact();}},
        {label:'길쭉한 조각',run:()=>hud.notice('말발굽에 박는 못이다.')}]);return;
    }
    const prior=s.chapter===14&&r.flags.daughter?'그날 술집에서 딸 이야기를 하던 사내다.\n':s.chapter===30&&r.flags.read?'소냐는 어제 읽어 준 대목에 손가락을 끼우고 책을 덮었다.\n':'';
    const choices=[...s.choices];
    if(s.chapter===14&&r.flags.child)choices.push({label:'폴랴를 불러 줘요. 내가 옮길 테니.',reply:'폴랴는 나를 알아보았다. 아버지가 숨을 거둔 뒤, 그 아이가 계단을 뛰어 내려와 또 내 소매를 붙들었다.',flags:{polya:true}});
    if(s.chapter===33&&r.flags.watched)choices.push({label:'그날 안뜰의 문지기를 만나셨소?',reply:'어느 날이라고는 묻지 않겠소. 그런데 그 얘기를 먼저 꺼내시다니… 역시 찾아오길 잘했군.',flags:{slip:true}});
    if(s.chapter===39&&s.map==='police-station'&&r.flags.slip)choices.unshift({label:'포르피리는 이미 압니다. 내가 죽였습니다.',reply:'일리야 페트로비치가 의자에서 일어났다. 나는 이번에는 두 사람의 이름을 빠짐없이 말했다.'});
    panel(s.who,prior+s.line,choices.map(option=>({label:option.label,run:()=>{
      Object.assign(r.flags,option.flags);
      r.log.push({who:s.who,line:s.line,label:option.label,reply:option.reply,chapter:s.chapter});
      const last=r.step===story().steps.length-1;
      if(!last){r.step++;setStage(r,maps);save();}
      replyOpen=true;
      panel(s.who,option.reply,[{label:last?'끝맺음':stage().task,run:last?finish:field}],s.sprite);
      if(!last)sync();
    }})),s.sprite);
  }
  function journal(){
    replyOpen=false;
    const r=current(),s=stage();
    panel(story().title,r.done?conclusion(r):s.place+' · '+s.task,[
      {label:r.done?'거리로 돌아가기':'계속하기',run:r.done?leave:field},
      ...(s.chapter?[{label:'원작 · '+riverSources.crime.chapters[s.chapter],run:()=>window.open(chapterUrl(s.chapter),'_blank','noopener,noreferrer')}]:[]),
      ...r.log.map(l=>({label:l.who+' · '+l.label,run:()=>panel(l.who,l.line+'\n\n'+l.reply,[{label:'수첩으로',run:journal}])})),
      ...(!r.done?[{label:'저장하고 나가기',run:leave}]:[])
    ]);
  }
  $('#dock').insertAdjacentHTML('beforeend','<button hidden id="story-journal">수첩</button><button hidden id="story-go">나가기</button>');
  $('#story-go').onclick=leave;$('#story-journal').onclick=journal;
  document.addEventListener('click',e=>{
    if(!current()||e.target.closest('dialog'))return;
    const target=e.target.closest('button,canvas');
    if(!target)return;
    const handlers={world:()=>{
      const p=renderer.tileAt(e.offsetX,e.offsetY);
      if(p)walk(distance(p,current().target)<=1?null:p);
    },use:interact,'mission-walk':()=>walk(null),dismiss:()=>replyOpen?$('#actions button').click():current().done?leave():field()};
    const fn=target.dataset.move?()=>{stop();move(target.dataset.move);}:handlers[target.id];
    if(fn){e.stopImmediatePropagation();fn();}
  },true);
  window.addEventListener('keydown',e=>{
    if(!current()||$('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
    const key=e.key.toLowerCase();
    if(hud.open&&(/^[1-8]$/.test(key)||key===' '||key==='escape'))return;
    e.stopImmediatePropagation();
    if(key==='tab'||key==='enter'&&e.target.matches('button'))return;
    e.preventDefault();if(hud.open)return;
    stop();
    const d=({arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'})[key];
    if(d)move(d);
    else if(key==='e'||key==='enter')interact();
    else if(key==='j'||key==='escape')journal();
  },true);
  return {start,board,offers,draw,sync,active:()=>Boolean(current()),current};
}
