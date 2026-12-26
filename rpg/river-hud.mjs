// Keep the original controls (including their event handlers) in one place per mode.
export function createRiverHud({close,cards}) {
  const $ = s => document.querySelector(s);
  const shell = $('.game-shell'), journal = $('.journal'), actions = $('#actions');
  // Page by slightly less than the viewport, keeping the last line in view at any zoom.
  function pageControls(container,content,bar){
    const nav=document.createElement('nav');
    nav.className='paper-pages';
    nav.innerHTML='<button type="button">‹ 이전</button><span></span><button type="button">다음 ›</button>';
    bar.prepend(nav);
    const [prev,next]=nav.querySelectorAll('button');
    function update(){
      const el=content();
      if(!el||!container.open)return;
      const available=el.clientHeight,max=el.scrollHeight-available;
      nav.hidden=max<2;
      prev.disabled=el.scrollTop<2;
      next.disabled=el.scrollTop>=max-2;
      nav.querySelector('span').textContent=Math.round(100*Math.min(1,(el.scrollTop+available)/el.scrollHeight))+'%';
    }
    for(const [b,d] of [[prev,-1],[next,1]])b.onclick=()=>{
      const el=content();el.scrollTop+=d*Math.max(48,el.clientHeight-50);update();
    };
    container.addEventListener('scroll',update,true);
    container.addEventListener('click',()=>requestAnimationFrame(update));
    const observer=new ResizeObserver(update);
    observer.observe(container);
    new MutationObserver(()=>requestAnimationFrame(update)).observe(container,{attributes:true,attributeFilter:['open','data-reading-mode']});
    container.addEventListener('keydown',e=>{
      if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();(e.key==='PageDown'?next:prev).click();}
    });
  }
  const book=$('#quest-journal');
  const foot=document.createElement('div');book.append(foot);
  pageControls(book,()=>book.querySelector('[data-journal-panel]:not([hidden])'),foot);
  pageControls($('#source-reader'),()=>$('.source-reader-scroll'),$('.source-reader-actions'));
  const closeReader=document.createElement('button');
  closeReader.textContent='읽기 마치기';closeReader.type='button';
  closeReader.onclick=()=>$('#source-reader-close').click();
  $('.source-reader-actions').append(closeReader);
  shell.insertAdjacentHTML('beforeend', `
    <aside id="compass"><div id="route"></div></aside>
    <nav id="dock" aria-label="거리 조작"></nav>
    <div id="notice" role="status" hidden></div>
    <button id="resume" hidden>이어서 보기</button>
    <dialog id="satchel" aria-label="게임 메뉴"><header>게임 메뉴<button id="done">닫기</button></header><section></section>
      <label class="light-option"><input type="checkbox" id="light-graphics">가벼운 화면<span>배경 효과와 해상도를 낮춥니다.</span></label>
      <p class="keys">방향키로 이동 · E 살펴보기 · J 수첩<br>숫자로 선택 · Esc 닫기</p>
    </dialog>`);
  const meta = $('.top-meta'), drawer = $('#satchel section');
  meta.insertAdjacentHTML('beforeend','<button id="trails">의뢰</button><button id="menu" aria-label="더 보기">☰</button>');
  for (const id of ['save','load','release','source-drawer-open','tutorial-replay','settings-open']) drawer.append($('#'+id));
  $('#menu').onclick = () => $('#satchel').showModal();
  $('#done').onclick = () => $('#satchel').close();
  drawer.addEventListener('click', e=>{ if(e.target.closest('button')) $('#satchel').close(); },true);
  $('#dock').append($('#talk'), $('#use'), $('#journal-open'));
  $('#journal-open').textContent = '수첩';
  $('#use').textContent = '살펴보기';
  $('#compass').prepend($('#mission-tracker'),$('#tutorial-card'));
  $('#compass').insertAdjacentHTML('afterbegin','<button type="button" id="fold" aria-expanded="true" aria-label="목표 접기">−</button>');
  $('#fold').onclick=()=>{
    const small=$('#compass').classList.toggle('folded');
    $('#fold').textContent=small?'목표  ＋':'−';
    $('#fold').setAttribute('aria-expanded',String(!small));
    $('#fold').setAttribute('aria-label',small?'목표 펼치기':'목표 접기');
  };
  $('#route').append($('#route-continue'));
  $('.mission-controls').prepend(Object.assign(document.createElement('button'),{id:'notes',textContent:'자세히'}));
  $('#notes').onclick=()=>{
    const expanded = $('#compass').classList.toggle('expanded');
    $('#notes').textContent = expanded?'접기':'자세히';
  };
  journal.insertAdjacentHTML('afterbegin','<div id="strip"><button id="back-page" aria-label="이전 쪽">‹</button><span id="pages"></span><button id="forward-page" aria-label="다음 쪽">›</button><button id="dismiss" aria-label="창 닫기">×</button></div>');
  $('#strip').prepend($('#headline'));
  $('#strip').before($('#dialogue-speaker'));
  $('#journal-text').after(Object.assign(document.createElement('p'),{id:'line'}));
  let index=0, message='', timer, open=false;
  $('#line').before(Object.assign(document.createElement('div'),{id:'reader-voice',hidden:true}));
  const voices=new Map(cards.map(c=>[c.displayNameKo.split(' ')[0],c]));
  const narrow=()=>innerWidth<680 || innerHeight<530;
  function chunks() {
    const limit=narrow()? (innerHeight<480?60:104):186;
    const lines=[];
    const sections=message.trim().split(/\n+(?=[가-힣]{2,10} · )/);
    for(let section of sections){
      const name=section.match(/^([가-힣]{2,10}) · /)?.[1];
      const voice=voices.get(name);
      let rest=voice?section.slice(name.length+3):section;
      while (rest.length>limit) {
      let at = Math.max(rest.lastIndexOf('. ',limit),rest.lastIndexOf('\n',limit),rest.lastIndexOf('? ',limit));
      if(at<limit*.52) at=rest.lastIndexOf(' ',limit);
      if(at<limit*.52) at=limit-1;
        lines.push({line:rest.slice(0,at+1),voice,name}); rest=rest.slice(at+1).trim();
      }
      lines.push({line:rest,voice,name});
    }
    return lines;
  }
  function paginate() {
    if (!open) return;
    const lines=chunks(), roster=actions.classList.contains('roster-options');
    const puzzle=actions.matches('.type-setter-active,.timeline-puzzle-active') || !!actions.querySelector(':scope > :not(button,form)');
    const buttons=[...actions.querySelectorAll(':scope > button')];
    const count=puzzle?Math.max(1,buttons.length):innerHeight<480?2:narrow()?(innerHeight<720?3:4):roster?(innerHeight<760?6:8):6;
    const total=lines.length-1+Math.max(1,Math.ceil(buttons.length/count));
    index=Math.max(0,Math.min(total-1,index));
    const page=index-lines.length+1;
    const {line,voice,name}=lines[Math.min(index,lines.length-1)];
    $('#line').textContent=line;
    const speaker=$('#reader-voice');
    speaker.hidden=!voice||!$('#dialogue-speaker').hidden;
    if(!speaker.hidden){
      const portrait=new Image();
      portrait.src='./rpg/'+voice.portrait.file;portrait.alt='';
      speaker.replaceChildren(portrait,name);
    }
    $('#pages').textContent=total>1?(index+1)+' / '+total:'';
    $('#back-page').hidden=index===0;
    $('#forward-page').hidden=index===total-1;
    $('#forward-page').textContent=page<0?'계속  ›':'다음  ›';
    actions.classList.toggle('await-line',page<0);
    for(const [i,button] of buttons.entries()) button.classList.toggle('offpage',Math.floor(i/count)!==page);
    journal.scrollTop=0;
  }
  new MutationObserver(paginate).observe(actions,{childList:true});
  window.addEventListener('resize',paginate);
  $('#forward-page').onclick=()=>{index++;paginate();};
  $('#back-page').onclick=()=>{index--;paginate();};
  $('#dismiss').onclick=close;
  $('#resume').onclick=()=>{open=true;shell.classList.add('reading');$('#resume').hidden=true;paginate();};
  function hide() {
    if(!open)return;
    open=false; shell.classList.remove('reading');
    $('#resume').hidden=!actions.children.length || actions.matches('.roster-options,.history-event-options')||$('#headline').textContent==='거리의 의뢰';
    $('#mission-tracker').hidden=document.body.classList.contains('literary-world')&&!shell.classList.contains('episode');
  }
  function present(title,text) {
    message=String(text??''); index=0;
    $('#resume').click();
    $('#compass').classList.remove('expanded'); $('#notes').textContent='자세히';
    $('#notice').hidden=true;
  }
  function notice(text) {
    clearTimeout(timer);
    const toast=$('#notice');
    toast.textContent=text; toast.hidden=!text || /^(직접 말하거나|AI 연결이 필요|대화 기록을 남기고)/.test(text);
    timer=setTimeout(()=>{toast.hidden=true;},3500);
  }
  document.addEventListener('keydown',e=>{
    if(e.isComposing || e.target.matches('input,textarea') || $('dialog[open]') || document.body.matches('.learning-active,.ending-active'))return;
    if(open){
      let target;
      if(e.key==='Escape') target=$('#dismiss');
      if((e.key===' '||e.key==='Enter'||e.key.toLowerCase()==='e')&&!$('#forward-page').hidden&&!e.target.matches('button:focus-visible'))target=$('#forward-page');
      if(/^[1-8]$/.test(e.key))target=actions.querySelectorAll(':scope>button:not(.offpage)')[+e.key-1];
      if(target){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)target.click();}
    }
  },true);
  return {hide,present,notice,get open(){return open;}};
}
