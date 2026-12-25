(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const root = document.documentElement;
  const theme = $('#theme'), toggle = $('#hamburger'), nav = $('#main-nav');
  const contact = $('#contact'), viewer = $('#viewer');
  const sections = $$('#main-nav a').map(link=>[link,$(link.hash)]);
  function themeName() {
    const label = root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    theme.title = label;
    theme.setAttribute('aria-label',label);
  }
  themeName();
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    themeName();
    try {localStorage.setItem('ml-theme', root.dataset.theme)} catch {}
  };
  function menu(on) {
    nav.classList.toggle('open',on);
    toggle.setAttribute('aria-expanded',String(on));
  }
  toggle.onclick = () => menu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{
    if(!toggle.contains(e.target)) menu(false);
    if(!contact.contains(e.target)) contact.open = false;
    const anchor=e.target.closest('a[href^="#paper-"]');
    if(anchor && $(anchor.hash)?.hidden) filter('all');
  });
  document.addEventListener('focusin',e=>{
    if(!contact.contains(e.target)) contact.open=false;
    if(!nav.contains(e.target) && !toggle.contains(e.target)) menu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return;
    if(contact.open) {contact.open = false; $('summary').focus()}
    if(nav.classList.contains('open')) {menu(false); toggle.focus()}
  });
  let copyTimer;
  $$('[data-copy]').forEach(button => {
    button.onclick=async()=>{
      const link=button.previousElementSibling;
      let ok=false;
      try {await navigator.clipboard.writeText(link.textContent);ok=true}
      catch {
        const range=document.createRange();
        range.selectNodeContents(link);
        const selected=window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        try {ok=document.execCommand('copy')}catch {}
        if(ok) selected.removeAllRanges();
      }
      clearTimeout(copyTimer);
      $$('[data-copy] use').forEach(icon=>icon.setAttribute('href','#i-copy'));
      if(ok) button.querySelector('use').setAttribute('href','#i-check');
      $('#copy-status').textContent=ok?'Email copied.':'Address selected. Copy it with your device’s copy command.';
      copyTimer=setTimeout(()=>{$('#copy-status').textContent='';button.querySelector('use').setAttribute('href','#i-copy')},2300);
    };
  });
  const news=$('#news-toggle'), timeline=$('#timeline');
  const rail=$('.news-rail'), thumb=rail.querySelector('span');
  let syncRail;
  // Use a visible thumb even on devices that hide native scrollbars.
  if(window.ResizeObserver && window.PointerEvent) {
    timeline.classList.add('has-rail');
    let travel=0, range=0, grab=0;
    function moveThumb(){
      const part=range ? Math.max(0,Math.min(1,timeline.scrollTop/range)) : 0;
      thumb.style.transform='translateY('+(travel*part)+'px)';
    }
    function measure(){
      const height=timeline.clientHeight;
      range=timeline.scrollHeight-height;
      rail.hidden=range<1;
      const size=Math.max(32,height*height/timeline.scrollHeight);
      travel=height-size;
      thumb.style.height=size+'px';
      moveThumb();
    }
    const resize=new ResizeObserver(measure);
    syncRail=measure;
    resize.observe(timeline);
    $$('.year-group').forEach(group=>resize.observe(group));
    timeline.addEventListener('scroll',moveThumb,{passive:true});
    function drag(event) {
      if (!rail.hasPointerCapture(event.pointerId) || travel<=0) return;
      const y=event.clientY-rail.getBoundingClientRect().top-grab;
      timeline.scrollTop=range*y/travel;
    }
    rail.onpointerdown=event=>{
      if(event.button!==0 || !event.isPrimary) return;
      const rect=thumb.getBoundingClientRect();
      grab=event.clientY>=rect.top && event.clientY<=rect.bottom ? event.clientY-rect.top : rect.height/2;
      rail.setPointerCapture(event.pointerId);
      drag(event);
    };
    rail.onpointermove=drag;
    rail.addEventListener('wheel',event=>{
      if(event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      timeline.scrollTop+=event.deltaY*[1,20,timeline.clientHeight][event.deltaMode];
    },{passive:false});
    measure();
  }
  news.onclick=()=>{
    const show=timeline.classList.toggle('more');
    timeline.scrollTop=0;
    syncRail?.();
    news.setAttribute('aria-expanded',String(show));
    news.querySelector('span').textContent=show?'Collapse':'Expand all';
    highlight();
  };
  const buttons=$$('.filters button'), papers=$$('.paper');
  function filter(kind) {
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
    let n=0;
    papers.forEach(p=>{
      p.hidden=kind!=='all' && kind!==p.dataset.kind;
      p.classList.toggle('first',!p.hidden && n===0);
      if(!p.hidden) n++;
    });
    const status=$('#number');
    const empty=kind==='preprint' && n===0;
    status.classList.toggle('sr-only',!empty);
    status.textContent=empty ? 'No preprints yet.' : n+(n===1?' publication shown':' publications shown');
    highlight();
  }
  buttons.forEach(btn=>btn.onclick=()=>filter(btn.dataset.kind));
  window.addEventListener('hashchange',()=>{
    const paper=papers.find(p=>'#'+p.id===location.hash);
    if(paper?.hidden){filter('all'); paper.scrollIntoView()}
  });
  $$('.figure').forEach(figure=>figure.onclick=()=>{
    const pic=figure.querySelector('img');
    $('#caption').textContent=figure.closest('article').querySelector('h3').textContent;
    $('.zoom img').src=pic.src;
    $('.zoom img').alt=pic.alt;
    viewer.showModal();
    $('.zoom').scrollLeft=0;
  });
  $('#viewer button').onclick=()=>viewer.close();
  viewer.addEventListener('click',e=>{
    const b=viewer.getBoundingClientRect();
    if(e.target===viewer && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) viewer.close();
  });
  function highlight() {
    const cutoff=$('.mast').offsetHeight+Math.min(130,innerHeight*.16);
    let active=0;
    sections.forEach(([,element],i)=>{if(element.getBoundingClientRect().top<=cutoff)active=i});
    if(Math.ceil(scrollY+innerHeight)>=root.scrollHeight-1)active=sections.length-1;
    sections.forEach(([link],i)=>{
      if(i===active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  let queued=false;
  const update=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;highlight()})}};
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  window.addEventListener('load',update);
  highlight();
})();
