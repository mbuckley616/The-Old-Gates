  // ── the town line ──
  function tutTownSite(){const T=TUT().town;return T?siteAnywhere(T.site):null;}
  function tutTownIs(site){const T=TUT().town;return !!T&&!!site&&T.site===site.id&&T.step!=='done';}
  function tutTownStage(site){
    const T=TUT().town,L=lordFor(site),lord=lordName(site),nm=site.name;
    const S=story();
    const stages={
      work:{desc:`${L.name}: "A sword's a start. A town is kept by people who do the small work, and the small work comes first. Take a job from me, finish it, and come back for the next."`,obj:`Finish a job for ${lord} at ${nm} (ask for work)`},
      road:{desc:`${L.name}: "Carts won't take a road with a camp on it, and a town without carts is a town that empties. Clear it. The road stays clean while it's watched — and a clean road raises every town on it."`,obj:`Clear the road out of ${nm}, then tell ${lord} it's done`},
      route:{desc:`${L.name}: "Now the road's clean, put something on it. Ask me to open a trade route — a caravan out in the morning, back at night. Both towns grow by it while it runs. A camp near the road breaks it; you'd have to clear that and reopen."`,obj:`Open a trade route from ${nm} (ask ${lord})`},
      invest:{desc:`${L.name}: "You've done work, cleared a road, sent a cart. That's a friend of the town. Friends pay for things. Ask what the town needs — a well is cheapest — and the masons start the next day. Pay for three and the town will talk to you about a deed."`,obj:`Pay for a build at ${nm} (ask ${lord})`},
      building:{desc:`${L.name}: "Three days. Walk the country; it'll be standing when you're back."`,obj:`Wait for the ${T&&T.build||'build'} at ${nm} to be finished`},
      report:{desc:`The ${T&&T.build||'build'} at ${nm} is finished.`,obj:`Tell ${lord}`,done:true}
    };
    return stages[T.step]||stages.work;
  }
  function tutTownSync(site){const T=TUT().town;if(!T||T.step==='done')return;const s=tutTownStage(site);tutSet('tut_town','A Town Worth Keeping',lordName(site),s.desc,s.obj,null,!!s.done);}
  function tutTownAdvance(site,step,msg){const T=TUT().town;T.step=step;tutTownSync(site);if(msg){showMsg(msg,'#e8d8a0');tutLog(msg);}}
  function tutTownTopics(site){
    const T=TUT().town;const out=[];if(!site||site.kind==='portal')return out;
    if(!T){
      out.push({label:`What does ${site.name} need, beyond a sword?`,quest:true,fn:()=>{
        TUT().town={site:site.id,step:'work',build:null};
        // a job already in hand from this lord counts
        tutTownSync(site);
        const has=qActive().find(q=>q.giverSite===site.id);
        return `A town's not kept by swords. It's kept by roads, carts, and people who pay for wells. ${has?`Finish the job you've got from me — "${has.title}" — and`:'Ask me for work, do it, and'} come back. I'll show you the rest one piece at a time.`;}});
      return out;
    }
    if(T.site!==site.id||T.step==='done')return out;
    if(T.step==='report')out.push({label:`The ${T.build||'build'} is finished.`,quest:true,fn:()=>{
      const reward=questGold(150+level*20);T.step='done';setProsperity(site,prosperity(site)+3);addFavor(site,1);tutFinish('tut_town',150+level*20);
      tutLog(`A Town Worth Keeping: ${site.name} (${reward} gold).`);
      const S=story();
      const coda=S.act>=2
        ?`Word is the Crown's survey teams have been in the gates, and not to clear them. The man asking questions about it is at the harbours — Corwin. A town's only as safe as the stones under it.`
        :`People who can clear a road and read a ledger get noticed in Ironhaven. When the Crown's commission comes — and it comes to people like you — the sea opens, and you'll know what a town is worth when you see one burning.`;
      return `I saw it. ${reward} gold, from the ${site.kind}'s purse, and your name where the masons can cut it. From here it's yours to push: more builds and the deed, a coaching road once we're big enough, the Crown's service if you want a title. ${coda}`;}});
    else out.push({label:'What next, for the town?',get response(){return tutTownStage(site).desc.replace(/^[^:]+: "/,'').replace(/"$/,'');}});
    return out;
  }
  // called from the lord's "It's done." after a town quest turns in — returns words to add
  function tutOnTurnIn(q,site){
    const T=TUT().town;if(!T||T.site!==site.id)return '';
    if(T.step==='work'&&q.kind==='road'){ // the job was the road: that lesson's learned
      tutTownAdvance(site,'route',null);
      return ` That was the first piece, and the second with it — the road's clean. Now put a cart on it: ask me to open a trade route. A caravan both ways, and both towns grow while it runs.`;
    }
    if(T.step==='work'){
      const rq=townQuestFor(site,'road');rq.tut='town';if(!qFind(rq.id))qAdd(rq);
      tutTownAdvance(site,'road',null);
      return ` That's the first piece. The second: ${rq.desc.replace(/^[^:]+: /,'')} (${rq.reward} gold.)`;
    }
    if(T.step==='road'&&q.tut==='town'){
      tutTownAdvance(site,'route',null);
      return ` The road's clean. Now put a cart on it — ask me to open a trade route. A caravan both ways, and both towns grow while it runs.`;
    }
    return '';
  }
  function tickTutTown(){
    const T=TUT().town;if(!T||T.step==='done')return;const site=tutTownSite();if(!site)return;
    if(T.step==='road'){ // a road already cleared by other means counts
      const R=worldState.roadsCleared||{};if(Object.keys(R).some(k=>k.split('|').includes(site.id))&&!qActive().some(q=>q.tut==='town'))tutTownAdvance(site,'route',`${site.name}'s road is clean. ${lordName(site)} will want a cart on it.`);}
    if(T.step==='route'){const R=routes();if(Object.values(R).some(rt=>!rt.broken&&(rt.a===site.id||rt.b===site.id)))tutTownAdvance(site,'invest',`A cart on ${site.name}'s road. ${lordName(site)} counts you a friend now — ask what the town needs.`);}
    if(T.step==='invest'){const st=TS(site);const b=st.builds[st.builds.length-1];if(b){T.build=b.name;tutTownAdvance(site,b.done?'report':'building',`The masons are at ${site.name}. Three days.`);}}
    if(T.step==='building'){const st=TS(site);if(st.builds.some(b=>b.done)){const b=st.builds.find(b=>b.done);T.build=b.name;tutTownAdvance(site,'report',`The ${b.name} at ${site.name} ${b.key==='walls'?'are':'is'} standing. ${lordName(site)} will want to see you.`);}}
  }
  // gates the lord waives for the line's own town at the step that teaches them
  function tutWaivesRoute(site){const T=TUT().town;return !!T&&T.site===site.id&&T.step==='route';}
  function tutWaivesInvest(site){const T=TUT().town;return !!T&&T.site===site.id&&T.step==='invest';}

  // ── the sea line ──
  function tutSeaOpen(){const S=story();const T=TUT();if(T.sea&&T.sea.step==='done')return false;
    if(S.act>=2)return true;
    // v80 S133 — only once the merchant's own quest is done: before that Corwin belongs to Ashenmoor, and the journal points there
    try{if(typeof qState==='function'&&(qState('q3_the_merchant_knows')==='complete'||qState('q4_crypt_of_embers')!=='locked'))return true;}catch(e){}
    return false;}
  function tutSeaStage(){
    const E=TUT().sea;const tgt=E&&E.target?siteAnywhere(E.target):null;const shipName=(worldState.ship&&worldState.ship.name)||'your ship';
    return ({
      ferry:{desc:`Corwin: "Before you own a boat, ride in one. Ask the harbourmaster for passage — any port, anywhere. You'll see what the sea costs in hours and coin."`,obj:'Take a ferry from any harbour (ask the harbourmaster)'},
      ship:{desc:`Corwin: "Now buy a hull. Any shipwright. Show them my note — a quarter off; they owe me for a winter's timber. There's a net down each side of her: put your eye on it and press E, and up you go. E again at the wheel. W and S for the sails, A and D to steer."`,obj:`Buy a ship from a shipwright (Corwin's note: a quarter off)`},
      crossing:{desc:`Corwin: "A ferry takes you. A ship, you take. Sail the ${shipName} yourself to a harbour on another island${tgt?` — ${tgt.name} is nearest`:''}. Keep off the rocks; they don't move for anyone."`,obj:`Sail the ${shipName} to a harbour on another island${tgt?` (${tgt.name})`:''}`},
      board:{desc:`Corwin: "Out on the water you'll meet black sails. They shoot first. Don't run — come alongside, put your eye on her net and press E, and clear her deck once you're over the rail. The captain's chest is yours after."`,obj:'Board a pirate ship and clear her deck'},
      report:{desc:`Corwin: "Come and tell me. I'm at whatever harbour you're at — it's a talent."`,obj:'Tell Corwin at any harbour',done:true}
    })[E?E.step:'ferry'];
  }
  function tutSeaSync(){const E=TUT().sea;if(!E||E.step==='done')return;const s=tutSeaStage();tutSet('tut_sea','Salt Water','Corwin',s.desc,s.obj,null,!!s.done);}
  function tutSeaAdvance(step,msg){TUT().sea.step=step;tutSeaSync();if(msg){showMsg(msg,'#e8d8a0');tutLog(msg);}}
  function foreignPortFrom(x,z){const nk=nationKeyOf(...cellOf(x,z));let best=null,bd=1e9;for(const p of allPorts()){if(nationKeyOf(...cellOf(p.x,p.z))===nk)continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}return best;}
  function shipPriceNow(){const E=TUT().sea;return Math.round(SHIP_PRICE*(E&&E.note&&!worldState.ship?.75:1));}
  function tutCorwinTopics(){
    const E=TUT().sea;const out=[];if(!tutSeaOpen())return out;
    if(!E){out.push({label:'Teach me the sea.',quest:true,fn:()=>{TUT().sea={step:'ferry',note:false,from:null,target:null};tutSeaSync();tickTutSea();
      return story().act>=2?"Good — you'll need it before the Mark. Ferry first, then a hull, then your own crossing, then black sails. I'll be at whatever harbour you're at.":"Ferry first, then a hull, then your own crossing, then black sails. In that order, or you'll drown in the wrong one. I'll be at whatever harbour you're at.";}});return out;}
    if(E.step==='report')out.push({label:"I've taken a pirate's deck.",quest:true,fn:()=>{
      const reward=questGold(200+level*20);E.step='done';tutFinish('tut_sea',200+level*20);tutLog(`Salt Water: Corwin (${reward} gold).`);
      return story().act>=2?`Then the strait's yours as much as anyone's. ${reward} gold — the reeve paid a bounty on that crew and I took the liberty. Go and count the gates; you won't need the ferries.`:`Then you're a sailor, which is to say poorer and harder to kill. ${reward} gold — the reeve's bounty on that crew. When Aldwyn's commission comes through, the other islands stop being a rumour. You'll have a deck under you when they do.`;}});
    else if(E.step!=='done')out.push({label:'About the sea…',get response(){return tutSeaStage().desc.replace(/^Corwin: "/,'').replace(/"$/,'');}});
    return out;
  }
  function tickTutSea(){
    const E=TUT().sea;if(!E||E.step==='done')return;
    if(E.step==='ferry'&&(TUT().ferries>0||worldState.ship)){E.note=true;tutSeaAdvance('ship',"Corwin's note is in your pocket — any shipwright takes a quarter off a hull.");}
    if(E.step==='ship'&&worldState.ship){const f=foreignPortFrom(worldState.ship.x,worldState.ship.z);E.from=nationKeyOf(...cellOf(worldState.ship.x,worldState.ship.z));E.target=f?f.id:null;tutSeaAdvance('crossing',`A hull of your own. Now another island${f?` — ${f.name} is nearest`:''}.`);}
    if(E.step==='crossing'&&SHIP.mesh&&(SHIP.sailing||onDeck())){for(const p of allPorts()){if(nationKeyOf(...cellOf(p.x,p.z))===E.from)continue;if(Math.hypot(SHIP.x-p.x,SHIP.z-p.z)<200){tutSeaAdvance('board',`${p.name}, at your own wheel. Watch for black sails on the way back.`);break;}}}
    if(E.step==='board'&&OTHER.some(o=>o.kind==='pirate'&&o.boarded&&o.crew.length&&o.crew.every(e=>e.dead)))tutSeaAdvance('report','Her deck is yours. Corwin will want to hear it.');
  }
  function tutWantsPirate(){const E=TUT().sea;return !!E&&E.step==='board';}

  // ── ticks, markers, leads ──
  let _tutT=0;
  function tickTut(){_tutT--;if(_tutT>0)return;_tutT=30;try{tickTutTown();tickTutSea();}catch(e){console.warn('tut',e);}}
  function tutMarkers(push){
    const T=TUT().town;if(T&&T.step!=='done'){const s=tutTownSite();if(s&&(T.step==='route'||T.step==='invest'||T.step==='report'||(T.step==='work'&&!qActive().some(q=>q.giverSite===s.id))))push(s.x,s.z,GREEN,lordName(s));}
    const E=TUT().sea;if(E&&E.step!=='done'){
      if(E.step==='crossing'&&E.target){const t=siteAnywhere(E.target);if(t)push(t.x,t.z,GREEN,t.name);}
      if(E.step==='ferry'||E.step==='ship'||E.step==='report'){let best=null,bd=1e9;for(const p of allPorts()){const d=Math.hypot(px-p.x,pz-p.z);if(d<bd){bd=d;best=p;}}if(best&&!(E.step==='report'&&CORWIN.npc))push(best.x,best.z,GREEN,E.step==='report'?'Corwin — '+best.name:E.step==='ferry'?'harbourmaster — '+best.name:'shipwright — '+best.name);else if(CORWIN.npc&&E.step==='report')push(CORWIN.npc.g.position.x,CORWIN.npc.g.position.z,GREEN,'Corwin');}
    }
  }
  function tutLeads(){const out=[];const T=TUT();
    if(!T.town)out.push({title:'A Town Worth Keeping',text:"Any lord or elder has more than odd jobs, if you ask what the town needs. Roads, carts, and wells — how a town grows."});
    if(!T.sea&&tutSeaOpen())out.push({title:'Salt Water',text:"Corwin has taken to the harbours. Ask him to teach you the sea — ferries, a ship of your own, black sails."});
    return out;}

  // worldState.story = {act, step, proof:{gatelands,mark,aurenne}, choice, ending}
  // Steps: 'corwin' → 'proof' (three etched gates, one per island) → 'courier' (Oswy's log) → 'ashfeld' (the choice) → 'root' → 'end'
  function story(){return worldState.story||(worldState.story={act:1,step:null,proof:{},choice:null,ending:null,gates:{}});}
  function storyBegun(){return !!worldState.commissioned||(story().act>=2);}
  function etchedGateFor(nationKey){const S=story();if(S.gates[nationKey])return S.gates[nationKey];
    let best=null,bd=1e9;const seat=nationKey==='gatelands'?siteAnywhere('ironhaven'):nationKey==='mark'?anchoredPlaces().caer_slige:anchoredPlaces().compact_seat;if(!seat)return null;
    for(const e of sigilDoors()){const [i,j]=cellOf(e.x,e.z);if(nationKeyOf(i,j)!==nationKey)continue;const p=dungeonWorldPos[e.seed]||{x:e.x,z:e.z};const d=Math.hypot(p.x-seat.x,p.z-seat.z);if(d>120&&d<bd){bd=d;best=e;}}
    if(best){S.gates[nationKey]={seed:best.seed,name:best.canonicalName||(typeof dungeonName==='function'?dungeonName(best.seed,best.theme):'an old gate'),x:(dungeonWorldPos[best.seed]||best).x,z:(dungeonWorldPos[best.seed]||best).z};best.etched=true;}
    return S.gates[nationKey];
  }
  function storyQuest(id,title,giver,desc,objective,data){if(qFind(id))return qFind(id);return qAdd({id,giver,giverSite:null,title,desc,objective,kind:'story',data:data||{},reward:0,story:true});}
  function beginActII(){const S=story();if(S.act>=2)return;S.act=2;S.step='corwin';showMsg('Act II — The Widening Dark','#e8d8a0');if(typeof addLog==='function')addLog('📖','Act II — The Widening Dark. Corwin has gone ahead to the coast; find him at a harbour.');
    storyQuest('act2_corwin','The Widening Dark','Corwin',"Aldwyn's commission opens the sea. Corwin went ahead to the coast to see whether the etching stops at the water. It doesn't. Find him at a harbour.",'Find Corwin at any harbour');}
  // Corwin: the travelling face — at whichever port you land at when the story needs him
  const CORWIN={npc:null,site:null};
  function corwinLines(step,S){const g=etchedGateFor('gatelands'),m=etchedGateFor('mark'),a=etchedGateFor('aurenne');
    const sailed=TUT().sea&&TUT().sea.step==='done';
    if(step==='corwin')return {greet:sailed?"You came — and on your own deck, by the look of the salt on you. Good. I've been at three quays and they all say the same thing with different accents.":"You came. Good. I've been at three quays and they all say the same thing with different accents.",topics:[{label:'What did you find?',response:`Etching. The same hand, over the sigils — not clearing them, *writing over them*. It's on the home island — ${g?g.name:'an old gate'} — and the harbourmasters say the same of the Mark and Aurenne. I need someone to see all three. Not me: they know my face at the Compact.`},{label:"I'll go.",quest:true,fn:()=>{S.step='proof';const q=qFind('act2_corwin');if(q)qComplete(q);storyQuest('act2_proof','Proof from Three Islands','Corwin',`Three etched sigils, one on each island: ${g?g.name:'the home gate'} in the Gatelands, ${m?m.name:'a gate'} near Caer Slige in the Mark, ${a?a.name:'a gate'} near ${(()=>{try{anchoredPlaces();const c=FACTIONS.compact.seat?siteAnywhere(FACTIONS.compact.seat):null;return c?c.name:'the Compact\'s seat';}catch(e){return 'the Compact\'s seat';}})()} in Aurenne. Stand in each. Then you'll understand the scale, and so will I.`,'Enter the three etched gates',{});return `${g?g.name:'The gate'} first; it's nearest. ${sailed?`Then the ${(worldState.ship&&worldState.ship.name)||'ship'} — you don't need the ferries.`:worldState.ship?'Then the ferries, or your own hull.':'Then the ferries. Or buy a hull and let me teach you the water on the way.'} Ask for me at whatever harbour you land at — I'll be the one arguing with the reeve.`;}}]};
    if(step==='proof')return {greet:"Still counting. Which have you seen?",topics:[{label:'Where am I with it?',get response(){const p=S.proof;return `${p.gatelands?'The Gatelands, yes.':'Not the Gatelands yet.'} ${p.mark?'The Mark, yes.':'Not the Mark.'} ${p.aurenne?'Aurenne, yes.':'Not Aurenne.'}`;}}]};
    if(step==='courier')return {greet:"Three. Then it's not a man with a chisel. Someone is *moving* what they take.",topics:[{label:'Moving it where?',response:`By sea. Every harbourmaster on the strait knows a black-sailed captain who pays in silver and asks no tithe — Oswy Blackhand, out of Port Blackhand in the Mark.${TUT().sea&&TUT().sea.step==='done'?" You've taken a black-sailed deck before; this one's the same, with a better captain.":''} He keeps a log. Captains like him always do; it's the only thing they're afraid of losing.`},{label:'And then?',response:"Then bring me the log, and we take it to whichever of them you trust — Caldric, Aldwyn, the Prior. I have opinions. Bring me the log first."}]};
    if(step==='ashfeld')return {greet:"You read it. So did I, over your shoulder — forgive me. 'The one who reads over my shoulder.' He wasn't writing to Varek.",topics:[{label:'Then who?',response:"I don't know. I know where he is. The Ashfeld. He always goes back to the Ashfeld. Whatever you decide there, decide it with your eyes open."}]};
    return {greet:"Go on. I'll be at the harbour.",topics:[]};}
  function tickCorwin(){const S=story();if(corwinInAshenmoor(S))return;const seaKey=(TUT().sea?TUT().sea.step:'none')+(tutSeaOpen()?'':'x');const early=S.act<2&&tutSeaOpen();if(!early&&(S.act<2||S.step==='root'||S.step==='end')){if(CORWIN.npc)removeCorwin();return;}
    // the nearest port within reach
    let best=null,bd=1e9;for(const t of SITES){if(t.kind!=='port')continue;const d=Math.hypot(px-t.x,pz-t.z);if(d<bd){bd=d;best=t;}}
    if(!best||bd>140){if(CORWIN.npc&&Math.hypot(px-CORWIN.npc.g.position.x,pz-CORWIN.npc.g.position.z)>220)removeCorwin();return;}
    const ckey=(early?'early':S.step)+'|'+seaKey;if(CORWIN.npc){if(CORWIN.step!==ckey||CORWIN.site!==best){removeCorwin();}else return;} // S439 — and at the harbour you are at: a passage to another kept him at the last one
    const q={x:best.x+3,z:best.z+3};const L=early?corwinEarly():corwinLines(S.step,S); // v80 S133 — on the plaza, not under the quay
    const base=[...L.topics,...tutCorwinTopics()];const def={name:'Corwin',role:'',ico:'📜',authored:true,people:'gatelander',sCol:0xe0b898,hairCol:0x3a2a1a,bodyScale:[1,1,1],bCol:0x3a4a5a,x:q.x-6,z:q.z+3,greeting:[L.greet],get topics(){return [...base,...aldwynWord(),{label:'Farewell.',bye:true}];}};def.temper='weary';
    const n=spawnNPC(def,0,true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);CORWIN.npc=n;CORWIN.site=best;CORWIN.step=ckey;}
  // S791 — Aldwyn's thanks (the approved draft, *The Makers' Things*, the Shuttle's claimant): once the Shuttle is given to the
  // Church and the Prior's letter has gone to the Herald (artifacts.shuttle.herald), Corwin at a harbour has one topic, once
  const ALDWYN_WORD="Aldwyn had a letter from the Prior. He's not a man for thanks; he'd sooner owe you than say so, and he owes half the island on those terms. But he asked me to say it, so here it is, said. A thing put out of reach is a thing he can stop lying awake over. He lies awake anyway. It's one thing fewer.";
  function aldwynWord(){const A=worldState.artifacts,S=A&&A.shuttle;const st=worldState.stats||{};if(!S||S.herald==null||S.yielded!=='church'||st.aldwynWord)return [];
    return [{label:'Word from Aldwyn?',fn:()=>{(worldState.stats||(worldState.stats={})).aldwynWord=1;return ALDWYN_WORD;}}];}
  // S240 — while the merchant's own quest is his to give (Q3: available, active, or its reward owed) Corwin is in Ashenmoor,
  // where the journal sends you. Only the legacy village ever placed him there, so in the open world Q3 could not be taken.
  function corwinInAshenmoor(S){let due=false;try{due=S.act<2&&!tutSeaOpen()&&QUEST_DEFS.some(q=>q.giver==='Corwin'&&['available','active','reward'].includes(qState(q.id)));}catch(e){}
    if(!due){if(CORWIN.npc&&CORWIN.step==='ashenmoor')removeCorwin();return false;}const A=siteAnywhere('ashenmoor');if(!A)return false;
    if(Math.hypot(px-A.x,pz-A.z)>(A.pad||40)+180){if(CORWIN.npc)removeCorwin();return true;}
    if(CORWIN.npc&&CORWIN.step==='ashenmoor')return true;if(CORWIN.npc)removeCorwin();
    const src=(typeof NPC_DEF!=='undefined'&&NPC_DEF.find(n=>n.name==='Corwin'))||{name:'Corwin',role:'Traveling Merchant',ico:'\u{1F9F3}',greeting:['Just passing through.'],topics:[{label:'Safe travels.',bye:true}]};
    let x=A.x+6,z=A.z+4;for(let k=0;k<16;k++){const a=k*.785,r=5+Math.floor(k/8)*3,cx=A.x+Math.cos(a)*r,cz=A.z+Math.sin(a)*r;if(!solidAt(cx,cz)){x=cx;z=cz;break;}}
    const def=Object.assign({},src,{authored:true,people:'gatelander',x,z});def.temper='weary';
    const n=spawnNPC(def,0,true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);CORWIN.npc=n;CORWIN.site=A;CORWIN.step='ashenmoor';return true;}
  // before the commission: Corwin trading at the quays, with the sea to teach
  function corwinEarly(){const E=TUT().sea;const step=E?E.step:null;
    const greet=!E?"You again. Told you we'd cross paths. I've taken to the quays — there's more to buy on a harbour than in a village, and more to hear.":step==='done'?"The sailor. Go on — the tide won't wait and neither will I.":step==='report'?"You've the look of someone who's been shot at from a deck. Tell me.":"Still learning the water? Good. Nobody stops.";
    return {greet,topics:[{label:'What do you trade in, out here?',response:"Timber, rope, rumour. The rumour pays best. The harbourmasters say the marks in the old gates run on past the water — on the Mark, on Aurenne. I'd like to see that for myself, one day, with someone who can sail."}]};}
  function removeCorwin(){const n=CORWIN.npc;if(!n)return;sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);CORWIN.npc=null;}
  // entering an etched gate counts as proof
  function onEnterPortal(portal){if(typeof gateReadOnEnter==='function')try{gateReadOnEnter(portal);}catch(e){} /* S1886 — a gate's plant, picked within the hour, learnt */const S=story();if(S.step!=='proof'||!portal)return;for(const nk of ['gatelands','mark','aurenne']){const g=S.gates[nk];if(g&&g.seed===portal.seed&&!S.proof[nk]){S.proof[nk]=true;showMsg(`${g.name}: the sigil is etched over. ${nk==='gatelands'?'One.':nk==='mark'?'Two.':'Three.'}`,'#e8d8a0');if(typeof addLog==='function')addLog('📖',`Proof: ${g.name} (${NATIONS[nk].name}).`);}}
    if(S.proof.gatelands&&S.proof.mark&&S.proof.aurenne){S.step='courier';const q=qFind('act2_proof');if(q)qComplete(q);storyQuest('act2_courier','The Courier','Corwin',"Three islands, one hand. Someone is carrying what the etching takes. Corwin will know who. Find him at a harbour.",'Find Corwin, then Oswy Blackhand at Port Blackhand',{});}}
  // Oswy Blackhand: a named pirate off Port Blackhand while the courier step is live; his log is in the captain's chest
  const OSWY={ship:null};
  function tickOswy(){const S=story();if(S.step!=='courier'){return;}const pb=anchoredPlaces().blackhand;if(!pb)return;if(Math.hypot(px-pb.x,pz-pb.z)>700)return;
    if(!OSWY.ship||!OTHER.includes(OSWY.ship)){const sd=pb.shore||[1,0];let x=pb.x+sd[0]*220,z=pb.z+sd[1]*220;for(let k=0;k<10&&worldH(x,z)>-4;k++){x+=sd[0]*40;z+=sd[1]*40;}const o=spawnOtherShip('pirate',x,z,'story:oswy');o.name="Oswy Blackhand's ship, the Kestrel";o.oswy=true;o.speed=0;o.wp={x,z};OSWY.ship=o;o.crew.forEach((e,i)=>{if(i===0){e.name='Oswy Blackhand';e.hp=e.maxHp=Math.round(e.maxHp*2);}});
      showMsg('Black sails, at anchor off Port Blackhand. She isn\u2019t going anywhere.','#ffb060');}
    const o=OSWY.ship;if(o.boarded&&o.chest&&!o.chest._log){o.chest._log=true;o.chest.items.unshift({name:"Oswy's Log",ico:'📕',type:'misc',weight:.4,sellMult:0,buyPrice:0,qty:1,story:'log'});}
    if(typeof BAG!=='undefined'&&BAG.some(it=>it.story==='log')&&S.step==='courier'){S.step='ashfeld';const q=qFind('act2_courier');if(q)qComplete(q);storyQuest('act2_ashfeld','The Ashfeld','Corwin',"The log is written to 'the one who reads over my shoulder.' Corwin will want to see it; then there is only one person left to ask, and he is always at the Ashfeld.",'Talk to Corwin, then go to the Ashfeld',{});}}
  // the Ashfeld: Varek and the choice
  const ASH={npc:null};
  function tickAshfeld(){const S=story();if(S.step!=='ashfeld'){if(ASH.npc)removeAsh();return;}const f=siteAnywhere('ashfeld');if(!f)return;if(Math.hypot(px-f.x,pz-f.z)>200){if(ASH.npc&&Math.hypot(px-f.x,pz-f.z)>400)removeAsh();return;}if(ASH.npc)return;
    const def={name:'Varek',role:'',ico:'✒',authored:true,people:'oldblood',sCol:0xd0c8c4,hairCol:0x0e0c0c,bodyScale:[.92,.96,.92],bCol:0x2a2a30,x:f.x+3,z:f.z-4,greeting:["You have his log. I know what it says; I've had letters like it for a hundred years. Sailors think someone is behind them. Someone is. It isn't me."],
      topics:[{label:'Then what are you doing to the sigils?',response:"Unwriting them. Every one I can reach. They built a cage and called it a loom, and the dead pay for its keeping. Take it apart, and the dead can stay. I've spent two hundred and fifty years at it, stone by stone. You've spent a season keeping it running, gate by gate, for coin. Did anyone ever tell you what it runs on?"},
              {label:'Stop. Leave the gates.',quest:true,fn:()=>{S.choice='stop';S.step='root';finishAsh();return "You'd have me leave it running. Then go and see what it runs on. The place beneath all the gates is on the far side of Aurenne, under the water. The Root. I'll be there before you, because I always am. Decide there.";}},
              {label:"I'll help you unbind it.",quest:true,fn:()=>{S.choice='help';S.step='root';finishAsh();return "Then there is one gate left that matters, and it isn't a gate. The Root, under the water off Aurenne's far shore. Everything runs back to it. Meet me there, and we'll take the last stone out with our hands.";}},
              {label:'Neither. I want to see it first.',quest:true,fn:()=>{S.choice='third';S.step='root';finishAsh();return "That's the first honest thing anyone has said to me on this field. The Root, then. Off Aurenne's far shore, under the water. Come and look, and then tell me what you see between us.";}},
              {label:'Farewell.',bye:true}]};def.temper='weary';
    const n=spawnNPC(def,0,true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);ASH.npc=n;showMsg('He is standing at the edge of the field, looking out.','#a0a8c0');}
  function finishAsh(){const q=qFind('act2_ashfeld');if(q)qComplete(q);const S=story();S.act=3;showMsg('Act III — What Was Bound','#e8d8a0');if(typeof addLog==='function')addLog('📖','Act III — What Was Bound. The Root, under the water off Aurenne\u2019s far shore.');storyQuest('act3_root','What Was Bound','Varek',"The place beneath all the gates. Under the water off Aurenne's far shore, on a rock in the east. You'll need to breathe down there, or a hull to reach it.",'Reach the Root and kill what guards it',{});}
  function removeAsh(){const n=ASH.npc;if(!n)return;sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);ASH.npc=null;}
  // the Root: when its beast is dead, Varek, and the ending
  const ROOTS={npc:null,done:false};
  function onLeavePortal(portal,cleared){if(portal&&cleared&&portal.lair&&typeof slayMaster==='function')slayMaster(portal); // v80 — the master of a cavern dies once; S694 — at the blow (killE), this only a fallback, and it keeps the hoard's record
    if(!portal||portal.seed!==9001)return;if(cleared){const S=story();S.rootCleared=true;showMsg('The Root is quiet. Something is standing at its mouth.','#a0a8c0');}}
  function tickRoot(){const S=story();if(S.step!=='root')return;const r=anchoredPlaces().root;if(!r)return;if(!S.rootCleared)return;if(ROOTS.npc)return;
    const c=S.choice;const def={name:'Varek',role:'',ico:'✒',authored:true,people:'oldblood',sCol:0xd0c8c4,hairCol:0x0e0c0c,bodyScale:[.92,.96,.92],bCol:0x2a2a30,x:r.x+3,z:r.z+4,greeting:["Here it is. The root of every gate. Put your hand on it and you'll feel them all — and you'll feel the other side. I've stood here a long time. When you look at me — what is between us?"],
      topics:[{label:'…',response:"You took too long to answer. That's the answer. Two hundred and fifty years. Every death written down. And I was the whole of your evening."},
              {label:'Break it. Let the world unbind.',quest:true,fn:()=>{ending('unbound');return "Then it comes down, all of it, and whatever is on the other side gets a new book to read. Your name goes in the first line. I'll be in the first gate, waiting to be found.";}},
              {label:'Seal it. Close the window.',quest:true,fn:()=>{ending('sealed');return "Then it narrows, and the reading stops, and the world is smaller and yours. My list has one line left in it, and I know whose.";}},
              {label:'Leave it open. Knowing.',quest:true,fn:()=>{ending('open');return "Stay, then. Knowing. That's more than any of us managed. Once in a long while someone will say a thing about you and go back to their bread, and you'll know what they meant. So will I.";}},
              {label:'Farewell.',bye:true}]};def.temper='weary';
    const n=spawnNPC(def,0,true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);ROOTS.npc=n;showMsg('Varek is standing at the mouth of the Root.','#a0a8c0');}
  function ending(kind){const S=story();S.ending=kind;S.step='end';const q=qFind('act3_root');if(q){qComplete(q);q.turnedIn=true;}
    if(kind==='unbound'){worldState.unbound=true;try{if(SS_JUMP==null)localStorage.setItem('og_carry',JSON.stringify({name:typeof playerName!=='undefined'?playerName:'',people:worldState.people,look:worldState.look||null,item:(typeof BAG!=='undefined'&&BAG[0])?BAG[0]:null,seed:Date.now()%100000,deaths:(worldState.varek&&worldState.varek.deaths)|0,list:true}));/* S2174 — The Last Entry: the list goes with you */}catch(e){}}
    if(kind==='open'){worldState.knowing=true;}
    if(typeof addLog==='function')addLog('📖',kind==='unbound'?'The Root broken. The world unbinds; a new book begins.':kind==='sealed'?'The Root sealed. The window narrows.':'The Root left open, knowing.');
    setTimeout(()=>endingScreen(kind),1500);}
  function endingScreen(kind){const text=kind==='unbound'?['THE LOOM RELEASED','Everything held comes loose, gently, the way a hand opens. Somewhere a new coast is being drawn, with your name in the first line of it.','A new world waits at the title screen — the same name, the same people, one thing carried through.']:kind==='sealed'?['THE WINDOW NARROWED','The reading stops. The stones go cold for good. The world is smaller, and safe, and yours.','Varek\u2019s list has its last line.']:['LEFT OPEN, KNOWING','The sigils warm again. Magic deepens. The world lives watched, and lives anyway.','Once in a long while, someone will say one of the three descriptions to you, and go back to their bread.'];
    try{const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;background:rgba(6,4,2,.96);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#e8dcc0;font-family:Georgia,serif;text-align:center;padding:40px';ov.innerHTML=`<div style="font-size:34px;letter-spacing:.25em;margin-bottom:18px">${text[0]}</div><div style="max-width:640px;font-size:17px;line-height:1.6;color:#c8b890">${text[1]}</div><div style="max-width:640px;font-size:14px;line-height:1.6;color:#8a7a60;margin-top:16px">${text[2]}</div><button style="margin-top:34px;padding:10px 22px;background:#3a2a16;color:#f0e2c0;border:1px solid #8a6a3a;border-radius:4px;cursor:pointer;font:15px Georgia,serif">Go on</button>`;ov.querySelector('button').onclick=()=>ov.remove();document.body.appendChild(ov);}catch(e){}}
  function tickStory(){if(activeZoneId!=='world')return;const S=story();if(S.act<2&&storyBegun())beginActII();tickTut();try{tickRival();tickFactionKinds();tickSieges();}catch(e){console.warn('story tick',e);}if(S.act<2){tickCorwin();return;}tickCorwin();tickOswy();tickAshfeld();tickRoot();}

  // ═══ BUILD / ENTER / TICK ════════════════════════════════════════════
  function build(){
    if(sc)return sc;
    sc=new THREE.Scene();
    sc.background=new THREE.Color(BIOME_PROFILES.plains.bgCol);
    sc.fog=new THREE.FogExp2(BIOME_PROFILES.plains.fogCol,.004);
    terrainTex=makeTerrainTex();terrainTex.repeat.set(CHUNK/4,CHUNK/4);
    terrainMat=LAND.on?landTerrainMat():new THREE.MeshLambertMaterial({map:terrainTex,vertexColors:true}); // S1180 (F3): the new look shades its land in the fragment shader
    buildProtos();
    buildLights();buildSky();buildWater();
    if(LAND.on){skyDome.visible=false;sc.add(landSky());landPost(sc);} // S1180 (F3): the gradient dome and the post
    ZONES.world={scene:sc,sol:STATIC_SOL,solidFn:solidAt,npcs,enemies:[],gates:[],size:SIZE*GRID,portals,herbs:[],houses:[],getY:groundY,platforms:[],_cfg:{id:'world',size:SIZE*GRID,seed:SEED}};
    // the home cell now (everything the spawn needs); neighbours stream in via jobs
    loadCell(HOME_I,HOME_J);
    restoreShip();
    ZONES.world.beds=beds;
    if(!worldState.wdisc)worldState.wdisc={};
    if(!worldState.wcleared)worldState.wcleared={};
    sc.userData.dayNight={isLocked:true};
    return sc;
  }
  function bindZone(){
    scene=sc;ZE=ZONES.world.enemies;ZB=[];PORTALS=portals;
  }
  function enter(sx,sz,y,label){
    const go=()=>{
      _clearInteractPrompt();
      blocking=false;staggered=[];
      lid='overworld';currentHouse=null;activeZoneId='world';
      build();bindZone();
      // Null coords = the default spawn, which build() derives from the road.
      if(sx==null){sx=spawn.x;sz=spawn.z;y=spawn.yaw;}
      px=sx;pz=sz;yaw=y||0;pitch=0;velY=0;onGround=true;
      tickCells(0,true);stream(px,pz,true); // the destination cell (and its statics) load synchronously behind the fade
      tickSettlements(0,true);
      freeSpot();
      jumpY=worldH(px,pz);
      atmosphere(10);
      if(typeof prewarmFoes==='function')prewarmFoes(sc,CAM); /* S688 — every foe's shaders, once, behind the fade */
      showZoneName(label||'🌍 The open country');
      if(typeof qualityProbe==='function')qualityProbe(); /* S1352 — the first-run probe, once in this browser */
      const fb=document.getElementById('fbtn');if(fb)fb.style.display='block';
      if(typeof saveGame==='function')saveGame();
    };
    if(typeof doFade==='function')doFade(go);else go();
  }
  // ═══ S1707 — the peaceful animals in the open country (Michael's A on #984) ═══
  // Each loaded chunk within 150 m of you rolls, once, by its id, one group or none: deer (2 to 4) in woods and fields, a hare or a fox in
  // grass and heath, a badger at night, an otter by a river; never on a town's or a farm's pad nor on a road. Its animals are keyed
  // `cx,cz:i`, so the chunk rolls the same group each time it loads. Not saved: one taken today stays gone only until the page reloads.
  // A chunk past 200 m (or unloaded) takes its living animals away. S1711: crows (2 to 4) on fields and shore, ravens (1 or 2) on moor and
  // tundra, on the bodies builder's bird (S1710); startled, they take off (wildFlyStep)
  const WILD_R=150,WILD_DROP=200,WILD_P=.25,WILD_CH=new Set(),WILD_TAKEN=new Map();let _wildT=0;
  const WILD_TABLE={
    forest:[{name:'Deer',w:4,n:[2,4]},{name:'Red Fox',w:1,n:[1,1]},{name:'Badger',w:2,n:[1,1],night:true}],
    autumn:[{name:'Deer',w:4,n:[2,4]},{name:'Red Fox',w:2,n:[1,1]},{name:'Brown Hare',w:1,n:[1,1]},{name:'Badger',w:2,n:[1,1],night:true},{name:'Crow',w:1,n:[2,4]}],
    plains:[{name:'Deer',w:3,n:[2,4]},{name:'Brown Hare',w:3,n:[1,1]},{name:'Red Fox',w:2,n:[1,1]},{name:'Badger',w:2,n:[1,1],night:true},{name:'Crow',w:2,n:[2,4]}],
    moor:  [{name:'Brown Hare',w:3,n:[1,1]},{name:'Red Fox',w:2,n:[1,1]},{name:'Badger',w:1,n:[1,1],night:true},{name:'Raven',w:2,n:[1,2]}],
    coast: [{name:'Brown Hare',w:2,n:[1,1]},{name:'Red Fox',w:1,n:[1,1]},{name:'Crow',w:1,n:[1,3]}],
    tundra:[{name:'Raven',w:1,n:[1,2]}],
  };
  // S1769 — each island's own (L3; WILD_ISLE_KINDS in 42-zone-enemies.js) join its biomes' tables beside the common set, from the
  // catalogue's habitats (OG-009, OG-031, OG-030) and its rarity: common 3, unmarked 2, uncommon 1, rare .5. A chunk still rolls one group
  // one time in four (WILD_P), so the country holds as many animals as before, more of them its own. The island is the chunk's middle's
  // (nationAt), as its biome is; the Gatelands' biomes are forest, plains, autumn, fen, moor and coast, the Mark's forest, tundra, moor,
  // plains and coast, Aurenne's plains, dunes, swamp, wasteland, wastes and coast
  // S3048 — the tawny owl (OG-142's "an owl at night", Michael's note; the kit's owl, bodies Sessions 3032, 3042 and 3047) in the Gatelands'
  // two woods, by night only, alone, uncommon (1) by S1769's weights: the Badger's place in the common set, among the island's own
  // S3078 — the spirit stag (OG-142's "a glowing spirit stag" as a rare sight, Michael's C on #2430: a stag of light) in the same two woods,
  // by night only, alone, rare (.5) by S1769's weights, as the Crownstag whose body it wears
  // S3111 — the greylag goose (OG-142's geese; Michael's A on #2526: "a gaggle of 3–5 in fens and plains by day"; the kit's goose, bodies
  // Session 3091) in the Gatelands' fen and plains rows, by day only (day: not rolled while isNight), three to five together, common (3) by
  // S1769's weights. A gaggle pecks close (BIRD's spread) and rises together when one is startled; no skein, no scene, no meat (as the other birds)
  const WILD_ISLE={
    gatelands:{
      forest:[{name:'Elderstag',w:3,n:[1,3]},{name:'Hollowcat',w:1,n:[1,1]},{name:'Capercaillie',w:1,n:[1,1]},{name:'Crag Hawk',w:1,n:[1,1]},{name:'Lantern Beetle',w:.5,n:[2,4],night:true},{name:'Gatefen Boar',w:2,n:[1,2]},{name:'Crownstag',w:.5,n:[1,1]},{name:'Lanternfox',w:.5,n:[1,1]},{name:'Mossback',w:1,n:[1,1]},{name:'Tawny Owl',w:1,n:[1,1],night:true},{name:'Spirit Stag',w:.5,n:[1,1],night:true}], /* S1911 — the last four of OG-040 by the catalogue's habitats and rarity, S1769's weights: the Mossback (woodlands, uncommon) in both woods; the Shatterhorn (alpine peaks, rare) on the Mark's high tundra; the Mineprowler (deserts, uncommon; hostile, it answers back) and the Sailshell (deserts and dry valleys, unmarked) in Aurenne's dunes and wastes, the Sailshell in its scrub too */ /* S1870 — OG-040's strange beasts by its habitats and rarity, S1769's weights: the Crownstag and the Lanternfox rare in the woods, the Thornrunner unmarked on the hills and farmland, the Frostmane in the Mark's snow forests in small herds, the Stonejaw on its tundra */ /* S1796 — the three that answer back (#1050 A), unmarked: 2 */
      autumn:[{name:'Elderstag',w:3,n:[1,3]},{name:'Hollowcat',w:1,n:[1,1]},{name:'Capercaillie',w:1,n:[1,1]},{name:'Lantern Beetle',w:.5,n:[2,4],night:true},{name:'Gatefen Boar',w:2,n:[1,2]},{name:'Crownstag',w:.5,n:[1,1]},{name:'Lanternfox',w:.5,n:[1,1]},{name:'Mossback',w:1,n:[1,1]},{name:'Tawny Owl',w:1,n:[1,1],night:true},{name:'Spirit Stag',w:.5,n:[1,1],night:true}],
      plains:[{name:'Redspine Fox',w:3,n:[1,1]},{name:'Greenward Stoat',w:2,n:[1,1]},{name:'Stonecrawler',w:1,n:[1,1]},{name:'Thornrunner',w:2,n:[1,1]},{name:'Greylag Goose',w:3,n:[3,5],day:true}],
      fen:   [{name:'Great Heron',w:3,n:[1,1]},{name:'Marsh Frog',w:2,n:[1,3]},{name:'Mire Snake',w:1,n:[1,1]},{name:'Gatefen Boar',w:2,n:[1,2]},{name:'Bellthroat',w:2,n:[1,1]},{name:'Greylag Goose',w:3,n:[3,5],day:true}], /* S1895 — the Bellthroat (rivers and wetlands, unmarked) */
      moor:  [{name:'Crag Hawk',w:2,n:[1,1]},{name:'Stonecrawler',w:1,n:[1,1]},{name:'Greenward Stoat',w:1,n:[1,1]},{name:'Thornrunner',w:2,n:[1,1]}],
      coast: [{name:'Great Heron',w:1,n:[1,1]}]},
    mark:{
      forest:[{name:'Ironpine Elk',w:3,n:[2,4]},{name:'Snowleap Hare',w:3,n:[1,1]},{name:'Frostmane',w:2,n:[2,4]}],
      plains:[{name:'Ironpine Elk',w:2,n:[2,4]}],
      tundra:[{name:'Snowleap Hare',w:3,n:[1,1]},{name:'Skyraven',w:3,n:[1,2]},{name:'Glacial Marmot',w:3,n:[1,3]},{name:'Tundra Grouse',w:2,n:[1,3]},{name:'Icehorn',w:1,n:[1,3]},{name:'Stormshrike',w:1,n:[1,1]},{name:'Stormlynx',w:1,n:[1,1]},{name:'Craghorn Ram',w:1,n:[1,3]},{name:'Frostspine Lizard',w:.5,n:[1,1]},{name:'Stonejaw',w:2,n:[1,1]},{name:'Glasswing',w:.5,n:[1,1]},{name:'Stormplume',w:.5,n:[1,1]},{name:'Shatterhorn',w:.5,n:[1,1]}], /* S1895 — the Glasswing (cliffs and ridges, rare) and the Stormplume (open slopes, rare) on the high ground, here and the moor */
      moor:  [{name:'Skyraven',w:2,n:[1,2]},{name:'Glacial Marmot',w:2,n:[1,3]},{name:'Tundra Grouse',w:2,n:[1,3]},{name:'Craghorn Ram',w:1,n:[1,3]},{name:'Stormlynx',w:1,n:[1,1]},{name:'Frostspine Lizard',w:.5,n:[1,1]},{name:'Glasswing',w:.5,n:[1,1]},{name:'Stormplume',w:.5,n:[1,1]}],
      coast: [{name:'Skyraven',w:1,n:[1,2]},{name:'Icecrab',w:2,n:[1,2]}]},
    aurenne:{
      plains:[{name:'Mirage Fox',w:1,n:[1,1]},{name:'Terrace Ram',w:1,n:[1,3]},{name:'Sunspire Lynx',w:.5,n:[1,1]},{name:'Sunfan',w:.5,n:[1,1]}], /* S1895 — the Sunfan (plains and oases, rare) here and in the dunes */
      dunes: [{name:'Duneskimmer',w:3,n:[2,4]},{name:'Oasis Hare',w:2,n:[1,1]},{name:'Mirage Fox',w:2,n:[1,1]},{name:'Sunfan',w:.5,n:[1,1]},{name:'Mineprowler',w:1,n:[1,1]},{name:'Sailshell',w:2,n:[1,1]}],
      swamp: [{name:'Scarlet Ibis',w:3,n:[2,4]},{name:'Cypress Stalker',w:.5,n:[1,1]},{name:'Glasswing Moth',w:1,n:[1,3],night:true}],
      wasteland:[{name:'Sunbeak Vulture',w:3,n:[1,2]},{name:'Terrace Ram',w:2,n:[1,3]},{name:'Sunspire Lynx',w:.5,n:[1,1]},{name:'Spined Gekko',w:.5,n:[1,1],night:true},{name:'Redcrest',w:.5,n:[2,4]},{name:'Sailshell',w:2,n:[1,1]}], /* S1895 — the Redcrest (scrub and cliffs, rare; hunts in packs, two to four) */
      wastes:[{name:'Sunbeak Vulture',w:3,n:[1,2]},{name:'Duneskimmer',w:2,n:[2,4]},{name:'Oasis Hare',w:2,n:[1,1]},{name:'Mirage Fox',w:2,n:[1,1]},{name:'Glasswing Moth',w:1,n:[1,3],night:true},{name:'Spined Gekko',w:.5,n:[1,1],night:true},{name:'Mineprowler',w:1,n:[1,1]},{name:'Sailshell',w:2,n:[1,1]}],
      coast: [{name:'Cliffswift',w:3,n:[3,6]},{name:'Amber Shellcrab',w:3,n:[1,2]},{name:'Scarlet Ibis',w:2,n:[2,4]},{name:'Saltspine Monitor',w:2,n:[1,1]}]}};
  // S2005 — animals by the hour and the rain (OG-142; Michael's A on #1293). When a chunk rolls its group: at dawn (5 to 8 h) the grazers
  // weigh twice and come one to a group more; at dusk (18 to 21 h) the hunters weigh twice; at night (isNight, outside those hours) the
  // grazers weigh half, and the night kinds come as before. In rain, a storm or snowfall one chunk in eight holds a group, not one in four.
  // Fog changes nothing. The roll is still the chunk's own stream; only the weights and the chance read the hour and the sky.
  const WILD_GRAZE=new Set(['Deer','Elderstag','Ironpine Elk','Icehorn','Terrace Ram']);
  const WILD_HUNT=new Set(['Red Fox','Redspine Fox','Mirage Fox','Lanternfox','Stormlynx','Sunspire Lynx','Hollowcat','Crag Hawk','Stormshrike']);
  const WILD_HOUR={dawn:[5,8],dusk:[18,21],graze:2,hunt:2,nightGraze:.5,dawnMore:1,wetP:.125};
  function wildPart(){const h=typeof gameHour==='function'?gameHour():12;
    if(h>=WILD_HOUR.dawn[0]&&h<WILD_HOUR.dawn[1])return 'dawn';if(h>=WILD_HOUR.dusk[0]&&h<WILD_HOUR.dusk[1])return 'dusk';return isNight()?'night':'day';}
  function wildRainy(){return WX.type==='rain'||WX.type==='storm'||WX.type==='snow';}
  function wildWeight(g,part){if(part==='dawn'&&WILD_GRAZE.has(g.name))return g.w*WILD_HOUR.graze;if(part==='dusk'&&WILD_HUNT.has(g.name))return g.w*WILD_HOUR.hunt;
    if(part==='night'&&WILD_GRAZE.has(g.name))return g.w*WILD_HOUR.nightGraze;return g.w;}
  function wildTaken(e){if(!e||!e._wildKey)return;WILD_TAKEN.set(e._wildKey,lootDay());
    for(const o of ZONES.world.enemies)if(o!==e&&o.wild&&!o.dead&&Math.hypot(o.x-e.x,o.z-e.z)<WILD_HERD){wildFlee(o,targetOf(o));break;}} /* the rest of the group bolts (wildFlee takes the herd) */
  function wildRiverNear(x,z,r){const bk=RVG.get(sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG)));if(!bk)return false;const o=[0,0];
    for(const b of bk){if(!b.rv)continue;riverSample(b.rv,b.i0,b.i1,x,z,o);if(o[0]-o[1]<r)return true;}return false;}
  function wildPadNear(x,z,m){const [ci,cj]=cellOf(x,z);
    for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);if(!c)continue;
      if(c.sites)for(const t of c.sites)if(t.pad>0&&Math.hypot(x-t.x,z-t.z)<t.pad+m)return true;
      for(const F of loneFarms(c))if(Math.hypot(x-F.cx,z-F.cz)<FARM_R+m)return true;}
    return false;}
  function wildGround(x,z){if(worldH(x,z)<.5||slopeNormalY(x,z)<.7||solidAt(x,z))return false;const st=stampAt(x,z);if(st&&st.kind==='site')return false;
    const ri=roadInfo(x,z);return !(ri&&ri.d<8);}
  // S1759 — the trout (#1014 A): a chunk on a river reach or a lake rolls one to three, by its id (`cx,cz:t<i>`), a metre under the surface
  // where the water is deep enough to hide them (wildWet), the rest within 6 m of the first, each on the channel or the lake. Not in the Gatelands' waters under Uisce's toll
  function wildLakeNear(x,z){const bk=RVG.get(sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG)));if(!bk)return false;
    for(const b of bk)if(b.lk&&Math.hypot(x-b.lk.x,z-b.lk.z)<b.lk.r)return true;return false;}
  function wildTroutChunk(ch,key){const r=seededRng('trout',key);let ax=0,az=0,ok=false;
    for(let k=0;k<16&&!ok;k++){ax=ch.cx*CHUNK+4+r()*(CHUNK-8);az=ch.cz*CHUNK+4+r()*(CHUNK-8);ok=wildWet(ax,az)&&(wildRiverNear(ax,az,0)||wildLakeNear(ax,az));}
    if(!ok)return;if(typeof gateToll==='function'&&gateToll('uisce')&&(()=>{try{const [i,j]=cellOf(ax,az);return nationKeyOf(i,j)==='gatelands';}catch(err){return false;}})())return;
    const count=1+Math.floor(r()*3);
    /* S1797 — the river fish (#1050 A): in the Gatelands, each fish over a bed more than 3 m down is a River Pike one time in two; in the
       Mark's rivers (not its lakes), each is a Riverjaw Salmon one time in two; rolled by the fish's own id. The rest are trout */
    let isle=null;try{const [ci,cj]=cellOf(ax,az);isle=nationKeyOf(ci,cj);}catch(err){}
    const fishKind=(id,x,z)=>{const half=seededRng('fishkind',id)()<.5;
      if(isle==='gatelands'&&SEA_Y-worldH(x,z)>3&&half)return 'River Pike';if(isle==='mark'&&wildRiverNear(x,z,0)&&half)return 'Riverjaw Salmon';return 'Trout';};
    for(let i=0;i<count;i++){const id=key+':t'+i;if(WILD_TAKEN.get(id)===lootDay())continue;
      const pr=seededRng('wildspot',id);let ex=ax,ez=az,good=i===0;
      for(let k=0;k<8&&!good;k++){ex=ax+(pr()-.5)*12;ez=az+(pr()-.5)*12;good=wildWet(ex,ez)&&(wildRiverNear(ex,ez,0)||wildLakeNear(ex,ez));}
      if(!good)continue;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,fishKind(id,ex,ez),null,{tier:1,key:id}),'wild:'+id);
      e._wildKey=id;e._chunk=key;e.homeX=ex;e.homeZ=ez;e.combatYaw=pr()*Math.PI*2;e.mesh.position.y=SEA_Y-WILD_SWIM.under;
      ZONES.world.enemies.push(e);ch.wild.push(e);}}
  // S2622 — the sea's creatures (Michael's A on #1954, on #984 A's and #1014 A's rules): a chunk of the sea within 150 m rolls, once, by its
  // id, one group or none (one in four, WILD_P), by the depth of the water at its spot: the shallows under 5 m (the Starweed Ray, the sea
  // turtle, the tidecrab on the bed, the Lantern Jelly by night), open water 5 m and deeper (the Coastal Tuna in schools, the Drifter Squid,
  // the Skyskimmer), and the deepest water, a chunk of a cell that is all sea (the Abyssal Angler and the Blackcurrent Eel on the bed, the
  // Sailfin Ray, the great ray of the deep channels). Each is keyed `cx,cz:s<i>` and holds at its kind's depth (SEA_KINDS, seaHoldY, 42-zone-enemies.js). Rolled by a chunk whose middle is under water deep enough to swim; one
  // whose middle is less than 3 m down rolls the land's group as well, on its own stream.
  // Not in the Gatelands' waters under Uisce's toll, as the trout. Not saved: one taken stays gone for the day, as the land's
  const SEA_SHALLOW=5,SEA_TABLE={
    shallows:[{name:'Starweed Ray',w:3,n:[1,2]},{name:'Sea Turtle',w:1,n:[1,1]},{name:'Tidecrab',w:3,n:[1,3]},{name:'Lantern Jelly',w:2,n:[2,5],night:true}],
    open:[{name:'Coastal Tuna',w:3,n:[3,6]},{name:'Drifter Squid',w:2,n:[1,2]},{name:'Skyskimmer',w:2,n:[3,6]}],
    deep:[{name:'Abyssal Angler',w:2,n:[1,1]},{name:'Blackcurrent Eel',w:2,n:[1,1]},{name:'Sailfin Ray',w:1,n:[1,1]}],
    reef:[{name:'Reef Moray',w:3,n:[1,1]},{name:'Stonefish',w:2,n:[1,2]},{name:'Giant Octopus',w:1,n:[1,1]}]}; /* S2623 — the reef rock's three (SEA_ANSWER) */
  // S2623 — the reef rock: the world has no bed of its own kind yet (#1925's reefs will be), and the sea floor is flat but for the shelf off the
  // coast (79 of 100 points under 0.1 m of relief over 3 m). So rock is that shelf where it is rough: a bed above the open floor's 8 m whose
  // height changes by more than SEA_ROCK over 3 m, about one point in five of the shallows and open water, none of the cells all sea
  const SEA_ROCK=.3;
  function seaRock(x,z,d){if(!(d<7.5))return false;const h=-d;let v=0;for(const [a,c] of [[3,0],[-3,0],[0,3],[0,-3]])v=Math.max(v,Math.abs(worldH(x+a,z+c)-h));return v>SEA_ROCK;}
  function seaHabitat(x,z){const d=SEA_Y-worldH(x,z);if(!(d>WILD_SWIM.wet))return null;
    let sea=false;try{const [i,j]=cellOf(x,z),c=getCell(i,j);sea=!!(c&&c.type==='sea');}catch(err){}if(sea)return 'deep';
    if(seaRock(x,z,d))return 'reef';return d<SEA_SHALLOW?'shallows':'open';}
  function wildSeaChunk(ch,key){const r=seededRng('sea',key);if(r()>WILD_P)return 0;
    let ax=0,az=0,hab=null;for(let k=0;k<12&&!hab;k++){ax=ch.cx*CHUNK+6+r()*(CHUNK-12);az=ch.cz*CHUNK+6+r()*(CHUNK-12);hab=seaHabitat(ax,az);}
    if(!hab)return 0;if(wildRiverNear(ax,az,0)||wildLakeNear(ax,az))return 0; /* a river's mouth or a lake is the trout's */
    if(typeof gateToll==='function'&&gateToll('uisce')&&(()=>{try{const [i,j]=cellOf(ax,az);return nationKeyOf(i,j)==='gatelands';}catch(err){return false;}})())return 0;
    const night=isNight(),table=SEA_TABLE[hab].filter(g=>(!g.night||night)&&ZONE_FOE_DEF[g.name]);if(!table.length)return 0;
    let tw=0;for(const g of table)tw+=g.w;let pk=r()*tw,grp=table[0];for(const g of table){pk-=g.w;if(pk<=0){grp=g;break;}}
    const count=grp.n[0]+Math.floor(r()*(grp.n[1]-grp.n[0]+1));let n=0;
    for(let i=0;i<count;i++){const id=key+':s'+i;if(WILD_TAKEN.get(id)===lootDay())continue;
      const pr=seededRng('wildspot',id);let ex=ax,ez=az,good=i===0;
      for(let k=0;k<8&&!good;k++){ex=ax+(pr()-.5)*10;ez=az+(pr()-.5)*10;good=seaHabitat(ex,ez)===hab;}
      if(!good)continue;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,grp.name,null,{tier:1,key:id}),'wild:'+id);
      e._wildKey=id;e._chunk=key;e.homeX=ex;e.homeZ=ez;e.combatYaw=pr()*Math.PI*2;e.mesh.position.y=seaHoldY(e,ex,ez);
      ZONES.world.enemies.push(e);ch.wild.push(e);n++;}
    return n;}
  // S2624 — the grey seals hauled out (#1954 A: "seals hauled out on coast rock or sand"): a chunk with a shore rolls, on its own stream
  // (`seal`, keyed by the chunk), one in four (WILD_P), two to five seals on the shore within 30 m of the sea: ground 0.2 to 1.6 m over the
  // water, not steep, off a pad, a site's stamp and a road; the sea beside them deep enough to swim, and not a lake's or a river's. Each is
  // keyed `cx,cz:g<i>` and lies ashore (e.ashore) until it is startled (sealShoreStep, 42-zone-enemies.js)
  function sealShore(x,z){const h=worldH(x,z);if(!(h>=SEAL.shore[0]&&h<=SEAL.shore[1])||slopeNormalY(x,z)<.75)return false;const st=stampAt(x,z);if(st&&st.kind==='site')return false;
    const ri=roadInfo(x,z);return !(ri&&ri.d<8);}
  function sealSea(x,z){for(const r of SEAL.reach)for(let a=0;a<8;a++){const wx=x+Math.sin(a*Math.PI/4)*r,wz=z+Math.cos(a*Math.PI/4)*r;
      if(wildWet(wx,wz)&&!wildRiverNear(wx,wz,0)&&!wildLakeNear(wx,wz))return {x:wx,z:wz};}return null;}
  function wildSealChunk(ch,key){const r=seededRng('seal',key);if(r()>WILD_P)return 0;
    let ax=0,az=0,sea=null;for(let k=0;k<16&&!sea;k++){ax=ch.cx*CHUNK+4+r()*(CHUNK-8);az=ch.cz*CHUNK+4+r()*(CHUNK-8);if(sealShore(ax,az))sea=sealSea(ax,az);}
    if(!sea||wildPadNear(ax,az,20))return 0;
    const count=SEAL.n[0]+Math.floor(r()*(SEAL.n[1]-SEAL.n[0]+1));let n=0;
    for(let i=0;i<count;i++){const id=key+':g'+i;if(WILD_TAKEN.get(id)===lootDay())continue;
      const pr=seededRng('wildspot',id);let ex=ax,ez=az,w=sea;
      for(let k=0;k<8&&i>0;k++){const x=ax+(pr()-.5)*2*SEAL.spread,z=az+(pr()-.5)*2*SEAL.spread;if(!sealShore(x,z))continue;const s2=sealSea(x,z);if(!s2)continue;ex=x;ez=z;w=s2;break;}
      if(i>0&&ex===ax&&ez===az)continue;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,'Grey Seal',null,{tier:1,key:id}),'wild:'+id);
      e.seal=true;e.ashore=true;e._sea=w;e._wildKey=id;e._chunk=key;e.homeX=ex;e.homeZ=ez;e.combatYaw=Math.atan2(w.x-ex,w.z-ez)+Math.PI+(pr()-.5)*1.2;e.mesh.position.y=worldH(ex,ez);
      ZONES.world.enemies.push(e);ch.wild.push(e);n++;}
    return n;}
  // S1784 — the watcher (backlog L5, OG-096; Michael's B on #1005, "one impossible element each, nothing lit"): the concept artist's grey
  // wolf on a rise off a Gatelands road, turned to the passer-by, three sheep grazing round it. One Gatelands cell in three keeps one, by its
  // own stream (`watcher:<cell>`), as the Weaver door and the carving are kept: 22 to 30 m off the line of one of the cell's roads (the
  // prototype's 26), on ground at least a metre over the road beside it, in pasture (the door's test of the scatter's odds of a tree,
  // WATCH_WOOD), clear of pads, farms, doors, lakes, other roads and the cell's other wonders. Its one wrong thing is B's: it casts no
  // shadow while its sheep do. It never hunts and never runs: it turns to keep you in front of it (watchTick, 42-zone-enemies.js). It is a
  // peaceful animal for the rest (#984 A): one blow takes it. Its id is `watch:<cell>`, its sheep's `watch:<cell>:s<i>`
  const WATCH_WOOD=.2,WATCH_OFF=[22,30],WATCH_SHEEP=[4.6,7.5];
  function watcherAt(c){
    if(!c||c._watcher!==undefined)return c?c._watcher:null;c._watcher=null;
    if(c.type==='sea'||c.home||!c.sites||!c.roadDefs)return null;
    if(nationOf(c.i,c.j).people!=='gatelander')return null;
    const k=cellKey(c.i,c.j),r=seededRng('watcher',k);if(r()>=1/3)return null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const roads=c.roadDefs.filter(d=>d.via!=='quay'&&d.via!=='spur'&&byId[d.a]&&byId[d.b]).map(d=>({d,pts:roadCurve(d,byId[d.a],byId[d.b])}));if(!roads.length)return null;
    const others=[];try{for(const f of [limeCave,seaCove,weaverDoorAt,roadCarvingAt]){const o=f(c);if(o)others.push(o);}}catch(e){}
    const farms=[];try{loneFarms(c).forEach(F=>farms.push(F));c.sites.forEach(t=>{const F=villageFarm(t,c);if(F)farms.push(F);});}catch(e){}
    const near=(pts,x,z)=>{let b=1e9;for(let i=0;i<pts.length-1;i++){const a=pts[i],q=pts[i+1],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(a.x+dx*t-x,a.z+dz*t-z));}return b;};
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<80&&!c._watcher;t++){const R=roads[Math.floor(r()*roads.length)],P=R.pts;if(P.length<2)continue;
        const i=Math.min(P.length-2,Math.floor(P.length*(.15+r()*.7))),a=P[i],b=P[i+1],L=Math.hypot(b.x-a.x,b.z-a.z)||1,
        nx=-(b.z-a.z)/L,nz=(b.x-a.x)/L,sd=r()<.5?-1:1,u=r(),off=WATCH_OFF[0]+r()*(WATCH_OFF[1]-WATCH_OFF[0]),rx=a.x+(b.x-a.x)*u,rz=a.z+(b.z-a.z)*u,x=rx+nx*sd*off,z=rz+nz*sd*off;
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+40)||(c.doors||[]).some(e=>Math.hypot(e.x-x,e.z-z)<40)||farms.some(F=>Math.hypot(F.cx-x,F.cz-z)<FARM_R+30))continue;
        if(others.some(C=>Math.hypot(C.x-x,C.z-z)<60)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+15)||roads.some(o=>near(o.pts,x,z)<WATCH_OFF[0]-1))continue;
        const h=rawH(x,z);if(h<2||h<rawH(rx,rz)+1||Math.hypot(rawH(x+2,z)-rawH(x-2,z),rawH(x,z+2)-rawH(x,z-2))/4>.25)continue; /* a rise over the road, not a crag */
        let wood=0;for(let q=0;q<13;q++){const ang=q*2.4,d=q?6+q*1.6:0,qx=x+Math.cos(ang)*d,qz=z+Math.sin(ang)*d;wood+=regionScalar(qx,qz,'density')*(.5+fbm(qx,qz,60,SEED+21,2)*1.3);}if(wood/13>WATCH_WOOD)continue;
        c._watcher={id:'watch:'+k,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(rx-x,rz-z).toFixed(4),cell:k};}});
    return c._watcher;}
  function wildWatcherChunk(ch,key){const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK,seen=new Set();let W=null;
    for(const [qx,qz] of [[x0,z0],[x0+CHUNK-.01,z0],[x0,z0+CHUNK-.01],[x0+CHUNK-.01,z0+CHUNK-.01]]){const [i,j]=cellOf(qx,qz),ck=i+','+j;if(seen.has(ck))continue;seen.add(ck);
      const D=watcherAt(getCell(i,j));if(D&&D.x>=x0&&D.x<x0+CHUNK&&D.z>=z0&&D.z<z0+CHUNK)W=D;}
    if(!W)return false;
    if(WILD_TAKEN.get(W.id)!==lootDay()&&wildGround(W.x,W.z)){
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,W.x,W.z,'Wolf',null,{tier:1,key:W.id,island:'gatelands'}),W.id);watchMake(e);
      e._wildKey=W.id;e._chunk=key;e.homeX=W.x;e.homeZ=W.z;e.combatYaw=W.ry;
      ZONES.world.enemies.push(e);ch.wild.push(e);}
    const pr=seededRng('watchsheep',W.id);
    for(let i=0;i<3;i++){const id=W.id+':s'+i,a=W.ry+Math.PI*(.35+.65*i)+(pr()-.5)*.5,d=WATCH_SHEEP[0]+pr()*(WATCH_SHEEP[1]-WATCH_SHEEP[0]),sx=W.x+Math.sin(a)*d,sz=W.z+Math.cos(a)*d,yaw=pr()*Math.PI*2;
      if(WILD_TAKEN.get(id)===lootDay()||!wildGround(sx,sz))continue;
      const s=keyFoe(buildZoneEnemy(sc,STATIC_SOL,sx,sz,'Sheep',null,{tier:1,key:id,island:'gatelands'}),'wild:'+id);
      s._wildKey=id;s._chunk=key;s.homeX=sx;s.homeZ=sz;s.combatYaw=yaw;ZONES.world.enemies.push(s);ch.wild.push(s);}
    return true;}
  // S1973 — the farms' stock (backlog L3's livestock, OG-023 and OG-035: "on farms and in fields"; the bodies builder's cow, sheep, goat and
  // hen, Sessions 1719 and 1720). The chunk that holds a farm's middle (a village's, villageFarm, or one alone, loneFarms; the Gatelands on
  // the new look) lays its stock once it loads, beside whatever wild group it rolls: by day two to four hens in the cobbled yard, and one
  // group in the field behind the house (FARM_FIELD, the farm's own frame: the road along +z, the yard behind it to z -18.7): two or three
  // cows, three to five sheep or two or three goats, weighted 2, 2, 1. A burned or abandoned village keeps none. Each is keyed by its farm
  // (`farm:<id>:h<i>`, `farm:<id>:f<i>`) and placed from a stream of that key, so a farm keeps the same stock each time it loads; taken,
  // one stays gone for the day, as a wild one does
  const FARM_STOCK=[{name:'Cow',w:2,n:[2,3]},{name:'Sheep',w:2,n:[3,5]},{name:'Goat',w:1,n:[2,3]}],FARM_HENS=[2,4],FARM_FIELD={u:[-14,14],v:[-48,-34],side:36,spread:7};
  function farmsOfChunk(ch){const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK,seen=new Set(),out=[];
    for(const [qx,qz] of [[x0,z0],[x0+CHUNK-.01,z0],[x0,z0+CHUNK-.01],[x0+CHUNK-.01,z0+CHUNK-.01]]){const [i,j]=cellOf(qx,qz),ck=i+','+j;if(seen.has(ck))continue;seen.add(ck);
      const c=getCell(i,j);if(!c||c.type==='sea')continue;const fs=[];
      try{for(const t of c.sites||[]){const F=villageFarm(t,c);if(!F)continue;const T=(worldState.towns||{})[t.id];if(T&&T.flags&&(T.flags.burned!=null||T.flags.abandoned!=null))continue;fs.push(F);}
        fs.push(...loneFarms(c));}catch(e){continue;}
      for(const F of fs)if(F.cx>=x0&&F.cx<x0+CHUNK&&F.cz>=z0&&F.cz<z0+CHUNK)out.push(F);}
    return out;}
  /* where stock may stand, from the cells and the kit alone, never from the solids loaded so far (solidAt), so a farm's stock stands in the
     same spots whatever has loaded (S533): dry, not steep, off a town's stamp and a road's bed, and off the farmstead's own footprints
     (FARM_FOOT, the kit's 'yard' farmstead's, read once; 0.4 m clear) */
  let FARM_FOOT=null;
  function farmFoot(){if(FARM_FOOT)return FARM_FOOT;const G=PKIT.gl.farmstead({kind:'yard',r:PKIT.stream('farmfoot')});FARM_FOOT=G.userData.foot.map(p=>({x0:p.x0-.4,x1:p.x1+.4,z0:p.z0-.4,z1:p.z1+.4}));
    G.traverse(o=>{if(o.geometry)o.geometry.dispose();});return FARM_FOOT;}
  function farmGround(x,z,F){if(worldH(x,z)<.5||slopeNormalY(x,z)<.7)return false;const st=stampAt(x,z);if(st&&st.kind==='site')return false;const ri=roadInfo(x,z);if(ri&&ri.d<8)return false;
    const dx=x-F.x,dz=z-F.z,c=Math.cos(F.ry),s_=Math.sin(F.ry),u=dx*c-dz*s_,v=dx*s_+dz*c;return !farmFoot().some(p=>u>=p.x0&&u<=p.x1&&v>=p.z0&&v<=p.z1);}
  function farmStockMake(ch,key,id,name,x,z,yaw){if(WILD_TAKEN.get(id)===lootDay())return null;
    const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,name,null,{tier:1,key:id,island:'gatelands'}),'wild:'+id);
    e.tame=true;e.farmStock=true;e._wildKey=id;e._chunk=key;e.homeX=x;e.homeZ=z;e.combatYaw=yaw;ZONES.world.enemies.push(e);ch.wild.push(e);return e;}
  function wildFarmChunk(ch,key){let n=0;
    for(const F of farmsOfChunk(ch)){const r=seededRng('farmstock',F.id),c=Math.cos(F.ry),s_=Math.sin(F.ry),at=(u,v)=>[F.x+u*c+v*s_,F.z-u*s_+v*c];
      const yard=[{x0:-6,x1:6,z0:-18.2,z1:-3.1},{x0:-10.9,x1:11.9,z0:-6.7,z1:-3.1}]; /* the kit's 'yard' farmstead's two broad yards (farmstead's yard[0] and [1]) */
      const hens=FARM_HENS[0]+Math.floor(r()*(FARM_HENS[1]-FARM_HENS[0]+1));
      for(let i=0;i<hens;i++){const Y=yard[r()<.6?0:1],u=Y.x0+.8+r()*(Y.x1-Y.x0-1.6),v=Y.z0+.8+r()*(Y.z1-Y.z0-1.6),yaw=r()*Math.PI*2;
        if(isNight())continue; /* shut in for the night */
        const [x,z]=at(u,v);if(farmGround(x,z,F)&&farmStockMake(ch,key,`farm:${F.id}:h${i}`,'Hen',x,z,yaw))n++;}
      let tw=0;for(const g of FARM_STOCK)tw+=g.w;let pk=r()*tw,G=FARM_STOCK[0];for(const g of FARM_STOCK){pk-=g.w;if(pk<=0){G=g;break;}}
      const cnt=G.n[0]+Math.floor(r()*(G.n[1]-G.n[0]+1)),fu=FARM_FIELD.u[0]+r()*(FARM_FIELD.u[1]-FARM_FIELD.u[0]),fv=FARM_FIELD.v[0]+r()*(FARM_FIELD.v[1]-FARM_FIELD.v[0]);
      /* the field: behind the house, else beside the farm on either side, else farther back; the first of them on open ground off every pad */
      const free=(x,z)=>Math.hypot(x-F.cx,z-F.cz)>=FARM_R+2&&!wildPadNear(x,z,0)&&farmGround(x,z,F);
      const mid=[[fu,fv],[-FARM_FIELD.side,-8],[FARM_FIELD.side,-8],[fu,fv-18]].map(([u,v])=>at(u,v)).find(([x,z])=>free(x,z));if(!mid)continue;
      for(let i=0;i<cnt;i++){const id=`farm:${F.id}:f${i}`,pr=seededRng('farmspot',id),yaw=pr()*Math.PI*2;
        if(WILD_TAKEN.get(id)===lootDay())continue;
        for(let k=0;k<8;k++){const j=i||k,x=mid[0]+(j?(pr()-.5)*2*FARM_FIELD.spread:0),z=mid[1]+(j?(pr()-.5)*2*FARM_FIELD.spread:0);
          if(!free(x,z))continue;if(farmStockMake(ch,key,id,G.name,x,z,yaw))n++;break;}}}
    return n;}
  function wildSpawnChunk(ch){const key=chunkKey(ch.cx,ch.cz);ch.wild=[];WILD_CH.add(ch);
    const cxw=ch.cx*CHUNK+CHUNK/2,czw=ch.cz*CHUNK+CHUNK/2;wildTroutChunk(ch,key);try{wildFarmChunk(ch,key);}catch(err){console.warn('farmstock',err);}try{wildSealChunk(ch,key);}catch(err){console.warn('seals',err);}
    if(worldH(cxw,czw)<SEA_Y-WILD_SWIM.wet)try{wildSeaChunk(ch,key);}catch(err){console.warn('seawild',err);}if(worldH(cxw,czw)<-3)return;
    if(wildWatcherChunk(ch,key))return; /* S1784 — the watcher's chunk holds it and its sheep, no other group */
    const r=seededRng('wild',key);if(r()>(wildRainy()?WILD_HOUR.wetP:WILD_P))return;
    if(wildPadNear(cxw,czw,40))return;
    const biome=lairBiome({x:cxw,z:czw}),night=isNight();
    const isle=nationAt(cxw,czw),own=WILD_ISLE[isle]&&WILD_ISLE[isle][biome]; /* S1769 — the island's own beside the common set */
    let table=(WILD_TABLE[biome]||[]).concat(own||[]).filter(g=>(!g.night||night)&&(!g.day||!night)&&ZONE_FOE_DEF[g.name]); /* S3111 — day: the goose */
    const river=wildRiverNear(cxw,czw,30);if(river)table=table.concat([{name:'Otter',w:3,n:[1,1]}]);
    if(!table.length)return;
    const part=wildPart();
    let tw=0;for(const g of table)tw+=wildWeight(g,part);let pick=r()*tw,grp=table[0];for(const g of table){pick-=wildWeight(g,part);if(pick<=0){grp=g;break;}}
    const count=grp.n[0]+Math.floor(r()*(grp.n[1]-grp.n[0]+1))+(part==='dawn'&&WILD_GRAZE.has(grp.name)?WILD_HOUR.dawnMore:0);
    let ax=0,az=0,ok=false;
    for(let k=0;k<10&&!ok;k++){ax=ch.cx*CHUNK+8+r()*(CHUNK-16);az=ch.cz*CHUNK+8+r()*(CHUNK-16);ok=wildGround(ax,az)&&(grp.name!=='Otter'||wildRiverNear(ax,az,14));}
    if(!ok)return;
    const spread=BIRD[grp.name]?4:10; /* S1711 — a flock pecks close */
    for(let i=0;i<count;i++){const id=key+':'+i;if(WILD_TAKEN.get(id)===lootDay())continue;
      const pr=seededRng('wildspot',id);let ex=ax,ez=az,good=i===0;
      for(let k=0;k<8&&!good;k++){ex=ax+(pr()-.5)*spread;ez=az+(pr()-.5)*10;good=wildGround(ex,ez);}
      if(!good)continue;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,grp.name,null,{tier:1,key:id,island:isle}),'wild:'+id);
      e._wildKey=id;e._chunk=key;e.homeX=ex;e.homeZ=ez;e.combatYaw=pr()*Math.PI*2;
      ZONES.world.enemies.push(e);ch.wild.push(e);}
  }
  function wildDrop(ch){for(const e of ch.wild||[]){if(e.dead)continue;
      if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);if(e.el&&e.el.parent)e.el.parent.remove(e.el);
      const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}
    ch.wild=null;WILD_CH.delete(ch);}
  function tickWildSpawn(dt){_wildT-=dt;if(_wildT>0)return;_wildT=.5;
    for(const ch of [...WILD_CH]){const d=Math.hypot(ch.cx*CHUNK+CHUNK/2-px,ch.cz*CHUNK+CHUNK/2-pz);if(chunks.get(chunkKey(ch.cx,ch.cz))!==ch||d>WILD_DROP)wildDrop(ch);}
    for(const ch of chunks.values()){if(ch.wild)continue;if(Math.hypot(ch.cx*CHUNK+CHUNK/2-px,ch.cz*CHUNK+CHUNK/2-pz)<WILD_R)try{wildSpawnChunk(ch);}catch(err){console.warn('wild',err);}}
  }
  // S2084 — the falls are heard (the look builder's S2071 owed it): one looped noise through a lowpass, a gain and a pan, from the fall's
  // foot of the nearest falls drawn (a loaded cell's _offroad of kind 'falls'). Full within 8 m, then as 8/d, faded to nothing at 140 m;
  // the far fall a rumble (the lowpass 2,600 Hz at its foot to 600 at 140 m); a 12 m wall at full, a 7 m one at 0.83. Each tick ramps to its
  // level and holds it 0.6 s, then fades to silence by 1.6 s, which the next tick cancels: when the world stops ticking (a door, a
  // gate, the inspector) the sound dies away by itself, with no hook in the main loop.
  const FALLS_SND={src:null,g:null,f:null,p:null,D:null,d:Infinity,level:0,pan:0,findT:0,setT:0};
  const FALLS_R=140,FALLS_NEAR=8,FALLS_PEAK=.18; /* rain's loop is .055, a storm's .075: at the pool the fall drowns them, at 20 m it is a storm's */
  function fallsSource(D){const co=Math.cos(D.ry),s=Math.sin(D.ry),F=D.fall,u=F?F.x:0,v=F?F.lipZ:0;return {x:D.x+u*co+v*s,z:D.z-u*s+v*co,y:D.y+(F?F.foot:0)};}
  function fallsLevel(d,wall){if(!(d<FALLS_R))return 0;const w=.6+.4*Math.min(1,Math.max(0,(wall||12)/12));return FALLS_PEAK*w*Math.min(1,FALLS_NEAR/Math.max(d,.01))*(1-d/FALLS_R);}
  function fallsEnsure(){if(FALLS_SND.src||typeof AX==='undefined'||!AX||!sfxGain)return !!FALLS_SND.src;
    const n=AX.sampleRate*3,buf=AX.createBuffer(1,n,AX.sampleRate),d=buf.getChannelData(0);let b=0;
    for(let i=0;i<n;i++){const w=Math.random()*2-1;b=b*.985+w*.015;d[i]=w*.35+b*5;} /* white with a brown body: the hiss of the sheet over the pool's roar */
    const src=AX.createBufferSource();src.buffer=buf;src.loop=true;const f=AX.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;f.Q.value=.4;
    const g=AX.createGain();g.gain.value=0;const p=AX.createStereoPanner?AX.createStereoPanner():null;
    src.connect(f);f.connect(g);if(p){g.connect(p);p.connect(sfxGain);}else g.connect(sfxGain);src.start();Object.assign(FALLS_SND,{src,g,f,p});return true;}
  function tickFallsSound(dt){const S=FALLS_SND;S.findT-=dt;
    if(S.findT<=0){S.findT=.5;let best=null,bd=Infinity;for(const L of LOADED.values()){const D=L.cell&&L.cell._offroad;if(!D||D.kind!=='falls'||!D.group||!D.group.parent)continue;const o=fallsSource(D),d=Math.hypot(o.x-px,o.z-pz);if(d<bd){bd=d;best=D;}}S.D=best;}
    const D=S.D&&S.D.group&&S.D.group.parent?S.D:null;if(!D){S.d=Infinity;S.level=0;if(!S.src)return;}
    else{const o=fallsSource(D),dx=o.x-px,dz=o.z-pz,dy=o.y-(typeof jumpY==='number'?jumpY:o.y);S.d=Math.hypot(dx,dz,dy*.5);S.level=fallsLevel(S.d,D.wall);
      S.pan=S.d>.5?Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.hypot(dx,dz)*.6)):0;}
    if(S.level<=0&&!S.src)return;if(!fallsEnsure())return;
    S.setT-=dt;if(S.setT>0)return;S.setT=.1;
    const t=AX.currentTime,g=S.g.gain,cut=600+2000*Math.pow(Math.max(0,1-S.d/FALLS_R),2);
    try{const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t);g.linearRampToValueAtTime(S.level,t+.15);g.linearRampToValueAtTime(S.level,t+.6);g.linearRampToValueAtTime(0,t+1.6);
      S.f.frequency.setTargetAtTime(Math.min(2600,cut),t,.2);if(S.p)S.p.pan.setTargetAtTime(S.pan,t,.1);}catch(e){}}
  // S2091 — camp and rest B's third part: a night in the open broken. One group from the place's own table (the chunk encounters' ENC, by
  // region, with the climate's night kinds and the marauders; kindAllowed by the tier where you lie) comes for you from 25 m. Drawn on the
  // night's stream `r` (keyed by cell and game day), so a friend in the same world meets the same group; ids are `night:<cell>:<day>:<i>`.
  function nightFoes(r,id){if(!sc)return [];const dom=dominantRegion(px,pz),[ci,cj]=cellOf(px,pz),tier=worldTierAt(px,pz);
    let table=(ENC[dom.r.id]||ENC_BIOME[dom.r.biome]||ENC_BIOME.plains).filter(g=>!g.day).concat(NIGHT_EXTRA[climateOfCell(ci,cj)]||NIGHT_EXTRA.temperate)
      .concat([{name:'Bandit',w:2,n:[2,4]},{name:'Highwayman',w:1,n:[1,3]}]).filter(g=>ZONE_FOE_DEF[g.name]&&kindAllowed(g.name,tier));
    if(!table.length)return [];let tw=0;table.forEach(g=>tw+=g.w);let pk=r()*tw,grp=table[0];for(const g of table){pk-=g.w;if(pk<=0){grp=g;break;}}
    const n=grp.n[0]+Math.floor(r()*(grp.n[1]-grp.n[0]+1)),a0=r()*Math.PI*2,out=[];
    for(let i=0;i<n;i++){let ex=0,ez=0,ok=false;
      for(let k=0;k<10&&!ok;k++){const a=a0+(i-(n-1)/2)*.12+k*.6,d=NIGHT_FOE_D+r()*3;ex=px+Math.sin(a)*d;ez=pz+Math.cos(a)*d;ok=worldH(ex,ez)>1.5&&slopeNormalY(ex,ez)>.6&&!solidAt(ex,ez);}
      if(!ok)continue;const fid=id+':'+i;
      const variant=typeof pickVariant==='function'?pickVariant(grp.name,tierLevel(tier),'normal',seededRng('variant',fid)):null;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,grp.name,variant),fid);e.alert=true;
      const ck=chunkKey(Math.floor(ex/CHUNK),Math.floor(ez/CHUNK)),ch=chunks.get(ck);if(ch&&ch.enemies){e._chunk=ck;ch.enemies.push(e);}
      ZONES.world.enemies.push(e);out.push(e);}
    return out;}
  const NIGHT_FOE_D=25;
  function tick(dt,now){
    if(activeZoneId!=='world'||!sc)return;
    try{tickFallsSound(dt);}catch(e){}
    tickCells(dt,false);runJobs();
    tickLightPool(dt);tickWeather(dt);tickSmoke(dt);tickShip(dt);tickRaceSwim(dt);tickSailTrim(dt);tickBehaviours(dt);cabinUpdate();tickSchoolCool(dt);tickWhales(dt,now||performance.now());tickBoarding(dt);tickHullCollisions(dt);tickShipLeaks(dt);tickOtherShips(dt,now||performance.now());tickHooks(dt);tickBolts(dt);tickPots(dt);tickGuns(dt);tickShipFires(dt);tickMerchantHands(dt);sunkWrecksTick(dt);tickCrew();tickSharks();tickFish(dt,now||performance.now());tickGulls(dt,now||performance.now());tickDolphins(dt,now||performance.now());
    stream(px,pz,false);
    tickWildSpawn(dt); /* S1707 — the peaceful animals */
    try{tickChase(dt);}catch(e){} /* S2235 — the lord's chase said as you walk into it */
    try{tickForester(dt);}catch(e){} /* S2254 — the lord's forester walks his chase by day */
    try{tickTithe(dt);}catch(e){} /* S2252 — the Compact's tithe-ship and her hail (#1570 A) */
    try{tickFence(dt);}catch(e){} /* S2257 — the cove's fence (#1570 A's second half) */
    try{tickLanterns(dt);}catch(e){console.warn('lanterns',e);} /* S2325 — the Night of the Lanterns' lanternmaker */
    try{tickLampLine();}catch(e){console.warn('lampline',e);} /* S2405 — the Lamps on the Water on the ebb (85-world-sea.js) */
    houseLod();
    landTick(dt); // S1181 (F3): the new look's grass, a chunk a frame, and its wind
    try{tickWonders();}catch(e){console.warn('wonders',e);} /* S1614 — the Skyfall Fields (82-world-structures.js) */
    try{tickClayCuts();}catch(e){console.warn('claycut',e);} /* S2177 — the bank's cut where clay was dug (82-world-structures.js) */
    qualityProbeTick(); /* S1352 — the first-run probe's frame times */
    atmosphere(dt);
    tickSettlements(dt,false);
    tickTownNPCs(dt,now||performance.now());try{tickCrime(dt,now||performance.now());}catch(e){}
    tickChatter(dt);
    ensureTaskWorldObjects();tickPickups();qTick();
    tickHerbSync(dt);tickAshenmoorStory();tickProsperity();tickRents();tickDatedWork();tickCaravans(dt);tickRoadfolk(dt);tickBridges();tickCoaches(dt);tickStory();try{tickDuel(dt);}catch(e){console.warn('duel',e);}try{tickSpar();}catch(e){console.warn('spar',e);}try{tickBrawl(dt);}catch(e){console.warn('brawl',e);}try{tickButts();}catch(e){console.warn('butts',e);}try{tickFairRing(dt);}catch(e){console.warn('fairring',e);}try{tickDisp();}catch(e){console.warn('disp',e);}try{tickFirstSnow();}catch(e){console.warn('firstsnow',e);}try{tickClaim(dt);}catch(e){console.warn('claim',e);}try{tickLadder(dt);}catch(e){console.warn('ladder',e);}try{tickSpire(dt);}catch(e){console.warn('spire',e);}tickSiteDeaths();tickVarek(dt);tickHerald();tickTremor();tickNightRoads();sweepLights();
    tickCleared();
    tickDiscovery(dt);
    waysideLamps(); /* S2048 — the coach's lamp at night */
    placesFar(); /* S2063 — the places by a road and off it hidden past 450 m */
  }
  function restore(sx,sz,y){
    try{anchoredPlaces();}catch(e){}
    build();activeZoneId='world';bindZone();
    px=sx;pz=sz;yaw=y||0;
    tickCells(0,true);stream(px,pz,true);
    tickSettlements(0,true);
    freeSpot();
    atmosphere(10);
    if(typeof prewarmFoes==='function')prewarmFoes(sc,CAM); /* S688 — and on a load into the world */
    showZoneName('🌍 The open country');
  }
  // If the player is standing inside a trunk/rock/door, spiral outward to
  // the nearest open ground (also used on save restore, since scatter can
  // change between builds).
  function freeSpot(){
    if(!solidAt(px,pz))return;
    for(let r=1;r<=12;r+=1)for(let k=0;k<12;k++){
      const a=k/12*Math.PI*2,tx=px+Math.cos(a)*r,tz=pz+Math.sin(a)*r;
      if(!solidAt(tx,tz)&&worldH(tx,tz)>1){px=tx;pz=tz;return;}
    }
  }
  function setRadius(n){RADIUS=Math.max(1,Math.min(8,n|0));lastCX=null;lastCZ=null;if(sc)stream(px,pz,true);}
  // S1479 — where a gate's door stands, whether or not its cell is loaded: where placeDoor put it if it has; a home fort as placeDoor
  // places it, on its road's line from its def (roadCurve) and the home cell's and its neighbours' pads; anything else where
  // fixedDoorSpot reads it. A load inside a gate whose cell had not loaded built the portal at the old zone's x, z (72, 8 for the
  // Dungeon of Shadows), the world's empty corner, so its tier, its grade and its rare kinds read the corner's: tier 3 there, 1 at home.
  function doorSpot(e){
    if(!e)return null;const w=dungeonWorldPos[e.seed];if(w)return {x:w.x,z:w.z};
    const fd=e.kind==='fort_door'&&HOME_ROAD_DEFS.find(d=>d.fort===e.seed),A=fd&&siteAnywhere(fd.a),B=fd&&siteAnywhere(fd.b);
    if(A&&B){const road={pts:roadCurve(fd,A,B)},pads=[];
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const i=HOME_I+di,j=HOME_J+dj;if(i>=0&&j>=0&&i<GRID&&j<GRID)getCell(i,j).sites.forEach(t=>{if(t.pad>0)pads.push(t);});}
      let bestU=.5,bestD=-1;
      for(let u=.2;u<=.8;u+=.05){const q=roadPoint(road,u);let md=1e9;for(const t of pads)md=Math.min(md,Math.hypot(q.x-t.x,q.z-t.z));if(md>bestD){bestD=md;bestU=u;}}
      const p=roadPoint(road,fd.fortAt==null?bestU:fd.fortAt),nx=p.nx!=null?p.nx:Math.cos(p.ang),nz=p.nz!=null?p.nz:-Math.sin(p.ang);
      const off=(fd.fortOff==null?120:fd.fortOff)*(fd.fortSide==null?(nz>0?-1:1):fd.fortSide);let wx=p.x+nx*off,wz=p.z+nz*off;
      for(const t of pads){const dd=Math.hypot(wx-t.x,wz-t.z),min=t.pad+120;if(dd<min){const dx=wx-t.x,dz=wz-t.z,L=Math.hypot(dx,dz)||1;wx=t.x+dx/L*min;wz=t.z+dz/L*min;}}
      return homeFortClear(wx,wz,fd,road,pads);} /* S2274 — off every road's line, as placeDoor */
    return fixedDoorSpot(e);
  }
  // Where is everything — for the devlog / console.
  function gazetteer(){
    const out={sites:SITES.map(t=>`${t.name} (${t.kind}) ${t.x|0},${t.z|0}`),dungeons:[]};
    CELL_DOORS.forEach(e=>{const w=dungeonWorldPos[e.seed];if(w)out.dungeons.push(`${e.canonicalName||('#'+e.seed)} [${e.theme}/${e.diff}${e.kind==='fort_door'?'/fort':''}] ${w.x|0},${w.z|0}`);});
    return out;
  }

  // S1805 (Michael's A on #1083, "swim in a room's deep water by the open sea's rules") — a room's water. A room that has some sets
  // INT_WATER {house, y (the surface in the room's frame), bed(x, z) (the bed under a point, null for rock)}: Aurenne's sea grotto
  // (buildKitGrotto, 83) is the one today. Over it the sea's own numbers hold: you wade where the bed is within SWIM_DEPTH (1.40) of the
  // surface, standing on it; deeper you swim with your feet 1.45 under the surface (the world's SWIM_Y), and dive and rise by DIVE's rule
  // (diveTick, 85): look down and hold W to go down at 2.2 m/s, look up or Space to rise at 2.4, let go and drift up at 0.6, never nearer
  // the bed than 0.9; under, the breath runs out over breathSecs() and then 6 health a second. roomWaterTick is the loop's room floor
  // there (90), and WORLD.isSwimming answers for the room too, so the swim's speed, eye, pose, Athletics and sounds follow.
  let INT_WATER=null;
  function roomWater(){return INT_WATER&&isInterior()&&currentHouse&&INT_WATER.house===currentHouse.id?INT_WATER:null;}
  function roomSwimming(){if(typeof fxOn==='function'&&fxOn('waterwalk'))return false;const W=roomWater();if(!W)return false;const b=W.bed(px,pz);return b!=null&&b<W.y-SWIM_DEPTH&&jumpY<W.y-1.45+.3;}
  function swimAnywhere(){return isSwimming()||roomSwimming();}
  function roomWaterTick(dt,base){const W=roomWater();if(!W)return null;const bed=W.bed(px,pz);
    if(bed==null)return null;
    const sy=W.y-1.45,calm=()=>{DIVE.depth=null;DIVE.under=false;DIVE.breath=Math.min(1,DIVE.breath+dt/6);breathUI();};
    if(footholdY(px,pz,jumpY,-1e9)>W.y-.2){calm();return null;} /* on something over the water: a tread, a stone (the room's own floor at 0 is not one) */
    if(typeof fxOn==='function'&&fxOn('waterwalk')&&bed<W.y-.35){calm();return W.y+.06;} /* water walking, as on the sea (WALK_WATER) */
    if(!(bed<W.y-SWIM_DEPTH)){calm();return bed;} /* the beach and the shallows: the bed is the floor */
    if(jumpY>sy+.35&&DIVE.depth==null)return sy; /* falling in: the surface catches you */
    if(DIVE.depth==null){DIVE.depth=sy;splash(true);}
    const kd=c=>!!(HELD_KEYS[c]||(typeof K!=='undefined'&&K[c])),fwd=kd('KeyW'),down=pitch<-.35,up=pitch>.35||kd('Space');
    if(fwd&&!DIVE.under&&!down){const fx=-Math.sin(yaw),fz=-Math.cos(yaw); /* out of the water: swum into a ledge no higher than 1.3 m over it (the quay, a tread), you climb onto it, as the sea's quays take you up */
      for(const d of [.45,.7]){const x=px+fx*d,z=pz+fz*d,top=footholdY(x,z,W.y+1.3-STEP_UP,-1e9);if(top>W.y-.2&&top<=W.y+1.3&&mantleClear(x,z,top)){px=x;pz=z;jumpY=top;velY=0;onGround=true;calm();return top;}}}
    const vy=fwd&&down?-2.2:(fwd&&up)||kd('Space')?2.4:!fwd?.6:0;
    DIVE.depth=Math.min(sy,Math.max(bed+.9,DIVE.depth+vy*dt));
    const under=DIVE.depth<sy-.15;if(under!==DIVE.under){DIVE.under=under;if(under)splash(false);}
    if(under){if(!(typeof fxOn==='function'&&fxOn('waterbreath'))&&!(typeof gateGift==='function'&&gateGift('uisce')))DIVE.breath=Math.max(0,DIVE.breath-dt/breathSecs());
      if(DIVE.breath<=0){DIVE.hurtT-=dt;if(DIVE.hurtT<=0){DIVE.hurtT=1;PHP=Math.max(0,PHP-6);updateHUD();if(PHP<=0&&typeof playerDead==='function')playerDead();}}}
    else DIVE.breath=Math.min(1,DIVE.breath+dt/4);
    breathUI();jumpY=DIVE.depth;velY=0;onGround=true;return DIVE.depth;}

  // S1807 (Michael's A on #1083, "a ladder is E at its foot or top and carries you up or down in about 2 s") — a room's ladders. A room
  // that has one pushes {house, x, z (where the climber hangs, at its face), foot {x, z, y}, head {x, z, y}} onto INT_LADDERS in its own
  // frame: the smugglers' sea cave's, from the landing to the ledge (buildKitSeaCave, 83), is the one today. E within 1 m of either end, at
  // its height, is climbLadder (the named action): the climb takes LADDER_S whatever the ladder's height, read from the clock (a dropped
  // frame never changes where it ends), and sets you down at the other end. While it runs nothing else moves you.
  let INT_LADDERS=[],LCLIMB=null;const LADDER_S=2;
  function roomLadders(){return isInterior()&&currentHouse?INT_LADDERS.filter(L=>L.house===currentHouse.id):[];}
  function ladderNear(){if(LCLIMB)return null;for(const L of roomLadders())for(const [e,up] of [[L.foot,true],[L.head,false]])if(Math.hypot(px-e.x,pz-e.z)<1&&Math.abs(jumpY-e.y)<.5)return {L,up};return null;}
  function climbLadder(L,up){if(!L||LCLIMB)return false;LCLIMB={L,up:!!up,t0:performance.now()};if(typeof sfxNoise==='function')sfxNoise(.12,0,0,.05,900);return true;}
  function onLadder(){return !!LCLIMB;}
  function ladderTick(){if(!LCLIMB)return null;const {L,up}=LCLIMB;if(!isInterior()||!currentHouse||L.house!==currentHouse.id){LCLIMB=null;return null;}
    const k=Math.min(1,(performance.now()-LCLIMB.t0)/(LADDER_S*1000)),a=up?L.foot:L.head,b=up?L.head:L.foot;velY=0;onGround=true;
    if(k>=1){px=b.x;pz=b.z;jumpY=b.y;LCLIMB=null;return b.y;}
    px=L.x;pz=L.z;jumpY=a.y+(b.y-a.y)*k;return jumpY;}
  // the loop's room floor (90): a climb first, then a room's water
  function roomFloorTick(dt,base){const c=ladderTick();return c!=null?c:roomWaterTick(dt,base);}

  function devUnlockAll(){if(!worldState.wdisc)worldState.wdisc={};let n=0;for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){const c=getCell(i,j);c.sites.forEach(t=>{if(t.kind==='portal'||t.pad<0)return;if(!discovered(t.id)){worldState.wdisc[t.id]=true;n++;}});c.doors.forEach(e=>{if(!e.wet&&!discovered('door_'+e.seed)){worldState.wdisc['door_'+e.seed]=true;n++;}});c.peaks.forEach(p=>{if(!discovered(p.id)){worldState.wdisc[p.id]=true;n++;}});c.lakes.forEach(l=>{if(!discovered(l.id)){worldState.wdisc[l.id]=true;n++;}});}if(typeof showMsg==='function')showMsg(`Unlocked ${n} places across the continent.`,'#e8d8a0');return n;}
var WORLD={SIZE,deckSolid,nightFoes,doorSpot,innTopics,CARGO_GOODS,startTile,tileStep,withCellData,ridgeAt,routeWorld,get routed(){return RV;},get spawn(){build();return {x:spawn.x,z:spawn.z,yaw:spawn.yaw};},movedPlaceAt,rvSpines,spinePeaks,basinAt,riverSample,cargoItem,ferryTopics,ferryPrice,shipRaiseCost,compactRefit,mapEntries,restoreShip,seaState,openWater,seaRaces,raceSet,get races(){return seaRaces();},spawnShip,shipBarsUI,shipBars,shipWear,shipSpeedNow,shipMendCost,upgradeTopics,tickHullCollisions,volley,get boarders(){return BOARDERS;},cargoNation,cargoWorld,cargoBlockaded,cargoAsk,cargoBid,cargoBuy,cargoSell,cargoRows,cargoBoard,cargoTopic,holdCap,holdUsed,duelKill,duelDown,get duel(){return DUEL;},get bout(){return BOUT;},get spar(){return SPAR;},sparStart,sparEnd,get brawl(){return BRAWL;},get ladder(){return LBOUT;},ladderCall,ladderWager,takeBribe,reportFixer,titleRefuse,brawlStart,brawlEnd,tickDuel,tickSpire,spireGive,onWatch,spireOnRoof,get spire(){return SPIRE;},get rival(){return RIVAL;},liveRumours,shipTrim,windDir,smokeWant,smokeLegacy,shellWalls,shellFrame,get smoke(){return SMOKE;},windowView:windowTexture,townGateGeo,CHUNK,SEA_Y,GRID,MASK,wxAudio,get sky(){return SKY;},footprint:fpWalk,get footprints(){return FP;},get wx(){return WX;},chunkList(){return [...chunks.values()];},dominant(){return dominantRegion(px,pz).r.biome;},get scene(){return sc;},intDoorInteract,intDoorPrompt,get intDoors(){return INT_DOORS;},get intNpcs(){return INT_NPCS;},drawLocalMap,BLD,directionTopics,compassWord,get way(){return WAY;},set way(v){WAY=v;},get settle(){return SETTLE;},devUnlockAll,tutLeads,camSolid,devSurvey,get tut(){return TUT();},siteAnywhere,get jobs(){return JOBS;},CULTURES,shipInteract,shipPrompt,isSwimming:swimAnywhere,roomSwimming,roomWater,onLadder,buyShip,get ship(){return SHIP;},diveTick,get dive(){return DIVE;},get others(){return OTHER;},despawnOtherShip,get STATIC_SOL(){return STATIC_SOL;},rainIndoor(m){WX.indoorMul=m;if(WX.rainG&&activeZoneId!=='world'){WX.rainG.gain.value+=(0-WX.rainG.gain.value)*.08;}},compassPlaces,cellarFor,doorAnywhere,doorAnywhere,spawnOtherShip,boardOther,allPorts,ferryTo,lordFor,nationOf,nationKeyOf,PEOPLES,NATIONS,NAMES,peopleOfSite,haltLines,yieldLines,guildGreet:GUILD_GREET,playerPeople,TS,prosperity,favor,addFavor,setProsperity,flag,stateLine,townCard,routes,coaches,coachInteract,compassMarkers,tickBehaviours,get arrows(){return ARROWS;},story,beginActII,onEnterPortal,onLeavePortal,etchedGateFor,canonicalGateName,get coachLines(){return COACHES;},FACTIONS,fstate,anchoredPlaces,get caravans(){return CARAVANS;},get wrecks(){return WRECKS;},nearestSigilDoor,onMasteryTouch,sigilDoors,GODS,priceMulAt(id){const t=SITE[id];return t&&(t.kind in BASE_P)?priceMul(t)*factionPriceMul(t):1;},priceMulHere(){let best=null,bd=1e9;for(const t of SITES){if(!(t.kind in BASE_P))continue;const d=Math.hypot(px-t.x,pz-t.z);if(d<t.pad+40&&d<bd){bd=d;best=t;}}return best?priceMul(best)*factionPriceMul(best):1;},mirrorLight,regLight,unregLight,sweepLights,seaBare,nearNpcName,get lightSources(){return LSRC;},get quests(){return QJ();},townQuestFor,qTurnIn,cargoBonus,catchFish,get whales(){return WHALES;},get boarders(){return BOARDERS;},get fish(){return LIFE.fish;},get herbLod(){return {list:HERB_IMS,lod:HERB_LOD};},treeProtos(){return PROTO;},houseProto(key,w,d,seed,opts){const r=pRng(seed>>>0);const st=STYLE[key];opts=Object.assign({chimney:true,twoStory:null},opts||{});const hi=buildingGeo(w,d,st,r,opts);return {hi,lo:hi.userData.lo,variant:hi.userData.variant,winTop:hi.userData.winTop,eaveLow:hi.userData.eaveLow,thatch:hi.userData.thatch};},houseStyles(){return Object.keys(STYLE);},poiPreview,poiGeo(k){return k==='tower'?towerGeoHi(38,4.6):k==='shrine'?shrineGeoHi():cragGeo(2,1);},furnProto(k,seed){const r=pRng(seed>>>0);const f={well:()=>wellGeo(),stall:()=>stallGeo(r),tent:()=>tentGeo(r),ruin:()=>ruinGeo(r),stone:()=>standingStoneGeo(r)}[k];const hi=f();return {hi,lo:hi.userData.lo};},civicProto(kind,w,d){const f=kind==='church'?churchGeo:keepGeo;const hi=f(w,d,STYLE.stone,Math.random);return {hi,lo:hi.userData.lo};},treeMix(){return TREE_MIX;},shipBake,boatBake,SHIP_MAT,boatBake,buildShipMesh,bedInteract,bedPrompt,hatchPrompt,hatchInteract,lootPrompt,shelfPrompt,shelfInteract,shelfBookFor,takeShelfBook,lootInteract,get intLoot(){return INT_LOOT;},boxPrompt,boxInteract,boxCoins,get intBox(){return INT_BOX;},doorLockNow,doorLockFor,doorPicked,refusesTrade,bountyAt,tickCrimeDay,witnessOf,intSightLine,intClearLine,tickCrime,strikeNpc,guardKilled,guardsOf,guardDraw,dispatchGuard,get guardSent(){return CR.sent;},penanceTopics,nationRecord,factionTopics,guestPrompt,guestInteract,guestChapelHouse,noteDeath,noteSessionGap,tickRealClock,get varek(){return vstate();},fieldFor,varekDue,HOME_I,HOME_J,getCell,cellOf,LOADED,DOORS:CELL_DOORS,REGIONS,SITES,SITE,ROAD_DEFS,STAMPS,PEAKS,LAKES,RIVERS,buildInteriorFor,shopClosedNow,npcInsideNow,drawMinimap,drawLocalMap,tickInterior,interiorTalk,guild:{onKill,onHarvest,onOre,onFell,onTalk,onEnterInterior,onCast,state:gstate,rankOf,GUILD_DEF},worldH,rawH,baseH,landH,roadInfo,bridgeGeo,bridgeRedraw,bridgeIsDown,get bridgeGaps(){return BRIDGE_GAPS;},buildSiteGeo,fortKeepGeoHi,wreckGeo,coachGeo,rockProto,lampPostGeo,doorLanternGeo,tradeSignGeo,signpostGeo,nameBoardGeo,loadCell,unloadCell,wallSegHi,gateTowerHi,quayGeoHi,breakwaterHeap,netHeapGeo,openMap,closeMap,fastTravel,discover,discovered,arrivalFor,regionWeights,dominantRegion,withPlace,placeH,addStamp,build,enter,restore,tick,solidAt,setRadius,gazetteer,genSettlement,pickSeen,disposeSettlement,get settlements(){return SETTLE;},
          get scene(){return sc;},get chunks(){return chunks;},get portals(){return portals;},get cleared(){return cleared;},get roads(){return ROADS;},get dungeonPos(){return dungeonWorldPos;}};
// ═══ S3055 — jump-ins (docs/design/jump-ins.md; Michael, 5 Dec 2026: "if we can add 'jump-in' links that would be HUGE") ═══
// index.html?jump=<id> puts a stock character in one moment of the game, past the title and the creator, in through WORLD.enter, with
// the hour, the weather, the kit and the entry's own setup applied; ?jump alone lists them. Its saves go to a store of its own (SS_JUMP,
// 70-saves.js), emptied at each start, so the player's slots read the same before and after. Seed 1 always (the world's SEED ignores a
// carried world), and Math.random is a stream seeded by the jump's id from the moment it starts, so a look and a clip see the same place.
// An entry: name, q (the question asked of whoever opens it), at {site, dx, dz, look:[dx,dz]} (metres from the site; look is the point
// faced, from the site), hour, weather, level, kit ('heavy' is the resolver's reference player: kitTier(level)'s armour and a sword of that
// tier), arch, setup(J) for anything else, demo [{s, keys, act}] (seconds of held keys, played with &demo for the clip). F8 starts it again.
const JUMPS={
  'camp-dunowen':{name:'Dunowen Camp, armed',drawn:true,q:'Does the camp wake as one pack, and does the Captain’s fall break it?',
    at:{site:'c6_9_p2',dx:-45,dz:0,look:[0,0]},hour:15,weather:'clear',level:6,kit:'heavy',
    demo:[{s:1.5},{s:5,keys:['KeyW']},{s:4,keys:['KeyW'],act:'attack'}]},
  'dunmore-noon':{name:'Dunmore at noon',q:'Does the square read as a lived-in town at midday?',
    at:{site:'dunmore',dx:0,dz:30,look:[0,-40]},hour:12,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'dunmore-night':{name:'Dunmore at night',q:'Do the lamps and windows carry the street at 23h?',
    at:{site:'dunmore',dx:0,dz:30,look:[0,-40]},hour:23,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  // S3056 — the opening as a new player meets it: the creator's Begin with the stock warrior, the crypt, its intro and its first popup
  'start-crypt':{name:'The opening: the crypt',q:'Does the first minute make you want to see what is outside?',opening:true,demo:[{s:17},{s:4,keys:['KeyW']}]},
  // astride a Gatelands horse 70 m south of Dunmore's middle, facing the town, at 10h
  'riding':{name:'Riding at Dunmore',q:'Do the walk, trot, canter and gallop feel like a horse under you?',
    at:{site:'dunmore',dx:0,dz:70,look:[0,0]},hour:10,weather:'clear',level:3,
    setup(){const y=yaw;mountGive('gatelands');const R=worldState.mount;yaw=Math.atan2(-(R.x-px),-(R.z-pz));mountInteract();yaw=y;},
    demo:[{s:2},{s:3,keys:['KeyW']},{s:3,keys:['KeyW']},{s:4,keys:['KeyW','ShiftLeft']},{s:3,keys:['KeyS']}]},
  // S3061 — a seasoned Gatelands horse (60 km ridden) 30 m west of The Thorngate, an outpost with a rail ring at 21 m, facing in across its west
  // rail, in third person (not saved as the player's choice); the demo walks it over the rail (S3037's step, S3061's lift)
  'rail-hop':{name:'Over the Thorngate rail',q:'Does a seasoned horse read as hopping the rail, rider and all, or as floating over it?',
    at:{site:'thorngate',dx:-30,dz:3.3,look:[0,3.3]},hour:10,weather:'clear',level:3,
    setup(){const y=yaw;mountGive('gatelands');const R=worldState.mount;R.km=60;yaw=Math.atan2(-(R.x-px),-(R.z-pz));mountInteract();yaw=y;thirdPerson=true;TP.cur=0;},
    demo:[{s:2},{s:9,keys:['KeyW']},{s:2}]},
  // at the wheel of your own sloop in open water off Portclare (the first spot 300 m or more out where the sea is 6 m deep), at 14h
  'sailing':{name:'Sailing off Portclare',q:'Does the ship answer the wind and the wheel the way a ship should?',
    at:{site:'portclare',sea:true},hour:14,weather:'clear',level:3,
    setup(){worldState.ship={dress:nationAt(px,pz)};spawnShip(px,pz,yaw);SHIP.sailing=true;if(SHIP.helm){px=SHIP.helm.x;pz=SHIP.helm.z;jumpY=SHIP.helm.y;}yaw=SHIP.yaw;},
    demo:[{s:2},{s:6,keys:['KeyW']},{s:4,keys:['KeyW','KeyA']}]},
  // S3057 — the farm beasts by day (backlog L3; the playtests' backfill, "the new animals"): Salthaven's farm, 12 m from its three cows,
  // facing across them to the yard and its hens, at 10h. The owl (by night, in a wood, a roll) and the goose and the spirit stag (in the
  // kit, not yet in the game) cannot be jumped to
  'animals':{name:'Farm beasts at Salthaven',q:'Do the cows and the hens read as themselves at play distance, standing and walking?',
    at:{farm:'salthaven',dx:-6,dz:-51,look:[-8,-11]},hour:10,weather:'clear',demo:[{s:2},{s:4,keys:['KeyW']},{s:3}]},
  // S3059 — inside a lesser gate's first hall: a medium gate of the ruins 815 m from Dunmore (seed 428), its door's own portal, entered
  // through goToDungeon as the E at the door enters it, at the armour table's level 4; it arrives when the gate stands with the fade lifted
  'gate-first':{name:'A lesser gate, its first hall',q:'Does the first hall of a gate feel vast, old and dangerous?',
    at:{door:428},hour:11,weather:'clear',level:4,kit:'heavy',
    demo:[{s:2},{s:6,keys:['KeyW']},{s:3,keys:['KeyW','KeyA']},{s:4,keys:['KeyW'],act:'attack'}]}
};
const JUMP={id:null,t0:0,ready:false,demo:null};
function jumpRng(id){let h=2166136261;for(const ch of String(id)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}let a=h>>>0;
  return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
// S3060 (the look builder) — the places: Portclare's square (the budget's worst spot), the fens' boardwalk, Qarara at dusk, and the eight
// views of docs/art/shotlist.json under their own ids, each stood on its camera's ground spot (a player's eye, not the shot's height) facing
// the shot's look point. Two step off it: the valley's and the storm's 60 m down the shot's line (on its own spot the eye is inside a black
// slope, the hill the shot's 28 m clears), and the harbour's, whose camera is over the water, at the wheel of your own sloop there, as `sailing` does. A view anchored on a peak, a coast or a wonder resolves it by getCell's data at the jump (jumpAnchor), never the loaded
// cells; gate 137 is placed by what loaded first (S2732), so its jump stands at the shot list's fixed point and steps to the court's front once there.
// lane:'look' marks them for their own suites (jumpslook, jumpslook2): seventeen jumps in one suite ran 45 minutes, past run.mjs's 900 s.
const JUMP_AT={};
function jumpAnchor(k){if(JUMP_AT[k])return JUMP_AT[k];let r=null;
  if(k==='heifialos'){for(let j=0;!r&&j<GRID;j++)for(let i=0;!r&&i<GRID;i++){const p=(getCell(i,j).peaks||[]).find(q=>q.name==='Heifialos Fell');if(p)r={x:p.x,z:p.z};}}
  else if(k==='coast-w'){const t=siteAnywhere('hearthwick');if(t){let x=t.x;for(let n=0;n<2000&&worldH(x,t.z)>SEA_Y;n++)x-=5;r={x,z:t.z};}}
  else if(k==='fens'){const st=typeof wonderFensSite==='function'?wonderFensSite():null,L=st&&wonderFensLand(st);
    if(L&&L.way.length>40){const [x,z]=wonderToWorld(st,L.way[12][0],L.way[12][1]),[lx,lz]=wonderToWorld(st,L.way[40][0],L.way[40][1]);r={x,z,look:[lx-x,lz-z]};}}
  else if(k==='veilwood'){const st=typeof wonderVeilSite==='function'?wonderVeilSite():null,L=st&&wonderVeilLand(st); /* S3120 — on the track, 44 m short of the chapel's door, looking at it */
    if(L){const [x,z]=wonderToWorld(st,L.view[0],L.view[1]);r={x,z,look:[st.x-x,st.z-z]};}}
  return (JUMP_AT[k]=r||{x:0,z:0});}
function jumpGateFront(seed,f){const G=typeof RING_GATES!=='undefined'&&RING_GATES.get(seed);if(!G)return false;
  px=G.ox+Math.sin(G.ry)*f;pz=G.oz+Math.cos(G.ry)*f;yaw=Math.atan2(-(G.ox-px),-(G.oz-pz));return true;}
Object.assign(JUMPS,{
  'portclare-square':{lane:'look',name:'Portclare’s square at noon',q:'Does the square hold together as a port town, and does it run smoothly?',
    at:{site:'portclare',dx:0,dz:4,look:[0,-40]},hour:12,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'fens-boardwalk':{lane:'look',name:'The Wildbloom Fens’ boardwalk',q:'Does the fen read as wet ground with a way through it, and is the walk easy to follow?',
    get at(){const A=jumpAnchor('fens');return {x:A.x,z:A.z,look:A.look};},hour:11,weather:'clear',demo:[{s:1.5},{s:8,keys:['KeyW']}]},
  'veilwood-chapel':{lane:'look',suite:'veilwood',name:'The Veilwood’s chapel at dusk',q:'Does the wood read as OG-099’s haunted wood (dead trees, mist, the wisps and the cold window), and is it still a place you would walk into?',
    get at(){const A=jumpAnchor('veilwood');return {x:A.x,z:A.z,look:A.look};},hour:18.5,weather:'clear',demo:[{s:1.5},{s:8,keys:['KeyW']}]},
  'qarara-dusk':{lane:'look',name:'Qarara at dusk',q:'Do the church, the towers and the houses light up as the sun goes down?',
    at:{site:'c7_1_s1',dx:0,dz:0,look:[-40,0]},hour:18.5,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'gatelands-valley':{lane:'look',name:'A Gatelands valley',q:'Does the valley read as P10b’s green valley (OG-147): green land, clear sky, haze in the distance?',
    at:{site:'hearthwick',dx:-80.5,dz:-375,look:[300,60]},hour:10,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'gatelands-street':{lane:'look',name:'A Gatelands cottage, Droichead',q:'Does the cottage read as stone and thatch, the gable and the roof as the art has them?',
    at:{site:'droichead',dx:-22.6,dz:-31,look:[-19.1,-23.3]},hour:10,weather:'clear',demo:[{s:1.5},{s:4,keys:['KeyW']}]},
  'mark-upland':{lane:'look',name:'A Mark upland',q:'Does the moor under the fell feel lonely and cold, as P10b’s snowy peaks do?',
    get at(){const A=jumpAnchor('heifialos');return {x:A.x,z:A.z,dx:-294,dz:881,look:[0,0]};},hour:13,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'aurenne-harbour':{lane:'look',name:'An Aurenne harbour, golden hour',q:'Does Qarara’s harbour glow as P10b’s golden hour does?',
    at:{site:'c7_1_s1',dx:-140,dz:60,look:[40,-10]},hour:17.5,setup(){worldState.ship={dress:nationAt(px,pz)};spawnShip(px,pz,yaw);SHIP.sailing=true;if(SHIP.helm){px=SHIP.helm.x;pz=SHIP.helm.z;jumpY=SHIP.helm.y;}yaw=SHIP.yaw;},weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'gatelands-coast':{lane:'look',name:'The Gatelands’ west coast',q:'Do the cliffs and the surf read as a coast you would walk along?',
    get at(){const A=jumpAnchor('coast-w');return {x:A.x,z:A.z,dx:40,dz:-160,look:[0,40]};},hour:13,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'town-night':{lane:'look',name:'A Gatelands town at night',q:'Does Dunmore’s street read as P10b’s night: dark, with warm windows and lamps?',
    at:{site:'dunmore',dx:0,dz:30,look:[0,-40]},hour:23,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'storm':{lane:'look',name:'A storm over open land',q:'Does the storm feel heavy: the sky, the rain, the light and the wind?',
    at:{site:'hearthwick',dx:-80.5,dz:-375,look:[300,60]},hour:15,weather:'storm',setup(){try{devWeather('storm');}catch(e){}const w=WORLD.wx;w.type=w.next='storm';w.k=1;w.heavy=1;},demo:[{s:1.5},{s:6,keys:['KeyW']}]},
  'gate-dusk':{lane:'look',name:'A lesser gate’s court at dusk',q:'Does the gate’s court read as strange and old in the last light?',
    at:{x:12982,z:25602,look:[0,34]},hour:18.5,weather:'clear',setup(){jumpGateFront(137,34);},demo:[{s:1.5},{s:5,keys:['KeyW']}]},
  'inisowen-shore':{lane:'look',name:'Inisowen and Inismore on their shore',q:'Do the two ports stand on low shore by the sea, with no cliff over them?',
    at:{site:'c6_9_s14',dx:0,dz:-40,look:[60,120]},hour:11,weather:'clear',demo:[{s:1.5},{s:6,keys:['KeyW']}]}
});
// S3064 (the systems builder) — the backfill's four that were this lane's (docs/design/jump-ins.md; the Playtests tab's 9, 18, 19 and 20):
// a lair's master and a cavern wyrm, staged in front of it on its floor and roused (inside, after jumpGate's door); getting caught at a
// strongbox by day with its keeper in the room; a shop's door at night with the lock already in your hands; an inn at the evening's
// meal. A jump with `room` arrives at the house's door in the world and goes in by goToInterior, as E at the door does (jumpRoom); its
// `inside` runs once the room stands; `wait` holds the arrival until what the setup needs stands. Six picks in the bag where a lock is the point (the loot's own stack).
function jumpPicks(n){for(let i=BAG.length-1;i>=0;i--)if(BAG[i].name==='Lockpick')BAG.splice(i,1);BAG.push({name:'Lockpick',ico:'🗝',type:'misc',buyPrice:12,sellMult:.4,weight:.05,qty:n||6});}
function jumpHouse(site,lot){const S=WORLD.settle.get(site);return S?S.houses.find(h=>h.id==='g_'+site+'_'+lot)||null:null;}
// a lair's master (or wyrm) where it stands: you on its floor d metres off along the line to the cavern's door side, facing it, it roused
function jumpMaster(d){const e=window._lairBoss;if(!e||e.dead)return false;currentFloor=e.floor||1;jumpY=e.floor===2?FLOOR2_Y:0;
  let best=null;for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=e.x+Math.sin(a)*d,z=e.z+Math.cos(a)*d;
    if(dSolid(x,z))continue;let clear=true;for(let t=.15;t<1;t+=.1)if(dSolid(e.x+(x-e.x)*t,e.z+(z-e.z)*t)){clear=false;break;}
    if(clear){best={x,z};break;}}
  if(!best)return false;px=best.x;pz=best.z;yaw=Math.atan2(-(e.x-px),-(e.z-pz));pitch=0;e.disguised=false;e.dormant=false;e.alert=true;return true;}
Object.assign(JUMPS,{
  // Carrigkeel's Lair, 1.5 km from Dunmore: its cavern's master is the Cave Bear (lairBeast); you stand 9 m from it, level 6 in the heavy kit
  'lair-master':{name:'Carrigkeel’s Lair, its master',q:'Can you read when the master rears, slams and stands winded, and strike in the opening?',
    at:{door:489634},hour:11,weather:'clear',level:6,kit:'heavy',inside(){jumpMaster(9);},
    demo:[{s:3},{s:4,keys:['KeyA']},{s:3,keys:['KeyW'],act:'attack'},{s:3,keys:['KeyS']}]},
  // The Salt Mouth, a dragon's lair (the nearest to Dunmore, 16 km): its cavern's wyrm, 12 m off, level 10 in the heavy kit
  'lair-dragon':{name:'The Salt Mouth, its wyrm',q:'Can you read the wyrm’s rear, its slam and its tail, and get behind it?',
    at:{door:111762},hour:11,weather:'clear',level:10,kit:'heavy',inside(){jumpMaster(12);},
    demo:[{s:3},{s:5,keys:['KeyD']},{s:3,keys:['KeyW'],act:'attack'}]},
  // Clodagh's Goods, Dunmore, at 14h: by its strongbox with six picks, the keeper in the room. E on the box picks it in their sight
  // S3090 — the keeper's back to you at her counter (S3064's and the critic's quieter start): she sees nothing until she turns, and a pick snapped in the lock is heard (S1542), so the jump tests the pick, the hearing and the witness, not a fine at the first press
  'crime-dunmore':{name:'Caught at a strongbox, Dunmore',q:'Pick the strongbox behind the keeper’s back: if a snapped pick turns her round, do the guard and the fine feel fair and easy to follow?',
    at:{site:'dunmore',dx:8,dz:41,look:[8,36]},room:{site:'dunmore',lot:5},hour:14,weather:'clear',level:3,
    inside(){jumpPicks(6);const X=WORLD.intBox;if(!X)return;const f=X.z+.9<currentHouse._roomD-.3?.9:-.9;px=X.x;pz=X.z+f;jumpY=X.y||0;const ey=jumpY+(typeof _eyeHeightCur==='number'?_eyeHeightCur:1.6);yaw=Math.atan2(-(X.x-px),-(X.z-pz));pitch=Math.atan2(jumpY+.3-ey,Math.hypot(X.x-px,X.z-pz));
      const m=typeof intNPCMesh!=='undefined'&&intNPCMesh,am=m&&m.userData.amble;if(am&&am.paused&&!m.userData.asleep){am.ry=Math.atan2(m.position.x-px,m.position.z-pz);m.rotation.y=am.ry;}},
    demo:[{s:2},{s:2,keys:['KeyS']},{s:2,keys:['KeyW']}]},
  // the same shop's door at 2h, locked for the night: six picks, and the lock opened in your hands on arrival (E at the door does the same)
  'lockpick':{name:'A shop’s lock at night, Dunmore',drawn:true,q:'Is the window fair, and is losing a set pin on a snap too harsh?',
    at:{site:'dunmore',dx:8,dz:37.2,look:[8,30]},hour:2,weather:'clear',level:3,wait(){return !!jumpHouse('dunmore',5);},
    setup(){jumpPicks(6);const h=jumpHouse('dunmore',5);if(h&&WORLD.doorLockNow(h)){px=h.doorX;pz=h.doorZ+.3;tryLockpick(WORLD.doorLockFor(h));}},
    demo:[{s:3}]},
  // The Bramble Hearth, Dunmore's inn on the north side, at 19h30, its keeper in (a generated inn holds its keeper alone; a coach inn's travellers are coachInnFolk's)
  'inn-room':{name:'The Bramble Hearth at supper',q:'In an inn, does E always take what your reticle is on: the keeper, a bed, a chair, a door?',
    at:{site:'dunmore',dx:-7,dz:-49,look:[-7,-53]},room:{site:'dunmore',lot:8},hour:19.5,weather:'clear',level:3,
    demo:[{s:2},{s:4,keys:['KeyW']},{s:3,keys:['KeyA']}]},
  // S3078 — the spirit stag (OG-142's rare sight, Michael's C on #2430): a Gatelands wood on seed 1 (the one `wildlife` reads the owl in) at 23h,
  // a spirit stag set 14 m ahead, its pool of light on the ground; the demo stands, then walks toward it
  // S3132 — S3127's owed half: the stag stood outside the foes' list, still as a statue, and the wood's own owl (`wild:199,380:0`) flew at your
  // head on arrival, as on `owl-perch`. The owl is cleared, and the stag is in the list 30 m ahead, grazing about its spot until you come within 20 m
  'spirit-stag':{name:'The spirit stag',q:'Does the stag of light read as a rare, pleasant wonder of the wood, and never as the gates’ Stag of Shadows?',
    at:{x:12773,z:24373,look:[0,-20]},hour:23,weather:'clear',level:3,
    setup(){jumpOwlClear();const D=30,x=px-Math.sin(yaw)*D,z=pz-Math.cos(yaw)*D;const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,'Spirit Stag',null,{tier:1,key:'jump:spirit',island:'gatelands'}),'wild:jump:spirit');
      if(e){if(ZONES.world.enemies.indexOf(e)<0)ZONES.world.enemies.push(e);e.combatYaw=Math.atan2(px-x,pz-z);if(e.mesh)e.mesh.rotation.y=e.combatYaw;const ey=worldH(px,pz)+(typeof _eyeHeightCur==='number'?_eyeHeightCur:1.6);pitch=Math.atan2(worldH(x,z)+1.2-ey,D);} /* S3132 — in the foes' list, so it grazes and bolts as the wood's own would; set 30 m off, past the 20 m it sees you from and its 10 m of wander, and facing you (a grazing beast sees only ahead, so with its back turned it let you walk up to it) */
      if(typeof sheathWeapon==='function')sheathWeapon();},
    demo:[{s:4},{s:4,keys:['KeyW']},{s:2}]},
  // S3080 — the tawny owl on its branch (backlog L, Animals by the hour; the perch pose, bodies S3079): the same wood at 23h, an owl set in the
  // tree nearest a spot 22 m ahead, past the 20 m it sees you from; the demo stands, then walks toward it until it flies
  'owl-perch':{name:'The owl in the tree',q:'Does the owl read as sitting on a branch of its tree, at a height an owl would choose, and does it leave the branch well when you come near?',
    at:{x:12773,z:24373,look:[0,-20]},hour:23,weather:'clear',level:3,
    setup(){jumpOwlClear();const t=jumpOwlTree(),x=t?t.x:px-Math.sin(yaw)*26,z=t?t.z:pz-Math.cos(yaw)*26;const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,'Tawny Owl',null,{tier:1,key:'jump:owl',island:'gatelands'}),'wild:jump:owl');
      if(e&&ZONES.world.enemies.indexOf(e)<0)ZONES.world.enemies.push(e); /* S3127 — in the foes' list, so it ticks: it leaves its branch when you come near */
      if(e&&owlPerchStep(e,e._w||(e._w={mode:'graze',t:1}))&&e._perch){const P=e._perch,ey=worldH(px,pz)+(typeof _eyeHeightCur==='number'?_eyeHeightCur:1.6);yaw=Math.atan2(-(P.x-px),-(P.z-pz));pitch=Math.atan2(P.y-ey,Math.hypot(P.x-px,P.z-pz));}
      if(typeof sheathWeapon==='function')sheathWeapon();},
    demo:[{s:4},{s:5,keys:['KeyW']},{s:3}]},
  // S3111 — the greylag geese (Michael's A on #2526): the gaggle the plains chunk 219,372 rolls at noon on seed 1 (the one `wildlife` reads),
  // 35 m ahead; the demo stands, then walks at them until they rise together
  // S3127 — the critic's 7 Dec play: the old spot (14070, 23866) stood on the hill's brow 21–30 m from three Wolves, with the geese under the brow
  // out of the frame. Now 28 m below the gaggle on its south-east side (past the 20 m a goose sees you from), looking up the slope at it, the
  // weapon sheathed as in a room's jump (S3117; H draws it): the Wolves 62–68 m off behind the geese, the Boar 52 m below, the Bandits' camp
  // 90 m east; walking at the geese takes you away from the Boar and the camp
  'gaggle':{name:'Geese on the plains',q:'Does the gaggle read as geese grazing together, and do they rise as one when you walk at them?',
    at:{x:14089.4,z:23810.8,look:[-19.4,20.2]},hour:12,weather:'clear',level:3,
    setup(){const tx=14070,tz=23831,d=Math.hypot(tx-px,tz-pz),ey=worldH(px,pz)+(typeof _eyeHeightCur==='number'?_eyeHeightCur:1.6);pitch=Math.atan2(worldH(tx,tz)+.4-ey,d);
      if(typeof sheathWeapon==='function')sheathWeapon();},
    demo:[{s:4},{s:6,keys:['KeyW']},{s:3}]},
  // S3146 (bodies builder) — the wild grazers in `graze` (S3129's owed jump: the cows had `animals`, the deer none): on seed 1 the wood's
  // edge chunk 222,389, 6 km east of Dunmore, rolls three Deer by day (S1707's table, `plains`). You stand 22 m south of the group's first
  // spot, past the 20 m a deer sees you from, at 10h; no foe within 60 m. Walk at them and they bolt as one (WILD_HERD)
  'deer-graze':{name:'Deer grazing at a wood’s edge',q:'Do the deer read as cropping the grass in turn, heads down and up, and is the chest’s dip too deep?',
    at:{x:14257.4,z:24961.2,look:[0,-22]},hour:10,weather:'clear',level:3,
    setup(){const tx=14257.4,tz=24939.2,d=Math.hypot(tx-px,tz-pz),ey=worldH(px,pz)+(typeof _eyeHeightCur==='number'?_eyeHeightCur:1.6);pitch=Math.atan2(worldH(tx,tz)+.6-ey,d);},
    demo:[{s:6},{s:5,keys:['KeyW']},{s:3}]}
});
// S3127 — the owl's tree for `owl-perch` (the critic's 7 Dec play: it arrived flying at your head, never perched). owlPerchFind takes the tree
// nearest the spot it is given within 30 m, and in this wood the nearest to a spot 22 m ahead stood 2 m from you, inside the 20 m it sees you
// from, so it fled on the first tick. The tree is picked here: the nearest past 23 m within 25° of ahead (up to 32 m) that takes a perch, and the owl is
// built 0.3 m from its trunk on your side, so owlPerchFind finds that tree and sets it on the branch facing you.
// The owl the critic saw was not the jump's: that one was built and perched but never put in the foes' list, so it never ticked. The wood's
// chunk 199,380 rolls its own owl at 23h on the spot you arrive on, and that one fled from your head. jumpOwlClear takes the wood's owls
// within WILD_R as taken for the day (they come back tomorrow, as any taken beast), so the jump's owl is the only one
function jumpOwlClear(){const L=ZONES.world.enemies;for(let i=L.length-1;i>=0;i--){const e=L[i];if(e.dead||e.baseName!=='Tawny Owl'&&e.name!=='Tawny Owl'||!e._wildKey||Math.hypot(e.x-px,e.z-pz)>WILD_R)continue;
  WILD_TAKEN.set(e._wildKey,lootDay());if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);if(e.el&&e.el.parent)e.el.parent.remove(e.el);L.splice(i,1);}}
function jumpOwlTree(){if(typeof chunks==='undefined'||typeof LAND_TREE_KIT==='undefined')return null;
  const m=new THREE.Matrix4(),v=new THREE.Vector3(),fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null,bd=32;
  for(const ch of chunks.values()){if(!ch.group)continue;for(const o of ch.group.children){const kit=o.isInstancedMesh&&o.userData.tids&&o.userData.scatter&&LAND_TREE_KIT[o.userData.scatter];if(!kit||OWL_PERCH.at[kit]==null)continue;
    for(let j=0;j<o.count;j++){o.getMatrixAt(j,m);v.setFromMatrixPosition(m);const dx=v.x-px,dz=v.z-pz,d=Math.hypot(dx,dz);if(d<23||d>=bd||(dx*fx+dz*fz)/d<.9)continue;bd=d;best={x:v.x,z:v.z,d};}}}
  if(!best)return null;return {x:best.x-(best.x-px)/best.d*.3,z:best.z-(best.z-pz)/best.d*.3};}
// S3064 — a jump into a room: the house found once its town stands, entered by goToInterior, ready when the room is up and the fade lifted
function jumpRoom(J,id){const t0=performance.now(),R=J.room;let h=null,went=false;
  const step=()=>{if(performance.now()-t0>120000)return;
    if(!went){h=jumpHouse(R.site,R.lot);if(!h){setTimeout(step,100);return;}if(J.hour!=null)forceTime(J.hour);px=h.doorX;pz=h.doorZ;goToInterior(h);went=true;setTimeout(step,300);return;}
    if(!(currentHouse===h&&isInterior()&&document.getElementById('fd').style.opacity==='0')){setTimeout(step,100);return;}
    if(typeof J.inside==='function'){try{J.inside(J);}catch(e){console.error('jump inside',e);}}
    if(!J.drawn&&typeof sheathWeapon==='function')sheathWeapon(); /* S3117 — a room's jump starts with the weapon sheathed (H draws it), so the room is what you see (the critic, 6 Dec) */
    PHP=maxHP;JUMP.ready=true;JUMP.at=performance.now()-JUMP.t0;jumpBanner(J,id);
    if(/[?&]demo\b/.test(location.search)&&J.demo)setTimeout(()=>jumpDemo(J.demo),500);};
  setTimeout(step,0);}
function jumpBuildTag(){const m=/build s\d+/.exec((document.getElementById('cbar')||{}).textContent||'');return m?m[0]:'';}
function jumpList(note){const ov=document.getElementById('ov');if(ov)ov.style.display='none';
  const d=document.createElement('div');d.id='jump-list';
  d.style.cssText='position:fixed;inset:0;z-index:9000;background:#14110d;color:#e8dcc0;font:15px Georgia,serif;overflow:auto;padding:24px 16px;box-sizing:border-box';
  const h=document.createElement('div');h.style.cssText='font-size:22px;margin:0 auto 6px;max-width:640px';h.textContent='Jump in';d.appendChild(h);
  const s=document.createElement('div');s.style.cssText='opacity:.7;margin:0 auto 16px;max-width:640px';s.textContent=(note?note+' ':'')+jumpBuildTag();d.appendChild(s);
  for(const id of Object.keys(JUMPS)){const J=JUMPS[id],a=document.createElement('a');a.href='?jump='+encodeURIComponent(id);
    a.style.cssText='display:block;max-width:640px;margin:0 auto 8px;padding:10px 14px;border:1px solid #6a5a40;border-radius:6px;color:#f0e4c8;text-decoration:none;background:#211c15';
    a.innerHTML='<b></b> <span style="opacity:.55"></span><div style="opacity:.75;font-size:13px;margin-top:3px"></div>';
    a.children[0].textContent=J.name;a.children[1].textContent=id;a.children[2].textContent=J.q||'';d.appendChild(a);}
  document.body.appendChild(d);}
function jumpBanner(J,id){const b=document.createElement('div');b.id='jump-banner';
  b.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:9000;max-width:min(640px,calc(100% - 32px));background:rgba(20,17,13,.88);color:#f0e4c8;font:14px Georgia,serif;padding:8px 14px;border:1px solid #6a5a40;border-radius:6px;text-align:center;pointer-events:none;transition:opacity 1s';
  b.innerHTML='<b></b> <span style="opacity:.6"></span><div style="margin-top:3px"></div><div style="opacity:.55;font-size:12px;margin-top:3px">F8 starts it again</div>';
  b.children[0].textContent=J.name;b.children[1].textContent='· '+id+' · '+jumpBuildTag();b.children[2].textContent=J.q||'';
  document.body.appendChild(b);JUMP.banner=performance.now();setTimeout(()=>{b.style.opacity='0';},6000);setTimeout(()=>{b.remove();},7200);}
// the stock character: the creator's first people and the archetype's preset, as a new player who pressed Begin, with no tutorial
function jumpCharacter(J){
  openCharacterCreator();const nm=document.getElementById('cc-name');if(nm)nm.value='';
  if(J.arch&&J.arch!=='warrior')applyArchetypePreset(J.arch);
  playerName='Traveller';playerArchetype=_ccState.archetypeId;
  const L=Math.max(1,J.level|0||1);skillsInit(playerArchetype,L);levelMarks=0;levelUps={};
  for(const k of Object.keys(_ccState.attrs))ATTRS[k]=_ccState.attrs[k]||0;
  const wTpl=STARTER_WEAPONS[_ccState.weaponId]||STARTER_WEAPONS.sword;
  if(wTpl.buildVia){const T=WEAPON_TYPES.find(t=>t.type===wTpl.buildVia);EQ.weapon=T?makeItem(1,T,null,false):JSON.parse(JSON.stringify(STARTER_WEAPONS.sword));if(wTpl.grantsAmmo==='arrow')EQ.ammo=JSON.parse(JSON.stringify(ARROW_IRON));}
  else EQ.weapon=JSON.parse(JSON.stringify(wTpl));
  level=L;maxHP=hpRef(L);maxStamina=100;maxMana=100;
  const fort=ATTRS.fortitude||0;if(fort>0){maxHP+=10*fort;maxStamina+=5*fort;}
  const intel=ATTRS.intelligence||0;if(intel>0)maxMana+=10*intel;
  if(J.kit==='heavy'){const t=kitTier(L);for(const p of KIT_PIECES){const T=ARMOR_TYPES.find(x=>x.type===p);if(T)EQ[T.slot]=makeItem(t,T,null,true);}
    const wt=WEAPON_TYPES.find(w=>/sword/i.test(w.name||w.type||''));if(wt)EQ.weapon=makeItem(t,wt,null,false);}
  PHP=maxHP;stamina=maxStamina;mana=maxMana;gold=Math.max(gold,J.gold!=null?J.gold:100);
  metNPCs.clear();
  document.getElementById('cc-modal').style.display='none';
  if(window._ccLook)worldState.look=JSON.parse(JSON.stringify(window._ccLook));applyLook();ccLookStop();
  worldState.tutorialDone=true;if(QS.q0_arrival){QS.q0_arrival.state='complete';(QS.q0_arrival.objectives||[]).forEach(o=>o.current=1);}
  if(QS.q1_first_blood&&QS.q1_first_blood.state==='locked'){QS.q1_first_blood.state='available';QS.q1_first_blood._announced=true;} /* as a player past the crypt has it: told once, no popup */
}
function jumpPlace(J){const A=J.at||{};
  if((A.site||A.farm)&&!RV.ready)routeWorld(); /* S3118 — a place the routing moves (S452's shore, S3118's ports) is read where it stands, not where its cell drew it */
  if(A.door!=null){const e=doorAnywhere(A.door),w=e&&doorSpot(e);if(w)return {x:w.x,z:w.z+3,yaw:0,label:e.canonicalName||J.name,door:e};} /* S3059 — 3 m in front of a gate's door, facing it */
  let s=A.site?siteAnywhere(A.site):null;
  if(A.farm){const t=siteAnywhere(A.farm),F=t&&villageFarm(t,getCell(...cellOf(t.x,t.z)));if(F)s={x:F.x,z:F.z,name:t.name};} /* S3057 — at:{farm:<village>} measures from that village's farm (villageFarm's x, z) */
  const bx=s?s.x:(A.x||0),bz=s?s.z:(A.z||0);
  if(A.sea&&s){for(let r=300;r<=2400;r+=100)for(let k=0;k<48;k++){const a=k/48*Math.PI*2,x=bx+Math.cos(a)*r,z=bz+Math.sin(a)*r;if(worldH(x,z)<-6)return {x,z,yaw:Math.atan2(-(x-bx),-(z-bz)),label:s.name,sea:true};}}
  const x=bx+(A.dx||0),z=bz+(A.dz||0),lk=A.look||[A.dx||0,(A.dz||0)-10];const fx=bx+lk[0]-x,fz=bz+lk[1]-z;
  return {x,z,yaw:Math.atan2(-fx,-fz),label:s?s.name:J.name};}
function jumpTo(id){const J=JUMPS[id];if(!J)return false;
  JUMP.id=id;JUMP.t0=performance.now();JUMP.ready=false;
  Math.random=jumpRng(id);
  SS.idx=[];ssSaveIndex();SS.cache={};ssClearStore();
  if(J.opening){openCharacterCreator();const nm=document.getElementById('cc-name');if(nm)nm.value='';ccBegin();
    const inside=()=>{if(!(activeZoneId==='dungeon'&&scene===dScene&&document.getElementById('fd').style.opacity==='0')){setTimeout(inside,100);return;}
      JUMP.ready=true;JUMP.at=performance.now()-JUMP.t0;jumpBanner(J,id);if(/[?&]demo\b/.test(location.search)&&J.demo)setTimeout(()=>jumpDemo(J.demo),500);};
    setTimeout(inside,500);return true;}
  jumpCharacter(J);
  _enterGame();buildViewmodel();try{buildShieldViewmodel();}catch(e){}
  try{const io=document.getElementById('intro-overlay');if(io)io.style.display='none';_introFadeActive=false;}catch(e){}
  if(J.hour!=null)forceTime(J.hour);
  const P=jumpPlace(J);
  WORLD.enter(P.x,P.z,P.yaw,P.label);
  // the arrival: the fade lifted with you in the world; then the weather, the entry's setup, the banner, and the demo if asked
  const arrive=()=>{if(!(lid==='overworld'&&activeZoneId==='world'&&document.getElementById('fd').style.opacity==='0'&&Math.hypot(px-P.x,pz-P.z)<60&&(typeof J.wait!=='function'||J.wait()||performance.now()-JUMP.t0>120000))){setTimeout(arrive,100);return;} /* S3064 — J.wait: what the setup needs stands (a town's house) */
    if(J.weather){const w=WORLD.wx;w.type=w.next=J.weather;w.k=1;}
    if(J.hour!=null)forceTime(J.hour);
    if(typeof J.setup==='function'){try{J.setup(J);}catch(e){console.error('jump setup',e);}}
    try{const qp=document.getElementById('quest-popup');if(qp&&qp.style.display==='flex')closeQuestUpdatePopup();}catch(e){}
    PHP=maxHP;
    if(P.door){jumpGate(J,id,P);return;}
    if(J.room){jumpRoom(J,id);return;}
    if(!J.drawn&&typeof sheathWeapon==='function')sheathWeapon(); /* S3134 — every jump starts with the weapon sheathed, as S3117's rooms do (the critic, 7 Dec: the great club dark across the Veilwood's first frame); H draws it. A gate's fights keep it drawn, and an entry with drawn does */
    JUMP.ready=true;JUMP.at=performance.now()-JUMP.t0;jumpBanner(J,id);
    if(/[?&]demo\b/.test(location.search)&&J.demo)setTimeout(()=>jumpDemo(J.demo),500);};
  setTimeout(arrive,500);
  return true;}
// S3059 — a jump inside a gate: at its door in the world, through the door's own portal (the one E there takes, once its cell has placed
// it; a portal made from the door's entry where it stands, as the autosave suite does, until then), and ready when the gate's floor stands
function jumpGate(J,id,P){const t0=performance.now(),e=P.door,pos=dungeonWorldPos[e.seed];
  let p=PORTALS.find(q=>q.seed===e.seed);if(!p){p=makePortalDef(e);if(pos){p.x=pos.x;p.z=pos.z;}p.zone='world';}
  const prev=typeof dScene!=='undefined'?dScene:null;goToDungeon(p);
  const inside=()=>{if(!(activeZoneId==='dungeon'&&scene===dScene&&dScene!==prev&&document.getElementById('fd').style.opacity==='0')){if(performance.now()-t0<120000)setTimeout(inside,100);return;}
    if(typeof J.inside==='function'){try{J.inside(J);}catch(e){console.error('jump inside',e);}} /* S3064 — the entry's own staging inside (a lair's master) */
    PHP=maxHP;JUMP.ready=true;JUMP.at=performance.now()-JUMP.t0;jumpBanner(J,id);
    if(/[?&]demo\b/.test(location.search)&&J.demo)setTimeout(()=>jumpDemo(J.demo),500);};
  setTimeout(inside,500);}
// the clip's few seconds of input: each step holds its keys for s seconds of the clock (never frames), and act:'attack' swings each 0.7 s
function jumpDemo(steps){let i=-1,end=0,next=0,held=[];const D=JUMP.demo={on:true,step:-1};
  const tick=()=>{const now=performance.now();
    if(now>=end){for(const k of held)K[k]=false;held=[];i++;D.step=i;if(i>=steps.length){D.on=false;return;}const st=steps[i];end=now+(st.s||1)*1000;next=now;held=(st.keys||[]).slice();for(const k of held)K[k]=true;}
    const st=steps[i];if(st.act==='attack'&&now>=next){next=now+700;try{attack(false);}catch(e){}}
    requestAnimationFrame(tick);};
  tick();}
if(SS_JUMP!=null){
  window.addEventListener('keydown',e=>{if(e.code==='F8'&&JUMP.id){e.preventDefault();location.reload();}});
  window.addEventListener('load',()=>setTimeout(()=>{if(SS_JUMP&&JUMPS[SS_JUMP])jumpTo(SS_JUMP);else jumpList(SS_JUMP?'No jump named “'+SS_JUMP+'”.':'');},0));
}
