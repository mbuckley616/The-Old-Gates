
// ── BOOK READER ─────────────────────────────────────────────
// First read of a book (id not in booksRead): permanent +1 to book.attr.
// Subsequent reads: lore only, no bonus.
// v61ea: books are NO LONGER consumed on first read. The player keeps the
// physical book in their bag — re-reads yield no additional attribute bonus
// (booksRead Set gates that), but the prose stays available for lore value
// and the book retains a small sell value. Was originally consumed in the
// Oblivion-skill-book model; that model produced a "I just lost a book I
// liked" feel that ran counter to the lore-canon importance these books
// carry. Behavior change: BAG retains the book; lore re-reads work; weight
// stays paid (0.5 per book, see makeBookItem).
// Page navigation is purely a UI concern — attribute bonus applies as soon as the reader opens
// on a first-time read, so the player sees the flash/message even if they skim to page 1 and close.
let _bookState={bagIndex:-1, bookDef:null, page:0, firstRead:false};

function openBookReader(bagIndex){
  const it=BAG[bagIndex];
  if(!it||it.type!=='book')return;
  const def=BOOKS.find(b=>b.id===it.bookId);
  if(!def){showMsg('The book crumbles to dust.','#888');BAG.splice(bagIndex,1);renderInv();return;}
  _releasePointerLockForMenu();

  const firstRead=!booksRead.has(def.id);
  if(def.onRead)try{def.onRead();}catch(e){} /* S1353 — a book that changes something when read (Varek's note stars the Ashfeld) */
  _bookState={bagIndex, bookDef:def, page:0, firstRead};

  if(firstRead){
    booksRead.add(def.id);
    // +1 to the target attribute
    if(def.attr && ATTRS[def.attr]!==undefined){
      ATTRS[def.attr]=(ATTRS[def.attr]||0)+1;
      // Side effects of attribute changes — might on damage (recomputed per hit), INT partials
      if(def.attr==='intelligence' && typeof checkPartialSpells==='function')checkPartialSpells();
      invalidateArmorCache();
      updateHUD();
      const attrLabel=(typeof ATTR_DEF!=='undefined'&&ATTR_DEF[def.attr])?ATTR_DEF[def.attr].label:def.attr;
      showMsg(`📖 You absorb the book's wisdom. +1 ${attrLabel}!`,'#ffd700');
      addLog('📖',`Read "${def.name}" — +1 ${attrLabel}`);
    }
    if(!def.attr&&!def.quiet)addLog('📖',`Read "${def.name}".`); /* S979 — a lore book grants nothing; S2174 — a quiet one says nothing (the worn paper) */
    // v61ea: book is NOT consumed. Player retains it for re-reading + lore.
  } else if(def.attr){
    showMsg('You have already absorbed this book. The text is familiar.','#a08860');
  }

  if(typeof sndTabSwitch==='function')sndTabSwitch(); // page-open chirp — reuses existing SFX
  const ov=document.getElementById('book-overlay');
  if(ov)ov.style.display='flex';
  renderBookPage();
  if(typeof saveGame==='function')saveGame();
  renderInv();
}

function renderBookPage(){
  if(!_bookState.bookDef)return;
  const def=_bookState.bookDef;
  const totalPages=def.pages.length;
  const p=Math.max(0,Math.min(_bookState.page,totalPages-1));
  _bookState.page=p;
  const titleEl=document.getElementById('book-title');
  const pageEl=document.getElementById('book-page');
  const pagEl=document.getElementById('book-pagination');
  const prevBtn=document.getElementById('book-prev');
  const nextBtn=document.getElementById('book-next');
  if(titleEl)titleEl.textContent=def.bare?'':def.name; /* S2174 — a bare sheet has no title and no folios (the worn paper) */
  if(pageEl){const tx=String(def.pages[p]),h=def.hands?+def.hands[p]||0:0; /* S2176 — a worn hand and its blots (the worn paper's `hands`, The Last Entry) */
    if(def.hands){pageEl.innerHTML=bookHandHTML(tx,h,p);pageEl.style.letterSpacing=(.02+.12*h).toFixed(3)+'em';}
    else{pageEl.textContent=tx.replace(/\{blot\}/g,'—');pageEl.style.letterSpacing='';}}
  if(pagEl)pagEl.textContent=def.bare?'':`Page ${p+1} / ${totalPages}`;
  if(prevBtn)prevBtn.disabled=(p===0);
  if(nextBtn)nextBtn.disabled=(p>=totalPages-1);
}
// S2176 — a page in a hand that wears (The Last Entry's draft: each fold's hand loosened from 0 to 1 by letter spacing, a slant and a
// jittered baseline; `{blot}` drawn as an ink stroke that cannot be read). At h 1 a word leans 9°, sits up to 2.4 px off the line, turns
// up to 1.6° and the letters spread .12 em; at 0 the hand is the reader's own. The jitter is cosmetic but fixed by the fold and the word,
// so a page reads the same each time it is turned to. A blot is a scrawl in the text's ink with a hidden em dash under it (the text
// fallback, and what the page's text reads as).
function bookHandRnd(a,b){let x=(a*7919+b*104729+13)|0;x=Math.imul(x^(x>>>15),2246822507);x=Math.imul(x^(x>>>13),3266489909);return ((x^(x>>>16))>>>0)/4294967296;}
function bookHandEsc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function bookBlotSVG(f,i){const w=26+Math.round(bookHandRnd(f,i*3+1)*14),n=5+Math.floor(bookHandRnd(f,i*3+2)*3);let d=`M1 ${8+bookHandRnd(f,i)*4|0}`;
  for(let k=1;k<=n;k++){const x=(w-2)*k/n+1,y=k%2?2+bookHandRnd(f,i*7+k)*3:12+bookHandRnd(f,i*7+k)*3;d+=` L${x.toFixed(1)} ${y.toFixed(1)}`;}
  d+=` M2 ${7+bookHandRnd(f,i*5)*2|0} Q${w/2|0} ${3+bookHandRnd(f,i*5+1)*8|0} ${w-2} ${6+bookHandRnd(f,i*5+2)*4|0}`;
  const r=((bookHandRnd(f,i*11)-.5)*14).toFixed(1);
  return `<span class="bk-blot" style="display:inline-block;position:relative;width:${w}px;height:1em;vertical-align:-.15em;transform:rotate(${r}deg)"><svg aria-hidden="true" width="${w}" height="16" viewBox="0 0 ${w} 16" style="position:absolute;left:0;top:0;overflow:visible"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/></svg><span style="opacity:0">—</span></span>`;}
function bookHandHTML(tx,h,f){let out='',wi=0,bi=0;
  for(const tok of tx.split(/(\{blot\}|\s+)/)){if(!tok)continue;
    if(tok==='{blot}'){out+=bookBlotSVG(f,bi++);continue;}
    if(/^\s+$/.test(tok)||h<=0){out+=bookHandEsc(tok);continue;}
    const y=((bookHandRnd(f,wi*2+1)-.5)*4.8*h).toFixed(2),r=((bookHandRnd(f,wi*2+2)-.5)*3.2*h).toFixed(2),k=(-9*h).toFixed(1);wi++;
    out+=`<span style="display:inline-block;transform:translateY(${y}px) rotate(${r}deg) skewX(${k}deg)">${bookHandEsc(tok)}</span>`;}
  return out;}
function bookNextPage(){
  if(!_bookState.bookDef)return;
  if(_bookState.page<_bookState.bookDef.pages.length-1){
    _bookState.page++;
    if(typeof sndTabSwitch==='function')sndTabSwitch();
    renderBookPage();
  }
}
function bookPrevPage(){
  if(!_bookState.bookDef)return;
  if(_bookState.page>0){
    _bookState.page--;
    if(typeof sndTabSwitch==='function')sndTabSwitch();
    renderBookPage();
  }
}
function closeBookReader(){
  const ov=document.getElementById('book-overlay');
  if(ov)ov.style.display='none';
  _bookState={bagIndex:-1, bookDef:null, page:0, firstRead:false};
  refocusView(); /* S722 */
}
function isBookOpen(){
  const ov=document.getElementById('book-overlay');
  return ov && ov.style.display==='flex';
}

// ── GAME LOG ─────────────────────────────────────────────────
const GAME_LOG=[];
// S486 — the journal kept (Michael's C on #132, part A): every line is stamped with the minute it was written (t, the
// absolute clock; tod, the time of day) and the list is worldState.journal, a character key, so it is saved in the
// character row. GAME_LOG and worldState.journal are one array: a load refills it in place (_applyLoadData).
worldState.journal=GAME_LOG;
function addLog(icon,text){if(worldState.journal!==GAME_LOG)worldState.journal=GAME_LOG;GAME_LOG.push({level,icon,text,t:Math.floor(worldState.gameTimeAbsMinutes||0),tod:Math.floor(worldState.gameTimeMinutes||0)%1440});}
// S487 — a quest's own words (the card's: acceptText, an objective's completionText, readyText, completeText), kept under its id
function journalQuest(kind,qDef,text){if(!qDef||!qDef.id||!text)return;addLog(kind==='complete'?'✅':'📜',String(text));const e=GAME_LOG[GAME_LOG.length-1];e.q=qDef.id;e.qk=kind;const tt=qDef.title||qDef.short;if(tt&&!(typeof QUEST_DEFS!=='undefined'&&QUEST_DEFS.some(x=>x.id===qDef.id)))e.qt=String(tt);} // S511 — a world quest or guild task keeps its title on the line: a task is gone from the save once handed in
function journalOf(id){return GAME_LOG.filter(e=>e&&e.q===id);}
function journalLoad(list){GAME_LOG.length=0;if(Array.isArray(list))list.forEach(e=>{if(e&&typeof e.text==='string')GAME_LOG.push(e);});worldState.journal=GAME_LOG;}
function renderLog(){
  const body=document.getElementById('log-body');body.innerHTML='';
  // v80 — Character: who you are and what you've done (S488: the journal has its own tab, renderJournal)
  try{if(typeof WORLD!=='undefined'){
    const st=worldState.stats||(worldState.stats={});const days=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
    const qDone=(WORLD.quests||[]).filter(q=>q.turnedIn).length+QUEST_DEFS.filter(q=>qState(q.id)==='complete').length;
    const fav=worldState.favor||{};const favSum=Object.values(fav).reduce((a,v)=>a+v,0);const lairs=Object.keys(worldState.lairs||{}).length;
    const F=WORLD.fstate();const ranks=Object.values(F).reduce((a,f)=>a+f.rank,0);
    const fame=qDone*2+lairs*3+ranks*5+Math.max(0,favSum);const infamy=Math.max(0,-favSum)*3+(st.piratesBoarded||0)+(st.townsfolkKilled||0)*5;
    const row=(k,v)=>`<div style="display:flex;gap:10px;padding:3px 0;border-bottom:1px solid rgba(120,100,70,.15)"><span style="color:#8a7a60;min-width:150px">${k}</span><span style="color:#e8dcc0">${v}</span></div>`;
    const grid=(pairs)=>`<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 28px;font-size:13px;line-height:1.5">${pairs.map(([k,v])=>row(k,v)).join('')}</div>`;
    let html=`<div class="attr-section"><h3>Renown</h3>${grid([['Fame',`<b style="color:#e8d8a0">${fame}</b>`],['Infamy',`<b style="color:#e07060">${infamy}</b>`],['Days passed',days],['Quests complete',qDone],['Monsters killed',st.kills||0],['Gold acquired',st.goldIn||0],['Items sold',st.sold||0],['Sigils read at Mastery',worldState.masteries||0],['Deaths',(worldState.varek&&worldState.varek.deaths)||0],['Lairs cleared',lairs]])}</div>`;
    const sb=document.getElementById('standing-body');if(sb){html+=`<div class="attr-section"><h3>Standing</h3><div style="font-size:13px;line-height:1.5">${sb.innerHTML||''}</div></div>`;}
    body.innerHTML=html;}}catch(e){}
  // v80 S131 — what you're wearing, at a glance
  try{const slots=[['weapon','Weapon'],['offhand','Off-hand'],['head','Head'],['chest','Chest'],['hands','Hands'],['legs','Legs'],['feet','Feet'],['amulet','Amulet'],['ammo','Ammo']];
    const def=Math.round(Object.values(EQ).reduce((a,v)=>a+(v&&v.def?v.def:0),0)*armourSkillMult());const w=EQ.weapon;const atk=w&&w.atk?`${w.atk[0]}–${w.atk[1]}`:'fists';const wt=Object.values(EQ).reduce((a,v)=>a+(v&&v.weight?v.weight:0),0);
    const eq=document.createElement('div');eq.style.cssText='margin:0 0 12px;padding:8px 10px;background:rgba(40,40,40,.3);border-left:3px solid #8a7a60;border-radius:3px;font-size:12px;color:#c8b898';
    eq.innerHTML=`<div style="font:600 13px Georgia,serif;color:#e8d8a0;margin-bottom:6px;letter-spacing:.05em">WORN &nbsp;<span style="font-weight:400;color:#8a7a60;letter-spacing:0">attack ${atk} · armour ${def} · ${wt.toFixed(1)} weight</span></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px 12px">${slots.map(([k,l])=>`<div><span style="color:#8a7a60">${l}</span> ${EQ[k]?(EQ[k].name||'?'):'<span style="color:#5a5040">—</span>'}</div>`).join('')}</div>`;
    body.insertBefore(eq,body.firstChild);}catch(e){}
}

// S488 — the Journal, a tab of its own (DECISION #132, part A): *By day*, the chronicle, newest day first and each day's
// lines in the order they happened; *By quest*, every quest the journal holds words for, the ones in hand first, its
// lines in order. Each line carries its time; the date line is gameDateLine's (S549: the quest writer's names).
// S490 — the topics you were told (DECISION #132, part C): every answer a person gives to a topic is filed once under its
// label in worldState.told, a character key. A person with a name of their own (the legacy villages, the quest givers)
// files by name; the generated townsfolk (they number thousands) file by the town and the words, so a rumour every
// villager repeats is kept once and a keeper's answer about their own house is kept beside the next one's.
// S654 — Michael's A on DECISION #183: Told is filed by who told you, a page a person (name, town and the town's
// number for a second of that name), or for *What is this place?* by the place you stood in (a page a place, *The
// Fighters' Guild*, or the town). Each page keeps a question once, the first telling. Quest talk and a sale's yes are
// not filed (a topic marked quest, *I'm looking for work.*, *It's done.*, a label that names a price). Entries filed
// before S654 (keyed by the question) have no page of their own and are read as their teller's page.
const JN_NOT_TOLD=/^(I'm looking for work|It's done|Any work)\b|\b\d+ gold\b/i;
function journalTold(npc,c){
  if(!npc||!c||c.folder||c.quest||!c.label||typeof c.response!=='string'||!c.response.trim())return;
  const label=String(c.label).replace(/^[📜🗝⚑★☆✦]\s*/u,'').trim();if(!label||JN_NOT_TOLD.test(label))return;
  const T=worldState.told||(worldState.told={});const site=npc._siteId||null;
  let town='';if(site){try{const st=WORLD.siteAnywhere(site);town=(st&&st.name)||'';}catch(e){}}
  const place=/^What is this place\?$/.test(label);let pn,pk;
  if(place){pn=(typeof currentHouse!=='undefined'&&currentHouse&&currentHouse.name)||town||(typeof ZONE_LABEL!=='undefined'&&ZONE_LABEL[activeZoneId])||npc.name||'This place';pk='w:'+(site||activeZoneId||'')+':'+pn;}
  else{pn=npc.name||'Someone';pk='p:'+pn+'|'+(site||'')+'|'+(npc._twin||0);}
  const key=pk+'|'+label+(place?'|'+(npc.name||''):'');if(T[key])return; /* a place keeps each teller's answer */
  T[key]={k:place?'w':'p',pk,pn,ro:String(npc.roleTag||npc.role||'').toLowerCase(),l:label,s:npc.name||'',w:town,r:c.response,t:Math.floor(worldState.gameTimeAbsMinutes||0),tod:Math.floor(worldState.gameTimeMinutes||0)%1440};
}
let _jnSearch='',_jnPage=null;
function _jnToldPages(){const T=worldState.told||{},P=new Map();
  for(const e of Object.values(T)){if(!e||!e.l)continue;const pk=e.pk||('p:'+(e.s||'Someone')+'|'+(e.w||'')+'|old');
    if(!P.has(pk))P.set(pk,{pk,k:e.k||'p',name:e.pn||e.s||'Someone',ro:e.ro||'',w:e.w||'',tellers:new Set(),es:[]});const pg=P.get(pk);pg.es.push(e);if(e.s)pg.tellers.add(e.s);if(!pg.ro&&e.ro)pg.ro=e.ro;}
  for(const pg of P.values()){pg.es.sort((a,b)=>(a.t||0)-(b.t||0));pg.first=pg.es[0].t||0;}return [...P.values()];}
