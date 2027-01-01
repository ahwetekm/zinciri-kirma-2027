'use strict';
(() => {
  if(location.hostname.endsWith('.github.io') || location.protocol==='file:'){
    $('register').hidden=true;
    $('sharePanel').hidden=false;
    $('cloudTitle').textContent='Birlikte';
    $('pair').onclick=()=>{
      $('cloudStatus').textContent='';
      if(!state) return $('emptyCreate').click();
      $('sharePreview').textContent=state.goal+' · '+range(currentWeek())+'\n'+
        progress(state,currentWeek())+'/'+threshold(state)+' gün · '+streak()+' günlük seri';
      $('shareWeek').textContent=navigator.share?'İlerlememi paylaş':'Özeti kopyala';
      $('cloud').showModal();
    };
    $('shareWeek').onclick=async()=>{
      const text=$('sharePreview').textContent;
      try {
        if(navigator.share) await navigator.share({title:'Zinciri Kırma',text});
        else {
          await navigator.clipboard.writeText(text);
          $('cloudStatus').textContent='Özet kopyalandı.';
        }
      } catch(error){
        if(error.name!=='AbortError') $('cloudStatus').textContent='Özeti seçip kopyalayabilirsin.';
      }
    };
    return;
  }
  const storage='zinciri-kirma.cloud';
  function connected(){
    try{return JSON.parse(localStorage.getItem(storage)||'null');}
    catch{return null;}
  }
  const fieldKey=([,,id,field,day])=>JSON.stringify([id,field,day]);
  let busy=false;
  // Use the same (tick,writer) ordering as native SQLite, retaining undo records.
  function events(items,previous){
    let tick=0;
    const records=new Map();
    for(const row of previous){
      tick=Math.max(tick,+row[1]);
      records.set(fieldKey(row),row);
    }
    function put(id,field,day,value){
      const k=fieldKey([null,null,id,field,day]);
      if(records.get(k)?.[5]!==value)
        records.set(k,[crypto.randomUUID(),String(++tick),id,field,day,value]);
    }
    for(const item of items){
      for(const field of ['start','goal','type']) put(item.id,field,'-1',String(item[field]));
      for(const day of Object.keys(item.days))
        if(+day>=item.start && item.days[day]) put(item.id,'day',day,'1');
      for(const [,,id,field,day,value] of previous)
        if(id===item.id && field==='day' && value==='1' && !item.days[day]) put(id,field,day,'0');
    }
    return [...records.values()];
  }
  function materialize(rows){
    const items=new Map();
    for(const [,,id,field,day,value] of rows){
      if(!items.has(id)) items.set(id,{id,days:{}});
      const item=items.get(id);
      if(field==='day'){
        if(value==='1') item.days[day]=true;
      } else item[field]=field==='start'?Number(value):value;
    }
    return [...items.values()];
  }
  let creating=false;
  function showAccount(account){
    const legacy=account && !account.email;
    $('register').hidden=!!account?.email;
    $('account').hidden=!account;
    $('signedIn').textContent=account?.email||'';
    $('accountLabel').textContent=account?.email||(legacy?'E-posta ekle':'Giriş yap');
    $('legacyEntry').hidden=!!account;
    $('authToggle').hidden=!!legacy;
    $('authInfo').textContent=legacy?'Halkalarını ve eşleşmeni korumak için eski hesabına e-posta ve şifre ekle.':
      'Bu cihazdaki tüm halkalar giriş yaptığın hesapla birleştirilir.';
    $('login').textContent=legacy?'E-postama bağla':creating?'Hesap oluştur':'Giriş yap';
    $('authToggle').textContent=creating?'Zaten hesabım var':'Yeni hesap oluştur';
    $('password').autocomplete=legacy||creating?'new-password':'current-password';
  }
  function display(result){
    $('pairing').hidden=!!result.partner;
    if(result.invite) $('invitation').value=result.invite;
    if(!result.pending) $('invitation').value='';
    if(result.partner) $('code').value='';
    $('invite').textContent=result.pending?'Yeni kod oluştur':'Davet oluştur';
    $('copyInvite').hidden=$('issued').hidden=!$('invitation').value;
    $('leave').hidden=!result.partner && !result.pending;
    $('leave').textContent=result.pending?'Bekleyen daveti iptal et':'Paylaşımı sonlandır';
    $('scores').replaceChildren();
    function append(parent,tag,label){
      const el=document.createElement(tag);
      el.textContent=label;
      parent.append(el);
      return el;
    }
    for(const [title,items] of [['Eşim',result.partner],['Ben',result.mine]]){
      if(!items) continue;
      append($('scores'),'h3',title);
      if(!items.length) append($('scores'),'p','Henüz halka yok.');
      for(const item of items){
        const card=append($('scores'),'article','');
        append(card,'strong',item.goal+(item.done?' · Bugün ✓':''));
        const strip=append(card,'div','');
        strip.className='pairWeek';
        item.marks.forEach((mark,i)=>{
          const cell=append(strip,'span',dayNames[i]);
          cell.className=mark;
          cell.title=labels[mark];
          cell.setAttribute('aria-label',dayNames[i]+' · '+labels[mark]);
          append(cell,'b',({idle:'·',now:'○',done:'✓',miss:'×'})[mark]);
        });
        const bar=append(card,'progress','');
        bar.max=item.target;
        bar.value=item.week;
        bar.setAttribute('aria-label','Haftalık ilerleme');
        append(card,'small',`Hafta ${weekLabel(item.week,item.target)} · Seri ${item.streak} · Toplam ${item.total} gün`);
      }
    }
  }
  const notifyDuo=detail=>document.dispatchEvent(new CustomEvent('duo-update',{detail}));
  document.addEventListener('duo-heart',()=>{
    if(busy || volatile || !connected()) notifyDuo({action:'heart',error:'Eşitleme tamamlanınca tekrar dene.'});
    else exchange('heart');
  });
  async function exchange(action='sync'){
    if(busy || volatile || (action==='sync'&&!connected())) return;
    busy=true;
    // Leave text inputs editable while a background refresh is in flight.
    if(action==='sync'){
      for(const button of $('account').querySelectorAll('button:not(#copyInvite)')) button.disabled=true;
    }else $('cloudActions').disabled=true;
    try {
      const account=connected();
      const key=account?.key || (action==='migrate'?$('entry').value.trim():'');
      if(action==='migrate'){
        if(!key) throw Error('Eski anahtarını gir.');
        action='register';
      }
      const auth=['register','login'].includes(action);
      if(!account && !auth) return;
      if(!isSecureContext || location.protocol==='file:') throw Error('Eşitleme için uygulamayı HTTPS sunucusundan aç.');
      const local=read();
      const initial=JSON.stringify(local.items);
      const empty=action==='login' && initial===JSON.stringify(fresh().items);
      const theme=action==='register' || (account && local.themePending) ? local.theme : undefined;
      const previous=account?.rows||[];
      const removed=new Set(local.deleted||[]);
      const deleted=previous.filter(r=>r[3]==='start'&&removed.has(r[2])).map(r=>[r[2],r[0]]);
      const rows=empty?[]:events(local.items,previous.filter(r=>!removed.has(r[2])));
      const response=await fetch('/api/sync',{
        method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
        body:JSON.stringify({action,rows,deleted,theme,code:$('code').value.trim(),
          ...(auth?{email:$('email').value,password:$('password').value}:{})}),
        signal:AbortSignal.timeout(20000),redirect:'error'
      });
      const result=await response.json();
      if(response.status===401 && account && connected()?.key===key){
        localStorage.removeItem(storage);
        showAccount(null);
        notifyDuo({result:null});
      }
      if(!response.ok) throw Error(result.error);
      if(action==='logout'){
        localStorage.removeItem(storage);
        location.reload();
        return;
      }
      if(auth) $('password').value=$('entry').value='';
      const token=result.key||key;
      if(connected()?.key!==account?.key) return;
      const {partner,partnerRefs,day,sent,received,pending:invitePending}=result;
      notifyDuo({action,result:{partner,partnerRefs,day,sent,received,pending:invitePending}});
      const latest=read();
      if(JSON.stringify(latest.items)!==initial){
        localStorage.setItem(storage,JSON.stringify({key:token,email:result.email,rows}));
        showAccount(connected());
        setTimeout(()=>exchange(),100);
        return;
      }
      const incoming=materialize(result.rows);
      const cleared=!incoming.length && result.deleted?.length;
      if(cleared) latest.items=[];
      const pendingDeletes=(latest.deleted||[]).filter(id=>!result.deleted?.includes(id) && !incoming.some(item=>item.id===id));
      const removedChanged=pendingDeletes.length!==(latest.deleted||[]).length;
      if(removedChanged) latest.deleted=pendingDeletes;
      const itemsChanged=incoming.length && JSON.stringify(incoming)!==initial;
      const pending=latest.themePending && latest.theme!==theme && action!=='login';
      const updateTheme=!pending && result.theme && (latest.theme!==result.theme || latest.themePending);
      if(itemsChanged || updateTheme || (cleared && initial!=='[]') || removedChanged){
        if(itemsChanged) latest.items=incoming;
        if(updateTheme){ latest.theme=result.theme; delete latest.themePending; }
        data=latest;
        state=activeItem();
        save();
        render();
      }
      localStorage.setItem(storage,JSON.stringify({key:token,email:result.email,rows:result.rows}));
      showAccount(connected());
      display(result);
      if(pending) setTimeout(()=>exchange(),250);
      else if(result.theme) $('themeMessage').textContent='Hesabınla eşitlendi.';
      $('cloudStatus').textContent='Son eşitleme · '+new Date().toLocaleTimeString('tr-TR');
    } catch(e){
      notifyDuo({action,offline:!navigator.onLine,error:action==='heart'?'Kalp gönderilemedi. Yeniden dene.':action==='sync'?'Eşitleme bekleniyor.':''});
      $('cloudStatus').textContent=e instanceof TypeError?'Sunucuya ulaşılamadı.':e.message;
    } finally {
      busy=$('cloudActions').disabled=false;
      for(const button of $('account').querySelectorAll('button')) button.disabled=false;
    }
  }
  $('disconnectCloud').onclick=()=>{
    if(confirm('Çıkış yapılsın mı? Halkalar bu cihazda kalır ve mevcut paylaşım sürer.')) exchange('logout');
  };
  window.addEventListener('storage',e=>{
    if(e.key===storage && JSON.parse(e.oldValue)?.key!==JSON.parse(e.newValue)?.key) location.reload();
  });
  $('pair').onclick=()=>{
    $('cloud').showModal();
    if(volatile) { $('cloudStatus').textContent='Tarayıcı depolaması kapalı.'; return; }
    showAccount(connected());
    exchange();
  };
  $('cloud').addEventListener('close',()=>{
    $('legacyEntry').open=false;
    $('password').value=$('entry').value='';
  });
  $('authToggle').onclick=()=>{creating=!creating; showAccount(connected());};
  $('register').onsubmit=e=>{
    e.preventDefault();
    exchange(creating||connected()?'register':'login');
  };
  $('migrate').onclick=()=>{if($('register').reportValidity()) exchange('migrate');};
  $('invitation').onclick=()=>$('invitation').select();
  $('copyInvite').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('invitation').value);
      $('cloudStatus').textContent='Davet kodu kopyalandı.';
    }catch{
      $('invitation').focus();
      $('invitation').select();
      $('cloudStatus').textContent='Seçili kodu kopyalayabilirsin.';
    }
  };
  for(const [id,action] of Object.entries({pull:'sync',invite:'invite',join:'join',leave:'leave'}))
    $(id).onclick=()=>{
      if(action==='join'){
        $('code').value=$('code').value.trim().toLowerCase();
        if(!$('code').reportValidity()) return;
      }
      if(action==='leave' && !confirm($('leave').textContent+'?')) return;
      exchange(action);
    };
  if(!volatile) showAccount(connected());
  let timer;
  document.addEventListener('chain-change',()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>exchange(),500);
  });
  setInterval(()=>{ if(!document.hidden) exchange(); },30000);
  window.addEventListener('online',()=>exchange());
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) exchange(); });
  exchange();
})();
