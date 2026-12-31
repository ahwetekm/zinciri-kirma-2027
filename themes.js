'use strict';
// IDs are stable across releases. Each palette includes its own dial, paper and highlight.
const palettes = [
  ['light','Gün Işığı','Sade','f5f5f8','ffffff','1c1d28','f36a21','181923',''],
  ['skin-1','Porselen','Sade','f7f7f5','ffffff','252525','4e5557','282a2c',''],
  ['skin-2','Keten','Sade','f4efe6','fffef9','45372b','996232','503f34',''],
  ['skin-3','Kopenhag','Sade','ecf0f2','fafcfe','24354a','507aa3','253344',''],
  ['skin-4','Adaçayı','Sade','edf0e8','fafbf5','2e3a32','60856c','293b32',''],
  ['skin-5','Kil','Sade','f5ebe7','fffcf9','4c3733','bc6548','51302b',''],
  ['skin-6','Çilek Sütü','Tatlı','fff0f5','fffafc','632e49','db5087','8e3f64','heart'],
  ['skin-7','Pamuk Şeker','Tatlı','f6efff','fffbff','573f76','9964d2','62428b','star'],
  ['skin-8','Kiraz','Tatlı','fff1eb','fffaf7','632c37','cf3e59','822a42','cherry'],
  ['skin-9','Bale Kurdelesi','Tatlı','f8eaf0','fffcfd','593447','bd648d','794660','bow'],
  ['skin-10','Şeftali','Tatlı','fff0df','fffaf3','633b2d','ea7a46','8a4637','heart'],
  ['skin-11','Bulut','Tatlı','eaf5ff','fafdff','284368','5084ca','435d91','cloud'],
  ['skin-12','Papatya','Doğa','fcf6dc','fffef6','4c4321','c58b12','62612c','flower'],
  ['skin-13','Orman','Doğa','e5efe9','f8fcfa','193d31','25845c','133f35','leaf'],
  ['skin-14','Lavanta','Doğa','f0ecf8','fcfaff','49395e','8166b5','4d3e69','flower'],
  ['skin-15','Deniz Köpüğü','Doğa','e5f7f6','f8fffe','174244','178b95','16545e','wave'],
  ['skin-16','Gül Bahçesi','Doğa','f7eae6','fffaf6','573439','aa5365','673744','flower'],
  ['skin-17','Zeytin','Doğa','eeefdf','fcfcf5','383e25','767f3e','434a2c','leaf'],
  ['skin-18','Espresso','Atölye','eae0d4','fff8ee','362821','945735','33241e','grain'],
  ['skin-19','Analog','Atölye','eeeae1','faf8f1','292925','d24928','282927','grid'],
  ['skin-20','Kobalt','Atölye','eeeffc','fafaff','191d59','3850db','182b85','grid'],
  ['skin-21','Gazete','Atölye','f1f0e9','fdfcf6','181816','343430','222220','grain'],
  ['skin-22','Galeri','Atölye','f7ecdf','fff9f1','4c2427','9d2533','5a2027',''],
  ['skin-23','Limon','Atölye','f4f4d9','fffff6','30321d','79841b','303721','grid'],
  ['dark','Gece','Gece','101117','1c1d25','f6f6fc','ff873f','181923',''],
  ['skin-24','Ay Tozu','Gece','191627','28243b','f5eeff','c4a2ff','302748','star'],
  ['skin-25','Kuzey Işıkları','Gece','0a1c20','132c31','edfffa','59e4be','0c363f','wave'],
  ['skin-26','Bordo','Gece','211318','331d26','fff2f3','ff91a7','4b2030','heart'],
  ['skin-27','Gece Mavisi','Gece','0d1425','17233b','e9f1ff','80baff','182f55','cloud'],
  ['skin-28','Karbon','Gece','0b0b0c','1d1d1f','f9f9f9','dddddf','252526','grain']
];
const ornaments={
  heart:'M12 20 4 12C-2 5 7 1 12 7 17 1 26 5 20 12Z',
  bow:'M12 12Q0 -1 3 12Q3 19 12 12Q24 0 21 12Q21 18 12 12L8 22M12 12L16 22',
  star:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
  cherry:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M22 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0M6 12Q12 9 12 2Q17 6 18 13M12 3Q18 1 21 5Q14 7 12 3',
  cloud:'M5 18a4 4 0 0 1 0-8 6 6 0 0 1 12-1 4.5 4.5 0 0 1 1 9Z',
  flower:'M12 7C6 -3 1 9 7 12C-3 17 9 24 12 17C17 27 24 15 17 12C27 7 15 -3 12 7ZM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  leaf:'M3 21Q7 13 15 9M6 17Q2 5 21 3Q21 22 6 17Z',
  wave:'M0 9Q6 3 12 9T24 9M0 16Q6 10 12 16T24 16',
  grid:'M0 0H24M0 0V24',
  grain:'M12 11v2'
};
function paintTheme(el,theme){
  const [id,,group,paper,surface,ink,tint,dial,motif]=theme;
  el.dataset.palette=id;
  el.dataset.collection=group;
  el.dataset.motif=motif;
  const vars={paper,surface,ink,orange:tint,night:dial};
  for(const [name,value] of Object.entries(vars)) el.style.setProperty('--'+name,'#'+value);
  const tile='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="'+ornaments[motif]+'" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" transform="translate(15 15) scale(.75)"/></svg>';
  el.style.setProperty('--print',motif?'url("data:image/svg+xml,'+encodeURIComponent(tile)+'")':'none');
}
function findTheme(id){return palettes.find(p=>p[0]===id)||palettes[0];}
function chooseTheme(id){
  refresh();
  data.theme=id;
  data.themePending=true;
  save();
  setTheme();
}
function setupSettings(){
  const settings=$('settingsSheet');
  const groups=['Tümü',...new Set(palettes.map(p=>p[2]))];
  for(const label of groups){
    const b=document.createElement('button');
    b.textContent=label;
    b.setAttribute('aria-pressed',String(label==='Tümü'));
    b.onclick=()=>{
      for(const el of $('filters').children) el.setAttribute('aria-pressed',String(el===b));
      for(const el of $('gallery').children) el.hidden=label!=='Tümü' && el.dataset.collection!==label;
    };
    $('filters').append(b);
  }
  for(const theme of palettes){
    const b=document.createElement('button');
    paintTheme(b,theme);
    b.dataset.theme=theme[0];
    b.innerHTML='<span class="swatch"><i></i><b></b><em></em></span><span>'+theme[1]+'</span>';
    b.onclick=()=>chooseTheme(theme[0]);
    $('gallery').append(b);
  }
  $('config').onclick=$('tabSettings').onclick=()=>{
    $('reduceSetting').checked=data.reduced;
    settings.showModal();
    settings.scrollTop=0;
  };
  $('reduceSetting').onchange=()=>{
    refresh();
    data.reduced=$('reduceSetting').checked;
    save();
    render();
  };
  $('accountSettings').onclick=()=>{settings.close();$('pair').click();};
  $('editSettings').onclick=()=>{settings.close();openEditor(false);};
  $('exportSettings').onclick=()=>$('exportData').click();
}