function _jnPageHTML(pg,only){const es=only||pg.es;const sub=pg.k==='w'?`told by ${[...pg.tellers].map(_jnEsc).join(', ')}${pg.w&&pg.w!==pg.name?' · '+_jnEsc(pg.w):''}`:`${pg.ro?_jnEsc(pg.ro)+' · ':''}${pg.w?_jnEsc(pg.w)+' · ':''}first met ${_jnEsc(gameDateLine(pg.first,pg.es[0].tod,'short'))}`;
  return `<div class="jn-day jn-page" data-pk="${_jnEsc(pg.pk).replace(/"/g,'&quot;')}"><div class="jn-head">${_jnEsc(pg.name)}</div><div class="jn-time">${sub}</div>`+
    es.map(e=>`<div class="jn-told"><div class="jn-time">${_jnEsc(e.l)} · ${_jnEsc(gameDateLine(e.t,e.tod,'short'))}${pg.k==='w'&&pg.tellers.size>1?' · '+_jnEsc(e.s):''}</div><div class="jn-text">${_jnEsc(e.r)}</div></div>`).join('')+'</div>';}
function _jnTopicsHTML(){
  const T=worldState.told||{};const q=_jnSearch.trim().toLowerCase();const pages=_jnToldPages();
  if(!pages.length)return `<div class="jn-empty">Nobody has told you anything worth keeping yet.</div>`;
  if(q){const hit=e=>[e.l,e.s,e.w,e.r,e.pn,e.ro].some(x=>String(x||'').toLowerCase().includes(q));
    const got=pages.map(pg=>{const nameHit=[pg.name,pg.w,pg.ro].some(x=>String(x||'').toLowerCase().includes(q));return {pg,es:nameHit?pg.es:pg.es.filter(hit)};}).filter(x=>x.es.length);
    if(!got.length)return `<div class="jn-empty">Nothing you were told matches.</div>`;
    return got.sort((a,b)=>a.pg.name.localeCompare(b.pg.name)).map(x=>_jnPageHTML(x.pg,x.es)).join('');}
  const open=_jnPage&&pages.find(pg=>pg.pk===_jnPage);
  if(open)return `<div class="jn-back"><a href="#" onclick="journalPage(null);return false">← All you were told</a></div>`+_jnPageHTML(open);
  const towns=new Map();for(const pg of pages){const w=pg.w||'Elsewhere';if(!towns.has(w))towns.set(w,{p:[],w:[]});towns.get(w)[pg.k==='w'?'w':'p'].push(pg);}
  const row=pg=>`<div class="jn-line jn-who" data-pk="${_jnEsc(pg.pk).replace(/"/g,'&quot;')}" onclick="journalPage(this.dataset.pk)"><span class="jn-time">${pg.es.length}</span><span class="jn-text"><b>${_jnEsc(pg.name)}</b> <span class="jn-state">${pg.k==='w'?'told by '+[...pg.tellers].map(_jnEsc).join(', '):_jnEsc(pg.ro)}</span></span></div>`;
  return [...towns.keys()].sort((a,b)=>a.localeCompare(b)).map(w=>{const t=towns.get(w);const by=(a,b)=>a.name.localeCompare(b.name);
    return (t.p.length?`<div class="jn-day"><div class="jn-head">${_jnEsc(w)} · People</div>${t.p.sort(by).map(row).join('')}</div>`:'')+(t.w.length?`<div class="jn-day"><div class="jn-head">${_jnEsc(w)} · Places</div>${t.w.sort(by).map(row).join('')}</div>`:'');}).join('');
}
function journalPage(pk){_jnPage=pk||null;const L=document.getElementById('jn-topics');if(L)L.innerHTML=_jnTopicsHTML();}
// S491 — a line of your own (DECISION #132, part C): written from the Journal's By day view, up to 500 characters, kept
// as a journal line of kind 'note' with its date like any other
function journalNote(text){const t=String(text||'').replace(/\s+/g,' ').trim().slice(0,500);if(!t)return false;addLog('✎',t);GAME_LOG[GAME_LOG.length-1].note=true;return true;}
function journalNoteSubmit(){const el=document.getElementById('jn-note');if(!el)return;if(journalNote(el.value)){el.value='';renderJournal();const n=document.getElementById('jn-note');if(n)n.focus();}}
function journalSearch(v){_jnSearch=String(v||'');const L=document.getElementById('jn-topics');if(L)L.innerHTML=_jnTopicsHTML();}
let _jnView='day';
function _jnEsc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
// S495 — names in an entry are links to their topic (DECISION #132, part C): a name the Topics view knows (who told you,
// the town they told you in, or a capitalised name in a topic's label past its first word, *Tell me about Ashenmoor.*)
// is a link wherever a journal line says it, whole word and case as written; a click opens Topics searched for it
function journalNames(){
  const T=worldState.told||{},N=new Set();
  Object.values(T).forEach(e=>{if(!e)return;[e.s,e.w].forEach(x=>{x=String(x||'').trim();if(x.length>=3)N.add(x);});
    const w=String(e.l||'').replace(/[?.!,;:—]/g,' ').split(/\s+/).filter(Boolean);let run=[];
    const flush=()=>{if(run.length){const n=run.join(' ');if(n.length>=3)N.add(n);}run=[];};
    for(let i=1;i<w.length;i++){if(/^[A-Z][a-z’']+$/.test(w[i]))run.push(w[i]);else flush();}flush();});
  return [...N].sort((a,b)=>b.length-a.length);
}
function _jnLinked(text,names){
  text=String(text);if(!names||!names.length)return _jnEsc(text);
  const re=new RegExp('(^|[^\\p{L}\\p{N}])('+names.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{N}])','gu');
  let out='',at=0;text.replace(re,(m,pre,name,off)=>{const i=off+pre.length;out+=_jnEsc(text.slice(at,i))+`<a class="jn-link" href="#" data-n="${_jnEsc(name).replace(/"/g,'&quot;')}" onclick="journalLink(this.dataset.n);return false">${_jnEsc(name)}</a>`;at=i+name.length;return m;});
  return out+_jnEsc(text.slice(at));
}
function journalLink(name){_jnSearch=String(name||'');_jnPage=null;journalView('topics');}
function _jnTime(e){return gameDateLine(e.t,e.tod,'time');}
function renderJournal(){
  const body=document.getElementById('jn-body');if(!body)return;
  document.querySelectorAll('#jn-views button').forEach(b=>b.classList.toggle('active',b.dataset.v===_jnView));
  const L=GAME_LOG.filter(e=>e&&typeof e.text==='string');
  if(_jnView==='due'){const now=worldState.gameTimeAbsMinutes||0,D=(typeof calendarDue==='function'?calendarDue():[]);
    const when=at=>{const dd=Math.floor(at/1440)-Math.floor(now/1440);return dd<=0?'today':dd===1?'tomorrow':`in ${dd} days`;};
    body.innerHTML=`<div class="jn-head" style="margin-bottom:8px">Today is ${_jnEsc(calDateLine(now))}</div>`+(D.length?D.map(e=>`<div class="jn-line jn-due"><span class="jn-time">${when(e.at)}</span><span class="jn-text">${_jnEsc(e.icon)} ${_jnEsc(e.text)} <span class="jn-state">${_jnEsc(calDateLine(e.at))}</span></span></div>`).join(''):'<div class="jn-empty">Nothing falls due.</div>');return;}
  if(_jnView==='topics'){body.innerHTML=`<input id="jn-search" type="search" placeholder="Search what you were told" autocomplete="off" oninput="journalSearch(this.value)"><div id="jn-topics"></div>`;const inp=document.getElementById('jn-search');inp.value=_jnSearch;journalSearch(_jnSearch);return;}
  const noteBox=_jnView==='day'?'<div id="jn-write"><textarea id="jn-note" maxlength="500" rows="2" placeholder="Write a line of your own (Enter writes it)" onkeydown="if(event.key===\'Enter\'&&!event.shiftKey){event.preventDefault();journalNoteSubmit();}"></textarea><button type="button" onclick="journalNoteSubmit()">Write it</button></div>':'';
  if(!L.length){body.innerHTML=noteBox+'<div class="jn-empty">Nothing written yet.</div>';return;}
  const qd=id=>(typeof QUEST_DEFS!=='undefined'&&QUEST_DEFS.find(x=>x.id===id))||(worldState.quests||[]).find(x=>x&&x.id===id)||null; // S510 — or one of the world's
  const names=journalNames();
  const line=(e,withQ)=>{const d=e.q&&withQ?(qd(e.q)||(e.qt?{title:e.qt}:null)):null;
    return `<div class="jn-line${e.q?' jn-q':''}${e.note?' jn-note':''}"><span class="jn-time">${typeof e.t==='number'?_jnEsc(_jnTime(e)):''}</span><span class="jn-text">${_jnEsc(e.icon||'')} ${d?`<b>${_jnEsc(d.title)}</b> — `:''}${_jnLinked(e.text,names)}</span></div>`;};
  let html='';
  if(_jnView==='quest'){
    const ids=[];L.forEach(e=>{if(e.q&&ids.indexOf(e.q)<0)ids.push(e.q);});
    const wq=id=>(worldState.quests||[]).find(x=>x&&x.id===id);
    const gact=id=>{const G=worldState.guild||{};for(const k in G){const t=G[k]&&G[k].active;if(t&&t.id===id)return t;}return null;};
    const st=id=>{const ga=gact(id);if(ga)return ga.doneAt!=null?'reward':'active';const w=wq(id);if(!w&&!(typeof QUEST_DEFS!=='undefined'&&QUEST_DEFS.some(x=>x.id===id)))return L.some(e=>e.q===id&&e.qk==='complete')?'complete':'';if(w&&!(typeof QUEST_DEFS!=='undefined'&&QUEST_DEFS.some(x=>x.id===id)))return w.turnedIn?(w.lapsed?'':'complete'):w.done?'reward':'active';return typeof qState==='function'?qState(id):'';};const inHand=id=>st(id)==='active'||st(id)==='reward';
    ids.sort((a,b)=>(inHand(b)?1:0)-(inHand(a)?1:0));
    // S776 — the Makers' tools you have tried and not taken (DECISION #175, B): the rule, with its number, in the menu voice
    const notYet=(typeof artifactsNotYet==='function')?artifactsNotYet():[];
    if(notYet.length)html+=`<div class="jn-day jn-notyet"><div class="jn-head">Things not yet yours</div>${notYet.map(x=>`<div class="jn-line"><span class="jn-time"></span><span class="jn-text">${_jnEsc(x.text)}</span></div>`).join('')}</div>`;
    // S1397 — the great gates' page (great-gates-build.md's UI): the tools' lines by date, a row a gate torn or sealed, the lock's line under them
    const gp=(typeof greatJournal==='function')?greatJournal():null,gl=(t,x)=>`<div class="jn-line"><span class="jn-time">${t}</span><span class="jn-text">${_jnEsc(x)}</span></div>`;
    if(gp)html+=`<div class="jn-day jn-great"><div class="jn-head">Great gates</div>${gp.lines.map(x=>gl(_jnEsc(gameDateLine(x.t,x.t%1440,'short')),x.text)).join('')}${gp.rows.map(x=>gl('',x)).join('')}${gp.lock?gl('',gp.lock):''}</div>`;
    if(!ids.length)html+='<div class="jn-empty">No quest has been written into the journal yet.</div>';
    ids.forEach(id=>{const d=qd(id)||{title:(L.find(e=>e.q===id&&e.qt)||{}).qt||id},s=st(id);
      html+=`<div class="jn-day"><div class="jn-head">${_jnEsc(d?d.title:id)}<span class="jn-state">${s==='complete'?'complete':inHand(id)?'in hand':''}</span></div>`+
        L.filter(e=>e.q===id).map(e=>`<div class="jn-line jn-q"><span class="jn-time">${typeof e.t==='number'?_jnEsc(gameDateLine(e.t,e.tod,'short')):''}</span><span class="jn-text">${_jnLinked(e.text,names)}</span></div>`).join('')+'</div>';});
  } else {
    const days=new Map();L.forEach(e=>{const k=typeof e.t==='number'?Math.floor(e.t/1440):-1;if(!days.has(k))days.set(k,[]);days.get(k).push(e);});
    [...days.keys()].sort((a,b)=>b-a).forEach(k=>{
      // S654 — one line a quest event (Michael's A on #183): a plain line of the same minute that repeats a quest line's title (*Quest: First Blood*, *First Blood: 56 gold.*) is not shown beside the quest's own words
      const D=days.get(k),qs=D.filter(e=>e.q&&typeof e.t==='number').map(e=>({t:e.t,title:String((qd(e.q)||{}).title||e.qt||'')})).filter(x=>x.title.length>=3);
      const echo=e=>!e.q&&!e.note&&typeof e.t==='number'&&qs.some(x=>x.t===e.t&&String(e.text).includes(x.title));
      html+=`<div class="jn-day"><div class="jn-head">${k<0?'Undated':_jnEsc(gameDateLine(k*1440,0,'date'))}</div>`+D.filter(e=>!echo(e)).map(e=>line(e,true)).join('')+'</div>';});
  }
  body.innerHTML=noteBox+html;
}
function journalView(v){_jnView=(v==='quest'||v==='topics'||v==='due')?v:'day';renderJournal();}
// ── HUB ──────────────────────────────────────────────────────
let hubOpen=false,dollSelectedSlot=null;
// The tab the hub last showed: Tab reopens the hub there (Michael, 6 Oct 2026). Map until a tab has been seen.
let hubLastTab='map';
function _hubVitals(){try{const s=(id,v,m,n)=>{const b=document.getElementById(id);if(b)b.style.width=Math.max(0,Math.min(100,v/m*100))+'%';const t=document.getElementById(n);if(t)t.textContent=Math.floor(v)+' / '+m;};s('hv-hp',PHP,effMaxHP(),'hv-hpn');s('hv-mp',mana,effMaxMana(),'hv-mpn');s('hv-st',stamina,effMaxStamina(),'hv-stn');}catch(e){}}
let _hubVitalsT=null;
function openHub(tab){_hubVitals();if(!_hubVitalsT)_hubVitalsT=setInterval(()=>{if(!hubOpen){clearInterval(_hubVitalsT);_hubVitalsT=null;return;}_hubVitals();},200);_releasePointerLockForMenu();hubOpen=true;blocking=false;document.getElementById('hub').style.display='flex';hubTab(tab||'inv');}
function closeHub(){hubOpen=false;if(typeof chartDone==='function')chartDone();document.getElementById('hub').style.display='none';hideBagTooltip();setQuickDestroy(false);G.focus();}
// S952 — the Skills tab, plain markup until the parchment kit (#142 A): the level's marks, then 23 rows, majors first
function renderHubSkills(){const head=document.getElementById('skill-head'),box=document.getElementById('skill-rows');if(!box)return;
  if(head)head.innerHTML=`Level <b>${level}</b> · marks <b>${+levelMarks.toFixed(2)}</b> of ${marksNeeded()} to the next${levelReady()?' — <span style="color:#ffd700">rest in a bed</span>':''}. A major's or minor's rise is a mark, any other a quarter; a quest handed in is two, a main-quest step three, a lord's job or a guild's task one.`;
  const S=skillsReady(),tag=id=>skillMajors.includes(id)?'major':skillMinors.includes(id)?'minor':'',rank=id=>skillMajors.includes(id)?0:skillMinors.includes(id)?1:2;
  box.innerHTML=Object.keys(SKILL_DEF).sort((a,b)=>rank(a)-rank(b)).map(id=>{const s=S[id]||{lv:5,p:0},need=s.lv>=100?1:skillCost(s.lv),a=ATTR_DEF[SKILL_DEF[id].attr];
    return `<div class="sk-row" data-skill="${id}"><span class="sk-tag">${tag(id)}</span><span class="sk-name">${SKILL_DEF[id].label}</span><span class="sk-gov">${a?a.label:''}</span><span class="sk-lv">${s.lv}</span><div class="sk-bar"><div style="width:${s.lv>=100?100:Math.min(100,s.p/need*100)}%"></div></div></div>${skPerkLine(id,s.lv)}`;}).join('');}
// S973 — each skill's four perks under its row: lit when held; one not yet built says so in its tooltip
function skPerkLine(id,lv){const P=PERK_DEF[id];if(!P)return '';return `<div class="sk-perks">${P.map((q,i)=>{const r=PERK_RANKS[i],live=PERK_LIVE.has(id+':'+r),held=live&&lv>=r;
    return `<span class="sk-perk${held?' held':''}${live?'':' later'}" data-perk="${id}:${r}" title="${r}: ${q[1]}${live?'':' — not yet in the game'}">${r} ${q[0]}</span>`;}).join('')}</div>`;}
function hubTab(name){sndTabSwitch();
  const tabs=['inv','magic','attrs','quests','journal','log','map','skills']; /* S952 — Skills last, so the others keep their places */
  if(tabs.includes(name))hubLastTab=name;
  document.querySelectorAll('.hub-tab').forEach((t,i)=>t.classList.toggle('active',tabs[i]===name));
  document.querySelectorAll('.hub-panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('hpanel-'+name).classList.add('active');
  if(name==='inv')renderHubInv();if(name==='magic')renderHubMagic();
  if(name==='attrs')renderHubAttrs();if(name==='skills')renderHubSkills();if(name==='quests')renderQuestLog();if(name==='journal')renderJournal();if(name==='log')renderLog();
  if(name==='map'){wmInit();wmSyncZone();if(typeof WORLD!=='undefined'){if(activeZoneId==='world')WORLD.openMap();else WORLD.closeMap();}} // v80 — world map takes over the pane in the streamed world
}
function slotTierColor(it){
  if(!it)return null;
  // New item system — use material colour
  if(it.matCol)return'#'+it.matCol.toString(16).padStart(6,'0');
  // Legacy name fallback
  if(it.name&&it.name.includes('Legendary'))return'#ffaa00';
  if(it.name&&it.name.includes('Mystic'))return'#9944ff';
  if(it.name&&it.name.includes('Enchant'))return'#4466ff';
  if(it.name&&(it.name.includes('Steel')||it.name.includes('Iron')||it.name.includes('Chain')))return'#aabbcc';
  return'#c8a84a';
}
// All equipment slots in layout order
const EQ_SLOTS=[
  {key:'head',   lbl:'Head',     ico:'🪖', def:null},
  {key:'back',   lbl:'Back',     ico:'🧥', def:null}, // S552 — a cloak (#148)
  {key:'amulet', lbl:'Amulet',   ico:'📿', def:null},
  {key:'offhand',lbl:'Off-hand', ico:'🛡', def:null},
  {key:'chest',  lbl:'Chest',    ico:'👕', def:{name:'Tattered Tunic',ico:'👕',def:1}},
  {key:'weapon', lbl:'Weapon',   ico:'⚔️', def:{name:'Rusty Sword',ico:'⚔️',atk:[10,18]}},
  {key:'ring',   lbl:'Ring',     ico:'💍', def:null},
  {key:'hands',  lbl:'Hands',    ico:'🧤', def:null},
  {key:'ammo',   lbl:'Ammo',     ico:'🏹', def:null},
  {key:'legs',   lbl:'Legs',     ico:'👖', def:{name:'Worn Breeches',ico:'👖',def:1}},
  {key:'feet',   lbl:'Feet',     ico:'👢', def:{name:'Leather Boots',ico:'👢',def:0}},
];
// Inventory sub-tab state — persists across open/close of hub. 'all' by default.
let invSubtab = 'all';
function setInvSubtab(name){
  invSubtab = name;
  document.querySelectorAll('.inv-subtab').forEach(b=>b.classList.toggle('active', b.dataset.sub===name));
  renderHubInv();
}

// v61r: per-subtab sort preference. Each entry is {col, dir} where col is
// 'name'|'stat'|'wt'|'val' (or null for default tier+name sort) and dir is
// 'desc'|'asc'. Persists for the session across hub open/close. Separate
// preferences per subtab so the player can e.g. sort weapons by ATK and potions
// by heal amount independently without toggling them back each time.
const invSort = {all:{col:null,dir:'desc'}, weapon:{col:null,dir:'desc'}, armor:{col:null,dir:'desc'}, consumable:{col:null,dir:'desc'}, misc:{col:null,dir:'desc'}};
// Cycle order on repeated clicks to the same column: desc → asc → off (default).
// Clicking a different column jumps straight to desc on that column.
function cycleInvSort(col){
  const s = invSort[invSubtab];
  if(s.col!==col){ s.col=col; s.dir='desc'; }
  else if(s.dir==='desc'){ s.dir='asc'; }
  else { s.col=null; s.dir='desc'; }
  renderHubInv();
}
window.cycleInvSort = cycleInvSort;

// Semantic sort key for the Stat column. Weapons sort by mid-atk, armor/shields
// by def (shields fall back to block% × 100), potions by heal/mana/stam amount,
// herbs by effect amount, books by attribute-letter order, misc → 0 (piles at end).
function _statSortKey(it){
  if(!it) return 0;
  if(it.type==='equip' && it.atk) return (it.atk[0]+it.atk[1])/2;
  if(it.type==='equip' && it.block!==undefined) return (it.def||0) + it.block*100;
  if(it.type==='equip' && it.def!==undefined) return it.def||0;
  if(it.type==='potion') return it.heal || it.mana || it.stam || 0;
  if(it.type==='herb' && it.effect) return it.effect.amount || 0;
  return 0;
}

// v61r: quick-destroy modifier. While invQuickDestroy is true (player holds X
// with the hub open), clicking a trash icon skips the confirmation step and
// deletes immediately. Tracked via keydown/keyup listeners installed once at
// hub-open time. Visual feedback: the destroy-hint line in the weight area
// swaps to a highlighted state.
let invQuickDestroy = false;
function setQuickDestroy(on){
  if(invQuickDestroy===on) return;
  invQuickDestroy = on;
  // Light up all destroy icons so the player can see the mode is active.
  // Also flip the hint text. No full re-render needed — just touch the classes.
  document.querySelectorAll('.inv-destroy').forEach(el=>el.classList.toggle('quick', on));
  // v61s: also tag the item rows so the hover cue shifts from "use/equip" to
  // "destroy" — any click on the row destroys, so the visual feedback should
  // make that obvious.
  document.querySelectorAll('.inv-item').forEach(el=>el.classList.toggle('quick-destroy', on));
  const hint=document.getElementById('inv-destroy-hint');
  if(hint) hint.classList.toggle('active', on);
}

// S2213 — the Kit tab (Michael's B on #1504, docs/design/adventurers-kit.md): each piece of the working kit you hold, with one line of
// what it does; the rest greyed, with where they are sold. The pack's row says how much it holds.
const KIT_ROWS=[
  {has:b=>b.tool==='pack',lbl:'Pack',line:'the first 20 kg of tools and goods weigh nothing; past 10 kg in it you roll heavy',sold:'goods shops'},
  {has:b=>b.tool==='pick',lbl:'Miner’s pick',line:'ore from a vein, Mining',sold:'smiths and goods shops'},
  {has:b=>b.tool==='hatchet',lbl:'Hatchet',line:'logs from a tree, Woodcutting',sold:'smiths and goods shops'},
  {has:b=>b.tool==='joiner',lbl:'Joiner’s kit',line:'work at the bench: planks, bucklers, arrows, Joinery',sold:'smiths and goods shops'},
  {has:b=>b.tool==='shovel',lbl:'Shovel',line:'clay from a bank',sold:'goods shops'},
  {has:b=>b.tool==='skinknife',lbl:'Skinning knife',line:'the hide off a hunted body',sold:'goods shops'},
  {has:b=>b.tool==='messkit',lbl:'Mess kit',line:'a dish in the pot at a campfire, Cooking',sold:'goods shops'},
  {has:b=>typeof TINDERBOX_NAME!=='undefined'&&b.name===TINDERBOX_NAME,lbl:'Tinderbox',line:'a campfire',sold:'goods shops and inns'},
  {has:b=>!!b.roll,lbl:'Bedroll',line:'a night in the open',sold:'goods shops'},
  {has:b=>!!b.tent,lbl:'Tent',line:'a night in the open one grade better, and the weather one grade less',sold:'goods shops'},
  {has:b=>b.tool==='rod',lbl:'Fishing rod',line:'cast at water 0.6 m deep; strike within a second of the bite',sold:'goods shops'},
  {has:b=>b.tool==='glass',lbl:'Spyglass',line:'the view ×5 by day: a ship’s card, and far places pencilled on your map',sold:'harbour goods shops'},
  {has:b=>b.tool==='net',lbl:'Fishing net',line:'from your deck over a school: 3 to 5 fish for the sea chest',sold:'harbour goods shops'},
  {has:b=>b.tool==='stone',lbl:'Diver’s stone',line:'under water you sink at 3.5 m/s and hold your depth; Space lets one go and you rise',sold:'harbour goods shops'},
  {has:b=>!!b.vessel,lbl:'Water vessel',line:'water to drink on the road',sold:'goods shops and inns'},
];
function kitRows(){return KIT_ROWS.map(R=>{const it=BAG.find(b=>b&&R.has(b));return {lbl:R.lbl,line:R.line,sold:R.sold,it:it||null};});}
function renderKitList(list){
  const P=typeof packCarried==='function'&&hasPack()?packCarried():null;
  kitRows().forEach(r=>{const el=document.createElement('div');el.className='inv-kit-row'+(r.it?'':' kit-missing');
    el.style.cssText='display:flex;gap:8px;align-items:baseline;padding:4px 6px;border-bottom:1px solid rgba(200,168,74,.08);font-size:11px;'+(r.it?'color:#e0d0a0':'color:#6a5a38');
    const nm=r.it?r.it.name:r.lbl,ico=r.it?(r.it.ico||''):'·';
    const extra=r.it&&r.it.tool==='pack'&&P!=null?` — ${P.toFixed(1)} / ${PACK_HOLD} kg in it`:'';
    el.innerHTML=`<span style="width:18px;text-align:center">${ico}</span><span style="min-width:120px;font-weight:${r.it?600:400}">${nm}</span><span style="flex:1">${r.it?r.line+extra:'sold at '+r.sold}</span>`;
    list.appendChild(el);});
}
// Classify an item into one of the four categories used for sub-tabs.
// Weapons: equip+slot=weapon. Armor: any other equip slot (includes shields/torches via offhand). Consumable: potion/herb. Misc: everything else.
function itemCategory(it){
  if(!it) return 'misc';
  if(it.type==='equip' && it.slot==='weapon') return 'weapon';
  if(it.type==='equip') return 'armor';
  if(it.type==='potion' || it.type==='herb' || it.type==='book') return 'consumable';
  return 'misc';
}
// Short stat string for the "Stat" column on each item row.
function itemStatShort(it){
  if(!it) return '';
  if(it.type==='equip' && it.atk){
    const lo = it.atk[0], hi = it.atk[1];
    // v61t: compact damage-type tag — single letter instead of the full word.
    // Eliminates the "ATK 9–11 · Sl..." truncation that came from the old
    // 3-col grid. Full word stays in the tooltip via itemDesc.
    const wt = it.wType || (it.weaponShape && WSHAPE_TO_WTYPE[it.weaponShape]) || '';
    const wtLbl = wt ? ' ' + wt.charAt(0).toUpperCase() : '';
    return `ATK ${lo}–${hi}${wtLbl}`;
  }
  // Shields carry BOTH block and def now — show both so the player can tell
  if(it.type==='equip' && it.block!==undefined){
    const blockStr = `Block ${Math.round(it.block*100)}%`;
    return it.def ? `${blockStr} · DEF +${it.def}` : blockStr;
  }
  if(it.type==='equip' && it.torchType) return 'Light';
  if(it.type==='equip' && it.def!==undefined) return `DEF +${it.def}`;
  if(it.type==='equip' && it.enchant) return it.enchant.name.replace(/^of /,'');
  // v64 — Ammo (arrows). Show arrow damage range. wType single-letter tag
  // mirrors weapons. Drawn-bow contribution isn't shown here (that's the
  // bow's tooltip job), so the player can read "this arrow adds 3-6 dmg"
  // clearly without confusing it with the bow's atk roll.
  if(it.type==='ammo' && it.arrowDmg){
    const lo = it.arrowDmg[0], hi = it.arrowDmg[1];
    const wt = it.wType || 'pierce';
    const wtLbl = wt ? ' ' + wt.charAt(0).toUpperCase() : '';
    return `+${lo}–${hi}${wtLbl}`;
  }
  if(it.type==='potion' && it.heal) return `+${it.heal} HP`;
  if(it.type==='potion' && it.mana) return `+${it.mana} MP`;
  if(it.type==='potion' && it.stam) return `+${it.stam} Stam`;
  // v61x: effect-shaped potions (Regen/Focus/Energy/Warding/Swiftness tonics).
  // Show rate-per-second for regen lines, percentage for resist/sprint lines,
  // followed by duration. Mirrors the format used in the tooltip so the stat
  // column and tooltip teach the same vocabulary.
  if(it.type==='potion' && it.effect){
    const e = it.effect;
    const dur = e.duration ? `, ${e.duration}s` : '';
    if(e.type==='hpRegen') return `+${e.rate}/s HP${dur}`;
    if(e.type==='mpRegen') return `+${e.rate}/s MP${dur}`;
    if(e.type==='stRegen') return `+${e.rate}/s Stam${dur}`;
    if(e.type==='dmgReduce') return `-${e.pct}% dmg${dur}`;
    if(e.type==='sprintSpeed') return `+${e.pct}% sprint${dur}`;
    return '—';
  }
  // v61t: herbs — each effect.type needs its own formatting. The old fallback
  // printed the raw key ("stamina", "mana", "damage") which was unhelpful and
  // stripped the amount entirely. Named effects get a '+N unit' label matching
  // the potion rendering; anything genuinely unknown falls through to '—'.
  if(it.type==='herb' && it.effect){
    const e = it.effect;
    if(e.type==='heal')    return `+${e.amount} HP`;
    if(e.type==='mana')    return `+${e.amount} MP`;
    if(e.type==='stamina') return `+${e.amount} Stam`;
    if(e.type==='damage')  return `${e.amount} dmg`; // self-damage on consume (Caor Dubh)
    return '—';
  }
  if(it.type==='book'){
    // Show "+1 Attr" if unread, "Read" if already absorbed
    const def=BOOKS.find(b=>b.id===it.bookId);
    if(!def) return 'Book';
    const read=booksRead.has(def.id);
    if(!def.attr) return read ? 'Read' : 'Lore';
    const attrLbl=(typeof ATTR_DEF!=='undefined'&&ATTR_DEF[def.attr])?ATTR_DEF[def.attr].label:def.attr;
    return read ? `Read` : `+1 ${attrLbl}`;
  }
  if(it.type==='misc') return '—';
  return '';
}
// v61q: destroy-item flow — two-click inline confirmation. First click swaps
// the trash glyph for a red ✕ and sets a 2s auto-revert timer; second click on
// the SAME cell (while it's in 'confirming' state) actually removes the item.
// Any other destroy click clears prior confirmations. All state lives on the
// DOM via the `.confirming` class, so re-rendering the inventory naturally
// resets everything without a separate cleanup pass.
function requestDestroyItem(i, el){
  if(!el) return;
  // v61ad: unique items (quest-bound, story-critical) are non-destroyable.
  // Blocks both the confirm-click path and the hold-X quick-destroy path.
  // Toast explains; no state change. Currently covers: Forge-Man's Hammer,
  // Edna's Rubbing, Royal Mage Commission, Aldwyn's Seal (retroactively via
  // the name match below).
  {
    const it=BAG[i];
    if(it && (it.unique || it.name==="Aldwyn's Seal")){
      showMsg(`${it.name} cannot be destroyed.`, '#c8a84a');
      return;
    }
  }
  // v61r: quick-destroy mode — skip confirmation entirely while X is held.
  if(invQuickDestroy){
    const it=BAG[i];
    if(!it){ renderHubInv(); return; }
    const label = it.qty>1 ? `${it.qty}× ${it.name}` : it.name;
    BAG.splice(i,1);
    hideBagTooltip();
    renderHubInv();
    showMsg(`Destroyed ${label}`, '#a88');
    addLog('🗑', `Destroyed ${label}`);
    return;
  }
  // Clear any other in-flight confirmations (on sibling rows)
  document.querySelectorAll('.inv-destroy.confirming').forEach(other=>{
    if(other!==el){
      other.classList.remove('confirming');
      other.textContent='🗑';
      other.title='Destroy — click to confirm';
    }
  });
  if(el.classList.contains('confirming')){
    // Second click — destroy the item
    const it=BAG[i];
    if(!it){ renderHubInv(); return; }
    const label = it.qty>1 ? `${it.qty}× ${it.name}` : it.name;
    BAG.splice(i,1);
    hideBagTooltip();
    renderHubInv();
    showMsg(`Destroyed ${label}`, '#a88');
    addLog('🗑', `Destroyed ${label}`);
  } else {
    // First click — enter confirming state with auto-revert
    el.classList.add('confirming');
    el.textContent='✕';
    el.title='Click again to destroy';
    setTimeout(()=>{
      if(el.classList.contains('confirming')){
        el.classList.remove('confirming');
        el.textContent='🗑';
        el.title='Destroy — click to confirm';
      }
    }, 2000);
  }
}

function renderHubInv(){
  sheetFigShow(); /* S2066 — the sheet's portrait */
  EQ_SLOTS.forEach(s=>{
    const el=document.getElementById('ds-'+s.key);if(!el)return;
    const it=EQ[s.key];
    const icoEl=el.querySelector('.eq-slot-ico');
    if(icoEl){if(it)icoEl.innerHTML=iconHTML(it).replace('width:22px;height:22px','width:30px;height:30px').replace('font-size:13px','font-size:17px').replace('margin-right:6px','margin:0');else{icoEl.innerHTML=`<span style="display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:5px;background:#2a2420;box-shadow:inset 0 0 0 1px rgba(120,100,70,.35)"><span style="filter:grayscale(1) brightness(.5)">${s.ico}</span></span>`;}} // v80 — one icon family on the doll
    el.classList.toggle('has-item',!!it);
    const col=slotTierColor(it);
    el.style.borderColor=(col&&it)?col:'';
    el.onclick=()=>clickEqSlot(s.key);
    el.onmouseenter=()=>hoverEqSlot(s.key);
    el.onmouseleave=()=>hoverEqSlot(null);
  });
  // Weight bar + encumbrance state
  const _wt = totalCarryWeight();
  const _max = maxCarry();
  const _state = encumbranceState();
  const _col = encumbranceColor(_state);
  const wtFg = document.getElementById('hinv-wt-fg');
  if(wtFg){
    // Bar fills relative to 125% cap so the 80% (burdened) and 100% (overloaded) thresholds are visible.
    const pct = Math.min(100, (_wt / (_max * 1.25)) * 100);
    wtFg.style.width = pct + '%';
    wtFg.style.background = _col;
  }
  const wtText = document.getElementById('hinv-wt-text');
  if(wtText) wtText.textContent = _wt.toFixed(1) + ' / ' + _max.toFixed(0);
  const wtState = document.getElementById('hinv-wt-state');
  if(wtState){
    wtState.textContent = encumbranceLabel(_state);
    wtState.style.color = _col;
  }
  document.getElementById('hinv-gold').textContent=gold+' 🪙';
  // Build filtered, sorted list. We preserve original BAG indices so click/tooltip handlers stay correct.
  const list = document.getElementById('inv-list');
  if(!list) return;
  list.innerHTML='';
  if(invSubtab==='kit'){renderKitList(list);return;} /* S2213 — the kit page (#1504 B) */
  const indexed = BAG.map((it,i)=>({it,i}));
  const filtered = invSubtab==='all' ? indexed : indexed.filter(({it})=>itemCategory(it)===invSubtab);
  // v61r: apply the column sort if one is active, else fall back to the default
  // tier-desc-then-name sort that's been in place since v48. Name is an A→Z
  // comparison with dir flipping via sign; numeric columns subtract.
  const sortState = invSort[invSubtab] || {col:null,dir:'desc'};
  const dirMult = sortState.dir==='asc' ? 1 : -1;
  if(sortState.col==='name'){
    filtered.sort((a,b)=> (a.it.name||'').localeCompare(b.it.name||'') * dirMult);
  } else if(sortState.col==='stat'){
    filtered.sort((a,b)=> (_statSortKey(a.it)-_statSortKey(b.it)) * dirMult);
  } else if(sortState.col==='wt'){
    filtered.sort((a,b)=> (itemWeight(a.it)-itemWeight(b.it)) * dirMult);
  } else if(sortState.col==='val'){
    filtered.sort((a,b)=> (sellPrice(a.it)-sellPrice(b.it)) * dirMult);
  } else {
    filtered.sort((a,b)=>{
      const ta=a.it.tier||0, tb=b.it.tier||0;
      if(ta!==tb) return tb-ta;
      return (a.it.name||'').localeCompare(b.it.name||'');
    });
  }
  // v61s: every sortable header shows both ▲▼ arrows so the sort controls are
  // discoverable at rest. Only the active column + direction is gold; the rest
  // stay muted. Strips any prior rendered arrows so we don't stack glyphs on
  // re-render.
  document.querySelectorAll('.inv-cols span[data-sort]').forEach(sp=>{
    const col = sp.dataset.sort;
    const isActive = col===sortState.col;
    sp.classList.toggle('sort-active', isActive);
    const base = (sp.textContent||'').replace(/\s*[▲▼↑↓]+\s*$/,'').trim();
    const upCls   = (isActive && sortState.dir==='asc')  ? 'sa-active' : '';
    const downCls = (isActive && sortState.dir==='desc') ? 'sa-active' : '';
    sp.innerHTML = `${base}<span class="sort-arrows"><span class="${upCls}">▲</span><span class="${downCls}">▼</span></span>`;
  });
  if(!filtered.length){
    const empty=document.createElement('div');empty.className='inv-empty';
    empty.textContent = invSubtab==='all' ? 'Your bag is empty.' : `No ${invSubtab==='misc'?'miscellaneous':invSubtab} items.`;
    list.appendChild(empty);
    return;
  }
  filtered.forEach(({it,i})=>{
    // try/catch isolates a bad row so one malformed item can't hide the rest of the inventory.
    try {
      const row=document.createElement('div');
      // v61ar: dim/tint rows for items the player can't currently equip so
      // the gate is visible at-a-glance, before any hover or click. Only
      // applies to type==='equip' items with an unmet attribute requirement.
      // Other item types (potions, books, herbs) always click-through.
      let lockedClass='';
      if(it.type==='equip'){
        const req=canEquip(it);
        if(!req.ok) lockedClass=' inv-row-locked';
      }
      row.className='inv-row inv-item'+lockedClass;
      const tierCol = it.type==='equip' && it.matCol ? '#'+it.matCol.toString(16).padStart(6,'0') : '';
      const tierPip = tierCol ? `<span class="inv-tier-pip" style="background:${tierCol}"></span>` : '';
      const enchMark = it.type==='equip' && it.enchant ? '<span class="inv-ench-mark">✦</span>' : '';
      const qty = it.qty>1 ? `<span class="inv-qty">×${it.qty}</span>` : '';
      const wt = itemWeight(it);
      const val = sellPrice(it);
      const stat = itemStatShort(it);
      row.innerHTML = `
        <span class="inv-col-name">${tierPip}<span class="inv-ico">${iconHTML(it)}</span><span class="inv-name-text">${it.name}</span>${enchMark}${qty}</span>
        <span class="inv-col-stat">${stat}</span>
        <span class="inv-col-wt">${wt.toFixed(1)}</span>
        <span class="inv-col-val">${val}</span>
        <span class="inv-destroy" title="Destroy — click to confirm">🗑</span>`;
      // Attach destroy handler separately so the index stays captured in closure
      // (inline onclick with ${i} is fine too but this avoids string-escaping traps
      // if an item ever has weird characters in its name). Stops propagation so
      // the row's useItem/equip click doesn't fire when the player taps destroy.
      const destroyEl = row.querySelector('.inv-destroy');
      if(destroyEl) destroyEl.addEventListener('click', ev=>{
        ev.stopPropagation();
        requestDestroyItem(i, destroyEl);
      });
      // v61s: while X is held, clicking ANYWHERE on the row destroys — no need
      // to hit the small trash column precisely. Falls through to useItem
      // normally. The destroyEl handler above still triggers its own path
      // (stopPropagation keeps it out of this), so trash-clicks without X
      // continue to use the confirmation flow.
      row.onclick=()=>{
        if(invQuickDestroy){
          requestDestroyItem(i, destroyEl);
          return;
        }
        useItem(i);renderHubInv();hideBagTooltip();
      };
      row.addEventListener('mouseenter',ev=>scheduleBagTooltip(i,ev));
      row.addEventListener('mousemove',ev=>moveBagTooltip(ev));
      row.addEventListener('mouseleave',()=>hideBagTooltip());
      list.appendChild(row);
    } catch(err) {
      console.error('Inventory row render failed for item:', it, err);
    }
  });
}
// ── the sheet's portrait (Session 2066; Michael's C on #1363, OG-134, the concept artist's docs/prototypes/levelup/sheet.js) ─────────
// On the new look the Inventory's worn slots stand in two columns with your own body between them, lit, in a dark arched window with
// the HUD's bronze rim. The body is the third-person rig's (tpEnsure: the look's genome, dressed from EQ by tpHBDress), lent to the
// portrait's own scene for the draw and given back in the same call, posed standing at ease (pwIdle at rest, through tpHBPose). The
// game's renderer draws it into a half-float target (its lights unclamped), then one quad tone-maps it with ACES into a byte target that
// is read back onto the canvas: one WebGL context, the body's geometry and textures shared. It is drawn when the panel opens or the kit
// changes, and on a drag (which turns it); nothing ticks while the hub is open. The old look keeps the grid as approved (A).
/* three's ACES fit (RRT and ODT), straight alpha out: the shadow's black stays black at its own alpha over the window; the portrait's and
   the item card's picture's (S2786) */
const FIG_ACES_VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',FIG_ACES_FS=`uniform sampler2D t;uniform float ex;varying vec2 vUv;
vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 aces(vec3 c){const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
  const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));c*=ex/.6;c=I*c;c=rrt(c);c=O*c;return clamp(c,0.,1.);}
void main(){vec4 s=texture2D(t,vUv);float a=clamp(s.a,0.,1.);vec3 c=a>.001?s.rgb/a:vec3(0.);gl_FragColor=vec4(aces(c),a);}`;
const SHEET_FIG={yaw:-.32,wr:1.5,done:new WeakSet(),compiling:false,sig:'',scene:null,cam:null,key:null,rt:null,out:null,q:null,qs:null,qc:null,buf:null,W:0,H:0,ms:0,n:0,tris:0,calls:0,err:'',owed:false,drag:null};
function sheetFigOk(){return typeof hbOn==='function'&&hbOn()&&typeof REN!=='undefined'&&!!REN&&typeof tpEnsure==='function';}
function sheetFigSetup(W,H){const F=SHEET_FIG;
  if(!F.scene){const sc=new THREE.Scene();F.scene=sc;
    // the lights at the game's legacy scale (05-compat.js: the prototype's physical numbers ÷ π): a warm key high on the left with a soft
    // shadow, a soft fill, a cool rim behind on the right and a warm one behind on the left
    sc.add(new THREE.HemisphereLight(0xf4ead8,0x4a3a28,.2));
    const key=new THREE.DirectionalLight(0xffe2b8,1.05);key.position.set(-2.2,3.4,3.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-1.2,right:1.2,top:2.4,bottom:-.2,near:.5,far:9});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0004;key.shadow.normalBias=.02;sc.add(key);F.key=key;
    const rim=new THREE.DirectionalLight(0xa8c4ff,.8),rim2=new THREE.DirectionalLight(0xffd8a0,.26);rim.position.set(2.4,2.6,-2.8);rim2.position.set(-2.6,1.2,-2.4);sc.add(rim,rim2);
    // a floor that takes only the shadow, so the figure stands on something
    const fl=new THREE.Mesh(new THREE.CircleGeometry(.75,48).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.55}));fl.receiveShadow=true;sc.add(fl);
    F.cam=new THREE.PerspectiveCamera(18,W/H,.5,30);
    F.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:null},ex:{value:1}},depthTest:false,depthWrite:false,blending:THREE.NoBlending,
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      /* three's ACES fit (RRT and ODT), straight alpha out: the shadow's black stays black at its own alpha over the window */
      fragmentShader:FIG_ACES_FS}));
    F.q.frustumCulled=false;F.qs=new THREE.Scene();F.qs.add(F.q);F.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);}
  if(F.W!==W||F.H!==H){if(F.rt)F.rt.dispose();if(F.out)F.out.dispose();F.W=W;F.H=H;
    F.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:THREE_LEGACY?0:4});F.out=new THREE.WebGLRenderTarget(W,H,{depthBuffer:false});
    F.q.material.uniforms.t.value=F.rt.texture;F.buf=new Uint8Array(W*H*4);F.cam.aspect=W/H;F.cam.updateProjectionMatrix();}
}
// lend the third-person body to the portrait's scene, posed standing at ease and turned; giveBack undoes all of it in the same call
function sheetFigLend(R){const F=SHEET_FIG,rig=R.rig,root=R.root,keep={p:root.parent,pos:root.position.clone(),rot:root.rotation.clone(),vis:root.visible,L:rig.hb.L,m:[]};
  root.traverse(m=>{if(m.isMesh){keep.m.push([m,m.castShadow,m.frustumCulled]);m.castShadow=true;m.frustumCulled=false;}});
  F.scene.add(root);root.position.set(0,0,0);root.rotation.set(0,F.yaw,0);root.visible=true;hbLevel(rig,0);
  /* the weapon's wrist turned so the blade hangs by the thigh rather than pointing at you */
  const P=pwIdle(0,{});if(R.weapon)P.wrR=[F.wr,0,P.wrR[2]];pwApply(rig,P);root.updateMatrixWorld(true);
  /* S2087 — a staff, a spear or a two-hander planted on the floor rather than hung from the fist (tpRestPose, 54-thirdperson.js) */
  const rest=typeof tpRestPose==='function'&&tpRestPose(R);tpHBPose(R);if(rest)tpRestHeld(R);return keep;}
function sheetFigGiveBack(R,keep){const root=R.root;SHEET_FIG.scene.remove(root);if(keep.p)keep.p.add(root);root.position.copy(keep.pos);root.rotation.copy(keep.rot);root.visible=keep.vis;
  if(keep.L>0)hbLevel(R.rig,keep.L);for(const [m,c,f] of keep.m){m.castShadow=c;m.frustumCulled=f;}root.updateMatrixWorld(true);}
// draw the body into the canvas now; false (with SHEET_FIG.err) when there is nothing to draw yet. The first draw of a material it has
// not drawn before compiles its programs first (compileAsync, for the target, and the window's quad for its own) and draws when they are
// ready: where the browser compiles in parallel (KHR_parallel_shader_compile) that is off the main thread. The shadow pass's depth programs
// for the skinned parts (6 at s1682) have no compile of their own in three and are made in the first draw. Headless SwiftShader has no
// such extension: compileAsync resolves at once and every program (20 at s1682, 15 materials) is compiled in the first draw, which holds
// the page 50 s alone and 75–150 s beside other boots, once a boot (Session 2345; the same 20 at S2066's build, s1440)
function sheetFigDraw(){const F=SHEET_FIG,cv=document.getElementById('eq-fig');F.owed=false;if(!cv||!sheetFigOk()||F.compiling)return false;
  const t0=performance.now(),dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(200*dpr),H=Math.round(332*dpr);
  let R;try{R=tpEnsure();}catch(e){F.err='build: '+e.message;return false;}
  if(!R||!R.rig||!R.rig.hb){F.err='no body';return false;}
  sheetFigSetup(W,H);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const mats=[];R.root.traverse(m=>{if(m.isMesh)for(const x of [].concat(m.material))if(x&&!F.done.has(x))mats.push(x);});
  if(mats.length&&typeof REN.compileAsync==='function'){let keep;F.compiling=true;
    try{keep=sheetFigLend(R);REN.setRenderTarget(F.rt);var p=REN.compileAsync(F.scene,F.cam);REN.setRenderTarget(F.out);p=Promise.all([p,REN.compileAsync(F.qs,F.qc)]);}catch(e){F.compiling=false;F.err='compile: '+e.message;return false;}finally{REN.setRenderTarget(null);if(keep)sheetFigGiveBack(R,keep);}
    p.then(()=>{for(const x of mats)F.done.add(x);F.compiling=false;F.err='';if(hubOpen)sheetFigOwe();},e=>{F.compiling=false;F.err='compile: '+(e&&e.message);});
    F.err='compiling';return false;}
  for(const x of mats)F.done.add(x);
  const raw=(typeof LAND!=='undefined'&&LAND.rawRender)||REN.render.bind(REN),cc=REN.getClearColor(new THREE.Color()),ca=REN.getClearAlpha(),ac=REN.autoClear,sa=REN.shadowMap.autoUpdate;let keep=null;
  try{keep=sheetFigLend(R);
    const st=R.rig.hb.st||1.76,fitH=st+.5,dist=fitH/2/Math.tan(THREE.MathUtils.degToRad(9)),aimY=st*.5-.07,pitch=.05;
    F.cam.position.set(0,aimY+Math.sin(pitch)*dist,dist);F.cam.lookAt(0,aimY,0);F.cam.updateMatrixWorld(true);
    REN.info.reset();REN.autoClear=true;REN.shadowMap.autoUpdate=true;REN.shadowMap.needsUpdate=true;
    REN.setClearColor(0x000000,0);REN.setRenderTarget(F.rt);REN.clear();raw(F.scene,F.cam);
    F.tris=REN.info.render.triangles;F.calls=REN.info.render.calls;
    REN.setRenderTarget(F.out);REN.clear();raw(F.qs,F.qc);
    REN.readRenderTargetPixels(F.out,0,0,W,H,F.buf);
  }catch(e){F.err='draw: '+e.message;console.warn('the sheet\'s portrait',e);return false;}
  finally{REN.setRenderTarget(null);REN.setClearColor(cc,ca);REN.autoClear=ac;REN.shadowMap.autoUpdate=sa;if(keep)sheetFigGiveBack(R,keep);}
  // the target's rows run bottom up
  const ctx=cv.getContext('2d'),img=ctx.createImageData(W,H),row=W*4;
  for(let y=0;y<H;y++)img.data.set(F.buf.subarray((H-1-y)*row,(H-y)*row),y*row);
  ctx.putImageData(img,0,0);F.ms=performance.now()-t0;F.n++;F.err='';return true;
}
// the panel's half: the slots in two columns round the figure on the new look, and a draw when what you wear has changed
function sheetFigShow(){const wrap=document.getElementById('eq-grid-wrap'),cv=document.getElementById('eq-fig');if(!wrap||!cv)return;
  const on=sheetFigOk();wrap.classList.toggle('fig',on);if(!on)return;
  if(!cv._figWired){cv._figWired=true;
    cv.addEventListener('pointerdown',e=>{SHEET_FIG.drag={x:e.clientX,y0:SHEET_FIG.yaw};try{cv.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();});
    cv.addEventListener('pointermove',e=>{const D=SHEET_FIG.drag;if(!D)return;SHEET_FIG.yaw=D.y0+(e.clientX-D.x)*.012;sheetFigOwe();});
    const up=()=>{SHEET_FIG.drag=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);}
  let sig='';try{sig=workWield(tpSig);}catch(e){}
  if(sig!==SHEET_FIG.sig||!SHEET_FIG.n){SHEET_FIG.sig=sig;sheetFigOwe();}
}
// one draw at the next frame however many asks came first (a drag's moves, a kit change's renders)
function sheetFigOwe(){if(SHEET_FIG.owed)return;SHEET_FIG.owed=true;requestAnimationFrame(()=>{if(SHEET_FIG.owed&&hubOpen)sheetFigDraw();else SHEET_FIG.owed=false;});}
// ── BAG ITEM TOOLTIP ──────────────────────────────────────────────────────
let _bagTipTimer=null,_bagTipEl=null;
function scheduleBagTooltip(idx,ev){
  // v61as: was setTimeout(...,500). The half-second gate read as
  // unresponsiveness once the player learned to expect tooltip-driven info
  // (especially the equip-requirement red line). Now fires on mouseenter.
  // hideBagTooltip on mouseleave still handles cleanup; positionBagTooltip
  // tracks the cursor on mousemove so brief diagonal traversals across
  // multiple rows don't flicker.
  hideBagTooltip();
  _bagTipEl=ev.currentTarget;
  showBagTooltip(idx,ev);
}
function moveBagTooltip(ev){
  const tip=document.getElementById('bag-tooltip');
  if(tip.style.display==='block')positionBagTooltip(ev);
}
function positionBagTooltip(ev){
  const tip=document.getElementById('bag-tooltip');
  const gRect=document.getElementById('g').getBoundingClientRect();
  let tx=ev.clientX-gRect.left+14,ty=ev.clientY-gRect.top-10;
  // Keep inside game container
  if(tx+tip.offsetWidth>gRect.width-4)tx=ev.clientX-gRect.left-tip.offsetWidth-10;
  if(ty+tip.offsetHeight>gRect.height-4)ty=gRect.height-tip.offsetHeight-4;
  tip.style.left=tx+'px';tip.style.top=ty+'px';
}
function hideBagTooltip(){
  clearTimeout(_bagTipTimer);_bagTipTimer=null;
  const tip=document.getElementById('bag-tooltip');
  tip.style.display='none';tip.innerHTML='';
}
function statDelta(label,newVal,oldVal,higherIsBetter=true){
  if(newVal===undefined&&oldVal===undefined)return'';
  const nv=newVal||0,ov=oldVal||0;
  const diff=nv-ov;
  let cls='same',sym='';
  if(diff!==0){const better=(diff>0)===higherIsBetter;cls=better?'better':'worse';sym=(diff>0?'+':'')+diff;}
  return `<div class="bt-row"><span class="bt-label">${label}</span><span class="bt-val">${newVal!==undefined?newVal:'—'}${sym?` <span class="bt-delta ${cls}">(${sym})</span>`:''}</span></div>`;
}
// S1863 — a weapon's weight in words: the rows' weights run 1.5 to 5 since v61, but the label still read them as 1, 2 and 3, so a dagger,
// a longsword, a mace, a flail, a staff or a maul read "undefined"
function weaponWeightLabel(w){return w<=2?'Light':w<=3.5?'Medium':'Heavy';}
// the old tooltip's rows, by kind: the card (itemCard, below) carries them on paper for the kinds it does not lay out itself
function bagTipRows(it){
  let html='<div class="bt-name">'+it.ico+' '+it.name+'</div>';
  if(it.qty>1)html+='<div class="bt-row"><span class="bt-label">Qty</span><span class="bt-val">'+it.qty+'</span></div>';
  // For equippable items show comparison
  if(it.type==='equip'&&it.slot){
    const cur=EQ[it.slot];
    if(it.nails)html+=`<div class="bt-row" style="color:#c8b880;font-size:9px">Hobnailed · ice grips, deep snow is only snow; louder on stone and planks</div>`; /* S2483 — the smith's nails (S2477), in its page's words */
    if(it.line==='light')html+=`<div class="bt-row" style="color:#c8b880;font-size:9px">Light armour · 3% harder to notice while sneaking</div>`; /* S564 */
    if(it.line==='robe')html+=`<div class="bt-row" style="color:#c8b880;font-size:9px">Robe · +${3*(it.tier||1)} max mana${it.slot==='chest'?' · Cool 1':''}</div>`; /* S564; S1917 — a robe chest cools (climate B) */
    if(it.slot==='chest'&&!it.line&&(it.tier||0)>=3)html+=`<div class="bt-row" style="color:#c8b880;font-size:9px">${(it.tier||0)>=4?'Plate':'Mail'} · heavy in the sun</div>`; /* S1917 — climate B: a grade more in Aurenne's heat */
    if(typeof implementOf==='function'&&implementOf(it))html+=`<div class="bt-row" style="color:#c8b880;font-size:9px">${implementDesc(it)}</div>`; /* S1863 — what an implement changes, in the page's words */
    if(it.virtue&&typeof CLOAK_KINDS!=='undefined'&&CLOAK_KINDS[it.virtue])html+=`<div class="bt-row" style="color:#c8b880;font-size:9px">Cloak · ${CLOAK_KINDS[it.virtue].virtue}${CLOAK_KINDS[it.virtue].swim<1?' · slower in the water':''}</div>`; // S552
    // Tier/material badge
    if(it.material){
      const mat=MATERIALS.find(m=>m.name===it.material);
      const tierCol=mat?'#'+mat.blade.toString(16).padStart(6,'0'):'#c8b880';
      html+=`<div class="bt-row" style="color:${tierCol};font-size:9px">Tier ${it.tier||'?'} · ${it.material}</div>`;
    }
    // Enchantment
    if(it.enchant){
      const ec=it.enchant.col?'#'+it.enchant.col.toString(16).padStart(6,'0'):'#aaaaff';
      html+=`<div class="bt-row" style="color:${ec};font-size:9px">✦ ${it.enchant.name||it.enchantId}</div>`;
      // Show enchant stats for armor
      if(it.enchantStats){
        const es=it.enchantStats;
        const statLines=[];
        if(es.maxHPBonus)statLines.push(`+${es.maxHPBonus} Max HP`);
        if(es.maxManaBonus)statLines.push(`+${es.maxManaBonus} Max Mana`);
        if(es.maxStaminaBonus)statLines.push(`+${es.maxStaminaBonus} Max Stamina`);
        if(es.hpRegen)statLines.push(`+${es.hpRegen.toFixed(2)}/s HP Regen`);
        if(es.stRegen)statLines.push(`+${es.stRegen.toFixed(2)}/s Stamina Regen`);
        if(es.mpRegen)statLines.push(`+${es.mpRegen.toFixed(2)}/s Mana Regen`);
        if(es.mightBonus)statLines.push(`+${es.mightBonus} Might`);
        if(es.fortitudeBonus)statLines.push(`+${es.fortitudeBonus} Fortitude`);
        if(es.finesseBonus)statLines.push(`+${es.finesseBonus} Finesse`);
        if(es.swiftnessBonus)statLines.push(`+${es.swiftnessBonus} Swiftness`);
        if(es.intBonus)statLines.push(`+${es.intBonus} Intelligence`);
        if(statLines.length)html+=`<div class="bt-row" style="color:#88aacc;font-size:9px">${statLines.join(' · ')}</div>`;
      }
    }
    html+='<div class="bt-sep"></div>';
    if(it.atk||( cur&&cur.atk)){
      const nAtk=it.atk?Math.round((it.atk[0]+it.atk[1])/2):0;
      const oAtk=cur&&cur.atk?Math.round((cur.atk[0]+cur.atk[1])/2):0;
      const nAtkStr=it.atk?it.atk[0]+'–'+it.atk[1]:'—';
      const diff=nAtk-oAtk;
      const cls=diff>0?'better':diff<0?'worse':'same';
      const sym=diff>0?'+'+diff:diff<0?''+diff:'';
      html+=`<div class="bt-row"><span class="bt-label">ATK</span><span class="bt-val">${nAtkStr}${sym?` <span class="bt-delta ${cls}">(${sym})</span>`:''}</span></div>`;
      // v61u: damage type — the compact letter in the inventory row ("S"/"P"/"B")
      // needs a plain-English counterpart in the tooltip so new players can read
      // it. Shown as "Slash" / "Pierce" / "Blunt" plus a one-line mechanical hint.
      // Hints describe the sharpest matchups from the resist table (enemy-resist
      // map, see devlog): blunt is the only type with a clear "good vs" target;
      // slash/pierce mainly differ in which enemies resist them MORE — so the
      // hints frame them as "resisted by" rather than overclaiming strengths.
      const wt = it.wType || (it.weaponShape && WSHAPE_TO_WTYPE[it.weaponShape]) || '';
      if(wt){
        const wtLabel = wt.charAt(0).toUpperCase() + wt.slice(1);
        const wtHint = wt==='slash'  ? 'Resisted by bone & stone'
                     : wt==='pierce' ? 'Good vs carapace · resisted by bone & stone'
                     : wt==='blunt'  ? 'Good vs bone & stone · weak vs ethereal'
                     : '';
        html+=`<div class="bt-row"><span class="bt-label">Type</span><span class="bt-val">${(typeof wtLabel!=='undefined'&&wtLabel)||_typeWord(it)}</span></div>`;
        if(wtHint) html+=`<div class="bt-row" style="color:#6a5838;font-size:9px;font-style:italic;margin-top:-1px">${wtHint}</div>`;
      }
      if(it.weight){const wlbl=weaponWeightLabel(it.weight);const stCost=Math.round(it.weight*7);html+=`<div class="bt-row"><span class="bt-label">Weight</span><span class="bt-val">${wlbl} · ${stCost} stamina/swing</span></div>`;}
    }
    if(it.def!==undefined||(cur&&cur.def!==undefined)){
      const nd=it.def||0,od=(cur&&cur.def)||0;
      const diff=nd-od,cls=diff>0?'better':diff<0?'worse':'same',sym=diff>0?'+'+diff:diff<0?''+diff:'';
      html+=`<div class="bt-row"><span class="bt-label">DEF</span><span class="bt-val">+${nd}${sym?` <span class="bt-delta ${cls}">(${sym})</span>`:''}</span></div>`;
    }
    if(it.block!==undefined||(cur&&cur.block!==undefined)){
      const nb=it.block?Math.round(it.block*100):0,ob=cur&&cur.block?Math.round(cur.block*100):0;
      const diff=nb-ob,cls=diff>0?'better':diff<0?'worse':'same',sym=diff>0?'+'+diff+'%':diff<0?diff+'%':'';
      html+=`<div class="bt-row"><span class="bt-label">Block</span><span class="bt-val">${nb}%${sym?` <span class="bt-delta ${cls}">(${sym})</span>`:''}</span></div>`;
    }
    // Attribute requirement
    if(it.reqAttr&&it.reqVal>0){
      const have=reqHave(it);
      const met=have>=it.reqVal;
      const reqLabel=reqName(it);
      html+=`<div class="bt-row" style="color:${met?'#66aa44':'#cc4444'};font-size:9px">Requires ${reqLabel} ${it.reqVal}${met?'':" (you have "+have+")"}</div>`;
    }
    if(cur&&cur.name){html+='<div class="bt-cur">Equipped: '+cur.ico+' '+cur.name+'</div>';}
    else{html+='<div class="bt-cur">Slot is empty</div>';}
    html+='<div class="bt-hint">Click to equip</div>';
  } else if(it.type==='potion'){
    if(it.heal)html+='<div class="bt-row"><span class="bt-label">Heals</span><span class="bt-val">+'+it.heal+' HP</span></div>';
    if(it.mana)html+='<div class="bt-row"><span class="bt-label">Restores</span><span class="bt-val">+'+it.mana+' Mana</span></div>';
    if(it.stam)html+='<div class="bt-row"><span class="bt-label">Restores</span><span class="bt-val">+'+it.stam+' Stamina</span></div>';
    // v61x: effect-shaped potions (elixirs). Show the buff details prominently,
    // plus a note about the tier-upgrade stacking rule so the player learns the
    // system from the tooltip the first time they hover one.
    if(it.effect){
      const e = it.effect;
      const col = e.col || '#88cc88';
      const tierLabel = e._potionTier===3?'Master':e._potionTier===2?'Strong':'Mild';
      html += `<div class="bt-row" style="color:${col};font-size:9px">✦ ${tierLabel} elixir</div>`;
      if(e.type==='hpRegen')     html+=`<div class="bt-row"><span class="bt-label">Effect</span><span class="bt-val">+${e.rate} HP/s</span></div>`;
      else if(e.type==='mpRegen')html+=`<div class="bt-row"><span class="bt-label">Effect</span><span class="bt-val">+${e.rate} Mana/s</span></div>`;
      else if(e.type==='stRegen')html+=`<div class="bt-row"><span class="bt-label">Effect</span><span class="bt-val">+${e.rate} Stamina/s</span></div>`;
      else if(e.type==='dmgReduce')  html+=`<div class="bt-row"><span class="bt-label">Effect</span><span class="bt-val">-${e.pct}% damage taken</span></div>`;
      else if(e.type==='sprintSpeed')html+=`<div class="bt-row"><span class="bt-label">Effect</span><span class="bt-val">+${e.pct}% sprint speed</span></div>`;
      if(e.duration) html+=`<div class="bt-row"><span class="bt-label">Duration</span><span class="bt-val">${e.duration}s</span></div>`;
      html+=`<div class="bt-row" style="color:#7a6848;font-size:9px;font-style:italic">A stronger elixir of the same kind cannot be overwritten.</div>`;
    }
    if(it.brew&&typeof brewLines==='function')html+=brewLines(it); /* S1483 — a tincture's effects */
    if(it.vessel&&typeof WATER_VESSELS!=='undefined'&&WATER_VESSELS[it.vessel]){html+=`<div class="bt-row" style="color:#88b8e0">Water: ${waterSay(it)}</div><div class="bt-row" style="color:#a08860;font-size:9px">a drink: Watered, ${WATER_VESSELS[it.vessel].hours} hours · fill at a well, a river or in the rain</div>`;} /* S2012 — water B */
    if(it.meal&&typeof FED_KIND!=='undefined'&&FED_KIND[it.meal.kind]){const K=FED_KIND[it.meal.kind];html+=`<div class="bt-row" style="color:${K.col}">${K.label}: ${K.say}</div>${it.meal.r&&typeof riderSay==='function'?`<div class="bt-row" style="color:#d8b070">${riderSay(it.meal.r)}</div>`:''}<div class="bt-row" style="color:#a08860;font-size:9px">${Math.round(FED_MIN*(it.meal.s||1)*(typeof mealX==='function'?mealX(it):(it.meal.x||1))/60*10)/10} hours · one meal at a time${typeof mealKeepSay==='function'&&mealKeepSay(it)?' · '+mealKeepSay(it):''}</div>`;if(it.meal.season&&typeof seasonSay==='function')html+=`<div class="bt-row" style="color:#88cc88">Seasoned: ${seasonSay(it.meal.season)}</div>`;} /* S1486 — a meal's fed; S1503 — its seasoning */
    if(!potionInert(it))html+='<div class="bt-hint">Click to use</div>'; /* S2906 — a flask with nothing to drink (Lantern Oil) offers no use */
  } else if(it.type==='book'){
    const def=BOOKS.find(b=>b.id===it.bookId);
    if(def){
      const read=booksRead.has(def.id);
      const attrLbl=(typeof ATTR_DEF!=='undefined'&&ATTR_DEF[def.attr])?ATTR_DEF[def.attr].label:def.attr;
      if(!def.attr){
        html+=`<div class="bt-row" style="color:#a08860;font-style:italic">${def.sheet?'Lore':'Lore book'}${read?' · read':''}</div>`;
        html+=`<div class="bt-row" style="color:#a08860;font-size:9px">${def.pages.length} page${def.pages.length>1?'s':''}</div>`;
      } else if(read){
        html+='<div class="bt-row" style="color:#8a7050;font-style:italic">Already absorbed</div>';
        html+='<div class="bt-row" style="color:#7a6848;font-size:9px">Re-read for lore only</div>';
      } else {
        html+=`<div class="bt-row" style="color:#ffd700"><span class="bt-label">On read</span><span class="bt-val">+1 ${attrLbl}</span></div>`;
        html+=`<div class="bt-row" style="color:#a08860;font-size:9px">${def.pages.length} page${def.pages.length>1?'s':''}</div>`;
      }
    }
    html+='<div class="bt-hint">Click to read</div>';
  } else if(it.type==='herb'){
    // Known effect
    const eff=it.effect;
    if(eff){
      if(eff.type==='heal')html+=`<div class="bt-row" style="color:#5a8a3a">Restores +${eff.amount} HP</div>`;
      else if(eff.type==='stamina')html+=`<div class="bt-row" style="color:#5a9a3a">Restores +${eff.amount} Stamina</div>`;
      else if(eff.type==='mana')html+=`<div class="bt-row" style="color:#4a7ad4">Restores +${eff.amount} Mana</div>`;
      else if(eff.type==='hpRegen')html+=`<div class="bt-row" style="color:#44aa44">+${eff.rate} HP/s for ${eff.duration}s</div>`;
      else if(eff.type==='damage')html+=`<div class="bt-row" style="color:#cc4444">-${eff.amount} HP (harsh)</div>`;
    }
    // Hidden effect
    const countKey=it._typeKey||it.name.toLowerCase().replace(/[^a-z]/g,'');
    const count=HERB_CONSUME_COUNTS[countKey]||0;
    const unlocked=count>=herbTellCount();
    html+='<div class="bt-sep"></div>';
    if(unlocked&&it.hiddenEffect){
      const he=it.hiddenEffect;
      let hDesc=he.label||'Unknown effect';
      if(he.duration)hDesc+=` (${he.duration}s)`;
      html+=`<div class="bt-row" style="color:#c8a84a;font-size:9px">✦ ${hDesc}</div>`;
    } else {
      const needed=Math.max(0,herbTellCount()-count);
      html+=`<div class="bt-row" style="color:#4a3820;font-size:9px">✦ Hidden effect — consume ${needed} more to reveal</div>`;
    }
    const def=HERB_DEF[it._typeKey]||HERB_DEF[it.name.toLowerCase().replace(/[^a-z]/g,'')];
    if(def)html+=`<div class="bt-row" style="color:#3a2c14;font-size:9px;font-style:italic">${def.desc}</div>`;
    html+='<div class="bt-hint">Click to use · Sells to apothecaries</div>';
  } else if(it.name==='Mystic Scroll'){
    html+='<div class="bt-row" style="color:#7a6030">Grants knowledge of a random spell</div>';
    html+='<div class="bt-hint">Click to read</div>';
  } else {
    html+='<div class="bt-row"><span class="bt-label">Type</span><span class="bt-val">'+_typeWord(it)+'</span></div>';
    if(it.second&&typeof DISH_SECONDS!=='undefined'&&DISH_SECONDS[it.second]){const S=DISH_SECONDS[it.second];html+=`<div class="bt-row" style="color:#d8b070">In a dish: ${secondKnown(it.second)?riderSay(S.r):'?'}</div><div class="bt-row" style="color:#a08860;font-size:9px">cook it with a meat, a fish or produce, in a pot</div>`;} /* S2028 — cooking B */
  }
  return html;
}

// ── S2786 — the item card and the herbal card (Michael's C on #2136, OG-136; docs/prototypes/levelup/cards.js, cardBC) ──────────────
// What the bag says about one thing when the pointer rests on its row: a paper slip beside the row, the name in rubric, each number
// against what you wear (green better, red worse), each effect in its own ink, a herb's four effects I to IV with how each was learnt
// or how to learn it. The ink of a line is its screen colour darkened toward the paper's ink (cardInk), so a colour a table gives for the
// dark HUD reads on paper. The picture at its head (C) is S2787's, below.
const CARD_INK={better:'#2f6a2a',worse:'#8a2412',same:'#5a4128',unknown:'#8a7050',where:'#5a4128',iron:'#4a5058'};
function cardInk(col){if(typeof col==='number')col='#'+col.toString(16).padStart(6,'0');return `color-mix(in srgb,${col} 58%,#2e1c0c)`;}
// a tooltip row's inline colours, inked for the paper
function cardInkRows(html){return html.replace(/color:(#[0-9a-fA-F]{3,6})/g,(m,c)=>'color:'+cardInk(c));}
function cardDelta(n,o,unit,on){const d0=n[0]-o[0],d1=n[1]-o[1];if(!d0&&!d1)return `<span class="d" style="color:${CARD_INK.same}">as your ${on}</span>`;
  const f=v=>(v>0?'+':v<0?'−':'±')+Math.abs(v)+(unit||''),up=d0+d1>0;
  return `<span class="d" style="color:${up?CARD_INK.better:CARD_INK.worse}">${d0===d1?f(d0):f(d0)+' to '+f(d1)} on your ${on}</span>`;}
function cardFoot(left,it){const v=typeof sellPrice==='function'?sellPrice(it):0;return `<div class="ft"><span>${left}</span><span>${v} gold</span></div>`;}
function cardHead(it,kind){return (typeof cardPicHTML==='function'?cardPicHTML(it):'')+`<div class="nm">${it.name}${it.qty>1?` <span class="q">×${it.qty}</span>`:''}</div>`+(kind?`<div class="kd">${kind}</div>`:'')+'<div class="gr"></div>';}
// a weapon's rider, its numbers read from the enchantment's own effect at the low and high of the blow
function cardRider(it){const E=it.enchant;if(!E)return '';let lo=null,hi=null;
  try{if(typeof E.effect==='function'&&it.atk){lo=E.effect(it.atk[0]);hi=E.effect(it.atk[1]);}}catch(e){}
  const nm=E.name||it.enchantId,col=cardInk(E.col||0x8888cc),rg=(a,b)=>a===b?''+a:a+'–'+b;let say='';
  if(lo&&hi){if(hi.extraDmg)say=rg(lo.extraDmg,hi.extraDmg)+' '+(lo.extraType||'')+' a blow';else if(hi.healPlayer)say=rg(lo.healPlayer,hi.healPlayer)+' health back a blow';
    else if(hi.stealStam)say=rg(lo.stealStam,hi.stealStam)+' stamina taken a blow';else if(hi.gainMana)say=rg(lo.gainMana,hi.gainMana)+' mana back a blow';}
  return `<div class="l" style="color:${col}"><span class="g">✦</span><span><i>${nm}</i>${say?': '+say:''}</span></div>`;}
function cardEquip(it){
  const cur=EQ[it.slot],wpn=!!it.atk,wt=it.wType||(it.weaponShape&&typeof WSHAPE_TO_WTYPE!=='undefined'&&WSHAPE_TO_WTYPE[it.weaponShape])||'';
  const mat=it.material&&MATERIALS.find(m=>m.name===it.material);
  const imp=typeof implementOf==='function'&&implementOf(it);const kd=[wpn&&it.weaponType?it.weaponType:imp?imp[0].toUpperCase()+imp.slice(1):_typeWord(it)];
  if(it.material)kd.push(`<span style="color:${mat?cardInk(mat.blade):CARD_INK.iron}">${it.material}, tier ${it.tier||'?'}</span>`);
  if(wpn&&it.slot==='weapon')kd.push(it.twoHand?'two hands':'one hand');if(wt)kd.push(wt);
  let st='';
  if(wpn){const o=cur&&cur.atk;st+=`<b>Attack</b><span>${it.atk[0]}–${it.atk[1]}${o&&cur!==it?' '+cardDelta(it.atk,o,'',cur.name):''}</span>`;}
  if(it.def!==undefined){const n=it.def||0,o=(cur&&cur.def)||0;st+=`<b>Defence</b><span>+${n}${cur&&cur!==it&&cur.def!==undefined?' '+cardDelta([n,n],[o,o],'',cur.name):''}</span>`;}
  if(it.block!==undefined){const n=Math.round(it.block*100),o=cur&&cur.block?Math.round(cur.block*100):0;st+=`<b>Block</b><span>${n}%${cur&&cur!==it&&cur.block!==undefined?' '+cardDelta([n,n],[o,o],'%',cur.name):''}</span>`;}
  {const w=typeof itemWeight==='function'?itemWeight(it):(it.weight||0);
    st+=`<b>Weight</b><span>${(+w).toFixed(1)}${wpn&&it.weight?' · '+weaponWeightLabel(it.weight)+' · '+Math.round(it.weight*7)+' stamina a swing':''}</span>`;}
  if(it.reqAttr&&it.reqVal>0){const have=reqHave(it),met=have>=it.reqVal;
    st+=`<b>Needs</b><span style="color:${met?CARD_INK.better:CARD_INK.worse}">${reqName(it)} ${it.reqVal} <span class="d" style="color:${CARD_INK.same}">· you have ${have}</span></span>`;}
  /* the lines the tooltip wrote for a piece's own rules (S552, S564, S1863, S1917, S2483), in their words, inked */
  let fx=cardRider(it);const L=(t,c)=>{fx+=`<div class="l" style="color:${cardInk(c)}"><span class="g">·</span><span>${t}</span></div>`;};
  if(it.enchantStats){const es=it.enchantStats,s=[];
    if(es.maxHPBonus)s.push(`+${es.maxHPBonus} Max HP`);if(es.maxManaBonus)s.push(`+${es.maxManaBonus} Max Mana`);if(es.maxStaminaBonus)s.push(`+${es.maxStaminaBonus} Max Stamina`);
    if(es.hpRegen)s.push(`+${es.hpRegen.toFixed(2)}/s HP Regen`);if(es.stRegen)s.push(`+${es.stRegen.toFixed(2)}/s Stamina Regen`);if(es.mpRegen)s.push(`+${es.mpRegen.toFixed(2)}/s Mana Regen`);
    if(es.mightBonus)s.push(`+${es.mightBonus} Might`);if(es.fortitudeBonus)s.push(`+${es.fortitudeBonus} Fortitude`);if(es.finesseBonus)s.push(`+${es.finesseBonus} Finesse`);
    if(es.swiftnessBonus)s.push(`+${es.swiftnessBonus} Swiftness`);if(es.intBonus)s.push(`+${es.intBonus} Intelligence`);if(s.length)L(s.join(' · '),'#4a78a8');}
  if(it.nails)L('Hobnailed · ice grips, deep snow is only snow; louder on stone and planks','#8a6a30');
  if(it.line==='light')L('Light armour · 3% harder to notice while sneaking','#8a6a30');
  if(it.line==='robe')L(`Robe · +${3*(it.tier||1)} max mana${it.slot==='chest'?' · Cool 1':''}`,'#8a6a30');
  if(it.slot==='chest'&&!it.line&&(it.tier||0)>=3)L(`${(it.tier||0)>=4?'Plate':'Mail'} · heavy in the sun`,'#a8541a');
  if(typeof implementOf==='function'&&implementOf(it))L(implementDesc(it),'#6a4a9a');
  if(it.virtue&&typeof CLOAK_KINDS!=='undefined'&&CLOAK_KINDS[it.virtue])L(`Cloak · ${CLOAK_KINDS[it.virtue].virtue}${CLOAK_KINDS[it.virtue].swim<1?' · slower in the water':''}`,'#6a7a4a');
  if(wpn&&wt){const h=wt==='slash'?'resisted by bone and stone':wt==='pierce'?'good against carapace · resisted by bone and stone':wt==='blunt'?'good against bone and stone · weak against the ethereal':'';
    if(h)fx+=`<div class="l" style="color:${CARD_INK.same}"><span class="g">·</span><span>${wt[0].toUpperCase()+wt.slice(1)}: ${h}</span></div>`;}
  return cardHead(it,kd.join(' · '))+`<div class="st">${st}</div>`+(fx?`<div class="fx">${fx}</div>`:'')+(it.desc&&!imp?`<div class="lore">${it.desc}</div>`:'')+
    (cur&&cur.name?'':`<div class="lore">Slot is empty</div>`)+cardFoot('Click to wear',it);}
// how a herb's effect i was learnt, or how it is learnt: the first by eating it, the second at the hidden effect's count where it is the
// hidden one's kin, the rest (and a second with no kin) at the mortar
function cardHerbHow(k,i,known,it){const n=HERB_CONSUME_COUNTS[k]||0,N=herbTellCount(),kin=i===1&&HERB_KIN.has(k);
  if(i===0){if(!known)return 'eat it once';const e=herbKnownEff(it);const w=!e?'':e.type==='heal'?`+${e.amount} health`:e.type==='stamina'?`+${e.amount} stamina`:e.type==='mana'?`+${e.amount} mana`:e.type==='hpRegen'?`+${e.rate} health a second for ${e.duration}s`:'';return 'eaten whole'+(w?': '+w:'');}
  if(kin)return known&&n>=N?`eaten ${N} times`:`eaten ${Math.min(n,N)} of ${N} times`;
  return known?'learnt at the mortar':'study to discover';}
function cardHerb(it,k){
  const D=HERB_DEF[k],R=['I','II','III','IV','V','VI'],fx=HERB_FX[k];
  const isle=D&&D.zone!=='sea'&&D.zone!=='gate'?GUIDE_ISLE[herbIsland(k)]:'';const rar=D?herbRarity(k):null;
  const kd=['Herb'];if(herbDried(it))kd[0]='Dried herb';if(isle)kd.push(isle);if(rar)kd.push(rar);
  const where=D?herbWhere(k):'';
  let rows='';fx.forEach((f,i)=>{const A=ALCH_FX[f],known=herbFxKnown(k,i),how=cardHerbHow(k,i,known,it);
    rows+=known?`<div class="l" style="color:${cardInk(A?A.col:'#5a4128')}"><span class="n">${R[i]}</span><span>${A?A.label:f}${A&&A.harm?' <i>(harmful)</i>':''}</span><span class="h">${how}</span></div>`
      :`<div class="l"><span class="n">${R[i]}</span><span class="unk">unknown</span><span class="h">${how}</span></div>`;});
  /* a hidden effect with no kin in the brewing pool (Luibh Uisce's flood, Goldenrod's luck) is still eaten, as the tooltip said */
  if(it.hiddenEffect&&!HERB_KIN.has(k)){const n=HERB_CONSUME_COUNTS[k]||0,N=herbTellCount();
    rows+=n>=N?`<div class="l" style="color:${cardInk('#c8a84a')}"><span class="n">✦</span><span>${it.hiddenEffect.label||'Unknown effect'}${it.hiddenEffect.duration?` (${it.hiddenEffect.duration}s)`:''}</span></div>`
      :`<div class="l"><span class="n">✦</span><span class="unk">Hidden effect — consume ${Math.max(0,N-n)} more to reveal</span></div>`;}
  const desc=(D&&D.desc)||it.desc||'';
  return cardHead(it,kd.join(' · '))+(where?`<div class="st"><b>Where</b><span style="color:${CARD_INK.where}">${where}</span></div>`:'')+`<div class="fx">${rows}</div>`+
    (desc?`<div class="lore">${desc}</div>`:'')+cardFoot('Click to eat · sells to apothecaries',it);}
// ── S2787 — the picture at the card's head (Michael's C on #2136; the prototype's swordPicture, herbPicture and pictureHTML) ─────────────
// A weapon in the portrait's bronze window, lit as the portrait lights the body (a warm key, a cool rim), laid along the window; a herb as
// a field guide's plate on the paper, from a little above in an even light, with a 10 cm bar. Each is the game's own mesh (tpWeapon, the
// third-person kit's weapon for the item; plantGeo, the herb as it grows), drawn once into a 640 × 280 target through the portrait's ACES
// pass with its alpha kept, and cached as a picture by the thing's name and make, so the card shows it at once the next time. The first
// draw of a material compiles its programs first (compileAsync, as the portrait does); the card shows its empty window meanwhile, and the
// picture is put in when it is drawn if the card still shows that thing. The new look only.
const CARD_PIC={W:640,H:280,scene:null,lights:null,rt:null,out:null,q:null,qs:null,qc:null,buf:null,url:new Map(),bar:new Map(),cap:new Map(),done:new WeakSet(),
  busy:false,want:null,ms:0,n:0,err:''};
function cardPicOk(){return typeof REN!=='undefined'&&!!REN&&typeof THREE_LEGACY!=='undefined'&&!THREE_LEGACY;}
function cardPicKind(it){if(!it||!cardPicOk())return null;
  if(it.type==='equip'&&it.slot==='weapon'&&it.atk&&typeof tpWeapon==='function')return 'win';
  if(it.type==='herb'&&typeof plantGeo==='function'){const k=herbKeyOf(it);if(k&&HERB_DEF[k]&&plantKindOf(k))return 'plate';}return null;}
function cardPicKey(it){if(it.type==='herb')return 'h:'+herbKeyOf(it);return 'w:'+it.name+'|'+(it.weaponShape||'')+'|'+(it.matCol||'')+'|'+(it.implement||'')+'|'+(it.school||'')+'|'+(it.make||'');}
function cardPicSetup(){const C=CARD_PIC;if(C.scene)return;
  const sc=new THREE.Scene();C.scene=sc;
  /* the portrait's lights at the game's legacy scale (sheetFigSetup); the plate's even light is the same lights turned up and the rim down */
  const hemi=new THREE.HemisphereLight(0xf4ead8,0x4a3a28,.2),key=new THREE.DirectionalLight(0xffe2b8,1.05),rim=new THREE.DirectionalLight(0xa8c4ff,.8);
  key.position.set(-1.5,2.4,3);rim.position.set(2,1.5,-2.5);sc.add(hemi,key,rim);C.lights={hemi,key,rim};
  C.rt=new THREE.WebGLRenderTarget(C.W,C.H,{type:THREE.HalfFloatType,samples:4});C.out=new THREE.WebGLRenderTarget(C.W,C.H,{depthBuffer:false});
  C.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:C.rt.texture},ex:{value:1}},depthTest:false,depthWrite:false,blending:THREE.NoBlending,
    vertexShader:FIG_ACES_VS,fragmentShader:FIG_ACES_FS}));
  C.q.frustumCulled=false;C.qs=new THREE.Scene();C.qs.add(C.q);C.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);C.buf=new Uint8Array(C.W*C.H*4);}
// the thing's group, posed and the camera fitted to it: a weapon laid along the window, its longest side across, tipped a little; a herb seen
// from above and in front with an orthographic camera 2·span metres across
function cardPicStage(it,kind){const C=CARD_PIC,W=C.W,H=C.H,box=new THREE.Box3(),sz=new THREE.Vector3(),c=new THREE.Vector3();
  if(kind==='win'){const w=tpWeapon(it),g=new THREE.Group();g.add(w);g.updateMatrixWorld(true);box.setFromObject(w);box.getSize(sz);
    const len=Math.max(sz.x,sz.y,sz.z);if(sz.y>=sz.x&&sz.y>=sz.z)w.rotation.z=-Math.PI/2;else if(sz.z>=sz.x)w.rotation.y=Math.PI/2;
    g.rotation.set(.25,.25,.2);g.updateMatrixWorld(true);box.setFromObject(g);box.getCenter(c);box.getSize(sz);g.position.sub(c);g.updateMatrixWorld(true);
    const cam=new THREE.PerspectiveCamera(24,W/H,.02,20),t=Math.tan(THREE.MathUtils.degToRad(12)),d=Math.max(sz.y*.6/t,sz.x*.56/(t*W/H))+sz.z/2;
    cam.position.set(0,0,d);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);
    return {g,cam,cap:`${it.name}, ${len.toFixed(2)} m`,bar:0,light:[.45,2.1,1.2],ex:1.5};}
  const k=herbKeyOf(it),m=new THREE.Mesh(plantGeo(k,false),PLANT_MAT),g=new THREE.Group();g.add(m);g.updateMatrixWorld(true);box.setFromObject(g);box.getCenter(c);box.getSize(sz);
  /* fitted in the camera's own frame: the plant 85% of the width at most and 66% of the height, its middle a little above the frame's so the
     caption and the bar sit under it */
  const r=Math.max(sz.x,sz.y,sz.z),cam=new THREE.OrthographicCamera(-1,1,1,-1,.01,r*20);cam.position.set(c.x,c.y+r*1.6,c.z+r*2);cam.lookAt(c.x,c.y,c.z);cam.updateMatrixWorld(true);
  const v=new THREE.Vector3(),lo=[1e9,1e9],hi=[-1e9,-1e9];
  for(let i=0;i<8;i++){v.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).applyMatrix4(cam.matrixWorldInverse);lo[0]=Math.min(lo[0],v.x);lo[1]=Math.min(lo[1],v.y);hi[0]=Math.max(hi[0],v.x);hi[1]=Math.max(hi[1],v.y);}
  const a=H/W,sp=Math.max((hi[0]-lo[0])/1.7,(hi[1]-lo[1])/(1.32*a)),xc=(lo[0]+hi[0])/2,yc=(lo[1]+hi[1])/2;
  cam.left=xc-sp;cam.right=xc+sp;cam.top=yc+sp*a*.82;cam.bottom=yc-sp*a*1.18;cam.updateProjectionMatrix();
  return {g,cam,cap:`${HERB_DEF[k].name}, from the life`,bar:.1/(2*sp),light:[.55,.75,.15],ex:1};}
