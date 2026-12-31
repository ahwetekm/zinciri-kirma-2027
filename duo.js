'use strict';
(() => {
  const root=document.body;
  const cached=(name,fallback)=>{
    try{return localStorage.getItem('zincir.'+name)||fallback;}catch{return fallback;}
  };
  function remember(name,value){
    try{localStorage.setItem('zincir.'+name,value);}catch{}
  }
  root.dataset.mode=cached('home','duo');
  let snapshot=null, offline=false, selectedIndex=0, pickedDay=null;
  let sending=false, message='', lastPairDay=null;
  const partner=()=>snapshot?.partner;
  const peer=()=>partner()?.[selectedIndex]||partner()?.[0];
  const valid=()=>snapshot?.day===today;
  const markName={done:'Tamamlandı',now:'Bugün açık',miss:'Kaçırıldı',idle:'—'};
  const myMarks=()=>dayNames.map((_,i)=>status(monday(currentWeek())+i));
  const pal=['var(--sunA)','var(--sunB)'];
  // Highlighted arc, translucent tube and fine outer orbit for each half.
  function orbit(i,item){
    const inactive=!item;
    const n=item?.target||7, count=item?.week||0;
    const fill='url(#band'+i+')', x=i?490:210;
    const path=(from,to,r)=>'M'+xy(from,r)+'A'+r+' '+r+' 0 '+(to-from>180?1:0)+' 1 '+xy(to,r);
    const segment=(a,b,r,color,width,opacity=1)=>
      '<path d="'+path(a,b,r)+'" fill="none" stroke="'+color+'" opacity="'+opacity+'" stroke-width="'+width+'" stroke-linecap="round"/>';
    const step=360/n;
    const dots=list(60,k=>{
      const a=(k*6)*Math.PI/180;
      return '<circle cx="'+(Math.sin(a)*145)+'" cy="'+(-Math.cos(a)*145)+'" r="'+(k%5?1:2)+'" fill="'+pal[i]+'" opacity="'+(k%5?.33:.72)+'"/>';
    });
    const rim=inactive?
      '<circle r="123" fill="none" stroke="'+pal[i]+'" stroke-opacity=".65" stroke-dasharray="2 10" stroke-width="4" stroke-linecap="round"/>':
      list(n,k=>{
        const a=k*step+6,b=(k+1)*step-6;
        return segment(a,b,123,pal[i],20,.17)+segment(a,b,130,pal[i],1.5,.25)+
          (k<count?'<g'+(k===count-1?' class="latestArc"':'')+'>'+
            segment(a,b,123,fill,20)+segment(a,b,128,'white',2,.33)+'</g>':'');
      });
    return '<g transform="translate('+x+ ' 155)"><g class="orbitBody">'+
      '<circle r="133" fill="url(#mist'+i+')"/>'+dots+rim+
      '<circle r="101" stroke="'+pal[i]+'" stroke-opacity=".22" stroke-width="1" fill="none"/>'+
      (!inactive&&count<n?segment(count*step+6,count*step+6.2,123,fill,20):'')+'</g></g>';
  }
  let artKey;
  function art(left,right){
    // A sync response must not replace the paths while they are drawing.
    const key=[left.target,left.week,right?.target,right?.week].join('/');
    if(key===artKey) return;
    artKey=key;
    const defs=list(2,i=>'<linearGradient id="band'+i+'" x1="0" y1="0" x2="1" y2="1">'+
      '<stop stop-color="'+pal[i]+'"/><stop offset="1" stop-color="var(--bandEnd'+i+')"/></linearGradient>'+
      '<radialGradient id="mist'+i+'"><stop stop-color="'+pal[i]+'" stop-opacity=".01"/><stop offset="1" stop-color="'+pal[i]+'" stop-opacity=".12"/></radialGradient>');
    $('twins').innerHTML='<defs>'+defs+'</defs>'+orbit(0,left)+orbit(1,right);
  }
  $('stars').innerHTML=list(78,i=>'<i style="left:'+((i*61+7)%101)+'%;top:'+((i*i*17+31*i+3)%103)+'%;animation-delay:-'+(i%11*.45)+'s">'+(i%9?'':'✦')+'</i>');
  function point(id,item){
    $(id+'Points').replaceChildren();
    const number=document.createElement('b');
    number.textContent=item.week;
    const target=document.createElement('small');
    target.textContent=' / '+item.target;
    $(id+'Points').append(number,target);
    $(id+'Target').textContent=item.week>=item.target?'Hedef tamam':'Bu hafta';
    $(id+'Stats').textContent=item.streak+' gün seri · '+item.total+' gün toplam';
  }
  function week(left,right){
    const start=monday(currentWeek());
    const both=left.filter((v,i)=>v==='done'&&right[i]==='done').length;
    $('sharedCount').textContent=peer()?both+' ortak gün':range(currentWeek());
    const dayFocus=pickedDay??Math.max(startDay,today);
    $('links').innerHTML=list(7,i=>{
      const n=start+i, a=left[i], b=right[i];
      const link=a==='done'&&b==='done';
      return '<button data-index="'+i+'" class="'+(link?'linked ':'')+(dayFocus===n?'focusDay':'')+'" aria-pressed="'+(dayFocus===n)+'" aria-label="'+shortDate(n)+', sen '+markName[a]+', eşin '+markName[b]+'">'+
        '<small>'+dayNames[i]+'</small><strong>'+asDate(n).getUTCDate()+'</strong>'+
        '<span class="beads"><i class="'+a+'"></i><i class="'+b+'"></i></span></button>';
    });
    const i=dayFocus-start;
    $('dayDetail').textContent=pickedDay!==null?
      shortDate(dayFocus)+' · Ben: '+markName[left[i]]+' · Eşim: '+markName[right[i]]:
      !partner()?'Davetin kabul edildiğinde ikinci halka burada görünecek.':
      !peer()?'Eşin ilk halkasını oluşturduğunda haftanız başlayacak.':
      both===7?'Yedi günün yedisinde de başardınız!':
      both?'İki halkanın birleştiği günlerde ikiniz de hedefinizi tamamladınız.':
      'İkiniz de tamamladığınızda günün iki halkası birleşir.';
  }
  function renderDuo(){
    const home=!overview&&selected===currentWeek();
    const enabled=home&&root.dataset.mode==='duo';
    root.classList.toggle('dual',enabled);
    $('homeMode').hidden=!home;
    $('duo').hidden=!enabled;
    $('homeHeadline').textContent=enabled?'İkimiz':'Bugün';
    $('homeDate').textContent=longDate(today);
    $('soloMode').setAttribute('aria-pressed',String(!enabled));
    $('duoMode').setAttribute('aria-pressed',String(enabled));
    if(!enabled) return;
    if(lastPairDay!==today){ pickedDay=null;lastPairDay=today; }
    const right=peer(), linked=!!partner();
    const left={target:threshold(state),week:progress(state,currentWeek()),streak:streak(),total:Object.keys(state.days)
      .filter(d=>state.days[d]&&+d>=state.start&&+d<=today).length};
    const mine=myMarks(), other=right&&valid()?right.marks:dayNames.map(()=>'idle');
    $('myPick').querySelector('span').textContent=state.goal;
    $('theirPick').querySelector('span').textContent=right?.goal||(linked?'Henüz halka yok':'Eşini davet et');
    $('theirPick').disabled=linked&&!right;
    art(left,right);
    point('my',left);
    if(right) point('their',right);
    else{
      $('theirPoints').innerHTML=linked?icon('clock'):'<svg viewBox="0 0 64 64"><path d="M6 28 57 7 40 57 28 37 6 28Z M28 37 57 7 M28 37 23 51 35 47"/></svg>';
      $('theirTarget').textContent=linked?'İlk hedef bekleniyor':'Davet';
      $('theirStats').textContent=linked?'Eşleştiniz':'Henüz eşleşmedin';
    }
    const both=!!state.days[today]&&right?.done&&valid();
    $('sky').classList.toggle('together',!!both);
    $('sky').classList.toggle('received',!!snapshot?.received&&valid());
    $('bond').setAttribute('aria-label',linked?'Ortak haftayı gör':'Eşini davet et');
    const waiting=today<state.start;
    $('myDone').disabled=waiting;
    $('myDone').innerHTML=waiting?icon('calendar')+'Başlangıç · '+format(state.start,{day:'numeric',month:'long'}):
      state.days[today]?icon('check')+'Geri al':icon('check')+'Yapıldı';
    const sent=snapshot?.sent&&valid();
    $('sendHeart').innerHTML=linked?icon('heart')+(sent?'Gönderildi':sending?'Gönderiliyor…':'Kalp gönder'):
      icon('copyPair')+(snapshot?.pending?'Davet bekliyor':'Davet et');
    $('sendHeart').disabled=linked&&(sent||sending||offline||!valid());
    $('duoStatus').textContent=message||(offline?'Bağlantı bekleniyor. Son alınan bilgiler gösteriliyor.':
      !snapshot&&localAccount()?'Eşleşmen kontrol ediliyor…':
      !linked?'Bir davetle iki ayrı hedefi yan yana takip edin.':
      !valid()?'Yeni günün kayıtları bekleniyor.':
      snapshot.received?(sent?'Bugün birbirinize kalp gönderdiniz.':'Eşin sana bir kalp gönderdi!'):
      both?'Bugün ikiniz de başardınız!':sent?'Kalbin yolda. Yarın yeniden gönderebilirsin.':'Bugün bir kalple eşine destek ol.');
    week(mine,other);
  }
  function localAccount(){
    try{return !!localStorage.getItem('zinciri-kirma.cloud');}catch{return false;}
  }
  function setMode(mode){
    root.dataset.mode=mode;
    remember('home',mode);
    renderDuo();
    document.querySelector('main').scrollTop=0;
  }
  $('soloMode').onclick=()=>setMode('solo');
  $('duoMode').onclick=()=>setMode('duo');
  $('myPick').onclick=()=>$('rings').click();
  $('myYear').onclick=()=>$('zoom').click();
  $('manageDuo').onclick=()=>$('pair').click();
  $('myDone').onclick=()=>$('action').click();
  $('theirPick').onclick=()=>{
    if(!partner()) return $('pair').click();
    $('partnerList').replaceChildren();
    for(const [index,item] of partner().entries()){
      const button=document.createElement('button');
      button.className='ringRow';
      button.setAttribute('aria-pressed',String(item===peer()));
      const label=document.createElement('strong');
      label.textContent=item.goal;
      button.append(label,'Hafta '+item.week+'/'+item.target+' · '+item.streak+' gün seri');
      button.onclick=()=>{
        selectedIndex=index;
        $('partnerGoals').close();
        renderDuo();
      };
      $('partnerList').append(button);
    }
    $('partnerGoals').showModal();
  };
  $('links').onclick=e=>{
    const button=e.target.closest('button');
    if(!button) return;
    const i=Number(button.dataset.index);
    const n=monday(currentWeek())+i;
    pickedDay=pickedDay===n?null:n;
    renderDuo();
    $('links').children[i].focus({preventScroll:true});
  };
  $('bond').onclick=()=>{
    if(!partner()) return $('pair').click();
    $('sharedDays').scrollIntoView({block:'nearest',behavior:reducedMotion()?'instant':'smooth'});
    $('links').querySelector('.focusDay')?.focus({preventScroll:true});
  };
  $('sendHeart').onclick=()=>{
    if(!partner()) return $('pair').click();
    if(sending) return;
    sending=true;message='';
    renderDuo();
    document.dispatchEvent(new Event('duo-heart'));
  };
  document.addEventListener('duo-update',({detail})=>{
    if(detail.result!==undefined) snapshot=detail.result;
    if(detail.action==='heart') sending=false;
    message=detail.error||'';
    offline=!!detail.offline;
    if(!partner()?.[selectedIndex]) selectedIndex=0;
    if(!partner()){
      $('partnerGoals').close();
      $('partnerList').replaceChildren();
    }
    renderDuo();
  });
  document.addEventListener('chain-render',renderDuo);
  renderDuo();
})();
