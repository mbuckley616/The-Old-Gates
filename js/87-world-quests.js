  // ── pirates board you; hulls push apart ──
  const BOARDERS=[];
  function tickBoarding(dt){
    if(!SHIP.mesh)return;
    for(const o of OTHER){
      if(o.kind!=='pirate'||o.boarded||o.dead)continue;
      // S1815 — naval combat's repel boarders (Michael's B on #1064): her crew no longer appear on your deck after 12 s within 16 units.
      // A black sail whose ram is spent (it has landed, S418) hooks you when her hull comes within 10 m of yours, you aboard; her
      // crew cross 6 s after the hulls are lashed unless both lines are cut first (pirateHookTick, 86). A miss in a rough sea, or
      // lines cut, and she circles and must ram again first. In a storm nobody grapples.
      const mine=onDeck()||SHIP.sailing;o.hookWait=Math.max(0,(o.hookWait||0)-dt);
      if(mine&&!HOOKS.o&&o._rammed&&!o.ramming&&!o.sentBoarders&&!o.struck&&o.founder==null&&o.hookWait<=0&&seaState()<3&&Math.hypot(o.x-SHIP.x,o.z-SHIP.z)<10+(SHIP.W+o.W)/2)throwHooks(o,'her');
    }
    pirateBoardersHold();
    // keep boarders aboard
    const p=SHIP.plat;for(let i=BOARDERS.length-1;i>=0;i--){const e=BOARDERS[i];if(e.dead){BOARDERS.splice(i,1);DECK_DEAD.push(e);continue;}if(!e._lx){e._lx=SHIP.x;e._lz=SHIP.z;}e.x+=SHIP.x-e._lx;e.z+=SHIP.z-e._lz;e._lx=SHIP.x;e._lz=SHIP.z;e.x=Math.max(p.x0+.6,Math.min(p.x1-.6,e.x));e.z=Math.max(p.z0+.6,Math.min(p.z1-.6,e.z));e.homeX=SHIP.x;e.homeZ=SHIP.z;}
  }
  // her crew come over the rail: two of her living hands, onto your deck amidships (S168's boarders, as before)
  function pirateCross(o){if(!o||o.sentBoarders)return 0;o.sentBoarders=true;let n=0;
    for(const e of o.crew.slice()){if(e.dead||n>=2)continue;n++;const fwd=[-Math.sin(SHIP.yaw),-Math.cos(SHIP.yaw)];e.x=SHIP.x+fwd[0]*(-2+n*2);e.z=SHIP.z+fwd[1]*(-2+n*2);e.alert=true;e._ship={plat:SHIP.plat};e._from=o;BOARDERS.push(e);const k=o.crew.indexOf(e);if(k>=0)o.crew.splice(k,1);}
    if(n){showMsg('Pirates on your deck!','#ff6060');splash(true);rackDraw();} /* S1733 — her arms rack arms empty hands */
    return n;}
  // S613 — a boarder killed on your deck lies there and sails with her (carryDead, 85-world-sea.js) until you are 700 units off
  const DECK_DEAD=[];let _deckPose=null;
  function tickDeckDead(){if(!DECK_DEAD.length){_deckPose=null;return;}
    if(!SHIP.mesh||!SHIP.plat){for(const e of DECK_DEAD.splice(0))if(!e._afloat)purgeBody(e);_deckPose=null;return;}
    if(_deckPose)carryDead(DECK_DEAD,SHIP.plat,SHIP.x,SHIP.z,SHIP.yaw,_deckPose.x,_deckPose.z,_deckPose.yaw);_deckPose={x:SHIP.x,z:SHIP.z,yaw:SHIP.yaw};
    for(let i=DECK_DEAD.length-1;i>=0;i--){const e=DECK_DEAD[i];if(e._afloat){DECK_DEAD.splice(i,1);continue;}if(Math.hypot(e.x-px,e.z-pz)>BODY_FAR){DECK_DEAD.splice(i,1);purgeBody(e);}}}
  // S399 — leave your own deck while boarders stand on it and they take half the hold, then go back over the rail to their ship
  function pirateBoardersHold(){if(PHP<=0||!worldState.ship||!SHIP.plat||deckOff(SHIP.plat)<1.5)return;const live=BOARDERS.filter(e=>!e.dead);if(!live.length)return;
    const took=pirateTake();if(!took.length)return;const o=live[0]._from,home=!!(o&&OTHER.includes(o));
    for(const e of live){BOARDERS.splice(BOARDERS.indexOf(e),1);
      if(home){e.x=o.x+(Math.random()-.5)*2;e.z=o.z+(Math.random()-.5)*2;e.homeX=o.x;e.homeZ=o.z;e._ship=o;o.crew.push(e);}
      else{if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const j=ZONES.world.enemies.indexOf(e);if(j>=0)ZONES.world.enemies.splice(j,1);}}
    const what=home?pirateStow(o,took):took.map(k=>`a ${CARGO_GOODS[k].n.toLowerCase()}`).join(', ');
    showMsg(`They hold your deck, take ${what} from the hold and go back over the rail.`,'#ff8060');}
  // S615 (Michael's sailing playtest, 6 Oct: "a pirate ship rammed him and the ships completely overlapped") — a hull is
  // her own deck's outline, not a circle: the deck's breadth (`userData.deck.at`) sampled down her length from stern to
  // prow, a convex outline turned and placed with her. Two hulls touch where the outlines overlap (the separating-axis
  // test) and are pushed apart along the axis of least overlap, by all of it. The old circle (62% of the class lengths, with
  // the deck in truth longer and its prow forward of the middle) let a bow run five units into a hull, and held two hulls
  // alongside eight units apart, too far to step across.
  const HULL_POLY=new Map();
  function hullLocal(h){const m=h.o.mesh,d=m&&m.userData.deck;const key=d||`${h.L}x${h.W}`;let P=HULL_POLY.get(key);if(P)return P;P=[];
    if(d){const n=14,zs=[];for(let i=0;i<=n;i++)zs.push(d.z0+(d.z1-d.z0)*i/n);for(const z of zs){const w=d.at(z);if(w>.02)P.push([w,z]);}if(!P.length||d.at(d.z1)<=.02)P.push([0,d.z1]);
      for(let i=zs.length-1;i>=0;i--){const w=d.at(zs[i]);if(w>.02)P.push([-w,zs[i]]);}if(d.at(d.z0)<=.02)P.push([0,d.z0]);}
    else{const l=h.L/2,w=h.W/2;P=[[w,-l],[w,l],[-w,l],[-w,-l]];}
    HULL_POLY.set(key,P);return P;}
  function hullReach(h){const P=hullLocal(h);if(P._r==null)P._r=Math.max(...P.map(([x,z])=>Math.hypot(x,z)));return P._r;}
  function hullWorld(h){const ry=(h.o.yaw||0)+Math.PI,c=Math.cos(ry),s=Math.sin(ry);return hullLocal(h).map(([lx,lz])=>[h.o.x+lx*c+lz*s,h.o.z-lx*s+lz*c]);}
  function hullContact(a,b){const A=hullWorld(a),B=hullWorld(b);let pen=1e9,gap=-1e9,ux=0,uz=0;
    for(const P of [A,B])for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];let nx=q[1]-p[1],nz=-(q[0]-p[0]);const l=Math.hypot(nx,nz);if(l<1e-6)continue;nx/=l;nz/=l;
      let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const v of A){const t=v[0]*nx+v[1]*nz;if(t<a0)a0=t;if(t>a1)a1=t;}for(const v of B){const t=v[0]*nx+v[1]*nz;if(t<b0)b0=t;if(t>b1)b1=t;}
      const o=Math.min(a1,b1)-Math.max(a0,b0);if(-o>gap)gap=-o;if(o<pen){pen=o;const sg=(b0+b1)-(a0+a1)<0?-1:1;ux=nx*sg;uz=nz*sg;}}
    return {pen:Math.max(0,pen),gap:Math.max(0,gap),ux,uz};}
  function tickHullCollisions(dt){
    const hulls=[];if(SHIP.mesh)hulls.push({o:SHIP,L:SHIP.L,W:SHIP.W,mine:true});for(const o of OTHER)hulls.push({o,L:o.L||13,W:o.W||4.4});
    for(let i=0;i<hulls.length;i++)for(let j=i+1;j<hulls.length;j++){const a=hulls[i],b=hulls[j];if(Math.hypot(b.o.x-a.o.x,b.o.z-a.o.z)>hullReach(a)+hullReach(b)+1.5){if(a.mine)b.o._touch=false;continue;}
      const C=hullContact(a,b);
      // S411 — a ram: on first touch your hull takes the closing speed × 3, half if your bow is on her; they part before it counts again
      if(a.mine){if(C.pen>0&&!b.o._touch){b.o._touch=true;const ux=C.ux,uz=C.uz,fa=[-Math.sin(a.o.yaw),-Math.cos(a.o.yaw)],fb=[-Math.sin(b.o.yaw||0),-Math.cos(b.o.yaw||0)];
          const close=(fa[0]*(a.o.speed||0)-fb[0]*(b.o.speed||0))*ux+(fa[1]*(a.o.speed||0)-fb[1]*(b.o.speed||0))*uz;const bow=(a.o.speed||0)>.5&&fa[0]*ux+fa[1]*uz>.7;
          const rammed=!!b.o.ramming;if(rammed){b.o.ramming=0;b.o.ramWait=PIRATE_RAM.wait;b.o._rammed=true; /* S1815 — her ram spent: now she may hook you */}
          // S1813 — rams both ways (naval combat, #1064): her hull takes the closing speed × 4 from your bow, × 1.5 when it is her bow
          // that strikes, × 3 when neither does; what yours takes is unchanged (× 1.5 bow on, × 3 otherwise)
          if(close>.5){const herBow=(b.o.speed||0)>.5&&-(fb[0]*ux+fb[1]*uz)>.7;const d=damageShip(b.o,close*(bow?4:herBow?1.5:3),0);const w=shipWear(close*3*(bow?.5:1),0);
            if(w&&w.hull||d&&d.hull){showMsg(`${bow?'You ram her':rammed?'The black sail rams you':'The hulls strike'}. Hull −${w&&w.hull||0}${d&&d.hull?`, hers −${d.hull}`:''}.`,'#ff8060');a._bump=performance.now();}
            if(bow&&d&&typeof piracy==='function'){const pm=piracy(b.o);if(pm)showMsgLong(pm,'#e88a8a');}}} /* S1827 — your bow into a merchantman is piracy */
        else if(C.gap>1)b.o._touch=false;}
      if(C.pen>0){const push=C.pen*.5;const ux=C.ux,uz=C.uz;a.o.x-=ux*push;a.o.z-=uz*push;b.o.x+=ux*push;b.o.z+=uz*push;a.o.speed*=.6;b.o.speed*=.6;if(!a._bump||performance.now()-a._bump>1500){a._bump=performance.now();if(typeof sfxNoise==='function')sfxNoise(.5,0,0,.16,240);if(a.mine||b.mine)showMsg('Hulls grind together.','#c8b880');}}}
  }

  // ═══ DIALOG II (Session J) ═══════════════════════════════════════════
  // Every generated NPC gets a temperament that colours their lines, a
  // small biography (origin, family, years here, a worry), and topics that
  // draw on the live world: the town's lord, the weather, what's actually
  // nearby, pirates seen from the quay, the guild's business. Topics are
  // built on open (getter), so they change with the hour and with what
  // you've done. NPCs remember you.
  const TEMPERS={
    warm:  {greet:["Well now — you look half frozen. Come closer.","Good to see a new face. Truly.","Sit, sit. You've walked a way."],yes:"Of course.",no:"I'd rather not, if it's all the same.",bye:["Safe roads, friend.","Come back and tell me how it went."]},
    gruff: {greet:["What.","Say it, then.","I've work to do. Be quick."],yes:"Fine.",no:"No.",bye:["Go on, then.","Mind the door."]},
    nervous:{greet:["Oh — you startled me.","Is something wrong? You look like something's wrong.","Keep your voice down, would you?"],yes:"I suppose.",no:"I don't think that's wise.",bye:["Careful out there. Please.","Don't tell anyone I said anything."]},
    pious: {greet:["Blessings on the road that brought you.","The Weaver keeps this door.","You carry weight, traveller. Set it down a moment."],yes:"As it should be.",no:"That isn't for me to give.",bye:["Go with the Weaver.","May the ground hold under you."]},
    sly:   {greet:["Now here's someone with coin in their step.","Ask me anything. Some answers cost.","You've the look of trouble. I like trouble."],yes:"Naturally.",no:"Ah. No.",bye:["Don't get caught.","We never spoke."]},
    weary: {greet:["Another one.","Mm. What is it.","I was young once, you know. Ask your question."],yes:"If you must.",no:"No. Not today.",bye:["Go well. Or go. Either.","Shut the door behind you."]},
  };
  const TEMPER_IDS=Object.keys(TEMPERS);
  const WORRIES=["the wolves came right up to the fence last winter","the dues went up again and nobody says why","my brother went for a soldier and never wrote","the well's gone brackish and the elder does nothing","there's a light in the old ruin some nights","the road hasn't seen a merchant cart in a month","the priest talks less than he used to","the fish have moved off the shallows"];
  const WISHES=["to see the capital before I die","a roof that doesn't leak","one good harvest, just one","to hear from my daughter","a quiet year","to go to sea again","to be left alone, mostly"];
  const TRADES_BY_ROLE={Villager:['farmer','weaver','cooper','fisher','shepherd','thatcher','midwife','carter','beekeeper','net-mender'],Guard:['soldier'],Smith:['smith'],Armourer:['armourer'],Apothecary:['apothecary'],Merchant:['trader'],Innkeeper:['innkeeper'],Priest:['priest'],Harbourmaster:['harbourmaster'],Shipwright:['shipwright']};
  function temperOf(name){const h=String(name).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,5);return TEMPER_IDS[h%TEMPER_IDS.length];}
  // S649 — keyed by the person, not the first name: name, town and the town's number for a second of that name (_twin)
  function metKey(def,site){return def.name+'|'+(def._siteId||(site&&site.id)||'')+'|'+(def._twin||0);}
  function metCount(key){return (worldState.met&&worldState.met[key])||0;}
  function noteMet(key){(worldState.met||(worldState.met={}))[key]=metCount(key)+1;}
  function bioFor(site,reg,r,role,name){
    const cells=[...CELLS.values()].filter(c=>c.type!=='sea');const other=cells.length?pick(r,pick(r,cells).sites.filter(t=>t.pad>0&&t.id!==site.id&&(KIND_PLAN[t.kind]||{n:[0]}).n[0]>0)):null; /* S698 — born in a place people live (KIND_PLAN), not a lair or a ruin */
    const born=r()<.55?site.name:(other?other.name:site.name);const years=3+Math.floor(r()*40)+(born===site.name?15:0); /* S698 — the born-here count their age, so no fewer than eighteen (a priest said *Born here. 7 years*); the same draw */
    const names=NAMES[reg]||NAMES.irish;const spouse=r()<.5?pick(r,r()<.5?names.m:names.f):null;const kids=r()<.5?1+Math.floor(r()*3):0;
    const trade=pick(r,TRADES_BY_ROLE[role]||TRADES_BY_ROLE.Villager);
    return {born,years,spouse,kids,trade,worry:pick(r,WORRIES),wish:pick(r,WISHES)};
  }
  function lordFor(site){
    if(site.lord)return site.lord;const h=String(site.id).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,9);const rr=cellRng(h%9973,h%7919,1);
    const [ci_,cj_]=cellOf(site.x,site.z);const lp=PEOPLES[nationOf(ci_,cj_).people];const names=NAMES[lp.names]||NAMES.irish;const female=rr()<.4;const nm=pick(rr,female?names.f:names.m);
    const NT=nationOf(ci_,cj_).titles;const tt=NT[site.kind]||'Elder';const title=Array.isArray(tt)?tt[female?1:0]:tt;
    const style=pick(rr,['fair but tired','hard as the walls','well liked, badly advised','new to it and knows it','old, and forgets nothing']);
    site.lord={name:nm,title,style,female};return site.lord;
  }
  function weatherLine(){const t=WX.type;return t==='storm'?"This storm'll take a roof or two.":t==='rain'?"Rain again. The road'll be mud to the knee.":t==='snow'?"Snow's early this year. Or late. I lose track.":t==='fog'?"Can't see the end of the street. Don't wander.":t==='overcast'?"Grey. It's been grey a week.":"Clear as a bell. Make use of it.";}
  function liveRumours(site){
    const out=[];const [ci,cj]=cellOf(site.x,site.z);const c=getCell(ci,cj);
    if(OTHER.some(o=>o.kind==='pirate'&&Math.hypot(o.x-site.x,o.z-site.z)<600))out.push("Black sails off the coast this morning. The fishermen came straight back in.");
    const G=worldState.guild;if(G){for(const g in G){const t=G[g].active;if(t&&t.siteId===site.id)out.push(t.kind==='raid'?"They say bandits are coming for us. The guild sent someone. Maybe you.":t.kind==='beast'?`Something's been at the sheep. ${t.beast||'A beast'}, they say.`:"The guild's got business here. Everyone's on edge.");}}
    {const L=worldState.lairs||{};for(let i=Math.max(0,ci-2);i<=Math.min(GRID-1,ci+2);i++)for(let j=Math.max(0,cj-2);j<=Math.min(GRID-1,cj+2);j++){const cc=getCell(i,j);if(!cc||!cc.sites)continue;for(const l of cc.sites){if(l.kind!=='lair')continue;const d=Math.hypot(l.x-site.x,l.z-site.z);if(L[l.id]==null){if(d<700)out.push(`Something lives up at ${l.name}. The sheep won't graze that way, and you can't make them.`);continue;}const g=cc.sites.find(t=>t.kind==='glade'&&typeof gladeDoubled==='function'&&gladeDoubled(t));out.push(g?`Somebody killed the thing at ${l.name}. The herbs have come up thick in ${g.name} since.`:`Somebody killed the thing at ${l.name}. The sheep go that way again.`);}}}
    {const H=typeof lampHome==='function'&&lampHome();const lt=H&&siteAnywhere(H.site);if(lt){const [li,lj]=cellOf(lt.x,lt.z);if(Math.abs(li-ci)<=1&&Math.abs(lj-cj)<=1)out.push(`There's a lamp over the inn door at ${lt.name} that burns in the rain. They say it goes to anyone who'll carry it honest to five towns. They say a lot, at ${lt.name}.`);}} /* S784 — the Waylamp, while it hangs (the draft's rumour; its town and the cells round it) */
    if(typeof cloakRumours==='function')out.push(...cloakRumours(site)); /* S795 — the cloak's two rumours */
    {const sr=typeof starRumour==='function'&&starRumour(site);if(sr)out.push(sr);} /* S2493 — a fallen star on this island (50-travel.js) */
    {const P=!artifactState('gate_blade')&&artifactPlaces().gate_blade;if(P&&nationKeyOf(ci,cj)==='gatelands'){const [gi,gj]=cellOf(P.x,P.z);if(Math.abs(gi-ci)<=1&&Math.abs(gj-cj)<=1)out.push(`There's a sword in a stone out by ${P.name}. Half the young ones in the townland have had a pull at it. It's still there. So are they, mostly.`);}} /* S802 — the blade, while it stands in its stone (the approved draft, §5) */
    {const P=!artifactState('drowned_bell')&&artifactPlaces().drowned_bell;if(P&&nationKeyOf(ci,cj)==='gatelands'){const [bi,bj]=cellOf(P.x,P.z);if(Math.abs(bi-ci)<=1&&Math.abs(bj-cj)<=1&&(site.kind==='port'||Math.hypot(site.x-P.x,site.z-P.z)<500))out.push(`There's a wreck on the rock off ${P.coast} that only shows at the ebb. The lads say there's a bell on her still. Nobody's gone out for it. The tide comes in faster than you'd think, and it's never once been sorry.`);}} /* S801 — the bell, while it hangs in its wreck (the approved draft, §2) */
    {const P=!artifactState('sundial_ring')&&artifactPlaces().sundial_ring;if(P){const [ri,rj]=cellOf(P.x,P.z);if(Math.abs(ri-ci)<=1&&Math.abs(rj-cj)<=1)out.push(`There's gold on the cairn at the top of ${P.name}. Everybody's seen it from below, and nobody's brought it down. You climb up, it's never noon. You climb faster, it's raining. The mountain takes its time, and it takes yours.`);}} /* S800 — the ring, while it lies on its cairn (the approved draft, §4) */
    out.push(...warRumours(site)); /* S2093 — Under Another Flag §7 */
    {const t=gateTalk(site);if(t)out.push(t);} /* S1350 — the great gates, by the count torn */
    if(isNight())out.push("Don't go past the last lamp. Not tonight.");
    {const L=fstate().league;if(L.spire==='held'){const cs=anchoredPlaces().caer_slige;if(cs&&cs.id===site.id)out.push("The new Captain held the spire a whole night. Came down at first light and wouldn't talk about it.");else if(nationKeyOf(ci,cj)==='mark')out.push("The spire at Caer Slige has gone dark. The night watch says it's colder for it. The night watch can freeze.");}} /* S1338 — *The Spire Held*, §7 */
    {const L=fstate().league;if(L.rowe==='dead'&&L.closed&&nationKeyOf(ci,cj)==='mark')out.push("Somebody put Hesket Rowe down on the yard at Caer Slige after she'd yielded. Nobody says the name. Everybody knows it.");} // S374 — the yard's murder, in the Mark
    {const d=nearestSigilDoorFrom(site);if(d&&Math.random()<.5)out.push(`There's a warm stone in ${d.name}, ${compassWord(d.x-site.x,d.z-site.z)} of here. My cousin put his hand on it and talked in his sleep for a week.`);}
    if(c.polity==='wilds')out.push("No lord out here. We settle things ourselves. Mostly with shovels.");
    if(c.polity==='marches')out.push("The forts are full again. Someone's expecting a war.");
    const lk=c.lakes[0];if(lk&&r01()<.4)out.push(`There's a fish in ${lk.name} as long as a boat. My uncle saw it. He drinks, but still.`);
    const pk=c.peaks[0];if(pk&&r01()<.4)out.push(`Nobody's been to the top of ${pk.name} and come back to say so.`);
    return out;
  }
  function r01(){return Math.random();}
  function localLore(site){
    const [ci,cj]=cellOf(site.x,site.z);const c=getCell(ci,cj);const bits=[];
    c.peaks.forEach(p=>bits.push(`${p.name} stands ${compassWord(p.x-site.x,p.z-site.z)}`));c.lakes.forEach(l=>bits.push(`${l.name} lies ${compassWord(l.x-site.x,l.z-site.z)}`));
    if(c.rivers.length)bits.push('a river runs through the province — follow it down to the sea');
    const ports=c.sites.filter(t=>t.kind==='port');if(ports.length)bits.push(`ships put in at ${ports[0].name}`);
    return bits.length?bits.join('; ')+'.':"Nothing here but what you see.";
  }
  // topic set for a generated NPC; built on open so it reflects the moment
  function richTopics(site,reg,r,role,name,def){
    const T=TEMPERS[def.temper];const bio=def.bio;const lord=lordFor(site);
    const base=[];
    const t=[];
    t.push({label:'What is this place?',response:siteBlurb(site)+` ${lord.title} ${lord.name} has the say here — ${lord.style}.`});
    t.push({label:'Who are you?',response:(bio.born===site.name?`Born here, and here these ${bio.years} years.`:`I came from ${bio.born}, ${bio.years} years back.`)+` I'm ${aOrAn(bio.trade)} ${bio.trade}.`+(bio.spouse?` Married to ${bio.spouse}${bio.kids?`, ${bio.kids} ${bio.kids>1?'children':'child'}`:''}.`:'')+` If I want anything it's ${bio.wish}.`,then:[{label:'Anything troubling you?',response:`Since you ask — ${bio.worry}. ${T.no==='No.'?"Not that it's your business.":"Nobody listens, so."}`}]});
    t.push({label:'Where do the roads go?',response:def._roadLine});
    t.push({label:'Anything dangerous nearby?',response:def._doorLine,then:[{label:'What would you do about it?',response:pick(Math.random,["Leave it be. That's what I'd do.","Hire the Fighters' Guild. That's what they're for.","Go in daylight, with a friend, and don't touch the walls.","Nothing. It's been there longer than us."])}]});
    t.push({label:'Any news?',get response(){const live=liveRumours(site);return live.length&&Math.random()<.7?pick(Math.random,live):pick(Math.random,RUMORS[reg]||RUMORS.irish);}});
    t.push({label:'How\u2019s the weather been?',get response(){return weatherLine();}});
    t.push({label:'Tell me about the land here.',response:localLore(site)});
    t.push({label:`What do you make of ${lord.title} ${lord.name}?`,response:pick(Math.random,[`${lord.style.charAt(0).toUpperCase()+lord.style.slice(1)}. Could be worse.`,"Keeps the roads open. Ask for more and you'll wait.","You'll find them "+(site.kind==='city'?'in the keep':site.kind==='village'?'by the well of a morning':'at the inn, most evenings')+". Take a gift.","We don't talk about that with strangers."])});
    {const mine=def.people||'gatelander';const P=PEOPLES[mine];Object.keys(P.of).forEach(o=>{if(o===mine)return;const O=PEOPLES[o];t.push({label:`What do you make of the ${o==='oldblood'?'Old Blood':o==='markman'?'Markmen':o==='aurennais'?'Aurennais':'Gatelanders'}?`,get response(){return pick(Math.random,P.of[o]);}});});}
    // ── depth: every role gets a full set in each folder ──
    const [ni,nj]=cellOf(site.x,site.z);const NAT=nationOf(ni,nj);const P=PEOPLES[def.people||NAT.people]||PEOPLES.gatelander;
    const shopsHere=(SETTLE.get(site.id)||{houses:[]}).houses.filter(h=>h.type!=='home').map(h=>h.type);const have=k=>shopsHere.includes(k);
    t.push({cat:'you',label:'What do you do here?',response:`I'm ${aOrAn(bio.trade)} ${bio.trade}. ${bio.trade==='farmer'?'Barley, when it comes up. Mud, when it doesn\'t.':bio.trade==='fisher'?'Nets in the dark, fish in the morning, if the Sea\'s in the mood.':bio.trade==='smith'?'Nails, mostly. Everyone wants swords; everyone needs nails.':bio.trade==='soldier'?'I stand where I\'m put and I don\'t sleep much.':bio.trade==='priest'?'I bury people and tell the rest not to worry. One of those I\'m good at.':bio.trade==='innkeeper'?'Beds, ale, and other people\'s trouble.':'The same as my mother did, and hers.'}`});
    t.push({cat:'you',label:'Family?',response:bio.spouse?`${bio.spouse}. ${bio.kids?`${bio.kids} ${bio.kids>1?'children':'child'}, and they eat like it.`:'No children. We tried.'}`:pick(Math.random,["Not anymore.","Never got round to it. The work doesn't leave much.","A brother somewhere. We don't write."])});
    t.push({cat:'you',label:'How long have you lived here?',response:bio.born===site.name?`All my life. ${bio.years} years, if you're counting. I stopped.`:`${bio.years} years, since ${bio.born}. It's home now. Mostly.`});
    t.push({cat:'you',label:'What do you want out of life?',response:`${bio.wish.charAt(0).toUpperCase()+bio.wish.slice(1)}. ${pick(Math.random,["Ask me again when I'm old.","Is that so much?","Don't laugh.","You asked."])}`});
    t.push({cat:'you',label:'Your people?',response:`${P.self}. ${P.name==='Old Blood'?"We were here before the rest. We don't say it loudly.":P.name==='Markman'?"Iron and blood. It's on the banners and it's in the bread.":P.name==='Aurennais'?"On account, and on paper. It's kept us fed a long time.":"We keep the roads and the promises. Somebody has to."}`});
    t.push({cat:'place',label:'Who runs things here?',get response(){return warTalkFor('who',site,def,NAT)||`${lord.title} ${lord.name}. ${lord.style.charAt(0).toUpperCase()+lord.style.slice(1)}. Above ${lord.title==='Elder'?'them':'that'}, ${NAT.crown} — for what it's worth out here.`;}});
    t.push({cat:'place',label:'Where can I sleep?',response:have('inn')?`The inn. A room's a few coins a night; ${lord.title} ${lord.name} doesn't let them gouge.`:`No inn. There's a camp on the road, or a friend's floor if you've a friend. Try ${nearSites(site,900).find(x=>x.kind==='town'||x.kind==='city')?.name||'the next town'}.`});
    t.push({cat:'place',label:'What can I buy here?',response:shopsHere.length?`${[...new Set(shopsHere.map(k=>({forge:'the smith',weapon:'the smith',armoury:'the armourer',armor:'the armourer',apothecary:'the apothecary',potion:'the apothecary',goods:'the general goods',misc:'the general goods',inn:'the inn',church:'the church',shipwright:'the shipwright',guild_f:"the Fighters' Guild",guild_m:"the Mages' Guild",castle:'the keep',keep:'the keep'})[k]||k))].join(', ')}. ${prosperity(site)<40?'Not much on the shelves lately.':'Fair prices, mostly.'}`:'Nothing. We trade with each other and with the carts, when carts come.'});
    t.push({cat:'place',label:'What\u2019s the law here?',get response(){return warTalkFor('law',site,def,NAT)||(NAT.people==='markman'?"The Captain's word, and a duel if you don't like it. Fair, in its way.":NAT.people==='aurennais'?"The Compact's. Everything's written, everything's tithed, and the Prior reads it back to you slowly.":"The Crown's. Patrols on the roads, a magistrate twice a year, and the old gates are royal property — so they say.");}});
    t.push({cat:'place',label:'The nearest old gate?',get response(){const d=nearestSigilDoorFrom(site);const doors=(getCell(ni,nj).doors||[]).map(e=>({e,p:dungeonWorldPos[e.seed]||e})).sort((a,b)=>Math.hypot(a.p.x-site.x,a.p.z-site.z)-Math.hypot(b.p.x-site.x,b.p.z-site.z));const n=doors[0];return n?`${n.e.canonicalName||(typeof dungeonName==='function'?dungeonName(n.e.seed,n.e.theme):'An old gate')}, ${compassWord(n.p.x-site.x,n.p.z-site.z)} of here. ${d&&d.seed===n.e.seed?'There\'s a warm stone in it, they say.':'Leave it be, unless you\'re the sort who doesn\'t.'}`:'None near. Count yourself lucky.';}});
    t.push({cat:'place',label:'How are things here, honestly?',get response(){const st=TS(site),p=prosperity(site),pp=def.people||NAT.people;const k=st.flags.besieged!=null?'siege':st.flags.occupied!=null?'held':p>=60?'good':p>=35?'fair':'poor';const H={gatelander:{good:"Fat years, these. Better than my father saw. You don't say so aloud, mind, or the weather hears.",fair:"Neither fat nor lean. A middling year's a good one, if you've lived through the other kind.",poor:"You've eyes. An empty street says more than I'd like to.",siege:"Their camp's on the road and the gate's shut. A town under siege counts its loaves, not its blessings.",held:"Their flag's on the gate and their boots are on the square. We keep our heads down and our names to ourselves."},markman:{good:"Good. Better than my father saw. Don't spread it.",fair:"We get by. Could be worse. Has been.",poor:"Bad. You've eyes.",siege:"Siege. Their camp's on the road. We eat less and sharpen more.",held:"Their soldiers on our square. For now."},aurennais:{good:"Prosperous, Master, by any accounting. The books have not looked so well in my lifetime.",fair:"Solvent, Master, though not by much. The accounts balance, which is more than some towns can say.",poor:"In arrears, Master, and not only in coin. You can see it from the street.",siege:"Under siege, Master. A town that cannot trade cannot long pay what it owes.",held:"Under another's administration, Master. Their terms are not ours, and we were not asked to sign them."},oldblood:{good:"Full. The barns and the wells.",fair:"Enough. Not more.",poor:"Thin. As the year before a hunger.",siege:"Shut in. The camp is on the road.",held:"Held. Not by us."}};return (H[pp]||H.gatelander)[k];}});
    t.push({cat:'news',label:`What of ${NAT.crown}?`,get response(){return warTalkFor('crown',site,def,NAT)||(NAT.people==='markman'?"The League? Captains arguing in a hall. They agree on one thing — the Crown's ships shouldn't be in our strait.":NAT.people==='aurennais'?"The Compact tithes and the Church blesses the tithe. Between them they own the sea. Don't say I said it.":"The Crown wants the gates. Says they're royal. My grandmother said they were the Weaver's. Neither of them's ever been down one.");}});
    t.push({cat:'news',label:'Any word from the sea?',get response(){const pirates=OTHER.some(o=>o.kind==='pirate');return pirates?"Black sails, this week. The fishermen came in early and won't say why.":pick(Math.random,["The ferries are running. That's news enough.","A whale off the point, they say. Big as a church.","Quiet. Too quiet for the harbourmaster, who likes a tithe."]);}});
    t.push({cat:'news',label:'How\u2019s trade?',get response(){const w=warTalkFor('trade',site,def,NAT);if(w)return w;const R=worldState.routes||{};const open=Object.keys(R).filter(k=>!R[k].broken&&(R[k].a===site.id||R[k].b===site.id)).length;return open?`A cart in the morning, a cart at night. ${open>1?'Two routes now.':'One route.'} Prices are kinder for it.`:prosperity(site)>=50?"Steady. We could do with a route to somewhere, if anyone with coin were listening.":"What trade. The road's a road; nothing comes down it.";}});
    t.push({cat:'news',label:'Heard anything strange?',get response(){return pick(Math.random,["A man at the old field who doesn't age. Everyone's uncle has seen him.","The stones in the gates are warmer than they were. Or colder. Depends who you ask.","Someone's been carving over the old marks. Down in the gates. Nobody knows what for.","The church has a room it bricked up. You didn't hear that from me."]);}});
    {const a=errandAsk(def,site);if(a)t.push(a);} /* S1510 — Asked in Passing: the ask */
    if(role==='Villager')t.push({cat:'you',label:'Any work going?',response:`Not from me. The ${site.kind==='city'||site.kind==='town'?'guilds take contracts, and':''} ${lord.title} pays for real trouble. Ask at the ${site.kind==='city'?'keep':'well'}.`});
    if(role==='Innkeeper')t.push({label:'Who\u2019s passing through?',get response(){return pick(Math.random,["A carter from the north who won't say what he carried.","Two guild swords, drinking like they'd earned it.","Nobody. It's you and the fire."+(isNight()?" And whatever's outside.":""),"A priest who paid in silver and ate nothing."]);}});
    if(role==='Priest')t.push({label:'A blessing?',fn:()=>{PHP=Math.min(effMaxHP(),PHP+8);updateHUD();return "Kneel. There. Go easier on the road.";}});
    if(role==='Guard')t.push({label:'Any trouble on the watch?',get response(){const w=warTalkFor('watch',site,def,NAT);if(w)return w;return pick(Math.random,["Quiet. Too quiet, my sergeant would say, but he says that about bread.","Wolves at the north fence three nights running.","Someone's been at the graves. Don't ask me who.",isNight()?"Night watch. Everything's trouble at night.":"A drunk, a cart, and you. Fine day."]);}});
    return t;
  }
  function dialogFor(site,reg,r,role,name,extraTopics,def){
    // the def already has _roadLine/_doorLine; topics are rebuilt on each open
    const T=TEMPERS[def.temper];
    Object.defineProperty(def,'topics',{configurable:true,get(){
      // top level: the NPC's own business (shop, ferries, quests, purchases) + three folders
      const extra=[...(def._extra||extraTopics||[]),...(def._extraFn?def._extraFn():[])].filter(t=>!t.avail||t.avail()); /* S586 — a topic with avail shows only while it has something to do (Michael, 5 Oct: no It's done. with nothing to hand in) */
      const ferries=extra.filter(t=>/^Passage to/.test(t.label)),rest=extra.filter(t=>!/^Passage to/.test(t.label));
      const rich=richTopics(site,reg,r,role,name,def);
      const folder=(label,items,say)=>({label,folder:true,response:say||pick(Math.random,['Ask, then.','Go on.','What would you know?','Well?']),follow:items});
      const you=rich.filter(t=>t.cat==='you'||(!t.cat&&/Who are you|troubling|work going|blessing|passing through|on the watch/i.test(t.label)));
      const place=rich.filter(t=>t.cat==='place'||(!t.cat&&/this place|roads go|dangerous|land here|make of|would you do/i.test(t.label)&&!/make of the/.test(t.label)));
      const folk=rich.filter(t=>/make of the/.test(t.label));
      const news=rich.filter(t=>t.cat==='news'||(!t.cat&&/news|weather/i.test(t.label)));
      const list=[...rest,...errandTopics(def,site)]; /* S1510 — Asked in Passing: About that errand. */
      if(ferries.length)list.push(folder(`Passage \u2026 (${ferries.length} routes)`,ferries,'Where to? The fares are what they are.'));
      {const where=directionTopics(site,def);if(where.length)list.push(folder('Where can I find \u2026',where,pick(Math.random,['What are you after?','Lost? It happens.','Depends what you want.'])));} // v80 S138
      list.push(folder('About you \u2026',you,'Me? Not much to tell. Ask.'),folder('About this place \u2026',place,'This place. Go on.'),folder('Other folk \u2026',folk,'Other folk. Careful what you ask.'),folder('News \u2026',news,'News travels slow here. What I have:'));
      // follow-ups: a topic with `then` reveals its sub-topics after it's chosen
      const expanded=[];for(const tp of list){expanded.push(tp);}
      // follow-ups live inside the folders: expand them there
      [you,place].forEach(arr=>{for(let i=arr.length-1;i>=0;i--){const tp=arr[i];if(tp.then&&def._asked&&def._asked.has(tp.label))tp.then.forEach((x,k)=>arr.splice(i+1+k,0,Object.assign({},x,{label:'  \u21b3 '+x.label})));}});
      expanded.push({label:Math.random()<.5?roadPick(def,(PEOPLES[def.people||'gatelander']).bye):roadPick(def,T.bye),bye:true}); /* S2299 — roadPick: no door on the road */
      // remember what was asked (wrap fn/response so choosing marks it)
      return expanded.map(tp=>{const w=Object.assign({},tp);const orig=w.fn;w.fn=(c)=>{(def._asked||(def._asked=new Set())).add(tp.label);const rr=orig?orig(c):undefined;return rr;};if(!orig&&!w.response&&Object.getOwnPropertyDescriptor(tp,'response')){}return w;});
    }});
    Object.defineProperty(def,'greeting',{configurable:true,get(){return [errandGreet(def,site)||firstWords(def,site)];}}); /* S1432 — First Words (approved 14 Oct 2026): one line, never an opinion; S1510 — an errand's hint after it */
    return def;
  }

  // ═══ QUESTS (Session K) ══════════════════════════════════════════════
  // One journal for everything: guild tasks (Session 12) and town quests
  // from lords. A quest is {id, giver, title, desc, objective, kind, data,
  // done, turnedIn, reward}. Town quests are generated from the world like
  // guild tasks; guild ranks add authored commissions at the milestones.
  // Active objectives get a marker on the map. Hooks: onKill, pickups,
  // onTalk, arriving somewhere.
  function plural(n,t){const p=t==='Wolf'?'Wolves':t==='Snow Wolf'?'Snow Wolves':t.endsWith('s')?t:t+'s';return n===1?t:p;}
  function QJ(){return worldState.quests||(worldState.quests=[]);}
  // S510 — the world's quests write their own lines into the journal under their id, as the story's do (S487, journalQuest):
  // the ask when taken, *done* when the work is, the pay when turned in, and a lapse; the short log lines stay
  function qJournal(q,kind,text){if(q&&q.id&&text&&typeof journalQuest==='function')try{journalQuest(kind,q,text);}catch(e){}}
  function qFind(id){return QJ().find(q=>q.id===id);}
  function qActive(){return QJ().filter(q=>!q.turnedIn);}
  function qAdd(q){QJ().push(q);if(typeof addLog==='function')addLog('📜',`${q.title} — ${q.giver}`);if(q.desc)qJournal(q,'accept',q.desc);showMsg(`New quest: ${q.title}`,'#e8d8a0',{kind:'quest',title:q.title,line:q.giver?`New quest · ${q.giver}`:'New quest'});return q;}
  // S500 — dated work (Michael's C on DECISION #132, part B): a lord's job may carry a date, q.due (the first minute after
  // its last day). Done by then it pays a quarter more; past it, undone, the lord takes it back. One job in three is dated,
  // 7 to 14 days out, rolled from a stream keyed by the town and the day it was given (the co-op rule on seeded rolls).
  function datedWork(q,site){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);const r=seededRng('dated:'+site.id,day);if(r()>=1/3)return q;q.due=(day+7+Math.floor(r()*8)+1)*1440;return q;}
  function datedPay(q){return q.due&&q.doneAt!=null&&q.doneAt<q.due?Math.round((q.reward||0)*1.25):(q.reward||0);}
  function datedLapse(q){if(!q||!q.due||q.done||q.turnedIn||(worldState.gameTimeAbsMinutes||0)<q.due)return false;q.turnedIn=true;q.lapsed=true;if(typeof addLog==='function')addLog('📜',`${q.title}: the date passed, and ${q.giver} has given the work to someone else.`);qJournal(q,'lapsed',`The date passed, and ${q.giver} has given the work to someone else.`);showMsg(`${q.title}: the date has passed. The work is taken back.`,'#c8b880');return true;}
  let _datedAt=0;
  function tickDatedWork(){const now=worldState.gameTimeAbsMinutes||0;if(now<_datedAt&&now>=_datedAt-60)return;_datedAt=Math.floor(now/60)*60+60;QJ().forEach(q=>{datedLapse(q);erLapse(q);});gLapse();} /* S1510 — an errand's date too */
  function qComplete(q){if(q.done||q.lapsed)return;if(datedLapse(q))return;q.done=true;q.doneAt=Math.floor(worldState.gameTimeAbsMinutes||0);showMsg(`${q.title}: done — report to ${q.giver}.`,'#e8d8a0',{kind:'quest',title:q.title,line:`Done — report to ${q.giver}.`});if(typeof addLog==='function')addLog('✅',`${q.title}: objective complete.`);qJournal(q,'ready',`Done — report to ${q.giver}.`);}
  // S2722 — what a turned-in quest pays toward the level (#2059 D): a lord's job (the town's, a war's, a road writ) 1, a faction's service, an errand, the spire and every other quest 2
  function qMarkKind(q){if(!q)return null;if(q.faction)return 'quest';return /^(tq|war|writ):/.test(String(q.id||''))?'job':'quest';}
  function qTurnIn(q){if(q&&q.contract&&typeof contractTurnIn==='function'){const k=contractTurnIn(q);if(k!=null)return 0;} /* S2230 — the Compact's contract: no gold, the ledger */q.turnedIn=true;if(q.rival&&q.kind==='find'){const j=qFind(q.id),n=q._npc||(j&&j._npc);if(n)duelRemoveNpc(n);q._npc=null;if(j)j._npc=null;} /* S463 — Rowe, found, rides back: she is not left sitting on the land */const paid=questGold(datedPay(q));q.paid=paid;gold+=paid;(worldState.stats||(worldState.stats={})).goldIn=((worldState.stats||{}).goldIn||0)+paid;xp+=Math.round((q.reward||0)*.9);chkLvl();questMarks(qMarkKind(q));updateHUD();if(typeof addLog==='function')addLog('🏅',`${q.title}: ${paid} gold.`);qJournal(q,'complete',paid>0?`Turned in to ${q.giver}: ${paid} gold.`:`Turned in to ${q.giver}.`);return paid;}
  // ── town quests ──
  const TOWN_KINDS=['cull','retrieve','deliver','find','road'];
  // S457 — the lord's own job and a faction's service at the same seat are kept apart: the job in hand is the open quest
  // from this site that is not a service, and a service asks for a fresh one (`fresh`) to dress in its own words
  // S985 — a lord's job reads the world's own data for its gates and towns, never what has loaded (the S533 rule): the kind it
  // rolled, and which gate or town it names, come out the same in every game. A gate's place here is where the world draws it:
  // a generated gate at its own x and z, a home fort on the straight line of its road at its fortAt, a home gate by its anchor.
  // The loaded cell nudges each a little off roads and pads; the job still sends you to the real door once it is placed.
  function fixedDoorSpot(e){
    const fd=e.kind==='fort_door'&&HOME_ROAD_DEFS.find(d=>d.fort===e.seed);
    if(fd){const a=siteAnywhere(fd.a),b=siteAnywhere(fd.b);if(a&&b){const u=fd.fortAt==null?.5:fd.fortAt;return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u};}}
    if(e.zone==='gen')return {x:e.x,z:e.z};
    const an=ZONE_ANCHOR[e.zone]||ZONE_ANCHOR.overworld,ids={forest:['thorngate','la_porte_grise'],ironhaven:['ironhaven']}[e.zone]||['ashenmoor'];
    const ss=ids.map(siteAnywhere);if(ss.some(t=>!t))return null;
    const ax=ss.reduce((v,t)=>v+t.x,0)/ss.length+(e.zone==='forest'?40:0),az=ss.reduce((v,t)=>v+t.z,0)/ss.length;
    return {x:ax+(e.x-an.local)*an.scale,z:az+(e.z-an.local)*an.scale};}
  function doorsNearFixed(site,maxD){const [ci,cj]=cellOf(site.x,site.z),out=[];
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const k=cellKey(i,j);
      for(const e of getCell(i,j).doors){if(e.wet||e.cell!==k)continue;const p=fixedDoorSpot(e);if(!p)continue;const d=Math.hypot(p.x-site.x,p.z-site.z);if(d<maxD)out.push({e,p,d});}}
    return out.sort((a,b)=>a.d-b.d||a.e.seed-b.e.seed);}
  function sitesNearFixed(site,maxD){const [ci,cj]=cellOf(site.x,site.z),out=[];
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;
      for(const t of getCell(i,j).sites)if(t.id!==site.id&&t.pad>0&&Math.hypot(t.x-site.x,t.z-site.z)<maxD)out.push(t);}
    return out.sort((a,b)=>Math.hypot(a.x-site.x,a.z-site.z)-Math.hypot(b.x-site.x,b.z-site.z)||(a.id<b.id?-1:1));}
  // S1002 — the road job's road, from the cell's own data (QA's note, S533's rule): every road that ends at a settlement is in
  // its own cell's `roadDefs` (the tree, the extras and the border roads; the home cell's are HOME_ROAD_DEFS), so the first of
  // them is the same whatever has loaded, where `ROADS.find` read the loaded roads only. Its line is `buildRoad`'s spline, the
  // same bends seeded by the road itself (S619), worked out here without building it (`roadfixed` proves the two the same).
  function siteCellFixed(site){if(typeof site.cell==='string'){const m=site.cell.split(',');return getCell(+m[0],+m[1]);}const [i,j]=cellOf(site.x,site.z);return getCell(i,j);}
  function roadOutFixed(site){const c=siteCellFixed(site);return c.roadDefs.find(d=>d.via!=='spur'&&(d.a===site.id||d.b===site.id))||null;}
  /* S2828 — the built road's whole line: the spline (roadSplineFixed), then, as buildRoad does since S2810, up a terraced town's stack by its
     switchback (terrRoute) at an end whose stack is known (t.terr, set when its cell loads, before its roads are built). The road job's camp
     reads the spline alone, the same before and after the town loads: its middle point lies outside every core, where the switchback keeps
     the road's line (jobseed's two roads of another length, 29 Nov) */
  function roadLineFixed(def,c){let pts=roadSplineFixed(def,c);if(!pts||def.via==='quay'||def.via==='spur')return pts;
    const by=id=>(c&&c.sites.find(t=>t.id===id))||siteAnywhere(id),A=SITE[def.a]||by(def.a),B=SITE[def.b]||by(def.b);
    for(const t of [B,A]){const T=t&&t.terr||null;if(T)try{const q=terrRoute(T,pts,t===A);if(q)pts=q;}catch(e){}}
    return pts;}
  function roadSplineFixed(def,c){const by=id=>(c&&c.sites.find(t=>t.id===id))||siteAnywhere(id);const A=SITE[def.a]||by(def.a),B=SITE[def.b]||by(def.b);if(!A||!B)return null;
    const hi=HOME_ROAD_DEFS.indexOf(def);const ri=hi>=0?hi+1:1000+String(def.a+'|'+def.b+'|'+(def.via||'')).split('').reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,7)%50000;
    const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L,ctrl=[{x:A.x,z:A.z}];
    for(let k=1;k<=3;k++){const t=k/4,off=(_smoothNoise(ri*37+k*11,ri*5,SEED+40,1)-.5)*2*L*.11;ctrl.push({x:A.x+dx*t+nx*off,z:A.z+dz*t+nz*off});}
    ctrl.push({x:B.x,z:B.z});const pts=[],n=ctrl.length;
    for(let i=0;i<n-1;i++){const p0=ctrl[Math.max(0,i-1)],p1=ctrl[i],p2=ctrl[i+1],p3=ctrl[Math.min(n-1,i+2)];const steps=Math.max(2,Math.round(Math.hypot(p2.x-p1.x,p2.z-p1.z)/6));
      for(let sI=0;sI<steps;sI++)pts.push(catmull(p0,p1,p2,p3,sI/steps));}
    pts.push({x:B.x,z:B.z});return pts;}
  function townQuestFor(site,force,fresh,key){
    const active=fresh?null:qActive().find(q=>q.giverSite===site.id&&!q.faction);if(active)return active;
    const id='tq:'+site.id+':'+QJ().filter(q=>q.giverSite===site.id).length; /* S503 — the town and the count of jobs it has given, not a Date.now() */
    const lord=lordFor(site);const r=seededRng('tq',key||id);const [ci,cj]=cellOf(site.x,site.z);const c=getCell(ci,cj); /* S678 — the job's kind, place and pay roll on its own id (a faction's service on the service's), not Math.random */
    const kind=force||TOWN_KINDS[Math.floor(r()*TOWN_KINDS.length)];const tier=Math.floor(level/3);const reward=40+tier*30+Math.floor(r()*30);const placeN=(x,z)=>Math.floor(tierLevel(worldTierAt(x,z))/3); /* S1076 — the counts read the place's tier's level, the pay yours (Michael's A on #405) */
const giver=`${lord.title} ${lord.name}`;
    const biome=lairBiome(site); /* S985 — the cells' regions, not the loaded ones (S701) */
    if(kind==='cull'){const t=CULL_BY_BIOME[biome]||'Wolf'; /* S1112 — one table, the spire's watch reads it too */const n=4+placeN(site.x,site.z);return {id,giver,giverSite:site.id,title:`${plural(2,t)} at ${site.name}`,desc:`${lord.name}: "${plural(2,t)} have been at the flocks. Kill ${n} of them within sight of the walls and the ${site.kind} will pay."`,objective:`Kill ${n} ${plural(n,t)} near ${site.name}`,kind,data:{target:t,need:n,have:0,x:site.x,z:site.z,radius:520},reward};}
    if(kind==='retrieve'){const doors=doorsNearFixed(site,700);const de=doors[Math.floor(r()*Math.min(3,doors.length))];if(de){const e=de.e,p=dungeonWorldPos[e.seed]||de.p;const item=pick(r,["my mother's ring","the parish silver","the reeve's seal","a bolt of dyed cloth","the old survey"]);return {id,giver,giverSite:site.id,title:`${item.charAt(0).toUpperCase()+item.slice(1)}`,desc:`${lord.name}: "Thieves took ${item} and ran for ${e.canonicalName||'an old gate'}, ${compassWord(p.x-site.x,p.z-site.z)} of here. It'll be dropped by the door — they never carry far. Bring it back."`,objective:`Recover ${item} near ${e.canonicalName||'the old gate'}`,kind,data:{x:p.x+7,z:p.z+5,got:false,item,seed:e.seed,fixed:!dungeonWorldPos[e.seed]},reward:reward+20};}}
    if(kind==='deliver'){const others=sitesNearFixed(site,900).filter(t=>t.pad>=45&&t.kind!=='portal');const t=others[Math.floor(r()*Math.min(4,others.length))];if(t){const tl=lordFor(t);return {id,giver,giverSite:site.id,title:`A letter for ${tl.title} ${tl.name}`,desc:`${lord.name}: "Carry this to ${tl.title} ${tl.name} at ${t.name}, ${compassWord(t.x-site.x,t.z-site.z)} of here. Put it in their hand, no one else's."`,objective:`Deliver the letter to ${tl.title} ${tl.name} at ${t.name}`,kind,data:{siteId:t.id,who:tl.name,x:t.x,z:t.z,done:false},reward};}}
    if(kind==='find'){const bedsAll=beds.filter(b=>Math.hypot(b.x-site.x,b.z-site.z)<700).sort((a,b)=>Math.hypot(a.x-site.x,a.z-site.z)-Math.hypot(b.x-site.x,b.z-site.z)||a.x-b.x||a.z-b.z); /* S1002 — the nearest camp, not the first loaded */const names=NAMES[site.reg||'irish']||NAMES.irish;const who=pick(r,r()<.5?names.m:names.f);const spot=bedsAll[0]?{x:bedsAll[0].x,z:bedsAll[0].z}:{x:site.x+Math.cos(r()*6.28)*380,z:site.z+Math.sin(r()*6.28)*380};return {id,giver,giverSite:site.id,title:`Where is ${who}?`,desc:`${lord.name}: "${who} went out ${compassWord(spot.x-site.x,spot.z-site.z)} three days ago and hasn't come back. Find them — there's a camp out that way — and send them home."`,objective:`Find ${who} ${compassWord(spot.x-site.x,spot.z-site.z)} of ${site.name}`,kind,data:{who,x:spot.x,z:spot.z,found:false,spawned:false},reward};}
    // road: a bandit camp on the nearest road out
    const rdef=roadOutFixed(site),rpts=rdef&&roadSplineFixed(rdef,siteCellFixed(site));const q=rpts?rpts[Math.min(rpts.length-1,Math.floor(rpts.length*.5))]:{x:site.x+300,z:site.z}; /* S1002 — from the cell's data, not ROADS */return {id,giver,giverSite:site.id,title:`The road out of ${site.name}`,desc:`${lord.name}: "Bandits have made a camp on the road, ${compassWord(q.x-site.x,q.z-site.z)} of here. Carts won't come. Clear it."`,objective:`Clear the bandit camp on the road ${compassWord(q.x-site.x,q.z-site.z)} of ${site.name}`,kind:'road',data:{x:q.x,z:q.z,count:3+placeN(q.x,q.z),have:0,spawned:false,ra:rdef?rdef.a:null,rb:rdef?rdef.b:null},reward:reward+30};
  }
  // S2130 — Under Another Flag §1–2 (approved by Michael, 14 Oct): the lord's two war jobs, taken under *The siege?* and *Who holds the
  // town?*, done when the camp or the garrison falls (`breakSiege`, `liberate`), lapsed if the town falls first (`occupy`), paid at *It's done.*
  // in the lord's own people's words. Ids by the town and the day or minute the state began (co-op rules), so a second siege is a second job.
  const WAR_OFFER={siege:{gatelander:"Would you, now. I'd not ask it, and I'll not refuse it. The camp's on the road {dir} of the gate. Whatever they've left in it is yours, and {n} gold from the town besides.",
      markman:"Good. Camp's on the road, {dir} of the gate. Kill them all. {n} gold when it's done.",
      aurennais:"Then let us call it an engagement, Master. The camp lies on the road {dir} of the gate. On its dispersal the town will pay {n} gold, and its thanks without limit of term."},
    held:{gatelander:"Then you're braver than the rest of us, or newer here. Either will do. They're on the plaza in plain sight, the lot of them. Clear it, and there's {n} gold the town kept back from them.",
      markman:"Good. They're on the plaza. All of them. Kill them and the town's ours. {n} gold. We hid it from them.",
      aurennais:"Then consider yourself engaged, Master. The garrison is quartered on the plaza. On its removal the town will pay {n} gold, which it has taken care to keep off their books."}};
  const WAR_THANKS={warcamp:{gatelander:"I watched it burn from the wall. There's no word for a thing like that, so I'll not waste a poor one on it. {paid} gold, and the Weaver's thanks with it, which are worth more than mine.",
      markman:"Saw the smoke. Good work, Camp-breaker. {paid} gold. Iron and blood.",
      aurennais:"The road is open and the first cart is already in, Master. {paid} gold, as agreed. The minutes will record whose work it was."},
    garrison:{gatelander:"My own chair. It's not much of a chair, but I'd missed it. {paid} gold, and if anyone in {town} asks you to pay for a kindness, send them to me.",
      markman:"Town's ours. Good work, Sweeper. {paid} gold. That's your name here now. Get used to it.",
      aurennais:"The administration has been concluded, Master, and the chair returned to its tenant. {paid} gold, as agreed, and the town's gratitude entered in perpetuity."}};
  const WAR_LAPSE="The camp outside {town} outlasted the gate. {town} has fallen to {polity}, and the work is on its plaza now.";
  function warFill(s,o){return String(s).replace(/\{(\w+)\}/g,(m,k)=>o[k]!=null?String(o[k]):m);}
  function siegeCampAt(t){const rd=ROADS.find(r=>r.def.a===t.id||r.def.b===t.id);return rd?rd.pts[rd.def.a===t.id?Math.min(rd.pts.length-1,8):Math.max(0,rd.pts.length-9)]:{x:t.x+(t.pad||30)+30,z:t.z};}
  function warJobFor(site,kind){const st=TS(site),lord=lordFor(site),giver=`${lord.title} ${lord.name}`,tier=Math.floor(level/3),lp=nationOf(...cellOf(site.x,site.z)).people;
    if(kind==='warcamp'){if(st.flags.besieged==null)return null;const c=siegeCampAt(site),P=polityName(st.siegeBy),n=50+tier*30;
      const offer=warFill(WAR_OFFER.siege[lp]||WAR_OFFER.siege.gatelander,{dir:compassWord(c.x-site.x,c.z-site.z),n});
      return {id:'war:'+site.id+':siege:'+st.siegeDay,kind,giver,giverSite:site.id,title:`The siege of ${site.name}`,desc:`${lord.name}: "${offer}"`,offer,objective:`Break ${P}'s camp on the road outside ${site.name}`,data:{siteId:site.id,x:c.x,z:c.z,by:st.siegeBy},reward:n};}
    if(kind==='garrison'){if(st.flags.occupied==null)return null;const P=polityName(st.occupier),n=60+tier*30;
      const offer=warFill(WAR_OFFER.held[lp]||WAR_OFFER.held.gatelander,{n});
      return {id:'war:'+site.id+':held:'+st.flags.occupied,kind,giver,giverSite:site.id,title:`${site.name} under ${P}`,desc:`${lord.name}: "${offer}"`,offer,objective:`Kill ${P}'s garrison on ${site.name}'s plaza`,data:{siteId:site.id,x:site.x+8,z:site.z+8,by:st.occupier},reward:n};}
    return null;}
  function warJobOpen(t,kind){return qActive().find(q=>q.kind===kind&&q.data&&q.data.siteId===t.id&&!q.done)||null;}
  function takeWarJob(siteId,kind,at){const site=at&&at.id===siteId?at:siteAnywhere(siteId);if(!site)return null;const q=warJobFor(site,kind);if(!q||qFind(q.id))return null;qAdd(q);return q;}
  function warJobTopic(site,kind){const id=()=>{const q=warJobFor(site,kind);return q?q.id:null;};
    return {label:kind==='warcamp'?'I\u2019ll break the camp.':'I\u2019ll clear the plaza.',quest:true,avail:()=>{const i=id();return !!i&&!qFind(i);},fn:()=>{const q=takeWarJob(site.id,kind,site);return q?q.offer:'';}};}
  function lordTopics(site){
    const _st=TS(site),_lp=nationOf(...cellOf(site.x,site.z)).people;
    if(_st.flags.occupied!=null){const P=polityName(_st.occupier),Pc=polityName(_st.occupier,true);const L={gatelander:`${Pc}, for now. Their captain sits in my chair and their soldiers stand on my plaza. A town's not taken till it's kept, and they've not kept it yet. Clear the plaza and there's nothing in this town I'd not give you.`,markman:`${Pc}. Their captain's in my chair, their men are on the plaza. Kill the lot and the town's ours again. I'd do it myself if I had the arm.`,aurennais:`${Pc}, Master, under terms we were not asked to sign. Their captain keeps my chair and their men keep the plaza. Should the garrison cease, the town reverts to its proper holders, and its gratitude to you would be entered in the books.`};return [{label:'Who holds the town?',response:L[_lp]||L.gatelander},warJobTopic(site,'garrison')];}
    if(_st.flags.besieged!=null){const Pc=polityName(_st.siegeBy,true);const L={gatelander:`${Pc}'s camp is on the road and the gate is shut. Twelve days, the granary says, and then hunger opens it for them. A camp's only canvas and the men in it. Break it and the town will owe you more than it can say.`,markman:`${Pc}'s camp. On the road, past the gate. Twelve days of bread, then we open or we starve. Break the camp.`,aurennais:`${Pc} has encamped on the road, Master. By the granary's accounts we can hold twelve days; after that the gate opens on hunger's terms rather than ours. Should the camp be broken, the town would count itself in your debt, and say so in writing.`};return [{label:'The siege?',response:L[_lp]||L.gatelander},warJobTopic(site,'warcamp')];}
    return [{label:'I\u2019m looking for work.',quest:true,fn:()=>{tickDatedWork();const q=townQuestFor(site);if(!q.turnedIn&&!qFind(q.id)){datedWork(q,site);qAdd(q);}if(q.done)return `You've done it? Then ${datedPay(q)} gold, with the ${site.kind}'s thanks.`;return q.desc+(q.due?` (${q.reward} gold; ${Math.round(q.reward*1.25)} if it is done by ${calDateLine(q.due-1)}. After that, the work goes to someone else.)`:` (${q.reward} gold.)`);}},
            {label:'It\u2019s done.',quest:true,avail:()=>{tickDatedWork();return qActive().some(q=>q.giverSite===site.id&&!q.faction&&q.done);},fn:()=>{tickDatedWork();const q=qActive().find(q=>q.giverSite===site.id&&!q.faction&&q.done)||qActive().find(q=>q.giverSite===site.id&&!q.faction); /* S2130 — a finished job first */if(!q)return "You've nothing from me to finish.";if(!q.done)return `Not yet — ${q.objective}.`;const _k=!!q.contract;const paid=qTurnIn(q);if(_k&&q.paid===0){addFavor(site,1);return `The contract is met. The Compact's ledger is ${bountyAt(site)>0?`down to ${bountyAt(site)} gold`:'clear'}.`;} /* S2230 */if(q.kind==='warcamp'||q.kind==='garrison')return warFill(WAR_THANKS[q.kind][_lp]||WAR_THANKS[q.kind].gatelander,{paid,town:site.name}); /* S2130 — Under Another Flag §2: the favour breakSiege and liberate gave stands */addFavor(site,1);const more=tutOnTurnIn(q,site);return `${paid} gold. ${more?'Good.'+more:pick(Math.random,["Good.","The town won't forget it.","There'll be more."])}`;}},
            erHedgeLordTopic(site), /* S2021 — the hedge's deed, in Aurenne */
            ...(typeof licenceTopics==='function'?licenceTopics(site):[]),
            ...bridgeMendTopics(site), /* S2283 — a bridge down near the town: mended for gold, or by your own planks */ /* S2235 — the lord's licence to hunt his chase (#1540 B) */
            ...(site.kind==='city'?[{label:'The great forge.',avail:()=>typeof greatForgeKeep==='function'&&greatForgeKeep(),fn:()=>{ /* S2553 — the keep's great forge (workstations A, #1883 C; 50-travel.js) */
              const why=greatForgeLeave();if(why){const fid=currentHouse&&currentHouse.siteId,bty=typeof bountyAt==='function'&&bountyAt(fid)>0; /* S2558 — the lord's own refusal, by people and reason (quest review, Finding 56); the narrator's line stays for showMsg */
                const L={gatelander:bty?'Nobody warms their hands at a hearth they’ve wronged. Settle with the city, and then we’ll talk of forges.':'The forge is for the city’s friends, and a friend is made slower than a sword. Do the city some good first, and ask me again.',
                  markman:bty?'There’s a price on you in this city. Pay it. Then ask me about my forge.':'My forge is for the city’s friends. You’re not one. Yet.',
                  aurennais:bty?'Forgive me, but the city holds a claim against you, and the forge is not lent while a claim stands open. Settle it with the magistrates, and we may speak again.':'The forge is extended to the city’s friends, and that standing is earned, not bought. When your account with the city stands in better credit, I shall open it to you gladly.'};
                return L[_lp]||L.gatelander;}setTimeout(()=>{try{closeDialog();}catch(e){}openForgePage();},60);return '';}}]:[]),
            {label:'How fares the town?',get response(){return `${site.name} is ${stateSaid(site)}.${favor(site)>=3?' And it counts you a friend.':favor(site)<=-2?' And it has not forgotten you.':''}`;}},
            ];
  }
  // ── hooks ──
  function qOnKill(e,ctx){
    for(const q of qActive()){if(q.done)continue;
      if(q.kind==='cull'&&ctx==='zone'&&e.name===q.data.target&&Math.hypot(e.x-q.data.x,e.z-q.data.z)<q.data.radius){q.data.have++;if(q.data.have>=q.data.need)qComplete(q);}
      if(q.kind==='road'&&e._questTag===q.id){q.data.have++;if(q.data.have>=q.data.count){qComplete(q);if(q.data.ra)markRoadCleared(q.data.ra,q.data.rb);else{const rd=ROADS.find(rr=>rr.def.a===q.giverSite||rr.def.b===q.giverSite);if(rd)markRoadCleared(rd.def.a,rd.def.b);}}} /* S1002 — the job's own road; a job saved before it, the first loaded as before */
    }
  }
  function qOnTalk(def){
    if(def&&def._erLetter&&erLetterTalk(def))return true; /* S1554 — the letter's addressee: one line, then nothing */
    for(const q of qActive()){if(q.done)continue;
      if(q.kind==='deliver'&&def.name===q.data.who){q.data.done=true;qComplete(q);showMsg(`${def.name} takes the letter.`,'#e8d8a0');return true;}
      if(q.kind==='find'&&def.name===q.data.who&&def._lost){q.data.found=true;qComplete(q);if(q.rival)return false; /* S457 — Rowe is found in her own words (her topic), so her dialogue opens */ showMsg(`${def.name}: "Home? Yes. Yes, all right."`,'#e8d8a0');return true;}
    }
    return false;
  }
  function qTick(){
    for(const q of qActive()){if(q.done)continue;
      if(q.kind==='errand'&&q.sub==='letter'){erLetterTick(q);continue;} /* S1554 */
      if(q.kind==='errand'&&q.sub==='debt'){erDebtTick(q);continue;} /* S1677 */
      if(q.kind==='errand'&&q.sub==='borrowed'){erBorrowTick(q);continue;} /* S1722 */
      if(q.kind==='errand'&&q.sub==='watch'){erWatchTick(q);continue;} /* S1776 */
      if(q.kind==='errand'&&q.sub==='cart'){erCartTick(q);continue;} /* S1947 */
      if(q.kind==='errand'&&q.sub==='child'){erChildTick(q);continue;} /* S1981 */
      if(q.kind==='errand'&&q.sub==='hedge'){erHedgeTick(q);continue;} /* S2021 */
      if(q.kind==='retrieve'&&q.data.fixed&&!q.data.got&&dungeonWorldPos[q.data.seed]){const w=dungeonWorldPos[q.data.seed];q.data.fixed=false;q.data.x=w.x+7;q.data.z=w.z+5; /* S985 — the job was given before its gate was placed: the thing lies by the real door */
        if(q._obj){const y=worldH(q.data.x,q.data.z)+.2;q._obj.m.position.set(q.data.x,y,q.data.z);q._obj.l.position.copy(q._obj.m.position);const pk=pickups.find(o=>o.id===q.id+':pickup');if(pk){pk.x=q.data.x;pk.z=q.data.z;}}}
      if(q.kind==='retrieve'&&!q.data.got&&!q._obj){const m=new THREE.Mesh(new THREE.BoxGeometry(.5,.4,.5),new THREE.MeshLambertMaterial({color:0xc8a040}));m.position.set(q.data.x,worldH(q.data.x,q.data.z)+.2,q.data.z);sc.add(m);const l=regLight(0xffd080,.8,5,'quest');l.position.copy(m.position);q._obj={m,l};pickups.push({id:q.id+':pickup',x:q.data.x,z:q.data.z,quest:q});} /* S518 — a quest's pickup is <quest id>:pickup (co-op rules) */
      if(q.kind==='find'&&!q.data.spawned&&Math.hypot(px-q.data.x,pz-q.data.z)<200){q.data.spawned=true;const site=siteAnywhere(q.giverSite);const def=makeDef(site,site.reg||'irish',Math.random,'Villager',q.data.who,{x:q.data.x+1.5,z:q.data.z,bCol:0x4a3a2a,sCol:0xd4a878,keepName:true,topics:q.data.topics||[{label:'People are looking for you.',response:"Are they. I only meant to sit a while."}]});def._lost=true;if(q.rival){def.people='markman';def.sCol=0xf0dcc8;def.hairCol=0xd8c8a0;def.bCol=0x2a2a30;def.role=({crown:'Warden',league:'Reeve',compact:'Factor'})[q.faction]||def.role;Object.defineProperty(def,'greeting',{configurable:true,value:["Aye. Thought it'd be you. Sit, if you're stopping — I'm not getting up yet."]});Object.defineProperty(def,'topics',{configurable:true,get(){return [...(q.data.topics||[]),{label:'Farewell.',bye:true}];}});} /* S461 — Finding 10: her rank, her own greeting, her own topic */const n=spawnNPC(def,0,true);n.sched={type:'lost'};n.g.position.set(q.data.x+1.5,worldH(q.data.x+1.5,q.data.z),q.data.z);q._npc=n;}
      if(q.kind==='road'&&!q.data.spawned&&Math.hypot(px-q.data.x,pz-q.data.z)<180){q.data.spawned=true;const pr=seededRng('place',q.id);for(let k=0;k<q.data.count;k++){const a=pr()*Math.PI*2;const ex=q.data.x+Math.cos(a)*8,ez=q.data.z+Math.sin(a)*8;const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,q.enemy||(k===0&&worldTierAt(q.data.x,q.data.z)>=2/* S1059 — at tier 2 and up, not past your level */?'Bandit Captain':'Bandit'),null)),q.id+':foe:'+k); /* S504 — keyed by the job (co-op rules) */e._questTag=q.id;if(q.enemyName){e.name=q.enemyName;e.displayName=q.enemyName;}e.alert=false;e.homeX=q.data.x;e.homeZ=q.data.z;ZONES.world.enemies.push(e);}
        // a camp to go with them
        if(q.data.noCamp){showMsg(`${q.enemyName||'Someone'} is waiting.`,'#e8d8a0');continue;}
        const tentMat=new THREE.MeshLambertMaterial({color:0x6a5a44,side:THREE.DoubleSide});[[-3,-1],[3,-2]].forEach(([ox,oz])=>{const t=new THREE.Mesh(new THREE.ConeGeometry(1.8,2.2,5,1,true),tentMat);t.position.set(q.data.x+ox,worldH(q.data.x+ox,q.data.z+oz)+1.1,q.data.z+oz);sc.add(t);});const em=new THREE.Mesh(new THREE.SphereGeometry(.22,6,6),new THREE.MeshBasicMaterial({color:0xff7a22}));em.position.set(q.data.x,worldH(q.data.x,q.data.z)+.2,q.data.z);sc.add(em);showMsg('A bandit camp.','#ffb060');}
    }
  }
  // pickups shared with guild relics
  function qPickupTick(){for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];if(!p.quest)continue;if(Math.hypot(px-p.x,pz-p.z)<1.4){p.quest.data.got=true;sc.remove(p.quest._obj.m);unregLight(p.quest._obj.l);pickups.splice(i,1);qComplete(p.quest);showMsg(`You take ${p.quest.data.item}.`,'#e8d8a0');}}}
  // compass + world markers for everything live: red for doors/portals, green for people, items, creatures, places
  const RED='#ff5544',GREEN='#66dd66';
  const POI_GLYPH={bridge:'⌒',city:'🏰',town:'🏘',village:'⌂',port:'⚓',garrison:'⚔',outpost:'⚑',glade:'❀',shrine:'✦',lair:'☠',tower:'▲',bcamp:'⛺',camp:'▲',ruin:'☗',hermit_camp:'⌂',poi:'✧'};
  function compassPlaces(){const out=[];if(activeZoneId!=='world')return out;const R=200;
    for(const t of SITES){if(!t.name||t.kind==='portal')continue;const d=Math.hypot(t.x-px,t.z-pz);if(d>R||d<6)continue;out.push({x:t.x,z:t.z,glyph:POI_GLYPH[t.kind]||'✧',label:t.name,found:!!discovered(t.id),d,place:true});}
    for(const e of CELL_DOORS){const p=dungeonWorldPos[e.seed]||e;const d=Math.hypot(p.x-px,p.z-pz);if(d>R||d<6)continue;out.push({x:p.x,z:p.z,glyph:e.kind==='fort_door'?'⛫':'◠',label:e.canonicalName||'an old gate',found:!!discovered('door_'+e.seed),d,place:true});}
    /* S1562 — a lodestone carried: the nearest vein, at any range the loaded chunks hold */
    {const v=typeof lodestoneVein==='function'?lodestoneVein():null;if(v&&v.d>=2)out.push({x:v.x,z:v.z,glyph:'◆',label:'a vein',found:true,d:v.d,place:true,lode:true});}
    /* S2372 — a kept armillary: the nearest gate of its school whose coffer is shut, within 2,600 m (68-dungeon-misc.js) */
    {const a=typeof armillaryGate==='function'?armillaryGate():null;if(a&&a.d>=6)out.push({x:a.x,z:a.z,glyph:'◎',label:'a shut coffer',found:true,d:a.d,place:true,armillary:a.school});}
    return out;}
  function compassMarkers(){if(activeZoneId!=='world')return [];return liveMarkers();}
  let _liveMk=null; /* S587 — the map asks once a draw, not once a cell */
  // S587 — the live objectives wherever you are: the compass shows them in the open world, the map at any time
  function liveMarkers(){
    const out=[];
    const push=(x,z,col,label,glyph)=>{if(x!=null&&z!=null)out.push({x,z,col,label,glyph});};
    // v80 S138 — the place someone gave you directions to
    wayTick();if(WAY){if(WAY.follow&&WAY.follow.g&&WAY.follow.g.visible){WAY.x=WAY.follow.g.position.x;WAY.z=WAY.follow.g.position.z;}push(WAY.x,WAY.z,'#f6d860',WAY.label,WAY.glyph);}
    // town quests
    for(const q of qActive()){if(q.done){const g=q.giverSite?siteAnywhere(q.giverSite):null;if(g)push(g.x,g.z,GREEN,`report to ${q.giver}`);continue;}const d=q.data||{};
      if(q.kind==='retrieve'&&!d.got)push(d.x,d.z,GREEN,d.item||'the heirloom','\u25c6');
      else if(q.kind==='find'){if(q._npc&&q._npc.g)push(q._npc.g.position.x,q._npc.g.position.z,GREEN,d.who,'\ud83d\udc64');else push(d.x,d.z,GREEN,d.who,'\ud83d\udc64');}
      else if(q.kind==='deliver'){const t=siteAnywhere(d.siteId);if(t)push(t.x,t.z,GREEN,d.who);}
      else if(q.kind==='errand'&&q.sub==='letter'){if(d.learned){const g=siteAnywhere(q.erSite);if(g)push(g.x,g.z,GREEN,`report to ${q.giver}`);}else if(q._npc&&q._npc.g)push(q._npc.g.position.x,q._npc.g.position.z,GREEN,d.who,'\u2709');else push(d.x,d.z,GREEN,d.who,'\u2709');} /* S1554 */
      else if(q.kind==='errand'&&q.sub==='name'){if(d.said){const g=siteAnywhere(q.erSite);if(g)push(g.x,g.z,GREEN,`report to ${q.giver}`);}else push(d.x,d.z,GREEN,d.gate,'\ud83d\udd6f');} /* S1600 */
      else if(q.kind==='errand'&&q.sub==='prayer'){if(d.prayed){const g=siteAnywhere(q.erSite);if(g)push(g.x,g.z,GREEN,`report to ${q.giver}`);}else push(d.x,d.z,GREEN,d.shrine,'\u26e9');} /* S1817 */
      else if(q.kind==='errand'&&q.sub==='cart'){if(d.shifted){const g=siteAnywhere(q.erSite);if(g)push(g.x,g.z,GREEN,`report to ${q.giver}`);}else push(d.x,d.z,GREEN,`${q.giver}'s cart`,'\ud83d\udede');} /* S1947 */
      else if(q.kind==='errand'&&q.sub==='watch'){if(d.done){const g=siteAnywhere(q.erSite);if(g)push(g.x,g.z,GREEN,`report to ${q.giver}`);}else push(d.x,d.z,GREEN,`the ${d.fold}`,'\ud83c\udf19');} /* S1776 */
      else if(q.kind==='road'||q.kind==='cull')push(d.x,d.z,GREEN,q.kind==='road'?'the camp':plural(2,q.data.target),q.kind==='road'?'\u26fa':'\u2620');
      else if(q.kind==='duel'&&d.state!=='lost')push(d.x,d.z,GREEN,'the yard','\u2694');
      else if(q.kind==='writ')push(d.x,d.z,GREEN,d.camp||'the camp','\u26fa'); /* S2277 */
      else if(q.kind==='warcamp'||q.kind==='garrison')push(d.x,d.z,GREEN,q.kind==='warcamp'?'the camp':'the plaza','\u2694');} /* S2130 */
    // guild tasks
    const G=worldState.guild;if(G)for(const g in G){const t=G[g].active;if(!t||taskDone(t))continue;const x=t.sx!=null?t.sx:t.x!=null?t.x:(t.siteId?(siteAnywhere(t.siteId)||{}).x:null),z=t.sz!=null?t.sz:t.z!=null?t.z:(t.siteId?(siteAnywhere(t.siteId)||{}).z:null);if(x!=null)push(x,z,t.kind==='clear'?RED:GREEN,t.short,t.kind==='relic'?'\u25c6':(t.kind==='beast'||t.kind==='wizard'||t.kind==='creature'||t.kind==='hunt')?'\u2620':undefined);}
    // the story
    const S=worldState.story;if(S&&S.act>=2){
      if(S.step==='corwin'||S.step==='courier'||S.step==='ashfeld'){if(CORWIN.npc)push(CORWIN.npc.g.position.x,CORWIN.npc.g.position.z,GREEN,'Corwin');else{let best=null,bd=1e9;for(const t of SITES){if(t.kind!=='port')continue;const d=Math.hypot(px-t.x,pz-t.z);if(d<bd){bd=d;best=t;}}if(best)push(best.x,best.z,GREEN,'Corwin — '+best.name);}}
      if(S.step==='proof'){for(const nk in S.gates){const g=S.gates[nk];if(!S.proof[nk])push(g.x,g.z,RED,g.name);}}
      if(S.step==='courier'){if(OSWY.ship&&OTHER.includes(OSWY.ship))push(OSWY.ship.x,OSWY.ship.z,GREEN,'the Kestrel');else{const pb=_anch&&_anch.blackhand;if(pb)push(pb.x,pb.z,GREEN,'Port Blackhand');}}
      if(S.step==='ashfeld'){const f=siteAnywhere('ashfeld');if(f)push(ASH.npc?ASH.npc.g.position.x:f.x,ASH.npc?ASH.npc.g.position.z:f.z,GREEN,'Varek');}
      if(S.step==='root'){const r=_anch&&_anch.root;if(r){if(S.rootCleared&&ROOTS.npc)push(ROOTS.npc.g.position.x,ROOTS.npc.g.position.z,GREEN,'Varek');else{const p=dungeonWorldPos[9001];push(p?p.x:r.x,p?p.z:r.z,RED,'The Root');}}}}
    tutMarkers(push);try{factionMarkers(push);warMarkers(push);guildMarkers(push);}catch(e){}
    // rubbings and the reader
    const rub=worldState.rubbings||{};for(const seed in rub){const p=dungeonWorldPos[seed];const read=worldState.sigilsRead||{};if(p&&!read[seed])push(p.x,p.z,RED,rub[seed]);}
    if(VX.npc)push(VX.npc.g.position.x,VX.npc.g.position.z,GREEN,'someone at the field');
    {const ev=worldState.greatGates&&worldState.greatGates.ev;if(ev&&ev.noteRead&&!ev.knifeLifted){const sp=flagstoneSpot();if(sp)push(sp.x,sp.z,RED,'a flagstone');}} /* S1353 — Varek's note, read */
    // the main story's next giver, when a quest is waiting on an authored NPC in this world
    try{if(typeof QUEST_DEFS!=='undefined'){for(const q of QUEST_DEFS){const st=qState(q.id);if(!q.giver)continue;if(st==='available'||st==='reward'){const h=ZONES.world.houses.find(x=>x.keeper===q.giver);const n=npcs.find(x=>x.def&&x.def.name===q.giver);if(n)push(n.g.position.x,n.g.position.z,GREEN,q.giver);else if(h)push(h.doorX,h.doorZ,GREEN,q.giver);else if(typeof NPC_DEF!=='undefined'&&NPC_DEF.some(d=>d.name===q.giver)&&SITE.ashenmoor)push(SITE.ashenmoor.x,SITE.ashenmoor.z,GREEN,q.giver+' — Ashenmoor'); /* v80 S133 — an outdoor giver far away still points at the village */}}}}catch(e){}
    // v80 S138 — a marker at a place takes the place's glyph (the same set the compass shows for places)
    for(const m of out){if(m.glyph)continue;let best=null,bd=25;
      for(const t of SITES){if(!t.name||t.kind==='portal')continue;const d=Math.hypot(t.x-m.x,t.z-m.z);if(d<bd){bd=d;best=POI_GLYPH[t.kind]||'\u2727';}}
      for(const e of CELL_DOORS){const p=dungeonWorldPos[e.seed]||e;const d=Math.hypot(p.x-m.x,p.z-m.z);if(d<bd){bd=d;best=e.kind==='fort_door'?'\u26eb':'\u25e0';}}
      if(best)m.glyph=best;}
    return out;
  }
  // map markers for active objectives
  function questMarkers(cell){const out=[];{const tpush=(x,z,col,label)=>{if(x!=null&&x>=cell.ox&&x<cell.ox+SIZE&&z>=cell.oz&&z<cell.oz+SIZE)out.push({id:'q_tut_'+label,name:label,kind:'quest',x,z,sub:'A lesson',major:true});};try{tutMarkers(tpush);}catch(e){}}const S=worldState.story;if(S&&S.act>=2){const push=(x,z,name,sub)=>{if(x>=cell.ox&&x<cell.ox+SIZE&&z>=cell.oz&&z<cell.oz+SIZE)out.push({id:'q_story_'+name,name,kind:'quest',x,z,sub,major:true});};if(S.step==='proof'){for(const nk in S.gates){const g=S.gates[nk];if(!S.proof[nk])push(g.x,g.z,g.name,'An etched gate');}}if(S.step==='courier'){const pb=_anch&&_anch.blackhand;if(pb)push(pb.x,pb.z,pb.name,'Oswy Blackhand');}if(S.step==='ashfeld'){const f=siteAnywhere('ashfeld');if(f)push(f.x,f.z,'The Ashfeld','Varek');}if(S.step==='root'){const r=_anch&&_anch.root;if(r)push(r.x,r.z,'The Root','What was bound');}}const rub=worldState.rubbings||{};for(const seed in rub){const p=dungeonWorldPos[seed];if(!p)continue;if(p.x>=cell.ox&&p.x<cell.ox+SIZE&&p.z>=cell.oz&&p.z<cell.oz+SIZE)out.push({id:'q_rub_'+seed,name:rub[seed],kind:'quest',x:p.x,z:p.z,sub:'A warm stone — from a rubbing',major:true});}for(const q of qActive()){if(q.done)continue;const d=q.data;if(d&&d.x!=null&&d.x>=cell.ox&&d.x<cell.ox+SIZE&&d.z>=cell.oz&&d.z<cell.oz+SIZE)out.push({id:'q_'+q.id,name:q.title,kind:'quest',x:d.x,z:d.z,sub:q.objective,major:true});}
    const G=worldState.guild;if(G)for(const g in G){const t=G[g].active;if(!t||taskDone(t))continue;const x=t.sx!=null?t.sx:t.x!=null?t.x:(t.siteId?(siteAnywhere(t.siteId)||{}).x:null),z=t.sz!=null?t.sz:t.z!=null?t.z:(t.siteId?(siteAnywhere(t.siteId)||{}).z:null);if(x==null)continue;if(x>=cell.ox&&x<cell.ox+SIZE&&z>=cell.oz&&z<cell.oz+SIZE)out.push({id:'gq_'+t.id,name:t.short,kind:'quest',x,z,sub:GUILD_DEF[g].name+': '+t.desc.slice(0,60)+'…',major:true});}
    // S587 — and everything else the compass marks (a lord's job, a faction's service, a rubbing to read, the story's next giver,
    // the place you were given directions to), unless one of the marks above stands there already
    try{const now=performance.now();if(!_liveMk||now-_liveMk.t>250)_liveMk={t:now,v:liveMarkers()};for(const m of _liveMk.v){if(!(m.x>=cell.ox&&m.x<cell.ox+SIZE&&m.z>=cell.oz&&m.z<cell.oz+SIZE))continue;if(out.some(o=>Math.hypot(o.x-m.x,o.z-m.z)<6))continue;
      const lb=m.label||'';out.push({id:'q_m_'+lb+'_'+Math.round(m.x)+'_'+Math.round(m.z),name:lb.charAt(0).toUpperCase()+lb.slice(1),kind:'quest',x:m.x,z:m.z,sub:m.col==='#f6d860'?'Where you were told':'On your compass',major:true});}}catch(e){}
    return out;}
  // ── guild commissions at the rank milestones ──
  const COMMISSIONS={
    guild_f:[{at:2,title:'Blooded',short:'The captain of the road',kind:'commission',mk:(site)=>({sx:site.x+300,sz:site.z+200,beast:'Bandit Captain',desc:"A bandit captain has been bleeding the roads for a year. The Guild wants his head before it gives you a name. He's camped with his best a way out of town."})},{at:5,title:'Warden\u2019s Trial',short:'The troll of the hills',kind:'commission',mk:(site)=>({sx:site.x-350,sz:site.z-250,beast:'Ogre',desc:"An ogre. Alone. That's the trial. The old Wardens all did it; half of them lived."})},{at:8,title:'Champion',short:'Two at once',kind:'commission',mk:(site)=>({sx:site.x+420,sz:site.z-120,beast:'Frost Troll',desc:"There's a frost troll in the passes, and where there's one there's another. Kill it and you're Champion. Nobody's asked what happens if you don't."})}],
    guild_m:[{at:2,title:'Adept\u2019s Reading',short:'The rogue\u2019s notes',kind:'commission',mk:(site)=>({sx:site.x-280,sz:site.z+260,beast:'Rogue Mage',desc:"One of ours went rogue and took his notebook. The notebook we want. Him we're indifferent to."})},{at:5,title:'Evoker\u2019s Proof',short:'The wisp at the water',kind:'commission',mk:(site)=>({sx:site.x+380,sz:site.z+340,beast:'Shore Wisp',desc:"Wisps don't die; they unmake. Unmake one and you'll understand what an Evoker is."})},{at:8,title:'Warlock',short:'The hag\u2019s pact',kind:'commission',mk:(site)=>({sx:site.x-400,sz:site.z-300,beast:'Marsh Hag',desc:"A hag in the fen holds a pact older than the Guild. Break it. You'll know how when you're standing there."})}],
  };
  function commissionFor(g,site){const st=gstate()[g];const c=(COMMISSIONS[g]||[]).find(c=>c.at===st.done&&!(st.commissions||[]).includes(c.at));if(!c)return null;const d=c.mk(site);(st.commissions||(st.commissions=[])).push(c.at);return Object.assign({id:g+':c'+c.at,g,kind:'beast',spawned:false,done:false,gold:200+c.at*60,short:c.short,title:c.title,siteId:site.id},d);}

  // ═══ POINTS OF INTEREST II (Session M) ══════════════════════════════
  // Five new site kinds, generated like camps/ruins and built by genSettlement:
  //  glade  — a pond in a clearing, herb hotspots, boar and wolves at the water
  //  shrine — a round columned temple; pray at the altar: full restore + a boon for the day
  //  lair   — a cave mouth in a rock pile with a great beast and its hoard outside it
  function roofFor(site){const y=worldH(site.x,site.z)+38.6;return {x:site.x,z:site.z,y};}
  //  tower  — a tall spire; an interior spiral climbs to a treasure room at the top
  //  bcamp  — a bandit camp: tents, fire, loot, debris, 5–15 bandits under a captain
  const POI_KINDS=['glade','shrine','lair','tower','bcamp'];
  const POI_PAD={glade:52,shrine:28,lair:38,tower:26,bcamp:40};
  // a cavern behind every lair's mouth: a portal record the engine builds as a dungeon; the beast outside still guards it
  // S699 — a lair's beast, one answer for the beast at the crag and the master below: by the biome where the lair stands, read
  // when asked (the door's lair.boss is read when its cell is first made, and can disagree: Carrigowen, in fen and never moved,
  // has a Marsh Hag at the crag and *Cave Bear* on its door), and off those biomes by the lair's own hash. The beast at the crag
  // rolled Cave Bear or Ogre on its build stream, the master on this hash.
  function keepSiteChest(ch){if(!ch||!ch._keepSite)return;(worldState.siteChests||(worldState.siteChests={}))[ch._keepSite]=ch.items;} // S700 — the named action: a site's chest, taken from, keeps what is left
  function lairSeed(site){return 100000+(String(site.id).split('').reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,7)%800000);}
  // S701 — the biome from the regions of the lair's cell and its eight neighbours, not the live REGIONS (the loaded cells' only:
  // the same lair read Marsh Hag or Cave Bear by which cells were loaded). Never called while a cell is being made (getCell).
  // S712 — a lair on an islet in open sea has no region in its nine cells, and fell back to the live dominantRegion: the ring now widens
  // a cell at a time, to three, over the cells' own regions, and is the coast if none is found.
  function lairBiome(site){const [ci,cj]=cellOf(site.x,site.z);const regs=[];
    for(let k=1;k<=3&&!regs.length;k++)for(let i=ci-k;i<=ci+k;i++)for(let j=cj-k;j<=cj+k;j++){const c=getCell(i,j);if(c&&c.regions)regs.push(...c.regions);}
    if(!regs.length)return 'coast';let best=null,bw=0,near=null,nd=1e9;
    for(const r_ of regs){const d=Math.hypot(site.x-r_.x,site.z-r_.z);const w=Math.max(0,1-d/r_.r);if(w>bw){bw=w;best=r_;}if(d/r_.r<nd){nd=d/r_.r;near=r_;}}
    return (best||near).biome;}
  function lairBeast(site){const seed=lairSeed(site),biome=lairBiome(site);
    return biome==='tundra'?'Frost Troll':biome==='wasteland'||biome==='wastes'?'Ash Wight':biome==='swamp'||biome==='fen'?'Marsh Hag':cellHash(seed%9973,seed%7919,4)<.5?'Cave Bear':'Ogre';}
  // S702 — the cavern's old gate stands in the lair's own pad, 16 south of its centre: the gate faces -z, so it looks back at the crag's mouth
  // and the beast before it (it was 6 north, behind the crag, and the placement pushed it out of the pad, 46 off and facing away).
  // S712 — the cavern's theme and its stored beast are read when asked, by lairBiome and lairBeast, as the beast at the crag is: read as the
  // cell was made they followed the live REGIONS (the loaded cells' only), so 11 of 41 doors stored another beast and 5 fen caverns were built 'deep'.
  // Never read while the cell is being made (lairBiome calls getCell); makePortalDef reads the theme as the cell loads.
  // S756 — the cavern's name and place are read when asked: the door is made before the world-wide naming pass, which may rename the lair
  function lairDoorFor(site,c){const seed=lairSeed(site);
    const dragon=!!site.dragon||cellHash(seed%9973,seed%7919,5)<.08;site.dragon=dragon;
    const e={zone:'gen',x:site.x,z:site.z+16,seed,size:dragon?'large':'medium',diff:dragon?'veryhard':'hard',kind:'cave_door',cell:c.i+','+c.j,sigil:false,lairDoor:true,get canonicalName(){return `${site.name} — the cavern`;},lair:{get place(){return site.name.replace(/'s Lair$/,'');},get boss(){return lairBeast(site);},dragon,siteId:site.id}};
    Object.defineProperty(e,'theme',{get(){const b=lairBiome(site);return b==='swamp'||b==='fen'?'haunted':'deep';},enumerable:true,configurable:true});
    return e;}
  function poiName(kind,r,reg){const n=genName(r,reg);return kind==='glade'?`${n} Glade`:kind==='shrine'?`Shrine of ${n}`:kind==='lair'?`${n}'s Lair`:kind==='tower'?`${n} Spire`:`${n} Camp`;}
  // ── finding sigils: rubbings, rumours, the Weaver's Eye ──
  function sigilDoors(){const out=[];for(const c of CELLS.values()){if(!c.doors)continue;c.doors.forEach(e=>{if(!e.wet&&(e.sigil||e.kind==='fort_door'))out.push(e);});}return out;}
  // S1586 — magic B, the carvings (magic-build.md, "Where the words are"): every sigil door and every fort carries one carving on its
  // last floor, its word drawn by its seed from its own school, from the pool of its place's tier (tier 1 the words whose Impression
  // needs Intelligence 1 to 3, tier 2 6 to 10, tier 3 and up 12 and more; a school with none there draws from the tier below). A gate's
  // school is §9a's *Was* column; the build has no Gaoth gate yet, so one gate in six by its seed is Gaoth's, and an occupied gate is
  // the school gateOf gives it. Then each island is made to hold every word: a word drawn nowhere on it takes the first door (by its
  // seed's hash) of its school whose own word is drawn twice there, in its pool if one is, else any such door. The table is made once,
  // over every cell (getCell makes them all) after the rivers are routed (a wet door is never entered), so it never reads what has loaded.
  // The home cell's doors are the legacy dungeons, carved by SIGIL_PLACEMENTS; their words count for the Gatelands.
  const GATE_SCHOOL={elemental:'tine',deep:'uisce',ruins:'cloch',haunted:'scath',undead:'solas'};
  const CARVE_POOL=[[1,3],[6,10],[12,99]];
  let _carvings=null;
  function gateSchool(e){if(!e)return null;if(seededRng('gaoth',e.seed)()<1/6)return 'gaoth';return GATE_SCHOOL[gateOf(e).theme]||'cloch';}
  // S1886 — the plants that mark a gate (Michael's B on #1164, plants-that-mark-a-gate.md): the ground tells you the gate. Each old gate
  // (not a fort, a lair, the Root or a great gate) keeps 6 to 10 plants of its condition's kind in a ring 20 to 80 m from its door (a
  // catastrophic gate's Gate Resin to 120 m), keyed <seed>:gp:<i> and laid from the seed alone, so they never hang on what has loaded (S533).
  // A failing or catastrophic gate's Greenmeadow: the ordinary herbs within 60 m stand ×1.3 (cosmetic). Picking one and entering its gate
  // within the hour teaches the plant (herbsKnown().read, the character's); its prompt then names the gate's condition and school.
  const GATE_HERB_OF={steady:'lichenbloom',failing:'gatelotus',catastrophic:'gateresin'};
  const GATE_HERB={lichenbloom:{cond:'steady',name:'Lichenbloom',kind:'graywort',seen:'a lichen in flower on the stone',r:80,price:12,
      effect:{type:'stamina',amount:25},known:'Restores 25 Stamina'},
    gatelotus:{cond:'failing',name:'Gatelotus',kind:'luibhuisce',seen:'a lotus blooming in dry grass',r:80,price:20,
      effect:{type:'hpRegen',rate:1.5,duration:60},known:'+1.5 HP/s regen for 60s'},
    gateresin:{cond:'catastrophic',name:'Gate Resin',kind:'credearg',seen:'a bead of resin weeping from bare stone',r:120,price:30,
      effect:{type:'hpRegen',rate:2,duration:60},known:'+2 HP/s regen for 60s'}};
  const SCHOOL_HUE={tine:'red',uisce:'blue',cloch:'brown',scath:'purple',solas:'gold',gaoth:'grey'};
  const GATE_MEADOW_R=60,GATE_MEADOW_K=1.3,GATE_READ_MIN=60;
  // the plants' HERB_DEF rows, zone 'gate' (no barrel, shop or gather quest draws them); the stand-in mesh is a kin herb's (the bodies builder's four come later)
  function ensureGateHerbs(){if(typeof HERB_DEF==='undefined'||HERB_DEF.lichenbloom)return;
    for(const k in GATE_HERB){const G=GATE_HERB[k],base=HERB_DEF[G.kind]||HERB_DEF.firemoss;
      HERB_DEF[k]=Object.assign({},base,{name:G.name,ico:'🌿',zone:'gate',glowInt:0,respawn:360,desc:`${G.seen[0].toUpperCase()+G.seen.slice(1)}.`,knownDesc:G.known,hiddenDesc:'',
        item:{name:G.name,ico:'🌿',type:'herb',effect:G.effect,buyPrice:G.price,sellMult:.6,weight:.1}});
      if(typeof PLANT_KIND!=='undefined'&&PLANT_KIND[G.kind])PLANT_KIND[k]=PLANT_KIND[G.kind];}
    /* S1896 — Caverglow (the page: 15, in no shop; eaten, Night Eye): picked from a lair's wall, never grown in the world */
    HERB_DEF.caverglow=Object.assign({},HERB_DEF.firemoss,{name:'Caverglow',ico:'🍄',zone:'gate',glowInt:0,respawn:null,desc:'Small caps that glow on a cave wall.',knownDesc:'Night Eye for 60s',hiddenDesc:'',
      item:{name:'Caverglow',ico:'🍄',type:'herb',effect:{type:'nightEye',s:1},buyPrice:15,sellMult:.6,weight:.1}});}
  ensureGateHerbs();
  // S1896 — Caverglow on a lair's way in (lairCaverglow, 52-dungeon-gen.js; drawn by gateThingsBuild): within touch of a patch, E picks it.
  // The named action: picked for good, by its id in worldState.picked (the world's, beside a picked door's), the patch gone, the herb in the bag
  function caverglowNear(){if(activeZoneId!=='dungeon'||typeof GATE_THINGS==='undefined')return null;let best=null,bd=TOUCH;
    for(const t of GATE_THINGS){if(t.kind!=='glow'||t.picked||t.floor!==currentFloor)continue;const d=Math.hypot(px-t.x,pz-t.z);if(d<=bd){bd=d;best=t;}}return best;}
  function pickCaverglow(t){if(!t||t.picked)return false;ensureGateHerbs();const item={...HERB_DEF.caverglow.item,qty:1,_typeKey:'caverglow'};
    if(!canCarry(item)){showMsg('Too heavy to carry!','#cc8844');return false;}
    t.picked=true;(worldState.picked||(worldState.picked={}))[t.id]=worldState.gameTimeAbsMinutes||0;
    if(t.group&&t.group.parent)t.group.parent.remove(t.group);bagAdd(item);skillUse('alchemy',plantPickMarks('caverglow'),t);if(typeof sndPick==='function')sndPick('caverglow');addLog('🍄','Picked Caverglow');showMsg('Picked Caverglow!','#8ff0d8');return true;}
  function gateHerbDoor(e){return !!(e&&e.seed!=null&&!e.wet&&!e.lairDoor&&!e.root&&!e.great&&!e.tutorial&&e.kind!=='fort_door'&&!(typeof e.interior==='string'&&e.interior.startsWith('fort_'))&&e.x!=null);}
  // the ring's centre, from the door's own record: a generated gate's spot, a home gate's spot through its zone's anchor (placeDoor's mapping,
  // before it steps off a road or a pad, which reads what has loaded)
  function gateHerbAt(e){if(e.zone==='gen')return [e.x,e.z];try{const an=ZONE_ANCHOR[e.zone]||ZONE_ANCHOR.overworld;return [an.x()+(e.x-an.local)*an.scale,an.z()+(e.z-an.local)*an.scale];}catch(err){return null;}}
  function gateHerbCond(e){const W=GATE_CONDS.includes(e.cond)?e.cond:null;return W||gateCondRoll(e.seed);}
  // every old gate whose ring could reach (x0..x1, z0..z1): its own cell and the eight round it, read through getCell
  function gatesNear(x0,z0,x1,z1,pad){const out=[],[ci,cj]=cellOf((x0+x1)/2,(z0+z1)/2);
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const c=getCell(ci+di,cj+dj);if(!c||!c.doors)continue;
      for(const e of c.doors){if(!gateHerbDoor(e))continue;const at=gateHerbAt(e);if(!at||at[0]<x0-pad||at[0]>x1+pad||at[1]<z0-pad||at[1]>z1+pad)continue;out.push(e);}}
    return out;}
  // a gate's ring, from its seed: each plant tries four spots and takes the first on dry land (four draws each, so one refused moves no other)
  function gateRing(e){const cond=gateHerbCond(e),type=GATE_HERB_OF[cond],G=GATE_HERB[type],r=seededRng('gateherb',e.seed),n=6+Math.floor(r()*5),out=[],[ex,ez]=gateHerbAt(e)||[e.x,e.z];
    for(let i=0;i<n;i++){let pick=null;
      for(let t=0;t<4;t++){const a=r()*Math.PI*2,d=20+r()*(G.r-20),x=ex+Math.cos(a)*d,z=ez+Math.sin(a)*d;if(pick)continue;
        const h=worldH(x,z);if(h<1.0)continue;pick={i,at:[x,z,h]};}
      if(pick)out.push(pick);}
    return {type,cond,school:gateSchool(e),pts:out,x:ex,z:ez};}
  function spawnGateHerbs(ch){if(typeof HERB_DEF==='undefined')return;ensureGateHerbs();
    const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK,x1=x0+CHUNK,z1=z0+CHUNK;let gates;try{gates=gatesNear(x0,z0,x1,z1,GATE_HERB.gateresin.r+2);}catch(err){return;}
    for(const e of gates){const R=gateRing(e);
      for(const p of R.pts){const [x,z,h]=p.at;if(x<x0||x>=x1||z<z0||z>=z1)continue;
        const def=HERB_DEF[R.type],g=new THREE.Group();g.position.set(x,h,z);
        const rec={id:`${e.seed}:gp:${p.i}`,x,z,type:R.type,def,g,gl:{intensity:0,parent:null},harvested:false,respawnT:0,ph:Math.random()*Math.PI*2,
          gate:{seed:e.seed,cond:R.cond,school:R.school}};
        ZONES.world.herbs.push(rec);ch.herbs.push(rec);}
      if(R.cond!=='steady')for(const h of ch.herbs){if(h.gate||h.bed)continue;if(Math.hypot(h.x-R.x,h.z-R.z)<GATE_MEADOW_R)h.gm=GATE_MEADOW_K;}}}
  // what the prompt calls a herb: a gate's plant by what it looks like, until you have learnt it, then by its name and what it says
  function herbPromptName(h){if(!h||!h.gate)return h&&h.def?h.def.name:'';const G=GATE_HERB[h.type];if(!G)return h.def.name;
    const hue=SCHOOL_HUE[h.gate.school]||'pale',S=typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[h.gate.school];
    if(gateHerbRead(h.type))return `${G.name}, ${hue}: a ${G.cond} gate of ${S?S.name:'no school'} is near`;
    const w=G.seen.split(' ');return `the ${hue} ${w.slice(1).join(' ')}`;}
  function gateHerbRead(type){const K=herbsKnown();return !!(K.read&&K.read[type]);}
  // S1887 — what reading gives (the page): once you know the plant of a gate's condition, its map entry and card say the condition and school
  function gateReadLine(e){try{if(!gateHerbDoor(e))return '';const cond=gateHerbCond(e);if(!gateHerbRead(GATE_HERB_OF[cond]))return '';
    const s=gateSchool(e),S=typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[s];return ` · ${cond}, of ${S?S.name:s}`;}catch(err){return '';}}
  // the named actions (co-op rules): a gate's plant picked, and its meaning learnt; both the character's (herbsKnown is in SS_CHAR_WS)
  function gateHerbPicked(h){if(!h||!h.gate)return;herbsKnown().gatePick={seed:h.gate.seed,type:h.type,at:worldState.gameTimeAbsMinutes||0};}
  function learnGateRead(type){const K=herbsKnown(),R=K.read||(K.read={});if(R[type])return false;R[type]=1;return true;}
  function gateReadOnEnter(portal){if(!portal||portal.seed==null)return false;const K=herbsKnown(),P=K.gatePick;if(!P||P.seed!==portal.seed)return false;
    if((worldState.gameTimeAbsMinutes||0)-P.at>GATE_READ_MIN)return false;delete K.gatePick;const G=GATE_HERB[P.type];if(!G||!learnGateRead(P.type))return false;
    showMsg(`${G.name} grows by a ${G.cond} gate, coloured by its school. You will know it again.`,'#c8b878');return true;}
  function carvingPool(school,tier){const ws=WORDS.filter(w=>w.school===school);
    for(let t=Math.max(1,Math.min(3,tier));t>=1;t--){const [a,b]=CARVE_POOL[t-1];const p=ws.filter(w=>w.intReqs[0]>=a&&w.intReqs[0]<=b);if(p.length)return p;}return ws;}
  function carvingTable(){if(_carvings)return _carvings;if(!RV.ready)routeWorld();
    const T={},isles={},places=[];
    for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){if(!isLandCell(i,j))continue;const c=getCell(i,j);if(!c||!c.doors)continue;const nat=nationKeyOf(i,j);const I=isles[nat]||(isles[nat]={doors:[],count:{}});
      if(c.home){for(const e of c.doors){const w=SIGIL_PLACEMENTS[e.seed];if(w){I.count[w]=(I.count[w]||0)+1;places.push({D:{seed:e.seed,word:w},e});}}continue;}
      for(const e of c.doors){if(e.wet||e.lairDoor||e.root||!(e.sigil||e.kind==='fort_door')||T[e.seed])continue;
        const school=gateSchool(e),tier=worldTierAt(e.x,e.z),pool=carvingPool(school,tier),r=seededRng('carve',e.seed);
        const D={seed:e.seed,school,tier,pool:pool.map(w=>w.id),word:pool[Math.floor(r()*pool.length)].id,h:r()};T[e.seed]=D;I.doors.push(D);places.push({D,e});I.count[D.word]=(I.count[D.word]||0)+1;}}
    for(const nat in isles){const I=isles[nat];I.doors.sort((a,b)=>a.h-b.h||a.seed-b.seed);
      for(const w of WORDS){if(I.count[w.id])continue;
        const spare=I.doors.filter(D=>D.school===w.school&&I.count[D.word]>1);const D=spare.find(D=>D.pool.includes(w.id))||spare[0];if(!D)continue;
        I.count[D.word]--;D.word=w.id;D.moved=true;I.count[w.id]=1;}}
    _carvings={bySeed:T,isles,places};return _carvings;}
  // S1632 — the carvings by place (words-and-the-mouth-build.md, "Súil by choice" and "The hermits"): every carved door from the table,
  // read through getCell and the seed, never the loaded CELLS (the S533 rule). The carvings of a word (or of any of a set of words)
  // within `max` metres of x,z, nearest first: {seed,word,x,z,name,d}.
  function carvingsNear(x,z,max,words){const out=[];for(const {D,e} of carvingTable().places){if(words&&!words.includes(D.word))continue;
      const p=dungeonWorldPos[D.seed]||e,d=Math.hypot(p.x-x,p.z-z);if(d>max)continue;
      out.push({seed:D.seed,word:D.word,x:p.x,z:p.z,d,name:e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'an old gate')});}
    return out.sort((a,b)=>a.d-b.d||a.seed-b.seed);}
  function nearestCarvingOf(word,x,z,max){return carvingsNear(x,z,max==null?2600:max,[word])[0]||null;}
  // the hermits (Old Blood, in camps): *Do you know the old words?* names, once a hermit, one word you lack whose carving lies within
  // 2,600 m of the camp, drawn by the camp's site id, and the nearest gate that carries it, marked on the map as a rubbing marks it
  // (worldState.rubbings). Saved as register.hermits[siteId]; asked again, the hermit repeats it. With none near, the topic says so and
  // nothing is spent. Free: a stranger's gift.
  const CARVE_REACH=2600; /* the rubbing's reach: the hermits' and Súil's searches */
  function hermitWord(site){const R=worldState.register||(worldState.register={}),H=R.hermits||(R.hermits={});
    if(H[site.id]){const g=nearestCarvingOf(H[site.id],site.x,site.z,CARVE_REACH);return {word:H[site.id],gate:g,again:true};}
    const lack=WORDS.filter(w=>!knownWords[w.id]).map(w=>w.id),near=carvingsNear(site.x,site.z,CARVE_REACH,lack);
    const ws=[...new Set(near.map(c=>c.word))].sort();if(!ws.length)return null;
    const word=ws[Math.floor(seededRng('hermit',site.id)()*ws.length)],gate=near.find(c=>c.word===word);
    H[site.id]=word;(worldState.rubbings||(worldState.rubbings={}))[gate.seed]=gate.name;return {word,gate};}
  function hermitWordsTopics(site){return [{label:'Do you know the old words?',quest:true,fn:()=>{const h=hermitWord(site);
    if(!h)return 'None you lack, not this side of the water.';const w=WORD_BY[h.word],g=h.gate;
    if(!g)return `${w.nameIr}. I told you. The stone that holds it is further than I walk now.`;
    return `${w.nameIr}. ${w.nameEn}, in your tongue. It is cut in ${g.name}, ${compassWord(g.x-site.x,g.z-site.z)} of here.${h.again?'':' Your map has it now.'}`;}}];}
  // the word carved behind a door (its seed), or null; a legacy dungeon's is SIGIL_PLACEMENTS'
  function gateCarving(seed){if(SIGIL_PLACEMENTS[seed])return SIGIL_PLACEMENTS[seed];const D=carvingTable().bySeed[seed];return D?D.word:null;}
  // S1633 — the Weaver's Eye's search (words-and-the-mouth-build.md, "Súil by choice": "the cells within 2,600 m, read through getCell and
  // the door's seed, never sigilDoors() over loaded CELLS"): the nearest unread carving within the rubbing's reach, from the carvings by
  // place, so the compass can't turn with what has loaded. Súil's search runs once a cast and keeps its answer for the cast (_suilCast,
  // keyed by the cast's end); the Weaver's shuttle, carried, looks again each frame. Was: the nearest unread sigil or fort door among the
  // loaded cells, carved or not.
  let _suilCast=null;
  function nearestUnreadCarving(x,z){const read=worldState.sigilsRead||{},c=carvingsNear(x,z,CARVE_REACH).find(c=>!read[c.seed]);return c?{x:c.x,z:c.z,name:c.name,seed:c.seed}:null;}
  // S2054 — Súil by choice (words-and-the-mouth-build.md, "Súil by choice"): once you hold Súil you may name one of the 24 words for it
  // to seek (`setSeek`, a named action; saved as register.seek, the character's). While the sought word is below Mastery (held or not),
  // a cast points at the nearest door carved with it within the rubbing's reach, read or not, so you go back for the second touch and
  // for Mastery. Unset, or the word at Mastery, it points at the nearest unread carving as before. With none within reach the eye says
  // so and points at the nearest unread carving instead. A new choice is searched at once; otherwise the answer is kept for the cast.
  function setSeek(id){if(id!=null&&!WORD_BY[id])return false;if(!knownWords.suil_fiodora)return false;
    const R=worldState.register||(worldState.register={});R.seek=id||null;_suilCast=null;return true;}
  function seekWord(){const R=worldState.register,s=R&&R.seek;return s&&WORD_BY[s]&&(knownWords[s]||0)<3?s:null;}
  function suilSearch(x,z){const s=seekWord();
    if(s){const c=nearestCarvingOf(s,x,z,CARVE_REACH);if(c)return {x:c.x,z:c.z,name:c.name,seed:c.seed,word:s};
      if(typeof showMsg==='function')showMsg(`The eye finds nothing of ${WORD_BY[s].nameIr} this side of the water.`,'#a0c8ff');}
    return nearestUnreadCarving(x,z);}
  function nearestSigilDoor(){if(typeof fxOn==='function'&&fxOn('seamsight')){const u=SPELL_FX.seamsight;if(!_suilCast||_suilCast.until!==u)_suilCast={until:u,d:suilSearch(px,pz)};return _suilCast.d;}
    return nearestUnreadCarving(px,pz);}
  function onMasteryTouch(spellId){const seed=(typeof activePortal!=='undefined'&&activePortal&&activePortal.seed)||(typeof curPortal!=='undefined'&&curPortal&&curPortal.seed)||(typeof currentPortal!=='undefined'&&currentPortal&&currentPortal.seed)||null;if(seed!=null)(worldState.sigilsRead||(worldState.sigilsRead={}))[seed]=spellId;worldState.masteries=(worldState.masteries||0)+1;gateStoneDue(seed);}
  // S1734 — the first lesser gate you clear (its sigil read) whose condition is failing or catastrophic gives the gate stone, a figurehead
  function gateStoneDue(seed){try{const P=(typeof activePortal!=='undefined'&&activePortal)||(typeof curPortal!=='undefined'&&curPortal)||(typeof currentPortal!=='undefined'&&currentPortal)||null;
    if(seed==null||!P||P.tutorial||(typeof greatSchoolOf==='function'&&greatSchoolOf(P)))return false;const W=(typeof WORLD_DUNGEONS!=='undefined'&&WORLD_DUNGEONS.find(e=>e.seed===seed))||{};
    const c=W.cond||(typeof gateCondRoll==='function'?gateCondRoll(seed):'steady');return (c==='failing'||c==='catastrophic')&&grantHead('stone');}catch(e){return false;}}
  function rubbingTopics(site){const d=nearestSigilDoorFrom(site);if(!d)return [];const price=60;return [{label:`Buy a rubbing of a warm stone (${price} gold)`,quest:true,fn:()=>{if(gold<price)return `A rubbing is ${price} gold. We have to send someone to take it.`;gold-=price;updateHUD();const cw=WORD_BY[gateCarving(d.seed)];if(typeof bagAdd==='function')bagAdd({name:`Rubbing: ${d.name}${cw?' — '+cw.nameIr:''}`, /* S1632 — the gate and its word */ico:'📜',type:'rubbing',seed:d.seed,gate:d.name,weight:.2,sellMult:.3,buyPrice:price,qty:1});return `Taken from ${d.name}, ${compassWord(d.x-site.x,d.z-site.z)} of here. Read it and your map will remember where.`;}}];}
  function nearestSigilDoorFrom(site){let best=null,bd=1e9;const read=worldState.sigilsRead||{},rub=worldState.rubbings||{};for(const e of sigilDoors()){if(read[e.seed]||rub[e.seed])continue;const p=dungeonWorldPos[e.seed]||{x:e.x,z:e.z};const d=Math.hypot(p.x-site.x,p.z-site.z);if(d<bd&&d<2600){bd=d;best={x:p.x,z:p.z,name:e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'an old gate'),seed:e.seed};}}return best;}
  // canonical names for generated gates, in the cell's own tongue
  const GATE_WORDS={ruins:['Barrow','Hollow','Tomb','Crypt','Vault'],goblin:['Warren','Den','Burrow','Hole','Nest'],haunted:['Crypt','Sepulchre','Mound','Silence','Deep'],cave:['Cave','Hollow','Mouth','Cleft','Undercroft'],fort:['Hold','Keep','Bastion','Watch','Gate'],elemental:['Furnace','Well','Cistern','Forge','Kiln'],undead:['Ossuary','Charnel','Grave','Barrow','Catacomb'],forest:['Root','Hollow','Bower','Warren','Nest'],deep:['Wound','Scar','Pit','Silence','Seam']};
  function canonicalGateName(e,cell){const words=GATE_WORDS[e.theme]||GATE_WORDS.cave;const rr=cellRng(e.seed%9973,e.seed%7919,3);const w=words[Math.floor(rr()*words.length)];const n=genName(rr,cell.reg||'irish');const q=rr();return q<.35?`${n} ${w}`:q<.6?`The ${w} of ${n}`:q<.8?`${n}'s ${w}`:`The ${['Old','Cold','Black','Broken','Sunken','Grey'][Math.floor(rr()*6)]} ${w}`;}
  function siteCreatures(S,list){ // zone enemies that belong to a site; removed with it
    S.creatures=S.creatures||[];if(worldState.lairs&&worldState.lairs[S.site.id]){S._deadMarked=true;return;} /* S695 — a site's beasts die once (markLairDead): only the glade checked, and then raised them anyway */
    for(const [name,x,z,alert] of list){const fid=S.site.id+':foe:'+S.creatures.length; /* S479 — a site's foe is its site and index (co-op rules) */ const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,name,typeof pickVariant==='function'?pickVariant(name,tierLevel(worldTierAt(x,z)),'normal',seededRng('variant',fid)):null),fid);if(e.locked){e.locked=false;if(e.mesh)e.mesh.visible=true;} /* v80 — a lair's beast is there whatever your level */ e.alert=!!alert;e.homeX=x;e.homeZ=z;e._site=S.site.id;ZONES.world.enemies.push(e);S.creatures.push(e);}
    if(typeof foeElitePack==='function')foeElitePack(S.creatures,S.site.id,worldTierAt(S.site.x,S.site.z)); /* S2855 — one elite in a tier 3 or 4 camp of three or more, on the site's stream (foes and bosses B) */
  }
  function siteChest(S,x,z,mult,name){const y=worldH(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=Math.atan2(S.site.x-x,S.site.z-z);const {lid}=buildChestShell(g,1.8,0x4a3018);S.group.add(g); // S259 — the kit's chest (S198), the old box's size, its lid on the hinge; a group, so the bake leaves it whole
    /* S700 — a site's chest (a lair's Hoard, a camp's Takings) rolls until you first take from it; from then its items are kept in
       worldState.siteChests[site] (keepSiteChest, from takeLootItem), so what you take stays taken. It was built full again each time
       its site was (a walk out of range and back), on the same day the same goods. */
    const kept=worldState.siteChests&&worldState.siteChests[S.site.id];
    let items=kept||(typeof rollContainerLoot==='function'?rollContainerLoot('treasure',mult,null,1,S.site.id+':chest:'+lootDay(),worldTierAt(S.site.x,S.site.z)):[])||[];if(!kept){if(!items.length)items.push({name:'Old Gold',ico:'🪙',type:'misc',weight:.5,sellMult:1,buyPrice:80,qty:1});items.forEach(it=>{if(it.qty==null)it.qty=1;});}
    const ch={id:S.site.id+':chest',x,z,y:y+.3,name,displayName:name,items,zone:'world',kind:'chest',g,lid,opened:!!kept,_site:S.site.id,_keepSite:S.site.id};if(typeof ZONE_CORPSES!=='undefined')ZONE_CORPSES.push(ch);S.chest=ch;return ch;}
  // S545 — the glade's look alone, on the builder's own rolls in its order (pr is rolled and the pond stamped first, so the
  // reeds and the log stand on the bowl): H(x,z) is the ground. buildGlade places it in the world, poiPreview on a stage.
  function gladeGeoParts(r,cx,cz,y,pr,pad,H){
  // reeds, a fallen log, big trees at the edge. S215 — in detail (H.5, Michael's A): clumps of reed blades and cattails,
    // a barked log with cut ends, stubs, moss and mushrooms, lily pads on the water; the old cones and cylinder the distant copy
    const hi=[],lo=[],C=x=>new THREE.Color(x),add=(A,geo,col,x,yy,z,rx,ry,rz,sx,sy,sz)=>A.push({geo,color:C(col),x,y:yy,z,rx,ry,rz,sx,sy,sz});
      for(let i=0;i<14;i++){const a=r()*Math.PI*2,rr=pr+1+r()*3;const x=Math.cos(a)*rr,z=Math.sin(a)*rr,hy=H(cx+x,cz+z)-y,h=1.6+r()*.8;
        add(lo,new THREE.ConeGeometry(.12,h,4),0x6a8a3a,x,hy+.7,z);
        const nb=13+Math.floor(r()*7);for(let k=0;k<nb;k++){const ba=r()*Math.PI*2,bl=h*(.55+r()*.5),lean=.08+r()*.22,g0=C(0x5a7a30).lerp(C(0x9aa04a),r());
          add(hi,SK.cone(.045,bl,3),g0.getHex(),x+Math.cos(ba)*.2,hy+bl/2-.05,z+Math.sin(ba)*.12,Math.sin(ba)*lean,ba,-Math.cos(ba)*lean,1,1,.35);}
        const nc=1+Math.floor(r()*3);for(let k=0;k<nc;k++){const ox=(r()-.5)*.25,oz=(r()-.5)*.25,sh=h*(.8+r()*.35);add(hi,SK.cyl(.012,.014,sh,5),0x7a8a40,x+ox,hy+sh/2-.05,z+oz);
          add(hi,SK.cyl(.05,.05,.24,8),0x5a381c,x+ox,hy+sh-.12,z+oz);add(hi,SK.cyl(.004,.008,.12,4),0x8a7a50,x+ox,hy+sh+.06,z+oz);}}
      // the fallen log, built along x and turned where it lies
      const ly=r()*3,lx=pr+5,lh=H(cx+lx,cz)-y;
      const lg=(geo,col,x,yy,z,rx,ry,rz,sx,sy,sz)=>{geo.scale(sx||1,sy||1,sz||1);geo.rotateZ(rz||0);geo.rotateY(ry||0);geo.rotateX(rx||0);geo.translate(x,yy,z);geo.rotateY(ly);geo.translate(lx,lh+.4,0);hi.push({geo,color:C(col)});};
      lg(SK.bumpy(SK.cyl(.4,.5,5,14,6),.035,17,9),0x4a3018,0,0,0,0,0,Math.PI/2);
      for(const sd of [1,-1]){lg(SK.cyl(sd>0?.37:.47,sd>0?.37:.47,.02,14),0xa8844e,sd*2.505,0,0,0,0,Math.PI/2);for(let k=1;k<4;k++)lg(SK.torus((sd>0?.37:.47)*k/4,.012,3,14),0x7a5a30,sd*2.52,0,0,0,Math.PI/2,0);}
      lg(SK.cyl(.08,.12,.6,7),0x4a3018,.6,.45,.1,.3,0,-.4);lg(SK.cyl(.06,.09,.45,7),0x4a3018,-1.3,.2,-.4,-1.1,0,.2);
      for(let k=0;k<5;k++)lg(SK.ball(.22+r()*.12,8,5),C(0x3e5a24).lerp(C(0x6a8a34),r()).getHex(),-1.8+k*.9,.38,(r()-.5)*.3,0,0,0,1.3,.35,1);
      for(let k=0;k<4;k++){const mx=-.5+k*.22+r()*.1,mz=.44+r()*.06,ms=.7+r()*.6;lg(SK.cyl(.02*ms,.026*ms,.12*ms,6),0xe8dcc0,mx,-.05+.06*ms,mz);lg(SK.ball(.06*ms,8,5,0,Math.PI*2,0,Math.PI/2),0xb08858,mx,-.05+.12*ms,mz);}
      {const g2=new THREE.CylinderGeometry(.4,.5,5,7);g2.rotateZ(Math.PI/2);g2.rotateY(ly);lo.push({geo:g2,color:C(0x4a3018),x:lx,y:lh+.4,z:0});}
      // lily pads and a few flowers near the bank
      for(let i=0;i<9;i++){const a=r()*Math.PI*2,rr=pr*(.45+r()*.45);const ps=.35+r()*.3;add(hi,new THREE.CylinderGeometry(ps,ps,.02,12,1,false,.3,Math.PI*2-.6),C(0x3a6a2a).lerp(C(0x5a8a3a),r()).getHex(),Math.cos(a)*rr,-.73,Math.sin(a)*rr,0,r()*6.28,0);
        if(r()<.35)add(hi,SK.cone(.09,.1,6),0xf0e0e8,Math.cos(a)*rr+.1,-.66,Math.sin(a)*rr);}
      const hiG=mergeParts(hi),loG=mergeParts(lo);
    const trees=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2+r()*.4,rr=pad-9+r()*5;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;trees.push({x,z,h:H(x,z),ry:r()*6.28});}
    return {hi:hiG,lo:loG,trees};}
  function buildGlade(S,site,r){
    const {group,sol}=S;const cx=site.x,cz=site.z;const pad=site.pad;const y=worldH(cx,cz);
    // the pond: a bowl stamp under a water disc
    const pr=11+r()*4;addStamp({id:'pond_'+site.id,kind:'pond',x:cx,z:cz,r:pr,blend:7,y:y-2.0});
    const water=new THREE.Mesh(new THREE.CircleGeometry(pr+2,28),new THREE.MeshLambertMaterial({color:0x4a8ab0,transparent:true,opacity:.75}));water.rotation.x=-Math.PI/2;water.position.set(cx,y-.75,cz);water.userData.noBake=true;group.add(water);
    ZONES.world.platforms.push({x0:cx-pr,x1:cx+pr,z0:cz-pr,z1:cz+pr,y:y-.85,site:site.id,shallow:true});
    const gp=gladeGeoParts(r,cx,cz,y,pr,pad,worldH);poiLod(group,gp.hi,gp.lo,cx,y,cz); /* S545 — the look, split out for the inspector */
    sol.push({cx:cx+pr+5,cz,rx:2.5,rz:.5});
    const trees=new THREE.InstancedMesh(PROTO.broadleaf,SCATTER_MAT,10);const mm=new THREE.Matrix4();for(let i=0;i<10;i++){const T=gp.trees[i];mm.compose(new THREE.Vector3(T.x,T.h,T.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),T.ry),new THREE.Vector3(1.4,1.5,1.4));trees.setMatrixAt(i,mm);trees.setColorAt(i,new THREE.Color(.9,1,.9));sol.push({cx:T.x,cz:T.z,rx:.5,rz:.5});}trees.instanceMatrix.needsUpdate=true;trees.userData.noBake=true;group.add(trees);
    // herbs: a hotspot ring of 18 around the water
    if(typeof HERB_DEF!=='undefined'){const biome=dominantRegion(cx,cz).r.biome;const isle=typeof herbIsleAt==='function'?herbIsleAt(cx,cz):null;const cands=herbCandidates(biome,'water',isle).concat(herbCandidates(biome,'tree',isle));if(cands.length){for(let i=0;i<18;i++){const a=r()*Math.PI*2,rr=pr+2.5+r()*8;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;const type=cands[Math.floor(r()*cands.length)][0];const def=HERB_DEF[type];const g=new THREE.Group();g.position.set(x,worldH(x,z),z);const h={id:S.site.id+':herb:'+i,x,z,type,def,g,gl:{intensity:0,parent:null},harvested:false,respawnT:0,ph:r()*6.28};ZONES.world.herbs.push(h);(S.herbs=S.herbs||[]).push(h); /* S514 — its id */}
        /* S719 — a dead lair’s glade grows a second ring of 18 (#227 B), on a stream of its own so that no roll of the glade's moves */
        if(gladeDoubled(site)){const g2=seededRng('glade',site.id);for(let i=18;i<36;i++){const a=g2()*Math.PI*2,rr=pr+2.5+g2()*8;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;const type=cands[Math.floor(g2()*cands.length)][0];const def=HERB_DEF[type];const g=new THREE.Group();g.position.set(x,worldH(x,z),z);const h={id:S.site.id+':herb:'+i,x,z,type,def,g,gl:{intensity:0,parent:null},harvested:false,respawnT:0,ph:g2()*6.28};ZONES.world.herbs.push(h);S.herbs.push(h);}}
      // instance them onto a chunk-less mesh owned by the settlement
      const byType={};S.herbs.forEach(h=>(byType[h.type]||(byType[h.type]=[])).push(h));for(const type in byType){const geo=herbGeoFor(type,HERB_DEF[type]);if(!geo)continue;const list=byType[type];herbIM(type,geo,list,group,h=>worldH(h.x,h.z));}}}
    // creatures at the water
    if(worldState.lairs&&worldState.lairs[site.id]){S.creatures=[];S._deadMarked=true;} // v80 — a lair's beast dies once
    const cl=[];const biome=dominantRegion(cx,cz).r.biome;const beast=biome==='tundra'?'Snow Wolf':biome==='fen'||biome==='swamp'?'Bog Crawler':'Boar';for(let i=0;i<3+Math.floor(r()*3);i++){const a=r()*Math.PI*2,rr=pr+4+r()*10;cl.push([i%3===2?'Wolf':beast,cx+Math.cos(a)*rr,cz+Math.sin(a)*rr,false]);}siteCreatures(S,cl);
  }
  function buildShrine(S,site,r){
    const {group,sol}=S;const cx=site.x,cz=site.z;const y=worldH(cx,cz);const c=x=>new THREE.Color(x);const parts=[];
    parts.push({geo:new THREE.CylinderGeometry(6.5,6.8,.5,24),color:c(0xd8d0c0),y:.25},{geo:new THREE.CylinderGeometry(5.8,6.0,.4,24),color:c(0xe0d8c8),y:.7});
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const x=Math.cos(a)*5.0,z=Math.sin(a)*5.0;parts.push({geo:new THREE.CylinderGeometry(.32,.36,4.2,10),color:c(0xe8e0d0),x,z,y:2.9},{geo:new THREE.BoxGeometry(.9,.3,.9),color:c(0xe8e0d0),x,z,y:5.15},{geo:new THREE.CylinderGeometry(.45,.5,.25,10),color:c(0xd8d0c0),x,z,y:1.0});sol.push({cx:cx+x,cz:cz+z,rx:.4,rz:.4});}
    const god=godOf(site);parts.push({geo:new THREE.TorusGeometry(5.2,.3,6,24),color:c(0xe0d8c8),y:5.35,rx:Math.PI/2},{geo:new THREE.CylinderGeometry(.9,1.1,1.1,10),color:c(0xd0c8b8),y:1.45},{geo:new THREE.BoxGeometry(1.6,.12,1.0),color:c(0xe8e0d0),y:2.05});
    const m=poiLod(group,shrineGeoHi(),mergeParts(parts),cx,y,cz); // S204 — fluted columns, bases and capitals, a moulded altar
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.22,.6,6),new THREE.MeshBasicMaterial({color:0xfff0b0}));flame.position.set(cx,y+2.45,cz);flame.userData.noBake=true;group.add(flame);const l=regLight(0xfff0c0,1.4,12,site.id);l.position.set(cx,y+2.8,cz);
    sol.push({cx,cz,rx:.6,rz:.6});S.altar={x:cx,z:cz};S.god=god;if(godShrineOwner(god)===site.id)site.name=`Shrine of ${god.name}`;
    { // the steps and the floor are footholds: two rings, then the dais
      ZONES.world.platforms.push({x0:cx-7.4,x1:cx+7.4,z0:cz-7.4,z1:cz+7.4,y:y+.5,shrine:site.id},{x0:cx-6.4,x1:cx+6.4,z0:cz-6.4,z1:cz+6.4,y:y+.9,shrine:site.id});
      const dome=new THREE.Mesh(new THREE.SphereGeometry(5.6,20,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:god.tint,side:THREE.DoubleSide}));dome.position.set(cx,y+5.4,cz);dome.castShadow=true;dome.userData.noBake=true;group.add(dome);S._domeSep=true;}
    // a low ring of steps for the pad edge
    for(let i=0;i<3;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(7.2+i*.9,7.4+i*.9,.22,28),new THREE.MeshLambertMaterial({color:0xcfc7b8}));s.position.set(cx,y-i*.2,cz);group.add(s);}
  }
  // S338 (Michael's A on #60) — the Boon of Renewal: health, stamina and mana each come back half a point a second while
  // it lasts (a Mild tonic's rate, over the boon's whole span); the main loop reads it beside the regen tonics
  const GODS=[{key:'muir',name:'An Mhuir',en:'the Sea',boon:{type:'swiftness',mult:1.25,label:'the Boon of the Road'},tint:0x7a9ab0},{key:'speir',name:'An Spéir',en:'the Sky',boon:{type:'regen',mult:1,rate:RENEWAL_RATE,label:'the Boon of Renewal'},tint:0xa8b8d0},{key:'beithigh',name:'Na Beithígh',en:'the Beasts',boon:{type:'meleeDmg',mult:1.2,label:'the Boon of the Arm'},tint:0x8a7a5a},{key:'cloch',name:'An Chloch',en:'the Stone',boon:{type:'warding',mult:.75,label:'the Boon of Stone'},tint:0x8a8478},{key:'teallach',name:'An Teallach',en:'the Hearth',boon:{type:'spellCost',mult:.7,label:'the Boon of the Mind'},tint:0xb8946a},{key:'fiodoir',name:'An Fíodóir',en:'the Weaver',boon:null,tint:0xc8b8d8}];
  // S978 — one shrine bears its god's name: the first of that god's shrines in the grid's order, the same whatever has loaded.
  // Any other keeps the unique name the naming pass gave it (uniqueSiteNames, S756); its god is still in its prayer and dome.
  // Two built cells had made two *Shrine of Na Beithígh* (QA, 15 Oct, `bridgenames`).
  let GOD_SHRINE=null;
  function godShrineOwner(god){if(!GOD_SHRINE){GOD_SHRINE=new Map();for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j).sites.forEach(t=>{if(t.kind!=='shrine')return;const n=godOf(t).name;if(!GOD_SHRINE.has(n))GOD_SHRINE.set(n,t.id);});}
    return GOD_SHRINE.get(god.name);}
  function godOf(site){const h=String(site.id).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,13);return GODS[h%GODS.length];}
  const SHRINE_BOONS=[{type:'swiftness',mult:1.25,label:'the Boon of the Road'},{type:'warding',mult:.75,label:'the Boon of Stone'},{type:'regen',mult:1,rate:RENEWAL_RATE,label:'the Boon of Renewal'},{type:'meleeDmg',mult:1.2,label:'the Boon of the Arm'},{type:'spellCost',mult:.7,label:'the Boon of the Mind'}];
  function shrinePrompt(){{const fa=festActPrompt();if(fa)return fa;} /* S2324 — the festival's act */{const bp=buttsPrompt();if(bp)return bp;} /* S2337 — the butts' mark */{const fp=fairRingPrompt();if(fp)return fp;} /* S2346 — the Strait Fair's ring */{const cp=erCartPrompt();if(cp)return cp;} /* S1947 — the stuck cart, at the shrine's hook in the world's prompt */for(const S of SETTLE.values()){if(S.site.kind!=='shrine'||!S.altar)continue;if(Math.hypot(px-S.altar.x,pz-S.altar.z)<2.6)return `Press 'E' to pray to ${S.god?S.god.name+', '+S.god.en:'the altar'}`;}return null;}
  // S497 — on its god's own day (calDay, the calendar's week) a shrine's boon lasts twice as long, two days; the once a day stays
  function shrineInteract(){if(festActInteract())return true; /* S2324 */if(buttsInteract())return true; /* S2337 */if(fairRingInteract())return true; /* S2346 */if(erCartInteract())return true; /* S1947 — the stuck cart */for(const S of SETTLE.values()){if(S.site.kind!=='shrine'||!S.altar)continue;if(Math.hypot(px-S.altar.x,pz-S.altar.z)>=2.6)continue;
    const st=worldState.shrines||(worldState.shrines={});const abs=worldState.gameTimeAbsMinutes||0;if(st[S.site.id]&&abs-st[S.site.id]<1440){const er=erPrayerAt(S);showMsg(er||'The altar is quiet. Come back tomorrow.',er?'#e8d8a0':'#c8b880');return true;} /* S1817 — a carried prayer is said on a quiet day too */
    st[S.site.id]=abs;PHP=effMaxHP();mana=effMaxMana();if(typeof stamina!=='undefined')stamina=effMaxStamina();updateHUD();
    const b=(S.god&&S.god.boon)||SHRINE_BOONS[Math.floor(seededRng('boon',S.site.id+':'+Math.floor(abs/1440))()*SHRINE_BOONS.length)]; /* S679 — the boon rolls on the shrine and the day (co-op rules), not Math.random */if(S.god&&!S.god.boon){const d=nearestSigilDoorFrom(S.site);if(d&&typeof bagAdd==='function'){bagAdd({name:`Rubbing: ${d.name}`,ico:'📜',type:'rubbing',seed:d.seed,gate:d.name,weight:.2,sellMult:.3,buyPrice:60,qty:1});showMsg(`You are restored. The Weaver leaves a rubbing on the altar: ${d.name}.`,'#e8d8a0');}else showMsg('You are restored.','#e8d8a0');}
    else{const own=!!(S.god&&typeof isGodsDay==='function'&&isGodsDay(S.god.key,abs));if(typeof _applyBuff==='function')_applyBuff({type:b.type,mult:b.mult,rate:b.rate,duration:(own?3600:1800)*(cloakOn('pilgrim')?1.25:1)/* S552 — pilgrim's grey */,label:b.label,col:'#e8d8a0'});showMsg(own?`It is ${calDay(abs).day.name}. You are restored, and carry ${b.label} two days.`:`You are restored, and carry ${b.label} until tomorrow.`,'#e8d8a0');}if(typeof addLog==='function')addLog('⛩',`Prayed at ${S.site.name}: ${b.label}.`);altarVerse(S); /* S792 — the name under the altar, once a shrine */{const er=erPrayerAt(S);if(er)setTimeout(()=>showMsg(er,'#e8d8a0'),2400);} /* S1817 — the errand's prayer, after the boon's line */if(typeof sfxTone==='function')sfxTone(660,660,.6,.15);return true;}
    return false;}
  // S545 — the lair's look alone (the rock heap with its cave mouth, and the bones), on the builder's rolls in its order
  function lairGeoParts(r,cx,cz,H){const c=x=>new THREE.Color(x);const parts=[];
    const stone=c(0x5a5650);for(let i=0;i<14;i++){const a=Math.PI*.15+r()*Math.PI*1.7,rr=3+r()*4;const bs=1.4+r()*1.6;parts.push({geo:cragGeo(bs,i),color:stone,x:Math.cos(a)*rr,z:Math.sin(a)*rr-2,y:.6+r()*1.2,rx:r()*3,ry:r()*3,sy:.8,jitter:.08});}
    parts.push({geo:cragGeo(4.2,99),color:stone,z:-4.5,y:3.2,jitter:.08},{geo:new THREE.BoxGeometry(3.2,2.8,1.2),color:c(0x0a0806),z:-1.2,y:1.4});
    const bones=[];for(let i=0;i<8;i++){const a=r()*Math.PI*2,rr=3+r()*7;const len=.7+r()*.6;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr+3;bones.push({len,x,z,h:H(x,z),ry:r()*3});}
    return {rock:mergeParts(parts),bones};}
  function buildLair(S,site,r){
    const {group,sol}=S;const cx=site.x,cz=site.z;const y=worldH(cx,cz);
    const lp=lairGeoParts(r,cx,cz,worldH); /* S545 — the look, split out for the inspector */
    const m=new THREE.Mesh(lp.rock,VC_MAT);m.position.set(cx,y,cz);m.castShadow=true;group.add(m);
    sol.push({cx,cz:cz-4.5,rx:5,rz:3.5},{cx:cx-5,cz:cz-2,rx:2.2,rz:2.2},{cx:cx+5,cz:cz-2,rx:2.2,rz:2.2});
    // bones and a kill
    for(const B of lp.bones){const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.1,B.len),new THREE.MeshLambertMaterial({color:0xe8e0d0}));b.position.set(B.x,B.h+.05,B.z);b.rotation.y=B.ry;group.add(b);}
    const biome=dominantRegion(cx,cz).r.biome;const boss=lairBeast(site);if(!['tundra','wasteland','wastes','swamp','fen'].includes(biome))r(); /* S701 — biome here is still the live read, so the draw is taken exactly when it was */ /* S699 — the master's answer; the draw it replaced is still taken, so the rest of the build rolls as before */
    siteCreatures(S,[[boss,cx,cz+3,false],[biome==='tundra'?'Snow Wolf':'Dire Wolf',cx-4,cz+5,false],[biome==='tundra'?'Snow Wolf':'Dire Wolf',cx+4,cz+6,false]]);
    if(S.creatures[0]){const e=S.creatures[0];if(e.elite&&typeof foeEliteRepick==='function')foeEliteRepick(e); /* S2855 — the beast is the master, not an elite */const dragon=!!site.dragon;const LT=tierLevel(worldTierAt(site.x,site.z)); /* S1034 — the beast grows with its place's tier's level (#373 A) */e.hp=e.maxHp=Math.round(e.maxHp*(dragon?6:4)*(1+LT*.08));e.dmg=Math.round(e.dmg*(dragon?2.2:2)*(1+LT*.04));e.spd=(e.spd||1.4)*1.5;e.lair=site.id;if(e.mesh)e.mesh.scale.multiplyScalar(dragon?2.4:1.5);if(dragon)dragonBody(e,3.2);e.name=dragon?`${site.name.replace("'s Lair",'')} Wyrm`:`${site.name.replace("'s Lair",'')} the ${boss}`;e.boss=true;e.dragon=dragon;}
    siteChest(S,cx+2.2,cz-.2,2.2,'The Hoard');
  }
  function buildTower(S,site,r){
    const {group,sol,houses}=S;const cx=site.x,cz=site.z;const y=worldH(cx,cz);const c=x=>new THREE.Color(x);const H=38,R=4.6;const parts=[];
    parts.push({geo:new THREE.CylinderGeometry(R*.82,R,H,14),color:c(0x8a8478),y:H/2,jitter:.04},{geo:new THREE.CylinderGeometry(R*1.05,R*.85,1.2,14),color:c(0x7a746a),y:H+.4},{geo:new THREE.ConeGeometry(R*1.1,6,14),color:c(0x3a3a46),y:H+4});
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.4;parts.push({geo:new THREE.BoxGeometry(.9,1.4,.4),color:c(0x1a1a22),x:Math.cos(a)*R*.86,z:Math.sin(a)*R*.86,y:8+i*6,ry:-a});}
    parts.push({geo:new THREE.BoxGeometry(1.4,2.2,.6),color:c(0x3a2412),z:R*.95,y:1.1});
    const m=poiLod(group,towerGeoHi(H,R),mergeParts(parts),cx,y,cz); // S204 — in detail near, the old tower far
    for(let a=0;a<Math.PI*2;a+=Math.PI/8){const px_=cx+Math.cos(a)*R*.8,pz_=cz+Math.sin(a)*R*.8;if(Math.abs(a-Math.PI/2)<.5)continue;sol.push({cx:px_,cz:pz_,rx:1.2,rz:1.2});}
    { // v80 — the roof: a walkable platform inside the parapet at the top of the spire
      const ry=y+H+1.0;ZONES.world.platforms.push({x0:cx-R*.78,x1:cx+R*.78,z0:cz-R*.78,z1:cz+R*.78,y:ry,roof:site.id});
      for(let k=0;k<14;k++){const a=k/14*Math.PI*2;parts.push({geo:new THREE.BoxGeometry(1.0,.9,.5),color:c(0x6a665e),x:Math.cos(a)*R*.92,y:H+1.45,z:Math.sin(a)*R*.92,ry:-a});}
      parts.push({geo:new THREE.BoxGeometry(1.4,.12,1.4),color:c(0x3a2e22),x:0,y:H+1.06,z:-2.2});S.roof={x:cx,z:cz,y:ry,hatch:{x:cx,z:cz-2.2}};}
    const house={id:'g_'+site.id+'_tower',doorX:cx,doorZ:cz+R*.95+.4,doorFace:'S',exitX:cx,exitZ:cz+R*.95+2.2,exitYaw:0,name:site.name,keeper:'',type:'tower',tagline:'',w:8,d:8,two:false,reg:site.reg||'irish',style:'stone',dlg:null,siteKind:site.kind,siteId:site.id};houses.push(house);
    const lantern=new THREE.Mesh(new THREE.ConeGeometry(.14,.4,6),new THREE.MeshBasicMaterial({color:0xffd080}));lantern.position.set(cx,y+3.1,cz+R*.98);lantern.userData.noBake=true;group.add(lantern);const l=regLight(0xffb050,1.0,9,site.id);l.position.copy(lantern.position);
  }
  // S545 — the camp's look alone (its tents and its kit: the fire ring, the tripod, crates and barrels, bones, the stakes), on
  // the builder's rolls in its order; the fire, the banner and the light stay the builder's
  function campGeoParts(r,cx,cz,pad,H){const n=5+Math.floor(r()*4);const tents=[];
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+r()*.5,rr=7+r()*8;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;tents.push({k:i,x,z,geo:campTentGeo(i),h:H(x,z),ry:r()*6});} /* the tent's geometry here, in its old place among the draws */
  // S205 — on the kit, on the same dice in the same order: a ring of fire stones with logs and a cooking tripod, crates
    // and bellied barrels, bones that are bones, pointed stakes
    const c=x=>new THREE.Color(x);const parts=[];for(let i=0;i<9;i++){const a=i/9*Math.PI*2;parts.push({geo:cragGeo(.26,i+3),color:c(0x5a5650).multiplyScalar(.85+(i%3)*.12),x:Math.cos(a)*.95,z:Math.sin(a)*.95,y:.12,ry:-a,jitter:.06});}
    for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.4;parts.push({geo:SK.cyl(.08,.1,1.1,6),color:c(0x3a2818),x:Math.cos(a)*.25,z:Math.sin(a)*.25,y:.2,rx:Math.PI/2-.35,ry:-a+Math.PI/2,jitter:.08});}
    for(let i=0;i<3;i++){const a=i/3*Math.PI*2;parts.push({geo:SK.cyl(.04,.05,2.1,5),color:c(0x4a3018),x:Math.cos(a)*.75,z:Math.sin(a)*.75,y:.95,rx:Math.sin(a)*-.35,rz:Math.cos(a)*.35});}
    parts.push({geo:SK.cyl(.01,.01,.7,4),color:c(0x2a2622),y:1.55},{geo:SK.lathe([[.001,0],[.2,0],[.26,.12],[.24,.28],[.18,.3],[.001,.3]],10),color:c(0x2a2622),y:1.0});
    for(let i=0;i<5;i++){const a=r()*6.28,rr=4+r()*5;const X=Math.cos(a)*rr,Z=Math.sin(a)*rr;
      if(i%2){parts.push({geo:SK.lathe([0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[.4*(.86+.14*Math.sin(Math.PI*u)),.9*u]),12),color:c(0x8a6a3a),x:X,z:Z,y:0});for(const u of [.15,.85])parts.push({geo:new THREE.TorusGeometry(.4*(.86+.14*Math.sin(Math.PI*u))+.01,.02,4,14),color:c(0x2a241e),x:X,z:Z,y:.9*u,rx:Math.PI/2});}
      else parts.push({geo:SK.rbox(.9,.8,.9,.05,2),color:c(0x7a5a30),x:X,z:Z,y:.4});}
    for(let i=0;i<12;i++){const a=r()*6.28,rr=2+r()*14;const L=.4+r()*.5;parts.push({geo:SK.limb(L,.05,.04),color:c(0xe8e0d0),x:Math.cos(a)*rr,z:Math.sin(a)*rr,y:.05,rx:Math.PI/2,ry:r()*3});}
    for(let i=0;i<26;i++){const a=i/26*Math.PI*2;const rr=pad-6;const rx=(r()-.5)*.3,rz=(r()-.5)*.3;parts.push({geo:SK.cyl(.1,.14,2.0,6),color:c(0x4a3018),x:Math.cos(a)*rr,z:Math.sin(a)*rr,y:1.0,rx,rz,jitter:.08},{geo:SK.cone(.1,.45,6),color:c(0x6a4a28),x:Math.cos(a)*rr+Math.sin(rz)*-1.1,z:Math.sin(a)*rr+Math.sin(rx)*1.1,y:2.2,rx,rz});}
    return {tents,kit:mergeParts(parts)};}
  function buildBanditCamp(S,site,r){
    const {group,sol}=S;const cx=site.x,cz=site.z;const y=worldH(cx,cz);
    const cp=campGeoParts(r,cx,cz,site.pad,worldH); /* S545 — the look, split out for the inspector */
    for(const T of cp.tents){const t=new THREE.Mesh(T.geo,VC_MAT);t.position.set(T.x,T.h,T.z);t.rotation.y=T.ry;t.castShadow=true;t.userData.noBake=true;group.add(t);sol.push({cx:T.x,cz:T.z,rx:1.6,rz:1.6});} // S205 — a ridge tent of canvas on poles (it was an open cone)
    // fire, cooking frame, crates, barrels, bones, a stockade of stakes
    const fire=new THREE.Mesh(new THREE.SphereGeometry(.32,7,7),new THREE.MeshBasicMaterial({color:0xff7a22}));fire.position.set(cx,y+.28,cz);fire.userData.noBake=true;group.add(fire);const fl=regLight(0xff8a30,1.5,13,site.id);fl.position.set(cx,y+1.0,cz);
    const m=new THREE.Mesh(cp.kit,VC_MAT);m.position.set(cx,y,cz);m.castShadow=true;group.add(m);
    // a banner and the loot
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,4,6),new THREE.MeshLambertMaterial({color:0x2a2622}));pole.position.set(cx+3,y+2,cz-3);group.add(pole);const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.9),new THREE.MeshLambertMaterial({color:0x2a2020,side:THREE.DoubleSide}));cloth.position.set(cx+3.6,y+3.5,cz-3);group.add(cloth);
    siteChest(S,cx-3,cz+2,1.6,"Bandits' Takings");
    const cl=[];const nb=5+Math.floor(r()*11);for(let i=0;i<nb;i++){const a=r()*6.28,rr=2+r()*(site.pad-12);cl.push([i===0&&worldTierAt(cx,cz)>=2/* S1059 — at tier 2 and up, not past your level */?'Bandit Captain':i<3?'Bandit Archer':r()<.3?'Highwayman':'Bandit',cx+Math.cos(a)*rr,cz+Math.sin(a)*rr,false]);}siteCreatures(S,cl);
  }
  let _sdT=0;function tickSiteDeaths(){_sdT-=1/60;if(_sdT>0)return;_sdT=2;for(const S of SETTLE.values()){if(!S.creatures||!S.creatures.length||S._deadMarked)continue;if(S.creatures.every(e=>e.dead||e._rout)){S._deadMarked=true; /* S2920 — or fled: a broken pack's camp is over */markLairDead(S.site.id);const rd=ROADS.find(rr=>Math.hypot(rr.pts[Math.floor(rr.pts.length/2)].x-S.site.x,rr.pts[Math.floor(rr.pts.length/2)].z-S.site.z)<300);if(rd&&S.site.kind==='bcamp')markRoadCleared(rd.def.a,rd.def.b);showMsg(`${S.site.name} is quiet now.`,'#e8d8a0');}}}
  // S204 — a POI's detailed piece near, its old one as the distant copy (baked in the POI's clusters, as a town's houses)
  function poiLod(group,hiGeo,loGeo,x,y,z,shadow){const hi=new THREE.Mesh(hiGeo,VC_MAT),lo=new THREE.Mesh(loGeo,VC_MAT);for(const m of [hi,lo]){m.position.set(x,y,z);m.castShadow=shadow!==false;m.receiveShadow=true;group.add(m);}hi.userData.lod='hi';lo.userData.lod='lo';return hi;}
  // the wizard's tower in detail: coursed stone in bands, pilaster ribs, arched lancets with sills, a string course at each
  // floor, a corbelled and crenellated parapet, a slated spire in courses with a finial, an arched door up three steps
  function towerGeoHi(H,R){const P=[],s=0x8a8478,dk=0x6e695f,r0=pRng(9173);const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j});
    add(new THREE.CylinderGeometry(R*1.12,R*1.25,1.6,18),dk,0,.5,0);add(new THREE.CylinderGeometry(R*.82,R,H,18,8),s,0,H/2,0,0,0,0,.06);
    for(let k=1;k<7;k++){const y=k*H/7,rr=R-(R*.18)*(y/H);add(new THREE.TorusGeometry(rr+.02,.16,5,24),dk,0,y,0,Math.PI/2,0,0);}
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.4,y=8+i*6,rr=(R-(R*.18)*(y/H))+.04;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;
      add(new THREE.BoxGeometry(.8,1.3,.3),0x1a1a22,x,y,z,0,-a+Math.PI/2,0,0);add(SK.cone(.4,.45,4),0x1a1a22,x,y+.85,z,0,-a+Math.PI/2+Math.PI/4,0,0);
      add(SK.rbox(1.1,.14,.5,.04,1),dk,x,y-.72,z,0,-a+Math.PI/2,0);add(SK.torus(.45,.08,4,10,Math.PI),dk,Math.cos(a)*(rr+.05),y+.66,Math.sin(a)*(rr+.05),0,-a+Math.PI/2,0);}
    const top=H,Rt=R*.82;for(let k=0;k<18;k++){const a=k/18*Math.PI*2;add(SK.rbox(.35,.55,.35,.06,1),dk,Math.cos(a)*(Rt+.18),top-.1,Math.sin(a)*(Rt+.18),0,-a,0);}
    add(new THREE.CylinderGeometry(Rt+.45,Rt+.3,.6,18),s,0,top+.4,0);for(let k=0;k<12;k++){if(k%2)continue;const a=k/12*Math.PI*2;add(SK.rbox(1.1,.8,.4,.08,1),s,Math.cos(a)*(Rt+.3),top+1.1,Math.sin(a)*(Rt+.3),0,-a+Math.PI/2,0);}
    for(let k=0;k<6;k++){const r1=Rt*1.12*(1-k/6),r2=Rt*1.12*(1-(k+1)/6);add(new THREE.CylinderGeometry(Math.max(.05,r2),r1,1.25,18,1,true),new THREE.Color(0x3a3a46).multiplyScalar(.85+r0()*.3).getHex(),0,top+1.3+k*1.08+.6,0,0,0,0,.05);}
    add(SK.cyl(.08,.08,1.6,5),0x8a7a4a,0,top+8.4,0);add(SK.ball(.22,8,6),0xc8a850,0,top+9.2,0);
    add(SK.rbox(1.8,2.6,.5,.08,1),dk,0,1.3,R*.97);add(new THREE.BoxGeometry(1.3,2.1,.3),0x3a2412,0,1.05,R*1.02);add(SK.torus(.72,.12,5,12,Math.PI),dk,0,2.1,R*1.05);
    for(let k=0;k<3;k++)add(SK.rbox(2.2,.2,.6,.05,1),dk,0,.1+k*.2,R*1.05+.9-k*.35);
    return mergeParts(P);}
  function shrineGeoHi(){const P=[],w=0xe8e0d0,w2=0xd8d0c0;const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.04:j});
    add(new THREE.CylinderGeometry(6.5,6.8,.5,32),w2,0,.25,0);add(new THREE.CylinderGeometry(5.8,6.0,.4,32),0xe0d8c8,0,.7,0);add(new THREE.CylinderGeometry(6.15,6.25,.1,32),w,0,.52,0);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const x=Math.cos(a)*5.0,z=Math.sin(a)*5.0;
      add(SK.lathe([[.001,0],[.5,0],[.5,.12],[.42,.18],[.4,.3],[.001,.3]],14),w2,x,.9,z);
      const col=SK.cyl(.32,.36,4.0,16,6);const pp=col.attributes.position;for(let q=0;q<pp.count;q++){const ang=Math.atan2(pp.getZ(q),pp.getX(q));const f=1-.06*Math.max(0,Math.cos(ang*16));pp.setX(q,pp.getX(q)*f);pp.setZ(q,pp.getZ(q)*f);}col.computeVertexNormals();add(col,w,x,3.2,z);
      add(SK.lathe([[.001,0],[.34,0],[.44,.12],[.52,.22],[.001,.22]],14),w2,x,5.2,z);add(SK.rbox(1.05,.22,1.05,.04,1),w,x,5.5,z);}
    add(new THREE.TorusGeometry(5.2,.32,8,40),0xe0d8c8,0,5.75,0,Math.PI/2,0,0);add(new THREE.TorusGeometry(5.2,.16,6,40),w2,0,6.12,0,Math.PI/2,0,0);
    add(SK.lathe([[.001,0],[1.2,0],[1.2,.2],[.95,.35],[.9,1.0],[1.15,1.15],[1.15,1.3],[.001,1.3]],16),w2,0,.9,0);add(SK.rbox(1.8,.14,1.1,.04,1),w,0,2.26,0);
    return mergeParts(P);}
  // a craggy boulder: an icosahedron whose corners are pushed in and out by the position (so shared corners move
  // together) and shaded flat, facet by facet
  function cragGeo(s,seed){const g=new THREE.IcosahedronGeometry(s,1),p=g.attributes.position;const h=(x,y,z)=>{const v=Math.sin(x*12.9898+y*78.233+z*37.719+seed*.917)*43758.5453;return v-Math.floor(v);};
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=1+(h(Math.round(x*100),Math.round(y*100),Math.round(z*100))-.5)*.45;p.setXYZ(i,x*k,y*k*.85,z*k);}g.computeVertexNormals();return g;}
  // a bandit's ridge tent: two canvas slopes over a ridge pole on two uprights, the gables closed, the door flap tied
  // back, guy lines to pegs; the canvas a patched brown by the tent's number
  function campTentGeo(k){const P=[];const cv=new THREE.Color([0x6a5a44,0x5e5240,0x74624a][k%3]),dk=0x3a2a1a,L=3.2,W=2.4,H=1.9;const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:col.isColor?col:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.08:j});
    const sl=Math.atan2(H,W/2),sLen=Math.hypot(W/2,H);for(const s of [1,-1])add(new THREE.BoxGeometry(.04,sLen,L),cv,s*W/4,H/2,0,0,0,s*(Math.PI/2-sl),.1);
    for(const s of [1,-1]){const tri=new THREE.Shape();tri.moveTo(-W/2,0);tri.lineTo(W/2,0);tri.lineTo(0,H);tri.closePath();const g=new THREE.ShapeGeometry(tri);add(g,s>0?cv.clone().multiplyScalar(.9):cv.clone().multiplyScalar(.8),0,0,s*L/2,0,s>0?0:Math.PI,0,.06);}
    add(SK.cyl(.05,.05,L+.3,5),dk,0,H+.02,0,Math.PI/2,0,0);for(const s of [1,-1])add(SK.cyl(.05,.05,H,5),dk,0,H/2,s*(L/2+.05));
    add(new THREE.BoxGeometry(.6,1.3,.04),cv.clone().multiplyScalar(.7),.45,.65,L/2+.08,0,-.6,0,.05);
    for(const s of [1,-1])for(const z of [-L/2+.3,L/2-.3]){const x0=s*W/2,x1=s*(W/2+.9);const gl=SK.cyl(.012,.012,Math.hypot(.9,H*.6),4);const ang=Math.atan2(.9,H*.6);add(gl,0xb09a70,(x0+x1)/2,H*.3,z,0,0,s*ang,0);add(SK.cyl(.025,.02,.25,4),0x5a4028,x1,.08,z);}
    return mergeParts(P);}
  function buildPoi(S,site,r){const k=site.kind;if(k==='glade')buildGlade(S,site,r);else if(k==='shrine')buildShrine(S,site,r);else if(k==='lair')buildLair(S,site,r);else if(k==='tower')buildTower(S,site,r);else if(k==='bcamp')buildBanditCamp(S,site,r);}
  // S545 — a place's look on a stage, for the mesh inspector: the glade, the lair or the bandit camp built by its own
  // geometry function at the origin on flat ground (the glade on its pond's bowl), on a fixed roll; no stamp, solid, light,
  // herb, chest or creature reaches the world. The tower and the shrine have poiGeo already.
  function poiPreview(kind,seed){const r=pRng(seed==null?7:seed),g=new THREE.Group(),V=(geo,x,y,z,ry)=>{const m=new THREE.Mesh(geo,VC_MAT);m.position.set(x||0,y||0,z||0);m.rotation.y=ry||0;m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
    if(kind==='glade'){const pr=11+r()*4,pad=34,bowl=(x,z)=>{const d=Math.hypot(x,z);return d<pr?-2:d<pr+7?-2*(1-(d-pr)/7):0;};const gp=gladeGeoParts(r,0,0,0,pr,pad,bowl);V(gp.hi);
      const w=new THREE.Mesh(new THREE.CircleGeometry(pr+2,28),new THREE.MeshLambertMaterial({color:0x4a8ab0,transparent:true,opacity:.75}));w.rotation.x=-Math.PI/2;w.position.y=-.75;g.add(w);
      const t=new THREE.InstancedMesh(PROTO.broadleaf,SCATTER_MAT,gp.trees.length),mm=new THREE.Matrix4();gp.trees.forEach((T,i)=>{mm.compose(new THREE.Vector3(T.x,T.h,T.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),T.ry),new THREE.Vector3(1.4,1.5,1.4));t.setMatrixAt(i,mm);});t.instanceMatrix.needsUpdate=true;g.add(t);}
    else if(kind==='lair'){const lp=lairGeoParts(r,0,0,()=>0);V(lp.rock);for(const B of lp.bones){const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.1,B.len),new THREE.MeshLambertMaterial({color:0xe8e0d0}));b.position.set(B.x,B.h+.05,B.z);b.rotation.y=B.ry;g.add(b);}}
    else if(kind==='bcamp'){const cp=campGeoParts(r,0,0,30,()=>0);for(const T of cp.tents)V(T.geo,T.x,T.h,T.z,T.ry);V(cp.kit);const f=new THREE.Mesh(new THREE.SphereGeometry(.32,7,7),new THREE.MeshBasicMaterial({color:0xff7a22}));f.position.y=.28;g.add(f);}
    else return null;return g;}

  // ═══ PEOPLES AND NATIONS (Session N) ═════════════════════════════════
  // Three islands, three nations, four peoples. A province belongs to the
  // nation of its landmass; inland provinces are one people, ports blend.
  // NPCs take body, name bank, dialect and opinions from their people.
  const NATIONS={
    gatelands:{name:'the Gatelands',formal:'Tír na nGeataí',people:'gatelander',climate:'temperate',style:'irish',cityStyle:'stone',banner:0x8a1a1a,trim:0xd8b040,titles:{city:['Lord','Lady'],town:'Mayor',port:'Harbour Reeve',garrison:'Captain',village:'Elder'},crown:'the Crown'},
    mark:     {name:'the Mark',      formal:'Na Críocha',    people:'markman',   climate:'cold',     style:'mark', cityStyle:'garrison',banner:0x1a1a1e,trim:0x8a8a90,titles:{city:['Captain','Captain'],town:'Reeve',port:'Harbour Reeve',garrison:'Captain',village:'Elder'},crown:'the League'},
    aurenne:  {name:'Aurenne',       formal:'the Compact',   people:'aurennais', climate:'warm',     style:'aurenne',cityStyle:'aurenne',banner:0x1e3a7a,trim:0xe8e8f0,titles:{city:['Prior','Prior'],town:'Factor',port:'Factor',garrison:'Marshal',village:'Elder'},crown:'the Compact'},
  };
  // S2808 — the skins and hairs are the builder's own (people.js PEOPLES, as hex, in its order), the canon's table §2: Gatelanders ruddy with red or dark hair, Markmen pale and ash-blond, Aurennais olive to deep brown, the Old Blood grey-pale and black-haired.
  const PEOPLES={
    gatelander:{name:'Gatelander',self:'Tírfolk',names:'irish',skin:[0xe6bda3,0xe0b094,0xdba38a,0xebc4b0],hair:[0x9e4c24,0x80381a,0xb8612e,0x402b1f,0x5c3d26],height:1.0,width:1.0,
      greet:["Weaver keep you.","You'll have walked a way.","Good day to you, and to yours."],bye:["Mind the road.","Weaver between you and harm."],yes:"I would, aye.",no:"I would not.",oath:"Weaver keep us",honor:"friend",
      of:{markman:["Hill-dogs. Loud, drunk, they'd duel a fencepost.","I'd walk any road with a Markish crew. Those people kill bears at ten."],aurennais:["Ledgers. Won't shake a hand without a witness.","Their ships come back. Ours don't."],oldblood:["Cold-eyes. My grandmother wouldn't let one in the house after dark. Never said why.","They can read the stones. I don't know that I'd want to."]}},
    markman:   {name:'Markman',self:'Markman',names:'anglo',skin:[0xebccbd,0xe6c4b2,0xe0bda8],hair:[0xccb88f,0xb8a380,0xdbcca8,0x9e8a6b],height:1.08,width:1.1,
      greet:["Aye.","Well? Speak.","You're not from the Mark. Fine."],bye:["Iron and blood.","Go on."],yes:"Aye.",no:"No.",oath:"iron and blood",honor:"",
      of:{gatelander:["Turf-cutters. Slow, sly, a proverb for every debt unpaid.","A Gatelander won't leave a wounded man. I wouldn't say that of a Markman."],aurennais:["Tithe-men. They'd sell you the rope for your hanging and charge for the knot.","Their steel's better than ours and they know it."],oldblood:["Cold-eyes. We don't sit with them. Nobody remembers why and nobody breaks it.","They don't die easy. I've seen it."]}},
    aurennais: {name:'Aurennais',self:'Aurennais',names:'aurennais',skin:[0xbd8f6b,0xa37554,0x855c40,0x664530,0x4f3626],hair:[0x1a120f,0x291c14,0x38261a],height:.98,width:.94,
      greet:["Master. Good day.","You have business? Then let us do it properly.","Welcome, on account."],bye:["As agreed.","Good day. Mind the tithe."],yes:"Agreed, and noted.",no:"That was not in the terms.",oath:"",honor:"Master",
      of:{gatelander:["Gate-grubbers. They dig up what should stay buried and call it a living.","Nobody keeps a field or a promise like a Gatelander."],markman:["The unlettered. A nation that settles arithmetic with axes.","Want a thing done by nightfall? Hire a Markman. Pay him after."],oldblood:["The Church says to honour them. The Church says a great deal.","They read what the rest of us only copy."]}},
    oldblood:  {name:'Old Blood',self:'Seanfhuil',names:'oldblood',skin:[0xd1c7c2,0xc7bdb8,0xd9cfc9],hair:[0x0d0d0f,0x141214,0x1c1a1c],height:.92,width:.92,tattoo:true,
      greet:["You are here.","The stones are warm today.","Sit. You have been walking since before you woke."],bye:["Go gently.","The loom holds."],yes:"It is so.",no:"It is not.",oath:"by the loom",honor:"",
      of:{gatelander:["They dig. They have always dug. We taught them where.","Good people. They give what they are asked and don't ask what for."],markman:["They will not sit with us. That is fair. We would not sit with us.","Honest. Loud, but honest."],aurennais:["They built a church on our name. It is a fine church.","They write everything down. Someone must."]}},
  };
  NAMES.oldblood={m:['Fíachra','Cúán','Éimhín','Lonán','Odhrán','Senán','Dáire','Fáelán','Bécán','Cellach'],f:['Sadb','Étaín','Muirenn','Lasair','Fionnuala','Damhnait','Gormlaith','Bébinn','Sárnat','Ercnat']};
  // ── which island is which nation ──
  let _landmass=null;
  function landmassOf(i,j){
    if(!_landmass){_landmass={};let id=0;const land=(i,j)=>i>=0&&j>=0&&i<GRID&&j<GRID&&isLandCell(i,j);
      for(let jj=0;jj<GRID;jj++)for(let ii=0;ii<GRID;ii++){const k=ii+','+jj;if(_landmass[k]!=null||!land(ii,jj))continue;const st=[[ii,jj]];_landmass[k]=id;let sx=0,sz=0,n=0;while(st.length){const [a,b]=st.pop();sx+=a;sz+=b;n++;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([di,dj])=>{const x=a+di,y=b+dj;const kk=x+','+y;if(land(x,y)&&_landmass[kk]==null){_landmass[kk]=id;st.push([x,y]);}});}
        _landmass['c'+id]={i:sx/n,j:sz/n,n};id++;}
      _landmass.count=id;
      // nations by centroid: the home island's mass is the Gatelands; of the rest, west is the Mark, east Aurenne
      const home=_landmass[HOME_I+','+HOME_J];const others=[];for(let k=0;k<id;k++)if(k!==home&&_landmass['c'+k].n>=3)others.push(k);others.sort((a,b)=>_landmass['c'+a].i-_landmass['c'+b].i);
      _landmass.nation={};_landmass.nation[home]='gatelands';others.forEach((k,idx)=>{_landmass.nation[k]=idx===0?'mark':'aurenne';});
      for(let k=0;k<id;k++)if(_landmass.nation[k]==null){const c=_landmass['c'+k];let best='gatelands',bd=1e9;for(const m of [home,...others]){const cm=_landmass['c'+m];const d=Math.hypot(cm.i-c.i,cm.j-c.j);if(d<bd){bd=d;best=_landmass.nation[m];}}_landmass.nation[k]=best;}
      // sea cells (islets) go with the nearest mass
      for(let jj=0;jj<GRID;jj++)for(let ii=0;ii<GRID;ii++){const k=ii+','+jj;if(_landmass[k]!=null)continue;let best=null,bd=1e9;for(let m=0;m<id;m++){const c=_landmass['c'+m];const d=Math.hypot(c.i-ii,c.j-jj);if(d<bd&&c.n>=3){bd=d;best=m;}}_landmass[k]=best;}
    }
    return _landmass[i+','+j];
  }
  function nationOf(i,j){const m=landmassOf(i,j);return NATIONS[_landmass.nation[m]||'gatelands'];}
  function nationKeyOf(i,j){const m=landmassOf(i,j);return _landmass.nation[m]||'gatelands';}
  // the people of a province: inland = the nation's; ports and edge cities blend
  function peopleOfSite(site){
    const [i,j]=cellOf(site.x,site.z);const nat=nationOf(i,j);const r=cellRng((site.id||'').length*131+i*7,j*13,5);
    const blend=site.kind==='port'||site.islet||(site.kind==='city'&&(cellHash(i,j,41)<.4));
    if(!blend)return nat.people;
    const others=Object.keys(PEOPLES).filter(p=>p!==nat.people&&p!=='oldblood');const q=r();
    return q<.55?nat.people:q<.8?others[0]:q<.95?others[1]:'oldblood';
  }
  function peopleOfNpc(site,r){ // per NPC: the site's people, with an Old Blood minority everywhere and a stranger at ports
    const base=peopleOfSite(site);const q=r();
    if(q<.06)return 'oldblood';
    if((site.kind==='port'||site.islet)&&q<.3){const [i,j]=cellOf(site.x,site.z);const nat=nationOf(i,j);const others=Object.keys(PEOPLES).filter(p=>p!==nat.people&&p!=='oldblood');return others[Math.floor(r()*others.length)];}
    return base;
  }
  // the player's people
  function playerPeople(){return worldState.people||'gatelander';}
  // what an NPC says of the player's people, and how they describe the player (the Old Blood can't be pinned)
  function peopleGreeting(def){ // S1432 — only the Old Blood player's four descriptions are left (canon §2.2); the census and the verdict went with First Words
    if(playerPeople()!=='oldblood')return null;
    return pick(Math.random,["I'd have said dark hair. I'd have said it. Now I'm not sure.","Your eyes were grey a moment ago.","I keep losing your face when I look away. Forgive me.","I never could look straight at you, could I."]);
  }
  // ── First Words (S1432; the quest writer's draft, approved 14 Oct 2026, word for word) ── the generated townsperson's greeting:
  // the first meeting by the speaker's people and then yours, later meetings by the speaker's, the tags in the speaker's words
  const GREET_FIRST={
    gatelander:{gatelander:["Weaver keep you, friend.","You've the look of home about you.","A face from home. Come in out of it."],
      markman:["Good day to you, Markman.","A long way south, and the road still under you.","Markman. You'll find us slower than you're used to, and no worse for it."],
      aurennais:["Good day to you, and to whoever sent you.","From over the water, are you? Come in, so.","An Aurennais. Weaver keep you all the same."],
      oldblood:["Good day to you. Have we met? We'd have met.","Weaver keep you. Stand where I can see you, so.","You'll have walked a way."]},
    markman:{markman:["Aye.","Aye. One of ours.","Mark-born. Good. Speak."],
      gatelander:["Aye, Gatelander. What is it?","Long way north for a turf-cutter. Speak.","Gatelander. Go on."],
      aurennais:["Aurennais. Buying or selling?","Aye. Compact. Say it plain, it's quicker.","What is it?"],
      oldblood:["What is it.","Aye. Stand there, then.","Speak. I'll not sit."]},
    aurennais:{aurennais:["Master. Good day.","Master. A countryman, unless I misread you.","Good day, Master. Welcome, on the usual terms."],
      gatelander:["Good day, Master. From the Gatelands, I take it.","Master. You have business? Then let us do it properly.","Master. Welcome, on account."],
      markman:["Good day, Master.","Master. A Markman, if I am not mistaken. You are welcome here on the same terms as anyone.","Master. You have business? State it, and we will see."],
      oldblood:["Master. Good day. Forgive me, I had taken you for someone else.","Master. You have business? Then let us do it properly.","Good day, Master."]},
    oldblood:{gatelander:["You are here.","The stones are warm today.","You walked. Sit."],markman:["You are here.","The stones are warm today.","You walked. Sit."],
      aurennais:["You are here.","The stones are warm today.","You walked. Sit."],
      oldblood:["I know your face. No. I do not.","You are here. That is enough.","Sit. There are few enough of us."]}};
  const GREET_AGAIN={gatelander:["Yourself again. Come in.","I'd a feeling it'd be you.","Back, and the road no shorter."],
    markman:["You again. Good.","Aye. Back.","Thought it'd be you."],
    aurennais:["Master. Again, and welcome.","Good day, Master. We have spoken before; I keep the terms.","Master. You return. I am glad of it."],
    oldblood:["You came back.","Again. Sit.","You are here again. Or still."]};
  const GREET_AGAIN_OB={gatelander:["I never could look straight at you, could I.","It's you. It is you. Forgive me, I'd a different face in my head."],
    markman:["You. I think.","Aye. You were taller."],
    aurennais:["Master. I would swear your eyes were grey, last we met. I would not swear it in writing."],
    oldblood:["You came back."]};
  const GREET_TAG={gatelander:{owner:" Neighbour.",guild:" Guildsman."},markman:{owner:" Neighbour.",guild:" Guild-hand."},
    aurennais:{owner:" We are neighbours now, I believe.",guild:" Of the Guild, I see."},oldblood:{owner:" You live here now.",guild:" You are of the Guild."}};
  // the line itself: the first meeting from GREET_FIRST (or, one time in three, the trade's own line), later ones from GREET_AGAIN
  // (GREET_AGAIN_OB to an Old Blood player; one time in three the temper's); an Old Blood player's first meeting may carry a
  // description after the address. Which line is cosmetic (Math.random); worldState.met already counts the meetings.
  /* S1795 — Hearing (Speech 75; Michael's C on #1055, B's half): the first talk with someone you have never met raises their town's favour
     by 1, once in each town a day (worldState.speech.heard[site] is the day it last did) */
  function hearingFirst(site){if(!site||!site.id||!perk('speech',75))return false;const W=worldState.speech||(worldState.speech={}),H=W.heard||(W.heard={}),d=dayNow();
    if(H[site.id]===d)return false;H[site.id]=d;addFavor(site,1);if(typeof addLog==='function')addLog('🗣',`A first word well taken at ${site.name}: favour +1.`);return true;}
  // S2299 — the road's people (def.roadfolk) meet you on the road, not at their door: from the same pools they leave out the lines said at a
  // door or a hearth (the door, come in, sit, welcome, the look of home); a pool all of whose lines are such is kept whole
  const AT_HOME_LINE=/\bdoor\b|\bcome in\b|\bcome closer\b|\bsit\b|\bwelcome\b|look of home|slower than you're used to/i;
  // S2386 — a guard (the watch, the constable, a gate's or a square's guard) meets you on the street in his own town: from the same pools he
  // leaves out a host's invitations (come in, come closer, sit, the door), and keeps the rest, the look of home and the welcome among them
  const AT_DOOR_LINE=/\bdoor\b|\bcome in\b|\bcome closer\b|(?:^|[.!?] )sit\b/i;
  function roadPick(def,arr){const rx=!def||!arr?null:def.roadfolk?AT_HOME_LINE:def.role==='Guard'?AT_DOOR_LINE:null;if(!rx)return pick(Math.random,arr);
    const a=arr.filter(l=>!rx.test(l));return pick(Math.random,a.length?a:arr);}
  function firstWords(def,site){
    const key=metKey(def,site),n=metCount(key),sp=GREET_FIRST[def.people]?def.people:'gatelander',pp=GREET_FIRST[playerPeople()]?playerPeople():'gatelander',T=TEMPERS[def.temper];
    let g;
    if(n===0){
      if(def._roleGreet&&Math.random()<1/3)g=roadPick(def,def._roleGreet);
      else{g=roadPick(def,GREET_FIRST[sp][pp]);if(pp==='oldblood'&&Math.random()<1/3)g+=' '+peopleGreeting(def);}
    }else g=(T&&Math.random()<1/3)?roadPick(def,T.greet):roadPick(def,(pp==='oldblood'?GREET_AGAIN_OB:GREET_AGAIN)[sp]);
    const G=GREET_TAG[sp];
    const owner=worldState.owned&&site&&Object.values(worldState.owned).some(o=>o.site===site.id)?G.owner:'';
    const rank=worldState.guild&&((worldState.guild.guild_f&&worldState.guild.guild_f.done>=3)||(worldState.guild.guild_m&&worldState.guild.guild_m.done>=3))?G.guild:'';
    if(n===0)try{hearingFirst(site);}catch(e){} /* S1795 — Hearing (Speech 75) */
    {const w=warGreet(def,site,n);if(w)g=w;} /* S2093 — Under Another Flag §6: a held town's first words by whose people you are; the freed town's */
    noteMet(key);return g+owner+rank;
  }

  // S1510 — *Asked in Passing* (approved 14 Oct 2026), the frame and errand 3, *A Fever*. A generated townsperson has an
  // errand one game-week in five, rolled on a stream keyed by the town, the giver and the week (the co-op rule on rolls). While
  // it is on offer the greeting carries its hint (from the second meeting), *About you* carries the ask, and while it is open the
  // top level carries *About that errand.* Each errand is a quest record (kind 'errand', id er:<site>:<giver>:<n>), so nothing
  // new is kept in worldState. The other five errands take the same frame as they are built.
  const ER_ROLES=new Set(['Villager','Smith','Armourer','Apothecary','Merchant','Innkeeper','Priest','Harbourmaster','Shipwright']);
  const ER_SHARED={
    gatelander:{no:"A thing asked isn't a thing owed. Another day, maybe.",notYet:"The day's long yet, and so's the road.",yes:"Go on, so, and mind the road home."},
    markman:{no:"Aye. Someone else, then.",notYet:"Not done, then. Off you go.",yes:"Good. Go."},
    aurennais:{no:"Of course, Master. The offer stands until it is taken up elsewhere.",notYet:"When it is done, Master, and not before. The terms are as they were.",yes:"Then we are agreed, Master."},
    oldblood:{no:"Then not.",notYet:"Not yet.",yes:"Go."}};
  const ER_DONE={gatelander:"Weaver keep you. That's off my mind, and here's for your trouble.",markman:"Good. Here. We're square.",
    aurennais:"Done as agreed, Master. Your fee, and my thanks besides.",oldblood:"Good. Take this."}; /* S1677 — the frame's *Done, paid* */
  const ER_NUM=['','one','two','three','four'];
  const ER_HERB={silverleaf:'trees',coldmoss:'rocks',ashwort:'rocks',goldenrod:'roadside'};
  const ER_FEVER={
    hint:{gatelander:"Mind the door, there's sickness in the house.",markman:"Sick in the house. Keep your voice down.",
      aurennais:"Forgive me, Master. There is illness in the house; I am a little distracted.",oldblood:"Quiet. Someone is ill."},
    offer:{gatelander:o=>`My youngest. A fever that won't break. My mother swore by ${o.herb}, and I've none, and I can't leave the bed. It grows out ${o.dir}, by the ${o.place}. ${erCap(o.nw)} of it, before ${o.date}, and I'll owe you more than the coin.`,
      markman:o=>`Little one. Fever. Needs ${o.herb}. ${erCap(o.nw)} of them. Grows ${o.dir}. Before ${o.date}. Go.`,
      aurennais:o=>`My son, Master. A fever. The apothecary prescribes ${o.herb}, and has none to sell me before the next ship. If you could bring ${o.nw}, by ${o.date}, I would pay above the market, and gladly.`,
      oldblood:o=>`A child. A fever. ${o.herb}, ${o.nw} of it. It grows ${o.dir}. Before ${o.date}.`},
    done:{gatelander:"There. There, now. Steep it and she'll sleep. The Weaver sent you, and I don't care who denies it.",markman:"Good. That'll do it. Here.",
      aurennais:"You have my thanks, Master, and more than the agreed sum. The account between us is in your favour.",oldblood:"Yes. That one. Good."},
    lapse:{gatelander:"It broke on its own, the third night. Keep them. They'll keep longer than a promise does.",markman:"Fever broke. No thanks to you. Keep them.",
      aurennais:"The fever broke without them, Master. Keep the herbs. The contract lapsed on the date; I would rather not discuss it further.",oldblood:"It broke. Keep them."},
    cold:{gatelander:"Yourself. Well.",markman:"You.",aurennais:"Master.",oldblood:"…"}};
  // S1554 — errand 1, *The Unanswered Letter*: o is the errand (who, rel, town, dir) with its pronouns (she, her, his, him, he)
  const ER_LETTER={
    hint:{gatelander:"No post on the road today, I suppose.",markman:"Carter come through? No. Didn't think so.",
      aurennais:"You have not, by chance, passed a courier on the road, Master?",oldblood:"Nothing came today."},
    offer:{gatelander:o=>`My ${o.rel} is in ${o.town}, ${o.dir} of here. Three letters I've sent, and the silence back is heavier than any of them. A letter in the hand gets read where one in the post gets lost. Would you carry it, and look at ${o.her} while ${o.she} reads it?`,
      markman:o=>`${erCap(o.rel)}. In ${o.town}, ${o.dir}. Wrote ${o.him} twice. Nothing. Take this to ${o.him}. Put it in ${o.his} hand and see what ${o.his} face does.`,
      aurennais:o=>`My ${o.rel} is at ${o.town}, Master, ${o.dir} of here. I have written three times, and I would rather be told no than told nothing. If you would put this into ${o.his} hands, I will pay as for a courier, and a little over for the distance.`,
      oldblood:o=>`${o.who}. At ${o.town}. ${erCap(o.dir)}. This is for them. I want to know they read it.`},
    there:{gatelander:"Leave it on the sill. I'll read it when I'm able, and I'm not able.",markman:"Aye. I know what it says. Tell them I'm well. That's all they're getting.",
      aurennais:"Thank you. I will read it, Master. I cannot promise an answer, and I would rather not promise what I cannot keep.",oldblood:"I know the hand. Thank you. No answer."},
    gone:{gatelander:o=>`${o.who}? Gone a month, on a boat out of the harbour. Where to, the sea knows, and the sea's not saying.`,markman:()=>"Gone. Signed on with a captain for the iron in the ranges. Won't be back before the thaw.",
      aurennais:o=>`${o.who} left us in the spring, Master, on a contract with one of the houses. A ship to the south, I believe. The house may have an address; I do not.`,oldblood:()=>"Gone. To the water."},
    dead:{gatelander:o=>`Ah, the creature. We buried ${o.who} at the turn of the season. A fever, and quick. Nobody knew who to write to. The Weaver forgive us, we should have asked.`,
      markman:o=>`Dead. Fever, spring. We burned the bed and put ${o.him} in the ground. Nobody knew there was anyone to tell.`,
      aurennais:o=>`I am sorry to be the one, Master. ${o.who} died this spring, of a fever. The Prior saw to it, and ${o.his} name was taken to the gate. We did not know there was family to write to.`,
      oldblood:()=>"Dead. The spring. They took the name to the door."},
    told:{there:o=>`${o.who} read it.`,gone:o=>`${o.who}’s gone to sea.`,dead:o=>`${o.who} died this spring.`,lie:o=>`${o.who} sends love. A letter’s coming.`},
    truth:{gatelander:{there:()=>"Read it, and kept the answer. Well. A door shut is still a door; it can be knocked on.",gone:()=>"The sea owns them twice a day, and some days it keeps them. I'll write to the harbour, so.",dead:()=>"…Ah. Ah, Weaver. I'd a feeling. You don't get a feeling for nothing. Thank you for not dressing it."},
      markman:{there:o=>`Read it and said nothing. That's ${o.him}. Aye. That's ${o.him}.`,gone:o=>`The iron. Should have guessed. ${erCap(o.he)}'ll write when ${o.he}'s drunk enough.`,dead:()=>"Dead. Right. …Right. You told it straight. Good."},
      aurennais:{there:()=>"Then it was delivered, Master, and the rest is not your account. Thank you.",gone:()=>"Then I will write to the house that holds the contract. They keep addresses. They keep everything.",dead:()=>"Then I was writing to no one. Forgive me, Master. Thank you for the plain words. They are the only kind I could take."},
      oldblood:{there:()=>"Read it. Good.",gone:()=>"The water has them, then.",dead:()=>"Dead. I knew. I wanted it said."}},
    lie:{gatelander:"A letter coming! There, now. Didn't I say a hand-carried letter gets read? Weaver keep you.",markman:"Ha. About time. Good.",
      aurennais:"Then I have worried for nothing, Master, and I am glad to have paid for the news.",oldblood:"…Good."},
    wait:{gatelander:()=>"Nothing yet. The roads are slow this time of year.",markman:o=>`Nothing yet. ${erCap(o.he)}'ll write.`,aurennais:()=>"No letter yet, Master. I expect the courier is delayed.",oldblood:()=>"Nothing yet."},
    knew:{gatelander:"You knew. You knew the last time.",markman:"You knew. Last time. You knew.",aurennais:"You knew, Master, when you were last here.",oldblood:"You knew."}};
  // S1600 — errand 4, *Say the Name at the Door*: o is the errand (who, gate, dir, day) with its pronouns. Never an Old Blood giver's:
  // theirs is the one line to the ask, and it pays nothing.
  const ER_NAME={
    hint:{gatelander:o=>`We buried ${o.who} on ${o.day}. The house is too quiet for itself.`,markman:o=>`Buried ${o.who}. Last week. Don't say sorry.`,
      aurennais:o=>`You will forgive the black, Master. We buried ${o.who} this week.`},
    offer:{gatelander:o=>`There's one thing. The old custom: the name said at the door of the gate, so they go into the stone and hold up the rest of us. I can't walk that far now, and the priest only says it in the chapel. ${o.gate} is ${o.dir} of here. Say '${o.who}' at the door for me. That's all. That's all it is.`,
      markman:o=>`Aye. One thing. My mother held with it: you say the name at a gate, they go in the stone. Priests want paying to say it. I'll not pay a priest. ${o.gate}. ${erCap(o.dir)}. Say '${o.who}' there.`,
      aurennais:o=>`Perhaps one thing, Master. The Prior blessed ${o.who} into the gate at the service, as is proper, but the custom of my family is that the name is also spoken at the door itself, by someone living. ${o.gate} lies ${o.dir} of here. I would pay the usual fee.`},
    done:{gatelander:o=>`Then ${o.who}'s in the stone, and the stone's holding. Weaver keep ${o.him}. Here, take the bread at least, and this.`,
      markman:()=>"Good. Done, then. I owe you a drink. Collect it.",aurennais:()=>"Then it is properly done, Master, by the Church and by the family both. Your fee."},
    oldblood:"We bury ours in the ground. Not at the doors. My grandmother would not say why. I do not either."};
  // S1677 — errand 5, *The Debt*: o is the errand (who, town, dir, n, goods). The debtor speaks in the debtor's own people's words.
  const ER_DEBT_TRADES=new Set(['innkeeper','trader','smith','cooper','carter']);
  const ER_DEBT_GOODS={innkeeper:'a winter’s drink and board',trader:'salt and cloth',smith:'a plough-iron and the shoeing',cooper:'a dozen barrels',carter:'the carriage of a harvest'};
  const ER_DEBT={
    hint:{gatelander:"There's money owed me that'll never walk here on its own.",markman:"Someone owes me. Annoys me more than the money.",
      aurennais:"There is an account outstanding, Master, that I would like to close.",oldblood:"I am owed."},
    offer:{gatelander:o=>`${o.who}, in ${o.town}. ${o.n} gold, for ${o.goods}, since the spring. A debt's like a stone in the shoe: no weight at all, and you feel it every step. Get it from them and a fifth of it's yours.`,
      markman:o=>`${o.who}. ${o.town}, ${o.dir}. Owes me ${o.n}. Get it. You keep a fifth.`,
      aurennais:o=>`${o.who}, of ${o.town}, owes this house ${o.n} gold, Master, against ${o.goods}. The note is here, witnessed. Collect it and a fifth is your commission; it is the standard rate.`,
      oldblood:o=>`${o.who}. ${o.town}. ${o.n} gold. A fifth is yours.`},
    debtor:{gatelander:o=>`I know. I know it. The barley came up black this year and the ${o.n} is the seed for next. If I give it you, there's no next. But it's theirs, and I'll not say it's not.`,
      markman:()=>"Aye. I owe it. Boat went down in the strait. Got this much left. Take it if you're taking it.",
      aurennais:()=>"I acknowledge the debt, Master, and the note. My father is ill and the physician's account came first. I can pay it; I cannot pay it and him.",
      oldblood:()=>"I owe it. I have it. I need it."},
    pay:{gatelander:"There. And may it do them more good than it'd have done me.",markman:"There. Go.",aurennais:"Paid, Master. Witnessed, if they want it witnessed.",oldblood:"There."},
    paid:{gatelander:"Why would you — no, don't tell me, I'd only argue. Weaver keep you, stranger.",markman:"Why? …Never mind. Aye. Thanks.",
      aurennais:"I am in your debt now, Master, and I do not know the terms. I will find them out.",oldblood:"I will remember the face.",oldbloodToOld:"I will try to remember the face."},
    spared:{gatelander:"Tell them I'll pay at the harvest, so, and it'll be true.",markman:"Aye. Owe you one, then.",
      aurennais:"Then I owe you a discretion, Master. It is the dearer debt.",oldblood:"Good."}, /* S1677 — the debtor's answer to *Keep it*, which the draft left unwritten */
    keep:{gatelander:"Haven't, or won't? No, don't answer that. I'll write it off, and I'll not be lending there again.",markman:"Then I'll go myself.",
      aurennais:"Then the note stands, Master, and I will put it in the hands of someone less sentimental.",oldblood:"Then they have not."}};
  function erPro(o){const f=!!o.fem;return Object.assign({},o,{she:f?'she':'he',he:f?'she':'he',her:f?'her':'him',him:f?'her':'him',his:f?'her':'his'});}
  function erPeople(def){return ER_SHARED[def.people]?def.people:'gatelander';}
  function erTag(def){return def.name+(def._twin?' '+def._twin:'');}
  function erPre(def,site){return 'er:'+site.id+':'+erTag(def)+':';}
  function erRecs(def,site){const pre=erPre(def,site);return QJ().filter(q=>q.kind==='errand'&&String(q.id).startsWith(pre));}
  function erWeek(){return Math.floor((worldState.gameTimeAbsMinutes||0)/(1440*7));}
  function erGiver(def,site){return !!(site&&def&&def.bio&&ER_ROLES.has(def.role)&&!def.authored&&!def.keepName&&!def._lost);}
  function erHerb(site,r){const b=lairBiome(site);const k=b==='tundra'||b==='moor'?'coldmoss':b==='wastes'||b==='wasteland'||b==='dunes'?'ashwort':b==='forest'||b==='autumn'||b==='plains'?'silverleaf':'goldenrod';
    const rd=roadOutFixed(site),o=rd&&siteAnywhere(rd.a===site.id?rd.b:rd.a);const dir=o?compassWord(o.x-site.x,o.z-site.z):['north','north-east','east','south-east','south','south-west','west','north-west'][Math.floor(r()*8)];
    return {key:k,herb:HERB_DEF[k].name,place:ER_HERB[k],dir};}
  // the week's roll: null, or the errand on offer (which, how many, how long). Built: the fever (only a giver with children) and the letter.
  function errandFor(def,site){
    if(!erGiver(def,site))return null;const wk=erWeek(),R=erRecs(def,site);
    if(R.some(q=>!q.turnedIn||q.week===wk))return null;
    if(erHedgeQ(def,site))return null; /* S2021 — in a quarrel with the neighbour */
    {const L=erLetterAgain(R,wk);if(L)return L;}
    {const H=erHedgeRoll(def,site,wk);if(H)return H;} /* S2021 — the hedge, on the pair's own stream */
    const r=seededRng('errand',site.id+':'+erTag(def)+':'+wk);if(r()>=.2)return null;
    {const N=erNameRoll(def,site,wk,R.length);if(N)return N;}
    {const D=erDebtRoll(def,site,wk,R.length);if(D)return D;} /* S1677 — the debt, on its own stream */
    {const B=erBorrowRoll(def,site,wk,R.length);if(B)return B;} /* S1722 — the borrowed thing, on its own stream */
    {const W=erWatchRoll(def,site,wk,R.length);if(W)return W;} /* S1776 — the watch, on its own stream */
    {const P=erPrayerRoll(def,site,wk,R.length);if(P)return P;} /* S1817 — the prayer, on its own stream */
    {const F=erFishRoll(def,site,wk,R.length);if(F)return F;} /* S1857 — the wedding's fish, on its own stream */
    {const U=erRubRoll(def,site,wk,R.length);if(U)return U;} /* S1908 — the rubbing, on its own stream */
    {const C=erCartRoll(def,site,wk,R.length);if(C)return C;} /* S1947 — the stuck cart, on its own stream */
    {const K=erChildRoll(def,site,wk,R.length);if(K)return K;} /* S1981 — the child at the gate, on its own stream */
    {const s=seededRng('errand-sub',site.id+':'+erTag(def)+':'+wk),kids=def.bio.kids>0,pref=def.bio.wish==='to hear from my daughter'||def.bio.worry==='my brother went for a soldier and never wrote'; /* S1554 — the sub on its own stream, so a fever's herb, count and date roll as before */
      if(pref||!kids||s()<.5){const L=erLetter(def,site,s,wk,R.length);if(L||!kids)return L;}}
    const n=2+Math.floor(r()*3),days=3+Math.floor(r()*3),H=erHerb(site,r),day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
    return Object.assign(H,{sub:'fever',n,nw:ER_NUM[n],due:(day+days)*1440,date:calDateLine((day+days)*1440),week:wk,idx:R.length});}
  // S1554 — the letter: a town of 45 pad or more within 900, as the lord's letter picks; whom it is for, by the giver's bio where it says; what is true there, on the errand's own id
  function erLetter(def,site,s,wk,idx){const others=sitesNearFixed(site,900).filter(t=>t.pad>=45&&t.kind!=='portal'&&t.id!==site.id);if(!others.length)return null;
    const t=others[Math.floor(s()*Math.min(4,others.length))];
    const rel=def.bio.wish==='to hear from my daughter'?'daughter':def.bio.worry==='my brother went for a soldier and never wrote'?'brother':s()<.5?'sister':'old friend';
    const fem=rel==='daughter'||rel==='sister'||(rel==='old friend'&&s()<.5);const bank=NAMES[(PEOPLES[erPeople(def)]||{}).names]||NAMES.irish;
    let who=pick(s,fem?bank.f:bank.m);if(who===def.name)who=pick(s,fem?bank.f:bank.m);
    const tr=seededRng('errand-letter',erPre(def,site)+idx)();
    return {sub:'letter',who,rel,fem,town:t.name,siteId:t.id,tx:t.x,tz:t.z,dir:compassWord(t.x-site.x,t.z-site.z),truth:tr<1/3?'there':tr<2/3?'gone':'dead',week:wk,idx};}
  // a letter lied about: four game-weeks on, the giver writes again to the same one, and what is true there has not changed
  function erLetterAgain(R,wk){const q=R.filter(x=>x.sub==='letter').pop();if(!q||!q.turnedIn||q.data.told!=='lie'||wk<(q.data.toldWeek||0)+4)return null;
    const d=q.data;return {sub:'letter',who:d.who,rel:d.rel,fem:d.fem,town:d.town,siteId:d.siteId,tx:d.x,tz:d.z,dir:d.dir,truth:d.truth,again:true,week:wk,idx:R.length};}
  // S1600 — the name: one errand in four of the week's, on its own stream, to a Gatelander or Aurennais giver, a Markman with no
  // living spouse in their bio (who answers *Married to…* otherwise), or an Old Blood giver's one line; at the nearest old gate
  // (not a fort, a lair or a great gate) within 1,200 of the town. The dead is named from the giver's people's bank.
  function erGate(site){let best=null,bd=1200;for(const e of CELL_DOORS){if(e.kind==='fort_door'||e.lair||greatSchoolOf(e))continue;const w=dungeonWorldPos[e.seed];if(!w)continue;
      const d=Math.hypot(w.x-site.x,w.z-site.z);if(d<bd){bd=d;best={seed:e.seed,gate:e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'The old gate'),gx:w.x,gz:w.z,dir:compassWord(w.x-site.x,w.z-site.z)};}}
    return best;}
  function erNameRoll(def,site,wk,idx){const p=erPeople(def),s=seededRng('errand-name',site.id+':'+erTag(def)+':'+wk);if(s()>=.25)return null;
    if(p==='oldblood')return {sub:'name',oldblood:true,week:wk,idx};if(p==='markman'&&def.bio.spouse)return null;
    const G=erGate(site);if(!G)return null;const fem=s()<.5,bank=NAMES[(PEOPLES[p]||{}).names]||NAMES.irish;let who=pick(s,fem?bank.f:bank.m);if(who===def.name)who=pick(s,fem?bank.f:bank.m);
    const k=1+Math.floor(s()*6),day=calDay((worldState.gameTimeAbsMinutes||0)-k*1440).day.name;
    return Object.assign(G,{sub:'name',who,fem,day,week:wk,idx});}
  // on the truth of a death (errand 1), the giver who is not Old Blood offers the name at once, at the player's ask
  function erNameAfter(def,site,d){if(erPeople(def)==='oldblood'||erRecs(def,site).some(q=>!q.turnedIn))return null;const G=erGate(site);if(!G)return null;
    return Object.assign(G,{sub:'name',who:d.who,fem:d.fem,week:erWeek(),idx:erRecs(def,site).length,after:true});}
  // the door: while a name is owed there, E says it (the prompt and the press are the world's door's, 90-main.js and 50-travel.js)
  function erNameDue(portal){if(!portal||portal.seed==null)return null;return qActive().find(q=>q.kind==='errand'&&q.sub==='name'&&!q.data.said&&q.data.seed===portal.seed)||null;}
  function erNamePrompt(portal){return erNameDue(portal)?"Press 'E' to say the name":null;}
  function erNameSay(portal){const q=erNameDue(portal);if(!q)return false;const d=q.data;d.said=true;const line=`You say the name at the door of ${d.gate}: ${d.who}.`;
    addLog('🕯',line);qJournal(q,'ready',line);const S=worldState.story,V=worldState.varek;
    showMsg(line,'#e8d8a0');d.felt=playerPeople()==='oldblood'||!!(S&&S.choice)||!!(V&&V.done&&Object.keys(V.done).length);
    if(d.felt)setTimeout(()=>showMsg('The stone is warm under your hand. Then it is not.','#a8b8c8'),2400);return true;}
  // S1677 — the debt: a giver of the trades that give credit (innkeeper, trader, smith, cooper, carter), or any Aurennais giver,
  // one errand in three of the week's on its own stream (a letter the giver's bio asks for comes first); a town of 45 pad or more
  // within 700; the debtor named from that town's people's bank and spawned at a resident's door, as the letter's addressee is.
  function erDebtRoll(def,site,wk,idx){const p=erPeople(def);if(!ER_DEBT_TRADES.has(def.bio.trade)&&p!=='aurennais')return null;
    if(def.bio.wish==='to hear from my daughter'||def.bio.worry==='my brother went for a soldier and never wrote')return null;
    const s=seededRng('errand-debt',site.id+':'+erTag(def)+':'+wk);if(s()>=1/3)return null;
    const others=sitesNearFixed(site,700).filter(t=>t.pad>=45&&t.kind!=='portal'&&t.id!==site.id);if(!others.length)return null;
    const t=others[Math.floor(s()*Math.min(4,others.length))],dp=peopleOfNpc(t,s),fem=s()<.5,bank=NAMES[(PEOPLES[dp]||{}).names]||NAMES.irish;
    let who=pick(s,fem?bank.f:bank.m);if(who===def.name)who=pick(s,fem?bank.f:bank.m);
    const tier=Math.max(1,worldTierAt(site.x,site.z)||1),n=Math.min(80,30+12*(tier-1)+Math.floor(s()*10));
    return {sub:'debt',who,fem,dp,n,goods:ER_DEBT_GOODS[def.bio.trade]||'goods supplied',town:t.name,siteId:t.id,tx:t.x,tz:t.z,dir:compassWord(t.x-site.x,t.z-site.z),week:wk,idx};}
  // the debtor's door: once you come near the town, at a resident's door, with the one topic and its three answers
  function erDebtTick(q){const d=q.data;if(q._npc||d.choice)return;if(Math.hypot(px-d.x,pz-d.z)>160)return;
    const S=SETTLE.get(d.siteId),site=siteAnywhere(d.siteId);if(!S||!site)return;const doors=(S.residents||[]).filter(R=>R.door);if(!doors.length)return;
    const R=doors[Math.floor(seededRng('errand-door',q.id)()*doors.length)],x=R.door.x+.8,z=R.door.z+.8;
    const def=makeDef(site,site.reg||'irish',seededRng('errand-debtor',q.id),'Villager',d.who,{x,z,keepName:true,people:d.dp,topics:[erDebtTopic(q.id)]});def._erDebt=q.id;
    const n=spawnNPC(def,R.ry||0,true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);q._npc=n;}
  function erDebtTopic(id){const live=()=>qActive().find(x=>x.id===id);
    return {quest:true,avail:()=>{const q=live();return !!q&&!q.data.choice;},get label(){const q=live();return `${q?q.giver:'They'} sent me about the money.`;},
      get response(){const q=live();return q?ER_DEBT.debtor[q.data.dp](q.data):'';},
      get follow(){const q=live();if(!q)return [];const dp=q.data.dp,n=q.data.n;return [
        {label:'Pay it. It’s owed.',fn:()=>erDebtChoose(id,'pay')||ER_DEBT.pay[dp]},
        {label:'I’ll pay it for you.',fn:()=>gold<n?`You have not got ${n} gold.`:(erDebtChoose(id,'payfor')||(dp==='oldblood'&&playerPeople()==='oldblood'?ER_DEBT.paid.oldbloodToOld:ER_DEBT.paid[dp]))},
        {label:'Keep it. I’ll tell them something.',fn:()=>erDebtChoose(id,'keep')||ER_DEBT.spared[dp]}];}};}
  // the choice at the debtor's door: the debtor's town's favour now, the giver's at the turn-in (errandTurnIn)
  function erDebtChoose(id,choice){const q=qActive().find(x=>x.id===id);if(!q||q.data.choice)return null;const d=q.data;d.choice=choice;
    if(choice==='payfor'){gold-=d.n;updateHUD();}
    addFavor(d.siteId,choice==='pay'?-1:choice==='payfor'?2:1);
    qJournal(q,'ready',choice==='pay'?`${d.who} paid the ${d.n} gold. Carry it back to ${q.giver}.`:choice==='payfor'?`You paid ${d.who}'s ${d.n} gold yourself. ${q.giver} need not know.`:`You left ${d.who} the ${d.n} gold. ${q.giver} will want to hear something.`);
    return null;}
  // S1722 — errand 2, *The Borrowed Thing* (approved 14 Oct 2026): the giver's thing by trade, lent to someone in a town within 700;
  // the borrower needs it yet or sold it (rolled on the errand's id), and speaks in their own people's words. {work} in the Gatelander's
  // line, the borrower's answers to *Keep it a month* and *Keep it, you need it more*, and the giver's answer to the month were left
  // unwritten by the draft and are added here in its register. The shepherd's *good shears* and the net-mender's *netting needles* are
  // a *pair of shears* and a *needle-case*, so that every line's *a good {thing} is* and *I sold it* agree.
  const ER_BORROW_THING={farmer:['plough-iron','ploughing'],weaver:['warping-frame','web'],cooper:['croze','cask'],fisher:['long net','season’s fishing'],
    shepherd:['pair of shears','shearing'],thatcher:['leggett','roof'],carter:['spare wheel','hauling'],beekeeper:['smoker','taking of the honey'],
    midwife:['birthing stool','lying-in'],'net-mender':['needle-case','mending'],smith:['swage block','ironwork']};
  const ER_BORROW={
    hint:{gatelander:o=>`A good ${o.thing} is missed most when it's lent.`,markman:o=>`Haven't got my ${o.thing}. Annoys me.`,
      aurennais:o=>`I find myself without my ${o.thing}, Master. A loan, overdue.`,oldblood:o=>`My ${o.thing} is not here.`},
    offer:{gatelander:o=>`${o.who}, over in ${o.town}, had the lend of my ${o.thing} at the back end of last year. A lend's a lend, but a year is a gift, and I never gave it. Would you put them in mind of it? Kindly, now.`,
      markman:o=>`${o.who}. ${o.town}. Took my ${o.thing} in the autumn. Said a week. Get it back.`,
      aurennais:o=>`I lent my ${o.thing} to ${o.who} of ${o.town}, Master, on a handshake, which was my error. There was no term set. I would like it returned, or its value.`,
      oldblood:o=>`${o.who}. ${o.town}. They have my ${o.thing}. Bring it.`},
    need:{gatelander:o=>`Ah, now. I'll not say it's not theirs. But the ${o.work} is half done and there's no doing the half without it. Another month, and I'll carry it back myself and a cake with it.`,
      markman:()=>"Aye, I've got it. Using it. Two weeks more and they'll have it back. Tell them that.",
      aurennais:()=>"I have it, Master, and I do not dispute the debt. I would ask an extension, a month, on the same terms. The work is contracted and I cannot finish it without.",
      oldblood:()=>"I have it. I am using it. A month."},
    sold:{gatelander:o=>`…I sold it. Winter was long and the children were longer. I've ${o.n} gold of what it fetched. Take that, and my shame with it, and tell them I'm sorry.`,
      markman:o=>`Sold it. Needed the coin. Here's what I got for it. ${o.n} gold. Not all of it, but most.`,
      aurennais:o=>`I must be candid, Master. It was sold, in a bad month. I can offer ${o.n} gold toward its value now, and the balance by the season's end.`,
      oldblood:()=>"Sold. Here is the coin."},
    take:{gatelander:"Take it, so. And may you never need a thing you haven't got.",markman:"Fine. Take it.",aurennais:"As you say, Master. The debt is discharged.",oldblood:"Take it."},
    month:{gatelander:"A month, then, and not a day over it. You have my word, and the cake's a promise too.",markman:"Aye. Good.",
      aurennais:"Then the extension is granted, Master, and I will keep its term.",oldblood:"A month."},
    spared:{gatelander:"That's a kindness I'll be a long while paying back. I'll start with them, so.",markman:"…Aye. Thanks.",
      aurennais:"That is generous past any term, Master. The balance will reach them in time, by my own hand.",oldblood:"Good."},
    monthDone:{gatelander:"A month, is it. Well, a promise is a lend too, and I've lent worse. Here's half, for the asking.",markman:"A month. Aye. Half, then. Half a job.",
      aurennais:"An extension granted on my behalf, Master. I will honour it. Half the fee, as half the matter is settled.",oldblood:"A month. Half."},
    back:{gatelander:o=>`${o.who} brought back the ${o.thing}, and a cake. A cake!`,markman:o=>`Got my ${o.thing} back. Took ${o.him} long enough.`,
      aurennais:o=>`The ${o.thing} was returned, Master, on the day. I was mistaken in ${o.who}.`,oldblood:()=>"It came back."},
    kept:{gatelander:o=>`${o.who} says you had the coin. I'd not have thought it of you.`,markman:()=>"Heard you took the coin. Heard you kept it.",
      aurennais:()=>"I am told the sum was paid to you, Master. I have not received it.",oldblood:()=>"You had the coin."},
    forgiven:{gatelander:"Well. A kindness done with another's goods is still a kindness, I suppose. I'll get over it.",markman:o=>`My ${o.thing}. Your charity. Aye. Thanks for nothing.`,
      aurennais:"That was not yours to forgive, Master. But it is done.",oldblood:"Then it is theirs."}};
  function erLine(v,o){return typeof v==='function'?v(o):v;}
  // one errand in four of the week's, on its own stream, after the name and the debt (a letter the giver's bio asks for comes first)
  function erBorrowRoll(def,site,wk,idx){if(def.bio.wish==='to hear from my daughter'||def.bio.worry==='my brother went for a soldier and never wrote')return null;
    const s=seededRng('errand-borrowed',site.id+':'+erTag(def)+':'+wk);if(s()>=.25)return null;
    const others=sitesNearFixed(site,700).filter(t=>t.pad>=45&&t.kind!=='portal'&&t.id!==site.id);if(!others.length)return null;
    const t=others[Math.floor(s()*Math.min(4,others.length))],dp=peopleOfNpc(t,s),fem=s()<.5,bank=NAMES[(PEOPLES[dp]||{}).names]||NAMES.irish;
    let who=pick(s,fem?bank.f:bank.m);if(who===def.name)who=pick(s,fem?bank.f:bank.m);
    const [thing,work]=ER_BORROW_THING[def.bio.trade]||['long ladder','gable'];
    return {sub:'borrowed',who,fem,dp,thing,work,town:t.name,siteId:t.id,tx:t.x,tz:t.z,dir:compassWord(t.x-site.x,t.z-site.z),week:wk,idx};}
  // the borrower's door: once you come near the town, at a resident's door, with the one topic; the coin kept past 14 days lapses
  function erBorrowTick(q){if(erLapse(q))return;const d=q.data;if(q._npc||d.choice)return;if(Math.hypot(px-d.x,pz-d.z)>160)return;
    const S=SETTLE.get(d.siteId),site=siteAnywhere(d.siteId);if(!S||!site)return;const doors=(S.residents||[]).filter(R=>R.door);if(!doors.length)return;
    const R=doors[Math.floor(seededRng('errand-door',q.id)()*doors.length)],x=R.door.x+.8,z=R.door.z+.8;
    const def=makeDef(site,site.reg||'irish',seededRng('errand-borrower',q.id),'Villager',d.who,{x,z,keepName:true,people:d.dp,topics:[erBorrowTopic(q.id)]});def._erBorrow=q.id;
    const n=spawnNPC(def,R.ry||0,true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);q._npc=n;}
  function erBorrowTopic(id){const live=()=>qActive().find(x=>x.id===id);
    return {quest:true,avail:()=>{const q=live();return !!q&&!q.data.choice;},get label(){const q=live();return q?`${q.giver} wants the ${q.data.thing} back.`:'';},
      get response(){const q=live();return q?ER_BORROW[q.data.why][q.data.dp](q.data):'';},
      get follow(){const q=live();if(!q)return [];const dp=q.data.dp;return q.data.why==='need'?[
        {label:'Hand it over. It’s not yours.',fn:()=>erBorrowChoose(id,'hand')||ER_BORROW.take[dp]},
        {label:'Keep it a month. I’ll tell them.',fn:()=>erBorrowChoose(id,'month')||ER_BORROW.month[dp]}]:[
        {label:'I’ll take the coin.',fn:()=>erBorrowChoose(id,'coin')||ER_BORROW.take[dp]},
        {label:'Keep it. You need it more.',fn:()=>erBorrowChoose(id,'spare')||ER_BORROW.spared[dp]}];}};}
  // the choice at the borrower's door: the borrower's town's favour now, the giver's at the turn-in (errandTurnIn)
  function erBorrowChoose(id,choice){const q=qActive().find(x=>x.id===id);if(!q||q.data.choice)return null;const d=q.data,now=worldState.gameTimeAbsMinutes||0;d.choice=choice;d.at=now;
    addFavor(d.siteId,choice==='hand'?-1:choice==='month'?1:choice==='spare'?2:0);
    if(choice==='hand')bagAdd({name:`${q.giver}’s ${d.thing}`,ico:'🧰',type:'misc',weight:2,qty:1,unique:true,desc:`Lent to ${d.who} of ${d.town}, and taken back.`});
    if(choice==='coin'){gold+=d.n;tallyGold(d.n); /* S2982 */updateHUD();q.erDue=now+14*1440;}
    qJournal(q,'ready',choice==='hand'?`${d.who} gave up the ${d.thing}. Carry it back to ${q.giver}.`:choice==='month'?`You left ${d.who} the ${d.thing} a month. ${q.giver} will want to hear it.`:
      choice==='coin'?`${d.who} sold the ${d.thing}. You have the ${d.n} gold it fetched, for ${q.giver}.`:`${d.who} sold the ${d.thing}. You left them the coin. ${q.giver} will want to hear it.`);
    return null;}
  function erIsThing(q){return b=>b&&b.type==='misc'&&b.name===`${q.giver}’s ${q.data.thing}`;}
  // the turn-in at home: the thing back (full pay), the month (half), the coin handed over (full), the coin forgiven (nothing)
  function erBorrowTurnIn(q,site,p){const d=q.data,c=d.choice,o=erPro(d);if(q.lapsed||erLapse(q)){q.erUnsaid=false;return ER_BORROW.kept[p](o);}
    if(!c)return ER_SHARED[p].notYet;if(q._npc){duelRemoveNpc(q._npc);q._npc=null;}
    if(c==='hand'){if(!bagCount(erIsThing(q)))return ER_SHARED[p].notYet;bagTake(erIsThing(q),1);}
    if(c==='coin'){if(gold<d.n)return `You have not got ${d.n} gold.`;gold-=d.n;updateHUD();q.erDue=0;}
    if(c==='spare'){q.reward=0;qTurnIn(q);return erLine(ER_BORROW.forgiven[p],o);}
    if(c==='month'){q.reward=Math.round(q.reward/2);qTurnIn(q);addFavor(site,1);return ER_BORROW.monthDone[p];}
    qTurnIn(q);addFavor(site,1);return ER_DONE[p];}
  function erLapse(q){if(!q||q.kind!=='errand'||q.turnedIn||!q.erDue||(worldState.gameTimeAbsMinutes||0)<q.erDue)return false;
    q.turnedIn=true;q.lapsed=true;q.erUnsaid=true;if(q.sub==='borrowed'){addFavor(q.erSite,-1);qJournal(q,'lapsed',`You kept the coin the ${q.data.thing} fetched, and ${q.giver} has heard it.`);return true;} /* S1722 */
    if(q.sub==='prayer'){qJournal(q,'lapsed',`The week passed, and ${q.giver} carried the prayer another way.`);return true;} /* S1817 */
    if(q.sub==='cart'){qJournal(q,'lapsed',`Fourteen days, and ${q.giver}'s cart came out of the ditch without you.`);return true;} /* S1947 */
    if(q.sub==='child'){qJournal(q,'lapsed',`The third day, and ${q.data.who} walked home without you.`);return true;} /* S1981 */
    if(q.sub==='fish'){qJournal(q,'lapsed',`The wedding was held on ${q.data.date}, and no fish of yours on the table.`);return true;} /* S1857 */
    qJournal(q,'lapsed',`The date passed, and the fever in ${q.giver}'s house broke without the ${q.data.herb}.`);return true;}
  // S1776 — errand 6, *The Watch*: a shepherd, a farmer or a beekeeper, or anyone in a village, camp or outpost, has lost a beast in
  // the night. Sit the night within 25 of the giver's door from 22:00 to the morning bell at 05:00 (read on the clock, never the frame):
  // one night in two, on the errand's id and the night, two of the place's cull beast come at 02:00. Out of the circle for more than a
  // game-hour, or the clock jumping an hour (sleep), lapses it. The beasts are live handles kept here, never saved: a load mid-night lays
  // them again. o is the errand (beast, fond, fold, beasts, n).
  const ER_WATCH_AT={shepherd:{beast:'ewe',fond:'ewes',fold:'fold'},beekeeper:{beast:'hive',fond:'honey',fold:'hives'},farmer:{beast:'hen',fond:'hens',fold:'hen-house'}};
  const ER_WATCH_KINDS=new Set(['village','hermit_camp','outpost']);
  const ER_WATCH_R=25,ER_WATCH_FOES={};
  const ER_WATCH={
    hint:{gatelander:o=>`Lost another ${o.beast} in the night. There'll be none left by the feast at this rate.`,markman:o=>`Something's at the ${o.fold}. Nights. I sleep through it.`,
      aurennais:()=>"We have had losses at night, Master, and nobody willing to sit up.",oldblood:()=>"Something comes at night."},
    offer:{gatelander:o=>`If I knew, I'd not need you. Something that's fond of ${o.fond}. Sit up by the ${o.fold} tonight, from the last light to the first bell, and if it comes, see it doesn't go home. I'll have breakfast and ${o.n} gold waiting.`,
      markman:o=>`Don't know. Want you to find out. Sit up at the ${o.fold}, dark to the bell. Kill it if it comes.`,
      aurennais:o=>`I could not say, Master. Sit the night at the ${o.fold}, from ten until the morning bell, and whatever comes, deal with it. The fee is for the night; I do not pay by the carcass.`,
      oldblood:o=>`Sit by the ${o.fold}. Dark to the bell. You will see.`},
    settle:o=>`You settle in by the ${o.fold}.`,moves:o=>`Something moves past the ${o.fold}.`,bell:'The bell. The night is done.',
    left:o=>`The night at the ${o.fold} is lost.`,
    came:{gatelander:o=>`${o.beasts}! I'd have said a fox. That's what comes of saying. Here, and eat.`,markman:()=>"Thought so. Good. Here.",
      aurennais:()=>"Then the losses are explained, Master, and ended. Your fee.",oldblood:()=>"Yes. Them."},
    none:{gatelander:()=>"Nothing came, and nothing was lost. A quiet night's a night's work all the same. Here.",markman:()=>"Nothing? Then it knew you were there. That's the job. Here.",
      aurennais:()=>"Nothing, Master? Then the fee was well spent; the night was kept. Here.",oldblood:()=>"It did not come. It saw you. Good."},
    lapse:{gatelander:()=>"Lost another, and you abed. Ah well. A watch kept asleep is a fence made of wishes.",markman:()=>"Lost another. You weren't there.",
      aurennais:()=>"We lost another in the night, Master. The fee was for the night entire.",oldblood:()=>"It came. You were not there."}};
  function erWatchRoll(def,site,wk,idx){const t=def.bio.trade;if(!ER_WATCH_AT[t]&&!ER_WATCH_KINDS.has(site.kind))return null;
    if(def.bio.wish==='to hear from my daughter'||def.bio.worry==='my brother went for a soldier and never wrote')return null;
    const s=seededRng('errand-watch',site.id+':'+erTag(def)+':'+wk);if(s()>=.25)return null;
    const A=ER_WATCH_AT[t]||ER_WATCH_AT.farmer,foe=CULL_BY_BIOME[lairBiome(site)]||'Wolf',tier=Math.max(1,worldTierAt(site.x,site.z)||1);
    const home=Number.isFinite(def.x)&&Number.isFinite(def.z)&&Math.hypot(def.x-site.x,def.z-site.z)<200;
    return Object.assign({sub:'watch',foe,beasts:plural(2,foe),n:Math.min(40,15+5*(tier-1)),x:home?def.x:site.x,z:home?def.z:site.z,week:wk,idx},A);}
  function erWatchClear(q){const F=ER_WATCH_FOES[q.id];delete ER_WATCH_FOES[q.id];if(!F)return;
    for(const e of F){if(e.dead)continue;if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}}
  function erWatchSpawn(q){const d=q.data,r=seededRng('errand-watch-foe',q.id+':'+d.start),a0=r()*Math.PI*2,F=[];
    for(let i=0;i<2;i++){const a=a0+i*.6,x=d.x+Math.cos(a)*16,z=d.z+Math.sin(a)*16;
      const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,d.foe,null)),q.id+':foe:'+i);if(!e)continue;e.x=x;e.z=z;e._questTag=q.id;e.homeX=d.x;e.homeZ=d.z;e.alert=true;
      if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);F.push(e);}
    ER_WATCH_FOES[q.id]=F;}
  function erWatchLapse(q){const d=q.data;q.turnedIn=true;q.lapsed=true;q.erUnsaid=true;q.erDue=worldState.gameTimeAbsMinutes||0;erWatchClear(q);
    showMsg(ER_WATCH.left(d),'#cc8844');qJournal(q,'lapsed',`You left the ${d.fold}, and ${q.giver} lost another ${d.beast} in the night.`);}
  // the night, on the clock: the circle, the hour out, the jump, the beasts at two and the bell at five
  function erWatchTick(q){const d=q.data;if(d.done)return;const now=worldState.gameTimeAbsMinutes||0;if(now<d.start){d.seen=now;return;}
    const last=Math.max(d.seen==null?d.start:d.seen,d.start);d.seen=now;if(now-last>60)return erWatchLapse(q);
    const inC=!(typeof isInterior==='function'&&isInterior())&&Math.hypot(px-d.x,pz-d.z)<=ER_WATCH_R;
    if(!inC){if(d.outAt==null)d.outAt=last;if(now-d.outAt>60)return erWatchLapse(q);}
    else{d.outAt=null;if(!d.settled){d.settled=true;showMsg(ER_WATCH.settle(d),'#c8b880');}}
    if(d.settled&&now>=d.start+240&&d.came==null){d.came=seededRng('errand-watch-came',q.id+':'+d.start)()<.5;if(d.came){erWatchSpawn(q);showMsg(ER_WATCH.moves(d),'#ffb060');}}
    if(d.came&&!d.killed){if(!ER_WATCH_FOES[q.id])erWatchSpawn(q);if(ER_WATCH_FOES[q.id].every(e=>e.dead)){d.killed=true;delete ER_WATCH_FOES[q.id];}}
    if(now>=d.end&&d.settled&&(!d.came||d.killed)){d.done=true;showMsg(ER_WATCH.bell,'#e8d8a0');qJournal(q,'ready',`The night at the ${d.fold} is kept. Tell ${q.giver}.`);}}
  // S1789 — the watch a jump of the clock by min would lose, read as erWatchTick reads it from its last tick; at 60 on the nose, since the slip's hour always lands a moment over (the Wait and Sleep slip warns by it)
  function erWatchJumpLoses(min){const now=worldState.gameTimeAbsMinutes||0,to=now+min;
    for(const q of qActive()){if(q.done||q.kind!=='errand'||q.sub!=='watch'||q.lapsed)continue;const d=q.data;if(d.done)continue;
      if(to>=d.start&&to-Math.max(d.seen==null?now:Math.min(d.seen,now),d.start)>=60)return q;}
    return null;}
  function erWatchTurnIn(q,site,p){const d=q.data;if(q.lapsed){q.erUnsaid=false;return ER_WATCH.lapse[p](d);}if(!d.done)return ER_SHARED[p].notYet;
    qTurnIn(q);addFavor(site,1);if(p==='gatelander')bagAdd({name:'Loaf of Bread',ico:'🍞',type:'misc',weight:.4,buyPrice:2,sellMult:.3,qty:1});
    return (d.came?ER_WATCH.came:ER_WATCH.none)[p](d);}
  // S1817 — errand 12, *A Prayer Carried* (Asked in Passing, the second run; approved 14 Oct 2026): a prayer for someone of the giver's
  // house, said at the nearest shrine within 1,200 of the god of what is wanted. A Gatelander asks any of the six; a Markman only for
  // someone at sea or down the mine (An Mhuir, An Chloch); an Aurennais only at the Weaver's shrine, whatever the want; an Old Blood
  // giver answers the ask with one line and no errand. Want, god, kin and name on the errand's own stream. Prayed at any shrine of that
  // god (shrineInteract), even on a day the altar is quiet; seven days to do it in. Two lines the draft left unwritten, added in its
  // register: the Markman's hint for the mine, and the Markman's pay said as *{n} gold.* rather than a bare number.
  const ER_PRAYER_WANT={
    muir:{gatelander:o=>`my ${o.rel}, at sea these ten days`,markman:o=>`My ${o.rel}. At sea`,aurennais:o=>`my ${o.rel}, at sea these ten days and not yet returned`},
    speir:{gatelander:o=>`my ${o.rel}, with the barley standing and the sky not settled`,aurennais:o=>`my ${o.rel}, whose harvest stands uncut under an unsettled sky`},
    beithigh:{gatelander:o=>`my ${o.rel}, whose cow is near her calving and not easy`,aurennais:o=>`my ${o.rel}, whose herd is calving`},
    cloch:{gatelander:o=>`my ${o.rel}, gone down the mine at the new moon`,markman:o=>`My ${o.rel}. Down the mine`,aurennais:o=>`my ${o.rel}, who has gone down the mine`},
    teallach:{gatelander:o=>`my ${o.rel}, gone on the road this week`,aurennais:o=>`my ${o.rel}, who opens a shop this week`},
    fiodoir:{gatelander:o=>`my ${o.rel}, near her time with her first`,aurennais:o=>`my ${o.rel}, who is near her time`}};
  const ER_PRAYER={
    hint:{gatelander:()=>"There's a prayer wants saying that I can't walk to say.",markman:o=>o.want==='cloch'?`My ${o.rel}'s down the mine. That's all.`:`My ${o.rel} is at sea. That's all.`,
      aurennais:()=>"I have a petition, Master, for the Weaver's shrine, and no one to carry it."},
    offer:{gatelander:o=>`For ${o.who}, that's ${o.wanted}. The shrine of ${o.god} is ${o.dir}${o.shrine===`Shrine of ${o.god}`?'':`, at ${erThe(o.shrine)}`}. A prayer said at home is a letter; a prayer said at the stone is a hand on the shoulder. Kneel there and say it's from me. That's all. ${o.n} gold, and mine too, next time I'm near one.`,
      markman:o=>`${o.who}. ${o.wanted}. ${o.god}'s shrine. ${erCap(o.dir)}. Kneel there. Say it's from me. I'll not go; they'd see me. ${o.n} gold.`,
      aurennais:o=>`For ${o.who}, Master: ${o.wanted}. The Weaver's shrine${o.shrine===`Shrine of ${o.god}`?'':` at ${erThe(o.shrine)}`}, ${o.dir} of here, is the oldest on this side of the hills, and a petition carried there is, I am told, more carefully attended to. ${o.n} gold for the carrying.`},
    oldblood:"We do not send prayers. We go, or we do not.",
    at:o=>`You pray for ${o.who}, as ${o.giver} asked.`,
    done:{gatelander:"Did you. Did you, now. Then it's said, and at the stone, and that's all a body can do. Here. And the Weaver keep you that carried it.",
      markman:"Good. Here. Don't tell anyone.",aurennais:"Then the petition was delivered, Master. I am obliged. Your fee."},
    lapse:{gatelander:"I walked it myself in the end. My knees have opinions about it.",markman:"Went myself. At night. Nobody saw.",
      aurennais:"The petition was carried by other hands, Master. The fee lapsed with the term."}};
  function erThe(n){return /^Shrine of /.test(n)?'the '+n:n;}
  function erShrineOf(site,key){let best=null,bd=1200;for(const t of sitesNearFixed(site,1200)){if(t.kind!=='shrine'||godOf(t).key!==key)continue;const d=Math.hypot(t.x-site.x,t.z-site.z);if(d<bd){bd=d;best=t;}}return best;}
  function erPrayerRoll(def,site,wk,idx){const p=erPeople(def),s=seededRng('errand-prayer',site.id+':'+erTag(def)+':'+wk);if(s()>=.25)return null;
    if(p==='oldblood')return {sub:'prayer',oldblood:true,week:wk,idx};
    const keys=p==='markman'?['muir','cloch']:Object.keys(ER_PRAYER_WANT);for(let i=keys.length-1;i>0;i--){const j=Math.floor(s()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]];}
    let want=null,god=null,sh=null;for(const k of keys){const g=p==='aurennais'?'fiodoir':k;const t=erShrineOf(site,g);if(t){want=k;god=g;sh=t;break;}}if(!sh)return null;
    const fem=want==='fiodoir'||s()<.5,rel=fem?(s()<.5?'daughter':'sister'):(s()<.5?'son':'brother'),bank=NAMES[(PEOPLES[p]||{}).names]||NAMES.irish;
    let who=pick(s,fem?bank.f:bank.m);if(who===def.name)who=pick(s,fem?bank.f:bank.m);
    const G=GODS.find(x=>x.key===god),o={rel,want};
    return {sub:'prayer',want,godKey:god,god:G.name,rel,fem,who,wanted:ER_PRAYER_WANT[want][p](o),shrine:sh.name,shrineId:sh.id,sx:sh.x,sz:sh.z,dir:compassWord(sh.x-site.x,sh.z-site.z),week:wk,idx};}
  // the altar: an open prayer for this shrine's god is said here, the giver's first and yours second (shrineInteract calls it)
  function erPrayerAt(S){if(!S||!S.god)return false;const q=qActive().find(q=>q.kind==='errand'&&q.sub==='prayer'&&!q.turnedIn&&!q.data.prayed&&q.data.godKey===S.god.key);if(!q)return false;
    const d=q.data;d.prayed=true;d.at=S.site.name;const line=ER_PRAYER.at({who:d.who,giver:q.giver});if(typeof addLog==='function')addLog('🕯',line);qJournal(q,'ready',line);return line;}
  function erPrayerTurnIn(q,site,p){if(q.lapsed||erLapse(q)){q.erUnsaid=false;return ER_PRAYER.lapse[p];}if(!q.data.prayed)return ER_SHARED[p].notYet;
    qTurnIn(q);addFavor(site,1);return ER_PRAYER.done[p];}
  // S1857 — errand 9, *A Fish for the Wedding* (Asked in Passing, the second run; approved 14 Oct 2026): a wedding in the giver's
  // house, in a port or a town within 400 of the sea, four to six days off; the table wants a Fine catch (catchFish's one in eight).
  // A fine fish by six in the morning of the day pays in full; a plain one, half. An innkeeper, a harbourmaster or a shipwright asks
  // more often. Whom they marry and the day on the errand's own stream. On the day, a fine fish brought, the giver greets you with the
  // wedding's line; erWeddingAt(siteId) says the day is on, for the square and the inn's meal (backlog A: those hooks are the look's
  // and the systems builder's files). Two plain fixes: the Gatelander's pay is said as *{n} gold* where the draft had a bare {n}, and a comma follows
  // the Gatelander's {date}, which holds one of its own.
  const ER_FISH={
    hint:{gatelander:()=>"A wedding in the house, and not a decent fish on the coast.",markman:o=>`Wedding on ${o.weekday}. No fish worth the name.`,
      aurennais:o=>`We are marrying ${o.who} on ${o.weekday}, Master, and the table is not yet what it ought to be.`,oldblood:()=>"There is a handfasting. There is no fish."},
    offer:{gatelander:o=>`A fish on the table, a fine one, for the Sea's luck. It's how my mother was married and hers. The boats bring in what the sea gives them, and this week it's giving sprats. Bring me a fine one by ${o.date}, and you'll eat at the wedding, and ${o.n} gold besides.`,
      markman:o=>`A big fish. For the table. The custom. Boats got nothing. Bring one by ${o.date}. ${o.n} gold and a seat.`,
      aurennais:o=>`A fine fish, Master, the centrepiece of the table. The guests will expect one, and the family on the other side will notice its absence; there was a great deal of discussion about the dowry. By ${o.date}, ${o.n} gold and a place at the table.`,
      oldblood:o=>`A fish from the sea. A large one. For the handfasting. By ${o.date}. ${o.n} gold.`},
    fine:{gatelander:o=>`Would you look at that. That's a fish with a past. The Sea's smiled on it and on us. ${o.n} gold, and come on ${o.weekday}, and eat.`,
      markman:()=>"That's a fish. Good. Here. Come and drink.",aurennais:()=>"That is entirely satisfactory, Master. More than. Your fee, and your place at the table is kept.",oldblood:()=>"Good. That one. Come."},
    plain:{gatelander:"A fish is a fish, and a wedding's a wedding. We'll lay a sprig of something by it and nobody'll be the wiser. Here's half, and no hard feelings.",
      markman:"Small. It'll do. Half.",aurennais:"It will serve, Master, if presented well. Half the agreed fee, as the terms were for a fine one.",oldblood:"It is a fish. Half."},
    wed:{gatelander:"Come in, come in. They're married, the fish is eaten, and the Weaver can see we did it right.",markman:"They're wed. Drink. That's all a wedding is.",
      aurennais:"You honour us, Master. The contract is signed and the table was everything it ought to have been.",oldblood:"They are joined. Eat."},
    lapse:{gatelander:"We married them with a ham on the table. The Sea'll forgive a ham. I'm less sure I will.",markman:"Wedding's done. No fish. Fine.",
      aurennais:"The wedding was held without it, Master. It was remarked upon.",oldblood:"It is done. No fish."}};
  const ER_FISH_ROLES=new Set(['Innkeeper','Harbourmaster','Shipwright']);
  const ER_SEA_NEAR=new Map();
  function erSeaNear(site){if(site.kind==='port')return true;if(ER_SEA_NEAR.has(site.id))return ER_SEA_NEAR.get(site.id);let wet=false;
    for(let a=0;a<16&&!wet;a++){const ca=Math.cos(a*Math.PI/8),sa=Math.sin(a*Math.PI/8);for(let r=100;r<=400;r+=100)if(rawH(site.x+ca*r,site.z+sa*r)<SEA_Y-.5){wet=true;break;}}
    ER_SEA_NEAR.set(site.id,wet);return wet;}
  function erFishRoll(def,site,wk,idx){const s=seededRng('errand-fish',site.id+':'+erTag(def)+':'+wk);if(s()>=(ER_FISH_ROLES.has(def.role)?.4:.15))return null;if(!erSeaNear(site))return null;
    const p=erPeople(def),bank=NAMES[(PEOPLES[p]||{}).names]||NAMES.irish;let who=pick(s,s()<.5?bank.f:bank.m);if(who===def.name)who=pick(s,bank.f);
    const wday=Math.floor((worldState.gameTimeAbsMinutes||0)/1440)+4+Math.floor(s()*3);
    return {sub:'fish',who,wday,weekday:calDay(wday*1440).day.name,date:calDateLine(wday*1440),week:wk,idx};}
  // S2043 — a caught fish by what the save keeps: its food (or its icon, a catch from before S2028), not a cooked meal and not the shop's Fresh Fish; `_typeKey` does not survive a reload
  function erCaughtFish(b){return !!b&&!b.meal&&b.name!==SURV_ITEMS.fish.name&&(foodOf(b)==='fish'||b.ico==='🐟');}
  function erIsFish(fine){return b=>erCaughtFish(b)&&(/^Fine /.test(b.name||''))===fine;}
  // the turn-in: a fine fish (full pay, the wedding kept) or a plain one (half); by six in the morning of the day
  function erFishTurnIn(q,site,p,fine){if(q.lapsed||erLapse(q)){q.erUnsaid=false;return ER_FISH.lapse[p];}const isF=erIsFish(fine);if(!bagCount(isF))return ER_SHARED[p].notYet;
    const it=BAG.find(isF);bagTake(isF,1);q.data.fine=fine;q.data.fish=it?it.name:null;if(!fine)q.reward=Math.round(q.reward/2);
    const n=q.reward;qTurnIn(q);addFavor(site,1);return fine?ER_FISH.fine[p]({n,weekday:q.data.weekday}):ER_FISH.plain[p];}
  function erFishTopics(q,site){const p=q.erPeople||'gatelander',out=[];if(q.lapsed||erLapse(q))return [{label:'About that errand.',quest:true,fn:()=>erFishTurnIn(q,site,p,true)}];
    const f=BAG.find(erIsFish(true));if(f)out.push({label:`A fine ${f.name.replace(/^Fine /,'').toLowerCase()}, for the table.`,quest:true,fn:()=>erFishTurnIn(q,site,p,true)});
    if(BAG.find(erIsFish(false)))out.push({label:'It’s not a fine one. It’s what I could get.',quest:true,fn:()=>erFishTurnIn(q,site,p,false)});
    if(!out.length)out.push({label:'About that errand.',quest:true,fn:()=>ER_SHARED[p].notYet});return out;}
  // the day: a fine fish brought for a wedding at this site today
  function erWeddingQ(siteId,R){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
    return (R||QJ()).find(q=>q.kind==='errand'&&q.sub==='fish'&&q.erSite===siteId&&q.turnedIn&&!q.lapsed&&q.data.fine&&q.data.wday===day)||null;}
  function erWeddingAt(siteId){return !!erWeddingQ(siteId);}
  // S1908 — errand 10, *A Rubbing to Be Read* (Asked in Passing, the second run; approved 14 Oct 2026): a grandparent's rubbing of
  // the nearest carved gate within 900 (carvingsNear, by place), read by the Mages' Guild head (the English), an Old Blood townsperson
  // within 900 of the giver's town (the word and its plain sense, and *burn it*), or by you at Mastery (the true name); then told to the
  // giver. Never asked by an Old Blood giver. Pay in full for a reading or for *burn it*, half for *Nobody could read it*; the giver's
  // town a point; the Guild's town a point for its reading told, the Old Blood reader's for *burn it*. Plain fixes: a reading that opens
  // a giver's line is capitalised there (*'A spark'.*), a gate called *The …* is *the …* inside a sentence, and a word with no Mastery name
  // (nameMa null) has no Mastery reading. Looking at the rubbing yourself (erRubLook) is useItem's (S1910).
  const ER_RUB_SENSE={caor:'a spark',sioc:'frost',leigheas:'a cure',sideen:'a gust of breath',smol:'the last of an ember',cloch_ghear:'a sharp stone',
    solas_gheal:'a bright light',tintreach:'lightning',reo:'held fast in ice',ean:'a bird',freamh:'a root',loscadh:'a burning of the land',
    dorcha:'the dark before morning',tonn:'a wave',dul_thart:'going past'};
  const ER_RUB={
    hint:{gatelander:"My grandfather left me a drawing off a gate wall, and no word of what's on it.",markman:"Got a rubbing off a gate. Can't read it. Nobody can.",
      aurennais:"I have a rubbing, Master, from my grandmother's time, which no one in this town has been able to read."},
    offer:{gatelander:o=>`That's the question, isn't it. My grandfather went down ${o.gate} three times and came up with this and a limp. He'd say 'it's a word' and no more. A word's no use folded in a drawer. Find someone who can read it, and tell me what he kept. ${o.n} gold.`,
      markman:o=>`Grandad went down ${o.gate}. Came back with this. Said it was a word. Never said which. Find out. ${o.n}.`,
      aurennais:o=>`It was made in ${o.gate}, Master, by my grandmother, who was in the trade before the trade was licensed. The family has always assumed it is a blessing. I should like to know, and to know it from someone qualified. ${o.n} gold for a reading.`},
    guild:{gatelander:o=>`I can, after a fashion. That stroke's the root and that's the turn. In the Guild's tongue it's '${o.en}'. That's what it does; what it means is another matter, and not one we teach.`,
      markman:o=>`Aye. '${o.en}'. That's what it does. That's all the Guild reads in it.`,
      aurennais:o=>`Certainly, Master. The Guild's reading is '${o.en}'. It is a common enough form; we have it catalogued. Anything beyond the gloss is not the Guild's to give.`,
      oldblood:o=>`The Guild reads it '${o.en}'. I am the Guild here. I read it no further.`},
    old:o=>`${o.ir}. It means ${o.sense}. That is all it says to me. That should be all it says to you. Tell them to put it in the fire.`,
    oldNone:"It is an old word. I know it. I will not say it.",
    fold:'They fold the paper and hand it back.',
    look:{1:o=>`You know the shape. ${o.ir}. No more than that.`,2:o=>`${o.ir}: ${o.en}.`,3:o=>`${o.ir}. ${o.en}. And under that, ${o.ma}.`},
    told:{guild:o=>`The Guild reads it “${o.en}”.`,old:o=>`It’s an old word. It means “${o.sense}”.`,mine:o=>`It says “${o.ma}”.`,none:()=>'Nobody could read it.',burn:()=>'I was told to tell you to burn it.'},
    guildSaid:{gatelander:o=>`'${o.en}'. Is that all. Three trips down a gate for a word you'd find in a book. Well, it's his word, and now it's mine. Here.`,
      markman:o=>`'${o.en}'. Huh. Thought it'd be more. Here.`,
      aurennais:o=>`'${o.en}'. Then it is catalogued, Master, and the family's question is answered as far as a qualified reader can answer it. Your fee.`},
    oldSaid:{gatelander:o=>`'${o.Sense}'. Say it again. …He used to say that, at the door going out. I never knew it was off a wall. Here, and thank you.`,
      markman:o=>`'${o.Sense}'. That's it? …He'd say something like that. Here.`,
      aurennais:o=>`'${o.Sense}'. That is not what the Guild's catalogue would say, I think. But I believe it, Master, and I could not tell you why. Your fee.`},
    mineSaid:{gatelander:o=>`'${o.ma}'. That's a name and not a word. You said it like you'd been told it. I'll not ask who told you. Here.`,
      markman:o=>`'${o.ma}'. Never heard it. You say it like you know. Here.`,
      aurennais:o=>`'${o.ma}'. No catalogue I know of has that, Master. I am not sure whether I have bought a reading or been given one. Your fee, in any case.`},
    noneSaid:{gatelander:"Ah, well. Some things are kept by being lost. Thank you for trying. Here's half.",markman:"Thought so. Half for the walk.",
      aurennais:"Then it remains a family question, Master. Half the fee, for the effort."},
    burnSaid:{gatelander:"Burn it. …Who'd say that? One of the cold-eyed, was it. My grandfather sat with one of them, the night before he went down the last time. You burn it, then. I haven't the hands for it.",
      markman:"Burn it? It's paper. Fine. You do it. I'll not.",
      aurennais:"I cannot be party to destroying a family document, Master. But I find I do not want it in the house. Take it. Do as you think right."}};
  function erGateIn(n){return String(n||'the old gate').replace(/^The /,'the ');}
  function erRubRoll(def,site,wk,idx){const p=erPeople(def);if(p==='oldblood')return null;const s=seededRng('errand-rub',site.id+':'+erTag(def)+':'+wk);if(s()>=.2)return null;
    let c=null;try{c=carvingsNear(site.x,site.z,900)[0]||null;}catch(e){c=null;}if(!c||!WORD_BY[c.word])return null;
    return {sub:'rub',seed:c.seed,word:c.word,gate:c.name,gx:c.x,gz:c.z,dir:compassWord(c.x-site.x,c.z-site.z),week:wk,idx};}
  function erRubWords(d){const w=WORD_BY[d.word]||{};const sense=ER_RUB_SENSE[d.word]||null;
    return {ir:w.nameIr||d.word,en:w.nameEn||d.word,ma:w.nameMa||null,sense,Sense:sense?sense[0].toUpperCase()+sense.slice(1):null};}
  function erIsRub(q){return b=>b&&b.type==='misc'&&b.erRub===q.id;}
  function erRubOpen(){return qActive().filter(q=>q.kind==='errand'&&q.sub==='rub'&&!q.turnedIn&&bagCount(erIsRub(q))>0);}
  // your own reading: the gate's carving touched (sigilsRead), at your tier for its word
  function erRubMine(d){const read=worldState.sigilsRead||{};if(!read[d.seed])return 0;return Math.min(3,(typeof knownWords!=='undefined'&&knownWords[d.word])||0);}
  function erRubLook(it){const q=it&&it.erRub&&qActive().find(q=>q.id===it.erRub&&!q.turnedIn);if(!q)return null;const t=erRubMine(q.data);if(!t)return null;
    const o=erRubWords(q.data),line=ER_RUB.look[t===3&&!o.ma?2:t](o);showMsg(line,'#c8d8f0');return line;}
  // the readers' named actions: the Guild's reading and the Old Blood's, each kept on the record with the reader's town
  function erRubReadGuild(q,site,gp){const o=erRubWords(q.data),d=q.data;if(!d.guild){d.guild=site.id;qJournal(q,'ready',`The Mages' Guild at ${site.name} reads ${q.giver}'s rubbing as '${o.en}'.`);}
    return ER_RUB.guild[ER_RUB.guild[gp]?gp:'markman'](o);}
  function erRubReadOld(q,site){const o=erRubWords(q.data),d=q.data;if(!o.sense)return ER_RUB.oldNone;
    if(!d.old){d.old=site.id;qJournal(q,'ready',`An Old Blood reader at ${site.name} says ${q.giver}'s rubbing means '${o.sense}', and that it should be burned.`);}
    showMsg(ER_RUB.fold,'#c8b878');return ER_RUB.old(o);}
  // two rubbings open at once: each asked by its giver's name, so neither label hides the other
  function erRubAskLabel(q,many){return many?`Can you read ${q.giver}'s rubbing?`:'Can you read this?';}
  function erRubGuildTopics(site,gp){const Q=erRubOpen();return Q.map(q=>({label:erRubAskLabel(q,Q.length>1),quest:true,fn:()=>erRubReadGuild(q,site,gp)}));}
  function erRubReaderTopics(def,site){if(!def||def.people!=='oldblood'||!def.bio||def.authored||def._lost)return [];const pre=erPre(def,site);
    const Q=erRubOpen().filter(q=>{const g=siteAnywhere(q.erSite);return !String(q.id).startsWith(pre)&&g&&Math.hypot(g.x-site.x,g.z-site.z)<=900;});
    return Q.map(q=>({label:erRubAskLabel(q,Q.length>1),quest:true,fn:()=>erRubReadOld(q,site)}));}
  // the turn-in: what you tell the giver, each label only if you have it
  function erRubTell(q,site,p,how){const o=erRubWords(q.data),d=q.data;bagTake(erIsRub(q),1);d.told=how;if(how==='none')q.reward=Math.round(q.reward/2);
    qTurnIn(q);addFavor(site,1);if(how==='guild'&&d.guild)addFavor(d.guild,1);
    if(how==='burn'){if(d.old)addFavor(d.old,1);bagAdd({name:`Rubbing: ${d.gate}`,ico:'📜',type:'rubbing',seed:d.seed,gate:d.gate,weight:.2,sellMult:.3,buyPrice:60,qty:1});}
    return how==='guild'?ER_RUB.guildSaid[p](o):how==='old'?ER_RUB.oldSaid[p](o):how==='mine'?ER_RUB.mineSaid[p](o):how==='burn'?ER_RUB.burnSaid[p]:ER_RUB.noneSaid[p];}
  function erRubTopics(q,site){const p=ER_RUB.offer[q.erPeople]?q.erPeople:'gatelander',d=q.data,o=erRubWords(d),out=[];
    if(!bagCount(erIsRub(q)))return [{label:'About that errand.',quest:true,fn:()=>ER_SHARED[p].notYet}];
    if(d.guild)out.push({label:ER_RUB.told.guild(o),quest:true,fn:()=>erRubTell(q,site,p,'guild')});
    if(d.old&&o.sense)out.push({label:ER_RUB.told.old(o),quest:true,fn:()=>erRubTell(q,site,p,'old')});
    if(erRubMine(d)>=3&&o.ma)out.push({label:ER_RUB.told.mine(o),quest:true,fn:()=>erRubTell(q,site,p,'mine')});
    out.push({label:ER_RUB.told.none(o),quest:true,fn:()=>erRubTell(q,site,p,'none')});
    if(d.old&&o.sense)out.push({label:ER_RUB.told.burn(o),quest:true,fn:()=>erRubTell(q,site,p,'burn')});
    return out;}
  // S1947 — errand 7, *The Stuck Cart* (Asked in Passing, the second run; approved 14 Oct 2026): a carter, a farmer, a cooper or a
  // trader has a cart in the ditch on a road out of town, 150 to 300 along it from the town's end (where, on the errand's own stream).
  // At the cart, E: lift it (Might 5 or more), or unload it, lift it and load it again, two game-hours (advanceClock). While you unload,
  // on a road not yet cleared, one time in three on the errand's id two of the road's bandits come up it (keyed <id>:foe:<k>); killed,
  // the giver's town takes a point more. The cart is home before you are: once shifted it stands on the road until you are 40 away.
  // Fourteen days to do it in. The cart's mesh and the bandits are live handles kept here, never saved. The draft's miller is left out
  // (no generated townsperson is one); the slip's line over its labels, its *Leave it.* and the journal's lines are added, plainly.
  const ER_CART_TRADES=new Set(['carter','farmer','cooper','trader']);
  const ER_CART={
    hint:{gatelander:"I'd a cart this morning. I've a ditch with a cart in it now.",markman:"Cart's in the ditch. Out the road.",
      aurennais:"My cart is in a ditch on the road, Master, with the day's goods in it.",oldblood:"The wain is in the ditch."},
    offer:{gatelander:o=>`Out the ${o.dir} road, a half-hour on, nose down in the ditch where the road's gone soft. I'd the strength for it once. A cart's like a grudge: easy got into, hard got out of. Shift it for me and there's ${o.n} gold in it.`,
      markman:o=>`${erCap(o.dir)} road. Half an hour out. Wheel's in the ditch and my back's done. Lift it. ${o.n} gold.`,
      aurennais:o=>`On the ${o.dir} road, Master, perhaps half an hour out. The wheel has gone into the ditch and the goods are owed in town by evening. If you could free it, ${o.n} gold, and the goods can still be delivered as contracted.`,
      oldblood:o=>`The ${o.dir} road. A half-hour. Lift it out. ${o.n} gold.`},
    prompt:"Press 'E' to see to the cart",slip:'The cart lies nose down in the ditch, one wheel off the ground.',
    lift:'Lift it.',unload:'Unload it, lift it, load it again.',leave:'Leave it.',
    lifted:'You get your shoulder under the bed and heave. The wheel comes up out of the ditch.',stuck:'It does not shift.',
    unloaded:'Two hours, sack by sack. The cart comes out light, and goes back heavy.',band:'Someone is coming up the road.',
    told:"Your cart's out of the ditch.",
    done:{gatelander:"So it is, and on its four wheels and not three. Here, and the Weaver keep your back.",markman:"Saw it come in. Good. Here.",
      aurennais:"It arrived an hour ago, Master, with the goods entire. Your fee, as agreed.",oldblood:"The wain came home. Good."},
    road:{gatelander:"And them on the road that came at you — I'll not ask. A road's only as safe as the last one to walk it.",markman:"Heard about the road. Good work. Drinks are on me, if I'm there.",
      aurennais:"And I understand the road was cleared of a certain difficulty. The town is in your debt, Master, and so am I.",oldblood:"The road is quieter."},
    lapse:{gatelander:"My cousin came with the ox in the end. An ox doesn't promise; it just pulls.",markman:"Got it out myself. Took the day.",
      aurennais:"The cart was recovered by other means, Master. The goods were late; I paid the penalty.",oldblood:"It is out. Not by you."}};
  const ER_CART_LIVE={};
  function erCap(s){s=String(s||'');return s.charAt(0).toUpperCase()+s.slice(1);}
  // the point on a road out of the town, measured from the town's end; null when no built road ends at the site or none is long enough
  function erCartPoint(site,s){const rds=ROADS.filter(r=>r.def&&r.def.via!=='quay'&&(r.def.a===site.id||r.def.b===site.id)&&r.pts&&r.pts.length>1);if(!rds.length)return null;
    const rd=rds[Math.floor(s()*rds.length)],far=s(),L=150+far*150;let pts=rd.pts;
    if(Math.hypot(pts[pts.length-1].x-site.x,pts[pts.length-1].z-site.z)<Math.hypot(pts[0].x-site.x,pts[0].z-site.z))pts=pts.slice().reverse();
    let run=0;for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],seg=Math.hypot(b.x-a.x,b.z-a.z);if(run+seg>=L){const f=(L-run)/(seg||1),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
        return {x,z,ang:Math.atan2(b.x-a.x,b.z-a.z),ra:rd.def.a,rb:rd.def.b};}run+=seg;}
    return null;}
  function erCartRoll(def,site,wk,idx){if(!ER_CART_TRADES.has(def.bio.trade))return null;
    if(def.bio.wish==='to hear from my daughter'||def.bio.worry==='my brother went for a soldier and never wrote')return null;
    const s=seededRng('errand-cart',site.id+':'+erTag(def)+':'+wk);if(s()>=.3)return null;const P=erCartPoint(site,s);if(!P)return null;
    const tier=Math.max(1,worldTierAt(site.x,site.z)||1);
    return Object.assign({sub:'cart',dir:compassWord(P.x-site.x,P.z-site.z),n:Math.min(40,15+5*(tier-1)),week:wk,idx},P);}
  // S1961 — the prompt answers within 3 m of the road's point or of the cart itself in the ditch (3.2 m off it): standing beside the
  // cart gave nothing (critic, 7 Nov)
  const ER_CART_SIDE=3.2,ER_CART_SET=8,ER_CART_CLEAR=5;
  function erCartDitch(d){return {x:d.x+Math.cos(d.ang)*ER_CART_SIDE,z:d.z-Math.sin(d.ang)*ER_CART_SIDE};}
  function erCartQ(){return qActive().find(q=>{if(q.kind!=='errand'||q.sub!=='cart'||q.turnedIn||q.data.shifted)return false;const D=erCartDitch(q.data);
    return Math.hypot(px-q.data.x,pz-q.data.z)<3||Math.hypot(px-D.x,pz-D.z)<3;})||null;}
  // the cart in the ditch, a shoulder's width off the road and pitched nose down; upright on the road once shifted, at the spot erCartSetDown
  // chose (d.sx, d.sz), else the road's point (a save made before S1960)
  function erCartPlace(m,d){const D=erCartDitch(d);
    m.rotation.set(0,d.ang,0);if(d.shifted){const x=d.sx!=null?d.sx:d.x,z=d.sz!=null?d.sz:d.z;m.position.set(x,worldH(x,z),z);return;}m.position.set(D.x,worldH(D.x,D.z)-.25,D.z);m.rotateX(-.3);m.rotateZ(.28);}
  // S1961 — a shifted cart is set down on the road a cart's length and more toward the town (8 m from the road's point), and on along
  // the road until it stands 5 m clear of you, so it never appears round the camera (critic, 7 Nov); the spot is kept with the errand
  function erCartSetDown(d){const ux=-Math.sin(d.ang),uz=-Math.cos(d.ang);let k=ER_CART_SET,x=d.x+ux*k,z=d.z+uz*k;
    while(Math.hypot(px-x,pz-z)<ER_CART_CLEAR&&k<ER_CART_SET+20){k+=1;x=d.x+ux*k;z=d.z+uz*k;}d.sx=+x.toFixed(2);d.sz=+z.toFixed(2);}
  function erCartDrop(q){const L=ER_CART_LIVE[q.id];if(!L)return;if(L.m&&L.m.parent)L.m.parent.remove(L.m);
    for(const e of L.foes||[]){if(e.dead)continue;if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}
    delete ER_CART_LIVE[q.id];}
  function erCartSpawn(q){const d=q.data,L=ER_CART_LIVE[q.id]||(ER_CART_LIVE[q.id]={}),F=[];
    for(let k=0;k<2;k++){const x=d.x+Math.sin(d.ang)*(22+k*2.5)+(k?1.5:-1.5),z=d.z+Math.cos(d.ang)*(22+k*2.5);
      const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,'Bandit',null)),q.id+':foe:'+k);if(!e)continue;e.x=x;e.z=z;e._questTag=q.id;e.homeX=d.x;e.homeZ=d.z;e.alert=true;
      if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);F.push(e);}
    L.foes=F;}
  function erCartTick(q){if(erLapse(q)){erCartDrop(q);return;}const d=q.data,L=ER_CART_LIVE[q.id]||(ER_CART_LIVE[q.id]={}),far=Math.hypot(px-d.x,pz-d.z);
    const show=d.shifted?far<40&&!d.gone:far<250;if(d.shifted&&far>=40)d.gone=true;
    if(show&&!L.m&&typeof cartMesh==='function'){L.m=cartMesh();sc.add(L.m);erCartPlace(L.m,d);}else if(!show&&L.m){if(L.m.parent)L.m.parent.remove(L.m);L.m=null;}
    if(d.band==='came'){if(!L.foes&&far<150)erCartSpawn(q);if(L.foes&&L.foes.length&&L.foes.every(e=>e.dead)){d.band='killed';L.foes=null;}}}
  function erCartDone(q){const d=q.data;d.shifted=true;erCartSetDown(d);const L=ER_CART_LIVE[q.id];if(L&&L.m)erCartPlace(L.m,d);
    qJournal(q,'ready',`The cart is out of the ditch and on its way home. Tell ${q.giver}.`);}
  // the slip at the cart: the two ways, read by name (co-op rules: liftCart, unloadCart)
  function liftCart(id){const q=qActive().find(x=>x.id===id);if(!q||q.data.shifted)return false;if((ATTRS.might||0)<5){showMsg(ER_CART.stuck,'#c8b880');return false;}
    q.data.how='lift';erCartDone(q);showMsg(ER_CART.lifted,'#e8d8a0');return true;}
  function unloadCart(id){const q=qActive().find(x=>x.id===id);if(!q||q.data.shifted)return false;const d=q.data;
    advanceClock(120);d.how='unload';
    const clear=!!(worldState.roadsCleared||{})[d.ra+'|'+d.rb];if(!clear&&seededRng('errand',q.id+':band')()<1/3){d.band='came';erCartSpawn(q);}
    erCartDone(q);showMsg(ER_CART.unloaded,'#e8d8a0');if(d.band==='came')setTimeout(()=>showMsg(ER_CART.band,'#ffb060'),2200);return true;}
  function erCartPrompt(){return erCartQ()?ER_CART.prompt:null;}
  function erCartInteract(){const q=erCartQ();if(!q)return false;const id=q.id,shut=()=>setTimeout(()=>{try{closeDialog();}catch(e){}},60);
    openDialog({name:`${q.giver}'s cart`,role:'',ico:'🛞',noIntro:true,greeting:[ER_CART.slip],topics:[
      {label:ER_CART.lift,quest:true,fn:()=>{if(liftCart(id)){shut();return '';}return ER_CART.stuck;}},
      {label:ER_CART.unload,quest:true,fn:()=>{unloadCart(id);shut();return '';}},
      {label:ER_CART.leave,bye:true}]});
    return true;}
  function erCartTurnIn(q,site,p){const d=q.data;if(q.lapsed||erLapse(q)){q.erUnsaid=false;erCartDrop(q);return ER_CART.lapse[p];}if(!d.shifted)return ER_SHARED[p].notYet;
    qTurnIn(q);addFavor(site,d.band==='killed'?2:1);erCartDrop(q);return d.band==='killed'?ER_CART.done[p]+' '+ER_CART.road[p]:ER_CART.done[p];}
  // S1981 — errand 8, *The Child at the Gate* (Asked in Passing, the second run; approved 14 Oct 2026): a giver with children (bio.kids),
  // one week's errand in three of theirs on its own stream `errand-child`, after the cart, with an old gate within 700 of the town (erGate).
  // The child went this morning to look at it; when you come within 200 of its door the child stands there, the giver's people, named from
  // the giver's bank. *Home. Now.* or *Show me what you found, then home.*: shown at a gate with a carving (gateCarving), the child says
  // why it is the warm one and the gate is starred on your map (worldState.rubbings, as a rubbing marks it). Either way the child walks
  // home behind you and runs on ahead once you are inside the town's pad; *{Child} is home.* is paid in full, with a point of the giver's
  // town's favour for *Home. Now.* only. On the third day the child walks home alone (the lapse). The child is a live handle kept on the
  // record (q._npc), never saved: a reload after the choice sets the child down beside you. Plain fixes against the draft: the Markman's
  // and the Aurennais's hints follow the rolled child (*My girl's not back*, *My son has not come home*); *{n} gold* where the Gatelander
  // says *{n}*; a gate called *The …* is *the …* mid-sentence. Added, in the narrator's plain voice or the child's people's: the child's
  // greeting, the line as the child runs on ahead, and the journal's lines.
  const ER_CHILD={
    hint:{gatelander:()=>"If you see a child on the road with more nerve than sense, it's mine.",markman:o=>`My ${o.fem?'girl':'boy'}'s not back. ${erCap(o.he)}'s not lost. ${erCap(o.he)}'s just not back.`,
      aurennais:o=>`Forgive me, Master. My ${o.fem?'daughter':'son'} has not come home, and I am trying not to look at the road.`,oldblood:()=>"My child went to the door."},
    offer:{gatelander:o=>`${o.who}. Gone off to look at ${o.gate}, ${o.dir} of here, for no reason but that I said not to. A child told 'don't' hears 'go and see'. Bring ${o.him} home to me by the ear, and I'll pay you ${o.n} gold and give ${o.him} the scolding.`,
      markman:o=>`${o.who}. Went to look at ${o.gate}. ${erCap(o.dir)}. Bring ${o.him} back. ${o.n} gold, and I'll see to the rest.`,
      aurennais:o=>`${o.who}, Master. ${erCap(o.he)} has gone to look at ${o.gate}, ${o.dir} of here, against every instruction. I would go myself, but there is no one else to keep the house. ${o.n} gold for ${o.his} safe return; I will not pretend I would bargain over it.`,
      oldblood:o=>`${o.who}. ${erCap(o.he)} went to ${o.gate}. ${erCap(o.dir)}. ${erCap(o.he)} felt it from here. Bring ${o.him} home. ${o.n} gold.`},
    greet:{gatelander:"Who's asking, and why are they asking it?",markman:"What.",aurennais:"Good day, Master.",oldblood:"You came from the town."},
    at:{gatelander:"I was only looking. You can look without touching. I touched it a bit.",markman:"I'm not scared of it. I'm not. I was just about to go in.",
      aurennais:"I was making a drawing of it, for the archive. Somebody ought to. Nobody has drawn this one.",oldblood:"It is warm. I could feel it from the road. I wanted to see why."},
    now:'Home. Now.',show:'Show me what you found, then home.',
    warm:{gatelander:"Here, put your hand there. Feel it? It's warmer than the rest. Gran says that's the dead keeping it warm.",markman:"This bit. Here. It's warm. Stone's not meant to be warm.",
      aurennais:"This mark here, Master. The stone is warm under it. I have made a note.",oldblood:"This one. Not the others. This one is awake."},
    cold:{gatelander:"There's nothing. I thought there'd be something. It's only an old door.",markman:"Nothing. Just stone. Waste of a morning.",
      aurennais:"There is nothing remarkable, Master. I have made a note of that as well.",oldblood:"It is cold. This one is asleep."},
    homeNow:{gatelander:o=>`Look at the state of ${o.him}. There, now. Here's your ${o.n} gold, and here's my thanks, which is worth more and weighs less.`,markman:o=>`Good. Here. ${erCap(o.he)}'ll be up to something else by tomorrow.`,
      aurennais:o=>`Thank you, Master. Your fee. ${erCap(o.he)} will be kept indoors until ${o.he} can recite the reasons.`,oldblood:()=>"Home. Good. Take this."},
    shown:{gatelander:o=>`${erCap(o.he)} says you let ${o.him} show you the stone. Well. Better you than nobody, and better nobody than ${o.him} alone. Here.`,markman:o=>`${erCap(o.he)} says you went and looked with ${o.him}. Ha. Fine. Here.`,
      aurennais:()=>"I am told the excursion was extended, Master. I will not ask on whose authority. Your fee.",oldblood:o=>`${erCap(o.he)} showed you. Then you know where it is. Do not take ${o.him} back.`},
    lapse:{gatelander:o=>`${erCap(o.he)} came home on ${o.his} own, the third day, hungry and pleased with ${o.him}self. No thanks to anyone.`,markman:o=>`Came back on ${o.his} own. Hungry. Fine.`,
      aurennais:o=>`${erCap(o.he)} returned unaided, Master. We have discussed it.`,oldblood:o=>`${erCap(o.he)} came back.`}};
  function erChildRoll(def,site,wk,idx){if(!(def.bio.kids>0))return null;
    if(def.bio.wish==='to hear from my daughter'||def.bio.worry==='my brother went for a soldier and never wrote')return null;
    const s=seededRng('errand-child',site.id+':'+erTag(def)+':'+wk);if(s()>=1/3)return null;
    const G=erGate(site);if(!G||Math.hypot(G.gx-site.x,G.gz-site.z)>700)return null;
    const p=erPeople(def),fem=s()<.5,bank=NAMES[(PEOPLES[p]||{}).names]||NAMES.irish;let who=pick(s,fem?bank.f:bank.m);if(who===def.name)who=pick(s,fem?bank.f:bank.m);
    const tier=Math.max(1,worldTierAt(site.x,site.z)||1);
    return Object.assign(G,{sub:'child',who,fem,n:Math.min(40,15+5*(tier-1)),week:wk,idx});}
  function erChildO(q){const d=q.data;return erPro({who:d.who,fem:d.fem,gate:erGateIn(d.gate),dir:d.dir,n:q.reward,pa:d.pa});}
  function erChildDrop(q){if(q._npc){duelRemoveNpc(q._npc);q._npc=null;}}
  function erChildSpawn(q,x,z){const site=siteAnywhere(q.erSite);if(!site)return;const d=q.data,p=q.erPeople||'gatelander';
    const def=makeDef(site,site.reg||'irish',seededRng('errand-child-def',q.id),'Villager',d.who,{x,z,keepName:true,people:p,topics:[]});
    def.role='Child';def.female=!!d.fem;def._lost=true;def._erChild=q.id;def._siteId=q.id;
    Object.defineProperty(def,'greeting',{configurable:true,value:[ER_CHILD.greet[p]]});
    Object.defineProperty(def,'topics',{configurable:true,get(){return [...erChildTopics(q.id),{label:'Farewell.',bye:true}];}});
    const n=spawnNPC(def,0,true);n.sched={type:'lost'};n._settle=null;n.g.position.set(x,worldH(x,z),z);q._npc=n;}
  function erChildTopics(id){const q=qActive().find(x=>x.id===id);if(!q||q.data.choice)return [];const p=q.erPeople||'gatelander',o=erChildO(q);
    return [{label:`Your ${o.pa} wants you home.`,quest:true,response:ER_CHILD.at[p],follow:[
      {label:ER_CHILD.now,fn:()=>{erChildChoose(id,'now');setTimeout(()=>{try{closeDialog();}catch(e){}},60);return '';}},
      {label:ER_CHILD.show,fn:()=>erChildChoose(id,'show')||''}]}];}
  // the choice at the door, by name (co-op rules): the child follows you home either way; shown, a carved gate is starred on your map
  function erChildChoose(id,choice){const q=qActive().find(x=>x.id===id);if(!q||q.data.choice)return null;const d=q.data,p=q.erPeople||'gatelander',site=siteAnywhere(q.erSite);
    d.choice=choice;if(site){d.x=site.x;d.z=site.z;}qJournal(q,'ready',`${d.who} is walking home behind you. Take ${erPro(d).him} to ${q.giver} at ${site?site.name:'the town'}.`);
    if(choice!=='show')return null;d.warm=!!gateCarving(d.seed);if(!d.warm)return ER_CHILD.cold[p];
    (worldState.rubbings||(worldState.rubbings={}))[d.seed]=d.gate;setTimeout(()=>showMsg(`${d.gate} is marked on your map.`,'#c0e0ff'),1600);return ER_CHILD.warm[p];}
  let _erChildT=0;
  function erChildTick(q){if(erLapse(q)){erChildDrop(q);return;}const d=q.data;if(d.home)return;if(typeof isInterior==='function'&&isInterior())return;
    const n=q._npc;if(!d.choice){if(!n&&Math.hypot(px-d.gx,pz-d.gz)<200)erChildSpawn(q,d.gx+1.5,d.gz);return;}
    if(!n){erChildSpawn(q,px+3,pz+3);return;}
    const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-(_erChildT||now))/1000));_erChildT=now;
    const g=n.g.position,fd=Math.hypot(px-g.x,pz-g.z);
    if(fd>40){g.set(px+3,worldH(px+3,pz+3),pz+3);}else if(fd>4)npcStep(n,px,pz,Math.min(3.4,.9+(fd-4)*.6),dt);
    const site=siteAnywhere(q.erSite);if(site&&Math.hypot(g.x-site.x,g.z-site.z)<(site.pad||40)){d.home=true;erChildDrop(q);
      showMsg(`${d.who} runs on ahead to the house.`,'#e8d8a0');qJournal(q,'ready',`${d.who} is home. Tell ${q.giver}.`);}}
  function erChildTurnIn(q,site,p){const o=erChildO(q);if(q.lapsed||erLapse(q)){q.erUnsaid=false;erChildDrop(q);return ER_CHILD.lapse[p](o);}if(!q.data.home)return ER_SHARED[p].notYet;
    qTurnIn(q);if(q.data.choice!=='show')addFavor(site,1);return (q.data.choice==='show'?ER_CHILD.shown:ER_CHILD.homeNow)[p](o);}
  // S2021 — errand 11, *The Hedge* (Asked in Passing, the second run; approved 14 Oct 2026): two neighbours, the residents in
  // the town's homes paired in their build order (the first and second, the third and fourth…) when their doors stand within 30 of
  // each other (the draft's lot.n and lot.n+1), both givers. One week in twelve of a pair's, on its own stream `errand-hedge` keyed
  // by the pair, both offer it at once, and either can be asked. The record is the first's (er:<site>:<first>:<n>) and names the
  // second (data.b). Hear both sides, then judge at either: for one, for the other, or split it; in the Mark, a fight at noon on
  // the square (the next 12:00, the winner rolled on the record's id; no ring is laid); in Aurenne, the deed, read by the lord
  // (or the steward), the winner rolled on the record's id. Each side then answers once, by the outcome, and pays its share:
  // the one found for pays in full, a split is half from each, the noon fight full from both; a point of the town's favour. Two
  // neighbours of two peoples call each other by the canon's coinage (§2.1) in their side, and the one found against says the
  // other's contradiction before their answer. Plain fixes against the draft: the Gatelands' quarrel is always a hedge (the dry-stone
  // wall would need its own Gatelander line, which says *planted*); each speaker's side names their own grievance, so two
  // neighbours of two peoples in a port may each name another; the second side's pay comes when that side answers. Added, in each
  // people's register: the answer to *Settle it at noon* and to *Ask for the deed*, and the journal's lines (the narrator's).
  const ER_HEDGE={
    hint:{gatelander:()=>"Good fences make good neighbours, they say. They never met mine.",markman:o=>`Neighbour's a thief. Ask ${o.him}. ${erCap(o.he)}'ll lie.`,
      aurennais:()=>"There is a disagreement with the house next door, Master. A question of a boundary.",oldblood:()=>"The mearing is wrong."},
    side:{gatelander:o=>`That hedge was my father's, and his father planted it, and ${o.who} has been cutting it back a yard a year since the frost. A yard's nothing. Thirty years is a field.`,
      markman:o=>`${o.who} stacks ${o.his} wood on my side. Says the fence moved. Fences don't move. ${erCap(o.he)} moved it.`,
      aurennais:o=>`The deed gives this house the cistern on alternate days, Master. ${o.who} draws every day and calls it a misunderstanding. I have the dates.`,
      oldblood:o=>`The mearing was here. ${o.who} says there. It was here.`},
    coin:{gatelander_markman:()=>"Hill-dog. Thinks a fence is something you knock down to get to the argument.",markman_gatelander:o=>`Turf-cutter. A proverb for every yard ${o.he}'s stolen.`,
      aurennais_gatelander:o=>`Gate-grubber. ${erCap(o.he)} would dig up the boundary stone if ${o.he} thought it would sell.`,gatelander_aurennais:()=>"Ledger. Won't lend you a bucket without a witness.",
      markman_aurennais:o=>`Tithe-man. ${erCap(o.he)}'d charge me for the shade off ${o.his} roof.`,aurennais_markman:o=>`The unlettered, Master. ${erCap(o.he)} settles a measurement with an axe.`},
    contra:{gatelander_markman:o=>`I'll say this for ${o.him}: I'd walk any road with ${o.him}.`,markman_gatelander:o=>`${erCap(o.he)}'d not leave a wounded man. I'll give ${o.him} that.`,
      aurennais_gatelander:o=>`Nobody keeps a field or a promise like ${o.him}. That is the irritation of it.`,gatelander_aurennais:()=>"Their ships come back, mind. Ours don't.",
      markman_aurennais:o=>`${erCap(o.his)} steel's better than mine. ${erCap(o.he)} knows it.`,aurennais_markman:o=>`If I wanted a thing done by nightfall, I would hire ${o.him}. And pay ${o.him} after.`},
    split:'Split it down the middle.',noon:'Settle it at noon, on the square.',
    found:{gatelander:()=>"There. A wrong's not righted by saying it, but it's a start. Here's for your trouble.",markman:()=>"Told you. Here.",
      aurennais:()=>"Then the matter is settled on its merits, Master. Your fee.",oldblood:()=>"Here. As I said."},
    against:{gatelander:()=>"Is that how it is. Well, you've two eyes and I've a hedge. We'll see which lasts.",markman:()=>"Iron and blood. Get out of my yard.",
      aurennais:()=>"I disagree, Master, and will say so in writing. But I will abide by it.",oldblood:()=>"It was here."},
    halves:{gatelander:o=>`Half's better than none, and none's what I'd have got from ${o.him}. Half your pay, from me.`,markman:()=>"Half. Fine. Half from me.",
      aurennais:()=>"A compromise, Master. Neither of us is satisfied, which I am told is the mark of a fair one. Half the fee.",oldblood:()=>"Half. Half from me."},
    won:"Settled. Here. You've sense.",lost:o=>`Settled. ${erCap(o.he)} hits like a door. Here. You've sense.`,
    atNoon:{gatelander:"Noon, then, on the square, and the Weaver pick the steadier of us.",markman:"Noon. Good.",
      aurennais:"Fists at noon, Master. It is not how I would have drafted it, but I will attend.",oldblood:"Noon."},
    toDeed:{gatelander:"The book, is it. Paper doesn't lie, they say. It's never been asked.",markman:"Fine. Paper.",
      aurennais:"By all means, Master. The book will bear me out.",oldblood:"The book is younger than the mearing."},
    deedAsk:o=>`I need to see the deed for ${o.an} and ${o.bn}'s line.`,
    deed:o=>`The book is quite clear, Master. The line favours ${o.w}. It has favoured ${o.w} since before either of them was born.`};
  function erFem(name){return Object.values(NAMES).some(b=>b&&b.f&&b.f.includes(name));}
  function erHedgeNat(site){return nationOf(...cellOf(site.x,site.z)).people;}
  function erHedgeThing(nat){return nat==='markman'?'fence':nat==='aurennais'?'boundary':'hedge';}
  // the pair a def belongs to, or null: the town's residents who can give errands, in build order, two by two, doors within 30
  function erHedgePair(def,site){const S=SETTLE.get(site.id);if(!S||!S.residents)return null;
    const L=S.residents.filter(R=>!R.farm&&R.door&&R.def&&erGiver(R.def,site)),i=L.findIndex(R=>R.def===def);if(i<0)return null;
    const k=i-(i%2),A=L[k],B=L[k+1];if(!A||!B||Math.hypot(A.door.x-B.door.x,A.door.z-B.door.z)>30)return null;return {a:A.def,b:B.def};}
  // the record a def is in (as either side), while either side has an answer owed
  function erHedgeQ(def,site){const t=erTag(def);return QJ().find(q=>q.kind==='errand'&&q.sub==='hedge'&&q.erSite===site.id&&(q.data.a===t||q.data.b===t)&&!(q.data.said.a&&q.data.said.b))||null;}
  function erHedgeRoll(def,site,wk){const P=erHedgePair(def,site);if(!P)return null;
    for(const d of [P.a,P.b]){if(erRecs(d,site).some(q=>!q.turnedIn||q.week===wk)||erHedgeQ(d,site))return null;}
    const s=seededRng('errand-hedge',site.id+':'+erTag(P.a)+'|'+erTag(P.b)+':'+wk);if(s()>=1/12)return null;
    const nat=erHedgeNat(site),me=P.a===def?'a':'b';
    return {sub:'hedge',pa:P.a,pb:P.b,me,a:erTag(P.a),b:erTag(P.b),an:P.a.name,bn:P.b.name,af:erFem(P.a.name),bf:erFem(P.b.name),ap:erPeople(P.a),bp:erPeople(P.b),nat,thing:erHedgeThing(nat),week:wk,idx:erRecs(P.a,site).length};}
  // what one side says of the other: who the other is, by their pronouns
  function erHedgeO(d,me){const o=me==='a'?'b':'a';return erPro({who:d[o+'n'],fem:d[o+'f']});}
  function erHedgeSide(d,me){const p=d[me+'p'],op=d[(me==='a'?'b':'a')+'p'],o=erHedgeO(d,me),c=ER_HEDGE.coin[p+'_'+op];return (c?c(o)+' ':'')+ER_HEDGE.side[p](o);}
  function erHedgeAsk(def,site,E){const p=erPeople(def),d={an:E.an,bn:E.bn,af:E.af,bf:E.bf,ap:E.ap,bp:E.bp},o=erHedgeO(d,E.me);
    return {cat:'you',label:`What’s the trouble with ${o.who}?`,response:erHedgeSide(d,E.me),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]};}
  function erHedgeAccept(site,E){const tier=Math.max(1,worldTierAt(site.x,site.z)||1),base=Math.min(40,15+5*(tier-1));
    const heard={a:E.me==='a',b:E.me==='b'};
    return qAdd({id:erPre(E.pa,site)+E.idx,kind:'errand',sub:'hedge',giver:E.an,erSite:site.id,week:E.week,erPeople:E.ap,
      title:`${E.an} and ${E.bn}'s ${E.thing}`,desc:`${E.an} and ${E.bn}, neighbours at ${site.name}, are at odds over the ${E.thing} between them. Hear them both, and judge.`,
      objective:`Hear ${E.an} and ${E.bn} at ${site.name}, and give your judgement to either`,reward:base,
      data:{a:E.a,b:E.b,an:E.an,bn:E.bn,af:E.af,bf:E.bf,ap:E.ap,bp:E.bp,nat:E.nat,thing:E.thing,base,heard,verdict:null,deed:false,noonAt:null,fought:false,winner:null,said:{a:false,b:false}}});}
  function erHedgeMe(q,def){return q.data.a===erTag(def)?'a':'b';}
  // the judgement, by name (co-op rules): 'a', 'b', 'split', 'noon' (the Mark) or 'deed' (Aurenne); the speaker answers
  function erHedgeJudge(id,me,v){const q=QJ().find(x=>x.id===id);if(!q||q.data.verdict||q.data.deed)return null;const d=q.data,p=d[me+'p'],site=siteAnywhere(q.erSite);
    if(v==='deed'){d.deed=true;const L=lordFor(site);qJournal(q,'ready',`The deed for ${d.an} and ${d.bn}'s line is in the town's book. Ask ${L.title} ${L.name} for it.`);return ER_HEDGE.toDeed[p];}
    if(v==='noon'){const now=worldState.gameTimeAbsMinutes||0,day0=Math.floor(now/1440)*1440;d.verdict='noon';d.noonAt=now<day0+720?day0+720:day0+2160;
      qJournal(q,'ready',`${d.an} and ${d.bn} will settle it on the square at noon, ${calDateLine(d.noonAt)}.`);return ER_HEDGE.atNoon[p];}
    d.verdict=v;return erHedgeAnswer(q,me);}
  function erHedgeShare(d,me){const v=d.verdict==='noon'?'noon':d.verdict;return v==='noon'?d.base:v==='split'?Math.round(d.base/2):v===me?d.base:0;}
  // one side's answer to the outcome, and its share of the pay: the first answer turns the errand in, the second pays its own part
  function erHedgeAnswer(q,me){const d=q.data;if(d.said[me])return null;const p=d[me+'p'],o=erHedgeO(d,me),op=d[(me==='a'?'b':'a')+'p'],site=siteAnywhere(q.erSite);
    let say;if(d.verdict==='noon')say=d.winner===me?ER_HEDGE.won:ER_HEDGE.lost(o);
    else if(d.verdict==='split')say=ER_HEDGE.halves[p](o);
    else if(d.verdict===me)say=ER_HEDGE.found[p](o);
    else{const c=ER_HEDGE.contra[p+'_'+op];say=(c?c(o)+' ':'')+ER_HEDGE.against[p](o);}
    const n=erHedgeShare(d,me),first=!d.said.a&&!d.said.b;d.said[me]=true;
    if(first){q.reward=n;qTurnIn(q);if(site)addFavor(site,1);}
    else if(n>0){const paid=questGold(n);gold+=paid;(worldState.stats||(worldState.stats={})).goldIn=((worldState.stats||{}).goldIn||0)+paid;updateHUD();if(typeof addLog==='function')addLog('🏅',`${q.title}: ${paid} gold.`);}
    return say;}
  function erHedgeTopics(def,site){const q=erHedgeQ(def,site);if(!q)return [];const d=q.data,me=erHedgeMe(q,def),p=d[me+'p'],o=erHedgeO(d,me),id=q.id;
    if(d.verdict&&!(d.verdict==='noon'&&!d.fought))return d.said[me]?[]:[{label:'About that errand.',quest:true,fn:()=>erHedgeAnswer(q,me)||ER_SHARED[p].notYet}];
    if(d.verdict||d.deed)return [{label:'About that errand.',quest:true,fn:()=>ER_SHARED[p].notYet}];
    if(!d.heard[me])return [{label:`What’s the trouble with ${o.who}?`,quest:true,fn:()=>{d.heard[me]=true;if(d.heard.a&&d.heard.b)qJournal(q,'ready',`You have heard ${d.an} and ${d.bn}. Give your judgement to either.`);return erHedgeSide(d,me);}}];
    if(!(d.heard.a&&d.heard.b))return [{label:'About that errand.',quest:true,fn:()=>ER_SHARED[p].notYet}];
    const J=[{label:`${d.an} is in the right.`,quest:true,fn:()=>erHedgeJudge(id,me,'a')||''},{label:`${d.bn} is in the right.`,quest:true,fn:()=>erHedgeJudge(id,me,'b')||''},{label:ER_HEDGE.split,quest:true,fn:()=>erHedgeJudge(id,me,'split')||''}];
    if(d.nat==='markman')J.push({label:ER_HEDGE.noon,quest:true,fn:()=>erHedgeJudge(id,me,'noon')||''});
    if(d.nat==='aurennais'&&!site.lordless){const L=lordFor(site);J.push({label:`Ask the ${L.title} for the deed.`,quest:true,fn:()=>erHedgeJudge(id,me,'deed')||''});}
    return J;}
  // the lord's (or the steward's) reading of the deed, in Aurenne: the winner on the record's id
  function erHedgeDeedQ(site){return QJ().find(q=>q.kind==='errand'&&q.sub==='hedge'&&q.erSite===site.id&&q.data.deed&&!q.data.verdict)||null;}
  function erHedgeDeed(site){const q=erHedgeDeedQ(site);if(!q)return null;const d=q.data;d.verdict=seededRng('errand',q.id+':deed')()<.5?'a':'b';
    qJournal(q,'ready',`The book favours ${d[d.verdict+'n']}. Tell either of them.`);return ER_HEDGE.deed({w:d[d.verdict+'n']});}
  function erHedgeLordTopic(site){return {get label(){const q=erHedgeDeedQ(site);return q?ER_HEDGE.deedAsk(q.data):'';},quest:true,avail:()=>!!erHedgeDeedQ(site),fn:()=>erHedgeDeed(site)||''};}
  // the noon fight: at the hour, settled whether you watch or not; the town's line if you are in it
  function erHedgeTick(q){const d=q.data;if(d.verdict!=='noon'||d.fought||(worldState.gameTimeAbsMinutes||0)<d.noonAt)return;
    d.fought=true;d.winner=seededRng('errand',q.id+':noon')()<.5?'a':'b';const site=siteAnywhere(q.erSite),line=`${d.an} and ${d.bn} settle it on the square. ${d[d.winner+'n']} is still standing.`;
    if(site&&Math.hypot(px-site.x,pz-site.z)<(site.pad||40)&&!(typeof isInterior==='function'&&isInterior()))showMsg(line,'#e8d8a0');qJournal(q,'ready',line);}
  function errandAccept(def,site,E){const p=erPeople(def),tier=Math.max(1,worldTierAt(site.x,site.z)||1),base=Math.min(40,15+5*(tier-1));
    if(E.sub==='letter'){const q={id:erPre(def,site)+E.idx,kind:'errand',sub:'letter',giver:def.name,erSite:site.id,week:E.week,erPeople:p,
        title:`A letter for ${E.who}`,desc:`${def.name} of ${site.name} has written to ${E.who} at ${E.town} and had no answer. Carry the letter there and ask after ${erPro(E).her}.`,
        objective:`Carry ${def.name}'s letter to ${E.who} at ${E.town}, ${E.dir} of ${site.name}`,reward:base,
        data:{x:E.tx,z:E.tz,siteId:E.siteId,town:E.town,dir:E.dir,who:E.who,rel:E.rel,fem:E.fem,truth:E.truth,again:!!E.again,learned:false,told:null}};
      qAdd(q);bagAdd({name:`Letter for ${E.who}`,ico:'✉️',type:'misc',weight:0,qty:1,unique:true,desc:`Sealed, in ${def.name}'s hand.`});return ER_SHARED[p].yes;}
    if(E.sub==='name'){qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'name',giver:def.name,erSite:site.id,week:E.week,erPeople:p,
        title:`A name at ${E.gate}`,desc:`${def.name} of ${site.name} buried ${E.who}, and wants the name said at the door of ${E.gate}, the old custom.`,
        objective:`Say ${E.who}'s name at the door of ${E.gate}, ${E.dir} of ${site.name}`,reward:p==='gatelander'?10:p==='aurennais'?base:0,
        data:{x:E.gx,z:E.gz,seed:E.seed,gate:E.gate,dir:E.dir,who:E.who,fem:E.fem,after:!!E.after,said:false}});return ER_SHARED[p].yes;} /* S1600 — the pay is the draft's: a Gatelander's bread and 10 gold, an Aurennais the fee, a Markman a drink owed */
    if(E.sub==='debt'){qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'debt',giver:def.name,erSite:site.id,week:E.week,erPeople:p,
        title:`${E.who}'s debt`,desc:`${E.who} of ${E.town} owes ${def.name} of ${site.name} ${E.n} gold, for ${E.goods}. Collect it, and a fifth is yours.`,
        objective:`Collect ${E.n} gold from ${E.who} at ${E.town}, ${E.dir} of ${site.name}`,reward:Math.round(E.n/5),
        data:{x:E.tx,z:E.tz,siteId:E.siteId,town:E.town,dir:E.dir,who:E.who,fem:E.fem,dp:E.dp,n:E.n,goods:E.goods,choice:null}});return ER_SHARED[p].yes;} /* S1677 */
    if(E.sub==='watch'){const now=worldState.gameTimeAbsMinutes||0,day0=Math.floor(now/1440)*1440,start=now<day0+1260?day0+1320:day0+2760; /* S1776 — tonight, or tomorrow night after nine */
      qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'watch',giver:def.name,erSite:site.id,week:E.week,erPeople:p,
        title:`A night at the ${E.fold}`,desc:`Something comes at night to ${def.name}'s ${E.fold} at ${site.name}. Sit up by it from ten until the morning bell, and kill whatever comes.`,
        objective:`Keep the night at ${def.name}'s ${E.fold} in ${site.name}, ten until the morning bell, on ${calDateLine(start)}`,reward:E.n,
        data:{x:E.x,z:E.z,beast:E.beast,fond:E.fond,fold:E.fold,foe:E.foe,beasts:E.beasts,start,end:start+420,seen:null,outAt:null,settled:false,came:null,killed:false,done:false}});return ER_SHARED[p].yes;}
    if(E.sub==='prayer'){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'prayer',giver:def.name,erSite:site.id,week:E.week,erDue:(day+7)*1440,erPeople:p,
        title:`A prayer at ${erThe(E.shrine)}`,desc:`${def.name} of ${site.name} wants a prayer said for ${E.who} at ${erThe(E.shrine)}, the shrine of ${E.god}.`,
        objective:`Pray for ${E.who} at ${erThe(E.shrine)}, ${E.dir} of ${site.name}`,reward:base,
        data:{x:E.sx,z:E.sz,shrine:E.shrine,shrineId:E.shrineId,god:E.god,godKey:E.godKey,dir:E.dir,who:E.who,fem:E.fem,rel:E.rel,want:E.want,prayed:false,at:null}});return ER_SHARED[p].yes;} /* S1817 */
    if(E.sub==='fish'){qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'fish',giver:def.name,erSite:site.id,week:E.week,erDue:E.wday*1440+360,erPeople:p,
        title:'A fish for the wedding',desc:`${def.name} of ${site.name} wants a fine fish for the wedding table on ${E.date}. A plain one will be taken, for half.`,
        objective:`Bring ${def.name} at ${site.name} a fine fish before ${E.date}`,reward:base,
        data:{x:site.x,z:site.z,who:E.who,wday:E.wday,weekday:E.weekday,date:E.date,fine:null,fish:null}});return ER_SHARED[p].yes;} /* S1857 */
    if(E.sub==='cart'){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'cart',giver:def.name,erSite:site.id,week:E.week,erDue:(day+14)*1440,erPeople:p,
        title:`${def.name}'s cart`,desc:`${def.name} of ${site.name} has a cart in the ditch on the ${E.dir} road, half an hour out. Shift it.`,
        objective:`Get ${def.name}'s cart out of the ditch on the ${E.dir} road from ${site.name}`,reward:E.n,
        data:{x:E.x,z:E.z,ang:E.ang,ra:E.ra,rb:E.rb,dir:E.dir,shifted:false,how:null,band:null,gone:false}});return ER_SHARED[p].yes;} /* S1947 */
    if(E.sub==='hedge'){erHedgeAccept(site,E);return ER_SHARED[p].yes;} /* S2021 */
    if(E.sub==='child'){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440),pa=Object.values(NAMES).some(b=>b.f&&b.f.includes(def.name))?'mother':'father';qAdd({id:erPre(def,site)+E.idx,kind:'errand',sub:'child',giver:def.name,erSite:site.id,week:E.week,erDue:(day+3)*1440,erPeople:p,
        title:`${E.who} at ${erGateIn(E.gate)}`,desc:`${def.name} of ${site.name} has a ${E.fem?'daughter':'son'}, ${E.who}, gone off this morning to look at ${erGateIn(E.gate)}, and not back. Bring ${E.fem?'her':'him'} home.`,
        objective:`Bring ${E.who} home from ${erGateIn(E.gate)}, ${E.dir} of ${site.name}`,reward:E.n,
        data:{x:E.gx,z:E.gz,gx:E.gx,gz:E.gz,seed:E.seed,gate:E.gate,dir:E.dir,who:E.who,fem:E.fem,pa,choice:null,warm:false,home:false}});return ER_SHARED[p].yes;} /* S1981 */
    if(E.sub==='rub'){const id=erPre(def,site)+E.idx;qAdd({id,kind:'errand',sub:'rub',giver:def.name,erSite:site.id,week:E.week,erPeople:p,
        title:'What the rubbing says',desc:`${def.name} of ${site.name} has a rubbing of a carving in ${erGateIn(E.gate)}, made by a grandparent who went in, and wants to know what it says. Find someone who can read it.`,
        objective:`Have ${def.name}'s rubbing read, and tell ${def.name} at ${site.name} what it says`,reward:base,
        data:{seed:E.seed,word:E.word,gate:E.gate,x:E.gx,z:E.gz,dir:E.dir,guild:null,old:null,told:null}});
      bagAdd({name:`${def.name}'s rubbing`,ico:'📜',type:'misc',weight:.1,qty:1,unique:true,erRub:id,desc:`Charcoal on old paper, off a wall in ${erGateIn(E.gate)}. ${def.name}'s, lent.`});return ER_SHARED[p].yes;} /* S1908 */
    if(E.sub==='borrowed'){const id=erPre(def,site)+E.idx,br=seededRng('errand-why',id),why=br()<.5?'need':'sold',n=Math.min(30,8+3*(tier-1)+Math.floor(br()*6)); /* S1722 — why, and what it fetched, on the errand's id */
      qAdd({id,kind:'errand',sub:'borrowed',giver:def.name,erSite:site.id,week:E.week,erPeople:p,
        title:`${def.name}’s ${E.thing}`,desc:`${def.name} of ${site.name} lent ${E.who} of ${E.town} the ${E.thing}, and has not had it back. Ask for it.`,
        objective:`Ask ${E.who} at ${E.town}, ${E.dir} of ${site.name}, for ${def.name}’s ${E.thing}`,reward:base,
        data:{x:E.tx,z:E.tz,siteId:E.siteId,town:E.town,dir:E.dir,who:E.who,fem:E.fem,dp:E.dp,thing:E.thing,work:E.work,why,n,choice:null}});return ER_SHARED[p].yes;}
    const q={id:erPre(def,site)+E.idx,kind:'errand',sub:E.sub,giver:def.name,erSite:site.id,week:E.week,erDue:E.due,erPeople:p,
      title:`${E.herb} for a fever`,desc:`${def.name} of ${site.name} wants ${E.nw} ${E.herb} for a fever in the house, before ${E.date}.`,
      objective:`Bring ${E.nw} ${E.herb} to ${def.name} at ${site.name} before ${E.date}`,reward:Math.round(base*1.25),data:{x:site.x,z:site.z,herb:E.herb,n:E.n}};
    qAdd(q);return ER_SHARED[p].yes;}
  function errandTurnIn(q,site){const p=q.erPeople||'gatelander';
    if(q.sub==='letter')return ER_SHARED[p].notYet;
    if(q.sub==='name'){if(!q.data.said)return ER_SHARED[p].notYet;qTurnIn(q);addFavor(site,1);if(p==='gatelander')bagAdd({name:'Loaf of Bread',ico:'🍞',type:'misc',weight:.4,buyPrice:2,sellMult:.3,qty:1});
      return ER_NAME.done[p](erPro(q.data));} /* S1600 */
    if(q.sub==='debt'){const c=q.data.choice;if(!c)return ER_SHARED[p].notYet;if(q._npc){duelRemoveNpc(q._npc);q._npc=null;}
      if(c==='keep'){q.reward=0;qTurnIn(q);addFavor(site,-1);return ER_DEBT.keep[p];}qTurnIn(q);addFavor(site,1);return ER_DONE[p];}
    if(q.sub==='borrowed')return erBorrowTurnIn(q,site,p); /* S1722 */
    if(q.sub==='prayer')return erPrayerTurnIn(q,site,p); /* S1817 */
    if(q.sub==='fish')return erFishTurnIn(q,site,p,true); /* S1857 */
    if(q.sub==='rub')return ER_SHARED[p].notYet; /* S1908 — told by its own labels */
    if(q.sub==='cart')return erCartTurnIn(q,site,p); /* S1947 */
    if(q.sub==='child')return erChildTurnIn(q,site,p); /* S1981 */
    if(q.sub==='watch')return erWatchTurnIn(q,site,p); /* S1776 */ /* S1677 — the debt: a fifth, paid as if collected either way */
    if(q.lapsed||erLapse(q)){q.erUnsaid=false;return ER_FEVER.lapse[p];}
    const isH=b=>b.type==='herb'&&b.name===q.data.herb;if(bagCount(isH)<q.data.n)return ER_SHARED[p].notYet;
    bagTake(isH,q.data.n);qTurnIn(q);addFavor(site,1);return ER_FEVER.done[p];}
  // S1554 — the letter: what you learned at the other town, and what you tell the giver. The letter stays in your bag unless it was read (the draft).
  function erIsLetter(q){return b=>b&&b.type==='misc'&&b.name===`Letter for ${q.data.who}`;}
  function erLearn(q,said){q.data.learned=true;qJournal(q,'ready',said);return said;}
  function erTell(q,site,lie,c,def){const p=q.erPeople||'gatelander',o=erPro(q.data),T=q.data.truth;
    q.data.told=lie?'lie':'truth';q.data.toldWeek=erWeek();qTurnIn(q);addFavor(site,1);
    if(q._npc){duelRemoveNpc(q._npc);q._npc=null;}
    {const N=!lie&&T==='dead'&&c&&def&&erNameAfter(def,site,q.data);if(N)c.follow=[erNameAsk(def,site,N)];} /* S1600 — the name offered at once, on the truth of a death */
    if(lie)return ER_LETTER.lie[p];const say=ER_LETTER.truth[p][T](o);return q.data.again&&T==='dead'?ER_LETTER.knew[p]+' '+say:say;}
  function erLetterTopics(def,site){const out=[];
    for(const q of qActive()){if(q.kind!=='errand'||q.sub!=='letter')continue;const d=q.data,o=erPro(d);
      if(!d.learned&&d.truth!=='there'&&site.id===d.siteId&&def.bio&&!def.authored&&!def._lost&&def.name!==d.who){const p=erPeople(def);
        out.push({label:`I’ve a letter for ${d.who}.`,quest:true,fn:()=>q.data.learned?ER_LETTER[d.truth][p](o):erLearn(q,ER_LETTER[d.truth][p](o))});}
      if(d.learned&&site.id===q.erSite&&def.name===q.giver&&erRecs(def,site).includes(q))
        out.push({label:ER_LETTER.told[d.truth](o),quest:true,fn:c=>erTell(q,site,false,c,def)},{label:ER_LETTER.told.lie(o),quest:true,fn:()=>erTell(q,site,true)});}
    return out;}
  // the addressee who will not write: at a resident's door of that town once you come near it, one line, then nothing
  function erLetterTick(q){const d=q.data;if(q._npc||d.truth!=='there'||d.learned)return;if(Math.hypot(px-d.x,pz-d.z)>160)return;
    const S=SETTLE.get(d.siteId),site=siteAnywhere(d.siteId);if(!S||!site)return;const doors=(S.residents||[]).filter(R=>R.door);if(!doors.length)return;
    const R=doors[Math.floor(seededRng('errand-door',q.id)()*doors.length)],x=R.door.x+.8,z=R.door.z+.8;
    const def=makeDef(site,site.reg||'irish',Math.random,'Villager',d.who,{x,z,keepName:true,topics:[]});def._lost=true;def._erLetter=q.id;def.people=q.erPeople||def.people;
    const n=spawnNPC(def,R.ry||0,true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);q._npc=n;}
  function erLetterTalk(def){const q=qActive().find(q=>q.kind==='errand'&&q.sub==='letter'&&def._erLetter===q.id);if(!q)return false;
    const line=ER_LETTER.there[q.erPeople||'gatelander'];showMsg(`${def.name}: "${line}"`,'#e8d8a0');
    if(!q.data.learned){bagTake(erIsLetter(q),1);erLearn(q,`${q.data.who} took the letter: "${line}"`);}return true;}
  // the ask, in *About you*, while an errand is on offer
  function erNameAsk(def,site,E){const p=erPeople(def),label='Can I do anything for you?';if(E.oldblood)return {cat:'you',label,response:ER_NAME.oldblood};
    return {cat:'you',label,response:ER_NAME.offer[p](erPro(E)),follow:[{label:'I’ll do it.',fn:()=>erRecs(def,site).some(q=>!q.turnedIn)?ER_SHARED[p].notYet:errandAccept(def,site,E)},{label:'Not now.',response:ER_SHARED[p].no}]};}
  function errandAsk(def,site){const E=errandFor(def,site);if(!E)return null;const p=erPeople(def);if(E.sub==='name')return erNameAsk(def,site,E); /* S1600 */
    if(E.sub==='prayer'){if(E.oldblood)return {cat:'you',label:'Can I do anything for you?',response:ER_PRAYER.oldblood}; /* S1817 */
      return {cat:'you',label:'Who’s the prayer for?',response:ER_PRAYER.offer[p](Object.assign({},E,{n:Math.min(40,15+5*(Math.max(1,worldTierAt(site.x,site.z)||1)-1))})),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]};}
    if(E.sub==='fish')return {cat:'you',label:'What’s the wedding missing?',response:ER_FISH.offer[p](Object.assign({},E,{n:Math.min(40,15+5*(Math.max(1,worldTierAt(site.x,site.z)||1)-1))})),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]}; /* S1857 */
    if(E.sub==='rub')return {cat:'you',label:'What does the rubbing say?',response:ER_RUB.offer[p](Object.assign({},E,{gate:erGateIn(E.gate),n:Math.min(40,15+5*(Math.max(1,worldTierAt(site.x,site.z)||1)-1))})),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]}; /* S1908 */
    if(E.sub==='hedge')return erHedgeAsk(def,site,E); /* S2021 */
    if(E.sub==='child')return {cat:'you',label:'Who’s not back?',response:ER_CHILD.offer[p](erPro(Object.assign({},E,{gate:erGateIn(E.gate)}))),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]}; /* S1981 */
    if(E.sub==='cart')return {cat:'you',label:'Where’s your cart?',response:ER_CART.offer[p](E),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]}; /* S1947 */
    if(E.sub==='watch')return {cat:'you',label:'What’s coming at night?',response:ER_WATCH.offer[p](E),follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]}; /* S1776 */
    const L=E.sub==='letter',D=E.sub==='debt',B=E.sub==='borrowed',label=B?'Something of yours gone missing?':D?'Who owes you?':L?'You’re waiting on word from someone?':'Who’s sick?',said=B?ER_BORROW.offer[p](E):D?ER_DEBT.offer[p](E):L?ER_LETTER.offer[p](erPro(E)):ER_FEVER.offer[p](E);
    return {cat:'you',label,response:said,follow:[{label:'I’ll do it.',fn:()=>errandFor(def,site)?errandAccept(def,site,E):ER_SHARED[p].no},{label:'Not now.',response:ER_SHARED[p].no}]};}
  function erBorrowLabel(q){const c=q.data.choice;return c==='coin'?'Here’s what it sold for.':c==='month'?'They’ll bring it back in a month.':c==='spare'?'They sold it. I left them the coin.':'About that errand.';} /* S1722 */
  // the top level: *About that errand.* while one is open, or once more to hear how a lapsed one ended; the letter's own lines
  function errandTopics(def,site){const L=[...erLetterTopics(def,site),...erRubReaderTopics(def,site)]; /* S1908 — an Old Blood reader's *Can you read this?* */if(!erGiver(def,site))return L;{const H=erHedgeQ(def,site);if(H)return [...erHedgeTopics(def,site),...L];} /* S2021 — either side of the hedge */const q=erRecs(def,site).find(q=>!q.turnedIn||(q.lapsed&&q.erUnsaid));
    if(!q||(q.sub==='letter'&&q.data.learned))return L;
    if(q.sub==='fish')return [...erFishTopics(q,site),...L]; /* S1857 */
    if(q.sub==='rub')return [...erRubTopics(q,site),...L]; /* S1908 */
    return [{label:q.sub==='name'&&q.data.said?'I said the name.':q.sub==='debt'&&q.data.choice==='keep'?'They haven’t got it.':q.sub==='borrowed'&&!q.lapsed?erBorrowLabel(q):q.sub==='prayer'&&!q.lapsed&&q.data.prayed?`I prayed at ${erThe(q.data.at)}.`:q.sub==='cart'&&!q.lapsed&&q.data.shifted?ER_CART.told:q.sub==='child'&&!q.lapsed&&q.data.home?`${q.data.who} is home.`:q.sub==='watch'&&!q.lapsed&&q.data.done?(q.data.came?`I sat the night. ${q.data.beasts}.`:'I sat the night. Nothing came.'):'About that errand.',quest:true,fn:()=>errandTurnIn(q,site)},...L];}
  // the greeting: the hint after First Words while an errand is on offer (from the second meeting), or for a week after a lapse the colder line;
  // after a letter lied about, from the next game-week, one week in two the waiting line, until the giver writes again
  function errandGreet(def,site){if(!erGiver(def,site))return null;const met=metCount(metKey(def,site));const line=firstWords(def,site);
    const now=worldState.gameTimeAbsMinutes||0,R=erRecs(def,site);if(met>0&&erWeddingQ(site.id,R))return ER_FISH.wed[erPeople(def)]; /* S1857 — the wedding day */
    const cold=met>0&&R.find(q=>q.lapsed&&now<q.erDue+1440*7);if(cold)return cold.sub==='borrowed'?ER_BORROW.kept[erPeople(def)](erPro(cold.data)):ER_FEVER.cold[erPeople(def)];
    {const bq=met>0&&R.find(q=>q.sub==='borrowed'&&q.turnedIn&&q.data.choice==='month'&&now>=q.data.at+30*1440&&now<q.data.at+37*1440);if(bq)return line+' '+ER_BORROW.back[erPeople(def)](erPro(bq.data));} /* S1722 — the month out, the thing walked home: a week of the line */
    const E=met>0&&errandFor(def,site);if(E){if(E.sub==='name')return E.oldblood?line:line+' '+ER_NAME.hint[erPeople(def)](erPro(E));if(E.sub==='borrowed')return line+' '+ER_BORROW.hint[erPeople(def)](E);if(E.sub==='watch')return line+' '+ER_WATCH.hint[erPeople(def)](E);if(E.sub==='prayer')return E.oldblood?line:line+' '+ER_PRAYER.hint[erPeople(def)](E); /* S1817 */if(E.sub==='fish')return line+' '+ER_FISH.hint[erPeople(def)](E); /* S1857 */if(E.sub==='rub')return line+' '+ER_RUB.hint[erPeople(def)]; /* S1908 */if(E.sub==='cart')return line+' '+ER_CART.hint[erPeople(def)]; /* S1947 */if(E.sub==='child')return line+' '+ER_CHILD.hint[erPeople(def)](erPro(E)); /* S1981 */if(E.sub==='hedge')return line+' '+ER_HEDGE.hint[erPeople(def)](erHedgeO(E,E.me)); /* S2021 */return line+' '+(E.sub==='debt'?ER_DEBT.hint:E.sub==='letter'?ER_LETTER.hint:ER_FEVER.hint)[erPeople(def)];} /* S1600 — the name's hint; none for the Old Blood */
    const lq=R.filter(q=>q.sub==='letter').pop(),wk=erWeek();
    if(met>0&&lq&&lq.turnedIn&&lq.data.told==='lie'&&wk>lq.data.toldWeek&&seededRng('errand-wait',erPre(def,site)+wk)()<.5)return ER_LETTER.wait[erPeople(def)](erPro(lq.data));
    return line;}

  function nationSubtitle(cell){const nat=nationOf(cell.i,cell.j);return `${nat.name} · ${(CULTURES[cell.reg]||{}).name||cell.reg} · ${cell.climate||nat.climate}`;}

  // ═══ SETTLEMENT STATES (Session O) — the prosperity model ═══════════
  // A town is generated from a seed and a plan; its state is an input.
  // worldState.towns[siteId] = {p, flags:{burned,sacked,abandoned,scaffold,owned,...}, builds:[], t}
  const BASE_P={village:45,town:60,city:75,port:65,garrison:55,outpost:35};
  function TS(site){const T=worldState.towns||(worldState.towns={});const id=typeof site==='string'?site:site.id;if(!T[id]){const kind=typeof site==='string'?'village':site.kind;const h=String(id).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,3);T[id]={p:Math.max(10,Math.min(95,(BASE_P[kind]||45)+(h%21)-10)),flags:{},builds:[],t:worldState.gameTimeAbsMinutes||0};}return T[id];}
  function prosperity(site){return TS(site).p;}
  function baseProsperity(site){const h=String(site.id).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,3);return Math.max(10,Math.min(95,(BASE_P[site.kind]||45)+(h%21)-10));} // S243 — what TS() starts a town at
  function favor(site){const F=worldState.favor||(worldState.favor={});return F[typeof site==='string'?site:site.id]||0;}
  function addFavor(site,n){const F=worldState.favor||(worldState.favor={});const id=typeof site==='string'?site:site.id;F[id]=(F[id]||0)+n;return F[id];}
  function setProsperity(site,p,why){const st=TS(site);const old=st.p;st.p=Math.max(0,Math.min(100,Math.round(p)));if(Math.abs(st.p-old)>=12&&SETTLE.has(site.id||site)){disposeSettlement(site.id||site);} }
  // S272 — the town's own conditions keep their fraction (Michael, #44 B): st.pf carries what a day's flag effects (occupied −.5,
  // owned +.4, burned or sacked −.2) leave under a whole point, so half a point a day is a point in two days. Roads, the lair and
  // the drift home (`round`) are rounded together as before: carried too, they sank every town a third of the way in 120 days.
  function driveProsperity(site,dd,round){const st=TS(site);st.pf=Math.round(((st.pf||0)+dd)*1e6)/1e6;const w=Math.trunc(st.pf);st.pf-=w;
    const n=st.p+w+Math.round(round||0);if(n!==st.p)setProsperity(site,n);if((st.p>=100&&st.pf>0)||(st.p<=0&&st.pf<0))st.pf=0;}
  function flag(site,name,on){const st=TS(site);if(on)st.flags[name]=worldState.gameTimeAbsMinutes||0;else{if(st.flags[name]!=null)(st.ended||(st.ended={}))[name]=worldState.gameTimeAbsMinutes||0;delete st.flags[name];} /* S2313 — when a flag lifted (festivalState's 28 days) */if(SETTLE.has(site.id||site))disposeSettlement(site.id||site);}
  // S2313 — a town keeps its festival as its year allows (Michael's B on #1628, docs/design/festivals.md, the table *The town keeps it as
  // it can*): 'none' while it is burned, sacked, plagued, abandoned, besieged or occupied; 'named' (full, and the town names you) at
  // favour 3 or more, or when you freed it this year (st.freed, a siege broken or a garrison put out); 'thin' (the custom and the act,
  // no contest) under prosperity 50 or within 28 days of a siege, plague, sack, burning or occupation lifted; else 'full'. Read on the
  // day from the town's own state, so the same town keeps the same festival whatever has loaded. Only a town (BASE_P's kinds) keeps one.
  const FEST_GONE=['burned','sacked','plague','abandoned','besieged','occupied'],FEST_THIN_P=50,FEST_THIN_DAYS=28,FEST_NAMED_FAVOR=3;
  function festivalState(site,at){const s=typeof site==='string'?siteAnywhere(site):site;if(!s||!(s.kind in BASE_P))return 'none';
    const st=TS(s),F=st.flags,now=at!=null?at:(worldState.gameTimeAbsMinutes||0);if(FEST_GONE.some(k=>F[k]!=null))return 'none';
    const fr=st.freed,frAt=fr&&fr.day!=null?fr.day*1440:null;
    if(favor(s)>=FEST_NAMED_FAVOR||frAt!=null&&frAt<=now&&calDay(frAt).year===calDay(now).year)return 'named';
    const E=st.ended||{},recent=FEST_GONE.some(k=>E[k]!=null&&now-E[k]<FEST_THIN_DAYS*1440)||frAt!=null&&now-frAt<FEST_THIN_DAYS*1440;
    return st.p<FEST_THIN_P||recent?'thin':'full';}
  // what the generator reads
  function lotFactor(site,P){const p=P!=null?P:prosperity(site);return .35+.65*(p/100);}                     // 35%–100% of the plan
  function shopsFor(site,list,P){const p=P!=null?P:prosperity(site);const order={forge:0,goods:10,inn:20,apothecary:30,church:35,armoury:45,shipwright:40,guild_f:60,guild_m:60,keep:80,castle:80};return list.filter(t=>p>=(order[t]==null?0:order[t]));}
  function shutteredShare(site){const p=prosperity(site);return p<35?.5:p<50?.25:0;}
  function wallsAllowed(site){return prosperity(site)>=55||TS(site).flags.threatened!=null;}
  function lampsLit(site){return prosperity(site)>=40;}
  function bannersUp(site){return prosperity(site)>=70;}
  function priceMul(site){const p=gatePortP(site,prosperity(site));return 1.18-p*.0035;} // buy prices: 1.15 at 10 → .83 at 100
  // ═══ S269 — Q7 in the open world: Ashenmoor burns (Michael, issue #32: A) ═══
  // Handing in Q6 ("Smoke. From Ashenmoor.") sets worldState.ashenmoorPending. From then the world's Ashenmoor is the
  // war code's ruin, for good: burnt shells, nobody in the street, no lord; only Edna's cottage and Brother Oswin's
  // oratory stand, with the two of them inside. Coming onto its pad is Q7's first step, as entering the legacy zone was.
  const ASH_SURVIVORS=['Edna','Brother Oswin'];
  function storyRuin(site){return !!site&&(site.id||site)==='ashenmoor'&&!!(worldState.ashenmoorPending||worldState.ashenmoorBurned);}
  function tickAshenmoorStory(){if(!(worldState.ashenmoorPending||worldState.ashenmoorBurned))return;const t=siteAnywhere('ashenmoor');if(!t)return;
    if(TS(t).flags.burned==null)flag(t,'burned',true);
    if(worldState.ashenmoorPending&&!worldState.ashenmoorBurned&&!(typeof isInterior==='function'&&isInterior())&&Math.hypot(px-t.x,pz-t.z)<(t.pad||58)){
      worldState.ashenmoorBurned=true;worldState.ashenmoorPending=false;
      if(typeof addLog==='function')addLog('🔥','Ashenmoor has burned.');
      if(typeof checkQuestProgress==='function')checkQuestProgress('enter_zone',{zone:'overworld'});}
    // S270 — the Faolchú waits on the plaza until killed (killZoneEnemy sets faolchuDefeated, drops the Mark and ticks Q7)
    if(worldState.ashenmoorBurned&&!worldState.faolchuDefeated&&SETTLE.has('ashenmoor')&&typeof faolchuAt==='function'&&!ZONES.world.enemies.some(e=>e.isBoss&&e.bossId==='faolchu')){
      const fx=t.x+4,fz=t.z+2;const e=faolchuAt(sc,fx,fz,worldH(fx,fz));e._site='ashenmoor';ZONES.world.enemies.push(e);
      if(typeof addLog==='function')addLog('🐺','Something is moving in the ruins.');}}
  // ── drivers, ticked once per game-day for loaded towns ──
  let _pDay=-1;
  function tickProsperity(){
    const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);if(day===_pDay)return;_pDay=day;
    const cleared=worldState.roadsCleared||{};const camps=worldState.camps||(worldState.camps={});
    const threat={}; // S437 — the camps that are some town's nearest within 700, and those towns: each camp counts once a day, below
    let tithe=0; // S266 — the Compact's tithe (Michael, #37 A): a town Aurenne occupies pays half a point a day more, and its capital gains it
    for(const t of SITES){if(!(t.kind in BASE_P))continue;const st=TS(t);let d=0;
      // roads: cleared roads lift; ambush-ridden ones drain
      const rds=ROAD_DEFS.filter(x=>x.a===t.id||x.b===t.id);const rk=clochRoads(t)?2:1; /* S1370 — Cloch's face: on the Mark a cleared road counts twice */rds.forEach(x=>{d+=cleared[x.a+'|'+x.b]||cleared[x.b+'|'+x.a]?rk:-.15;});
      // the nearest lair or bandit camp
      let near=null,nd=1e9;for(const o of SITES){if((o.kind==='lair'||o.kind==='bcamp')&&Math.hypot(o.x-t.x,o.z-t.z)<nd){nd=Math.hypot(o.x-t.x,o.z-t.z);near=o;}}
      if(near&&nd<700){const dead=worldState.lairs&&worldState.lairs[near.id];d+=dead?.6:-.6;if(near.kind==='bcamp'&&!dead)(threat[near.id]||(threat[near.id]={camp:near,towns:[]})).towns.push(t);}
      // flags
      let c=0;if(st.flags.burned!=null||st.flags.sacked!=null)c-=.2;if(st.flags.plague!=null)c-=1;if(st.flags.owned!=null)c+=.4;if(st.flags.besieged!=null)c-=2;if(st.flags.occupied!=null)c-=.5;c-=cloakDrain(t); /* S777 — the Wolf-Mother's Cloak taken and its beast alive */
      // drift home
      const base=BASE_P[t.kind]||45;const drift=(base-st.p)*.01;
      // scaffolds finish
      st.builds.forEach(b=>{if(!b.done&&day>=b.doneDay){b.done=true;st.p+=b.p;showMsg(`${t.name}: the ${b.name} ${b.key==='walls'?'are':'is'} finished.`,'#e8d8a0');if(SETTLE.has(t.id))disposeSettlement(t.id);}});
      if(st.p<=0&&st.flags.abandoned==null){flag(t,'abandoned',true);}
      if(st.flags.abandoned!=null&&st.p>=20)flag(t,'abandoned',false);
      driveProsperity(t,c,d+drift);
      // prosperity is kept in whole points, so the tithe keeps its own account and is paid a point at a time, every second day
      if(st.flags.occupied!=null&&st.occupier==='aurenne'){st.tithe=(st.tithe||0)+.5;tithe+=.5;const w=Math.floor(st.tithe);if(w){st.tithe-=w;setProsperity(t,st.p-w);}}
    }
    // S437 — a camp left alive counts days, one a day however many towns it threatens; at 20 it sacks the nearest of them not
    // already sacked or burned, and starts again (Session 95). It counted once for each town it threatened, so Dunowen Camp,
    // nearest to three home towns, sacked on day 7 and again a week later, and took whichever town the day's loop met first.
    for(const id in threat){const T=threat[id],c=T.camp;camps[id]=Math.min(20,(camps[id]||0)+1);if(camps[id]<20)continue;
      let tg=null,td=1e9;for(const t of T.towns){const f=TS(t).flags;if(f.sacked!=null||f.burned!=null)continue;const d=Math.hypot(t.x-c.x,t.z-c.z);if(d<td){td=d;tg=t;}}
      if(tg){sack(tg,c);camps[id]=0;}}
    if(tithe>0){anchoredPlaces();const cap=FACTIONS.compact.seat?siteAnywhere(FACTIONS.compact.seat):null;
      if(cap&&TS(cap).flags.occupied==null){const cs=TS(cap);cs.tithe=(cs.tithe||0)+tithe;const w=Math.floor(cs.tithe);if(w){cs.tithe-=w;setProsperity(cap,cs.p+w);}}}
    tickRoutesDay();try{tickWorldSystemsDay();}catch(e){console.warn('systems',e);}
  }
  function sack(t,camp){const st=TS(t);flag(t,'sacked',true);st.p=15;const lord=lordFor(t);if(typeof addLog==='function')addLog('🔥',`${t.name} was sacked by the bandits of ${camp.name}.`);showMsg(`Word comes that ${t.name} has been sacked.`,'#ff8060');}
  function markRoadCleared(a,b){(worldState.roadsCleared||(worldState.roadsCleared={}))[a+'|'+b]=worldState.gameTimeAbsMinutes||0;}
  function markLairDead(siteId){(worldState.lairs||(worldState.lairs={}))[siteId]=worldState.gameTimeAbsMinutes||0;if(typeof roadWritPay==='function')roadWritPay(siteId);} /* S2277 — a road-warden's writ on the camp is paid */
  // S719 — canon §12, Michael’s B on #227: a slain lair-beast doubles the herbs of the glade nearest its lair, if that glade lies
  // within 700 units (the reach at which a lair weighs on a town). Read from the cells' own sites, whatever has loaded; a cell is
  // 2,400 across, so the glades within 700 of any lair within 700 of this glade lie in the 5×5 cells round it.
  function gladeDoubled(site){const L=worldState.lairs;if(!L||!site||site.kind!=='glade')return false;
    const [ci,cj]=cellOf(site.x,site.z),near=[];for(let i=Math.max(0,ci-2);i<=Math.min(GRID-1,ci+2);i++)for(let j=Math.max(0,cj-2);j<=Math.min(GRID-1,cj+2);j++){const c=getCell(i,j);if(c&&c.sites)for(const t of c.sites)if(t.kind==='lair'||t.kind==='glade')near.push(t);}
    return near.some(l=>{if(l.kind!=='lair'||L[l.id]==null)return false;const d=Math.hypot(l.x-site.x,l.z-site.z);if(d>700)return false;
      return !near.some(q=>q.kind==='glade'&&q.id!==site.id&&Math.hypot(q.x-l.x,q.z-l.z)<d);});}
  // ═══ SETTLEMENT AND WORLD SYSTEMS (Session 129) ══════════════════════
  // Wall tiers by prosperity; the cold peace breaking into a war of
  // sieges and occupations; pirates sacking ports; plague from a
  // backlogged gate; re-founding a ruin; the coach halting at a broken road.
  const dayNow=()=>Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
  function allSites(){anchoredPlaces();const out=[];for(const c of CELLS.values())if(c.type!=='sea')out.push(...c.sites);return out;}
  // ── walls: fence → logs → stone → dressed stone ──
  function wallTierFor(site){const st=TS(site);const p=st.p;const built=st.builds.some(b=>b.key==='walls'&&b.done);
    if(st.flags.threatened!=null||st.flags.besieged!=null||st.flags.occupied!=null)return p>=70?'stone':'logs';
    if(p>=85)return 'dressed';if(p>=65)return 'stone';if(p>=45||built)return 'logs';return 'fence';}
  const WALL_SPEC={fence:{h:1.15,d:.3,wall:0x5a4a30,cap:0x4a3a22,towers:false,crenels:0,capRz:.3},
                   logs:{h:3.2,d:.5,wall:0x5a4222,cap:0x4a3418,towers:'box',crenels:0,capRz:.85},
                   stone:{h:4.6,d:1.3,wall:null,cap:null,towers:'round',crenels:1,capRz:.85},
                   dressed:{h:5.6,d:1.5,wall:0xbfb6a6,cap:0xd6cfc0,towers:'round',crenels:2,capRz:.95}};
  // ── the war ──
  const OPPONENT={crown:'mark',league:'aurenne',compact:'mark'}; // the Crown remembers the last war; the League and the Compact face each other across the strait
  function war(){return worldState.war||null;}
  function nationName(nk){return NATIONS[nk]?NATIONS[nk].name:nk;}
  function polityName(nk,cap){const s=NATIONS[nk]?NATIONS[nk].crown:String(nk);return cap?s.charAt(0).toUpperCase()+s.slice(1):s;} /* the power that acts in a war: the Crown, the League, the Compact */
  // S2055 — Under Another Flag, §3–5 (the quest writer's draft, approved by Michael 14 Oct): what the town says while it is besieged
  // or held, by the speaker's people and, for the law, by who holds it. {Lord} is the lord's title and name, {Polity}/{polity} the
  // besieger's or occupier's power, {Crown} the town's own, {town} the nearest town the Compact tithes (its capital's trade).
  const WAR_TALK={
    who:{held:{gatelander:"{Lord}, on paper, and paper's grand for lighting fires. {Polity}'s captain, in fact, from {Lord}'s own chair. Ask me again when the plaza's ours.",
        markman:"{Polity}'s captain. For now. {Lord} still has the title. Titles don't hold a plaza.",
        aurennais:"Formally, {Lord}, Master. In practice, {polity}'s captain, by right of occupation. Our law does not recognise that right. Our streets do.",
        oldblood:"A captain who is not ours. The chair is {Lord}'s."}},
    law:{gatelands:{gatelander:"The Crown's, since they came. A magistrate on the plaza, a ledger at the gate, and the old gates royal property again, so they say. It's the law I grew up under, and I'll not pretend I missed it.",
        markman:"The Crown's. No duels. A magistrate settles it now, in a fortnight. Nothing's finished by noon any more.",
        aurennais:"The Crown's, Master, which writes rather less down than we do and enforces rather more. The tithe has stopped. Do not ask whether that is an improvement; I have not decided.",
        oldblood:"The Crown's. They say the old gates are theirs. The gates say nothing."},
      mark:{gatelander:"Whatever their captain says at breakfast, and a duel if you don't like it. Two on the plaza this week, over a spilt cup. Fair fights, I'll grant them. I'd still be elsewhere.",
        markman:"The League's. Captain's word, duel if you don't like it. Can't say I mind.",
        aurennais:"The League's, Master, insofar as it is a law at all. Disputes are settled by single combat on the plaza. We have begun keeping a register of the outcomes, so that at least something is written down.",
        oldblood:"Their captain's word. Iron, after."},
      aurenne:{gatelander:"The Compact's, now. Everything written, everything tithed, and a factor at the gate who counts the eggs in your basket. He's polite about it, I'll give him that. Polite as a toll.",
        markman:"The Compact's. No duels. Everything on paper. A tenth of everything to their factor. He counts it twice.",
        aurennais:"The Compact's, Master, as it ought to be everywhere, though I would have preferred it to arrive by contract rather than by siege.",
        oldblood:"The Compact's. They write our names down. Our names were written before."}},
    crown:{held:{gatelander:"{Crown}'s a long way off and a slow writer. They'll come or they won't, and the plaza won't clear itself while we wait to see which.",
        markman:"{Crown}? Arguing in a hall. Somebody has to come. Might be you.",
        aurennais:"{Crown} has been informed, Master, in triplicate. Relief is under consideration. I would not plan around it.",
        oldblood:"Far. Slow. You are here."},
      siege:{gatelander:"{Crown} knows. Whether {Crown} comes inside twelve days is another matter. A friend at the gate is worth two on the road.",
        markman:"{Crown} knows. Twelve days. They won't make it. You might.",
        aurennais:"{Crown} has acknowledged our letter, Master. A relief has been promised. The date has not.",
        oldblood:"They know. They are far."}},
    trade:{siege:{gatelander:"Trade? The gate's shut. We trade with each other now, and dear. A loaf's a fair price for a favour this week.",
        markman:"Gate's shut. No carts. Grain's dear, iron's dearer.",
        aurennais:"Suspended, Master. Nothing enters and nothing leaves, and grain trades at half again its price. The books will take a season to recover.",
        oldblood:"Shut. Bread is dear."},
      tithed:{gatelander:"There's trade, and there's the Compact's factor at the gate taking a tenth of it. A tenth of everything, and he blesses the cart after. The blessing's free. I asked.",
        markman:"Their factor takes a tenth. Of everything. Ships it home. Town's poorer every week.",
        aurennais:"A tithe is levied at the gate, Master, and remitted to the capital. It is quite proper. It is also why the town is poorer each week. Both things are true.",
        oldblood:"A tenth goes to their city. Each day, less."},
      held:{gatelander:"Their carts come in and ours stay out. Grain's dear and iron's dearer. The soldiers pay, I'll say that for them. Not well, but they pay.",
        markman:"Their carts in, ours out. Grain's dear. Soldiers pay. Badly.",
        aurennais:"Constrained, Master. Grain and iron trade at half again their price, and the garrison's custom does not cover the difference.",
        oldblood:"Their carts. Not ours."},
      capital:{aurennais:"Brisk, Master. The tithe from {town} comes in on every ship. The Prior calls it providence. The Factors call it accounts receivable.",
        markman:"Tithe ships in from {town}. Every tide. Fat city.",
        gatelander:"Brisk enough. There's a tithe comes in from {town} on every ship. I've a cousin there. I don't write to him about it."}},
    watch:{held:{gatelander:"Watch? They do the watching now. I stand here so the gate looks as it did.",
        markman:"Their men watch. I stand here. Ask them.",
        aurennais:"The watch has been assumed by the garrison, Master. I remain at my post in an advisory capacity.",
        oldblood:"They watch. I wait."}}};
  // the line for one topic, or '' when the town is at peace (the topic then answers as it always has)
  function warTalkFor(topic,site,def,NAT){try{const st=TS(site),pp=(def&&def.people)||NAT.people||'gatelander',T=WAR_TALK[topic];if(!T)return '';
    const held=st.flags.occupied!=null&&st.occupier,siege=st.flags.besieged!=null&&st.siegeBy;let k=null,town='';
    if(topic==='law'){if(!held)return '';k=st.occupier;}
    else if(topic==='trade'){if(siege)k='siege';else if(held)k=st.occupier==='aurenne'?'tithed':'held';
      else if(FACTIONS.compact.seat===site.id){const ts=allSites().filter(t=>{const s=TS(t);return s.flags.occupied!=null&&s.occupier==='aurenne';}).sort((a,b)=>Math.hypot(a.x-site.x,a.z-site.z)-Math.hypot(b.x-site.x,b.z-site.z));if(ts.length){k='capital';town=ts[0].name;}}}
    else k=held?'held':siege?'siege':null;
    const line=k&&T[k]&&T[k][pp];if(!line)return '';
    const by=held?st.occupier:siege?st.siegeBy:null,L=lordFor(site),cr=NAT.crown||'the Crown';
    return line.replace(/\{Lord\}/g,`${L.title} ${L.name}`).replace(/\{Polity\}/g,by?polityName(by,true):'').replace(/\{polity\}/g,by?polityName(by):'')
      .replace(/\{Crown\}/g,(m,o,s)=>{const a=s.slice(Math.max(0,o-2),o);return (o===0||/[.?!] $/.test(a))?cr.charAt(0).toUpperCase()+cr.slice(1):cr;}).replace(/\{town\}/g,town);}catch(e){return '';}}
  // S2093 — Under Another Flag, §6–7 (the quest writer's draft, approved by Michael 14 Oct): the greeting in a held town by whose people
  // you are (the first meeting), and the first greeting after you freed it or broke its siege (seven days, once a person); the rumours of
  // a town besieged, held, freed or relieved, told in the other towns within 900 (fourteen days for the last two). `st.freed` is written by
  // breakSiege and liberate, in worldState.towns (the world row, already saved); nothing else is kept.
  const WAR_GREET={
    held:{gatelander:"You're one of theirs, by the look of you. I'll mind my tongue, then, and you'll mind your boots on my step.",
      markman:"One of theirs. Fine. Keep walking.",
      aurennais:"Ah. One of the administration's own people, Master. We are, of course, entirely cooperative.",
      oldblood:"You are of them. You are not them."},
    own:{gatelander:"One of our own. Good. Walk soft past the plaza. They've counted us, and they'll count you.",
      markman:"Markman. Good. Count their men for me on your way past.",
      aurennais:"A countryman, Master. Then you understand our position without my having to state it, which is as well."},
    garrison:{gatelander:"You're the one cleared the plaza. I'd know you anywhere now, and I'm no hand at faces.",
      markman:"Sweeper. Good. That's what we call you now.",
      aurennais:"Master. You are the one who concluded the garrison's tenancy. The town is in your debt, and has said so in writing.",
      oldblood:"You cleared the square. We saw."},
    siege:{gatelander:"You broke the camp on the road. There was bread on every table next morning, and it was your name said over it.",
      markman:"Camp-breaker. Good. Bread's back.",
      aurennais:"Master, the road is open again, and the town knows to whom it owes the reopening.",
      oldblood:"The road is open. You opened it."}};
  const WAR_RUMOUR={besieged:"{town}'s shut up behind its gate with {polity}'s camp on the road. Twelve days, they reckon, before hunger opens it.",
    held:"{Polity}'s men hold {town}. A handful on the plaza, they say, and nobody coming to shift them.",
    garrison:"Somebody walked into {town} and cleared {polity}'s garrison off the plaza. Everyone's cousin saw it. Nobody agrees what they looked like.",
    siege:"The camp outside {town} is ashes. Whoever did it didn't stop to be thanked."};
  function freedNow(st){return st.freed&&dayNow()-st.freed.day<7?st.freed:null;}
  // the aside that takes the place of the first words, or '' (n: how often you have met this person)
  function warGreet(def,site,n){try{if(!site||!site.id)return '';const st=TS(site),sp=def.people||'gatelander',pp=playerPeople();
    const F=freedNow(st);if(F&&WAR_GREET[F.how]&&def._freedSeen!==F.day){def._freedSeen=F.day;return WAR_GREET[F.how][sp]||WAR_GREET[F.how].gatelander;}
    if(n!==0||pp==='oldblood'||st.flags.occupied==null||!NATIONS[st.occupier])return '';
    if(pp===NATIONS[st.occupier].people)return WAR_GREET.held[sp]||WAR_GREET.held.gatelander;
    const home=NATIONS[nationKeyOf(...cellOf(site.x,site.z))];if(home&&pp===home.people&&sp===home.people&&WAR_GREET.own[sp])return WAR_GREET.own[sp];
    return '';}catch(e){return '';}}
  // the rumours of the war's towns within 900 of this one, from the saved towns (a town need not be loaded to be talked of)
  function warRumours(site){const out=[];try{const T=worldState.towns||{};for(const id in T){if(id===site.id)continue;const st=T[id];if(!st||!st.flags)continue;
    let k=null,by=null;if(st.flags.besieged!=null&&st.siegeBy){k='besieged';by=st.siegeBy;}else if(st.flags.occupied!=null&&st.occupier){k='held';by=st.occupier;}
    else if(st.freed&&dayNow()-st.freed.day<14){k=st.freed.how;by=st.freed.by;}
    if(!k||!WAR_RUMOUR[k])continue;const t=siteAnywhere(id);if(!t||Math.hypot(t.x-site.x,t.z-site.z)>900)continue;
    out.push(WAR_RUMOUR[k].replace(/\{town\}/g,t.name).replace(/\{Polity\}/g,by?polityName(by,true):'').replace(/\{polity\}/g,by?polityName(by):''));}}catch(e){}return out;}
  function borderTowns(nk,vs){const out=[];const cells=[...CELLS.values()].filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)===vs);if(!cells.length)return out;const R=SIZE*2.5;
    for(const t of allSites()){if(!(t.kind in BASE_P)||t.kind==='outpost')continue;const [ci,cj]=cellOf(t.x,t.z);if(nationKeyOf(ci,cj)!==nk)continue;let bd=1e9;for(const c of cells){const d=Math.hypot(t.x-(c.i+.5)*SIZE,t.z-(c.j+.5)*SIZE);if(d<bd)bd=d;}if(bd<R)out.push(t);}
    if(!out.length){const mine=allSites().filter(t=>(t.kind in BASE_P)&&t.kind!=='outpost'&&nationKeyOf(...cellOf(t.x,t.z))===nk);mine.sort((p,q)=>{const dp=Math.min(...cells.map(c=>Math.hypot(p.x-(c.i+.5)*SIZE,p.z-(c.j+.5)*SIZE)));const dq=Math.min(...cells.map(c=>Math.hypot(q.x-(c.i+.5)*SIZE,q.z-(c.j+.5)*SIZE)));return dp-dq;});out.push(...mine.slice(0,4));}
    return out;}
  function startWar(a,b,firstId){if(war())return;worldState.war={a,b,day:dayNow(),resolved:0,broken:0,lost:0,first:firstId||null};
    if(typeof addLog==='function')addLog('⚔',`The cold peace is broken: ${nationName(a)} and ${nationName(b)} are at war.`);showMsg(`Word comes that ${nationName(a)} and ${nationName(b)} are at war.`,'#ff8060');
    if(firstId){const t=siteAnywhere(firstId);if(t)laySiege(t,b);}}
  function laySiege(t,by){const st=TS(t);if(st.flags.besieged!=null||st.flags.occupied!=null)return;flag(t,'besieged',true);st.siegeBy=by;st.siegeDay=dayNow();if(typeof addLog==='function')addLog('⚔',`${polityName(by,true)} has laid siege to ${t.name}.`);showMsg(`${t.name} is under siege.`,'#ff8060');}
  function breakSiege(t){const st=TS(t);const by=st.siegeBy;flag(t,'besieged',false);delete st.siegeBy;st.freed={day:dayNow(),how:'siege',by}; /* S2093 — the relieved town remembers (Under Another Flag §6–7) */ st.p=Math.min(100,st.p+5);addFavor(t,3);const W=war();if(W){W.broken++;W.resolved++;}
    if(typeof addLog==='function')addLog('⚔',`The siege of ${t.name} is broken.`);showMsg(`The siege of ${t.name} is broken.`,'#e8d8a0');if(W&&W.first===t.id)W.first=null;endWarIf();{const q=warJobOpen(t,'warcamp');if(q)qComplete(q);} /* S2130 */}
  function occupy(t){const st=TS(t);const by=st.siegeBy;flag(t,'besieged',false);flag(t,'occupied',true);st.occupier=by;delete st.siegeBy;st.p=Math.max(10,st.p-10);const W=war();if(W){W.lost++;W.resolved++;}
    if(typeof addLog==='function')addLog('⚔',`${t.name} has fallen to ${nationName(by)}.`);showMsg(`${t.name} has fallen.`,'#ff8060');endWarIf();
    {const q=warJobOpen(t,'warcamp');if(q){q.turnedIn=true;q.lapsed=true;qJournal(q,'lapsed',warFill(WAR_LAPSE,{town:t.name,polity:polityName(by)}));}} /* S2130 — Under Another Flag §1: the siege lost before it was broken */}
  function liberate(t){const st=TS(t);st.freed={day:dayNow(),how:'garrison',by:st.occupier}; /* S2093 — the freed town remembers */ flag(t,'occupied',false);delete st.occupier;st.p=Math.min(100,st.p+5);addFavor(t,4);if(typeof addLog==='function')addLog('⚔',`${t.name} is free again.`);showMsg(`${t.name} is free.`,'#e8d8a0');{const q=warJobOpen(t,'garrison');if(q)qComplete(q);} /* S2130 */}
  function endWarIf(){const W=war();if(!W)return;if(W.resolved>=5){worldState.war=null;(worldState.wars||(worldState.wars=[])).push({a:W.a,b:W.b,day:W.day,ended:dayNow(),broken:W.broken,lost:W.lost});if(typeof addLog==='function')addLog('⚔',`Peace between ${nationName(W.a)} and ${nationName(W.b)}. ${W.broken} ${plural(W.broken,'siege')} broken, ${W.lost} ${plural(W.lost,'town')} lost.`);showMsg('Word comes of a peace.','#e8d8a0');}}
  function warFromFaction(fk){const a=FACTIONS[fk].nation,b=OPPONENT[fk];const seat=FACTIONS[fk].seat?siteAnywhere(FACTIONS[fk].seat):null;let first=null;const bt=borderTowns(a,b);if(seat&&bt.some(t=>t.id===seat.id))first=seat.id;else if(seat&&bt.length)first=bt.slice().sort((p,q)=>Math.hypot(p.x-seat.x,p.z-seat.z)-Math.hypot(q.x-seat.x,q.z-seat.z))[0].id;startWar(a,b,first);}
  function tickWarDay(){const W=war();if(!W)return;const day=dayNow();
    for(const t of allSites()){if(!(t.kind in BASE_P))continue;const st=worldState.towns&&worldState.towns[t.id];if(st&&st.flags.besieged!=null&&day-(st.siegeDay||day)>=12)occupy(t);}
    const r=seededRng('siege',W.a+':'+W.b+':'+day); /* S679 — whether a siege is laid today, by whom and where rolls on the war and the day (co-op rules), not Math.random */
    if(r()<.15){const side=r()<.5?[W.a,W.b]:[W.b,W.a];const cand=borderTowns(side[0],side[1]).filter(t=>{const st=TS(t);return st.flags.besieged==null&&st.flags.occupied==null&&st.flags.abandoned==null;});if(cand.length)laySiege(cand[Math.floor(r()*cand.length)],side[1]);}}
  // soldiers outside the walls, or a garrison on the plaza; kill them all and the town is yours again
  const SIEGES=new Map();
  function soldierName(nk){return nk==='mark'?'Markish Soldier':nk==='aurenne'?'Compact Man-at-arms':"Crown Soldier";}
  // S2069 — Under Another Flag §8 (canon §12a, *gains patrols*): by day, 6h to 20h, the garrison's soldiers 1 and 2 walk a beat from the
  // plaza to the town's first gate and back, a leg a game-hour (out on the even hours from 6, back on the odd), by the watch's street grid
  // (townRoute), at a pace that ends the leg in 50 s of the game-hour's 60, never under their own (1.2 m/s) nor over 2.5 m/s. By night they stand with the rest. The leg is read from the clock, never the frame (co-op rules).
  // A town with no wall has no gate: the beat's end is where its first road leaves the pad (pad − 5, the wall's ring).
  const PATROL={from:6,to:20,legS:50,pace:2.5};
  function patrolLeg(h){if(h<PATROL.from||h>=PATROL.to)return null;return Math.floor(h-PATROL.from)%2?'back':'out';}
  function patrolGate(t){const S=SETTLE.get(t.id);if(S&&S._gates&&S._gates.length)return {x:S._gates[0].x,z:S._gates[0].z};
    const rd=ROADS.find(r=>r.def.a===t.id||r.def.b===t.id);if(!rd||!rd.pts||!rd.pts.length)return null;const pts=rd.def.a===t.id?rd.pts:rd.pts.slice().reverse();const R=(t.pad||40)-5;
    for(const p of pts)if(Math.hypot(p.x-t.x,p.z-t.z)>=R)return {x:p.x,z:p.z};return null;}
  function patrolTick(t,S){const h=hourNow(),leg=patrolLeg(h);const gate=leg==='out'?(S.gate||(S.gate=patrolGate(t))):null;const plaza={x:t.x+8,z:t.z+8};const to=gate||plaza;
    const key=(leg&&gate?leg:'stand')+':'+dayNow()+':'+Math.floor(h);
    for(const e of S.enemies){if(!e._beat||e.dead)continue;if(e.alert){e._beatKey=null;continue;}if(e._beatKey===key)continue;e._beatKey=key;e.homeX=to.x;e.homeZ=to.z;
      const raw=!!e._beatHeld;e._beatHeld=false;let way=[];try{const T=SETTLE.get(t.id);if(T)way=townRoute(T)({x:e.x,z:e.z},to,raw);}catch(err){way=[];}e._beatWay=way.concat([{x:to.x,z:to.z}]);
      let L=0,q={x:e.x,z:e.z};for(const w of e._beatWay){L+=Math.hypot(w.x-q.x,w.z-q.z);q=w;}e._beatPace=Math.max(e.spd,Math.min(PATROL.pace,L/PATROL.legS));}}
  // called from tickZoneEnemies while the soldier is not alert: true while it is walking its way
  // S2538 — a step into a solid turns off the heading, 30° to 150°, to the side it turned last until the straight step is free again
  // (so he walks round a post or along a wall rather than turning back and forth); one held every way asks again for every cell of the way (townRoute's raw way, as the watch does since S247): the way
  // pulled straight is checked by clearLine, which can pass a thin solid (a post, a trunk) that the step then meets, and asking again for
  // the straight way gave the same line and held him there for good (CI, 22 Nov: soldier 2 on the plaza–gate line, 42 s of the hour).
  function patrolStep(e,dt){const W=e._beatWay;if(!W||!W.length)return false;const w=W[0];const dx=w.x-e.x,dz=w.z-e.z,d=Math.hypot(dx,dz);
    if(d<(W.length>1?1:3)){W.shift();return W.length>0;}
    const step=Math.min(d,(e._beatPace||e.spd)*dt);let nx=e.x+dx/d*step,nz=e.z+dz/d*step;
    if(currentZoneSolid(nx,nz)){let ok=false;const a0=Math.atan2(dx,dz),sd=e._beatSide||1;
      for(const sg of [sd,-sd]){for(let k=1;k<=5&&!ok;k++){const a=a0+sg*k*Math.PI/6,tx=e.x+Math.sin(a)*step,tz=e.z+Math.cos(a)*step;if(!currentZoneSolid(tx,tz)){nx=tx;nz=tz;ok=true;e._beatSide=sg;}}if(ok)break;}
      if(!ok){e._beatKey=null;e._beatWay=null;e._beatHeld=true;e._beatSide=0;return false;}}
    else e._beatSide=0;
    e.x=nx;e.z=nz;e.walkT=(e.walkT||0)+dt;const y=typeof foeY==='function'?foeY(e):activeTerrainH(e.x,e.z);e.mesh.position.set(e.x,y,e.z);e.el.position.set(e.x,y+.8,e.z);e.combatYaw=Math.atan2(dx,dz);e.mesh.lookAt(e.x+dx/d,y,e.z+dz/d);return true;}
  function tickSieges(){if(activeZoneId!=='world')return;
    for(const t of SITES){if(!(t.kind in BASE_P))continue;const st=worldState.towns&&worldState.towns[t.id];if(!st)continue;const kind=st.flags.besieged!=null?'siege':st.flags.occupied!=null?'occupied':null;
      const S=SIEGES.get(t.id);const d=Math.hypot(px-t.x,pz-t.z);
      if(!kind||d>420){if(S&&(d>600||!kind)){S.enemies.forEach(e=>{if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const k=ZONES.world.enemies.indexOf(e);if(k>=0)ZONES.world.enemies.splice(k,1);});S.props.forEach(m=>sc.remove(m));SIEGES.delete(t.id);}continue;}
      if(S){if(S.kind!==kind){S.enemies.forEach(e=>{if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const k=ZONES.world.enemies.indexOf(e);if(k>=0)ZONES.world.enemies.splice(k,1);});S.props.forEach(m=>sc.remove(m));SIEGES.delete(t.id);continue;} /* S440 — out of the world's foes too: a camp whose town fell left its soldiers unseen and striking */
        if(kind==='occupied')patrolTick(t,S);
        if(S.enemies.length&&S.enemies.every(e=>e.dead)){SIEGES.delete(t.id);S.props.forEach(m=>sc.remove(m));if(kind==='siege')breakSiege(t);else liberate(t);}continue;}
      if(d>300)continue;
      const by=kind==='siege'?st.siegeBy:st.occupier;const tL=tierLevel(worldTierAt(t.x,t.z));const n=kind==='siege'?6+Math.floor(tL/3):5+Math.floor(tL/4); /* S1076 — by the town's tier's level, not yours (#405 A) */const enemies=[],props=[];
      let cx,cz;if(kind==='siege'){const q=siegeCampAt(t);cx=q.x;cz=q.z;} /* S2130 — one point for the camp and the lord's job */else{cx=t.x+8;cz=t.z+8;}
      for(let k=0;k<n;k++){const a=k/n*Math.PI*2;const ex=cx+Math.cos(a)*(kind==='siege'?7:5),ez=cz+Math.sin(a)*(kind==='siege'?7:5);const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,k===0?'Bandit Captain':'Bandit',null)),t.id+':'+kind+':'+k);e.name=k===0?`${soldierName(by).replace(/Soldier|Man-at-arms/,'Captain')}`:soldierName(by);e.displayName=e.name;e.alert=false;e.homeX=cx;e.homeZ=cz;e._siege=t.id;if(kind==='occupied'&&(k===1||k===2))e._beat=k;ZONES.world.enemies.push(e);enemies.push(e);}
      if(kind==='siege'){const tentMat=new THREE.MeshLambertMaterial({color:by==='mark'?0x2a2a30:by==='aurenne'?0x2a3a6a:0x6a2a2a,side:THREE.DoubleSide});[[-4,-2],[4,-3],[0,5]].forEach(([ox,oz])=>{const m=new THREE.Mesh(new THREE.ConeGeometry(2,2.4,5,1,true),tentMat);m.position.set(cx+ox,worldH(cx+ox,cz+oz)+1.2,cz+oz);sc.add(m);props.push(m);});
        const pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,4,5),new THREE.MeshLambertMaterial({color:0x3a2a1a}));pole.position.set(cx,worldH(cx,cz)+2,cz);sc.add(pole);props.push(pole);const ban=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.8),new THREE.MeshLambertMaterial({color:NATIONS[by]?NATIONS[by].banner:0x444444,side:THREE.DoubleSide}));ban.position.set(cx+.6,worldH(cx,cz)+3.6,cz);sc.add(ban);props.push(ban);
        showMsg(`${polityName(by,true)}'s camp is on the road outside ${t.name}.`,'#ff8060');}
      else showMsg(`${polityName(by,true)}'s garrison holds ${t.name}.`,'#ff8060');
      SIEGES.set(t.id,{kind,enemies,props});}}
  function warLine(){const W=war();if(!W)return '';return ` ${nationName(W.a)} and ${nationName(W.b)} are at war.`;}
  function warMarkers(push){const W=war();if(!W)return;for(const t of allSites()){if(!(t.kind in BASE_P))continue;const st=worldState.towns&&worldState.towns[t.id];if(!st)continue;if(st.flags.besieged!=null)push(t.x,t.z,RED,`siege — ${t.name}`);else if(st.flags.occupied!=null&&Math.hypot(px-t.x,pz-t.z)<1500)push(t.x,t.z,RED,`occupied — ${t.name}`);}}
  // ── ports: black sails come for the unprotected ──
  function portProtected(t){const st=TS(t);return st.builds.some(b=>(b.key==='harbour'||b.key==='walls')&&b.done)||wallTierFor(t)==='stone'||wallTierFor(t)==='dressed';}
  // S607 — whether black sails sack a port today rolls on the port and the day, `<site>:<day>` (co-op rules), not Math.random
  function tickPortsDay(){const S=story();const W=war();const risk=(W&&(W.a==='mark'||W.b==='mark'))?.05:S.act>=2?.025:0;if(!risk)return;
    for(const t of allSites()){if(t.kind!=='port')continue;const st=TS(t);if(st.flags.sacked!=null||st.flags.burned!=null||st.flags.abandoned!=null||portProtected(t))continue;if(seededRng('sack',t.id+':'+dayNow())()<risk){flag(t,'sacked',true);st.p=Math.max(10,st.p-25);if(typeof addLog==='function')addLog('🏴',`${t.name} was sacked from the sea by black sails.`);showMsg(`Word comes that black sails have sacked ${t.name}.`,'#ff8060');}}}
  // ── plague: a gate left uncleared too long ──
  function tickPlagueDay(){const L=worldState.lairDays||(worldState.lairDays={});const day=dayNow();
    for(const t of SITES){if(!(t.kind in BASE_P))continue;const st=TS(t);
      let near=null,nd=1e9;for(const o of SITES){if(o.kind==='lair'&&Math.hypot(o.x-t.x,o.z-t.z)<nd){nd=Math.hypot(o.x-t.x,o.z-t.z);near=o;}}
      const dead=near&&worldState.lairs&&worldState.lairs[near.id];
      if(st.flags.plague!=null){if(dead||day-st.flags.plague/1440>=20||st.plagueGone){flag(t,'plague',false);delete st.plagueGone;if(typeof addLog==='function')addLog('🕯',`The sickness at ${t.name} has passed.`);}continue;}
      if(near&&nd<700&&!dead){L[t.id]=(L[t.id]||0)+1;if(L[t.id]>=30&&seededRng('plague',t.id+':'+day)()<.08){flag(t,'plague',true);L[t.id]=0;st.plagueFrom=near.name;if(typeof addLog==='function')addLog('🕯',`A sickness at ${t.name}. They say it came up out of ${near.name}.`);showMsg(`Word comes of a sickness at ${t.name}.`,'#ff8060');}}else L[t.id]=0;}}
  // ── a ruin re-founded ──
  function refoundTopics(site){const out=[];if(favor(site)<3)return out;for(const t of SITES){if(!(t.kind in BASE_P)||t.id===site.id)continue;const st=worldState.towns&&worldState.towns[t.id];if(!st||st.flags.abandoned==null)continue;if(Math.hypot(t.x-site.x,t.z-site.z)>1500)continue;const cost=900;
    out.push({label:`Send settlers to re-found ${t.name} (${cost} gold)`,quest:true,fn:()=>{if(gold<cost)return `Settlers, seed grain, a year's bread: ${cost} gold to re-found ${t.name}.`;gold-=cost;updateHUD();flag(t,'abandoned',false);const ts=TS(t);ts.p=25;ts.flags={};flag(t,'owned',true);addFavor(t,3);if(typeof addLog==='function')addLog('🏘',`${t.name} re-founded under your name.`);return `Then ${t.name} lives again, and it's yours. Twenty families go out in the morning. Keep the roads clean and they'll stay.`;}});}
    return out;}
  // ── what changes with the day ──
  function tickWorldSystemsDay(){try{tickWarDay();}catch(e){console.warn('war',e);}try{tickPortsDay();}catch(e){}try{tickPlagueDay();}catch(e){}try{tickCrimeDay();}catch(e){}
    // sacked and burned towns rebuild in a month
    const day=dayNow();for(const t of SITES){if(!(t.kind in BASE_P))continue;const st=worldState.towns&&worldState.towns[t.id];if(!st)continue;for(const f of ['sacked','burned']){if(f==='burned'&&storyRuin(t))continue;if(st.flags[f]!=null&&day-st.flags[f]/1440>=30&&st.p>=30)flag(t,f,false);}}}
  function roadBroken(a,b){const R=routes();const rt=R[routeKey(a.id,b.id)];if(rt&&rt.broken)return true;const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;return !!SITES.find(t=>t.kind==='bcamp'&&Math.hypot(t.x-mx,t.z-mz)<500&&!(worldState.lairs&&worldState.lairs[t.id]));}
  // ── investment and the deed ──
  const BUILDS=[{key:'well',name:'well',cost:120,p:6,min:0},{key:'inn',name:'inn',cost:400,p:10,min:30},{key:'chapel',name:'chapel',cost:500,p:8,min:35},{key:'walls',name:'walls',cost:900,p:8,min:45},{key:'guild',name:'guild hall',cost:1200,p:10,min:55},{key:'harbour',name:'harbour',cost:1500,p:12,min:50,port:true}];
  const aBuild=b=>b.key==='walls'?b.name:(/^[aeiou]/.test(b.name)?'an ':'a ')+b.name; // S349 — *an inn*, *walls*, not *a inn*, *a walls*
  // S352 — Michael’s A on #65: a lord offers only what the town lacks. What stands is read off the live town's houses
  // (the plan's list at today's prosperity when it isn't loaded): no inn where an inn stands, no chapel where a church
  // does, no guild hall where either guild's hall does, no walls where the ring is logs or better. The well and the harbour as before.
  function buildStands(site){const out=new Set();const S=SETTLE.get(site.id);let types;
    if(S&&S.houses)types=S.houses.map(h=>h.type);
    else{const plan=KIND_PLAN[site.kind]||KIND_PLAN.village;types=shopsFor(site,[...plan.shops,...((site.kind==='town'||site.kind==='city')?['guild_f','guild_m']:[])]);}
    if(types.includes('inn'))out.add('inn');if(types.includes('church'))out.add('chapel');if(types.includes('guild_f')||types.includes('guild_m'))out.add('guild');
    const plan=KIND_PLAN[site.kind]||KIND_PLAN.village;if(plan.walls&&wallTierFor(site)!=='fence')out.add('walls');
    return out;}
  function investTopics(site){
    const st=TS(site);const _tw=tutWaivesInvest(site);if((prosperity(site)<40||favor(site)<3)&&!_tw)return [];
    const out=[];const have=new Set(st.builds.map(b=>b.key));const stands=buildStands(site);
    for(const b of BUILDS){if(have.has(b.key)||stands.has(b.key)||(prosperity(site)<b.min&&!(_tw&&b.key==='well'))||(b.port&&site.kind!=='port'))continue;const cost=Math.round(b.cost*(1+prosperity(site)/200));
      out.push({label:`Pay for ${aBuild(b)} (${cost} gold)`,quest:true,fn:()=>{if(gold<cost)return `${aBuild(b).replace(/^./,c=>c.toUpperCase())} would cost the town ${cost} gold.`;gold-=cost;updateHUD();st.builds.push({key:b.key,name:b.name,p:b.p,doneDay:Math.floor((worldState.gameTimeAbsMinutes||0)/1440)+3,done:false});addFavor(site,1);if(SETTLE.has(site.id))disposeSettlement(site.id);if(typeof addLog==='function')addLog('🏗',`Paid for ${aBuild(b)} at ${site.name}.`);return `The masons start tomorrow. Three days, and it's yours as much as ours.`;}});}
    out.push(...refoundTopics(site));
    if(st.builds.filter(b=>b.done).length>=3&&favor(site)>=5&&st.flags.owned==null)out.push({label:`Take the deed to ${site.name}`,quest:true,fn:()=>{flag(site,'owned',true);addFavor(site,2);if(typeof addLog==='function')addLog('📜',`${site.name} is yours.`);return `Then it's yours. The rents come to you on the first of the week. Don't let it burn.`;}});
    return out;
  }
  // ═══ TRADE ROUTES (Session R) ════════════════════════════════════════
  // worldState.routes[a|b] = {a,b,opened,broken}. A caravan walks the road
  // between the two towns; both ends gain prosperity per day while it runs.
  // An ambush on the road, or a camp left alive within reach, breaks it.
  const CARAVANS=new Map(); // routeKey → {npc,mule,cart,road,t,dir}
  function routeKey(a,b){return a<b?a+'|'+b:b+'|'+a;}
  function routes(){return worldState.routes||(worldState.routes={});}
  function routeTopics(site){
    if((prosperity(site)<30||favor(site)<1)&&!tutWaivesRoute(site))return [];
    const out=[];const R=routes();
    ROAD_DEFS.filter(d=>d.a===site.id||d.b===site.id).forEach(d=>{const other=siteAnywhere(d.a===site.id?d.b:d.a);if(!other||!(other.kind in BASE_P))return;const key=routeKey(site.id,other.id);const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);const len=rd?rd.pts.reduce((acc,p,i)=>i?acc+Math.hypot(p.x-rd.pts[i-1].x,p.z-rd.pts[i-1].z):0,0):Math.hypot(other.x-site.x,other.z-site.z);
      if(R[key]&&!R[key].broken)return;const cost=Math.round(120+len/6);
      out.push({label:R[key]&&R[key].broken?`Reopen the route to ${other.name} (${cost} gold)`:`Open a trade route to ${other.name} (${cost} gold)`,quest:true,fn:()=>{if(gold<cost)return `A caravan to ${other.name} is ${cost} gold to fit out.`;gold-=cost;updateHUD();R[key]={a:site.id,b:other.id,opened:worldState.gameTimeAbsMinutes||0,broken:false};addFavor(site,1);addFavor(other,1);if(typeof addLog==='function')addLog('🐴',`Opened a trade route: ${site.name} — ${other.name}.`);return `Then it's done. A cart leaves in the morning, and one comes back. ${other.name}'s ${lordFor(other).title} will hear of it.`;}});});
    return out;
  }
  function tickRoutesDay(){const R=routes();for(const key in R){const rt=R[key];if(rt.broken)continue;const a=siteAnywhere(rt.a),b=siteAnywhere(rt.b);if(!a||!b)continue;
      // a camp alive within 500u of the road midpoint breaks it
      const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;const camp=SITES.find(t=>t.kind==='bcamp'&&Math.hypot(t.x-mx,t.z-mz)<500&&!(worldState.lairs&&worldState.lairs[t.id]));
      // a threat from yesterday that was never met (asleep, indoors, away when its hour came) breaks the route now
      if(rt.threat&&!rt.threat.won){breakRoute(key,rt,rt.threat.camp);continue;}
      delete rt.threat;
      // the camp picks an hour on the outbound leg, u .35–.65 of the road; tickCaravans springs it (Session 179)
      if(camp){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);rt.threat={day,camp:camp.name,f:.175+seededRng('threat',key+':'+day)()*.15,won:false,started:false};} /* S679 — the hour rolls on the route and the day (co-op rules), not Math.random */
      {const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key),half=rd&&roadBridgesDown(rd).length; /* S2284 — a route over a bridge down earns half: prosperity is whole points (+.8 rounds to +1 a day), so half is the day's +1 on even days only */
       if(!half||dayNow()%2===0){setProsperity(a,prosperity(a)+.8);setProsperity(b,prosperity(b)+.8);}}}
    const Cs=coaches();for(const key in Cs){const a=siteAnywhere(Cs[key].a),b=siteAnywhere(Cs[key].b);if(a&&b){setProsperity(a,prosperity(a)+1);setProsperity(b,prosperity(b)+1);}}}
  function caravanDef(a,b){const [i,j]=cellOf(a.x,a.z);const nat=nationOf(i,j);return makeDef(a,a.reg||'irish',Math.random,'Merchant',pick(Math.random,(NAMES[PEOPLES[nat.people].names]||NAMES.irish).m),{people:nat.people,x:a.x,z:a.z,bCol:0x6a4a2a,sCol:0xd4a878,topics:[{label:'What are you carrying?',response:`${a.name} wool and ${b.name} iron, this week. Next week the other way round. The road's kinder than it was.`},{label:'Anything for sale?',trade:true,goods:[{name:'Travel Ration',ico:'🍞',type:'potion',heal:12,buyPrice:6,sellMult:.4},{name:'Lamp Oil',ico:'🪔',type:'misc',buyPrice:9,sellMult:.5},{name:'Bolt of Cloth',ico:'🧵',type:'misc',buyPrice:22,sellMult:.6}]}]});}
  // The ambush (Session 179, Michael's answer B on issue #18). A camp near the road sets a threat for the day
  // (tickRoutesDay). At its hour, if you are within CARAVAN_WATCH of the caravan, three or four of the camp's
  // bandits fall on it: the cart goes over, the merchant runs. Kill them all and the route holds that day; go
  // CARAVAN_LEAVE away with them alive, or be elsewhere at the hour, and it breaks as before. The overturned cart
  // stays on the road (rt.wreck) until the route is reopened.
  const CARAVAN_WATCH=150,CARAVAN_LEAVE=250;const WRECKS=new Map();
  function roadAt(pts,u){u=Math.max(0,Math.min(1,u));const fi=u*(pts.length-1);const i0=Math.min(pts.length-2,Math.floor(fi)),f=fi-i0;const p0=pts[i0],p1=pts[i0+1];return {x:p0.x+(p1.x-p0.x)*f,z:p0.z+(p1.z-p0.z)*f,ang:Math.atan2(p1.x-p0.x,p1.z-p0.z)};}
  function cartMesh(){const c=x=>new THREE.Color(x);return new THREE.Mesh(mergeParts([{geo:new THREE.BoxGeometry(1.6,.5,1.0),color:c(0x6a4a2a),y:.6},{geo:new THREE.CylinderGeometry(.42,.42,.12,10),color:c(0x3a2a1a),x:0,y:.42,z:.6,rx:Math.PI/2},{geo:new THREE.CylinderGeometry(.42,.42,.12,10),color:c(0x3a2a1a),x:0,y:.42,z:-.6,rx:Math.PI/2},{geo:new THREE.BoxGeometry(.9,.5,.7),color:c(0x9a8a6a),y:1.1},{geo:new THREE.BoxGeometry(.08,.08,1.8),color:c(0x4a3018),y:.5,z:1.3}]),VC_MAT);}
  // S2290 — the height a walker of the road stands at: the ground, or a bridge's deck where the road crosses one (S2288's platforms,
  // their top). The deck's own walk lifts only the player there; the road's people, the caravans and the coaches keep the road's line,
  // so over a bridge they are on its setts, not on the causeway under it.
  function roadY(x,z){let y=worldH(x,z);const P=ZONES.world&&ZONES.world.platforms;if(P)for(let i=0;i<P.length;i++){const p=P[i];
    if(!p.bridge||!p.top||x<p.x0||x>p.x1||z<p.z0||z>p.z1)continue;const t=p.top(x,z);if(t!=null&&t>y)y=t;}return y;}
  function overturn(m,x,z,ang){m.position.set(x,worldH(x,z)+.5,z);m.rotation.set(0,ang,0);m.rotateZ(Math.PI*.5);}
  function breakRoute(key,rt,campName){const a=siteAnywhere(rt.a),b=siteAnywhere(rt.b);rt.broken=true;rt.by=campName;rt.brokenAt=worldState.gameTimeAbsMinutes||0; /* S2275 — when, for a rider's news */
    if(!rt.wreck){const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);if(rd){const u=rt.threat?Math.min(1,rt.threat.f*2):.5;const p=roadAt(rd.pts,u);rt.wreck={x:p.x,z:p.z,ang:p.ang};}}
    delete rt.threat;const C=CARAVANS.get(key);if(C&&C.attack)C.attack.enemies.forEach(e=>{e._caravan=null;});removeCaravan(key);
    if(a&&b){showMsg(`The ${a.name}–${b.name} caravan was taken by the bandits of ${campName}.`,'#ff8060');if(typeof addLog==='function')addLog('🐴',`Trade route ${a.name}–${b.name} broken by ${campName}.`);}}
  function springAmbush(key,rt,C,a,b){const cx=C.npc.g.position.x,cz=C.npc.g.position.z,ang=C.npc.g.rotation.y;const day=lootDay(),n=3+(seededRng('ambush',key+':'+day)()<.5?1:0);const enemies=[]; /* S479 — the band's size and its foes keyed by the route and the day */
    for(let k=0;k<n;k++){const t=(k/n)*Math.PI*2+ang;const ex=cx+Math.sin(t)*6,ez=cz+Math.cos(t)*6;const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,k===0&&worldTierAt(cx,cz)>=2/* S1059 — at tier 2 and up, not past your level */?'Bandit Captain':'Bandit',null)),'caravan:'+key+':'+day+':'+k);e.alert=true;e.homeX=cx;e.homeZ=cz;e._caravan=key;ZONES.world.enemies.push(e);enemies.push(e);}
    rt.threat.started=true;C.attack={enemies,x:cx,z:cz,ang,fled:0};overturn(C.cart,C.cart.position.x,C.cart.position.z,ang);
    showMsg(`Bandits of ${rt.threat.camp} fall on the ${a.name}–${b.name} caravan!`,'#ff8060');}
  function tickCaravans(dt){
    const R=routes();const dayNowF=((worldState.gameTimeAbsMinutes||0)%1440)/1440,today=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
    for(const key in R){const rt=R[key];const a=siteAnywhere(rt.a),b=siteAnywhere(rt.b);if(!a||!b)continue;
      const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);const near=Math.hypot(px-(a.x+b.x)/2,pz-(a.z+b.z)/2)<Math.hypot(a.x-b.x,a.z-b.z)/2+400;
      // the overturned cart of a broken route
      let W=WRECKS.get(key);if(rt.broken&&rt.wreck&&near){if(!W){W=cartMesh();sc.add(W);WRECKS.set(key,W);}overturn(W,rt.wreck.x,rt.wreck.z,rt.wreck.ang);}else if(W){sc.remove(W);WRECKS.delete(key);}
      let C=CARAVANS.get(key);
      // the threat's hour: spring it if you are by the caravan, else the route breaks unseen
      const T=rt.threat;if(!rt.broken&&T&&!T.won&&!T.started&&T.day===today&&dayNowF>=T.f){
        if(C&&Math.hypot(px-C.npc.g.position.x,pz-C.npc.g.position.z)<CARAVAN_WATCH)springAmbush(key,rt,C,a,b);else{breakRoute(key,rt,T.camp);continue;}}
      if(!rt.broken&&T&&T.started&&!T.won){const A=C&&C.attack;
        if(!A){breakRoute(key,rt,T.camp);continue;}
        if(A.enemies.every(e=>e.dead)){T.won=true;A.enemies.forEach(e=>{e._caravan=null;});C.lagF=Math.max(0,dayNowF<.5?dayNowF-T.f:0);delete C.attack;C.cart.rotation.set(0,0,0);
          showMsg(`The bandits are dead. The ${a.name}–${b.name} caravan rights its cart and goes on.`,'#e8d8a0');if(typeof addLog==='function')addLog('🐴',`Drove the bandits of ${T.camp} off the ${a.name}–${b.name} caravan.`);addFavor(a,1);addFavor(b,1);}
        else if(Math.hypot(px-A.x,pz-A.z)>CARAVAN_LEAVE||activeZoneId!=='world'){breakRoute(key,rt,T.camp);continue;}}
      if(rt.broken||!rd||!near){if(C){removeCaravan(key);}continue;}
      if(!C){const def=caravanDef(a,b);const n=spawnNPC(def,0,true);n.sched={type:'lost'};
        const c=x=>new THREE.Color(x);const cart=new THREE.Mesh(mergeParts([{geo:new THREE.BoxGeometry(1.6,.5,1.0),color:c(0x6a4a2a),y:.6},{geo:new THREE.CylinderGeometry(.42,.42,.12,10),color:c(0x3a2a1a),x:0,y:.42,z:.6,rx:Math.PI/2},{geo:new THREE.CylinderGeometry(.42,.42,.12,10),color:c(0x3a2a1a),x:0,y:.42,z:-.6,rx:Math.PI/2},{geo:new THREE.BoxGeometry(.9,.5,.7),color:c(0x9a8a6a),y:1.1},{geo:new THREE.BoxGeometry(.08,.08,1.8),color:c(0x4a3018),y:.5,z:1.3}]),VC_MAT);sc.add(cart);
        const mule=new THREE.Mesh(mergeParts([{geo:new THREE.BoxGeometry(.5,.55,1.1),color:c(0x5a4a3a),y:.75},{geo:new THREE.BoxGeometry(.3,.35,.5),color:c(0x5a4a3a),y:1.05,z:.7},{geo:new THREE.BoxGeometry(.12,.7,.12),color:c(0x4a3a2a),x:.18,y:.35,z:.4},{geo:new THREE.BoxGeometry(.12,.7,.12),color:c(0x4a3a2a),x:-.18,y:.35,z:.4},{geo:new THREE.BoxGeometry(.12,.7,.12),color:c(0x4a3a2a),x:.18,y:.35,z:-.4},{geo:new THREE.BoxGeometry(.12,.7,.12),color:c(0x4a3a2a),x:-.18,y:.35,z:-.4},{geo:new THREE.BoxGeometry(.6,.3,.5),color:c(0x8a6a3a),y:1.1}]),VC_MAT);sc.add(mule);
        C={npc:n,cart,mule,road:rd,t:((worldState.gameTimeAbsMinutes||0)%1440)/1440,dir:1,lagF:0};CARAVANS.set(key,C);}
      // under attack: the cart lies where it went over, the mule stands, the merchant runs back along the road
      if(C.attack){const A=C.attack;if(A.fled<30){const s=Math.min(30-A.fled,4.5*dt);A.fled+=s;const x=C.npc.g.position.x-Math.sin(A.ang)*s,z=C.npc.g.position.z-Math.cos(A.ang)*s;C.npc.g.position.set(x,roadY(x,z),z);C.npc.g.rotation.y=A.ang+Math.PI;C.npc.def.x=x;C.npc.def.z=z;C.npc.home={x,z};}continue;}
      // after a fight the caravan runs late, and makes the time up a quarter faster until it is back on its hour
      if(C.lagF>0)C.lagF=Math.max(0,C.lagF-dt/1440*.25);
      // one leg per game-day: the fraction of the day is the position along the road, out and back
      const dayF=Math.max(0,((worldState.gameTimeAbsMinutes||0)%1440)/1440-(C.lagF||0));const u=dayF<.5?dayF*2:2-dayF*2;const pts=C.road.pts;const fi=u*(pts.length-1);const i0=Math.min(pts.length-2,Math.floor(fi)),f=fi-i0;const p0=pts[i0],p1=pts[i0+1];const x=p0.x+(p1.x-p0.x)*f,z=p0.z+(p1.z-p0.z)*f;const fwd=dayF<.5?1:-1;const ang=Math.atan2((p1.x-p0.x)*fwd,(p1.z-p0.z)*fwd);
      C.npc.g.position.set(x,roadY(x,z),z);C.npc.g.rotation.y=ang;C.npc.def.x=x;C.npc.def.z=z;C.npc.home={x,z};
      {const mx=x-Math.sin(ang)*1.4,mz=z-Math.cos(ang)*1.4;C.mule.position.set(mx,roadY(mx,mz),mz);};C.mule.rotation.y=ang;
      {const cx=x-Math.sin(ang)*3.0,cz=z-Math.cos(ang)*3.0;C.cart.position.set(cx,roadY(cx,cz),cz);};C.cart.rotation.y=ang;
    }
  }
  function removeCaravan(key){const C=CARAVANS.get(key);if(!C)return;sc.remove(C.cart);sc.remove(C.mule);sc.remove(C.npc.g);sc.remove(C.npc.dot);const k=npcs.indexOf(C.npc);if(k>=0)npcs.splice(k,1);CARAVANS.delete(key);}
  // ═══ THE ROAD'S PEOPLE (S2268 — Michael's B on #1587, docs/design/the-road-between-towns.md; session 1: the day's roll and the merchant)
  // Each road between two settlements sends its travellers for the day, read from its key and the day (co-op rules: seededRng, never the
  // frame): 2 + both ends' prosperity ÷ 50 departures, 2 to 6, halved on a broken trade route, each with its hour (06:00 to 18:00, a rider
  // at any hour), its end and its kind by weight (a merchant 3, or 6 when a trade route joins the ends; a pilgrim 2, the Gatelands 3, only
  // where a shrine or a lesser gate lies within 1,500 m of the road; a rider 1, +2 while either end has had a siege, a sack, a fire, plague,
  // an occupation or its abandonment in the last 3 days; an official 1), and 2 families more from an end that has had one in the last 20
  // days, on a stream of their own so the rest stand. Where a traveller is comes from the clock and the pace (a game minute each real
  // second): the same family at the same bend for a friend. Yesterday's walkers are still on a long road. Within 400 m of you, the nearest
  // four are drawn. This session draws the merchant and his mule; the other kinds are rolled and wait on their sessions.
  const ROADFOLK={merchant:{pace:1.1,w:3},pilgrim:{pace:1.3,w:2},rider:{pace:5.5,w:1},official:{pace:1.3,w:1},family:{pace:1.0,w:0}};
  const ROADFOLK_NEAR=400,ROADFOLK_DRAWN=4,ROADFOLK_MUL=1.1,ROADFOLK_PILGRIM=1500,ROADFOLK_NEWS=3*1440,ROADFOLK_FLED=20*1440;
  const ROADFOLK_DRAW={merchant:1,pilgrim:1,rider:1,family:1,official:1};
  const ROAD_EVENT_FLAGS=['besieged','sacked','burned','plague','occupied','abandoned'];
  const _roadDays=new Map(),_roadShrine=new Map(),ROADWALK=new Map();
  function roadLenOf(rd){if(rd._len!=null)return rd._len;const P=rd.pts,cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));rd._cum=cum;rd._len=cum[cum.length-1];return rd._len;}
  function roadAtDist(rd,d,rev){const L=roadLenOf(rd),cum=rd._cum,P=rd.pts;let s=Math.max(0,Math.min(L,rev?L-d:d));let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m;}
    const p0=P[lo],p1=P[Math.min(P.length-1,lo+1)],seg=Math.max(1e-6,cum[Math.min(cum.length-1,lo+1)]-cum[lo]),f=Math.min(1,(s-cum[lo])/seg);const sx=rev?-1:1;
    return {x:p0.x+(p1.x-p0.x)*f,z:p0.z+(p1.z-p0.z)*f,ang:Math.atan2((p1.x-p0.x)*sx,(p1.z-p0.z)*sx)};}
  function roadfolkRoad(rd){const d=rd.def;return d.via!=='spur'&&d.via!=='quay'&&!!siteAnywhere(d.a)&&!!siteAnywhere(d.b);}
  // a shrine, or a lesser gate (a cave door that is no lair's and no great gate), within 1,500 m of the road's line: read off the cells' own data
  // the shrines and lesser gates (a cave door that is no lair's and no great gate's) within 1,500 m of the road's line, read off the cells'
  // own data and sorted by id, so a pilgrim's goal is the same whatever has loaded: {id, name, kind:'shrine'|'gate', x, z}; the id is the map's
  function roadShrines(rd){const key=routeKey(rd.def.a,rd.def.b);if(_roadShrine.has(key))return _roadShrine.get(key);const P=rd.pts,step=Math.max(1,Math.floor(P.length/12)),cells=new Set();
    for(let i=0;i<P.length;i+=step){const [ci,cj]=cellOf(P[i].x,P[i].z);for(let a=ci-1;a<=ci+1;a++)for(let b=cj-1;b<=cj+1;b++)if(a>=0&&b>=0&&a<GRID&&b<GRID)cells.add(a+','+b);}
    const near=(x,z)=>{for(let i=0;i<P.length;i+=step)if(Math.hypot(P[i].x-x,P[i].z-z)<ROADFOLK_PILGRIM)return true;return Math.hypot(P[P.length-1].x-x,P[P.length-1].z-z)<ROADFOLK_PILGRIM;};const out=[];
    for(const k of [...cells].sort()){const m=k.split(','),c=getCell(+m[0],+m[1]);
      for(const t of c.sites)if(t.kind==='shrine'&&near(t.x,t.z))out.push({id:t.id,name:t.name,kind:'shrine',x:t.x,z:t.z});
      for(const e of c.doors){if(e.wet||e.kind!=='cave_door'||e.lairDoor||e.cell!==k||greatSchoolOf(e))continue;const p=fixedDoorSpot(e);if(p&&near(p.x,p.z))out.push({id:'door_'+e.seed,name:e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'an old gate'),kind:'gate',x:p.x,z:p.z});}}
    const dry=out.filter(G=>pilgrimApproach(P,G,[40]));
    dry.sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);_roadShrine.set(key,dry);return dry;}
  // S2297 — the leg off the road is walked dry: a pilgrim leaves the road at its point nearest the goal from which the straight line to it
  // never goes under the sea or any water (ground under −0.5 m by rawH; the 24 nearest points tried, 3 apart). The road's list of goals is
  // tested every 40 m, so a shrine or gate no point of the road reaches dry is no goal of its pilgrims; the line is tested again every 5 m once
  // per goal, when a pilgrim is first bound there, and he takes the next goal on the list if it fails. {bi, off} or null
  // S2306 — read from the line's first point: a road point on a bridge stands over the river, and a leg begun there stepped off its side
  function pilgrimDryLine(ax,az,bx,bz,steps){const L=Math.hypot(bx-ax,bz-az);
    for(const st of steps){const n=Math.max(1,Math.ceil(L/st));for(let k=0;k<n;k++){const f=k/n;if(rawH(ax+(bx-ax)*f,az+(bz-az)*f)<-.5)return false;}}return true;}
  function pilgrimApproach(P,G,steps){const C=[];for(let i=0;i<P.length;i++){const d=Math.hypot(P[i].x-G.x,P[i].z-G.z);if(d<ROADFOLK_PILGRIM)C.push([d,i]);}
    if(!C.length)C.push([Math.hypot(P[P.length-1].x-G.x,P[P.length-1].z-G.z),P.length-1]);C.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const tried=[];for(const [d,i] of C){if(tried.length>=24)break;if(tried.some(t=>Math.abs(t-i)<3))continue;tried.push(i);if(pilgrimDryLine(P[i].x,P[i].z,G.x,G.z,steps))return {bi:i,off:d};}return null;}
  function roadHasShrine(rd){return roadShrines(rd).length>0;}
  function roadEndNews(site,within){const st=worldState.towns&&worldState.towns[site.id];if(!st)return false;const now=worldState.gameTimeAbsMinutes||0;return ROAD_EVENT_FLAGS.some(f=>st.flags[f]!=null&&now-st.flags[f]<=within);}
  // the day's departures on one road: [{id, kind, from:'a'|'b', at (the absolute minute), pace}]. Kept for the day once read
  function roadTravellers(rd,day){const key=routeKey(rd.def.a,rd.def.b),ck=key+':'+day;if(_roadDays.has(ck))return _roadDays.get(ck);
    const a=siteAnywhere(rd.def.a),b=siteAnywhere(rd.def.b),out=[];if(!a||!b){_roadDays.set(ck,out);return out;}
    const r=seededRng('road',ck),rt=routes()[key];let n=Math.max(2,Math.min(6,2+Math.floor((prosperity(a)+prosperity(b))/50)));if(rt&&rt.broken)n=Math.max(1,Math.round(n/2));
    const isle=nationAt((a.x+b.x)/2,(a.z+b.z)/2),W={merchant:rt&&!rt.broken?6:3,pilgrim:roadHasShrine(rd)?(isle==='gatelands'?3:2):0,rider:1+(roadEndNews(a,ROADFOLK_NEWS)||roadEndNews(b,ROADFOLK_NEWS)?2:0),official:1};
    const tot=Object.values(W).reduce((s,v)=>s+v,0);
    for(let k=0;k<n;k++){let u=r()*tot,kind='official';for(const q in W){if(u<W[q]){kind=q;break;}u-=W[q];}const from=r()<.5?'a':'b',h=r();
      const at=day*1440+Math.floor(kind==='rider'?h*1440:360+h*720);out.push({id:`road:${key}:${day}:${k}`,kind,from,at,pace:ROADFOLK[kind].pace,road:key});}
    const fr=seededRng('roadfam',ck);for(const [end,other] of [['a',b],['b',a]]){const s=end==='a'?a:b;if(!roadEndNews(s,ROADFOLK_FLED))continue;
      for(let k=0;k<2;k++)out.push({id:`road:${key}:${day}:f${end}${k}`,kind:'family',from:end,at:day*1440+Math.floor(360+fr()*720),pace:ROADFOLK.family.pace,road:key});}
    /* S2713 — the road the day before a market (#1971 B, a-towns-day.md: "each road into a market town carries one traveller more the day
       before"): for each end whose market is tomorrow (marketOn at 7:00), one merchant more sets out from the other end bound for it, between
       6 and 18, on a stream of his own, so the day's other departures stand as they were rolled */
    if(typeof marketOn==='function'){const mr=seededRng('roadmkt',ck),next=(day+1)*1440+MARKET.from*60;
      for(const [end,s] of [['a',a],['b',b]]){if(!marketOn(s.id,next))continue;out.push({id:`road:${key}:${day}:m${end}`,kind:'merchant',from:end==='a'?'b':'a',at:day*1440+Math.floor(360+mr()*720),pace:ROADFOLK.merchant.pace,road:key,market:s.id});}}
    _roadDays.set(ck,out);if(_roadDays.size>400){const f=_roadDays.keys().next().value;_roadDays.delete(f);}return out;}
  // where a traveller is now, or null while not yet set out or arrived
  // S2270 — a pilgrim's way (the page's pilgrim row): along the road from his end to its point nearest his shrine or gate, then off the road
  // straight to it, and gone on arriving. His goal is one of the road's shrines and gates by his id; one in six bound for a gate are mourners
  // with their dead (the Clearing, canon §3.1). Kept per traveller, as the roll is
  function pilgrimPlan(T,rd){if(T._plan)return T._plan;const L=roadShrines(rd);if(!L.length)return (T._plan={none:true});const r=seededRng('pilgrim',T.id),g0=Math.floor(r()*L.length)%L.length;
    roadLenOf(rd);const P=rd.pts;let G=null,A=null;for(let k=0;k<L.length&&!A;k++){G=L[(g0+k)%L.length];if(G._fine===undefined)G._fine=pilgrimApproach(P,G,[40,5]);A=G._fine;}
    if(!A)return (T._plan={none:true});const bi=A.bi,bd=A.off;
    const along=T.from==='b'?rd._len-rd._cum[bi]:rd._cum[bi];return (T._plan={goal:G,mourners:G.kind==='gate'&&r()<1/6,along,off:bd,bx:P[bi].x,bz:P[bi].z});}
  function pilgrimAt(T,rd,d){const Q=pilgrimPlan(T,rd);if(Q.none)return null;if(d<0||d>Q.along+Q.off)return null;if(d<=Q.along){const p=roadAtDist(rd,d,T.from==='b');p.d=d;return p;}
    const f=(d-Q.along)/Math.max(1e-6,Q.off),x=Q.bx+(Q.goal.x-Q.bx)*f,z=Q.bz+(Q.goal.z-Q.bz)*f;return {x,z,ang:Math.atan2(Q.goal.x-Q.bx,Q.goal.z-Q.bz),d,off:true};}
  // S2298 — a bridge down on his way (the page's bridge row: the coach stops at the bank): a walker or a rider comes to the bank, the bridge's
  // half-length and 4 m short of its middle as the coach's, turns there and goes back along the road to the end he came from at his own pace,
  // gone on arriving. Only a bridge already down when he reaches its bank turns him, so one who crossed before it fell walks on. The bank's
  // distance along his way, or null
  function roadTurnBank(T,rd,lag){const P=rd.pts,n=P.length;if(n<2)return null;const L=roadLenOf(rd),rev=T.from==='b';let best=null;
    for(const o of roadBridgesDown(rd)){const b=siteAnywhere(o.id)||SITE[o.id],D=b&&bridgeDown(b);if(!D)continue;const i=Math.round(o.u*(n-1)),at=rev?L-rd._cum[i]:rd._cum[i];
      const bank=Math.max(0,at-(b.bridge.len/2+4));if(at<0||T.at+lag+bank/T.pace<D.at)continue;if(best==null||bank<best)best=bank;}
    return best;}
  function travellerAt(T,rd,now){const R=rfRec(T.id);if(R&&R.lost)return null;const d=T.pace*(now-T.at-(R&&R.lag||0));
    if(d>0){const B=roadTurnBank(T,rd,R&&R.lag||0);if(B!=null&&d>B&&(T.kind!=='pilgrim'||B<pilgrimPlan(T,rd).along)){if(d>=2*B)return null;const p=roadAtDist(rd,2*B-d,T.from==='b');p.ang+=Math.PI;p.d=d;p.back=true;return p;}}
    if(T.kind==='pilgrim')return pilgrimAt(T,rd,d);if(d<0||d>roadLenOf(rd))return null;const p=roadAtDist(rd,d,T.from==='b');p.d=d;return p;}
  function roadfolkHome(T,rd){return siteAnywhere(T.from==='a'?rd.def.a:rd.def.b);}
  function roadfolkDest(T,rd){return siteAnywhere(T.from==='a'?rd.def.b:rd.def.a);}
  // every traveller on the loaded roads now (today's and yesterday's departures), with where they are
  function roadfolkNow(){const now=worldState.gameTimeAbsMinutes||0,day=Math.floor(now/1440),out=[];
    for(const rd of ROADS){if(!roadfolkRoad(rd))continue;for(const dd of [day-1,day])for(const T of roadTravellers(rd,dd)){const p=travellerAt(T,rd,now);if(p)out.push({T,rd,p});}}
    return out;}
  // the merchant's pack: 6 to 10 rows of a goods shop's stock, his own by his id, at his home town's prices ×1.1
  function merchantPack(T){const r=seededRng('roadpack',T.id),src=(typeof SHOP_STOCK!=='undefined'&&SHOP_STOCK.misc)||[];const idx=src.map((_,i)=>i);
    for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
    const n=Math.min(src.length,6+Math.floor(r()*5));const R=rfRec(T.id),took=R&&R.took; /* S2301 — less the row taken from his mule */
    return idx.slice(0,n).sort((x,y)=>x-y).map(i=>Object.assign({},src[i])).filter((it,k,A)=>!took||it.name!==took||A.findIndex(o=>o.name===took)!==k);}
  function merchantHouse(T,rd,name){const home=roadfolkHome(T,rd),R=rfRec(T.id);return {id:T.id,name,keeper:name,type:'misc',siteId:home?home.id:null,roadMul:R&&R.saved&&R.day===dayNow()?ROADFOLK_SAVED:ROADFOLK_MUL,pack:merchantPack(T),roadfolk:true};}
  function merchantDef(T,rd,p){const home=roadfolkHome(T,rd),dest=roadfolkDest(T,rd),r=seededRng('roadfolk',T.id);const [i,j]=cellOf(home.x,home.z);const nat=nationOf(i,j);
    const nm=pick(r,(NAMES[PEOPLES[nat.people].names]||NAMES.irish).m);
    let def=null;def=makeDef(home,home.reg||'irish',r,'Merchant',nm,{people:nat.people,x:p.x,z:p.z,bCol:0x5a4630,sCol:0xd4a878,topics:[{label:'Let me see your pack.',trade:true,fn:()=>{currentHouse=merchantHouse(T,rd,def.name);}}]});
    def._siteId=home.id;def.roadfolk=T.id;
    def.bound=dest?dest.name:null;return def;}
  // S2269 — the merchant's ambush (the page's merchant row): near a live bandit camp (one within 500 m of the road's midpoint, read off the
  // cells, not cleared) the road's ambush odds (the encounter table's: 0.12 where the Crown patrols, 0.26 in Aurenne, 0.34 in the Mark) fall
  // on him, by his own id: at a point 35 to 65% of his way, 3 or 4 of the camp's bandits (a captain at tier 2 and up) fall on him, but only
  // while you are within 150 m of him (CARAVAN_WATCH) as he reaches it; out of sight he passes. He runs back 30 m and his mule stands. Kill
  // them all and he goes on, late by the fight, sells at ×0.8 that day and his town gives +1 favour; go 250 m off (CARAVAN_LEAVE) or out
  // of the world with them alive and his pack is taken, and he is off the road for the day. Kept in worldState.roadfolk by his id (the
  // world's: the outcome, the day, the minutes he lost), so a load neither springs it twice nor forgets it.
  const ROADFOLK_SAVED=.8;
  function rfRec(id){const S=worldState.roadfolk;return S?S[id]||null:null;}
  function rfSet(id,o){const S=worldState.roadfolk||(worldState.roadfolk={});S[id]=Object.assign(S[id]||{},o);return S[id];}
  function rfPrune(){const S=worldState.roadfolk;if(!S)return;const d=dayNow();for(const id in S)if(d-(S[id].day||0)>3)delete S[id];}
  function roadCamp(rd){const a=siteAnywhere(rd.def.a),b=siteAnywhere(rd.def.b);if(!a||!b)return null;const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,[ci,cj]=cellOf(mx,mz);let best=null,bd=500;
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;for(const t of getCell(i,j).sites){if(t.kind!=='bcamp'||(worldState.lairs&&worldState.lairs[t.id]))continue;const d=Math.hypot(t.x-mx,t.z-mz);if(d<bd||(d===bd&&best&&t.id<best.id)){bd=d;best=t;}}}
    return best;}
  function roadAmbushOdds(rd){const a=siteAnywhere(rd.def.a),b=siteAnywhere(rd.def.b),[ci,cj]=cellOf((a.x+b.x)/2,(a.z+b.z)/2),nk=nationKeyOf(ci,cj);return nk==='gatelands'?.12:nk==='mark'?.34:.26;}
  function merchantAmbush(T,rd){if(T.kind!=='merchant')return null;const camp=roadCamp(rd);if(!camp)return null;const r=seededRng('roadambush',T.id);if(r()>=roadAmbushOdds(rd))return null;
    return {f:.35+.3*r(),n:3+(r()<.5?1:0),camp:camp.name};}
  function springRoadAmbush(D,A,p){const T=D.T,now=worldState.gameTimeAbsMinutes||0,ang=p.ang,enemies=[];
    for(let k=0;k<A.n;k++){const t=(k/A.n)*Math.PI*2+ang;const ex=p.x+Math.sin(t)*6,ez=p.z+Math.cos(t)*6;const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,k===0&&worldTierAt(p.x,p.z)>=2?'Bandit Captain':'Bandit',null)),'roadfolk:'+T.id+':'+k);
      e.alert=true;e.homeX=p.x;e.homeZ=p.z;e._roadfolk=T.id;ZONES.world.enemies.push(e);enemies.push(e);}
    D.attack={enemies,x:p.x,z:p.z,ang,fled:0,at:now,camp:A.camp};rfSet(T.id,{sprung:true,day:dayNow()});
    showMsg(`Bandits of ${A.camp} fall on ${D.npc.def.name}'s pack train!`,'#ff8060');}
  function roadAmbushTick(D,p,dt){const T=D.T,R=rfRec(T.id),home=roadfolkHome(T,D.rd);
    if(!D.attack){if(R&&R.sprung)return false;const A=merchantAmbush(T,D.rd);if(!A)return false;const L=roadLenOf(D.rd),at=A.f*L;
      if(p.d>=at&&p.d<at+30&&Math.hypot(px-p.x,pz-p.z)<CARAVAN_WATCH){springRoadAmbush(D,A,p);}else return false;}
    const K=D.attack;
    if(K.enemies.every(e=>e.dead)){K.enemies.forEach(e=>{e._roadfolk=null;});const now=worldState.gameTimeAbsMinutes||0;
      rfSet(T.id,{saved:true,day:dayNow(),lag:((R&&R.lag)||0)+(now-K.at)+K.fled/T.pace});delete D.attack;if(home)addFavor(home,1);
      showMsg(`The bandits are dead. ${D.npc.def.name} gathers his mule and goes on, and his prices are kinder for it today.`,'#e8d8a0');
      if(typeof addLog==='function')addLog('🐴',`Drove the bandits of ${K.camp} off ${D.npc.def.name}, a merchant of ${home?home.name:'the road'}.`);return false;}
    if(Math.hypot(px-K.x,pz-K.z)>CARAVAN_LEAVE){K.enemies.forEach(e=>{e._roadfolk=null;});rfSet(T.id,{lost:true,day:dayNow()});
      showMsg(`The bandits of ${K.camp} took ${D.npc.def.name}'s pack.`,'#ff8060');if(typeof addLog==='function')addLog('🐴',`The bandits of ${K.camp} robbed ${D.npc.def.name}, a merchant of ${home?home.name:'the road'}.`);
      dropTraveller(T.id);return true;}
    if(K.fled<30){const s=Math.min(30-K.fled,4.5*dt);K.fled+=s;}
    const x=K.x-Math.sin(K.ang)*K.fled,z=K.z-Math.cos(K.ang)*K.fled,y=roadY(x,z);D.npc.g.position.set(x,y,z);D.npc.g.rotation.y=K.ang+Math.PI;D.npc.def.x=x;D.npc.def.z=z;D.npc.home={x,z};D.npc.dot.position.set(x,y+1.5,z);
    return true;}
  // a pilgrim tells you where he is bound, and it is pencilled on your map (sightPlace, the spyglass's own: worldState.sighted, the character's);
  // the mourners are not spoken to at all: two walk together with their dead and nobody is in the world's talk list
  function pilgrimDef(T,rd,p,k){const home=roadfolkHome(T,rd),Q=pilgrimPlan(T,rd),r=seededRng('roadfolk',T.id+(k?':'+k:''));const [i,j]=cellOf(home.x,home.z);const nat=nationOf(i,j);const bank=NAMES[PEOPLES[nat.people].names]||NAMES.irish;
    const nm=pick(r,r()<.5?bank.m:bank.f);const G=Q.goal;
    const topics=Q.mourners?[]:[{label:'Where are you bound?',fn:()=>{sightPlace(G.id,G.name,`Pencilled ${G.name} on the map, where a pilgrim was bound.`);return `To ${G.kind==='shrine'?'the ':''}${G.name}. It lies ${compassWord(G.x-px,G.z-pz)} of here.`;}}];
    const def=makeDef(home,home.reg||'irish',r,'Villager',nm,{people:nat.people,x:p.x,z:p.z,bCol:Q.mourners?0x2a2622:0x8a7a5e,topics});def._siteId=home.id;def.roadfolk=T.id;if(Q.mourners){def.bearer=k?-1:1;def._twin='bier';} /* S2273 — the bier's bearers (32-people.js), not the town's own of that name */
    return def;}
  // S2275 — the rider (the page's rider row): the Crown's post on the Gatelands, a reeve's rider on the Mark, the Compact's courier in Aurenne,
  // at 5.5 m a game minute. Come within 6 m of him, or stand in the road as he comes, and he reins in (RIDER_HAIL): he waits while you are
  // within 10 m, an hour of the clock at most (RIDER_WAIT), and only the once. The minutes he stands are his lag in worldState.roadfolk, as the
  // merchant's fight is, so the clock still says where he is. Asked, he gives the newest event within two cells of him in the last 20 days
  // (a siege, a sack, a fire, plague, an occupation, a town freed, a trade route broken; a bridge down when bridges fall) to the journal and
  // as a note pinned on the map at the town (pinMapNote, the character's mapNotes), once a line.
  const RIDER_HAIL=6,RIDER_LET=10,RIDER_WAIT=60,RIDER_NEWS=20*1440,RIDER_SEAT=.72;
  const RIDER_POST={gatelands:"the Crown\u2019s post",mark:"a reeve\u2019s rider",aurenne:"the Compact\u2019s courier"};
  function riderNews(x,z){const now=worldState.gameTimeAbsMinutes||0,[ci,cj]=cellOf(x,z),T=worldState.towns||{},near={},ev=[];
    for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;for(const t of getCell(i,j).sites){if(!(t.kind in BASE_P))continue;near[t.id]=t;const st=T[t.id];if(!st)continue;const F=st.flags||{};
      if(F.besieged!=null)ev.push({t:F.besieged,site:t,line:`${t.name} is under siege. ${polityName(st.siegeBy,true)} has a camp on the road and the gate is shut.`});
      if(F.occupied!=null)ev.push({t:F.occupied,site:t,line:`${t.name} has fallen. ${polityName(st.occupier,true)} holds the plaza.`});
      if(F.sacked!=null)ev.push({t:F.sacked,site:t,line:`${t.name} was sacked.`});
      if(F.burned!=null)ev.push({t:F.burned,site:t,line:`${t.name} has burned.`});
      if(F.plague!=null)ev.push({t:F.plague,site:t,line:`There is sickness at ${t.name}.`});
      if(st.freed&&st.freed.day!=null)ev.push({t:st.freed.day*1440,site:t,line:`${t.name} is free again.`});}
      for(const t of getCell(i,j).sites){if(t.kind!=='bridge')continue;const D=bridgeDown(t);if(D&&D.mending==null)ev.push({t:D.at,site:t,line:`${t.name} is down. The middle span is in the river.`});}} /* S2283 — a bridge down */
    const R=worldState.routes||{};for(const k of Object.keys(R).sort()){const rt=R[k];if(!rt||!rt.broken||rt.brokenAt==null)continue;const a=near[rt.a]||null,b=near[rt.b]||null;if(!a&&!b)continue;
      const A=a||siteAnywhere(rt.a),B=b||siteAnywhere(rt.b);if(!A||!B)continue;ev.push({t:rt.brokenAt,site:a||b,line:`The ${A.name}\u2013${B.name} caravan was taken${rt.by?' by the bandits of '+rt.by:''}.`});}
    const live=ev.filter(e=>now-e.t<=RIDER_NEWS).sort((p,q)=>q.t-p.t||(p.site.id<q.site.id?-1:1));return live[0]||null;}
  function riderAgo(t){const d=Math.floor((worldState.gameTimeAbsMinutes||0)/1440)-Math.floor(t/1440);return d<=0?'today':d===1?'yesterday':`${d} days ago`;}
  /* S2286 — quest review Finding 50: the rider's empty answer by people */
  const RIDER_QUIET={gatelander:'Nothing on this road worth the telling. Good day to you.',markman:'Nothing worth telling. Go on.',aurennais:'Nothing on this road worth the entering, Master. Good day.'};
  function riderTell(T,x,z,post,pp){const E=riderNews(x,z);if(!E)return RIDER_QUIET[pp]||RIDER_QUIET.gatelander;
    const text=`${E.line} Word of ${post}, ${riderAgo(E.t)}.`;
    if(!(worldState.mapNotes||[]).some(n=>n&&n.text===text)){if(typeof pinMapNote==='function')pinMapNote(E.site.x,E.site.z,text);if(typeof addLog==='function')addLog('📜',`A rider on the road: ${E.line}`);showMsg('A note pinned on your map.','#c8c0a8');}
    return `${E.line} That was ${riderAgo(E.t)}.`;}
  function riderDef(T,rd,p){const home=roadfolkHome(T,rd),r=seededRng('roadfolk',T.id),[i,j]=cellOf(home.x,home.z),nat=nationOf(i,j),nk=nationKeyOf(i,j);
    const nm=pick(r,(NAMES[PEOPLES[nat.people].names]||NAMES.irish).m),post=RIDER_POST[nk]||RIDER_POST.gatelands;let def=null;
    def=makeDef(home,home.reg||'irish',r,'Villager',nm,{people:nat.people,x:p.x,z:p.z,bCol:0x3a4458,sCol:0x2a2420,topics:[{label:'What news?',fn:()=>riderTell(T,def.x,def.z,post,def.people)}]});
    def._siteId=home.id;def.roadfolk=T.id;def.post=post;def.rider=true;return def;}
  function riderBeast(T,isle){const rg=buildWolf(isle!=='mark'&&(pHash(T.id)&1)?'Grey Horse':'Horse',1.6);rg.hcKey='rider:'+T.id;if(ANIMAL_ISLES.includes(isle))rg.hcIsland=isle;return rg;}
  // the halt: true while he stands (his place is then the clock's, the lag growing with the minutes he waits) (roadRiderTick: S2436, it was riderTick, which replaced magic B's riderTick of 64-spells.js)
  function roadRiderTick(D,p){const T=D.T;if(T.kind!=='rider')return false;const now=worldState.gameTimeAbsMinutes||0,R=rfRec(T.id);
    if(!D.halt){if(R&&R.hailed)return false;if(Math.hypot(px-p.x,pz-p.z)>=RIDER_HAIL)return false;
      D.halt={at:now,lag0:(R&&R.lag)||0};rfSet(T.id,{hailed:true,day:dayNow()});showMsg(`${D.npc.def.name}, ${D.npc.def.post}, reins in.`,'#e8d8a0');}
    const H=D.halt;if(now-H.at>=RIDER_WAIT||Math.hypot(px-D.npc.def.x,pz-D.npc.def.z)>RIDER_LET){rfSet(T.id,{lag:H.lag0+Math.min(RIDER_WAIT,now-H.at)});delete D.halt;return false;}
    rfSet(T.id,{lag:H.lag0+(now-H.at)});return true;}
  // S2276 — a family on the road (the page's family row): two more a day from an end besieged, sacked, burned, plagued, occupied or abandoned in
  // the last 20 days, walking at 1.0 m a game minute to the other end; two people side by side, the man pushing the handcart (32-people.js, S2282). Give
  // them 15 gold and their town owes you +1 favour, paid once it is whole again (none of those six flags), at most +2 a town however often you
  // give. The gift is kept on the family's record (worldState.roadfolk, the world's: one gift a family), the favour owed in worldState.roadAlms
  // (the character's, beside favor: {siteId: {n: favour counted, owed}}); the owed favour is paid on the day's first tick that finds the town whole.
  const FAMILY_ALMS=15,FAMILY_CAP=2;
  function townWhole(site){const st=worldState.towns&&worldState.towns[site.id||site];return !st||!ROAD_EVENT_FLAGS.some(f=>st.flags[f]!=null);}
  function familyGive(T,rd){const home=roadfolkHome(T,rd),R=rfRec(T.id);
    /* S2286 — quest review Finding 48: the family answers by its people */
    const [fi,fj]=cellOf(home.x,home.z),fp=nationOf(fi,fj).people;
    const FL={gatelander:{again:'You gave once, and the Weaver saw it the first time. Keep the rest for your own road.',none:'An empty hand can’t fill another. Keep your road, and we’ll keep ours.',thanks:`Weaver keep you. When ${home.name} stands again, it will know whose bread it ate on the road.`},
      markman:{again:'You gave already. That’s enough. Iron and blood, friend.',none:'You’ve nothing to spare. Nor have we. Go on.',thanks:`Aye. When ${home.name} stands again, they’ll know your name there.`},
      aurennais:{again:'You have given already, Master, and it is entered.',none:'You have not the sum to spare, Master. Nor have we.',thanks:`We are in your debt, Master. When ${home.name} stands again, the debt will be honoured.`}};
    const fl=FL[fp]||FL.gatelander;
    if(R&&R.alms)return fl.again;
    if(gold<FAMILY_ALMS)return fl.none;gold-=FAMILY_ALMS;if(typeof updateHUD==='function')updateHUD();rfSet(T.id,{alms:true,day:dayNow()});
    const A=worldState.roadAlms||(worldState.roadAlms={}),E=A[home.id]||(A[home.id]={n:0,owed:0});if(E.n<FAMILY_CAP){E.n++;E.owed++;}
    if(typeof addLog==='function')addLog('🪙',`Gave ${FAMILY_ALMS} gold to a family on the road from ${home.name}.`);
    if(E.owed&&townWhole(home))familyPay();
    return fl.thanks;}
  function familyPay(){const A=worldState.roadAlms;if(!A)return;for(const id of Object.keys(A).sort()){const E=A[id];if(!E.owed)continue;const t=siteAnywhere(id);if(!t||!townWhole(t))continue;
    addFavor(t,E.owed);if(typeof addLog==='function')addLog('🪙',`${t.name} stands again, and remembers what you gave its people on the road.`);E.owed=0;}}
  let _almsDay=-1;
  function familyDef(T,rd,p,k){const home=roadfolkHome(T,rd),r=seededRng('roadfolk',T.id+(k?':'+k:'')),[i,j]=cellOf(home.x,home.z),nat=nationOf(i,j),bank=NAMES[PEOPLES[nat.people].names]||NAMES.irish;
    const nm=pick(r,k?bank.f:bank.m);const topics=k?[]:[{label:`Here. Take this. (${FAMILY_ALMS} gold)`,avail:()=>!(rfRec(T.id)||{}).alms,fn:()=>familyGive(T,rd)}];
    const def=makeDef(home,home.reg||'irish',r,'Villager',nm,{people:nat.people,x:p.x,z:p.z,bCol:0x5e5446,topics});def._siteId=home.id;def.roadfolk=T.id;def._twin='cart';if(!k)def.carter=true;return def;} /* S2282 — the man pushes the handcart (32-people.js); not the town's own of that name */
  // S2277 — the official (the page's official row): the Crown's road-warden on the Gatelands, a reeve's man on the Mark, the Compact's clerk in
  // Aurenne, walking at 1.3 m a game minute with a guard beside him. Where a live bandit camp breaks his road (the merchant's test: one within
  // 500 m of the road's midpoint, not cleared) he writes you a writ on it, a quest of its own (kind 'writ', id writ:<camp>, in the journal and
  // on the map at the camp), and it pays 40 + 10 a tier of the camp's ground the moment the camp is cleared (markLairDead). One writ a camp.
  // His guard is the road's law (S2302, roadGuardSees below): he draws on a blow or a theft he sees.
  const OFFICIAL_POST={gatelands:"the Crown\u2019s road-warden",mark:"a reeve\u2019s man",aurenne:"the Compact\u2019s clerk"};
  function writPay(camp){return 40+10*Math.max(0,worldTierAt(camp.x,camp.z)|0);}
  /* S2286 — quest review Finding 50: the official's four lines by people (the Gatelands' as before) */
  const OFFICIAL_LINES={
    gatelander:{quiet:()=>'The road is quiet, and long may it stay so. Good day to you.',paid:()=>'The writ on that camp is paid. The road is the better for it.',have:c=>`You have my writ on ${c}. Clear it and it pays.`,
      set:(c,d,n)=>`The bandits of ${c} have this road, ${d} of here. Clear the camp and the writ pays ${n} gold. I have set it down.`},
    markman:{quiet:()=>'Quiet road. Keep it so.',paid:()=>'That writ’s paid. Good work.',have:c=>`You’ve my writ on ${c}. Clear it, get paid.`,
      set:(c,d,n)=>`Bandits out of ${c} have this road, ${d} of here. Clear the camp, the writ pays ${n} gold. It’s marked.`},
    aurennais:{quiet:()=>'The road is quiet, Master, and the Compact would keep it so. Good day.',paid:()=>'That writ is settled, Master, and the account closed.',have:c=>`The writ on ${c} stands in your name, Master. Clear the camp and it is honoured.`,
      set:(c,d,n)=>`The bandits of ${c} hold this road, ${d} of here, Master. Clear the camp and the writ pays ${n} gold. It is entered in your name.`}};
  function officialTell(T,rd,def){const OL=OFFICIAL_LINES[def&&def.people]||OFFICIAL_LINES.gatelander,camp=roadCamp(rd);if(!camp)return OL.quiet();
    const id='writ:'+camp.id,have=qFind(id);if(have)return have.turnedIn?OL.paid():OL.have(camp.name);
    const n=writPay(camp);qAdd({id,kind:'writ',giver:def.name,giverSite:null,title:`A writ on ${camp.name}`,desc:`${def.name}, ${def.post}: the bandits of ${camp.name} have the road. Clear the camp and the writ pays ${n} gold.`,objective:`Clear ${camp.name}`,reward:n,data:{campId:camp.id,camp:camp.name,x:camp.x,z:camp.z}});
    return OL.set(camp.name,compassWord(camp.x-def.x,camp.z-def.z),n);}
  function roadWritPay(siteId){const q=qFind('writ:'+siteId);if(!q||q.turnedIn)return;qComplete(q);const paid=qTurnIn(q);showMsg(`The writ on ${q.data.camp} is paid: ${paid} gold.`,'#e8d8a0');}
  function officialDef(T,rd,p,k){const home=roadfolkHome(T,rd),r=seededRng('roadfolk',T.id+(k?':'+k:'')),[i,j]=cellOf(home.x,home.z),nat=nationOf(i,j),nk=nationKeyOf(i,j),bank=NAMES[PEOPLES[nat.people].names]||NAMES.irish;
    const nm=pick(r,bank.m);let def=null;const topics=k?[]:[{label:'Any trouble on the road?',fn:()=>officialTell(T,rd,def)}];
    def=makeDef(home,home.reg||'irish',r,k?'Guard':'Villager',nm,{people:nat.people,x:p.x,z:p.z,bCol:k?0x4a4a50:0x2e3440,topics});def._siteId=home.id;def.roadfolk=T.id;def.post=OFFICIAL_POST[nk]||OFFICIAL_POST.gatelands;return def;}
  function buildTraveller(T,rd,p){
    if(T.kind==='official'){const n=spawnNPC(officialDef(T,rd,p,0),p.ang,true);n.sched={type:'lost'};const n2=spawnNPC(officialDef(T,rd,p,1),p.ang,true);n2.sched={type:'lost'};const k2=npcs.indexOf(n2);if(k2>=0)npcs.splice(k2,1);
      return {T,rd,npc:n,follow:[{npc:n2,side:1.0,back:0}]};}
    if(T.kind==='family'){const n=spawnNPC(familyDef(T,rd,p,0),p.ang,true);n.sched={type:'lost'};const n2=spawnNPC(familyDef(T,rd,p,1),p.ang,true);n2.sched={type:'lost'};const k2=npcs.indexOf(n2);if(k2>=0)npcs.splice(k2,1);
      const D={T,rd,npc:n,follow:[{npc:n2,side:1.0,back:0}]};if(typeof cartAttach==='function'){const cg=cartAttach(D);if(cg)sc.add(cg);}return D;} /* S2282 — the family's handcart */
    if(T.kind==='rider'){const n=spawnNPC(riderDef(T,rd,p),p.ang,true);n.sched={type:'lost'};const g=new THREE.Group();let rg=null;try{rg=riderBeast(T,nationAt(p.x,p.z));if(rg)g.add(rg.root);}catch(e){}sc.add(g);
      const rig=n.g.userData.rig;if(rig)rideMount(rig,rg);return {T,rd,npc:n,beast:g,follow:[],mount:true};}
    if(T.kind==='pilgrim'){const Q=pilgrimPlan(T,rd);const n=spawnNPC(pilgrimDef(T,rd,p,0),p.ang,true);n.sched={type:'lost'};const D={T,rd,npc:n,follow:[]};
      if(Q.mourners){const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);D.mute=true;const n2=spawnNPC(pilgrimDef(T,rd,p,1),p.ang,true);n2.sched={type:'lost'};const k2=npcs.indexOf(n2);if(k2>=0)npcs.splice(k2,1);D.follow.push({npc:n2,side:1.0,back:0});if(typeof bierAttach==='function'){const bg=bierAttach(D);if(bg)sc.add(bg);}}
      return D;}
    const n=spawnNPC(merchantDef(T,rd,p),p.ang,true);n.sched={type:'lost'};const g=new THREE.Group();try{const rg=buildAnimal('Pack Mule',T.id,nationAt(p.x,p.z));if(rg)g.add(rg.root);}catch(e){}sc.add(g);
    return {T,rd,npc:n,beast:g,follow:[]};}
  // S2287 — striking one of the road's people (the page's merchant row: "today's assault … before the nearer town's court"): the one within
  // 2.2 m in front of you, as strikeNpc picks a townsperson, is booked as an assault at whichever of the road's two ends is nearer to you
  // (bookAssault, 86-world-crime.js). The victim always sees it; a traveller keeps to the road, so nobody runs.
  function strikeRoadfolk(fx,fz){let best=null,bd=2.2,bD=null;
    for(const D of ROADWALK.values())for(const N of [D.npc,...(D.follow||[]).map(f=>f.npc)]){if(!N||!N.g||!N.g.visible)continue;const ex=N.g.position.x-px,ez=N.g.position.z-pz,d=Math.hypot(ex,ez);if(d>=bd)continue;if((ex*fx+ez*fz)/(d||1)<=.45)continue;best=N;bd=d;bD=D;}
    if(!best)return false;const a=siteAnywhere(bD.rd.def.a),b=siteAnywhere(bD.rd.def.b);const site=!a?b:!b?a:Math.hypot(a.x-px,a.z-pz)<=Math.hypot(b.x-px,b.z-pz)?a:b;if(!site)return false;
    const name=(best.def&&best.def.name)||'someone';bookAssault(site,bD.T.id);
    showMsg(`You struck ${name}. ${site.name} will hear of it.`,'#ff6060');if(typeof addLog==='function')addLog('👁',`Struck ${name} on the road near ${site.name}.`);roadGuardSees(site,best); /* S2302 */return true;}
  // S2301 — robbing the road's people (Michael's A on #1638: "take from the mule's pack, as from a strongbox"). The merchant's mule
  // (his pack) and the family's handcart are containers: aimed at within ROADPACK_REACH, E takes one row, once a traveller. The pack's
  // row is the seeded one of his pack (`roadrob`, by his id), and it is gone from his shop after; the handcart holds 2 to 4 rows of a goods
  // shop's stock (`roadcart`, by the family's id), what a family saved from home. Seen by anyone on the road or in a town in the witness
  // rule's reach (witR, the street's cone, and its two metres of hearing), it is the theft of the crime system at the nearer end of his
  // road (bookCrime: −2 favour, a fine of 50 and the goods' worth), and the merchant will not trade with you for 5 days; unseen, it is
  // only the record. Kept in worldState.roadfolk[id].took (the world's), so a load neither gives the row twice nor puts it back.
  const ROADPACK_REACH=2.2,ROADPACK_AIM=Math.cos(Math.PI/5);
  function familyCart(T){const r=seededRng('roadcart',T.id),src=(typeof SHOP_STOCK!=='undefined'&&SHOP_STOCK.misc)||[];if(!src.length)return [];const n=2+Math.floor(r()*3),out=[],seen=new Set();
    for(let k=0;k<n*4&&out.length<n;k++){const i=Math.floor(r()*src.length);if(seen.has(i))continue;seen.add(i);out.push(Object.assign({},src[i]));}return out;}
  function roadPackRows(T){const R=rfRec(T.id);if(R&&R.took)return [];return T.kind==='merchant'?merchantPack(T):T.kind==='family'?familyCart(T):[];}
  function roadPackAt(D){if(D.T.kind==='merchant'&&D.beast&&!D.attack)return {x:D.beast.position.x,z:D.beast.position.z,what:'pack',whose:D.npc.def.name};
    if(D.T.kind==='family'&&D.cart&&D.cart.visible!==false){const g=D.npc.g,a=g.rotation.y;return {x:g.position.x+Math.sin(a)*1.3,z:g.position.z+Math.cos(a)*1.3,what:'handcart',whose:D.npc.def.name};}return null;}
  function roadPackNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null,bd=ROADPACK_REACH;
    for(const D of ROADWALK.values()){if(!D.npc||!D.npc.g.visible)continue;const P=roadPackAt(D);if(!P)continue;const dx=P.x-px,dz=P.z-pz,d=Math.hypot(dx,dz);if(d>=bd)continue;
      if(d>.4&&(dx*fx+dz*fz)/d<ROADPACK_AIM)continue;best={D,P};bd=d;}
    if(!best)return null;let tn=null;try{tn=talkTargetNow();}catch(e){}if(tn&&Math.hypot(tn.g.position.x-px,tn.g.position.z-pz)<bd)return null; /* the person you face is nearer: E talks */
    return best;}
  function roadPackPrompt(){const N=roadPackNear();if(!N)return null;const R=rfRec(N.D.T.id);
    return R&&R.took?`${N.P.whose}'s ${N.P.what} — nothing more you can get at`:`${N.P.whose}'s ${N.P.what} — Press 'E' to take from it`;}
  // whoever sees you at it: the road's people (every walker, the guard and the mourners too) and then the townsfolk, by the street's rule
  function roadWitness(){const {R}=witR(false);let best=null,bd=R;
    for(const D of ROADWALK.values())for(const N of [D.npc,...(D.follow||[]).map(f=>f.npc)]){if(!N||!N.g||!N.g.visible)continue;const d=Math.hypot(px-N.g.position.x,pz-N.g.position.z);if(d>=bd)continue;
      if(d>=WIT_HEAR&&!intFaces(N.g))continue;if(!clearLine(px,pz,N.g.position.x,N.g.position.z))continue;best={name:(N.def&&N.def.name)||'someone',npc:N,D};bd=d;}
    return best||witnessOf(null,false);}
  function roadPackTake(){const N=roadPackNear();if(!N)return false;const {D,P}=N,T=D.T;if((rfRec(T.id)||{}).took){showMsg(`There is nothing more you can get at in ${P.whose}'s ${P.what}.`,'#c8b880');return true;}
    const rows=roadPackRows(T);if(!rows.length)return false;const r=seededRng('roadrob',T.id),row=rows[Math.floor(r()*rows.length)];
    const a=siteAnywhere(D.rd.def.a),b=siteAnywhere(D.rd.def.b);const site=!a?b:!b?a:Math.hypot(a.x-px,a.z-pz)<=Math.hypot(b.x-px,b.z-pz)?a:b;
    const it=Object.assign({},row,{qty:1,stolen:true,stolenAt:site?site.id:null});const worth=it.buyPrice||0;
    rfSet(T.id,{took:row.name,day:dayNow()});if(typeof bagAdd==='function')bagAdd(it);
    (worldState.crimes||(worldState.crimes=[])).push({kind:'theft',site:site?site.id:null,house:null,road:T.id,day:dayNow(),min:absMin()});
    const w=roadWitness();
    if(w){if(site)bookCrime(site,'theft',worth);if(T.kind==='merchant')(worldState.refuse||(worldState.refuse={}))[T.id]=dayNow()+5;
      showMsg(`${w.name} saw you take what was not yours.`,'#e88a8a');if(typeof addLog==='function')addLog('👁',`${w.name} saw you take from ${P.whose}'s ${P.what} on the road${site?'; '+site.name+' will not forget it':''}.`);roadGuardSees(site); /* S2302 — the official's guard, if he saw it */}
    else{showMsg(`${it.name}, from ${P.whose}'s ${P.what}.`,'#e8d8a0');if(typeof addLog==='function')addLog('💰',`Took ${it.name.toLowerCase()} from ${P.whose}'s ${P.what} on the road${site?' near '+site.name:''}.`);}
    if(typeof renderInv==='function')renderInv();return true;}
  // S2302 — the official's guard (Michael's A on #1638, its second half: "the official's guard draws on any crime he sees, fights to the
  // yield and halts you for the fine"). A blow or a theft on the road that he sees (the witness rule: witR's reach, his cone, 2 m of hearing,
  // a clear line), or a blow on him, and he draws as a town's guard does (guardDraw: tier 3's numbers, keyed by the nearer town). He fights
  // for the nearer end's fine: under 30% of your health the town's yield is offered (offerYield: pay double, or that court's stocks, prison or
  // cells, which take you to the town), the fine paid stands him down, and 250 m off the place he drew (CARAVAN_LEAVE) he goes back to his
  // officer and the fine stands. The town's own tick (tickCrime) only runs at a town; this is the road's.
  function roadGuardOf(D){return D&&D.T&&D.T.kind==='official'&&D.follow&&D.follow[0]?D.follow[0].npc:null;}
  function roadLawS(site){return SETTLE.get(site.id)||{site,npcs:[],houses:[]};}
  function roadGuardSees(site,struck){if(!site)return null;const {R}=witR(false);
    for(const D of ROADWALK.values()){const n=roadGuardOf(D);if(!n||!n.g.visible||n._drawn)continue;
      if(n!==struck){const d=Math.hypot(px-n.g.position.x,pz-n.g.position.z);if(d>=R)continue;if(d>=WIT_HEAR&&!intFaces(n.g))continue;if(!clearLine(px,pz,n.g.position.x,n.g.position.z))continue;}
      const e=guardDraw(n,roadLawS(site));if(!e)return null;e._roadGuard=D.T.id;e._roadAt={x:e.x,z:e.z};return e;}
    return null;}
  let _roadFight=false;
  function roadStandDown(e){e.dead=true;try{(e.mesh&&e.mesh.parent||sc).remove(e.mesh);}catch(err){}if(e.el)e.el.intensity=0;const n=e._guard&&e._guard.npc;if(n){n._drawn=false;n._retreated=false;n.g.visible=true;if(n.dot)n.dot.visible=true;}}
  function roadGuardTick(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return; /* he holds while you are in a room or below */const E=ZONES.world.enemies.filter(e=>e._roadGuard&&!e.dead);if(!E.length){if(_roadFight){_roadFight=false;CR.yielded=false;}return;}_roadFight=true;
    const talking=(typeof dlgOpen!=='undefined')&&dlgOpen;
    for(const e of E){const site=siteAnywhere(e._guard.site),f=site?fineRecAt(site.id):null;
      if(!site||!f||f.bounty<=0){roadStandDown(e);continue;} /* paid: nothing left to fight over */
      if(Math.hypot(px-e._roadAt.x,pz-e._roadAt.z)>CARAVAN_LEAVE){roadStandDown(e);showMsg(`${(e._guard.npc&&e._guard.npc.def.name)||'The guard'} gives you up and goes back to the road. ${site.name}'s fine stands.`,'#c8b880');continue;}
      if(talking){e.alert=false;e.atkCd=Math.max(e.atkCd||0,.6);continue;}
      e.alert=true;if(!CR.yielded&&PHP<maxHP*.3){CR.yielded=true;offerYield(roadLawS(site),f);}}}
  function dropTraveller(id){const D=ROADWALK.get(id);if(!D)return;for(const N of [D.npc,...(D.follow||[]).map(f=>f.npc)]){if(!N)continue;sc.remove(N.g);sc.remove(N.dot);const k=npcs.indexOf(N);if(k>=0)npcs.splice(k,1);}if(D.beast)sc.remove(D.beast);if(D.bier){sc.remove(D.bier);D.bier.traverse(o=>{if(o.geometry)o.geometry.dispose();});}if(D.cart){sc.remove(D.cart);D.cart.traverse(o=>{if(o.geometry)o.geometry.dispose();});}if(D.reins)D.reins.geometry.dispose();ROADWALK.delete(id);}
  // S2647 — market day's stalls (#1971 B, docs/design/a-towns-day.md: "Stalls, 4 + prosperity ÷ 25, rounded down"; "the stall counter is a
  // shop of its own, the road merchant's path"). On market day (marketOn, 60-shop.js), 7 to 15, a town within MSTALL_NEAR of you keeps
  // 4 + prosperity ÷ 25 stalls on its square, each with its keeper standing behind it: the square's stalls first (S._stallAt), then spots
  // on the plaza's ring between 10 and 14 m out, seeded by the town, for the look's stalls to stand on. Each stall sells one table of a
  // counter's goods, food (the inn's), remedies (the apothecary's) or odds and ends (the goods shop's), 4 to 7 rows of it, chosen and
  // drawn by seededRng('market', '<site>:<week>:<i>') under the co-op rules, so the stalls restock each week. A stall is a counter like any
  // other: the town's prices, the market day's ×0.9 and +10%, home prices and the barter all apply. Nothing is saved.
  const MSTALL_NEAR=140,MSTALL_TRADES=['inn','potion','misc'],MSTALL_WARES={inn:'Food',potion:'Remedies',misc:'Odds and ends'},MSTALLS=new Map();let _mstallT=0;
  function marketStallCount(site,at){let p=50;try{p=prosperity(site);}catch(e){}return 4+Math.floor(Math.max(0,Math.min(100,p))/25)+(marketHarvest(at)?MSTALL_HARVEST.n:0);}
  /* Session 3075 — seasons in play B (Michael's B on #2448, docs/design/seasons-in-play.md): on market days in Reaping and Leaffall the square
     holds 2 stalls more, the harvest's, selling the island's food (the pot's three mains and the island's three seconds) at ×0.85; in Thaw and
     Sowing the last stall sells seed for a house's beds, the island's crops the garden takes, 3 gold a bed (seedItem, 50-travel.js). A month
     turns on a week's edge (28 days), so a stall's kind holds all its week. Read from the clock and the place; nothing rolled, nothing saved. */
  const MSTALL_HARVEST={months:[6,7],n:2,x:.85},MSTALL_SEED={months:[0,2]};
  function marketHarvest(at){return typeof calDay==='function'&&MSTALL_HARVEST.months.includes(calDay(at).month);}
  function marketSeedTime(at){return typeof calDay==='function'&&MSTALL_SEED.months.includes(calDay(at).month);}
  function marketStallKind(site,i,at){const n=marketStallCount(site,at);if(marketForeignStall(site,i))return 'foreign';if(marketHarvest(at)&&i>=n-MSTALL_HARVEST.n)return 'harvest';
    if(marketSeedTime(at)&&i===n-1)return 'seed';return 'stall';}
  function marketIsle(site){const [ci,cj]=cellOf(site.x,site.z);return nationKeyOf(ci,cj);}
  function marketHarvestPack(site){const isle=marketIsle(site),rows=['meat','fish','produce'].map(k=>Object.assign({},SURV_ITEMS[k]));
    for(const k in DISH_SECONDS)if(DISH_SECONDS[k].isle===isle)rows.push(secondItem(k,1));return rows;}
  function marketSeedPack(site){const isle=marketIsle(site);return Object.keys(DISH_SECONDS).filter(k=>DISH_SECONDS[k].isle===isle&&!GARDEN_UNSOWN.has(k)).map(k=>seedItem(k,1));}
  function marketStallSpots(site){const S=SETTLE.get(site.id),n=marketStallCount(site),out=[];const ck=n+'',C=S&&(S._mspots||(S._mspots=new Map()));if(C&&C.has(ck))return C.get(ck).map(o=>Object.assign({},o)); /* S2741 — kept by the town and the count: the tick asks every second */
    for(const a of ((S&&S._stallAt)||[])){if(out.length>=n)break;const dx=a.x-site.x,dz=a.z-site.z,L=Math.hypot(dx,dz)||1;out.push({x:a.x+dx/L*1.3,z:a.z+dz/L*1.3,ang:Math.atan2(-dx,-dz),stall:true});}
    const r=seededRng('marketspots',site.id);for(let k=0;out.length<n&&k<n*12;k++){const a=r()*Math.PI*2,d=10+r()*4,x=site.x+Math.cos(a)*d,z=site.z+Math.sin(a)*d;
      if(out.some(o=>Math.hypot(o.x-x,o.z-z)<4))continue;let ri=null;try{ri=roadInfo(x,z,true);}catch(e){}if(ri&&ri.d<3)continue;
      /* S2741 — and only where the keeper stands clear and the look's stall behind his counter finds clear ground (82's marketStallPlace): a
         spot against a house's wall put Portclare's foreign keeper's back in the apothecary, with nowhere for the stall */
      if(S&&typeof marketStallPlace==='function'){let bad=false;try{bad=solidAt(x,z)||marketStallPlace(site,{x,z}).hits>0;}catch(e){}if(bad)continue;}
      out.push({x,z,ang:Math.atan2(site.x-x,site.z-z),stall:false});}
    if(C)C.set(ck,out.map(o=>Object.assign({},o)));return out;}
  function marketWeek(){return Math.floor(dayNow()/7);}
  function marketStallPack(site,i,week){const r=seededRng('market',site.id+':'+week+':'+i),trade=MSTALL_TRADES[(i+Math.floor(r()*3))%3],src=(typeof SHOP_STOCK!=='undefined'&&SHOP_STOCK[trade])||[];
    const idx=src.map((_,k)=>k);for(let k=idx.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[idx[k],idx[j]]=[idx[j],idx[k]];}
    const n=Math.min(src.length,4+Math.floor(r()*4));return {trade,rows:idx.slice(0,n).sort((x,y)=>x-y).map(k=>Object.assign({},src[k]))};}
  function marketStallHouse(site,i,name){const w=marketWeek();const K=marketStallKind(site,i);
    if(K==='harvest')return {id:site.id+':market:'+i,name:`The Harvest, ${site.name}’s market`,keeper:name,type:'misc',siteId:site.id,pack:marketHarvestPack(site),marketStall:true,stallMul:MSTALL_HARVEST.x};
    if(K==='seed')return {id:site.id+':market:'+i,name:`Seed, ${site.name}’s market`,keeper:name,type:'misc',siteId:site.id,pack:marketSeedPack(site),marketStall:true};
    if(marketForeignStall(site,i)){const F=marketForeignPack(site,w),N=F.isles.map(k=>NATIONS[k].name).join(' and ');
      return {id:site.id+':market:'+i,name:`From ${N}, ${site.name}’s market`,keeper:name,type:'misc',siteId:site.id,pack:F.rows,marketStall:true,foreign:F.isles.slice(),foreignMul:MSTALL_FOREIGN};}
    const P=marketStallPack(site,i,w);return {id:site.id+':market:'+i,name:`${MSTALL_WARES[P.trade]}, ${site.name}’s market`,keeper:name,type:P.trade==='potion'?'potion':'misc',siteId:site.id,pack:P.rows,marketStall:true};}
  /* S2713 — a port's foreign stall (#1971 B, docs/design/a-towns-day.md: "one stall sells a single crate's worth of the other islands'
     goods as items, at ×1.3"; "the far islands are seen before they are visited"). In a port the first stall (the square's own) is the
     foreign one: its keeper is of one of the other two islands, and its crate holds one made weapon of each of their makes (two of a sword,
     a spear and a crossbow, tier 1 or 2, stamped by weaponStamp) and three to five of their herbs, 5 to 7 rows in all, drawn by
     seededRng('market', '<site>:<week>:foreign') so it restocks each week. Its price is the counter's (the town's, an import's ×1.2 by
     homeMul, market day's ×0.9, the barter) ×1.3 (shopCost reads the house's foreignMul): about ×1.4 of a home counter's, the cargo
     rule's abroad. It pays for what you sell it as any stall does. Nothing is saved. */
  const MSTALL_FOREIGN=1.3,MSTALL_FOREIGN_ARMS=['Sword','Spear','Crossbow'];
  function marketForeignStall(site,i){return !!site&&site.kind==='port'&&i===0;}
  function marketForeignIsles(site){const [ci,cj]=cellOf(site.x,site.z),own=nationKeyOf(ci,cj);return Object.keys(SWORD_MAKES).filter(k=>k!==own);}
  function marketForeignKeeper(site,week){const I=marketForeignIsles(site),r=seededRng('marketforeign',site.id+':'+week);return I[Math.floor(r()*I.length)%I.length];}
  function marketForeignPack(site,week){const r=seededRng('market',site.id+':'+week+':foreign'),isles=marketForeignIsles(site),rows=[];
    const kinds=MSTALL_FOREIGN_ARMS.filter(t=>WEAPON_TYPES.some(w=>w.type===t));for(let k=kinds.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[kinds[k],kinds[j]]=[kinds[j],kinds[k]];}
    isles.forEach((isle,n)=>{const T=WEAPON_TYPES.find(w=>w.type===kinds[n%kinds.length]),it=T&&makeItem(1+(r()<.4?1:0),T,null,false);if(it)rows.push(weaponStamp(it,isle,r));}); /* a kind each, so no two rows share a name (#1425: a make is its look, the name the type's) */
    const herbs=(typeof HERB_DEF!=='undefined'?Object.keys(HERB_DEF):[]).filter(k=>HERB_DEF[k]&&HERB_DEF[k].item&&HERB_DEF[k].item.type==='herb'&&HERB_DEF[k].zone!=='sea'&&isles.includes(herbIsland(k))).sort();
    for(let k=herbs.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[herbs[k],herbs[j]]=[herbs[j],herbs[k]];}
    for(const k of herbs.slice(0,3+Math.floor(r()*3)))rows.push(Object.assign({},HERB_DEF[k].item));
    return {isles,rows};}
  /* S2698 — a stall's keeper takes a name no other stall has and nobody over a door in that town has (the critic, 26 Nov, s2007: Dunmore's
     six stalls were Cathal, Róisín, Clodagh, Tadhg, Ruairí and Ruairí, and the potion stall's Cathal was not the apothecary's). Taken: the
     town's shop, inn and hall keepers and its post-holders (S.npcs but its villagers: the guards, the watch, the lord; S248's rule, that
     no two share a name), first names, and the stalls before this one. Its householders are not counted: a people's bank holds 24 names
     and Dunmore's 44 homes already repeat them (18 names over its doors and posts; 6 left for 6 stalls). If the bank runs out, the
     stalls still never share one. A name taken is drawn again from the names still free (its sex's first), on the same seeded stream; each stall's is its own (site, week, index). makeDef is told to
     keep it (`keepName`): it renamed every stall into the people's bank with its own pick, so the stall's drawn name never reached the square. */
  function marketTownNames(site){const S=SETTLE.get(site.id),T=new Set(),add=n=>{const f=String(n||'').split(' ')[0];if(f)T.add(f);};if(!S)return T;
    for(const h of S.houses||[])if(h.type!=='home')add(h.keeper);for(const n of S.npcs||[])if(n.def&&!n.def.marketStall&&(n.def._lord||n.sched&&n.sched.type!=='villager'&&n.sched.type!=='resident'))add(n.def.name);return T;}
  function marketStallDraw(site,i,taken){const r=seededRng('marketkeeper',site.id+':'+marketWeek()+':'+i),[ci,cj]=cellOf(site.x,site.z),nat=marketForeignStall(site,i)?NATIONS[marketForeignKeeper(site,marketWeek())]:nationOf(ci,cj),bank=NAMES[PEOPLES[nat.people].names]||NAMES.irish;
    if(!taken){taken={town:marketTownNames(site),stalls:new Set()};for(let j=0;j<i;j++)taken.stalls.add(marketStallDraw(site,j,taken).nm);}
    const fem=r()<.5,own=fem?(bank.f||bank.m):bank.m,all=own.concat(fem?bank.m:(bank.f||[]));let nm=pick(r,own);
    if(taken.town.has(nm)||taken.stalls.has(nm)){const free=a=>a.filter(x=>!taken.town.has(x)&&!taken.stalls.has(x));
      const pool=free(own).length?free(own):free(all).length?free(all):all.filter(x=>!taken.stalls.has(x)); /* the other sex's names, then any stall's own */
      if(pool.length)nm=pick(r,pool);}
    return {r,nm,nat};}
  function marketStallDef(site,i,spot){const D=marketStallDraw(site,i),r=D.r,nat=D.nat,nm=D.nm;let def=null;
    def=makeDef(site,site.reg||'irish',r,'Merchant',nm,{people:nat.people,keepName:true,x:spot.x,z:spot.z,bCol:0x6a5236,sCol:0xd4a878,topics:[{label:'What have you on the stall?',trade:true,fn:()=>{currentHouse=marketStallHouse(site,i,def.name);}}]});
    def._siteId=site.id;def.marketStall=site.id+':'+i;return def;}
  function dropMarketStall(id){const D=MSTALLS.get(id);if(!D)return;if(D.mesh){sc.remove(D.mesh);D.mesh.geometry.dispose();} /* S2741 — the ring spot's stall goes with its keeper */sc.remove(D.npc.g);sc.remove(D.npc.dot);const k=npcs.indexOf(D.npc);if(k>=0)npcs.splice(k,1);MSTALLS.delete(id);}
  // the stalls kept now near you: [{site, i, spot}], nearest town first
  function marketStallsNow(){const out=[];if(activeZoneId!=='world'||typeof marketOn!=='function')return out;
    for(const S of SETTLE.values()){const t=S&&S.site;if(!t||!MARKET.kinds.includes(t.kind)||Math.hypot(t.x-px,t.z-pz)>MSTALL_NEAR+(t.pad||0))continue;if(!marketOn(t.id))continue;
      marketStallSpots(t).forEach((spot,i)=>out.push({site:t,i,spot}));}
    return out;}
  function tickMarketStalls(){const now=performance.now();if(now-_mstallT<1000&&(activeZoneId==='world'||!MSTALLS.size))return;_mstallT=now;
    const want=marketStallsNow(),keep=new Set(want.map(o=>o.site.id+':'+o.i+':'+marketWeek()));
    for(const id of [...MSTALLS.keys()])if(!keep.has(id))dropMarketStall(id);
    for(const o of want){const id=o.site.id+':'+o.i+':'+marketWeek();if(MSTALLS.has(id))continue;
      const n=spawnNPC(marketStallDef(o.site,o.i,o.spot),o.spot.ang,true);n.sched={type:'lost'};n._settle=SETTLE.get(o.site.id)||n._settle;let mesh=null;if(!o.spot.stall&&typeof marketRingStall==='function')try{mesh=marketRingStall(o.site,o.i,o.spot);sc.add(mesh);}catch(e){console.warn('market stall',e);mesh=null;} /* S2741 — a ring spot's keeper gets a stall to stand at (82) */MSTALLS.set(id,{npc:n,site:o.site.id,i:o.i,spot:o.spot,mesh});}}
  function tickRoadfolk(dt){try{roadGuardTick();}catch(e){} /* S2302 */try{tickMarketStalls();}catch(e){console.warn('market stalls',e);} /* S2647 */if(activeZoneId!=='world'){for(const [id,D] of [...ROADWALK.entries()]){if(D.attack){D.attack.enemies.forEach(e=>{e._roadfolk=null;});rfSet(id,{lost:true,day:dayNow()});}dropTraveller(id);}return;}
    if(Math.random()<.002)rfPrune();
    {const d=dayNow();if(d!==_almsDay){_almsDay=d;familyPay();}} /* S2276 — favour owed for alms, paid once the town is whole */
    const all=roadfolkNow().filter(o=>ROADFOLK_DRAW[o.T.kind]).map(o=>(o.dist=Math.hypot(o.p.x-px,o.p.z-pz),o)).filter(o=>o.dist<ROADFOLK_NEAR).sort((x,y)=>x.dist-y.dist||(x.T.id<y.T.id?-1:1)).slice(0,ROADFOLK_DRAWN);
    for(const D of ROADWALK.values())if(D.attack&&!all.some(o=>o.T.id===D.T.id)){const p=D.stop||{x:D.attack.x,z:D.attack.z,ang:D.attack.ang,d:0};roadAmbushTick(D,p,dt||0);} /* a fight holds its merchant though the clock walks his place on */
    const keep=new Set(all.map(o=>o.T.id));for(const [id,D] of [...ROADWALK.entries()])if(!keep.has(id)&&!D.attack)dropTraveller(id);
    for(let {T,rd,p} of all){let D=ROADWALK.get(T.id);
      if(!D){D=buildTraveller(T,rd,p);ROADWALK.set(T.id,D);{const R=rfRec(T.id);if(R&&R.sprung&&!R.saved&&!R.lost){rfSet(T.id,{lost:true});dropTraveller(T.id);continue;}} /* a fight left unfinished by a load: his pack was taken */}
      if(roadAmbushTick(D,p,dt||0))continue;
      if(roadRiderTick(D,p)){const q=travellerAt(T,rd,worldState.gameTimeAbsMinutes||0);if(q)p=q;} /* S2275 — reined in: the clock, less the minutes he has stood, is where he stands */
      const y=roadY(p.x,p.z);D.npc.g.position.set(p.x,y+(D.mount?RIDER_SEAT:0),p.z);D.npc.g.rotation.y=p.ang;D.npc.def.x=p.x;D.npc.def.z=p.z;D.npc.home={x:p.x,z:p.z};D.npc.dot.position.set(p.x,y+1.5,p.z);
      if(D.beast){const bk=D.mount?0:1.6,bx=p.x-Math.sin(p.ang)*bk,bz=p.z-Math.cos(p.ang)*bk;D.beast.position.set(bx,roadY(bx,bz),bz);D.beast.rotation.y=p.ang;}
      for(const F of D.follow){const q=F.trail?travellerAt(T,rd,(worldState.gameTimeAbsMinutes||0)-F.back/T.pace):null; /* S2273 — a bier's back bearer walks the road's own line, F.back behind on the clock, not straight behind through a bend */
        const fx=q?q.x:p.x+Math.cos(p.ang)*F.side-Math.sin(p.ang)*F.back,fz=q?q.z:p.z-Math.sin(p.ang)*F.side-Math.cos(p.ang)*F.back,fy=roadY(fx,fz);F.npc.g.position.set(fx,fy,fz);F.npc.g.rotation.y=q?q.ang:p.ang;F.npc.def.x=fx;F.npc.def.z=fz;F.npc.dot.position.set(fx,fy+1.5,fz);}
      if(D.bier)bierTick(D);if(D.cart)cartTick(D);if(D.mount&&typeof reinsTick==='function')reinsTick(D);}}
  // S2283 — a bridge down (the page's bridge row, #1587 B, the road page's fifth systems session): every bridge rolls 1 in 30 a game-week
  // (seededRng('bridge', id+':'+week), so the clock alone says which are down and a load or a friend reads the same) and stays down two
  // weeks unless mended. The look builder's S2281 draws it (bridgeGeo's down, bridgeFit: the middle pier and its two arches gone, the ground
  // in the gap the river's bed, BRIDGE_GAPS) from bridgeIsDown(id), which reads bridgeDownId here; tickBridges redraws a loaded bridge
  // (bridgeRedraw) the minute it falls or stands again. Swim it meanwhile. The nearer lord (the nearest town with a lord, read from the
  // cells' data) offers to mend it: 250 gold plus 2 a metre, or 20 planks and Joinery 25; it stands again 2 days after. The mend is the
  // world's record, worldState.bridges[id] = {paid: day, up: day, how}, through mendBridge; riders carry the news (riderNews). A record's
  // `down` (true or false) is a hand's override, the tests' (bridges): it wins over the roll either way.
  const BRDN_ODDS=30,BRDN_WEEKS=2,BRDN_GOLD=250,BRDN_PER_M=2,BRDN_PLANKS=20,BRDN_JOIN=25,BRDN_DAYS=2;
  function bridgeFell(id,w){return w>=0&&seededRng('bridge',id+':'+w)()<1/BRDN_ODDS;}
  // the fall in force now, or null: {week, at (game minutes), mending (the day it stands again, while paid and not yet up)}
  function bridgeDownId(id){if(!id)return null;const d=dayNow(),w=Math.floor(d/7),rec=(worldState.bridges||{})[id];
    if(rec&&rec.down!=null)return rec.down?{week:w,at:w*7*1440,mending:null,hand:true}:null;
    for(let ww=w;ww>w-BRDN_WEEKS;ww--){if(!bridgeFell(id,ww))continue;
      if(rec&&rec.paid!=null&&rec.paid>=ww*7){if(d>=rec.up)return null;return {week:ww,at:ww*7*1440,mending:rec.up};}
      return {week:ww,at:ww*7*1440,mending:null};}
    return null;}
  function bridgeDown(site){return site&&site.kind==='bridge'&&site.bridge?bridgeDownId(site.id):null;}
  function bridgeLen(site){return Math.round(site.bridge.len);}
  function bridgeCost(site){return BRDN_GOLD+BRDN_PER_M*bridgeLen(site);}
  // the nearer lord: the nearest village, town, port or city with a lord, in the bridge's cell and its eight neighbours
  function bridgeLordSite(b){if(b._lordSite!==undefined)return b._lordSite;const [ci,cj]=cellOf(b.x,b.z);let best=null,bd=1e18;
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;for(const t of getCell(i,j).sites){if(!['city','town','port','village'].includes(t.kind)||t.lordless)continue;
      const dd=(t.x-b.x)**2+(t.z-b.z)**2;if(dd<bd||(dd===bd&&best&&t.id<best.id)){bd=dd;best=t;}}}
    return (b._lordSite=best?best.id:null);}
  function bridgesDownFor(site){return SITES.filter(b=>b.kind==='bridge'&&bridgeLordSite(b)===site.id).map(b=>({b,D:bridgeDown(b)})).filter(o=>o.D&&o.D.mending==null).sort((p,q)=>p.b.id<q.b.id?-1:1);}
  // the named action: the mend paid (by gold or by your own planks), the bridge up again 2 days on
  function mendBridge(id,how){const b=SITE[id];const D=b&&bridgeDown(b);if(!D||D.mending!=null)return false;const d=dayNow();
    const W=worldState.bridges||(worldState.bridges={});W[id]={paid:d,up:d+BRDN_DAYS,how};_brdnAt=-1;return true;}
  function bridgeMendTopics(site){
    const aur=nationAt(site.x,site.z)==='aurenne'; /* S2286 — quest review Finding 49: an Aurennais lord's forms */
    const first=()=>bridgesDownFor(site)[0]||null;
    return [{label:'The bridge is down.',quest:true,avail:()=>!!first(),fn:()=>{const o=first();if(!o)return 'The bridges stand, as far as I know.';const b=o.b;
        return aur?`${b.name}, Master. The middle span went into the river ${riderAgo(o.D.at)}. The masons’ estimate is ${bridgeCost(b)} gold for ${bridgeLen(b)} metres of it, and the town’s accounts will not bear it. Or a joiner could do it with ${BRDN_PLANKS} planks. Two days’ work, on either contract.`:`${b.name}, aye. The middle span went into the river ${riderAgo(o.D.at)}. The masons ask ${bridgeCost(b)} gold for ${bridgeLen(b)} metres of it, and the town has not got it to spare. Or a joiner could do it with ${BRDN_PLANKS} planks. Two days' work, either way.`;}},
      {label:'I\u2019ll pay the masons.',quest:true,avail:()=>!!first(),fn:()=>{const o=first();if(!o)return 'The bridges stand, as far as I know.';const b=o.b,c=bridgeCost(b);
        if(gold<c)return aur?`${c} gold, Master, and you hold ${gold}. We may settle when the sum is in hand.`:`${c} gold, and you have ${gold}. Come back when you have it.`;
        gold-=c;if(typeof updateHUD==='function')updateHUD();mendBridge(b.id,'gold');if(typeof addLog==='function')addLog('🌉',`You paid ${c} gold to mend ${b.name}. It stands again in ${BRDN_DAYS} days.`);
        return aur?`${c} gold, received. The masons begin by morning, and it will stand in two days.`:`${c} gold. The masons will be on it by morning, and it will stand in two days.`;}},
      {label:'I\u2019ll mend it myself.',quest:true,avail:()=>!!first()&&skillLv('joinery')>=BRDN_JOIN,fn:()=>{const o=first();if(!o)return 'The bridges stand, as far as I know.';const b=o.b,n=plankCount();
        if(n<BRDN_PLANKS)return aur?`With your own hands, Master? Then the span wants ${BRDN_PLANKS} planks. You hold ${n}.`:`With your own hands? Then you'll want ${BRDN_PLANKS} planks for the span. You have ${n}.`;
        bagTake(x=>x.plank,BRDN_PLANKS);mendBridge(b.id,'planks');if(typeof addLog==='function')addLog('🌉',`You mended ${b.name} with ${BRDN_PLANKS} planks. It stands again in ${BRDN_DAYS} days.`);
        return aur?`Then the timber is yours, and the work with it. Two days, and it will carry a cart again.`:`Then the timber's yours and the work is too. Two days, and it will carry a cart again.`;}}];}
  // S2284 — the bridges on a road (the page's bridge row, its coach and its route): every bridge site within 15 m of the road's line, in the
  // cells its points cross, read from the cells' data (a bridge is a site of its cell once the cell's roads have been laid). Each is {id, u}, u
  // the road's own fraction (roadPoint's, by point index) at the bridge, and k, the half-length plus 4 m in u: the bank a coach draws up on.
  // Cached on the road while the number of bridges in those cells stays the same.
  // S3148 — the cells its points cross are kept on the road with the points they came from (they were walked again on every call, 367 calls and
  // 38,000 cellOf a tick in Dunmore, each traveller's turn test asking), so only the bridges are counted each time
  function roadBridgeCells(rd){const pts=rd.pts;if(rd._brCs&&rd._brPts===pts&&rd._brPn===pts.length)return rd._brCs;const cs=new Set();
    for(const p of pts){const [i,j]=cellOf(p.x,p.z);if(i>=0&&j>=0&&i<GRID&&j<GRID)cs.add(i+','+j);}
    rd._brPts=pts;rd._brPn=pts.length;return (rd._brCs=[...cs].map(k=>k.split(',').map(Number)));}
  function roadBridges(rd){const pts=rd.pts;if(!pts||pts.length<2)return [];
    const bs=[];for(const [i,j] of roadBridgeCells(rd)){for(const t of getCell(i,j).sites)if(t.kind==='bridge'&&t.bridge)bs.push(t);}
    if(rd._brN===bs.length&&rd._br)return rd._br;const L=Math.max(1,roadLen(rd)),out=[];
    for(const b of bs){let bi=-1,bd=225;for(let n=0;n<pts.length;n++){const d=(pts[n].x-b.x)**2+(pts[n].z-b.z)**2;if(d<bd){bd=d;bi=n;}}if(bi<0)continue;out.push({id:b.id,u:bi/(pts.length-1),k:(b.bridge.len/2+4)/L});}
    out.sort((p,q)=>p.u-q.u);rd._brN=bs.length;rd._br=out;return out;}
  function roadBridgesDown(rd){return roadBridges(rd).filter(o=>{const b=siteAnywhere(o.id)||SITE[o.id];return b&&bridgeDown(b);});}
  // the bank a coach running from u0 in direction dir must stop on, short of the first bridge down ahead of it; null when the way is clear
  function bridgeBank(rd,u0,dir){let best=null;for(const o of roadBridgesDown(rd)){const bank=o.u-dir*o.k;if(dir>0?bank<u0-1e-6:bank>u0+1e-6)continue;if(dir>0?o.u-o.k*.5<u0:o.u+o.k*.5>u0)continue;if(best==null||(dir>0?bank<best:bank>best))best=bank;}return best;}
  // the bridges down, read once a game minute (and at once after a mend): a loaded bridge whose state has changed is drawn again (the look's
  // bridgeRedraw), and coming within 20 m of one on the road says so once a fall
  let BRDN_SET=new Set(),_brdnAt=-1;const _brdnSaid=new Set();
  function tickBridges(){const m=Math.floor(worldState.gameTimeAbsMinutes||0);if(m===_brdnAt)return;_brdnAt=m;
    const now=new Set(SITES.filter(b=>b.kind==='bridge'&&b.bridge&&bridgeDown(b)).map(b=>b.id));
    for(const id of now)if(!BRDN_SET.has(id)&&typeof bridgeRedraw==='function')bridgeRedraw(id);
    for(const id of BRDN_SET)if(!now.has(id)&&typeof bridgeRedraw==='function')bridgeRedraw(id);
    BRDN_SET=now;
    for(const id of now){const b=SITE[id],D=bridgeDown(b),s=Math.sin(b.bridge.ang),c=Math.cos(b.bridge.ang),dx=px-b.x,dz=pz-b.z;
      if(Math.abs(dx*c-dz*s)>8||Math.abs(dx*s+dz*c)>b.bridge.len/2+20)continue;const k=id+':'+D.week;if(_brdnSaid.has(k))continue;_brdnSaid.add(k);
      const L=siteAnywhere(bridgeLordSite(b)||'');showMsg(`${b.name} is down: its middle span lies in the river.${L?` The lord at ${L.name} may see it mended.`:''}`,'#e8c890');}}
  // ═══ FACTIONS AND ANCHORED PLACES (Session S) ════════════════════════
  // Three nations you can rise in; past the second rank the other two close.
  // The story's named places are picked from the generated world once, by constraint.
  const FACTIONS={crown:{name:'the Crown',seat:'coeur_de_vie',nation:'gatelands',ranks:['Commissioner','Warden of Roads','Knight of the Gates'],house:'a keep'},
                  league:{name:"the Captains' League",seat:null,nation:'mark',ranks:['Sworn','Reeve','Captain'],house:'a garrison'},
                  compact:{name:'the Compact',seat:null,nation:'aurenne',ranks:['Clerk','Factor','Prior'],house:'a house and a ship'}};
  function fstate(){const F=worldState.factions||(worldState.factions={});for(const k in FACTIONS)if(!F[k])F[k]={done:0,rank:0,active:null,closed:false};return F;}
  function factionRank(k){return fstate()[k].rank;}
  function factionOf(nationKey){return nationKey==='gatelands'?'crown':nationKey==='mark'?'league':'compact';}
  let _anch=null;
  function anchoredPlaces(){
    if(_anch)return _anch;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);_anch={};
    const cellsOf=(nk)=>[...CELLS.values()].filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)===nk);
    const sitesOf=(nk,kinds)=>cellsOf(nk).flatMap(c=>c.sites.filter(t=>kinds.includes(t.kind)));
    // the strait: the sea column between the Mark and Aurenne — approximate by the Mark's easternmost coast
    const mark=cellsOf('mark');const markE=Math.max(...mark.map(c=>c.i));
    const pickNear=(list,fx,fz)=>list.slice().sort((a,b)=>Math.hypot(a.x-fx,a.z-fz)-Math.hypot(b.x-fx,b.z-fz))[0]||null;
    const straitX=(markE+1)*SIZE,straitZ=(mark.reduce((a,c)=>a+c.j,0)/Math.max(1,mark.length)+.5)*SIZE;
    // Caer Slige: a Mark garrison nearest the strait (or the nearest town, promoted)
    let cs=pickNear(sitesOf('mark',['garrison']),straitX,straitZ)||pickNear(sitesOf('mark',['town']),straitX,straitZ);if(cs){cs.name='Caer Slige';cs.anchor='caer_slige';FACTIONS.league.seat=cs.id;}
    // its spire
    const sp=cs?pickNear(sitesOf('mark',['tower']),cs.x,cs.z):null;if(sp){sp.name='The Spire of Caer Slige';sp.anchor='spire';}
    // Port Blackhand: a Mark port nearest the strait
    const pb=pickNear(sitesOf('mark',['port']),straitX,straitZ);if(pb){pb.name='Port Blackhand';pb.anchor='blackhand';}
    // the Compact's seat: Aurenne's capital; the Salt Mouth: an Aurennais lair nearest the coast facing the strait
    const cap=sitesOf('aurenne',['city'])[0];if(cap){FACTIONS.compact.seat=cap.id;}
    const sm=pickNear(sitesOf('aurenne',['lair']),straitX,straitZ);if(sm){sm.name='The Salt Mouth';sm.anchor='salt_mouth';sm.dragon=true;const cl=CELLS.get(key(...cellOf(sm.x,sm.z)));if(cl){const d=cl.doors.find(x=>x.lairDoor&&x.lairSite===sm.id);if(d){d.lair.dragon=true;d.size='large';d.diff='veryhard';}}}
    // the Root: an islet lair in a sea cell farthest east
    let root=null,rx=-1;for(const c of CELLS.values()){if(c.type!=='sea')continue;c.sites.forEach(t=>{if(t.kind==='lair'&&t.x>rx){rx=t.x;root=t;}});}
    if(root){root.name='The Root';root.anchor='root';const cell=CELLS.get(key(...cellOf(root.x,root.z)));if(cell){cell.doors=cell.doors.filter(d=>!(d.lairDoor&&d.lairSite===root.id));if(!cell.doors.some(d=>d.root))cell.doors.push({zone:'gen',x:root.x,z:root.z-6,seed:9001,size:'large',theme:'deep',diff:'veryhard',kind:'cave_door',cell:cell.i+','+cell.j,sigil:true,root:true,canonicalName:'The Root',lair:{place:'The Root',boss:'Ogre',dragon:false}});}}
    _anch={caer_slige:cs,spire:sp,blackhand:pb,salt_mouth:sm,root,compact_seat:cap};return _anch;
  }
  // ═══ THE MAKERS' TOOLS — the frame (Session 776; Michael's B on DECISION #175, docs/design/unique-artifacts.md) ═══
  // Six tools, one to each god with a shrine (the Guest has none). One of each per world: where each lies is picked from
  // the world (artifactPlaces, as anchoredPlaces picks), so a friend in the host's world finds the same stone. Taking one
  // writes worldState.artifacts[id] (the world row) through takeArtifact, giving it up through yieldArtifact (the co-op
  // rules: one named action per change); the item rides the character, `unique` (never sold or destroyed). A failed check
  // costs nothing: worldState.artifactTries (the character's) keeps it for the journal's *Things not yet yours*. The check
  // reads the attribute's base plus at most 2 from gear. Names are the page's working names; each tool's trial, its place
  // in the world, its item and its words come with its own session (the page's order: the Stone and the Beasts, the Sea
  // and the Hearth, the Sky and the Weaver).
  const ARTIFACTS={
    gate_blade:  {god:'cloch',   name:'the Gate-Blade',          ico:'🗡',check:{attr:'might',need:30},
                  item:()=>Object.assign(makeItem(6,WEAPON_TYPES.find(w=>w.type==='Longsword')),{name:'The Gate-Blade',ico:'🗡',weight:14,sellMult:0,buyPrice:0,desc:'A Maker’s blade, heavy for its length. The wards of a key are cut along the fuller, too fine to see without a candle. The Crown’s rolls call it la Lame du Seuil. The Old Blood call it Eochair na Cloiche, the Stone’s key.'})}, /* S795 — the approved draft's words */
    drowned_bell:{god:'muir',    name:'the Drowned Bell',        ico:'🔔',check:null,
                  item:()=>({name:'The Drowned Bell',ico:'🔔',type:'misc',weight:1,sellMult:0,buyPrice:0,desc:'A ship’s bell, small, and heavier than its bronze. Weed grows back on it overnight. The Compact’s rolls enter it as le Reliquaire de la Marée. The Old Blood call it Clog na Mara, the Sea’s bell.'})}, /* S795 — the approved draft's words */
    sundial_ring:{god:'speir',   name:'the Noon Ring',           ico:'💍',check:{attr:'swiftness',need:30}, /* S786 — the draft's name (Michael's 1A on #263); the id keeps the page's */
                  item:()=>({type:'misc',name:'The Noon Ring',ico:'💍',weight:0.1,sellMult:0,buyPrice:0,desc:'A plain gold band, cut inside with twelve marks and a sun. Worn, it is warm at noon and cold at midnight. The Old Blood call it Fáinne an Lae, the ring of the day, which is also their word for dawn.'})},
    wolf_cloak:  {god:'beithigh',name:"the Wolf-Mother's Cloak", ico:'🧥',check:{attr:'resolve',need:30},
                  item:()=>({type:'equip',slot:'back',name:"The Wolf-Mother's Cloak",ico:'🧥',def:1,weight:2,cloak:'fur',virtue:'wolfmother',sellMult:0,buyPrice:0,desc:'Grey, and not wool, and dry in any rain. Beasts take whoever wears it for one of hers. The Old Blood call it Brat na Máthar, the Mother’s mantle.'})}, /* S795 — the approved draft's words */
    waylamp:     {god:'teallach',name:'the Waylamp',             ico:'🏮',check:null,
                  item:()=>({type:'misc',name:'The Waylamp',ico:'🏮',weight:1,sellMult:0,buyPrice:0,desc:'An inn lamp of old brass with a horn window. It burns without oil and no weather puts it out. The Old Blood call it Lóchrann an Teallaigh, the Hearth’s lantern.'})},
    shuttle:     {god:'fiodoir', name:'the Shuttle',             ico:'🧵',check:{attr:'intelligence',need:35},
                  item:()=>({type:'misc',name:'The Shuttle',ico:'🧵',weight:1,sellMult:0,buyPrice:0,desc:'A weaver’s shuttle of pale wood, worn smooth by a hand that is not yours, with a thread end in it that nothing will pull out. The Church calls it la Navette. The Old Blood call it Spól an Fhíodóra, the Weaver’s shuttle.'})}};
  const ARTIFACT_GEAR_MAX=2;
  // where each lies: the Stone's blade outside a ruined gate on the home island, the Beasts' cloak with a home-island
  // lair's master; the other four are placed with their trials. Candidates sorted by id, picked on seededRng('artifact', id).
  let _artPl=null;
  function artifactPlaces(){
    if(_artPl)return _artPl;const A=anchoredPlaces();const home=[...CELLS.values()].filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');
    const pick=(id,list)=>list.length?list[Math.floor(seededRng('artifact',id)()*list.length)]:null;
    const doors=home.flatMap(c=>(c.doors||[]).filter(d=>!d.wet&&!d.lairDoor&&!d.root&&d.zone==='gen')).sort((a,b)=>a.seed-b.seed);
    const ruined=doors.filter(d=>d.kind==='fort_door'&&d.exterior==='ruined_gatehouse');
    const gd=pick('gate_blade',ruined.length?ruined:doors);
    const lairs=home.flatMap(c=>c.sites.filter(t=>t.kind==='lair'&&!t.anchor&&!t.dragon)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    const lr=pick('wolf_cloak',lairs);
    const towns=home.flatMap(c=>c.sites.filter(t=>t.kind==='town'||t.kind==='port'||t.kind==='city')).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);const lt=pick('waylamp',towns); /* S783 — the Waylamp over a home-island town's first inn */
    /* S797 — the Shuttle in the deepest room of a home-island sigil gate (a cave gate, not a fort; never the blade's) */
    const sgates=doors.filter(d=>d.sigil&&d.kind==='cave_door'&&(!gd||d.seed!==gd.seed));const sg=pick('shuttle',sgates);
    /* S800 — the Noon Ring on the cairn at the top of a home-island peak */
    const peaks=home.flatMap(c=>c.peaks||[]).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);const pk=pick('sundial_ring',peaks);
    /* S801 — the Drowned Bell in a wreck on a rock off a home-island port: the port, then a point of open sea off it */
    const ports=home.flatMap(c=>c.sites.filter(t=>t.kind==='port')).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);let bl=null;
    {const br=seededRng('artifact','drowned_bell');const order=ports.map((t,k)=>({t,k:br()})).sort((a,b)=>a.k-b.k);
     for(const o of order){const sp=bellSpot(o.t);if(sp.length){const s_=sp[Math.floor(br()*sp.length)];bl={port:o.t.id,coast:o.t.name,name:'the wreck off '+o.t.name,x:s_.x,z:s_.z};break;}}}
    _artPl={gate_blade:gd?{door:gd.seed,name:gd.canonicalName||(typeof dungeonName==='function'?dungeonName(gd.seed,gd.theme):'an old gate'),x:gd.x,z:gd.z}:null,
            wolf_cloak:lr?{site:lr.id,name:lr.name,x:lr.x,z:lr.z}:null,drowned_bell:bl,sundial_ring:pk?{peak:pk.id,name:pk.name,x:pk.x,z:pk.z}:null,waylamp:lt?{site:lt.id,name:lt.name,x:lt.x,z:lt.z}:null,shuttle:sg?{door:sg.seed,name:sg.canonicalName||(typeof dungeonName==='function'?dungeonName(sg.seed,sg.theme):'an old gate'),x:sg.x,z:sg.z}:null};
    return _artPl;}
  function artifactState(id){const S=worldState.artifacts;return (S&&S[id])||null;}
  function artifactHeld(id){return [BAG,(typeof stashBag!=='undefined'?stashBag:[]),Object.values(EQ)].some(L=>L.some(it=>it&&it.artifact===id));}
  function artifactCarried(id){return BAG.some(it=>it&&it.artifact===id)||Object.values(EQ).some(it=>it&&it.artifact===id);} /* on you, not in the stash */
  // S778 — the Drowned Bell (the page's Sea row): carried, your ship takes half the wear of rough seas and storms (tickSeaWear),
  // and a black sail hunts you from 600 units, not 300 (the black sails' tick)
  function bellAboard(){return artifactCarried('drowned_bell');}
  // S794 — the bell's two once-only lines (the approved draft, second run): the first storm she rides with it aboard, and the
  // first black sail that turns for you while it is on you (its ${dir} the compass word from you to her). The tool's, the world row's.
  function bellStorm(){const S=artifactState('drowned_bell');if(!S||S.stormSeen!=null||!bellAboard())return false;S.stormSeen=dayNow();
    showMsg('The sea is running high, and she rides it as if she had been told to.','#a8c8d8');return true;}
  function bellBlackSail(o){const S=artifactState('drowned_bell');if(!S||S.blackSailSeen!=null||!bellAboard())return false;S.blackSailSeen=dayNow();
    const t=`The bell in your pack rings once, with no sea running. Off the ${compassWord(o.x-px,o.z-pz)} quarter, a black sail has put about.`;
    showMsg(t,'#a8c8d8');if(typeof addLog==='function')addLog('⛵',t);return true;}
  // S782 — the Shuttle (the page's Weaver row; Michael's 4A on #263): carried, the Weaver's Eye for good (the compass turns to the
  // nearest unread sigil, as the spell does: getActiveQuestMarkers). The cost is the Shuttle's, whoever you are: the Cold rises 1
  // for each week of game time it is carried (worldState.shuttleCarry, the character's, counts the minutes; the draft's log line,
  // no screen line), and each of Varek's discoveries needs one Mastery fewer while it is on you (varekDue).
  function shuttleCarried(){return artifactCarried('shuttle');}
  // S795 — the first time the needle turns for the Shuttle (not the spell), the draft's line, once (the tool's, the world row's)
  function shuttleCompassSay(){const S=artifactState('shuttle');if(!S||S.compassSeen!=null||!shuttleCarried())return false;S.compassSeen=dayNow();showMsg('The compass needle leans, and keeps leaning, toward a stone you have not read.','#a0c8ff');return true;}
  const SHUTTLE_WEEK=7*1440;let _shT=0;
  function tickShuttle(force){const t=performance.now();if(!force&&t-_shT<1000)return 0;_shT=t;const now=worldState.gameTimeAbsMinutes||0;let C=worldState.shuttleCarry;
    if(!shuttleCarried()){if(C)C.last=now;return 0;}if(!C)C=worldState.shuttleCarry={acc:0,last:now};
    C.acc+=Math.max(0,now-(C.last==null?now:C.last));C.last=now;let n=0;
    while(C.acc>=SHUTTLE_WEEK-1e-6){C.acc=Math.max(0,C.acc-SHUTTLE_WEEK); /* S797 — the clock's minutes are fractional: a week summed in pieces can fall a hair short */ worldState.cold=(worldState.cold||0)+1;n++;if(typeof addLog==='function')addLog('❄','Your hands are colder than the weather.');}
    return n;}
  // S797 — the Shuttle's trial (the page's Weaver row; the approved draft's second run, §5): it lies on the floor of the deepest
  // room of its gate (artifactPlaces().shuttle, a home-island sigil gate picked from the seed, as the others are), on the lowest
  // floor, at the open cell farthest by walking from where you arrive on that floor (the entrance, or the stair). The first time
  // you come within four units of it, the draft's line, once (the character's: worldState.stats.shuttleSeen). E within 1.4 takes
  // it at Intelligence 35 (artifactTry: the base, plus at most 2 from gear); short of that the hand closes beside it, and it costs
  // nothing. Its shape is the look builder's prop (shuttleProp, Session 1373).
  let SHUTTLE_LIE=null;
  const SHUTTLE_SAY={seen:'Something small and pale lies on the floor under the sigil, the shape of a boat, or a fish, or neither.',
    fail:'You can see it, and you cannot see where it is. Your hand closes beside it every time. Not yet.',
    take:'You pick it up the way you would pick up something you had put down a moment ago.'};
  function shuttleSpot(fl,map){const from=(fl===2&&dStairC!=null)?{c:dStairC,r:dStairR}:{c:Math.round(dEntranceX),r:Math.round(dEntranceZ)};
    const R=map.length,C=map[0].length,D=map.map(row=>row.map(()=>-1));const q=[[from.c,from.r]];if(!map[from.r]||!map[from.r][from.c])return null;D[from.r][from.c]=0;
    for(let h=0;h<q.length;h++){const [c,r]=q[h];for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr;if(nr<0||nr>=R||nc<0||nc>=C||D[nr][nc]>=0||!map[nr][nc])continue;D[nr][nc]=D[r][c]+1;q.push([nc,nr]);}}
    const taken=(c,r)=>CHESTS.concat(BARRELS).some(o=>(o.floor||1)===fl&&Math.round(o.x)===c&&Math.round(o.z)===r);
    const open=(c,r)=>r>=0&&r<R&&c>=0&&c<C&&map[r][c]===1;
    const room=(c,r,n)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if(!i&&!j)continue;if(n===4&&i&&j)continue;if(!open(c+i,r+j))return false;}return true;};
    const cells=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(D[r][c]>0&&open(c,r)&&!taken(c,r))cells.push({c,r,d:D[r][c]});
    if(!cells.length)return null;cells.sort((a,b)=>b.d-a.d||a.r-b.r||a.c-b.c);const far=cells.filter(k=>k.d>=cells[0].d*.85);
    const best=far.find(k=>room(k.c,k.r,8))||far.find(k=>room(k.c,k.r,4))||cells[0];return {x:best.c,z:best.r,d:best.d};}
  function shuttleLay(portal){SHUTTLE_LIE=null;try{const P=artifactPlaces().shuttle;if(!P||!portal||portal.seed!==P.door||artifactState('shuttle'))return null;
    const fl=dMap2?2:1,map=fl===2?dMap2:dMap;if(!map)return null;const sp=shuttleSpot(fl,map);if(!sp)return null;
    let g;if(typeof shuttleProp==='function'){g=shuttleProp();g.position.set(sp.x,(fl===2?FLOOR2_Y:0),sp.z);} /* S1373 — the look builder's prop (56-dungeon-build.js) */
    else{g=new THREE.Group();const wood=new THREE.MeshLambertMaterial({color:0xe2d6bc,emissive:0x2a2418});
    const body=new THREE.Mesh(new THREE.SphereGeometry(.05,10,6),wood);body.scale.set(3.4,.9,1.1);g.add(body);
    const thread=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.22,4),new THREE.MeshLambertMaterial({color:0xcfd8e8,emissive:0x303848}));thread.rotation.z=Math.PI/2;thread.rotation.y=.5;thread.position.set(.16,-.02,.06);g.add(thread);
    const l=new THREE.PointLight(0xdfe8ff,.55,2.6);l.position.set(0,.4,0);g.add(l);
    g.position.set(sp.x,(fl===2?FLOOR2_Y:0)+.05,sp.z);}g.rotation.y=(portal.seed%628)/100;dScene.add(g);
    SHUTTLE_LIE={x:sp.x,z:sp.z,floor:fl,mesh:g,seed:portal.seed,name:P.name,walk:sp.d};return SHUTTLE_LIE;}catch(e){console.warn('shuttleLay',e);return null;}}
  function shuttleNear(){const L=SHUTTLE_LIE;return !!(L&&L.mesh&&activeZoneId==='dungeon'&&currentFloor===L.floor&&Math.hypot(px-L.x,pz-L.z)<TOUCH);}
  // the first sight of it, once (called from the dungeon's frame)
  function shuttleTick(){const L=SHUTTLE_LIE;if(!L||!L.mesh||activeZoneId!=='dungeon'||currentFloor!==L.floor)return false;const st=worldState.stats||(worldState.stats={});
    if(st.shuttleSeen||Math.hypot(px-L.x,pz-L.z)>4)return false;st.shuttleSeen=1;showMsg(SHUTTLE_SAY.seen,'#c8d0e0');return true;}
  // E at it: the named action is artifactTry (takeArtifact), with the draft's log line
  function shuttleTake(){const L=SHUTTLE_LIE;if(!L)return null;const c=artifactTry('shuttle',`Took the Shuttle from the deepest room of ${L.name}.`);
    if(c.gone){if(L.mesh&&L.mesh.parent)L.mesh.parent.remove(L.mesh);SHUTTLE_LIE=null;return c;}
    if(!c.ok){showMsg(SHUTTLE_SAY.fail,'#c8d0e0');return c;}
    showMsg(SHUTTLE_SAY.take,'#c8d0e0');if(L.mesh&&L.mesh.parent)L.mesh.parent.remove(L.mesh);SHUTTLE_LIE=null;if(typeof updateHUD==='function')updateHUD();return c;}
  // S779 — the Gate-Blade (the page's Stone row): a tier-6 blade of 14 weight; while it is in your hand sprinting costs a quarter more
  function gateBladeDrawn(){return !!(EQ.weapon&&EQ.weapon.artifact==='gate_blade');}
  // S780 — Michael's 3A on #263: with the blade in hand, a locked door inside a sigil gate you have been down before opens at a
  // touch, no pick. worldState.gatesWalked (the character's: where you have been) keys each gate by its seed and is written as
  // you go down; _gateWalkedBefore is read before that write, so a gate's first visit is never one the blade opens.
  // Lair caverns and the tutorial's crypt are not sigil gates.
  let _gateWalkedBefore=false;
  function noteGateWalked(portal){_gateWalkedBefore=false;if(!portal||portal.tutorial||portal.lair||portal.lairDoor||portal.seed==null)return;
    const W=worldState.gatesWalked||(worldState.gatesWalked={});_gateWalkedBefore=!!W[portal.seed];W[portal.seed]=1;}
  function gateBladeOpens(door){return !!(door&&door.locked&&!door.open&&activeZoneId==='dungeon'&&_gateWalkedBefore&&gateBladeDrawn());}
  // the named action: the door opens as a picked one does (lpWin), and the first time says so in the draft's words
  function gateBladeOpen(door){door.open=true;if(door.mesh&&typeof dScene!=='undefined')dScene.remove(door.mesh);
    try{const map=activeMap();if(map[door.r]&&map[door.r][door.c]===5)map[door.r][door.c]=1;}catch(e){}try{sndDoorUnlock();}catch(e){}
    const st=worldState.stats||(worldState.stats={});if(!st.bladeKeyed){st.bladeKeyed=1;showMsg('The Gate-Blade goes into the lock as if it were cut for it.','#ffd700');}else showMsg('The lock gives.','#ffd700');}
  // the check: the attribute's base, plus what gear adds up to ARTIFACT_GEAR_MAX (a Fortify ring closes a small gap; no one buys Might 30)
  function artifactCheck(id){const T=ARTIFACTS[id];if(!T)return null;if(!T.check)return {ok:true,attr:null,need:0,have:0,base:0,gear:0};
    const k=T.check.attr,base=ATTRS[k]||0,gear=Math.max(0,Math.min(ARTIFACT_GEAR_MAX,(typeof attrEff==='function'?attrEff(k):base)-base));
    return {ok:base+gear>=T.check.need,attr:k,need:T.check.need,have:base+gear,base,gear};}
  function artifactItem(id){const T=ARTIFACTS[id];const it=(T.item?T.item():{name:T.name.replace(/^the /,'The '),ico:T.ico,type:'misc',weight:1,sellMult:0,buyPrice:0,desc:'One of the six things the Makers left.'});return Object.assign(it,{unique:true,artifact:id,qty:1});}
  // the named action that takes a tool from where it lies (shared state: the world row)
  function takeArtifact(id,how,logLine){const T=ARTIFACTS[id];if(!T||artifactState(id))return false;
    (worldState.artifacts||(worldState.artifacts={}))[id]={taken:true,day:dayNow(),how:how||'taken'};
    if(typeof bagAdd==='function')bagAdd(artifactItem(id));const tr=worldState.artifactTries;if(tr)delete tr[id];
    if(typeof addLog==='function')addLog(T.ico,logLine||`Took ${T.name}.`);return true;}
  // the named action that gives a tool up to its claimant: out of the bag, the stash or your hands, and the world remembers who has it
  function yieldArtifact(id,to){const T=ARTIFACTS[id],S=artifactState(id);if(!T||!S||S.yielded)return false;
    const out=L=>{const i=L.findIndex(it=>it&&it.artifact===id);if(i>=0){L.splice(i,1);return true;}return false;};
    let gone=out(BAG)||(typeof stashBag!=='undefined'&&out(stashBag));if(!gone)for(const s in EQ)if(EQ[s]&&EQ[s].artifact===id){EQ[s]=null;gone=true;break;}
    if(!gone)return false;S.yielded=to||'claimant';S.yieldDay=dayNow();if(typeof updateHUD==='function')updateHUD();return true;}
  // a try at a tool: passes and takes it, or records the try (the character's) and says nothing itself (the trial's words are its own)
  function artifactTry(id,logLine){const T=ARTIFACTS[id];if(!T||artifactState(id))return {ok:false,gone:true};const c=artifactCheck(id);
    if(c.ok){takeArtifact(id,null,logLine);return c;}
    const tr=worldState.artifactTries||(worldState.artifactTries={});tr[id]={day:dayNow(),have:c.have,n:((tr[id]&&tr[id].n)||0)+1};return c;}
  // S777 — the Wolf-Mother's Cloak (the page's Beasts row): worn, the wolves, the bears and the spiders leave you alone unless
  // you strike first. A beast you have hurt is struck for good (`_struck`), and its pack takes its part (alertPack). The cost:
  // its master lives, so the town nearest the lair loses 0.6 a day while the cloak is yours and the master alive (tickTownsDay).
  const CLOAK_BEASTS={'Wolf':1,'Dire Wolf':1,'Snow Wolf':1,'Cave Bear':1,'Spider':1};
  const CLOAK_WOLVES={'Wolf':1,'Dire Wolf':1,'Snow Wolf':1}; /* S781 — the cloak off a corpse keeps the wolves' peace only (#263 2A) */
  function beastAtPeace(e){if(!e||!EQ.back||EQ.back.artifact!=='wolf_cloak')return false;if(!(EQ.back.half?CLOAK_WOLVES:CLOAK_BEASTS)[e.baseName||e.baseType||e.name]||e.isBoss)return false;
    if(e.hp<e.maxHp)e._struck=true;return !e._struck;}
  let _cloakTown=null;
  function cloakTown(){const P=artifactPlaces().wolf_cloak;if(!P)return null;if(_cloakTown&&_cloakTown.lair===P.site)return _cloakTown.town;let best=null,bd=1e9;
    for(const t of allSites()){if(!(t.kind in BASE_P))continue;const d=Math.hypot(t.x-P.x,t.z-P.z);if(d<bd){bd=d;best=t;}}_cloakTown={lair:P.site,town:best};return best;}
  // S795 — the cloak's approved words: the first wolf that would have seen you and turns away (once; the tool's), and the two
  // rumours while the cloak, taken alive, is yours and its master lives: the road's in its town and the cells round it, the cave's
  // in its town alone
  function cloakTurnAway(e,sees){const S=artifactState('wolf_cloak');if(!S||S.turnSeen!=null||!CLOAK_WOLVES[e.baseName||e.baseType||e.name]||!sees())return false;
    S.turnSeen=dayNow();showMsg('The wolf stops, looks at you, and goes about its business.','#c8c0a8');return true;}
  function cloakRumours(site){const S=artifactState('wolf_cloak'),P=artifactPlaces().wolf_cloak;if(!S||!P||S.half||S.yielded||cloakMasterDead())return [];const ct=cloakTown();if(!ct)return [];
    const [ci,cj]=cellOf(site.x,site.z),[ti,tj]=cellOf(ct.x,ct.z);if(Math.abs(ci-ti)>1||Math.abs(cj-tj)>1)return [];
    const out=[`The road past ${P.name} is no road at all now. The carter goes round, and charges for the going round.`];
    if(ct.id===site.id)out.push("Somebody walked into that cave and walked out again with not a mark on them. The beast's been bolder since. Or we're more frightened. It comes to the same.");return out;}
  function cloakDrain(t){const S=artifactState('wolf_cloak');if(!S||S.yielded)return 0;const P=artifactPlaces().wolf_cloak;if(!P||S.half||cloakMasterDead())return 0;
    const ct=cloakTown();return ct&&ct.id===t.id?.6:0;}
  // S787 — the Gate-Blade's claimant, the Crown (the page's Stone row; the approved draft's words): the lord at the Crown's seat
  // asks while the blade is on you and not given up. *Give it to the Crown.*: 1,500 gold and the commission (Commissioner, the
  // Crown's first rank), or a service counted if already ranked, or the gold alone if another power's rank of 2 closes the Crown.
  // *I'll keep it.*: a licence (an item, unique), and the Crown takes a twentieth of every sale at a counter while the blade is on
  // you (sellItem). The licence is the tool's, the world row's (artifacts.gate_blade.licence).
  const CROWN_BLADE={ask:"Whatever comes up out of the ground in the Gatelands, the Crown was there before it. That blade has been on the rolls a hundred years as la Lame du Seuil, and the rolls never forget a thing they never saw. Two roads, and neither of them short. Give it to the Crown, and the Crown gives you fifteen hundred gold and a commission with your name on it. Or keep it under licence, and the Crown takes a twentieth of every sale you make while you carry it. I'll not choose for you. Whoever chooses for another carries both loads.",
    lic:"Bring it back when it's heavy. An offer made in this house doesn't sour like milk.",
    gaveNew:"Then the rolls are right at last, which will please the clerks more than it should. Fifteen hundred, and the commission. The Weaver keep you, Commissioner.",
    gaveRanked:"Then the rolls are right at last, which will please the clerks more than it should. Fifteen hundred, and it's counted as a service to your name. The Weaver keep you.",
    gaveSworn:"The Crown takes what's the Crown's, whoever carries it in. The fifteen hundred is yours. A commission it can't give to someone sworn elsewhere, and you'd not want it if it could.",
    keep:"Then here is the licence, and the Crown's twentieth will find you at every counter you stand at, its own or another's. It was never the blade that was dear. It's the carrying.",
    not:"The blade's not going anywhere you can't be found. Neither is the Crown."};
  function bladeLicensed(){const S=artifactState('gate_blade');return !!(S&&S.licence&&!S.yielded&&artifactCarried('gate_blade'));}
  function bladeTithe(sp){return bladeLicensed()?Math.round(sp/20):0;}
  function crownGiveBlade(){if(!yieldArtifact('gate_blade','crown'))return null;const F=fstate(),C=F.crown;const sworn=Object.keys(FACTIONS).some(o=>o!=='crown'&&F[o].rank>=2);
    for(let i=BAG.length-1;i>=0;i--)if(BAG[i]&&BAG[i].licence==='gate_blade')BAG.splice(i,1);
    gold+=1500;tallyGold(1500); /* S2982 */if(typeof updateHUD==='function')updateHUD();let k;
    if(sworn)k='gaveSworn';else if(!C.rank){C.done=Math.max(C.done,3);C.rank=1;k='gaveNew';}else{giftServices('crown',1);k='gaveRanked';} /* S790 — never past the ninth service's eve */
    if(typeof addLog==='function')addLog('🗡',`Gave the Gate-Blade to the Crown, for 1500 gold.`);return CROWN_BLADE[k];}
  function crownLicenseBlade(){const S=artifactState('gate_blade');if(!S||S.yielded||S.licence||!artifactCarried('gate_blade'))return null;S.licence={day:dayNow()};
    if(typeof bagAdd==='function')bagAdd({type:'misc',name:'Crown Licence — the Gate-Blade',ico:'📜',weight:0,qty:1,unique:true,licence:'gate_blade',sellMult:0,buyPrice:0,
      desc:`By the Crown of the Gatelands, at Coeur de Vie: licence to ${playerName} to hold the relic of the old gates entered in the Crown's rolls as la Lame du Seuil, on condition that a twentieth part of every sale made by the holder, at any counter, be paid to the Crown at that counter. Given ${gameDateLine(null,null,'date')}.`});
    return CROWN_BLADE.keep;}
  function crownBladeTopics(site){if(!site||site.id!==FACTIONS.crown.seat)return [];const S=artifactState('gate_blade');if(!S||S.yielded||!artifactCarried('gate_blade'))return [];
    const give={label:'Give it to the Crown.',quest:true,fn:()=>crownGiveBlade()||CROWN_BLADE.not};
    if(S.licence)return [{label:'The licence.',quest:true,response:CROWN_BLADE.lic,follow:[give]}];
    return [{label:'The blade from the stone.',quest:true,response:CROWN_BLADE.ask,follow:[give,{label:'I’ll keep it.',quest:true,fn:()=>crownLicenseBlade()||CROWN_BLADE.not},{label:'Not now.',response:CROWN_BLADE.not}]}];}
  // S788 — the Drowned Bell's claimant, the Compact (the page's Sea row; the approved draft's words): any Factor in Aurenne (the
  // lord of an Aurennais town or port) asks while the bell is on you and not given up. *Give it to the Compact.*: below Factor,
  // and the Compact open to you, the rank of Factor (its second); at Factor or above, a service counted; sworn to another power
  // (its rank of 2, the Standing page's rule) or closed, no rank. Each way, the cog (bellCog): with no ship, a cog at the Compact's
  // quay as its claim deeds one; a ship smaller than a cog refitted as one where she lies, or raised as one if she is on the
  // bottom; a cog or larger, the cog's worth in gold (1,300). *I'll keep it.* changes nothing: the topic stands.
  const COMPACT_BELL={ask:"Forgive me, Master. The Compact's rolls enter a bell of that size and that weight as le Reliquaire de la Marée: the reliquary of a gate the Church sealed, entered on a ship's manifest, and lost with the ship. The manifest is in the house's books still; the ship is on a rock. You will appreciate that a thing entered in the rolls is the Compact's wherever it is found, and that the Compact prefers to settle such matters by agreement rather than by any other means. The house offers a cog, entered in your name, and the rank of Factor. Or you may keep it. The rolls will record which.",
    gaveNew:"Then the manifest is closed at last, which the clerks will find more satisfying than they should. You are entered as Factor of the Compact, Master, from today.",
    gaveRanked:"Then the manifest is closed at last. It is entered as a service to the house, Master, beside your name.",
    gaveSworn:"The reliquary is received, Master, and the house is obliged. The rank the house cannot give to someone sworn elsewhere; that is not a judgment, only a clause.",
    keep:"As you wish. The rolls will show it held by you, which is a kind of agreement also. I would only observe that the sea has taken it once already, and the sea does not consider itself bound by our books.",
    not:"Of course. The offer is entered, and stands until withdrawn. It has not been withdrawn."};
  function bellFactor(site){if(!site||!(site.kind==='town'||site.kind==='port'))return false;const [ci,cj]=cellOf(site.x,site.z);return nationKeyOf(ci,cj)==='aurenne'&&lordFor(site).title==='Factor';}
  // the cog, by what you sail: the line that takes the place of *The cog is entered also.* / *The cog stands.*
  function bellCog(site){const cog=SHIP_CLASSES.cog,st=worldState.ship;
    if(!st){const L=SHIP.L,W=SHIP.W;SHIP.L=cog.L;SHIP.W=cog.W;const port=grantShip(site);if(!port){SHIP.L=L;SHIP.W=W;return null;}
      shipCfg().cls='cog';applyShipClass();shipCfg().hull=cog.hull;shipCfg().rig=100;return port.id===site.id?'The cog is at the quay here.':`The cog is at the quay at ${port.name}.`;}
    const nm=st.name||SHIP.name;
    if(shipClass().worth>=cog.worth){gold+=cog.worth;tallyGold(cog.worth); /* S2982 */if(typeof updateHUD==='function')updateHUD();if(typeof addLog==='function')addLog('⛵',`The Compact paid the cog's worth, ${cog.worth} gold.`);
      return `You keep a ship already, and a larger one. The house will pay the cog's worth instead: ${cog.worth} gold.`;}
    st.cls='cog';
    if(st.sunk){if(!st.raise){const port=allPorts().filter(p=>shoreDir(p)).sort((a,b)=>Math.hypot(a.x-st.sunk.x,a.z-st.sunk.z)-Math.hypot(b.x-st.sunk.x,b.z-st.sunk.z))[0];
        if(port)st.raise={site:port.id,due:(worldState.gameTimeAbsMinutes||0)+3*1440};}
      if(typeof addLog==='function')addLog('⛵',`The Compact is raising the ${nm} as a cog.`);return 'Your ship is on the bottom; the house has ordered her raised, a cog, in three days.';}
    st.hull=cog.hull;st.rig=100;applyShipClass();if(typeof shipBarsUI==='function')shipBarsUI();
    if(typeof addLog==='function')addLog('⛵',`The Compact refitted the ${nm} as a cog.`);return 'Your own ship will be refitted as a cog where she lies, at the house’s charge.';}
  function compactGiveBell(site){if(!yieldArtifact('drowned_bell','compact'))return null;const F=fstate(),C=F.compact;
    const sworn=C.closed||Object.keys(FACTIONS).some(o=>o!=='compact'&&F[o].rank>=2);let k;
    if(sworn)k='gaveSworn';else if(C.rank<2){C.done=Math.max(C.done,6);C.rank=2;k='gaveNew';}else{giftServices('compact',1);k='gaveRanked';} /* S790 — never past the ninth service's eve */
    if(typeof addLog==='function')addLog('🔔','Gave the Drowned Bell to the Compact.');
    const cog=bellCog(site);return COMPACT_BELL[k]+' '+(cog||(sworn?'The cog stands.':'The cog is entered also.'));}
  function compactBellTopics(site){if(!bellFactor(site))return [];const S=artifactState('drowned_bell');if(!S||S.yielded||!artifactCarried('drowned_bell'))return [];
    return [{label:'The bell.',response:COMPACT_BELL.ask,follow:[{label:'Give it to the Compact.',quest:true,fn:()=>compactGiveBell(site)||COMPACT_BELL.not},
      {label:'I’ll keep it.',response:COMPACT_BELL.keep},{label:'Not now.',response:COMPACT_BELL.not}]}];}
  // S789 — the cloak's claimant, the Fighters' Guild (the page's Beasts row; the approved draft's words): any Fighters' Guild
  // head asks while the cloak is on you, taken alive (not the corpse's), and its master lives. *I'll take the contract.* posts a
  // contract on the master as the Guild's beast contract is posted (its pay as a beast's: 100 + 50 a tier + up to 39, drawn on
  // the contract's id), done when the cavern's master is dead (cloakMasterDead) and turned in with the Guild's own lines.
  const CLOAK_GUILD={ask:{gatelander:"That's no cloak you bought at a fair. And the master of ${lair} is still breathing, I'd say, or you'd not be standing here in it. ${town} is paying for your quiet road with its own: the carts go round, and a town the carts go round goes thin. The Guild will pay ${fee} for the beast dead. A kindness done with a knife is a kindness yet.",
      markman:"Took that off a live one, aye? Thought so. Brave. Daft, but brave. ${town}'s bleeding for it. Carts go round, the market's empty. Guild pays ${fee} for the thing dead. Your call.",
      aurennais:"That cloak, Master, is from no loom I know, and since you are standing here, I take it its former keeper is alive. The arrangement has a third party, if I may: ${town}, whose road is closed while the beast lives, and whose ledger shows it. The Guild will pay ${fee} for the beast's death, on proof. You are under no obligation, naturally. The town is under one regardless.",
      oldblood:"Brat na Máthar. You walked in and walked out. Few could. The beast lives, and ${town} pays for it. The Guild pays ${fee} for its death. The cloak will be less, after."},
    take:{gatelander:"Then it's on the board with your name beside it. Go gently in. It knows you.",markman:"Good. Bring back something to show for it.",aurennais:"Entered, Master. The fee on proof, as with any contract.",oldblood:"It will know you. It will not understand."},
    not:{gatelander:"Then it's your road and theirs both. The board will be here when the weather turns.",markman:"Your call. I said so.",aurennais:"As you wish. The offer is not withdrawn; it is only not accepted.",oldblood:"Then wear it well."}};
  const CLOAK_CONTRACT='guild_f:cloak';
  function cloakContractFee(){const tier=Math.floor(gstate().guild_f.done/3);return 100+tier*50+Math.floor(seededRng('task',CLOAK_CONTRACT)()*40);}
  function cloakGuildTopics(site,gp){const S=artifactState('wolf_cloak'),P=artifactPlaces().wolf_cloak;if(!S||!P||S.yielded||S.half||!artifactCarried('wolf_cloak')||cloakMasterDead())return [];
    const A=gstate().guild_f.active;if(A&&A.kind==='cloak')return [];const p=CLOAK_GUILD.ask[gp]?gp:'markman',town=(cloakTown()||{}).name||'the town',fee=cloakContractFee();
    const say=CLOAK_GUILD.ask[p].replace('${lair}',P.name).replace('${town}',town).replace('${fee}',fee);
    return [{label:'The grey cloak.',response:say,follow:[{label:'I’ll take the contract.',quest:true,fn:()=>cloakContract(site,p,fee)},{label:'Not that one.',response:CLOAK_GUILD.not[p]}]}];}
  // the named action: the contract goes on the board as the Guild's active task (offer's own refusal while another is owed)
  function cloakContract(site,p,fee){const st=gstate().guild_f;if(st.active)return (OWE_LINES[p]||OWE_LINES.markman)(st.active.short,progressLine(st.active));const P=artifactPlaces().wolf_cloak;
    const t={id:CLOAK_CONTRACT,g:'guild_f',kind:'cloak',x:P.x,z:P.z,gold:fee,desc:`The master of ${P.name}, the beast that slept on the grey cloak. Kill it.`,short:`The master of ${P.name}`};
    st.active=t;if(typeof addLog==='function')addLog('📜',`${GUILD_DEF.guild_f.name}: ${t.short}.`);qJournal(t,'accept',t.desc);showMsg(`New task: ${t.short}`,'#e8d8a0');return CLOAK_GUILD.take[p];}
  // S790 — services a claimant enters for a tool (the Crown's, the Compact's, the Church's): counted as served, but never past
  // the eve of the power's ninth service, which is played (its finale names the third rank and starts the war: warFromFaction).
  // A rank already at the top takes them as they come. Returns the rank's name if it rose.
  function giftServices(k,n){const C=fstate()[k];if(C.rank>=3){C.done+=n;return null;}const r0=C.rank;
    C.done=Math.min(C.done+n,Math.max(C.done,8));C.rank=Math.max(r0,Math.min(2,Math.floor(C.done/3)));
    if(C.rank>r0){const nm=FACTIONS[k].ranks[C.rank-1];if(typeof addLog==='function')addLog('🏛',`${FACTIONS[k].name.replace(/^the /,'The ')}: named ${nm}.`);return nm;}return null;}
  // S790 — the Shuttle's claimant, the Church (the page's Weaver row; the approved draft's words): the Prior at the Compact's
  // seat asks while the Shuttle is on you and not given up. *Give it to the Church.*: three services entered with the Compact
  // (giftServices), or none if you are sworn elsewhere (another power's rank of 2, or the Compact closed); either way the letter
  // to the Royal Herald is written (artifacts.shuttle.herald, for Aldwyn's thanks). A priest anywhere points the way.
  const CHURCH_SHUTTLE={ask:"I will be candid with you, Master, since candour is cheaper than the alternative. The Church enters that object as la Navette, and it has been on our books as lost for longer than the Compact has kept books. It finds the stones no one has read. The Church holds that the Weaver's work is to be kept, not read, and that a thing which finds the unread stones is an invitation, and an invitation is half an act. We would have it under seal in the cathedral, where it invites no one. In return the Compact will enter three services to your name, and I will write to the Royal Herald at Ironhaven, who has asked the Church for the same thing in other words for many years. Or you may keep it, and the Church will pray for you, which you may count as you please.",
    gave:"Received, and entered: three services to your name, Master, and a letter to the Herald by tonight's post. It will be under seal before the bells. The Church is in your debt, which it records.",
    gaveSworn:"Received. The services the Compact cannot enter to someone sworn elsewhere; that is a clause, not a sentiment. The letter to the Herald I can write, and will. It will be under seal before the bells.",
    keep:"Then I will not argue the point; arguing with a free man is a contract with no consideration. I would ask only this: when it leans, ask yourself who is being led, and by whom.",
    not:"The offer stands, Master. The Church is accustomed to waiting. It has had practice.",
    priest:{gatelander:"There's a thing in your pack the Prior in Aurenne would cross the sea for, and I'd not say that of many things. Take it to her, or don't. But don't bring it in here.",
      markman:"That's the Church's business, not mine. The Prior's in Aurenne. Take it there or don't.",
      aurennais:"That object is the Prior's concern, Master, at ${seat}, and not this house's. I would take it to her. I would not keep it.",
      oldblood:"Spól an Fhíodóra. Put it back, or give it to the ones who will shut it in. Do not use it."}};
  function shuttleOffered(){const S=artifactState('shuttle');return !!(S&&!S.yielded&&artifactCarried('shuttle'));}
  function churchGiveShuttle(site){if(!yieldArtifact('shuttle','church'))return null;const F=fstate(),C=F.compact;
    const sworn=C.closed||Object.keys(FACTIONS).some(o=>o!=='compact'&&F[o].rank>=2);if(!sworn)giftServices('compact',3);
    artifactState('shuttle').herald=dayNow();if(typeof addLog==='function')addLog('🧵',`Gave the Shuttle to the Church at ${site.name}.`);
    return sworn?CHURCH_SHUTTLE.gaveSworn:CHURCH_SHUTTLE.gave;}
  function churchShuttleTopics(site){if(!site||!shuttleOffered())return [];anchoredPlaces();if(site.id!==FACTIONS.compact.seat)return [];
    return [{label:'The shuttle.',response:CHURCH_SHUTTLE.ask,follow:[{label:'Give it to the Church.',quest:true,fn:()=>churchGiveShuttle(site)||CHURCH_SHUTTLE.not},
      {label:'I’ll keep it.',response:CHURCH_SHUTTLE.keep},{label:'Not now.',response:CHURCH_SHUTTLE.not}]}];}
  // the priests' pointer, in the church's people's words; the Prior's pronoun follows the seat's lord
  function shuttlePriestTopics(def){if(!shuttleOffered())return [];anchoredPlaces();const seat=FACTIONS.compact.seat&&siteAnywhere(FACTIONS.compact.seat);if(!seat)return [];
    const p=CHURCH_SHUTTLE.priest[def&&def.people]?def.people:'gatelander';let say=CHURCH_SHUTTLE.priest[p].replace('${seat}',seat.name);if(!lordFor(seat).female)say=say.replace(/ to her\b/g,' to him');
    return [{label:'The shuttle.',response:say}];}
  // S792 — the hermit and the altars (the approved draft, *The Makers' Things*, §§2–3): every camp's hermit is Old Blood (§3.3)
  // and has a folder on the six tools. An entry is there while its tool lies where it was left (its place known: the bell, the
  // ring and the Shuttle have none until their trials are built, so they are not offered), or answers *Gone* once it is taken by
  // anyone; the seventh is always there. At a shrine whose god's tool is still untaken, the first prayer there logs the name cut
  // under the altar (worldState.shrineVerse, the shrine's, the world row).
  const MAKERS_HERMIT={ask:'Six things. One for each of the six with a shrine. Ask by name.',none:'Nothing is left lying. Everything the makers left is carried now. That has not been true for a long time.',
    gone:'Gone from where it lay. You know where. Or someone does.',seventh:'The Guest has none. You do not leave a tool for a guest. You leave the door off the latch.',
    rows:[['gate_blade','The Stone’s?',(P,d)=>`Eochair na Cloiche. You would say a sword. It stands in a stone by ${P.name}, ${d} of here, where anyone may look at it. Few can take it.`],
      ['drowned_bell','The Sea’s?',(P,d)=>`Clog na Mara. A bell. It hangs in a wreck on a rock the sea owns twice a day, ${d} of here. Go when she has let go of it.`],
      ['sundial_ring','The Sky’s?',(P,d)=>`Fáinne an Lae. A ring, on the cairn at the top of ${P.name}. It is read at noon, under a clear sky, by whoever climbed fast enough to be there.`],
      ['wolf_cloak','The Beasts’?',(P,d)=>`Brat na Máthar. The Mother's mantle. The master of ${P.name} sleeps on it. All her children lie down on it, and none of them knows why.`],
      ['waylamp','The Hearth’s?',()=>'Lóchrann an Teallaigh. A lantern. It goes from inn to inn and the weather does not put it out. A theft does.'],
      ['shuttle','The Weaver’s?',(P,d)=>`Spól an Fhíodóra. A shuttle. It is in the deepest room of ${P.name}. It shows where the unread stones are. Reading costs. It will cost you.`]]};
  // S796 — a hermit gives the way only to a tool that can be had where it lies today: the cloak (its cavern's master, whose
  // corpse gives it up, Session 781) and the lamp (its inn, Session 783); and since S797 the Shuttle (its gate's deepest room).
  // The blade's stone, the bell's wreck and the ring's cairn wait for their trials and props; each trial's session adds its tool here.
  const MAKER_REACHABLE={wolf_cloak:1,waylamp:1,shuttle:1,sundial_ring:1,drowned_bell:1,gate_blade:1}; /* S797 — the Shuttle's room; S800 — the ring's cairn; S801 — the bell's wreck; S802 — the blade's stone */
  // the lamp lies where it was left while it hangs over an inn's door (never taken, or given back to an inn)
  function makerLies(id){const S=artifactState(id);return !S||(id==='waylamp'&&S.yielded==='inn');}
  function hermitMakersTopics(site){const P=artifactPlaces();const all=MAKERS_HERMIT.rows.every(([id])=>!makerLies(id));const follow=[];
    for(const [id,label,say] of MAKERS_HERMIT.rows){if(!makerLies(id)){follow.push({label,response:MAKERS_HERMIT.gone});continue;}
      const at=P[id];if(!MAKER_REACHABLE[id]||(!at&&id!=='waylamp'))continue;follow.push({label,response:say(at,at?compassWord(at.x-site.x,at.z-site.z):'')});}
    follow.push({label:'And the seventh?',response:MAKERS_HERMIT.seventh});
    return [{label:'Did the makers leave anything behind?',folder:true,response:all?MAKERS_HERMIT.none:MAKERS_HERMIT.ask,follow}];}
  const ALTAR_VERSE={cloch:'Eochair na Cloiche. The Stone’s key.',muir:'Clog na Mara. The Sea’s bell.',speir:'Fáinne an Lae. The ring of the day.',beithigh:'Brat na Máthar. The Mother’s mantle.',teallach:'Lóchrann an Teallaigh. The Hearth’s lantern.',fiodoir:'Spól an Fhíodóra. The Weaver’s shuttle.'};
  function altarVerse(S){if(!S||!S.god)return false;const id=Object.keys(ARTIFACTS).find(k=>ARTIFACTS[k].god===S.god.key);if(!id||!makerLies(id))return false;
    const V=worldState.shrineVerse||(worldState.shrineVerse={});if(V[S.site.id])return false;V[S.site.id]=1;
    if(typeof addLog==='function')addLog('⛩',`Cut under the altar’s lip, older than the rest: ${ALTAR_VERSE[S.god.key]}`);return true;}
  // S786 — the Noon Ring (the page's Sky row, in the approved draft's words): used from the bag, once a game-day, it turns the
  // weather in the open world, clear to rain or rain to clear (through the weather's own shift, as devWeather does); any other
  // sky, or under a roof, it does not turn. The cost: carried in a storm, one lightning flash in three comes down close to you
  // (the draft's line the first time, a log line after; no harm is done, the page names none). The day it last turned is the
  // tool's, the world row's (artifacts.sundial_ring.turned).
  function noonRingCarried(){return artifactCarried('sundial_ring');}
  function ringSay(t){showMsg(t,'#f0d890');if(typeof addLog==='function')addLog('☀',t);return t;}
  function noonRingTurn(){const S=artifactState('sundial_ring');if(!S||!noonRingCarried())return null;
    const outside=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());const sky=WX.next!==WX.type?WX.next:WX.type;
    if(!outside||(sky!=='clear'&&sky!=='rain'))return ringSay('The ring does not turn under this sky.');
    if(S.turned===dayNow())return ringSay('The ring will not turn again today.');
    S.turned=dayNow();WX.next=sky==='clear'?'rain':'clear';WX.ahead=null;WX.k=0;WX.timer=Math.max(WX.timer||0,240);
    return ringSay(sky==='clear'?'You turn the ring a quarter on your finger. By the time you look up, the sky has begun to close.':'You turn the ring back. The rain thins and stops, and the light comes through as if it had only been waiting.');}
  // a storm's flash (the weather tick's lightning): with the ring on you, one in three is close. Cosmetic, so Math.random.
  function noonRingFlash(){if(!noonRingCarried()||Math.random()>=1/3)return false;const st=worldState.stats||(worldState.stats={});
    if(!st.ringStruck){st.ringStruck=1;showMsg('Lightning comes down a stone’s throw from you. The ring is warm.','#f0e0a0');}else if(typeof addLog==='function')addLog('⚡','Lightning, close.');return true;}
  // S802 — the Gate-Blade's trial (the page's Stone row; the approved draft's first run, §5): the blade stands in a standing stone
  // outside its ruined gate (artifactPlaces().gate_blade, picked from the seed in Session 776). The stone stands outside the
  // compound's gate on open ground (S993; it was 8 to 18 units from the door, inside the ring), the first spot clear of every solid
  // (bladeStoneSpot), found once the gate's cell is loaded and its compound built. The first time you come within ten
  // units, the draft's line, once (the character's: stats.bladeSeen). E within 1.8 takes hold of the hilt: Might 30, the base
  // plus at most 2 from gear (artifactTry); short of it, one of the draft's three lines by how short, each logged with 🗝, costing
  // nothing and kept for the Journal. Taken, the stone stays, and E at it says what is left. The stone and the hilt are the
  // look builder's prop (bladeStoneProp, Session 1360). The stone is not solid.
  const BLADE_SAY={seen:'A blade stands in a stone to a hand’s breadth below its guard. The stone has grown round it, the way bark grows round a nail.',
    weak:'You might as well pull at the hill. The stone does not move.',mid:'The stone does not move. Not yet.',near:'Something gives: a grain of grit, no more. Not yet.',
    take:'It comes out of the stone the way a key comes out of a lock: all at once, after nothing.',
    after:'An empty slot in a standing stone. Looked at end on, it is the shape of a key.'};
  const BLADE_REACH=1.8;let BLADE_STONE=null,_bladeT=0;
  // S993 — the critic's s632: the stone stood 8 to 18 from the gate's keep door, inside the compound's ring (radius 27 round the
  // door's 4 m south, its gate on +z). The draft puts it *outside a ruined gate, plainly visible from its road*: it now stands
  // 31 to 41 from the ring's centre, on bearings fanned out from the compound's gate (never square on it, where the spur runs),
  // clear of every solid, nearest the gate first. Nothing read depends on what has loaded but the compound's own walls. Read from where the gate is built (dungeonWorldPos).
  function bladeStoneSpot(P){const W=(typeof dungeonWorldPos!=='undefined'&&dungeonWorldPos[P.door])||P;const cx=W.x,cz=W.z+4;
    for(let d=31;d<=41;d+=2)for(let k=1;k<=16;k++){const a=Math.PI/2+(k%2?1:-1)*(.12+Math.ceil(k/2)*.12),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;let ok=worldH(x,z)>SEA_Y+.5;
      for(let q=0;q<8&&ok;q++)if(solidAt(x+Math.cos(q/8*Math.PI*2)*1.4,z+Math.sin(q/8*Math.PI*2)*1.4)||solidAt(x,z))ok=false;
      if(ok)return {x,z,y:worldH(x,z)};}
    return null;}
  function bladeStoneBuild(P){const sp=bladeStoneSpot(P);if(!sp)return null;
    if(typeof bladeStoneProp==='function'){const S=bladeStoneProp(),g=S.group;g.position.set(sp.x,sp.y-.05,sp.z);g.rotation.y=Math.atan2(P.x-sp.x,P.z-sp.z);sc.add(g);return {x:sp.x,z:sp.z,door:P.door,name:P.name,mesh:g,hilt:S.hilt,slot:S.slot};} /* S1360 — the look builder's prop (82-world-structures.js) */
    const g=new THREE.Group();
    const stone=new THREE.Mesh(new THREE.BoxGeometry(.95,1.1,.62),new THREE.MeshLambertMaterial({color:0x7d7a72}));stone.position.y=.5; /* S993 — 1.1 m, the critic's s632: the hilt at waist to chest, not over the eye */stone.rotation.z=.04;g.add(stone);
    const hilt=new THREE.Group();const iron=new THREE.MeshLambertMaterial({color:0x6c7078,emissive:0x101216}),leather=new THREE.MeshLambertMaterial({color:0x3a2616});
    const blade=new THREE.Mesh(new THREE.BoxGeometry(.06,.12,.012),iron);blade.position.y=.06;hilt.add(blade);
    const guard=new THREE.Mesh(new THREE.BoxGeometry(.32,.04,.05),iron);guard.position.y=.14;hilt.add(guard);
    const grip=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.24,6),leather);grip.position.y=.28;hilt.add(grip);
    const pommel=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),iron);pommel.position.y=.42;hilt.add(pommel);
    hilt.position.y=1.0;g.add(hilt);g.position.set(sp.x,sp.y-.05,sp.z);g.rotation.y=Math.atan2(P.x-sp.x,P.z-sp.z);sc.add(g);
    return {x:sp.x,z:sp.z,door:P.door,name:P.name,mesh:g,hilt};}
  function bladeStoneDrop(){if(BLADE_STONE&&BLADE_STONE.mesh&&BLADE_STONE.mesh.parent)BLADE_STONE.mesh.parent.remove(BLADE_STONE.mesh);BLADE_STONE=null;}
  // once a second from the loop: the stone is built while the gate's cell is loaded and you are within 300 units; the first sight
  function tickBladeStone(force){const t=performance.now();if(!force&&t-_bladeT<1000)return;_bladeT=t;
    if(activeZoneId!=='world'||!sc){bladeStoneDrop();return;}const P=artifactPlaces().gate_blade;if(!P)return;
    if(Math.hypot(px-P.x,pz-P.z)>=300||!LOADED.has(cellKey(...cellOf(P.x,P.z)))){if(BLADE_STONE)bladeStoneDrop();return;}
    if(!BLADE_STONE||BLADE_STONE.door!==P.door||!BLADE_STONE.mesh.parent){bladeStoneDrop();BLADE_STONE=bladeStoneBuild(P);}
    const B=BLADE_STONE;if(!B)return;B.hilt.visible=!artifactState('gate_blade');if(B.slot)B.slot.visible=!B.hilt.visible;
    if(typeof isInterior==='function'&&isInterior())return;const st=worldState.stats||(worldState.stats={});
    if(!st.bladeSeen&&!artifactState('gate_blade')&&Math.hypot(px-B.x,pz-B.z)<10){st.bladeSeen=1;showMsgLong(BLADE_SAY.seen,'#c8c0a8');}}
  function bladeStoneNear(){const B=BLADE_STONE;return !!(B&&B.mesh&&B.mesh.parent&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())&&Math.hypot(px-B.x,pz-B.z)<BLADE_REACH);}
  function bladeStonePrompt(){if(!bladeStoneNear())return null;return artifactState('gate_blade')?"Press 'E' to look at the stone":"Press 'E' to take hold of the hilt";}
  // E at the stone: the named action is artifactTry, with the draft's log line; short of Might 30, the draft's line by how short
  function bladeStoneUse(){const B=BLADE_STONE;if(!B)return null;if(artifactState('gate_blade')){showMsg(BLADE_SAY.after,'#c8c0a8');return {gone:true};}
    const c=artifactTry('gate_blade',`Took the Gate-Blade from the stone by ${B.name}.`);
    if(!c.ok){const t=c.have<20?BLADE_SAY.weak:c.have<27?BLADE_SAY.mid:BLADE_SAY.near;showMsg(t,'#c8c0a8');if(typeof addLog==='function')addLog('🗝',t);return c;}
    showMsg(BLADE_SAY.take,'#c8c0a8');B.hilt.visible=false;if(B.slot)B.slot.visible=true;if(typeof updateHUD==='function')updateHUD();return c;}
  // S801 — the Drowned Bell's trial (the page's Sea row; the approved draft's second run, §2): the bell hangs from the last beam
  // of a wreck on a rock off a home-island port (artifactPlaces().drowned_bell, picked from the seed as the others are: a port,
  // then a point of open sea 50 to 140 units off it by the bare land mask, seaBare, which reads no loaded state). The sea does
  // not rise and fall in the world, so the wreck does: at high tide it sits low and only the mast stands out of the water; at
  // low tide (isTideOut, hours 0–6 and 12–18) the ribs and the beam are out, eased over half an hour either side of the turn.
  // The first time you come within forty units, the draft's line for the tide, once (the character's: stats.bellSeen), and the
  // Journal's *Things not yet yours* takes its line from then. At low tide, within 2.6 of the bell, *Press 'E' to take the bell*;
  // at high tide E at the mast says the sea has it. Taken (takeArtifact: the bell has no check), the bell goes from the beam and
  // the wreck stays; at low tide E there says what is left. Rock, hull, mast and bell are a placeholder: the look builder's
  // prop is owed. Nothing of it is solid.
  const BELL_SAY={seenHigh:'A mast stands up out of the sea off the rock, and the water runs over everything below it.',
    seenLow:'The sea has drawn back off a rock and left a wreck on it, ribs and a mast and green weed. Something hangs from the last beam.',
    high:'The sea has it now. It gives it back twice a day.',
    take:'The bell comes off its beam green to the lip. You knock it on the ribs getting it out, and it does not ring.',
    after:'An empty beam, and a bright ring of wood where something hung for a long time.'};
  const BELL_REACH=2.6,BELL_MAST_REACH=3.2,BELL_HIGH_DY=-2.4;let BELL_WRECK=null,_bellT=0;
  function bellSpot(t){const [ci,cj]=cellOf(t.x,t.z);const c=getCell(ci,cj);const isl=c&&c.islets;const out=[];
    for(let a=0;a<24;a++){const ca=Math.cos(a/24*Math.PI*2),sa=Math.sin(a/24*Math.PI*2);
      for(let d=50;d<=140;d+=10){const x=t.x+ca*d,z=t.z+sa*d;if(seaBare(x,z,isl)<.98)continue;
        let open=true;for(let k=0;k<8&&open;k++){if(seaBare(x+Math.cos(k/8*Math.PI*2)*14,z+Math.sin(k/8*Math.PI*2)*14,isl)<.9)open=false;}
        if(open){out.push({x,z,d});break;}}}
    return out;}
  // how far out the tide is, 0 (high) to 1 (low), eased over half an hour either side of each turn (cosmetic: the rule is isTideOut)
  function bellLowness(){const ph=(gameHour()%24)%12,k=v=>Math.max(0,Math.min(1,v));return ph<9?k(Math.min(ph+.5,6.5-ph)):k(ph-11.5);}
  function bellWreckBuild(P){const g=new THREE.Group();const y0=worldH(P.x,P.z);
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(3.2,1),new THREE.MeshLambertMaterial({color:0x5a5650}));rock.scale.set(1.3,Math.max(1,(SEA_Y-y0)/3.2+.4),1);
    rock.position.y=-.4-rock.scale.y*3.2;g.add(rock);
    const hull=new THREE.Mesh(wreckGeo(pRng(pHash('bell|'+P.port))),VC_MAT);hull.position.y=-.35;hull.rotation.y=(P.x*7%628)/100;g.add(hull);
    const wood=new THREE.MeshLambertMaterial({color:0x3a2a18});
    const mast=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,6.4,7),wood);mast.position.set(0,2.6,0);g.add(mast);
    const beam=new THREE.Mesh(new THREE.BoxGeometry(2.2,.16,.16),wood);beam.position.set(.9,1.9,0);g.add(beam);
    const bell=new THREE.Group();const bronze=new THREE.MeshLambertMaterial({color:0x5f7a5a,emissive:0x0c140c});
    const cup=new THREE.Mesh(new THREE.CylinderGeometry(.09,.2,.3,10,1,true),bronze);cup.material.side=THREE.DoubleSide;bell.add(cup);
    const top=new THREE.Mesh(new THREE.SphereGeometry(.09,8,5),bronze);top.position.y=.15;bell.add(top);bell.position.set(1.8,1.6,0);g.add(bell);
    g.position.set(P.x,SEA_Y+BELL_HIGH_DY,P.z);sc.add(g);
    return {x:P.x,z:P.z,port:P.port,coast:P.coast,mesh:g,bell,bx:1.8,y0};}
  function bellWreckDrop(){if(BELL_WRECK&&BELL_WRECK.mesh&&BELL_WRECK.mesh.parent)BELL_WRECK.mesh.parent.remove(BELL_WRECK.mesh);BELL_WRECK=null;}
  // where the bell hangs in the world (its beam turns with the group)
  function bellPos(){const W=BELL_WRECK;if(!W)return null;const v=new THREE.Vector3();W.bell.getWorldPosition(v);return v;}
  function bellNoteSeen(){const tr=worldState.artifactTries||(worldState.artifactTries={});if(!tr.drowned_bell)tr.drowned_bell={day:dayNow(),have:0,n:0};}
  // once a second from the loop: the wreck is built while you are within 400 units in the world, set by the tide; the first sight
  function tickBellWreck(force){const t=performance.now();if(!force&&t-_bellT<1000)return;_bellT=t;
    if(activeZoneId!=='world'||!sc){bellWreckDrop();return;}const P=artifactPlaces().drowned_bell;if(!P)return;
    if(Math.hypot(px-P.x,pz-P.z)>=400||!getCell(...cellOf(P.x,P.z))){if(BELL_WRECK)bellWreckDrop();return;}
    if(!BELL_WRECK||BELL_WRECK.port!==P.port||!BELL_WRECK.mesh.parent){bellWreckDrop();BELL_WRECK=bellWreckBuild(P);}
    const W=BELL_WRECK;W.mesh.position.y=SEA_Y+BELL_HIGH_DY*(1-bellLowness());W.bell.visible=!artifactState('drowned_bell');
    if(typeof isInterior==='function'&&isInterior())return;const st=worldState.stats||(worldState.stats={});
    if(!st.bellSeen&&!artifactState('drowned_bell')&&Math.hypot(px-W.x,pz-W.z)<40){st.bellSeen=1;bellNoteSeen();showMsgLong(isTideOut()?BELL_SAY.seenLow:BELL_SAY.seenHigh,'#a8c8d8');}}
  function bellOut(){return !!(BELL_WRECK&&BELL_WRECK.mesh&&BELL_WRECK.mesh.parent&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior()));}
  function bellAtBeam(){if(!bellOut())return false;const b=bellPos();return Math.hypot(px-b.x,pz-b.z)<BELL_REACH;}
  function bellAtMast(){return bellOut()&&Math.hypot(px-BELL_WRECK.x,pz-BELL_WRECK.z)<BELL_MAST_REACH;}
  function bellWreckNear(){return isTideOut()?bellAtBeam()||bellAtMast():bellAtMast()&&!artifactState('drowned_bell');}
  function bellWreckPrompt(){if(!isTideOut()||!(bellAtBeam()||bellAtMast()))return null;return artifactState('drowned_bell')?"Press 'E' to look at the wreck":"Press 'E' to take the bell";}
  // E at the wreck: at high tide the sea has it; at low tide the named action is takeArtifact, with the draft's log line
  function bellWreckUse(){const W=BELL_WRECK;if(!W)return null;const S=artifactState('drowned_bell');
    if(!isTideOut()){if(S)return null;bellNoteSeen();const tr=worldState.artifactTries.drowned_bell;tr.n=(tr.n||0)+1;tr.day=dayNow();showMsg(BELL_SAY.high,'#a8c8d8');return {ok:false,why:'tide'};}
    if(S){showMsg(BELL_SAY.after,'#a8c8d8');return {gone:true};}
    if(!takeArtifact('drowned_bell',null,`Took the Drowned Bell from the wreck off ${W.coast}.`))return null;
    showMsg(BELL_SAY.take,'#a8c8d8');W.bell.visible=false;if(typeof updateHUD==='function')updateHUD();return {ok:true};}
  // S800 — the Noon Ring's trial (the page's Sky row; the approved draft's second run, §4): the ring lies on a cairn at the top
  // of a home-island peak (artifactPlaces().sundial_ring, picked from the seed as the others are). The cairn stands on the
  // highest ground within 24 units of the peak's centre, found once its cell is loaded (the peak's rise is in the terrain only
  // then). The first time you come within ten units of it, the draft's line, once (the character's: stats.ringSeen). E within 2.2
  // tries it, the draft's order: the hour (noon is the game's hour 12, 12:00 to 12:59, the sundial's hour), then the sky (clear
  // only), then Swiftness 30 (artifactTry: the base, plus at most 2 from gear). Every failure costs nothing and is kept for the
  // Journal's *Things not yet yours*. Taken, the cairn stays, and E at it says what is left. The cairn and the ring are the
  // look builder's prop (ringCairnProp, Session 1372). The cairn is not solid.
  const RING_SAY={seen:'A cairn at the top of the world, and on its top stone a ring of gold in a hollow worn to fit it. A line is cut across the stone, and the cairn’s shadow lies on it.',
    hour:'The ring will not lift. The light is wrong for it.',sky:'Noon, and no sun to read it by. The ring stays where it is.',
    swift:'The cairn’s shadow is already off the line by the time your hand is on the stone. Not yet.',
    take:'At noon the cairn has no shadow, and the ring is only a ring. It comes up into your hand.',
    after:'An empty hollow in the top stone, and a line no shadow reaches at noon.'};
  const RING_NOON=12,RING_REACH=2.2;let RING_CAIRN=null,_ringT=0;
  function ringCairnSpot(P){let best=null;for(let dx=-24;dx<=24;dx+=3)for(let dz=-24;dz<=24;dz+=3){if(dx*dx+dz*dz>24*24)continue;const x=P.x+dx,z=P.z+dz,h=worldH(x,z);if(!best||h>best.y)best={x,z,y:h};}return best;}
  function ringCairnBuild(P){const sp=ringCairnSpot(P);if(!sp)return null;
    if(typeof ringCairnProp==='function'){const S=ringCairnProp(sp.x,sp.z),g=S.group;g.position.set(sp.x,meshH(sp.x,sp.z),sp.z);sc.add(g);return {x:sp.x,z:sp.z,y:sp.y,mesh:g,ring:S.ring,peak:P.peak,name:P.name};} /* S1372 — the look builder's prop (82-world-structures.js) */
    const g=new THREE.Group();const stone=new THREE.MeshLambertMaterial({color:0x8a8780});
    [[.62,.0,0],[.5,.42,.4],[.4,.78,1.1],[.3,1.06,2.0]].forEach(([r,y,a])=>{const m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),stone);m.scale.y=.6;m.position.y=y+r*.3;m.rotation.y=a;g.add(m);});
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.06,.016,6,14),new THREE.MeshLambertMaterial({color:0xe8c050,emissive:0x3a2a08}));ring.rotation.x=Math.PI/2;ring.position.y=1.42;g.add(ring);
    g.position.set(sp.x,sp.y-.1,sp.z);sc.add(g);return {x:sp.x,z:sp.z,y:sp.y,mesh:g,ring,peak:P.peak,name:P.name};}
  function ringCairnDrop(){if(RING_CAIRN&&RING_CAIRN.mesh&&RING_CAIRN.mesh.parent)RING_CAIRN.mesh.parent.remove(RING_CAIRN.mesh);RING_CAIRN=null;}
  // once a second from the loop: the cairn is built while its peak's cell is loaded and you are within 400 units; the first sight
  function tickRingCairn(force){const t=performance.now();if(!force&&t-_ringT<1000)return;_ringT=t;
    if(activeZoneId!=='world'||!sc){ringCairnDrop();return;}const P=artifactPlaces().sundial_ring;if(!P)return;
    const loaded=PEAKS.some(p=>p.id===P.peak),near=Math.hypot(px-P.x,pz-P.z)<400;
    if(!loaded||!near){if(RING_CAIRN)ringCairnDrop();return;}
    if(!RING_CAIRN||RING_CAIRN.peak!==P.peak||!RING_CAIRN.mesh.parent){ringCairnDrop();RING_CAIRN=ringCairnBuild(P);}
    const C=RING_CAIRN;if(!C)return;if(C.ring)C.ring.visible=!artifactState('sundial_ring');
    if(typeof isInterior==='function'&&isInterior())return;const st=worldState.stats||(worldState.stats={});
    if(!st.ringSeen&&!artifactState('sundial_ring')&&Math.hypot(px-C.x,pz-C.z)<10){st.ringSeen=1;showMsgLong(RING_SAY.seen,'#f0d890');}}
  function ringCairnNear(){const C=RING_CAIRN;return !!(C&&C.mesh&&C.mesh.parent&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())&&Math.hypot(px-C.x,pz-C.z)<RING_REACH);}
  function ringCairnPrompt(){if(!ringCairnNear())return null;return artifactState('sundial_ring')?"Press 'E' to look at the cairn":"Press 'E' to take the ring";}
  // E at the cairn: the hour, then the sky, then Swiftness (the named action is artifactTry, with the draft's log line)
  function ringCairnUse(){const C=RING_CAIRN;if(!C)return null;if(artifactState('sundial_ring')){showMsg(RING_SAY.after,'#f0d890');return {gone:true};}
    const say=t=>{showMsg(t,'#f0d890');if(typeof addLog==='function')addLog('☀',t);};
    const noteTry=()=>{const c=artifactCheck('sundial_ring');const tr=worldState.artifactTries||(worldState.artifactTries={});tr.sundial_ring={day:dayNow(),have:c.have,n:((tr.sundial_ring&&tr.sundial_ring.n)||0)+1};};
    if(Math.floor(gameHour())!==RING_NOON){noteTry();say(RING_SAY.hour);return {ok:false,why:'hour'};}
    if(WX.type!=='clear'){noteTry();say(RING_SAY.sky);return {ok:false,why:'sky'};}
    const c=artifactTry('sundial_ring',`Took the Noon Ring from the cairn on ${C.name}.`);
    if(!c.ok){say(RING_SAY.swift);return Object.assign({why:'swift'},c);}
    showMsg(RING_SAY.take,'#f0d890');if(C.ring)C.ring.visible=false;if(typeof updateHUD==='function')updateHUD();return c;}
  // S783 — the Waylamp (the page's Hearth row, in the approved draft's words): it hangs over the first inn of a home-island town
  // (artifactPlaces). The trial: carry it lit into the inns of five other towns with no crime on your account; each innkeeper trims
  // it (*The lamp.*), and the fifth makes it yours. A crime while it is on you, in the trial or after, puts it out for seven days,
  // the count back to nothing, and doubles that crime's fine (lampCrime, from the crime record). The state is the tool's, the
  // world row's: worldState.artifacts.waylamp = {taken, trial, count, towns:{siteId:1}, own, outUntil}.
  const LAMP_FIVE=5,LAMP_OUT=7*1440;
  function lampState(){return artifactState('waylamp');}
  function lampLit(){const S=lampState();return !!S&&!(S.outUntil>(worldState.gameTimeAbsMinutes||0));}
  function lampFirstInn(siteId){const st=SETTLE.get(siteId);return st&&st.houses?st.houses.find(h=>h.type==='inn')||null:null;}
  // where it hangs while no one carries it: the town's first inn at the start, or the inn it was last given to (S.hung, lampGive)
  function lampHome(){const S=lampState();if(S&&S.yielded&&S.hung)return {site:S.hung.site,inn:S.hung.inn};if(S)return null;const P=artifactPlaces().waylamp;if(!P)return null;const h=lampFirstInn(P.site);return {site:P.site,inn:h?h.id:null};}
  function lampHangsAt(house){if(!house||house.type!=='inn')return false;const H=lampHome();return !!H&&!!H.inn&&house.siteId===H.site&&house.id===H.inn;}
  function lampTrimAvail(house){const S=lampState();return !!(S&&S.trial&&!S.yielded&&house&&house.siteId&&artifactCarried('waylamp')&&lampLit());}
  // the named actions: taking it down for the trial, and an innkeeper trimming it
  function lampTake(house){if(!lampHangsAt(house))return false;if(lampState())delete worldState.artifacts.waylamp; /* taken down again from the inn it was given to: the round begins again */ if(!takeArtifact('waylamp','trial'))return false;const S=lampState();S.trial=true;S.count=0;S.towns={[house.siteId]:1};return true;}
  function lampTrim(house){if(!lampTrimAvail(house))return null;const S=lampState();if(S.towns[house.siteId])return {again:true};
    S.towns[house.siteId]=1;S.count++;if(S.count<LAMP_FIVE)return {n:S.count,left:LAMP_FIVE-S.count};
    S.trial=false;S.own=true;if(typeof addLog==='function')addLog('🏮','The Waylamp is yours: five towns’ inns, and nothing on your account.');return {fifth:true};}
  // S784 — the lamp held as your own: lit and on you, any inn's room costs nothing (innTopics); the coach has no fare to waive.
  // The claim: any inn's keeper takes it to hang over that door (lampGive, through yieldArtifact), the town's favour +2, and the
  // round can begin again from that inn.
  function lampOwn(){const S=lampState();return !!(S&&S.own&&!S.yielded&&artifactCarried('waylamp'));}
  function lampFree(){return lampOwn()&&lampLit();}
  function lampGive(house){if(!lampOwn()||!house||!house.siteId||house.coachInn)return false;if(!yieldArtifact('waylamp','inn'))return false;const S=lampState();
    S.hung={inn:house.id,site:house.siteId};S.own=false;delete S.outUntil;addFavor(house.siteId,2);const t=siteAnywhere(house.siteId);
    if(typeof addLog==='function')addLog('🏮',`Gave the Waylamp to ${house.name||'the inn'}, at ${t?t.name:'the town'}.`);return true;}
  // called by the crime record where a fine is laid (seenCrime, strikeNpc, guardKilled) with the record and this crime's fine
  function lampCrime(c,fee){const S=lampState();if(!S||S.yielded||!c||!artifactCarried('waylamp')||!lampLit())return false;
    c.bounty+=Math.max(0,Math.round(fee||0));S.outUntil=(worldState.gameTimeAbsMinutes||0)+LAMP_OUT;if(S.trial){S.count=0;S.towns={};}
    if(typeof addLog==='function')addLog('🏮','The Waylamp goes out in your hand. The bounty on you is doubled.');artifactSay('The Waylamp goes out in your hand. The bounty on you is doubled.');return true;}
  // once a second from the loop: lit again after seven days; the first sight of it over its inn's door
  let _wlampT=0;function tickWaylamp(force){const t=performance.now();if(!force&&t-_wlampT<1000)return;_wlampT=t;if(typeof waylampPropTick==='function')waylampPropTick(); /* S1598 — the lamp drawn on its wall (82-world-structures.js) */ const S=lampState(),now=worldState.gameTimeAbsMinutes||0;
    if(S&&S.outUntil&&now>=S.outUntil){delete S.outUntil;if(typeof addLog==='function')addLog('🏮','The Waylamp is lit again. Nobody lit it.');}
    if(!S&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())){const st=worldState.stats||(worldState.stats={});if(st.lampSeen)return;const H=lampHome();const h=H&&lampFirstInn(H.site);
      if(h&&Math.hypot(px-h.doorX,pz-h.doorZ)<20&&lampDaySight()){st.lampSeen=1;showMsgLong('A lamp burns over the inn’s door in broad day.'+(lampInRain()?' The rain does not seem to reach it.':''),'#e8c890');}}}
  // S1000 — the critic's s632: the sight line's two halves keyed to the hour and the weather. By night a lamp over an inn's
  // door is nothing strange, so the first sight waits for the day; the rain's half is said only while it rains (or storms).
  function lampDaySight(){return !(typeof isNight==='function'&&isNight());}
  function lampInRain(){return WX.type==='rain'||WX.type==='storm';}
  // S781 — Michael's 2A on #263: the cloak from a corpse. Its master is the lair cavern's beast, the one that sleeps on it (the
  // draft, *The Makers' Things*: the cavern's master, worldState.masters[seed], not the beasts at the mouth, which Session 777's
  // drain read). Killed before the cloak was taken, the cloak lies in the hoard; killed while the cloak is yours, it goes thin.
  // Either way it keeps the peace with wolves only (`half`), and the town pays nothing, because the beast is dead.
  function cloakSeed(){const P=artifactPlaces().wolf_cloak;if(!P)return null;const t=siteAnywhere(P.site);return t?lairSeed(t):null;}
  function cloakMasterDead(){const sd=cloakSeed();if(sd==null)return false;const r=(worldState.masters||{})[sd];return r===true||!!(r&&r.dead);}
  function halfCloak(it){if(it){it.half=true;it.desc='Wolves leave you alone unless you strike first.';}return it;}
  // the named action, called by slayMaster at the blow that kills a cavern's master (once: a master already dead does not call it)
  function cloakMasterSlain(portal){if(!portal||portal.seed==null||portal.seed!==cloakSeed())return false;const S=artifactState('wolf_cloak');
    if(!S){const it=halfCloak(artifactItem('wolf_cloak'));const r=(worldState.masters||{})[portal.seed];
      if(r&&r.hoard&&Array.isArray(r.hoard.items))r.hoard.items.push(it);else if(typeof bagAdd==='function')bagAdd(it);
      (worldState.artifacts||(worldState.artifacts={})).wolf_cloak={taken:true,day:dayNow(),how:'corpse',half:true};const tr=worldState.artifactTries;if(tr)delete tr.wolf_cloak;
      artifactSay('Under it, the grey cloak, soaked through. Something has gone out of it.');return true;}
    if(S.yielded||S.half)return false;S.half=true;
    for(const L of [BAG,(typeof stashBag!=='undefined'?stashBag:[]),Object.values(EQ)])for(const it of L)if(it&&it.artifact==='wolf_cloak')halfCloak(it);
    if(EQ.back&&EQ.back.artifact==='wolf_cloak')artifactSay('The cloak is lighter on your shoulders. Something has gone out of it.');return true;}
  function artifactSay(t){setTimeout(()=>showMsgLong(t,'#a89878'),1600);} /* after the kill's *slain!* or the witness's line, which would cover it (the words only: the outcome is already written) */
  // S992 — the Wolf-Mother's Cloak in its den (the approved draft, *The Makers' Things* §6; Michael's A on #270): the master of
  // the cloak's lair sleeps on it, and wakes only when struck (a blow, an arrow or a spell: its health or its posture down), never
  // by sight or sound. Struck once, it is awake for good (worldState.masters[seed].woke, the world row). The cloak lies under it,
  // its hem toward the way in; within reach of the hem, and not attacking (no swing, no draw: "weapon sheathed", #270 2A), E
  // reaches for it at Resolve 30 (artifactTry: the base, plus at most 2 from gear). Short of that it costs nothing and wakes
  // nothing. Taken, the master goes on sleeping and lets you go. The first time you come within seven units of the sleeping
  // master with a clear line, the draft's line, once (the character's: worldState.stats.cloakSeen). The cloak is a placeholder,
  // a flat grey mantle; the den's prop and the master's sleeping pose are owed (H).
  let CLOAK_DEN=null;
  const CLOAK_SAY={seen:'The master of the cave is lying on something grey that is not its own hide.',
    fail:'You put out your hand, and take it back. Not yet.',
    take:'It lifts its head and looks at you for a long time. Then it lays its head down on the bare stone, and lets you go.'};
  function cloakDenLay(portal,e){CLOAK_DEN=null;try{const P=artifactPlaces().wolf_cloak;if(!P||!portal||portal.seed==null||portal.seed!==cloakSeed()||cloakMasterDead())return null;
    if(!e||e.dead||!e.master||ENEMIES.indexOf(e)<0)return null;const rec=(worldState.masters||{})[portal.seed];if(rec&&rec.woke)return null;
    const S=artifactState('wolf_cloak');if(S&&S.half)return null;e.cloakSleep=true;e.alert=false;
    const fl=e.floor||1,ex=(typeof dEntranceX!=='undefined')?dEntranceX:e.x,ez=(typeof dEntranceZ!=='undefined')?dEntranceZ:e.z;
    let dx=ex-e.x,dz=ez-e.z;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
    let hx=e.x+dx*1.2,hz=e.z+dz*1.2;if(dSolid(hx,hz)){hx=e.x+dx*.6;hz=e.z+dz*.6;}
    let mesh=null;if(!S){const g=new THREE.Group();const cl=new THREE.Mesh(new THREE.BoxGeometry(1.5,.03,1.9),new THREE.MeshLambertMaterial({color:0x8c8a86,emissive:0x141414}));
      cl.position.set(0,0,.25);g.add(cl);g.position.set(e.x,(fl===2?FLOOR2_Y:0)+.02,e.z);g.rotation.y=Math.atan2(dx,dz);dScene.add(g);mesh=g;}
    CLOAK_DEN={e,seed:portal.seed,floor:fl,mesh,name:P.name,hx,hz};return CLOAK_DEN;}catch(err){console.warn('cloakDenLay',err);return null;}}
  // the dungeon's frame asks this of each foe first: true holds a sleeping master still for the frame; a strike wakes it for good
  function cloakSleepTick(e){if(!e.cloakSleep)return false;
    if(e.hp<e.maxHp||(typeof e.posture==='number'&&typeof e.maxPosture==='number'&&e.posture<e.maxPosture)){e.cloakSleep=false;e.alert=true;
      const L=CLOAK_DEN,rec=L&&(worldState.masters||{})[L.seed];if(rec&&typeof rec==='object')rec.woke=true;return false;}
    e.alert=false;if(e.mesh)e.mesh.position.set(e.x,e.baseY,e.z);if(e.el)e.el.position.set(e.x,.8,e.z);return true;}
  function cloakHandsStill(){return !(swingT>0||_bowDrawing||powerCharging||powerSwingDelayT>0);}
  function cloakDenNear(){const L=CLOAK_DEN;return !!(L&&L.mesh&&L.e&&!L.e.dead&&L.e.cloakSleep&&activeZoneId==='dungeon'&&currentFloor===L.floor&&Math.hypot(px-L.hx,pz-L.hz)<TOUCH&&cloakHandsStill());}
  // the first sight of it, once (called from the dungeon's frame)
  function cloakDenTick(){const L=CLOAK_DEN;if(L&&L.mesh&&L.e&&L.e.dead){if(L.mesh.parent)L.mesh.parent.remove(L.mesh);L.mesh=null;return false;} /* killed asleep: the cloak goes to the hoard (S781) */
    if(!L||!L.mesh||!L.e||L.e.dead||!L.e.cloakSleep||activeZoneId!=='dungeon'||currentFloor!==L.floor)return false;const st=worldState.stats||(worldState.stats={});
    if(st.cloakSeen)return false;const d=Math.hypot(px-L.e.x,pz-L.e.z);if(d>7)return false;
    for(let t=.15;t<.9;t+=.15)if(dSolid(px+(L.e.x-px)*t,pz+(L.e.z-pz)*t))return false;st.cloakSeen=1;showMsg(CLOAK_SAY.seen,'#c8c0a8');return true;}
  // E at it: the named action is artifactTry (takeArtifact), with the draft's log line
  function cloakDenTake(){const L=CLOAK_DEN;if(!L)return null;const c=artifactTry('wolf_cloak',`Took the Wolf-Mother's Cloak from under the master of ${L.name}. It lives.`);
    if(c.gone){if(L.mesh&&L.mesh.parent)L.mesh.parent.remove(L.mesh);L.mesh=null;return c;}
    if(!c.ok){showMsg(CLOAK_SAY.fail,'#c8c0a8');return c;}
    showMsg(CLOAK_SAY.take,'#c8c0a8');if(L.mesh&&L.mesh.parent)L.mesh.parent.remove(L.mesh);L.mesh=null;if(typeof updateHUD==='function')updateHUD();return c;}
  // the journal's *Things not yet yours*: one line a tool you have tried and not taken, in the menu voice, with the number
  function artifactsNotYet(){const tr=worldState.artifactTries||{},P=artifactPlaces();return Object.keys(ARTIFACTS).filter(id=>tr[id]&&!artifactState(id)).map(id=>{const T=ARTIFACTS[id],c=T.check,p=P[id];
    if(id==='drowned_bell'&&p)return {id,text:`The Drowned Bell — in the wreck on the rock off ${p.coast}. At low tide.`}; /* S801 — the draft's line (second run, §1) */
    if(id==='wolf_cloak'&&p)return {id,text:`The Wolf-Mother's Cloak — in the den at ${p.name}. Resolve 30.`}; /* S992 — the draft's line (first run, §4) */
    return {id,text:`${T.name.charAt(0).toUpperCase()+T.name.slice(1)}${p&&p.name?' — '+p.name:''}.${c?' '+(typeof ATTR_DEF!=='undefined'&&ATTR_DEF[c.attr]?ATTR_DEF[c.attr].label:c.attr)+' '+c.need+'.':''}`};});}
  // faction quests ride the town-quest generator, flavoured and counted
  function factionTopics(site){
    const nk=nationKeyOf(...cellOf(site.x,site.z));const fk=factionOf(nk);const F=FACTIONS[fk];if(F.seat!==site.id)return [];
    const rec=nationRecord(nk);if(rec)return [{label:`Serve ${F.name}?`,response:`Not while ${rec.name} has a fine on you. ${F.name.replace(/^the /,'The ')} does not take on a debtor's quarrels. Settle it.`}]; // S158
    const st=fstate()[fk];const _duel=st.active&&st.active.kind==='duel'?st.active:null;
    if(st.closed&&!(_duel&&_duel.data.state==='murder'))return [{label:`Serve ${F.name}?`,response:"Not you. We've a long memory for the yard, and a short one for excuses."}]; // S373 — Rowe killed after she yielded
    const others=Object.keys(FACTIONS).filter(k=>k!==fk).filter(k=>fstate()[k].rank>=2);
    if(others.length)return [{label:`Serve ${F.name}?`,response:`${FACTIONS[others[0]].name} has your oath. We don't share.`}];
    const out=[];
    out.push({label:`Serve ${F.name}.`,quest:true,fn:()=>{const A=st.active;if(A&&A.kind==='duel'){const D=A.data; // S373 — the yard's two other endings
        if(D.state==='murder'){A.turnedIn=true;A.paid=0;st.active=null;st.closed=true;if(typeof addLog==='function')addLog('🏛',"The Captains' League has closed its gates to you.");return FLINES[fk][A.service].afterMurder;}
        if(D.state==='lost'&&!D.told){D.told=true;return "Rowe's Captain. The chair's hers till someone takes it off her on the yard, and that's your right now, same as it was hers. Give your arm a week. The ring goes up again in seven days.";}
        if(D.state==='lost'&&dayNow()<(D.retryDay||0))return "Not yet. A week, I said. Rowe's not going anywhere, and neither's the chair.";}
      if(st.active&&!st.active.done)return `You still owe us: ${st.active.objective}.`;if(st.active&&st.active.done){const _fi=st.active.service;qTurnIn(st.active);st.done++;const before=st.rank;st.rank=Math.min(3,Math.floor(st.done/3));st.active=null;const _aft=_fi!=null?factionAfter(fk,_fi):'';if(st.rank>before){if(typeof addLog==='function')addLog('🏛',`${F.name}: named ${F.ranks[st.rank-1]}.`);if(st.rank===3)try{warFromFaction(fk);}catch(e){console.warn('war',e);}return `${F.name.replace(/^the /,'The ')} names you ${F.ranks[st.rank-1]}.${_aft}${st.rank!==3?'':fk==='compact'?(_aft?'':' A house and a ship are entered in your name, Prior; claim them when you please.'):fk==='crown'?" There's a keep goes with it. A roof's only a roof till someone sleeps under it, so come and claim it when you will.":` There's ${F.house} in it, when you want it.`}`;}return `Good. ${F.name} keeps count.${_aft}`;}
      const q=factionQuestFor(site,fk,st);if(!qFind(q.id))qAdd(q);st.active=q;return q.desc+` (${q.reward} gold, and ${F.name}'s regard.)`;}});
    out.push({label:`My standing with ${F.name}?`,get response(){return st.rank?`${F.ranks[st.rank-1]}. ${st.done} services.`:`None yet. ${st.done} services.`;}});
    if(st.rank>=3&&!st.house){out.push({label:`Claim ${F.house}.`,quest:true,fn:()=>{st.house=true;const h=(fk==='crown'?ZONES.world.houses.find(x=>x.type==='castle'):ZONES.world.houses.find(x=>x.type==='home'&&x.siteId===site.id));if(h){(worldState.owned||(worldState.owned={}))[h.id]={name:h.name,site:site.id};h.ownedByPlayer=true;h.name=fk==='crown'?'Your Keep':'Your House';}const g=fk==='compact'?grantShip(site):null;if(typeof addLog==='function')addLog('🏛',`${F.name} granted you ${F.house}.`);return fk==='compact'?compactClaimLine(g,site):"It's yours.";}});}
    if(fk==='league'&&st.rank>=3)out.push({label:'The spire?',quest:true,fn:()=>spireTopic(site,st)}); /* S1338 — the Captain's brief and turn-in (*The Spire Held*, §1 and §6) */
    return out;
  }
  // perks: shops of your faction's nation discount by rank; ferries free at rank 2
  // ═══ FACTION LINES (Session 128) ════════════════════════════════════
  // Nine authored services per faction (three per rank), the ninth a set
  // piece, and one rival across all three: Hesket Rowe, a Markish
  // mercenary who is always one service ahead of you until she isn't.
  // Services ride the town-quest generator for their mechanics (the
  // generator picks the target and the direction) and take authored words.
  const RIVAL={name:'Hesket Rowe',npc:null,key:''};
  const FLINES={
    crown:[
      {kind:'cull',title:"The King's Wolves",brief:"The Crown licenses the gates and taxes the salvage; it also feeds the countryside that feeds the city."},
      {kind:'road',title:'The South Road',brief:"Hesket Rowe took the north road last week and had it clean in a day. You have the south.",rival:'mention'},
      {kind:'deliver',title:'Under Seal',brief:"This goes under the Crown's seal. If it's opened before it's read, I'll know by the wax."},
      {kind:'retrieve',title:'The Old Survey',brief:"The survey teams map the gates for the Crown. One of their books was taken.",rival:'present',item:'the old survey'},
      {kind:'cull',title:"The Warden's Tally",brief:"A Warden keeps the roads. A road with wolves on it isn't kept."},
      {kind:'find',title:'Where Is Warden Rowe?',brief:"Rowe rode out {dir} three days ago on Crown business and hasn't sent word, and a Warden who sends no word is a letter you'd rather not open. There's a camp out that way. Bring her back to us.",rival:'trouble'},
      {kind:'deliver',title:'Word to the Lords',brief:"Every lord on this island is to know the Crown's survey teams are not to be hindered. Say it plainly."},
      {kind:'road',title:'The Last Camp',brief:"There's one camp left on the royal roads. A Knight of the Gates clears it in person."},
      {kind:'retrieve',title:'The Silent Survey',brief:"A survey team went into a gate under the Crown's writ and has stopped answering. Bring back their marker so we know what they found.",set:true,item:"the survey team's marker",after:"They were etching, Knight. Not clearing — etching. The orders came under Aldwyn's seal, and Aldwyn swears he never sent them. Keep that under your helm."}
    ],
    league:[
      {kind:'cull',title:'Meat for the Garrison',brief:"Caer Slige eats what the hills give it. The hills are giving it wolves."},
      {kind:'road',title:'The Hill Road',brief:"Rowe cleared the coast road for us. Sworn a week and already a name. The hill road's yours.",rival:'mention'},
      {kind:'deliver',title:"A Reeve's Letter",brief:"The free towns don't take orders. They take letters, if the hand that brings them looks like it could hold a sword."},
      {kind:'retrieve',title:"The Reeve's Seal",brief:"A seal was taken off a dead reeve. Whoever has it can sign the Mark's name.",rival:'present',item:"the reeve's seal"},
      {kind:'cull',title:'The Watch on the Spire',brief:"Something's been coming down off the spire at night. Kill what you find below it."},
      {kind:'find',title:'Where Is Rowe?',brief:"Rowe took the hill road {dir}, alone. Reeves don't go alone. There's a camp out that way. Bring her back.",rival:'trouble'},
      {kind:'deliver',title:'The Captains\u2019 Word',brief:"The League has one word for the Crown's surveyors: no. Carry it."},
      {kind:'road',title:'The Free Captains',brief:"The free captains have made a camp on our road. They're ours, and they're still a camp. Clear it, and don't ask whose coin they carry."},
      {kind:'duel',title:'The Duel at Caer Slige',brief:"A Captain of the League is made by acclamation, and acclamation is won on the yard. Rowe has claimed the challenge. It's her right. The ring's laid east of the walls from first light. Walk in when you're ready. Down or yield, and it's done by noon.",set:true,after:"Acclaimed. Rowe says you fought well, and she doesn't say that of many. You're Captain now, and the spire's yours to hold. Something up there pays my sergeants in light. I've stopped asking what.",afterMurder:"The yard saw it. So did I. There's no acclamation for that, and there's no League for you either. Leave your oath at the gate."}
    ],
    compact:[
      {kind:'deliver',title:'The Tithe Roll',brief:"Every hull that passes is tithed. This roll goes to the Factor; it says which ones haven't paid."},
      {kind:'cull',title:'The Church\u2019s Flocks',brief:"The Church of the Weaver keeps flocks as well as souls. Both are being eaten."},
      {kind:'road',title:'The Pilgrim Road',brief:"Rowe cleared the pilgrim road east of here before the Church asked. Clerk to Factor in a fortnight. Yours is the west.",rival:'mention'},
      {kind:'retrieve',title:'What the Sea Gave Back',brief:"A relic was taken from a sealed gate — sealed by us, at cost. It must not be sold.",rival:'present',item:'the reliquary'},
      {kind:'deliver',title:'A Prior\u2019s Letter',brief:"To the Factor at the port. The tithe is going up; the port won't like it; you will stand there while it's read."},
      {kind:'find',title:'Where Is Factor Rowe?',brief:"Factor Rowe went {dir} to look at a gate the Church had sealed, without the Compact's leave, and has not reported since. The seal is whole, I am told, and she is not at it. There is a camp in that country. Kindly bring her back to her ledgers.",rival:'trouble'},
      {kind:'cull',title:'The Uncleared',brief:"The dead are the uncleared. The Church blesses them; you bury them."},
      {kind:'road',title:'The Tithe Road',brief:"Bandits on the tithe road means bandits in the Church's purse."},
      {kind:'sail',title:'The Black Sail',brief:"A black-sailed hull has been taking tithe-ships in the strait. The Church has a ship; a Prior has a ship's captain. Board her and clear her deck.",set:true,after:"The strait is quieter, and the Compact is in your debt, Prior, which it does not admit to many. A house and a ship are entered in your name; claim them when you please. Factor Rowe has gone north to the League, I am told. Their ledgers are shorter."}
    ]
  };
  function factionService(fk,i){const L=FLINES[fk];return L[Math.min(i,L.length-1)];}
  function fqId(fk,i){const pre='fq:'+fk+':'+i+':';return pre+QJ().filter(q=>String(q.id).startsWith(pre)).length;}
  function factionQuestFor(site,fk,st){
    const F=FACTIONS[fk];const i=st.done;const S=factionService(fk,i);const authored=i<FLINES[fk].length;
    const lord=lordFor(site);const voice=`${lord.title} ${lord.name}`;
    let q;
    if(S.kind==='sail'){q={id:fqId(fk,i),giver:F.name,giverSite:site.id,title:S.title,desc:'',objective:'Board a black-sailed ship in the strait and clear her deck',kind:'sail',data:{},reward:220+level*20};}
    else if(S.kind==='duel'){const x=site.x+(site.pad||30)+14,z=site.z;q={id:fqId(fk,i),giver:F.name,giverSite:site.id,title:S.title,desc:'',objective:`Meet ${RIVAL.name} in the ring east of ${site.name}`,kind:'duel',data:{x,z,state:'wait',retryDay:null},enemy:'Bandit Captain',enemyName:RIVAL.name,reward:220+level*20};}
    else{q=townQuestFor(site,S.kind,true,fqId(fk,i));
      if(S.kind==='find'&&S.rival){const old=q.data.who;q.data.who=RIVAL.name;q.title=S.title;q.objective=q.objective.split(old).join(RIVAL.name);q.desc=q.desc.split(old).join(RIVAL.name).replace('Find them — there\'s a camp out that way — and send them home.','Find her — there\'s a camp out that way — and bring her back.');q.rival='trouble';q.data.topics=[{label:'The seat sent me for you.',response:"Did they. Then they've noticed I'm not there. I sat down and my legs stopped agreeing with me. Tell them Rowe's coming — and tell them who found her."}];}
      if(S.item&&q.kind==='retrieve'){const old=q.data.item;q.data.item=S.item;q.objective=q.objective.split(old).join(S.item);q.desc=q.desc.split(old).join(S.item);}}
    if(authored){const mech=q.desc.replace(/^[^:]+: "/,'').replace(/"$/,'');q.title=`${F.name}: ${S.title}`;q.desc=S.kind==='find'&&S.rival?`${voice}: "${S.brief.replace('{dir}',compassWord(q.data.x-site.x,q.data.z-site.z))}"`:`${voice}: "${S.brief}${mech?' '+mech:''}"`;if(S.set)q.reward=Math.max(q.reward,200+level*20);}
    else q.title=`${F.name}: ${q.title}`;
    q.giver=F.name;q.faction=fk;q.service=i;return q;
  }
  // S507 — the claim answers from what grantShip did (quest review run 8, Finding 15): a new ship at the seat or at another
  // of the Compact's quays, a refit where she lies, a raise from the bottom, or no berth found.
  function compactClaimLine(g,seat){
    if(!g)return "Entered in your name, Prior: the house. The ship is entered also; the Compact will name her berth when it has one.";
    if(g.due!=null)return `Entered in your name, Prior: the house. Your ship lies on the bottom; the shipwright at ${(siteAnywhere(g.site)||{}).name||'the nearest quay'} has the Compact's order to raise her, a class better, and three days to do it.`;
    if(g.cls)return g.up?`Entered in your name, Prior: the house. You keep a ship already, so the Compact has seen to her where she lies: mended, and refitted as a ${g.cls}, at its own charge.`:"Entered in your name, Prior: the house. You keep a ship already, so the Compact has seen to her where she lies: mended, at its own charge. There is no larger hull to enter.";
    if(g.id===seat.id)return "Entered in your name, Prior: the house, and the ship at the quay.";
    return `Entered in your name, Prior: the house here, and the ship at the quay at ${g.name}.`;
  }
  function factionAfter(fk,i){const S=FLINES[fk][i];return S&&S.after?' '+S.after:'';}
  // the rival's beats: what she has to say when she stands at the seat
  function rivalBeat(fk,st){if(fk==='league'&&st.rowe==='dead')return null; // S374 — after the yard: she lives (rank 3), or holds the chair until the rematch
    if(st.rank>=3&&(fk!=='league'||st.rowe==='alive'))return 'present';if(fk==='league'&&duelLostBeat(st))return 'present';const i=st.done;const S=FLINES[fk][i];if(!S)return null;
    if(S.rival==='present')return 'present';
    if(S.rival==='mention'&&st.active)return 'mention';return null;}
  function duelLostBeat(st){const A=st.active;return st.rowe==='captain'&&A&&A.kind==='duel'&&A.data&&A.data.state==='lost';}
  function rivalLines(fk,st,F){
    if(fk==='league'&&st.rank>=3&&st.spire==='held')return {greet:"Captain. The spire's dark and the sergeants are sulking. That's a good week.",topics:[{label:'What now, Rowe?',response:anchoredPlaces().blackhand?"Port Blackhand, when I've the legs for it. Somebody's been crossing the strait at night without lamps, and I'd like to see the hand on the tiller.":"The strait's ports, when I've the legs for it. Somebody's been crossing the strait at night without lamps, and I'd like to see the hand on the tiller."},{label:'How are you ahead of me?',response:"I'm not, now. Don't get used to it."}]}; /* S1338 — *The Spire Held*, §7 */
    if(fk==='league'&&st.rank>=3)return {greet:"Captain. Took me a week to stop favouring the left. I'm staying on at Caer Slige a while. Somebody ought to watch that spire.",topics:[{label:'What now, Rowe?',response:"The spire. You hold it, and I'll watch what comes down off it at night. If it's the light I think it is, you'll want a witness who can't be paid in it."},{label:'How are you ahead of me?',response:"I'm not, now. Don't get used to it."}]};
    if(fk==='league'&&duelLostBeat(st))return {greet:"Captain Rowe, for a week at least. The ring's there when you want it. I'd want it back.",topics:[{label:'How are you ahead of me?',response:"I was a step slow on the left, and you didn't see it. Next time you might."},{label:'Where are you from?',response:"The Mark. Half the swords on these islands are. The other half are asking where we're from."}]};
    const r=F.ranks;const yours=st.rank?r[st.rank-1]:'nobody';const hers=r[Math.min(2,st.rank)];
    if(st.rank>=3)return {greet:fk==='crown'?"Knight. I heard about the survey team. I was in one, once — I got out. We'll talk about it when you've a keep to talk in.":"Prior. They tell me you took the black sail. I'd have taken her a day sooner. I'm for the Mark; the League pays in silver and doesn't tithe it.",topics:[{label:'What now, Rowe?',response:fk==='crown'?"The same as you. Someone's etching in the gates on orders nobody gave. I'd like to know whose hand."+"":"North. There's a captain at the strait who pays in light. I want to see it."}]};
    return {greet:`${yours}, is it? I'm ${hers}. ${fk==='crown'?"Try to keep up; the roads don't clear themselves.":fk==='league'?"They gave me the coast road. They gave you the hills. That's the order of things.":"The Church counts in fortnights. Try to be worth one."}`,
      topics:[{label:'How are you ahead of me?',response:"I start earlier and I don't stop to talk. That's the whole of it."},{label:'Where are you from?',response:"The Mark. Half the swords on these islands are. The other half are asking where we're from."}]};
  }
  function tickRival(){
    let fk=null,st=null;for(const k in FACTIONS){const s=fstate()[k];if(s.active||s.done>0){if(!fk||s.done>st.done){fk=k;st=s;}}}
    if(!fk){if(RIVAL.npc)removeRival();return;}
    const F=FACTIONS[fk];const seat=F.seat?siteAnywhere(F.seat):null;const beat=seat?rivalBeat(fk,st):null;
    if(fk==='league'&&spireMorning()){if(RIVAL.npc)removeRival();return;} /* S1387 — the morning the spire is held she is at its foot */
    if(!beat||beat==='mention'||Math.hypot(px-seat.x,pz-seat.z)>160){if(RIVAL.npc&&(!beat||Math.hypot(px-RIVAL.npc.g.position.x,pz-RIVAL.npc.g.position.z)>240))removeRival();return;}
    const key=fk+'|'+st.done+'|'+st.rank+'|'+(fk==='league'&&duelLostBeat(st)?'lost':'')+(fk==='league'&&st.spire==='held'?'|held':'');if(RIVAL.npc){if(RIVAL.key!==key)removeRival();else return;}
    const L=rivalLines(fk,st,F);const x=seat.x+6,z=seat.z+9;
    const def={name:RIVAL.name,role:'',ico:'⚔',authored:true,people:'markman',sCol:0xf0dcc8,hairCol:0xd8c8a0,bodyScale:[1.04,1.06,1.04],bCol:0x2a2a30,x,z,greeting:[L.greet],topics:[...L.topics,{label:'Farewell.',bye:true}]};def.temper='dry';
    const n=spawnNPC(def,Math.PI,true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);RIVAL.npc=n;RIVAL.key=key;
  }
  function removeRival(){const n=RIVAL.npc;if(!n)return;sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);RIVAL.npc=null;}
  // the set-piece kinds the generator doesn't know
  function tickFactionKinds(){for(const q of qActive()){if(q.done)continue;if(q.kind==='sail'&&OTHER.some(o=>o.kind==='pirate'&&o.boarded&&o.crew.length&&o.crew.every(e=>e.dead))){qComplete(q);showMsg('Her deck is yours.','#e8d8a0');}}}
  function factionWantsPirate(){return qActive().some(q=>q.kind==='sail'&&!q.done);}
  // S373 — the Yard at Caer Slige (Michael's A on #69; the quest writer's draft in docs/quest_drafts.md). The League's
  // ninth service is a duel in a roped ring east of the seat, laid from first light to noon. Rowe waits in it as a
  // person; the yard-sergeant's *Call it.* puts a Bandit Captain wearing her name in her place. At a quarter of her
  // health she kneels and yields (no blow takes her below it before then); three seconds unstruck and she is spared, a
  // blow after the yield is murder and the League closes. The ring holds you at 1 health: down, yielded or over the
  // rope, the yard acclaims Rowe, and the ring is laid again in seven days.
  // S1637 — arenas-build.md, session 1: one bout for Rowe, the yard and the ladder. The ring's rules, lifted out of the duel: a ring
  // (centre, radius) and a fighter. Over the rope by BOUT_ROPE once you have been inside is a loss; at BOUT_YIELD of its health the
  // fighter yields and kneels; unstruck BOUT_SPARE s after, it is spared and you have won; a blow after the yield is murder, unless
  // begun within BOUT_CHECK s of the kneel (Michael's B on #96, S408), which is held. Its kill path never takes it under the quarter
  // before the yield (boutKill, from killZoneEnemy); a fall in the ring holds you at 1 health and is a loss (boutDown, from playerDead).
  // Below BOUT_OFFER of your health it offers you the yield once (taking it is a loss: boutYieldMe). The caller's own words and endings
  // ride in `on` (yield, won, murder, lost(b,how), offer); the bout keeps no quest's state. One bout at a time; named actions: boutStart,
  // boutYield, boutYieldMe, boutOver, boutEnd.
  const BOUT_R=5,BOUT_ROPE=1,BOUT_YIELD=.25,BOUT_SPARE=3,BOUT_OFFER=.3,BOUT_CHECK=.4;
  let BOUT=null; /* {foe,x,z,r,state:'fight'|'yielded',inside,offered,hp0,spare,yieldS,on} */
  function boutStart(o){const e=o.foe;e._duel=true;e._duelHold=false;e.alert=true;
    BOUT={foe:e,x:o.x,z:o.z,r:o.r||BOUT_R,state:'fight',inside:Math.hypot(px-o.x,pz-o.z)<=(o.r||BOUT_R),offered:false,hp0:0,spare:0,yieldS:0,on:o.on||{}};return BOUT;}
  function boutEnd(e){if(BOUT&&(e==null||BOUT.foe===e))BOUT=null;}
  function boutYield(){const b=BOUT,e=b.foe;b.state='yielded';e._duelHold=true;e.alert=false;e.telegraphT=0;b.hp0=e.hp;b.spare=BOUT_SPARE;b.yieldS=playClockS;if(e.mesh)e.mesh.position.y-=.45;
    if(b.on.yield)b.on.yield(b);}
  function boutOver(how,why){const b=BOUT;if(!b)return;BOUT=null;const f=b.on[how];if(f)f(b,why);}
  function boutYieldMe(){if(BOUT&&BOUT.state==='fight')boutOver('lost','yield');}
  // a blow begun within BOUT_CHECK s of the kneel is held: it lands on nothing. A blow begun later is murder
  function boutCheck(e){const b=BOUT;if(!b||!(_offenceS<(b.yieldS||0)+BOUT_CHECK))return false;e.hp=b.hp0;e.dead=false;
    if(e.hpFg){e.hpFg.scale.x=e.hp/e.maxHp;e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;}showMsg('You check the blow.','#e8d8a0');return true;}
  // the bout's frame: 'yielded', 'fight' or null when it ended (or there is none)
  function boutTick(dt){const b=BOUT;if(!b)return null;const e=b.foe;
    if(b.state==='yielded'){if(!e.dead&&e.hp<b.hp0&&boutCheck(e))return 'yielded';if(!e.dead&&e.hp<b.hp0&&b.on.struck){b.on.struck(b);if(BOUT!==b)return null;b.hp0=e.hp;b.spare=BOUT_SPARE;b.yieldS=-1e9;return 'yielded';} /* S1644 — a brawl's blow after the yield is assault, and the fighter stays down */
      if(!e.dead&&e.hp<b.hp0){e.hp=0;if(typeof killZoneEnemy==='function')killZoneEnemy(e,sc,'');else boutOver('murder');return BOUT?'yielded':null;}
      b.spare-=dt;if(b.spare<=0){boutOver('won');return null;}return 'yielded';}
    const talking=(typeof dlgOpen!=='undefined')&&dlgOpen;e._duelHold=talking;if(!talking)e.alert=true;
    const far=Math.hypot(px-b.x,pz-b.z);
    if(far<=b.r)b.inside=true;else if(b.inside&&far>b.r+BOUT_ROPE){boutOver('lost','rope');return null;}
    if(e.hp<=e.maxHp*BOUT_YIELD){boutYield();return BOUT?'yielded':null;}
    if(!b.offered&&!talking&&PHP<maxHP*BOUT_OFFER&&b.on.offer){b.offered=true;e._duelHold=true;e.telegraphT=0;if(b.on.offer)b.on.offer(b);return 'offer';}
    return 'fight';}
  // the kill path asks first: before the yield no blow takes it below a quarter (it yields instead); after it, a kill is murder
  function boutKill(e){const b=BOUT;if(!b||b.foe!==e)return false;
    if(b.state==='fight'){e.hp=Math.max(1,Math.floor(e.maxHp*BOUT_YIELD));boutYield();return true;}
    if(b.state==='yielded'){if(boutCheck(e))return true;boutOver('murder');}return false;}
  // the ring holds you at 1 health: a fall within 2 m of the rope is a loss, not a death
  function boutDown(){const b=BOUT;if(!b||b.state!=='fight'||Math.hypot(px-b.x,pz-b.z)>b.r+2)return false;boutOver('lost','down');return true;}
  const DUEL={q:null,open:false,parts:[],sgt:null,watchers:[],rowe:null,npc:null,bark:0,last:'',spare:0,hp0:0,yieldS:0,inside:false,offered:false,rb:null,rbT:0,stag:false,pstag:false};
  const DUEL_R=BOUT_R,DUEL_OPEN=6,DUEL_CLOSE=12;
  const DUEL_BARKS=["Feet, Rowe! Feet!","Get your guard up, {nick}!","That's blood. Keep at it.","Iron and blood!","Watch her left, {nick}.","Don't dance. Fight.","Hesket! Hesket!","Up, {nick}! Up!","Finish it by noon, the pair of you!"];
  function duelQuest(){return qActive().find(q=>q.kind==='duel')||null;}
  function duelRingHours(){const h=hourNow();return h>=DUEL_OPEN&&h<DUEL_CLOSE;}
  function duelNick(){const it=EQ.weapon;if(!it)return 'Fists';const sh=it.weaponShape||(/bow/i.test(it.name)?'bow':/staff/i.test(it.name)?'staff':/axe/i.test(it.name)?'axe':/mace|hammer|club/i.test(it.name)?'mace':/dagger|knife/i.test(it.name)?'dagger':'sword');
    return /bow/.test(sh)?'Bowstring':/staff/.test(sh)?'Stick':/axe/.test(sh)?'Hatchet':/mace|club|hammer|flail/.test(sh)?'Hammer':/dagger|knife/.test(sh)?'Pin':'Blade';}
  function duelLeague(){return fstate().league;}
  function duelRemoveNpc(n){if(!n)return;sc.remove(n.g);if(n.dot)sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);}
  function duelRemoveRowe(){const e=DUEL.rowe;if(!e)return;boutEnd(e);if(!e.dead){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}DUEL.rowe=null;DUEL.rb=null;}
  function duelRingDown(){DUEL.parts.forEach(m=>{sc.remove(m);if(m.geometry)m.geometry.dispose();});DUEL.parts=[];}
  function duelTeardown(){duelRingDown();duelRemoveNpc(DUEL.sgt);DUEL.watchers.forEach(duelRemoveNpc);duelRemoveNpc(DUEL.npc);duelRemoveRowe();
    Object.assign(DUEL,{q:null,sgt:null,watchers:[],npc:null,inside:false,offered:false,stag:false,pstag:false});}
  function duelPerson(def,x,z,face){def.x=x;def.z=z;const n=spawnNPC(def,face,true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);return n;}
  function duelSeed(q){let h=0;for(const c of q.id)h=(h*31+c.charCodeAt(0))>>>0;return ()=>{h=(h*1664525+1013904223)>>>0;return h/4294967296;};}
  function roweSay(text){const e=DUEL.rowe;if(!e||!e.mesh)return;if(DUEL.rb)e.mesh.remove(DUEL.rb);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:bubbleFor(text),transparent:true,depthTest:false}));sp.scale.set(1.6,.4,1);sp.position.set(0,2.1,0);e.mesh.add(sp);DUEL.rb=sp;DUEL.rbT=3.2;}
  function roweDef(x,z){const pp=playerPeople();
    const hello={markman:"One of ours. Good. Nobody'll say it wasn't fair.",gatelander:"A turf-cutter on the yard. They say your lot won't leave a wounded man. We'll see if you'll let one up.",aurennais:"Your Church says the yard's for the unlettered. You came anyway. That's the first thing I've liked about you.",oldblood:"Cold-eyes. The sergeant asked me if it's allowed. It's allowed. I'll try to look straight at you. People tell me that's hard."}[pp]||"One of ours. Good. Nobody'll say it wasn't fair.";
    const def={name:RIVAL.name,role:'',ico:'⚔',authored:true,people:'markman',sCol:0xf0dcc8,hairCol:0xd8c8a0,bodyScale:[1.04,1.06,1.04],bCol:0x2a2a30,x,z,temper:'dry',
      get greeting(){const s=DUEL.q&&DUEL.q.data.state;return [s==='won'?"Good fight. I was a step slow on the left, and you saw it. Buy me a drink when you've a garrison to buy it in.":hello];},
      get topics(){const s=DUEL.q&&DUEL.q.data.state;return s==='wait'?[{label:'Why do you want it?',response:"Captain's a garrison and forty mouths. I've fed worse. And somebody ought to ask what the spire pays the sergeants in, because it isn't silver."},{label:"We don't have to do this.",response:"Aye, we do. You're Reeve, I'm Reeve, and there's one Captain's chair at the strait. We settle it by noon and drink after."},{label:'Farewell.',bye:true}]:[{label:'Farewell.',bye:true}];}};
    return def;}
  function duelBuild(q){const d=q.data,cx=d.x,cz=d.z;DUEL.q=q;DUEL.open=duelRingHours();const r=duelSeed(q);const bank=NAMES.anglo;const used=new Set();
    // S393 — the yard's people never take a name the seat already uses: the service's giver, the town's lord and its people (the critic's s342: a watcher Wulfstan beside Reeve Wulfstan)
    {const take=n=>{if(n)String(n).split(/\s+/).forEach(w=>used.add(w));};take(q.giver);take(RIVAL.name);const seat=siteAnywhere(q.giverSite);if(seat){try{if(!seat.lordless)take(lordFor(seat).name);}catch(err){}const S_=SETTLE.get(seat.id);if(S_&&S_.npcs)S_.npcs.forEach(n=>take(n.def&&n.def.name));}}
    const nm=()=>{let n;for(let k=0;k<20;k++){const L=r()<.5?bank.m:bank.f;n=L[Math.floor(r()*L.length)];if(!used.has(n))break;}used.add(n);return n;};
    const sn=nm();const sa=-Math.PI/2+.5,sx=cx+Math.cos(sa)*(DUEL_R+.8),sz=cz+Math.sin(sa)*(DUEL_R+.8);
    const sdef={name:sn,role:'Yard-sergeant',ico:'⚔',authored:true,people:'markman',bCol:0x3a3a40,sCol:0xe8d4bc,x:sx,z:sz,
      get greeting(){const s=DUEL.q&&DUEL.q.data.state;if(s==='murder')return ["She yielded. Every one of us saw it."];return [DUEL.open?"You're the other one. Rowe's been in there since first light.":"Ring's down. It goes up at first light, and it comes down at noon, fought or not."];},
      get topics(){const s=DUEL.q&&DUEL.q.data.state;if(s!=='wait'||!DUEL.open)return [{label:'Farewell.',bye:true}];return [
        {label:'The rules?',response:"Three. Nobody steps in. You go over the rope, you've yielded. Somebody yields, it's over, and you don't touch them after. That last one's the only one anybody remembers."},
        {label:'What do I fight with?',response:"What you walked in with. Steel, a bow, the old words if you've got them. The yard doesn't care how. It cares that it's you."},
        {label:'And if she dies?',response:"She won't, before she yields. Rowe's not proud that way. After she yields, it's murder, and the whole Mark will know your name by the week's end."},
        {label:'Call it.',quest:true,fn:()=>{duelStart(q);return "Rope's up. Iron and blood, the pair of you. Go on.";}},
        {label:'Farewell.',bye:true}];}};
    DUEL.sgt=duelPerson(sdef,sx,sz,Math.atan2(cx-sx,cz-sz));
    if(!DUEL.open)return;
    const stakeM=new THREE.MeshLambertMaterial({color:0x5a4630}),ropeM=new THREE.MeshLambertMaterial({color:0xb8a27a});const N=12,pts=[];
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const x=cx+Math.cos(a)*DUEL_R,z=cz+Math.sin(a)*DUEL_R;const y=worldH(x,z);pts.push(new THREE.Vector3(x,y+.85,z));const s=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,1.1,5),stakeM);s.position.set(x,y+.55,z);s.castShadow=true;sc.add(s);DUEL.parts.push(s);}
    for(let i=0;i<N;i++){const a=pts[i],b=pts[(i+1)%N];const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,a.distanceTo(b),4),ropeM);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());sc.add(m);DUEL.parts.push(m);}
    for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;if(Math.abs(Math.atan2(Math.sin(a-sa),Math.cos(a-sa)))<.35)continue;const x=cx+Math.cos(a)*(DUEL_R+1.6),z=cz+Math.sin(a)*(DUEL_R+1.6);
      const w=duelPerson({name:nm(),role:'',ico:'⚔',authored:true,people:'markman',bCol:[0x3a3a40,0x4a4038,0x2e3238][i%3],sCol:0xe8d4bc,greeting:['Iron and blood!'],topics:[{label:'Farewell.',bye:true}]},x,z,Math.atan2(cx-x,cz-z));w._duelWatch=true;DUEL.watchers.push(w);}
    DUEL.npc=duelPerson(roweDef(cx,cz+1.5),cx,cz+1.5,Math.PI);}
  function duelStart(q){if(q.data.state!=='wait'||!DUEL.npc)return;const d=q.data;const p=DUEL.npc.g.position;const x=p.x,z=p.z;duelRemoveNpc(DUEL.npc);DUEL.npc=null;
    const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,q.enemy||'Bandit Captain',null)),q.id+':rival:'+dayNow());e._questTag=q.id;e.name=e.displayName=RIVAL.name;e.homeX=d.x;e.homeZ=d.z;if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);DUEL.rowe=e;
    d.state='fight';DUEL.bark=3;
    boutStart({foe:e,x:d.x,z:d.z,r:DUEL_R,on:{yield:b=>duelYield(q,b),won:()=>duelWon(q),murder:()=>duelMurder(q),lost:(b,how)=>duelLost(q,how),offer:()=>duelOffer(q)}});
    // S482: the timer closes the sergeant's dialogue, never Rowe's yield offer, which a fast fall opens inside the 1.4 s
    setTimeout(()=>{try{if(dlgOpen&&!(dlgNPC&&dlgNPC.name===RIVAL.name))closeDialog();}catch(err){}},1400);
    showMsg('The rope is up. Hesket Rowe lifts her blade.','#e8d8a0');if(typeof addLog==='function')addLog('⚔','The duel at Caer Slige: Hesket Rowe.');}
  function duelBark(line){const W=DUEL.watchers.filter(w=>w.g.visible);if(!W.length)return;sayBubble(W[Math.floor(Math.random()*W.length)],line.split('{nick}').join(duelNick()));}
  function duelYield(q,b){q.data.state='yielded';DUEL.hp0=b.hp0;DUEL.yieldS=b.yieldS; /* S1637 — the bout knelt her; DUEL keeps the two for anyone reading the duel */
    try{if(dlgOpen&&dlgNPC&&dlgNPC.name===RIVAL.name)closeDialog();}catch(err){}
    showMsg('Hesket Rowe goes down on one knee and lays her blade on the ground.','#e8d8a0');roweSay("Enough. I yield. It's yours.");}
  function duelWon(q){const e=DUEL.rowe;q.data.state='won';duelLeague().rowe='alive';const x=e.x,z=e.z;duelRemoveRowe();duelRingDown();
    DUEL.npc=duelPerson(roweDef(x,z),x,z,Math.atan2(px-x,pz-z));
    const W=DUEL.watchers.slice().sort(()=>Math.random()-.5).slice(0,3);['Captain!','Captain! Captain!','Iron and blood!'].forEach((t,i)=>{if(W[i])sayBubble(W[i],t);});
    qComplete(q);showMsg('The yard acclaims you Captain.','#e8d8a0');}
  function duelMurder(q){q.data.state='murder';q.done=true;const L=duelLeague();L.rowe='dead';L.closed=true;duelRingDown();
    if(DUEL.sgt){sayBubble(DUEL.sgt,'She yielded. Every one of us saw it.');}
    DUEL.watchers.forEach(w=>{w.g.rotation.y+=Math.PI;w.def.greeting=['…'];if(w._bubble){w.g.remove(w._bubble);w._bubble=null;}});
    showMsg('Hesket Rowe is dead. The yard is silent.','#c8b880');}
  function duelLost(q,how){const d=q.data;d.state='lost';d.retryDay=dayNow()+7;d.told=false;duelLeague().rowe='captain';PHP=Math.max(PHP,1);if(typeof updateHUD==='function')updateHUD();
    duelRemoveRowe();duelRingDown();try{if(dlgOpen)closeDialog();}catch(err){}
    showMsg(how==='rope'?'You step over the rope. That is a yield. The yard acclaims Hesket Rowe Captain.':how==='yield'?'You yield. The yard acclaims Hesket Rowe Captain.':'You go down, and stay down. The yard acclaims Hesket Rowe Captain.','#c8b880');}
  function duelOffer(q){ /* S1637 — the bout holds her while you answer */
    openDialog({name:RIVAL.name,role:'',ico:'⚔',greeting:["You're done. Say it, and it's done."],topics:[
      {label:'I yield.',quest:true,fn:()=>{setTimeout(()=>{if(q.data.state==='fight')boutYieldMe();},1200);return "Heard. Up you get. You'll want that arm again.";}},
      {label:'Not yet.',quest:true,fn:()=>{setTimeout(()=>{try{if(dlgOpen)closeDialog();}catch(err){}},1200);return "Your blood, then.";}}]});}
  function tickDuel(dt){
    const q=duelQuest();if(DUEL.q&&DUEL.q!==q)duelTeardown();if(!q)return;const d=q.data;const far=Math.hypot(px-d.x,pz-d.z);
    if(DUEL.rb){DUEL.rbT-=dt;if(DUEL.rbT<=0){if(DUEL.rowe&&DUEL.rowe.mesh)DUEL.rowe.mesh.remove(DUEL.rb);DUEL.rb=null;}}
    const _seat=siteAnywhere(q.giverSite);const _occ=!!(_seat&&TS(_seat).flags.occupied!=null); // S374 — an occupied League town loses its duels (canon §12a): no ring
    if(_occ&&DUEL.q&&d.state==='wait'){duelTeardown();return;}
    if(!DUEL.q){if(far>180||_occ)return;if(d.state==='fight'||d.state==='yielded')d.state='wait'; // a fight left by a load is laid again
      if(d.state==='lost'&&dayNow()>=(d.retryDay||0))d.state='wait';if(d.state!=='wait')return;duelBuild(q);return;}
    const ended=d.state==='won'||d.state==='murder'||d.state==='lost';
    if(ended){if(far>60||(d.state==='lost'&&dayNow()>=(d.retryDay||0)))duelTeardown();return;}
    if(d.state==='wait'){if(far>240){duelTeardown();return;}if(DUEL.open!==duelRingHours()){duelTeardown();return;}return;}
    const e=DUEL.rowe;if(!e||!BOUT||BOUT.foe!==e){duelTeardown();return;}
    const bt=boutTick(dt);if(bt!=='fight')return; /* S1637 — the ring's rules are the bout's */
    const st=typeof isStaggered==='function'&&isStaggered(e);if(st&&!DUEL.stag){duelBark("She's open!");DUEL.bark=Math.max(DUEL.bark,3);}DUEL.stag=st;
    const ps=PPOST.stagUntil>performance.now()/1000;if(ps&&!DUEL.pstag){duelBark("Rowe's got you, {nick}.");DUEL.bark=Math.max(DUEL.bark,3);}DUEL.pstag=ps;
    DUEL.bark-=dt;if(DUEL.bark<=0){DUEL.bark=6+Math.random()*3;let line;do{line=DUEL_BARKS[Math.floor(Math.random()*DUEL_BARKS.length)];}while(line===DUEL.last);DUEL.last=line;duelBark(line);}
  }
  // the kill path and the fall ask the bout (S1637): WORLD.duelKill and WORLD.duelDown keep their names for 42 and 68; a sparring
  // trainer never falls (S1638)
  function duelKill(e){if(e&&e._spar){e.hp=e.maxHp;e.dead=false;return true;}return boutKill(e);}
  // S1638 — arenas-build.md session 1, the yard's spar (Michael's B on #914). First to SPAR_HITS clean hits, both sides with a yard
  // staff; your weapon and shield go into your pack for it (the rack holds them) and come back after. A staff takes posture only, on
  // both sides: no health is lost. A clean hit is a blow that lands unblocked and unparried; a posture break counts as one (one, not
  // two). The trainer is a humanoid at the town's tier (worldTierAt), so a tier-3 town's trainer feints and swings heavy. The calls are
  // the one place the game names its timing, read on the play clock: a parry inside parryWindowS() is *Good.*; a guard raised up to
  // SPAR_BAND (0.15 s, the co-op floor) before the window is *Early.*; raised up to SPAR_BAND after a blow landed, *Late.*; a roll
  // through a blow, *Good roll.* Skill use in the spar is half weight (SKILL_W_MULT). It pays nothing. It ends at three, when you walk
  // SPAR_LEAVE m from the ring, or at the yard's close (18h). The yard and its rack are the look builder's (the sheet's session 2):
  // sparStart is what the rack calls. The trainer's name is a placeholder for the quest writer. Named actions: sparStart, sparEnd.
  const SPAR_HITS=3,SPAR_BAND=.15,SPAR_SKILL=.5,SPAR_R=5,SPAR_LEAVE=8,SPAR_OPEN=8,SPAR_CLOSE=18;
  let SPAR=null; /* {foe,x,z,site,you,them,held:{weapon,offhand},hitAt,call,end} */
  function sparOpen(){const h=hourNow();return h>=SPAR_OPEN&&h<SPAR_CLOSE;}
  /* S1849 — the yard's staff is the old one-handed walking-staff, kept as it was when the creator's staff became an implement */
  function sparStaff(){return {name:'Yard Staff',ico:'🥢',type:'equip',slot:'weapon',atk:[4,7],weight:2.5,tier:1,material:'Wooden',weaponShape:'staff',wType:'blunt',matCol:0x6a3e12,matGuard:0x4a2808,matGlow:null,yard:true,buyPrice:0,sellMult:0,desc:'The yard’s staff. It goes back on the rack.'};}
  function sparKitRefresh(){if(typeof invalidateArmorCache==='function')invalidateArmorCache();try{if(typeof buildViewmodel==='function')buildViewmodel();if(typeof buildShieldViewmodel==='function')buildShieldViewmodel();}catch(err){}}
  // the rack holds your weapon and shield: into your pack for the bout (a save mid-bout loses nothing), back into your hands after
  function kitHold(){const held={weapon:null,offhand:null};for(const k of ['weapon','offhand']){const it=EQ[k];if(!it||it.yard)continue;bagAdd(eqBagCopy(it,k));held[k]=BAG[BAG.length-1];EQ[k]=null;}
    if(typeof SHEATHED!=='undefined'&&SHEATHED)drawWeapon();sparKitRefresh();return held;}
  function kitReturn(held){for(const k of ['weapon','offhand']){const it=held[k],i=it?BAG.indexOf(it):-1;if(i<0||EQ[k])continue;BAG.splice(i,1);EQ[k]=it;}sparKitRefresh();}
  function sparStart(o){o=o||{};if(SPAR||BOUT)return {say:'You are already in the ring.'};if(!o.force&&!sparOpen())return {say:'The yard is shut until morning.'};
    const x=o.x,z=o.z,tier=o.tier!=null?o.tier:worldTierAt(x,z);
    const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,o.kind||'Bandit',null,{tier})),'yard:'+(o.site||'yard')+':'+dayNow());
    foeRearm(e,'staff');e.name=e.displayName=o.name||'The trainer';e._spar=true;e._duel=true;e._questTag='yard';e.homeX=x;e.homeZ=z;e.alert=true;
    if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);
    const held=kitHold();
    EQ.weapon=sparStaff();if(typeof SHEATHED!=='undefined'&&SHEATHED)drawWeapon();sparKitRefresh();
    SPAR={foe:e,x,z,site:o.site||null,tier,force:!!o.force,you:0,them:0,held,hitAt:-1e9,call:null,end:null};SKILL_W_MULT=SPAR_SKILL;
    showMsg('You take a staff from the rack. First to three clean hits.','#e8d8a0');return {ok:true,tier};}
  function sparEnd(how){const S=SPAR;if(!S)return null;SPAR=null;SKILL_W_MULT=1;
    const e=S.foe;if(e){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);
      const k=staggered.findIndex(q=>q.e===e);if(k>=0)staggered.splice(k,1);}
    if(EQ.weapon&&EQ.weapon.yard)EQ.weapon=null;
    kitReturn(S.held);S.end=how;
    showMsg(how==='won'?`Three clean. ${S.foe.name} nods: you have it.`:how==='lost'?`Three clean on you. ${S.foe.name} racks the staff.`:'You leave the yard. The staff goes back on the rack.','#e8d8a0');
    return S;}
  function sparCall(t){if(!SPAR)return;SPAR.call=t;showMsg(t,'#e8d8a0');}
  // a clean hit landed: by you on the trainer ('you') or by the trainer on you ('them')
  function sparPoint(side){const S=SPAR;if(!S)return;S[side]++;if(S.you>=SPAR_HITS)sparEnd('won');else if(S.them>=SPAR_HITS)sparEnd('lost');}
  // the trainer's blow, as executeStrike resolved it: 'roll', 'parry', 'block' (posture broken or not) or 'hit'. No health is lost.
  function sparBlow(e,kind,broke){const S=SPAR;if(!S||S.foe!==e)return false;
    if(kind==='roll')sparCall('Good roll.');
    else if(kind==='parry')sparCall('Good.');
    else if(kind==='block'){const age=playClockS-lastBlockAttemptG,win=parryWindowS();if(age>=win&&age<=win+SPAR_BAND)sparCall('Early.');if(broke)sparPoint('them');}
    else{S.hitAt=playClockS;sparPoint('them');}
    return true;}
  // a guard raised just after the trainer's blow landed
  function sparGuard(){const S=SPAR;if(S&&playClockS-S.hitAt<=SPAR_BAND){S.hitAt=-1e9;sparCall('Late.');}}
  // S1639 — arenas-build.md session 3, the ladder's ground: its twelve bouts, the rings it is fought in, its fighters and their moves
  // by bout, and the two saves. One table, the sheet's "The ladder (B)": bouts 1–3 at tier 1 throw light blows only (heavy and feint
  // off), 4–6 at tier 2 add the feint, 7–9 at tier 3 the heavy, 10–11 at tier 4 the same with a shield on one of the two, and the
  // twelfth, the champion, at tier 4 with the named quarry's ×1.6 health (×3 × 1.6 = ×4.8) and a shield. Purses are the sheet's.
  // The rings: Caer Slige and every Markish city, padded with the largest Markish towns (by their pad) to four; the twelfth only at
  // Caer Slige (ladderSites, read by place once, every cell made). A bout's fighter is one person across the Mark (any ring gives you
  // your next bout), keyed `ring:<bout>:<n>`, the body's genome `foe:ring:<bout>:<n>` (F4's key); n counts the replacements after a
  // murder (worldState.rings.next). Its weapon is rolled on that id from sword, axe, mace, spear and dagger, never the weapon of the
  // bout before (ladderWeapon); the shield of 10–11 falls on one of the two by the world seed. The bout's call, the purse, the forfeit
  // and the wager are the sheet's session 3's rest and session 4.
  const LADDER=[{tier:1,purse:50},{tier:1,purse:60},{tier:1,purse:70},
    {tier:2,purse:120,feint:true},{tier:2,purse:140,feint:true},{tier:2,purse:160,feint:true},
    {tier:3,purse:250,feint:true,heavy:true},{tier:3,purse:280,feint:true,heavy:true},{tier:3,purse:310,feint:true,heavy:true},
    {tier:4,purse:450,feint:true,heavy:true,shieldOne:true},{tier:4,purse:500,feint:true,heavy:true,shieldOne:true},
    {tier:4,purse:1000,feint:true,heavy:true,shield:true,champion:true,hpMult:1.6}];
  const LADDER_R=8,LADDER_RINGS=4,LADDER_WEAPONS=['sword','axe','mace','spear','dagger'];
  // the character's: rank (bouts won), the day of the last bout, the ban's end, the open stake, the title, refusals, last brawl by town
  function arenaState(){const A=worldState.arena||(worldState.arena={});if(A.rank==null)Object.assign(A,{rank:0,lastDay:-1,banUntil:0,stake:null,title:false,refusals:0,brawl:{}});return A;}
  // the world's: per ring the dead fighters' names, the reported fixer, the champion if not you; `next` the replacements by bout
  function ringsState(){const R=worldState.rings||(worldState.rings={});if(!R.by)R.by={};if(!R.next)R.next={};return R;}
  function ringOf(id){const R=ringsState();return R.by[id]||(R.by[id]={dead:[],fixer:null,champion:null});}
  let _ladderSites=null;
  function ladderSites(){if(_ladderSites)return _ladderSites;anchoredPlaces();
    const mark=[...CELLS.values()].filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='mark').flatMap(c=>c.sites);
    const seat=mark.find(s=>s.anchor==='caer_slige')||null,out=seat?[seat]:[];
    for(const s of mark.filter(s=>s.kind==='city').sort((a,b)=>String(a.id).localeCompare(String(b.id))))if(!out.includes(s))out.push(s);
    for(const s of mark.filter(s=>s.kind==='town').sort((a,b)=>(b.pad||0)-(a.pad||0)||String(a.id).localeCompare(String(b.id)))){if(out.length>=LADDER_RINGS)break;if(!out.includes(s))out.push(s);}
    return _ladderSites=out;}
  function ladderRow(bout){return LADDER[Math.max(1,Math.min(12,bout|0))-1];}
  function ladderFighterId(bout){return `ring:${bout}:${ringsState().next[bout]||0}`;}
  function ladderWeapon(bout){let prev=null,w=null;
    for(let b=1;b<=bout;b++){const L=LADDER_WEAPONS,u=seededRng('ringwpn',ladderFighterId(b))();let k=Math.floor(u*L.length);if(L[k]===prev)k=(k+1)%L.length;w=L[k];prev=w;}
    return w;}
  function ladderShieldBout(){return seededRng('ringshield',String(typeof SEED!=='undefined'?SEED:0))()<.5?10:11;}
  function ladderShield(bout){const r=ladderRow(bout);return !!(r.shield||(r.shieldOne&&bout===ladderShieldBout()));}
  // the bout's fighter, built at x,z: its tier's, its moves by bout (the rows off, still seeded when on), its weapon's row, its shield
  function ladderFighter(bout,x,z,key){const r=ladderRow(bout),id=key||ladderFighterId(bout),sh=ladderShield(bout),wpn=ladderWeapon(bout);
    const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,sh?'Bandit Captain':'Bandit',null,{tier:r.tier,arm:wpn==='spear'?{wpn:'spear'}:null})),id);
    e._ring=bout;e._noFeint=!r.feint;e._noHeavy=!r.heavy;e._ringWpn=wpn;
    if(wpn!=='spear')foeRearm(e,wpn); /* S1702 — the rolled weapon in its hand, not the Bandit's own; a spear is the gear kit's, so S1709 builds the body with it (buildFoe's arm) */
    if(r.hpMult){e.maxHp=Math.round(e.maxHp*r.hpMult);e.hp=e.maxHp;}
    return e;}
  // S1644 — arenas-build.md session 3, the yard's brawl (Michael's B on #914). 18h–22h, fists only (your weapon and shield to the rack,
  // as the spar's), against a townsperson at the town's tier with the humanoid row and its fists, in a 5 m ring under the bout's rules
  // (the rope, the yield at a quarter, held at 1, the 0.4 s held blow, spared after 3 s). The stake is 50 gold a side at tier 1 and +50 a
  // tier (100, 150, 200), taken when the brawl is called (placeStake) and paid back doubled on a win (settleStake); a loss keeps it. One
  // brawl a night in each town (worldState.arena.brawl, the character's). A blow after the brawler yields is assault (3 points, as
  // CRIME_PTS), each blow, and the brawler stays down; a blow that kills is the ladder's murder (5 points, the rings shut 28 days). The
  // yard, its ring and the barker who calls it are the look builder's and the quest writer's: brawlStart is what they call. The brawler's
  // name is a placeholder. Named actions: brawlStart, brawlEnd, ringCrime.
  const BRAWL_OPEN=18,BRAWL_CLOSE=22,BRAWL_STAKE=50,BRAWL_STAKE_TIER=50,BRAWL_R=5,RING_BAN_DAYS=28,MURDER_PTS=5;
  let BRAWL=null; /* {foe,site,x,z,tier,stake,held,end,assaults} */
  function brawlOpen(){const h=hourNow();return h>=BRAWL_OPEN&&h<BRAWL_CLOSE;}
  function brawlStake(tier){return BRAWL_STAKE+BRAWL_STAKE_TIER*(Math.max(1,tier)-1);}
  // a crime in the ring, seen by all who watch it: the town's favour, its bounty (25 a point) and the record, as a struck townsman's
  function ringCrime(siteId,kind,pts){if(siteId)addFavor(siteId,-pts);const C=worldState.crime||(worldState.crime={});
    if(siteId){const c=C[siteId]||(C[siteId]={bounty:0,debt:0,last:0});c.bounty+=25*pts;c.debt+=pts;c.last=dayNow();}
    (worldState.crimes||(worldState.crimes=[])).push({kind,site:siteId||null,house:null,day:dayNow(),min:absMin()});
    if(kind==='murder'&&siteId)sendGuardAfter(siteId);} /* S1663 — the guard comes: the town's nearest on duty runs you down */
  function brawlStart(o){o=o||{};if(BOUT||SPAR||BRAWL)return {say:'You are already in the ring.'};if(!o.force&&!brawlOpen())return {say:'The brawls are after dark.'};
    const site=o.site||'yard',A=arenaState();if(A.brawl[site]===dayNow())return {say:'One brawl a night here.'};
    const x=o.x,z=o.z,tier=o.tier!=null?o.tier:worldTierAt(x,z),stake=brawlStake(tier);
    if(gold<stake)return {say:`The stake is ${stake} gold.`};
    if(!placeStake(stake,'brawl:'+site))return {say:`The stake is ${stake} gold.`};
    const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,'Bandit',null,{tier})),'brawl:'+site+':'+dayNow());
    e.name=e.displayName=o.name||'The brawler';e._disarmed=true;e._questTag='yard';e.homeX=x;e.homeZ=z;
    if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);
    const held=kitHold();A.brawl[site]=dayNow();
    BRAWL={foe:e,site,x,z,tier,stake,held,end:null,assaults:0};
    boutStart({foe:e,x,z,r:BRAWL_R,on:{
      yield:()=>showMsg(`${e.name} goes down on one knee.`,'#e8d8a0'),
      struck:()=>{BRAWL.assaults++;ringCrime(site,'assault',CRIME_PTS.assault);showMsg(`You struck ${e.name} after the yield. That is assault.`,'#ff6060');},
      won:()=>brawlEnd('won'),lost:(b,how)=>brawlEnd('lost',how),murder:()=>brawlEnd('murder')}});
    showMsg(`The ring closes. ${stake} gold a side. Fists.`,'#e8d8a0');return {ok:true,tier,stake};}
  function brawlEnd(how,why){const B=BRAWL;if(!B)return null;BRAWL=null;boutEnd(B.foe);const e=B.foe;
    if(how==='murder'){ringCrime(B.site,'murder',MURDER_PTS);arenaState().banUntil=Math.max(arenaState().banUntil||0,dayNow()+RING_BAN_DAYS);settleStake(false);}
    else{if(e&&!e.dead){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}
      const k=staggered.findIndex(q=>q.e===e);if(k>=0)staggered.splice(k,1);}
    let paid=0;if(how==='won')paid=settleStake(true,2);else if(how==='lost'){settleStake(false);PHP=Math.max(PHP,1);if(typeof updateHUD==='function')updateHUD();}else if(how!=='murder')settleStake(true,1); /* called off: the stake comes back */
    kitReturn(B.held);B.end=how;B.paid=paid;
    showMsg(how==='won'?`${e.name} is spared. The stakes are yours: ${paid} gold.`:how==='lost'?(why==='rope'?'You step over the rope. The stakes go to the other side.':'You go down. The stakes go to the other side.'):how==='murder'?`${e.name} is dead. The yard goes quiet, and the rings of the Mark are shut to you.`:'The brawl is called off. Your stake comes back.','#e8d8a0');
    return B;}
  function tickBrawl(dt){const B=BRAWL;if(!B)return;if(!BOUT||BOUT.foe!==B.foe){brawlEnd('left');return;}boutTick(dt);}
  // S2314 — festivals B session 2, Riverfair's butts (Michael's B on #1628, docs/design/festivals.md, *The contests*). On Riverfair
  // (Haysel 18), 10h to 14h, in a Gatelands town keeping it full or named (festivalState), you shoot three ends of three arrows from
  // a mark at a butt 30, then 50, then 70 m off: a face 1.2 m across, rings of 0.2, 0.4 and 0.6 m scoring 5, 3 and 1. You win if
  // your nine beat the best of three townsfolk, whose skill is seeded by festival, site and year (20–45 a village, 30–60 a town,
  // 40–75 a city) and whose arrows fall about the centre by BUTT_SPREAD (each axis, metres per metre of range: 0.003 at skill 100,
  // 0.015 at 0; the city's 75 averages about 23 of 45, a village's 30 about 11). A win pays 40 + 20 gold a tier above the first (the
  // brawl's 50 + 50 less: no stake), a silver arrow named for the town and year, and +1 Bow once a year whatever the town. One try a
  // town a year (worldState.festivals['riverfair:'+site], the character's). Once begun it runs to its end: an arrow loosed off the
  // mark (BUTT_MARK_R) does not count, and walking BUTT_LEAVE from the mark, or running out of arrows, ends it with what is shot.
  // The mark, the butt's look and the marshal's words are the look builder's and the quest writer's: buttsStart({site,x,z,dx,dz})
  // is what they call, and the straw boss here is a placeholder. Named actions: buttsStart, buttsEnd. Rolls: seededRng('butts', …).
  const BUTT_ENDS=[30,50,70],BUTT_RINGS=[[.2,5],[.4,3],[.6,1]],BUTT_R=.6,BUTT_Y=1.2,BUTT_OPEN=10,BUTT_CLOSE=14,BUTT_MARK_R=1.5,BUTT_LEAVE=20,
    BUTT_SPREAD=[.003,.012],BUTT_PURSE=40,BUTT_PURSE_TIER=20,BUTT_SKILL={village:[20,45],town:[30,60],city:[40,75]},BUTT_FLIGHT=8;
  // S2392 — an arrow from the mark flies until it lands or meets the face (BUTT_FLIGHT s, not ARROW_LIFE's 2.2): a hunting bow's
  // full draw (28 m/s, 4 m/s² of drop) needs 2.55 s at the least to reach 70 m, so the third end could not be hit before.
  let BUTTS=null; /* {site,x,z,dx,dz,end,shots:[{end,arrow,score}],rivals,mesh,year,tier} */
  function buttScore(r){for(const [rr,s] of BUTT_RINGS)if(r<=rr)return s;return 0;}
  // the three rivals: their skill and their nine arrows, seeded by festival, site and year (a friend meets the same field)
  function buttRivals(site,year){const r=seededRng('butts',site.id+':'+year),R=BUTT_SKILL[site.kind]||BUTT_SKILL.town,out=[];
    for(let k=0;k<3;k++){const sk=Math.round(R[0]+r()*(R[1]-R[0])),ends=[];
      for(const D of BUTT_ENDS){const sg=D*(BUTT_SPREAD[0]+BUTT_SPREAD[1]*(1-sk/100)),e=[];
        for(let a=0;a<3;a++){const u=Math.max(1e-9,r()),rad=sg*Math.sqrt(-2*Math.log(u));r();e.push(buttScore(rad));} /* Rayleigh: a 2-D normal's distance */
        ends.push(e);}
      out.push({skill:sk,ends,total:ends.flat().reduce((a,b)=>a+b,0)});}
    return out;}
  function buttsOpenFor(site,o){o=o||{};const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return {say:'There are no butts here.'};
    const h=festivalHere(s.id);if(!h||h.f.key!=='riverfair')return {say:'The butts are shot at Riverfair.'};
    if(h.state==='thin')return {say:'There’s no shooting this year. The town can’t find the purse.'};
    const hr=hourNow();if(!o.force&&(hr<BUTT_OPEN||hr>=BUTT_CLOSE))return {say:`The butts are shot from ${BUTT_OPEN}:00 to ${BUTT_CLOSE}:00.`};
    const F=worldState.festivals||{},me=F['riverfair:'+s.id],yr=calDay(absMin()).year;if(me&&me.year===yr)return {say:'You have shot here this year.'};
    return {ok:true,site:s,state:h.state,year:yr};}
  function buttMesh(){if(window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.props&&PKIT.props.butt)try{return PKIT.props.butt().group;}catch(e){console.warn('butt',e);} /* S2331 — the kit's butt and bales, its origin the face's middle (38-kit.js) */
    const g=new THREE.Group(),straw=new THREE.MeshLambertMaterial({color:0xb89a58});
    const boss=new THREE.Mesh(new THREE.CylinderGeometry(BUTT_R+.08,BUTT_R+.08,.3,20),straw);boss.rotation.x=Math.PI/2;g.add(boss);
    const cols=[0xe8e0c8,0x3a5a8a,0xc0a030];for(let k=BUTT_RINGS.length-1;k>=0;k--){const f=new THREE.Mesh(new THREE.CircleGeometry(BUTT_RINGS[k][0],20),new THREE.MeshLambertMaterial({color:cols[k]}));f.position.z=.152+.002*(2-k);g.add(f);}
    for(const sx of [-.45,.45]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.08,BUTT_Y+.2,.08),straw);leg.position.set(sx,-(BUTT_Y)/2+.05,-.25);leg.rotation.x=.25;g.add(leg);}
    return g;}
  function buttPlace(B){const D=BUTT_ENDS[B.end],x=B.x+B.dx*D,z=B.z+B.dz*D,y=activeTerrainH(x,z)+BUTT_Y;B.cx=x;B.cy=y;B.cz=z;
    if(B.mesh){B.mesh.position.set(x,y,z);B.mesh.rotation.y=Math.atan2(-B.dx,-B.dz);}}
  function buttsStart(o){o=o||{};if(BOUT||SPAR||BRAWL||LBOUT||BUTTS||FAIRRING||DISP)return {say:'You are already in a contest.'};
    const k=buttsOpenFor(o.site,o);if(!k.ok)return k;if(!EQ.weapon||weaponSkill(EQ.weapon)!=='bow'||!EQ.ammo)return {say:'You’ll want a bow and arrows for the butts.'};
    const s=k.site,Ln=o.x==null&&typeof buttsLaneOf==='function'?buttsLaneOf(s):null; /* S2331 — the town's own lane (#1672 A): its mark and its line */
    const x=o.x!=null?o.x:Ln?Ln.x:px,z=o.z!=null?o.z:Ln?Ln.z:pz;let dx=o.dx,dz=o.dz;if(dx==null&&Ln){dx=Ln.dx;dz=Ln.dz;}if(dx==null){dx=-Math.sin(yaw);dz=-Math.cos(yaw);}const n=Math.hypot(dx,dz)||1;
    const B=BUTTS={site:s,x,z,dx:dx/n,dz:dz/n,end:0,shots:[],year:k.year,tier:o.tier!=null?o.tier:worldTierAt(s.x,s.z),rivals:buttRivals(s,k.year),mesh:o.mesh===false?null:buttMesh()};
    const F=worldState.festivals||(worldState.festivals={});F['riverfair:'+s.id]=Object.assign({},F['riverfair:'+s.id],{year:k.year,won:false,score:0}); /* S2324 — the act's year stays */ /* the try is used once you step up */
    if(B.mesh){sc.add(B.mesh);if(typeof buttsLaneShow==='function')buttsLaneShow(s,false);}buttPlace(B);
    showMsg(`The butts. Three ends of three, at ${BUTT_ENDS.join(', ')} m. The best of the town shot ${Math.max(...B.rivals.map(q=>q.total))}.`,'#e8d8a0');
    return {ok:true,rivals:B.rivals.map(q=>q.total)};}
  // fireArrow's: an arrow loosed from the mark is the end's next, up to three an end
  function buttsLoose(arrow){const B=BUTTS;if(!B)return false;
    if(Math.hypot(px-B.x,pz-B.z)>BUTT_MARK_R){showMsg('Shoot from the mark, or it doesn’t count.','#e8d8a0');return false;}
    const inEnd=B.shots.filter(q=>q.end===B.end).length;if(inEnd>=3)return false;
    const shot={end:B.end,arrow,score:null};B.shots.push(shot);arrow.userData.butt=shot;arrow.userData.life=Math.max(arrow.userData.life||0,BUTT_FLIGHT);return true;}
  // tickArrowMotion's, each sub-step: the arrow crossing the butt's face. True when it struck the face (planted there).
  function buttsCross(arrow,ddx,ddy,ddz){const B=BUTTS,ud=arrow.userData,shot=ud.butt;if(!B||!shot||shot.score!=null||shot.end!==B.end)return false;
    const p=arrow.position,d1=(p.x-B.cx)*B.dx+(p.z-B.cz)*B.dz,d0=d1-(ddx*B.dx+ddz*B.dz);if(!(d0<0&&d1>=0))return false;
    const t=d0/(d0-d1),hx=p.x-ddx*(1-t),hy=p.y-ddy*(1-t),hz=p.z-ddz*(1-t),lat=(hx-B.cx)*B.dz-(hz-B.cz)*B.dx,r=Math.hypot(lat,hy-B.cy);
    shot.score=buttScore(r);shot.r=r;if(!shot.score)return false;
    p.set(hx-B.dx*.05,hy,hz-B.dz*.05);if(typeof skillUse==='function')skillUse('bow',1,'butts:'+shot.end+':'+B.shots.indexOf(shot));return true;}
  function tickButts(){const B=BUTTS;if(!B)return;
    if(Math.hypot(px-B.x,pz-B.z)>BUTT_LEAVE){showMsg('You walk off the mark. The marshal scratches your name.','#e8d8a0');buttsEnd('left');return;}
    for(const q of B.shots)if(q.score==null){const ud=q.arrow.userData;if(ud.stuck||!q.arrow.parent||ud.life<=0)q.score=0;}
    const E=B.shots.filter(q=>q.end===B.end);
    if(E.length===3&&E.every(q=>q.score!=null)){const t=E.reduce((a,q)=>a+q.score,0);showMsg(`At ${BUTT_ENDS[B.end]} m: ${E.map(q=>q.score).join(', ')}. ${t} for the end.`,'#e8d8a0');
      B.end++;if(B.end>=BUTT_ENDS.length){buttsEnd('shot');return;}buttPlace(B);return;}
    if(!EQ.ammo&&B.shots.every(q=>q.score!=null)){showMsg('Your quiver’s empty.','#e8d8a0');buttsEnd('shot');}}
  function buttsTotal(B){return B.shots.reduce((a,q)=>a+(q.score||0),0);}
  function buttsEnd(how){const B=BUTTS;if(!B)return null;BUTTS=null;if(B.mesh&&B.mesh.parent)B.mesh.parent.remove(B.mesh);if(typeof buttsLaneShow==='function')buttsLaneShow(B.site,true);
    const total=buttsTotal(B),best=Math.max(...B.rivals.map(q=>q.total)),won=how==='shot'&&total>best,F=worldState.festivals||(worldState.festivals={});
    const me=F['riverfair:'+B.site.id]||(F['riverfair:'+B.site.id]={year:B.year});me.score=total;me.won=won;
    let paid=0,skill=false;if(won){paid=payPurse(BUTT_PURSE+BUTT_PURSE_TIER*(Math.max(1,B.tier)-1));
      bagAdd({name:`Silver Arrow of ${B.site.name||'Riverfair'}`,ico:'🏹',type:'misc',weight:.1,buyPrice:0,sellMult:0,keepsake:'riverfair',site:B.site.id,year:B.year,desc:`Won at the butts, Riverfair, in the ${calOrd(B.year)} year of the Peace.`});
      festCrown('riverfair',B.site,B.year);const S=F.skill||(F.skill={});if(S.riverfair!==B.year){S.riverfair=B.year;skill=buttsSkillUp('bow');}}
    showMsg(won?`${total} against ${best}. The purse is yours: ${paid} gold, and a silver arrow.${skill?' Your Bow rises.':''}`:how==='shot'?`${total} against ${best}. Not this year.`:`Your nine are not shot. Not this year.`,'#e8d8a0');
    B.how=how;B.total=total;B.best=best;B.won=won;B.paid=paid;B.skill=skill;return B;}
  // the contest's point of skill: a level, as a skill book's (the level's marks too)
  function buttsSkillUp(id){const S=skillsReady(),s=S[id];if(!s||s.lv>=100)return false;s.lv++;skillMark(id,1);return true;}
  // S2315 — festivals B session 3, the Strait Fair's ring (Michael's B on #1628, docs/design/festivals.md, *The contests*). On the
  // Strait Fair (Highsun 4), 5h to 12h, in a Markish town keeping it full or named, you fight three quarrels in a row in the ring,
  // fists only (your weapon and shield to the rack, as the brawl's), each a bout to a yield under the bout's rules (the rope, the
  // yield at a quarter, the 0.4 s held blow, spared after 3 s, the ring holds you at 1). The three are the brawl's fighter by the
  // town's tier (worldTierAt), keyed by site, year and quarrel. Win all three and the purse is 40 + 20 gold a tier above the first,
  // the reeve's iron ring named for the town and year, and +1 Hand-to-hand once a year whatever the town. A loss in any quarrel ends
  // it with nothing; there is no stake. A blow after a yield is assault (as the brawl's), a kill murder (the ladder's: 5 points, the
  // rings of the Mark shut 28 days). One try a town a year (worldState.festivals['straitfair:'+site]). The ring's rope and the reeve
  // who calls it are the look builder's and the quest writer's: fairRingStart({site,x,z}) is what they call, and the fighters' names
  // and the lines here are placeholders. Named actions: fairRingStart, fairRingEnd.
  const FAIR_OPEN=5,FAIR_CLOSE=12,FAIR_R=5,FAIR_N=3,FAIR_PURSE=40,FAIR_PURSE_TIER=20,FAIR_NAMES=['The first comer','The second comer','The third comer'];
  let FAIRRING=null; /* {site,x,z,tier,year,n,foe,held,assaults,end} */
  function fairRingOpenFor(site,o){o=o||{};const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return {say:'There is no ring here.'};
    const h=festivalHere(s.id);if(!h||h.f.key!=='straitfair')return {say:'The ring is fought at the Strait Fair.'};
    if(h.state==='thin')return {say:'No ring this year. The town’s too lean to put a purse on it.'};
    const hr=hourNow();if(!o.force&&(hr<FAIR_OPEN||hr>=FAIR_CLOSE))return {say:`The ring is fought from ${FAIR_OPEN}:00 till noon.`};
    if(dayNow()<(arenaState().banUntil||0))return {say:'The rings of the Mark are shut to you.'};
    const F=worldState.festivals||{},me=F['straitfair:'+s.id],yr=calDay(absMin()).year;if(me&&me.year===yr)return {say:'You have fought here this year.'};
    return {ok:true,site:s,state:h.state,year:yr};}
  function fairRingFoe(R){const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,R.x,R.z,'Bandit',null,{tier:R.tier})),`strait:${R.site.id}:${R.year}:${R.n}`);
    e.name=e.displayName=FAIR_NAMES[R.n]||'The comer';e._disarmed=true;e._questTag='straitfair';e.homeX=R.x;e.homeZ=R.z;
    if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);return e;}
  function fairRingDrop(e){if(!e)return;boutEnd(e);if(!e.dead){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}
    const k=staggered.findIndex(q=>q.e===e);if(k>=0)staggered.splice(k,1);}
  function fairRingBout(R){const e=R.foe=fairRingFoe(R);
    boutStart({foe:e,x:R.x,z:R.z,r:FAIR_R,on:{
      yield:()=>showMsg(`${e.name} goes down on one knee.`,'#e8d8a0'),
      struck:()=>{R.assaults++;ringCrime(R.site.id,'assault',CRIME_PTS.assault);showMsg(`You struck ${e.name} after the yield. That is assault.`,'#ff6060');},
      won:()=>{fairRingDrop(e);R.n++;if(R.n>=FAIR_N){fairRingEnd('won');return;}showMsg(`${e.name} is spared. ${FAIR_NAMES[R.n]} steps over the rope.`,'#e8d8a0');fairRingBout(R);},
      lost:(b,how)=>fairRingEnd('lost',how),murder:()=>fairRingEnd('murder')}});}
  function fairRingStart(o){o=o||{};if(BOUT||SPAR||BRAWL||LBOUT||BUTTS||FAIRRING||DISP)return {say:'You are already in a contest.'};
    const k=fairRingOpenFor(o.site,o);if(!k.ok)return k;const s=k.site,FR=o.x==null&&typeof fairRingOf==='function'?fairRingOf(s):null,x=o.x!=null?o.x:FR?FR.x:px,z=o.z!=null?o.z:FR?FR.z:pz; /* S2333 — no middle given: the town's ring (the look builder's) */
    const R=FAIRRING={site:s,x,z,tier:o.tier!=null?o.tier:worldTierAt(s.x,s.z),year:k.year,n:0,foe:null,held:kitHold(),assaults:0,end:null};
    const F=worldState.festivals||(worldState.festivals={});F['straitfair:'+s.id]=Object.assign({},F['straitfair:'+s.id],{year:k.year,won:false,quarrels:0}); /* S2324 — the act's year stays */
    showMsg('The rope goes up. Three quarrels, fists, each to a yield.','#e8d8a0');fairRingBout(R);return {ok:true,tier:R.tier};}
  function fairRingEnd(how,why){const R=FAIRRING;if(!R)return null;FAIRRING=null;const e=R.foe;
    if(how==='murder'){ringCrime(R.site.id,'murder',MURDER_PTS);arenaState().banUntil=Math.max(arenaState().banUntil||0,dayNow()+RING_BAN_DAYS);boutEnd(e);}
    else fairRingDrop(e);
    if(how==='lost'){PHP=Math.max(PHP,1);if(typeof updateHUD==='function')updateHUD();}
    kitReturn(R.held);const F=worldState.festivals||(worldState.festivals={}),me=F['straitfair:'+R.site.id]||(F['straitfair:'+R.site.id]={year:R.year});
    me.quarrels=R.n;me.won=how==='won';let paid=0,skill=false;
    if(me.won){paid=payPurse(FAIR_PURSE+FAIR_PURSE_TIER*(Math.max(1,R.tier)-1));
      bagAdd({name:`Reeve’s Iron Ring of ${R.site.name||'the Strait Fair'}`,ico:'💍',type:'misc',weight:.05,buyPrice:0,sellMult:0,keepsake:'straitfair',site:R.site.id,year:R.year,desc:`Won in the ring at the Strait Fair, in the ${calOrd(R.year)} year of the Peace.`});
      festCrown('straitfair',R.site,R.year);const S=F.skill||(F.skill={});if(S.straitfair!==R.year){S.straitfair=R.year;skill=buttsSkillUp('hand');}}
    showMsg(how==='won'?`Three quarrels, three yields. The purse is yours: ${paid} gold, and the reeve’s ring.${skill?' Your Hand-to-hand rises.':''}`:how==='murder'?`${e?e.name:'The fighter'} is dead. The fair goes quiet, and the rings of the Mark are shut to you.`:how==='lost'?(why==='rope'?'You step over the rope. Not this year.':'You go down. Not this year.'):'The ring breaks up. Not this year.','#e8d8a0');
    R.end=how;R.paid=paid;R.skill=skill;return R;}
  function tickFairRing(dt){const R=FAIRRING;if(!R)return;if(!BOUT||BOUT.foe!==R.foe){fairRingEnd('left');return;}boutTick(dt);}
  // S2319 — festivals B session 4, the Commencement's disputation (Michael's B on #1628, docs/design/festivals.md, *The contests*). On
  // the Commencement (Shearing 6), 9:00 to 12:00, in an Aurennais town keeping it full or named, the examiners put three questions,
  // each upon a book the academy keeps: three of DISP_BOOKS (the nine *Festivals on the Calendar, IV* names, those the game holds),
  // drawn by seededRng('disputation', site and year), so a friend at the same table is asked the same three. A question is answered
  // from the book if you have read it (booksRead), or argued: a Speech check, passed at DISP_CHECK (40 for the first, 55 the second,
  // 70 the third; the page's 40 + 15 a question), read off the level, no roll. Two of three win: the purse 40 + 20 gold a tier above
  // the first, the scholar's seal named for the town and year, and +1 Speech once a year whatever the town; each question answered is
  // a use of Speech at full weight. Losing costs the try. Once begun it runs to its end, past noon too; walking DISP_LEAVE from the
  // table withdraws you, a loss. One try a town a year (worldState.festivals['disputation:'+site], the character's). The table, the
  // examiners and their questions' words are the look builder's and the quest writer's: dispStart({site,x,z}) and dispTopics() are
  // what they call, and the lines here are placeholders. Named actions: dispStart, dispAnswer, dispEnd.
  const DISP_OPEN=9,DISP_CLOSE=12,DISP_N=3,DISP_WIN=2,DISP_CHECK=[40,55,70],DISP_LEAVE=12,DISP_PURSE=40,DISP_PURSE_TIER=20,
    DISP_BOOKS=['aldrics_third','stoics_rampart','fletchers_hand','winds_account','letters_from_ashwold','of_binding_stones','on_the_seals','seventh_niche','words_on_stones'];
  let DISP=null; /* {site,x,z,tier,year,qs:[book ids],n,answers:[{book,how,ok}],end} */
  function dispBook(id){return BOOKS.find(b=>b.id===id)||null;}
  // the three, seeded by site and year: a Fisher–Yates draw of the pool the game holds
  function dispQuestions(site,year){const r=seededRng('disputation',site.id+':'+year),P=DISP_BOOKS.filter(dispBook);
    for(let i=P.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[P[i],P[j]]=[P[j],P[i]];}return P.slice(0,DISP_N);}
  function dispOpenFor(site,o){o=o||{};const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return {say:'There is no disputation here.'};
    const h=festivalHere(s.id);if(!h||h.f.key!=='commencement')return {say:'The disputation sits at the Commencement.'};
    if(h.state==='thin')return {say:'No disputation this year. The town has not subscribed the purse.'};
    const hr=hourNow();if(!o.force&&(hr<DISP_OPEN||hr>=DISP_CLOSE))return {say:`The examiners sit from ${DISP_OPEN}:00 till noon.`};
    const F=worldState.festivals||{},me=F['disputation:'+s.id],yr=calDay(absMin()).year;if(me&&me.year===yr)return {say:'You have sat here this year.'};
    return {ok:true,site:s,state:h.state,year:yr};}
  function dispAsk(D){const b=dispBook(D.qs[D.n]);showMsg(`The ${['first','second','third'][D.n]||'next'} question, upon ${b?b.name:'a book'}.`,'#e8d8a0');}
  function dispStart(o){o=o||{};if(BOUT||SPAR||BRAWL||LBOUT||BUTTS||FAIRRING||DISP)return {say:'You are already in a contest.'};
    const k=dispOpenFor(o.site,o);if(!k.ok)return k;const s=k.site,x=o.x!=null?o.x:px,z=o.z!=null?o.z:pz;
    const D=DISP={site:s,x,z,tier:o.tier!=null?o.tier:worldTierAt(s.x,s.z),year:k.year,qs:dispQuestions(s,k.year),n:0,answers:[],end:null};
    const F=worldState.festivals||(worldState.festivals={});F['disputation:'+s.id]=Object.assign({},F['disputation:'+s.id],{year:k.year,won:false,answered:0}); /* S2324 — the act's year stays */ /* the try is used once you sit */
    showMsg('The examiners are seated. Three questions, each upon a book; two answered carry the seal.','#e8d8a0');dispAsk(D);
    return {ok:true,qs:D.qs.slice(),tier:D.tier};}
  // the question now put: 'book' answers it only if you have read its book; 'argue' is the Speech check at this question's DISP_CHECK
  function dispCanBook(){const D=DISP;return !!D&&D.n<DISP_N&&booksRead.has(D.qs[D.n]);}
  function dispAnswer(how){const D=DISP;if(!D||D.n>=DISP_N)return null;const book=D.qs[D.n],need=DISP_CHECK[D.n];
    if(how==='book'&&!booksRead.has(book))return {say:'You have not read it.'};
    const ok=how==='book'||skillLv('speech')>=need;D.answers.push({book,how,ok,need});
    if(ok&&typeof skillUse==='function')skillUse('speech',1,'disputation:'+D.site.id+':'+D.year+':'+D.n);
    showMsg(ok?'The examiners allow it.':'The examiners cannot allow it.','#e8d8a0');
    D.n++;const right=D.answers.filter(a=>a.ok).length;
    if(D.n>=DISP_N)dispEnd(right>=DISP_WIN?'won':'lost');else dispAsk(D);
    return {ok,right,n:D.n};}
  function dispEnd(how){const D=DISP;if(!D)return null;DISP=null;const right=D.answers.filter(a=>a.ok).length,won=how==='won'&&right>=DISP_WIN;
    const F=worldState.festivals||(worldState.festivals={}),me=F['disputation:'+D.site.id]||(F['disputation:'+D.site.id]={year:D.year});
    me.answered=right;me.won=won;let paid=0,skill=false;
    if(won){paid=payPurse(DISP_PURSE+DISP_PURSE_TIER*(Math.max(1,D.tier)-1));
      bagAdd({name:`Scholar’s Seal of ${D.site.name||'the Commencement'}`,ico:'🔏',type:'misc',weight:.05,buyPrice:0,sellMult:0,keepsake:'commencement',site:D.site.id,year:D.year,desc:`Sealed at the Commencement, ${D.site.name||'Aurenne'}, in the ${calOrd(D.year)} year of the Peace.`});
      festCrown('commencement',D.site,D.year);const S=F.skill||(F.skill={});if(S.commencement!==D.year){S.commencement=D.year;skill=buttsSkillUp('speech');}}
    const nw=['None','One','Two','Three'][right]||String(right);
    showMsg(won?`${nw} of three. The purse is yours: ${paid} gold, and the scholar’s seal.${skill?' Your Speech rises.':''}`:how==='left'?'You leave the table. The examiners enter it as withdrawn.':`${nw} of three. Not this year.`,'#e8d8a0');
    D.end=how;D.right=right;D.paid=paid;D.skill=skill;return D;}
  function tickDisp(){const D=DISP;if(!D)return;if(Math.hypot(px-D.x,pz-D.z)>DISP_LEAVE)dispEnd('left');}
  // the presiding examiner's topics (the quest writer's words go here): sit, and while a question is put, answer from the book or argue it
  function dispTopics(site){return [
    {label:'I would sit the disputation.',quest:true,avail:()=>!DISP,fn:()=>{const k=dispStart({site});return k.ok?'The first question is put.':k.say;}},
    {label:'Answer from the book.',quest:true,avail:()=>dispCanBook(),fn:()=>{const a=dispAnswer('book');return a&&a.say?a.say:'Entered as answered.';}},
    {label:'Argue it.',quest:true,avail:()=>!!DISP&&DISP.n<DISP_N,fn:()=>{const a=dispAnswer('argue');return a&&a.say?a.say:a&&a.ok?'Allowed.':'Not allowed.';}}];}
  // S2320 — festivals B session 5, the post and the town's memory (Michael's B on #1628, docs/design/festivals.md: "The winner's name
  // is cut on a post (as ringPostNames does) and said by the town until next year's"). Each island's fair has one contest (FEST_CONTEST);
  // its champion a town and year is worldState.festChampions['<key>:'+site] = {year, name, you} (the world's: the post is the town's),
  // written when you win (festCrown, from buttsEnd, fairRingEnd, dispEnd). A year you did not win, the town's own champion stands: a
  // name of the town's people, seeded by festival, site and year (a friend reads the same post). The town says the champion whose
  // contest has closed, this year's after the window, last year's before it, until the next (festChampionNow). No champion where the
  // town keeps no contest now (a thin year, or kept not at all) beyond those already cut. The post (festPostNames) carries the last
  // FEST_POST_N, newest first. Where the post stands and what the town says of its champion are the look builder's and the quest
  // writer's: festPostNames(site) and festChampionNow(site) are what they read. Named action: festCrown.
  const FEST_CONTEST={riverfair:BUTT_CLOSE,straitfair:FAIR_CLOSE,commencement:DISP_CLOSE},FEST_POST_N=5;
  function festContestOf(site){const s=typeof site==='string'?siteAnywhere(site):site;if(!s||s.x==null)return null;const isle=isleAt(s.x,s.z);
    return FESTIVALS.find(f=>f.nation===isle&&FEST_CONTEST[f.key]!=null)||null;}
  // the minute this year's window closes: the festival's day at its contest's last hour
  function festCloseAt(f,year){const mAbs=(year-CAL.startYear)*CAL.months+f.month-CAL.startMonth;return (mAbs*CAL.monthLen+f.dom-1)*1440+FEST_CONTEST[f.key]*60;}
  function festCrown(key,site,year){const C=worldState.festChampions||(worldState.festChampions={});
    C[key+':'+site.id]={year,name:typeof playerName==='string'&&playerName?playerName:'Traveller',you:true};return C[key+':'+site.id];}
  function festTownChampion(site,key,year){const r=seededRng('champion',key+':'+site.id+':'+year),gp=peopleOfSite(site),bank=NAMES[(PEOPLES[gp]||PEOPLES.gatelander).names]||NAMES.irish;
    const L=r()<.4&&bank.f&&bank.f.length?bank.f:bank.m;return {year,name:L[Math.floor(r()*L.length)],you:false};}
  // the champion of a year's contest, once its window has closed (null before, or before the calendar began)
  function festChampion(site,key,year){const s=typeof site==='string'?siteAnywhere(site):site,f=FESTIVALS.find(q=>q.key===key);if(!s||!f||year<CAL.startYear)return null;
    const at=festCloseAt(f,year);if(at<0)return null;const C=(worldState.festChampions||{})[key+':'+s.id];if(C&&C.year===year)return C;
    if((worldState.gameTimeAbsMinutes||0)<at)return null;return festTownChampion(s,key,year);}
  function festChampionNow(site){const s=typeof site==='string'?siteAnywhere(site):site,f=festContestOf(s);if(!f)return null;
    const st=festivalState(s);if(st==='none'||st==='thin'){const C=(worldState.festChampions||{})[f.key+':'+s.id];return C?Object.assign({key:f.key},C):null;}
    const yr=calDay(absMin()).year;const c=festChampion(s,f.key,yr)||festChampion(s,f.key,yr-1);return c?Object.assign({key:f.key},c):null;}
  // the post: the last FEST_POST_N champions, newest first
  function festPostNames(site){const s=typeof site==='string'?siteAnywhere(site):site,f=festContestOf(s);if(!f)return [];const yr=calDay(absMin()).year,out=[];
    for(let y=yr;y>=CAL.startYear&&out.length<FEST_POST_N;y--){const c=festChampion(s,f.key,y);if(c)out.push(c);}return out;}
  // S2321 — First Snow's night (festivals B session 5; draft II's rule: the first day in Culling or Longnight that the snow lies over
  // the town at 18:00, else Culling 28). The only snow the game keeps is the weather where you stand (WX.cover), so a town's night is
  // read when you are in it: from 18:00 on a day of Culling before the 28th, snow lying at FIRSTSNOW_COVER (the level the herbs' snow
  // reads), in a town of the Mark that has no night yet this year, writes worldState.firstSnow[site]={year,n} (the world's) and First
  // Snow is kept there that day (festivalHere), not again on the 28th. A town you are not in keeps the fallback. Snow after the 28th is
  // too late: the night has been sat. Named action: firstSnowLies.
  const FIRSTSNOW_COVER=.5,FIRSTSNOW_HOUR=18,FIRSTSNOW_MONTH=8;
  function firstSnowLies(site,at){const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return null;const c=calDay(at);
    const R=worldState.firstSnow||(worldState.firstSnow={});if(R[s.id]&&R[s.id].year===c.year)return null;R[s.id]={year:c.year,n:c.n};
    if(typeof addLog==='function')addLog('❄',`The first snow lies at ${s.name}. The town sits up tonight.`);return R[s.id];}
  let _fsT=0;function tickFirstSnow(){_fsT-=1/60;if(_fsT>0)return;_fsT=2;
    if(typeof WX==='undefined'||(WX.cover||0)<FIRSTSNOW_COVER||hourNow()<FIRSTSNOW_HOUR)return;
    const c=calDay();if(c.month!==FIRSTSNOW_MONTH||c.dom>=28)return;
    const S=nearSite();if(!S||!S.site||!(S.site.kind in BASE_P)||isleAt(S.site.x,S.site.z)!=='mark')return;
    const r=(worldState.firstSnow||{})[S.site.id];if(r&&r.year===c.year)return;firstSnowLies(S.site);}
  // S2324 — the festivals' acts, the Gatelands' first two (Michael's B on #1628, docs/design/festivals.md: "the custom and the act" in a
  // full or thin year, and in a named town "the act is given, not sold"; the acts and their lines are *Festivals on the Calendar, I*
  // §3 and §4, word for word). The Greening's ribbon: on the day, within FEST_POLE_R of the green's middle (the pole is the look
  // builder's). Riverfair's cup: from 12:00 to 13:00, within FEST_WATER_R of the town's water (its river quay's foot, else its well).
  // Once a year a town: worldState.festivals['<key>:'+site].act = year (the character's, beside the contest's record, which keeps it),
  // actN the day it was done. After the ribbon, the next Gatelander of that town to greet you that day says so, once (thanked).
  // The priest's walk to the water at noon and his line are owed to the townsfolk's hours. Named action: festAct.
  const FEST_POLE_R=4,FEST_WATER_R=6,FEST_BLESS_H=12;
  const FEST_ACTS={greening:{prompt:'Press \'E\' to tie a ribbon to the pole',ico:'🎀',
      log:'You tie a ribbon to the pole among the town’s. It is not a house’s colour, and nobody minds.',
      thanks:'That was yours, the plain one? Good. The pole doesn’t care who you are, only that you came.',who:'gatelander'},
    riverfair:{prompt:'Press \'E\' to pour a cup for the sea',ico:'🐴',log:'You pour a cup into the water. It goes the way the river goes.'},
    blaze:{prompt:'Press \'E\' to put a log on the fire',ico:'🔥',night:true,who:'markman', /* S2326 — draft II §2 */
      log:'You put a log on the fire. It catches. Someone you don’t know claps you once on the shoulder and moves off.',
      thanks:'Saw your log go on. Good. A stranger’s log burns same as ours.'},
    firstsnow:{prompt:'Press \'E\' to sit with them till first light',ico:'❄',night:true,from:18,sit:true,who:'markman', /* S2338 — draft II §4 */
      log:'You sat the night out with them. Somebody told the year’s dead by their nicknames. Nobody asked yours.',
      after:'You sat it out. Aye. That’s a winter. You’re from here now, near enough.'}};
  const FEST_LORD_LINE={greening:{who:'gatelander',line:'It’s the Greening, and I’ve no business for anyone who isn’t carrying a lamb. Come back tomorrow, when the beasts are counted and the arguing starts.'},
    blaze:{who:'markman',line:'Blaze. No business till tomorrow. Bring a log or stand back from the fire.'},
    commencement:{who:'aurennais',line:'It is the Commencement, Master. I am reading names at ten, and I have nothing else to read before then. Tomorrow, if it is business.'}, /* S2342 — draft III §2 */
    lamps:{who:'aurennais',line:'It is the Lamps tonight, Master. I keep no business after noon on this day, and before noon only a little.'}, /* S2342 — draft III §4 */
    caravan:{who:'aurennais',line:'The caravan is in, Master, and the scale is the only business in the town today. Tomorrow I am at your disposal, at a slightly better rate.'}}; /* S2340 — draft III §3 */
  // S2326 — the Blaze's night runs from 17:00 to first light (FEST_NIGHT), past midnight into the next date: the festival a night act reads
  const FEST_NIGHT=[17,6];
  function festNightHere(s){const hr=hourNow();if(hr>=FEST_NIGHT[0]){const h=festivalHere(s.id);return h&&FEST_ACTS[h.f.key]&&FEST_ACTS[h.f.key].night?h:null;}
    if(hr<FEST_NIGHT[1]){const h=festivalHere(s.id,absMin()-1440);return h&&FEST_ACTS[h.f.key]&&FEST_ACTS[h.f.key].night?h:null;}return null;}
  // the town's water: the river quay's foot, 3 m inland of where the bank meets the river, else the well on the square (6 E, 4 S)
  function festWaterAt(s){if(s.quaySpot&&s.bank)return {x:s.quaySpot.x-s.bank.dx*3,z:s.quaySpot.z-s.bank.dz*3};return {x:s.x+6,z:s.z+4};}
  function festActRec(key,site){const F=worldState.festivals||{};return F[key+':'+(site.id||site)]||null;}
  function festActDone(key,site,year){const r=festActRec(key,site);return !!r&&r.act===(year!=null?year:calDay(absMin()).year);}
  // where you could do the day's act now: {key, site, prompt} or null
  function festActHere(){if(typeof isInterior==='function'&&isInterior())return null;if(BUTTS||FAIRRING||DISP||BOUT)return null;
    const S=nearSite();if(!S||!S.site)return null;const s=S.site,h=festNightHere(s)||festivalHere(s.id);if(!h||h.state==='none')return null;const A=FEST_ACTS[h.f.key];if(!A)return null;
    if(A.night&&!festNightHere(s))return null;if(A.from&&hourNow()>=FEST_NIGHT[1]&&hourNow()<A.from)return null; /* S2338 — First Snow's night from 18:00 */
    if(festActDone(h.f.key,s,A.night?calDay(absMin()-(hourNow()<FEST_NIGHT[1]?1440:0)).year:null))return null;
    if(h.f.key==='greening'||h.f.key==='blaze'||h.f.key==='firstsnow'){if(Math.hypot(px-s.x,pz-s.z)>FEST_POLE_R)return null;} /* the pole, the fire: the square's middle */
    else if(h.f.key==='riverfair'){if(Math.floor(hourNow())!==FEST_BLESS_H)return null; /* S2348 — the hour, not its first minute */const w=festWaterAt(s);if(Math.hypot(px-w.x,pz-w.z)>FEST_WATER_R)return null;}
    else return null;
    return {key:h.f.key,site:s,state:h.state,prompt:A.prompt};}
  function festActPrompt(){const a=festActHere();return a?a.prompt:null;}
  function festAct(key,site,quiet){const s=typeof site==='string'?siteAnywhere(site):site,A=FEST_ACTS[key];if(!s||!A)return null;const c=calDay(absMin()-(A.night&&hourNow()<FEST_NIGHT[1]?1440:0)); /* a night's act is the evening's date */
    const F=worldState.festivals||(worldState.festivals={}),k=key+':'+s.id,r=F[k]||(F[k]={});if(r.act===c.year)return null;r.act=c.year;r.actN=c.n;delete r.thanked;
    if(!quiet){showMsg(A.log,'#e8d8a0');if(typeof addLog==='function')addLog(A.ico,A.log);}return r;}
  function festActInteract(){const a=festActHere();if(!a)return false;if(FEST_ACTS[a.key].sit)festSitUp(a);else festAct(a.key,a.site);return true;}
  // S2338 — First Snow's act (draft II §4, word for word): on the square after dusk, E sits the night out with the town. It is the Wait to
  // first light (FEST_NIGHT[1], 6:00), refused as the Wait is (_canWait: foes near, a panel open), with no prompt between. The year is
  // spent when you sit; at first light the log, and r.sat, which the next day's Markman reads. Named action: festSitUp.
  function festSitUp(a){const w=typeof _canWait==='function'?_canWait():{ok:true};if(!w.ok){if(w.reason)showMsg(w.reason,'#a89060');return null;}
    const A=FEST_ACTS[a.key],r=festAct(a.key,a.site,true);if(!r)return null;
    doFade(()=>{const m0=worldState.gameTimeMinutes||0,mins=((FEST_NIGHT[1]*60-m0)%1440+1440)%1440;
      worldState.gameTimeMinutes=(m0+mins)%1440;worldState.gameTimeAbsMinutes=(worldState.gameTimeAbsMinutes||0)+mins;r.sat=true;
      if(typeof updateHUD==='function')updateHUD();if(typeof saveGame==='function')saveGame();
      showMsg(A.log,'#e8d8a0');if(typeof addLog==='function')addLog(A.ico,A.log);});
    return r;}
  // S2337 — the butts on E. On Riverfair, in a Gatelands town that keeps it, standing within BUTT_PROMPT_R of the lane's mark (buttsLaneOf,
  // S2331), E steps you up: buttsStart({site}), its refusal (the hours, the thin year, no bow, shot this year) shown as the narrator's.
  // The marshal who will speak for it (Festivals on the Calendar IV, unapproved) replaces only the words. Off Riverfair the lane is the
  // town's practice ground and asks nothing. Hooked beside the festivals' acts in shrinePrompt and shrineInteract.
  const BUTT_PROMPT_R=2.5;
  function buttsMarkHere(){if(typeof isInterior==='function'&&isInterior())return null;if(BUTTS||FAIRRING||DISP||BOUT||typeof buttsLaneOf!=='function')return null;
    const S=nearSite();if(!S||!S.site)return null;const s=S.site,h=festivalHere(s.id);if(!h||h.f.key!=='riverfair'||h.state==='none')return null;
    const L=buttsLaneOf(s);if(!L||Math.hypot(px-L.x,pz-L.z)>BUTT_PROMPT_R)return null;return s;}
  function buttsPrompt(){return buttsMarkHere()?"Press 'E' to step up to the mark":null;}
  function buttsInteract(){const s=buttsMarkHere();if(!s)return false;const R=buttsStart({site:s});if(R&&R.say)showMsg(R.say,'#e8d8a0');return true;}
  // S2346 — the Strait Fair's ring on E. While the ring stands (fairRingUp, 83: the fair's morning, 5:00 to noon, in a Markish place keeping
  // it full or named; S2333), standing inside its rope or within FAIR_PROMPT_R of it, E steps you in: fairRingStart({site}), fought in the ring
  // (fairRingOf), its refusal (shut to you, fought this year) shown as the narrator's. The reeve who will call it (Festivals on the Calendar IV,
  // unapproved) replaces only the words. Hooked beside the butts in shrinePrompt and shrineInteract.
  const FAIR_PROMPT_R=1;
  function fairRingHere(){if(typeof isInterior==='function'&&isInterior())return null;if(BUTTS||FAIRRING||DISP||BOUT||SPAR||BRAWL||LBOUT||typeof fairRingOf!=='function')return null;
    const S=nearSite();if(!S||!S.site)return null;const s=S.site,F=fairRingOf(s);if(!F||!F.group||!fairRingUp(S))return null;
    if(Math.hypot(px-F.x,pz-F.z)>(F.r||FAIR_R)+FAIR_PROMPT_R)return null;return s;}
  function fairRingPrompt(){return fairRingHere()?"Press 'E' to step into the ring":null;}
  function fairRingInteract(){const s=fairRingHere();if(!s)return false;const R=fairRingStart({site:s});if(R&&R.say)showMsg(R.say,'#e8d8a0');return true;}
  // the day's word after an act (feastGreeting): a Gatelander of the town, once, the same day; the lord's line on the Greening
  function festActGreeting(def,h){if(!def||!h)return null;const A=FEST_ACTS[h.f.key],s=siteAnywhere(def._siteId);if(!s)return null;
    {const LL=FEST_LORD_LINE[h.f.key];if(def._lord&&LL&&def.people===LL.who)return LL.line;}
    if(!A||!A.thanks||def.people!==A.who)return null;const r=festActRec(h.f.key,s),c=calDay(absMin());
    if(!r||r.act!==c.year||r.actN!==c.n||r.thanked===c.n)return null;r.thanked=c.n;return A.thanks;}
  // S2325 — the festivals' acts, the third: the Night of the Lanterns' lantern (*Festivals on the Calendar, I* §5, word for word). From
  // 18:00 to 22:00 on the night, in a Gatelands town keeping it, the lanternmaker stands on the square (LANTERN_AT off its middle, clear of
  // the cairn and the well), a townsperson of the town's people (peopleOfSite), named by site and year. Topic *A lantern*: two gold, or
  // nothing in a town that names you (the design page's "given, not sold"); four answers. *For me* buys nothing, the two gold given back;
  // the year's lantern is still spent. The act is worldState.festivals['lanterns:'+site] = {act, actN, sent}. At 22:00, on the square,
  // once a night, the last lantern's line; the next day a Gatelander of the town who saw you send one says so, once (festAfterGreeting).
  // The lanterns rising are the look builder's. Named action: lanternSend.
  const LANTERN_OPEN=18,LANTERN_CLOSE=22,LANTERN_PRICE=2,LANTERN_AT=[-4,5],LANTERN_NEAR=160,LANTERN_SQUARE=30;
  const LANTERN_LINES={gatelander:{greet:'Two for a lantern, and the paper’s dry, so it’ll go. You needn’t tell me who it’s for. Most don’t.',
      answers:['Then go on and let it up. They’ll know their own. That’s the one thing every lantern’s agreed on.',
        'That’s kind. There’s always a last one, and nobody’s ever sure who. Let it up, and it’ll find them, or it won’t, and either way it’s been sent.',
        'Nor should you. A lantern isn’t a ledger. Up it goes.'],
      me:'That’s not done. You’re standing in front of me. … Here. I’ll not take the two for it. Let it up for somebody else, and come back next year with a name.'},
    markman:{greet:'Two. Paper’s dry. Don’t need to know who.',me:'No. You’re here. Take it back. Send it for a man who isn’t.'},
    aurennais:{greet:'Two, Master, and the paper is dry; I make no warranty beyond that. You need not name the beneficiary.',me:'I cannot sell you that, Master. The terms presume an absence. Take the coin back, and send it for somebody who is not standing in front of me.'},
    oldblood:{greet:'Two. It goes up. You need not say.',me:'No. The light goes after the ones who went in. You came out.'}};
  const LANTERN_ASK=['For someone who didn’t come back.','For whoever went in last and wasn’t found.','I’d rather not say.','For me.'];
  const LANTERN_LOG={sent:'You let the lantern go. It rises with the others until you cannot tell which is yours.',me:'The lanternmaker gives back your two gold and turns to the next.',
    last:'The last lantern goes out of sight. Along the square, one by one, the lamps are lit.',after:'You stood with us last night. That’s remembered here longer than a coin is.'};
  let LANTERN=null; /* {npc, site, year} */let _lantT=0,_lantLast='';
  function lanternOn(s){const h=festivalHere(s.id);if(!h||h.f.key!=='lanterns'||h.state==='none')return null;const hr=hourNow();return hr>=LANTERN_OPEN&&hr<LANTERN_CLOSE?h:null;}
  function lanternOut(){const L=LANTERN;if(!L)return;const n=L.npc;if(n){sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);}LANTERN=null;}
  function lanternDef(s,year,h){const gp=peopleOfSite(s),r=seededRng('lanternmaker',s.id+':'+year),bank=NAMES[(PEOPLES[gp]||PEOPLES.gatelander).names]||NAMES.irish;
    const female=r()<.5,L=female&&bank.f&&bank.f.length?bank.f:bank.m,x=s.x+LANTERN_AT[0],z=s.z+LANTERN_AT[1],LL=LANTERN_LINES[gp]||LANTERN_LINES.gatelander;
    const def={name:L[Math.floor(r()*L.length)],role:'Lanternmaker',ico:'🏮',female,people:gp,x,z,_siteId:s.id,_lantern:true,greeting:[LL.greet],
      get topics(){return [...(festActDone('lanterns',s)?[]:[{label:'A lantern.',folder:true,response:'Who is it for?',
        follow:LANTERN_ASK.map((q,i)=>({label:q,fn:()=>lanternSend(s,i,gp)}))}]),{label:'Farewell.',bye:true}];}};
    return def;}
  function lanternSend(site,i,gp){const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return '';const c=calDay(absMin()),LL=LANTERN_LINES[gp]||LANTERN_LINES.gatelander;
    if(festActDone('lanterns',s))return LL.greet;const named=festivalState(s)==='named',me=i===3;
    if(!me&&!named&&gold<LANTERN_PRICE)return 'You have not the two gold.';
    const F=worldState.festivals||(worldState.festivals={}),r=F['lanterns:'+s.id]||(F['lanterns:'+s.id]={});r.act=c.year;r.actN=c.n;r.sent=!me;delete r.thanked;
    if(me){if(!named){showMsg(LANTERN_LOG.me,'#e8d8a0');if(typeof addLog==='function')addLog('🏮',LANTERN_LOG.me);}return LL.me;}
    if(!named){gold-=LANTERN_PRICE;if(typeof updateHUD==='function')updateHUD();}
    showMsg(LANTERN_LOG.sent,'#e8d8a0');if(typeof addLog==='function')addLog('🏮',LANTERN_LOG.sent);
    return gp==='gatelander'?LL.answers[i]:LANTERN_LOG.sent;}
  function tickLanterns(dt){_lantT-=dt;if(_lantT>0)return;_lantT=1;try{tickBlazeLight();}catch(e){} /* S2326 */try{tickWager();}catch(e){console.warn('wager',e);} /* S2339 */try{tickCaravan();}catch(e){console.warn('caravan',e);} /* S2340 */try{tickLamps();}catch(e){console.warn('lamps',e);} /* S2347 */try{tickBursar();}catch(e){console.warn('bursar',e);} /* S2341 */
    const on=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());const S=on?nearSite():null,s=S&&S.site;
    const h=s&&isleAt(s.x,s.z)==='gatelands'?lanternOn(s):null,yr=calDay(absMin()).year;
    if(h&&Math.hypot(px-s.x,pz-s.z)<LANTERN_NEAR){if(LANTERN&&(LANTERN.site.id!==s.id||LANTERN.year!==yr))lanternOut();
      if(!LANTERN){const def=lanternDef(s,yr,h),n=spawnNPC(def,Math.atan2(-LANTERN_AT[0],-LANTERN_AT[1]),true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);LANTERN={npc:n,site:s,year:yr};}}
    else if(LANTERN)lanternOut();
    if(!s||!on)return;const fh=festivalHere(s.id);if(!fh||fh.f.key!=='lanterns'||fh.state==='none'||Math.floor(hourNow())!==LANTERN_CLOSE)return; /* S2348 */
    const k=s.id+':'+calDay(absMin()).n;if(_lantLast===k||Math.hypot(px-s.x,pz-s.z)>LANTERN_SQUARE)return;_lantLast=k;
    showMsg(LANTERN_LOG.last,'#e8d8a0');if(typeof addLog==='function')addLog('🏮',LANTERN_LOG.last);}
  // S2326 — the Blaze after midnight: its Markman's word still that night, and at first light, on the square, once, the fire let die
  function festNightGreeting(def){if(!def||!def._siteId||def._lantern||def.people!=='markman')return null;const s=siteAnywhere(def._siteId);if(!s)return null;
    const h=festNightHere(s);if(!h||hourNow()>=FEST_NIGHT[0]||!FEST_ACTS[h.f.key].thanks)return null;const r=festActRec(h.f.key,s),c=calDay(absMin());
    if(!r||r.actN!==c.n-1||r.thanked===c.n-1||r.thanked===c.n)return null;r.thanked=c.n;return FEST_ACTS[h.f.key].thanks;}
  let _blazeLast='';function tickBlazeLight(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())||Math.floor(hourNow())!==FEST_NIGHT[1])return; /* S2348 */
    const S=nearSite(),s=S&&S.site;if(!s||Math.hypot(px-s.x,pz-s.z)>LANTERN_SQUARE)return;const h=festivalHere(s.id,absMin()-1440);if(!h||h.f.key!=='blaze'||h.state==='none')return;
    const k=s.id+':'+calDay(absMin()).n;if(_blazeLast===k)return;_blazeLast=k;const L='The fire on the square is let die. Every chimney in the town is smoking.';
    showMsg(L,'#e8d8a0');if(typeof addLog==='function')addLog('🔥',L);}
  // the day after a lantern sent: a Gatelander of that town, once (feastGreeting, on a day with no festival)
  function festAfterGreeting(def){if(!def||def._lantern)return null;
    if(def.people==='markman'){const r=festActRec('firstsnow',def._siteId),c=calDay(absMin()); /* S2338 — the day after First Snow sat out */
      if(!r||!r.sat||r.actN!==c.n-1||r.thanked===c.n)return null;r.thanked=c.n;return FEST_ACTS.firstsnow.after;}
    if(def.people==='aurennais'){const c=calDay(absMin()); /* S2340 — the day after a pinch; S2341, after a subscription */
      for(const [k,L] of [['caravan',CARAVAN_LINES.after],['commencement',BURSAR_LOG.after],['lamps',LAMPW_LOG.after]]){ /* S2347 — the day after a lamp set */const r=festActRec(k,def._siteId);
        if(!r||r.as===undefined&&k==='commencement'||r.actN!==c.n-1||r.thanked===c.n)continue;r.thanked=c.n;return L;}
      return null;}
    if(def.people!=='gatelander')return null;const r=festActRec('lanterns',def._siteId),c=calDay(absMin());
    if(!r||!r.sent||r.actN!==c.n-1||r.thanked===c.n)return null;r.thanked=c.n;return LANTERN_LOG.after;}
  // S2339 — the Strait Fair's wager on the boats (*Festivals on the Calendar, II* §3, word for word; Michael's B on #1628). On the Fair
  // (Highsun 4), in a Markish town keeping it and not occupied, a Markman stands at the town's water from first light (WAGER_OPEN) till
  // the fair ends at noon (WAGER_GONE): the sea quay's foot in a port (quayLine), the river quay's foot (festWaterAt), else on the square
  // (WAGER_AT; the draft's ringkeeper takes it inland once the ring stands). Topic *A bet on the boats.*: from 5:00 to 7:00, 2 gold on one
  // of three boats, once a year a town. The race is seededRng('straitfair', site and year), the same for a friend; from 8:00 the topic
  // tells it, and a win pays 6 once. Kept in the ring's record, worldState.festivals['straitfair:'+site].bet = {year, pick, paid}, its
  // own field, so the ring's year is untouched. Named actions: wagerPlace, wagerHear.
  const WAGER_OPEN=5,WAGER_CLOSE=7,WAGER_NEWS=8,WAGER_GONE=12,WAGER_STAKE=2,WAGER_PAY=6,WAGER_AT=[5,-4];
  const WAGER_BOATS=['The black one.','The one with the old man at the oar.','Whichever’s last off the beach.'];
  const WAGER_LINES={placed:'Two on it. Aye. You’ll hear at the quay by eight.',won:'Yours came in first. Six. Don’t spend it all on the ring.',
    lost:'Yours came in third. Rowed like a man with a tithe-man on his back. Two’s gone.'};
  let WAGER=null; /* {npc, site, year} */
  function wagerOn(s){const h=festivalHere(s.id);if(!h||h.f.key!=='straitfair'||h.state==='none')return null;if(TS(s).flags&&TS(s).flags.occupied)return null;
    const hr=hourNow();return hr>=WAGER_OPEN&&hr<WAGER_GONE?h:null;}
  function wagerRec(s){const F=worldState.festivals||(worldState.festivals={}),k='straitfair:'+s.id;return F[k]||(F[k]={});}
  function wagerBet(s){const r=(worldState.festivals||{})['straitfair:'+s.id],b=r&&r.bet;return b&&b.year===calDay(absMin()).year?b:null;}
  function wagerWinner(s,year){return Math.floor(seededRng('straitfair',s.id+':'+year)()*WAGER_BOATS.length);}
  function wagerSpot(s){if(s.kind==='port'&&typeof shoreDir==='function'){const sd=shoreDir(s);if(sd){const q=quayLine(s,sd,1.1);return {x:q.startX-sd.dx*3+sd.dz*2,z:q.startZ-sd.dz*3-sd.dx*2};}}
    if(s.quaySpot&&s.bank)return festWaterAt(s);return {x:s.x+WAGER_AT[0],z:s.z+WAGER_AT[1]};}
  function wagerPlace(site,i){const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return '';const hr=hourNow();
    if(wagerBet(s))return WAGER_LINES.placed;if(hr<WAGER_OPEN||hr>=WAGER_CLOSE){const h=festivalHere(s.id);return h?h.f.greet.markman:'';}if(gold<WAGER_STAKE)return 'You have not the two gold.';
    gold-=WAGER_STAKE;if(typeof updateHUD==='function')updateHUD();wagerRec(s).bet={year:calDay(absMin()).year,pick:i,paid:false};return WAGER_LINES.placed;}
  function wagerHear(site){const s=typeof site==='string'?siteAnywhere(site):site,b=s&&wagerBet(s);if(!b)return null;if(hourNow()<WAGER_NEWS)return WAGER_LINES.placed;
    const won=b.pick===wagerWinner(s,b.year);if(won&&!b.paid){b.paid=true;payPurse(WAGER_PAY);}b.told=true;return won?WAGER_LINES.won:WAGER_LINES.lost;}
  function wagerDef(s,year,h){const r=seededRng('wager',s.id+':'+year),bank=NAMES[PEOPLES.markman.names]||NAMES.irish,female=r()<.3,L=female&&bank.f&&bank.f.length?bank.f:bank.m,p=wagerSpot(s);
    return {name:L[Math.floor(r()*L.length)],role:'Resident',ico:'⛵',female,people:'markman',x:p.x,z:p.z,_siteId:s.id,_lantern:true,greeting:[h.f.greet.markman],
      get topics(){const hr=hourNow(),b=wagerBet(s),T=[];
        if(b)T.push({label:'A bet on the boats.',fn:()=>wagerHear(s)});
        else if(hr>=WAGER_OPEN&&hr<WAGER_CLOSE)T.push({label:'A bet on the boats.',folder:true,response:'Which boat?',follow:WAGER_BOATS.map((q,i)=>({label:q,fn:()=>wagerPlace(s,i)}))});
        T.push({label:'Farewell.',bye:true});return T;}};}
  function wagerOut(){const W=WAGER;if(!W)return;const n=W.npc;if(n){sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);}WAGER=null;}
  function tickWager(){const on=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());const S=on?nearSite():null,s=S&&S.site;
    const h=s&&isleAt(s.x,s.z)==='mark'?wagerOn(s):null,yr=calDay(absMin()).year;
    if(h&&Math.hypot(px-s.x,pz-s.z)<LANTERN_NEAR){if(WAGER&&(WAGER.site.id!==s.id||WAGER.year!==yr))wagerOut();
      if(!WAGER){const def=wagerDef(s,yr,h),n=spawnNPC(def,Math.atan2(s.x-def.x,s.z-def.z),true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);WAGER={npc:n,site:s,year:yr};}}
    else if(WAGER)wagerOut();}
  // S2340 — the Caravan's first bale (*Festivals on the Calendar, III* §3, word for word; Michael's B on #1628). On the Caravan (Reaping 9),
  // in an Aurennais town keeping it and not occupied, the caravan-master stands on the square (CARAVAN_AT off its middle) from 6:00 to
  // 18:00: an Aurennais named by seededRng('caravan', site and year), never a resident. Three topics; *A pinch of saffron* at 2 gold, once
  // a year a town (worldState.festivals['caravan:'+site] = {act, actN}), puts *A twist of saffron* in the bag with the log; the next day an
  // Aurennais of the town says so, once (festAfterGreeting). The Factor's or the Prior's day line is FEST_LORD_LINE's. The scale and the
  // string are the look builder's. Named action: caravanPinch.
  const CARAVAN_OPEN=6,CARAVAN_CLOSE=18,CARAVAN_PRICE=2,CARAVAN_AT=[-4,5];
  const CARAVAN_LINES={greet:'The first bale is open, Master. A pinch to every household, by weight and by the old contract, and two gold for a pinch to anyone who is not a household. You may count yourself one if you like. The scale will not argue.',
    road:'Long, which is its nature, and dry, which is its habit. We lost no beast and no bale, and one quarrel, which we left at the last well. Quarrels keep badly in the heat.',
    why:'Because the contract says the first bale is opened in every town on one morning, Master, so that no town has its saffron before another and charges the rest for the privilege. We split at the last well. It is the only morning of the year the Factors are all equally disappointed.',
    pinch:'Weighed, Master. Eleven threads. The contract says ten. The eleventh is the road’s, and the road is in a good mood.',
    log:'You buy a pinch from the first bale. It is weighed in front of you, as the contract says.',
    after:'You were weighed a pinch yesterday, Master. Put a thread in your bread. It does nothing whatever, and everyone does it.'};
  let CARAVAN=null; /* {npc, site, year} */
  function caravanOn(s){const h=festivalHere(s.id);if(!h||h.f.key!=='caravan'||h.state==='none')return null;if(TS(s).flags&&TS(s).flags.occupied)return null;
    const hr=hourNow();return hr>=CARAVAN_OPEN&&hr<CARAVAN_CLOSE?h:null;}
  function caravanPinch(site){const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return '';if(festActDone('caravan',s))return CARAVAN_LINES.greet;
    if(gold<CARAVAN_PRICE)return 'You have not the two gold.';gold-=CARAVAN_PRICE;if(typeof updateHUD==='function')updateHUD();
    const c=calDay(absMin()),F=worldState.festivals||(worldState.festivals={}),r=F['caravan:'+s.id]||(F['caravan:'+s.id]={});r.act=c.year;r.actN=c.n;delete r.thanked;
    bagAdd({name:'A twist of saffron',ico:'🌼',type:'misc',weight:0,buyPrice:2,sellMult:.5,site:s.id,year:c.year,desc:'Eleven red threads in a twist of paper, from the first bale of the year. In Aurenne a thread goes into the first bread of the season. Nobody calls it luck.'});
    showMsg(CARAVAN_LINES.log,'#e8d8a0');if(typeof addLog==='function')addLog('🐪',CARAVAN_LINES.log);return CARAVAN_LINES.pinch;}
  // S2358 — a keeper stands behind the middle of their table: where S2351's table slid along its length off a solid (genSettlement's S.stalls,
  // 83), the keeper slides with it, so the bursar is not left at its end. No table (the old look, a place not built yet): the spot as laid.
  function festKeeperAt(s,key,A){const S=typeof SETTLE!=='undefined'&&SETTLE.get(s.id),T=S&&S.stalls&&S.stalls.find(t=>t.key===key),sl=T&&T.slide||0;
    return [s.x+A[0]+(sl?Math.cos(T.ry)*sl:0),s.z+A[1]-(sl?Math.sin(T.ry)*sl:0)];}
  function festCaravanDef(s,year){const r=seededRng('caravan',s.id+':'+year),bank=NAMES[PEOPLES.aurennais.names]||NAMES.irish,female=r()<.3,L=female&&bank.f&&bank.f.length?bank.f:bank.m;
    return {name:L[Math.floor(r()*L.length)],role:'Caravan-master',ico:'🐪',female,people:'aurennais',x:festKeeperAt(s,'caravan',CARAVAN_AT)[0],z:festKeeperAt(s,'caravan',CARAVAN_AT)[1],_siteId:s.id,_lantern:true,greeting:[CARAVAN_LINES.greet],
      get topics(){return [{label:'How was the road?',response:CARAVAN_LINES.road},{label:'Why the same day everywhere?',response:CARAVAN_LINES.why},
        ...(festActDone('caravan',s)?[]:[{label:'A pinch of saffron',fn:()=>caravanPinch(s)}]),{label:'Farewell.',bye:true}];}};}
  function caravanOut(){const C=CARAVAN;if(!C)return;const n=C.npc;if(n){sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);}CARAVAN=null;}
  function tickCaravan(){const on=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());const S=on?nearSite():null,s=S&&S.site;
    const h=s&&isleAt(s.x,s.z)==='aurenne'?caravanOn(s):null,yr=calDay(absMin()).year;
    if(h&&Math.hypot(px-s.x,pz-s.z)<LANTERN_NEAR){if(CARAVAN&&(CARAVAN.site.id!==s.id||CARAVAN.year!==yr))caravanOut();
      if(!CARAVAN){const def=festCaravanDef(s,yr),n=spawnNPC(def,Math.atan2(-CARAVAN_AT[0],-CARAVAN_AT[1]),true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);CARAVAN={npc:n,site:s,year:yr};}}
    else if(CARAVAN)caravanOut();}
  // S2347 — the Lamps on the Water (*Festivals on the Calendar, III* §4, word for word; Michael's B on #1628). On the Lamps (Lean 4), in an
  // Aurennais town keeping it and not occupied, the lampseller stands from 17:00 to 22:00 at the quay's foot in a port (quayLine), else on
  // the square (LAMPW_AT; the draft's fountain, which no square has yet): a townsperson of the town's people (peopleOfSite), named by
  // seededRng('lampseller', site and year). Topic *A lamp*: two gold, or nothing in a town that names you (as the lantern, S2325), once a
  // year a town (worldState.festivals['lamps:'+site] = {act, actN, for}); four answers, the fourth only while you have a ship. From 18:00 to
  // 18:30, within LAMPW_LEDGER of that spot, once, the ledger read: none, one or two hulls struck (seededRng('lamps', site and year): six,
  // three and one in ten), named from SHIP_NAMES on the same stream; inland the one line. The next day an Aurennais of the town who saw
  // you set a lamp says so, once (festAfterGreeting). The lamps on the ebb are the look builder's. Named action: lampSet.
  const LAMPW_OPEN=17,LAMPW_CLOSE=22,LAMPW_PRICE=2,LAMPW_DUSK=18,LAMPW_LEDGER=30,LAMPW_AT=[4,-5];
  const LAMPW_LINES={aurennais:{greet:'Two for a lamp, Master: oil, wick, and a board that will float until the tide forgets it. Name the hull or don’t. The water reads no ledger.',
      answers:['Then set it on the ebb, Master, and it will go out to meet her. They never do, of course. But they go the right way.',
        'Then it goes last, Master, with the ones the harbourmaster strikes. It is no less a lamp for that. Some would say more.',
        'Generous terms, Master: a lamp for whoever is owed one. The water will settle the account.',
        'Then it will be lit when she comes in, Master, which is the whole of the contract. Do be sure to come in.']},
    gatelander:{greet:'Two for a lamp, and it’ll float. You needn’t say who it’s for. The water’s not asking.',me:'Then she’ll have a light to come home by. Mind she does.'},
    markman:{greet:'Two. It floats. Who for’s your business.',me:'Your own. Aye. Then come back for it.'},
    oldblood:{greet:'Two. It goes out on the ebb. You need not say.',me:'Then it waits for you on the water. Come in.'}};
  const LAMPW_ASK=['For a ship at sea.','For one that did not come back.','For the next ship in.','For my own ship.'];
  const LAMPW_LOG={sea:'You set the lamp on the water. The ebb takes it out among the others, a slow line of lights toward the harbour mouth.',
    basin:'You set the lamp on the fountain’s basin among the others. It turns once, and stays.',
    after:'You set a lamp last night, Master. I saw. Lamps are entered on no ledger, which is, I think, the one kindness the Compact allows itself.',
    read:'At dusk the harbourmaster reads the ledger from the quay steps: every hull out, and her master’s name, and a lamp onto the water for each.',
    none:' Then the ledger is closed. Nothing is struck this year, and the quay cheers as if it had rowed every one of them home.',
    one:a=>` Then one more is read, the ${a}, and struck through, and her lamp goes last.`,
    two:(a,b)=>` Then two more are read, the ${a} and the ${b}, and struck through, and their lamps go last.`,
    inland:t=>`At dusk the ${t} reads from the ledger the names of the town’s people at sea, and a lamp is set on the fountain for each. They do not go anywhere. Nobody minds.`};
  let LAMPS=null; /* {npc, site, year} */let _lampLast='';
  function lampsOn(s){const h=festivalHere(s.id);if(!h||h.f.key!=='lamps'||h.state==='none')return null;if(TS(s).flags&&TS(s).flags.occupied)return null;
    const hr=hourNow();return hr>=LAMPW_OPEN&&hr<LAMPW_CLOSE?h:null;}
  function lampsPort(s){return s.kind==='port'&&typeof shoreDir==='function'&&!!shoreDir(s);}
  function lampSpot(s){if(lampsPort(s)){const sd=shoreDir(s),q=quayLine(s,sd,1.1);return {x:q.startX-sd.dx*3-sd.dz*2,z:q.startZ-sd.dz*3+sd.dx*2};}return {x:s.x+LAMPW_AT[0],z:s.z+LAMPW_AT[1]};}
  // the year's ledger: how many hulls are struck and their names, the same for a friend at the same quay
  function lampsStruck(s,year){const r=seededRng('lamps',s.id+':'+year),u=r(),n=u<.6?0:u<.9?1:2,P=SHIP_NAMES.slice();
    for(let i=P.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[P[i],P[j]]=[P[j],P[i]];}return P.slice(0,n);}
  function lampsLedger(s,year){if(!lampsPort(s)){const L=lordFor(s);return LAMPW_LOG.inland(L&&L.title||'steward');}
    const k=lampsStruck(s,year);return LAMPW_LOG.read+(k.length===0?LAMPW_LOG.none:k.length===1?LAMPW_LOG.one(k[0]):LAMPW_LOG.two(k[0],k[1]));}
  function lampSet(site,i,gp){const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return '';const c=calDay(absMin()),LL=LAMPW_LINES[gp]||LAMPW_LINES.aurennais;
    if(festActDone('lamps',s))return LL.greet;if(i===3&&!worldState.ship)return LL.greet;const named=festivalState(s)==='named';
    if(!named&&gold<LAMPW_PRICE)return 'You have not the two gold.';
    if(!named){gold-=LAMPW_PRICE;if(typeof updateHUD==='function')updateHUD();}
    const F=worldState.festivals||(worldState.festivals={}),r=F['lamps:'+s.id]||(F['lamps:'+s.id]={});r.act=c.year;r.actN=c.n;r.for=i;delete r.thanked;
    const log=lampsPort(s)?LAMPW_LOG.sea:LAMPW_LOG.basin;showMsg(log,'#e8d8a0');if(typeof addLog==='function')addLog('🪔',log);
    return LL.answers?LL.answers[i]:i===3?LL.me:log;}
  function lampDef(s,year){const gp=peopleOfSite(s),r=seededRng('lampseller',s.id+':'+year),bank=NAMES[(PEOPLES[gp]||PEOPLES.aurennais).names]||NAMES.irish;
    const female=r()<.5,L=female&&bank.f&&bank.f.length?bank.f:bank.m,p=lampSpot(s),LL=LAMPW_LINES[gp]||LAMPW_LINES.aurennais;
    return {name:L[Math.floor(r()*L.length)],role:'Lampseller',ico:'🪔',female,people:gp,x:p.x,z:p.z,_siteId:s.id,_lantern:true,greeting:[LL.greet],
      get topics(){return [...(festActDone('lamps',s)?[]:[{label:'A lamp',folder:true,response:'Who is it for?',
        follow:LAMPW_ASK.filter((q,i)=>i<3||worldState.ship).map((q,i)=>({label:q,fn:()=>lampSet(s,i,gp)}))}]),{label:'Farewell.',bye:true}];}};}
  function lampsOut(){const L=LAMPS;if(!L)return;const n=L.npc;if(n){sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);}LAMPS=null;}
  function tickLamps(){const on=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());const S=on?nearSite():null,s=S&&S.site;
    const h=s&&isleAt(s.x,s.z)==='aurenne'?lampsOn(s):null,yr=calDay(absMin()).year;
    if(h&&Math.hypot(px-s.x,pz-s.z)<LANTERN_NEAR){if(LAMPS&&(LAMPS.site.id!==s.id||LAMPS.year!==yr))lampsOut();
      if(!LAMPS){const def=lampDef(s,yr),n=spawnNPC(def,Math.atan2(s.x-def.x,s.z-def.z),true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);LAMPS={npc:n,site:s,year:yr};}}
    else if(LAMPS)lampsOut();
    if(!h||worldState.gameTimeMinutes<LAMPW_DUSK*60||worldState.gameTimeMinutes>=LAMPW_DUSK*60+30)return;const p=lampSpot(s);if(Math.hypot(px-p.x,pz-p.z)>LAMPW_LEDGER)return;
    const k=s.id+':'+calDay(absMin()).n;if(_lampLast===k)return;_lampLast=k;const line=lampsLedger(s,yr);showMsg(line,'#e8d8a0');if(typeof addLog==='function')addLog('🪔',line);}
  // S2341 — the Commencement's subscription to the scholars' purse (*Festivals on the Calendar, III* §2, word for word; Michael's B on
  // #1628). On the Commencement (Shearing 6), in an Aurennais town keeping it and not occupied, the bursar sits on the square
  // (BURSAR_AT off its middle) from 9:00 to 12:00, a townsperson of the town's people (peopleOfSite), named by seededRng('bursar', site
  // and year). Topic *A subscription*: 2 gold, once a year a town (worldState.festivals['commencement:'+site] = {act, actN, as}; the
  // disputation keeps its own, 'disputation:'), entered three ways, answered in the bursar's people's voice; the log. At noon, on the
  // square (BURSAR_SQUARE), from 12:00 to 12:30, the roll's line once for the way you entered; the next day an Aurennais of the town
  // says so, once. The table is the look builder's. Named action: bursarSubscribe.
  const BURSAR_OPEN=9,BURSAR_CLOSE=12,BURSAR_PRICE=2,BURSAR_AT=[5,-4],BURSAR_SQUARE=30;
  const BURSAR_ASK=['Under my name.','As a friend of the town.','Leave my name off.'];
  const BURSAR_LINES={aurennais:{greet:'The scholars’ purse, Master. Books and passage for the town’s admitted, by subscription. Two gold enters a name on the roll, and the roll is read at noon.',
      answers:['Entered, Master: {player}. You will be read at noon in the order you paid, which is after the cooper. The order is by date of payment and not by rank. It is the whole of the town’s democracy, and the town is very proud of it.',
        'Entered, Master: a friend of the town. It is the commonest name on the roll, and the most generous. I have never known why.',
        'Then I shall enter the sum and not the name. The ledger must balance. The roll need not.']},
    gatelander:{greet:'It’s the scholars’ purse. Two gold puts your name on the roll, and the roll’s read at noon. I’d not say it buys you anything, but a name read in a square is a name that’s been heard.',
      answers:['Down you go, after the cooper. They read by who paid first, not who’s grandest. It’s the one thing here I’d take home.','A friend of the town. Half the roll’s that. You’d think the town had more friends than people.','Then it’s a coin with no name on it, and the books won’t mind.']},
    markman:{greet:'Purse for the kids’ books. Two gold. Your name’s read at noon.',answers:['Down. After the cooper.','Friend of the town. Aye. Most are.','No name. Fine. Coin’s coin.']},
    oldblood:{greet:'The purse for their books. Two. Your name is read at noon, if you wish it read.',answers:['Written.','Written, as a friend.','The coin, then, and not the name. That is the older way.']}};
  const BURSAR_LOG={paid:'You subscribe two gold to the scholars’ purse.',
    noon:['At noon the subscribers are read in the order they paid. Yours is among them, after the cooper’s. Nobody turns round, which in Aurenne is a compliment.',
      'At noon the subscribers are read in the order they paid. “A friend of the town” is read four times. One of them is yours.',
      'At noon the subscribers are read in the order they paid. Yours is not among them, and the sum is.'],
    after:'You subscribed to the purse yesterday, Master. The town will remember it, in writing, which is the only way we remember anything.'};
  let BURSAR=null,_bursarLast=''; /* {npc, site, year} */
  function bursarOn(s){const h=festivalHere(s.id);if(!h||h.f.key!=='commencement'||h.state==='none')return null;if(TS(s).flags&&TS(s).flags.occupied)return null;
    const hr=hourNow();return hr>=BURSAR_OPEN&&hr<BURSAR_CLOSE?h:null;}
  function bursarSubscribe(site,i,gp){const s=typeof site==='string'?siteAnywhere(site):site;if(!s)return '';const LL=BURSAR_LINES[gp]||BURSAR_LINES.aurennais;
    if(festActDone('commencement',s))return LL.greet;if(gold<BURSAR_PRICE)return 'You have not the two gold.';gold-=BURSAR_PRICE;if(typeof updateHUD==='function')updateHUD();
    const c=calDay(absMin()),F=worldState.festivals||(worldState.festivals={}),r=F['commencement:'+s.id]||(F['commencement:'+s.id]={});r.act=c.year;r.actN=c.n;r.as=i;delete r.thanked;
    showMsg(BURSAR_LOG.paid,'#e8d8a0');if(typeof addLog==='function')addLog('📜',BURSAR_LOG.paid);return LL.answers[i].replace('{player}',playerName||'Traveller');}
  function bursarDef(s,year){const gp=peopleOfSite(s),r=seededRng('bursar',s.id+':'+year),bank=NAMES[(PEOPLES[gp]||PEOPLES.aurennais).names]||NAMES.irish,
    female=r()<.5,L=female&&bank.f&&bank.f.length?bank.f:bank.m,LL=BURSAR_LINES[gp]||BURSAR_LINES.aurennais;
    return {name:L[Math.floor(r()*L.length)],role:'Bursar',ico:'📜',female,people:gp,x:festKeeperAt(s,'bursar',BURSAR_AT)[0],z:festKeeperAt(s,'bursar',BURSAR_AT)[1],_siteId:s.id,_lantern:true,greeting:[LL.greet],
      get topics(){return [...(festActDone('commencement',s)?[]:[{label:'A subscription',folder:true,response:'How shall I enter it?',
        follow:BURSAR_ASK.map((q,i)=>({label:q,fn:()=>bursarSubscribe(s,i,gp)}))}]),{label:'Farewell.',bye:true}];}};}
  // S2342 — the reading at ten (draft III §2): on the square from 10:00 to 10:30, once a day, the lord reads the town's admitted. None,
  // one or two from seededRng('commencement', site and year) (none half the time, one a third, two otherwise; a city one more, held to
  // the draft's two lines), named from the Aurennais bank on the same stream, never residents; *She stands* or *He stands* by the bank.
  const COMM_READ=10;let _commLast='';
  function commAdmitted(s,year){const r=seededRng('commencement',s.id+':'+year),u=r();let n=u<.5?0:u<.5+1/3?1:2;if(s.kind==='city')n=Math.min(2,n+1);
    const bank=NAMES[PEOPLES.aurennais.names]||NAMES.irish,out=[];
    for(let k=0;k<n;k++){const female=r()<.5,L=female&&bank.f&&bank.f.length?bank.f:bank.m;out.push({name:L[Math.floor(r()*L.length)],female});}return out;}
  function commReadLine(s,year){const A=commAdmitted(s,year),title=lordFor(s).title;
    if(!A.length)return `At ten the ${title} reads from the steps that the academy admits no one from ${s.name} this year. There is applause anyway, for the attempt.`;
    if(A.length===1){const f=A[0].female;return `At ten the ${title} reads one name from the steps, admitted to the academy: ${A[0].name}. ${f?'She':'He'} stands, and the square applauds until ${f?'she':'he'} sits again.`;}
    return `At ten the ${title} reads two names from the steps, admitted to the academy: ${A[0].name} and ${A[1].name}. They stand. Their families are applauded as if they had written the letters themselves.`;}
  function tickCommReading(s){if(!s||worldState.gameTimeMinutes<COMM_READ*60||worldState.gameTimeMinutes>=COMM_READ*60+30)return;if(isleAt(s.x,s.z)!=='aurenne')return;
    const h=festivalHere(s.id);if(!h||h.f.key!=='commencement'||h.state==='none'||(TS(s).flags&&TS(s).flags.occupied))return;
    const c=calDay(absMin()),k=s.id+':'+c.n;if(_commLast===k||Math.hypot(px-s.x,pz-s.z)>BURSAR_SQUARE)return;_commLast=k;
    const L=commReadLine(s,c.year);showMsg(L,'#e8d8a0');if(typeof addLog==='function')addLog('📜',L);}
  function bursarOut(){const B=BURSAR;if(!B)return;const n=B.npc;if(n){sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);}BURSAR=null;}
  function tickBursar(){const on=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());const S=on?nearSite():null,s=S&&S.site;
    const h=s&&isleAt(s.x,s.z)==='aurenne'?bursarOn(s):null,yr=calDay(absMin()).year;
    if(h&&Math.hypot(px-s.x,pz-s.z)<LANTERN_NEAR){if(BURSAR&&(BURSAR.site.id!==s.id||BURSAR.year!==yr))bursarOut();
      if(!BURSAR){const def=bursarDef(s,yr),n=spawnNPC(def,Math.atan2(-BURSAR_AT[0],-BURSAR_AT[1]),true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);BURSAR={npc:n,site:s,year:yr};}}
    else if(BURSAR)bursarOut();
    if(on)tickCommReading(s); /* S2342 */
    if(!s||!on||worldState.gameTimeMinutes<BURSAR_CLOSE*60||worldState.gameTimeMinutes>=BURSAR_CLOSE*60+30)return;
    const r=festActRec('commencement',s),c=calDay(absMin());if(!r||r.actN!==c.n||r.as==null)return;
    const k=s.id+':'+c.n;if(_bursarLast===k||Math.hypot(px-s.x,pz-s.z)>BURSAR_SQUARE)return;_bursarLast=k;
    const L=BURSAR_LOG.noon[r.as]||BURSAR_LOG.noon[0];showMsg(L,'#e8d8a0');if(typeof addLog==='function')addLog('📜',L);}
  // S1645 — arenas-build.md session 3's rest: the ladder's call, its bout, the purse and the potion forfeit (Michael's B on #914). You
  // speak to a ring's master (the look builder's and the quest writer's: ladderCall is what the master calls) and your next bout
  // (rank + 1) is called at the next hour, from 9h to 17h: so the master takes a call from 8h until 16h59. One bout a game day: a win,
  // a loss, a forfeit and a call you were not at the ring for all use the day (worldState.arena.lastDay). The twelfth is fought only
  // at Caer Slige. Shut to you while the ban runs (murder, 28 days), and no ring stands in an occupied town (canon §12a). The bout is
  // the shared one in an 8 m ring (LADDER_R): the rope, the yield at a quarter, held at 1, the 0.4 s held blow, spared after 3 s. A
  // win pays the purse (payPurse) and raises the rank, and the spared fighter salutes: the ring's town +1 favour. Inside the rope a
  // potion, a tincture, a herb, a meal or a scroll forfeits the bout (ringForfeit, from useItem); a buff already running stays on, and
  // words and bows are allowed. Murder (a blow after the held 0.4 s that kills) is 5 points, the rings shut 28 days, the fighter's name
  // cut into that ring's post and a new fighter for the bout (rings.next). The wager and the fixer are session 4's, the title session 5's.
  // Named actions: ladderCall, ladderEnd, ringForfeit.
  const LADDER_OPEN=9,LADDER_CLOSE=17,LADDER_NEAR=4;
  let LBOUT=null; /* {foe,bout,site,x,z,end,paid} — the bout being fought */
  function ladderOpenFor(site){const A=arenaState(),S=ladderSites(),s=S.find(q=>q.id===(site&&site.id||site));
    if(!s)return {say:'There is no ring here.'};
    if(TS(s).flags.occupied!=null)return {say:'The ring is shut while the town is held.'};
    if(dayNow()<(A.banUntil||0))return {say:'The rings of the Mark are shut to you.'};
    if(A.title){const ch=titleChallengeToday();if(!ch||s.anchor!=='caer_slige')return {say:ch?'The challenge is fought at Caer Slige.':'You hold the title.'};
      if(A.lastDay===dayNow())return {say:'One bout a day. Come back tomorrow.'};return {ok:true,site:s,bout:12,challenge:true};}
    if(A.lastDay===dayNow())return {say:'One bout a day. Come back tomorrow.'};
    if(A.rank+1===12&&s.anchor!=='caer_slige')return {say:'The title is fought at Caer Slige.'};
    return {ok:true,site:s,bout:A.rank+1};}
  function ladderCall(o){o=o||{};if(BOUT||SPAR||BRAWL||LBOUT)return {say:'You are already in the ring.'};
    const A=arenaState();if(A.call&&A.call.day===dayNow())return {say:`Your bout is called at ${A.call.hour}h.`};
    const k=ladderOpenFor(o.site);if(!k.ok)return k;const h=Math.floor(hourNow())+1;
    if(!o.force&&(h<LADDER_OPEN||h>LADDER_CLOSE))return {say:`The bouts are called from ${LADDER_OPEN}h to ${LADDER_CLOSE}h.`};
    const s=k.site,x=o.x!=null?o.x:s.x,z=o.z!=null?o.z:s.z;
    A.call={bout:k.bout,site:s.id,x,z,day:dayNow(),hour:h,at:(Math.floor(absMin()/60)+1)*60,challenge:!!k.challenge};
    A.call.fixer=!k.challenge&&ladderFixed(k.bout,A.call.day,s.id);
    showMsg(`Bout ${k.bout} of 12 is called at ${h}h. ${ladderRow(k.bout).purse} gold to the winner.${A.call.fixer?' A man at the gate wants a word.':''}`,'#e8d8a0');return {ok:true,bout:k.bout,hour:h,fixer:A.call.fixer};}
  // S1652 — arenas-build.md session 4, the wager. Before the call's hour you may stake up to the purse on yourself (one stake, by
  // placeStake). The odds are 1 + (the fighter's tier level − your level) ÷ 5, clamped from evens (1) to 4 to 1, and fixed when the stake
  // is placed. Read as a bookmaker's odds, "2.4 to 1": a win returns the stake and 2.4 times it; a loss, a forfeit, murder or a missed
  // call keeps it. Gold only, never an item. Named action: ladderWager.
  const WAGER_MIN=1,WAGER_MAX=4;
  function ladderOdds(bout){return Math.max(WAGER_MIN,Math.min(WAGER_MAX,1+(tierLevel(ladderRow(bout).tier)-level)/5));}
  function ladderWager(n){const A=arenaState(),C=A.call;n=Math.round(n);
    if(!C||LBOUT)return {say:'There is no bout called to stake on.'};if(A.stake)return {say:'Your stake is already down.'};
    const cap=ladderRow(C.bout).purse;if(!(n>0))return {say:'How much?'};if(n>cap)return {say:`The book takes up to ${cap} on this bout.`};
    const odds=ladderOdds(C.bout);if(!placeStake(n,'ladder:'+C.bout))return {say:`You have not got ${n} gold.`};
    C.odds=odds;A.stake.odds=odds;showMsg(`${n} gold on yourself at ${Math.round(odds*10)/10} to 1.`,'#e8d8a0');return {ok:true,n,odds};}
  function ladderSettle(won){const A=arenaState();if(!A.stake||!/^ladder:/.test(A.stake.what||''))return 0;return settleStake(won,1+(A.stake.odds||1));}
  // S1653 — arenas-build.md session 4, the fixer. From bout 4, one bout in three (seededRng('fix', boutId), the id the bout and the day)
  // has a bookmaker's man at the ring's gate, unless that ring's fixer has been reported (rings.by[site].fixer). He offers 3 × the
  // purse to go down (takeBribe, paid at once). Take it and lose: the bribe and your rank are kept; one fix in four is found out at the
  // bout's end (seededRng('fixout', boutId)): a fine of 2 × the bribe (from your purse, the rest as that town's bounty) and the rings
  // shut 28 days. Take it and win anyway: the purse is yours, the bribe stays yours, and two roughs at the ring's tier wait at the
  // ring's gate that dusk (18h, when you are within 60 m). Report him (reportFixer): that ring has no fixer again, and your next purse
  // pays ×1.5. The man's words are placeholders for the quest writer; League standing −1 is −1 favour at Caer Slige (S1659).
  // Named actions: takeBribe, reportFixer.
  const FIX_FROM=4,FIX_ODDS=1/3,FIX_BRIBE=3,FIXOUT_ODDS=.25,FIX_FINE=2,REPORT_MULT=1.5,ROUGHS_HOUR=18,ROUGHS_NEAR=60;
  // S1659 — the League's standing ±1 (Michael's A on #945): favour at the League's seat, Caer Slige (anchoredPlaces().caer_slige): −1 when a
  // fix is found out, +1 for the title (on top of the bout's own +1 at the ring that seats it). No rank moves.
  function leagueSeatFavor(n){const cs=anchoredPlaces().caer_slige;return cs?addFavor(cs.id,n):null;}
  function ladderBoutId(bout,day){return `${bout}:${day}`;}
  function ladderFixed(bout,day,site){if(bout<FIX_FROM||ringOf(site).fixer==='reported')return false;return seededRng('fix',ladderBoutId(bout,day))()<FIX_ODDS;}
  function takeBribe(){const A=arenaState(),C=A.call;if(!C||LBOUT||!C.fixer)return {say:'No one is offering.'};if(C.bribe)return {say:'You have taken his money already.'};
    const n=FIX_BRIBE*ladderRow(C.bout).purse;C.bribe=payPurse(n);showMsg(`${n} gold to go down in bout ${C.bout}.`,'#c8a878');return {ok:true,n};}
  function reportFixer(){const A=arenaState(),C=A.call;if(!C||LBOUT||!C.fixer)return {say:'There is no one to report.'};if(C.bribe)return {say:'You have taken his money.'};
    ringOf(C.site).fixer='reported';C.fixer=false;A.purseUp=REPORT_MULT;showMsg('The ring master has the bookmaker\'s man thrown out. Your next purse is half again.','#e8d8a0');return {ok:true};}
  function ladderFixEnd(L,how){const A=arenaState(),b=L.bribe;if(!b)return null;
    if(how==='won'){A.roughs={site:L.site,x:L.x,z:L.z,day:dayNow(),tier:ladderRow(L.bout).tier};return 'crossed';}
    if(how==='lost'&&seededRng('fixout',ladderBoutId(L.bout,L.day))()<FIXOUT_ODDS){const fine=FIX_FINE*b,pay=Math.min(gold,fine);gold-=pay;
      if(fine>pay){const Cr=worldState.crime||(worldState.crime={}),c=Cr[L.site]||(Cr[L.site]={bounty:0,debt:0,last:0});c.bounty+=fine-pay;c.last=dayNow();}
      A.banUntil=Math.max(A.banUntil||0,dayNow()+RING_BAN_DAYS);leagueSeatFavor(-1);if(typeof updateHUD==='function')updateHUD();
      showMsg(`The fix is found out. A fine of ${fine} gold, and the rings of the Mark are shut to you.`,'#ff6060');return 'found';}
    return 'kept';}
  function tickRoughs(){const A=worldState.arena,R=A&&A.roughs;if(!R)return;if(dayNow()>R.day){A.roughs=null;return;}
    if(hourNow()<ROUGHS_HOUR||Math.hypot(px-R.x,pz-R.z)>ROUGHS_NEAR)return;A.roughs=null;
    for(let k=0;k<2;k++){const a=k*Math.PI,e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,R.x+Math.cos(a)*(LADDER_R+3),R.z+Math.sin(a)*(LADDER_R+3),'Bandit',null,{tier:R.tier}),`rough:${R.site}:${R.day}:${k}`);
      e.name=e.displayName='A rough';e.alert=true;if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);}
    showMsg('Two men are waiting at the ring\'s gate. The bookmaker wants his money back.','#ff6060');}
  // S1654 — arenas-build.md session 5, the title. Win bout 12 and the champion's name on every ring's post is yours (rings.champion,
  // the world's: your character's id, or null for "you" solo); the arena's `title` and the day it was won are the character's. Every
  // 28 game days from that day a challenger, a fresh tier-4 fighter at ×4.8 keyed `ring:challenger:<day>`, is called at Caer Slige:
  // that day, the master calls the bout as he calls any other (ladderCall, 9h–17h). Win and the refusals go back to 0 and Caer Slige
  // +1 favour (no purse: the sheet's "no discount and no gear"); lose, and the title passes to the challenger. A challenge day that
  // ends unfought is a refusal (or titleRefuse, the master's *Not today*); three in a row and the title passes. When it passes, the
  // champion's name on the posts is the challenger's, and your rank drops to 11, so bout 12 is yours to fight again. Markish greetings
  // at every yard are the quest writer's lines; League standing +1 is +1 favour at Caer Slige (S1659). Named actions:
  // titleWon, titleRefuse, titlePass.
  const TITLE_DAYS=28,TITLE_REFUSALS=3;
  function titleWon(){const A=arenaState();A.title=true;A.titleDay=dayNow();A.refusals=0;A.nextChallenge=dayNow()+TITLE_DAYS;
    ringsState().champion=worldState.charId||null;leagueSeatFavor(1);showMsg('The champion of the Mark. Your name goes on every post.','#ffd700');}
  function titleChallengeToday(){const A=arenaState();return !!(A.title&&dayNow()===A.nextChallenge);}
  function titlePass(name){const A=arenaState();A.title=false;A.rank=Math.min(A.rank,11);A.refusals=0;A.nextChallenge=null;
    ringsState().champion=name||'The challenger';showMsg(`The title passes to ${name||'the challenger'}.`,'#e8d8a0');}
  function titleRefuse(){const A=arenaState();if(!A.title||A.nextChallenge==null)return null;A.refusals=(A.refusals||0)+1;A.nextChallenge+=TITLE_DAYS;
    if(A.call&&A.call.challenge)A.call=null;if(A.refusals>=TITLE_REFUSALS){titlePass('The challenger');return 'passed';}
    showMsg(`You let the challenge go by. ${A.refusals} of ${TITLE_REFUSALS}.`,'#e8d8a0');return 'refused';}
  function tickTitle(){const A=worldState.arena;if(!A||!A.title||A.nextChallenge==null||LBOUT)return;
    if(A.defended===A.nextChallenge&&dayNow()>A.nextChallenge){A.nextChallenge+=TITLE_DAYS;return;} /* fought and won that day */
    if(dayNow()>A.nextChallenge&&!(A.call&&A.call.challenge))titleRefuse();}
  function ladderBegin(){const A=arenaState(),C=A.call;A.call=null;
    if(Math.hypot(px-C.x,pz-C.z)>LADDER_R+LADDER_NEAR){A.lastDay=C.day;ladderSettle(false);showMsg('Your bout was called and you were not at the ring. The day is lost.','#e8d8a0');return null;}
    const dx=px-C.x,dz=pz-C.z,d=Math.hypot(dx,dz)||1,fx=C.x-dx/d*3,fz=C.z-dz/d*3;
    const e=ladderFighter(C.bout,fx,fz,C.challenge?`ring:challenger:${C.day}`:null);e.name=e.displayName=C.challenge?'The challenger':`The fighter of bout ${C.bout}`;e._questTag='ring';e.homeX=C.x;e.homeZ=C.z;
    if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);
    LBOUT={foe:e,bout:C.bout,challenge:!!C.challenge,site:C.site,x:C.x,z:C.z,day:C.day,bribe:C.bribe||0,end:null,paid:0};
    boutStart({foe:e,x:C.x,z:C.z,r:LADDER_R,on:{
      yield:()=>showMsg(`${e.name} goes down on one knee.`,'#e8d8a0'),
      won:()=>ladderEnd('won'),lost:(b,how)=>ladderEnd('lost',how),murder:()=>ladderEnd('murder')}});
    showMsg(`Bout ${C.bout}. The ring closes.`,'#e8d8a0');return LBOUT;}
  function ladderEnd(how,why){const L=LBOUT;if(!L)return null;LBOUT=null;boutEnd(L.foe);const e=L.foe,A=arenaState();A.lastDay=dayNow();
    if(how==='murder'){ringCrime(L.site,'murder',MURDER_PTS);A.banUntil=Math.max(A.banUntil||0,dayNow()+RING_BAN_DAYS);
      ringOf(L.site).dead.push(e.name);const R=ringsState();R.next[L.bout]=(R.next[L.bout]||0)+1;}
    else{if(e&&!e.dead){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);}
      const k=staggered.findIndex(q=>q.e===e);if(k>=0)staggered.splice(k,1);}
    if(L.challenge){if(how==='won'){A.refusals=0;A.defended=L.day;addFavor(L.site,1);}else titlePass(e.name);}
    else if(how==='won'){A.rank=Math.max(A.rank,L.bout);if(L.bout===12)titleWon();L.paid=payPurse(ladderRow(L.bout).purse*(A.purseUp||1));A.purseUp=0;addFavor(L.site,1);L.won=ladderSettle(true);}
    else{ladderSettle(false);if(how==='lost'){PHP=Math.max(PHP,1);if(typeof updateHUD==='function')updateHUD();}}
    L.end=how;L.why=why||null;L.fix=ladderFixEnd(L,how);
    showMsg(how==='won'?`${e.name} salutes you. The purse is yours: ${L.paid} gold.${L.won>0?` The book pays ${L.won}.`:''}`:how==='murder'?`${e.name} is dead. The crowd goes quiet, and the rings of the Mark are shut to you.`:why==='forfeit'?'You drank inside the rope. The bout is forfeit.':why==='rope'?'You step over the rope. The bout is lost.':'The bout is lost. Come back tomorrow.','#e8d8a0');
    return L;}
  // what the rope forbids: anything drunk, eaten or read from the pack
  function ringForfeit(it){if(!LBOUT||!BOUT||BOUT.foe!==LBOUT.foe||!it||(typeof DRINK!=='undefined'&&DRINK))return false;
    if(!(it.type==='potion'||it.type==='herb'||it.type==='scroll'||it.brew||it.meal||it.food||it.name==='Mystic Scroll'))return false;
    if(Math.hypot(px-LBOUT.x,pz-LBOUT.z)>LADDER_R+BOUT_ROPE)return false;boutOver('lost','forfeit');return true;}
  function tickLadder(dt){const A=worldState.arena;
    if(A&&A.roughs)tickRoughs();if(A&&A.title)tickTitle();if(!LBOUT&&A&&A.call&&absMin()>=A.call.at&&!BOUT&&!SPAR&&!BRAWL)ladderBegin(); /* at the hour; not at the ring, the day is lost */
    const L=LBOUT;if(!L)return;if(!BOUT||BOUT.foe!==L.foe){ladderEnd('lost','left');return;}boutTick(dt);}
  function tickSpar(){if(!SPAR){if(EQ.weapon&&EQ.weapon.yard){EQ.weapon=null;sparKitRefresh();}return;}const S=SPAR,e=S.foe;
    if(!e||e.dead){sparEnd('left');return;}e.hp=e.maxHp;e.alert=true;
    if(Math.hypot(px-S.x,pz-S.z)>SPAR_LEAVE||!sparOpen()&&!S.force)sparEnd('left');}
  // S1112 — the night watch on the Spire of Caer Slige (the approved draft *The Spire Held*, docs/quest_drafts.md, Michael 14 Oct;
  // backlog A). The quest is the League's, outside the nine services: spireGive(seat) gives it (the writer's *The spire?* topic
  // calls it). With it in 'wait', the first time you stand on the spire's roof between 20h and 1h the watch begins. Three waves of
  // the seat's cull target form on the roof, 15 minutes in and then two hours apart (2 or 3, then 2, then 3). On the roof at 6h with
  // every wave dead, the spire is held for good (league.spire='held', spireDay). Down the hatch, ten seconds off the roof, dead, or
  // the seat occupied, and the watch is back to 'wait' (its foes gone); it can be tried again the next night. Wait is refused
  // while on watch (WORLD.onWatch). The narration is the draft's §4, word for word; its topics, the night sergeant, Rowe's
  // morning and the rumours are the quest writer's build.
  const SPIRE={q:null,foes:[],offS:0,began:false};
  const SPIRE_WAVES=[15,135,255],SPIRE_OFF_S=10,SPIRE_SQ=3.7;
  const SPIRE_LINES={begin:'The watch on the spire: dark to first light.',
    waves:['Something gathers in the light on the parapet and drops to the roof on four legs.','The new cuts brighten. Two more shapes come out of them.','The light pours. Whatever it makes, it makes faster now.'],
    cleared:['The light thins.','The light thins.','The cuts are dim. The sky to the east is not.'],
    left:'You leave the roof. Behind you, the light comes back into the cuts.',
    held:'First light. The new cuts are only cuts now, pale and dry, and the stone under your hand is cold. The spire is held.',heldLog:'The Spire of Caer Slige is held.',wait:'Not on watch.'};
  const CULL_BY_BIOME={tundra:'Snow Wolf',fen:'Bog Crawler',swamp:'Bog Crawler',dunes:'Sand Scorpion',wasteland:'Ash Hound',moor:'Kobold',forest:'Wolf',autumn:'Boar'};
  function spireQuest(){return qActive().find(q=>q.kind==='spire')||null;}
  function spireRoof(){const sp=anchoredPlaces().spire;if(!sp)return null;const S_=SETTLE.get(sp.id);return S_&&S_.roof?S_.roof:null;}
  function spireOnRoof(){if(typeof isInterior==='function'&&isInterior())return false;const r=spireRoof();return !!r&&Math.abs(jumpY-r.y)<1.2&&Math.abs(px-r.x)<=SPIRE_SQ&&Math.abs(pz-r.z)<=SPIRE_SQ;}
  function spireWatchHours(){const h=hourNow();return h>=20||h<1;}
  function onWatch(){const q=spireQuest();return !!q&&q.data.state==='watch';}
  // the named action that gives the quest (the record is the draft's code note)
  function spireGive(site){const L=fstate().league,F=FACTIONS.league;if(!site||F.seat!==site.id||L.rank<3||L.spire==='held'||spireQuest())return null;
    if(TS(site).flags.occupied!=null)return null;const sp=anchoredPlaces().spire;
    const q={id:'fq_league_spire',kind:'spire',giver:F.name,giverSite:site.id,title:"The Captains' League: The Spire Held",objective:'Hold the Spire of Caer Slige from dark to first light',data:{state:'wait',wave:0,began:null,x:sp?sp.x:site.x,z:sp?sp.z:site.z},reward:260+level*20,faction:'league'};
    const old=qFind(q.id);if(old){const k=QJ().indexOf(old);if(k>=0)QJ().splice(k,1);}qAdd(q);L.spire='given';return q;}
  // S1338 — the Captain of Caer Slige's *The spire?* (the approved draft's §1 and §6, word for word): given, still lit, behind
  // their lines, held and turned in (the pay appended as the faction lines do), and after.
  const SPIRE_TALK={brief:"The spire's yours to hold. I said it on the yard and I'll say it sober. My night sergeant stands at the door, and the light does the rest. Go up after dark and stay up till first light. Whatever comes down off it doesn't come down past you. Then we'll both know what my men have been paid in.",
    lit:"Still lit at night, is it? Then it's not held. Dark to first light, and not a breath less.",
    occupied:"The spire's behind their lines. Take the town back first. The spire after.",
    held:"Held, then. The night sergeant's back on the wall, cold as the rest of us, and telling anyone who'll listen. Let him. Somebody cut those strokes, and I never sent a man up to look. That's mine to carry. The spire's yours.",
    after:"Held. The men sleep badly now. They'll get used to it. So will I."};
  function spireTopic(site,L){const q=spireQuest();
    if(q&&q.done){qTurnIn(q);return `${SPIRE_TALK.held} (${q.paid} gold.)`;}
    if(L.spire==='held')return SPIRE_TALK.after;
    if(TS(site).flags.occupied!=null)return SPIRE_TALK.occupied;
    if(q)return SPIRE_TALK.lit;
    return spireGive(site)?SPIRE_TALK.brief:SPIRE_TALK.lit;}
  function spireClearFoes(){SPIRE.foes.forEach(e=>{if(e.dead)return;if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);});SPIRE.foes=[];}
  function spireReset(q,quiet){const d=q.data;d.state='wait';d.wave=0;d.began=null;d.end=null;d.cleared=0;spireClearFoes();SPIRE.offS=0;if(!quiet)showMsg(SPIRE_LINES.left,'#c8b880');}
  function spireBegin(q){const d=q.data,now=worldState.gameTimeAbsMinutes||0,day0=Math.floor(now/1440)*1440;
    d.state='watch';d.began=now;d.end=(hourNow()>=20?day0+1440:day0)+360;d.wave=0;d.cleared=0;SPIRE.offS=0;SPIRE.foes=[];addLog('🌙',SPIRE_LINES.begin);}
  function spireWave(q,n){const r=spireRoof();if(!r)return;const d=q.data,rnd=seededRng('spire',q.id+':'+d.began+':'+n);
    const seat=siteAnywhere(q.giverSite),t=CULL_BY_BIOME[seat?lairBiome(seat):'']||'Wolf';const cnt=n===0?2+(rnd()<.5?1:0):n===1?2:3;
    for(let i=0;i<cnt;i++){const a=rnd()*Math.PI*2+i*Math.PI*2/cnt,x=r.x+Math.cos(a)*1.8,z=r.z+Math.sin(a)*1.8;
      const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,x,z,t,null)),q.id+':'+d.began+':w'+n+':'+i);e.x=x;e.z=z;e._questTag=q.id;e._spire=true;e.homeX=r.x;e.homeZ=r.z;e.alert=true;
      if(e.mesh&&!e.mesh.parent)sc.add(e.mesh);ZONES.world.enemies.push(e);SPIRE.foes.push(e);}
    d.wave=n+1;addLog('🌙',SPIRE_LINES.waves[n]);}
  function spireHeld(q){const L=fstate().league;q.data.state='held';L.spire='held';L.spireDay=dayNow();SPIRE.foes=[];qComplete(q);showMsg(SPIRE_LINES.held,'#e8d8a0');addLog('🏛',SPIRE_LINES.heldLog);}
  // S1387 — the people at the spire's foot and the roof's words (the approved draft's §2, §3 and §5, word for word). The night
  // sergeant stands by the door from 20h to 6h while the spire is unheld; with the quest his *Let me up.* gives you his watch, and
  // he is at the garrison for the rest of that night. On the morning it is held, 6h to 9h, Rowe waits at the spire's foot and not
  // at the seat. Coming up through the hatch with the quest, the roof says what it is by night, or once a visit by day; the
  // parapet's stone can be looked at (league.spireSeen, the hook the main quest can read). The door is not barred: the sergeant's
  // refusal is his word, not a lock. Nothing here is saved but spireSeen: a load lays the night again.
  const SPIRE_SGT={hello:["Night watch. The spire's shut to anyone the Captain didn't send.","Warm up there tonight. Always is.","Stand where you like. Just not between me and the door."],
    helloQ:"So you're the one. Captain says you're to have my watch. Captain says a lot.",
    up:"Stair, a top room with a chest somebody emptied before my grandfather, and the roof. And the light, after dark. It runs in the cuts on the parapet like rain down a pane. You don't look at it long. You don't have to.",
    pay:"Silver, same as any watch. And you come down warm. In the Mark that's worth more than the silver. I've not been cold since the spring. Nor has any man who's stood up there. Ask them.",
    down:"Wolves, near enough. They come out of the light on the roof, and down the stair after. We kill them at the door, a few every night. Captain calls it the hill's tax.",
    no:"Not without the Captain's word. I don't care whose Captain you are.",
    yes:"Aye. Iron and blood, then. It's your watch. I'll be at the garrison, freezing like an honest man."};
  const SPIRE_ROOF={night:'The parapet’s inner face is cut with old strokes, and across them new ones, pale in the grey stone. Light moves in the new cuts. It is warm up here.',
    day:'By day the spire is only stone. The light comes after dark.',
    stoneLit:'An old carving runs round the inside of the parapet, worn soft by fifteen hundred winters. Someone has cut across it: short, straight strokes, with the dust still in them. The light comes out of the new cuts, not the old ones. Where it falls, the stone is as warm as a hand.',
    stoneDay:'An old carving runs round the inside of the parapet, worn soft by fifteen hundred winters. Someone has cut across it: short, straight strokes, with the dust still in them. The stone is cold.',
    oldblood:'You could read the old strokes, if you let yourself. You don’t.'};
  const SPIRE_ROWE={greet:"Still standing. Good. I stood under it all night. Warm as a hearth, and I didn't want any of it.",
    came:"Nobody up, nobody down, nobody near the door. I'd swear it on iron. So those cuts weren't made tonight. Whoever made them had a key, or the time, or both.",
    light:"Pay. That's the whole trick, I think. You stand in it, you want it, and you stop asking who's paying. The sergeants never asked. Nor did the garrison.",
    where:"Ships come into the strait at night with no lamps. Port Blackhand's the only harbour on this coast that doesn't ask what's in the hold. I'd start there.",
    whereNone:"Ships come into the strait at night with no lamps. Find the harbour that doesn't ask what's in the hold. I'd start there."};
  const SPIRE_FOLK={sgt:null,rowe:null,offNight:null,roof:false,dayTold:false};
  function spireLit(){const h=hourNow();return fstate().league.spire!=='held'&&(h>=20||h<6);}
  function spireNight(){return hourNow()>=20?dayNow():dayNow()-1;}
  function spireQuestOpen(){const q=spireQuest();return !!q&&!q.done&&(q.data.state==='wait'||q.data.state==='watch');}
  function spireMorning(){const L=fstate().league,h=hourNow();return L.spire==='held'&&L.rowe==='alive'&&L.spireDay===dayNow()&&h>=6&&h<9;}
  function spireTower(){const sp=anchoredPlaces().spire;return sp&&ZONES.world.houses?ZONES.world.houses.find(h=>h.type==='tower'&&h.siteId===sp.id)||null:null;}
  function spireSgtDef(sp,x,z){const r=seededRng('spire-sgt',sp.id),M=NAMES.anglo.m;
    return {name:M[Math.floor(r()*M.length)],role:'Sergeant',ico:'⚔',authored:true,people:'markman',bCol:0x3a3a40,sCol:0xe8d4bc,x,z,temper:'dry',
      get greeting(){return [spireQuestOpen()?SPIRE_SGT.helloQ:SPIRE_SGT.hello[dayNow()%3]];},
      get topics(){return [{label:"What's up there?",response:SPIRE_SGT.up},{label:'What does it pay?',response:SPIRE_SGT.pay},{label:'What comes down off it?',response:SPIRE_SGT.down},
        {label:'Let me up.',quest:true,fn:()=>{if(!spireQuestOpen())return SPIRE_SGT.no;SPIRE_FOLK.offNight=spireNight();setTimeout(()=>{try{if(dlgOpen)closeDialog();}catch(e){}spireFolkGone('sgt');},1400);return SPIRE_SGT.yes;}},
        {label:'Farewell.',bye:true}];}};}
  function spireRoweDef(x,z){return {name:RIVAL.name,role:'',ico:'⚔',authored:true,people:'markman',sCol:0xf0dcc8,hairCol:0xd8c8a0,bodyScale:[1.04,1.06,1.04],bCol:0x2a2a30,x,z,temper:'dry',greeting:[SPIRE_ROWE.greet],
    topics:[{label:'Did anyone come?',response:SPIRE_ROWE.came},{label:'What was the light?',response:SPIRE_ROWE.light},{label:'Where now?',response:anchoredPlaces().blackhand?SPIRE_ROWE.where:SPIRE_ROWE.whereNone},{label:'Farewell.',bye:true}]};}
  // S1390 — the door is his while he stands (§2: *Let me up.* … "and the door is the player's"): E at it turns you to him
  function spireDoorHeld(h){if(!SPIRE_FOLK.sgt||!h)return false;const t=spireTower();return !!t&&t.id===h.id;}
  function spireFolkGone(k){duelRemoveNpc(SPIRE_FOLK[k]);SPIRE_FOLK[k]=null;}
  function spireFolk(){const sp=anchoredPlaces().spire,inside=typeof isInterior==='function'&&isInterior(),near=!!sp&&!inside&&Math.hypot(px-sp.x,pz-sp.z)<180,h=near?spireTower():null;
    const wantS=!!h&&spireLit()&&SPIRE_FOLK.offNight!==spireNight(),wantR=!!h&&spireMorning();
    if(!wantS&&SPIRE_FOLK.sgt)spireFolkGone('sgt');if(!wantR&&SPIRE_FOLK.rowe)spireFolkGone('rowe');
    if(wantS&&!SPIRE_FOLK.sgt){const x=h.doorX+1.4,z=h.doorZ+.9;SPIRE_FOLK.sgt=duelPerson(spireSgtDef(sp,x,z),x,z,0);}
    if(wantR&&!SPIRE_FOLK.rowe){const x=h.doorX-2.2,z=h.doorZ+3.2;SPIRE_FOLK.rowe=duelPerson(spireRoweDef(x,z),x,z,Math.atan2(h.doorX-x,h.doorZ-z));}
    if(!sp||(!near&&!inside))SPIRE_FOLK.dayTold=false;
    const on=!!sp&&spireOnRoof();
    if(on&&!SPIRE_FOLK.roof&&spireQuestOpen()){if(spireLit())showMsgLong(SPIRE_ROOF.night,'#c8c0a8');else if(!SPIRE_FOLK.dayTold){SPIRE_FOLK.dayTold=true;showMsg(SPIRE_ROOF.day,'#c8c0a8');}}
    SPIRE_FOLK.roof=on;}
  // the stone: anywhere on the roof by the parapet, clear of the hatch
  function spireStoneNear(){const r=spireRoof();if(!r||!spireOnRoof())return false;return Math.hypot(px-r.x,pz-r.z)>=2.6&&Math.hypot(px-r.hatch.x,pz-r.hatch.z)>=TOUCH;}
  function spireStonePrompt(){return spireStoneNear()?"Press 'E' to look at the stone":null;}
  function spireStoneUse(){if(!spireStoneNear())return false;fstate().league.spireSeen=true;showMsgLong(spireLit()?SPIRE_ROOF.stoneLit:SPIRE_ROOF.stoneDay,'#c8c0a8');
    if(playerPeople()==='oldblood')setTimeout(()=>{try{showMsg(SPIRE_ROOF.oldblood,'#c8c0a8');}catch(e){}},1600);return true;}
  function tickSpire(dt){
    spireFolk();
    const q=spireQuest();if(SPIRE.q&&SPIRE.q!==q){spireClearFoes();SPIRE.q=null;}if(!q)return;SPIRE.q=q;const d=q.data;
    if(d.state!=='wait'&&d.state!=='watch')return;
    if(d.state==='wait'&&Math.hypot(px-d.x,pz-d.z)>180)return;
    const seat=siteAnywhere(q.giverSite),occ=!!(seat&&TS(seat).flags.occupied!=null);
    if(d.state==='wait'){if(!occ&&spireOnRoof()&&spireWatchHours())spireBegin(q);return;}
    if(SPIRE.foes.length===0&&d.wave>0){spireReset(q,true);return;} /* a watch left by a load is laid again: its foes were never saved */
    if(occ||PHP<=0||dead){spireReset(q,true);return;}
    if(spireOnRoof())SPIRE.offS=0;else{SPIRE.offS+=dt;if(SPIRE.offS>SPIRE_OFF_S){spireReset(q);return;}}
    const now=worldState.gameTimeAbsMinutes||0;
    while(d.wave<3&&now>=d.began+SPIRE_WAVES[d.wave])spireWave(q,d.wave);
    const alive=SPIRE.foes.filter(e=>!e.dead&&e.hp>0).length;
    if(d.wave>(d.cleared||0)&&alive===0){addLog('🌙',SPIRE_LINES.cleared[d.wave-1]);d.cleared=d.wave;}
    if(d.wave===3&&alive===0&&now>=d.end&&spireOnRoof())spireHeld(q);
  }
  // the ring holds you at 1 health: going down in it is a yield, not a death
  function duelDown(){return boutDown();}
  // v80 S133 — a guild hunt's ground on the compass until the tally is met
  function guildMarkers(push){try{const G=gstate();for(const k in G){const t=G[k]&&G[k].active;if(t&&t.kind==='hunt'&&!t.done&&t.x!=null&&t.have<t.need)push(t.x,t.z,GREEN,`${t.target}s — ${t.ground||'their ground'}`);}}catch(e){}}
  function factionMarkers(push){const F=FACTIONS;for(const k in F){const st=fstate()[k];if(!st.active||st.active.done){if(st.active&&st.active.done&&F[k].seat){const s=siteAnywhere(F[k].seat);if(s)push(s.x,s.z,GREEN,F[k].name);}continue;}}}
  function factionPriceMul(site){const nk=nationKeyOf(...cellOf(site.x,site.z));const fk=factionOf(nk);const r=fstate()[fk].rank;if(nationRecord(nk))return 1;return r>=1?1-.05*r:1;} // S158 — no discount with a record
  // ═══ COACH LINES (Session T) ═════════════════════════════════════════
  // worldState.coaches[a|b] = {a,b}. A coaching road: milestones, an inn at
  // the midpoint, and a coach that leaves each end at 06:00 and 18:00, runs
  // the road at a trot, and carries you if you board it.
  const COACHES=new Map(); // key → {road,cart,horses,driver,plat,u,dir,state,wait,len,inn,posts}
  function coaches(){return worldState.coaches||(worldState.coaches={});}
  function coachTopics(site){
    if(prosperity(site)<50||favor(site)<3)return [];const C=coaches();const out=[];
    ROAD_DEFS.filter(d=>d.a===site.id||d.b===site.id).forEach(d=>{const other=siteAnywhere(d.a===site.id?d.b:d.a);if(!other||!(other.kind==='town'||other.kind==='city'||other.kind==='port'))return;if(!(site.kind==='town'||site.kind==='city'||site.kind==='port'))return;const key=routeKey(site.id,other.id);if(C[key])return;const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);if(!rd)return;const len=roadLen(rd);const cost=Math.round(600+len/2);
      out.push({label:`Raise a coaching road to ${other.name} (${cost} gold)`,quest:true,fn:()=>{if(gold<cost)return `A coaching road to ${other.name} — milestones, an inn, a coach and team — is ${cost} gold.`;gold-=cost;updateHUD();C[key]={a:site.id,b:other.id,opened:worldState.gameTimeAbsMinutes||0};addFavor(site,2);addFavor(other,2);setProsperity(site,prosperity(site)+3);setProsperity(other,prosperity(other)+3);if(typeof addLog==='function')addLog('🐎',`Raised a coaching road: ${site.name} — ${other.name}.`);return `The masons go out with the milestones tomorrow, and the first coach leaves at six. It'll change the look of that road.`;}});});
    return out;
  }
  function roadLen(rd){let L=0;for(let i=1;i<rd.pts.length;i++)L+=Math.hypot(rd.pts[i].x-rd.pts[i-1].x,rd.pts[i].z-rd.pts[i-1].z);return L;}
  function roadPoint(rd,u){const pts=rd.pts;const fi=Math.max(0,Math.min(1,u))*(pts.length-1);const i0=Math.min(pts.length-2,Math.floor(fi)),f=fi-i0;const p0=pts[i0],p1=pts[i0+1];return {x:p0.x+(p1.x-p0.x)*f,z:p0.z+(p1.z-p0.z)*f,ang:Math.atan2(p1.x-p0.x,p1.z-p0.z)};}
  // S237 — the coaching inn halfway along a coach road (Michael, issue #24: A). A roadside inn: a keeper of the country
  // it stands in, a meal and a drink, one room to let, the coach's board and a tack corner. Built with the line and kept
  // stable by the road's key, so the same inn has the same name and keeper whenever you come back.
  // S315 — the quest review's Finding 4 (run 2): the coaching inn's keeper, driver and travellers speak in the voice of
  // the keeper's people (`def.people`); Markish is the fallback, today's text unchanged.
  const COACH_INN_LINES={
    gatelander:{
      greet:["The fire's lit, and there's a chair by it with nobody's name on it.","A full bowl makes a short road. Sit, and it'll come to you.","We don't ask where you've been; a road's its own business. Boots off, though."],
      place:(n,a,b)=>`${n}, halfway between ${a} and ${b}. A house on a road is only ever half a house; the other half is whoever comes in. The coach stops, we feed them, and the horses drink.`,
      seatHas:(t,d)=>`The ${t} for ${d}. Your name's on it, and a name given is a name kept. If you're not at the door when it calls, it waits an hour, and not a breath more.`,
      seatGive:(t,d)=>`The ${t} for ${d}. It's yours, and it'll cost you nothing but being there; the driver knows to wait. An hour, mind. Patience has a bottom to it.`,
      driver:["The horses first, then me, and then whoever's left.","A quarter hour and we're off, and the road won't shorten for the waiting.","Mind the step when she's in. It's older than it looks, like the rest of us."],
      road:{trouble:"There's trouble on the road, and trouble doesn't move for a coach. We stand here till it's cleared.",clear:"Clear today, and I'd not promise you tomorrow."},
      trav:["Waiting on the coach, same as yourself. A watched road never brings it.","Sit, if you like. It'll come no faster for standing.","Would it be six yet, do you think?"]},
    markman:{
      greet:["Fire's lit. Take a seat.","Bed's upstairs. Bowl's on the way.","We don't ask where you've been. Boots off, though."],
      place:(n,a,b)=>`${n}, halfway between ${a} and ${b}. The coach stops, we feed whoever gets off, and the horses drink.`,
      seatHas:(t,d)=>`The ${t} for ${d}. Your name's on it. If you're not at the door when it calls, it waits — an hour, no more.`,
      seatGive:(t,d)=>`The ${t} for ${d}. It's yours, and it costs nothing; the driver knows to wait. An hour, no more.`,
      driver:["Horses first, then me.","Quarter of an hour and we're off.","Mind the step when she's in."],
      road:{trouble:"There's trouble on the road. We stand here till it's cleared.",clear:"Clear, today."},
      trav:["Waiting on the coach, same as you.","Sit, if you like. It won't come faster standing.","Is it six yet?"]},
    aurennais:{
      greet:["Be welcome, Master. The fire is lit, and the seats by it are free.","A bed upstairs, Master, and the kitchen is open. The terms are at the counter.","We keep no register of travellers, Master; only of accounts."],
      place:(n,a,b)=>`${n}, Master, halfway between ${a} and ${b}. The coach stops here under the road's contract. We feed its passengers and water its horses, at the posted rates.`,
      seatHas:(t,d)=>`The ${t} for ${d}, Master. Your name is entered. Should you not be at the door when it calls, it will wait one hour and no longer. That is the term.`,
      seatGive:(t,d)=>`The ${t} for ${d}, Master. The seat is entered at no charge, and the driver is instructed to wait. One hour, and no longer.`,
      driver:["The horses are seen to first, Master, and then the passengers.","We depart in a quarter of an hour, Master, on the timetable.","Mind the step when she is in, Master. The company accepts no claims for ankles."],
      road:{trouble:"The road is obstructed, Master. We are held here until it is cleared.",clear:"Clear today, Master."},
      trav:["Waiting on the coach, as are you. It is posted for six.","Do sit. Standing will not advance the timetable.","Is it six yet? The notice says six."]},
    oldblood:{
      greet:["The fire is lit. Sit.","Bed above. Bread soon.","Boots off. The rest is yours."],
      place:(n,a,b)=>`${n}. Halfway between ${a} and ${b}. The coach stops. We feed who gets off. The horses drink.`,
      seatHas:(t,d)=>`The ${t} for ${d}. Your name is on it. It waits an hour.`,
      seatGive:(t,d)=>`The ${t} for ${d}. Yours, and no charge. It waits an hour, no more.`,
      driver:["Horses first.","A quarter hour.","Mind the step."],
      road:{trouble:"Trouble on the road. We wait.",clear:"Clear."},
      trav:["Waiting.","Sit. It comes when it comes.","Six yet?"]}};
  const COACH_INNS=new Map();
  function coachInnHouse(key,rt,rd,ix,iz,L){
    if(COACH_INNS.has(key))return COACH_INNS.get(key);
    const mid=roadPoint(rd,.5),nx=Math.cos(mid.ang),nz=-Math.sin(mid.ang);
    const hk=String(key).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,11);const r=rngFor(hk%100003,hk%7919);
    const reg=REGISTER[dominantRegion(ix,iz).r.id]||'irish';const [ci,cj]=cellOf(ix,iz);const P=PEOPLES[nationOf(ci,cj).people]||PEOPLES.gatelander;
    const bank=NAMES[P.names]||NAMES[reg]||NAMES.irish;const female=r()<.5;const keeper=pick(r,female?bank.f:bank.m);
    const name=pick(r,INN_NAMES[reg]||INN_NAMES.irish);
    const A=siteAnywhere(rt.a),B=siteAnywhere(rt.b);
    const house={id:'g_coach_'+key,coachInn:key,type:'inn',doorX:ix-nx*3.4,doorZ:iz-nz*3.4,doorFace:cardinalFace(-nx,-nz),exitX:ix-nx*4.6,exitZ:iz-nz*4.6,exitYaw:Math.atan2(nx,nz),
      name,keeper,tagline:'',bCol:0x5a4030,sCol:pick(r,P.skin),w:9,d:6,two:true,reg,style:'stone',siteKind:'village',siteId:null,innX:ix,innZ:iz};
    const hm=m=>{const t=((m%1440)+1440)%1440;return `${Math.floor(t/60)}:${String(Math.round(t%60)).padStart(2,'0')}`;};
    const half=Math.round(L/2/COACH_SPEED); // game minutes from either end to the inn
    const board=`The coach for ${B?B.name:'the far end'} leaves ${A?A.name:'the near end'} at six and calls here about ${hm(6*60+half)}. The coach for ${A?A.name:'the near end'} leaves ${B?B.name:'the far end'} at six in the evening and calls here about ${hm(18*60+half)}. A quarter of an hour, then it goes on.`;
    const CL=COACH_INN_LINES[nationOf(ci,cj).people]||COACH_INN_LINES.markman;
    const def={name:keeper,role:'Innkeeper',ico:'\u{1F37A}',people:nationOf(ci,cj).people,x:0,z:0,bCol:house.bCol,sCol:house.sCol,
      greeting:CL.greet,_extra:innTopics(house,nationOf(ci,cj).people)};
    Object.defineProperty(def,'topics',{configurable:true,get(){return [...def._extra,
      {label:'When does the coach come through?',response:board},seatTopic(key,A,B,half,def.people),
      {label:'What is this place?',response:CL.place(name,A?A.name:'one town',B?B.name:'the next')},
      {label:'Any news?',get response(){return pick(Math.random,RUMORS[reg]||RUMORS.irish);}},
      {label:'How’s the weather been?',get response(){return weatherLine();}},
      {label:'Farewell.',bye:true}];}});
    house.dlg=def;house._board=board;COACH_INNS.set(key,house);return house;
  }
  // S267 — a seat held (Michael, issue #31: A). The keeper takes your name for the next coach to call, either way; it costs
  // nothing and the ride stays free. That coach waits at the inn for you, up to an hour past its call, so you can eat or
  // sleep without missing it. The coach stands still while you are indoors (WORLD.tick runs only outside), so a seat is
  // also settled against the timetable when you come out: if its call has come and the hour is not up, it is at the door.
  const SEAT_HOLD=60; // game minutes past the call
  function seatNow(){const s=worldState.coachSeat;return s&&coaches()[s.key]?s:null;}
  function nextCall(key,half){const C=COACHES.get(key);const now=worldState.gameTimeAbsMinutes||0;
    if(C&&C.state==='stop')return {at:now,tod:worldState.gameTimeMinutes||0,dir:C.resumeDir||C.dir||1};
    const tod=worldState.gameTimeMinutes||0;let best=null; // counted from the clock of the day, which the timetable reads
    for(const [m,dir] of [[6*60+half,1],[18*60+half,-1]]){let dm=((m-tod)%1440+1440)%1440;if(dm===0)dm=1440;if(!best||dm<best.dm)best={dm,dir,m};}
    return best&&{at:now+best.dm,tod:best.m,dir:best.dir};}
  function seatTopic(key,A,B,half,people){const L=COACH_INN_LINES[people]||COACH_INN_LINES.markman;const hm=m=>{const t=((m%1440)+1440)%1440;return `${Math.floor(t/60)}:${String(Math.round(t%60)).padStart(2,'0')}`;};
    const dest=dir=>{const t=dir>0?B:A;return t?t.name:'the far end';};const S=seatNow();
    if(S&&S.key===key)return {label:'My seat on the coach?',response:L.seatHas(hm(S.tod),dest(S.dir))};
    return {label:'A seat on the next coach?',quest:true,fn:()=>{const c=nextCall(key,half);if(!c)return 'No coach calls here now.';
      worldState.coachSeat={key,at:c.at,tod:c.tod,dir:c.dir};if(typeof addLog==='function')addLog('🐎',`A seat held on the ${hm(c.tod)} coach for ${dest(c.dir)}.`);
      return L.seatGive(hm(c.tod),dest(c.dir));}};}
  function seatHeldFor(C,key,dir){const S=seatNow();return !!S&&S.key===key&&S.dir===dir&&!C.riding;}
  function seatCatchUp(C,key){const S=seatNow();if(!S||S.key!==key||C.riding)return;const now=worldState.gameTimeAbsMinutes||0;
    if(now>=S.at+SEAT_HOLD){if(!(C.state==='stop'&&C.holdTo)){worldState.coachSeat=null;showMsg('The coach could not wait any longer. Your seat has gone with it.','#c8b880');}return;}
    if(now<S.at)return;
    const before=(C.state==='wait'&&(S.dir>0?C.u<=.001:C.u>=.999))||(C.state==='run'&&C.dir===S.dir&&!C.stopped);
    if(before){C.u=.5;C.state='stop';C.stopT=0;C.resumeDir=S.dir;C.dir=S.dir;C.holdTo=S.at+SEAT_HOLD;}}
  // S238 — the coach's other half (Michael, issue #24: B): the driver and a traveller or two wait in the common room while
  // the inn is open. Who they are is steady for a day (the road's key and the day); they wander the floor like guild members.
  function coachInnFolk(house,sc_,W,D,k){
    // S905 (F2a) — the room is laid out in the old unit and scaled by k (SCALE.ROOM_K) after (buildInteriorFor's scaleRoom), but
    // intSolidAt's step and head heights are the player's in metres: a table .47 high here stands .68 once scaled, over the step,
    // so it is tested at the heights it will have
    k=k||1;const solidK=(x,z,R)=>INT_SOL.some(s=>!(s.y1!=null&&s.y1*k<=STEP_UP)&&!(s.y0!=null&&s.y0*k>=PLAYER_H)&&x>s.x0-R&&x<s.x1+R&&z>s.z0-R&&z<s.z1+R);
    if(!npcInsideNow(house))return;const key=house.coachInn;const rt=coaches()[key];if(!rt)return;
    const A=siteAnywhere(rt.a),B=siteAnywhere(rt.b);const C=COACHES.get(key);
    const hk=String(key).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,17);const r=rngFor((hk+innDay())%100003,innDay()%7919);
    const [ci,cj]=cellOf(house.doorX,house.doorZ);const P=PEOPLES[nationOf(ci,cj).people]||PEOPLES.gatelander;const bank=NAMES[P.names]||NAMES[house.reg]||NAMES.irish;
    const nm=()=>pick(r,r()<.5?bank.f:bank.m);const used=new Set([house.keeper]);const fresh=()=>{let n=nm();for(let k=0;k<6&&used.has(n);k++)n=nm();used.add(n);return n;};
    const L=COACH_INN_LINES[nationOf(ci,cj).people]||COACH_INN_LINES.markman;
    const road=()=>(C&&C.halted)||(A&&B&&roadBroken(A,B))?L.road.trouble:L.road.clear;
    const folk=[{name:fresh(),role:'Coach Driver',ico:'\u{1F40E}',greeting:L.driver,
      topics:[{label:'When does the coach leave?',response:house._board||'At six, either end.'},{label:'How’s the road?',get response(){return road();}},{label:'Farewell.',bye:true}]}];
    const n=1+(r()<.5?1:0);
    for(let k=0;k<n;k++){const toB=r()<.5,dest=toB?B:A;const why=pick(r,['Family.','Work, if it’s still there.','A wedding. Not mine.','I’ve a debt to collect.','The same as everyone. Something better.']);
      folk.push({name:fresh(),role:'Traveller',ico:'\u{1F9F3}',greeting:L.trav,
        topics:[{label:'Where are you headed?',response:`${dest?dest.name:'The next town'}. ${why}`},{label:'Farewell.',bye:true}]});}
    folk.forEach((def,k)=>{const g=buildNPCMesh({role:k?'traveller':'villager',name:def.name,people:nationOf(ci,cj).people /* S2638 — the people their names are drawn from */,bCol:k?0x4a4038:0x3a2a20,sCol:pick(r,P.skin)},{nation:nationAt(house.doorX,house.doorZ),key:'coach_'+key});
      let x=W/2,z=D*.7;for(let t=0;t<40;t++){const cx=2.5+r()*(W-5),cz=Math.max(5.5,D*.5)+r()*(D*.5-2.5);if(!solidK(cx,cz,.45)&&!INT_NPCS.some(o=>Math.hypot(o.g.position.x-cx,o.g.position.z-cz)<1.2)){x=cx;z=cz;break;}}g.position.set(x,0,z);g.rotation.y=r()*Math.PI*2;sc_.add(g);
      INT_NPCS.push({g,def,wa:0,wt:1,walk:false,box:{x0:2,x1:W-2,z0:Math.max(5,D*.5),z1:D-2}});});
  }
  // S261 — the road coach on the kit (Michael's A on Session 230, as shown): a rounded panelled body on a lower frame,
  // framed windows and a door each side with a brass handle and a crest panel, a roof with an iron rail and luggage, the
  // driver's bench, backrest and footboard, two lamps, leaf springs over the axles, four wheels of twelve spokes with iron
  // tyres (larger behind), the pole out to the horses. One vertex-coloured mesh at .9 of the prototype, so its roof is at
  // 1.92 where the rider already stands (the platform at 1.9); facing +z, the horses ahead.
  function coachGeo(){const P=[],K=.9;const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x:x*K,y:y*K,z:z*K,rx,ry,rz,sx:K,sy:K,sz:K,jitter:j==null?.04:j});
    const rod=(a,b,r0,r1,col)=>{const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();const g=SK.cyl(r1,r0,L,6);g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())));add(g,col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,0,0,0,.03);};
    const B=0x5a2a1a,D=0x2a1410,W=0x8aa0b0,I=0x2a2a2e,BR=0xc8a050,WD=0x4a3018,Y=0xb08a30;
    add(SK.rbox(1.6,1.15,2.3,.12,3),B,0,1.45,0);add(SK.rbox(1.72,.12,2.46,.04,2),D,0,2.07,0);add(SK.rbox(1.5,.26,1.9,.08,2),B,0,.86,0);
    for(const s of [1,-1]){for(const z of [-.62,.62]){add(SK.rbox(.03,.46,.5,.02,1),W,s*.8,1.62,z,0,0,0,.02);add(SK.rbox(.05,.52,.56,.02,1),D,s*.79,1.62,z);}
      add(SK.rbox(.04,.9,.62,.02,1),D,s*.81,1.38,0);add(SK.ball(.025,8,6),BR,s*.84,1.38,.22);add(SK.rbox(.02,.24,.3,.01,1),Y,s*.83,1.22,0);}
    for(const [x,z] of [[.8,1.2],[-.8,1.2],[.8,-1.2],[-.8,-1.2]])rod([x,2.13,z],[x,2.3,z],.015,.015,I);
    for(const s of [1,-1])rod([s*.8,2.3,-1.2],[s*.8,2.3,1.2],.015,.015,I);rod([.8,2.3,1.2],[-.8,2.3,1.2],.015,.015,I);rod([.8,2.3,-1.2],[-.8,2.3,-1.2],.015,.015,I);
    add(SK.rbox(.9,.35,.7,.06,2),0x6a5030,.15,2.3,-.4);add(SK.rbox(.5,.3,.5,.05,2),0x3a3a2a,-.35,2.28,.35);
    add(SK.rbox(1.4,.1,.5,.03,2),WD,0,2.0,1.45);add(SK.rbox(1.4,.4,.08,.03,2),WD,0,2.2,1.24);add(SK.rbox(1.3,.06,.5,.02,1),WD,0,1.55,1.75,.5,0,0);
    for(const s of [1,-1]){add(SK.cyl(.06,.05,.16,8),I,s*.82,1.95,1.2);add(SK.ball(.045,8,6),0xffd070,s*.82,1.96,1.2,0,0,0,0);}
    const wheel=(r,x,z)=>{const yc=r+.02;add(SK.torus(r,.035,6,28),I,x,yc,z,0,Math.PI/2,0);add(SK.torus(r-.05,.03,5,24),Y,x,yc,z,0,Math.PI/2,0);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;rod([x,yc,z],[x,yc+Math.cos(a)*(r-.06),z+Math.sin(a)*(r-.06)],.018,.014,Y);}
      add(SK.cyl(.08,.08,.16,10),Y,x,yc,z,0,0,Math.PI/2);add(SK.cyl(.05,.05,.2,8),I,x,yc,z,0,0,Math.PI/2);};
    wheel(.55,.95,-.95);wheel(.55,-.95,-.95);wheel(.42,.95,.95);wheel(.42,-.95,.95);
    for(const z of [.95,-.95]){rod([.95,z>0?.44:.57,z],[-.95,z>0?.44:.57,z],.03,.03,I);for(const s of [1,-1])P.push({geo:SK.ball(.1,8,6),color:new THREE.Color(I),x:s*.55*K,y:(z>0?.62:.72)*K,z:z*K,sx:1.6*K,sy:.3*K,sz:.5*K,jitter:.03});}
    rod([0,.5,1.1],[0,.75,3.1],.04,.035,WD);
    return mergeParts(P);}
  function buildCoachLine(key,rt,rd){
    const c=x=>new THREE.Color(x);const g=new THREE.Group();
    // milestones every ~100u, an inn with a lamp at the midpoint
    const L=roadLen(rd);const posts=[];for(let d=100;d<L-60;d+=100){const p=roadPoint(rd,d/L);const nx=Math.cos(p.ang),nz=-Math.sin(p.ang);const x=p.x+nx*(ROAD_HALF+1.2),z=p.z+nz*(ROAD_HALF+1.2);posts.push({geo:new THREE.BoxGeometry(.4,1.1,.3),color:c(0xd8d0c0),x,y:worldH(x,z)+.55,z,ry:p.ang});}
    const m=new THREE.Mesh(mergeParts(posts),VC_MAT);g.add(m);
    const mid=roadPoint(rd,.5);const ix=mid.x+Math.cos(mid.ang)*(ROAD_HALF+7),iz=mid.z-Math.sin(mid.ang)*(ROAD_HALF+7);const iy=worldH(ix,iz);
    addStamp({id:'inn_'+key,kind:'site',x:ix,z:iz,r:9,blend:8,y:iy});
    const innGeo=buildingGeo(9,6,STYLE.stone,Math.random,{chimney:true,twoStory:true,h:3.0,rise:1.4});const inn=new THREE.LOD();{const hi=new THREE.Mesh(innGeo,VC_MAT),lo=new THREE.Mesh(innGeo.userData.lo,VC_MAT);hi.castShadow=lo.castShadow=true;inn.addLevel(hi,0);inn.addLevel(lo,HOUSE_LOD.far);} /* S202 — the roadside inn in detail near, plain past 80 */inn.position.set(ix,iy-.06,iz);inn.rotation.y=mid.ang-Math.PI/2;/* S237/S239 — turned so its door (the mesh's +z face) looks onto the road */g.add(inn);let smokeS=null;{const ch=chimneyAt(innGeo,inn,'inn');if(ch){smokeS={site:{id:'coach_'+key,x:ix,z:iz},chimneys:[ch],group:g};try{smokeFor(smokeS);}catch(err){}}} /* S345 — the inn's smoke */STATIC_SOL.push({cx:ix,cz:iz,rx:4.7,rz:3.2,c:Math.cos(inn.rotation.y),s:Math.sin(inn.rotation.y)});
    const house=coachInnHouse(key,rt,rd,ix,iz,L);if(!ZONES.world.houses.includes(house))ZONES.world.houses.push(house); // S237 — you can go in
    const l=regLight(0xffb050,1.4,14,'coach:'+key);l.position.set(mid.x+Math.cos(mid.ang)*(ROAD_HALF+2),iy+3,mid.z-Math.sin(mid.ang)*(ROAD_HALF+2));
    // the coach
    const isle=nationAt(mid.x,mid.z);const horse=i=>{const hg=new THREE.Group();const rg=buildCoachBeast(key,i,isle);hg.add(rg.root);return hg;}; /* S262 — the horses on the wolf's bones and gait (tickCreatures walks them by the ground they cover); S1825 — the team by the road's island */
    const h1=horse(0),h2=horse(1);sc.add(h1);sc.add(h2);
    let cart,ride={z:-.3,y:1.9}; /* S2181 — where a rider stands, in the cart's frame: the old coach's roof */
    if(window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.props&&PKIT.props.coach){ /* S2181 — the island's own vehicle (#1046 B): the Crown's coach, the Mark's carved wagon, Aurenne's carriage; its pole's end set at the team's rumps, measured from the first beast as built (3.2 ahead, as tickCoaches walks it) */
      const V=PKIT.props.coach({island:isle,key});let rump=-1;try{h1.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(h1);if(isFinite(b.min.z))rump=b.min.z;}catch(e){}
      cart=new THREE.Group();V.group.position.z=3.2+rump-V.front;cart.add(V.group);cart.userData.coach=V;ride={z:V.ride.z+V.group.position.z,y:V.ride.y};cart.traverse(o=>{if(o.isMesh)o.castShadow=true;});}
    else{cart=new THREE.Mesh(coachGeo(),VC_MAT);cart.castShadow=true;} // S261 — the coach on the kit
    sc.add(cart);
    const plat={x0:0,x1:0,z0:0,z1:0,y:0,coach:key};ZONES.world.platforms.push(plat);
    sc.add(g);const C={road:rd,rt,group:g,cart,horses:[h1,h2],plat,ride,u:0,dir:1,state:'wait',len:L,riding:false,smokeS};COACHES.set(key,C);return C;
  }
  function removeCoachLine(key){const C=COACHES.get(key);if(!C)return;{const hs=ZONES.world.houses,i=hs.findIndex(h=>h.coachInn===key);if(i>=0&&!(typeof currentHouse!=='undefined'&&currentHouse===hs[i]))hs.splice(i,1);}sc.remove(C.group);if(C.smokeS&&C.smokeS.smoke)C.smokeS.smoke.geometry.dispose();sc.remove(C.cart);C.horses.forEach(h=>sc.remove(h));const i=ZONES.world.platforms.indexOf(C.plat);if(i>=0)ZONES.world.platforms.splice(i,1);unregLights('coach:'+key);COACHES.delete(key);}
  const COACH_SPEED=13;
  const COACH_STOP=15; // S178 — a quarter of an hour (real seconds, a game minute each) at the midpoint inn, each way
  function tickCoaches(dt){
    const Cs=coaches();
    for(const key in Cs){const rt=Cs[key];const a=siteAnywhere(rt.a),b=siteAnywhere(rt.b);if(!a||!b)continue;const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);const near=Math.hypot(px-(a.x+b.x)/2,pz-(a.z+b.z)/2)<Math.hypot(a.x-b.x,a.z-b.z)/2+500;
      let C=COACHES.get(key);if(!rd||!near){if(C)removeCoachLine(key);continue;}
      if(!C)C=buildCoachLine(key,rt,rd);
      seatCatchUp(C,key); // S267 — a seat held: the coach is at the inn if its call has come
      // schedule: leaves the a-end at 06:00 and the b-end at 18:00; otherwise waits at a station
      const h=hourNow();
      if(C.state==='wait'){if(roadBroken(a,b)){C.halted=true;}else{C.halted=false;if(C.u>0.001&&C.u<0.999){const dd=C.resumeDir||1;if(C.bank!=null&&bridgeBank(rd,C.u,dd)!=null){C.halted=true;}else{C.bank=null;C.state='run';C.dir=dd;}}else if(h>=6&&h<6.2&&C.u<=0.001){C.state='run';C.dir=1;}else if(h>=18&&h<18.2&&C.u>=0.999){C.state='run';C.dir=-1;}}}
      if(C.state==='run'&&roadBroken(a,b)&&C.u>.02&&C.u<.98){C.state='wait';C.halted=true;C.resumeDir=C.dir;C.dir=0;} // the coach halts where it is and goes on when the road is clear
      // S178 — the coach draws up at the coaching inn halfway, once each way, and goes on after COACH_STOP
      if(C.state==='stop'){C.stopT-=dt;const nowM=worldState.gameTimeAbsMinutes||0;
        if(C.riding&&seatNow()&&seatNow().key===key){worldState.coachSeat=null;C.holdTo=0;} // aboard: the seat is used
        if(C.stopT<=0&&seatHeldFor(C,key,C.resumeDir||C.dir)){if(!C.holdTo)C.holdTo=nowM+SEAT_HOLD-COACH_STOP;}
        if(C.stopT<=0&&!(C.holdTo&&nowM<C.holdTo&&seatHeldFor(C,key,C.resumeDir||C.dir))){if(C.holdTo&&seatHeldFor(C,key,C.resumeDir||C.dir)){worldState.coachSeat=null;showMsg('The coach could not wait any longer. Your seat has gone with it.','#c8b880');}
          C.holdTo=0;C.state='run';C.dir=C.resumeDir||C.dir;C.stopped=true;}}
      if(C.state==='run'){const u0=C.u;C.u+=C.dir*COACH_SPEED*dt/C.len;
        {const bk=bridgeBank(rd,u0,C.dir);if(bk!=null&&(C.dir>0?C.u>=bk:C.u<=bk)){C.u=bk;C.state='wait';C.halted=true;C.bank=bk;C.resumeDir=C.dir;C.dir=0;if(C.riding)showMsg('The coach draws up at the bank. The bridge is down.','#c8b880');}} /* S2284 — the coach stops at the bank of a bridge down, and goes on when it stands */
        if(C.state==='run'&&!C.stopped&&(u0-.5)*(C.u-.5)<=0&&u0!==.5){C.u=.5;C.state='stop';C.stopT=COACH_STOP;C.resumeDir=C.dir;}
        if(C.u>=1){C.u=1;C.state='wait';C.stopped=false;}if(C.u<=0){C.u=0;C.state='wait';C.stopped=false;}}
      const p=roadPoint(rd,C.u);const fwd=C.dir;const ang=p.ang+(fwd<0?Math.PI:0);const y=roadY(p.x,p.z);
      C.cart.position.set(p.x,y,p.z);C.cart.rotation.y=ang;
      C.horses.forEach((hm,k)=>{const ox=(k?-.45:.45);const hx=p.x+Math.sin(ang)*3.2+Math.cos(ang)*ox,hz=p.z+Math.cos(ang)*3.2-Math.sin(ang)*ox;hm.position.set(hx,roadY(hx,hz),hz);hm.rotation.y=ang;});
      const rd2=C.ride||{z:-.3,y:1.9},rx=p.x+Math.sin(ang)*(rd2.z+.3),rz=p.z+Math.cos(ang)*(rd2.z+.3); /* S2181 — the platform and the rider at the vehicle's own standing place (the old coach's: .3 behind the middle, 1.9 up) */
      C.plat.x0=rx-1.2;C.plat.x1=rx+1.2;C.plat.z0=rz-1.7;C.plat.z1=rz+1.7;C.plat.y=y+rd2.y;
      if(C.riding){px=p.x+Math.sin(ang)*rd2.z;pz=p.z+Math.cos(ang)*rd2.z;jumpY=y+rd2.y;}
    }
  }
  function coachNear(){for(const C of COACHES.values()){const d=Math.hypot(px-C.cart.position.x,pz-C.cart.position.z);if(d<3.2)return C;}return null;}
  function coachWhen(C){return (C.u>0.001&&C.u<0.999)?'goes on when the road is clear':C.u<=0.001?'leaves at six':'leaves at six in the evening';} // S348 — the prompt and the seat say the same hour
  function coachPrompt(){const C=coachNear();if(!C)return null;if(C.riding)return "Press 'E' to step down";if(C.state==='stop')return "Press 'E' to board the coach (it goes on shortly)";if(C.state==='wait')return `Press 'E' to board the coach (${coachWhen(C)})`;return "Press 'E' to swing aboard";}
  function coachInteract(){const C=coachNear();if(!C)return false;if(C.riding){C.riding=false;const ang=C.cart.rotation.y;px=C.cart.position.x+Math.cos(ang)*2.2;pz=C.cart.position.z-Math.sin(ang)*2.2;jumpY=worldH(px,pz);showMsg('You step down.','#c8b880');if(typeof saveGame==='function')saveGame();return true;} /* S353 — #66 A: stepping off the coach autosaves */C.riding=true;showMsg(C.state==='wait'?`You take a seat. The coach ${coachWhen(C)}.`:'You swing aboard.','#c8b880');if(typeof addLog==='function')addLog('🐎','Took the coach.');return true;}
  function rentSum(){const T=worldState.towns||{};let sum=0,n=0;for(const id in T){if(T[id].flags.owned==null)continue;const t=siteAnywhere(id);if(!t)continue;n++;sum+=Math.round(20+T[id].p*(t.kind==='city'?3:t.kind==='town'?1.6:.8));}return {sum,n};}
  // S498 — the weeks start on day 1, so the rent falls on the first day of the week (calDay), the day the Due view names
  function tickRents(){const wk=Math.floor((worldState.gameTimeAbsMinutes||0)/(1440*7));if(worldState._rentWk===wk)return;worldState._rentWk=wk;const sum=rentSum().sum;if(sum>0){gold+=sum;tallyGold(sum); /* S2982 */updateHUD();showMsg(`Rents: ${sum} gold from your towns.`,'#e8d8a0');}}
  // S499 — the seasons in the weather (DECISION #132, part B; the design page: *the Gatelands' winter brings snow on the
  // low ground and rain in autumn rises from today's weight by half; the Mark is colder in each; Aurenne's summer is
  // drier*). Called by weatherWeights on the climate's odds, before the biome's; the season is calDay's. Day length stays.
  function seasonWx(w,cl,at){const se=calDay(at).season;
    if(cl==='temperate'){if(se==='autumn')w.rain*=1.5;else if(se==='winter'){w.snow+=.12;w.rain*=.7;}}
    else if(cl==='cold'){if(se==='winter'){w.snow*=1.5;w.rain*=.5;}else if(se==='autumn'){w.rain*=1.5;w.snow*=1.2;}else if(se==='summer')w.snow*=.5;}
    else if(cl==='warm'){if(se==='summer'){w.rain*=.5;w.storm*=.5;}}
    return w;}
  // S1433 — the blizzard and the heavy rain (Michael's A on #723, a fifth): a fifth of a cold climate's winter snow is a blizzard,
  // and a fifth of autumn's rain is heavy rain, out of their own share, so bad weather stays as common as it was. Called last by
  // weatherWeights, after the biome's and the gates' weights: the Mark's winter rolls 7.5% blizzard (a tundra 10%), the
  // Gatelands' autumn 4% heavy rain (a fen 6%). Never a blizzard in the Gatelands, in Aurenne or out of winter.
  function heavyWx(w,cl,at){const se=calDay(at).season;
    if(cl==='cold'&&se==='winter'&&w.snow>0){w.blizzard=w.snow*.2;w.snow-=w.blizzard;}
    if(se==='autumn'&&w.rain>0){w.heavyrain=w.rain*.2;w.rain-=w.heavyrain;}
    return w;}
  // S498 — what the calendar owes you (DECISION #132, part B; the Journal's Due view): every dated thing already kept,
  // as {at, icon, text}, soonest first. The rent from the towns you own, the ship on the shipwright's slip, the masons at
  // a town, the room you have let, the coach seat held. Read from the absolute clock alone.
  const DUE_LEAN=[10,11]; /* Wolfmonth and Lean, the cargo's dear grain (CARGO_SEASON) */
  function calendarDue(){
    const now=worldState.gameTimeAbsMinutes||0,out=[];
    const r=rentSum();if(r.n)out.push({at:(Math.floor(now/(1440*7))+1)*1440*7,icon:'🪙',text:`Rent from ${r.n===1?'your town':`your ${r.n} towns`}, about ${r.sum} gold at today’s prosperity.`});
    const sh=worldState.ship;if(sh&&sh.sunk&&sh.raise){const t=siteAnywhere(sh.raise.site);out.push({at:sh.raise.due,icon:'⛵',text:`The ${sh.name||'ship'} raised and lying at ${t?t.name:'the yard'}.`});}
    const T=worldState.towns||{};for(const id in T){const st=T[id];if(!st||!st.builds)continue;const t=siteAnywhere(id);st.builds.forEach(b=>{if(!b.done&&b.doneDay!=null)out.push({at:b.doneDay*1440,icon:'🧱',text:`The ${b.name} at ${t?t.name:'the town'} finished.`});});}
    const rn=worldState.rented;if(rn&&rn.until>now){out.push({at:rn.until,icon:'🛏',text:rn.bench?'The place you took on the bench is the keeper’s again.':'The room you let is the innkeeper’s again.'});}
    const cs=worldState.coachSeat;if(cs&&typeof cs.at==='number'){const m=((cs.tod%1440)+1440)%1440;out.push({at:cs.at,icon:'🐎',text:`Your seat on the ${Math.floor(m/60)}:${String(Math.round(m%60)).padStart(2,'0')} coach.`});}
    const GG=worldState.guild;if(GG)for(const g in GG){const t=GG[g]&&GG[g].active;if(t&&t.due&&t.doneAt==null&&!taskDone(t))out.push({at:t.due-1,icon:'📜',text:`${t.short} — for the ${GUILD_DEF[g].name}: ${Math.round((t.gold||0)*1.25)} gold if it is done by then; after it, the task is taken back.`});}
    const nf=typeof nextFeast==='function'?nextFeast(now):null;if(nf)out.push({at:nf.at,icon:nf.f.ico,text:`${nf.f.name} — ${nf.f.due}`,feast:nf.f.key}); /* S550 — the next feast (today's, on the day) */
    {const nv=nextFestival(now,isleAt(px,pz));if(nv)out.push({at:nv.at,icon:nv.f.ico,text:`${nv.f.name} — ${nv.f.due}`,festival:nv.f.key});} /* S2313 — the next festival of the island you stand on */
    {const nm=nextMarket(now,isleAt(px,pz));if(nm)out.push({at:nm.at,icon:'⚖',text:'Market day in the towns here, 7 to 15: a tenth off what you buy at a counter, a tenth more for what you sell.',market:true});} /* S2642 — the island's market day (#1971 B) */
    {const c=calDay(now),k=DUE_LEAN.indexOf(c.month);if(k>=0)out.push({at:(c.n-(c.dom-1)+CAL.monthLen*(DUE_LEAN.length-k))*1440,icon:'🌾',text:'Grain is dear in the Mark until Thaw.',lean:true});} /* S3077 — seasons B (#2448): the lean months, to the first of Thaw */
    qActive().forEach(q=>{if(q.due&&!q.done)out.push({at:q.due-1,icon:'📜',text:`${q.title} — for ${q.giver}: ${Math.round((q.reward||0)*1.25)} gold if it is done by then; after it, the work is taken back.`});});
    return out.filter(e=>isFinite(e.at)).sort((a,b)=>a.at-b.at);
  }
  // S698 — the state as a person says it: the word alone. stateLine is the map card's, with the number and the flags.
  function stateSaid(site){return stateLine(site).split(' (')[0];}
  function stateLine(site){const st=TS(site);const f=Object.keys(st.flags);const p=st.p;const word=st.flags.besieged!=null?'under siege':st.flags.occupied!=null?'occupied':p>=80?'thriving':p>=60?'prosperous':p>=40?'getting by':p>=20?'struggling':'failing';return `${word} (${p})${f.length?' · '+f.join(', '):''}`;}

  // ═══ THE GREAT GATES' TWO PATHS, AND THE WORLD'S CORRUPTION (card F12's number, Session 1340) ═══
  // Each of the six great gates, one a school, is untouched until the player chooses: torn open (Varek's path) or
  // sealed. Any choice can be undone by going back, until all six share one state; then the world's fate is fixed
  // and nothing changes it again (Michael, 13 Oct 2026; lore §9a). The corruption level is the number torn, 0 to 6
  // (visual-foundation.md §2), read by the grade, the sky, the clouds and the tree kit; corruptionTorn() names the
  // torn schools, for each one's colour low on the horizon toward its gate (Michael's B on #531). The world's, not the
  // character's: worldState.greatGates goes in the world row.
  const GREAT_SCHOOLS=['tine','uisce','cloch','scath','solas','gaoth'];
  function greatGates(){const g=worldState.greatGates;if(g&&g.gates)return g;return worldState.greatGates={gates:{},fate:null,fatedAt:null};}
  function greatGateState(school){const g=worldState.greatGates;return (g&&g.gates&&g.gates[school])||null;}
  // the named action: 'torn' or 'sealed'; false (and nothing changed) for an unknown school or state, or once fate is fixed
  function setGreatGate(school,state){if(GREAT_SCHOOLS.indexOf(school)<0||(state!=='torn'&&state!=='sealed'))return false;
    const g=greatGates();if(g.fate)return false;g.gates[school]=state;
    if(GREAT_SCHOOLS.every(s=>g.gates[s]===state)){g.fate=state;g.fatedAt=worldState.gameTimeAbsMinutes||0;}
    return true;}
  function greatFate(){const g=worldState.greatGates;return (g&&g.fate)||null;}
  function corruptionTorn(){const g=worldState.greatGates;if(!g||!g.gates)return [];return GREAT_SCHOOLS.filter(s=>g.gates[s]==='torn');}
  function corruptionLevel(){return corruptionTorn().length;}
  // S1349 — the six gifts (great-gates-build.md session 3, Session 1349; piece III): each is read where it applies while its gate is
  // torn, never written into the player's numbers. Tine: fire takes half (_warded). Uisce: breath does not fall (the dive). Cloch:
  // carry ×1.5 (maxCarry). Scáth: at night (20:00 to 05:00) a witness sees you only within 4 m (witnessOf). Solas: Skeletons,
  // Wraiths and Phantoms leave you be until you strike one, and then that room fights (solasWards). Gaoth: top speed ×1.5 at sea.
  // S1359 — the tolls (piece III): a torn school's toll holds while three or more great gates are torn anywhere, and ends for that
  // school the moment its gate is bound (gateGift goes false). The log's line fires once, the first time the count reaches three.
  const GATE_TOLL_AT=3;
  function gateToll(school){return gateGift(school)&&corruptionLevel()>=GATE_TOLL_AT;}
  function gateTollStart(){const ev=greatEv();if(ev.toll||corruptionLevel()<GATE_TOLL_AT)return false;ev.toll=worldState.gameTimeAbsMinutes||1;
    if(typeof addLog==='function')addLog('◎','Somewhere, something gave.');return true;}
  // Uisce's face and toll on the Gatelands' waters (the sheet's table): while torn a catch brings two fish; from three torn the
  // schools there cannot be caught at all. Read where you swim, by the cell's nation.
  function uisceWaters(){try{const [i,j]=cellOf(px,pz);return nationKeyOf(i,j)==='gatelands';}catch(e){return false;}}
  function gateGift(school){const g=worldState.greatGates;return !!(g&&g.gates&&g.gates[school]==='torn');}
  // S1369 — the rest of the island's faces and tolls that are weather and ground (the sheet's table, piece III §1, §2, §8). The nation
  // is the cell's under you (natHere), or a herb's own cell, kept on the herb since a herb never moves. Tine: no snow on Aurenne while
  // torn (its face); from three torn, half of Aurenne's herbs are gone, the half whose id hashes under .5 (S533: the id, never what has
  // loaded), and they stand again the moment Tine is bound. Uisce: from three torn, storms at sea in the Gatelands' waters weigh twice.
  // Gaoth: while torn, an Aurennais port prices as if a prosperity point better off (`priceMul`); from three torn, WX.windy on Aurenne,
  // a flag for the look's trees and nothing's speed. The weather's own roll stays WX's stream; these move only its weights.
  function natHere(){try{const [i,j]=cellOf(px,pz);return nationKeyOf(i,j);}catch(e){return null;}}
  function natOfHerb(h){if(h._nat===undefined){try{const [i,j]=cellOf(h.x,h.z);h._nat=nationKeyOf(i,j);}catch(e){h._nat=null;}}return h._nat;}
  function herbTolled(h,on){if(!(on!=null?on:gateToll('tine'))||!h||!h.id||natOfHerb(h)!=='aurenne')return false;
    if(h._tineH==null)h._tineH=seededRng('tine',h.id)();return h._tineH<.5;}
  function gateWeather(w){if(!w)return w;const nat=natHere();
    if(nat==='aurenne'&&gateGift('tine'))w.snow=0;
    if(nat==='gatelands'&&gateToll('uisce')&&worldH(px,pz)<SEA_Y)w.storm*=2;
    return w;}
  // S1370 — Cloch (piece III §5). Its face, while torn: the Mark's roads stay hard, so a cleared road lifts a town of the Mark by two
  // points a day where it lifts others by one (the prosperity drivers'). Its toll, from three torn: once a game-day on the Mark the
  // ground shifts, at an hour rolled from seededRng('cloch', day), a line and 0.4 s of shaking. You feel it if you are on the Mark in
  // the open at that hour or later the same day; ev.tremor keeps the day, so a reload neither repeats it nor skips it.
  function clochRoads(t){if(!gateGift('cloch')||!t)return false;try{return nationKeyOf(...cellOf(t.x,t.z))==='mark';}catch(e){return false;}}
  const TREMOR_S=.4;let _quakeEnd=0,_tremorT=0;
  function clochTremorAt(day){return day*1440+Math.floor(seededRng('cloch',day)()*1440);}
  // the named action: the day's tremor felt
  function clochTremor(day){const ev=greatEv();if(ev.tremor===day)return false;ev.tremor=day;_quakeEnd=performance.now()+TREMOR_S*1000;
    showMsg('The ground shifts under you, and is still.','#c8b89a');return true;}
  function tickTremor(){const now=performance.now();if(now<_quakeEnd&&typeof landShake!=='undefined')landShake=Math.max(landShake,.025+Math.random()*.035);
    if(now-_tremorT<500)return;_tremorT=now;
    if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())||!gateToll('cloch'))return;
    const abs=worldState.gameTimeAbsMinutes||0,day=Math.floor(abs/1440);if(greatEv().tremor===day||abs<clochTremorAt(day)||natHere()!=='mark')return;
    clochTremor(day);}
  // S1374 — Scáth's and Solas's tolls on the roads (piece III, the faces and the tolls): from three torn, one or two Phantoms on each
  // road between settlements of the Mark (Scáth), and Skeletons and Wraiths on Aurenne's (Solas), from dusk to dawn (20:00 to 05:00, the
  // clock's night of Scáth's gift). Each road's night is rolled from seededRng(school, roadId+':'+night): how many, which kinds, where on
  // the road. The night is the day it fell, so the hours after midnight keep the evening's roll. They rise when you come within
  // NIGHT_WATCH of their place and go at dawn, indoors, on a bind, or once you are NIGHT_LEAVE away; one killed stays dead that night.
  // Nothing is saved, as the spire's waves: a load lays the night again.
  const NIGHT_ROAD={scath:{nat:'mark',kinds:['Phantom']},solas:{nat:'aurenne',kinds:['Skeleton','Wraith']}};
  const NIGHT_WATCH=150,NIGHT_LEAVE=400;const NIGHT_FOES=new Map();let _nightT=0;
  function roadNight(abs){const m=abs%1440,d=Math.floor(abs/1440);return m>=1200?d:m<300?d-1:null;}
  function nightRoadRoll(school,roadId,night,pts){const r=seededRng(school,roadId+':'+night),n=r()<.5?1:2,p=roadAt(pts,.2+r()*.6),K=NIGHT_ROAD[school].kinds,kinds=[];
    for(let k=0;k<n;k++)kinds.push(K[Math.floor(r()*K.length)]);return {n,kinds,x:p.x,z:p.z,ang:p.ang};}
  function nightRoads(){const out=[],seen=new Set();for(const rd of ROADS){const d=rd.def;if(!d||d.via==='spur'||d.via==='quay'||!rd.pts||rd.pts.length<2)continue;
    const id=routeKey(d.a,d.b);if(seen.has(id))continue;const a=siteAnywhere(d.a),b=siteAnywhere(d.b);if(!a||!b||!(a.kind in BASE_P)||!(b.kind in BASE_P))continue;seen.add(id);out.push({rd,id});}return out;}
  function nightFoesRise(N){N.foes=[];for(let k=0;k<N.n;k++){if(N.dead[k])continue;const t=N.ang+Math.PI/2+(k?Math.PI:0),off=N.n>1?3:0,ex=N.x+Math.sin(t)*off,ez=N.z+Math.cos(t)*off;
    const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,N.kinds[k],null)),N.school+':'+N.id+':'+N.night+':'+k);e.homeX=N.x;e.homeZ=N.z;e._nightRoad=N.school;e._nightK=k;ZONES.world.enemies.push(e);N.foes.push(e);}}
  function nightFoesDrop(N){N.foes.forEach(e=>{if(e.dead)return;if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);});N.foes=[];}
  function tickNightRoads(){const now=performance.now();if(now-_nightT<500)return;_nightT=now;
    const night=roadNight(worldState.gameTimeAbsMinutes||0),open=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior());
    for(const [key,N] of NIGHT_FOES){N.foes.forEach(e=>{if(e.dead)N.dead[e._nightK]=1;});const live=N.night===night&&gateToll(N.school);
      if(!live||!open||Math.hypot(px-N.x,pz-N.z)>NIGHT_LEAVE)nightFoesDrop(N);if(!live)NIGHT_FOES.delete(key);}
    if(night==null||!open)return;
    for(const school in NIGHT_ROAD){if(!gateToll(school))continue;
      for(const {rd,id} of nightRoads()){const key=school+':'+id+':'+night;let N=NIGHT_FOES.get(key);if(N&&(N.off||N.foes.length))continue;
        if(!N){const R=nightRoadRoll(school,id,night,rd.pts);let nat=null;try{nat=nationKeyOf(...cellOf(R.x,R.z));}catch(e){}
          N={school,id,night,...R,foes:[],dead:{},off:nat!==NIGHT_ROAD[school].nat};NIGHT_FOES.set(key,N);if(N.off)continue;}
        if(Math.hypot(px-N.x,pz-N.z)<NIGHT_WATCH)nightFoesRise(N);}}}
  function gateWindy(){return gateToll('gaoth')&&natHere()==='aurenne';}
  function gatePortP(site,p){if(!site||site.kind!=='port'||!gateGift('gaoth'))return p;try{if(nationKeyOf(...cellOf(site.x,site.z))!=='aurenne')return p;}catch(e){return p;}return Math.min(100,p+1);}
  // S1350 — the world's talk of the great gates (great-gates-build.md session 4, its talk; piece I §5, approved 14 Oct): one line in
  // *Any news?* by the count torn, in the voice of the site's people; the *Normal* lines instead for seven days after a bind, and for a
  // season (90 days) once the six are bound. The lords' *The great gates?* follows the latest act anywhere, by the power of the nation.
  const GATE_TALK={
    1:{gatelander:"The sunsets this month. You'd stop a cart for them. The old ones say a sky like that is paying for something, but the old ones say that about cake.",
      markman:"Sky's been showing off. Nobody's complaining.",
      aurennais:"The almanac-makers are in some distress, Master. The evenings have been running a colour their tables do not include. Everyone else has simply been going out to look.",
      oldblood:"There is an old word for that colour in the evening. Nobody has needed it in a long time."},
    2:{gatelander:"The ash by the well put out a branch straight up overnight, like a hand at a fair. They say a tree knows the weather before the weatherman does. I'd give a lot to know what it knows.",
      markman:"Pines up the valley have gone crooked. All the same way. Wind didn't do it. No wind blows like that.",
      aurennais:"The orchard-keepers report that the cypresses are no longer entirely upright, Master. The house's surveyor has measured them twice and has declined, politely, to measure them a third time.",
      oldblood:"The trees are reaching. They do that when the ground is uneasy."},
    3:{gatelander:"The dyer's in a temper. She says her reds come out of the vat looking a week old. Mind you, she said the same of her husband, and he's lasted.",
      markman:"Colour's going out of things. Ale's still the colour of ale. That's what matters.",
      aurennais:"The glass-houses are quietly frantic, Master. The blue will not hold in the kiln this season; it comes out the colour of a promise made in a hurry.",
      oldblood:"The colours are thinning. The world is spending them on something."},
    4:{gatelander:"Talk is it started at the great gates. Someone's been down in the deep of them and come up again, and each time the sky's the worse for it. Well. There's no smoke without a fire, and there's been smoke.",
      markman:"They're saying it's the great gates. Somebody's going through them like a bull through a hedge. I'd shake their hand. Then I'd ask them what for.",
      aurennais:"The Compact has a clause for nearly everything, Master. It has none for a great gate opened. The Church says someone has gone down into them and unpicked something, and for once the Factors have not asked what it would cost to find out.",
      oldblood:"The great gates are open. You can feel the draught from any of them."},
    5:{gatelander:"They say it's the one traveller does it, gate after gate, and there's one great gate left whole. Well, a field's not lost till the last row's cut. Weaver keep whoever it is from cutting it.",
      markman:"One great gate left, they say. Whoever's at it, I hope they've a reason. Most don't.",
      aurennais:"There is one great gate left as it was, Master, and a good deal of praying in the Church that it stays so. The Prior has written to every port. I am told the letter describes no one in particular.",
      oldblood:"One knot is left tied. The one who carries the knife knows where."},
    normal:{gatelander:"Quiet month. The sky's minding its own business and the hens are laying. You'd hardly know there was news anywhere.",
      markman:"Nothing. Good. Nothing's good.",
      aurennais:"Nothing of note, Master, which is itself of note this year. The almanacs are correct again. The almanac-makers are insufferable.",
      oldblood:"The knot holds. That is all the news there should be."}};
  const GATE_LORDS={
    gatelands:{torn:"The Crown holds the great gates as royal property, and royal property is not opened like a press in the kitchen. I'm told one was. I'm told the sky took it badly. The Herald will want a name, and I find I haven't one to give him. See that I go on not having one.",
      sealed:"One of the great gates bound fast, they tell me, and the country the quieter for it. The Crown will enter it as its own work, of course. That's what a crown is for."},
    mark:{torn:"Somebody opened a great gate and walked out of it. By our law that's holding it. The League would stand them a drink. Then we'd want to know what's coming out behind them.",
      sealed:"Tied one of the great gates shut, did someone? Pity. There was good salvage in there. Still. Their gate if they held it."},
    aurenne:{torn:"The Church holds that the great gates are the Weaver's own loom, Master, and that to cut one is to unpick the cloth we are all standing on. The Prior is drafting a word for whoever did it. It will not be a courteous word.",
      sealed:"The Church reports a great gate sealed, Master, and is content to accept a share of the credit, which it has not earned. It does not distinguish its own sealing from this one. You and I need not correct it."}};
  // the *Normal* window: a bind in the last seven days, or the six bound in the last ninety
  function gateTalkNormal(){const g=worldState.greatGates;if(!g)return false;const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
    if(g.fate==='sealed'&&day-Math.floor((g.fatedAt||0)/1440)<90)return true;return !!(g.last&&g.last.kind==='sealed'&&day-g.last.day<7);}
  function gateTalk(site){if(greatFate()==='torn')return null;const P=peopleOfSite(site),L=gateTalkNormal()?'normal':corruptionLevel();const row=GATE_TALK[L];return row?(row[P]||row.gatelander):null;}
  function greatGateLordTopics(site){const g=worldState.greatGates;if(!g)return [];const [i,j]=cellOf(site.x,site.z),nat=nationKeyOf(i,j),row=GATE_LORDS[nat];if(!row)return [];
    const out=[];if(g.last)out.push({label:'The great gates?',response:row[g.last.kind]||row.torn});
    if(g.ev&&g.ev.knifeLifted&&TOOL_SAY.lords[nat])out.push({label:'The knife from the Ashfeld?',response:TOOL_SAY.lords[nat]}); /* S1398 — piece II §5 */
    return out;}
  const SOLAS_KINDS={Skeleton:1,Wraith:1,Phantom:1};
  // a foe of those kinds is at peace while Solas is torn and none of its room has been struck: a blow on one (its health below
  // full) wakes every one of those kinds in its zone of the gate (or within 20 m, outside a gate's zones)
  function solasWards(e){if(!e||e.dead||!SOLAS_KINDS[e.baseType||e.baseName||e.name]||e._solasStruck||!gateGift('solas'))return false;
    if(!(e.hp<e.maxHp))return true;
    const L=activeZoneId==='dungeon'?ENEMIES:(ZONES.world&&ZONES.world.enemies)||[],ex=e.x!=null?e.x:e.mesh.position.x,ez=e.z!=null?e.z:e.mesh.position.z;
    const zone=activeZoneId==='dungeon'&&typeof dZoneAt==='function'&&DZONE?dZoneAt(ex,ez,e.floor||1):-1;
    for(const o of L){if(!o||o.dead||!SOLAS_KINDS[o.baseType||o.baseName||o.name])continue;const ox=o.x!=null?o.x:o.mesh.position.x,oz=o.z!=null?o.z:o.mesh.position.z;
      if(o===e||(zone>=0?dZoneAt(ox,oz,o.floor||1)===zone:Math.hypot(ox-ex,oz-ez)<20))o._solasStruck=true;}
    return false;}

  // ═══ THE KNOT AT THE RING (great-gates-build.md session 1, Session 1346; piece I, approved 14 Oct 2026; Michael's A on #292) ═══
  // A great gate's script runs into one knot at the heart of its ring. The Loosing Knife cuts it (torn) and the Binding Needle binds
  // it (sealed): bag items keyed by `artifact` ('looseKnife', 'bindNeedle'), which the sheet's session 2 brings into the world. The
  // tier a cast reads follows the gate (effTier, 64-spells.js); nothing is written into the character. Until card F5 places the six,
  // a great gate is a generated gate flagged with its school, `portal.great`, or a stand-in flagged from the console (devGreatGate),
  // never saved. The knot is drawn at the ring chamber's dais in plain geometry until the look builder makes the ring.
  const KNOT_LINES={
    tear:{first:'The knot parts under the edge like a wet thread. What it held goes through you, and out, and on.',
      again:'The knot you bound parts as easily as if it had never been tied. Easier.',
      school:{tine:'Your hands are warm to the elbow, and the warmth stays.',uisce:'There is salt on your lips, a long way from any sea.',
        cloch:'For a breath you feel the whole weight of the hill above you, and that you could carry it.',
        scath:'Your shadow is a moment late in following you, and then it is not.',solas:'Every flame in the hall leans toward you.',
        gaoth:'The air in the hall goes out past you, as if it had somewhere to be.'}},
    bind:{first:'The ends come together under it and do not come apart again. The knot is whole, and the hall is very quiet.',
      again:'You draw the cut ends together. They remember each other.',
      school:{tine:'Your hands are cold. You had not known they were warm.',uisce:'Your mouth is dry, and stays dry a while.',
        cloch:'You are lighter on your feet, and less sure of the floor.',scath:'Your shadow is very exact.',
        solas:'The flames in the hall stand straight and pay you no attention.',
        gaoth:'You notice your own breathing, the way you do in a shut room.'}},
    gain:(S,gate)=>`${S} runs deeper in you while ${gate} is torn.`,
    cost:(S,gate)=>`${S} runs shallower in you while ${gate} is bound.`,
    lockSeal:'The knot is whole, and five others answer it, each to each. The world settles round you like a house at night.',
    locked:'The knot will not take the edge. It holds, and five others hold it.',
    ringFirst:'At the hall’s end stands a ring of stone, higher than the hall. The script on every wall runs toward it, and in the dark at its heart it is all drawn into one knot.',
    examine:{torn:'The two ends hang apart in the dark, and the dark goes back further than the hall did.',
      sealed:'The knot is whole, and tighter than it was. Nothing moves in it.',
      untied:'The knot is drawn tight past any fingers. It was not tied to be undone by hand.'}};
  const GREAT_STANDIN={};
  function greatSchoolOf(portal){if(!portal||portal.seed==null)return null;const s=portal.great||GREAT_STANDIN[portal.seed];return GREAT_SCHOOLS.indexOf(s)>=0?s:null;}
  // the console's stand-in: flag a gate's seed (the one you are in, by default) as the great gate of a school, for this page only
  function devGreatGate(school,seed){if(GREAT_SCHOOLS.indexOf(school)<0)return false;const sd=seed!=null?seed:(currentPortal&&currentPortal.seed);if(sd==null)return false;GREAT_STANDIN[sd]=school;return true;}
  function knotTools(){const has=k=>BAG.some(it=>it&&it.artifact===k);return {knife:has('looseKnife'),needle:has('bindNeedle')};}
  function greatGateName(school,name){if(!name)return;const g=greatGates(),N=g.names||(g.names={});N[school]=String(name);}
  function greatGateLast(kind){const g=greatGates();g.last={day:Math.floor((worldState.gameTimeAbsMinutes||0)/1440),kind};}
  function _knotMastery(school){return SPELLS.filter(sp=>sp.school===school&&effTier(sp.id)===3).map(sp=>sp.id);}
  // the named actions over setGreatGate: false-ish ({ok:false}) when the knot is already so or fate is fixed. A cut that lifts a spell
  // to Mastery counts as a Mastery touch for Varek, once per spell per cut (the sheet: the tearing path draws him sooner).
  // S1397 — name: the gate's, kept for the journal's page (greatJournal), since a great gate's name is known only at its knot
  function cutKnot(school,name){const prev=greatGateState(school);if(prev==='torn'||greatFate())return {ok:false};const before=_knotMastery(school);
    if(!setGreatGate(school,'torn'))return {ok:false};greatGateName(school,name);greatGateLast('torn');gateTollStart(); /* S1359 — the third tear's log line */heraldOnCut(); /* S1366 — the runner's first trigger */
    const lifted=_knotMastery(school).filter(id=>before.indexOf(id)<0);for(const id of lifted)onMasteryTouch(id);
    return {ok:true,again:prev==='sealed',lifted,fate:greatFate()};}
  function bindKnot(school,name){const prev=greatGateState(school);if(prev==='sealed'||greatFate())return {ok:false};
    if(!setGreatGate(school,'sealed'))return {ok:false};greatGateName(school,name);greatGateLast('sealed');
    if(greatFate()==='sealed')for(const it of BAG)if(it&&it.artifact==='looseKnife')it.desc=greatToolItem('looseKnife').desc; /* S1353 — the knife's card at six bound */
    return {ok:true,again:prev==='torn',fate:greatFate()};}
  // laid by buildDungeon after the scaling pass, in metres: the knot over the middle of the ring chamber's dais
  let KNOT_LIE=null;
  function knotLay(portal,gen){KNOT_LIE=null;MOUTH_LIE=null;const school=greatSchoolOf(portal);if(!school||!gen||!gen.gate||gen.ring==null)return null;
    const sp=gen.spaces[gen.ring];if(!sp||!sp.dais)return null;const fl=sp.floor||1,x=dAt((sp.dais.x0+sp.dais.x1)/2),z=dAt((sp.dais.z0+sp.dais.z1)/2),y=(fl===2?FLOOR2_Y:0)+.4;
    const g=new THREE.Group();g.position.set(x,y,z);g.userData.knot=school;dScene.add(g);
    // S1400 — the ring stands behind the dais from the way in (the threshold into the ring chamber), the knot before it (#680 A)
    {const t=(gen.thresholds||[]).find(t=>(t.a===gen.ring||t.b===gen.ring)&&(t.floor||1)===fl);if(t){const dx=dAt(t.c)-x,dz=dAt(t.r)-z;g.rotation.y=Math.abs(dx)>Math.abs(dz)?(dx>0?Math.PI/2:-Math.PI/2):(dz>0?0:Math.PI);}}
    const name=portal.canonicalName||(typeof dungeonName==='function'?dungeonName(portal.seed,portal.theme):'the great gate');
    KNOT_LIE={x,z,floor:fl,school,name,mesh:g,knot:null};knotDress();try{mouthLay(portal,sp);}catch(e){console.warn('mouthLay',e);} /* S3019 — the Mouth's carving at the dais's foot */return KNOT_LIE;}
  // the knot as it stands now: the look builder's ring and knot (greatKnotProp, 56-dungeon-build.js) on the new look, the plain torus
  // knot on the old look or if the prop fails; called by knotLay and again when the knot is cut or bound
  function knotDress(){const L=KNOT_LIE;if(!L||!L.mesh)return;const g=L.mesh,st=greatGateState(L.school),state=st==='torn'?'torn':st==='sealed'?'sealed':'untied';
    while(g.children.length){const c=g.children.pop();c.traverse(o=>{if(o.geometry)o.geometry.dispose();});}L.knot=null;
    if(typeof OG_LOOK!=='undefined'&&OG_LOOK==='new'&&typeof greatKnotProp==='function')try{const th=g.rotation.y,c=Math.cos(th),s=Math.sin(th),f=D_CEIL[L.floor];
      const P=greatKnotProp({school:L.school,state,ceil:(lx,lz)=>f?f((L.x+lx*c+lz*s)/DCELL,(L.z-lx*s+lz*c)/DCELL)-.4:99});g.add(P.group);L.knot=P.knot;L.prop=P;return;}catch(e){console.warn('greatKnotProp',e);}
    const col=parseInt(SCHOOL_DEF[L.school].col.slice(1),16);
    const knot=new THREE.Mesh(new THREE.TorusKnotGeometry(.9,.11,128,10,2,3),new THREE.MeshLambertMaterial({color:0x14110e,emissive:col,emissiveIntensity:.35}));
    knot.position.y=2.4;knot.visible=state!=='torn';g.add(knot);L.knot=knot;L.prop=null;}
  function knotNear(){const L=KNOT_LIE;return !!(L&&activeZoneId==='dungeon'&&currentFloor===L.floor&&Math.hypot(px-L.x,pz-L.z)<2.6);}
  // the first sight of the ring, once a gate (called from the dungeon's frame); worldState.greatGates.ev.ring records it (the way back's)
  function knotTick(){const L=KNOT_LIE;if(!L||activeZoneId!=='dungeon'||currentFloor!==L.floor)return false;if(L.knot)L.knot.rotation.y+=.002;
    if(Math.hypot(px-L.x,pz-L.z)>24)return false;const g=greatGates(),ev=g.ev||(g.ev={}),ring=ev.ring||(ev.ring={});if(ring[L.school])return false;
    ring[L.school]=true;if(!ev.ringFirst)ev.ringFirst=worldState.gameTimeAbsMinutes||1;
    {const t=knotTools();if(!t.knife&&!t.needle&&!ev.knifeLifted&&!ev.noteDue){ev.noteDue=worldState.gameTimeAbsMinutes||1;ev.ringGate=L.name;}} /* S1353 — Varek's note, on the next waking */
   showMsg(KNOT_LINES.ringFirst,'#c8d0e0');if(typeof addLog==='function')addLog('◎',`Reached the ring of ${L.name}.`);return true;}
  // the prompt by state and what you carry (piece I §1's table)
  function knotPrompt(){const L=KNOT_LIE;if(!L)return '';const st=greatGateState(L.school),t=knotTools(),n=L.name;
    if(!st){if(t.knife&&t.needle)return `The knot of ${n} — Press 'E'`;if(t.knife)return `The knot of ${n} — Press 'E' to cut it`;if(t.needle)return `The knot of ${n} — Press 'E' to bind it`;return `The knot of ${n}`;}
    if(st==='torn')return t.needle&&!greatFate()?`The cut knot of ${n} — Press 'E' to bind it`:`The cut knot of ${n}`;
    return t.knife&&!greatFate()?`The bound knot of ${n} — Press 'E' to cut it`:`The bound knot of ${n}`;}
  function _knotSay(r,kind){knotDress();const L=KNOT_LIE,S=SCHOOL_DEF[L.school].name,K=KNOT_LINES[kind];
    const first=kind==='bind'&&r.fate==='sealed'?KNOT_LINES.lockSeal:r.again?K.again:K.first;
    showMsg(first+' '+K.school[L.school],'#c8d0e0');const second=kind==='tear'?KNOT_LINES.gain(S,L.name):KNOT_LINES.cost(S,L.name);
    setTimeout(()=>{try{showMsg(second,kind==='tear'?'#d8b04a':'#9a9a92');}catch(e){}},1600);
    if(typeof addLog==='function'){addLog('◎',kind==='tear'?`Cut the knot of ${L.name}${r.again?' again':''}.`:`Bound the knot of ${L.name}${r.again?' again':''}.`);
      if(kind==='bind'&&r.fate==='sealed')addLog('◎','The six great gates are bound.');}
    if(typeof updateHUD==='function')updateHUD();}
  function knotCut(){const L=KNOT_LIE;if(!L)return null;if(knotLastCut(L.school))return knotCutAsk();const r=cutKnot(L.school,L.name);if(r.ok)_knotSay(r,'tear');return r;}
  // ── the sixth cut (S1367; the build sheet's session 5, Michael's B on #413: every save ends) ── a cut that would tear all six asks
  // once, with #413's line and the menu's grey line under it; cut, the lines come on the clock (0, 2.5 s), and at 5 s the world is
  // unmade (unmakeWorld, 70-saves.js) and the page goes back to the title. Varek's last stand comes first on either path (§9a),
  // through varekStandDue, which is false until piece IV is approved.
  const KNOT_LAST={ask:'This is the last of them. Cut it, and there is no coming back to this world.',warn:'Every saved game in this browser will be deleted.'};
  let KNOT_UNMAKE_THEN=()=>{try{location.reload();}catch(e){}};
  function varekStandDue(school){return false;}
  function knotLastCut(school){if(greatFate()||greatGateState(school)==='torn')return false;return GREAT_SCHOOLS.every(s=>s===school||greatGateState(s)==='torn');}
  function knotCutAsk(){const L=KNOT_LIE;if(!L)return null;
    openDialog({name:`The knot of ${L.name}`,role:SCHOOL_DEF[L.school].name,ico:'◎',noIntro:true,greeting:[KNOT_LAST.ask+'\n\n'+KNOT_LAST.warn],topics:[
      {label:'Cut the knot.',quest:true,fn:()=>{setTimeout(()=>{try{closeDialog();}catch(e){}knotUnmake();},60);return '';}},
      {label:'Leave it.',bye:true}]});
    {const el=document.getElementById('dlg-text');if(el)el.innerHTML=`${KNOT_LAST.ask}<br><br><span style="color:#8a8478;font-size:.9em">${KNOT_LAST.warn}</span>`;}
    return {ok:false,ask:true};}
  function knotUnmake(){const L=KNOT_LIE;if(!L||!knotLastCut(L.school))return null;if(varekStandDue(L.school))return {ok:false,stand:true};
    if(typeof SS!=='undefined')SS.unmaking=true;const r=cutKnot(L.school,L.name);if(!r.ok){if(typeof SS!=='undefined')SS.unmaking=false;return r;}knotDress();
    const S=SCHOOL_DEF[L.school].name,t0=performance.now();showMsg(KNOT_LINES.tear.first+' '+KNOT_LINES.tear.school[L.school],'#c8d0e0');
    const at=(ms,f)=>setTimeout(()=>{try{f();}catch(e){console.warn('unmake',e);}},Math.max(0,ms-(performance.now()-t0)));
    at(2500,()=>showMsg(KNOT_LINES.gain(S,L.name),'#d8b04a'));
    at(5000,()=>unmakeWorld().then(()=>KNOT_UNMAKE_THEN()));
    return r;}
  function knotBind(){const L=KNOT_LIE;if(!L)return null;const r=bindKnot(L.school,L.name);if(r.ok)_knotSay(r,'bind');return r;}
  // E at the knot
  function knotUse(){const L=KNOT_LIE;if(!L)return null;const st=greatGateState(L.school),t=knotTools(),f=greatFate();
    if(f==='sealed'&&t.knife){showMsg(KNOT_LINES.locked,'#c8d0e0');return 'locked';}
    if(!st){if(t.knife&&t.needle){openDialog({name:`The knot of ${L.name}`,role:SCHOOL_DEF[L.school].name,ico:'◎',noIntro:true,greeting:[''],topics:[
        {label:'Cut the knot.',quest:true,fn:()=>{setTimeout(()=>{try{closeDialog();}catch(e){}knotCut();},60);return '';}},
        {label:'Bind the knot.',quest:true,fn:()=>{setTimeout(()=>{try{closeDialog();}catch(e){}knotBind();},60);return '';}},
        {label:'Leave it.',bye:true}]});return 'choice';}
      if(t.knife){const r=knotCut();return r&&r.ask?'ask':r?'cut':null;}if(t.needle)return knotBind()?'bind':null;showMsg(KNOT_LINES.examine.untied,'#c8d0e0');return 'untied';}
    if(st==='torn'&&t.needle&&!f)return knotBind()?'bind':null;
    if(st==='sealed'&&t.knife&&!f){const r=knotCut();return r&&r.ask?'ask':r?'cut':null;}
    showMsg(KNOT_LINES.examine[st],'#c8d0e0');return 'examine';}

  // ── the way back (Session 1354; piece I §4, the Gate-Blade's precedent, Michael's 3A on #263): once a great gate's ring has
  // been reached (ev.ring[school]), its door offers both, *go down to the ring* and *go in*; the first lands you on the dais
  // beside the knot, each time with the draft's line. The realm is still there to walk the long way.
  const RING_BACK='The way to the ring is open. The hall does not ask the long way of you twice.';
  function greatRingBack(portal){const s=greatSchoolOf(portal);if(!s)return false;const g=worldState.greatGates,r=g&&g.ev&&g.ev.ring;return !!(r&&r[s]);}
  function greatDoorPrompt(portal){if(!greatRingBack(portal))return null;return `${portal.canonicalName||portal.name||'The great gate'} — Press 'E' to go down to the ring`;}
  function greatDoorChoice(portal){const n=portal.canonicalName||portal.name||'The great gate';const go=ring=>{setTimeout(()=>{try{closeDialog();}catch(e){}portal._toRing=ring;goToDungeon(portal);},60);return '';};
    openDialog({name:n,role:SCHOOL_DEF[greatSchoolOf(portal)].name,ico:'◎',noIntro:true,greeting:[''],topics:[
      {label:'Go down to the ring.',quest:true,fn:()=>go(true)},{label:'Go in.',quest:true,fn:()=>go(false)},{label:'Leave it.',bye:true}]});return true;}
  // called by goToDungeon once you stand at the way in: to the dais, 2.2 m short of the knot, facing it
  function knotLandAtRing(){const L=KNOT_LIE;if(!L)return false;currentFloor=L.floor;px=L.x;pz=L.z+2.2;yaw=0;pitch=0;velY=0;
    jumpY=(L.floor===2?FLOOR2_Y:0)+.45;onGround=false;showMsg(RING_BACK,'#c8d0e0');return true;}

  // ═══ THE MOUTH (words-and-the-mouth-build.md session 4, its rules; Michael's 2 A on #695 and A on #735; Session 3019) ═══
  // The Gatelands' great gate, Uisce's, under Inis Rua. Its door lets in a character who holds any word at Comprehension or above
  // (the raw tier, knownWords, never effTier: a torn gate's loan is not what you know); before that the canon's examine line and nothing
  // more. Its ring holds the carving at the dais's foot: once per character it raises one word you hold at Comprehension, your choice,
  // to Mastery, if you have its Intelligence; kept as worldState.register.mouth (the character's row). A Mastery here is a stone's, so
  // it fires onMasteryTouch and costs an Old Blood a Cold; later touches warm the hand and give 15 mana, as a spent sigil does.
  // The portal is authored (portal.mouth, with great:'uisce'), laid by the look builder's Inis Rua; until it stands, devMouth(seed)
  // flags a gate's seed for this page only, as devGreatGate does.
  const MOUTH_STANDIN={},MOUTH_TOUCH=1.6,MOUTH_MANA=15;
  let MOUTH_LIE=null;
  function mouthOf(portal){return !!(portal&&(portal.mouth===true||(portal.seed!=null&&MOUTH_STANDIN[portal.seed])));}
  function devMouth(seed){const sd=seed!=null?seed:(currentPortal&&currentPortal.seed);if(sd==null)return false;MOUTH_STANDIN[sd]=true;GREAT_STANDIN[sd]='uisce';return true;}
  function mouthReady(){for(const id in knownWords)if((knownWords[id]||0)>=2)return true;return false;}
  // the door (interact's portal branch): true when it turned you away
  function mouthDoorShut(portal){if(!mouthOf(portal)||mouthReady())return false;showMsg('You are not ready to go in.','#a8b4c8');return true;}
  // the words the carving may raise: held at Comprehension (raw), with the Intelligence for their Mastery
  function mouthWords(){const out=[];for(const id in knownWords){if(knownWords[id]!==2)continue;const w=spellOrWord(id);if(w&&w.intReqs&&ATTRS.intelligence>=w.intReqs[2])out.push(id);}return out;}
  function mouthNeed(){let n=Infinity;for(const id in knownWords){if(knownWords[id]!==2)continue;const w=spellOrWord(id);if(w&&w.intReqs)n=Math.min(n,w.intReqs[2]);}return n===Infinity?null:n;}
  // laid by knotLay in a gate that is the Mouth: a stand-in stone (the look builder's to dress) 0.9 m past the dais's edge, toward the way in
  function mouthLay(portal,sp){MOUTH_LIE=null;const K=KNOT_LIE;if(!K||!mouthOf(portal)||!sp||!sp.dais)return null;
    const r=K.mesh.rotation.y,fx=Math.sin(r),fz=Math.cos(r),half=Math.abs(fx)>.5?dAt(sp.dais.x1-sp.dais.x0)/2:dAt(sp.dais.z1-sp.dais.z0)/2,off=half+.9;
    const x=K.x+fx*off,z=K.z+fz*off,y=(K.floor===2?FLOOR2_Y:0);
    const m=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.0,.28),new THREE.MeshLambertMaterial({color:0x5a6068,emissive:parseInt(SCHOOL_DEF.uisce.col.slice(1),16),emissiveIntensity:.18}));
    m.position.set(x,y+.5,z);m.rotation.y=r;m.userData.mouthCarving=true;dScene.add(m);
    MOUTH_LIE={x,z,floor:K.floor,mesh:m,seed:portal.seed};return MOUTH_LIE;}
  function mouthNear(){const L=MOUTH_LIE;return !!(L&&activeZoneId==='dungeon'&&currentFloor===L.floor&&Math.hypot(px-L.x,pz-L.z)<MOUTH_TOUCH);}
  function mouthPrompt(){const R=registerOf();return R.mouth?'The carving at the ring’s foot':'The carving at the ring’s foot — Press \'E\' to lay your hand on it';}
  // the named action: the carving's one Mastery. 'spent' once used; 'word' not held at Comprehension; 'int' short of its Intelligence
  function mouthMaster(id){const R=registerOf();if(R.mouth)return 'spent';const w=spellOrWord(id);if(!w||knownWords[id]!==2)return 'word';
    if(ATTRS.intelligence<w.intReqs[2])return 'int';
    learnSpell(id,3);R.mouth=id;
    if(typeof WORLD!=='undefined'&&WORLD.playerPeople&&WORLD.playerPeople()==='oldblood'){worldState.cold=(worldState.cold||0)+1;showMsg('Something at the edge of your attention turns to look. You are colder.','#a0a8c0');}
    onMasteryTouch(id);return 'mastered';}
  // E at the carving
  function mouthTouch(){const L=MOUTH_LIE;if(!L)return null;const R=registerOf();
    if(R.mouth){mana=Math.min(effMaxMana(),mana+MOUTH_MANA);updateHUD();showMsg('The sigil has nothing more for you. It warms your hand.','#8a8ac8');return 'warm';}
    const ids=mouthWords();
    if(!ids.length){const n=mouthNeed();showMsg(n!=null?`The stone is warm under your hand and gives nothing. (Intelligence ${n})`:'The stone is warm under your hand and gives nothing.','#c8a84a');return 'none';}
    const pick=id=>{setTimeout(()=>{try{closeDialog();}catch(e){}mouthMaster(id);},60);return '';};
    openDialog({name:'The carving',role:'The Mouth',ico:'◎',noIntro:true,greeting:['The carving names nothing. Under your hand it waits for a word.'],
      topics:ids.map(id=>{const w=spellOrWord(id);return {label:`${w.nameIr}, ${w.nameEn}.`,quest:true,fn:()=>pick(id)};}).concat([{label:'Take your hand away.',bye:true}])});
    return 'choose';}

  // ═══ THE LOOSING KNIFE (great-gates-build.md session 2, its first half, Session 1353; piece II, approved 16 Oct 2026) ═══
  // The first time a great ring is reached carrying neither tool, Varek's note is folded into your pack on your next waking
  // (restAtBed). Read, it stars the Ashfeld on the map, and under the flagstone in the middle of its stone ring lies the knife.
  // The tools are the character's: bag items, `unique` (never sold or destroyed), never stashed, kept on death. Which events
  // have fired is the world's: worldState.greatGates.ev {ringFirst, ringGate, noteDue, noteGiven, noteRead, knifeLifted}.
  // The flagstone is the look builder's prop (flagstoneProp, Session 1360). It is not solid.
  const GREAT_TOOLS={
    looseKnife:{name:'The Loosing Knife',sub:'an Scian',ico:'🗡',desc:'A knife of grey stone, no longer than a hand and as thin as a leaf. The script on its blade runs one way only, toward the edge. It will not cut bread.'},
    bindNeedle:{name:'The Binding Needle',sub:'an tSnáthaid',ico:'🪡',desc:'A needle of pale bone as long as a forearm, its eye wide enough to put a finger through. The script on it runs round and round and comes back to where it began.'}};
  const KNIFE_LOCKED='It has not cut anything since the sixth knot was tied, and it will not.';
  function greatToolItem(id){const T=GREAT_TOOLS[id];if(!T)return null;const locked=id==='looseKnife'&&greatFate()==='sealed';
    return {type:'misc',name:T.name,ico:T.ico,sub:T.sub,desc:`${T.sub} · ${T.desc}${locked?' '+KNIFE_LOCKED:''}`,weight:.3,sellMult:0,buyPrice:0,unique:true,quest:true,artifact:id,qty:1};}
  function greatEv(){const g=greatGates();return g.ev||(g.ev={});}
  const KNIFE_SAY={note:'A paper you did not put there is folded in your pack.',
    lift:'Under the flagstone, wrapped in an oilcloth gone stiff with age, is a knife of grey stone. The grass round the stone is worn to earth in the shape of two feet.',
    oldblood:'It is warm in your hand, the way a stone is warm with a sigil under it, though there is none.',
    sigil:'The knife does nothing here. It was made for six knots and no others.'};
  BOOKS.push({id:'varek_note',name:'A note in a cramped hand',ico:'📜',attr:null,
    get pages(){const gate=greatEv().ringGate||'the ring';return [`You reached the ring of ${gate} and came away with your hands empty. I know the feeling. I have had it for two hundred years.\n\nAt the Ashfeld, where the path in the grass ends, there is a flagstone. What you need is under it. I have stood on that stone every time I went there, because it was the one place I could be sure nobody would dig.\n\nI cannot carry it where you go. What it cuts stands between me and every ring, and it knows me. A woman called Orla Fenn got as far as the second hall of ${gate} in my time. She is on my list. You went further, and it let you. Why do you think that is?`];},
    onRead(){const ev=greatEv();if(!ev.noteRead)ev.noteRead=worldState.gameTimeAbsMinutes||1;}});
  // on waking (restAtBed): the note, once, while it is due and the knife still lies where it is
  function greatNoteOnWake(){const ev=greatEv();if(!ev.noteDue||ev.noteGiven||ev.knifeLifted)return false;ev.noteGiven=worldState.gameTimeAbsMinutes||1;
    bagAdd(Object.assign(makeBookItem(BOOKS.find(b=>b.id==='varek_note')),{weight:.05,sellMult:0}));
    /* S1358 — the line follows the waking's own by 1.8 s, and only where you woke: gone through a door by then, it would overwrite
       the new place's line (the way down to a ring's, corruption on CI); the log keeps it either way */
    const at=activeZoneId+'|'+(typeof isInterior==='function'&&isInterior());
    if(typeof addLog==='function')addLog('📜',KNIFE_SAY.note);setTimeout(()=>{try{if(activeZoneId+'|'+(typeof isInterior==='function'&&isInterior())===at)showMsg(KNIFE_SAY.note,'#c8c0a8');}catch(e){}},1800);return true;}
  // S2174 — The Last Entry (approved by Michael, 14 Oct; docs/quest_drafts.md): after the unbound ending, Varek's list lies in the crypt
  // of the new game, one cell before the open sarcophagus on the side you wake facing. No quest, no journal, no log line, no message of
  // its own: the pickup's prompt and its took line, and the reader. worldState.varekList = {n: deaths carried, state: 'laid' | 'taken'},
  // set by the creator from og_carry (ending('unbound') writes deaths and list:true). The crypt is built once a game, so the paper is one.
  const VLIST_PAGES=[
    "First year after the stone, at the hay.\nDonncha Mac Giolla Phádraig, of Baile na hAbhann, a herd, forty years or about it. I turned three wolves from the children at the ford. They went up the hill to his shieling. I did not ask where they would go.\n\nThird year after the stone, the long frost.\nSorcha and Eithne Ní Laoire, of Cill Rónáin, sisters, both grown. I ended the drought at Gort Mór. The water did not stop at Gort Mór.\n\nSeventh year, at the turn of the year.\nFiach Ó Cuinn, of Gort Mór, a boy of twelve. He followed me into the gate under the hill because he had seen me come out of it. I went back for him. Not quickly enough.",
    "Twenty-sixth year, in the hungry months.\nAt Ráth Dubh. Lord Thibaut de Sauveterre took the seed corn for his due. I put him out of his keep and the corn back in the barns.\nHis brother came at the harvest with forty men. These are his dead, and they are mine:\nMairéad Ní Bhriain. Colm, her son. Tomás the miller. Peig Ní Shé, and Seosamh her husband, whose name I did not know that day and have known every day since. Cormac Ó Ceallaigh. Úna, a child of six. Brigid, her grandmother.\n\nThis is the last of these.",
    "Thirty-first year. Ráth Bán. The same, and the same.\nNuala Ní Dhubhda. Lughaidh. Oisín the thatcher and his two boys. Gormlaith. Ciarán Ó Floinn. Treasa. Eoghan, who had the bees. Máire Bhán. Seán Rua. Neasa. Lorcán Beag. Siobhán. Fionnuala. Pádraig the carter. Clíodhna. Ruairí. Saoirse. Íde.\nThe last.\n\nForty-fourth year. Achadh Fada. Eleven.\nThe last.\n\nSixty-second year. Cnoc na Gaoithe. Thirty.\nThe last.",
    "90. Wulfstow, on the Mark. Hild Osricsdaughter. Leofwine. Cuthred the reeve. Godgifu. The road I closed.\n103. Sainte-Aude, in Aurenne. Prior Anselme. Brother Gautier. Isabeau Marchal, who swept the nave. The roof.\n117. Glennagh. Nine. The gate.\n131. Gort na Claise. Twenty-two. Fever out of the gate.\n140. Stanholt. Beorn. Eadgyth. Wulfric. Osgar. Seven more. Wolves.\n152. Port-Lévrier. Margot Daviel. Raoul. The ship.",
    "Nóra. Diarmuid. {blot}. Ealhswith. Bertrand. Caoimhe. {blot}. {blot}. Ferchar. Muirgheal. Godric. Ysolde. {blot}. Tadhgán. Cyneburh. {blot}. Aoife. Renaud. {blot}. Éibhear. Oslac. {blot}. {blot}. Gráinne. Hereward. Clémence. {blot}. Dubhaltach. {blot}. {blot}. Wynflæd. Sabine. {blot}.",
    "{blot} {blot} Beorhtric {blot} {blot} {blot} Áed {blot} {blot} — Caer {blot} — {blot} {blot} Manon {blot} {blot} {blot} {blot} Odo {blot} {blot} {blot} Cass {blot} {blot} {blot} {blot} {blot} {blot} {blot}",
    "Ashenmoor.\nBram, the smith. Wat Atherton. Hilde Atherton. Ned Atherton. Rob Glenn. Annis Glenn. Kit Glenn. Joan Glenn. Mag, Humphrey’s widow. On the south road, two travellers: Ciara Ní Mhurchú, and Lucien Adret, of Aurenne. {blot}. {blot}. {blot}.",
    "{back}"];
  const VLIST_HANDS=[0,0,.25,.45,.65,.85,1,0]; /* how worn each fold's hand is (renderBookPage draws it, S2176) */
  const VLIST_ONES=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  const VLIST_TENS=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  function vlistWord(n){n=Math.max(0,n|0);if(n<20)return VLIST_ONES[n];if(n<100){const t=VLIST_TENS[Math.floor(n/10)],o=n%10;return o?t+'-'+VLIST_ONES[o]:t;}return String(n);}
  function vlistBack(n){n=Math.max(0,n|0);if(n===0)return 'Has not died. I would have known.';if(n===1)return 'Died once. Stood up once. Where do you go?';
    const w=vlistWord(n);return `Died ${w} times. Stood up ${w} times. Where do you go?`;}
  BOOKS.push({id:'worn_paper',name:'Worn Paper',ico:'📜',attr:null,quiet:true,bare:true,hands:VLIST_HANDS,
    get pages(){const L=worldState.varekList,n=L?L.n|0:0;return VLIST_PAGES.map(p=>p==='{back}'?'\n\n\n'+vlistBack(n):p);}}); /* S2176 — the reader draws {blot} (renderBookPage) */
  let VLIST_LIE=null;
  // the cell before the sarcophagus along the waking yaw (the camera looks along -sin, -cos), else the nearest open neighbour. The
  // waking spot is in metres by now (dunScaleWhole scales it with the rest); the map is read in cells
  function varekListSpot(sp){if(!sp||!dMap)return null;const open=(c,r)=>dMap[r]&&dMap[r][c]===1,c0=dCellOf(sp.x),r0=dCellOf(sp.z);
    const f=[Math.round(c0-Math.sin(sp.yaw)),Math.round(r0-Math.cos(sp.yaw))];const tries=[f,[c0-1,r0],[c0,r0+1],[c0+1,r0],[c0,r0-1]];
    const k=tries.find(([c,r])=>open(c,r)&&!(c===c0&&r===r0));return k?{c:k[0],r:k[1]}:null;}
  function varekListLay(portal){VLIST_LIE=null;try{const L=worldState.varekList;if(!portal||!portal.tutorial||!L||L.state!=='laid')return null;
    const c=varekListSpot(portal._tutorialSpawn);if(!c)return null;const x=dAt(c.c),z=dAt(c.r);
    const g=new THREE.Group();g.name='wornPaper';
    const paper=new THREE.Mesh(new THREE.BoxGeometry(.13,.006,.18),new THREE.MeshLambertMaterial({color:0xcfc2a0}));paper.position.y=.004;g.add(paper);
    const fold=new THREE.Mesh(new THREE.BoxGeometry(.13,.004,.09),new THREE.MeshLambertMaterial({color:0xbfb18e}));fold.position.set(0,.01,-.045);fold.rotation.x=.05;g.add(fold);
    const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.035,0),new THREE.MeshLambertMaterial({color:0x5a554c}));stone.scale.set(1,.6,.9);stone.position.set(.02,.03,.02);g.add(stone);
    g.position.set(x,0,z);g.rotation.y=.4;dScene.add(g);VLIST_LIE={x,z,floor:1,mesh:g};return VLIST_LIE;}catch(e){console.warn('varekListLay',e);return null;}}
  function varekListNear(){const L=VLIST_LIE;return !!(L&&L.mesh&&activeZoneId==='dungeon'&&currentFloor===L.floor&&Math.hypot(px-L.x,pz-L.z)<TOUCH);}
  // the named action: taken once, into the bag; the pickup's own line and nothing else
  function varekListTake(){const L=VLIST_LIE,S=worldState.varekList;if(!L||!S||S.state!=='laid')return false;
    const it=Object.assign(makeBookItem(BOOKS.find(b=>b.id==='worn_paper')),{weight:.1,sellMult:0});if(!canCarry(it)){showMsg('Too heavy to carry!','#cc8844');return false;}
    S.state='taken';bagAdd(it);if(L.mesh&&L.mesh.parent)L.mesh.parent.remove(L.mesh);VLIST_LIE=null;showMsg('Took the worn paper.','#c8c0a8');if(typeof renderInv==='function')renderInv();return true;}
  // the flagstone: in the middle of the Ashfeld's ring of six stones, where the road's path in ends
  const FLAG_REACH=1.6;let FLAG_STONE=null,_flagT=0;
  function flagstoneSpot(){const f=siteAnywhere('ashfeld');return f?{x:f.x,z:f.z}:null;}
  function flagstoneBuild(sp){if(typeof flagstoneProp==='function'){const P=flagstoneProp(sp.x,sp.z);sc.add(P.group);return {x:sp.x,z:sp.z,mesh:P.group,slab:P.slab,hollow:P.hollow};} /* S1360 — the look builder's prop (82-world-structures.js) */
    const g=new THREE.Group(),y=worldH(sp.x,sp.z);
    const earth=new THREE.Mesh(new THREE.CircleGeometry(.95,20),new THREE.MeshLambertMaterial({color:0x4a3a28}));earth.rotation.x=-Math.PI/2;earth.position.y=.02;earth.scale.set(1,.8,1);g.add(earth);
    const slab=new THREE.Mesh(new THREE.BoxGeometry(1.0,.09,.72),new THREE.MeshLambertMaterial({color:0x77746c}));slab.position.y=.05;g.add(slab);
    g.position.set(sp.x,y,sp.z);sc.add(g);return {x:sp.x,z:sp.z,mesh:g,slab};}
  function flagstoneDrop(){if(FLAG_STONE&&FLAG_STONE.mesh&&FLAG_STONE.mesh.parent)FLAG_STONE.mesh.parent.remove(FLAG_STONE.mesh);FLAG_STONE=null;}
  function flagstoneLifted(F){if(F&&F.slab){if(F.hollow&&typeof flagstoneTip==='function'){if(!F.tipped){flagstoneTip(F.slab,F.mesh.userData.path,F.hollow);F.tipped=true;}return;}F.slab.position.set(.75,.18,.1);F.slab.rotation.set(0,.4,1.1);}}
  // once a second from the loop: built while the Ashfeld's cell is loaded and you are within 300 m
  function tickFlagstone(force){const t=performance.now();if(!force&&t-_flagT<1000)return;_flagT=t;
    if(activeZoneId!=='world'||!sc){flagstoneDrop();return;}const sp=flagstoneSpot();if(!sp)return;
    if(Math.hypot(px-sp.x,pz-sp.z)>=300||!LOADED.has(cellKey(...cellOf(sp.x,sp.z)))){if(FLAG_STONE)flagstoneDrop();return;}
    if(!FLAG_STONE||!FLAG_STONE.mesh.parent){flagstoneDrop();FLAG_STONE=flagstoneBuild(sp);}
    if(greatEv().knifeLifted)flagstoneLifted(FLAG_STONE);}
  function flagstoneNear(){const F=FLAG_STONE;return !!(F&&F.mesh&&F.mesh.parent&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())&&Math.hypot(px-F.x,pz-F.z)<FLAG_REACH);}
  function flagstonePrompt(){if(!flagstoneNear())return null;const ev=greatEv();if(!ev.noteGiven||ev.knifeLifted)return null;return "A flagstone at the end of the path — Press 'E' to lift it";}
  // the named action: the knife out from under the stone (the world remembers it is gone; the knife rides the character)
  function liftFlagstone(){const ev=greatEv();if(!ev.noteGiven||ev.knifeLifted)return false;ev.knifeLifted=worldState.gameTimeAbsMinutes||1;
    bagAdd(greatToolItem('looseKnife'));if(typeof addLog==='function')addLog('🗡','Took the Loosing Knife from under the Ashfeld.');return true;}
  function flagstoneUse(){if(!flagstonePrompt())return null;if(!liftFlagstone())return null;flagstoneLifted(FLAG_STONE);showMsgLong(KNIFE_SAY.lift,'#c8c0a8');
    if(playerPeople()==='oldblood')setTimeout(()=>{try{showMsg(KNIFE_SAY.oldblood,'#c8c0a8');}catch(e){}},1600);if(typeof updateHUD==='function')updateHUD();return true;}
  // the knife at a lesser gate's sigil, once a sigil (the character's: stats.knifeSigils); the sigil's own touch goes on
  function knifeAtSigil(sigil){if(!sigil||!knotTools().knife)return false;const st=worldState.stats||(worldState.stats={}),k=st.knifeSigils||(st.knifeSigils={});if(k[sigil.uuid])return false;k[sigil.uuid]=1;
    setTimeout(()=>{try{showMsg(KNIFE_SAY.sigil,'#c8d0e0');}catch(e){}},1800);return true;}

  // ── the needle (S1366; piece II §3, the great gates' build sheet's session 2, its second half; Michael's A on #656) ── Whichever
  // comes first, the first knot cut or a second great ring reached with nothing cut, the next town you walk into sends a Herald's
  // runner to you (ev.runner). From then on Aldwyn, the Royal Herald, stands in Ironhaven's plaza beside its lord, where the
  // generated world keeps its people of rank, and his talk (the draft's folder *The great anchor places*, his only talk, so its
  // topics stand at the top and his opening is his greeting) gives the needle (ev.needleGiven). If you
  // already hold the needle when you first cut, the runner does not come again and his next opening is the knife's (ev.knifeAlso).
  // Every line is the draft's, as written. ev gains runner, cutFirst, needleGiven, knifeAlso, knifeAlsoSaid; no new worldState key.
  const HERALD_SAY={runner:'A Herald’s runner falls in beside you, out of breath. "The Herald asks you to call on him at Ironhaven. He says it will keep, but not long."',
    openCut:'You have been to the end of one of the great anchor places, and you cut what you found there. The sky over Ironhaven told me before the runner did.',
    openRings:'You have been to the end of two of the great anchor places and left them as they were. That is rarer than you would think. Most people who reach a thing like that do something to it.',
    openKnife:'You found the knife as well. I had hoped he would take longer to think of you.',
    how:'Because I was taught to tie it. Not that one; nobody living tied that one. But a knot is a knot. The house I was trained in kept two things against the day someone came to the end of a great anchor place with an edge. One of them, it seems, was not kept well enough.',
    varek:'He would. He has wanted that edge used since before I was born, and he has never once been able to use it himself. Ask yourself why the anchor places let you through and not him. I have asked myself for a century and a half, and I like none of my answers.',
    house:'One that no longer exists. It was small at its largest, and at the end it was three old men and a cupboard. I am what is left of it, and this is what was in the cupboard.',
    want:'Very little, and that is the difficulty. I want you to carry this.\n\n(He sets a long bone needle on the desk between you.)\n\nIt is the knife’s opposite. It does not undo the cut. It draws the cut ends together and ties them as they were first tied, and the anchor place goes on doing its work. The Compact bricks its gates shut and calls that sealing. This is not that. Please do not let the Prior explain the difference to you.',
    cost:'I will not pretend it costs nothing. What the knife gave you, the needle takes back, and a little more. A knot tied by hand is tied with something of the hand. It is not a great deal. It is not nothing.',
    wrist:'Yes. I have kept my sleeves long in Ironhaven for a hundred and fifty years, and I find I am too old to mind who sees it now. Ask me about it another day. Not today.',
    which:'I will not tell you. I have spent my life telling people what to do with the anchor places, and you have seen where that has left them. Go carefully. Come back and tell me what you chose. I keep a record, as you may imagine.'};
  function greatCutEver(){const g=greatGates(),ev=greatEv();return !!ev.cutFirst||Object.values(g.gates||{}).indexOf('torn')>=0;}
  // read, never stored: the runner is due once a knot has been cut or two rings seen, until he has come or the needle is held
  function heraldDue(){const ev=greatEv();if(ev.runner||ev.needleGiven||knotTools().needle)return false;return greatCutEver()||Object.keys(ev.ring||{}).length>=2;}
  // called by cutKnot: the first cut, and the knife's opening if the needle was already yours
  function heraldOnCut(){const ev=greatEv();if(!ev.cutFirst)ev.cutFirst=worldState.gameTimeAbsMinutes||1;if(ev.needleGiven&&!ev.knifeAlso)ev.knifeAlso=worldState.gameTimeAbsMinutes||1;}
  // the named action: the runner finds you (in the town you have just walked into)
  function heraldRunner(){if(!heraldDue())return false;greatEv().runner=worldState.gameTimeAbsMinutes||1;
    showMsgLong(HERALD_SAY.runner,'#e8d8a0');if(typeof addLog==='function')addLog('📜','The Herald has sent for you.');return true;}
  // the named action: Aldwyn's needle (once; the character's bag, the world's flag)
  function heraldGiveNeedle(){const ev=greatEv();if(ev.needleGiven)return false;ev.needleGiven=worldState.gameTimeAbsMinutes||1;
    if(!knotTools().needle)bagAdd(greatToolItem('bindNeedle'));if(typeof addLog==='function')addLog('🪡','Aldwyn gave you the Binding Needle.');if(typeof updateHUD==='function')updateHUD();return true;}
  // ── the journal's *Great gates* page (S1397; the build sheet's UI, pieces I and II's journal lines as written) ── what the knife's
  // and the needle's paths have shown you, in the order it happened (ev's times), then a row for each gate torn or sealed, by its name
  // as kept at its knot (greatGateName), then the lock's line under the six rows once all six are bound. Read, never stored. A gate
  // whose state was set before its name was kept (a save from before S1397) shows its school alone.
  const GATE_PAGE={note:'A note says something lies under a flagstone at the Ashfeld.',runner:'Aldwyn asks to see you at Ironhaven.',
    knife:'The Loosing Knife. It cuts the knot at a great gate’s ring.',needle:'The Binding Needle. It binds the knot at a great gate’s ring.',
    row:(gate,S,st)=>`${gate?gate.charAt(0).toUpperCase()+gate.slice(1)+' — ':''}${S}. ${st==='torn'?'Torn':'Sealed'}.`,lock:'Bound, all six, and held.'};
  function greatJournal(){const g=worldState.greatGates;if(!g||!g.gates)return null;const ev=g.ev||{},N=g.names||{};
    const lines=[['noteRead','note'],['runner','runner'],['knifeLifted','knife'],['needleGiven','needle']].filter(([k])=>ev[k]).map(([k,w])=>({t:+ev[k]||0,text:GATE_PAGE[w]})).sort((a,b)=>a.t-b.t);
    const rows=GREAT_SCHOOLS.filter(s=>g.gates[s]==='torn'||g.gates[s]==='sealed').map(s=>GATE_PAGE.row(N[s],SCHOOL_DEF[s].name,g.gates[s]));
    if(!lines.length&&!rows.length)return null;return {lines,rows,lock:g.fate==='sealed'?GATE_PAGE.lock:null};}
  // ── what people say of the tools (S1398; piece II §5, approved 16 Oct 2026, as written) ── An Old Blood townsperson or hermit
  // puts a line before the greeting while you carry a tool: the knife's, the needle's, or both's, each line once a speaker. A Prior (a
  // city lord of Aurenne, or the steward who speaks for one) puts the Church's line before the greeting once any knot is bound, once.
  // The lords' topic *The knife from the Ashfeld?* is greatGateLordTopics'. Who has said what is the world's: ev.said {speaker: letters}.
  const TOOL_SAY={greet:{knife:'You carry the knife. Keep it out of the light.',needle:'You carry the needle. That one was kept, not hidden.',
      both:'You carry both. Most hands are only big enough for one.'},
    lords:{gatelands:"The Herald's office has a knife entered in its rolls as found at the Ashfeld, owner unknown. I'd leave it that way. A thing with no owner can't be taken off him, and the Crown takes a great deal off a great many people.",
      mark:"Hear you've a knife that opens the great gates. Our law's plain. It's yours while you hold it. Hold it, then.",
      aurenne:"The Church has a word for the instrument you carry, Master. It is the Unpicker, and it is not used kindly. I would keep it under your coat in the capital. The Prior is courteous to everyone in the street, and remembers them afterwards."},
    church:"The Church gives thanks that a great gate has been sealed, Master, by the Weaver's Needle, which it is pleased to call its own. It has never held the thing, nor seen it. That has not, historically, stopped it."};
  function _toolSaid(npc,letter){const ev=greatEv(),S=ev.said||(ev.said={}),k=npc._siteId+':'+npc.name+(npc._twin?':'+npc._twin:'');
    if((S[k]||'').indexOf(letter)>=0)return true;S[k]=(S[k]||'')+letter;return false;}
  function _priorVoice(npc){if(npc.role==='Prior')return true;if(npc.role!=='Steward')return false;const site=siteAnywhere(npc._siteId);
    return !!(site&&site.kind==='city'&&lordFor(site).title==='Prior');}
  // the named action, called as a dialogue opens (openDialog): the line to put before the greeting, '' if none
  function greatToolGreet(npc){if(!npc||!npc._siteId||greatFate()==='torn')return '';
    if(npc.people==='oldblood'){const t=knotTools(),w=t.knife&&t.needle?'both':t.knife?'knife':t.needle?'needle':null;
      if(w&&!_toolSaid(npc,w[0]))return TOOL_SAY.greet[w];return '';}
    const g=worldState.greatGates;if(g&&g.gates&&Object.values(g.gates).indexOf('sealed')>=0&&_priorVoice(npc)&&!_toolSaid(npc,'c'))return TOOL_SAY.church;
    return '';}
  // his opening, by what you have done (a cut, else two rings left alone); the knife's, once, the first time he greets you after it
  function aldwynOpening(){const ev=greatEv();if(ev.knifeAlso&&!ev.knifeAlsoSaid)return HERALD_SAY.openKnife;return greatCutEver()?HERALD_SAY.openCut:HERALD_SAY.openRings;}
  function aldwynTopics(){const ev=greatEv(),given=!!ev.needleGiven,f=[];
    f.push({label:'How do you know about the knot?',response:HERALD_SAY.how});
    if(knotTools().knife)f.push({label:'Varek left me the knife.',response:HERALD_SAY.varek});
    f.push({label:'What house?',response:HERALD_SAY.house});
    if(!given)f.push({label:'What do you want from me?',quest:true,fn:()=>{heraldGiveNeedle();return HERALD_SAY.want;}});
    if(given){f.push({label:'What does it cost?',response:HERALD_SAY.cost});f.push({label:'Your wrist.',response:HERALD_SAY.wrist});}
    f.push({label:'Which should I do?',response:HERALD_SAY.which});
    return f;}
  // where he stands: beside the lord's place in Ironhaven's plaza (the lord's own spot is the plaza +3, −4)
  const ALDWYN={npc:null};let _heraldT=0,_heraldIn=null;
  function aldwynSpot(t){for(let k=0;k<12;k++){const a=k*.5236,r=k<1?0:1.2,x=t.x+4.8+Math.cos(a)*r,z=t.z-4.4+Math.sin(a)*r;if(!solidAt(x,z))return {x,z};}return {x:t.x+4.8,z:t.z-4.4};}
  function aldwynRemove(){const n=ALDWYN.npc;if(!n)return;sc.remove(n.g);if(n.dot)sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);ALDWYN.npc=null;}
  function aldwynDef(t){const sp=aldwynSpot(t);
    const def={name:'Aldwyn',role:'Royal Herald',ico:'📜',authored:true,people:'gatelander',sCol:0xd8c0a8,hairCol:0xc8c4bc,bodyScale:[.95,1,.95],bCol:0x7a1e22,x:sp.x,z:sp.z,_siteId:t.id,
      get greeting(){const o=aldwynOpening();if(o===HERALD_SAY.openKnife)greatEv().knifeAlsoSaid=worldState.gameTimeAbsMinutes||1;return [o];},
      get topics(){return [...aldwynTopics(),{label:'Farewell.',bye:true}];}};def.temper='weary';return def;}
  // twice a second from the world's tick: the runner on walking into a settlement, and Aldwyn while you are near Ironhaven
  function tickHerald(){const t=performance.now();if(t-_heraldT<500)return;_heraldT=t;
    if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return;
    let inSite=null;for(const S of SETTLE.values()){const s=S.site;if(!s||!s.pad||S.dead||['town','city','port','village'].indexOf(s.kind)<0)continue;if(Math.hypot(px-s.x,pz-s.z)<s.pad){inSite=s.id;break;}}
    if(inSite!==_heraldIn){_heraldIn=inSite;if(inSite)heraldRunner();}
    const ev=greatEv(),I=siteAnywhere('ironhaven');
    if(!I||!(ev.runner||ev.needleGiven)||!SETTLE.has('ironhaven')){aldwynRemove();return;}
    const d=Math.hypot(px-I.x,pz-I.z);if(d>(I.pad||60)+220){aldwynRemove();return;}
    if(ALDWYN.npc&&ALDWYN.npc.g.parent)return;aldwynRemove();if(d>(I.pad||60)+180)return;
    const def=aldwynDef(I);const n=spawnNPC(def,Math.atan2(I.x-def.x,I.z-def.z),true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);ALDWYN.npc=n;}

  // ═══ THE READER (Session Q) — Varek's discoveries, the fields, the Guest's chapel ═══
  // Varek reads the frame through the player. Each discovery is a real
  // property of play: deaths, the gap between sessions, the order places
  // were known. When one is due he stands at the nearest field. He never
  // says game, save, player or screen.
  const VX={due:null,npc:null,site:null,seenT:0};
  function vstate(){return worldState.varek||(worldState.varek={done:{},deaths:0,lastReal:Date.now(),gapH:0,shortRoad:null,chapel:false,masteries:0});}
  function noteDeath(){vstate().deaths++;}
  function noteSessionGap(){const v=vstate();const now=Date.now();if(v.lastReal){const h=(now-v.lastReal)/3.6e6;if(h>=6)v.gapH=Math.max(v.gapH||0,h);}v.lastReal=now;}
  let _lastRealT=0;function tickRealClock(){const now=Date.now();if(now-_lastRealT>60000){_lastRealT=now;vstate().lastReal=now;}}
  // roads walked vs places known first from the map
  let _rwT=0;function tickRoadsWalked(dt){_rwT-=dt;if(_rwT>0)return;_rwT=1;const ri=roadInfo(px,pz);if(ri&&ri.d<ROAD_HALF+2&&ri.seg&&ri.seg.road){const d=ri.seg.road.def;(worldState.roadsWalked||(worldState.roadsWalked={}))[d.a+'|'+d.b]=1;}}
  function noteFastTravel(id){const t=siteAnywhere(id);if(!t||!t.pad)return;const walked=worldState.roadsWalked||{};const rds=ROAD_DEFS.filter(x=>x.a===id||x.b===id);if(rds.length&&!rds.some(x=>walked[x.a+'|'+x.b]||walked[x.b+'|'+x.a])){const v=vstate();if(!v.shortRoad)v.shortRoad=t.name;}}
  // which discovery is due
  function varekDue(){const v=vstate();const M=(worldState.masteries||0)+(shuttleCarried()?1:0); /* S782 — the Shuttle: one Mastery fewer */
    if(v.chapel&&!v.done.chapel)return 'chapel';
    if(M>=1&&v.deaths>=1&&!v.done.returns)return 'returns';
    if(M>=1&&v.gapH>=6&&!v.done.breath)return 'breath';
    if(M>=2&&v.shortRoad&&!v.done.map)return 'map';
    return null;}
  // the fields: the Ashfeld at home; elsewhere the nation's bleakest site (a ruin or wasteland camp) nearest its centroid
  function fieldFor(nationKey){if(nationKey==='gatelands'){const a=SITE['ashfeld']||siteAnywhere('ashfeld');if(a)return a;}
    landmassOf(0,0);let best=null,bd=1e9;for(let m=0;m<_landmass.count;m++){if(_landmass.nation[m]!==nationKey)continue;const c=_landmass['c'+m];for(const cell of CELLS.values()){if(cell.type==='sea'||nationKeyOf(cell.i,cell.j)!==nationKey)continue;cell.sites.forEach(t=>{if(t.kind!=='ruin'&&t.kind!=='camp')return;const d=Math.hypot(cell.i-c.i,cell.j-c.j);if(d<bd){bd=d;best=t;}});}}return best;}
  const VAREK_LINES={
    returns:[`Áine's brother died in the Mouth fifty years ago and stayed dead. You didn't. I watched. You were on the floor of it, and then you were here, at the door, with your boots dry. I want to know where you go.`,`Don't answer. I've had two hundred and fifty years of answers. Just — stand there a moment, where I can see you.`],
    breath:[`Nine days passed for me between your last word and this one. For you it was an evening. I could tell by your boots — they hadn't dried. The stones felt it too. A skip, like a clock with a tooth missing.`,`Where do you go when you're not here? Not the sea. I'd know the salt.`],
    map:[`You walked to ${'%SHORT%'} by the shortest road on your first day. Nobody has seen that road from above. Nobody has stood high enough.`,`I've drawn this country for two centuries and I still take the long way to Portclare. You didn't take the long way anywhere.`],
    chapel:[`…`,`You went below the church at ${'%CHAPEL%'}. I know because the stones went quiet for four breaths, all of them, everywhere. I didn't think it had a face. I still don't. But it looked at something.`],
  };
  function varekDef(site,kind){
    const lines=VAREK_LINES[kind].map(l=>l.replace('%SHORT%',vstate().shortRoad||'Portclare').replace('%CHAPEL%',worldState.chapelAt||'the cathedral'));
    const def={name:'Varek',role:'',ico:'✒',authored:true,people:'oldblood',sCol:0xd0c8c4,hairCol:0x0e0c0c,bodyScale:[.92,.96,.92],bCol:0x2a2a30,x:site.x+4,z:site.z-3,greeting:[kind==='chapel'?'':lines[0]],
      topics:kind==='chapel'?[{label:'…',response:lines[1]},{label:"You're watching my hands.",response:"Yes."},{label:'Farewell.',bye:true}]:[{label:'Where do you think I go?',response:lines[1]},{label:'What are you?',response:kind==='returns'?"Old. Tired in a way I don't have a word for yet. I'm working on the word.":kind==='breath'?"A man who keeps a list. Your name's on a page by itself now.":"The only one who kept looking. That's all it ever was."},{label:'Farewell.',bye:true}]};
    def.temper='weary';return def;
  }
  function tickVarek(dt){
    tickRoadsWalked(dt);
    if(worldState.knowing){tickVarekFields();return;} /* S1030 — after the open ending he is only seen, at a distance */
    if(activeZoneId!=='world')return;
    if(worldState.story&&(worldState.story.step==='ashfeld'||worldState.story.step==='root'))return;
    const kind=varekDue();
    if(!kind){if(VX.npc&&Math.hypot(px-VX.npc.g.position.x,pz-VX.npc.g.position.z)>90){removeVarek();}return;}
    if(VX.npc)return;
    const nk=nationKeyOf(...cellOf(px,pz));const f=fieldFor(nk);if(!f)return;
    if(Math.hypot(px-f.x,pz-f.z)>420)return; // he stands at the field; you have to walk to it
    const def=varekDef(f,kind);const n=spawnNPC(def,0,true);n.sched={type:'lost'};n.g.position.set(def.x,worldH(def.x,def.z),def.z);VX.npc=n;VX.kind=kind;VX.site=f;
    if(!vstate().hinted||vstate().hinted!==kind){vstate().hinted=kind;showMsg('Someone is standing at the field, looking out.','#a0a8c0');}
  }
  function removeVarek(){if(!VX.npc)return;const n=VX.npc;sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);VX.npc=null;}
  // S1030 — *Back to Their Bread* (the approved draft): after the open ending (`worldState.knowing`), once in a long while a
  // townsperson says one of the three descriptions (canon §4.2) and goes back to their work. At most once a game-week, then one
  // greeting in six, rolled from a stream keyed by the person and the game hour. *Dies* needs a death on record, *shortest road*
  // the short road; *returns* is always open. No log, no topic: the greeting is the whole of it.
  const KNOWING_LINES={
    gatelander:{returns:"My grandmother had a song about the one who returns. She’d sing it at the churn and stop before the last verse, every time, and I never thought to ask her why. You put me in mind of it, coming in that door. Well. The butter won’t wait on a song.",
      road:"There’s a line cut on the old stone by the ford: the one who walks the shortest road. I’ve passed it every day of my life and never once wondered who it meant till now. Weaver keep you. I’ve bread in the oven.",
      dies:"They had a saying in the hills, my mother’s people: the one who dies and does not. A word for the stubborn, I always took it. You’d know better than I would, maybe. There now, the dough’s risen while I stood talking."},
    markman:{returns:"Old word in the valleys. The one who returns. My father said it of men who came back from the strait. Not many. He’d have said it of you, {nick}. Right. That wood won’t split itself.",
      road:"The one who walks the shortest road. Cut on the cairns up the pass. Nobody knows who for. You’ve the look of it, {nick}. Aye, well. The forge wants feeding.",
      dies:"My grandmother had a saying. The one who dies and does not. She used it on cats. By iron, I’d use it on you. Off you go, {nick}. I’ve hides to scrape."},
    aurennais:{returns:"Forgive me, Master. There is a phrase in the old songs, the one who returns, and the Church reads it as the dead. I find the Church’s reading less persuasive this morning than I did yesterday. I make no claim by it, and I would ask you not to repeat it. Now, if you will excuse me, the ledger closes at noon.",
      road:"The old carvings speak of one who walks the shortest road, Master. The Church holds it to be a figure for death, which takes everyone by the shortest road. I have always accepted that reading. I accept it still, with a reservation I would not care to put in writing. Good day. The bread is owed at the Prior’s by the bell.",
      dies:"Master, the old songs have a line about the one who dies and does not. My tutor at the academy called it an error of transcription. I have no grounds to doubt my tutor. I note only that you put me in mind of it, and that I cannot account for why. The salt will not weigh itself."},
    oldblood:{returns:"An té a fhilleann. The one who returns. My mother had the words. Not the reason. The fire wants turf.",
      road:"An bóthar is giorra. The shortest road. You walked it here. Go on. I have bread rising.",
      dies:"An té a fhaigheann bás, agus nach bhfaigheann. The one who dies, and does not. Old words. I do not know who they were for. Sit, if you like. I am busy."}};
  const KNOWING_WEEK=7*1440;
  function knowingGreet(def){
    if(!worldState.knowing||!def||def.authored||!def._siteId||def.name==='Varek'||def.role==='Guard'||def.nameKey==='lord')return null;
    if(typeof GUILD_DEF!=='undefined'&&Object.values(GUILD_DEF).some(g=>g.role===def.role))return null;
    const v=vstate(),now=worldState.gameTimeAbsMinutes||0;if(v.told!=null&&now-v.told<KNOWING_WEEK)return null;
    const r=seededRng('knowing',def._siteId+':'+def.name+':'+Math.floor(now/60));if(r()>=1/6)return null;
    const open=['returns'];if(v.shortRoad)open.push('road');if((v.deaths||0)>=1)open.push('dies');
    const L=KNOWING_LINES[def.people]||KNOWING_LINES.gatelander;const line=L[open[Math.floor(r()*open.length)]];
    v.told=now;return line.replace(/\{nick\}/g,duelNick());}
  // Varek at a distance, at the fields (the draft's §2): within 420 of the nation's field, ten game-days since he was last seen
  // there, he stands 90 off toward the field and does not move or speak; at 40 he is gone, and the grass springs back.
  const VFLD={npc:null,site:null};
  function removeFieldVarek(){if(!VFLD.npc)return;const n=VFLD.npc;sc.remove(n.g);sc.remove(n.dot);const k=npcs.indexOf(n);if(k>=0)npcs.splice(k,1);VFLD.npc=null;VFLD.site=null;}
  function tickVarekFields(){
    if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())){removeFieldVarek();return;}
    if(VFLD.npc){const n=VFLD.npc,f=VFLD.site;
      if(Math.hypot(px-n.g.position.x,pz-n.g.position.z)<40){removeFieldVarek();showMsg('Where he stood, the grass is pressed flat, and springing back.','#a0a8c0');}
      else if(Math.hypot(px-f.x,pz-f.z)>420)removeFieldVarek();
      return;}
    const nk=nationKeyOf(...cellOf(px,pz));const f=fieldFor(nk);if(!f)return;
    const D=Math.hypot(px-f.x,pz-f.z);if(D>420)return;
    const v=vstate(),seen=v.fieldSeen||(v.fieldSeen={}),now=worldState.gameTimeAbsMinutes||0;
    if(seen[f.id]!=null&&now-seen[f.id]<10*1440)return;
    const ux=D>.01?(f.x-px)/D:1,uz=D>.01?(f.z-pz)/D:0,x=px+ux*90,z=pz+uz*90;
    const def={name:'Varek',role:'',ico:'✒',authored:true,people:'oldblood',sCol:0xd0c8c4,hairCol:0x0e0c0c,bodyScale:[.92,.96,.92],bCol:0x2a2a30,x,z,greeting:[''],topics:[]};def.temper='weary';
    const n=spawnNPC(def,Math.atan2(px-x,pz-z),true);n.sched={type:'lost'};n.g.position.set(x,worldH(x,z),z);VFLD.npc=n;VFLD.site=f;seen[f.id]=now;
    showMsg('Far off across the field, someone is standing, looking out.','#a0a8c0');}
  function varekTalked(){if(VX.npc&&VX.kind){vstate().done[VX.kind]=1;if(typeof addLog==='function')addLog('✒',`Varek, at ${VX.site.name}: ${VX.kind==='returns'?'he watched you die and come back':VX.kind==='breath'?'he felt the world stop while you were gone':VX.kind==='map'?'he knows you took the shortest road':'he knows you went below the church'}.`);}}
  // ── the Guest's chapel: under the cathedral of Aurenne's capital ──
  // S152 — solved once over the whole grid, in grid order: it used to walk only the cells generated so far,
  // so the capital was nowhere until you'd been near Aurenne, and then whichever city's cell loaded first
  let _guestCap;
  function guestChapelHouse(){if(_guestCap!==undefined)return _guestCap;_guestCap=null;
    for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){if(!isLandCell(i,j)||nationKeyOf(i,j)!=='aurenne')continue;const city=getCell(i,j).sites.find(t=>t.kind==='city');if(city){_guestCap=city;return city;}}
    return null;}
  // S979 — the priest's *Who is the Guest?* (the approved draft, *The Seventh Niche*, §3): at any church once The Seventh Niche
  // is read or the chapel found, in the priest's people's voice; each before-answer names the city whose cathedral hides it
  const GUEST_PRIEST={
    aurennais:{ask:'Who is the Guest?',say:'The Guest is a mistake of the old culture, Master: a word for weather, or for grief, which the carvers made into a figure because they made a figure of everything. That is the Church’s position, and it is settled. I would not advise you to go looking for it unsettled.',
      follow:'Then why brick up its chapel?',then:'Because a mistake given a statue is still a mistake, and a statue invites a certain kind of visitor. The chapel lies under the cathedral at ${cap}, closed by the Prior’s order. I tell you where it is so that you are in no doubt about where you are not permitted to go.',
      after:'You have been below. I can see it on you, Master. I will not ask what you found there. The Church has no clause for it.'},
    gatelander:{ask:'Who is the Guest?',say:'The Church says it’s a mistake the old people made, and the Church has more books than I have. But my grandmother set seven cups on the dresser and filled six, and she never once said the seventh was for nobody.',
      follow:'Then who was it for?',then:'Ask a shut door who it’s shut against and you’ll get the same answer from it as from me. They bricked up its chapel under the cathedral at ${cap}. A thing you brick up is a thing you’re not done with.',
      after:'You went down. Well. What’s seen can’t be unseen, my mother used to say, and she said it about smaller things than that. Weaver keep you.'},
    markman:{ask:'Who is the Guest?',say:'Church says it’s a mistake. Old carvers’ mistake. That’s the word I’m given.',
      follow:'And your own word?',then:'Same word. I’d not bet a knife on it. Chapel’s under the cathedral at ${cap}, bricked up. I wouldn’t go.',
      after:'You went. Aye, I can see it. Don’t tell me.'},
    oldblood:{ask:'Who is the Guest?',say:'An tAoi. The guest. My mother set no cup for it, and would not say why.',
      follow:'The Church says it was a mistake.',then:'The Church says so. The Church bricked its chapel at ${cap}. We did not ask them to. We did not ask them not to.',
      after:'You went below. Sit a while before you walk. The cold goes, mostly.'}};
  function guestTopics(site,def){const v=vstate();if(!(booksRead.has('seventh_niche')||v.chapel))return [];
    const p=(def&&GUEST_PRIEST[def.people])?def.people:(site&&GUEST_PRIEST[peopleOfSite(site)])?peopleOfSite(site):'gatelander',L=GUEST_PRIEST[p];
    if(v.chapel)return [{label:L.ask,response:L.after}];
    const cap=guestChapelHouse()?guestChapelHouse().name:'the capital';
    return [{label:L.ask,folder:true,response:L.say,follow:[{label:L.follow,response:L.then.replace('${cap}',cap)}]}];}
  // S1092 — What the Stones Say (the approved draft, quest_drafts.md): the Mages' Guild head on what the Guild teaches of the
  // sigils, selling the academy's primer; the Fighters' Guild head handing every new hand the Board's sheet, once
  const SIGIL_LORE={
    aurennais:{teach:'Impression and Comprehension, Master, and the Guild certifies both. Mastery we do not teach, because it cannot be taught. It comes from the stones alone, and the academy declines to certify what it cannot examine. The Guild’s treatise sets out the terms.',
      buy:'Forty gold, Master, and the copy is yours outright. Read the catalogue before you read the rest; it is the part the examiners ask about.',short:'The copy is forty gold, Master. The library does not lend.',
      sheet:'The Board issues a sheet to each new member, Master. It is brief and it is not well written, and every word of it is correct. Take it.',had:'You have been issued the sheet, Master. The Board issues one.'},
    gatelander:{teach:'To the second degree, and not a step past it. The last step’s on the stone, and you’ll not find it in a book, any more than you’d learn to swim from a drawing of the sea.',
      buy:'Forty gold. It’s the academy’s book, so take it with salt. They know the names of everything and the use of half.',short:'Forty gold, and a book’s no cheaper for being dry, more’s the pity.',
      sheet:'There’s a sheet for that, and it’s the one piece of paper in this hall worth the reading. Take it. It’s shorter than the advice you’d get from me.',had:'You’ve had the sheet already. A thing read twice is a thing half learned, so read it a third time.'},
    markman:{teach:'Two of the three. The third’s the stone’s. Can’t sell you that.',
      buy:'Forty gold. Dry as a ledger. Has the names in it, though.',short:'Forty. Come back with it.',
      sheet:'Aye. Here. Every new hand gets the sheet. Read it twice.',had:'You’ve got the sheet. Read it again.'},
    oldblood:{teach:'Two degrees. The third is the stone’s. Léamh, my mother called it. Reading. She did not do it.',
      buy:'Forty gold. The words are in it. The meaning is not.',short:'Forty gold.',
      sheet:'There is a sheet. Take it. Do what it says about reading.',had:'You have it.'}};
  function sigilLoreTopic(g,gp,site){const L=SIGIL_LORE[gp]||SIGIL_LORE.markman;
    if(g==='guild_m'){const price=40;return [...(site?erRubGuildTopics(site,gp):[]),{label:'What does the Guild teach of the sigils?',folder:true,response:L.teach,follow:[{label:`Is it written down? (Buy On the Seals, ${price} gold)`,quest:true,fn:()=>{
      if(gold<price)return L.short;const it=loreBookItem('on_the_seals');if(!it)return L.short;gold-=price;updateHUD();if(typeof bagAdd==='function')bagAdd(it);else BAG.push(it);return L.buy;}}]}];}
    if(g==='guild_f')return [{label:'Anything I should know about the warm stones?',quest:true,fn:()=>{
      if(booksRead.has('warm_stones')||BAG.some(b=>b&&b.bookId==='warm_stones'))return L.had;const it=loreBookItem('warm_stones');if(!it)return L.had;it.buyPrice=0;if(typeof bagAdd==='function')bagAdd(it);else BAG.push(it);return L.sheet;}}];
    return [];}
  function isGuestCathedral(house){if(house.type!=='church')return false;const cap=guestChapelHouse();return !!cap&&house.siteId===cap.id;}
  function guestPrompt(){if(!currentHouse||currentHouse.type!=='chapel')return null;if(Math.hypot(px-currentHouse.intW/2,pz-2.2)<1.8)return "Press 'E' to pray";return null;}
  function guestInteract(){if(!guestPrompt())return false;
    try{const ov=document.createElement('div');if(ov.style)ov.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;background:#000;z-index:0;pointer-events:none';
    const cv=(typeof REN!=='undefined'&&REN.domElement)||document.querySelector('canvas');if(cv&&cv.parentElement&&cv.insertAdjacentElement)cv.insertAdjacentElement('afterend',ov);else if(document.body&&document.body.appendChild)document.body.appendChild(ov);
    setTimeout(()=>{if(ov.remove)ov.remove();if(typeof addLog==='function')addLog('👁','It saw you.');},4000);}catch(e){}
    vstate().chapel=true;worldState.chapelAt=guestChapelHouse()?guestChapelHouse().name:'the cathedral';return true;}

  // ═══ THE ACTS (Session U) — Act II: The Widening Dark · Act III: What Was Bound ═══
  // ═══ TUTORIAL LINES (Session 125) ═══════════════════════════════════
  // Two optional lines that teach systems already in the world, and read
  // back into Act II. Neither gates anything.
  //  town — "A Town Worth Keeping", from any lord: a job → the road → a
  //         trade route → paying for a build → report when it stands.
  //  sea  — "Salt Water", from Corwin at a harbour: a ferry → a hull (his
  //         note takes a quarter off) → a crossing to another island at
  //         your own wheel → boarding black sails and clearing the deck.
  // worldState.tut = {town:{site,step,build}, sea:{step,note,from,target}, ferries}
  function TUT(){return worldState.tut||(worldState.tut={town:null,sea:null,ferries:0});}
  function tutQuest(id){return QJ().find(q=>q.id===id);}
  function tutLog(msg){if(typeof addLog==='function')addLog('🧭',msg);}
  function tutSet(id,title,giver,desc,objective,reward,done){let q=tutQuest(id);
    if(!q){q={id,giver,title,desc,objective,kind:'tut',data:{},reward:reward||0,tut:true,done:!!done};QJ().push(q);if(typeof addLog==='function')addLog('📜',`${title} — ${giver}`);showMsg(`New quest: ${title}`,'#e8d8a0',{kind:'quest',title,line:giver?`New quest · ${giver}`:'New quest'});}
    else{q.desc=desc;q.objective=objective;q.done=!!done;if(reward!=null)q.reward=reward;}
    return q;}
  function tutFinish(id,gold_){const q=tutQuest(id);if(q){q.done=true;q.turnedIn=true;}const paid=questGold(gold_);gold+=paid;xp+=Math.round(gold_*.9);questMarks('quest');(worldState.stats||(worldState.stats={})).goldIn=((worldState.stats||{}).goldIn||0)+paid;if(typeof chkLvl==='function')chkLvl();updateHUD();}
  function lordName(site){const l=lordFor(site);return `${l.title} ${l.name}`;}
