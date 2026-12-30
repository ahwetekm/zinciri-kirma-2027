'use strict';
(() => {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (apple && !standalone && location.protocol !== 'file:') {
    $('install').hidden=false;
    $('install').onclick=()=>$('installGuide').showModal();
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    $('install').hidden=false;
    $('install').onclick=async()=>{
      $('install').hidden=true;
      await event.prompt();
    };
  });
  $('tabToday').onclick=()=>{openWeek(currentWeek()); document.querySelector('main').scrollTop=0;};
  $('tabYear').onclick=()=>{if(!overview) $('zoom').click();};
  $('tabRings').onclick=()=>$('rings').click();
  $('tabPair').onclick=()=>$('pair').click();
  function connectivity(){
    $('network').hidden=navigator.onLine || volatile;
  }
  connectivity();
  for(const event of ['online','offline','pageshow']) window.addEventListener(event,connectivity);
  if('serviceWorker' in navigator && isSecureContext && location.protocol!=='file:'){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
      $('notice').textContent='Çevrimdışı açılış hazırlanamadı. Bağlantını kontrol et.';
    });
  }
})();
