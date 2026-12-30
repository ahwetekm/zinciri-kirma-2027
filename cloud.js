'use strict';
(() => {
  if(location.hostname.endsWith('.github.io') || location.protocol==='file:'){
    $('register').hidden=true;
    $('sharePanel').hidden=false;
    $('cloudTitle').textContent='Birlikte';
    $('pair').onclick=()=>{
      $('cloudStatus').textContent='';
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
  const connected=()=>JSON.parse(localStorage.getItem(storage)||'null');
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
  function showAccount(key){
    $('register').hidden=!!key;
    $('account').hidden=!key;
    $('secret').value=key||'';
  }
  function display(result){
    $('pairing').hidden=!!result.partner;
    if(result.invite) $('invitation').value=result.invite;
    if(!result.pending) $('invitation').value=$('code').value='';
    $('issued').hidden=!$('invitation').value;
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
        append(card,'small',`Hafta ${item.week}/${item.target} · Seri ${item.streak} · Toplam ${item.total} gün`);
      }
    }
  }
  async function exchange(action='sync'){
    if(busy || volatile) return;
    busy=$('cloudActions').disabled=true;
    try {
      const account=connected();
      const key=account?.key || $('entry').value.trim();
      if(!account && !['new','login'].includes(action)) return;
      if(!isSecureContext || location.protocol==='file:') throw Error('Eşitleme için uygulamayı HTTPS sunucusundan aç.');
      const local=read();
      const initial=JSON.stringify(local.items);
      const empty=action==='login' && initial===JSON.stringify(fresh().items);
      const rows=empty?[]:events(local.items,account?.rows||[]);
      const response=await fetch('/api/sync',{
        method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
        body:JSON.stringify({action:action==='login'?'sync':action,rows,code:$('code').value.trim()}),
        signal:AbortSignal.timeout(20000),redirect:'error'
      });
      const result=await response.json();
      if(!response.ok) throw Error(result.error);
      const token=result.key||key;
      if(connected()?.key!==account?.key) return;
      const latest=read();
      if(JSON.stringify(latest.items)!==initial){
        localStorage.setItem(storage,JSON.stringify({key:token,rows}));
        showAccount(token);
        setTimeout(()=>exchange(),100);
        return;
      }
      const incoming=materialize(result.rows);
      if(incoming.length && JSON.stringify(incoming)!==initial){
        latest.items=incoming;
        data=latest;
        state=activeItem();
        save();
        render();
      }
      localStorage.setItem(storage,JSON.stringify({key:token,rows:result.rows}));
      showAccount(token);
      $('entry').value='';
      display(result);
      $('cloudStatus').textContent='Son eşitleme · '+new Date().toLocaleTimeString('tr-TR');
    } catch(e){
      $('cloudStatus').textContent='Eşitleme bekliyor. '+(e instanceof TypeError?'Sunucuya ulaşılamadı.':e.message);
    } finally { busy=$('cloudActions').disabled=false; }
  }
  $('disconnectCloud').onclick=()=>{
    if(!confirm('Kişisel anahtarını sakladın mı? Yerel halkalar kalır. Mevcut paylaşım sürer.')) return;
    localStorage.removeItem(storage);
    location.reload();
  };
  window.addEventListener('storage',e=>{
    if(e.key===storage && JSON.parse(e.oldValue)?.key!==JSON.parse(e.newValue)?.key) location.reload();
  });
  $('pair').onclick=()=>{
    $('cloud').showModal();
    if(volatile) { $('cloudStatus').textContent='Tarayıcı depolaması kapalı.'; return; }
    showAccount(connected()?.key);
    exchange();
  };
  $('cloud').addEventListener('close',()=>{ $('cloud').querySelector('details').open=false; });
  for(const id of ['secret','invitation']) $(id).onclick=()=>$(id).select();
  for(const [id,action] of Object.entries({signup:'new',login:'login',pull:'sync',invite:'invite',join:'join',leave:'leave'}))
    $(id).onclick=()=>exchange(action);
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
