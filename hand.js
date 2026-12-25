'use strict';

// Single-line letterforms. Each pen lift starts a new SVG path.
const writeNote = (() => {
  const letters = {
    a:[11,'M9 7Q7 2 3 6C-2 12 1 22 8 12L9 5Q7 19 12 14'],
    b:[11,'M1 16Q1 -7 4 -6Q7 -5 1 11C9 -3 14 12 6 16Q4 17 3 14'],
    c:[10,'M8 7C8 1 0 6 1 13Q2 20 10 13'],
    d:[12,'M9 7Q4 0 1 10C-1 20 6 18 9 8L11 -6Q9 5 9 14Q9 18 13 14'],
    e:[10,'M0 11C12 11 8 0 3 7C-2 15 4 20 11 13'],
    f:[8,'M8 -4Q5 -10 3 1L2 17Q0 28 -2 24M-1 6L8 5'],
    g:[12,'M9 8Q6 1 2 7C-2 16 4 21 9 8L10 5C9 17 8 28 1 25Q-4 22 13 14'],
    h:[12,'M1 16Q2 -8 4 -5Q6 -4 1 13C4 5 11 0 9 11Q8 19 13 14'],
    ı:[6,'M2 6Q-1 21 6 14'],
    j:[6,'M3 6Q4 27 -3 25Q-7 22 3 18M3 0l0 .6'],
    k:[11,'M1 16Q1 -1 4 -6M10 4Q6 9 2 10Q6 10 9 15L12 14'],
    l:[6,'M1 11C7 0 6 -9 3 -5Q-2 19 4 16L7 13'],
    m:[17,'M1 6L1 16Q8 -4 7 12L7 16Q10 5 14 5C17 5 11 20 18 14'],
    n:[12,'M1 6L1 16Q6 3 9 5C12 6 6 20 13 14'],
    o:[11,'M8 5C2 3 -2 15 4 16C10 17 11 6 7 6Q6 10 12 9'],
    p:[11,'M2 6L1 25M2 10Q8 0 10 8C11 13 6 18 2 15'],
    r:[9,'M1 6L1 16Q3 3 9 6'],
    s:[9,'M8 6C6 2 -1 7 4 10S9 18 1 15'],
    t:[8,'M4 -2Q-2 23 9 13M-1 6L9 5'],
    u:[12,'M2 5C-1 18 4 21 10 6Q7 20 13 14'],
    v:[10,'M1 6Q2 26 9 6Q9 10 12 8'],
    y:[12,'M1 6Q0 26 10 6C9 17 8 28 1 25Q-4 22 13 14'],
    z:[10,'M1 6Q5 4 9 6L1 16Q6 14 11 16'],
    A:[15,'M0 17L10 -4Q11 10 14 16M3 10L14 8'],
    B:[15,'M3 -2L2 16M0 0C12 -11 23 0 4 6C20 1 16 18 2 16'],
    C:[15,'M14 0C16 -9 1 -4 1 11Q2 22 15 12'],
    D:[16,'M3 -2L2 16M0 -2C17 -10 23 17 1 16'],
    E:[13,'M13 -3Q2 -7 2 2Q2 6 10 5Q1 5 1 12Q1 19 14 14'],
    F:[13,'M5 -3L2 17M0 -2Q8 -5 15 -4M2 6L11 5'],
    G:[16,'M14 0C15 -9 0 -3 1 11C3 21 14 15 13 7L8 8'],
    H:[17,'M4 -4L2 16M15 -4L13 16M0 7L17 5'],
    I:[8,'M5 -3L3 16M1 -3L9 -4M0 16L8 15'],
    K:[16,'M4 -4L2 16M15 -4L3 8M6 6Q9 14 16 16'],
    M:[21,'M1 16L5 -4Q6 9 9 15L18 -4L18 16'],
    N:[17,'M1 16L4 -4L13 16Q13 3 16 -5'],
    O:[17,'M11 -4C2 -6 -4 15 6 16C18 18 18 -4 10 -3'],
    P:[14,'M4 -3L2 16M1 -1C17 -12 19 7 4 7'],
    R:[16,'M4 -3L2 16M1 -1C17 -12 19 7 4 7Q8 13 16 17'],
    S:[14,'M13 -1C11 -8 -4 0 7 5C21 10 4 21 0 13'],
    T:[15,'M1 -3Q9 -5 17 -4M9 -4L6 16'],
    U:[17,'M3 -4C-2 23 11 23 15 -4L14 16'],
    V:[15,'M1 -4L5 16Q9 6 16 -4'],
    Y:[15,'M1 -4L7 6L15 -4M7 6L5 17'],
    Z:[15,'M1 -3L14 -4L1 16L15 15M4 7L11 6'],
    '1':[10,'M1 2L7 -3L5 16'],
    '.':[5,'M2 15l.2 .6'],',':[5,'M3 15l-2 4'],'’':[5,'M3 -4l-1 4'],
    '…':[12,'M1 15l0 .4M5 15l0 .4M9 15l0 .4'],
    '!':[6,'M4 -4L2 10M2 15l0 .4'],'?':[11,'M0 0C2 -8 17 -5 6 5Q4 7 4 10M4 15l0 .4']
  };
  const accent=(to,from,d)=>{const [w,path]=letters[from];letters[to]=[w,path+d]};
  accent('i','ı','M2 0l0 .6');
  accent('İ','I','M5 -9l0 .6');
  for(const a of 'csCS') accent(({c:'ç',s:'ş',C:'Ç',S:'Ş'})[a],a,'M5 17q3 4 -2 5');
  for(const a of 'ouOU') {
    const cap=a===a.toUpperCase();
    accent(({o:'ö',u:'ü',O:'Ö',U:'Ü'})[a],a,cap?'M6 -8l0 .6M12 -8l0 .6':'M3 0l0 .6M8 0l0 .6');
  }
  accent('ğ','g','M3 -2Q5 3 10 -2');
  accent('â','a','M2 1L6 -3L9 1');

  return (box, message, animate) => {
    const ns='http://www.w3.org/2000/svg';
    const make=(tag,props)=>{
      const el=document.createElementNS(ns,tag);
      for(const [k,v] of Object.entries(props)) el.setAttribute(k,v);
      return el;
    };
    const gap=1, width=332;
    if([...message].some(c=>c!==' '&&!letters[c])) { box.textContent=message;return; }
    const paper=make('svg',{'aria-hidden':'true'});
    let x=0,y=0,index=0;
    const strokes=[];
    for(const word of message.split(' ')){
      const len=[...word].reduce((n,c)=>n+letters[c][0]+gap,0);
      if(x && x+len>width){x=0;y+=36;}
      for(const c of word){
        const [advance,shape]=letters[c];
        const group=make('g',{transform:'translate('+(x+6)+' '+(y+12+.65*Math.sin(index*1.28))+') skewX(-9)'});
        for(const d of shape.split('M').slice(1)){
          const path=make('path',{d:'M'+d});
          group.append(path);
          strokes.push(path);
        }
        paper.append(group);
        x+=advance+gap;
        index++;
      }
      x+=7;
    }
    paper.setAttribute('viewBox','0 0 '+(width+16)+' '+(y+40));
    box.replaceChildren(paper);
    if(!animate) return;
    const lengths=strokes.map(p=>Math.max(3,p.getTotalLength()));
    const total=lengths.reduce((sum,l)=>sum+l,0);
    const speed=Math.min(4,4750/total);
    let offset=0;
    for(let i=0;i<strokes.length;i++){
      const path=strokes[i], len=lengths[i];
      path.style.strokeDasharray=len+1;
      path.animate([{strokeDashoffset:String(len+1)},{strokeDashoffset:'0'}],
        {duration:len*speed,delay:offset*speed,fill:'backwards',easing:'linear'});
      offset+=len;
    }
  };
})();
