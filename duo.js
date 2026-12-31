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
  function orbit(i,item){
    const color=i?'var(--other)':'var(--orange)';
    const center=i?525:175;
    const n=item?.target||7, count=item?.week||0;
    const rim=!item?'<circle r="137" stroke="var(--wire)" stroke-width="4" stroke-dasharray="6 12"/>':
      list(n,k=>{
        const a=k*360/n+5,b=(k+1)*360/n-5;
        const d='M'+xy(a,137)+'A137 137 0 0 1 '+xy(b,137);
        const arc=stroke=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="16"/>';
        return arc('var(--line)')+(k<count?
          '<g'+(k===count-1?' class="latestArc"':'')+'>'+arc(color)+'</g>':'');
      });
    return '<g transform="translate('+center+' 155)"><g class="orbitBody">'+rim+'</g></g>';
  }
  let artKey;
  function art(left,right){
    // Keep the active check-in animation intact during sync.
    const key=[left.target,left.week,right?.target,right?.week].join('/');
    if(key===artKey) return;
    artKey=key;
    $('twins').innerHTML=orbit(0,left)+orbit(1,right);
  }
  function point(id,item){
    $(id+'Points').replaceChildren();
    const number=document.createElement('b');
    number.textContent=item.week;
    const target=document.createElement('small');
    target.textContent=' / '+item.target;
    $(id+'Points').append(number,target);
    $(id+'Target').textContent=item.done?'Bugün ✓':'Bu hafta';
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
    $('dayDetail').textContent=pickedDay===null?'':
      shortDate(dayFocus)+' · Ben '+markName[left[i]]+(peer()?' · Eşim '+markName[right[i]]:'');
  }
  function renderDuo(){
    const home=!overview&&selected===currentWeek();
    const enabled=home&&root.dataset.mode==='duo';
    root.classList.toggle('dual',enabled);
    $('homeMode').hidden=!home;
    $('duo').hidden=!enabled;
    $('homeDate').textContent=enabled?format(today,{day:'numeric',month:'long',weekday:'long'}):'';
    $('soloMode').setAttribute('aria-pressed',String(!enabled));
    $('duoMode').setAttribute('aria-pressed',String(enabled));
    if(!enabled) return;
    if(lastPairDay!==today){ pickedDay=null;lastPairDay=today; }
    const right=peer(), linked=!!partner();
    const left={done:!!state.days[today],target:threshold(state),week:progress(state,currentWeek()),streak:streak(),total:Object.keys(state.days)
      .filter(d=>state.days[d]&&+d>=state.start&&+d<=today).length};
    const mine=myMarks(), other=right&&valid()?right.marks:dayNames.map(()=>'idle');
    $('myPick').querySelector('span').textContent=state.goal;
    $('theirPick').querySelector('span').textContent=right?.goal||(linked?'Hedef bekleniyor':'Henüz eşleşmedin');
    $('theirPick').disabled=!right;
    art(left,right);
    point('my',left);
    if(right) point('their',right);
    else{
      $('theirPoints').innerHTML=icon('heart');
      $('theirTarget').textContent='';
      $('theirStats').textContent='';
    }
    const waiting=today<state.start;
    $('myDone').disabled=waiting;
    $('myDone').innerHTML=waiting?icon('calendar')+'Başlangıç · '+format(state.start,{day:'numeric',month:'long'}):
      state.days[today]?icon('check')+'Geri al':icon('check')+'Yapıldı';
    const sent=snapshot?.sent&&valid();
    $('sendHeart').innerHTML=linked?icon('heart')+(sent?'Gönderildi':sending?'Gönderiliyor…':'Kalp gönder'):
      icon('copyPair')+(snapshot?.pending?'Davet bekliyor':'Davet et');
    $('sendHeart').disabled=linked&&(sent||sending||offline||!valid());
    $('duoStatus').textContent=message||(offline?'Bağlantı bekleniyor.':
      !snapshot&&localAccount()?'Eşleşme kontrol ediliyor…':
      linked&&!valid()?'Güncelleniyor…':
      snapshot?.received&&!sent?'Eşin sana bir kalp gönderdi.':'');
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