function cardPicOwe(it){const C=CARD_PIC;C.want=it;if(C.busy)return;C.busy=true;requestAnimationFrame(()=>{C.busy=false;if(C.want)cardPicRun();});}
// draw what the card wants now; when its programs are new, compile them first and draw on the next frame after
function cardPicRun(){const C=CARD_PIC,it=C.want;C.want=null;if(!it)return false;const kind=cardPicKind(it),key=kind&&cardPicKey(it);if(!kind||C.url.has(key))return cardPicPut(key);
  const t0=performance.now();let S;try{cardPicSetup();S=cardPicStage(it,kind);}catch(e){C.err='stage: '+e.message;return false;}
  const mats=[];S.g.traverse(m=>{if(m.isMesh)for(const x of [].concat(m.material))if(x&&!C.done.has(x))mats.push(x);});
  C.scene.add(S.g);
  if(mats.length&&typeof REN.compileAsync==='function'){C.busy=true;let p;
    try{REN.setRenderTarget(C.rt);p=REN.compileAsync(C.scene,S.cam);REN.setRenderTarget(C.out);p=Promise.all([p,REN.compileAsync(C.qs,C.qc)]);}catch(e){C.busy=false;C.scene.remove(S.g);C.err='compile: '+e.message;return false;}
    finally{REN.setRenderTarget(null);}
    C.scene.remove(S.g);C.err='compiling';
    p.then(()=>{for(const x of mats)C.done.add(x);C.busy=false;C.err='';C.want=C.want||it;cardPicOwe(C.want);},e=>{C.busy=false;C.err='compile: '+(e&&e.message);});return false;}
  for(const x of mats)C.done.add(x);
  const raw=(typeof LAND!=='undefined'&&LAND.rawRender)||REN.render.bind(REN),cc=REN.getClearColor(new THREE.Color()),ca=REN.getClearAlpha(),ac=REN.autoClear,L=C.lights;
  try{L.hemi.intensity=S.light[0];C.q.material.uniforms.ex.value=S.ex||1;L.key.intensity=S.light[1];L.rim.intensity=S.light[2];
    REN.autoClear=true;REN.setClearColor(0x000000,0);REN.setRenderTarget(C.rt);REN.clear();raw(C.scene,S.cam);
    REN.setRenderTarget(C.out);REN.clear();raw(C.qs,C.qc);REN.readRenderTargetPixels(C.out,0,0,C.W,C.H,C.buf);}
  catch(e){C.err='draw: '+e.message;console.warn('the card\'s picture',e);return false;}
  finally{REN.setRenderTarget(null);REN.setClearColor(cc,ca);REN.autoClear=ac;C.scene.remove(S.g);}
  /* the target's rows run bottom up */
  const cv=document.createElement('canvas');cv.width=C.W;cv.height=C.H;const ctx=cv.getContext('2d'),img=ctx.createImageData(C.W,C.H),row=C.W*4;
  for(let y=0;y<C.H;y++)img.data.set(C.buf.subarray((C.H-1-y)*row,(C.H-y)*row),y*row);ctx.putImageData(img,0,0);
  C.url.set(key,cv.toDataURL('image/png'));C.cap.set(key,S.cap);C.bar.set(key,S.bar);C.ms=performance.now()-t0;C.n++;C.err='';return cardPicPut(key);}
