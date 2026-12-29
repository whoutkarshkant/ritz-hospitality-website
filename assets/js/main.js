
(function(){
  /* back-to-top crown seal + hairline gold scroll progress under the header */
  var nav=document.querySelector('nav'),
      toTop=document.getElementById('toTop'),
      progress=document.getElementById('scrollProgress'),
      hero=document.querySelector('.hero'),
      reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)'),
      ticking=false,
      /* dwell fade: once the guest settles on a section, the seal recedes
         so it is not mistapped; any scroll or nearby touch wakes it */
      idleTimer=null, IDLE_MS=2800;
  function scheduleIdle(){
    window.clearTimeout(idleTimer);
    if(!toTop.classList.contains('is-visible')) return;
    idleTimer=window.setTimeout(function(){
      /* never fade under a hovering pointer or keyboard focus */
      if(toTop.matches(':hover')||document.activeElement===toTop){ scheduleIdle(); return; }
      toTop.classList.add('is-idle');
    },IDLE_MS);
  }
  function wakeToTop(){
    toTop.classList.remove('is-idle');
    scheduleIdle();
  }
  function updateScroll(){
    ticking=false;
    var y=window.scrollY||window.pageYOffset,
        max=document.documentElement.scrollHeight-window.innerHeight;
    progress.style.transform='scaleX('+(max>0?Math.min(1,Math.max(0,y/max)):0)+')';
    /* appear only once the hero is behind the guest */
    var pastHero=hero ? y>hero.offsetTop+hero.offsetHeight-160 : y>600;
    toTop.classList.toggle('is-visible',pastHero);
    /* the header slims once the hero has passed beneath it; the threshold
       is fixed (not the live header height) so it cannot flicker at the seam */
    nav.classList.toggle('is-slim',hero ? y>=hero.offsetTop+hero.offsetHeight-72 : y>600);
    if(pastHero){ wakeToTop(); }
    else{ toTop.classList.remove('is-idle'); window.clearTimeout(idleTimer); }
  }
  function onScroll(){
    if(!ticking){ ticking=true; window.requestAnimationFrame(updateScroll); }
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  /* a touch or pointer arriving near the seal wakes it before the tap lands */
  function wakeIfNear(e){
    if(!toTop.classList.contains('is-visible')) return;
    var r=toTop.getBoundingClientRect(), pad=72;
    if(e.clientX>=r.left-pad&&e.clientX<=r.right+pad&&
       e.clientY>=r.top-pad&&e.clientY<=r.bottom+pad) wakeToTop();
  }
  document.addEventListener('pointerdown',wakeIfNear,{passive:true});
  document.addEventListener('pointermove',function(e){
    if(e.pointerType==='mouse') wakeIfNear(e);
  },{passive:true});
  toTop.addEventListener('pointerenter',wakeToTop);
  toTop.addEventListener('focus',wakeToTop);
  updateScroll();
  toTop.addEventListener('click',function(){
    window.scrollTo({top:0,behavior:reduceMotion.matches?'auto':'smooth'});
    /* Never focus the header logo here: scripted focus makes the browser
       draw the gold :focus-visible outline around the brand, so a box
       border appears on the header that was not there on first load.
       The lockup stays clean on cream in every state; blurring also
       keeps focus off this button once it fades out at the top. */
    toTop.blur();
  });

  /* hamburger menu (phone & tablet widths, either orientation) */
  var menuBtn=document.getElementById('menuBtn'), mobileMenu=document.getElementById('mobileMenu');
  function setMenu(open){
    mobileMenu.hidden=!open;
    menuBtn.setAttribute('aria-expanded',open?'true':'false');
    menuBtn.setAttribute('aria-label',open?'Close menu':'Open menu');
  }
  menuBtn.addEventListener('click',function(){ setMenu(mobileMenu.hidden); });
  mobileMenu.addEventListener('click',function(e){ if(e.target.closest('a')) setMenu(false); });
  document.addEventListener('click',function(e){
    if(!mobileMenu.hidden && !e.target.closest('nav')) setMenu(false);
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape' && !mobileMenu.hidden){ setMenu(false); menuBtn.focus(); }
  });
  window.addEventListener('resize',function(){
    if(window.innerWidth>900 && !mobileMenu.hidden) setMenu(false);
  });

  /* in-page buttons & links (hero CTAs, nav, footer, mobile bar):
     scroll explicitly rather than relying on native fragment jumps,
     which some in-app browsers swallow; scroll-margin-top on sections
     keeps the target clear of the fixed header */
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href^="#"]'); if(!a) return;
    var id=a.getAttribute('href').slice(1);
    var target=id && document.getElementById(id); if(!target) return;
    e.preventDefault();
    if(!mobileMenu.hidden) setMenu(false);
    target.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'start'});
    try{ history.pushState(null,'','#'+id); }catch(err){}
    a.blur();
  });

  var ci=document.getElementById('checkin'), co=document.getElementById('checkout'),
      nights=document.getElementById('nights'), err=document.getElementById('err');
  var today=new Date(); today.setHours(0,0,0,0);
  function iso(d){return d.toISOString().slice(0,10)}
  ci.min=iso(today); co.min=iso(today);
  function fmt(v){ if(!v) return ''; var d=new Date(v+'T00:00:00');
    return d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'}); }
  function nightCount(){ if(!ci.value||!co.value) return 0;
    return Math.round((new Date(co.value)-new Date(ci.value))/86400000); }
  function update(){
    if(ci.value){ var d=new Date(ci.value+'T00:00:00'); d.setDate(d.getDate()+1); co.min=iso(d); }
    var n=nightCount();
    nights.textContent = n>0 ? fmt(ci.value)+' → '+fmt(co.value)+' · '+n+(n===1?' night':' nights')+' at Ritz Villa' : '';
  }
  ci.addEventListener('change',update); co.addEventListener('change',update);
  ci.addEventListener('input',update); co.addEventListener('input',update);

  document.getElementById('enqForm').addEventListener('submit',function(e){
    e.preventDefault();
    var guests=document.getElementById('guests').value,
        occasion=document.getElementById('occasion').value,
        name=document.getElementById('name').value.trim(),
        notes=document.getElementById('notes').value.trim(), n=nightCount();
    err.style.display='none';
    if(!ci.value||!co.value||n<=0){ err.textContent='Please choose a check-in date and a later check-out date.'; err.style.display='block';
      (!ci.value?ci:co).focus(); err.scrollIntoView({behavior:'smooth',block:'nearest'}); return; }
    if(!guests){ err.textContent='Please select your group size.'; err.style.display='block';
      document.getElementById('guests').focus(); err.scrollIntoView({behavior:'smooth',block:'nearest'}); return; }
    var lines=['RITZ — enquiry for Ritz Villa, Gomti Nagar','',
      'Check-in: '+fmt(ci.value),'Check-out: '+fmt(co.value)+' ('+n+(n===1?' night':' nights')+')',
      'Guests: '+guests];
    if(occasion) lines.push('Occasion: '+occasion);
    if(name) lines.push('Name: '+name);
    if(notes) lines.push('Notes: '+notes);
    lines.push('','Please let me know availability and the rate for these dates. Thank you.');
    var message=lines.join('\n');
    document.getElementById('msgText').textContent=message;
    document.getElementById('waBtn').href='https://wa.me/919003494677?text='+encodeURIComponent(message);
    var out=document.getElementById('msgOut'); out.style.display='block';
    out.scrollIntoView({behavior:'smooth',block:'nearest'});
  });

  document.getElementById('copyBtn').addEventListener('click',function(){
    var btn=this, text=document.getElementById('msgText').textContent;
    function done(){ btn.textContent='Copied ✓'; setTimeout(function(){btn.textContent='Copy message'},2200); }
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(function(){fallback()});
    } else fallback();
    function fallback(){
      var ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta);
      ta.select(); var ok=false;
      try{ ok=document.execCommand('copy'); }catch(e){}
      document.body.removeChild(ta);
      if(ok) done();
      else{ btn.textContent='Long-press the message to copy';
        setTimeout(function(){btn.textContent='Copy message'},3200); }
    }
  });

  var lb=document.getElementById('lightbox'), lbImg=document.getElementById('lbImg'), lbCap=document.getElementById('lbCap');
  document.getElementById('gGrid').addEventListener('click',function(e){
    var b=e.target.closest('button'); if(!b) return;
    var img=b.querySelector('img');
    lbImg.src=img.src; lbImg.alt=img.alt; lbCap.textContent=b.getAttribute('data-cap')||'';
    if(lb.showModal){ if(!lb.open) lb.showModal(); }
    else{ lb.classList.add('lb-fallback'); lb.setAttribute('open',''); }
  });
  function closeLb(){
    if(lb.close && lb.open) lb.close();
    lb.removeAttribute('open'); lb.classList.remove('lb-fallback');
  }
  document.getElementById('lbClose').addEventListener('click',closeLb);
  lb.addEventListener('click',function(e){ if(e.target===lb) closeLb(); });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape' && lb.classList.contains('lb-fallback')) closeLb();
  });
})();