// put a drawn picture into the card on show, if it is still the card for that thing
function cardPicPut(key){const el=document.querySelector(`#bag-tooltip .pic[data-k="${CSS.escape(key)}"]`);if(!el||!CARD_PIC.url.has(key))return false;el.innerHTML=cardPicInner(key);return true;}
function cardPicInner(key){const C=CARD_PIC,u=C.url.get(key);if(!u)return '';const b=C.bar.get(key);
  return `<img src="${u}">`+(b?`<div class="bar" style="width:${(b*100).toFixed(2)}%"><i>10 cm</i></div>`:'')+`<div class="pcap">${C.cap.get(key)||''}</div>`;}
// the card's head: the window or the plate, its picture now if drawn, else asked for
function cardPicHTML(it){const kind=cardPicKind(it);if(!kind)return '';const key=cardPicKey(it),has=CARD_PIC.url.has(key);if(!has)cardPicOwe(it);
  return `<div class="pic ${kind}" data-k="${key.replace(/"/g,'&quot;')}">${has?cardPicInner(key):''}</div>`;}
function itemCard(it){
  if(!it)return '';
  let body;
  if(it.type==='equip'&&it.slot)body=cardEquip(it);
  else if(it.type==='herb'&&typeof herbKeyOf==='function'&&herbKeyOf(it)&&HERB_FX[herbKeyOf(it)])body=cardHerb(it,herbKeyOf(it));
  else{/* every other kind keeps the tooltip's rows on the paper: its name and hint become the card's head and foot */
    let rows=bagTipRows(it).replace(/^<div class="bt-name">[^]*?<\/div>/,'').replace(/^<div class="bt-row"><span class="bt-label">Qty<\/span><span class="bt-val">\d+<\/span><\/div>/,'');let hint='';
    rows=rows.replace(/<div class="bt-hint">([^<]*)<\/div>/,(m,h)=>{hint=h;return '';});
    const tw=_typeWord(it);body=cardHead(it,tw[0].toUpperCase()+tw.slice(1))+`<div class="rows">${cardInkRows(rows)}</div>`+cardFoot(hint||'',it);}
  return `<div class="icard">${body}</div>`;
}
function showBagTooltip(idx,ev){
  const it=BAG[idx];if(!it)return;
  const tip=document.getElementById('bag-tooltip');
  tip.innerHTML=itemCard(it);
  tip.style.display='block';
  positionBagTooltip(ev);
}

function hoverEqSlot(key){
  const nameEl=document.getElementById('eq-tooltip-name');
  const statEl=document.getElementById('eq-tooltip-stat');
  const hintEl=document.getElementById('eq-tooltip-hint');
  if(!key){nameEl.textContent='Hover or click a slot';statEl.textContent='';hintEl.textContent='';return;}
  const s=EQ_SLOTS.find(x=>x.key===key);
  const it=EQ[key];
  if(!it){nameEl.textContent='— '+s.lbl+' (empty) —';statEl.textContent=key==='weapon'?'Fists  ·  ATK '+FISTS.atk[0]+'–'+FISTS.atk[1]:'';hintEl.textContent='Equip from bag below';return;}
  nameEl.innerHTML=iconHTML(it)+' '+it.name;
  const lines=[];
  if(it.atk)lines.push('ATK '+it.atk[0]+'–'+it.atk[1]);
  if(it.def)lines.push('DEF +'+it.def);
  if(it.block)lines.push('Block '+Math.round(it.block*100)+'%');
  if(it.nails)lines.push('Hobnailed'); /* S2483 */
  {const r=typeof implementRule==='function'?implementRule(it):'';if(r)lines.push(r);} /* S1863 — an implement's rule */
  statEl.textContent=lines.join('  ·  ')||'No combat stats';
  hintEl.textContent='Click to unequip';
}
function clickEqSlot(key){
  const it=EQ[key];
  if(!it)return;
  // Unequipping moves the item from EQ to BAG and leaves the slot empty (S173: no default gear
  // takes its place; an empty weapon slot is your fists). Weight stays in total carry.
  bagAdd(eqBagCopy(it,key));
  EQ[key]=null;
  invalidateArmorCache();
  if(key==='weapon')buildViewmodel();
  if(key==='offhand')buildShieldViewmodel();
  if(key==='hands' || key==='chest'){ buildViewmodel(); buildShieldViewmodel(); } // v70.1 — hands→glove colour, chest→arm sleeve colour
  hoverEqSlot(key);
  renderHubInv();
  showMsg('Unequipped!','#d4804a');
}
// dollSelectedSlot declared above in hubOpen line
function selectDollSlot(){}
function unequipSlot(){}
// S1674 — the composing page (Michael's A on #67, magic-build.md's session 6; the concept artist's layout A in
// docs/prototypes/spellmaking): the words you hold by school on the left; in the middle the spell being made, its five forms with what
// the word does in each and its mana, a second word's rider as chips, and the cost; on the right the book of eight, keys 1–8, F casts
// the readied line. Writing a line is bookMake's rule (a word you hold, a form the guild has given you, a rider that joins it); unmaking
// one is free (bookUnmake). The page only reads and calls those; it decides nothing.
const MAGIC_PAGE={word:null,form:null,rider:null};
const MAGIC_RANKS=['Novice','Adept','Evoker','Warlock'];
function magicPageWord(){const k=Object.keys(knownWords);if(MAGIC_PAGE.word&&knownWords[MAGIC_PAGE.word]&&WORD_BY[MAGIC_PAGE.word])return MAGIC_PAGE.word;
  const b=spellBook[bookSync()];MAGIC_PAGE.word=b?b.word:(WORDS.find(w=>knownWords[w.id])||{}).id||null;MAGIC_PAGE.form=b?b.form:null;MAGIC_PAGE.rider=b?b.rider:null;
  return MAGIC_PAGE.word;}
function magicPageForm(id){const f=MAGIC_PAGE.form;if(f&&wordLive(id,f))return f;MAGIC_PAGE.form=FORM_ORDER.find(x=>wordLive(id,x)&&formHeld(x))||FORM_ORDER.find(x=>wordLive(id,x));return MAGIC_PAGE.form;}
function magicPick(id){if(!knownWords[id])return;MAGIC_PAGE.word=id;MAGIC_PAGE.form=null;if(MAGIC_PAGE.rider===id)MAGIC_PAGE.rider=null;renderHubMagic();}
function magicPickForm(f){MAGIC_PAGE.form=f;if(f==='worn')MAGIC_PAGE.rider=null;renderHubMagic();}
function magicPickRider(id){MAGIC_PAGE.rider=MAGIC_PAGE.rider===id?null:id;renderHubMagic();}
function magicClear(){MAGIC_PAGE.rider=null;MAGIC_PAGE.form=null;renderHubMagic();}
function magicWrite(){const id=magicPageWord();if(!id)return;const f=magicPageForm(id),r=bookMake(f,id,MAGIC_PAGE.rider);
  if(r.say){showMsg(r.say,'#a8a8d4');return;}bookSelect(r.i);updateSpellButton();showMsg('Written: '+bookLineName(spellBook[r.i]),'#88ccff');renderHubMagic();}
function magicReady(i){if(!bookSelect(i))return false;const b=spellBook[i];MAGIC_PAGE.word=b.word;MAGIC_PAGE.form=b.form;MAGIC_PAGE.rider=b.rider;
  updateSpellButton();if(hubOpen&&hubLastTab==='magic')renderHubMagic();showMsg('Readied: '+bookLineName(b),'#88ccff');return true;}
function magicSeek(v){setSeek(v||null);renderHubMagic();}
function magicUnmake(i){if(!bookUnmake(i))return;updateSpellButton();renderHubMagic();}
function magicCost(id,f,rider){return wordCost(id,f,rider);}
function renderHubMagic(){
  const grid=document.getElementById('spell-grid');if(!grid)return;
  const bar=document.getElementById('spell-active-bar');
  const ids=WORDS.filter(w=>knownWords[w.id]).map(w=>w.id),rank=Math.min(3,mageRank());
  const tierPips=t=>`<span class="mp-tier" title="${TIER_LABEL[t-1]||''}">${[1,2,3].map(k=>`<i class="${k<=t?(t>=3?'m':'f'):''}"></i>`).join('')}</span>`;
  if(!ids.length){
    if(bar){bar.style.opacity='.55';bar.innerHTML=`<span style="font-style:italic">◯ No words known — they are carved in the walls of the old gates.</span>`;}
    grid.className='';grid.innerHTML='';return;}
  const cur=spellBook[bookSync()];
  if(bar){bar.style.opacity='1';bar.innerHTML=`Readied: <b id="spell-active-name">${cur?bookLineName(cur):'None'}</b> &nbsp;·&nbsp; <b style="color:#c8e88a">F</b> casts it &nbsp;·&nbsp; <b style="color:#c8e88a">1–8</b> readies a line of the book &nbsp;·&nbsp; ${MAGIC_RANKS[rank]} of the guild`;}
  const id=magicPageWord(),w=WORD_BY[id],f=magicPageForm(id),tw=wordTierOf(id)||1;
  if(MAGIC_PAGE.rider&&!knownWords[MAGIC_PAGE.rider])MAGIC_PAGE.rider=null;
  const rider=MAGIC_PAGE.rider,join=wordJoin(id,f,rider,tw,rider?wordTierOf(rider):0);
  // the words, by school
  let lex=`<div class="mp-h">Words · ${ids.length} of ${WORDS.length}</div>`;
  for(const sc of Object.keys(SCHOOL_DEF)){const S=SCHOOL_DEF[sc],ws=WORDS.filter(x=>x.school===sc&&knownWords[x.id]),part=WORDS.filter(x=>x.school===sc&&!knownWords[x.id]&&partialSpells.includes(x.id));
    lex+=`<div class="mp-school" style="color:${S.col}">${S.name.toUpperCase()} <span>${skillLv(sc)}</span></div>`;
    if(!ws.length&&!part.length)lex+=`<div class="mp-word unk">no word yet</div>`;
    for(const x of ws){const t=wordTierOf(x.id)||1;
      lex+=`<div class="mp-word${x.id===id?' sel':''}${x.id===rider?' two':''}" data-word="${x.id}" onclick="magicPick('${x.id}')"><span class="nm">${x.nameIr}${t>=2?`<span class="gl">${t>=3?(x.nameMa||x.nameEn):x.nameEn}</span>`:''}</span>${tierPips(t)}<span class="c">${x.cost}</span></div>`;}
    for(const x of part)lex+=`<div class="mp-word unk">${x.nameIr} · partly understood, Intelligence ${x.intReqs[0]}</div>`;}
  // S2054 — Súil by choice: once Súil is held, the word it seeks, any of the 24 below Mastery (setSeek, 87-world-quests.js)
  if(knownWords.suil_fiodora){const sk=seekWord();
    lex+=`<div class="mp-h" style="margin-top:12px">${WORD_BY.suil_fiodora.nameIr} seeks</div><select class="mp-seek" onchange="magicSeek(this.value)" style="width:100%;font:inherit;background:transparent;color:inherit;border:1px solid currentColor;padding:2px 4px"><option value=""${sk?'':' selected'}>the nearest unread stone</option>`;
    for(const sc of Object.keys(SCHOOL_DEF)){const ws=WORDS.filter(x=>x.school===sc&&(knownWords[x.id]||0)<3);if(!ws.length)continue;
      lex+=`<optgroup label="${SCHOOL_DEF[sc].name}">`+ws.map(x=>`<option value="${x.id}"${x.id===sk?' selected':''}>${x.nameIr}</option>`).join('')+`</optgroup>`;}
    lex+=`</select>`;}
  // the spell being made
  const nm=bookLineName({word:id,form:f,rider:join.ok?rider:null}),dur=wordCellDur(id,f);
  let say=wordCellSay(id,f)+(dur?`, ${dur} s`:'');if(rider&&join.ok){if(f==='laid'){const ls=riderLaidSay(id,rider);say+=ls?`; ${ls}`:`; ${WORD_BY[rider].nameIr} does nothing to it laid`;}else say+=`; and it ${RIDERS[rider].verb}`;} /* S2747 — the laid column's words */
  let mid=`<div class="mp-h">The spell</div><div class="mp-title">${nm}</div>`+(tw<2?`<div class="mp-meta">the English comes when ${w.nameIr} does</div>`:'')+`<div class="mp-say">${say?say.charAt(0).toUpperCase()+say.slice(1)+'.':''}</div>`;
  mid+=`<div class="mp-h">Form <span class="mp-meta">the guild teaches forms by rank</span></div><div class="mp-forms">`;
  for(const x of FORM_ORDER){const F=FORMS[x],live=wordLive(id,x),held=formHeld(x);
    const cls=!live?'no':!held?'lock':x===f?'on':'',c=live?magicCost(id,x,x==='worn'||!join.ok?null:rider):0;
    const d=!live?'the word won’t take that shape':!held?`taught at ${MAGIC_RANKS[F.rank]}`:(wordCellSay(id,x)+(wordCellDur(id,x)?`, ${wordCellDur(id,x)} s`:''));
    mid+=`<div class="mp-form ${cls}" data-form="${x}"${live&&held?` onclick="magicPickForm('${x}')"`:''}><div class="fh">${F.name}</div><div class="fd">${d}</div><div class="fc">${live&&held?c+(F.perSec?' a second':''):''}</div></div>`;}
  mid+=`</div><div class="mp-h">A second word <span class="mp-meta">adds only its rider · both words at Comprehension</span></div><div class="mp-chips">`;
  const rid=Object.keys(RIDERS).filter(r=>knownWords[r]&&r!==id);
  if(!rid.length)mid+=`<span class="mp-meta">no word you hold rides another yet</span>`;
  for(const r of rid){const ok=wordJoin(id,f,r,tw,wordTierOf(r)).ok;mid+=`<span class="mp-chip${r===rider?' on':''}${ok?'':' off'}" data-rider="${r}" onclick="magicPickRider('${r}')"><b>${WORD_BY[r].nameIr}</b> ${f==='laid'?RIDER_LAID[r]:RIDERS[r].verb}</span>`;}
  mid+=`</div>`;
  if(rider&&!join.ok)mid+=`<div class="mp-warn">${f==='worn'?'A worn word takes no second word.':`${(tw<WORD_JOIN_TIER?w:WORD_BY[rider]).nameIr} is only at Impression, so the words will not join yet.`}</div>`;
  const cost=magicCost(id,f,join.ok?rider:null),per=FORMS[f].perSec?' a second':'',over=cost-maxMana;
  mid+=`<div class="mp-dv"><span>Mana</span><span>${cost}${per}${over>0&&!per?` · ${over} past your pool of ${maxMana}`:''}</span></div>`;
  if(FORMS[f].reach)mid+=`<div class="mp-dv"><span>Reach</span><span>${FORMS[f].reach} m</span></div>`;
  if(join.ok&&rider&&riderMixedWild(id,rider))mid+=`<div class="mp-dv"><span>Wild</span><span class="mp-warn">+${Math.round(mixedWildChance()*100)}% while either school is under ${WORD_MIXED_SKILL}</span></div>`;
  mid+=`<div class="mp-btns"><span class="mp-btn hot" onclick="magicWrite()">Write it into the book · ${spellBook.length}/${SPELL_BOOK_MAX}</span><span class="mp-btn" onclick="magicClear()">Clear</span><span class="mp-meta">Enter writes it · 1–8 readies a line</span></div>`;
  // the book
  let bk=`<div class="mp-h">The book · keys 1–8</div>`;
  for(let i=0;i<SPELL_BOOK_MAX;i++){const b=spellBook[i];
    if(!b){bk+=`<div class="mp-bk empty"><span class="k">${i+1}</span><span class="t">empty</span><span></span><span></span></div>`;continue;}
    const g=bookLineGloss(b);
    bk+=`<div class="mp-bk${i===activeSpell?' on':''}" data-line="${i}" onclick="magicReady(${i})"><span class="k">${i+1}</span><span class="t">${WORD_BY[b.word].ico} ${bookLineName(b)}${g?`<span class="s">${g}</span>`:''}</span><span class="c">${wordCost(b.word,b.form,b.rider)}</span><span class="x" title="Unmake" onclick="event.stopPropagation();magicUnmake(${i})">✕</span></div>`;}
  bk+=`<div class="mp-meta" style="margin-top:12px">F casts the readied line. A made spell costs nothing to unmake; the words stay yours.</div>`;
  grid.className='mp-page';grid.innerHTML=`<div class="mp-lex">${lex}</div><div class="mp-mid">${mid}</div><div class="mp-book">${bk}</div>`;
}
// the page's keys, from this file's own listener (the play keys' handler is 92-creator.js's): in the Magic tab, 1–8 ready a line and
// Enter writes the spell; in play with no panel open, 1–8 ready a line. Read from the loop's own list of what pauses play.
function playKeysFree(){return started&&!dead&&!won&&!invOpen&&!shopOpen&&!lootOpen&&!stashOpen&&!luOpen&&!hubOpen&&!dlgOpen&&!nbOpen&&!isBookOpen()
  &&!(typeof lockOpen!=='undefined'&&lockOpen)&&!(typeof sleepOpen!=='undefined'&&sleepOpen)&&!(typeof barberOpen!=='undefined'&&barberOpen)
  &&!(typeof cargoOpen!=='undefined'&&cargoOpen)&&!(typeof brewOpen!=='undefined'&&brewOpen)&&!(typeof cookOpen!=='undefined'&&cookOpen)
  &&!(typeof yardOpen!=='undefined'&&yardOpen)&&!(typeof pauseOpen!=='undefined'&&pauseOpen)&&!(typeof forgeOpen!=='undefined'&&forgeOpen)
  &&!(typeof benchOpen!=='undefined'&&benchOpen)&&!(typeof cureOpen!=='undefined'&&cureOpen);}
window.addEventListener('keydown',e=>{const m=/^Digit([1-8])$/.exec(e.code),t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
  if(hubOpen){if(hubLastTab!=='magic')return;if(m&&!e.repeat){e.preventDefault();magicReady(+m[1]-1);}else if(e.code==='Enter'&&!e.repeat){e.preventDefault();magicWrite();}return;}
  if(m&&!e.repeat&&playKeysFree()&&spellBook[+m[1]-1])magicReady(+m[1]-1);});
function renderHubAttrs(){
  // v61at: character sheet header — name + archetype label.
  const nameEl=document.getElementById('hub-charsheet-name');
  const archEl=document.getElementById('hub-charsheet-arch');
  try{if(typeof WORLD!=='undefined'&&activeZoneId==='world'){const nat=WORLD.nationOf(...WORLD.cellOf(px,pz));const P=WORLD.PEOPLES[WORLD.playerPeople()];archEl.dataset.tail=` · ${P?P.name:''} · in ${nat.name}`;}}catch(e){}
  if(nameEl) nameEl.textContent=playerName||'Traveller';
  if(archEl){
    const a=ARCHETYPES.find(x=>x.id===playerArchetype);
    archEl.textContent = (a ? `${a.icon} ${a.label} · Level ${level}` : `Level ${level}`)+(archEl.dataset.tail||''); // v80 — people and nation
  }
  document.getElementById('vb-hp').style.width=(PHP/effMaxHP()*100)+'%';document.getElementById('vn-hp').textContent=PHP+' / '+effMaxHP();
  document.getElementById('vb-mp').style.width=(mana/effMaxMana()*100)+'%';document.getElementById('vn-mp').textContent=Math.floor(mana)+' / '+effMaxMana();
  document.getElementById('vb-st').style.width=(stamina/effMaxStamina()*100)+'%';document.getElementById('vn-st').textContent=Math.floor(stamina)+' / '+effMaxStamina();
  document.getElementById('vr-mp').textContent=(0.8+(level-1)*0.15+attrEff('intelligence')*0.2).toFixed(1)+'/sec'; /* v80 S334 — the main loop's rate: Intelligence, as its card says (it read Resolve) */
  document.getElementById('vr-st').textContent=stRegenBase().toFixed(1)+'/sec'; /* S2659 — the base, moving; ×2 standing still */
  const rows=document.getElementById('attr-rows');rows.innerHTML='';
  Object.keys(ATTR_DEF).forEach(key=>{const def=ATTR_DEF[key];const pts=ATTRS[key]||0,rose=luRose(key),n=rose.reduce((a,r)=>a+r[1],0);const row=document.createElement('div');row.className='attr-row';row.title=rose.length?rose.map(([id,v])=>`${SKILL_DEF[id].label} +${v}`).join(', ')+' this level':'nothing rose under it this level';row.innerHTML=`<span class="attr-ico">${def.icon}</span><span class="attr-name-col">${def.label}</span><span class="attr-pts">${pts}</span><div class="attr-prog-wrap"><div class="attr-prog-fill" style="width:${Math.min(1,pts/ATTR_CAP)*100}%"></div></div><span class="attr-act-label">${n?'+'+n:''}</span><span class="attr-mult-badge">/${ATTR_CAP}</span>`;rows.appendChild(row);}); /* S952 — the attribute to its cap of 60, and the skill-ups under it this level (the action multipliers are gone) */
  const dg=document.getElementById('derived-grid');dg.innerHTML='';
  [['Melee DMG','+'+Math.round(attrEff('might')*ATTR_DMG_PER_POINT*100)+'%'],['Ranged DMG','+'+Math.round(attrEff('finesse')*ATTR_DMG_PER_POINT*100)+'%'],['Spell DMG','+'+Math.round(attrEff('intelligence')*ATTR_DMG_PER_POINT*100)+'%'],['Move Speed','+'+Math.round(attrEff('swiftness')*5)/10+'%'],['Atk Speed','+'+attrEff('swiftness')*1+'%'],['Crit Chance','+'+Math.round((ATTRS.fortune||0)*FORTUNE_CRIT_PCT*1000)/10+'%'],['Gold Found','+'+(ATTRS.fortune||0)*1+'%'],['Item Drop','+'+(ATTRS.fortune||0)*1+'%'],['Max Mana Bonus','+'+attrEff('intelligence')*10],['Barter Bonus','+'+Math.round(barterPct()*100)+'%']].forEach(([l,v])=>{const d=document.createElement('div');d.className='derived-row';d.innerHTML=l+'<span>'+v+'</span>';dg.appendChild(d);});
  // v80 — Standing: who you are to the world
  try{const sb=document.getElementById('standing-body');if(sb&&typeof WORLD!=='undefined'){
    const row=(k,v)=>`<div style="display:flex;gap:10px;padding:3px 0;border-bottom:1px solid rgba(120,100,70,.18)"><span style="color:#8a7a60;min-width:150px">${k}</span><span style="color:#e8dcc0">${v}</span></div>`;
    let out='';
    const pp=WORLD.playerPeople();const P=WORLD.PEOPLES[pp];out+=row('People',P?P.name+(worldState.cold?` · the Cold ${worldState.cold}`:''):'—');
    const F=WORLD.fstate();for(const k in WORLD.FACTIONS){const f=WORLD.FACTIONS[k];const st=F[k];const closed=Object.keys(WORLD.FACTIONS).some(o=>o!==k&&F[o].rank>=2);out+=row(f.name,st.rank?`${f.ranks[st.rank-1]} · ${st.done} service${st.done===1?'':'s'}${st.house?' · holds '+f.house:''}`:(closed?'<span style="color:#a08a70">closed to you</span>':`no standing · ${st.done} services`));}
    const G=worldState.guild;if(G){for(const g of ['guild_f','guild_m']){const gd=WORLD.guild.GUILD_DEF[g];const gs=G[g];out+=row(gd.name,gs&&gs.done>0?`${WORLD.guild.rankOf(g)} · ${gs.done} task${gs.done===1?'':'s'}`:'not a member');}}
    const AR=worldState.arena;if(AR&&(AR.rank>0||AR.title))out+=row("The Mark's rings",(AR.title?'Champion':`bout ${AR.rank} of 12`)+(AR.banUntil>dayNow()?' · <span style="color:#a08a70">shut to you</span>':'')); /* S1654 — arenas-build.md's journal line */
    const fav=worldState.favor||{};const friends=Object.entries(fav).filter(([id,v])=>v>=3).map(([id,v])=>{const t=WORLD.siteAnywhere(id);return t?`${t.name} (${v})`:null;}).filter(Boolean);const enemies=Object.entries(fav).filter(([id,v])=>v<=-2).map(([id,v])=>{const t=WORLD.siteAnywhere(id);return t?t.name:null;}).filter(Boolean);
    out+=row('Friend of',friends.length?friends.join(', '):'—');if(enemies.length)out+=row('Unwelcome in',enemies.join(', '));
    const owned=worldState.owned||{};const T=worldState.towns||{};const houses=Object.values(owned).map(o=>o.name);const towns=Object.keys(T).filter(id=>T[id].flags&&T[id].flags.owned!=null).map(id=>{const t=WORLD.siteAnywhere(id);return t?t.name:null;}).filter(Boolean);
    out+=row('Holdings',[...towns.map(t=>t+' (deed)'),...houses,...(worldState.ship?[`the ${worldState.ship.name||'ship'}${worldState.ship.cls?' ('+worldState.ship.cls+')':''}`]:[])].join(', ')||'—');
    const R=worldState.routes||{},C=worldState.coaches||{};const nr=Object.keys(R).length,nc=Object.keys(C).length;if(nr||nc)out+=row('Roads',`${nr} trade route${nr===1?'':'s'}, ${nc} coaching road${nc===1?'':'s'}`);
    const v=worldState.varek;if(v&&(v.done.returns||v.done.breath||v.done.map||v.done.chapel))out+=row('Varek','<span style="color:#a0a8c0">has spoken to you '+Object.keys(v.done).length+' time'+(Object.keys(v.done).length===1?'':'s')+'</span>');
    sb.innerHTML=out;}}catch(e){}
}
