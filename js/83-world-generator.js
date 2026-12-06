
  // ── Dialog pools ─────────────────────────────────────────────────────
  const META_ID={ashenmoor:'overworld'};
  function siteBlurb(site){
    const meta=(typeof MAP_NODE_META!=='undefined')&&MAP_NODE_META[META_ID[site.id]||site.id];
    if(meta&&meta.desc)return meta.desc.replace(/<[^>]+>/g,'').split(/(?<=\.)\s/).slice(0,2).join(' ');
    return `${site.name}. Not much to it, but it's ours.`;
  }
  // v80 S138 — directions. Ask anyone in a town where something is; they answer from where you're both
  // standing, and the place goes on your compass until you reach it or leave town.
  let WAY=null;
  const WAY_ASK={castle:['The keep?','keeps'],inn:['An inn?','inns'],guild_f:['The Fighters\u2019 Guild?',''],guild_m:['The Mages\u2019 Guild?',''],church:['The church?','churches'],weapon:['A smith?','smithies'],armor:['An armourer?','armouries'],potion:['An apothecary?','apothecaries'],misc:['Somewhere for supplies?','goods stores'],barber:['A barber?','barbers'],shipwright:['The shipwright?','']};
  const WAY_ORDER=['castle','inn','guild_f','guild_m','church','weapon','armor','potion','misc','barber','shipwright'];
  function wayFar(d,dir,open){return d<14?(open?`right here, just ${dir} of you`:`just ${dir} of here, you're nearly at the door`):d<55?`${dir} of here, a short walk`:d<130?`${dir} of here, on across the town`:`${dir} of here, the far side of town`;}
  // S2023 — the band goes by the walk, not the crow's line (waybands: Dunmore's kit houses had stretched some walks 19 units past a
  // band's edge). The walk is the shortest by a one-unit grid of the pad, eight ways at 1 and 1.414, never cutting a corner: the grid
  // the watch's townRoute (S166) reads with the town, shared. A way found is checked against the world as it is now, as the watch's
  // is (S378): a cell gone solid since is marked and the walk found again. Off the pad, or with no way, the straight line as before.
  function wayGrid(S){if(!S._routeGrid)townRoute(S);return S._routeGrid;}
  function wayWalk(S,o,x,z){const line=Math.hypot(x-o.x,z-o.z);try{const st=S&&S.site;if(!st)return line;const G=wayGrid(S),R=G.R,N=G.N,sol=G.sol;
    if(Math.abs(o.x-st.x)>R-1||Math.abs(o.z-st.z)>R-1||Math.abs(x-st.x)>R-1||Math.abs(z-st.z)>R-1)return line;
    for(let tries=0;tries<6;tries++){const w=wayWalk1(st,R,N,sol,o,x,z);if(!w)return line;let stale=false;
      for(const k of w.cells)if(solidAt(st.x-R+k%N,st.z-R+Math.floor(k/N))){sol[k]=1;stale=true;}
      if(!stale)return Math.max(line,w.d);}
    return line;}catch(e){return line;}}
  function wayWalk1(st,R,N,sol,o,x,z){
    const ci=p=>Math.round(p-st.x+R),cj=p=>Math.round(p-st.z+R);const s0=cj(o.z)*N+ci(o.x),g0=cj(z)*N+ci(x);if(s0===g0)return null;
    const D=new Float64Array(N*N).fill(1e9),P=new Int32Array(N*N).fill(-1);D[s0]=0;const hk=[s0],hd=[0];
    const push=(k,d)=>{let n=hk.length;hk.push(k);hd.push(d);while(n>0){const q=(n-1)>>1;if(hd[q]<=d)break;hk[n]=hk[q];hd[n]=hd[q];n=q;}hk[n]=k;hd[n]=d;};
    const pop=()=>{const k=hk[0],lk=hk.pop(),ld=hd.pop(),n=hk.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hd[c+1]<hd[c])c++;if(hd[c]>=ld)break;hk[i]=hk[c];hd[i]=hd[c];i=c;}hk[i]=lk;hd[i]=ld;}return k;};
    while(hk.length){const d0=hd[0],c=pop();if(d0>D[c])continue;if(c===g0){const cells=[];for(let q=P[c];q>=0&&q!==s0;q=P[q])cells.push(q);return {d:d0,cells};}if(c!==s0&&sol[c])continue;const cx=c%N,cz=(c-cx)/N;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=cx+di,nj=cz+dj;if(ni<0||nj<0||ni>=N||nj>=N)continue;
        if(di&&dj&&(sol[cz*N+ni]||sol[nj*N+cx]))continue;const k=nj*N+ni,w=d0+(di&&dj?1.414:1);if(w<D[k]-1e-3){D[k]=w;P[k]=c;push(k,w);}}}
    return null;}
  function waySet(x,z,label,glyph,siteId){WAY={x,z,label,glyph:glyph||'\u25c9',siteId};showMsg(`On your compass: ${label}`,'#f0dca0');}
  // indoors px/pz are the room's own coordinates: measure from the building's front door instead
  function wayFrom(){try{if(typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&currentHouse&&currentHouse.exitX!=null)return {x:currentHouse.exitX,z:currentHouse.exitZ};}catch(e){}return {x:px,z:pz};}
  function wayTick(){if(!WAY)return;if(activeZoneId!=='world')return;try{if(typeof isInterior==='function'&&isInterior())return;}catch(e){}const d=Math.hypot(px-WAY.x,pz-WAY.z);const site=WAY.siteId?siteAnywhere(WAY.siteId):null;
    if(d<5){WAY=null;return;}if(site&&Math.hypot(px-site.x,pz-site.z)>(site.pad||60)+220)WAY=null;}
  function directionTopics(site,def){
    const S=SETTLE.get(site.id);if(!S||!S.houses||!S.houses.length)return [];const out=[];
    if(S.lordNpc&&S.lordNpc.def){const L=lordFor(site);const who=`${L.title} ${L.name}`;
      out.push({label:`Where's ${who}?`,fn:()=>{const o=wayFrom();if(def&&def._lord)return `You're looking at ${L.female?'her':'him'}.`;const LN=S.lordNpc;
        if(!LN.g.visible){const sq=(LN.sched&&LN.sched.plaza)||{x:site.x,z:site.z};const d=wayWalk(S,o,sq.x,sq.z),dir=compassWord(sq.x-o.x,sq.z-o.z);waySet(sq.x,sq.z,`the square (${who})`,'\ud83d\udc51',site.id);return `At this hour? Home, and not to be woken. ${L.female?'She\u2019s':'He\u2019s'} on the square in the morning: ${wayFar(d,dir,true)}.`;} // after dark the lord is indoors: point at the square
        const g=LN.g.position;const d=wayWalk(S,o,g.x,g.z),dir=compassWord(g.x-o.x,g.z-o.z);waySet(g.x,g.z,who,'\ud83d\udc51',site.id);WAY.follow=LN;return `${L.female?'She':'He'} keeps to the square most days \u2014 ${wayFar(d,dir,true)}.`;}});}
    for(const t of WAY_ORDER){const hs=S.houses.filter(h=>h.type===t);if(!hs.length)continue;const ask=WAY_ASK[t];
      out.push({label:ask[0],fn:()=>{const o=wayFrom();let h=hs[0],bd=1e9;for(const x of hs){const d=Math.hypot(x.exitX-o.x,x.exitZ-o.z);if(d<bd){bd=d;h=x;}}
        const dir=compassWord(h.exitX-o.x,h.exitZ-o.z);const far=wayFar(wayWalk(S,o,h.exitX,h.exitZ),dir);
        if(def&&def._houseId===h.id)return bd<14?'You\u2019ve found it. It\u2019s mine.':`That\u2019s mine \u2014 ${far}. Go on, I\u2019ll be along.`;
        waySet(h.exitX,h.exitZ,h.name,bldOf(t).glyph,site.id);
        const nm=(t==='guild_f'||t==='guild_m')&&!/^The /.test(h.name)?'The '+h.name:h.name;
        const lead=hs.length>1&&ask[1]?`There are ${hs.length} ${ask[1]} here. The nearest is ${nm}, `:`${nm}? It's `;
        const tail=t==='castle'?' The steward speaks for the lord.':(t==='guild_f'||t==='guild_m')?' Ask for the steward.':'';
        return lead+far+'.'+tail;}});}
    const mine=S.houses.find(h=>h.ownedByPlayer||ownedHouse(h.id));
    if(mine)out.push({label:'My house?',fn:()=>{const o=wayFrom();const d=wayWalk(S,o,mine.exitX,mine.exitZ),dir=compassWord(mine.exitX-o.x,mine.exitZ-o.z);waySet(mine.exitX,mine.exitZ,mine.name,'\u2302',site.id);return `Yours? You've forgotten already? ${wayFar(d,dir).replace(/^./,c=>c.toUpperCase())}.`;}});
    return out;
  }
  function compassWord(dx,dz){
    const a=Math.atan2(dx,-dz);const dirs=['north','north-east','east','south-east','south','south-west','west','north-west'];
    return dirs[((Math.round(a/(Math.PI/4))%8)+8)%8];
  }
  function nearbyDoors(site,n){
    const arr=CELL_DOORS.map(e=>{const w=dungeonWorldPos[e.seed];return {e,w,d:Math.hypot(w.x-site.x,w.z-site.z)};}).sort((a,b)=>a.d-b.d).slice(0,n);
    return arr.map(o=>({name:o.e.canonicalName||(typeof dungeonName==='function'?dungeonName(o.e.seed,o.e.theme):'an old gate'),dir:compassWord(o.w.x-site.x,o.w.z-site.z),far:o.d<140?'close by':o.d<300?'an hour\'s walk':'a fair way off',fort:o.e.kind==='fort_door',theme:o.e.theme}));
  }
  const RUMORS={
    irish:["They say the Wastes were green once. My grandmother said her grandmother said so, anyway.","A man came through last month with a rubbing off a stone. Wouldn't say where from. Wouldn't sleep, either.","The old gates were here before the roads. Before us. They'll be here after.","Wolves are bolder this year. Something's pushing them out of the deep wood.","Somebody's been marking the doors — a scratch, like a letter that isn't. Same mark, every time."],
    french:["The King's men patrol the Route Royale and nowhere else. Draw your own conclusions.","There's a name they don't say in Coeur de Vie. Varek. I said it. Look — nothing happened.","Mur Pierre holds the pass. What it holds the pass against, they don't tell villagers.","A cloister in the mountains stopped ringing its bell. Someone should go and ask why. Not me.","Pellam's Hold was a lord's house once. Now it's a place you hear things from at night."],
    anglo:["The Hollowed don't rot. That's the part nobody tells you.","Caer Uaigneach shut its gates on the plague and never opened them. It's still shut. From the inside.","The hermit says the ground hums at night out there. He's not wrong. He's not right, either.","If a door's warm to the touch, don't. Just don't.","Something walks the wastes with a lantern. It isn't looking for anything. It's counting."],
    aurennais:["The Prior has sealed another gate on the salt coast, I am told. Sealed, not cleared. The Church holds that one does not unpick the Weaver's work in order to sell the thread.","A Markish captain was seen at the quay without his colours. One assumes he was buying rope. One also counts the ships, Master.","The academy took eleven new students this year, and returned two to their parents with a letter. The letters, I gather, were very courteous.","Every hull that passes the light is tithed. Even ours. Especially ours, my brother would say, but he keeps poor books.","There is a door under the cathedral in the capital that the vergers are not asked to sweep. I mention it only because nobody else does.","A ship came in from the Gatelands with a rubbing aboard, and the Church bought it to burn. Paid well for it, too. Burning is not cheap."], /* S1474 — the Aurennais Register, §5 */
  };
  function makeDef(site,reg,r,role,name,extra){
    const doors=nearbyDoors(site,3);
    const outs=ROAD_DEFS.filter(d=>d.a===site.id||d.b===site.id).map(d=>({s:SITE[d.a===site.id?d.b:d.a],via:d.via}));
    const roadLine=outs.length?outs.map(o=>`${o.via} runs ${compassWord(o.s.x-site.x,o.s.z-site.z)} to ${o.s.name}`).join('. ')+'.':'No roads worth the name. You walk.';
    const doorLine=doors.map(d=>`${d.fort?'The fort they call':'There\'s an old gate,'} ${d.name}, ${d.dir} of here, ${d.far}${d.fort?'':' — '+({undead:'the dead walk it',goblin:'goblins nest there',ruins:'old stone and older things',elemental:'the air hums wrong',deep:'it goes down a long way'}[d.theme]||'no one goes in')}`).join('. ')+'.';
    const greetPool={
      Smith:["Mind the sparks.","You'll want that edge looked at before you go back out.","Steel's honest. People less so."],
      Armourer:["Turn around. Let me see the back.","Padding first. Always padding first.","Nothing fancy here. Everything tested."],
      Apothecary:["Don't touch that. Or that.","You look like you've been drinking from streams. Sit.","Bitter is good. Bitter means it's working."],
      Merchant:["Buying or selling? Both is fine.","Everything's for sale except the counter.","Carts come through less than they did."],
      Innkeeper:["Fire's lit. Take a seat.","Bed's upstairs. Bowl's on the way.","We don't ask where you've been. Boots off, though."],
      Priest:["Come in out of the wind.","The door's open. It always is.","Sit a while. Nothing's chasing you in here."],
      Steward:["His lordship is not receiving. State your business to me.","You're tracking mud through the hall.","Petitions on the left. Complaints, also on the left."],
      Villager:["Fine day for it.","You're not from here. That's all right.","Keep to the road after dark.","Haven't seen a traveller in a week."],
      Guard:["Move along.","Trouble stays outside the walls. See that it does.","You armed? Good. Keep it sheathed in here."],
      Hermit:["Hm. Another one.","The ground hums. Put your hand on it. No? Suit yourself.","I don't sell anything. I don't have anything. Sit if you like."],
    };
    const topics=[
      {label:`What is this place?`,response:siteBlurb(site)},
      {label:'Where do the roads go?',response:roadLine},
      {label:'Anything dangerous nearby?',response:doorLine},
      {label:'Any news?',response:pick(r,RUMORS[reg])},
    ];
    let extraTopics=[];
    if(extra&&extra.topics){extraTopics=extra.topics.slice();extra=Object.assign({},extra);delete extra.topics;}
    const ICO={Smith:'⚒',Armourer:'🛡',Apothecary:'🌿',Merchant:'📦',Innkeeper:'🍺',Priest:'🕯',Steward:'🏰',Villager:'👤',Guard:'⚔',Hermit:'🪶',Harbourmaster:'⚓',Shipwright:'⛵',Lord:'👑',Lady:'👑',Mayor:'📜',Elder:'🌾','Harbour Reeve':'⚓',Captain:'⚔'};
    topics.push({label:'Farewell.',bye:true});
    const NK=(extra&&extra.nameKey!=null&&!extra.authored&&_curNM)?String(extra.nameKey):null,kept=NK&&_curNM[NK]?String(_curNM[NK]).split('|'):null; // S244
    let people=(extra&&extra.people)||peopleOfNpc(site,r);if(kept&&PEOPLES[kept[1]])people=kept[1];const P=PEOPLES[people];
    if(!(extra&&extra.authored)){ // rename into the people's bank (keep gender) unless told to keep it; take the people's body
      const bank=NAMES[P.names]||NAMES.irish;const female=Object.values(NAMES).some(b=>b.f&&b.f.includes(name));if(!(extra&&extra.keepName))name=pickFor(r,female?bank.f:bank.m,role!=='Villager');
      extra=Object.assign({},extra||{},{sCol:pick(r,P.skin),hairCol:pick(r,P.hair),bodyScale:[P.width/P.height,1,P.width/P.height]});} /* S880 (F2a) — the stature is SCALE.PEOPLE's now (personScale); the people's breadth stays, over it */
    if(NK){ // S245 — the look and the trade too: skin, hair, clothes and a resident's trade, each field kept once drawn (an S244 record fills in)
      const F=[['sCol',36],['hairCol',36],['bCol',36],['role',0]],rec=[kept?kept[0]:name,people];if(kept)name=kept[0];const o={};
      F.forEach(([k,b],i)=>{const v=kept&&kept[i+2];if(v){if(k==='sCol'||k==='hairCol'||(extra&&extra[k]!=null))o[k]=b?parseInt(v,b):v;rec.push(v);}else{const c=extra&&extra[k];rec.push(c==null?'':b?Number(c).toString(b):String(c));}});
      extra=Object.assign({},extra||{},o);_curNM[NK]=rec.join('|');}
    const def=Object.assign({name,role,ico:ICO[role]||'👤',greeting:greetPool[role]||greetPool.Villager,topics,x:0,z:0},extra||{});
    if(role!=='Villager'&&greetPool[role])def._roleGreet=greetPool[role]; /* S1432 — First Words: the trade's own line, one first meeting in three */
    def.people=people;def._siteId=site&&site.id;{const tw=noteName(def.name,role!=='Villager',kept?kept[6]:null);if(tw)def._twin=tw; // S248 — the second of a name in the town is another face
      if(NK){const p=String(_curNM[NK]).split('|');while(p.length<6)p.push('');p[6]=String(tw);_curNM[NK]=p.join('|');}} // S250 — and keeps its number through a rebuild
    def.temper=temperOf(name);def.bio=bioFor(site,reg,r,role,name);def._roadLine=roadLine;def._doorLine=doorLine;def._extra=extraTopics;
    return dialogFor(site,reg,r,role,name,extraTopics,def);
  }

  // ── Generator ────────────────────────────────────────────────────────
  // S255 — a town's work under way (a build it has funded and not finished): a half-raised wall of coursed stone with a
  // ragged top inside a scaffold of round poles lashed at the joints and braced, a plank deck with a ladder up to it, a
  // stack of cut stone, a pile of timber and a hoist pole with its rope; all within the old 3.4-square footprint.
  function buildSiteGeo(r){const P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.06:j});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+r()*a*2).getHex(),pole=0x8a6a3a,rope=0xb09a70;
    for(const [x,z] of [[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]]){add(SK.cyl(.065,.08,4.2,6),vary(pole,.08),x,2.1,z,(r()-.5)*.03,0,(r()-.5)*.03,.06);for(const y of [2.1,3.9])add(SK.torus(.085,.025,3,8),rope,x,y,z,Math.PI/2,0,0,.03);}
    for(const s of [-1.5,1.5]){add(SK.cyl(.05,.05,3.1,5),vary(pole,.08),0,2.1,s,0,0,Math.PI/2,.05);add(SK.cyl(.05,.05,3.1,5),vary(pole,.08),s,2.1,0,Math.PI/2,0,0,.05);
      add(SK.cyl(.04,.04,3.4,5),vary(pole,.1),0,1.1,s,0,0,Math.atan2(3,1.8)*(s>0?1:-1),.05);add(SK.cyl(.04,.04,3.4,5),vary(pole,.1),s,1.1,0,Math.atan2(3,1.8)*(s>0?-1:1),0,0,.05);}
    for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.6,.05,3.2),vary(0x9a7a4a,.1),-1.24+i*.62,2.2,0,0,(r()-.5)*.03,0,.06);
    for(const s of [-.22,.22])add(SK.cyl(.03,.03,2.6,5),0x7a5a30,1.72,1.15,.7+s,0,0,.35,.05);for(let i=0;i<7;i++){const u=-1.05+i*.35;add(SK.cyl(.02,.02,.44,4),0x7a5a30,1.72-u*Math.sin(.35),1.15+u*Math.cos(.35),.7,Math.PI/2,0,0,.03);}
    // the wall going up: courses of blocks laid broken-joint, the upper courses shorter so the top steps down to one end
    const wc=0x8a8478;for(let c=0;c<5;c++){const y=.15+c*.34,run=2.4-c*.42*(.6+r()*.5);let x=-1.2;while(x<-1.2+run-.05){const bl=Math.min(-1.2+run-x,.45+r()*.35);add(SK.rbox(bl-.04,.3,.42,.04,1),vary(wc,.12),x+bl/2,y,-.6,0,0,0,.05);x+=bl;}}
    for(let i=0;i<6;i++)add(SK.rbox(.4,.26,.3,.04,1),vary(wc,.1),.55+(i%3)*.42,.13+Math.floor(i/3)*.27,.55,0,(r()-.5)*.2,0,.05);
    for(let i=0;i<4;i++)add(SK.cyl(.08,.08,2.2,6),vary(0x6a4a28,.12),-.6+(i%2)*.18+(i>1?.09:0),.09+(i>1?.15:0),1.05,0,0,Math.PI/2,.06);
    add(SK.cyl(.06,.07,4.6,6),vary(pole,.06),-1.3,2.3,1.25,0,0,.12,.05);add(SK.cyl(.05,.05,.9,5),pole,-1.1,4.45,1.25,0,0,Math.PI/2+.12,.04);add(SK.torus(.09,.025,4,10),0x3a3430,-.7,4.35,1.25,0,0,0,.02);add(SK.cyl(.012,.012,3.2,4),rope,-.61,2.75,1.25,0,0,0,.02);
    add(SK.rbox(.34,.24,.3,.04,1),vary(wc,.08),-.61,1.05,1.25,0,.3,0,.05);
    return mergeParts(P);}
  // S1065 — the settlements whose lots take the kit's bays on the new look, and the shops that are merchants' houses
  const KIT_SITE={village:'village',outpost:'village',town:'town',port:'town',city:'town'},KIT_SHOPS=new Set(['weapon','armor','potion','misc','barber']);
  const AU_VCH={rank:'village',w:12,tower:1}; /* S1485 — an Aurennais village's Church of the Weaver (#294 C: limewash by rank) */
  /* S2793 (fable/terraced-towns) — a terraced town's retaining walls and stairs (terrSpec, 80): along each edge of the stack, inside the
     town's ring, a wall over the bank (its face at E-WALL from the band below to a parapet 0.9 m over the band above, its top a planted bed),
     broken where a road runs or a plot stands and where a climbing street takes the edge by its stair. A stair is a flight of steps over the
     stair's run (terrLevel's ramp), 2.6 m wide between low cheeks. The walls are solids from the face to the edge; the stairs are open.
     Each piece is measured on the ground as built (baseH either side), so where the stack eases into the hill the wall comes down with it,
     and stops where the step is under 0.4 m. One mesh in the town's frame, baked with the rest; -> {walls, stairs, tris} on S.terr */
  function terrWalls(S,T,inPlot){const site=S.site,X=site.x,Z=site.z,W=TERR.WALL,pos=[],col=[],c=new THREE.Color(),out={walls:0,stairs:0,segs:[],flights:[]};
    const P=(s,v)=>[T.X+s*T.ux+v*T.vx-X,T.Z+s*T.uz+v*T.vz-Z];
    const stone=[.66,.55,.42],cope=[.84,.78,.66],bed=[.30,.33,.17],step=[.72,.64,.52],r=pRng(pHash(site.id+'|terrwalls'));
    const nor=[];
    /* a box in the stack's frame: s0..s1 along U, v0..v1 across (both world axes, so the box is the world's), y0..y1; its top in `top` */
    const box=(s0,s1,v0,v1,y0,y1,k,top)=>{const [x0,z0]=P(s0,v0),[x1,z1]=P(s1,v1);const g=new THREE.BoxGeometry(Math.max(.01,Math.abs(x1-x0)),Math.max(.01,y1-y0),Math.max(.01,Math.abs(z1-z0))).toNonIndexed();
      g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);const pa=g.attributes.position,na=g.attributes.normal;let j=1;
      for(let i=0;i<pa.count;i++){if(i%6===0)j=.93+r()*.12;const K=top&&na.getY(i)>.5?top:k;pos.push(pa.getX(i),pa.getY(i),pa.getZ(i));nor.push(na.getX(i),na.getY(i),na.getZ(i));col.push(K[0]*j,K[1]*j,K[2]*j);}g.dispose();};
    const roadNear=(s,v)=>{const [x,z]=P(s,v);const ri=roadInfo(x+X,z+Z,true);return ri&&ri.d<ROAD_HALF+2.2;};
    const stairV=v=>{const m=Math.round(v/T.G);return Math.abs(v-m*T.G)<TERR.STAIR_HW+.15;};
    const gH=(s,v)=>{const [x,z]=P(s,v);return baseH(x+X,z+Z);};
    const reach=T.R+T.B*.6;
    for(let k=0;k<T.n;k++){const E=T.E[k],F=E-W;
      /* the wall in runs between the stairs' cheeks, each run cut into pieces of 2 m or less */
      const CH=TERR.STAIR_HW-.1+.3,M=Math.ceil(reach/T.G)+1;
      for(let m=-M;m<M;m++){const va=m*T.G+CH,vb=(m+1)*T.G-CH,np=Math.ceil((vb-va)/2);
        for(let p=0;p<np;p++){const v=va+(vb-va)*p/np,v2=va+(vb-va)*(p+1)/np,vm=(v+v2)/2,[mx,mz]=P(E-1,vm);
          if(Math.hypot(mx,mz)>reach||roadNear(E-1,vm)||inPlot(mx+X,mz+Z))continue;
          const lo=Math.min(gH(F-.1,v),gH(F-.1,v2)),hi=Math.max(gH(E+.1,v),gH(E+.1,v2));if(hi-lo<.4)continue;
          box(F,F+.45,v,v2,lo-.5,hi+.9,stone,cope); /* the face and its parapet */
          box(F+.45,E,v,v2,lo-.5,hi+.08,stone,bed); /* the bed behind it, the bank under it */
          const [ax_,az_]=P(F,v),[bx_,bz_]=P(E,v2);
          S.sol.push({cx:X+(ax_+bx_)/2,cz:Z+(az_+bz_)/2,rx:Math.abs(bx_-ax_)/2,rz:Math.abs(bz_-az_)/2,bt:'terrace'});out.walls++;out.segs.push({k,v:+v.toFixed(2),lo:+lo.toFixed(2),hi:+hi.toFixed(2)});}}
      /* the stairs: one where each climbing street meets the edge inside the ring */
      for(let m=-Math.floor(reach/T.G);m<=Math.floor(reach/T.G);m++){const v=m*T.G,[mx,mz]=P(E-T.run/2,v);
        if(Math.hypot(mx,mz)>reach||roadNear(E-T.run/2,v))continue;
        const a=gH(E-T.run-.05,v),b=gH(E+.05,v);if(b-a<.4)continue;
        const n=Math.max(2,Math.round((b-a)/.19)),hw=TERR.STAIR_HW-.1;
        for(let i=0;i<n;i++){const s0=E-T.run+T.run*i/n,s1=E-T.run+T.run*(i+1)/n,y=a+(b-a)*(i+1)/n;box(s0,s1,-hw+v,hw+v,a-.4,y,step);}
        for(const sd of [-1,1]){const v0=v+sd*hw,v1=v+sd*(hw+.3);for(let i=0;i<n;i+=2){const s0=E-T.run+T.run*i/n,s1=Math.min(E,E-T.run+T.run*(i+2)/n),y=a+(b-a)*Math.min(n,i+2)/n;box(s0,s1,Math.min(v0,v1),Math.max(v0,v1),a-.4,y+.55,stone,cope);}
          /* S2810 — and each cheek a solid from where the flight stands 0.5 m over the ground to the wall's face (the wall's own solid above it): a flight is
             taken from its foot or its head, never stepped onto from its side half-way up (a guard on his beat rose 3.1 m in a tick at c6_7_s6) */
          {const s0=E-T.run+T.run*Math.min(1,.5/Math.max(.5,b-a)),s1=E-W;if(s1>s0+.2){const [ax_,az_]=P(s0,Math.min(v0,v1)),[bx_,bz_]=P(s1,Math.max(v0,v1));S.sol.push({cx:X+(ax_+bx_)/2,cz:Z+(az_+bz_)/2,rx:Math.abs(bx_-ax_)/2,rz:Math.abs(bz_-az_)/2,bt:'terrace'});}}}
        out.stairs++;out.flights.push({k,m,a:+a.toFixed(2),b:+b.toFixed(2),n});}}
    if(pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.computeBoundingSphere();
      const m=new THREE.Mesh(g,SETTLE_MAT);m.position.set(X,0,Z);m.castShadow=true;m.receiveShadow=true;m.name='terraces';S.group.add(m);out.tris=pos.length/9;}
    S.terr=out;return out;}
  // S1725 — which of the Gatelands' two ruins a generated ruin is: the monastic ruin (S1715) or the tower house, one in two by its id's hash
function gatelandsRuinKind(id){let h=2166136261;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)%2?'towerhouse':'abbey';}
// S2828 — where a street's polyline crosses the circle of radius rad about (cx,cz), interpolated between its points; null if it never does.
// The gate guards' post (S740's "two in every walled town") was found only at a point within 4 m of the ring, and a road whose points
// step 18 to 20 m across it left a walled town with no guard at all.
function streetRingCross(pts,cx,cz,rad){
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],da=Math.hypot(a.x-cx,a.z-cz)-rad,db=Math.hypot(b.x-cx,b.z-cz)-rad;
    if(da===0)return {x:a.x,z:a.z};if(da*db<0){const t=da/(da-db);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};}}
  return null;
}
function genSettlement(site){
    if(SETTLE.has(site.id)||site.pad<=0)return;
    let r=rngFor(site.c*31+7,site.r*17+3);_townNames=new Set();_twinUsed=new Map();_roleNames=new Set();const _innNames=new Set();if(!site.lordless)try{const ln_=lordFor(site).name;_townNames.add(ln_);_roleNames.add(ln_);}catch(e){} // S248 — the lord's name is his own; the guild heads drawn before him leave it // S172 — names unique within the town where the bank allows
    const reg=site.reg||REGISTER[dominantRegion(site.x,site.z).r.id]||'irish'; // the cell's culture
    const biome=dominantRegion(site.x,site.z).r.biome;
    const [ni,nj]=cellOf(site.x,site.z);const _ts=worldState.towns&&worldState.towns[site.id];const NAT=(_ts&&_ts.flags.occupied!=null&&NATIONS[_ts.occupier])?NATIONS[_ts.occupier]:nationOf(ni,nj); // v80 S129 — an occupied town flies the occupier's colours
    // the nation's house style first; the home island keeps its cultural mix; biome quirks only in villages
    const st=site.kind==='garrison'?STYLE.garrison:site.kind==='city'?(STYLE[NAT.cityStyle]||STYLE.stone):NAT.people==='gatelander'?(biome==='autumn'?STYLE.bavarian:(STYLE[reg]||STYLE.irish)):(STYLE[NAT.style]||STYLE.irish);
    const plan=KIND_PLAN[site.kind]||KIND_PLAN.village;
    const group=new THREE.Group(),sol=[],houses=[],snpcs=[];
    const S={site,group,sol,houses,npcs:snpcs,reg,residents:[],lamps:[],_gates:[],chimneys:[],tundra:biome==='tundra'};_curSettle=S;
    const pad=site.pad;
    const cx=site.x,cz=site.z;
    // S1473 (card F6, #744 C) — a farm alone in the country (loneFarms): the village's farm and nothing round it, its farmer named from its own stream
    if(site.kind==='farm'){r=PKIT.stream('farmer:'+site.id);_curNM=null; /* S1482 — no town's record of names: the last town built's lent its farmer's name to the farm */
      const nm=NAMES[reg]||NAMES.irish;buildFarm(site._farm,()=>pick(r,r()<.5?nm.m:nm.f));if(houses[0])site.name=houses[0].name;
      S.reach=t_reach(sol,site);bakeSettlement(S);sc.add(group);houses.forEach(h=>ZONES.world.houses.push(h));SETTLE.set(site.id,S);return S;}
    if(POI_KINDS.includes(site.kind)){buildPoi(S,site,r);S.reach=t_reach(sol,site);bakeSettlement(S);sc.add(group);houses.forEach(h=>ZONES.world.houses.push(h));if(IMPOSTORS[site.id])IMPOSTORS[site.id].visible=false;SETTLE.set(site.id,S);return S;}
    function addMesh(geo,x,z,ry,solR){
      const m=new THREE.Mesh(geo,SETTLE_MAT);m.position.set(x,worldH(x,z)-.06,z);m.rotation.y=ry||0;m.castShadow=true;m.receiveShadow=true;group.add(m);
      if(geo.userData&&geo.userData.lo){m.userData.lod='hi';const l=new THREE.Mesh(geo.userData.lo,SETTLE_MAT);l.position.copy(m.position);l.rotation.y=m.rotation.y;l.castShadow=true;l.receiveShadow=true;l.userData.lod='lo';group.add(l);} // S194 — its distant copy
      if(solR)sol.push({cx:x,cz:z,rx:solR,rz:solR});
      return m;
    }
    // Layout. Villages: lots along the roads that cross the pad, wide
    // spacing. Towns/cities: a Daggerfall-style street grid aligned to the
    // main road — blocks of lots facing the streets, plaza at the centre,
    // everything inside the wall ring. Every door gets a footpath to the
    // nearest street. `paths` collects ribbon polylines drawn at the end.
    const paths=[];
    const streets=ROADS.filter(rd=>(rd.def.a===site.id||rd.def.b===site.id)&&rd.def.via!=='spur');
    const LOT_STEP=site.kind==='city'?11:plan.rows>1?12:site.kind==='village'?11:14, LAT_GAP=1.2;
    const gridKinds={town:1,city:1,garrison:1,village:1,port:1};
    const useGrid=!!gridKinds[site.kind];
    const inner=plan.walls?pad-12:site.kind==='village'?pad-5:pad-8;   // inside the wall ring
    // main axis from the first road out of the site
    let ax=1,az=0;
    if(streets.length){const rd=streets[0];const far=rd.def.a===site.id?rd.pts[rd.pts.length-1]:rd.pts[0];const dx=far.x-cx,dz=far.z-cz,L=Math.hypot(dx,dz)||1;ax=dx/L;az=dz/L;}
    /* S2793 — a town on terraces (terrSpec, 80) lays its grid on its stack: the main streets climb U, the cross streets run along the
       bands, one a band, so each band holds a street and its two rows of lots (terrOk keeps every lot off an edge's wall and stairs) */
    const TT=site.terr&&window.OG_LOOK==='new'?site.terr:null;if(TT){ax=TT.ux;az=TT.uz;}
    const bx=-az,bz=ax; // perpendicular
    const streetLines=[]; // {px,pz,dx,dz} infinite lines, clipped to the pad
    // S1138 (card F6, Michael's B on #433) — the town is laid out around its church and its keep, on both looks: before a lot is
    // laid, a town's, port's or city's church takes a plot on the square and a keep its bawn's plot at the head of the main street, and
    // the lots, the stalls, the widened houses and the streets keep out of them (a street that runs into one stops at it).
    //   - the church: the kit's church with its west tower, end-on, 8.4 m wide and 27.4 m long (22.6 with two bays where three will not
    //     fit), its tower's face 14 m from the town's heart, its flank 2.8 m off a street through the centre as a lot's front is, a yard
    //     of 4.5 m beside it (2 m until S1232, Michael's B on #464: the six gods' row of seven stands along it, facing the nave) and 3 m
    //     behind; tried along the cross street first (the main road runs along the main street), each way, each side;
    //   - the keep's bawn: 30 m wide and 25 m deep, astride the main street at its far end from the first road, its gate toward the heart;
    //     else at an end of the cross street, else the near end of the main street, drawn in from the ring by 6 m at a time while a road is in it.
    // A plot is { type, x, z, w, d, ry, tx, tz, k, lot }: its rect (with the yard), the way its front faces, and the building's own lot.
    let PLOTS=[];
    const kitPre=new Map(); /* S1143 — a kit piece built at the plan to be measured (the keep), kept for its builder (kitKeep) */
    const plotC=(P,m)=>{const c=Math.cos(P.ry),s_=Math.sin(P.ry),hw=P.w/2+m,hd=P.d/2+m;return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>({x:P.x+u*c+v*s_,z:P.z-u*s_+v*c}));};
    const rectsApart=(a,b,m)=>{const A=plotC(a,m),B=plotC(b,0);for(const P of [A,B])for(let k=0;k<2;k++){const ex=P[k+1].x-P[k].x,ez=P[k+1].z-P[k].z;const pa=A.map(q=>q.x*ex+q.z*ez),pb=B.map(q=>q.x*ex+q.z*ez);if(Math.max(...pa)<Math.min(...pb)||Math.max(...pb)<Math.min(...pa))return true;}return false;};
    function inPlotOf(P,x,z,m){const ex=x-P.x,ez=z-P.z,c=Math.cos(P.ry),s_=Math.sin(P.ry);return Math.abs(ex*c-ez*s_)<P.w/2+m&&Math.abs(ex*s_+ez*c)<P.d/2+m;}
    function inPlot(x,z,m){return PLOTS.some(P=>inPlotOf(P,x,z,m));}
    function terrOk(l,front){if(!TT)return true;let s0=1e9,s1=-1e9;for(const q of plotC(l,0)){const [s]=terrSV(TT,q.x,q.z);s0=Math.min(s0,s);s1=Math.max(s1,s);}
      for(const E of TT.E)if(s0<E+.6&&s1>E-TERR.WALL-.9)return false;
      /* S2797 — and a lot's door (front: a house's lot, not a plot; a plot's steps are its own) steps out on its own band's ground: not onto a stair's flight, a bank or a road's bed climbing through the
         bands (a town on its slope has roads across its stack), each of which stands up to a band's rise off the door's sill */
      if(front&&l.ry!=null){const tx=Math.sin(l.ry),tz=Math.cos(l.ry),h0=worldH(l.x+tx*l.d/2,l.z+tz*l.d/2);
        for(const k of [1.2,2.5,3.5])if(Math.abs(worldH(l.x+tx*(l.d/2+k),l.z+tz*(l.d/2+k))-h0)>.45)return false;}
      return true;}
    const offPlots=(l,m=.6)=>!!l.plot||PLOTS.every(P=>rectsApart(l,P,m)); /* a plot's own building is in it by right */
    function townPlots(vil){const out=[];if(!(vil||site.kind==='town'||site.kind==='city'||site.kind==='port'))return out;
      const h0=heroShops(site),types=h0?h0.map(h=>h.type):plan.shops;
      // a rect in a frame: along u from t0 to t1, across it (v) from a0 to a1, its front toward -u; with ok() over its edges every 1.5 m
      const frame=(ux,uz,vx,vz,t0,t1,a0,a1)=>{const tm=(t0+t1)/2,am=(a0+a1)/2;return {x:cx+ux*tm+vx*am,z:cz+uz*tm+vz*am,w:a1-a0,d:t1-t0,ry:Math.atan2(-ux,-uz),tx:-ux,tz:-uz};};
      const fits=(P,own)=>{const C=plotC(P,0);for(let k=0;k<4;k++){const A=C[k],B=C[(k+1)%4],n=Math.ceil(Math.hypot(B.x-A.x,B.z-A.z)/1.5);for(let j=0;j<n;j++){const x=A.x+(B.x-A.x)*j/n,z=A.z+(B.z-A.z)*j/n;
          if(Math.hypot(x-cx,z-cz)>inner-3)return false;const ri=roadInfo(x,z,true);if(ri&&ri.d<ROAD_HALF+1.2)return false;
          for(const L of streetLines){if(L===own||Math.abs(L.dx*(-P.tz)+L.dz*P.tx)>.5)continue;/* a street across it is cut; one along it must stay 1.6 m off */ if(Math.abs((x-L.px)*(-L.dz)+(z-L.pz)*L.dx)<1.6)return false;}}}
        if(site.quayStart&&Math.hypot(P.x-site.quayStart.x,P.z-site.quayStart.z)<Math.max(P.w,P.d)/2+20)return false;
        if(!terrOk(P))return false; /* S2793 — on one band */
        return out.every(Q=>rectsApart(P,Q,1));};
      const along=(ux,uz)=>streetLines.find(L=>L.px===cx&&L.pz===cz&&Math.abs(L.dx*uz-L.dz*ux)<1e-6)||null; /* the street through the heart along u */
      const dirs=[[bx,bz],[-bx,-bz],[ax,az],[-ax,-az]];
      // S1305 (card F6, Michael's C on #294) — on the new look an Aurennais town's church is the Church of the Weaver (PKIT.au.church, a
      // town's: 14 m a side under the blue dome, its bell tower on the right): about 18.8 by 21 m with its porch, steps and tower, too broad
      // for the nave's plot. It stands at the head of a street through the heart, astride it, the foot of its steps 14 m out (or 18, or 10)
      // and its door on the street's line, so the street runs up to its steps; a yard of 1.5 m round its sides and back. Cross street first.
      // S1329 (OG-113, Michael's C on #439 and his B on #464, the row in the church's yard) — the yard on the church's left (its -x, the
      // tower on its right) is 4.5 m where the plot fits so, and the six gods' row of seven in Aurenne's dress stands along it facing the
      // nave, its middle by the cube's, a walk of 1.2 m inside its railing (lot.gods, kitGods); where 4.5 m will not fit, 1.5 m and no row.
      const AUC=window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&nationOf(ni,nj).people==='aurennais';
      // S1485 (Michael's C on #294) — with vil, an Aurennais village's: the village's church (12 m a side under the limewashed dome, its bell
      // tower on the right; 16.85 by 18.98 m) on the same rule, with the 1.5 m yard and no row of the gods, on ground level to 0.5 m over its
      // own 3×3 (a village's ground is not a town's, and the podium stands on it with no footing), the foot of its steps 14, 10, 12, 16 or 8 m out
      // (a village's ring is 40 m out: 18 will not fit); where none is, the old church on its lot
      if(vil&&!AUC)return out;
      const level=P=>{const c=Math.cos(P.ry),s_=Math.sin(P.ry),h=[];for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){const x=P.x+u*P.w*c+v*P.d*s_,z=P.z-u*P.w*s_+v*P.d*c;h.push(worldH(x,z));}return Math.max(...h)-Math.min(...h)<=.5;}; /* the podium has no footing */
      // S2825 — on a town on terraces (S2793) the church and its yard (about 22.5 m deep) stand on one band, whose clear depth is about 24.5 m: the
      // foot of its steps is tried where a band's lower edge leaves room (15–17 m out when the edges lie half a block off the heart's street, 2–4 when on it)
      if((vil||types.includes('church'))&&AUC){const B=PKIT.au.churchBox(vil?AU_VCH:{rank:'town',w:14,tower:1}),D=+(B.z1-B.z0).toFixed(2),M=1.5,YG=4.5;
        outer:for(const YL of vil?[M]:[YG,M])for(const t0 of vil?[14,10,12,16,8]:TT?[14,18,10,16,15,17,13,19,4,2]:[14,18,10])for(const [ux,uz] of dirs){const vx=-uz,vz=ux,P=frame(ux,uz,vx,vz,t0,t0+D+M,B.x0-YL,B.x1+M);if(!fits(P,along(ux,uz)))continue; /* v is the church's own +x */if(vil&&!level(frame(ux,uz,vx,vz,t0,t0+D,B.x0,B.x1)))continue;
          const lot=Object.assign(frame(ux,uz,vx,vz,t0,t0+D,B.x0,B.x1),{w:+(B.x1-B.x0).toFixed(2),d:D,row:0,street:null,k:-1,plot:'church',au:true,vil:!!vil});
          if(YL===YG){const t=t0+B.z1,a=B.x0-1.35-2.17; /* the cube's middle (the church's z 0); the railing's outer face 1.35 m off the wall (1.2 off its solid) */ lot.gods={x:cx+ux*t+vx*a,z:cz+uz*t+vz*a,ry:Math.atan2(vx,vz),island:'aurenne'};}
          P.type='church';P.lot=lot;out.push(P);break outer;}}
      if(vil)return out;
      if(!AUC&&types.includes('church'))outer:for(const n of [3,2]){const L=PKIT.gl.churchLen(n),W=8.4,YARD=4.5,t0=Math.sqrt(14*14-2.8*2.8);
        for(const [ux,uz] of dirs)for(const sd of [1,-1]){const vx=-uz*sd,vz=ux*sd,P=frame(ux,uz,vx,vz,t0,t0+L+3,2.8,2.8+W+YARD);if(!fits(P,null))continue;
          const t=t0+L/2+.4,a=2.8+W+YARD-.58; /* S1232 — the row of seven: its niches' faces .58 in from the yard's edge, its middle .4 east of the nave's, facing the church */
          const lot=Object.assign(frame(ux,uz,vx,vz,t0,t0+L,2.8,2.8+W),{w:W,d:L,row:0,street:null,k:-1,plot:'church',bays:n,gods:{x:cx+ux*t+vx*a,z:cz+uz*t+vz*a,ry:Math.atan2(-vx,-vz)}});P.type='church';P.lot=lot;out.push(P);break outer;}}
      if(types.includes('castle')){const T=Math.sqrt((inner-3)**2-15*15);
        outer:for(const [ux,uz] of [[-ax,-az],[bx,bz],[-bx,-bz],[ax,az]])for(let t1=T;t1-25>=20;t1-=6){const vx=-uz,vz=ux,P=frame(ux,uz,vx,vz,t1-25,t1,-15,15);if(!fits(P,along(ux,uz)))continue; /* the main street runs into its gate */
          const lot=Object.assign(frame(ux,uz,vx,vz,t1-1-11,t1-1,-7,7),{w:14,d:11,row:0,street:null,k:-2,plot:'castle'});P.type='castle';P.lot=lot;out.push(P);break outer;}}
      // S1959 (card F6, Michael's A on #296: round, galleries, pointed white caps) — on the new look Aurenne's capital (the first Aurennais
      // city in grid order: guestChapelHouse's, the Compact's seat) keeps a plot for the Mages' academy (PKIT.au.academy, pieces.js's of
      // Session 836), the canon's one academy and its white towers (§1.3). Not astride a street as the church is: the roads come in along
      // the capital's streets. Beside a street through the heart, its length along it and its arcade to it, its front 3.2 m off the
      // street's line (else 4.2, else 6), as near the heart as fits; 30 m wide (else 26, else 24 with two towers), a yard of 1.5 m round
      // it, on ground within 1.5 m over its plot (the plinth's footing takes the rest)
      if(AUC&&site.kind==='city'&&PKIT.au&&PKIT.au.academy&&typeof guestChapelHouse==='function'&&(guestChapelHouse()||{}).id===site.id){const M=1.5;
        const level=P=>{const c=Math.cos(P.ry),s_=Math.sin(P.ry),h=[];for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){const x=P.x+u*P.w*c+v*P.d*s_,z=P.z-u*P.w*s_+v*P.d*c;h.push(worldH(x,z));}return Math.max(...h)-Math.min(...h)<=1.5;};
        outer:for(const [w,nt] of [[30,3],[26,3],[24,2]]){const B=PKIT.au.academyBox({w,towers:nt}),D=+(B.z1-B.z0).toFixed(2);
          for(const FR of [3.2,4.2,6])for(let aC=w/2+6;aC<=inner-w/2-4;aC+=1)for(const [sx,sz] of [[ax,az],[-ax,-az],[bx,bz],[-bx,-bz]])for(const sd of [1,-1]){
            const ux=-sz*sd,uz=sx*sd,vx=-uz,vz=ux,vc=(vx*sx+vz*sz)*aC; /* the plot's own +x is (vx,vz), along the street; its middle aC out */
            const P=frame(ux,uz,vx,vz,FR-M,FR+D+M,vc+B.x0-M,vc+B.x1+M);if(!fits(P,along(sx,sz))||!level(P))continue;
            const lot=Object.assign(frame(ux,uz,vx,vz,FR,FR+D,vc+B.x0,vc+B.x1),{w:+(B.x1-B.x0).toFixed(2),d:D,row:0,street:null,k:-5,plot:'academy',acW:w,acTowers:nt,box:B});
            P.type='academy';P.lot=lot;out.push(P);break outer;}}}
      // S1339 (card F6, Michael's A on #411) — on the new look a Gatelands town's, port's or city's first inn is the kit's coaching inn, 17.6
      // by 23 m with its gateway and its yard: it takes a plot beside the main street (else the cross street), its front 2.8 m off the street's
      // line as a lot's is and a yard of 1 m round its sides and back, as far out toward the ring as fits, where the road comes in (the main
      // road's end first, then the far end), and no nearer the heart than 10 m.
      if(types.includes('inn')&&site.kind!=='port'&&window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.coachInn&&nationOf(ni,nj).people==='gatelander'){const W=17.6,D=23,Y=1;
        outer:for(const [sx,sz] of [[ax,az],[-ax,-az],[bx,bz],[-bx,-bz]])for(let a1=inner-4;a1-W-Y>=10;a1-=2)for(const sd of [1,-1]){const ux=-sz*sd,uz=sx*sd,P=frame(ux,uz,sx,sz,2.8,2.8+D+Y,a1-W-Y,a1+Y);
          if(!fits(P,along(sx,sz))||!out.every(Q=>rectsApart(P,Q,1))||!terrOk(P,1))continue; /* S2797 — its gateway on its own band's ground */
          const lot=Object.assign(frame(ux,uz,sx,sz,2.8,2.8+D,a1-W,a1),{w:W,d:D,row:0,street:null,k:-3,plot:'inn'});P.type='inn';P.lot=lot;out.push(P);break outer;}}
      // S1904 (card F6, Michael's A on #475) — on the new look a Gatelands town's, port's or city's market house (PKIT.gl.market, 15 by 8.6 m,
      // the arcade below and the room above by the stair up its east end) stands on the square, after the church, the keep and the inn:
      // beside a street through the heart, its front of five arches to the street 3.2 m off its line, its length along it, the west end's
      // three arches toward the heart and the stair away from it (else the stair toward it); as near the heart as fits, clear of the well,
      // the lord's place and the lamps (a square of 15 m round the heart, the posts at 9 m) and the building sites' row. The plot's rect runs
      // 0.6 m past the stair's parapet and the west kerb (a port's cross streets are 22 m apart: 1 m would not fit between them) and from
      // the front kerb to 1 m behind the eaves; its front is 3.2 m off the street's line, else 4.2 (a street the road runs along).
      if(window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.market&&nationOf(ni,nj).people==='gatelander'){
        const X0=-7.75-.6,X1=8.9+.6,Z0=-4.62-1,Z1=4.55,HD=4.3,MID=(X0+X1)/2,ZM=(Z0+Z1)/2;
        const avoid=[{x:cx,z:cz,w:15,d:15,ry:0},{x:cx+23,z:cz-16,w:24,d:5,ry:0},...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>({x:cx+a*9,z:cz+b*9,w:1,d:1,ry:0}))];
        outer:for(const FR of [3.2,4.2])for(const io of [1,-1])for(let aC=9;aC<=inner-10;aC+=.5)for(const [sx,sz] of [[ax,az],[-ax,-az],[bx,bz],[-bx,-bz]]){
          const nx=sz*io,nz=-sx*io,ry=Math.atan2(-nx,-nz),c=Math.cos(ry),s_=Math.sin(ry),ox=cx+sx*aC+nx*(FR+HD),oz=cz+sz*aC+nz*(FR+HD);
          const P={x:ox+MID*c+ZM*s_,z:oz-MID*s_+ZM*c,w:X1-X0,d:Z1-Z0,ry,tx:-nx,tz:-nz};
          if(!fits(P,null)||!avoid.every(Q=>rectsApart(P,Q,.5))||!terrOk(P,1))continue; /* S2797 — its arcade on its band's ground */
          P.type='market';P.lot={x:ox,z:oz,w:15,d:8.6,ry,tx:-nx,tz:-nz,row:0,street:null,k:-4,plot:'market',stairOut:io===1};out.push(P);break outer;}}
      return out;}
    // (S1485: the town's state read here, before the streets, so a village's plot can ask planLots, below, whether it has a church)
    const TST=(site.kind in BASE_P)?TS(site):null;const burnedV=!!(TST&&TST.flags.burned!=null),sackedV=!!(TST&&TST.flags.sacked!=null),abandonedV=!!(TST&&TST.flags.abandoned!=null);
    const fireOn=typeof LAND!=='undefined'&&LAND.on&&plan.rows>0&&(!TST||lampsLit(site))&&!burnedV&&!abandonedV; /* S3102 — the town's fire by night (townFire*, 82), and no wall lantern at a door it lights */
    if(useGrid){
      const G=TT?TT.G:site.kind==='city'?38:site.kind==='village'?17:site.kind==='port'?22:34; // block size; villages/ports one row per side (S2793: a terraced town's band)
      const nmax=Math.floor((inner-6)/G);
      for(let k=-nmax;k<=nmax;k++){
        streetLines.push({px:cx+bx*k*G,pz:cz+bz*k*G,dx:ax,dz:az});   // streets along the axis
        streetLines.push({px:cx+ax*(k*G+(TT?TT.sO:0)),pz:cz+az*(k*G+(TT?TT.sO:0)),dx:bx,dz:bz});   // cross streets (S2793: on a terraced town's bands)
      }
      PLOTS=townPlots();
      // S1485 — an Aurennais village whose lots give it a church lays the Church of the Weaver's plot (townPlots(true)) before its streets
      // are drawn, as a town does; the lots are then laid round it, and the church keeps its place in the list (planLots, below)
      if(site.kind==='village'){const V=townPlots(true);if(V.length&&planLots(TST?prosperity(site):0,true).shopTypes.includes('church'))PLOTS=V;}
      // draw them (skip the real road's own lines roughly — they overlap harmlessly)
      streetLines.forEach(l=>{
        const half=Math.sqrt(Math.max(0,inner*inner-((l.px-cx)*(l.px-cx)+(l.pz-cz)*(l.pz-cz))));
        if(half<8)return;
        // S193 — where a road already runs along or across the street, the road is the street: the ribbon breaks
        // there rather than doubling it or weaving beside it (the playtest's overlapping patterns)
        let run=[];const flush=()=>{if(run.length>1&&Math.hypot(run[run.length-1].x-run[0].x,run[run.length-1].z-run[0].z)>3)paths.push({w:2.4,pts:[run[0],run[run.length-1]]});run=[];};
        for(let t=-half;t<=half+1e-6;t+=1.5){const x=l.px+l.dx*t,z=l.pz+l.dz*t;const ri=roadInfo(x,z,true);if((ri&&ri.d<ROAD_HALF+1.2+3.5)||inPlot(x,z,1.2))flush();else run.push({x,z});}flush(); /* S1138 — and where a plot stands across it */
      });
      // a perimeter lane every street runs into (no dead ends in a field)
      // (S193: broken where a road crosses it, the road being the way through there)
      {let ring=[];const n=Math.max(48,Math.round(inner/1.5));for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,x=cx+Math.cos(a)*inner,z=cz+Math.sin(a)*inner;const ri=roadInfo(x,z,true);
        if(ri&&ri.d<ROAD_HALF+1.2+1.5){if(ring.length>1)paths.push({w:2.2,pts:ring});ring=[];}else ring.push({x,z});}if(ring.length>1)paths.push({w:2.2,pts:ring});}
    }
    const quayLane=site.kind==='port'?site.quayLane:null; // S618 — the lane to the quay is a road of its own (addQuayLane); the plan below is drawn as if it were not there, so lots and ids stay
    // v80 S243 — the lots as a function of prosperity, so that a house's id follows its lot. A rebuild at another
    // prosperity (fewer lots; the guild halls gone below 60) used to hand every id in the town to another building, and
    // your own house (worldState.owned is keyed by id) with it. Ids are now the lot's place in the town's layout at its
    // starting prosperity with no builds paid for, which is the layout every existing id was given in.
    function planLots(P,withBuilds){const r=rngFor(site.c*31+7,site.r*17+3);const placed=[],lots=[];
      // Candidate lots along a line direction (dx,dz) through (px,pz): both sides.
      function lotsAlong(px_,pz_,dx,dz,extent,latBase,rowsN){
        const nx=-dz,nz=dx;
        for(let t=-extent;t<=extent;t+=LOT_STEP){
          const mx=px_+dx*t,mz=pz_+dz*t;
          if(Math.hypot(mx-cx,mz-cz)>inner)continue;
          for(let row=0;row<rowsN;row++)for(const side of [-1,1]){
            const w=5+Math.floor(r()*3),d=4+Math.floor(r()*3);
            const lat=latBase+LAT_GAP+row*(9.5+LAT_GAP);
            const lx=mx+nx*side*(lat+d/2),lz=mz+nz*side*(lat+d/2);
            const dc=Math.hypot(lx-cx,lz-cz);
            if(dc>inner-4||dc<13)continue;
            const ri=roadInfo(lx,lz,true);if(ri&&ri.d<(ri.seg.tr?roadBlendOf(ri)+1:ROAD_BLEND)+d/2)continue; /* S2810 — a switchback's bed is narrow */
            // keep clear of every street line (grid) — not in an intersection
            let nearStreet=false;
            for(const l of streetLines){const ex=lx-l.px,ez=lz-l.pz;const dist=Math.abs(ex*(-l.dz)+ez*l.dx);if(dist<Math.max(w,d)/2+2.2&&!(Math.abs(l.dx-dx)<1e-6&&Math.abs(l.dz-dz)<1e-6&&Math.abs(ex*(-l.dz)+ez*l.dx-0)<1e-3)){/* different line too close */ if(!(l.px===px_&&l.pz===pz_&&l.dx===dx&&l.dz===dz))nearStreet=true;}}
            if(nearStreet)continue;
            const rad=Math.max(w,d)/2+2.0;
            if(placed.some(p=>Math.hypot(p.x-lx,p.z-lz)<p.rad+rad))continue;
            const ry=Math.atan2(-nx*side,-nz*side);
            if(!offPlots({x:lx,z:lz,w,d,ry},1))continue; /* S1138 — not in the church's or the keep's plot */
            if(!terrOk({x:lx,z:lz,w,d,ry},1))continue; /* S2793 — nor across a terrace's edge */
            placed.push({x:lx,z:lz,rad});
            lots.push({x:lx,z:lz,w,d,ry,tx:-nx*side,tz:-nz*side,row,street:{px:px_,pz:pz_,dx,dz},k:lots.length});
          }
        }
      }
      if(useGrid){
        streetLines.forEach(l=>{const half=Math.sqrt(Math.max(0,inner*inner-((l.px-cx)*(l.px-cx)+(l.pz-cz)*(l.pz-cz))));if(half>8)lotsAlong(l.px,l.pz,l.dx,l.dz,half,1.6,plan.rows);});
      } else {
        // villages: lots along the road samples, both sides, wide spacing
        streets.forEach(rd=>{
          const pts=rd.pts;let acc=LOT_STEP;
          for(let i=1;i<pts.length;i++){
            const a=pts[i-1],b=pts[i];const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
            const dc=Math.hypot(mx-cx,mz-cz);if(dc>inner||dc<12){acc=LOT_STEP;continue;}
            acc+=Math.hypot(b.x-a.x,b.z-a.z);if(acc<LOT_STEP)continue;acc=0;
            const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;
            lotsAlong(mx,mz,dx/L,dz/L,0,ROAD_BLEND-1,plan.rows);
          }
        });
      }
      // Ring lots around the plaza if still short.
      const hero0=heroShops(site);
      // S1750 — the floor of two homes over the shops is a town's: a place planned with none (a ruin, a camp, a stone ring) laid two whole
      // houses on its pad, two cottages against the tower house's bawn and inside the cashel. On the new look such a place keeps none, but
      // for a named one's roster (hero0); the stream's draw is made as before
      const want0=Math.max(Math.round((plan.n[0]+Math.floor(r()*(plan.n[1]-plan.n[0]+1)))*(TST?lotFactor(site,P):1)),(hero0?hero0.length:plan.shops.length)+2);
      const want=plan.n[1]===0&&!hero0&&window.OG_LOOK==='new'?0:want0;
      for(let k=0;k<40&&lots.length<want;k++){
        const ang=r()*Math.PI*2,rad0=18+r()*Math.max(8,inner-30);
        const lx=cx+Math.cos(ang)*rad0,lz=cz+Math.sin(ang)*rad0;
        const w=5+Math.floor(r()*3),d=4+Math.floor(r()*3);
        const ri=roadInfo(lx,lz,true);if(ri&&ri.d<(ri.seg.tr?roadBlendOf(ri)+1:ROAD_BLEND)+d/2)continue; /* S2810 — a switchback's bed is narrow */
        let nearStreet=false;for(const l of streetLines){const ex=lx-l.px,ez=lz-l.pz;if(Math.abs(ex*(-l.dz)+ez*l.dx)<Math.max(w,d)/2+2.2)nearStreet=true;}
        if(nearStreet)continue;
        const rad=Math.max(w,d)/2+2.0;
        if(placed.some(p=>Math.hypot(p.x-lx,p.z-lz)<p.rad+rad))continue;
        const tx=(cx-lx),tz=(cz-lz),L=Math.hypot(tx,tz)||1;
        if(!offPlots({x:lx,z:lz,w,d,ry:Math.atan2(tx/L,tz/L)},1)||!terrOk({x:lx,z:lz,w,d,ry:Math.atan2(tx/L,tz/L)}))continue;
        placed.push({x:lx,z:lz,rad});
        lots.push({x:lx,z:lz,w,d,ry:Math.atan2(tx/L,tz/L),tx:tx/L,tz:tz/L,row:0,street:null,k:lots.length});
      }
      lots.sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));
      // Shops: nearest lots to the centre get the shops; hero rosters override.
      const hero=heroShops(site);
      let shopTypes=hero?[...hero.map(h=>h.type),...((site.kind==='town'||site.kind==='city')?['guild_f','guild_m']:[])]:[...plan.shops,...plan.optional.filter(()=>r()<.5),...(plan.late||[])]; // hero towns get guild halls too
      if(TST&&!hero)shopTypes=shopsFor(site,shopTypes,P);
      if(TST&&withBuilds){TST.builds.forEach(b=>{if(!b.done)return;if(b.key==='inn'&&!shopTypes.includes('inn'))shopTypes.push('inn');if(b.key==='chapel'&&!shopTypes.includes('church'))shopTypes.push('church');if(b.key==='guild'&&!shopTypes.includes('guild_f'))shopTypes.push('guild_f');});}
      if(site.kind==='village'&&PLOTS.some(P=>P.type==='church')&&!shopTypes.includes('church'))shopTypes.push('church'); /* S1485 — a village's plot was laid for its church: a later roll keeps it */
      // Size shop lots by type first, then drop any later lot that overlaps an
      // earlier one (shops come first, so churches/keeps keep their room).
      // S1138 — a type with a plot takes it (below): the other lots are sized as if it were not in the list
      const plotAt=PLOTS.map(P=>({P,i:shopTypes.indexOf(P.type)})).filter(q=>q.i>=0).sort((a,b)=>a.i-b.i),sizeTypes=shopTypes.filter((t,i)=>!plotAt.some(q=>q.i===i));
      lots.forEach((lot,i)=>{const t=sizeTypes[i];if(t==='church'){lot.w=Math.max(lot.w,7);lot.d=Math.max(lot.d,9);}else if(t==='castle'){lot.w=14;lot.d=11;}else if(t==='guild_f'||t==='guild_m'){lot.dB=lot.d;lot.w=13;lot.d=11;}}); /* S1275 — dB, the lot's own depth, whose front is its street line at every prosperity */
      const kept=[];
      // S193 — a lot made bigger above (a keep, a guild hall, a church) is checked against the roads again: its corners
      // could reach one (3 of 1,062 buildings in thirty towns stood on a road)
      const lotOnRoad=lot=>{const c=Math.cos(lot.ry),s_=Math.sin(lot.ry);for(let u=-1;u<=1;u+=.5)for(let v=-1;v<=1;v+=.5){const lx=u*lot.w/2,lz=v*lot.d/2;const ri=roadInfo(lot.x+lx*c+lz*s_,lot.z-lx*s_+lz*c,true);if(ri&&ri.d<ROAD_HALF+.6)return true;}return false;};
      lots.forEach(lot=>{const rad=Math.max(lot.w,lot.d)/2+2.0;if(Math.hypot(lot.x-cx,lot.z-cz)>inner-Math.max(lot.w,lot.d)/2-1)return; // whole footprint inside the ring
        if(lot.w*lot.d>60&&lotOnRoad(lot))return;
        if(!offPlots(lot,1)||!terrOk(lot,1))return; /* S1138 — a lot made bigger above may reach a plot (S2793: or an edge) */
        if(kept.some(k=>Math.hypot(k.x-lot.x,k.z-lot.z)<Math.max(k.w,k.d)/2+2.0+rad))return;kept.push(lot);});
      const use=kept.slice(0,Math.max(want,0)); // homes fill whatever the shops don't
      // S1138 — a Gatelands town's guild hall becomes the kit's hall on the new look (S1083, below): where the hall would not stand on its
      // lot for a plot's yard, the guild changes places with the first home whose lot it would stand on. Asked on both looks, so the
      // two lay the town out alike; the question is the hall pass's own (14.4 by 9 m, its front kept, slid by up to 0.7 m).
      if(PLOTS.length&&nationOf(ni,nj).people==='gatelander'&&(site.kind==='town'||site.kind==='city')){
        const near=(l,own)=>{let m=1e9;for(const q of plotC(l,0)){m=Math.min(m,inner-1-Math.hypot(q.x-cx,q.z-cz));const ri=roadInfo(q.x,q.z,true);if(ri)m=Math.min(m,ri.d-ROAD_HALF-1.2);
            for(const L of streetLines){if(own&&L.px===own.px&&L.pz===own.pz&&L.dx===own.dx&&L.dz===own.dz)continue;m=Math.min(m,Math.abs((q.x-L.px)*(-L.dz)+(q.z-L.pz)*L.dx)-1.6);}}return m;};
        const hallFits=l=>{const sh=(l.d-9)/2,m0=Math.min(0,near(l,l.street));for(const sl of [0,.35,-.35,.7,-.7]){const h=Object.assign({},l,{w:14.4,d:9,x:l.x+l.tx*sh+l.tz*sl,z:l.z+l.tz*sh-l.tx*sl});
            if(near(h,l.street)>=m0-1e-6&&use.every(u=>u===l||rectsApart(h,Object.assign({},u,{w:u.w+1.2,d:u.d+1.2}),.6))&&offPlots(h))return true;}return false;};
        sizeTypes.forEach((t,i)=>{if((t!=='guild_f'&&t!=='guild_m')||i>=use.length||hallFits(use[i]))return;const j=use.findIndex((l,k)=>k>=sizeTypes.length&&hallFits(l));if(j>0){const q=use[i];use[i]=use[j];use[j]=q;}});}
      // ports: the shipwright gets its own lot at the quay head, door toward the quay
      if(site.kind==='port'&&site.quayStart){const si=shopTypes.indexOf('shipwright');const sd=shoreDir(site);
        if(si>=0&&sd){const q=site.quayStart;const lx=site.shipwrightLot?site.shipwrightLot.x:q.x-sd.dx*9-sd.dz*11,lz=site.shipwrightLot?site.shipwrightLot.z:q.z-sd.dz*9+sd.dx*11;const tx=-(-sd.dz),tz=-(sd.dx);
          const lot={x:lx,z:lz,w:7,d:6,ry:Math.atan2(tx,tz),tx,tz,row:0,street:null,two:true,k:'sw'};
          shopTypes.splice(si,1);shopTypes.unshift('shipwright');use.unshift(lot);}}
      // S1320 (card F9, Michael's 1 A and 2 B on #602) — on the new look an Aurennais port's first inn is Aurenne's tavern with its rooms,
      // on its own lot across the quay head from the shipwright (site.tavernLot, padded when the cell loaded): the lot's front is the
      // terrace's gate toward the town, 9.8 m across the tavern's width, 14.1 m from its back wall to the terrace's quay wall. A lot it
      // would stand on gives way (a shop's swaps with the last home that is clear of it, a home's is let go)
      if(site.tavernLot&&window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.tavern&&nationOf(ni,nj).people==='aurennais'&&site.kind in KIT_SITE){ /* the kit's own test, below */const ii=shopTypes.indexOf('inn'),T=site.tavernLot;
        if(ii>=0){const lot={x:T.x,z:T.z,w:14.1,d:9.8,ry:Math.atan2(T.N.x,T.N.z),tx:T.N.x,tz:T.N.z,row:0,street:null,two:true,k:'tv'},off=u=>rectsApart(lot,u,.6);
          const nS=shopTypes.length-PLOTS.filter(P=>shopTypes.includes(P.type)).length /* the shops' lots so far: a plot's goes in below */;
          shopTypes.splice(ii,1);shopTypes.unshift('inn');use.unshift(lot); /* as the shipwright's: the lots after it each pass one place on */
          for(let k=1;k<nS&&k<use.length;k++){if(off(use[k]))continue;let j=use.length-1;while(j>=nS&&!off(use[j]))j--;if(j<nS)break;const q=use[k];use[k]=use[j];use[j]=q;}
          for(let k=use.length-1;k>=nS;k--)if(!off(use[k]))use.splice(k,1);}}
      PLOTS.map(P=>({P,i:shopTypes.indexOf(P.type)})).filter(q=>q.i>=0).sort((a,b)=>a.i-b.i).forEach(({P,i})=>use.splice(Math.min(i,use.length),0,Object.assign({},P.lot))); /* S1138 — the church and the keep on their plots, at their places in the list (after the shipwright's, which moves it) */
      return {r,use,shopTypes,hero,lots};}
    const PL=planLots(TST?prosperity(site):0,true);const use=PL.use,shopTypes=PL.shopTypes,hero=PL.hero;r=PL.r;
    {const base=TST?planLots(baseProsperity(site),false).use:use;const at=new Map();base.forEach((l,i)=>at.set(l.k,i));
      const idOf=l=>{l.n=at.has(l.k)?at.get(l.k):1000+(typeof l.k==='number'?l.k:0);return `g_${site.id}_${l.n}`;};
      // every lot this build could use, in order; your own house is never dropped for want of lots nor given to a shop
      const all=PL.lots;all.forEach(l=>l.id=idOf(l));use.forEach(l=>l.id=idOf(l));
      const mine=l=>ownedHouse(l.id);
      all.forEach(l=>{if(mine(l)&&!use.some(u=>u.k===l.k)&&!use.some(u=>Math.hypot(u.x-l.x,u.z-l.z)<Math.max(u.w,u.d)/2+2+Math.max(l.w,l.d)/2+2))use.push(l);});
      const nS=shopTypes.length;for(let i=0;i<Math.min(nS,use.length);i++){if(!mine(use[i]))continue;const j=use.findIndex((u,k)=>k>=nS&&!mine(u));if(j<0)break;const o=use[i];use[i]=use[j];use.splice(j,1);use.push(o);}}
    // S1065 (card F6, Michael's C on #396) — on the new look a Gatelander settlement's lots are widened to whole bays of the
    // kit's plans (PKIT.gl.BAYS): a village's homes and shops are cottages, a town's, port's or city's homes townhouses and its
    // shops merchants' houses. A lot keeps its centre, its depth, its place in the town and so its id; it grows along the street
    // from 5–7 m toward 6–10 m, a bay at a time, and gives a bay back while it would come within 1.2 m of another lot, a road,
    // a cross street or the ring. Churches, keeps, inns, the shipwright and the foreign quarter keep their size (a guild hall takes the kit's, below).
    // (window.OG_KIT_TOWNS=false keeps the old towns on the new look: tests/lookpair sets it to compare the renderers alone)
    if(window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&['gatelander','markman','aurennais'].includes(nationOf(ni,nj).people)&&site.kind in KIT_SITE){
      const MK=nationOf(ni,nj).people==='markman',AU=nationOf(ni,nj).people==='aurennais',town=KIT_SITE[site.kind]==='town',G=PKIT.gl,corners=(l,m)=>{const c=Math.cos(l.ry),s_=Math.sin(l.ry),hw=l.w/2+m,hd=l.d/2+m;return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>({x:l.x+u*c+v*s_,z:l.z-u*s_+v*c}));};
      const apart=(a,b)=>{const A=corners(a,.6),B=corners(b,.6);for(const P of [A,B])for(let k=0;k<2;k++){const ax=P[k+1].x-P[k].x,az=P[k+1].z-P[k].z;const pr=Q=>Q.map(q=>q.x*ax+q.z*az);const pa=pr(A),pb=pr(B);if(Math.max(...pa)<Math.min(...pb)||Math.max(...pb)<Math.min(...pa))return true;}return false;};
      const clear=(l,own)=>{const C=corners(l,0);for(const q of C){if(Math.hypot(q.x-cx,q.z-cz)>inner-1)return false;const ri=roadInfo(q.x,q.z,true);if(ri&&ri.d<ROAD_HALF+1.2)return false;
          for(const L of streetLines){if(own&&L.px===own.px&&L.pz===own.pz&&L.dx===own.dx&&L.dz===own.dz)continue;if(Math.abs((q.x-L.px)*(-L.dz)+(q.z-L.pz)*L.dx)<1.6)return false;}}
        for(const u of use)if(u!==l&&!apart(l,u))return false;return offPlots(l);}; /* S1138 — nor into a plot's yard */
      // S1083 (card F6, Michael's C on #352) — a town's guild hall is the kit's guild hall, 14.4 by 9 m: the lot takes the plan's size
      // with its front kept on the street line (the centre moves back toward the street by what the depth gives up), so its door, id
      // and steward stay where they were. A lot with no room for the wider front keeps the old hall.
      // A guild lot often stood nearer a road or a street than a widened house may (the old builder's 13 by 11 m): it takes the hall
      // if it comes no nearer to one than it was and stays clear of every other lot, slid along its front by up to the 0.7 m it grows
      // at each end if that clears a street beside it (kit.slide, which its door moves by too).
      const near=(l,own)=>{let m=1e9;for(const q of corners(l,0)){m=Math.min(m,inner-1-Math.hypot(q.x-cx,q.z-cz));const ri=roadInfo(q.x,q.z,true);if(ri)m=Math.min(m,ri.d-ROAD_HALF-1.2);
          for(const L of streetLines){if(own&&L.px===own.px&&L.pz===own.pz&&L.dx===own.dx&&L.dz===own.dz)continue;m=Math.min(m,Math.abs((q.x-L.px)*(-L.dz)+(q.z-L.pz)*L.dx)-1.6);}}return m;};
      // S1286 (card F6, Michael's C on #277 and A on #285) — a Markish settlement's homes and shops are the kit's halls (PKIT.mk.hall), their
      // gables to the street, roofed by PKIT.mk.lot keyed by the town and the lot's id: two in three dark shingle, one in three dry turf on
      // the poorer, smaller hall. The lot becomes the hall's footing and its stone steps (1.8 m out from the door, 3.35 under a porch), its
      // front kept on the street line, so the door's place, the id and the resident stay where they were and you knock at the steps' foot.
      // The prototype's halls run 8.5 to 14.5 m deep; a town's rows stand 10.7 m apart, so a hall is as deep as fits, down to 6.5 m, and as
      // wide as fits, down to 5.6 m. Churches, keeps, guild halls, inns, the shipwright and the foreign quarter keep the old builder.
      // S1287 (Michael's B on #259) — an Aurennais settlement's the same way, with the kit's house (PKIT.au.house) by PKIT.au.lot: two in
      // three flat-roofed behind a parapet, one in three Roman under a hipped pantile roof, an arcade on the wider. The lot is its plinth, the
      // outside stair up the side wall where it has one, and before the front its pot (0.71 m out) or its arcade (2.46 m); 5.4 m wide or
      // more, 5 m deep or more. A stair or an arcade that will not fit is left off before the house gives way to the old one.
      // S1288 (card F9, Michael's A on #321 and #588) — a Markish inn is the alehall: outside the kit's hall under shingle with its porch
      // and carved gables, no chimney (the long hearth smokes through the louver), as large as fits up to the prototype's 10 by 18 m and no
      // smaller than 7 by 10; inside always PKIT.mk.alehall at 10 by 18 (buildKitAlehall), its six places on the wall benches let by the
      // keeper's bench lines (lot.kit.alehall, which innBench reads). An inn lot with no room for the hall keeps the old inn and its rooms.
      // S1305 — an Aurennais town's church on its plot is the Church of the Weaver (the plot was laid for it, so it fits by construction)
      // S1485 — a village's on its plot is the village's church (lot.kit.o, at rank 'village')
      if(AU)use.forEach((lot,i)=>{if(shopTypes[i]==='church'&&lot.plot==='church'&&lot.au){lot.kit=lot.vil?{kind:'aurchapel',o:AU_VCH,w0:lot.w,d0:lot.d}:{kind:'aurchurch',w0:lot.w,d0:lot.d};if(lot.kit.kind==='aurchurch'&&site.kind==='port')lot.kit.towerK=1.7;}}); /* S3013 (Michael's C on #2418) — a port's church raises its bell tower ×1.7 to a campanile (about 42 m over its podium); its plot, its place and its door as before (the shaft 0.43 m wider into its 1.5 m yard) */
      // S1320 — the tavern's lot (planLots, above) is the tavern's ground: the kit builds it whole (kitAurTavern)
      if(AU)use.forEach((lot,i)=>{if(lot.k==='tv'&&shopTypes[i]==='inn')lot.kit={kind:'aurtavern',w0:lot.w,d0:lot.d};});
      // S1419 (card F6, Michael's A on #329 and #318; OG-115) — the better quarter: an Aurennais town's or port's courtyard house, a city's two
      // (PKIT.au.courtyard, 15 by 15 m, its plinth 0.08 m round and its door step 0.45 m before the front). It takes the home's lot nearest the
      // heart where it stands with its front on that lot's street line, slid along it by up to 3 m: clear of the ring, every road, every other
      // street, every plot, every shop and every kit lot, its own 1.8 m apron clear too, and on ground level to 0.2 m (its plinth is 0.24). The homes it would stand on, up to four and never your
      // own, are let go; the lot keeps its id and its resident. Kept off the quay as the houses are.
      if(AU&&town){const S0=15,E=[.08,.45,.08,.08],nS=shopTypes.length,ap=l=>({x:l.x+l.tx*.9,z:l.z+l.tz*.9,w:l.w,d:l.d+1.8,ry:l.ry,tx:l.tx,tz:l.tz});let n=site.kind==='city'?2:1;
        const edgeOk=(l,skip)=>{const C=corners(l,0);for(let j=0;j<4;j++){const A=C[j],B=C[(j+1)%4];for(let s=0;s<=10;s++){const x=A.x+(B.x-A.x)*s/10,z=A.z+(B.z-A.z)*s/10;if(Math.hypot(x-cx,z-cz)>inner-1)return false;const ri=roadInfo(x,z,true);if(ri&&ri.d<ROAD_HALF+1.2)return false;
          for(const L of streetLines){if(L===skip)continue;if(l.street&&L.px===l.street.px&&L.pz===l.street.pz&&L.dx===l.street.dx&&L.dz===l.street.dz)continue;if(Math.abs((x-L.px)*(-L.dz)+(z-L.pz)*L.dx)<1.6)return false;}}}
          {const ri=roadInfo(l.x,l.z,true);if(ri&&ri.d<ROAD_HALF+1.2)return false;}
          {const y0=worldH(l.x,l.z);for(const q of [...C,...C.map((q,j)=>({x:(q.x+C[(j+1)%4].x)/2,z:(q.z+C[(j+1)%4].z)/2}))])if(Math.abs(worldH(q.x,q.z)-y0)>.2)return false;} /* on the level: its plinth is 0.24 m */
          return offPlots(l);};
        const order=use.map((l,i)=>i).filter(i=>i>=nS).sort((p,q)=>Math.hypot(use[p].x-cx,use[p].z-cz)-Math.hypot(use[q].x-cx,use[q].z-cz));
        // S2856 (Michael's A on #2236) — on a town on terraces (S2793) no lot behind a street has the house's 15.5 m before the bank (about 11 m),
        // so it takes a whole block of its band: its front on a climbing street's line as a lot's is (2.8 m off it), its middle on the band's
        // cross street (slid along the climbing street by up to 3 m), and the cross street stops 1.2 m short of each side, a dead end each way,
        // as a street stops at a plot. Clear of the ring, the roads, every other street, the plots and the quay as above, on its band's ground
        // (terrOk) and level to 0.2 m. The homes it stands on (up to ten, every one a plain home, never your own) are let go but the nearest,
        // whose lot it takes, with its id and its resident; nearest the heart first.
        if(TT){const D=S0+E[0]+E[1],W=S0+.16,same=(L,dx,dz)=>Math.abs(L.dx-dx)<1e-6&&Math.abs(L.dz-dz)<1e-6,ups=streetLines.filter(L=>same(L,ax,az)),xs=streetLines.filter(L=>same(L,bx,bz)),cand=[];
          for(const L of ups)for(const C of xs){const t=(C.px-L.px)*ax+(C.pz-L.pz)*az,nx=-az,nz=ax;
            for(const sd of [-1,1]){const x=L.px+ax*t+nx*sd*(2.8+D/2),z=L.pz+az*t+nz*sd*(2.8+D/2);cand.push({L,C,x,z,ry:Math.atan2(-nx*sd,-nz*sd),tx:-nx*sd,tz:-nz*sd,h:Math.hypot(x-cx,z-cz)});}}
          cand.sort((p,q)=>p.h-q.h);
          for(const q of cand){if(n<=0)break;if(site.kind==='port'&&site.quayStart&&Math.hypot(q.x-site.quayStart.x,q.z-site.quayStart.z)<34)continue;let got=null;
            for(const sl of [0,1,-1,2,-2,3,-3]){const lot={x:q.x+ax*sl,z:q.z+az*sl,w:W,d:D,ry:q.ry,tx:q.tx,tz:q.tz,street:{px:q.L.px,pz:q.L.pz,dx:q.L.dx,dz:q.L.dz}};
              if(!edgeOk(lot,q.C)||!terrOk(lot,1))continue;const A=ap(lot),g=[];let ok=true;
              for(let j=0;j<use.length&&ok;j++){const u=use[j];if(apart(lot,u)&&apart(A,u))continue;if(j>=nS&&!u.kit&&!u.plot&&typeof u.k==='number'&&!ownedHouse(u.id))g.push(u);else ok=false;}
              if(ok&&g.length&&g.length<=10){got={lot,g};break;}}
            if(!got)continue;const {lot:P,g}=got;g.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));const lot=g[0];
            const w0=lot.w,d0=lot.d;Object.assign(lot,{x:P.x,z:P.z,w:W,d:D,ry:P.ry,tx:P.tx,tz:P.tz,street:P.street,row:0});delete lot.dB;
            lot.kit={kind:'aurcourt',ext:E,w0,d0,slide:0,shell:`${site.id}:court:${lot.n}`,block:true};lot.two=true;for(const u of g.slice(1))use.splice(use.indexOf(u),1);n--;
            {const C=q.C,sc=(P.x-C.px)*C.dx+(P.z-C.pz)*C.dz,c0=sc-D/2-1.2,c1=sc+D/2+1.2,on=p=>Math.abs((p.x-C.px)*(-C.dz)+(p.z-C.pz)*C.dx)<.05,at=s=>({x:C.px+C.dx*s,z:C.pz+C.dz*s});
              for(let i=paths.length-1;i>=0;i--){const pt=paths[i];if(pt.w!==2.4||pt.pts.length!==2||!on(pt.pts[0])||!on(pt.pts[1]))continue;
                const sa=(pt.pts[0].x-C.px)*C.dx+(pt.pts[0].z-C.pz)*C.dz,sb=(pt.pts[1].x-C.px)*C.dx+(pt.pts[1].z-C.pz)*C.dz,lo=Math.min(sa,sb),hi=Math.max(sa,sb);if(hi<=c0||lo>=c1)continue;
                const keep=[];if(c0-lo>3)keep.push({w:2.4,pts:[at(lo),at(c0)]});if(hi-c1>3)keep.push({w:2.4,pts:[at(c1),at(hi)]});paths.splice(i,1,...keep);}}}}
        if(!TT)for(const i of order){if(n<=0)break;const lot=use[i];if(!lot||lot.kit||lot.plot||typeof lot.k!=='number'||ownedHouse(lot.id)||(site.kind==='port'&&site.quayStart&&Math.hypot(lot.x-site.quayStart.x,lot.z-site.quayStart.z)<34))continue;
          const w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,W=S0+.16,D=S0+E[0]+E[1],sh=(d0-D)/2;let go=null;lot.w=W;lot.d=D;
          for(const sl of [0,1,-1,2,-2,3,-3]){lot.x=x0+lot.tx*sh+lot.tz*sl;lot.z=z0+lot.tz*sh-lot.tx*sl;if(!edgeOk(lot))continue;const A=ap(lot),g=[];let ok=true;
            for(let j=0;j<use.length&&ok;j++){const u=use[j];if(u===lot||(apart(lot,u)&&apart(A,u)))continue;if(j>=nS&&!u.kit&&!u.plot&&typeof u.k==='number'&&!ownedHouse(u.id))g.push(u);else ok=false;}
            if(ok&&g.length<=4){go=g;break;}}
          if(!go){lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;continue;}
          lot.kit={kind:'aurcourt',ext:E,w0,d0,slide:0,shell:`${site.id}:court:${lot.n}`};lot.two=true;for(const u of go)use.splice(use.indexOf(u),1);n--;}}
      if(MK||AU){const mkLater=[];use.forEach((lot,i)=>{const t=shopTypes[i]||null,inn=MK&&t==='inn';if(t&&!KIT_SHOPS.has(t)&&!inn)return;if(lot.kit&&lot.kit.kind==='aurcourt')return;if(lot.k==='sw'||(site.kind==='port'&&site.quayStart&&Math.hypot(lot.x-site.quayStart.x,lot.z-site.quayStart.z)<34))return;
        const o1=(MK?PKIT.mk:PKIT.au).lot(site.id,lot.n).o,o0=inn?Object.assign({},o1,{roof:'shingle',porch:true,chimney:false,carve:true,w:10,d:18}):o1,w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,W0=inn?7:MK?5.6:5.4,D0=inn?10:MK?6.5:5;
        // what stands round the house, by side: [back, front, the -x side, the +x side]
        const ext=o=>MK?[.15,o.porch?3.35:1.8,.15,.15]:[.08,o.kind==='tile'&&o.arcade?2.46:.71,o.stair&&o.kind!=='tile'?.95:.08,.08];
        const vars=MK?(o0.porch?[o0,{...o0,porch:false}]:[o0]):[o0,...(o0.stair?[{...o0,stair:false}]:[]),...(o0.arcade?[{...o0,arcade:false}]:[])];
        // an apron of 1.8 m before the front is kept clear of every other lot, and this lot of every other kit house's apron, so no door looks onto a wall
        const ap=l=>({x:l.x+l.tx*.9,z:l.z+l.tz*.9,w:l.w,d:l.d+1.8,ry:l.ry,tx:l.tx,tz:l.tz}),apK=u=>u.kit&&(u.kit.kind==='markhall'||u.kit.kind==='marktown'||u.kit.kind==='aurhouse'||u.kit.kind==='aurcourt');
        const fit=(w,d,E)=>{const D=d+E[0]+E[1],sh=(d0-D)/2;lot.w=w+E[2]+E[3];lot.d=D;lot.x=x0+lot.tx*sh;lot.z=z0+lot.tz*sh;if(!clear(lot,lot.street))return false;const A=ap(lot);
          return use.every(u=>u===lot||(apart(A,u)&&!(apK(u)&&!apart(lot,ap(u)))));};
        // the widest that fits at the least depth, then the deepest at that width (each halved to within 5 cm: a house that fits fits smaller)
        const most=(lo,hi,ok)=>{if(ok(hi))return hi;while(hi-lo>.05){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m;}return Math.floor(lo*100)/100;};
        // S1865 (card F9; Michael's A on #303 and on the kit in every interior; OG-043) — an Aurennais smithy (the 'weapon' shop) is the
        // smithy of rooms.js (Session 931) where it fits whole: pieces.js's Roman house of one storey, 7.2 by 6 m under hipped pantile with
        // its arcade before the front, the forge's flue up through the roof at the back left corner; its wall and door the street's draw.
        // Inside it is the smith's shop (kitAurSmithy). A lot with no room for it takes PKIT.au.lot's house as before.
        if(AU&&t==='weapon'){const S={kind:'tile',w:7.2,d:6,two:false,arcade:true,pointed:false},E=ext(S);if(fit(S.w,S.d,E)){lot.kit={kind:'aurhouse',o:S,ext:E,w0,d0,smithy:true,shell:`${site.id}:windows:${lot.n}`};return;}}
        // S1894 (card F9; Michael's A on #303 and on the kit in every interior; OG-043, OG-114, OG-133) — an Aurennais apothecary (the
        // 'potion' shop) is the apothecary of rooms.js (Session 938) where it fits whole: the smithy's Roman house, 7.2 by 6 m under hipped
        // pantile with its arcade, the still's flue up through the roof at the back right corner. Inside it is the shop of glass (kitAurApothecary).
        if(AU&&t==='potion'){const S={kind:'tile',w:7.2,d:6,two:false,arcade:true,pointed:false},E=ext(S);if(fit(S.w,S.d,E)){lot.kit={kind:'aurhouse',o:S,ext:E,w0,d0,apothecary:true,shell:`${site.id}:windows:${lot.n}`};return;}}
        // S1869 (card F9; Michael's A on #303 and on the kit in every interior; OG-043) — a Markish smithy (the 'weapon' shop) is the smithy
        // of rooms.js (Session 930) where it fits whole: pieces.js's Mark hall of 6.4 by 9 m under shingle, carved, no chimney but the smoke
        // louver on the ridge over the forge; with its porch where that fits too, else without. Its wall the lot's, drawn from the street's
        // stream. Inside it is the smith's hall (kitMarkSmithy). A lot with no room for it takes PKIT.mk.lot's hall as before.
        if(MK&&t==='weapon')for(const porch of [true,false]){const S={roof:'shingle',w:6.4,d:9,porch,chimney:false,carve:true,wall:o1.wall},E=ext(S);if(fit(S.w,S.d,E)){lot.kit={kind:'markhall',o:S,ext:E,w0,d0,stoop:E[1],smithy:true,shell:`${site.id}:windows:${lot.n}`};return;}}
        // S1881 (card F9; Michael's A on #303 and on the kit in every interior; OG-043, OG-133) — a Markish apothecary (the 'potion' shop)
        // is the healer's hall of rooms.js (Session 937) where it fits whole: the smithy's hall, 6.4 by 9 m under shingle, carved, no
        // chimney but the louver over the long hearth; with its porch where that fits too. Inside it is the healer's hall (kitMarkApothecary).
        if(MK&&t==='potion')for(const porch of [true,false]){const S={roof:'shingle',w:6.4,d:9,porch,chimney:false,carve:true,wall:o1.wall},E=ext(S);if(fit(S.w,S.d,E)){lot.kit={kind:'markhall',o:S,ext:E,w0,d0,stoop:E[1],apothecary:true,shell:`${site.id}:windows:${lot.n}`};return;}}
        // S2303 (card F9; Michael's A on #1632; OG-043, OG-115) — a Markish goods shop, armourer or barber ('misc', 'armor', 'barber') is the
        // trader's hall of rooms.js (Session 2290) where it fits whole: the smithy's hall, 6.4 by 9 m under shingle, carved, no chimney but the
        // louver over the long hearth; with its porch where that fits too. Inside it is the trader's hall (kitMarkTrader). A lot with no room
        // for it takes PKIT.mk.lot's hall, or the town house (S2003), as before.
        if(MK&&(t==='misc'||t==='armor'||t==='barber'))for(const porch of [true,false]){const S={roof:'shingle',w:6.4,d:9,porch,chimney:false,carve:true,wall:o1.wall},E=ext(S);if(fit(S.w,S.d,E)){lot.kit={kind:'markhall',o:S,ext:E,w0,d0,stoop:E[1],trader:t,shell:`${site.id}:windows:${lot.n}`};return;}}
        for(const v of vars){const E=ext(v);if(!fit(W0,D0,E))continue;const w=most(W0,v.w,q=>fit(q,D0,E)),d=most(D0,v.d,q=>fit(w,q,E));
          if(!fit(w,d,E))continue;
          // S2328 (card F9; Michael's A on #1662 and on #1666; OG-043, OG-115) — a Markish goods shop, armourer or barber whose lot took no
          // 6.4 by 9 m hall but takes one of 6.8 by 6.8 m or more is the trader's hall short (rooms.js's Session 2310), and a weaponsmith's of
          // 6.0 by 6.55 m or more the smith's hall at the lot's size (Session 2312): under shingle, carved, no chimney but the louver, as the
          // drawn halls are, at the hall's fitted size held to what the prototypes check (8.4 by 7.9 m at most). Inside, kitMarkTrader and
          // kitMarkSmithy at that size.
          if(MK){const tr=t==='misc'||t==='armor'||t==='barber',sm=t==='weapon';if((tr&&w>=6.8&&d>=6.8)||(sm&&w>=6.0&&d>=6.55)){const S={roof:'shingle',w:Math.min(w,8.4),d:Math.min(d,7.9),porch:!!v.porch,chimney:false,carve:true,wall:o1.wall};
            lot.kit={kind:'markhall',o:S,ext:E,w0,d0,stoop:E[1],shell:`${site.id}:windows:${lot.n}`};if(tr)lot.kit.trader=t;else lot.kit.smithy=true;return;}}
          const o=Object.assign({},v,{w,d});
          // S2802 (Michael's C on #2110, its B half; S2725's prototype) — an Aurennais port rises toward its middle: a two-storey house near
          // the heart takes a third storey (three in four within 0.6 of the ring), and a flat roof clear of a dome a belvedere (one in three
          // within 0.7, one in seven beyond), the pergola given up for it. Drawn from the lot's own stream; the rooms inside are as before.
          if(AU&&site.kind==='port'&&window.OG_LOOK==='new'){const q=PKIT.stream(`${site.id}:storeys:${lot.n}`),f=Math.hypot(lot.x-cx,lot.z-cz)/inner,a=q(),b=q();
            if(o.two&&f<.6&&a<.75)o.storeys=3;
            if(o.kind==='flat'&&!o.dome&&b<(f<.7?.35:.15)){o.belvedere=true;o.pergola=false;}}
          lot.kit={kind:MK?'markhall':'aurhouse',o,ext:E,w0,d0};if(!MK)lot.kit.shell=`${site.id}:windows:${lot.n}`; /* S1831 — the street's stream, which the rooms inside draw their shell from */if(MK)lot.kit.stoop=E[1];if(inn)lot.kit.alehall=true;return;}
        // S2003 (card F6, Michael's C on #1300; OG-034, OG-025) — a Markish home or shop whose lot will not take the hall is the kit's town
        // house (PKIT.mk.townhouse, Session 1986): gable to the street, two storeys jettied 0.4 m, on a low footing with 0.6 m of steps, 4.2 to
        // 6.6 m wide and 3.4 to 7 deep, its front on the lot's street line as the hall's. Its pitch (46 to 58°), its upper storey (2.35 to 2.6 m)
        // and its door's side are drawn from the lot's own stream, so a row of them is not one terrace (the critic, 8 Nov). Not an inn. It is
        // fitted after every lot has had its try at the hall (mkLater), so a town house's lot and its apron never take a hall's place.
        lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;
        if(MK&&!inn)mkLater.push(()=>{const E=[.12,.6,.12,.12];if(fit(4.2,3.4,E)){const w=most(4.2,6.6,q=>fit(q,3.4,E)),d=most(3.4,7,q=>fit(w,q,E));
          if(fit(w,d,E)){const q=PKIT.stream(`${site.id}:townhouse:${lot.n}`),o={w,d,wall:o1.wall,chimney:!!o1.chimney,pitch:+(46+q()*12).toFixed(1),h2:+(2.7+q()*.2).toFixed(2),side:q()<.5?-1:1};
            lot.kit={kind:'marktown',o,ext:E,w0,d0,stoop:E[1],shell:`${site.id}:windows:${lot.n}`};return;}}
          lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;});});
        for(const f of mkLater)f();
      /* S3013 (Michael's C on #2418; S3008's prototype, OG-061) — an Aurennais port rises in towers: of its flat-roofed houses with no dome, 6.4 m
         or more a side, off the waterfront (on a terraced port band 1 or higher, else 0.3 of the ring from the heart or more), about one in four
         and never fewer than two take a merchant's tower, those whose own roll (keyed by the town and the lot) is lowest, never two within 14 m: a
         square shaft at the roof's back corner, 18 to 30 m to its cornice over the lot's ground, under a loggia, a little blue dome or merlons; the
         belvedere and the pergola given up for it. The house, its door, its room and its resident are as before */
      if(AU&&site.kind==='port'&&window.OG_LOOK==='new'){const C=[];for(const lot of use){const k=lot.kit,o=k&&k.kind==='aurhouse'&&!k.smithy&&!k.apothecary&&k.o;if(!o||o.kind!=='flat'||o.dome||Math.min(o.w,o.d)<6.4)continue;
          const up=TT?terrBand(TT,terrSV(TT,lot.x,lot.z)[0])>=1:Math.hypot(lot.x-cx,lot.z-cz)/inner>=.3;if(!up)continue;const q=PKIT.stream(`${site.id}:tower:${lot.n}`);C.push({lot,o,q,roll:q()});}
        C.sort((a,b)=>a.roll-b.roll);const want=Math.max(2,Math.round(C.length/4)),at=[];
        for(const c of C){if(at.length>=want)break;const {lot,o,q}=c;if(!at.every(p=>Math.hypot(p.x-lot.x,p.z-lot.z)>=14))continue;const m=Math.min(o.w,o.d);
          o.tower={s:+Math.min(4.4,m*.55).toFixed(2),h:+(18+q()*12).toFixed(1),head:['loggia','dome','merlons'][Math.floor(q()*3)],key:`${site.id}:tower:${lot.n}`};o.belvedere=false;o.pergola=false;at.push({x:lot.x,z:lot.z});}}}
      else{
      // S1275 — its front goes first on the lot's own street line (dB: planLots grew a guild's lot to 13 by 11 m about its centre, which
      // brought that front 2.5–3 m nearer the street), so the hall stands where the house a poorer town puts on the lot stands, and the
      // lot's footprint no longer jumps with the town's fortunes (tests/placesave); where it will not fit there, on the grown lot's front.
      if(town)use.forEach((lot,i)=>{const t=shopTypes[i];if(t!=='guild_f'&&t!=='guild_m')return;const P=G.PLANS.guildhall(),w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,m0=Math.min(0,near(lot,lot.street));
        lot.w=P.w;lot.d=P.d;for(const dF of [...new Set([lot.dB||d0,d0])]){const sh=(dF-P.d)/2;for(const sl of [0,.35,-.35,.7,-.7]){lot.x=x0+lot.tx*sh+lot.tz*sl;lot.z=z0+lot.tz*sh-lot.tx*sl;
          if(near(lot,lot.street)>=m0-1e-6&&use.every(u=>u===lot||apart(lot,u))&&offPlots(lot)){lot.kit={kind:'guildhall',guild:t==='guild_m'?'mages':'fighters',w0,d0,slide:sl};return;}}}
        lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;});
      // S1855 (card F9, Michael's A on the kit in every interior; OG-043) — a Gatelands smithy (the 'weapon' shop, whose room is the
      // forge: smithForge) is the kit's forge (Session 929), 8.4 by 6 m of bare rubble under slate with its cart door open, in a town or a
      // village: as a guild hall, its front kept on the lot's street line, no nearer a road or street than the lot was, clear of every other
      // lot and plot, slid along its front by up to 0.7 m. It goes before the bays, so a widened house never takes its room; a lot with no
      // room for it takes the bays as before.
      use.forEach((lot,i)=>{if(shopTypes[i]!=='weapon'||lot.k==='sw'||(site.kind==='port'&&site.quayStart&&Math.hypot(lot.x-site.quayStart.x,lot.z-site.quayStart.z)<34))return;const P=G.PLANS.forge(),w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,m0=Math.min(0,near(lot,lot.street));
        lot.w=P.w;lot.d=P.d;const sh=(d0-P.d)/2;for(const sl of [0,.35,-.35,.7,-.7]){lot.x=x0+lot.tx*sh+lot.tz*sl;lot.z=z0+lot.tz*sh-lot.tx*sl;
          if(near(lot,lot.street)>=m0-1e-6&&use.every(u=>u===lot||apart(lot,u))&&offPlots(lot)){lot.kit={kind:'forge',w0,d0,slide:sl};return;}}
        lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;});
      // S1876 (card F9; OG-043, OG-133) — a Gatelands village's apothecary (the 'potion' shop) is the prototype's apothecary (Session
      // 936): the kit's cottage as drawn, 9.6 by 5.4 m under thatch, gabled, painted green, placed as the forge is. A town's keeps its
      // merchant's house; a lot with no room for it takes the bays as before.
      if(!town)use.forEach((lot,i)=>{if(shopTypes[i]!=='potion'||lot.kit||lot.k==='sw'||(site.kind==='port'&&site.quayStart&&Math.hypot(lot.x-site.quayStart.x,lot.z-site.quayStart.z)<34))return;const P=G.PLANS.cottage({hip:false}),w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,m0=Math.min(0,near(lot,lot.street));
        lot.w=P.w;lot.d=P.d;const sh=(d0-P.d)/2;for(const sl of [0,.35,-.35,.7,-.7]){lot.x=x0+lot.tx*sh+lot.tz*sl;lot.z=z0+lot.tz*sh-lot.tx*sl;
          if(near(lot,lot.street)>=m0-1e-6&&use.every(u=>u===lot||apart(lot,u))&&offPlots(lot)){lot.kit={kind:'apothecary',w0,d0,slide:sl};return;}}
        lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;});
      // (S1138: the bays after the guild halls, so a widened house never takes the room a hall needs)
      use.forEach((lot,i)=>{const t=shopTypes[i]||null;if(t&&!KIT_SHOPS.has(t))return;if(lot.kit&&(lot.kit.kind==='forge'||lot.kit.kind==='apothecary'))return;if(lot.k==='sw'||(site.kind==='port'&&site.quayStart&&Math.hypot(lot.x-site.quayStart.x,lot.z-site.quayStart.z)<34))return;
        let kind=!town?'cottage':t?'merchant':'townhouse';const w0=lot.w,start=k=>{const B=G.BAYS[k];return Math.max(k==='townhouse'?3:B.min,Math.min(B.max,Math.round((6+(w0-5)*2-2*B.end)/B.bay)));};let n=start(kind);const lo=kind==='townhouse'?3:G.BAYS[kind].min; /* the nearest whole bays to 6, 8 or 10 m */
        for(;;){for(;n>=lo;n--){lot.w=G.bayWidth(kind,n);if(clear(lot,lot.street))break;}if(n>=lo||kind!=='merchant')break;kind='townhouse';n=start(kind);} /* a shop with no room for three bays of shop front is a townhouse's front */
        if(n<lo){for(n=lo-1;n>=G.BAYS[kind].min;n--){lot.w=G.bayWidth(kind,n);if(clear(lot,lot.street))break;}}
        if(n<G.BAYS[kind].min){lot.w=w0;return;}
        lot.kit={kind,bays:n,w0};});
      // S1086 (card F6, Michael's 1 A on #320) — a village's or an outpost's inn is the kit's farmhouse, "a house that takes guests":
      // three bays (10.5 by 6.2 m), or two (7.4 m) where three will not fit, its front kept on the street line as a guild hall's is and
      // slid along it by up to 0.6 m. A town's inn waits for the coaching inn, a piece of its own; a lot with no room keeps the old inn.
      if(!town)use.forEach((lot,i)=>{if(shopTypes[i]!=='inn')return;const w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,m0=Math.min(0,near(lot,lot.street));
        for(const n of [3,2]){const P=G.bayPlan('farmhouse',n),sh=(d0-P.d)/2;lot.w=P.w;lot.d=P.d;
          for(const sl of [0,.3,-.3,.6,-.6]){lot.x=x0+lot.tx*sh+lot.tz*sl;lot.z=z0+lot.tz*sh-lot.tx*sl;
            if(near(lot,lot.street)>=m0-1e-6&&use.every(u=>u===lot||apart(lot,u))&&offPlots(lot)){lot.kit={kind:'farmhouse',bays:n,inn:true,w0,d0,slide:sl};return;}}}
        lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;});
      // S1127 (card F6, Michael's B on #410) — a town's church is the kit's church with a west tower, 8.4 m wide and 27.4 m from the
      // tower's face to the chancel's gable (22.6 with a nave of two bays). It is tried end-on, the tower's door to the street, then
      // side-on along the street with a south door, at three bays and then two; its front kept on the street line, slid along it by up
      // to 3 m, no nearer a road or a street than the lot was and clear of every other lot. A lot with no room for it keeps the old church.
      if(town)use.forEach((lot,i)=>{if(shopTypes[i]!=='church')return;if(lot.plot==='church'){lot.kit={kind:'church',bays:lot.bays,side:false,w0:lot.w,d0:lot.d,slide:0};return;} /* S1138 — on its plot it fits by construction */
        const w0=lot.w,d0=lot.d,x0=lot.x,z0=lot.z,m0=Math.min(0,near(lot,lot.street));
        for(const [bays,side] of [[3,false],[3,true],[2,false],[2,true]]){const L=G.churchLen(bays),W=side?L:8.4,D=side?8.4:L,sh=(d0-D)/2;lot.w=W;lot.d=D;
          for(const sl of [0,.5,-.5,1,-1,2,-2,3,-3]){lot.x=x0+lot.tx*sh+lot.tz*sl;lot.z=z0+lot.tz*sh-lot.tx*sl;
            if(near(lot,lot.street)>=m0-1e-6&&use.every(u=>u===lot||apart(lot,u))&&offPlots(lot)){lot.kit={kind:'church',bays,side,w0,d0,slide:sl};return;}}}
        lot.w=w0;lot.d=d0;lot.x=x0;lot.z=z0;});
      // S1339 (card F6, Michael's A on #411) — a town's or city's first inn on its plot (townPlots) is the kit's coaching inn (PKIT.gl.coachInn):
      // the plot's lot is the whole, 17.6 by 23 m, so the yard is held while the houses after it grow (below); only then is the lot the inn's
      // own front, 12.6 by 9 m (its solid, door and room), and kit.at the whole's middle, which kitCoachInn builds from.
      const CI={iu:-2.5,iv:7,iw:12.6,id:9}; /* the inn's middle from the whole's, along its front and toward it; its own width and depth */
      if(town)use.forEach((lot,i)=>{if(shopTypes[i]==='inn'&&lot.plot==='inn')lot.kit={kind:'coachinn',w0:lot.w,d0:lot.d};}); /* on its plot it fits by construction */
      // S1143 (card F6, Michael's B on #416) — a city's keep on its plot is the kit's tower house in its bawn (PKIT.gl.keep 'bawn'),
      // the bawn centred on the plot (with its flankers, 29.7 by 24.6 m in the plot's 30 by 25) and its gate toward the heart. The keep's
      // lot becomes the tower's own footprint (11 by 8.5 m in the bawn's back west corner), so its solid, its door (the tower's) and its
      // steward are the tower's; its id is the plot's, and its room the old keep's (house.w and d stay 14 by 11). The group is built here,
      // once, to measure it, and kept for kitKeep; the footpath runs from the tower's door out through the gate.
      if(town)use.forEach((lot,i)=>{if(shopTypes[i]!=='castle'||lot.plot!=='castle')return;const P=PLOTS.find(q=>q.type==='castle');if(!P)return;
        const K=G.keep({kind:'bawn',r:PKIT.stream(`${site.id}:windows:keep`)}),U=K.userData,B=U.size.bawn,T=U.size.tower;K.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(K);
        const ox=-(bb.min.x+bb.max.x)/2,oz=-(bb.min.z+bb.max.z)/2,c=Math.cos(P.ry),s_=Math.sin(P.ry),Ox=P.x+ox*c+oz*s_,Oz=P.z-ox*s_+oz*c,at=(u,v)=>({x:Ox+u*c+v*s_,z:Oz-u*s_+v*c});
        const tu=-B.w/2+T.w/2,tv=-B.d/2+T.d/2,tc=at(tu,tv),dx=U.towerDoor.x,gx=U.size.gate.x;
        const rr=Math.max(...[[bb.min.x,bb.min.z],[bb.max.x,bb.min.z],[bb.max.x,bb.max.z],[bb.min.x,bb.max.z]].map(([u,v])=>Math.hypot(u-tu,v-tv)));
        kitPre.set(lot,K);lot.kit={kind:'keep',w0:lot.w,d0:lot.d,slide:0,at:{x:Ox,z:Oz},tu,tv,r:rr,bb:[bb.min.x+ox,bb.max.x+ox,bb.min.z+oz,bb.max.z+oz].map(v=>+v.toFixed(2)),path:[at(tu+dx,tv+T.d/2+.3),at(gx,B.d/2-B.t-.8),at(gx,B.d/2+1.2)]};
        lot.x=tc.x;lot.z=tc.z;lot.w=T.w;lot.d=T.d;});
      // S1126 (card F6, Michael's B on #408) — a town's townhouse or merchant's house grows back into its yard to 8 m deep where the
      // row behind allows, else as deep as fits, in steps of 0.25 m; its front stays on the street line (the centre moves back by half
      // what it gains), so its door, id and resident stay where they were. Last, so no guild hall or inn loses a lot it took.
      if(town)use.forEach(lot=>{const k=lot.kit;if(!k||(k.kind!=='townhouse'&&k.kind!=='merchant'))return;const d0=lot.d,x0=lot.x,z0=lot.z;
        for(let d=8;d>d0+1e-6;d-=.25){const sh=(d0-d)/2;lot.d=d;lot.x=x0+lot.tx*sh;lot.z=z0+lot.tz*sh;if(clear(lot,lot.street)){k.d0=d0;return;}}
        lot.d=d0;lot.x=x0;lot.z=z0;});
      // S1339 — the coaching inn's lot becomes the inn's own footprint, its front where the whole's is (its solid, door and room are the
      // inn's; kit.at is the whole's middle, which kitCoachInn builds from)
      if(town)use.forEach(lot=>{const k=lot.kit;if(!k||k.kind!=='coachinn')return;k.at={x:lot.x,z:lot.z};
        lot.x+=lot.tz*CI.iu+lot.tx*CI.iv;lot.z+=-lot.tx*CI.iu+lot.tz*CI.iv;lot.w=CI.iw;lot.d=CI.id;});}}
    // S1072 (card F6) — a widened lot's house is the kit's plan on its bays, at the lot's depth (PKIT.gl.lot keyed by the town and
    // the lot's id, so its colours, paint and lit windows are the same at every visit). The houses stand in one group at the town's
    // centre, merged at the end into one mesh per material (PKIT.mergeByMaterial), so a town of them is some twenty draws.
    const KIT_TRADE={weapon:'ARMS · BLADES · BOWS',armor:'ARMOUR · MAIL · SHIELDS',potion:'APOTHECARY · HERBS',misc:'GENERAL GOODS',barber:'BARBER · SURGEON'};
    let kitG=null;const kitLo=[],kitLoLit=[],kitLoGlass=[],kitLoMk=[]; /* S3046 — the far copy's lamplit openings (h.lit), one mesh on the lit material; S3067 — a Gatelands window's glass (h.glass), one mesh on the kit's glass */
    /* S2689 — round pieces for the far copy (Aurenne's domes, drums, round towers and caps, the cypresses): a lathe or a cylinder in the
       piece's own frame, smooth-shaded, in the one merged far mesh; from the harbour or a hill the town is its far copy, and its skyline was cubes */
    const kitLoLathe=(pts,n,x,y0,z,mx,col)=>{const g=new THREE.LatheGeometry(pts.map(([a,b])=>new THREE.Vector2(a,b)),n).toNonIndexed();g.translate(x,y0,z);kitLo.push([g,mx,col]);};
    const kitLoCyl=(r0,r1,h,n,x,y0,z,mx,col)=>{const g=new THREE.CylinderGeometry(r1,r0,h,n).toNonIndexed();g.translate(x,y0+h/2,z);kitLo.push([g,mx,col]);};
    /* a hipped roof (Aurenne's Roman houses and the tavern): eaves at y0 over rw by rd, the ridge along the longer side at y0 + rise */
    const kitHip=(rw,rd,y0,rise)=>{const L=rw>=rd,a=Math.min(rw,rd),r_=Math.abs(rw-rd),y1=y0+rise,c=[[-rw,-rd],[rw,-rd],[rw,rd],[-rw,rd]],R=L?[[-r_,0],[r_,0]]:[[0,-r_],[0,r_]],P=[],q=(A,B,C)=>P.push(A,B,C);
      const e=i=>[c[i][0],y0,c[i][1]],t=([x,z])=>[x,y1,z],r0=t(R[0]),r1=t(R[1]);
      if(L){q(e(3),e(2),r1);q(e(3),r1,r0);q(e(1),e(0),r0);q(e(1),r0,r1);q(e(0),e(3),r0);q(e(2),e(1),r1);}else{q(e(2),e(1),r1);q(e(1),r0,r1);q(e(0),e(3),r0);q(e(3),r1,r0);q(e(3),e(2),r1);q(e(1),e(0),r0);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P.flat()),3));g.computeVertexNormals();return g;};
    /* a face's openings as dark quads just proud of the far box (u along the face, y from the plinth's top, the face at depth f) */
    const kitLoHoles=(list,face,f,y0,mx,mir,dc)=>{const dk=new THREE.Color(.17,.16,.17),dr=dc||new THREE.Color(.33,.22,.15);for(const h of list||[]){const ht=h.h-(h.arch?h.w*.22:0),g=new THREE.PlaneGeometry(h.w,ht);const u=mir?-h.x:h.x;
      if(face==='z+'){g.translate(u,y0+h.y+ht/2,f);}else if(face==='z-'){g.rotateY(Math.PI);g.translate(u,y0+h.y+ht/2,-f);}else if(face==='x+'){g.rotateY(Math.PI/2);g.translate(f,y0+h.y+ht/2,-u);}else{g.rotateY(-Math.PI/2);g.translate(-f,y0+h.y+ht/2,u);}
      (h.lit&&!h.door?kitLoLit:h.glass&&!h.door?kitLoGlass:kitLo).push([g.toNonIndexed(),mx,h.door?dr:dk]);g.dispose();}};
    /* S3068 — a Markish house's lamplit windows (markMats().glow) in its far copy: each glow's box, in the house's frame, laid as a quad on the
       far box's nearest face (half-widths hx, hz0 behind and hz1 in front, top) and kept to the walls; one mesh on the glow, which kitWindowsTick lights by the hour */
    const kitLoGlows=(grp,mx,hx,hz0,hz1,top)=>{const G=PKIT.mk.mats().glow,bb=new THREE.Box3(),c=new THREE.Vector3(),sz=new THREE.Vector3(),v=new THREE.Vector3();
      for(const m of grp.children){if(!m.isMesh||m.material!==G)continue;const P=m.geometry.attributes.position; /* merged by material (PKIT.mergeByMaterial): non-indexed, a box's 36 vertices after another's, in the house's frame */
        for(let i0=0;i0+36<=P.count;i0+=36){bb.makeEmpty();for(let i=i0;i<i0+36;i++)bb.expandByPoint(v.fromBufferAttribute(P,i));bb.getCenter(c);bb.getSize(sz);if(bb.max.y>top)continue;
          const ux=Math.abs(c.x)/hx,uz=c.z>=0?c.z/hz1:-c.z/hz0,g=new THREE.PlaneGeometry((ux>uz?sz.z:sz.x)*1.6,sz.y*1.6); /* drawn 1.6 times its size: a 0.6 m window is under a pixel from 150 m, and a lamp's window blooms at a distance */
          if(ux>uz){g.rotateY(c.x>0?Math.PI/2:-Math.PI/2);g.translate(c.x>0?hx+.02:-hx-.02,c.y,c.z);}else{if(c.z<0)g.rotateY(Math.PI);g.translate(c.x,c.y,c.z>=0?hz1+.02:-hz0-.02);}
          kitLoMk.push([g.toNonIndexed(),mx,new THREE.Color(1,1,1)]);g.dispose();}}};
    const kitLoDome=(R,Hd,n,x,y0,z,mx,col)=>{const pts=[];for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push([Math.max(.001,R*Math.cos(a)),Hd*Math.sin(a)]);}kitLoLathe(pts,n,x,y0,z,mx,col);};
    // a gable roof as one prism: eaves at y0 along ±hw (x) and ±hd (z), the ridge at y1 along x, its gables closed (non-indexed, for mergeGeos)
    function kitRoof(hw,hd,y0,y1){const P=[[-hw,y0,hd],[hw,y0,hd],[hw,y1,0],[-hw,y0,hd],[hw,y1,0],[-hw,y1,0],[hw,y0,-hd],[-hw,y0,-hd],[-hw,y1,0],[hw,y0,-hd],[-hw,y1,0],[hw,y1,0],[-hw,y0,-hd],[-hw,y0,hd],[-hw,y1,0],[hw,y0,hd],[hw,y0,-hd],[hw,y1,0]];
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P.flat()),3));g.computeVertexNormals();return g;}
    // S1083 — the guild hall's plan, its lit windows keyed by the town and the lot as a house's are; its door is the great door
    function kitHall(lot){const plan=PKIT.gl.PLANS.guildhall({guild:lot.kit.guild});plan.r=PKIT.stream(`${site.id}:windows:${lot.n}`);plan.doorX=plan.open.front[0].x;return {plan,kind:'guildhall',colour:'stone'};}
    // S1127 — the church with its west tower (PKIT.gl.church, in its lot's frame): its far copy a box for the nave and chancel under one
    // roof prism and a box for the tower; its door the tower's or, side-on, the nave's south door
    function kitChurch(lot){const C=PKIT.gl.church({bays:lot.kit.bays,side:lot.kit.side,r:PKIT.stream(`${site.id}:windows:${lot.n}`)}),U=C.userData,y=worldH(lot.x,lot.z)-.06;
      C.position.set(lot.x-cx,y,lot.z-cz);C.rotation.y=lot.ry;C.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});kitG.add(C);
      const sz=U.size,T=sz.tower,mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(lot.x,y,lot.z),stone=kitLoTone('rubble'); /* S2691 — the kit's tones */
      {const b=new THREE.BoxGeometry(sz.w,sz.eave,sz.d).toNonIndexed();b.translate(0,sz.eave/2,0);kitLo.push([b,mx,stone]);}
      {const r=lot.kit.side?kitRoof(sz.w/2,sz.d/2+.3,sz.eave,sz.eave+4.6):kitRoof(sz.d/2,sz.w/2+.3,sz.eave,sz.eave+4.6);if(!lot.kit.side)r.rotateY(Math.PI/2);kitLo.push([r,mx,kitLoTone('slate')]);}
      {const tx=lot.kit.side?T.at:0,tz=lot.kit.side?0:T.at,hb=T.h-.7,b=new THREE.BoxGeometry(T.s,hb,T.s).toNonIndexed();b.translate(tx,hb/2,tz);kitLo.push([b,mx,stone]);
        const n=4,mw=T.s/(2*n-1); /* S2691 — the parapet's merlons on the far tower's top, so its skyline is the near tower's and not a block */
        for(let i=0;i<n;i++){const u=-T.s/2+mw/2+i*2*mw;for(const [bw,bd,x,z] of [[mw,.5,tx+u,tz+T.s/2-.25],[mw,.5,tx-u,tz-T.s/2+.25],[.5,mw,tx+T.s/2-.25,tz-u],[.5,mw,tx-T.s/2+.25,tz+u]]){const m=new THREE.BoxGeometry(bw,.7,bd).toNonIndexed();m.translate(x,hb+.35,z);kitLo.push([m,mx,stone]);}}}
      lot._kitDoor=U.door;lot._wallH=sz.eave;lot._storeys=1;lot.two=false;lot.kit.tris=U.tris;lot.kit.calls=U.calls;lot.kit.colour='stone';lot.kit.door=U.door+(lot.kit.slide||0);
      if(lot.gods)kitGods(lot.gods);}
    // S1904 (card F6, Michael's A on #475) — the market house on its plot (PKIT.gl.market, pieces.js's Session 1179/1188 as it stands): its
    // walls a solid each between the arches, so the arcade can be walked through end to end and side to side under the beams at 3.0 m;
    // the chimney's pier in the west bays, the four stalls under the arches, the beam's pans and the stair's mass up the east end solids too.
    // The stair is not climbed outside (the world has no footholds): its foot is where the room's door will be (S.market.foot). The far copy
    // is the walls' box, the hipped roof's ridge along its length and the stair's block. S.market keeps where it stands, for the checks.
    // S2226 (Michael's B on #1540; S2222's court): the Gatelands' stocks stand on the square of every town, village and port of the island,
    // 5.5 to 8 m out from its middle, the sitter facing in. The spot is the first of twelve bearings, turned by the town's own stream, clear
    // of the streets, the plots, the well, the lord's place, the lamps, the stalls and the spot the court lets you go (2 m south of the middle).
    // S.stocks keeps where they stand ({x, z, ry, seat}: the bench's middle, for the court to sit you there); two solids, the boards and the bench.
    function kitStocks(){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.stocks||nationAt(cx,cz)!=='gatelands')return;
      const rs=PKIT.stream(`${site.id}:stocks`),a0=rs()*Math.PI*2,rad=5.5+rs()*2.5,keep=[{x:cx+6,z:cz+4,r:2.6},{x:cx+3,z:cz-4,r:2},{x:cx,z:cz+2,r:2},{x:cx,z:cz,r:2.2},...[-1,1].flatMap(a=>[-1,1].map(b=>({x:cx+a*9,z:cz+b*9,r:1.6}))),...(S._stallAt||[]).map(q=>({x:q.x,z:q.z,r:2.8}))];
      let at=null;for(let k=0;k<12&&!at;k++){const a=a0+k*Math.PI/6,x=cx+Math.cos(a)*rad,z=cz+Math.sin(a)*rad;const ry_=Math.atan2(cx-x,cz-z),cr=Math.cos(ry_),sr=Math.sin(ry_),pts=[[0,0],[-1,0],[1,0],[-1,-.6],[1,-.6],[0,.6]].map(([lx,lz])=>[x+lx*cr+lz*sr,z-lx*sr+lz*cr]);if(pts.some(([qx,qz])=>{const ri=roadInfo(qx,qz,true);return ri&&ri.d<ROAD_HALF+1.2||inPlot(qx,qz,1.0);}))continue;if(keep.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+1.2))continue;at={x,z};}
      if(!at)return;const ry=Math.atan2(cx-at.x,cz-at.z),P=PKIT.props.stocks({key:`${site.id}:stocks`}),y=worldH(at.x,at.z)-.06,G=P.group;
      G.position.set(at.x,y,at.z);G.rotation.y=ry;G.userData.noBake=true;G.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});group.add(G);
      const c=Math.cos(ry),s_=Math.sin(ry),W_=lz=>({x:at.x+lz*s_,z:at.z+lz*c});
      {const m=W_(0);sol.push({cx:m.x,cz:m.z,rx:1.0,rz:.12,c,s:s_,h:.99,bt:'wall',stocks:true});}
      {const m=W_(P.seat.z);sol.push({cx:m.x,cz:m.z,rx:.85,rz:.15,c,s:s_,h:.45,bt:'wall',stocks:true});}
      const st=W_(P.seat.z);S.stocks={x:at.x,z:at.z,ry,seat:{x:st.x,z:st.z,y:y+P.seat.y},tris:P.tris,draws:P.draws};}
    // S2331 (Michael's A on #1672) — Riverfair's butts, the town's practice ground all year: the lane buttsLane chose from the cells (82), its
    // mark, the three pegs and, standing at the 30 m peg, the butt with its bales (PKIT.props.butts and .butt, 38-kit.js), each piece on its
    // own ground. The standing butt is its own group, so the contest can lift it while its own butt is moved from end to end (buttsLaneShow).
    // One solid, the stand and the bales behind the face; the stake and the pegs are too thin to stop you. S.butts keeps where it stands.
    function kitButts(){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.butts||typeof buttsLane!=='function')return;
      const L=buttsLane(site);if(!L)return;const y0=worldH(L.x,L.z)-.02,c=Math.cos(L.ry),s_=Math.sin(L.ry),W_=(lx,lz)=>({x:L.x+lx*c+lz*s_,z:L.z-lx*s_+lz*c}),gr=(lx,lz)=>{const q=W_(lx,lz);return worldH(q.x,q.z)-.02-y0;};
      const P=PKIT.props.butts({key:L.id,end:-1,ground:gr}),G=P.group;G.position.set(L.x,y0,L.z);G.rotation.y=L.ry;G.userData.noBake=true;group.add(G);
      const D=BUTTS_ENDS[0],fy=y0+Math.min(gr(-.5,-D),gr(.5,-D),gr(0,-D-.9))+1.2,f=W_(0,-D),B=PKIT.props.butt(),BG=B.group;BG.position.set(f.x,fy,f.z);BG.rotation.y=L.ry;BG.userData.noBake=true;group.add(BG);
      const m=W_(0,-D-1.25),BS={cx:m.x,cz:m.z,rx:1.1,rz:.7,c,s:s_,h:1.95,bt:'wall',butts:true};sol.push(BS); /* from 0.55 m behind the face (the solid test pads a solid by 0.3 m), so an arrow meets the face first */
      S.butts={id:L.id,x:L.x,z:L.z,dx:L.dx,dz:L.dz,ry:L.ry,y:y0,face:{x:f.x,y:fy,z:f.z},lane:G,butt:BG,sol:BS,tris:P.tris+B.tris,draws:P.draws+B.draws};}
    function kitMarket(L){const G=PKIT.gl.market({r:PKIT.stream(`${site.id}:market`)}),U=G.userData,c=Math.cos(L.ry),s_=Math.sin(L.ry),y=worldH(L.x,L.z)-.06;
      if(!kitG){kitG=new THREE.Group();kitG.name='kit houses';kitG.position.set(cx,0,cz);kitG.userData.noBake=true;group.add(kitG);}
      G.position.set(L.x-cx,y,L.z-cz);G.rotation.y=L.ry;G.traverse(o=>{if(o.isMesh){o.castShadow=o.name!=='dark';o.receiveShadow=true;}});kitG.add(G);
      const W_=(lx,lz)=>({x:L.x+lx*c+lz*s_,z:L.z-lx*s_+lz*c}),sols=[],put=(x0,x1,z0,z1,h)=>{if(x1-x0<.02||z1-z0<.02)return;const m=W_((x0+x1)/2,(z0+z1)/2),q={cx:m.x,cz:m.z,rx:(x1-x0)/2,rz:(z1-z0)/2,c,s:s_,h,bt:'wall',market:true};sol.push(q);sols.push(q);};
      const sz=U.size,w=sz.w,d=sz.d,t=U.arcade.t,hw=w/2,hd=d/2,piers=(ops,half)=>{const cut=ops.map(o=>[o.x-o.w/2,o.x+o.w/2]).sort((a,b)=>a[0]-b[0]),out=[];let a=-half;for(const [p,q] of cut){out.push([a,p]);a=q;}out.push([a,half]);return out;};
      for(const [a,b] of piers(U.arcade.front,hw)){put(a,b,hd-t,hd,sz.eave);put(a,b,-hd,-hd+t,sz.eave);} /* the front and the back: the same five arches */
      for(const [a,b] of piers(U.arcade.end,hd))put(-hw,-hw+t,a,b,sz.eave); /* the west end's three (symmetric about its middle) */
      put(hw-t,hw,-hd,hd,sz.eave); /* the east end, whole */
      if(U.pier)put(U.pier.x0,U.pier.x1,U.pier.z0,U.pier.z1,U.pier.y1);
      for(const [x,z,len,f] of [[-4.2,1.8,2.2,1],[4.2,1.8,2.2,1],[-4.2,-1.8,2.2,-1],[4.6,-1.8,1.8,-1]])put(x-len/2,x+len/2,f>0?z-.4:z-1.05,f>0?z+1.05:z+.4,.9); /* the stalls and their sacks */
      put(-1.1,1.1,-.3,.3,2.3);put(1.2,1.6,.3,.7,.35); /* the beam's pans and the weight-stone */
      /* S1912 — the stair is climbed from the square: its parapet and the landing's end wall are solids, the flight and the landing one world
         platform (marketStairPlat), so you walk up from its foot to the room's door on the landing */
      const St=U.stair;if(St){put(St.landing.x1,St.landing.x1+.3,St.landing.z0,St.foot[1],St.landing.y+1);put(St.landing.x0,St.landing.x1+.3,St.landing.z0-.3,St.landing.z0,St.landing.y+1);}
      const mx=new THREE.Matrix4().makeRotationY(L.ry).setPosition(L.x,y,L.z),lime=new THREE.Color(.86,.84,.79);
      {const b=new THREE.BoxGeometry(w,sz.eave,d).toNonIndexed();b.translate(0,sz.eave/2,0);kitLo.push([b,mx,lime]);}
      {const rr=kitRoof(hw+.32,hd+.32,sz.eave,sz.eave+(hd+.32)*Math.tan(32*Math.PI/180));kitLo.push([rr,mx,kitLoTone('slate')]);}
      if(St){const b=new THREE.BoxGeometry(St.width+.3,St.landing.y+1,St.foot[1]-St.landing.z0+.3).toNonIndexed();b.translate(St.landing.x0+(St.width+.3)/2,(St.landing.y+1)/2,(St.foot[1]+St.landing.z0-.3)/2);kitLo.push([b,mx,lime]);}
      const ft=St?W_(St.foot[0],St.foot[1]+.5):null,beam=W_(0,0);
      S.market={id:`${site.id}:market`,x:L.x,z:L.z,y,ry:L.ry,w,d,eave:sz.eave,ridge:sz.ridge,stairOut:!!L.stairOut,foot:ft,beam,tris:U.tris,calls:U.calls,sols,r:Math.hypot(hw+1.5,hd)+.5};
      if(St){{const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].market===site.id)P.splice(i,1);}const P_=marketStairPlat(site.id,L.x,L.z,y,c,s_,St);ZONES.world.platforms.push(P_);S.market.plat=P_;S.market.landing=W_((St.landing.x0+St.landing.x1)/2,St.door.z);}
      /* S1905 — the room upstairs is a house of its own (type 'market', g_<site>_6000, nobody keeps it, never locked); S1912 — its door on the
         landing, where the stair comes up, and you step out onto the landing facing down the flight (PKIT.gl.marketRoom, buildKitMarketRoom) */
      if(St){const D_=W_(St.landing.x0+.15,St.door.z),X_=W_((St.landing.x0+St.landing.x1)/2,St.door.z),h={id:`g_${site.id}_6000`,doorX:D_.x,doorZ:D_.z,doorFace:cardinalFace(c,-s_),exitX:X_.x,exitZ:X_.z,exitYaw:Math.atan2(-s_,-c),
          name:'Market House',keeper:'',type:'market',tagline:'',w,d,two:false,reg:site.reg||'irish',style:'stone',dlg:null,siteKind:site.kind,siteId:site.id,kit:{kind:'market',shell:`${site.id}:market`}};
        houses.push(h);S.market.house=h.id;}}
    // S1232 (card F6, Michael's B on #464) — the six gods' row of seven in the church's yard (PKIT.gl.row): its plinths one solid and
    // each basin one, each niche on its own ground (a row on a slope steps down it), no far copy (it is 2.3 m high); S.gods keeps where it stands, its niches and its basins for the tests
    // S1329 — Aurenne's (at.island): its railing either side of the gate, its two piers and the tithe box solids too
    function kitGods(at){const c=Math.cos(at.ry),s_=Math.sin(at.ry),w=(u,v)=>({x:at.x+u*c+v*s_,z:at.z-u*s_+v*c}),y=worldH(at.x,at.z)-.02,R=PKIT.gl.row({island:at.island,ground:[0,1,2,3,4,5,6].map(i=>{const q=w((i-3)*1.4,-.2);return worldH(q.x,q.z)-.02-y;})}),F=R.foot;
      R.group.position.set(at.x-cx,y,at.z-cz);R.group.rotation.y=at.ry;kitG.add(R.group);
      const box=(x0,x1,z0,z1)=>{const m=w((x0+x1)/2,(z0+z1)/2);sol.push({cx:m.x,cz:m.z,rx:(x1-x0)/2,rz:(z1-z0)/2,c,s:s_,bt:'wall'});};box(F.x0,F.x1,F.z0,F.z1);
      if(R.rail){const L=R.rail;box(L.x0,L.gap-.52,L.z-L.t,L.z+L.t);box(L.gap+.52,L.x1,L.z-L.t,L.z+L.t);R.piers.forEach(q=>box(q.x0,q.x1,q.z0,q.z1));box(R.tithe.x-.2,R.tithe.x+.2,R.tithe.z-.15,R.tithe.z+.15);}
      const niches=R.niches.map(n=>{const b=n.basin&&w(n.basin[0],n.basin[2]),p=w(n.pray[0],n.pray[1]);if(b)sol.push({cx:b.x,cz:b.z,rx:.2,rz:.2,c,s:s_,bt:'wall'});return {god:n.god,dy:n.dy,x:w(n.x,0).x,z:w(n.x,0).z,basin:b&&{x:b.x,y:y+n.basin[1],z:b.z},pray:p};});
      S.gods={x:at.x,z:at.z,ry:at.ry,y,len:R.len,tris:R.tris,draws:R.draws,niches,island:R.island,rail:R.rail};}
    // S1143 — the keep in its bawn (PKIT.gl.keep, measured and kept at the plan): the bawn on the plot, the tower its lot; the bawn's walls,
    // flankers, house and well are solids (the gateway open) that carry no house id, so the map draws them as walls; its far copy a box and
    // a roof prism for the tower and a box for each wall, flanker and the house
    function kitKeep(lot){const K=kitPre.get(lot),U=K.userData,B=U.size.bawn,T=U.size.tower,k=lot.kit,y=worldH(k.at.x,k.at.z)-.06,c=Math.cos(lot.ry),s_=Math.sin(lot.ry);kitPre.delete(lot);
      K.position.set(k.at.x-cx,y,k.at.z-cz);K.rotation.y=lot.ry;K.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});kitG.add(K);
      const mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(k.at.x,y,k.at.z),stone=kitLoTone('rubble'),hw=B.w/2,hd=B.d/2,t=B.t,g=U.size.gate,R=2.25;
      const rects=[[-hw,g.x-g.w/2,hd-t,hd,B.h],[g.x+g.w/2,hw,hd-t,hd,B.h],[-hw,-hw+t,-hd+T.d,hd-t,B.h],[hw-t,hw,-hd,hd-t,B.h],[-hw+T.w,hw,-hd,-hd+t,B.h], /* the walls: the front either side of the gateway, west, east and back */
        ...[-1,1].map(sx=>[sx*(hw-.4)-R,sx*(hw-.4)+R,hd-.4-R,hd-.4+R,6.5]),[hw-t-5.5,hw-t,1.5-6,1.5+6,3.0],[3.1,4.9,-2.9,-1.1,0]]; /* the flankers, the bawn house against the east wall (12 by 5.5 m), the well */
      for(const [u0,u1,v0,v1,h] of rects){const u=(u0+u1)/2,v=(v0+v1)/2;sol.push({cx:k.at.x+u*c+v*s_,cz:k.at.z-u*s_+v*c,rx:(u1-u0)/2,rz:(v1-v0)/2,c,s:s_,bt:'wall'});
        if(h){const b=new THREE.BoxGeometry(u1-u0,h,v1-v0).toNonIndexed();b.translate(u,h/2,v);kitLo.push([b,mx,stone]);}}
      {const b=new THREE.BoxGeometry(T.w,T.walk,T.d).toNonIndexed();b.translate(k.tu,T.walk/2,k.tv);kitLo.push([b,mx,stone]);const rf=kitRoof(T.w/2,T.d/2,T.walk,T.walk+T.d/2*Math.tan(50*Math.PI/180));rf.translate(k.tu,0,k.tv);kitLo.push([rf,mx,kitLoTone('slate')]);}
      lot._kitDoor=U.towerDoor.x;lot._wallH=T.walk;lot._storeys=4;lot.two=true;k.tris=U.tris;k.calls=U.calls;k.colour='stone';k.door=lot._kitDoor;}
    // S1339 — the coaching inn (PKIT.gl.coachInn, as #411 A chose it), its render and paint the street's (PKIT.gl.lot keyed by the town and
    // the lot, so it takes its turn in the street's colours), its lit windows keyed as a house's are. Built at the inn's centre and turned
    // with the lot; solids for the gateway's wall either side of the arch, the yard's two walls, the trough and the stable range; its far
    // copy a box and a roof prism for the inn and for the stables and a box for each wall; smoke from both gable stacks.
    function kitCoachInn(lot){const k=lot.kit,L=PKIT.gl.lot(site.id,lot.n,{kind:'townhouse'}),C=PKIT.gl.coachInn({kind:'three',color:L.colour,paint:L.paint,r:PKIT.stream(`${site.id}:windows:${lot.n}`)}),U=C.userData,Z=U.size;
      const y=worldH(lot.x,lot.z)-.06,c=Math.cos(lot.ry),s_=Math.sin(lot.ry);
      C.position.set(lot.x-cx,y,lot.z-cz);C.rotation.y=lot.ry;C.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});kitG.add(C);
      const I=Z.inn,S_=Z.stables,hw=I.w/2,hd=I.d/2,gt=.6,x1=Z.yard.x1+gt,zB=hd-Z.d,g=Z.gate,mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(lot.x,y,lot.z),stone=new THREE.Color(.62,.60,.56);
      const rects=[[hw,g.x-g.w/2,hd-gt,hd,4.8],[g.x+g.w/2,x1,hd-gt,hd,4.8],[x1-gt,x1,Z.yard.z1,hd-gt,2.6],[-hw,-hw+gt,Z.yard.z1,-hd,2.6],[x1-2.4,x1-gt,-hd-3.35,-hd-2.65,0],[-hw,x1,zB,zB+S_.d,0]]; /* the gateway's wall either side of the arch, the yard's east and west walls, the trough, the stables */
      for(const [u0,u1,v0,v1,h] of rects){const u=(u0+u1)/2,v=(v0+v1)/2;sol.push({cx:lot.x+u*c+v*s_,cz:lot.z-u*s_+v*c,rx:(u1-u0)/2,rz:(v1-v0)/2,c,s:s_,bt:'wall'});
        if(h){const b=new THREE.BoxGeometry(u1-u0,h,v1-v0).toNonIndexed();b.translate(u,h/2,v);kitLo.push([b,mx,stone]);}}
      const wc=PKIT.gl.mats()['w:'+L.colour],slate=kitLoTone('slate');
      {const b=new THREE.BoxGeometry(I.w,I.eave,I.d).toNonIndexed();b.translate(0,I.eave/2,0);kitLo.push([b,mx,wc?kitLoTone('w:'+L.colour):new THREE.Color(.8,.78,.72)],[kitRoof(hw+.2,hd+.25,I.eave,I.ridge),mx,slate]);}
      {const su=(x1-hw)/2,sv=zB+S_.d/2,b=new THREE.BoxGeometry(S_.w,S_.eave,S_.d).toNonIndexed(),rf=kitRoof(S_.w/2+.25,S_.d/2+.3,S_.eave,S_.ridge);b.translate(su,S_.eave/2,sv);rf.translate(su,0,sv);kitLo.push([b,mx,stone],[rf,mx,slate]);}
      for(const gx of [-1,1]){const x=gx*(hw-.36);S.chimneys.push({x:lot.x+x*c,y:y+I.ridge+.85,z:lot.z-x*s_,t:'inn',k:0});}
      lot._kitDoor=0;lot._wallH=I.eave;lot._storeys=3;lot.two=true;k.tris=U.tris;k.calls=U.calls;k.colour=L.colour;k.paint=L.paint;k.door=0;}
    // S1286 — a Markish hall (PKIT.mk.hall, its options PKIT.mk.lot's as fitted above; its lit windows keyed by the town and the lot as a
    // house's are): set back on its lot by its steps, the door at the steps' foot on the gable's middle; its far copy a box for the footing
    // and walls and a prism for the roof, its ridge along the hall; smoke from the chimney or the louver
    function kitMarkHall(lot,type){const k=lot.kit,o=k.o,H=PKIT.mk.hall(o,PKIT.stream(`${site.id}:windows:${lot.n}`)),y=worldH(lot.x,lot.z)-.06,hz=lot.d/2-o.d/2-k.stoop,c=Math.cos(lot.ry),s_=Math.sin(lot.ry);
      H.group.position.set(lot.x+hz*s_-cx,y,lot.z+hz*c-cz);H.group.rotation.y=lot.ry;H.group.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});kitG.add(H.group);
      const eave=H.sill+H.wh,ridge=H.ry0+(o.w/2+H.ov)*Math.tan(H.pitch),turf=o.roof==='turf',mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(lot.x+hz*s_,y,lot.z+hz*c);
      {const b=new THREE.BoxGeometry(o.w+.3,eave,o.d+.3).toNonIndexed();b.translate(0,eave/2,0);kitLo.push([b,mx,PKIT.mk.mats().wall[o.wall].color.clone().multiplyScalar(.5)]);kitLoGlows(H.group,mx,o.w/2+.15,o.d/2+.15,o.d/2+.15,eave);}
      {const r=kitRoof(o.d/2+(turf?.4:.6),o.w/2+H.ov,H.ry0,ridge);r.rotateY(Math.PI/2);kitLo.push([r,mx,new THREE.Color(...(turf?[.42,.36,.24]:[.16,.15,.15]))]);}
      lot._kitDoor=0;lot._wallH=H.wh;lot._storeys=1;lot.two=false;k.tris=H.tris;k.calls=H.draws;k.colour=o.roof; /* S2344 — the wall over its floor, as S1321's: a storey is floor to eaves (was the footing's top to the eaves from the ground) */k.door=0;
      const sm=o.chimney?{u:-o.w/4,v:-o.d*.25,y:ridge+.95}:{u:0,v:-o.d*.15,y:ridge+.6};S.chimneys.push({x:lot.x+sm.u*c+(hz+sm.v)*s_,y:y+sm.y,z:lot.z-sm.u*s_+(hz+sm.v)*c,t:type||'home',k:0});}
    // S2003 — the Markish town house (PKIT.mk.townhouse, its options as fitted above; its lit windows keyed by the town and the lot): set back
    // on its lot by its steps and the footing's 0.12 m, the door its own (off the middle on a gable of 5.2 m or more); its far copy a box for
    // the footing and the walls to the eaves, out over the jetty, and a prism for the roof; smoke from the stack or the louver, as the hall's
    function kitMarkTown(lot,type){const k=lot.kit,o=k.o,E=k.ext,H=PKIT.mk.townhouse(o,PKIT.stream(k.shell)),y=worldH(lot.x,lot.z)-.06,hz=lot.d/2-o.d/2-E[1],c=Math.cos(lot.ry),s_=Math.sin(lot.ry);
      H.group.position.set(lot.x+hz*s_-cx,y,lot.z+hz*c-cz);H.group.rotation.y=lot.ry;H.group.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});kitG.add(H.group);
      const ridge=H.ry0+(o.w/2+H.ov)*Math.tan(H.pitch),J=H.jetty,mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(lot.x+hz*s_,y,lot.z+hz*c);
      {const b=new THREE.BoxGeometry(o.w+.24,H.top,o.d+J+.24).toNonIndexed();b.translate(0,H.top/2,J/2);kitLo.push([b,mx,PKIT.mk.mats().wall[o.wall].color.clone().multiplyScalar(.5)]);kitLoGlows(H.group,mx,o.w/2+.12,o.d/2+.12,o.d/2+J+.12,H.top);}
      {const r=kitRoof((o.d+J)/2+.45,o.w/2+H.ov,H.ry0,ridge);r.rotateY(Math.PI/2);r.translate(0,0,J/2);kitLo.push([r,mx,new THREE.Color(.16,.15,.15)]);}
      lot._kitDoor=+H.door.x.toFixed(3);lot._wallH=+(H.top-H.sill).toFixed(3);lot._storeys=2;lot.two=true;k.tris=H.tris;k.calls=H.draws;k.colour='shingle';k.door=lot._kitDoor;k.ridge=+ridge.toFixed(3);
      const sm=o.chimney?{u:-o.w/4,v:-o.d*.25,y:ridge+.85}:{u:0,v:-o.d*.2,y:ridge+.6};S.chimneys.push({x:lot.x+sm.u*c+(hz+sm.v)*s_,y:y+sm.y,z:lot.z-sm.u*s_+(hz+sm.v)*c,t:type||'home',k:0});}
    // S1287 — an Aurennais house (PKIT.au.house, its options PKIT.au.lot's as fitted above; its own stream keyed by the town and the lot):
    // set back on its lot by its pot or its arcade and aside by its stair, the door its own; its far copy a box for the walls (and the
    // parapet on a flat roof) and, on a Roman house, a prism for the roof; no smoke (a southern house cooks in the yard)
    function kitAurHouse(lot){const k=lot.kit,o=k.o,E=k.ext,H=PKIT.au.house(o,PKIT.stream(`${site.id}:windows:${lot.n}`)),y=worldH(lot.x,lot.z)-.06,c=Math.cos(lot.ry),s_=Math.sin(lot.ry),u=(E[2]-E[3])/2,v=lot.d/2-o.d/2-E[1];
      const X=lot.x+u*c+v*s_,Z=lot.z-u*s_+v*c;H.group.position.set(X-cx,y,Z-cz);H.group.rotation.y=lot.ry;H.group.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});kitG.add(H.group);
      const tile=o.kind==='tile',hgt=tile?H.top+.16:H.top+.57,mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(X,y,Z);
      {const b=new THREE.BoxGeometry(o.w+.16,hgt,o.d+.16).toNonIndexed();b.translate(0,hgt/2,0);kitLo.push([b,mx,new THREE.Color(.86,.82,.72)]);}
      const cream=new THREE.Color(.86,.82,.72),part=(bw,bh,bd,u,y0,v,col)=>{const b=new THREE.BoxGeometry(bw,bh,bd).toNonIndexed();b.translate(u,y0+bh/2,v);kitLo.push([b,mx,col||cream]);};
      if(H.open){const fz=o.d/2+.09,fx=o.w/2+.09;kitLoHoles(H.open.front,'z+',fz,H.yW,mx);kitLoHoles(H.open.back,'z-',fz,H.yW,mx,true);kitLoHoles(H.open.side,'x+',fx,H.yW,mx);kitLoHoles(H.open.west,'x-',fx,H.yW,mx);} /* S2689 — its windows and door, where the near house has them */
      if(!tile){let dc=new THREE.Color(.66,.63,.57);try{dc=PKIT.au.mats().plinth.color.clone();}catch(e){}const g=new THREE.BoxGeometry(o.w-.42,.02,o.d-.42).toNonIndexed();g.translate(0,hgt+.01,0);kitLo.push([g,mx,dc]);} /* S2689 — the flat roof's deck inside the parapet */
      if(o.dome){const R=Math.min(o.w,o.d)*.27,x2=-o.w*.18,z2=-o.d*.1;kitLoCyl(R*1.02,R*1.02,1.0,12,x2,H.top,z2,mx,cream);kitLoDome(R,R*1.08,12,x2,H.top+1.0,z2,mx,o.dome==='blue'?new THREE.Color(.25,.42,.62):cream);} /* the drum and the dome (S2689: round, as the near house's) */
      if(o.belvedere&&!tile){const bw=Math.min(3.2,o.w*.42);part(bw,2.84,bw,(o.dome?1:-1)*(o.w/2-bw/2-.2),H.top,-(o.d/2-bw/2-.2));} /* S2802 — the belvedere, a block to its cornice */
      if(o.tower&&!tile&&!o.belvedere){const T_=o.tower,ts=T_.s,tx=(o.dome?1:-1)*(o.w/2-ts/2-.2),tz=-(o.d/2-ts/2-.2),y0=H.top-.1,ty=Math.max(T_.h,H.top+6),mt=mx.clone().multiply(new THREE.Matrix4().makeTranslation(tx,0,tz)); /* S3013 — the merchant's tower: its shaft, then its head (the loggia's arches dark on four faces, under a parapet or a little blue dome; or the merlons' parapet) */
        part(ts,ty-y0,ts,tx,y0,tz);if(T_.head==='merlons')part(ts+.7,1.7,ts+.7,tx,ty,tz);
        else{part(ts+.1,3.75,ts+.1,tx,ty,tz);const ar=[{x:0,y:0,w:ts-1.3,h:2.8,arch:1}],f=(ts+.1)/2+.01;kitLoHoles(ar,'z+',f,ty,mt);kitLoHoles(ar,'z-',f,ty,mt);kitLoHoles(ar,'x+',f,ty,mt);kitLoHoles(ar,'x-',f,ty,mt);
          if(T_.head==='dome'){const rt=ts*.42;kitLoCyl(rt,rt,.7,10,tx,ty+3.75,tz,mx,cream);kitLoDome(rt,rt*1.15,10,tx,ty+4.45,tz,mx,new THREE.Color(.25,.42,.62));}else part(ts+.5,.7,ts+.5,tx,ty+3.75,tz);}}
      if(tile&&o.arcade){const n=Math.max(3,Math.round(o.w/2.2));part(o.w+.3,2.05+o.w/n/2+.35+H.yW,1.9,0,0,o.d/2+.95);} /* the arcade */
      if(o.stair&&!tile)part(.9,H.top*.6,o.d-.6,-(o.w/2+.5),0,.3); /* the outside stair, its flight as a block of 0.6 of the wall */
      if(tile){const rw=o.w/2+.45,rd=o.d/2+.45;kitLo.push([kitHip(rw,rd,hgt,Math.tan(22*Math.PI/180)*Math.min(rw,rd)),mx,new THREE.Color(.58,.32,.22)]);} /* S2689 — hipped, as the near house's (was a gable) */
      let stk=null;if(k.smithy||k.apothecary){stk=PKIT.au.smithyStack(H,o,!!k.apothecary);const f=stk.flue;part(f.x1-f.x0+.2,f.y1+.28-H.top,f.z1-f.z0+.2,(f.x0+f.x1)/2,H.top,(f.z0+f.z1)/2);
        const fu=(f.x0+f.x1)/2,fv=(f.z0+f.z1)/2;k.stack={x:+(X+fu*c+fv*s_).toFixed(3),z:+(Z-fu*s_+fv*c).toFixed(3),y:+(y+f.y1+.25).toFixed(3)};S.chimneys.push({x:k.stack.x,y:k.stack.y+.1,z:k.stack.z,t:k.apothecary?'potion':'weapon',k:0});} /* S1865 — the smithy's stack, in the far copy a block, and the forge's smoke (the one Aurennais house that smokes); S1894 the apothecary's still's, at the back right */
      lot._kitDoor=+(u+H.doorX).toFixed(3);lot._wallH=+(H.top-H.yW).toFixed(3);lot._storeys=o.storeys||(o.two?2:1); /* S1321 — the wall over its floor, the plinth's top (H.yW, 0.24): a storey is floor to eaves, as SCALE's table measures it */lot.two=!!o.two;k.tris=H.tris+(stk?stk.tris:0);k.calls=H.draws+(stk?2:0);k.colour=o.kind;k.door=lot._kitDoor;}
    // S1419 — the courtyard house (PKIT.au.courtyard, its own stream keyed by the town and the lot), its front on the lot's less the step;
    // its far copy one box to the cornice in its wall's colour (the roof slopes in, under the parapet)
    function kitAurCourt(lot){const k=lot.kit,E=k.ext,H=PKIT.au.courtyard({},PKIT.stream(k.shell)),y=worldH(lot.x,lot.z)-.06,c=Math.cos(lot.ry),s_=Math.sin(lot.ry),u=(E[2]-E[3])/2,v=lot.d/2-H.d/2-E[1];
      const X=lot.x+u*c+v*s_,Z=lot.z-u*s_+v*c;H.group.position.set(X-cx,y,Z-cz);H.group.rotation.y=lot.ry;H.group.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});kitG.add(H.group);
      const wm=H.group.children.find(m=>/^wall:/.test(m.name)),col=wm?wm.material.color.clone().multiplyScalar(.9):new THREE.Color(.86,.82,.72),mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(X,y,Z);
      /* S2689 — its far copy is the near one's shape: the body to the gallery's eaves (the court's floor its top), the four pantile slopes rising
         outward to the parapet, and the parapet's band round them (was one box to the cornice, a flat white roof from every hill) */
      {const yE=H.yE,yA=H.Yr(H.A),E0=H.Rg-.35,hw=H.w/2+.08,hd=H.d/2+.08,P=.4,b=new THREE.BoxGeometry(H.w+.16,yE,H.d+.16).toNonIndexed();b.translate(0,yE/2,0);kitLo.push([b,mx,col]);
        const sl=new THREE.CylinderGeometry(H.A*Math.SQRT2,E0*Math.SQRT2,yA-yE,4,1,true).toNonIndexed(),pp=sl.attributes.position,nn=sl.attributes.normal;
        for(let i=0;i<pp.count;i+=3)for(const A_ of [pp,nn]){const t0=[A_.getX(i+1),A_.getY(i+1),A_.getZ(i+1)];A_.setXYZ(i+1,A_.getX(i+2),A_.getY(i+2),A_.getZ(i+2));A_.setXYZ(i+2,...t0);}
        for(let i=0;i<nn.count;i++)nn.setXYZ(i,-nn.getX(i),-nn.getY(i),-nn.getZ(i)); /* the slopes face up and in: the cylinder's inside, turned */
        sl.rotateY(Math.PI/4);sl.translate(0,(yE+yA)/2,0);kitLo.push([sl,mx,new THREE.Color(.58,.32,.22)]);
        const ph=H.top+.14-yE;for(const [bw,bd,u,v] of [[H.w+.16,P,0,hd-P/2],[H.w+.16,P,0,-hd+P/2],[P,H.d+.16-2*P,hw-P/2,0],[P,H.d+.16-2*P,-hw+P/2,0]]){const q=new THREE.BoxGeometry(bw,ph,bd).toNonIndexed();q.translate(u,yE+ph/2,v);kitLo.push([q,mx,col]);}}
      lot._kitDoor=+u.toFixed(3);lot._wallH=+(2*(H.F1-H.F0)).toFixed(3);lot._storeys=2;lot.two=true;k.tris=H.tris;k.calls=H.draws;k.colour='court';k.door=lot._kitDoor;k.top=+H.top.toFixed(3);}
    // S1959 (card F6, #296 A) — the Mages' academy on its plot (PKIT.au.academy, its own stream keyed by the city), the lot's front its
    // plinth's: in the kit houses' group, so merged by material with the town. Its plinth stands on a footing of its own stone down 2.5 m
    // (the plot's ground is level to 1.5 m), and is a world platform you step up onto; the hall's walls, each tower and the cypresses are
    // solids, the arcade closed (no room: card F9). Its far copy a box for the hall, one for each tower's shaft and one for its cap.
    function kitAcademy(L){const B=L.box,A=PKIT.au.academy({w:L.acW,towers:L.acTowers},PKIT.stream(`${site.id}:academy`)),I=A.inner,c=Math.cos(L.ry),s_=Math.sin(L.ry);
      const u=-(B.x0+B.x1)/2,v=-(B.z0+B.z1)/2,X=L.x+u*c+v*s_,Z=L.z-u*s_+v*c;let y=1e9;for(const [a,b] of [[0,0],[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){const x=L.x+a*L.w*c+b*L.d*s_,z=L.z-a*L.w*s_+b*L.d*c;y=Math.min(y,worldH(x,z));}y-=.06; /* on its lowest corner: the footing never shows its foot */
      if(!kitG){kitG=new THREE.Group();kitG.name='kit houses';kitG.position.set(cx,0,cz);kitG.userData.noBake=true;group.add(kitG);}
      {const f=new THREE.BoxGeometry(I.W+.4,2.5,I.D+3.6);f.translate(0,-1.25+.02,1.6);const m=new THREE.Mesh(f,PKIT.au.mats().plinth);m.name='footing';A.group.add(m);}
      A.group.position.set(X-cx,y,Z-cz);A.group.rotation.y=L.ry;A.group.traverse(m=>{if(m.isMesh){m.castShadow=m.name!=='dark';m.receiveShadow=true;}});kitG.add(A.group);
      const W_=(lx,lz)=>({x:X+lx*c+lz*s_,z:Z-lx*s_+lz*c}),sols=[],put=(lx,lz,hx,hz,h)=>{const m=W_(lx,lz),q={cx:m.x,cz:m.z,rx:hx,rz:hz,c,s:s_,h,bt:'academy'};sol.push(q);sols.push(q);};
      put(0,0,I.W/2+.05,I.D/2+.05,I.pl+I.H+1.2); /* the hall */
      for(const T of I.towers)put(T.x,T.z,T.r*.86,T.r*.86,I.pl+I.H+20); /* each tower's shaft, its box inside the round */
      for(const sx of [-1,1])put(sx*(I.W/2-1.2),I.D/2+2.6,.55,.55,6); /* the cypresses */
      const pl={x0:0,x1:0,z0:0,z1:0,y:y+I.pl,site:site.id,academy:true,inside(wx,wz){const dx=wx-X,dz=wz-Z,lx=dx*c-dz*s_,lz=dx*s_+dz*c;return Math.abs(lx)<=I.W/2+.2&&lz>=-I.D/2-.2&&lz<=I.D/2+3.4;}};
      {const xs=[],zs=[];for(const lx of [-I.W/2-.2,I.W/2+.2])for(const lz of [-I.D/2-.2,I.D/2+3.4]){const m=W_(lx,lz);xs.push(m.x);zs.push(m.z);}pl.x0=Math.min(...xs);pl.x1=Math.max(...xs);pl.z0=Math.min(...zs);pl.z1=Math.max(...zs);}
      ZONES.world.platforms.push(pl);
      const mx=new THREE.Matrix4().makeRotationY(L.ry).setPosition(X,y,Z),lime=new THREE.Color(.92,.9,.84),part=(bw,bh,bd,bx,y0,bz,col)=>{const b=new THREE.BoxGeometry(bw,bh,bd).toNonIndexed();b.translate(bx,y0+bh/2,bz);kitLo.push([b,mx,col||lime]);};
      part(I.W+.4,I.pl+I.H+1.2,I.D,0,0,0);part(I.W+.4,I.pl,3.6,0,0,I.D/2+1.8); /* the hall to its cresting; the plinth's apron */
      {const n=Math.round(I.W/3.4),sp=I.W/n,fr=[],rest=len=>{const hs=[],k=Math.max(1,Math.round(len/4));for(let i=0;i<k;i++){const x=-len/2+(i+.5)*len/k;hs.push({x,y:1.8,w:.8,h:1.6,arch:1},{x,y:6.2,w:1.0,h:2.8,arch:1});}return hs;};
        for(let i=0;i<n;i++){const x=-I.W/2+(i+.5)*sp;fr.push({x,y:0,w:sp-.9,h:4.6,arch:1},{x,y:6.0,w:1.1,h:3.2,arch:1});}
        const lit=(hs,f)=>{if(typeof aurAcademySalt==='function')for(const h of hs)if(h.y>1&&aurLitRoll(h,aurAcademySalt(I.W,f),.5))h.lit=1;return hs;}; /* S3049 — the near academy's lamplit windows, the same roll */
        kitLoHoles(lit(fr,0),'z+',I.D/2+.02,I.pl,mx);kitLoHoles(lit(rest(I.W),1),'z-',I.D/2+.02,I.pl,mx);kitLoHoles(lit(rest(I.D-1.2),2),'x+',I.W/2+.22,I.pl,mx);kitLoHoles(lit(rest(I.D-1.2),3),'x-',I.W/2+.22,I.pl,mx);} /* S2689 — the arcade and the windows, as the kit's (I.T is the wall's .6) */
      I.towers.forEach((T,i)=>{const top=A.towerTops[i],R=T.r/1.06,mid=R>2.4,lR=R*.78,gy=mid?top-1.7-lR-.1-3.55:top-9.35,cy=gy+.15+3.4; /* S2689 — round, as the kit draws them: the shaft, the gallery, the lantern, the white cap or the observatory's dome */
        kitLoCyl(R*1.06,R,gy,14,T.x,0,T.z,mx,lime);kitLoCyl(R+.9,R+.9,1.2,14,T.x,gy-.1,T.z,mx,lime);kitLoCyl(lR,lR,3.4,12,T.x,gy+.15,T.z,mx,lime);
        if(mid)kitLoDome(lR+.1,lR+.1,12,T.x,cy,T.z,mx,lime);else kitLoLathe([[.001,0],[lR+.3,0],[lR+.2,.3],[lR*.45,3.2],[.001,4.6]],12,T.x,cy,T.z,mx,lime);});
      S.academy={id:`${site.id}:academy`,x:X,z:Z,y,ry:L.ry,W:I.W,D:I.D,towers:I.towers.length,tops:A.towerTops,tris:A.tris,draws:A.draws,sols,plat:pl,r:Math.hypot(L.w,L.d)/2+.5,cx:L.x,cz:L.z};
      /* S1963 (card F9) — the library behind the arcade is a house of its own (type 'academy', g_<site>_6100, nobody keeps it, never locked),
         at the drawn size only (30 m, three towers: the capital's): its door at the arcade's arch at x 10 on the apron (the middle one has the
         loggia's bench behind it), and you step out 2 m before it facing the street (PKIT.au.library, buildKitLibrary) */
      if(L.acW===30&&L.acTowers===3&&PKIT.au.library){const ax=A.arches.find(x=>x>9),D_=W_(ax,I.D/2+.9),X_=W_(ax,I.D/2+2.0),h={id:`g_${site.id}_6100`,doorX:D_.x,doorZ:D_.z,doorFace:cardinalFace(s_,c),exitX:X_.x,exitZ:X_.z,exitYaw:Math.atan2(-s_,-c),
          name:'The Academy',keeper:'',type:'academy',tagline:'',w:I.W,d:I.D,two:false,reg:site.reg||'aurenne',style:'aurenne',dlg:null,siteKind:site.kind,siteId:site.id,kit:{kind:'library',shell:`${site.id}:academy`}};
        houses.push(h);S.academy.house=h.id;}}
    // S1305 — the Church of the Weaver (PKIT.au.church, a town's, its own stream keyed by the town), the foot of its steps on the lot's front
    // and its door on the street's line; its far copy a box for the podium and the cube, one for the porch, a block for the drum and
    // the dome, one for the tower and one for its little dome; no smoke
    // (S1485: a village's, lot.kit.o, at 12 m under the limewashed dome, its far copy's dome and the tower's in limewash)
    function kitAurChurch(lot){const o=lot.kit.o||{rank:'town',w:14,tower:1},B=PKIT.au.churchBox(o),oC=lot.kit.towerK?Object.assign({},o,{towerK:lot.kit.towerK}):o,C=PKIT.au.church(oC,PKIT.stream(`${site.id}:church`)),y=worldH(lot.x,lot.z)-.06,c=Math.cos(lot.ry),s_=Math.sin(lot.ry);
      const u=-(B.x0+B.x1)/2,v=-(B.z0+B.z1)/2,X=lot.x+u*c+v*s_,Z=lot.z-u*s_+v*c,I=C.inner;C.group.position.set(X-cx,y,Z-cz);C.group.rotation.y=lot.ry;C.group.traverse(m=>{if(m.isMesh){m.castShadow=m.name!=='dark';m.receiveShadow=true;}});kitG.add(C.group);
      const mx=new THREE.Matrix4().makeRotationY(lot.ry).setPosition(X,y,Z),lime=new THREE.Color(.9,.88,.82),blue=new THREE.Color(.25,.42,.62),part=(bw,bh,bd,bx,y0,bz,col)=>{const b=new THREE.BoxGeometry(bw,bh,bd).toNonIndexed();b.translate(bx,y0+bh/2,bz);kitLo.push([b,mx,col||lime]);};
      const dcol=o.rank==='village'?lime:blue,dark=new THREE.Color(.16,.15,.15),green=new THREE.Color(.17,.25,.15);
      part(I.W+.6,I.top+1.2,I.D+.6,0,0,0);part(I.W+.6,I.pl+4.2+(I.W+.4)/(I.W>16?7:5)/2+.9+.85,4.4,0,0,I.D/2+2.2); /* the cube, the porch */
      {const wi=Math.min(1.5,I.W*.08),tall=[0,1,2].map(i=>({x:-I.W/2+(i+.5)*I.W/3,y:3.2,w:wi,h:I.H*.42,arch:1,lit:1})),f=I.W/2+.31; /* S3049 — lit, as the near church's */kitLoHoles(tall,'z-',f,I.pl,mx);kitLoHoles(tall,'x+',f,I.pl,mx);kitLoHoles(tall,'x-',f,I.pl,mx);
        const n=I.W>16?7:5,sp=(I.W+.4)/n,ar=[];for(let i=0;i<n;i++)ar.push({x:-(I.W+.4)/2+(i+.5)*sp,y:0,w:sp-.55,h:4.2+(sp-.55)/2,arch:1});kitLoHoles(ar,'z+',I.D/2+4.41,I.pl,mx);} /* S2689 — the tall windows and the porch's arches */
      kitLoCyl(I.R*1.03,I.R,I.dh+.4,20,0,I.top,0,mx,lime);kitLoDome(I.R,I.R*1.12,20,0,I.y0+I.dh,0,mx,dcol); /* S2689 — the drum and the dome, round */
      {const s=3.6*(oC.towerK>1?1.12:1),tx=I.W/2+s/2+.4,tz=I.D/2+4.4-s/2-.2,ty=C.towerTop-1.1-1.0-s*.44*1.15,rt=s*.44,bh=4.2,by=ty-bh,e=s/2+.03;
        for(let f=0;f<(o.tower??1);f++){const t_=f?-1:1;part(s,ty,s,t_*tx,0,tz);
          for(const [ox,oz,w_,d_] of [[0,e,1.5,.06],[0,-e,1.5,.06],[e,0,.06,1.5],[-e,0,.06,1.5]])part(w_,3.0,d_,t_*tx+ox,by+.5,tz+oz,dark); /* the belfry's four openings */
          part(s+.5,.4,s+.5,t_*tx,ty,tz);kitLoCyl(rt,rt,.6,12,t_*tx,ty+.4,tz,mx,lime);kitLoDome(rt,rt*1.15,12,t_*tx,ty+1,tz,mx,dcol);}} /* the cornice, the little drum and dome */
      for(const sx of [-1,1])kitLoLathe([[.001,0],[.75,.4],[.8,2.8],[.55,6],[.001,8]],8,sx*(I.W*.275+1.4),.3,I.D/2+4.4+.6+.5,mx,green); /* the cypresses by the steps */
      lot._kitDoor=+u.toFixed(3);lot._wallH=I.top;lot._storeys=1;lot.two=false;lot.kit.tris=C.tris;lot.kit.calls=C.draws;lot.kit.colour='lime';lot.kit.door=lot._kitDoor;lot.kit.r=Math.hypot(lot.w,lot.d)/2;
      if(lot.gods)kitGods(lot.gods);}
    // S1320 (card F9, Michael's 1 A and 2 B on #602) — Aurenne's tavern with its rooms upstairs (PKIT.au.tavern, o.rooms) on the quay: the
    // lot's front is the terrace's gate toward the town (o.gate, the tavern's +x side), the terrace and its vine out over the water
    // (F, the lot's -u), the house's back to the quay. Under the loggia and the terrace a quay wall of the terrace's stone down past the
    // sea floor, so the paving never floats where the shore falls away. The solid is the whole lot; you knock at the gate's step. Its far
    // copy a box for the house, a prism for its pantile roof and a low block for the arcade and the terrace; no smoke
    function kitAurTavern(lot){const F={x:-lot.tz,z:lot.tx},T=PKIT.au.tavern(TAVERN_O,PKIT.stream(`${site.id}:tavern`)),ox=lot.x-F.x*2.95,oz=lot.z-F.z*2.95,y=worldH(ox,oz)-.06,ry=Math.atan2(F.x,F.z);
      T.group.position.set(ox-cx,y,oz-cz);T.group.rotation.y=ry;T.group.traverse(m=>{if(m.isMesh){m.castShadow=!['flame','ember','glow'].includes(m.name);m.receiveShadow=true;}});kitG.add(T.group);
      const tr=T.terrace,w=T.w,d=T.d,top=T.ceil[1]+.22;
      {const g=new THREE.BoxGeometry(w+.2,4.5+tr.y-.4,tr.z1+.25-d/2);g.translate(0,(tr.y-.4-4.5)/2,(d/2+tr.z1+.25)/2);const m=new THREE.Mesh(g,PKIT.au.roomMats().step);m.name='quaywall';m.castShadow=true;m.receiveShadow=true;T.group.add(m);}
      const mx=new THREE.Matrix4().makeRotationY(ry).setPosition(ox,y,oz),cream=new THREE.Color(.86,.82,.72),part=(bw,bh,bd,u,y0,v,col)=>{const b=new THREE.BoxGeometry(bw,bh,bd).toNonIndexed();b.translate(u,y0+bh/2,v);kitLo.push([b,mx,col||cream]);};
      part(w+.16,top+.16,d+.16,0,0,0);part(w+.2,tr.parapet,tr.z1-d/2,0,0,(d/2+tr.z1)/2,new THREE.Color(.84,.80,.72)); /* the house; the loggia and the terrace to the parapet's top */
      {const rw=w/2+.45,rd=d/2+.45;kitLo.push([kitHip(rw,rd,top+.16,Math.tan(22*Math.PI/180)*Math.min(rw,rd)),mx,new THREE.Color(.58,.32,.22)]);} /* S2689 — hipped */
      lot._kitDoor=-4.2;lot._wallH=top;lot._storeys=2;lot.two=true;lot.kit.tris=T.tris+T.shellTris;lot.kit.calls=T.draws+T.shellCalls;lot.kit.colour='tile';lot.kit.door=lot._kitDoor;lot.kit.F=F;}
    // S1948 (card F6, Michael's A on #295) — an Aurennais port's warehouse on the shore beside its quay head (site.warehouseLot, found and
    // stamped flat when the cell loaded, 81's aurWarehouseLot): pieces.js's warehouse as drawn (PKIT.au.civic), its doors and crates to the
    // sea, on a quay wall of the tavern's stone; its own group and far copy (a box and a prism for its pantile roof, S.whLod); the solid its walls. Not built where a road or
    // another solid has come into its footprint since the lot was found.
    function kitWarehouse(L){const c=Math.cos(L.ry),s_=Math.sin(L.ry),hx=L.W/2+.3,hz=L.D/2+.3,at=(u,v)=>[L.x+u*c+v*s_,L.z-u*s_+v*c];
      const hit=(x,z)=>sol.some(q=>{const dx=x-q.cx,dz=z-q.cz;if(q.c!==undefined){const lx=dx*q.c-dz*q.s,lz=dx*q.s+dz*q.c;return Math.abs(lx)<q.rx&&Math.abs(lz)<q.rz;}return Math.abs(dx)<q.rx&&Math.abs(dz)<q.rz;});
      for(let i=0;i<=8;i++)for(let j=0;j<=5;j++){const [x,z]=at(-hx+2*hx*i/8,-hz+(2*hz+L.A)*j/5),ri=roadInfo(x,z,true);if((ri&&ri.d<ROAD_HALF+1)||hit(x,z)){S.warehouse={skipped:true};return;}}
      const B=PKIT.au.civic({kind:'warehouse',w:L.W,d:L.D},PKIT.stream(`${site.id}:warehouse:look`)),y=L.y-.06,G=new THREE.Group();G.name='warehouse';G.userData.noBake=true;
      B.group.position.set(L.x,y,L.z);B.group.rotation.y=L.ry;B.group.traverse(m=>{if(m.isMesh){m.castShadow=m.name!=='dark';m.receiveShadow=true;}});G.add(B.group);group.add(G);
      {const h=y+9,g=new THREE.BoxGeometry(L.W+.6,h,L.D+L.A+.6);g.translate(0,-h/2+.02,L.A/2);const m=new THREE.Mesh(g,PKIT.au.roomMats().step);m.name='quaywall';m.castShadow=true;m.receiveShadow=true;B.group.add(m);} /* its quay wall, down past the sea floor where the shelf falls away */
      const mx=new THREE.Matrix4().makeRotationY(L.ry).setPosition(L.x,y,L.z),top=.5+7.4,run=L.D/2+.5,b=new THREE.BoxGeometry(L.W,top,L.D).toNonIndexed();b.translate(0,top/2,0);
      const lo=new THREE.Mesh(mergeGeos([[b,mx,new THREE.Color(.88,.84,.74)],[kitRoof(L.W/2+.5,run,top-.18,top-.18+Math.tan(20*Math.PI/180)*run),mx,new THREE.Color(.58,.32,.22)]]),VC_MAT);b.dispose();
      lo.name='warehouse far';lo.userData.noBake=true;lo.castShadow=true;lo.receiveShadow=true;lo.visible=false;group.add(lo);
      sol.push({cx:L.x,cz:L.z,rx:L.W/2+.15,rz:L.D/2+.15,c,s:s_,bt:'warehouse'});
      S.warehouse={x:L.x,z:L.z,ry:L.ry,W:L.W,D:L.D,y,tris:B.tris,draws:B.draws,front:B.front};S.whLod={hi:G,lo,x:L.x,z:L.z,r:Math.hypot(L.W,L.D)/2,tris:lo.geometry.attributes.position.count/3};}
    // S1956 (card F6, Michael's A on #295: stepped merlons) — and the Compact's tithe house past the warehouse along the shore (site.titheLot,
    // 81's aurTitheLot), pieces.js's as drawn, its loggia to the sea, its banner the Compact's blue and white; on a quay wall as the warehouse's,
    // its own far copy (a box and the lookout's, S.thLod), its solid its walls; not built where a road or another solid has come into it.
    function kitTithe(L){const c=Math.cos(L.ry),s_=Math.sin(L.ry),hx=L.W/2+.3,hz=L.D/2+.3,at=(u,v)=>[L.x+u*c+v*s_,L.z-u*s_+v*c];
      const hit=(x,z)=>sol.some(q=>{const dx=x-q.cx,dz=z-q.cz;if(q.c!==undefined){const lx=dx*q.c-dz*q.s,lz=dx*q.s+dz*q.c;return Math.abs(lx)<q.rx&&Math.abs(lz)<q.rz;}return Math.abs(dx)<q.rx&&Math.abs(dz)<q.rz;});
      for(let i=0;i<=8;i++)for(let j=0;j<=5;j++){const [x,z]=at(-hx+2*hx*i/8,-hz+(2*hz+L.A)*j/5),ri=roadInfo(x,z,true);if((ri&&ri.d<ROAD_HALF+1)||hit(x,z)){S.tithe={skipped:true};return;}}
      const B=PKIT.au.civic({kind:'tithe',w:L.W,d:L.D},PKIT.stream(`${site.id}:tithe:look`)),y=L.y-.06,G=new THREE.Group();G.name='tithe house';G.userData.noBake=true;
      B.group.position.set(L.x,y,L.z);B.group.rotation.y=L.ry;B.group.traverse(m=>{if(m.isMesh){m.castShadow=m.name!=='dark';m.receiveShadow=true;}});G.add(B.group);group.add(G);
      {const h=y+9,g=new THREE.BoxGeometry(L.W+.6,h,L.D+L.A+.6);g.translate(0,-h/2+.02,L.A/2);const m=new THREE.Mesh(g,PKIT.au.roomMats().step);m.name='quaywall';m.castShadow=true;m.receiveShadow=true;B.group.add(m);}
      const mx=new THREE.Matrix4().makeRotationY(L.ry).setPosition(L.x,y,L.z),top=.5+9.8+1.2,b=new THREE.BoxGeometry(L.W,top,L.D).toNonIndexed();b.translate(0,top/2,0);
      const lk=new THREE.BoxGeometry(3.6,4,3.6).toNonIndexed();lk.translate(-L.W/2+3,top+1.5,-L.D/2+3);
      const lo=new THREE.Mesh(mergeGeos([[b,mx,new THREE.Color(.9,.8,.62)],[lk,mx,new THREE.Color(.9,.8,.62)]]),VC_MAT);b.dispose();lk.dispose();
      lo.name='tithe house far';lo.userData.noBake=true;lo.castShadow=true;lo.receiveShadow=true;lo.visible=false;group.add(lo);
      sol.push({cx:L.x,cz:L.z,rx:L.W/2+.15,rz:L.D/2+.15,c,s:s_,bt:'tithe'});
      S.tithe={x:L.x,z:L.z,ry:L.ry,W:L.W,D:L.D,y,tris:B.tris,draws:B.draws,front:B.front,top:B.roofTop};S.thLod={hi:G,lo,x:L.x,z:L.z,r:Math.hypot(L.W,L.D)/2,tris:lo.geometry.attributes.position.count/3};}
    function kitHouse(lot,type){
      if(!kitG){kitG=new THREE.Group();kitG.name='kit houses';kitG.position.set(cx,0,cz);kitG.userData.noBake=true;group.add(kitG);}
      if(lot.kit.kind==='church'){kitChurch(lot);return;}
      if(lot.kit.kind==='keep'){kitKeep(lot);return;}
      if(lot.kit.kind==='markhall'){kitMarkHall(lot,type);return;}
      if(lot.kit.kind==='marktown'){kitMarkTown(lot,type);return;}
      if(lot.kit.kind==='aurhouse'){kitAurHouse(lot);return;}
      if(lot.kit.kind==='aurchurch'||lot.kit.kind==='aurchapel'){kitAurChurch(lot);return;}
      if(lot.kit.kind==='aurtavern'){kitAurTavern(lot);return;}
      if(lot.kit.kind==='aurcourt'){kitAurCourt(lot);return;}
      if(lot.kit.kind==='coachinn'){kitCoachInn(lot);return;}
      const L=lot.kit.kind==='guildhall'?kitHall(lot):PKIT.gl.lot(site.id,lot.n,{kind:lot.kit.kind,bays:lot.kit.bays,d:lot.d,trade:KIT_TRADE[type]});const b=PKIT.gl.building(L.plan),U=b.userData;
      b.position.set(lot.x-cx,worldH(lot.x,lot.z)-.06,lot.z-cz);b.rotation.y=lot.ry;b.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});kitG.add(b);
      {const sz=U.size,P=L.plan,th=P.roof.kind==='thatch',box=new THREE.BoxGeometry(sz.w,sz.eave,sz.d).toNonIndexed(),mx=new THREE.Matrix4(); /* S1073 — its far copy: the walls a box and the roof a prism, in the wall's and the roof's colours */
        box.translate(0,sz.eave/2,0);mx.makeRotationY(lot.ry).setPosition(lot.x,worldH(lot.x,lot.z)-.06,lot.z);
        /* S2691 — in the kit's own tones (kitLoTone), the roof hipped where the plan hips it and flush with a parapet's gable, its windows and
           doors where the plan cuts them (a door in the house's paint), the shop's fascia, the quoins at the corners, and every stack with its pots */
        const gx=P.roof.hip?sz.w/2+(P.roof.ov??.3):P.roof.parapet?sz.w/2:sz.w/2+(th?.35:.2),gz=sz.d/2+(th?.45:.25),rc=kitLoTone(th?'thatch':'slate',th?1:.92),fin=P.fin,
          part=(bw,bh,bd,u,y0,v,col)=>{const b=new THREE.BoxGeometry(bw,bh,bd).toNonIndexed();b.translate(u,y0+bh/2,v);kitLo.push([b,mx,col]);};
        kitLo.push([box,mx,kitLoTone(fin.key)],[P.roof.hip?kitHip(gx,gz,sz.eave,sz.ridge-sz.eave):kitRoof(gx,gz,sz.eave,sz.ridge),mx,rc]);
        const dc=kitLoTone('p:'+(P.paint||'green'),.8),hs=(k,lo)=>(P.open[k]||[]).filter(o=>lo?o.y+o.h<=sz.eave+.05:o.y+o.h>sz.eave+.05).map(o=>({x:o.x,y:o.y,w:o.w,h:o.h,door:/half|fan|transom|plank|shopdoor|cart/.test(o.kind),glass:1}));
        {const fr=k=>hs(k,1).filter(o=>!o.door).map(o=>({x:o.x,y:o.y-.07,w:o.w+.14,h:o.h+.14,door:1})),fc=kitLoTone('frame',.9); /* the windows' white frames, a quad behind each */
          kitLoHoles(fr('front'),'z+',sz.d/2+.02,0,mx,false,fc);kitLoHoles(fr('back'),'z-',sz.d/2+.02,0,mx,true,fc);kitLoHoles(fr('right'),'x+',sz.w/2+.02,0,mx,false,fc);kitLoHoles(fr('left'),'x-',sz.w/2+.02,0,mx,false,fc);}
        kitLoHoles(hs('front',1),'z+',sz.d/2+.03,0,mx,false,dc);kitLoHoles(hs('back',1),'z-',sz.d/2+.03,0,mx,true,dc);kitLoHoles(hs('right',1),'x+',sz.w/2+.03,0,mx,false,dc);kitLoHoles(hs('left',1),'x-',sz.w/2+.03,0,mx,false,dc);
        if(!P.roof.hip){kitLoHoles(hs('right'),'x+',gx+.02,0,mx,false,dc);kitLoHoles(hs('left'),'x-',gx+.02,0,mx,false,dc);} /* a gable's window, on the roof's closed end */
        if(P.shop)part(P.shop.w,.62,.16,0,P.shop.top-.05,sz.d/2+.08,kitLoTone('p:'+P.shop.paint,.8));
        if(fin.quoins){const qc=kitLoTone(fin.dressKey||'dress');for(const sx of [-1,1])for(const sz_ of [-1,1])part(.5,sz.eave-.1,.5,sx*(sz.w/2-.22),.1,sz_*(sz.d/2-.22),qc);}
        const kc=kitLoTone(fin.key==='rubble'?'rubble':fin.stackKey||fin.key),pc=new THREE.Color(.62,.30,.18);
        for(const c of P.chim||[]){const x=c.gable?c.gable*(sz.w/2-.36):c.x,y1=sz.ridge+(th?1.0:.85),b=.4+.36*(c.flues||1);part(.72,y1-sz.eave+.6,b,x,sz.eave-.6,0,kc);part(.34,.24,b-.3,x,y1,0,pc);}
        if(!th)part(P.roof.hip?Math.max(.3,2*(gx-gz)):2*gx,.16,.22,0,sz.ridge-.06,0,kitLoTone('ridge')); /* the red clay ridge */}
      lot._kitDoor=L.plan.doorX||0;lot._wallH=U.size.eave;lot._storeys=L.plan.floors.length;lot.two=L.plan.floors.length>1;lot.kit.tris=U.tris;lot.kit.colour=L.colour;lot.kit.paint=L.paint;lot.kit.door=lot._kitDoor+(lot.kit.slide||0);if(lot.kit.kind==='forge'||lot.kit.kind==='apothecary')lot.kit.shell=`${site.id}:windows:${lot.n}`; /* S1860 — the room's shell takes the street's windows */
      const c=(L.plan.chim||[])[0];if(c){const x=c.gable?c.gable*(U.size.w/2-.36):c.x,y=U.size.ridge+(L.plan.roof.kind==='thatch'?1.0:.85),cs=Math.cos(lot.ry),sn=Math.sin(lot.ry),wy=b.position.y;
        S.chimneys.push({x:lot.x+x*cs,y:wy+y,z:lot.z-x*sn,t:type||'home',k:0});}}
    const names=NAMES[reg];
    const usedNames=new Set();
    function newName(){let n;for(let k=0;k<20;k++){n=pick(r,r()<.5?names.m:names.f);if(!usedNames.has(n))break;}usedNames.add(n);return n;}
    // S579 — a home's name points at one door (Michael's A on #171): the first of a name keeps *Séamus's House*; a second takes
    // the resident's trade (*Séamus the Cooper's House*, *Old Úna's House*); a plain resident, or a trade that repeats too, its
    // end of the town (*Séamus's House at the north end*). Lots are named in their own order, so the same house keeps its name.
    const homeNames=new Set();
    const _churchNames=new Set();
    function homeName(nm,tag,end){const tr={farmer:'Farmer',weaver:'Weaver',cooper:'Cooper',fisher:'Fisher'}[tag];
      const c=[`${nm}'s House`,tr?`${nm} the ${tr}'s House`:tag==='old woman'?`Old ${nm}'s House`:null,`${nm}'s House at the ${end} end`,tr?`${nm} the ${tr}'s House at the ${end} end`:tag==='old woman'?`Old ${nm}'s House at the ${end} end`:null].filter(Boolean);
      let n=c.find(x=>!homeNames.has(x));for(let k=2;!n;k++){const x=`${c[c.length-1]} (${k})`;if(!homeNames.has(x))n=x;}homeNames.add(n);return n;}
    // v80 S244 — a person, once drawn for a lot (or a gate's post), is the town's for good: a rebuild at another prosperity
    // draws the stream in another order and used to rename most of the town. makeDef keeps the name and people under
    // extra.nameKey in the town's state (TST.nm) and still makes every draw, so the stream and all else drawn from it is
    // exactly what it was.
    const NM=TST?(TST.nm||(TST.nm={})):null;_curNM=NM;if(NM)_twinUsed=twinsFromRecord(NM);
    function keptName(key,drawn){if(!NM)return drawn;if(NM[key]==null)NM[key]=drawn;return NM[key];}
    const footReq=[];
    use.forEach((lot,i)=>{
      const type=shopTypes[i]||null;
      const isShop=!!type;
      let geo,solR;
      const standing=burnedV&&storyRuin(site)&&hero&&hero[i]&&ASH_SURVIVORS.includes(hero[i].keeper); // S269 — Edna's cottage and the oratory come through the burning
      if(TST&&!standing&&(burnedV||abandonedV||(sackedV&&!isShop&&r()<.5))){ // a shell: black walls, no roof, nobody home
        if(burnedV&&hero&&hero[i]&&hero[i].keeper==='Bram')S._forge={x:lot.x+lot.tx*(lot.d/2+1.6),z:lot.z+lot.tz*(lot.d/2+1.6)}; // S270 — where Bram fell, before his door
        const sh=buildingGeoLo(lot.w,lot.d,Object.assign({},st,{wall:burnedV?0x1a1614:0x6a665e,wall2:burnedV?0x120f0d:0x5a564e,roof:burnedV?0x0a0806:0x3a3632,roof2:0x0a0806,thatch:false,framed:false}),r,{chimney:false,twoStory:false,h:st.h*.8,rise:.2});const m=addMesh(sh,lot.x,lot.z,lot.ry,0);return;} // forEach: skip the rest of this lot
      if(!isShop&&TST&&r()<shutteredShare(site))lot._shuttered=true;
      // S1884 — a kit lot's old house is let go once built, and only its draws on the town's stream count (they keep the town's people as on
      // the old look): so it builds the plain far form alone, which makes every one of those draws, and skips the detailed one, whose own
      // stream is seeded by the house's count (_houseN, _civN), stepped here as if it had been built. Aurenne's town took 1.7× as long.
      HOUSE_SEED=houseSeedFor(site.id,i); /* S2032 — the detailed house's variant by its town and lot */
      const KP=lot.kit?{plain:true,kitStep:true}:{},kitGeo=(lo,civ)=>{if(civ)_civN++;else _houseN++;return lo;};
      if(type==='church')geo=lot.kit?kitGeo(churchGeoLo(lot.w,lot.d,st,r),1):churchGeo(lot.w,lot.d,st,r);
      else if(type==='castle')geo=lot.kit?kitGeo(keepGeoLo(lot.w,lot.d,st,r),1):keepGeo(lot.w,lot.d,st,r);
      else if(type==='guild_f'||type==='guild_m'){lot.two=true;geo=buildingGeo(lot.w,lot.d,STYLE.stone,r,{chimney:true,twoStory:true,h:3.4,rise:1.8,...KP});}
      else if(site.kind==='port'&&site.quayStart&&Math.hypot(lot.x-site.quayStart.x,lot.z-site.quayStart.z)<34){const fk=NAT.people==='gatelander'?'aurenne':NAT.people==='aurennais'?'mark':'irish';lot.two=r()<.4;geo=buildingGeo(lot.w,lot.d,STYLE[fk]||STYLE.irish,r,{chimney:true,twoStory:lot.two,h:(STYLE[fk]||STYLE.irish).h,rise:(STYLE[fk]||STYLE.irish).rise,...KP});lot.foreign=fk;} // the foreign quarter by the water
      else if(biome==='swamp'&&site.kind==='village'){lot.two=false;geo=mushroomGeo(lot.w,lot.d,st,r);}
      else if(biome==='tundra'&&site.kind==='village'&&site.islet){lot.two=false;geo=iceGeo(lot.w,lot.d,st,r);}
      else{lot.two=r()<(st.twoStory||0)||type==='inn';geo=buildingGeo(lot.w,lot.d,st,r,{chimney:r()<.65,twoStory:lot.two,h:type==='inn'?SCALE.STOREY_MAX:st.h,rise:type==='inn'?1.9:st.rise,...KP});}
      HOUSE_SEED=null;
      solR=Math.max(lot.w,lot.d)/2*.85;
      if(lot.kit){kitHouse(lot,type);geo.dispose();if(geo.userData&&geo.userData.lo)geo.userData.lo.dispose();} /* S1072 — the old builder still runs (its draws keep the town's stream, and so its people, as on the old look), and its mesh is let go */
      else{const m=addMesh(geo,lot.x,lot.z,lot.ry,0);
      lot._wallH=geo.userData&&geo.userData.wallH||null;lot._storeys=geo.userData&&geo.userData.storeys||null; /* S881 (F2a) — kept on the house: its wall's height and storeys */
      {const ch=chimneyAt(geo,m,type||'home');if(ch)S.chimneys.push(ch);}} // S343 — its smoke
      // rotated footprint (settleSolid understands {c,s} rotated rects)
      sol.push({cx:lot.x,cz:lot.z,rx:lot.w/2+.15,rz:lot.d/2+.15,c:Math.cos(lot.ry),s:Math.sin(lot.ry),bt:type||'home',hid:lot.id,sh:lot._shuttered?1:0}); // v80 S138 — the map colours it by type
      // footpath: door → the street/road it faces
      {
        const kd=lot._kitDoor||0,fx=lot.x+lot.tx*(lot.d/2+.3)+lot.tz*kd,fz=lot.z+lot.tz*(lot.d/2+.3)-lot.tx*kd; /* S1072 — from a kit house's door */
        let ex=fx+lot.tx*(lot.row*(9.5+LAT_GAP)+(lot.street?2.5:ROAD_BLEND)),ez=fz+lot.tz*(lot.row*(9.5+LAT_GAP)+(lot.street?2.5:ROAD_BLEND));
        const ri=roadInfo(ex,ez);if(ri&&ri.d>ROAD_HALF+1&&!lot.street){const sg=ri.seg,vx=sg.bx-sg.ax,vz=sg.bz-sg.az,t=ri.t;ex=sg.ax+vx*t;ez=sg.az+vz*t;}
        if(lot.k==='sw'&&quayLane){const A=quayLane.a,B=quayLane.b,vx=B.x-A.x,vz=B.z-A.z,L2=vx*vx+vz*vz||1,u=Math.max(0,Math.min(1,((fx-A.x)*vx+(fz-A.z)*vz)/L2));ex=A.x+vx*u;ez=A.z+vz*u;} /* S618 — the yard's path ends on the quay lane */
        footReq.push({fx,fz,ex,ez,lot,hid:`g_${site.id}_${i}`}); // S193 — routed once every building stands (below)
      }
      const kdx=lot._kitDoor||0,doorX=lot.x+lot.tx*(lot.d/2+.15)+lot.tz*kdx,doorZ=lot.z+lot.tz*(lot.d/2+.15)-lot.tx*kdx; /* S1072 — a kit house's door stands in its bay, kdx along the front */
      if(!isShop){
        // Residence: enterable 'home' interior, a named resident who keeps
        // house inside and idles by the door outside in daylight.
        const resident=newName();
        const exX=doorX+lot.tx*2.4,exZ=doorZ+lot.tz*2.4;
        const rdef=makeDef(site,reg,r,'Villager',resident,{nameKey:lot.n,x:doorX+lot.tx*1.4+lot.tz*1.0,z:doorZ+lot.tz*1.4-lot.tx*1.0,bCol:pick(r,[0x5a4030,0x3a5a3a,0x604828,0x504058,0x6a5a3a]),sCol:pick(r,[0xd4a878,0xc09070,0xb08060]),role:pick(r,['resident','farmer','weaver','cooper','old woman','fisher'])});
        rdef.roleTag=rdef.role;rdef.role='Villager';
        const hName=homeName(rdef.name,rdef.roleTag,compassWord(lot.x-site.x,lot.z-site.z));
        const hh={id:lot.id,doorX,doorZ,doorFace:cardinalFace(lot.tx,lot.tz),exitX:exX,exitZ:exZ,exitYaw:Math.atan2(-lot.tx,-lot.tz),name:hName,keeper:rdef.name,_twin:rdef._twin,type:'home',tagline:'',bCol:rdef.bCol,sCol:rdef.sCol,dlg:rdef,w:lot.w,d:lot.d,two:lot.two,reg,style:st===STYLE.stone?'stone':st===STYLE.garrison?'garrison':reg,roleTag:rdef.roleTag,siteKind:site.kind,siteId:site.id,kit:lot.kit||null};
        if(lot._shuttered){hh.shuttered=true;hh.name=`${hName} (shuttered)`;hh.tagline='Gone to the city. Door nailed.';}
        if(ownedHouse(hh.id)){hh.name='Your House';hh.ownedByPlayer=true;}else rdef._extra.unshift(...houseTopics(hh));
        houses.push(hh);Object.defineProperty(hh,'_lot',{value:lot}); /* S2143 — a home's yard too, for the racks you fit (homeYardRacks, 84) */
        // residents stream in by distance (a city has 150+ of them)
        if(!hh.ownedByPlayer)S.residents.push({def:rdef,ry:lot.ry+Math.PI,n:null,door:{x:exX,z:exZ}}); // S530 — the seller moved out
        return;
      }
      const heroH=hero&&hero[i];
      const keeper=heroH?heroH.keeper:newName();
      const noun=SHOP_NOUN[type]?(SHOP_NOUN[type][reg]||SHOP_NOUN[type].irish||''):'';
      let name=heroH?heroH.name:type==='inn'?keptName('i'+lot.n,pickFree(r,INN_NAMES[reg],_innNames)):type==='church'?(reg==='french'?`Chapelle de ${site.name}`:`${/^(la|le|les|l'|l’|the) /i.test(site.name)?'':'The '}${site.name} ${noun}`):type==='castle'?`${site.name} Keep`:(type==='guild_f'||type==='guild_m')?GUILD_DEF[type].name:`${keeper}'s ${noun}`;
      if(type==='inn')_innNames.add(name);
      // S594 — a city's second church takes its end of the town, as a second house of a name does (Michael's A on #171; the critic,
      // 6 Oct: Coeur de Vie's two *Chapelle de Coeur de Vie* side by side on the square)
      if(type==='church'&&!heroH){if(_churchNames.has(name)){const b=`${name} at the ${compassWord(lot.x-site.x,lot.z-site.z)} end`;name=b;for(let k=2;_churchNames.has(name);k++)name=`${b} (${k})`;}_churchNames.add(name);}
      // explicit exit point in front of the door (rotated buildings defeat the engine's cardinal step-out)
      let exX=doorX+lot.tx*2.4,exZ=doorZ+lot.tz*2.4;
      const house={id:lot.id,doorX,doorZ,doorFace:cardinalFace(lot.tx,lot.tz),exitX:exX,exitZ:exZ,exitYaw:Math.atan2(-lot.tx,-lot.tz),name,keeper,type,tagline:heroH?heroH.tagline:pick(r,TAGLINES[type]||TAGLINES.misc),bCol:heroH?heroH.bCol:0x5a4030,sCol:heroH?heroH.sCol:0xd4a878,w:lot.w,d:lot.d,two:lot.two,reg,style:st===STYLE.stone?'stone':st===STYLE.garrison?'garrison':reg,siteKind:site.kind,siteId:site.id,kit:lot.kit||null};
      houses.push(house);Object.defineProperty(house,'_lot',{value:lot}); /* S2136 — the racks' yard reads the lot (townRacks, 82); not enumerable, so nothing saves it */
      if(lot._wallH){house.wallH=lot._wallH;house.storeys=lot._storeys;}
      if(lot.kit&&lot.kit.kind==='keep'){house.w=lot.kit.w0;house.d=lot.kit.d0;} /* S1143 — the steward's room is the old keep's (its lot is the tower's now) */
      if(!(fireOn&&type==='inn'))/* S3102 — an inn's door has its two torches by night instead (townFireTorch) */{ // wall lantern by the door (glow only)
        const lo=lot.kit&&lot.kit.kind==='forge'?1.55:1.05; /* S1855 — beside the forge's cart door (1.2 m each side of its middle), not in it */
        const lx=doorX+lot.tx*.25+lot.tz*lo,lz=doorZ+lot.tz*.25-lot.tx*lo,ly=worldH(doorX,doorZ)+SCALE.DOOR_H+.2;
        {const m=new THREE.Mesh(doorLanternGeo(),VC_MAT);m.position.set(doorX+lot.tz*lo,ly,doorZ-lot.tx*lo);m.rotation.y=lot.ry;group.add(m);} // S258 — bracket and cage on the kit
        const lg=new THREE.Group();const pane=new THREE.Mesh(new THREE.BoxGeometry(.12,.17,.12),new THREE.MeshBasicMaterial({color:0xffc860,transparent:true,opacity:.55}));lg.add(pane);
        const fl=new THREE.Mesh(new THREE.ConeGeometry(.03,.09,6),new THREE.MeshBasicMaterial({color:0xffe090}));fl.position.y=-.01;lg.add(fl);lg.position.set(lx,ly,lz);group.add(lg);S.lamps.push({glass:lg,light:null});
      }
      let signY=null; // S246 — the trade sign is painted once the keeper's name is final (below)
      if((type==='guild_f'||type==='guild_m')&&lot.kit){} /* S1083 — the kit's hall carries its own name panel and banner */
      else if(type==='guild_f'||type==='guild_m'){
        const y=worldH(doorX,doorZ);const col=GUILD_DEF[type].col;
        [-1,1].forEach(sd=>{const bx=doorX+lot.tx*.3-lot.tz*sd*2.4,bz=doorZ+lot.tz*.3+lot.tx*sd*2.4;
          const pole=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,1.1),new THREE.MeshLambertMaterial({color:0x2a2622}));pole.position.set(bx+lot.tx*.45,y+5.3,bz+lot.tz*.45);pole.rotation.y=lot.ry;group.add(pole);
          const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.1,3.4),new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));cloth.position.set(bx+lot.tx*.95,y+3.55,bz+lot.tz*.95);cloth.rotation.y=lot.ry;group.add(cloth);
          const dev=new THREE.Mesh(new THREE.PlaneGeometry(.7,.7),new THREE.MeshLambertMaterial({map:signTexture(type,''),side:THREE.DoubleSide}));dev.position.set(bx+lot.tx*.97,y+4.2,bz+lot.tz*.97);dev.rotation.y=lot.ry;group.add(dev);});
        signY=y;
      } else if(type==='castle'){
        // seat of power: heraldic banners flanking the gate and a carved plaque above it
        const y=worldH(doorX,doorZ);const col=pick(r,[0x7a2020,0x203a6a,0x6a5a20,0x2a4a2a]);house.lordCol=col; /* S2557 — the great forge's banner flies it inside */
        [-1,1].forEach(sd=>{const bx=doorX+lot.tx*.35-lot.tz*sd*2.6,bz=doorZ+lot.tz*.35+lot.tx*sd*2.6;
          const pole=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,1.2),new THREE.MeshLambertMaterial({color:0x2a2622}));pole.position.set(bx+lot.tx*.5,y+5.6,bz+lot.tz*.5);pole.rotation.y=lot.ry;group.add(pole);
          const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.0,3.2),new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));cloth.position.set(bx+lot.tx*1.0,y+4.0,bz+lot.tz*1.0);cloth.rotation.y=lot.ry;group.add(cloth);
          const dev=new THREE.Mesh(new THREE.PlaneGeometry(.55,.55),new THREE.MeshLambertMaterial({map:signTexture('castle',''),side:THREE.DoubleSide}));dev.position.set(bx+lot.tx*1.02,y+4.6,bz+lot.tz*1.02);dev.rotation.y=lot.ry;group.add(dev);});
        const plq=textPlane(name,3.2,.6,'#d8ccb0','#4a4640');plq.position.set(doorX+lot.tx*.08,y+3.9,doorZ+lot.tz*.08);plq.rotation.y=lot.ry;group.add(plq);
      } else {
        // hanging trade sign above the door, symbol by business
        signY=worldH(doorX,doorZ);
      }
      // keeper at the door
      const kx=doorX+lot.tx*1.6+lot.tz*.9,kz=doorZ+lot.tz*1.6-lot.tx*.9;
      const role=SHOP_ROLE[type]||'Merchant';
      if(type==='guild_f'||type==='guild_m'){house.guild=type;house.dlg=null;}
      const def=(type==='guild_f'||type==='guild_m')?guildDef(type,site,keeper,{x:kx,z:kz,bCol:house.bCol,sCol:house.sCol}):makeDef(site,reg,r,role,keeper,{nameKey:lot.n,authored:!!heroH,people:heroH?'gatelander':undefined,x:kx,z:kz,bCol:house.bCol,sCol:house.sCol,topics:type==='shipwright'?[{label:'Browse ships',quest:true,panel:()=>openYardPanel(site)},{label:`What do you sell?`,response:'Hulls. Sound ones. And rope, if you ask nicely.'}]:house.tagline?[{label:`What do you sell?`,response:house.tagline}]:[]}); /* S592 — no topic while the tagline is blank; the barber's has one since Session 735 (the quest writer's Finding 26) */
      def._houseId=house.id; // v80 S138 — who keeps what, by identity (names collide)
      house.keeper=def.name;house._twin=def._twin;house.people=def.people;if(!heroH&&/'s /.test(house.name||''))house.name=house.name.replace(/^[^']+'s /,def.name+"'s ");
      if(signY!==null){const so=lot.kit&&lot.kit.kind==='forge'?-1.75:0;buildTradeSign(group,type,house.name,doorX+lot.tz*so,doorZ-lot.tx*so,lot.tx,lot.tz,lot.ry,signY+.3);} /* S1855 — a forge's board on the wall between its window and the open cart door, not in the doorway */ /* S881 (F2a) — the board's foot at 1.87, over a 1.78 m head (1.57 before) */
      if(type==='shipwright'){const base=def._extra.slice();Object.defineProperty(def,'_extra',{get(){const buy=base[0],rest=base.slice(1);return worldState.ship?[buy,...upgradeTopics(site),...rest]:[buy,...rest];}});}
      if(house.guild||type==='shipwright'||type==='inn'||type==='barber')house.dlg=def; // steward / shipwright / innkeeper talk inside (the innkeeper lets the rooms)
      if(type==='inn'&&innBench(house)){def.greeting=INN_BENCH_GREET;def._alehall=1;} /* S2330 — the alehall's festival lines read it (alehallFestLine) */ /* S1285 — the alehall's keeper (#588 A) */
      if(type==='inn')def._extra.unshift(...innTopics(house,def.people)); // v80 — the innkeeper lets the rooms; S141 — one of them; S237 — shared with the coaching inn
      if(type==='castle'){def._extra.unshift(...lordTopics(site));def._extraFn=()=>[...tutTownTopics(site),...factionTopics(site),...(typeof crownBladeTopics==='function'?crownBladeTopics(site):[]),...(typeof compactBellTopics==='function'?compactBellTopics(site):[]),...(typeof churchShuttleTopics==='function'?churchShuttleTopics(site):[]),...(typeof greatGateLordTopics==='function'?greatGateLordTopics(site):[]),...fineTopics(site),...investTopics(site),...routeTopics(site),...coachTopics(site)];house.dlg=def;} // the keep's steward carries the lord's quests
      if(type==='church'){def._extraFn=()=>[...penanceTopics(site),...(typeof shuttlePriestTopics==='function'?shuttlePriestTopics(def):[]),...(typeof guestTopics==='function'?guestTopics(site,def):[])];if(!house.dlg)house.dlg=def;} // S158 — the priest hears a confession
      const kn=spawnNPC(def,lot.ry+Math.PI,true);kn.sched={type:type==='inn'?'innkeeper':(house.guild?'innkeeper':'keeper'),door:{x:exX,z:exZ},plaza:{x:cx,z:cz},shop:type};if(lot.kit&&lot.kit.kind==='keep')kn.sched.bawn=true; /* S1143 — he leaves the bawn by its gate */snpcs.push(kn);
    });
    {const innH=houses.find(h=>h.type==='inn');S.innDoor=innH?{x:innH.exitX,z:innH.exitZ}:null;snpcs.forEach(n=>{if(n.sched&&n.sched.type==='keeper')n.sched.inn=S.innDoor;});}
    const clearDead=()=>{snpcs.forEach(n=>{sc.remove(n.g);sc.remove(n.dot);});snpcs.length=0;}; // S269 — out of the scene too, not only out of the list
    if(burnedV||abandonedV){S.dead=true;clearDead();}
    if(TST)TST.builds.forEach((b,k)=>{if(b.done)return;const sx=cx+14+k*6,sz=cz-16;const y=worldH(sx,sz);const m=new THREE.Mesh(buildSiteGeo(pRng(pHash(site.id+'|build|'+k))),VC_MAT);m.position.set(sx,y,sz);m.castShadow=true;m.receiveShadow=true;group.add(m);sol.push({cx:sx,cz:sz,rx:1.8,rz:1.8});}); // S255 — a building site on the kit (four box posts, a slab and a block)
    // The town's lord: by the well through the day (cities' lords keep to the keep; the steward speaks for them)
    if(plan.rows>0&&(site.kind!=='city'||!houses.some(h=>h.type==='castle'))&&!site.lordless&&!burnedV&&!abandonedV){const lord=lordFor(site);const ldef=makeDef(site,reg,r,lord.title,lord.name,{keepName:true,nameKey:'lord',people:NAT.people,x:cx+3,z:cz-4,bCol:[0x6a2a2a,0x2a3a6a,0x4a3a1a][site.kind==='town'?1:2],sCol:0xd4a878,topics:lordTopics(site)});
      ldef._extraFn=()=>[...tutTownTopics(site),...factionTopics(site),...(typeof crownBladeTopics==='function'?crownBladeTopics(site):[]),...(typeof compactBellTopics==='function'?compactBellTopics(site):[]),...(typeof churchShuttleTopics==='function'?churchShuttleTopics(site):[]),...(typeof greatGateLordTopics==='function'?greatGateLordTopics(site):[]),...fineTopics(site),...investTopics(site),...routeTopics(site),...coachTopics(site)];
      ldef._lord=true;const ln=spawnNPC(ldef,0,false);ln.sched={type:'villager',plaza:{x:cx,z:cz},padR:6};snpcs.push(ln);S.lordNpc=ln;}
    // Lamps: iron posts around the plaza and at the gates carry real lights
    // after dark; every shop door gets a wall lantern that glows (no light —
    // a city has a hundred of them). Lit state toggled in tickSettlements.
    const lampPost=(x,z,lit,fx,fz)=>{const y=worldH(x,z);
      // the arm and lantern hang toward (fx,fz) — the street or the plaza
      let dx=fx==null?0:fx-x,dz=fz==null?1:fz-z;const Ld=Math.hypot(dx,dz)||1;dx/=Ld;dz/=Ld;const ang=Math.atan2(dx,dz);
      // S258 — the post, its footing, the scrolled arm and the lantern's cage on the kit, one mesh; flame + glass inside
      {const m=new THREE.Mesh(lampPostGeo(),VC_MAT);m.position.set(x,y,z);m.rotation.y=ang;m.castShadow=true;group.add(m);}
      const hx=x+dx*.42,hy=y+2.85,hz=z+dz*.42;
      const glass=new THREE.Group();
      const pane=new THREE.Mesh(new THREE.BoxGeometry(.2,.26,.2),new THREE.MeshBasicMaterial({color:0xffc860,transparent:true,opacity:.55}));glass.add(pane);
      const flame=new THREE.Mesh(new THREE.ConeGeometry(.05,.14,6),new THREE.MeshBasicMaterial({color:0xffe090}));flame.position.y=-.02;glass.add(flame);
      glass.position.set(hx,hy,hz);group.add(glass);
      let light=null;if(lit){light=regLight(0xffb050,0,16,site.id);light.position.set(hx,hy+.05,hz);}
      sol.push({cx:x,cz:z,rx:.12,rz:.12});S.lamps.push({glass,light});};
    if(plan.rows>0&&(!TST||lampsLit(site))&&!burnedV&&!abandonedV){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>lampPost(cx+sx*9,cz+sz*9,true,cx,cz));}
    if(site.kind==='port'){buildHarbour(S,site,r);spawnGulls(S,site);}else if(site.bank){try{buildRiverQuay(S,site,r);}catch(e){console.warn('river quay',e);}} // S433 — a quay on a bank town
    if(site.kind==='port'&&site.warehouseLot&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.civic)try{kitWarehouse(site.warehouseLot);}catch(e){console.warn('warehouse',e);} /* S1948 — Aurenne's warehouse by the quay */
    if(site.kind==='port'&&site.titheLot&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.civic)try{kitTithe(site.titheLot);}catch(e){console.warn('tithe house',e);} /* S1956 — and the Compact's tithe house past it */
    if(plan.rows>0)streets.slice(0,3).forEach(rd=>{const q=rd.pts.find(p=>Math.abs(Math.hypot(p.x-cx,p.z-cz)-(pad-14))<5);if(q){const nx=-(cz-q.z),nz=(cx-q.x);const L2=Math.hypot(nx,nz)||1;lampPost(q.x+nx/L2*3.2,q.z+nz/L2*3.2,true,q.x,q.z);}});
    // Plaza: well + stalls; cairn already stands at the centre.
    if(plan.rows>0){
      addMesh(wellGeo(),cx+6,cz+4,r()*Math.PI,1.3);
      for(let i=0;i<plan.stalls;i++){
        const ang=r()*Math.PI*2,rad0=9+r()*5,sx=cx+Math.cos(ang)*rad0,sz=cz+Math.sin(ang)*rad0;
        const ri=roadInfo(sx,sz,true);if(ri&&ri.d<4)continue;
        if(inPlot(sx,sz,1.5)){if(!PLOTS.some(P=>P.type!=='market'&&inPlotOf(P,sx,sz,1.5)))try{stallGeoLo(r).dispose();}catch(e){}continue;} /* S1138 — not in the church's yard; S1997 — a stall only the market house's square (S1904) leaves out still takes its draws, so the guards and villagers drawn after it keep the names they had before it (townbarrels) */
        {const isl=islandStallGeo(sx,sz,PKIT.stream(`${site.id}:stall:${i}`));if(isl){stallGeoLo(r).dispose();furnRng();const kb=1.3-isl.userData.keeper;addMesh(isl,sx+Math.cos(ang)*kb,sz+Math.sin(ang)*kb,Math.atan2(-Math.cos(ang),-Math.sin(ang)),1.4);}else addMesh(stallGeo(r),sx,sz,ang+Math.PI/2,1.4);S._stallAt=(S._stallAt||[]).concat([{x:sx,z:sz,island:isl?isl.userData.island:null}]);} /* S2814 — the Mark's booth or Aurenne's awning on the new look, facing the square's middle and set out so its keeper (87's marketStallSpots: 1.3 m out from the stall) stands inside it behind the counter; the town's stream takes the old stall's draws either way */
      }
    }
    if(plan.rows>0&&!burnedV&&!abandonedV)try{kitStocks();}catch(e){console.warn('stocks',e);} /* S2226 — the Gatelands' stocks on the square (#1540 B) */
    if(!burnedV&&!abandonedV)try{kitButts();}catch(e){console.warn('butts',e);} /* S2331 — Riverfair's butts outside the town (#1672 A) */
    {const MP=PLOTS.find(P=>P.type==='market');if(MP&&plan.rows>0)try{kitMarket(MP.lot);}catch(e){console.warn('market',e);}} /* S1904 — the market house on its plot */
    {const AP=PLOTS.find(P=>P.type==='academy');if(AP)try{kitAcademy(AP.lot);}catch(e){console.warn('academy',e);}} /* S1959 — the Mages' academy on its plot */
    if(fireOn)try{ /* S3102 — fire in the town by night (Michael's B on #2497): a basket in the square, torches at the inns' doors and the market house's middle arch (townFire*, 82) */
      const F=townFireNew(cx,worldH(cx,cz),cz),keep=[{x:cx+6,z:cz+4,r:2.6},{x:cx+3,z:cz-4,r:2},{x:cx,z:cz,r:2.2},...[-1,1].flatMap(a=>[-1,1].map(b=>({x:cx+a*9,z:cz+b*9,r:1.6}))),...(S._stallAt||[]).map(q=>({x:q.x,z:q.z,r:2.8})),...(S.stocks?[{x:S.stocks.x,z:S.stocks.z,r:2.4}]:[])];
      let at=null;for(const rad of [5,6.5,8])for(let k=0;k<16&&!at;k++){const a=Math.PI/2+(k%2?-1:1)*Math.ceil(k/2)*Math.PI/8,x=cx+Math.cos(a)*rad,z=cz+Math.sin(a)*rad;
        if(at||keep.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+1)||inPlot(x,z,1.2)||sol.some(q=>Math.abs(q.cx-x)<(q.rx||0)+Math.max(q.rx||0,q.rz||0)+.8&&Math.abs(q.cz-z)<(q.rz||0)+Math.max(q.rx||0,q.rz||0)+.8))continue;
        let lo=1e9,hi=-1e9;for(const [u,v] of [[-.6,0],[.6,0],[0,-.6],[0,.6]]){const h=worldH(x+u,z+v);lo=Math.min(lo,h);hi=Math.max(hi,h);}if(hi-lo<.25)at={x,z};}
      if(at){townFireBasket(F,at.x,at.z,pHash(site.id+'|basket'),site.id);sol.push({cx:at.x,cz:at.z,rx:.45,rz:.45});S.fireAt={x:at.x,z:at.z};}
      let ph=1;for(const h of houses)if(h.type==='inn'&&h._lot&&h.doorX!=null){const L=h._lot,ry=Math.atan2(L.tx,L.tz),y=worldH(h.doorX,h.doorZ);
        townFireTorchPair(F,h.doorX+L.tx*.02,y,h.doorZ+L.tz*.02,ry,.95,site.id,ph++);}
      if(S.market){const L=S.market,c=Math.cos(L.ry),s_=Math.sin(L.ry); /* both long faces of the arcade, on the piers either side of its middle arch */
        for(const f of [1,-1]){const hd=f*(L.d/2+.02);townFireTorchPair(F,L.x+hd*s_,L.y,L.z+hd*c,L.ry+(f<0?Math.PI:0),1.4,site.id,ph++);}}
      townFireDone(F,S);}catch(e){console.warn('town fire',e);}
    // Walls with gates where roads cross; towers at the gates.
    if(plan.walls&&!burnedV&&!abandonedV){
      const WT=TST?wallTierFor(site):(plan.walls==='palisade'?'logs':'stone');const WS=WALL_SPEC[WT]; // v80 S129 — fence → logs → stone → dressed stone
      const R=pad-5,segs=Math.max(20,Math.round(R/3.2)),wallH=WS.h;
      const c=x=>new THREE.Color(x);
      const wallC=WS.wall!=null?c(WS.wall):c(STYLE.stone.wall),capC=WS.cap!=null?c(WS.cap):c(STYLE.stone.wall2);
      for(let i=0;i<segs;i++){
        const a0=i/segs*Math.PI*2,a1=(i+1)/segs*Math.PI*2,am=(a0+a1)/2;
        const mx=cx+Math.cos(am)*R,mz=cz+Math.sin(am)*R;
        // S193 — the road is looked for along the whole segment (about 20 long), not at its middle alone: a road crossing
        // near a segment's end ran into the wall
        let ri=null,qx=mx,qz=mz;for(let k=0;k<=8;k++){const a=a0+(a1-a0)*k/8,x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R;const r2=roadInfo(x,z);if(r2&&(!ri||r2.d<ri.d)){ri=r2;qx=x;qz=z;}}
        if(ri&&ri.d<9){ // gate: towers flank the road where it actually crosses the ring
          const sg=ri.seg;const vx=sg.bx-sg.ax,vz=sg.bz-sg.az,L2=vx*vx+vz*vz||1;const t=Math.max(0,Math.min(1,((qx-sg.ax)*vx+(qz-sg.az)*vz)/L2));const gx=sg.ax+vx*t,gz=sg.az+vz*t;
          if(S._gates.some(g=>Math.hypot(g.x-gx,g.z-gz)<12))continue; // one pair per crossing
          S._gates.push({x:gx,z:gz,tier:WT});
          // S275 — the gate and its towers stand square to the road where it crosses (they were set by the segment's middle,
          // up to 33 degrees askew, and roads cross the ring up to 49 degrees off the radial): local +z along the road into the town
          let ux=vx,uz=vz;if(ux*(cx-gx)+uz*(cz-gz)<0){ux=-ux;uz=-uz;}const gry=Math.atan2(ux,uz),ax_=Math.cos(gry),az_=-Math.sin(gry);
          {const inner=WS.towers?ROAD_HALF+3.6-(WT==='logs'?1.0:WT==='dressed'?2.2:1.9):ROAD_HALF+1.4; // S275 — the gate itself, in the road's frame (+z into the town)
            const gg=townGateGeo(WT,inner,wallH,WS.d,wallC,capC,pRng(pHash(site.id+'|gate|'+i)));
            const cs=Math.cos(gry),sn=Math.sin(gry),w2=(lx,lz)=>[gx+lx*cs+lz*sn,gz-lx*sn+lz*cs];
            // where a second road meets the first at the gate, a jamb or a leaf would stand on it: that crossing stays an open gap
            const onRoad=(lx,lz)=>{const [x,z]=w2(lx,lz),q=roadInfo(x,z);return q&&q.d<ROAD_HALF-.4;};let clash=false;
            for(const s of [-1,1])if(onRoad(s*(inner-.1),0))clash=true;
            for(const lf of gg.userData.leaves){const c2=Math.cos(lf.ry),s2=Math.sin(lf.ry);for(let u=-1;u<=1;u+=.5)if(onRoad(lf.x+u*lf.rx*c2,lf.z-u*lf.rx*s2))clash=true;}
            if(clash){gg.dispose();gg.userData.lo.dispose();S._gates[S._gates.length-1].open=true;}
            else{const gm=addMesh(gg,gx,gz,gry,0);gm.userData.gate=WT;
            for(const s of [-1,1]){const [jx,jz]=w2(s*(inner-.1),0);sol.push({cx:jx,cz:jz,rx:.4,rz:WS.d/2+.1,c:cs,s:sn,bt:'gate',jamb:true});}
            for(const lf of gg.userData.leaves){const [lx,lz]=w2(lf.x,lf.z),a=gry+lf.ry;sol.push({cx:lx,cz:lz,rx:lf.rx,rz:lf.rz,c:Math.cos(a),s:Math.sin(a),bt:'gate'});}}}
          if(!WS.towers)continue;
          [-1,1].forEach(sd=>{const tx=gx+ax_*sd*(ROAD_HALF+3.6),tz=gz+az_*sd*(ROAD_HALF+3.6);
            const t=gateTowerHi(WT,wallH,capC,c(STYLE.stone.roof2),pRng(pHash(site.id+'|gt|'+i+'|'+sd))); // S249 — in detail near, the old tower its distant copy
            t.userData.lo=mergeParts([{geo:WS.towers==='box'?new THREE.BoxGeometry(1.6,wallH+1.2,1.6):new THREE.CylinderGeometry(WT==='dressed'?2.1:1.8,WT==='dressed'?2.3:2.0,wallH+2.4,8),color:capC,y:(wallH+2.4)/2,jitter:.06},{geo:new THREE.ConeGeometry(WT==='dressed'?2.4:2.1,1.6,8),color:c(STYLE.stone.roof2),y:wallH+2.4+.8,jitter:.06}]);
            addMesh(t,tx,tz,0,1.8);});
          continue;
        }
        const len=2*R*Math.sin(Math.PI/segs)+.3;
        const y=worldH(mx,mz);
        const wry=-am-Math.PI/2; // box length runs along the ring tangent
        // S249 — each segment its own mesh, in detail near with the old boxes (in its own frame) as the distant copy; the bake
        // clusters them with the houses by place
        const lp=[];if(WT==='fence'){lp.push({geo:new THREE.BoxGeometry(len,.12,.12),color:wallC,y:.55,jitter:.03});lp.push({geo:new THREE.BoxGeometry(len,.12,.12),color:wallC,y:1.05,jitter:.03});lp.push({geo:new THREE.BoxGeometry(.16,1.2,.16),color:capC,y:.6,jitter:.02});}
        else lp.push({geo:new THREE.BoxGeometry(len,wallH,WS.d),color:wallC,y:wallH/2,jitter:.07});
        if(WS.crenels){const K=WS.crenels;for(let k=-K;k<=K;k++)lp.push({geo:new THREE.BoxGeometry(.9,.6,WS.d+.1),color:capC,x:k*len*(K===1?.3:.18),y:wallH+.3,jitter:.06});}
        {const tx_=-Math.sin(am)*len/2,tz_=Math.cos(am)*len/2;const hiG=wallSegHi(WT,len,wallH,WS.d,wallC,capC,worldH(mx-tx_,mz-tz_)-y,worldH(mx+tx_,mz+tz_)-y,pRng(pHash(site.id+'|wall|'+i)));
          for(const [geo,lod] of [[hiG,'hi'],[mergeParts(lp),'lo']]){const m=new THREE.Mesh(geo,SETTLE_MAT);m.position.set(mx,y,mz);m.rotation.y=wry;m.castShadow=true;m.receiveShadow=true;m.userData.lod=lod;m.userData.wall=WT;group.add(m);}}
        sol.push({cx:mx,cz:mz,rx:len/2,rz:WS.capRz,c:Math.cos(wry),s:Math.sin(wry),bt:'wall',fence:WT==='fence'?WS.h:undefined}); /* S3037 — the rail ring's height, which a seasoned beast steps over (mountOverFence, 10-player.js) */
      }
      // a couple of guards at the gates
      streets.slice(0,2).forEach((rd,gi)=>{
        const q=rd.pts.find(p=>Math.abs(Math.hypot(p.x-cx,p.z-cz)-(R-6))<4)||streetRingCross(rd.pts,cx,cz,R-6); /* S2828 — a street whose points step over the band (68 → 88 m at c7_1_s7) still has a gate */
        if(!q)return;
        const def=makeDef(site,reg,r,'Guard',newName(),{nameKey:'g'+gi,x:q.x+3,z:q.z,bCol:NAT.banner,sCol:0x808090});
        const gn=spawnNPC(def,Math.atan2(cx-q.x,cz-q.z),true);gn.sched={type:'guard',a:{x:q.x+3,z:q.z},b:{x:cx+6,z:cz+6}};snpcs.push(gn);
      });
    }
    // Night watchman: unwalled villages get one, who sleeps by day and walks
    // the road-in ↔ plaza with a torch after dark.
    if(!plan.walls&&plan.rows>0&&streets.length){
      const rd=streets[0];const q=rd.pts.find(p=>Math.abs(Math.hypot(p.x-cx,p.z-cz)-(pad-6))<5)||rd.pts[0];
      const def=makeDef(site,reg,r,'Guard',newName(),{nameKey:'w',x:cx+4,z:cz+4,bCol:0x3a3a48,sCol:0xb89878,role:'night watch'});def.role='Guard';
      const wn=spawnNPC(def,0,true);wn.sched={type:'watch',a:{x:q.x+2,z:q.z},b:{x:cx+4,z:cz+4}};snpcs.push(wn);
    }
    // Camps, ruins, standing stones.
    if(plan.tents){for(let i=0;i<plan.tents;i++){const ang=i/plan.tents*Math.PI*2+r();const x=cx+Math.cos(ang)*6,z=cz+Math.sin(ang)*6;addMesh(tentGeo(r),x,z,r()*Math.PI,1.8);}
      const fx=cx+1.5,fz=cz+2.5;const fl=regLight(0xff8a30,1.2,10,site.id);fl.position.set(fx,worldH(fx,fz)+.9,fz);
      const ember=new THREE.Mesh(new THREE.SphereGeometry(.25,6,6),new THREE.MeshBasicMaterial({color:0xff7a22}));ember.position.set(fx,worldH(fx,fz)+.2,fz);group.add(ember);
      const def=makeDef(site,reg,r,'Hermit',site.id==='hermit_camp'?'The Hermit':newName(),{x:cx+3.5,z:cz+4.5,bCol:0x4a4038,sCol:0xb09878,role:'old hermit',people:'oldblood'});def.role='Hermit';def._extraFn=()=>[...(typeof hermitMakersTopics==='function'?hermitMakersTopics(site):[]),...(typeof hermitWordsTopics==='function'?hermitWordsTopics(site):[])]; /* S792 — Old Blood (§3.3), and the makers' six; S1632 — the old words */
      snpcs.push(spawnNPC(def,Math.PI,true));}
    // S1715 (card F8; OG-121, Michael's A on #345) — a ruin in the Gatelands on the new look is the island's monastic ruin, the kit's abbey
    // (places.js's gatelandsAbbey): its cashel 61.6 m across on the site's level pad, its gate turned to the first road out (else by the
    // site's stream), every wall, the tower, the cross, the cells and the yew a solid; its far copy plain boxes, a cylinder and cone for
    // the tower and domes for the cells (S.abbeyLod, by houseLod's rule). Anywhere else, and on the old look, the seven heaps as before. Only a generated
    // ruin: a named one (Caer Uaigneach, the canon's plague village) keeps its own.
    // S1725 (card F8; Michael's A on #401) — one generated Gatelands ruin in two, by its id's hash (gatelandsRuinKind), is the ruined tower
    // house instead (PKIT.places.towerhouse, places.js's gatelandsTowerHouse): its bawn on the pad, its gate to the road as the abbey's, the
    // hall cold and empty, the cellar's hatch shut (S.towerHouse, S.towerLod)
    const ruinKit=site.kind==='ruin'&&/^c\d+_\d+_s\d+$/.test(site.id)&&window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.abbey&&nationOf(ni,nj).people==='gatelander';
    const abbeyHere=ruinKit&&gatelandsRuinKind(site.id)==='abbey';
    if(ruinKit&&!abbeyHere)try{const A=PKIT.places.towerhouse({key:site.id}),ry=streets.length?Math.atan2(ax,az):r()*Math.PI*2,y=worldH(cx,cz)-.06,c=Math.cos(ry),s_=Math.sin(ry),g=A.group;
      g.position.set(cx,y,cz);g.rotation.y=ry;g.userData.noBake=true;group.add(g);
      for(const b of A.sol)sol.push({cx:cx+b.x*c+b.z*s_,cz:cz-b.x*s_+b.z*c,rx:b.w/2,rz:b.d/2,c:Math.cos(ry+b.ry),s:Math.sin(ry+b.ry),h:b.h,bt:'wall',towerhouse:true});
      const mx=new THREE.Matrix4().makeRotationY(ry).setPosition(cx,y,cz),lo=A.far.map(([fg,col])=>[fg,mx,new THREE.Color(col)]);
      const far=new THREE.Mesh(mergeGeos(lo),VC_MAT);far.name='towerhouse far';far.userData.noBake=true;far.castShadow=true;far.receiveShadow=true;far.visible=false;group.add(far);lo.forEach(([fg])=>fg.dispose());
      S.towerHouse={ry,tris:A.tris,draws:A.draws,top:A.top,tower:A.tower,hall:A.hall,hatch:A.hatch,bawn:A.bawn,flanker:A.flanker,table:A.table};S.towerLod={hi:g,lo:far,x:cx,z:cz,r:20};
      // S1765 (card F8, Michael's A on #1026: through a mouth, into a place of its own) — the cellar, its souterrain and its pit are a scene of
      // their own (PKIT.places.towercellar, built when entered: buildKitTowerCellar), with two doors: the hall's hatch, and the pit's mouth on
      // the slope 4.7 m behind the bawn's west wall (PKIT.places.towerpit, stood on the ground's mean under its corners, turned with the tower
      // house). Its record is in the world's houses for a save made below (byAim: no door finds it by nearness; towerCellarPrompt does), not
      // in S.houses: a ruin has none (S1750)
      {const H=S.towerHouse,wx=(u,v)=>cx+u*c+v*s_,wz=(u,v)=>cz-u*s_+v*c;H.y=y;H.cx=cx;H.cz=cz;
        const P=PKIT.places.towerpit?PKIT.places.towerpit({key:site.id}):null;
        if(P){let gy=0,top=-1e9;const cs=[[-P.w/2-.6,-P.d/2-.6],[P.w/2+.9,-P.d/2-.6],[-P.w/2-.6,P.d/2+.6],[P.w/2+.9,P.d/2+.6]];for(const [u,v] of cs)gy+=worldH(wx(P.at.x+u,P.at.z+v),wz(P.at.x+u,P.at.z+v))/4;
          for(let a=0;a<=6;a++)for(let b=0;b<=2;b++){const u=P.at.x+(a/6-.5)*P.w,v=P.at.z+(b/2-.5)*P.d;top=Math.max(top,worldH(wx(u,v),wz(u,v)));} /* the land under the opening: the lid lies just over its highest point */
          P.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});Object.assign(P,PKIT.places.towerpit({key:site.id,lid:+(top-gy+.03).toFixed(3)}));
          const mx=wx(P.at.x,P.at.z),mz=wz(P.at.x,P.at.z);P.group.position.set(mx,gy,mz);P.group.rotation.y=ry;P.group.userData.noBake=true;group.add(P.group);
          H.pit={x:mx,z:mz,y:gy,u:P.at.x,v:P.at.z,w:P.w,d:P.d,tris:P.tris,draws:P.draws,out:{x:wx(P.at.x-P.w/2-1.6,P.at.z),z:wz(P.at.x-P.w/2-1.6,P.at.z),yaw:Math.atan2(c,-s_)}};}
        const hu=(H.hatch.x0+H.hatch.x1)/2,hv=(H.hatch.z0+H.hatch.z1)/2;
        H.cellar={id:`g_${site.id}_towercellar`,type:'towercellar',byAim:true,siteId:site.id,name:`${site.name} — the cellar`,keeper:'',reg,style:'irish',w:12,d:9,two:false,
          doorX:wx(hu,hv),doorZ:wz(hu,hv),doorFace:'S',exitX:wx(hu,hv+1.3),exitZ:wz(hu,hv+1.3),exitYaw:ry+Math.PI};
        ZONES.world.houses.push(H.cellar);}
    }catch(e){console.warn('towerhouse',site.id,e);}
    if(abbeyHere)try{const A=PKIT.places.abbey({key:site.id}),ry=streets.length?Math.atan2(ax,az):r()*Math.PI*2,y=worldH(cx,cz)-.06,c=Math.cos(ry),s_=Math.sin(ry),g=A.group;
      g.position.set(cx,y,cz);g.rotation.y=ry;g.userData.noBake=true;group.add(g);
      for(const b of A.sol)sol.push({cx:cx+b.x*c+b.z*s_,cz:cz-b.x*s_+b.z*c,rx:b.w/2,rz:b.d/2,c:Math.cos(ry+b.ry),s:Math.sin(ry+b.ry),h:b.h,bt:'wall',abbey:true});
      const mx=new THREE.Matrix4().makeRotationY(ry).setPosition(cx,y,cz),lo=A.far.map(([fg,col])=>[fg,mx,new THREE.Color(col)]);
      const far=new THREE.Mesh(mergeGeos(lo),VC_MAT);far.name='abbey far';far.userData.noBake=true;far.castShadow=true;far.receiveShadow=true;far.visible=false;group.add(far);lo.forEach(([fg])=>fg.dispose());
      S.abbey={ry,tris:A.tris,draws:A.draws,top:A.top,church:A.church,tower:A.tower,cross:A.cross,cells:A.cells,gatehouse:A.gatehouse};S.abbeyLod={hi:g,lo:far,x:cx,z:cz,r:A.cashel.r1};
    }catch(e){console.warn('abbey',site.id,e);}
    if(plan.ruins&&!S.abbey&&!S.towerHouse){for(let i=0;i<plan.ruins;i++){const ang=r()*Math.PI*2,rad0=8+r()*(pad-16);addMesh(ruinGeo(r),cx+Math.cos(ang)*rad0,cz+Math.sin(ang)*rad0,r()*Math.PI,2.2);}}
    // S1735 (card F8; OG-121's "round cairns", Michael's 3 A on #305) — a generated stone ring in the Gatelands on the new look keeps a
    // passage cairn at its middle (PKIT.places.cairn, places.js's gatelandsCairn): its door turned to the first road out as the ruins' are,
    // the kerb, the facade, the passage's and the chamber's slabs and the entrance stone solids, the passage and the chamber open and dark;
    // its far copy a dome, a ring and a box (S.cairnLod). The ring's stones stand wider round it, twelve at 22 m, none on the door's line.
    const cairnKit=site.kind==='poi'&&/^c\d+_\d+_s\d+$/.test(site.id)&&window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.cairn&&nationOf(ni,nj).people==='gatelander';
    if(cairnKit)try{const A=PKIT.places.cairn({key:site.id}),ry=streets.length?Math.atan2(ax,az):r()*Math.PI*2,y=worldH(cx,cz)-.06,c=Math.cos(ry),s_=Math.sin(ry),g=A.group;
      g.position.set(cx,y,cz);g.rotation.y=ry;g.userData.noBake=true;group.add(g);
      for(const b of A.sol)sol.push({cx:cx+b.x*c+b.z*s_,cz:cz-b.x*s_+b.z*c,rx:b.w/2,rz:b.d/2,c:Math.cos(ry+b.ry),s:Math.sin(ry+b.ry),h:b.h,bt:'wall',cairn:true});
      const mx=new THREE.Matrix4().makeRotationY(ry).setPosition(cx,y,cz),lo=A.far.map(([fg,col])=>[fg,mx,new THREE.Color(col)]);
      const far=new THREE.Mesh(mergeGeos(lo),VC_MAT);far.name='cairn far';far.userData.noBake=true;far.castShadow=true;far.receiveShadow=true;far.visible=false;group.add(far);lo.forEach(([fg])=>fg.dispose());
      S.cairn={ry,y0:y,tris:A.tris,draws:A.draws,top:A.top,door:A.door,passage:A.passage,chamber:A.chamber,basins:A.basins,entrance:A.entrance,r:A.r,kerb:A.kerb};S.cairnLod={hi:g,lo:far,x:cx,z:cz,r:A.r};
    }catch(e){console.warn('cairn',site.id,e);}
    if(plan.stones&&S.cairn){const n=12,a0=Math.PI/2-S.cairn.ry;for(let i=0;i<n;i++){const ang=a0+(i+.5)/n*Math.PI*2;addMesh(standingStoneGeo(r),cx+Math.cos(ang)*22,cz+Math.sin(ang)*22,ang,.6);}}
    else if(plan.stones){for(let i=0;i<plan.stones;i++){const ang=i/plan.stones*Math.PI*2;addMesh(standingStoneGeo(r),cx+Math.cos(ang)*11,cz+Math.sin(ang)*11,ang,.6);}}
    // Footpaths and streets as flat ribbons on the pad.
    // S193 — footpaths: straight from the door to its street when nothing stands between; otherwise a dog-leg out
    // of the door, along the gap beside the house in the way and on to the street; with no way through, none (a
    // back-row door's path used to run straight through the house in front: 7–18% of footpath in a town)
    {const blds=sol.filter(b=>b.bt);const inB=(x,z,own)=>blds.some(b=>{if(b.hid===own)return false;const ex=x-b.cx,ez=z-b.cz,c=b.c==null?1:b.c,s_=b.s||0;return Math.abs(ex*c-ez*s_)<b.rx+.5&&Math.abs(ex*s_+ez*c)<b.rz+.5;});
      /* S2797 — nor across a terrace's wall (terrWalls stands it after the paths): a footpath takes an edge only by a climbing street's stair */
      const onEdge=(x,z)=>{if(!TT)return false;const [s,v]=terrSV(TT,x,z);if(Math.abs(v-Math.round(v/TT.G)*TT.G)<TERR.STAIR_HW)return false;for(const E of TT.E)if(s>E-TERR.WALL-.6&&s<E+.4)return true;return false;};
      const clear=(a,b,own)=>{const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(L/.4));for(let k=0;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;if(inB(x,z,own)||onEdge(x,z))return false;}return true;};
      const clearPath=(P,own)=>{for(let k=0;k<P.length-1;k++)if(!clear(P[k],P[k+1],own))return false;return true;};
      for(const q of footReq){if(q.lot.kit&&q.lot.kit.path){paths.push({w:1.3,pts:q.lot.kit.path});continue;} /* S1143 — the keep's, from the tower's door out through the gate */
        const F={x:q.fx,z:q.fz},E={x:q.ex,z:q.ez},own=q.hid;let P=[F,E];
        if(!clearPath(P,own)){P=null;const tx=q.lot.tx,tz=q.lot.tz,px_=-tz,pz_=tx;const A={x:F.x+tx*1.1,z:F.z+tz*1.1};
          outer:for(const o of [q.lot.w/2+1.4,q.lot.w/2+3,q.lot.w/2+5])for(const sd of [1,-1]){const B={x:A.x+px_*sd*o,z:A.z+pz_*sd*o},C={x:E.x+px_*sd*o,z:E.z+pz_*sd*o};
            const cand=[F,A,B,C,E];if(clearPath(cand,own)){P=cand;break outer;}}}
        if(P)paths.push({w:1.3,pts:P});}}
    if(TT)try{terrWalls(S,TT,(x,z)=>inPlot(x,z,.5));}catch(e){console.warn('terraces',e);} /* S2793 — the stack's walls and stairs */
    S.paths=paths; // S193 — kept for the checks on overlaps
    S.plots=PLOTS.map(P=>({type:P.type,x:P.x,z:P.z,w:P.w,d:P.d,ry:P.ry,tx:P.tx,tz:P.tz,lot:{x:P.lot.x,z:P.lot.z,w:P.lot.w,d:P.lot.d}})); // S1138 — the church's and the keep's plots, for the checks and the bawn
    if(paths.length){
      const pos=[],col=[];const tone=roadTone(cx,cz).clone().multiplyScalar(.92);
      paths.forEach(pth=>{const W=pth.w/2;
        // subdivide to ≤3u so every vertex sits on the terrain, never bridging a dip
        const fine=[];for(let i=0;i<pth.pts.length-1;i++){const a=pth.pts[i],b=pth.pts[i+1];const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3));for(let k=0;k<n;k++)fine.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n});}fine.push(pth.pts[pth.pts.length-1]);
        for(let i=0;i<fine.length-1;i++){const a=fine[i],b=fine[i+1];const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,nx=-dz/L*W,nz=dx/L*W;
        const v=[[a.x+nx,a.z+nz],[a.x-nx,a.z-nz],[b.x-nx,b.z-nz],[b.x+nx,b.z+nz]];
        const cross=(v[1][0]-v[0][0])*(v[2][1]-v[0][1])-(v[1][1]-v[0][1])*(v[2][0]-v[0][0]);
        const tri=cross<0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
        for(const k of tri){const [x,z]=v[k];pos.push(x,worldH(x,z)+.05,z);const g=1+(Math.random()-.5)*.12;col.push(tone.r*g,tone.g*g,tone.b*g);}}});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
      const nor=new Float32Array(pos.length);for(let i=1;i<nor.length;i+=3)nor[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.computeBoundingSphere();
      const pm=new THREE.Mesh(g,ROAD_MAT);pm.receiveShadow=true;pm.name='town paths';snowWatch(g);group.add(pm); // v80 S147
    }
    // Loot barrels and crates tucked beside buildings — everyday goods only.
    if(plan.rows>0){
      const nb=site.kind==='city'?10:site.kind==='town'?7:site.kind==='village'?4:2;
      const barrelMat=new THREE.MeshLambertMaterial({color:0x6a4418}),crateMat=new THREE.MeshLambertMaterial({color:0x7a5a28});
      let made=0;
      // S753 — twice as many (Michael's A on #245): the first nb draw on the town's stream as before, so every draw
      // after them (villagers, names, guards) is unchanged; the second nb on their own stream, keyed by the site.
      // settleSolid reads SETTLE, which does not hold this town yet, so the second half also keeps out of the town's own
      // solids (houses, the chapel, the barrels already placed); the first half is left as it was, draw for draw.
      const ownHit=(x,z,R)=>sol.some(s=>{const dx=x-s.cx,dz=z-s.cz;if(s.c!==undefined){const lx=dx*s.c-dz*s.s,lz=dx*s.s+dz*s.c;return Math.abs(lx)<s.rx+R&&Math.abs(lz)<s.rz+R;}return Math.abs(dx)<s.rx+R&&Math.abs(dz)<s.rz+R;});
      // S1343 (card F6, Michael's A on #642) — none in the coaching inn's plot (its gateway, yard and stables, PLOTS' 'inn' lot): a second-half
      // spot there is passed over; a first-half spot steps out past the plot's nearer side or its back, 0.5 m into the plot's own margin,
      // drawing nothing, so every draw after it is as before (S817's rule), and is dropped only if that spot is not clear either.
      // S3020 — and none in a church's plot that holds the gods' row (lot.gods): its yard, its row and, in Aurenne, the walk inside the railing,
      // on the same rule (c7_1_s7's crate stood in the walk, red in kitgods once the town was laid after its neighbours' chunks)
      const innP=PLOTS.find(P=>P.type==='inn'),YARDS=[...(innP?[{L:innP.lot,tx:innP.tx,tz:innP.tz}]:[]),...PLOTS.filter(P=>P.type==='church'&&P.lot&&P.lot.gods).map(P=>({L:P,tx:P.tx,tz:P.tz}))];
      const yardAt=(x,z)=>YARDS.find(Y=>{const L=Y.L,ex=x-L.x,ez=z-L.z;return Math.abs(ex*Y.tx+ez*Y.tz)<L.d/2+.4&&Math.abs(ex*Y.tz-ez*Y.tx)<L.w/2+.4;}),inInnYard=(x,z)=>!!yardAt(x,z);
      const outOfYard=(x,z)=>{const Y=yardAt(x,z),L=Y.L,tx=Y.tx,tz=Y.tz,ex=x-L.x,ez=z-L.z,al=ex*tx+ez*tz,ac=ex*tz-ez*tx,hw=L.w/2+.5,hd=L.d/2+.5;
        const opts=[[al,hw],[al,-hw],[-hd,ac]].sort((a,b)=>Math.hypot(a[0]-al,a[1]-ac)-Math.hypot(b[0]-al,b[1]-ac));
        for(const [a,b] of opts){const X=L.x+tx*a+tz*b,Z=L.z+tz*a-tx*b;if(!ownHit(X,Z,.4)&&!solidAt(X,Z)&&!settleSolid(X,Z,.4)&&!yardAt(X,Z))return [X,Z];}return null;};
      const placeBarrels=(r,want,own)=>{const goal=made+want;
      for(let k=0;k<want*4&&made<goal;k++){
        const lot=use[Math.floor(r()*use.length)];if(!lot)break;
        const side=r()<.5?-1:1;let sx=lot.x-lot.tz*side*(lot.w/2+.9)+lot.tx*(r()-.5)*lot.d*.6,sz=lot.z+lot.tx*side*(lot.w/2+.9)+lot.tz*(r()-.5)*lot.d*.6;
        if(solidAt(sx,sz)||settleSolid(sx,sz,.4)||(own&&ownHit(sx,sz,.4)))continue;
        // S817 (the critic's s597: Droichead's 2 and 3 in the church and the inn, Portclare's 0 in the chapel) — a first-half spot
        // inside the town's own solids steps out to the nearest clear spot on a fixed ring of offsets, drawing nothing, so every
        // draw after it is as before; its id is its index, so its loot and its saved state do not move with it.
        if(!own&&ownHit(sx,sz,.4)){let to=null;for(let ring=1;ring<=8&&!to;ring++)for(let k=0;k<12;k++){const a=k*Math.PI/6,x=sx+Math.cos(a)*ring*.3,z=sz+Math.sin(a)*ring*.3;if(!ownHit(x,z,.4)&&!solidAt(x,z)&&!settleSolid(x,z,.4)){to=[x,z];break;}}
          if(to){sx=to[0];sz=to[1];}}
        if(inInnYard(sx,sz)){if(own)continue;const to=outOfYard(sx,sz);if(!to)continue;sx=to[0];sz=to[1];}
        const y=worldH(sx,sz);const kind=r()<.55?'barrel':'crate';let g,top;
        if(kind==='barrel'){const B=kitBarrel(1.75,0x6a4418);g=B.body;g.position.set(sx,y,sz);top=B.top;top.position.set(sx,y+.96,sz);} // S200 — the kit's barrel
        else{g=new THREE.Mesh(SK.rbox(.9,.8,.9,.05,2),crateMat);g.position.set(sx,y+.4,sz);g.rotation.y=r()*.6;top=new THREE.Mesh(new THREE.BoxGeometry(.92,.06,.92),new THREE.MeshLambertMaterial({color:0x5a3e18}));top.position.set(sx,y+.83,sz);top.rotation.y=g.rotation.y;}
        g.castShadow=true;group.add(g);group.add(top);
        let items=(typeof rollContainerLoot==='function'?rollContainerLoot('barrel',1,null,.9,site.id+':barrel:'+made+':'+lootDay(),worldTierAt(site.x,site.z)):[])||[];
        items=items.filter(it=>it&&it.dmg==null&&it.def==null&&!it.slot&&it.type!=='weapon'&&it.type!=='armor');
        if(!items.length)items.push(pick(r,[{name:'Tallow Candle',ico:'🕯️',type:'misc',weight:.2,sellMult:.3,buyPrice:4},{name:'Coil of Rope',ico:'🪢',type:'misc',weight:1,sellMult:.3,buyPrice:9},{name:'Salt Sack',ico:'🧂',type:'misc',weight:.6,sellMult:.3,buyPrice:6},{name:'Hard Bread',ico:'🍞',type:'potion',heal:6,weight:.3,sellMult:.2,buyPrice:3},{name:'Wax-sealed Letter',ico:'✉️',type:'misc',weight:.05,sellMult:.5,buyPrice:12},{name:'Tin Cup',ico:'🥛',type:'misc',weight:.3,sellMult:.3,buyPrice:3}]));
        items.forEach(it=>{if(it.qty==null)it.qty=1;});
        const c={id:site.id+':barrel:'+made,x:sx,z:sz,y,name:kind==='barrel'?'Barrel':'Crate',displayName:kind==='barrel'?'Barrel':'Crate',items,zone:'world',kind,g,top,opened:false,_settle:site.id};
        if(typeof ZONE_CORPSES!=='undefined')ZONE_CORPSES.push(c);S.loot=S.loot||[];S.loot.push(c);
        sol.push({cx:sx,cz:sz,rx:.5,rz:.5});made++;
      }};
      placeBarrels(r,nb,false);placeBarrels(seededRng(site.id,'barrels2'),nb,true);
    }
    // Villagers on the plaza by day.
    if(plan.rows>0){
      const nv=site.kind==='city'?6:site.kind==='town'?4:site.kind==='village'?3:1;
      for(let i=0;i<nv;i++){
        const ang=r()*Math.PI*2,rad0=4+r()*8;
        const def=makeDef(site,reg,r,'Villager',newName(),{x:cx+Math.cos(ang)*rad0,z:cz+Math.sin(ang)*rad0,bCol:pick(r,[0x5a4030,0x3a5a3a,0x604828,0x504058,0x6a5a3a]),sCol:pick(r,[0xd4a878,0xc09070,0xb08060]),role:pick(r,['villager','farmer','old woman','fisher','kid'])});
        def.role='Villager';
        const vn=spawnNPC(def,r()*Math.PI*2,false);vn.sched={type:'villager',plaza:{x:cx,z:cz},padR:Math.max(10,pad-22)};snpcs.push(vn);
      }
    }
    // v80 S166 — a rich town (prosperity 60 or more) puts a third man on the night watch; he sleeps by day.
    // Spawned last so the draws before it (names, barrels, villagers) are the same as before Session 166.
    if(snpcs.some(n=>n.sched&&n.sched.type==='guard')&&prosperity(site)>=60){
      const def=makeDef(site,reg,r,'Guard',newName(),{nameKey:'w2',x:cx-4,z:cz+4,bCol:NAT.banner,sCol:0x808090});
      const wn=spawnNPC(def,0,true);wn.sched={type:'watch',a:{x:cx-4,z:cz+4},b:{x:cx+4,z:cz-4}};snpcs.push(wn);
    }
    // S268 — a day constable (Michael, issue #41: B): a town without walls has only its night watchman, who sleeps by day,
    // so nobody kept the law there from 6:30 to 19h. A second man walks the plaza by day and sleeps by night; he halts,
    // follows and is sent indoors as any guard on duty. Spawned last, so every draw before him is as it was.
    if(snpcs.some(n=>n.sched&&n.sched.type==='watch')&&!snpcs.some(n=>n.sched&&n.sched.type==='guard')){
      const def=makeDef(site,reg,r,'Guard',newName(),{nameKey:'c',x:cx-5,z:cz-3,bCol:0x3a3a48,sCol:0xb89878,role:'constable'});def.role='Guard';
      const cn=spawnNPC(def,0,true);cn.sched={type:'constable',a:{x:cx-6,z:cz-3},b:{x:cx+6,z:cz+3}};snpcs.push(cn);
    }
    // S740 — two gate guards in every walled town (Michael's A on #242). A town with one road in had one, as one street reaches
    // the ring. The second stands at the same gate by day, across the street from the first, and at night takes the beat from
    // the far side of the loop (the beat spreads its men evenly by their order). Spawned last, so every draw before him is as it was.
    {const G=snpcs.filter(n=>n.sched&&n.sched.type==='guard');
      if(plan.walls&&G.length===1){const a=G[0].sched.a,q={x:a.x-3,z:a.z};const L=Math.hypot(cx-q.x,cz-q.z)||1,ux=(cz-q.z)/L,uz=-(cx-q.x)/L,ix=(cx-q.x)/L,iz=(cz-q.z)/L;
        /* his post: across the street, else beside the street on either hand, else a step in; the first spot that is open ground */
        const C=[[-3,0],[ux*3,uz*3],[-ux*3,-uz*3],[ix*3-3,iz*3],[ix*4,iz*4],[ix*6,iz*6]].map(([dx,dz])=>({x:q.x+dx,z:q.z+dz})).filter(c=>Math.hypot(c.x-a.x,c.z-a.z)>1.5);
        const lend=!SETTLE.has(site.id);if(lend)SETTLE.set(site.id,S); /* the town's own walls and houses, which solidAt reads from SETTLE once it is built */
        const p2=C.find(c=>!solidAt(c.x,c.z))||C[0];if(lend)SETTLE.delete(site.id);
        const def=makeDef(site,reg,r,'Guard',newName(),{nameKey:'g1',x:p2.x,z:p2.z,bCol:NAT.banner,sCol:0x808090});
        const gn=spawnNPC(def,Math.atan2(cx-q.x,cz-q.z),true);gn.sched={type:'guard',a:p2,b:p2};snpcs.push(gn);}}
    if(S.dead)clearDead(); // S269 — the villagers and the watch are drawn after the ruin's clearing (so the draws stay put): a ruin keeps nobody in the street
    if(S._forge&&storyRuin(site)&&typeof buildBramBody==='function'){ // S270 — Bram's body at his forge, as in the legacy burned zone
      for(let k=ZONE_CORPSES.length-1;k>=0;k--)if(ZONE_CORPSES[k].bramBody&&ZONE_CORPSES[k].zone==='world')ZONE_CORPSES.splice(k,1);
      buildBramBody(group,S._forge.x,worldH(S._forge.x,S._forge.z),S._forge.z,'world');}
    // S1455 (card F6, Michael's C on #744) — the village's farm (villageFarm laid it and its pad as the cell loaded): the kit's farmstead
    // round its yard (#498 A), its house to the road; every building, wall, pier, the gate's leaf and each thing in the yard a solid; its
    // far copy a box and a roof prism for the house, the byre and the barn and a box for each wall (S.farmLod, by houseLod's rule); smoke
    // from the house's two gable stacks. Nothing in it opens yet: the farmhouse's room is the next session's.
    // S1473 — the farmstead's build is buildFarm (below), which a lone farm in the country calls too (genSettlement's 'farm' kind)
    if(site._farm)buildFarm(site._farm,newName);
    function buildFarm(F,nameFn){if(typeof PKIT==='undefined'||!PKIT.gl||!PKIT.gl.farmstead)return;try{const FS=PKIT.gl.farmstead({kind:'yard',r:PKIT.stream(`${F.id}:windows`),paint:['red','green','blue','black'][Math.floor(PKIT.stream(F.id)()*4)]}),U=FS.userData;
      const y=worldH(F.cx,F.cz),c=Math.cos(F.ry),s_=Math.sin(F.ry),mx=new THREE.Matrix4().makeRotationY(F.ry).setPosition(F.x,y,F.z),lo=[],lime=new THREE.Color(.86,.84,.79),stone=new THREE.Color(.62,.60,.56),slate=new THREE.Color(.24,.26,.30);
      FS.position.set(F.x,y,F.z);FS.rotation.y=F.ry;FS.name='farmstead';FS.userData.noBake=true;FS.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});group.add(FS);
      for(const p of U.foot){const u=(p.x0+p.x1)/2,v=(p.z0+p.z1)/2;sol.push(Object.assign({cx:F.x+u*c+v*s_,cz:F.z-u*s_+v*c,rx:(p.x1-p.x0)/2,rz:(p.z1-p.z0)/2,c,s:s_,bt:'wall',farm:p.name},p.name==='Farmhouse'&&!S.dead?{bt:'home',hid:`g_${site.id}_${FARM_N}`}:{}));
        const P=U.parts[{Farmhouse:'house',Byre:'byre',Barn:'barn'}[p.name]];
        if(P){const b=new THREE.BoxGeometry(p.x1-p.x0,P.eave,p.z1-p.z0).toNonIndexed();b.translate(u,P.eave/2,v);const along=p.x1-p.x0>=p.z1-p.z0,hl=Math.max(p.x1-p.x0,p.z1-p.z0)/2,hs=Math.min(p.x1-p.x0,p.z1-p.z0)/2,rf=kitRoof(hl+.3,hs+.3,P.eave,P.ridge);if(!along)rf.rotateY(Math.PI/2);rf.translate(u,0,v);lo.push([b,mx,p.name==='Barn'?stone:lime],[rf,mx,slate]);}
        else if(p.name==='wall'){const b=new THREE.BoxGeometry(p.x1-p.x0,1.4,p.z1-p.z0).toNonIndexed();b.translate(u,.7,v);lo.push([b,mx,lime]);}}
      const far=new THREE.Mesh(mergeGeos(lo),VC_MAT);far.name='farmstead far';far.userData.noBake=true;far.castShadow=true;far.receiveShadow=true;far.visible=false;group.add(far);lo.forEach(([g])=>g.dispose());
      const H=U.parts.house;for(const gx of [-1,1]){const x=gx*(H.w/2-.36);S.chimneys.push({x:F.x+x*c,y:y+H.ridge+.85,z:F.z-x*s_,t:'home',k:0});}
      S.farm={id:F.id,x:F.x,z:F.z,ry:F.ry,cx:F.cx,cz:F.cz,y,tris:U.tris,calls:U.calls,farTris:far.geometry.attributes.position.count/3,gate:{x:F.x+U.gate.x*c+U.gate.z*s_,z:F.z-U.gate.x*s_+U.gate.z*c},lot:U.lot,yard:U.yard,yardDoor:(U.doors||[]).find(d=>/^Farmhouse/.test(d.name))||null};
      S.farmLod={hi:FS,lo:far,x:F.cx,z:F.cz,r:FARM_R};
      // S1459 (card F9; Michael's C on #744, A on #303) — the farmhouse is a home: its front door is the kit's (the house's middle, on the
      // road side), a farmer keeps it, and the room inside is the farmhouse's own (buildKitFarmhouse). Its id is the town's g_<site>_<n>, n
      // FARM_N, past every lot's (idOf: 1000 and up). Drawn from the town's stream after everything else, so no earlier draw moves. A
      // burned or abandoned village keeps nobody at its farm either.
      if(!S.dead){const fh=U.foot.find(p=>p.name==='Farmhouse'),v=fh.z1+.15,doorX=F.x+v*s_,doorZ=F.z+v*c,tx=s_,tz=c,exX=doorX+tx*2.4,exZ=doorZ+tz*2.4,resident=nameFn();
        const rdef=makeDef(site,reg,r,'Villager',resident,{nameKey:'farm',keepName:!!F.lone,x:doorX+tx*1.4+tz*1.0,z:doorZ+tz*1.4-tx*1.0,bCol:pick(r,[0x5a4030,0x3a5a3a,0x604828,0x504058,0x6a5a3a]),sCol:pick(r,[0xd4a878,0xc09070,0xb08060]),role:'farmer'});
        /* S1482 — a lone farm's farmer keeps the name the farm is known by on the map before it is built (loneFarmName): keepName */
        rdef.roleTag='farmer';rdef.role='Villager';rdef._farm=F.id; /* S2008 — whose stock (farmerRefuses) */
        const hh={id:`g_${site.id}_${FARM_N}`,doorX,doorZ,doorFace:cardinalFace(tx,tz),exitX:exX,exitZ:exZ,exitYaw:Math.atan2(-tx,-tz),name:`${rdef.name}'s Farm`,keeper:rdef.name,_twin:rdef._twin,type:'home',tagline:'',bCol:rdef.bCol,sCol:rdef.sCol,dlg:rdef,
          w:U.parts.house.w,d:U.parts.house.d,two:true,reg,style:st===STYLE.stone?'stone':st===STYLE.garrison?'garrison':reg,roleTag:'farmer',siteKind:site.kind,siteId:site.id,kit:{kind:'farm',paint:'green'},farm:F.id};
        if(ownedHouse(hh.id)){hh.name='Your Farm';hh.ownedByPlayer=true;}else rdef._extra.unshift(...houseTopics(hh));
        houses.push(hh);if(!hh.ownedByPlayer)S.residents.push({def:rdef,ry:F.ry+Math.PI,n:null,door:{x:exX,z:exZ},farm:true});
        // S1480 (card F9; Michael's C on #744, A on #303; OG-115, OG-114) — the byre opens: its half-door nearer the farmhouse's yard door
        // (the k-th of the farmstead's 'Byre, half-door's is the room's k-th, PKIT.gl.byre), the room inside the byre's own (buildKitByre).
        // Nobody keeps it and it is never locked (its half-doors stand open, as the prototype draws them); its id is FARM_N+1, so no earlier
        // id or draw moves. It carries the farm's id on its kit, not as .farm, which names the farmhouse. S1475 — and the barn the same way,
        // FARM_N+2: its cart arch or its stable door, whichever is nearer (PKIT.gl.barn, buildKitBarn)
        for(const [kind,re,n,word] of [['byre',/^Byre/,1,'Byre'],['barn',/^Barn/,2,'Barn']]){const BD=(U.doors||[]).filter(d=>re.test(d.name)),yd=S.farm.yardDoor,W_=d=>({x:F.x+d.x*c+d.z*s_,z:F.z-d.x*s_+d.z*c,nx:d.nx*c+d.nz*s_,nz:-d.nx*s_+d.nz*c});
          if(BD.length){let k=0;if(yd&&BD.length>1){const dd=d=>Math.hypot(d.x-yd.x,d.z-yd.z);k=dd(BD[1])<dd(BD[0])?1:0;}const D_=W_(BD[k]),bx_=D_.x+D_.nx*1.4,bz_=D_.z+D_.nz*1.4;
            houses.push({id:`g_${site.id}_${FARM_N+n}`,doorX:D_.x,doorZ:D_.z,doorFace:cardinalFace(D_.nx,D_.nz),exitX:bx_,exitZ:bz_,exitYaw:Math.atan2(-D_.nx,-D_.nz),name:hh.ownedByPlayer?`Your ${word}`:`${rdef.name}'s ${word}`,keeper:'',type:kind,tagline:'',
              w:U.parts[kind].w,d:U.parts[kind].d,two:kind==='barn',reg,style:hh.style,siteKind:site.kind,siteId:site.id,kit:{kind,farm:F.id,door:k}});}}}
    }catch(e){console.warn('farm',e);}}
    /* S1657 (arenas-build.md session 2, Michael's B on #914) — the Mark's training yard behind each Fighters' Guild hall of a Markish
       town or city, on the new look: PKIT.mk.yard, its ring 5 m round (YARD_R). Its place is searched once the town's lots, plots and
       solids all stand: behind the hall first (back from its front by 0.8 m to 12 m past its own depth, slid along it up to 6 m each
       way), then off either end, the first that is inside the walls, clear of every road and street by 1.5 m, of every lot, plot and
       solid by 0.6 m over the yard's 6.9 m reach (the rope, the rack and the bench), and on ground that falls under 1.6 m across it. The
       yard's centre, its rope and the rack's front are S.yards (yardAt reads them); the rack and the bench are solids. A town with no
       such room has no yard. */
    /* S1658 — a clear place for a round piece of the Mark (a yard, a ring) of reach YR at x,z: inside the walls (out false) clear of every
       street, or outside them (out true); either way clear of every road by 1.5 m, of every lot, plot and solid by 0.6 m, on ground that
       falls under 1.6 m across it (S1657's test, shared) */
    const kitLots=()=>use.filter(l=>l&&l.w),kitRc=(P,x,z)=>{const c=Math.cos(P.ry||0),s_=Math.sin(P.ry||0),ex=x-P.x,ez=z-P.z,u=ex*c-ez*s_,v=ex*s_+ez*c;return Math.hypot(Math.max(0,Math.abs(u)-P.w/2),Math.max(0,Math.abs(v)-P.d/2));};
    const kitClearAt=(x,z,out,YR)=>{const no=()=>false,lots=kitLots(),rc=kitRc,dc=Math.hypot(x-cx,z-cz);if(out?dc-YR<inner+3:dc+YR>inner-1)return no('wall');
        if(!out)for(const L of streetLines)if(Math.abs((x-L.px)*(-L.dz)+(z-L.pz)*L.dx)<YR+1.6)return no('street');
        for(let k=0;k<16;k++){const a=k/16*Math.PI*2,qx=x+Math.cos(a)*YR,qz=z+Math.sin(a)*YR,ri=roadInfo(qx,qz);if(ri&&ri.d<ROAD_HALF+1.5)return no('road');}
        {const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF+1.5+YR)return no('road0');}
        for(const l of lots)if(rc(l,x,z)<YR+.6)return no('lot');for(const P of PLOTS)if(rc(P,x,z)<YR+.6)return no('plot');
        for(const q of sol){const P=q.c!==undefined?{x:q.cx,z:q.cz,w:2*q.rx,d:2*q.rz,ry:Math.atan2(q.s,q.c)}:{x:q.cx,z:q.cz,w:2*q.rx,d:2*q.rz,ry:0};if(rc(P,x,z)<YR+.6)return no('sol');}
        let lo=worldH(x,z),hi=lo;for(let k=0;k<12;k++){const a=k/12*Math.PI*2;for(const f of [.5,1]){const y=worldH(x+Math.cos(a)*YR*f,z+Math.sin(a)*YR*f);lo=Math.min(lo,y);hi=Math.max(hi,y);}}return hi-lo<1.6||no('slope');};
    if(kitG&&window.OG_LOOK==='new'&&PKIT.mk&&PKIT.mk.yard&&nationOf(ni,nj).people==='markman'&&(site.kind==='town'||site.kind==='city'))try{
      S.yards=[];const YR=6.2,clearAt=(x,z,out)=>kitClearAt(x,z,out,YR);
      for(const h of houses){if(h.type!=='guild_f')continue;const lot=use.find(l=>l.id===h.id);if(!lot)continue;
        const tx=lot.tx,tz=lot.tz,sx=tz,sz=-tx;let at=null;
        for(const [ux,uz,half,vx,vz,wide] of [[-tx,-tz,lot.d/2,sx,sz,lot.w],[sx,sz,lot.w/2,-tx,-tz,lot.d],[-sx,-sz,lot.w/2,-tx,-tz,lot.d]]){
          for(let dd=.8;dd<=12&&!at;dd+=1)for(const sl of [0,2,-2,4,-4,6,-6]){const x=lot.x+ux*(half+YR+dd)+vx*sl,z=lot.z+uz*(half+YR+dd)+vz*sl;if(clearAt(x,z,false)){at={x,z};break;}}
          if(at)break;}
        if(!at){const b0=Math.atan2(lot.x-cx,lot.z-cz); /* no room in the blocks behind it: outside the walls on the hall's side, as Rowe's ring is */
          for(const da of [0,.2,-.2,.4,-.4,.6,-.6,.8,-.8,1.05,-1.05,1.3,-1.3]){for(let dd=4;dd<=20&&!at;dd+=2){const rr=inner+YR+dd,x=cx+Math.sin(b0+da)*rr,z=cz+Math.cos(b0+da)*rr;if(clearAt(x,z,true))at={x,z,out:true};}if(at)break;}}
        if(!at)continue;
        if(at.out&&!STAMPS.some(q=>q.id==='yard_'+site.id)){const st=addStamp({id:'yard_'+site.id,kind:'yard',noFlat:true,x:at.x,z:at.z,r:YR+.5,blend:1,y:0});try{clearScatterUnder([st]);}catch(e){}} /* the scatter cleared off it, the ground as it lies */
        const ry=Math.atan2(lot.x-at.x,lot.z-at.z),c=Math.cos(ry),s_=Math.sin(ry),y0=worldH(at.x,at.z),W_=(lx,lz)=>[at.x+lx*c+lz*s_,at.z-lx*s_+lz*c];
        const Y=PKIT.mk.yard((lx,lz)=>{const [x,z]=W_(lx,lz);return worldH(x,z)-y0;});
        Y.group.position.set(at.x-cx,y0,at.z-cz);Y.group.rotation.y=ry;kitG.add(Y.group);
        {const P=[],I=[],n=16,er=Y.R+.6;P.push(0,worldH(at.x,at.z)-y0+.04,0);for(let k=0;k<n;k++){const a_=k/n*Math.PI*2,lx=Math.cos(a_)*er,lz=Math.sin(a_)*er,[wx,wz]=W_(lx,lz);P.push(lx,worldH(wx,wz)-y0+.04,lz);I.push(0,1+(k+1)%n,1+k);} /* its far copy: the earth, a disc of 16 */
          const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setIndex(I);const eg=e.toNonIndexed();e.dispose();eg.computeVertexNormals();kitLo.push([eg,new THREE.Matrix4().makeRotationY(ry).setPosition(at.x,y0,at.z),new THREE.Color(.36,.29,.21)]);}
        const sols=[];for(const [P,hh] of [[Y.rack,1.7],[Y.bench,.5]]){const [x,z]=W_(P.x,P.z),q={cx:x,cz:z,rx:P.w/2,rz:P.d/2,c,s:s_,h:hh,yard:true};sol.push(q);sols.push(q);}
        const [rkx,rkz]=W_(0,Y.rack.z-.9);
        S.yards.push({id:`${site.id}:yard`,site:site.id,house:h.id,x:at.x,z:at.z,out:!!at.out,y:y0,ry,r:Y.R,rack:{x:rkx,z:rkz},tris:Y.tris,draws:Y.draws,sols});
        Object.defineProperty(h,'_yard',{value:`${site.id}:yard`,configurable:true,writable:true});Object.defineProperty(h,'_yardAt',{value:{x:at.x,z:at.z,ry,r:Y.R},configurable:true,writable:true});} /* S2142, S2151 — the hall keeps its yard's racks (curesOf, 50-travel.js), stood beside its ring (townRacks, 82); neither saved */
    }catch(e){console.warn('yard',e);}
    /* S1658 (arenas-build.md session 2, Michael's B on #914) — the ladder's ring at each of its sites (ladderSites: Caer Slige, the Mark's
       cities, padded with its largest towns to four), on the new look: PKIT.mk.ring, 8 m round (LADDER_R) with its stands and post, 12.4 m
       reach in all. No block has that room, so it stands outside the walls, as Rowe's ring does: searched round the town from the side
       away from the main road (2 m steps out to 24 m, 0.2 rad round), clear as the yard is (kitClearAt) and of the yard's own ring and of
       Rowe's (east of Caer Slige's walls, the duel's) by 3 m. Its gate faces the town. A noFlat stamp clears the scatter under it; each
       stand's arc segment and the post are solids. S.ring holds its centre, the gate (where the ring master takes your call: ladderCall)
       and the post (its names: ringPostLines). A town with no clear place has none. */
    if(kitG&&window.OG_LOOK==='new'&&PKIT.mk&&PKIT.mk.ring&&typeof ladderSites==='function')try{
      if(ladderSites().some(q=>q.id===site.id)){const YR=12.4,avoid=(S.yards||[]).map(Y=>({x:Y.x,z:Y.z,r:Y.r+1.9}));
        if(site.anchor==='caer_slige')avoid.push({x:site.x+(site.pad||30)+14,z:site.z,r:7});
        const b0=Math.atan2(-ax,-az);let at=null;
        for(let k=0;k<32&&!at;k++){const da=(k&1?-1:1)*Math.ceil(k/2)*.2;for(let dd=4;dd<=24&&!at;dd+=2){const rr=inner+YR+dd,x=cx+Math.sin(b0+da)*rr,z=cz+Math.cos(b0+da)*rr;
          if(avoid.some(A=>Math.hypot(x-A.x,z-A.z)<YR+A.r+3))continue;if(kitClearAt(x,z,true,YR))at={x,z};}}
        if(at){const st=addStamp({id:'ring_'+site.id,kind:'ring',noFlat:true,x:at.x,z:at.z,r:YR+.5,blend:1,y:0});try{clearScatterUnder([st]);}catch(e){}
          const ry=Math.atan2(cx-at.x,cz-at.z),c=Math.cos(ry),s_=Math.sin(ry),y0=worldH(at.x,at.z),W_=(lx,lz)=>[at.x+lx*c+lz*s_,at.z-lx*s_+lz*c];
          const G=PKIT.mk.ring((lx,lz)=>{const [x,z]=W_(lx,lz);return worldH(x,z)-y0;});
          G.group.position.set(at.x,y0,at.z);G.group.rotation.y=ry;G.group.userData.noBake=true;group.add(G.group); /* its own near and far (S.ringLod), measured from the ring: the town's is from its centre, and 20 m past the walls it would only ever show the far copy */
          let lo=null;{const P=[],I=[],n=20,er=G.R+1;P.push(0,.04,0);for(let k=0;k<n;k++){const a_=k/n*Math.PI*2,lx=Math.cos(a_)*er,lz=Math.sin(a_)*er,[wx,wz]=W_(lx,lz);P.push(lx,worldH(wx,wz)-y0+.04,lz);I.push(0,1+(k+1)%n,1+k);} /* its far copy: the earth, a disc of 20 */
            const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setIndex(I);const eg=e.toNonIndexed();e.dispose();eg.computeVertexNormals();
            lo=new THREE.Mesh(mergeGeos([[eg,new THREE.Matrix4().makeRotationY(ry).setPosition(at.x,y0,at.z),new THREE.Color(.36,.29,.21)]]),VC_MAT);eg.dispose();lo.name='ring far';lo.userData.noBake=true;lo.receiveShadow=true;lo.visible=false;group.add(lo);}
          S.ringLod={hi:G.group,lo,x:at.x,z:at.z,r:YR*2};
          const sols=[];for(const P of [...G.stands,{...G.post,ry:0,h:3.1}]){const [x,z]=W_(P.x,P.z),r_=ry+(P.ry||0),q={cx:x,cz:z,rx:P.w/2,rz:P.d/2,c:Math.cos(r_),s:Math.sin(r_),h:P.h,ring:true};sol.push(q);sols.push(q);}
          const [gx,gz]=W_(G.gate.x,G.gate.z+.6),[qx,qz]=W_(G.post.x,G.post.z+.6);
          S.ring={id:`${site.id}:ring`,site:site.id,x:at.x,z:at.z,y:y0,ry,r:G.R,gate:{x:gx,z:gz},post:{x:qx,z:qz},tris:G.tris,draws:G.draws,sols,paint:G.paint};
          try{G.paint(ringPostNames(site.id));}catch(e){}}} /* S1662 — the names cut on the post's boards; houseLod repaints them when they change */
    }catch(e){console.warn('ring',e);}
    S.reach=t_reach(sol,site);
    /* S1216 — a door that faces the next building across a lane of 2.5 m had its step-out point (2.4 out) in that building's
       footprint (14 of Dunmore's 58 on the new look): it is pulled back along the same line, a quarter metre short of the first
       solid, once every solid of the town stands. A clear exit is left as it was; the keeper's door and the inn's go with it. */
    {const R=.3,hit=(x,z)=>sol.some(s=>{const dx=x-s.cx,dz=z-s.cz;if(s.c!==undefined){const lx=dx*s.c-dz*s.s,lz=dx*s.s+dz*s.c;return Math.abs(lx)<s.rx+R&&Math.abs(lz)<s.rz+R;}return Math.abs(dx)<s.rx+R&&Math.abs(dz)<s.rz+R;});
      for(const h of houses){if(h.exitX==null||!hit(h.exitX,h.exitZ))continue;const L=Math.hypot(h.exitX-h.doorX,h.exitZ-h.doorZ);if(L<1)continue;
        const ux=(h.exitX-h.doorX)/L,uz=(h.exitZ-h.doorZ)/L;let t=.35;while(t<L&&!hit(h.doorX+ux*t,h.doorZ+uz*t))t+=.05;
        const u=Math.max(.6,t-.3),nx=h.doorX+ux*u,nz=h.doorZ+uz*u;if(hit(nx,nz))continue;
        for(const n of snpcs)if(n.sched&&n.sched.door&&Math.abs(n.sched.door.x-h.exitX)<.01&&Math.abs(n.sched.door.z-h.exitZ)<.01){n.sched.door.x=nx;n.sched.door.z=nz;}
        if(S.innDoor&&Math.abs(S.innDoor.x-h.exitX)<.01&&Math.abs(S.innDoor.z-h.exitZ)<.01){S.innDoor.x=nx;S.innDoor.z=nz;}
        for(const res of S.residents)if(res.door&&Math.abs(res.door.x-h.exitX)<.01&&Math.abs(res.door.z-h.exitZ)<.01){res.door.x=nx;res.door.z=nz;} /* S3104 — and a resident's, who is spawned later by distance with this door (houseexits read 0.55 m off on a slow runner) */
        h.exitX=nx;h.exitZ=nz;}}
    if(kitG){S.kitTris=PKIT.mergeByMaterial(kitG);S.kitCalls=kitG.children.length; // S1072 — the kit's houses, one mesh per material
      const lo=new THREE.Mesh(mergeGeos(kitLo),VC_MAT);lo.name='kit houses far';lo.userData.noBake=true;lo.castShadow=true;lo.receiveShadow=true;lo.visible=false;group.add(lo);kitLo.forEach(([g])=>g.dispose()); /* S1073 — and their far copy */
      if(kitLoLit.length){const L=new THREE.Mesh(mergeGeos(kitLoLit),PKIT.au.mats().lit);L.name='kit houses far lit';L.userData.noBake=true;lo.add(L);kitLoLit.forEach(([g])=>g.dispose());}
      if(kitLoMk.length){const L=new THREE.Mesh(mergeGeos(kitLoMk),PKIT.mk.mats().glow);L.name='kit houses far glow';L.userData.noBake=true;lo.add(L);kitLoMk.forEach(([g])=>g.dispose());} /* S3068 — the Mark's lamplit windows from outside the town */
      if(kitLoGlass.length){const G=new THREE.Mesh(mergeGeos(kitLoGlass),PKIT.gl.mats().glass);G.name='kit houses far glass';G.userData.noBake=true;lo.add(G);kitLoGlass.forEach(([g])=>g.dispose());} /* S3067 — a Gatelands house's windows from outside the town: the near panes' own glass (kitWindowsTick lights it amber by night), not a grey quad, so a town seen from a road at night is lit as it is from its square */ /* S3046 — a lamplit room seen from outside the town: the near house's own roll (h.lit), on its material, so kitWindowsTick lights both; shown with the far copy */
      let r=0;for(const l of use)if(l.kit)r=Math.max(r,Math.hypot(l.x-cx,l.z-cz)+(l.kit.r||Math.max(l.w,l.d)/2)); /* S1143 — the keep's reach is its bawn's */for(const Y of S.yards||[])r=Math.max(r,Math.hypot(Y.x-cx,Y.z-cz)+Y.r+2);if(S.market)r=Math.max(r,Math.hypot(S.market.x-cx,S.market.z-cz)+S.market.r); /* S1904 — and the market house */if(S.academy)r=Math.max(r,Math.hypot(S.academy.cx-cx,S.academy.cz-cz)+S.academy.r); /* S1959 — and the academy */ /* S1658 — and a yard outside the walls */S.kitLod={hi:kitG,lo,x:cx,z:cz,r,tris:lo.geometry.attributes.position.count/3};}
    try{S.leanTos=typeof townLeanTos==='function'?townLeanTos(site,houses,sol,group,S.paths):[];}catch(e){console.warn('lean-tos',e);S.leanTos=[];} /* S2680 — your house's lean-to workshop (84), before the racks and the garden */
    try{S.racks=townRacks(site,houses,sol,group,S.paths);}catch(e){console.warn('racks',e);S.racks=[];} /* S2136 — the smith's and the harbour's racks in their yards */
    try{S.gardens=townGardens(site,houses,sol,group,S.paths);}catch(e){console.warn('gardens',e);S.gardens=[];} /* S2165 — your house's garden in its yard, after the racks */
    /* S2333 (Michael's A on #1672) — the Strait Fair's ring (PKIT.props.ring, 38-kit.js: FAIR_R's 5 m rope on ten stakes, the reeve's post 0.7 m
       outside it): it goes up on the square of every Markish place that keeps the fair (fairRingOpenFor's kinds), or the nearest clear
       ground, on the fair's morning, and comes down after noon (fairRingLive). Its place is searched once every lot, plot and solid stands,
       out from the square's middle (0 to 30 m in 1.5 m steps, 16 bearings turned by the town's own stream), inside the walls: clear of every
       lot, plot and solid by 0.6 m over its 5.9 m reach, of the yard's and the ladder's rings, on ground that falls under 1.2 m across it;
       first off every road's bed, then (no square has 12 m of that) over the street, the morning's crowd standing in it. Else outside the
       walls, as the yard's is (kitClearAt), with a noFlat stamp. Nothing of it is solid: the rope is the bout's line, not a wall. It is built
       hidden, and S.fair keeps where it stands. Searched after the racks and the gardens, which stand clear of solids and so would not see it. */
    if(window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.props&&PKIT.props.ring&&nationOf(ni,nj).people==='markman'&&['village','town','city','port','garrison','outpost'].includes(site.kind)&&!burnedV&&!abandonedV)try{
      const YR=5.9,rs=PKIT.stream(`${site.id}:fair`),a0=rs()*Math.PI*2,lots=kitLots(),rc=kitRc,avoid=[...(S.yards||[]).map(Y=>({x:Y.x,z:Y.z,r:Y.r+1.9})),...(S.ring?[{x:S.ring.x,z:S.ring.z,r:12.4}]:[])];
      const clear=(x,z,road)=>{if(Math.hypot(x-cx,z-cz)+YR>inner-1)return false;if(avoid.some(A=>Math.hypot(x-A.x,z-A.z)<YR+A.r+1))return false;
        if(!road)for(let k=0;k<16;k++){const a=k/16*Math.PI*2;for(const f of [.5,1]){const ri=roadInfo(x+Math.cos(a)*YR*f,z+Math.sin(a)*YR*f);if(ri&&ri.d<ROAD_HALF+.5)return false;}}
        for(const l of lots)if(rc(l,x,z)<YR+.6)return false;for(const P of PLOTS)if(rc(P,x,z)<YR+.6)return false;for(const Q of [...(S.racks||[]),...(S.gardens||[])])if(Q&&Q.x!=null&&Math.hypot(Q.x-x,Q.z-z)<YR+2.5)return false;
        for(const q of sol){const P={x:q.cx,z:q.cz,w:2*q.rx,d:2*q.rz,ry:q.c!==undefined?Math.atan2(q.s,q.c):0};if(rc(P,x,z)<YR+.6)return false;}
        let lo=worldH(x,z),hi=lo;for(let k=0;k<12;k++){const a=k/12*Math.PI*2;for(const f of [.5,1]){const y=worldH(x+Math.cos(a)*YR*f,z+Math.sin(a)*YR*f);lo=Math.min(lo,y);hi=Math.max(hi,y);}}return hi-lo<1.2;};
      let at=null;for(const road of [false,true]){for(let rr=0;rr<=30&&!at;rr+=1.5)for(let k=0;k<(rr?16:1)&&!at;k++){const a=a0+k*Math.PI/8,x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;if(clear(x,z,road))at={x,z,road};}if(at)break;}
      if(!at){const b0=rs()*Math.PI*2;for(let k=0;k<32&&!at;k++){const da=(k&1?-1:1)*Math.ceil(k/2)*.2;for(let dd=4;dd<=24&&!at;dd+=2){const rr=inner+YR+dd,x=cx+Math.sin(b0+da)*rr,z=cz+Math.cos(b0+da)*rr;
        if(avoid.some(A=>Math.hypot(x-A.x,z-A.z)<YR+A.r+3))continue;if(kitClearAt(x,z,true,YR))at={x,z,out:true};}}
        if(at&&!STAMPS.some(q=>q.id==='fair_'+site.id)){const st=addStamp({id:'fair_'+site.id,kind:'yard',noFlat:true,x:at.x,z:at.z,r:YR+.5,blend:1,y:0});try{clearScatterUnder([st]);}catch(e){}}}
      if(at){const ry=Math.atan2(cx-at.x,cz-at.z)+Math.PI,c=Math.cos(ry),s_=Math.sin(ry),y0=worldH(at.x,at.z),W_=(lx,lz)=>[at.x+lx*c+lz*s_,at.z-lx*s_+lz*c]; /* the reeve's post on the side away from the middle */
        const R=PKIT.props.ring({ground:(lx,lz)=>{const [x,z]=W_(lx,lz);return worldH(x,z)-y0;}}),G=R.group;
        G.position.set(at.x,y0,at.z);G.rotation.y=ry;G.userData.noBake=true;G.visible=false;group.add(G);
        const [qx,qz]=W_(R.post.x,R.post.z);S.fair={id:`${site.id}:fair`,site:site.id,x:at.x,z:at.z,y:y0,ry,r:R.r,post:{x:qx,z:qz},road:!!at.road,out:!!at.out,group:G,tris:R.tris,draws:R.draws};}
    }catch(e){console.warn('fair ring',e);}
    /* S2351 (Michael's B on #1628, Festivals III) — the Commencement's table and the Caravan's scale (PKIT.props.bursar and .saffron,
       38-kit.js) at the bursar's and the caravan-master's own spots (BURSAR_AT and CARAVAN_AT off the site, 87-world-quests.js): built
       hidden in every Aurennais place, each table 0.75 m in front of its keeper toward the square's middle, its front to the middle, the
       keeper behind it (slid sideways up to 0.9 m off a solid); shown while the keeper is out (festStallsLive). Nothing of either is solid. */
    if(window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.props&&PKIT.props.bursar&&isleAt(site.x,site.z)==='aurenne'&&!burnedV&&!abandonedV)try{
      S.stalls=[];for(const [key,mk,A] of [['bursar','bursar',typeof BURSAR_AT!=='undefined'?BURSAR_AT:null],['caravan','saffron',typeof CARAVAN_AT!=='undefined'?CARAVAN_AT:null]]){if(!A)continue;
        const L=Math.hypot(A[0],A[1])||1,fx=-A[0]/L,fz=-A[1]/L,ry=Math.atan2(fx,fz),c=Math.cos(ry),s_=Math.sin(ry);
        /* slid along its own length (0, then ±0.3 to ±0.9 m) until no point of its 1.5 by 0.75 m footprint is on a solid; the keeper stays where 87 puts him, behind it */
        const at=sl=>[site.x+A[0]+fx*.75+c*sl,site.z+A[1]+fz*.75-s_*sl],clr=sl=>{const [x0,z0]=at(sl);for(const lx of [-.75,-.25,.25,.75])for(const lz of [-.38,0,.38]){const qx=x0+lx*c+lz*s_,qz=z0-lx*s_+lz*c;if(solidAt(qx,qz)||SB.some(P=>kitRc(P,qx,qz)<.05))return false;}return true;};
        const SB=sol.map(q=>({x:q.cx,z:q.cz,w:2*q.rx,d:2*q.rz,ry:q.c!==undefined?Math.atan2(q.s,q.c):0})); /* the town's own solids, not yet in solidAt's grid while it builds (as the ring's search reads them) */
        let slide=0;for(const sl of [0,.3,-.3,.6,-.6,.9,-.9])if(clr(sl)){slide=sl;break;}const [x,z]=at(slide),y0=worldH(x,z);
        const T=PKIT.props[mk]({ground:(lx,lz)=>worldH(x+lx*c+lz*s_,z-lx*s_+lz*c)-y0}),G=T.group;G.position.set(x,y0,z);G.rotation.y=ry;G.userData.noBake=true;G.visible=false;group.add(G);
        S.stalls.push({key,site:site.id,x,z,y:y0,ry,slide,group:G,tris:T.tris,draws:T.draws});}
    }catch(e){console.warn('feast stalls',e);}
    /* S2670 (towns dressed) — the town's dressing on the new look (townDress, 82): yards and their walls, what stands in them and against the
       houses, the shops' trades, the streets' carts and barrels, sheds and orchards on the widest lawns, and the ground paved; its own streams, after
       every draw the town made. Laid, the old flat ribbon of the paths goes: the paving is drawn over the same lines. */
    if(window.OG_LOOK==='new'&&['village','town','city','port','garrison','outpost'].includes(site.kind))try{const J=townDressJob(S,{inner,pros:TST?prosperity(site):50,burned:burnedV,abandoned:abandonedV||sackedV},T=>{ /* a step a frame on the job queue, after the town stands */
      if(!T)return;const pm=group.children.find(m=>m.name==='town paths');if(pm){group.remove(pm);if(typeof _ribbons!=='undefined'){const k=_ribbons.indexOf(pm.geometry);if(k>=0)_ribbons.splice(k,1);}pm.geometry.dispose();}
      S._work=null; /* the ways' grid read as the town stood meets the dressing as any later solid; the night beat's never does */});if(J)TDR_Q.push(J);}catch(e){console.warn('town dress',e);}
    try{lampHalos(S);}catch(e){console.warn('lamp halos',e);} /* S3039 — the lamps' amber and halos on the new look (82) */
    bakeSettlement(S);
    if(S.chimneys.length)try{smokeFor(S);}catch(e){console.warn('smoke',e);}
    sc.add(group);
    houses.forEach(h=>ZONES.world.houses.push(h));
    if(IMPOSTORS[site.id])IMPOSTORS[site.id].visible=false;
    SETTLE.set(site.id,S);_townNames=null;_twinUsed=null;_roleNames=null;
    if(guardsOf(S).length)try{townRoute(S);townRoute(S,true);}catch(e){} // S166 — the watch's street grid, built with the town rather than at nightfall; S2670 — and the beat's, the same grid kept clear of the dressing that follows
    return S;
  }
  // Bake a settlement: every static mesh with a plain (untextured, lit) material is
  // merged into cluster meshes (60u cells) with vertex colours, one draw call each.
  // Skipped: textured signs, glass/glows (MeshBasic), banners (planes), boats, gulls.
  /* S2691 — a kit material's tone for a far copy: its colour times its texture's mean, what the near piece averages to at range (the far
     copy's flat tints were guesses: the slate came out pale and every rubble house limewashed); cached by the kit's key */
  const KIT_LO_TONE=new Map();
  function kitLoTone(key,k=1){let c=KIT_LO_TONE.get(key);if(!c){c=new THREE.Color(.7,.7,.7);try{const m=PKIT.gl.mats()[key];if(m){c=m.color.clone();const im=m.map&&m.map.image;
      if(im&&im.width){const cv=document.createElement('canvas');cv.width=cv.height=32;const x2=cv.getContext('2d',{willReadFrequently:true});x2.drawImage(im,0,0,32,32);const d=x2.getImageData(0,0,32,32).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){ /* a 32-pixel copy of its own, read once (no readback warning on the kit's canvas) */r+=d[i];g+=d[i+1];b+=d[i+2];n++;}c.multiply(new THREE.Color(r/n/255,g/n/255,b/n/255));}}}catch(e){}KIT_LO_TONE.set(key,c);}
    return c.clone().multiplyScalar(k);}
  function mergeGeos(list){
    let total=0;list.forEach(([g])=>total+=g.attributes.position.count);
    const pos=new Float32Array(total*3),nor=new Float32Array(total*3),col=new Float32Array(total*3);let o=0;const _n=new THREE.Matrix3();
    for(const [g,m,c] of list){const p=g.attributes.position,n=g.attributes.normal,cc=g.attributes.color;const cnt=p.count;_n.getNormalMatrix(m);const v=new THREE.Vector3();
      for(let i=0;i<cnt;i++){v.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(m);pos[(o+i)*3]=v.x;pos[(o+i)*3+1]=v.y;pos[(o+i)*3+2]=v.z;
        if(n){v.set(n.getX(i),n.getY(i),n.getZ(i)).applyMatrix3(_n).normalize();}else v.set(0,1,0);nor[(o+i)*3]=v.x;nor[(o+i)*3+1]=v.y;nor[(o+i)*3+2]=v.z;
        if(cc){col[(o+i)*3]=cc.getX(i)*c.r;col[(o+i)*3+1]=cc.getY(i)*c.g;col[(o+i)*3+2]=cc.getZ(i)*c.b;}else{col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b;}}
      o+=cnt;}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeBoundingSphere();return geo;
  }
  // S194 — the houses' distant copies: each baked cluster of detailed houses is drawn near the eye (under HOUSE_LOD.near),
  // its plain twin past HOUSE_LOD.far, whichever it had in between
  const HOUSE_LOD={near:70,far:80};
  // S1073 — a kit town's houses (one group for the town, S.kitLod) by the same rule, measured from the town's centre less half its
  // houses' reach: near the town the kit's houses, from outside it their far copy
  function houseLod(){try{tdrTickJobs();}catch(e){} /* S2670 — the towns' dressing a step a frame */const cp=CAM.position;for(const S of SETTLE.values()){
    for(const K of [S.kitLod,S.farmLod,S.ringLod,S.abbeyLod,S.towerLod,S.cairnLod,S.whLod,S.thLod,S.archLod,S.moleLod])if(K){const d=Math.max(0,Math.hypot(K.x-cp.x,K.z-cp.z)-K.r*.5),near=d<HOUSE_LOD.near?true:d>HOUSE_LOD.far?false:K.hi.visible;K.hi.visible=near;K.lo.visible=!near;} /* S1455 — and a village's farm */
    if(S.racks&&S.racks.length)townRacksLive(S,cp); /* S2136 — shown near, and what hangs kept to worldState.racks */
    if(S.gardens&&S.gardens.length)townGardensLive(S,cp);
    if(S.stalls&&S.stalls.length)festStallsLive(S,cp); /* S2351 — the bursar's table and the caravan's scale, out with their keepers */
    if(S.fair)fairRingLive(S,cp); /* S2333 — the Strait Fair's ring, up on its morning */ /* S2165 — and your garden's beds kept to worldState.garden */
    if(S.ring&&S.ring.paint&&S.ringLod&&S.ringLod.hi.visible)try{S.ring.paint(ringPostNames(S.ring.site));}catch(e){} /* S1662 — the post's names, cut again when the champion or the dead change (paint keeps its own key) */
    const dq=S.dressLod||S.dressGround?tdrQuality(S):1; /* S2670 — the dressing by the quality level (82) */
    if(S.dressLod)for(const m of S.dressLod){if(m.userData.lod!=='hi')continue;const b=m.geometry.boundingSphere,d=Math.max(0,Math.hypot(b.center.x-cp.x,b.center.z-cp.z)-b.radius*.5),NEAR=dq===0?(String(m.userData.ckey).startsWith('dressn:')?-1:45):HOUSE_LOD.near,FAR=NEAR+10; /* Low: no small things, the walls near within 45 m */ /* S2670 — the town's dressing, near and far, by the houses' rule; its own list, so the houses' twins stay paired */
      const twin=m.userData.twin!==undefined?m.userData.twin:(m.userData.twin=S.dressLod.find(o=>o.userData.lod==='lo'&&o.userData.ckey===m.userData.ckey)||null);const near=d<NEAR?true:d>FAR?false:m.visible;m.visible=near;if(twin)twin.visible=!near;}
    const L=S.lodMeshes;if(!L)continue;
    for(const m of L){if(m.userData.lod!=='hi')continue;const b=m.geometry.boundingSphere;const d=Math.max(0,Math.hypot(b.center.x-cp.x,b.center.z-cp.z)-b.radius*.5);
      const twin=m.userData.twin||(m.userData.twin=L.find(o=>o.userData.lod==='lo'&&o.userData.ckey===m.userData.ckey));
      const near=d<HOUSE_LOD.near?true:d>HOUSE_LOD.far?false:m.visible;m.visible=near;if(twin)twin.visible=!near;}}}
  // S2333 (Michael's A on #1672) — the Strait Fair's ring (S.fair) stands from FAIR_OPEN on the fair's morning in a place that keeps it full or
  // named, and comes down at noon; while a contest runs in it, it stays up past noon. Shown only within the houses' near reach.
  function fairRingUp(S){const F=S.fair;if(!F)return false;if(typeof FAIRRING!=='undefined'&&FAIRRING&&FAIRRING.site&&FAIRRING.site.id===F.site)return true;
    if(typeof festivalHere!=='function'||typeof hourNow!=='function')return false;const h=festivalHere(F.site);if(!h||h.f.key!=='straitfair'||h.state==='thin')return false;
    const hr=hourNow();return hr>=FAIR_OPEN&&hr<FAIR_CLOSE;}
  function fairRingLive(S,cp){const F=S.fair;F.group.visible=Math.hypot(F.x-cp.x,F.z-cp.z)<HOUSE_LOD.far&&fairRingUp(S);}
  // S2351 — a feast's table (S.stalls) stands while its keeper is out: bursarOn and caravanOn (87) read the day, the hours and the town
  function festStallsLive(S,cp){let s=null;for(const T of S.stalls){let on=false;if(Math.hypot(T.x-cp.x,T.z-cp.z)<HOUSE_LOD.far)try{s=s||siteAnywhere(T.site);
    const f=T.key==='bursar'?(typeof bursarOn==='function'?bursarOn:null):(typeof caravanOn==='function'?caravanOn:null);on=!!(s&&f&&f(s));}catch(e){}T.group.visible=on;}}
  // the ring standing (or that would stand) for a place: what fairRingStart takes when no middle is given
  function fairRingOf(site){const s=typeof site==='string'?site:site&&site.id,S=s&&SETTLE.get(s);return S&&S.fair||null;}
  // S1657 — the Mark's yards (genSettlement's S.yards): the yard whose rope is within 2.5 m of x,z, and the rack you stand at (1.6 m
  // from its front). The rack hands you a staff: sparStart (87-world-quests.js) when it exists, by the yard's hours (8h–18h).
  function yardAt(x,z){for(const S of SETTLE.values())for(const Y of S.yards||[])if(Math.hypot(x-Y.x,z-Y.z)<Y.r+2.5)return Y;return null;}
  function yardRackNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())||typeof sparStart!=='function')return null;
    for(const S of SETTLE.values())for(const Y of S.yards||[])if(Math.hypot(px-Y.rack.x,pz-Y.rack.z)<1.6)return Y;return null;}
  // S1691 — from 18h to 22h the same spot calls the evening's brawl (brawlStart, S1644: fists, the stake by the town's tier, one a
  // night), in the same 5 m ring; until the quest writer's barker stands there, the rack takes the call, as the ring's gate does. The prompt
  // shows only when E can give what it says: not in a ring, and not from 22h to 8h.
  function yardBrawlHour(){return typeof brawlStart==='function'&&typeof brawlOpen==='function'&&brawlOpen();}
  function yardRackPrompt(){const Y=yardRackNear();if(!Y)return null;
    if((typeof SPAR!=='undefined'&&SPAR)||(typeof BOUT!=='undefined'&&BOUT)||(typeof BRAWL!=='undefined'&&BRAWL))return null; /* in the ring already: nothing to offer (the critic, 1 Nov) */
    if(!yardBrawlHour()&&typeof sparOpen==='function'&&!sparOpen())return null; /* 22h to 8h: E still answers that the yard is shut */
    return yardBrawlHour()?`Press 'E' to call a brawl: ${brawlStake(worldTierAt(Y.x,Y.z))} gold a side, fists`:"Press 'E' to take a staff from the rack";}
  function yardRackUse(){const Y=yardRackNear();if(!Y)return false;const o={x:Y.x,z:Y.z,site:Y.site};const R=yardBrawlHour()?brawlStart(o):sparStart(o);if(R&&R.say)showMsg(R.say,'#e8d8a0');return true;}
  // S1658 — the ladder's rings (genSettlement's S.ring): the ring's gate, where the ring master takes your call (ladderCall, 8h–17h, by
  // 87-world-quests.js; until the quest writer's master stands there the gate takes it), and its post, where the names are cut: the
  // champion's (rings.champion; yours when you hold the title) and the fighters killed after they yielded (rings.by[site].dead).
  function ringPlaceNear(k,reach){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;
    for(const S of SETTLE.values()){const G=S.ring;if(G&&Math.hypot(px-G[k].x,pz-G[k].z)<reach)return G;}return null;}
  function ringGateNear(){return typeof ladderCall==='function'?ringPlaceNear('gate',1.5):null;}
  function ringPostNear(){return ringPlaceNear('post',1.4);}
  function ringPostLines(siteId){const R=worldState.rings||{},by=(R.by||{})[siteId]||{},A=worldState.arena||{},out=[];
    const champ=A.title?'you':(R.champion||by.champion||null);out.push(champ?`Champion of the Mark: ${champ==='you'?'your own name, fresh in the wood':champ}.`:'The champion\'s board is bare.');
    const dead=(by.dead||[]).map(d=>typeof d==='string'?d:(d&&d.name)).filter(Boolean);if(dead.length)out.push('Cut below, for the ones killed after they yielded: '+dead.join(', ')+'.');
    return out;}
  // S1662 — what the post's six boards carry: the champion's name on the top board (yours, by your name, while you hold the title),
  // then the last five killed after they yielded, newest first; a board with nobody is bare
  function ringPostNames(siteId){const R=worldState.rings||{},by=(R.by||{})[siteId]||{},A=worldState.arena||{};
    const champ=A.title?(typeof playerName==='string'&&playerName?playerName:'Traveller'):(R.champion||by.champion||'');
    const dead=(by.dead||[]).map(d=>typeof d==='string'?d:(d&&d.name)).filter(Boolean).slice(-5).reverse();return [champ||'',...dead];}
  function ringPrompt(){return ringGateNear()?"Press 'E' to ask for a bout":ringPostNear()?"Press 'E' to read the post":null;}
  function ringUse(){const G=ringGateNear();if(G){const R=ladderCall({site:G.site,x:G.x,z:G.z});if(R&&R.say)showMsg(R.say,'#e8d8a0');return true;}
    const P=ringPostNear();if(P){showMsg(ringPostLines(P.site).join(' '),'#e8d8a0');return true;}return false;}
  function bakeSettlement(S){return bakeMeshes(S.group.children.slice(),S.group,new Set(S.boats||[]),S);}
  // bake any list of meshes: merged clusters go into addTo; originals are removed from their parents
  function bakeMeshes(meshes,addTo,keep,S){
    const clusters=new Map();const dead=[];keep=keep||new Set();
    (addTo===sc?sc:addTo).updateMatrixWorld(true);
    for(const o of meshes){
      if(!o.isMesh||keep.has(o)||o.userData.noBake)continue;const mat=o.material;const g=o.geometry;
      if(!mat||mat.map||mat.isMeshBasicMaterial||mat.transparent||!g||!g.attributes||!g.attributes.position)continue;
      if(g.type==='PlaneGeometry'||g.type==='CircleGeometry')continue;
      const src=g.index?g.toNonIndexed():g;const m=o.matrixWorld.clone();const c=(mat.vertexColors?new THREE.Color(1,1,1):mat.color)||new THREE.Color(1,1,1);
      const k=Math.floor(o.position.x/60)+','+Math.floor(o.position.z/60)+(o.userData.lod?','+o.userData.lod:'');(clusters.get(k)||clusters.set(k,[]).get(k)).push([src,m,c]);dead.push(o);
    }
    dead.forEach(o=>{if(o.parent)o.parent.remove(o);});
    const out=[];for(const [k,list] of clusters){const geo=mergeGeos(list);const m=new THREE.Mesh(geo,VC_MAT);m.castShadow=true;m.receiveShadow=true;m.userData.baked=true;
      const lod=/,(hi|lo)$/.exec(k);if(lod&&S){m.userData.lod=lod[1];m.userData.ckey=k.slice(0,-3);m.visible=lod[1]==='lo';(S.lodMeshes||(S.lodMeshes=[])).push(m);}addTo.add(m);out.push(m);}
    if(S)S.baked=clusters.size;return out;
  }
  function t_reach(sol,site){let m=site.pad+6;for(const s of sol){m=Math.max(m,Math.abs(s.cx-site.x)+Math.max(s.rx,s.rz)+2,Math.abs(s.cz-site.z)+Math.max(s.rx,s.rz)+2);}return m;}
  function nationAt(x,z){try{const c=cellOf(x,z);return nationKeyOf(c[0],c[1]);}catch(e){return 'gatelands';}}
  // S1471 (Michael's A on #762) — a farmer keeps the yard by day: the farmhouse's yard door, a step out (where they come out in the
  // morning and go in at evening), and the spots of the yard within 12 m of it, a metre apart, each clear of the solids by 0.45 m
  // (the dunghill, the pump and trough, the rick, the cart, the walls). Read once, when the farmer first comes out: the solids are the town's then.
  function farmYard(S){const F=S.farm;if(!F||!F.yard||!F.yardDoor)return null;if(F._yd!==undefined)return F._yd;
    const c=Math.cos(F.ry),s_=Math.sin(F.ry),W=(lx,lz)=>({x:F.x+lx*c+lz*s_,z:F.z-lx*s_+lz*c}),D=F.yardDoor,dl={x:D.x+D.nx*.7,z:D.z+D.nz*.7},pts=[];
    for(const R of F.yard)for(let lx=Math.ceil(R.x0)+.5;lx<R.x1;lx+=1)for(let lz=Math.ceil(R.z0)+.5;lz<R.z1;lz+=1){if(Math.hypot(lx-dl.x,lz-dl.z)>12)continue;
      const q=W(lx,lz);if(!settleSolid(q.x,q.z,.45))pts.push({x:+q.x.toFixed(2),z:+q.z.toFixed(2)});}
    F._yd=pts.length>=4?{door:W(dl.x,dl.z),pts,ry:Math.atan2(D.nx*c+D.nz*s_,-D.nx*s_+D.nz*c)}:null;return F._yd;}
  function spawnNPC(def,ry,isStatic){ // S248 — the face is keyed by his own town (def._siteId), not the last one built: residents spawn as you come near
    const g=buildNPCMesh(def,{nation:nationAt(def.x,def.z),key:def._siteId||(_curSettle&&_curSettle.site?_curSettle.site.id:'')});g.position.set(def.x,worldH(def.x,def.z),def.z);g.rotation.y=ry;sc.add(g);
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.06,6,6),new THREE.MeshBasicMaterial({color:0xffdd00}));dot.position.set(def.x,worldH(def.x,def.z)+1.5,def.z);dot.visible=false;sc.add(dot);
    g.children.forEach((c,i)=>{c.castShadow=i<2;c.traverse&&c.traverse(o=>{if(o!==c&&o.isMesh)o.castShadow=false;});});
    const n={g,dot,def,wa:Math.random()*Math.PI*2,wt:0,ph:Math.random()*Math.PI*2,_static:isStatic,home:{x:def.x,z:def.z}};
    n._settle=_curSettle;npcs.push(n);return n;
  }
  function disposeSettlement(id){
    const S=SETTLE.get(id);if(!S)return;
    (S.creatures||[]).forEach(e=>{if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const k=ZONES.world.enemies.indexOf(e);if(k>=0)ZONES.world.enemies.splice(k,1);});
    (S.herbs||[]).forEach(h=>{const k=ZONES.world.herbs.indexOf(h);if(k>=0)ZONES.world.herbs.splice(k,1);});
    if(S.chest&&typeof ZONE_CORPSES!=='undefined'){const k=ZONE_CORPSES.indexOf(S.chest);if(k>=0)ZONE_CORPSES.splice(k,1);}
    sc.remove(S.group);
    S.group.traverse(o=>{if(o.isMesh){if(typeof _ribbons!=='undefined'&&o.geometry.userData.baseCol){const k=_ribbons.indexOf(o.geometry);if(k>=0)_ribbons.splice(k,1);} /* S2670 — the paths' and the dressing's ground leave the snow's list with the town */o.geometry.dispose();}});if(S.smoke)S.smoke.geometry.dispose();
    S.npcs.forEach(n=>{sc.remove(n.g);sc.remove(n.dot);const i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1);});
    S.houses.forEach(h=>{const i=ZONES.world.houses.indexOf(h);if(i>=0)ZONES.world.houses.splice(i,1);});
    if(S.towerHouse&&S.towerHouse.cellar){const i=ZONES.world.houses.indexOf(S.towerHouse.cellar);if(i>=0)ZONES.world.houses.splice(i,1);} /* S1765 — the tower house's cellar */
    if(S.loot&&typeof ZONE_CORPSES!=='undefined')S.loot.forEach(c=>{const i=ZONE_CORPSES.indexOf(c);if(i>=0)ZONE_CORPSES.splice(i,1);});
    for(let i=ZONES.world.platforms.length-1;i>=0;i--)if(ZONES.world.platforms[i].site===id||ZONES.world.platforms[i].market===id)ZONES.world.platforms.splice(i,1); /* S1912 — and the market house's stair */
    unregLights(id);S.npcs.forEach(n=>{if(n._torch&&n._torch.userData.light)unregLight(n._torch.userData.light);});
    if(IMPOSTORS[id])IMPOSTORS[id].visible=true;
    SETTLE.delete(id);
  }
  let _settleT=0;
  function tickSettlements(dt,force){
    _settleT+=dt;if(!force&&_settleT<.5)return;_settleT=0;
    for(const t of LONE_FARMS.length?SITES.concat(LONE_FARMS):SITES){ /* S1473 — and the lone farms */
      if(t.pad<=0)continue;
      const d=Math.hypot(px-t.x,pz-t.z);
      const IN_=POI_KINDS.includes(t.kind)?900:SETTLE_IN,OUT_=POI_KINDS.includes(t.kind)?1000:SETTLE_OUT;
      if(d<IN_&&!SETTLE.has(t.id)&&!t._queued){t._queued=true;addJob(()=>{t._queued=false;if(!SETTLE.has(t.id)&&Math.hypot(px-t.x,pz-t.z)<OUT_)genSettlement(t);return false;},2);}
      else if(d>SETTLE_OUT&&SETTLE.has(t.id))disposeSettlement(t.id);
    }
    const _dark=isNight()||hourNow()<6.5||hourNow()>=19;
    let _spawned=0;
    for(const S of SETTLE.values()){
      if(S.lamps&&S._lit!==_dark){S._lit=_dark;S.lamps.forEach(l=>{l.glass.visible=_dark;if(l.light)l.light.intensity=_dark?(l.on||2.4):0;});}
      if(S.fire)townFireSwitch(S,_dark); /* S3102 — dusk to midnight */
      for(const res of S.residents){
        const d=Math.hypot(px-res.def.x,pz-res.def.z);
        if(d<70&&!res.n&&_spawned<2){_spawned++;res.n=spawnNPC(res.def,res.ry,false);res.n._settle=S;/* S2209 — her own town, not the last one built (_curSettle) */res.n.home={x:res.def.x,z:res.def.z};res.n.sched={type:'resident',door:res.door,plaza:{x:S.site.x,z:S.site.z},padR:Math.max(10,S.site.pad-22),inn:S.innDoor||null};
          if(res.farm){const Y=farmYard(S);if(Y){res.n.sched.type='farmer';res.n.sched.yard=Y;if(!feastNow(S.site&&S.site.id)){const n=res.n;n.g.position.set(Y.door.x,worldH(Y.door.x,Y.door.z),Y.door.z);n.g.rotation.y=Y.ry;}}}S.npcs.push(res.n);}
        else if(d>95&&res.n){const n=res.n;if(n._torch&&n._torch.userData.light)unregLight(n._torch.userData.light);sc.remove(n.g);sc.remove(n.dot);let i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1);i=S.npcs.indexOf(n);if(i>=0)S.npcs.splice(i,1);res.n=null;}
      }
    }
  }
  var NPC_THRU_DRESS=false;
  var CAM_OVER_FENCE=false; /* S3061 — set while the third-person camera behind a seasoned rider is tested (tpBlocked, 54): the rail it steps over */ /* S2670 — set while a townsperson's step is tested (solidAtNpc, 82): the town's dressing is skipped */
  function settleSolid(x,z,R,MIN,y){ /* S3037 — y, the feet's height, only from the player's own step (solidAt) */
    for(const S of SETTLE.values()){
      const t=S.site;const reach=S.reach||t.pad+6;if(Math.abs(x-t.x)>reach||Math.abs(z-t.z)>reach)continue;
      const sol=S.sol;
      for(let i=0;i<sol.length;i++){
        const s=sol[i];if(MIN&&Math.max(s.rx,s.rz)<MIN)continue;if(NPC_THRU_DRESS&&s.dress)continue;if(s.fence&&(y!=null||CAM_OVER_FENCE)&&typeof mountOverFence==='function'&&mountOverFence(s.fence))continue;const dx=x-s.cx,dz=z-s.cz;
        if(s.c!==undefined){ // rotated rect: rotate the point into the rect's frame (mesh rotation.y = atan2(s,c))
          const lx=dx*s.c-dz*s.s,lz=dx*s.s+dz*s.c;
          if(Math.abs(lx)<s.rx+R&&Math.abs(lz)<s.rz+R)return true;
        } else if(Math.abs(dx)<s.rx+R&&Math.abs(dz)<s.rz+R)return true;
      }
    }
    return false;
  }

  // ═══ LANDMARK IMPOSTORS ══════════════════════════════════════════════
  // Low-poly stand-ins for every settlement and fort, always in the scene,
  // so a city reads from a ridge long before it streams in. Hidden while
  // the real settlement is built.
  const IMPOSTORS={};const impostorList=[];
  // S1502 — every impostor in view was its own draw call (67 of Dunmore's 993 at noon, most of them 0.6–4.8 km off). Each
  // stays a Mesh that the cells and settlements show and hide as before, but none is in the scene: the shown ones are drawn
  // as one geometry (IMP_B.mesh), merged again whenever one is shown, hidden, added or dropped. The merge sits about its first
  // impostor, so its vertices stay within the island's span of the origin (float32 to a millimetre).
  const IMP_B={mesh:null,o:null,mat:null,n:0,merges:0};
  function impostorMat(){return IMP_B.mat||(IMP_B.mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));}
  function impostorMerge(){impostorMat();
    const list=impostorList.map(e=>IMPOSTORS[e.id]).filter(m=>m&&m._shown);
    let nv=0;list.forEach(m=>{nv+=m.geometry.attributes.position.count;});
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3);let k=0;
    if(!IMP_B.o&&list.length)IMP_B.o={x:list[0].position.x,z:list[0].position.z};
    list.forEach(m=>{const a=m.geometry.attributes,n=a.position.count,dx=m.position.x-IMP_B.o.x,dy=m.position.y,dz=m.position.z-IMP_B.o.z;
      for(let i=0;i<n;i++){const j=(k+i)*3;pos[j]=a.position.getX(i)+dx;pos[j+1]=a.position.getY(i)+dy;pos[j+2]=a.position.getZ(i)+dz;}
      nor.set(a.normal.array,k*3);col.set(a.color.array,k*3);k+=n;});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeBoundingSphere();
    if(!IMP_B.mesh){IMP_B.mesh=new THREE.Mesh(g,IMP_B.mat);IMP_B.mesh.name='impostors';IMP_B.mesh.userData.noBake=true;IMP_B.mesh.castShadow=false;IMP_B.mesh.receiveShadow=false;}
    else{IMP_B.mesh.geometry.dispose();IMP_B.mesh.geometry=g;}
    if(IMP_B.o)IMP_B.mesh.position.set(IMP_B.o.x,0,IMP_B.o.z);IMP_B.mesh.updateMatrixWorld(true);
    IMP_B.mesh.visible=list.length>0;if(!IMP_B.mesh.parent)sc.add(IMP_B.mesh);IMP_B.n=list.length;IMP_B.merges++;}
  // an impostor's `visible` is its own: setting it merges the batch again (only when it changes)
  /* S3054 — a stand-in made after its place already stands (the cell's impostor step runs a frame or more after the town's job, which
     needs only the pad's stamp) starts hidden: it was drawn in the square over the real town (S3049). An id made again replaces its entry. */
  function impostorBuilt(id){if(SETTLE.has(id))return true;for(const S of SETTLE.values())if(S.impostorId===id)return true;return false;}
  function impostorAdd(id,m){const old=IMPOSTORS[id];if(old&&old!==m){old.geometry.dispose();for(let i=impostorList.length-1;i>=0;i--)if(impostorList[i].id===id)impostorList.splice(i,1);}
    m._shown=!impostorBuilt(id);Object.defineProperty(m,'visible',{get(){return this._shown;},set(v){v=!!v;if(v===this._shown)return;this._shown=v;impostorMerge();},configurable:true});
    m.updateMatrixWorld(true);IMPOSTORS[id]=m;}
  function buildImpostors(){}
  function buildImpostorsFor(cell){
    const c=x=>new THREE.Color(x);
    cell.sites.forEach(t=>{
      if(t.pad<=0)return;
      const r=rngFor(t.c*11+5,t.r*13+9);
      const parts=[];
      const n=t.kind==='city'?22:t.kind==='town'?14:t.kind==='port'?11:t.kind==='garrison'?7:t.kind==='village'?7:t.kind==='outpost'?3:t.kind==='camp'?0:4;
      const base=worldH(t.x,t.z);
      for(let i=0;i<n;i++){
        const ang=r()*Math.PI*2,rad=6+r()*Math.max(8,t.pad*.55);
        const x=Math.cos(ang)*rad,z=Math.sin(ang)*rad;
        const w=4+r()*3,d=3.5+r()*2.5,h=2.6+r()*.8;
        const y=worldH(t.x+x,t.z+z)-base;
        parts.push({geo:new THREE.BoxGeometry(w,h,d),color:c(t.kind==='ruin'?0x6a6258:0xa89a80),x,y:y+h/2,z,ry:r()*Math.PI,jitter:.06});
        if(t.kind!=='ruin')parts.push({geo:new THREE.ConeGeometry(Math.max(w,d)*.72,1.6,4),color:c(0x5a4a34),x,y:y+h+.8,z,ry:r()*Math.PI+Math.PI/4,jitter:.06});
      }
      if(t.kind==='city'||t.kind==='town'||t.kind==='garrison'){
        parts.push({geo:new THREE.CylinderGeometry(t.pad-5,t.pad-5,4.6,28,1,true),color:c(0x7c7870),y:2.3,jitter:.04});
        if(t.kind!=='garrison'){parts.push({geo:new THREE.BoxGeometry(11,7,9),color:c(0x7c7870),y:3.5,jitter:.05});
          [[-5.5,-4.5],[5.5,-4.5],[-5.5,4.5],[5.5,4.5]].forEach(([x,z])=>parts.push({geo:new THREE.CylinderGeometry(1.3,1.5,9,7),color:c(0x6a665e),x,z,y:4.5,jitter:.05}));}
      }
      if(t.kind==='village'&&r()<.5)parts.push({geo:new THREE.BoxGeometry(2.2,8,2.2),color:c(0x7c7870),x:8,z:-6,y:4,jitter:.05});
      if(!parts.length)return;
      const g=mergeParts(parts);
      const m=new THREE.Mesh(g,impostorMat());
      m.position.set(t.x,base,t.z);m.castShadow=false;m.receiveShadow=false;m.userData.noBake=true;impostorAdd(t.id,m);impostorList.push({id:t.id,cell:t.cell});
    });
    cell.doors.filter(e=>e.kind==='fort_door'&&dungeonWorldPos[e.seed]).forEach(e=>{
      const p=dungeonWorldPos[e.seed];const base=worldH(p.x,p.z);
      const g=mergeParts([{geo:new THREE.BoxGeometry(6,9,6),color:c(0x7c7870),y:4.5,jitter:.06},{geo:new THREE.ConeGeometry(4.6,3,4),color:c(0x4a4c56),y:10.4,ry:Math.PI/4,jitter:.05},{geo:new THREE.CylinderGeometry(24,24,4,20,1,true),color:c(0x7c7870),y:2,jitter:.05}]);
      const m=new THREE.Mesh(g,impostorMat());m.position.set(p.x,base,p.z);m.userData.noBake=true;impostorAdd('door_'+e.seed,m);impostorList.push({id:'door_'+e.seed,cell:cell.i+','+cell.j});
    });
    impostorMerge();
  }

  // ═══ DISCOVERY ═══════════════════════════════════════════════════════
  // worldState.wdisc = {id:true}. Sites discover within pad+30, doors within
  // 34, peaks within 140 of the summit. Saved with worldState.
  function discovered(id){if(id==='ship')return !!SHIP.mesh;if(String(id).startsWith('q_')||String(id).startsWith('gq_'))return true;return !!(worldState.wdisc&&worldState.wdisc[id]);}
  function discover(id,name){
    if(!worldState.wdisc)worldState.wdisc={};
    if(worldState.wdisc[id])return false;
    worldState.wdisc[id]=true;
    try{const t=siteAnywhere(id);const big=t&&(t.kind==='city'||t.kind==='town'||t.kind==='port');const gain=big?50:String(id).startsWith('door_')?30:25;xp+=gain;if(typeof chkLvl==='function')chkLvl();if(typeof updateHUD==='function')updateHUD();if(typeof showMsgLong==='function')showMsgLong(`${name} discovered`,'#e8d8a0',{kind:'place',title:name,line:'Discovered'});else showMsg(`${name} discovered`,'#e8d8a0');(worldState.stats||(worldState.stats={})).found=((worldState.stats||{}).found||0)+1;}catch(e){if(typeof showMsg==='function')showMsg(`Discovered: ${name}`,'#e8d8a0');}
    if(typeof addLog==='function')addLog('🗺️',`Discovered ${name}.`);
    if(typeof sndDiscover==='function')sndDiscover();
    return true;
  }
  let _discT=0,_padTown=null;
  // S353 — #66 A: arriving on a town's pad autosaves, unless a foe is on you (never mid-fight) or you ride the coach in (stepping down saves)
  function tickTownArrival(){let on=null;for(const t of SITES){if(!(t.kind in BASE_P)||t.pad<0)continue;if(Math.hypot(px-t.x,pz-t.z)<t.pad){on=t;break;}}
    const id=on?on.id:null;if(id===_padTown)return;_padTown=id;if(!on||(typeof isInterior==='function'&&isInterior()))return;
    if([...COACHES.values()].some(C=>C.riding))return;
    if(ZONES.world.enemies.some(e=>!e.dead&&e.alert&&Math.hypot(px-e.mesh.position.x,pz-e.mesh.position.z)<30))return;
    if(typeof saveGame==='function')saveGame();}
  function tickDiscovery(dt){
    _discT+=dt;if(_discT<.5)return;_discT=0;try{tickTownArrival();}catch(e){console.warn('arrival save',e);}
    for(const t of SITES){if(t.pad<0)continue;if(Math.hypot(px-t.x,pz-t.z)<t.pad+30)discover(t.id,t.name);}
    for(const t of LONE_FARMS)if(Math.hypot(px-t.x,pz-t.z)<t.pad+30)discover(t.id,t.name); /* S1482 — and a farm alone in the country */
    for(const L of LOADED.values())for(const D of [L.cell&&L.cell._wayside,L.cell&&L.cell._offroad])if(D&&D.group&&Math.hypot(px-D.x,pz-D.z)<WAYSIDE_FIND)discover(D.id,D.name); /* S2007 — a place by the road, found by coming within 40 m (#1292 A) */
    for(const e of CELL_DOORS){const p=dungeonWorldPos[e.seed];if(Math.hypot(px-p.x,pz-p.z)<34)discover('door_'+e.seed,e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'an old gate'));}
    for(const p of PEAKS){if(Math.hypot(px-p.x,pz-p.z)<140)discover(p.id,p.name);}
    for(const l of LAKES){if(Math.hypot(px-l.x,pz-l.z)<l.r+60)discover(l.id,l.name);}
  }
  // Where fast travel drops you: a site's signpost spot, a door's step, a peak's shoulder.
  // S760 — a cell beyond the grid has a negative index (c11_-1_i1, an islet lair off the north edge): the id reads the sign too
  function siteAnywhere(id){
    if(SITE[id])return SITE[id];
    const m=/^c(-?\d+)_(-?\d+)_[spi]\d+$/.exec(id);if(m){return getCell(+m[1],+m[2]).sites.find(t=>t.id===id)||null;}
    {const f=/^c(-?\d+)_(-?\d+)_f\d+$/.exec(id);if(f){const c=getCell(+f[1],+f[2]),F=loneFarms(c).find(x=>x.id===id);return F?loneFarmSite(F,c):null;}} // S1473 — a lone farm
    return getCell(HOME_I,HOME_J).sites.find(t=>t.id===id)||null;
  }
  function doorAnywhere(seed){
    for(const c of CELLS.values()){const e=c.doors.find(e=>e.seed===seed);if(e)return e;}
    for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){const c=getCell(i,j);const e=c.doors.find(e=>e.seed===seed);if(e)return e;}
    return null;
  }
  function arrivalFor(id){
    if(id==='ship'&&SHIP.mesh)return {x:SHIP.x,z:SHIP.z,yaw:SHIP.yaw,name:`the ${SHIP.name}`};
    const t=siteAnywhere(id);
    if(t&&t.kind==='farm'&&t._farm){const F=t._farm,v=FARM_LOT.z1+2,sx=Math.sin(F.ry),cz_=Math.cos(F.ry);return {x:F.x+v*sx,z:F.z+v*cz_,yaw:F.ry,name:t.name};} /* S1482 — a lone farm: on the road's verge 2 m off the lot's front, facing it */
    if(t&&t.kind==='port'){const sd=shoreDir(t);if(sd){const q=t.quayStart||{x:t.x+sd.dx*t.pad,z:t.z+sd.dz*t.pad};return {x:q.x-sd.dx*8,z:q.z-sd.dz*8,yaw:Math.atan2(sd.dx,sd.dz)+Math.PI,name:t.name};}}
    if(t){
      const cell=getCell(...cellOf(t.x,t.z));const byId={};cell.sites.forEach(x=>byId[x.id]=x);
      const outs=cell.roadDefs.filter(d=>d.a===t.id||d.b===t.id).map(d=>byId[d.a===t.id?d.b:d.a]).filter(Boolean);
      if(t.kind in BASE_P){const o=outs[0];const dx=o?o.x-t.x:0,dz=o?o.z-t.z:1,L=Math.hypot(dx,dz)||1;return {x:t.x+dx/L*4,z:t.z+dz/L*4+2,yaw:Math.atan2(dx,dz),name:t.name};} // v80 — the plaza, facing the road out
      if(outs.length){const o=outs[0];const dx=o.x-t.x,dz=o.z-t.z,L=Math.hypot(dx,dz);return {x:t.x+dx/L*(t.pad+8),z:t.z+dz/L*(t.pad+8),yaw:Math.atan2(dx,dz)+Math.PI,name:t.name};}
      return {x:t.x,z:t.z+t.pad+8,yaw:0,name:t.name};
    }
    if(id.startsWith('door_')){const seed=+id.slice(5);const e=CELL_DOORS.find(e=>e.seed===seed)||doorAnywhere(seed);if(!e)return null;const p=dungeonWorldPos[seed]||(e.zone==='gen'?{x:e.x,z:e.z}:null);if(!p)return null;return {x:p.x,z:p.z+(e.kind==='fort_door'?30:4),yaw:0,name:e.canonicalName||id};}
    let pk=PEAKS.find(p=>p.id===id),lk=LAKES.find(l=>l.id===id);
    if(!pk&&!lk){const m=/^c(-?\d+)_(-?\d+)_/.exec(id);if(m){const c=getCell(+m[1],+m[2]);pk=c.peaks.find(p=>p.id===id);lk=c.lakes.find(l=>l.id===id);}else{const c=getCell(HOME_I,HOME_J);pk=c.peaks.find(p=>p.id===id);lk=c.lakes.find(l=>l.id===id);}}
    if(pk)return {x:pk.x+40,z:pk.z+40,yaw:-Math.PI*.75,name:pk.name};
    if(lk)return {x:lk.x+lk.r+30,z:lk.z,yaw:Math.PI/2,name:lk.name};
    return null;
  }
  function fastTravel(id){
    const a=arrivalFor(id);if(!a||!discovered(id))return false;
    noteFastTravel(id);
    if(typeof hubOpen!=='undefined'&&hubOpen&&typeof closeHub==='function')closeHub();
    const dist=Math.hypot(a.x-px,a.z-pz);
    const mins=Math.round(dist/3.83/60*60*(typeof mountTravelMul==='function'?mountTravelMul():1)); // one game hour per ~230u at a walk; S2991 — mounted, half (riding, 10-player.js)
    if(typeof advanceClock==='function')advanceClock(mins);else worldState.gameTimeMinutes+=mins;
    const _fx0=px,_fz0=pz;enter(a.x,a.z,a.yaw,'🌍 '+a.name);if(typeof mountTravelled==='function')mountTravelled(_fx0,_fz0); /* S2991 — the beast comes too */
    if(typeof addLog==='function')addLog('🗺️',`Travelled to ${a.name}.`);
    return true;
  }

  // ═══ WORLD MAP — one continuous parchment (Session E) ════════════════
  // The whole continent is one map. Each cell is a tile: a coarse tile
  // (48px) for the wide view, generated quickly; a fine tile (320px) when
  // you zoom into a cell, generated over frames so the map never hitches.
  // Zoom 1 fits the continent; ~40 puts one province across the pane.
  const MAP={cv:null,ctx:null,zoom:1,ox:0,oy:0,drag:null,hover:null,hoverCell:null,sel:null,W:0,H:0,dirty:true,mode:'map',tiles:new Map(),jobs:[],_entries:[],cssW:0,cssH:0,dpr:1,drawN:0};
  const TILE_C=48,TILE_F=320;
  // S704 — Michael's A on #220: the map at the screen's own pixels, and finer tiles as you zoom. The maths is in CSS pixels
  // (MAP.cssW/cssH, what the mouse reads); the canvas store is that times devicePixelRatio, drawn through setTransform.
  // A province's tiles are a quadtree: the province, its quarters, theirs, five levels (75 units a tile at the deepest),
  // the level chosen so a tile pixel is never more than 1.15 screen pixels. The concept artist's prototype, lifted.
  const MAP_TQ=256,MAP_LMAX=5;
  function mapCssW(){return MAP.cssW||MAP.cv.width;}
  function mapCssH(){return MAP.cssH||MAP.cv.height;}
  function mapFit(){const pane=document.getElementById('wm-map-pane'),root=MAP.cv;if(!pane||!root)return;const r=pane.getBoundingClientRect(),d=Math.max(1,Math.min(3,window.devicePixelRatio||1));
    MAP.cssW=Math.max(300,r.width|0);MAP.cssH=Math.max(300,r.height|0);MAP.dpr=d;root.width=Math.round(MAP.cssW*d);root.height=Math.round(MAP.cssH*d);MAP.W=Math.min(MAP.cssW,MAP.cssH);MAP.H=MAP.cssH;}
  const PARCH=new THREE.Color(0xd8c8a2),LOWC=new THREE.Color(0xcdb98c),HILL=new THREE.Color(0xb59d76),MTN=new THREE.Color(0x8d7c68),SNOWC=new THREE.Color(0xe9e4da),WATER=new THREE.Color(0x7d9cb0),DEEP=new THREE.Color(0x5b7d94),FORESTC=new THREE.Color(0x7c8a58),WASTEC=new THREE.Color(0xa08e74);
  // v80 S144 — the map read as brown or green because it was coloured by height: only forest (and a
  // 'wastes' test that never matched the generated 'wasteland') tinted it. Every biome the generator
  // uses now has a tint, laid over the parchment and fading out as the ground climbs into rock and snow.
  const MAPBIO={
    forest:{col:0x6d8a4c,amt:.52,label:'Forest'},
    autumn:{col:0xb0762c,amt:.42,label:'Autumn wood'},
    plains:{col:0xbdae6a,amt:.26,label:'Plains'},
    coast:{col:0xd9cb9c,amt:.30,label:'Coast'},
    dunes:{col:0xe3d193,amt:.46,label:'Dunes'},
    moor:{col:0x93758c,amt:.34,label:'Moor'},
    fen:{col:0x7f8f6b,amt:.40,label:'Fen'},
    swamp:{col:0x64764f,amt:.46,label:'Swamp'},
    tundra:{col:0xdde8ee,amt:.55,label:'Tundra'},
    wasteland:{col:0x9c8a72,amt:.46,label:'Wasteland'},
    wastes:{col:0xa08e74,amt:.46,label:'Wastes'},
  };
  const _mb=new THREE.Color();
  function tileKey(i,j,res){return i+','+j+':'+res+(MAP.shoals?':s':'');} /* S1880 — the chart table's shoals are their own tiles */
  // S588's names for the map's CSS size, kept as aliases of S704's (the merge of 11 Oct kept S704's quadtree, Michael's A on #220)
  function mapLW(){return mapCssW();}
  function mapLH(){return mapCssH();}
  function withCellData(cell,fn){
    // lend this cell's AND its neighbours' regions/landmarks to worldH (unloaded ones only)
    const lent=[];
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const i=cell.i+di,j=cell.j+dj;if(i<0||j<0||i>=GRID||j>=GRID)continue;const k=cellKey(i,j);if(LOADED.has(k))continue;const c=getCell(i,j);lent.push(c);
      c.regions.forEach(r_=>REGIONS.push(r_));c.peaks.forEach(p=>PEAKS.push(p));c.lakes.forEach(l=>LAKES.push(l));c.rivers.forEach(rv=>RIVERS.push(rv));(c.inlets||[]).forEach(inl=>INLETS.push(inl));}
    try{return fn();}finally{
      for(const c of lent){c.regions.forEach(r_=>{const i=REGIONS.indexOf(r_);if(i>=0)REGIONS.splice(i,1);});c.peaks.forEach(p=>{const i=PEAKS.indexOf(p);if(i>=0)PEAKS.splice(i,1);});c.lakes.forEach(l=>{const i=LAKES.indexOf(l);if(i>=0)LAKES.splice(i,1);});c.rivers.forEach(rv=>{const i=RIVERS.indexOf(rv);if(i>=0)RIVERS.splice(i,1);});(c.inlets||[]).forEach(inl=>{const i=INLETS.indexOf(inl);if(i>=0)INLETS.splice(i,1);});}}
  }
  // colour one map pixel from height / region / slope
  const _mc=new THREE.Color();
  function mapPixel(x,z,h,shade,out,sh){
    if(h<0){_mc.copy(WATER).lerp(DEEP,sstep(0,-7,h));if(h>-1.2)_mc.lerp(PARCH,.35);if(sh&&h>-SHOAL_D)_mc.set(SHOAL_COL);} /* S1880 — read at her chart table, a bed under 2 m is a shoal (the navigator's colour, S1780) */
    else{
      _mc.copy(PARCH).lerp(LOWC,sstep(1,8,h)).lerp(HILL,sstep(8,30,h)).lerp(MTN,sstep(30,70,h)).lerp(SNOWC,sstep(70,130,h));
      const dom=dominantRegion(x,z).r;const B=MAPBIO[dom.biome];
      if(B&&h<72){
        let amt=B.amt*(1-sstep(36,72,h));
        if(dom.biome==='forest'){const dens=regionScalar(x,z,'density');amt=Math.min(.62,dens*.8)*(1-sstep(25,44,h));} // a thin wood reads thinner
        if(amt>0){_mb.setHex(B.col);_mc.lerp(_mb,amt);}
      }
      _mc.multiplyScalar(shade);_mc.multiplyScalar(1+(_smoothNoise(x,z,SEED+55,9)-.5)*.10);
    }
    out[0]=Math.min(255,_mc.r*255)|0;out[1]=Math.min(255,_mc.g*255)|0;out[2]=Math.min(255,_mc.b*255)|0;
  }
  // A tile job renders rows across frames; coarse tiles finish in one go.
  function startTile(cell,res,sub){
    const key=tileKey(cell.i,cell.j,res)+(sub?'/'+sub.n+'/'+sub.a+'/'+sub.b:'');if(MAP.tiles.has(key))return MAP.tiles.get(key);
    const cv=document.createElement('canvas');cv.width=res;cv.height=res;const ctx=cv.getContext('2d');
    const n=sub?sub.n:1;const img=ctx.createImageData(res,res);const step=SIZE/res/n;const H=new Float32Array((res+1)*(res+1));
    const t={cv,ctx,img,H,row:0,hrow:0,done:false,cell,res,step,sub:sub||null,key,n,sh:!!MAP.shoals,X0:cell.ox+(sub?sub.a*SIZE/n:0),Z0:cell.oz+(sub?sub.b*SIZE/n:0)};MAP.tiles.set(key,t);MAP.jobs.push(t); /* S588 — sub: one of n×n squares of the cell at full resolution, for a deep zoom */
    if(res<=TILE_C){while(!t.done)tileStep(t,1e9);}
    return t;
  }
  function tileStep(t,rowsBudget){
    const {cell,res,step,H}=t;const X0=t.X0!=null?t.X0:cell.ox,Z0=t.Z0!=null?t.Z0:cell.oz,nS=t.n||1;
    withCellData(cell,()=>{
      // heights first (res+1 rows), then pixels
      while(t.hrow<=res&&rowsBudget>0){const j=t.hrow;for(let i=0;i<=res;i++)H[j*(res+1)+i]=worldH(X0+i*step,Z0+j*step);t.hrow++;rowsBudget--;}
      if(t.hrow<=res)return;
      const d=t.img.data,px3=[0,0,0];
      while(t.row<res&&rowsBudget>0){const j=t.row;
        for(let i=0;i<res;i++){const h=H[j*(res+1)+i];const x=X0+i*step,z=Z0+j*step;
          const hx=H[j*(res+1)+Math.min(res,i+1)]-H[j*(res+1)+Math.max(0,i-1)],hz=H[Math.min(res,j+1)*(res+1)+i]-H[Math.max(0,j-1)*(res+1)+i];
          const shade=Math.max(.72,Math.min(1.22,1+(-hx-hz)*(res>=TILE_F?.045*nS:.02)));
          mapPixel(x,z,h,shade,px3,t.sh);const k=(j*res+i)*4;d[k]=px3[0];d[k+1]=px3[1];d[k+2]=px3[2];d[k+3]=255;}
        t.row++;rowsBudget--;}
      if(t.row>=res){t.ctx.putImageData(t.img,0,0);
        if(res>=TILE_F){ // hatched water on fine tiles
          const c=t.ctx;c.strokeStyle='rgba(60,90,110,.22)';c.lineWidth=1;
          for(let j=4;j<res;j+=6){c.beginPath();let on=false;for(let i=0;i<res;i++){const h=H[j*(res+1)+i];if(h<-.6){if(!on){c.moveTo(i,j+((i/9|0)%2));on=true;}else c.lineTo(i,j+((i/9|0)%2));}else on=false;}c.stroke();}}
        t.done=true;const k=MAP.jobs.indexOf(t);if(k>=0)MAP.jobs.splice(k,1);MAP.dirty=true;}
    });
  }
  // A quadtree tile (cell, L, qi, qj) at res pixels: heights first, then pixels, as tileStep does, to a time budget. The relief
  // is shaded by slope per world unit, so a deep tile is shaded as strongly as the old fine tile.
  function mapQKey(c,L,qi,qj,res){return 'q'+c.i+','+c.j+':'+L+':'+qi+','+qj+':'+res+(MAP.shoals?':s':'');}
  function mapStartQ(c,L,qi,qj,res){const key=mapQKey(c,L,qi,qj,res);let t=MAP.tiles.get(key);if(t)return t;
    const span=SIZE/(1<<L);const cv=document.createElement('canvas');cv.width=res;cv.height=res;const ctx=cv.getContext('2d');
    t={cv,ctx,img:ctx.createImageData(res,res),H:new Float32Array((res+1)*(res+1)),row:0,hrow:0,done:false,sh:!!MAP.shoals,cell:c,res,L,qi,qj,span,step:span/res,X0:c.ox+qi*span,Z0:c.oz+qj*span,q:true,key,want:MAP.drawN};
    MAP.tiles.set(key,t);MAP.jobs.push(t);return t;}
  function mapStepQ(t,budgetMs,t0){const {res,step,X0,Z0}=t;const H=t.H;
    withCellData(t.cell,()=>{
      while(t.hrow<=res&&performance.now()-t0<budgetMs){const j=t.hrow;for(let i=0;i<=res;i++)H[j*(res+1)+i]=worldH(X0+i*step,Z0+j*step);t.hrow++;}
      if(t.hrow<=res)return;const d=t.img.data,px3=[0,0,0],k=.045*(SIZE/TILE_F)/step;
      while(t.row<res&&performance.now()-t0<budgetMs){const j=t.row;
        for(let i=0;i<res;i++){const h=H[j*(res+1)+i];
          const hx=H[j*(res+1)+Math.min(res,i+1)]-H[j*(res+1)+Math.max(0,i-1)],hz=H[Math.min(res,j+1)*(res+1)+i]-H[Math.max(0,j-1)*(res+1)+i];
          const shade=Math.max(.72,Math.min(1.22,1+(-hx-hz)*k));mapPixel(X0+i*step,Z0+j*step,h,shade,px3,t.sh);const o=(j*res+i)*4;d[o]=px3[0];d[o+1]=px3[1];d[o+2]=px3[2];d[o+3]=255;}
        t.row++;}
      if(t.row>=res){t.ctx.putImageData(t.img,0,0);
        if(step<=10){const c=t.ctx,gap=Math.max(4,Math.round(45/step/1.5));c.strokeStyle='rgba(60,90,110,.22)';c.lineWidth=1;
          /* the hatched water, its lines about 45 units apart at any zoom */
          for(let j=gap>>1;j<res;j+=gap){c.beginPath();let on=false;for(let i=0;i<res;i++){const h=H[j*(res+1)+i];if(h<-.6){if(!on){c.moveTo(i,j);on=true;}else c.lineTo(i,j);}else on=false;}c.stroke();}}
        t.H=null;t.img=null;t.done=true;MAP.dirty=true;}
    });}
  // the jobs: 8 ms a frame, spent across tiles, nearest the middle of the view first; a tile scrolled out of view waits
  // (it is queued again when seen), and past 160 finished quad tiles the longest unseen are let go
  function mapJobs(){const t0=performance.now();
    MAP.jobs=MAP.jobs.filter(t=>!t.done&&(!t.q||t.want>=MAP.drawN-2));
    MAP.jobs.sort((a,b)=>(a.pri||0)-(b.pri||0));
    for(const t of MAP.jobs){if(performance.now()-t0>=8)break;if(t.q)mapStepQ(t,8,t0);else tileStep(t,1e9);}
    MAP.jobs=MAP.jobs.filter(t=>!t.done);
    const qs=[];for(const t of MAP.tiles.values())if(t.q)qs.push(t);
    if(qs.length>160){qs.sort((a,b)=>a.want-b.want);for(let n=0;n<qs.length-160;n++){const t=qs[n];if(t.want>=MAP.drawN-2)break;MAP.tiles.delete(t.key);}}}
  function mapLevelFor(dev){if(dev<=MAP_TQ*1.15)return 0;return Math.min(MAP_LMAX,Math.ceil(Math.log2(dev/(MAP_TQ*1.15))));}
  function mapResFor(dev,L){if(L>0)return MAP_TQ;return Math.max(32,Math.min(MAP_TQ,Math.ceil(dev/32)*32));}
  // one province: its coarse tile (always there), then each visible quad tile, or the best finished ancestor cropped
  function mapDrawCell(ctx,c,cellPx,cw,ch){
    const [sx,sy]=mapToScreen(c.ox,c.oz);const co=MAP.tiles.get(tileKey(c.i,c.j,TILE_C))||startTile(c,TILE_C);
    ctx.imageSmoothingQuality='high';ctx.drawImage(co.cv,sx,sy,cellPx+.6,cellPx+.6);
    const dev=cellPx*MAP.dpr,L=mapLevelFor(dev),res=mapResFor(dev,L),n=1<<L,tp=cellPx/n;
    const i0=Math.max(0,Math.floor(-sx/tp)),i1=Math.min(n-1,Math.floor((cw-sx)/tp)),j0=Math.max(0,Math.floor(-sy/tp)),j1=Math.min(n-1,Math.floor((ch-sy)/tp));
    for(let qj=j0;qj<=j1;qj++)for(let qi=i0;qi<=i1;qi++){
      const t=mapStartQ(c,L,qi,qj,res);t.want=MAP.drawN;if(!t.done&&!MAP.jobs.includes(t))MAP.jobs.push(t);const tx=sx+qi*tp,ty=sy+qj*tp;t.pri=L*1e-3+Math.hypot(tx+tp/2-cw/2,ty+tp/2-ch/2);
      if(t.done){ctx.drawImage(t.cv,tx,ty,tp+.5,tp+.5);continue;}
      for(let a=L-1;a>=0;a--){const sh=L-a,ai=qi>>sh,aj=qj>>sh;let best=null;
        for(const r of [MAP_TQ,224,192,160,128,96,64,32]){const u=MAP.tiles.get(mapQKey(c,a,ai,aj,r));if(u&&u.done){best=u;break;}}
        if(best){best.want=MAP.drawN;const f=best.res/(1<<sh);ctx.drawImage(best.cv,(qi-(ai<<sh))*f,(qj-(aj<<sh))*f,f,f,tx,ty,tp+.5,tp+.5);break;}}
    }}
  // world ↔ screen
  function baseScale(){return Math.min(mapCssW(),mapCssH())/(SIZE*GRID);}
  function mapToScreen(x,z){const s=baseScale()*MAP.zoom;return [x*s+MAP.ox,z*s+MAP.oy];}
  function screenToMap(sx,sy){const s=baseScale()*MAP.zoom;return [(sx-MAP.ox)/s,(sy-MAP.oy)/s];}
  function mapClamp(){const s=baseScale()*MAP.zoom,w=SIZE*GRID*s,cw=mapCssW(),ch=mapCssH();MAP.ox=Math.min(Math.max(MAP.ox,cw-w-60),60);MAP.oy=Math.min(Math.max(MAP.oy,ch-w-60),60);if(w<cw)MAP.ox=(cw-w)/2;if(w<ch)MAP.oy=(ch-w)/2;}
  // icons
  function drawIcon(ctx,kind,s,known){
    ctx.save();ctx.scale(s,s);
    ctx.lineWidth=1.2;ctx.strokeStyle='#2a1c10';ctx.fillStyle=known?'#f2e6c4':'#c9b68f';
    const house=(x,y,w)=>{ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x-w,y-w);ctx.lineTo(x,y-w*1.8);ctx.lineTo(x+w,y-w);ctx.lineTo(x+w,y);ctx.closePath();ctx.fill();ctx.stroke();};
    if(kind==='city'){ctx.beginPath();ctx.rect(-7,-4,14,8);ctx.fill();ctx.stroke();for(let i=-6;i<=6;i+=4){ctx.beginPath();ctx.rect(i-1.2,-8,2.4,4);ctx.fill();ctx.stroke();}ctx.beginPath();ctx.rect(-2.5,-13,5,9);ctx.fill();ctx.stroke();}
    else if(kind==='town'||kind==='garrison'||kind==='port'){ctx.beginPath();ctx.rect(-6,-3,12,6);ctx.fill();ctx.stroke();for(let i=-5;i<=5;i+=5){ctx.beginPath();ctx.rect(i-1.2,-6,2.4,3);ctx.fill();ctx.stroke();}house(0,-3,3);if(kind==='port'){ctx.fillStyle='#2a3a6a';ctx.fillRect(-1,4,2,6);ctx.beginPath();ctx.arc(0,8,4,.2*Math.PI,.8*Math.PI);ctx.stroke();}}
    else if(kind==='village'){house(-3,3,3);house(3,2,2.6);}
    else if(kind==='wayside'){ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*6,Math.sin(a)*6);}ctx.stroke();} /* S2007 — a place by the road: a cart's wheel */
    else if(kind==='offroad'){house(0,3.5,3.4);ctx.beginPath();ctx.moveTo(-7,6);ctx.lineTo(-3,1);ctx.lineTo(0,4);ctx.stroke();} /* S2038 — a place off the road: a hut on its slope */
    else if(kind==='farm'){house(-3,3,2.6);ctx.beginPath();ctx.rect(.5,-.5,7,3.5);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-7,5.5);ctx.lineTo(8,5.5);ctx.stroke();} /* S1482 — a lone farm: the house, the long byre beside it, the field's edge */
    else if(kind==='outpost'){ctx.beginPath();ctx.rect(-2.5,-6,5,10);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-3.5,-6);ctx.lineTo(0,-9.5);ctx.lineTo(3.5,-6);ctx.closePath();ctx.fill();ctx.stroke();}
    else if(kind==='fort'){ctx.beginPath();ctx.rect(-4,-4,8,9);ctx.fill();ctx.stroke();for(let i=-3;i<=3;i+=3){ctx.beginPath();ctx.rect(i-.9,-7,1.8,3);ctx.fill();ctx.stroke();}}
    else if(kind==='cave'){ctx.beginPath();ctx.moveTo(-5,4);ctx.lineTo(-5,-1);ctx.arc(0,-1,5,Math.PI,0);ctx.lineTo(5,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#2a1c10';ctx.beginPath();ctx.moveTo(-2.5,4);ctx.lineTo(-2.5,0);ctx.arc(0,0,2.5,Math.PI,0);ctx.lineTo(2.5,4);ctx.closePath();ctx.fill();}
    else if(kind==='camp'){ctx.beginPath();ctx.moveTo(-6,4);ctx.lineTo(0,-6);ctx.lineTo(6,4);ctx.closePath();ctx.fill();ctx.stroke();}
    else if(kind==='ruin'){ctx.beginPath();ctx.rect(-6,-1,4,5);ctx.rect(-1,-4,3,8);ctx.rect(3,0,3,4);ctx.fill();ctx.stroke();}
    else if(kind==='poi'){ctx.beginPath();ctx.rect(-2,-6,4,10);ctx.fill();ctx.stroke();ctx.beginPath();ctx.rect(-5,-2,3,6);ctx.rect(2,-3,3,7);ctx.fill();ctx.stroke();}
    else if(kind==='peak'){ctx.beginPath();ctx.moveTo(-8,5);ctx.lineTo(-2,-7);ctx.lineTo(2,-2);ctx.lineTo(5,-5);ctx.lineTo(9,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(-3.5,-4);ctx.lineTo(-2,-7);ctx.lineTo(-.5,-4);ctx.closePath();ctx.fill();}
    else if(kind==='lake'){ctx.beginPath();ctx.ellipse(0,0,7,4,0,0,Math.PI*2);ctx.fillStyle='#7d9cb0';ctx.fill();ctx.stroke();}
    else if(kind==='glade'){ctx.beginPath();ctx.ellipse(0,1,7,4,0,0,Math.PI*2);ctx.fillStyle='#7d9cb0';ctx.fill();ctx.stroke();ctx.fillStyle='#6a8a3a';[[-7,-3],[7,-4],[0,-7]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();ctx.stroke();});}
    else if(kind==='shrine'){ctx.beginPath();ctx.arc(0,-2,6,Math.PI,0);ctx.lineTo(6,4);ctx.lineTo(-6,4);ctx.closePath();ctx.fill();ctx.stroke();for(let x=-4;x<=4;x+=4){ctx.beginPath();ctx.moveTo(x,-2);ctx.lineTo(x,4);ctx.stroke();}}
    else if(kind==='lair'){ctx.beginPath();ctx.moveTo(-7,5);ctx.lineTo(-5,-2);ctx.lineTo(0,-7);ctx.lineTo(5,-2);ctx.lineTo(7,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#2a1c10';ctx.beginPath();ctx.moveTo(-3,5);ctx.lineTo(0,-1);ctx.lineTo(3,5);ctx.closePath();ctx.fill();}
    else if(kind==='tower'){ctx.beginPath();ctx.rect(-2.5,-9,5,14);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-3.5,-9);ctx.lineTo(0,-13);ctx.lineTo(3.5,-9);ctx.closePath();ctx.fill();ctx.stroke();}
    else if(kind==='bcamp'){ctx.beginPath();ctx.moveTo(-8,4);ctx.lineTo(-3,-5);ctx.lineTo(2,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(1,4);ctx.lineTo(5,-3);ctx.lineTo(9,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#c83a2a';ctx.beginPath();ctx.arc(-1,7,1.8,0,Math.PI*2);ctx.fill();}
    else if(kind==='quest'){ctx.fillStyle='#e8c040';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(3,-3);ctx.lineTo(11,-2);ctx.lineTo(5,3);ctx.lineTo(7,11);ctx.lineTo(0,7);ctx.lineTo(-7,11);ctx.lineTo(-5,3);ctx.lineTo(-11,-2);ctx.lineTo(-3,-3);ctx.closePath();ctx.fill();ctx.stroke();}
    else if(kind==='ship'){ctx.beginPath();ctx.moveTo(-8,2);ctx.lineTo(8,2);ctx.lineTo(6,6);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillRect(-.6,-9,1.2,11);ctx.beginPath();ctx.moveTo(.6,-8);ctx.lineTo(7,-2);ctx.lineTo(.6,-1);ctx.closePath();ctx.fill();ctx.stroke();}
    ctx.restore();
  }
  /* S1065 — the door's grade on its subtitle (Very Easy to Very Hard), its place's and fixed, so cached on the door by where it stands */
  function mapDoorGrade(e,p){if(typeof doorGrade!=='function')return '';const k=p.x+','+p.z;if(e._mapGradeAt!==k){e._mapGradeAt=k;e._mapGrade=(DIFF_SCALE[doorGrade(e,p.x,p.z)]||{}).label||'';}return e._mapGrade?' · '+e._mapGrade:'';}
  function mapEntries(cell){
    const out=[];const c=cell;if(!c)return out;
    const SUB={glade:'Glade',shrine:'Shrine',lair:'Lair',tower:'Spire',bcamp:'Bandit camp',bridge:'Bridge'};
    c.sites.forEach(t=>{if(t.kind==='portal')return;out.push({id:t.id,name:t.name,kind:t.kind,x:t.x,z:t.z,sub:t.kind==='glade'&&typeof gladeDoubled==='function'&&gladeDoubled(t)?'Glade · grown thick since the beast died':SUB[t.kind]||(t.kind.charAt(0).toUpperCase()+t.kind.slice(1)),major:t.kind==='city'||t.kind==='town'||t.kind==='port'||t.kind==='garrison'||t.kind==='tower'||t.kind==='shrine'});});
    c.doors.forEach(e=>{if(e.wet)return;const p=dungeonWorldPos[e.seed]||(e.zone==='gen'?{x:e.x,z:e.z}:null);if(!p)return;out.push({id:'door_'+e.seed,name:e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'Old gate'),kind:e.kind==='fort_door'?'fort':'cave',x:p.x,z:p.z,sub:`${e.kind==='fort_door'?'Fort':'Old gate'} · ${e.theme}`+mapDoorGrade(e,p)+(typeof gateReadLine==='function'?gateReadLine(e):''),major:e.kind==='fort_door'});});
    try{loneFarms(c).forEach(F=>{const t=loneFarmSite(F,c);out.push({id:t.id,name:t.name,kind:'farm',x:t.x,z:t.z,sub:'Farm',major:false});});}catch(e){} /* S1482 — the farms alone in the country */
    try{if(discovered(`wayside_${c.i}_${c.j}`)){const D=waysideAt(c);if(D)out.push({id:D.id,name:D.name,kind:'wayside',x:D.x,z:D.z,sub:'By the road',major:false,noTravel:true});}}catch(e){} /* S2007 — a place by the road, once found; no travel to it (#1292 A) */
    try{if(discovered(`offroad_${c.i}_${c.j}`)){const D=offroadAt(c);if(D)out.push({id:D.id,name:D.name,kind:'offroad',x:D.x,z:D.z,sub:'Off the road',major:false,noTravel:true});}}catch(e){} /* S2038 — a place off the road, once found; no travel to it (#1292 A) */
    c.peaks.forEach(p=>out.push({id:p.id,name:p.name,kind:'peak',x:p.x,z:p.z,sub:'Mountain',major:true}));
    c.lakes.forEach(l=>out.push({id:l.id,name:l.name,kind:'lake',x:l.x,z:l.z,sub:'Lake',major:true}));
    const wk=worldState.ship&&worldState.ship.sunk;if(wk&&wk.x>=c.ox&&wk.x<c.ox+SIZE&&wk.z>=c.oz&&wk.z<c.oz+SIZE)out.push({id:'shipwreck',name:`The wreck of the ${worldState.ship.name||SHIP.name}`,kind:'ship',x:wk.x,z:wk.z,sub:'Where she went down',major:true});
    if(SHIP.mesh&&SHIP.x>=c.ox&&SHIP.x<c.ox+SIZE&&SHIP.z>=c.oz&&SHIP.z<c.oz+SIZE)out.push({id:'ship',name:`The ${SHIP.name}`,kind:'ship',x:SHIP.x,z:SHIP.z,sub:'Your ship',major:true});
    questMarkers(c).forEach(m=>out.push(m));
    return out;
  }
  function visibleCells(){const [x0,z0]=screenToMap(0,0),[x1,z1]=screenToMap(mapCssW(),mapCssH());const out=[];for(let j=Math.max(0,Math.floor(z0/SIZE));j<=Math.min(GRID-1,Math.floor(z1/SIZE));j++)for(let i=Math.max(0,Math.floor(x0/SIZE));i<=Math.min(GRID-1,Math.floor(x1/SIZE));i++)out.push(getCell(i,j));return out;}
  function mapDraw(){
    const ctx=MAP.ctx;if(!ctx)return;if(!MAP.cssW)mapFit();MAP.drawN++;const cw=mapCssW(),ch=mapCssH();
    ctx.setTransform(MAP.dpr||1,0,0,MAP.dpr||1,0,0);
    ctx.fillStyle='#2b241a';ctx.fillRect(0,0,cw,ch);
    if(MAP.mode==='local'){const size=Math.min(cw,ch);ctx.save();ctx.translate((cw-size)/2,(ch-size)/2);drawLocalMap(ctx,size,130,true);ctx.restore();MAP.dirty=true;return;}
    const s=baseScale()*MAP.zoom,cellPx=SIZE*s;
    const cells=visibleCells();
    const [pi,pj]=cellOf(px,pz);
    // tiles
    for(const c of cells){
      const [sx,sy]=mapToScreen(c.ox,c.oz);
      mapDrawCell(ctx,c,cellPx,cw,ch);
      // undiscovered provinces sit under a light sepia wash
      if(c.type!=='sea'&&!(c.i===pi&&c.j===pj)&&!c.sites.some(x=>discovered(x.id))){ctx.fillStyle='rgba(60,40,20,.22)';ctx.fillRect(sx,sy,cellPx+.6,cellPx+.6);}
    }
    // province borders (faint) once you're in close
    if(cellPx>=140){ctx.strokeStyle='rgba(40,28,14,.25)';ctx.lineWidth=1;ctx.setLineDash([6,4]);for(const c of cells){if(c.type==='sea')continue;const [sx,sy]=mapToScreen(c.ox,c.oz);ctx.strokeRect(sx,sy,cellPx,cellPx);}ctx.setLineDash([]);}
    // roads
    if(cellPx>=160){ctx.strokeStyle='rgba(88,58,30,.85)';ctx.lineWidth=Math.max(1,Math.min(2.2,cellPx/300));ctx.setLineDash([5,3]);
      for(const c of cells){const k=cellKey(c.i,c.j);
        if(LOADED.has(k)){for(const rd of ROADS){if(rd.cell!==k)continue;ctx.beginPath();rd.pts.forEach((p,i)=>{const [x,y]=mapToScreen(p.x,p.z);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}}
        else{const byId={};c.sites.forEach(t=>byId[t.id]=t);for(const d of c.roadDefs){const A=byId[d.a],B=byId[d.b];if(!A||!B)continue;const [ax,ay]=mapToScreen(A.x,A.z),[bx,by]=mapToScreen(B.x,B.z);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();}}}
      ctx.setLineDash([]);}
    // coaching roads: a paved double line
    if(cellPx>=100){const Cs=worldState.coaches||{};for(const key in Cs){const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);if(!rd)continue;ctx.setLineDash([]);ctx.strokeStyle='rgba(60,40,20,.95)';ctx.lineWidth=Math.max(4,cellPx/120);ctx.beginPath();rd.pts.forEach((p,i)=>{const [x,y]=mapToScreen(p.x,p.z);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.strokeStyle='rgba(220,200,160,.9)';ctx.lineWidth=Math.max(1.5,cellPx/300);ctx.stroke();}}
    // trade routes: a firm brown line along the road
    if(cellPx>=100){const R=worldState.routes||{};ctx.strokeStyle='rgba(120,70,20,.9)';ctx.lineWidth=Math.max(2,cellPx/200);ctx.setLineDash([]);for(const key in R){const rt=R[key];const rd=ROADS.find(r=>routeKey(r.def.a,r.def.b)===key);if(rd){if(rt.broken){ctx.strokeStyle='rgba(160,40,20,.8)';ctx.setLineDash([4,4]);}ctx.beginPath();rd.pts.forEach((p,i)=>{const [x,y]=mapToScreen(p.x,p.z);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='rgba(120,70,20,.9)';}else{const a=siteAnywhere(rt.a),b=siteAnywhere(rt.b);if(a&&b){const [ax,ay]=mapToScreen(a.x,a.z),[bx,by]=mapToScreen(b.x,b.z);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();}}}}
    // labels
    ctx.textAlign='center';
    if(cellPx<140){ctx.font=`italic 700 ${Math.max(16,Math.min(30,cellPx*.28))}px Georgia, serif`;ctx.fillStyle='rgba(60,40,20,.55)';landmassOf(0,0);for(let m=0;m<_landmass.count;m++){const c=_landmass['c'+m];if(c.n<3)continue;const key=_landmass.nation[m];const nat=NATIONS[key];const [x,y]=mapToScreen((c.i+.5)*SIZE,(c.j+.5)*SIZE);ctx.fillText(nat.formal,x,y-8);ctx.font=`italic 500 ${Math.max(10,Math.min(16,cellPx*.16))}px Georgia, serif`;ctx.fillText(nat.name,x,y+10);ctx.font=`italic 700 ${Math.max(16,Math.min(30,cellPx*.28))}px Georgia, serif`;}}
    if(cellPx>=60&&cellPx<520){ctx.font=`italic 600 ${Math.max(10,Math.min(18,cellPx*.09))}px Georgia, serif`;ctx.fillStyle='rgba(70,50,30,.7)';for(const c of cells){if(c.type==='sea')continue;const [x,y]=mapToScreen(c.ox+SIZE/2,c.oz+SIZE*.12);ctx.fillText(c.name||'',x,y,cellPx-8);}}
    if(cellPx>=520){ctx.font='italic 600 14px Georgia, serif';for(const c of cells){ctx.fillStyle='rgba(70,50,30,.55)';c.regions.forEach(r=>{const [x,y]=mapToScreen(r.x,r.z);ctx.fillText(r.name||r.id,x,y-14);});ctx.fillStyle='rgba(60,70,90,.6)';c.lakes.forEach(l=>{const [x,y]=mapToScreen(l.x,l.z);ctx.fillText(l.name,x,y+4);});ctx.fillStyle='rgba(60,50,40,.7)';c.peaks.forEach(p=>{const [x,y]=mapToScreen(p.x,p.z);ctx.fillText(p.name,x,y-10);});ctx.font='italic 600 20px Georgia, serif';ctx.fillStyle='rgba(70,50,30,.45)';const [nx,ny]=mapToScreen(c.ox+SIZE/2,c.oz+120);ctx.fillText(c.name||'',nx,ny);ctx.font='italic 600 14px Georgia, serif';}}
    // icons
    const entries=[];const isc=Math.max(.9,Math.min(2.2,cellPx/420))*(Math.min(cw,ch)/700);
    if(cellPx>=60){for(const c of cells)for(const e of mapEntries(c)){if(e.kind==='quest')continue;const _pen=!discovered(e.id)&&typeof glassSighted==='function'&&glassSighted(e.id); /* S2234 — sighted through the glass: pencilled */if(!discovered(e.id)&&!_pen)continue;if(cellPx<160&&!e.major&&!_pen)continue;if(!mapAllowed(e))continue;if(_pen)e.pencil=true;entries.push(e);}}
    MAP._entries=entries;
    for(const e of entries){const [sx,sy]=mapToScreen(e.x,e.z);ctx.save();ctx.translate(sx,sy);
      if(MAP.hover===e.id||MAP.sel===e.id){ctx.beginPath();ctx.arc(0,0,13*isc,0,Math.PI*2);ctx.fillStyle='rgba(255,230,160,.35)';ctx.fill();}
      if(e.pencil){ctx.globalAlpha=.42;ctx.filter='grayscale(1)';}drawIcon(ctx,e.kind,isc,true);if(e.pencil){ctx.filter='none';ctx.globalAlpha=1;}
      if(cellPx>=260||e.kind==='city'||e.pencil||MAP.hover===e.id){ctx.font=`${e.pencil?'italic ':''}${Math.round(11*isc)}px Georgia, serif`;ctx.fillStyle=e.pencil?'#5a5048':'#2a1c10';ctx.strokeStyle='rgba(240,228,200,.8)';ctx.lineWidth=3;ctx.strokeText(e.name,0,14*isc+4);ctx.fillText(e.name,0,14*isc+4);}
      ctx.restore();}
    mapDrawStars(ctx,cellPx,isc); /* S2500 — a fallen star's cell (50-travel.js's starsOnMap) */
    // S496 — your notes pinned to the map (DECISION #132, part C)
    MAP._notes=[];(worldState.mapNotes||[]).forEach((n,i)=>{if(!n)return;const [sx,sy]=mapToScreen(n.x,n.z);if(sx<-20||sy<-20||sx>cw+20||sy>ch+20)return;MAP._notes.push({i,sx,sy});const on=MAP.hover==='note:'+i||MAP.sel==='note:'+i;
      ctx.save();ctx.translate(sx,sy);if(on){ctx.beginPath();ctx.arc(0,-7*isc,11*isc,0,Math.PI*2);ctx.fillStyle='rgba(255,230,160,.35)';ctx.fill();}
      ctx.strokeStyle='#2a1c10';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-12*isc);ctx.stroke();ctx.fillStyle='#f0e4c4';ctx.fillRect(0,-12*isc,8*isc,6*isc);ctx.strokeRect(0,-12*isc,8*isc,6*isc);ctx.restore();});
    if(MAP.noteAt){const [sx,sy]=mapToScreen(MAP.noteAt.x,MAP.noteAt.z);ctx.strokeStyle='#8a2a22';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,6*isc,0,Math.PI*2);ctx.stroke();}
    // other ships, player
    for(const o of OTHER){const [sx,sy]=mapToScreen(o.x,o.z);ctx.fillStyle=o.kind==='pirate'?'#b02020':'#8a8a8a';ctx.beginPath();ctx.arc(sx,sy,Math.max(2,3*isc),0,Math.PI*2);ctx.fill();}
    const _mp=(activeZoneId==='world')?{x:px,z:pz}:(typeof currentHouse!=='undefined'&&currentHouse&&currentHouse.exitX!=null)?{x:currentHouse.exitX,z:currentHouse.exitZ}:(typeof currentPortal!=='undefined'&&currentPortal&&dungeonWorldPos[currentPortal.seed])?dungeonWorldPos[currentPortal.seed]:{x:px,z:pz};
    const [pxs,pys]=mapToScreen(_mp.x,_mp.z);ctx.save();ctx.translate(pxs,pys);ctx.rotate(-yaw);ctx.beginPath();ctx.moveTo(0,-9*isc);ctx.lineTo(6*isc,7*isc);ctx.lineTo(0,3*isc);ctx.lineTo(-6*isc,7*isc);ctx.closePath();ctx.fillStyle='#c8322a';ctx.fill();ctx.strokeStyle='#2a0c08';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
    mapDrawMarks(ctx,cw,ch,cellPx);
    // compass, frame
    ctx.save();ctx.translate(cw-46,52);ctx.strokeStyle='rgba(40,28,14,.7)';ctx.fillStyle='rgba(240,228,200,.75)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(5,0);ctx.lineTo(0,20);ctx.lineTo(-5,0);ctx.closePath();ctx.fillStyle='#8a2a22';ctx.fill();ctx.fillStyle='#2a1c10';ctx.font='bold 11px Georgia';ctx.textAlign='center';ctx.fillText('N',0,-27);ctx.restore();
    const [fx,fy]=mapToScreen(0,0);ctx.strokeStyle='rgba(40,28,14,.8)';ctx.lineWidth=3;ctx.strokeRect(fx,fy,SIZE*GRID*s,SIZE*GRID*s);
    MAP.dirty=MAP.jobs.length>0;
  }
  // S2500 — rare materials B (`docs/design/rare-materials.md`): the map marks a fallen star's cell, not the spot. From the morning's news
  // while it holds iron: the cell ringed in a dashed silver line and a star at its middle, *A fallen star* under it once a cell is 60 px.
  function mapDrawStars(ctx,cellPx,isc){if(MAP.filt.pois===false||typeof starsOnMap!=='function')return;let L=[];try{L=starsOnMap();}catch(e){return;}
    for(const t of L){const [sx,sy]=mapToScreen(t.i*SIZE,t.j*SIZE),c=[sx+cellPx/2,sy+cellPx/2],k=Math.min(3,cellPx*.03);
      ctx.save();ctx.strokeStyle='rgba(70,96,140,.85)';ctx.lineWidth=Math.max(1.5,Math.min(3,cellPx/160));ctx.setLineDash([7,4]);ctx.strokeRect(sx+k,sy+k,cellPx-2*k,cellPx-2*k);ctx.setLineDash([]);
      ctx.fillStyle='rgba(150,175,215,.10)';ctx.fillRect(sx+k,sy+k,cellPx-2*k,cellPx-2*k);
      const R=Math.max(6,Math.min(16,cellPx*.06))*Math.max(.8,isc*.8);ctx.translate(c[0],c[1]);ctx.beginPath();for(let n=0;n<10;n++){const a=-Math.PI/2+n*Math.PI/5,r=n%2?R*.42:R;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();
      ctx.fillStyle='#dfe8f6';ctx.strokeStyle='#2c3a58';ctx.lineWidth=1.5;ctx.fill();ctx.stroke();
      if(cellPx>=60)mapLabel(ctx,'A fallen star',0,R+15,Math.round(Math.max(11,Math.min(14,cellPx/30))),true);ctx.restore();}}
  // ── S704 — the compass's marks on the map (Michael's A on #220) ──
  // One list for the compass and the map: each of your quests and guild tasks with its name and line, a job done marked at
  // whoever gave it, then everything else the compass points at (directions, the story, factions, the war, rubbings, Act I's
  // givers). Every mark is a numbered wax seal at every zoom: red, go there; gilt with a tick, report back; blue, directions.
  // A mark beyond the view sits on the map's edge with an arrow and its distance; the panel lists them under *Where your work is*.
  const MK_COL={go:'#9a2a20',back:'#b8862a',way:'#3f6488'};
  function mapMarks(){const out=[];const add=m=>{if(m&&m.x!=null&&m.z!=null&&isFinite(m.x)&&isFinite(m.z))out.push(m);};
    for(const q of qActive()){const d=q.data||{};let x=null,z=null,line=q.objective,st='go';
      if(q.done){const g=q.giverSite?siteAnywhere(q.giverSite):null;if(g){x=g.x;z=g.z;}line=`Report to ${q.giver}`;st='back';}
      else if(q.kind==='deliver'){const t=siteAnywhere(d.siteId);if(t){x=t.x;z=t.z;}}
      else if(q.kind==='find'&&q._npc&&q._npc.g){x=q._npc.g.position.x;z=q._npc.g.position.z;}
      else if(q.kind==='retrieve'&&d.got){const g=q.giverSite?siteAnywhere(q.giverSite):null;if(g){x=g.x;z=g.z;}line=`Bring ${d.item||'it'} to ${q.giver}`;st='back';}
      else if(q.kind==='duel'&&d.state==='lost')continue;
      else{x=d.x;z=d.z;}
      add({id:'mk_'+q.id,title:q.title,line,x,z,st});}
    const G=worldState.guild;if(G)for(const g in G){const t=G[g].active;if(!t)continue;const done=taskDone(t);const site=t.siteId?siteAnywhere(t.siteId):null;
      const x=t.sx!=null?t.sx:t.x!=null?t.x:site?site.x:null,z=t.sz!=null?t.sz:t.z!=null?t.z:site?site.z:null;
      add({id:'mk_g_'+g,title:t.title||t.short,line:done?'Report to the guild':t.short,x,z,st:done?'back':'go'});}
    let comp=[];try{comp=compassMarkers();}catch(e){}
    for(const m of comp){if(out.some(o=>Math.hypot(o.x-m.x,o.z-m.z)<2))continue;const way=!!(WAY&&m.x===WAY.x&&m.z===WAY.z);const lb=String(m.label||'');
      add({id:'mk_c_'+Math.round(m.x)+'_'+Math.round(m.z),title:way?'Directions':lb.replace(/^report to /,'Report to ').replace(/^./,ch=>ch.toUpperCase()),line:way?`${lb}, as you were told`:'',x:m.x,z:m.z,st:way?'way':/^report to /.test(lb)?'back':'go'});}
    out.forEach((m,i)=>m.n=i+1);return out;}
  function mapSeal(ctx,m,r,on){const col=MK_COL[m.st]||MK_COL.go;
    ctx.save();if(on){ctx.beginPath();ctx.arc(0,0,r+6,0,Math.PI*2);ctx.fillStyle='rgba(255,236,170,.45)';ctx.fill();}
    ctx.beginPath();for(let k=0;k<14;k++){const a=k/14*Math.PI*2,rr=r*(k%2?1:.9);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();
    ctx.fillStyle=col;ctx.shadowColor='rgba(30,15,5,.45)';ctx.shadowBlur=3;ctx.shadowOffsetY=1;ctx.fill();ctx.shadowColor='transparent';
    ctx.lineWidth=1;ctx.strokeStyle='rgba(30,12,6,.7)';ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*.66,0,Math.PI*2);ctx.strokeStyle='rgba(255,230,190,.45)';ctx.stroke();
    ctx.fillStyle='#fbefd6';ctx.font=`700 ${Math.round(r*1.05)}px Georgia, serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(m.st==='back'?'✓':String(m.n),0,1);ctx.restore();}
  function mapLabel(ctx,text,x,y,size,italic){ctx.save();ctx.font=`${italic?'italic ':''}600 ${size}px Georgia, serif`;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle='rgba(244,233,206,.92)';ctx.strokeText(text,x,y);ctx.fillStyle='#2a1c10';ctx.fillText(text,x,y);ctx.restore();}
  function mapDist(m){const d=Math.hypot(m.x-px,m.z-pz);if(d<40)return 'here';return d>=1000?(d/1000).toFixed(1).replace(/\.0$/,'')+'k u':Math.round(d/10)*10+' u';}
  function mapDrawMarks(ctx,cw,ch,cellPx){MAP._marks=[];MAP._labels=[];if(MAP.filt.quests===false)return;const marks=mapMarks();const r=cellPx<100?8:10;
    // seals on one spot (a cull and a report-back both at the town) stand side by side, not on top of each other
    const at=marks.map(m=>mapToScreen(m.x,m.z));for(let a=0;a<marks.length;a++){if(at[a].fanned)continue;const grp=[a];for(let b=a+1;b<marks.length;b++)if(!at[b].fanned&&Math.hypot(at[a][0]-at[b][0],at[a][1]-at[b][1])<2*r)grp.push(b);
      if(grp.length>1){const [ax,ay]=at[a];grp.forEach((g,k)=>{at[g]=[ax+(k-(grp.length-1)/2)*(2*r+3),ay];at[g].fanned=true;});}}
    const boxes=[],edges=[],labels=[];const free=(x,y,w,h)=>{if(boxes.some(b=>x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h>b[1]))return false;boxes.push([x,y,w,h]);return true;};
    for(let mi=0;mi<marks.length;mi++){const m=marks[mi];const [sx,sy]=at[mi];const on=MAP.hover===m.id||MAP.sel===m.id;const col=MK_COL[m.st]||MK_COL.go;
      if(sx>=-r&&sy>=-r&&sx<=cw+r&&sy<=ch+r){MAP._marks.push({m,sx,sy:sy-r-4});ctx.save();ctx.translate(sx,sy-r-4);
        ctx.beginPath();ctx.moveTo(0,r+4);ctx.lineTo(-3,r-1);ctx.lineTo(3,r-1);ctx.closePath();ctx.fillStyle='rgba(40,20,10,.85)';ctx.fill();
        mapSeal(ctx,m,r,on);ctx.restore();if(cellPx>=100||on)labels.push({m,sx,sy,on});continue;}
      // off the edge: a seal on the frame, an arrow towards the mark, and how far; marks off one side stack along it
      const cx=cw/2,cy=ch/2,dx=sx-cx,dy=sy-cy,pad=26,kx=(cw/2-pad)/Math.abs(dx||1e-6),ky=(ch/2-pad)/Math.abs(dy||1e-6),k=Math.min(kx,ky),a=Math.atan2(dy,dx);let ex=cx+dx*k,ey=cy+dy*k;
      const side=kx<ky;for(let g=0;g<12&&edges.some(e=>Math.hypot(e[0]-ex,e[1]-ey)<2*r+22);g++){if(side)ey+=(ey>cy?-1:1)*(2*r+22);else ex+=(ex>cx?-1:1)*(2*r+22);}edges.push([ex,ey]);
      MAP._marks.push({m,sx:ex,sy:ey,edge:true});ctx.save();ctx.translate(ex,ey);ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(r+9,0);ctx.lineTo(r+1,-5);ctx.lineTo(r+1,5);ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.restore();
      mapSeal(ctx,m,r-1,on);mapLabel(ctx,mapDist(m),0,ey>ch/2?-r-6:r+15,11,false);ctx.restore();}
    // the names, the hovered one first: a label goes only where it is clear of the labels already placed
    labels.sort((a,b)=>b.on-a.on);ctx.font='italic 600 12px Georgia, serif';
    for(const L of labels){const w=ctx.measureText(L.m.title).width+6;if(free(L.sx-w/2,L.sy-2*r-24,w,15)||L.on){mapLabel(ctx,L.m.title,L.sx,L.sy-2*r-9,12,true);MAP._labels.push([L.sx-w/2,L.sy-2*r-24,w,15]);}ctx.font='italic 600 12px Georgia, serif';}}
  function mapPickMark(sx,sy){let best=null,bd=14;(MAP._marks||[]).forEach(o=>{const d=Math.hypot(sx-o.sx,sy-o.sy);if(d<bd){bd=d;best=o;}});return best;}
  // the list under the panel, numbered as on the map; a click centres the map on the mark
  function mapMarksHtml(){const marks=MAP.filt.quests===false?[]:mapMarks();if(!marks.length)return '';const far=m=>Math.hypot(m.x-px,m.z-pz)<40?'':' '+compassWord(m.x-px,m.z-pz);
    return `<div class="mk-sec">Where your work is</div>`+marks.map(m=>`<div class="mk-row" data-id="${m.id}"><span class="mk-n mk-${m.st}">${m.st==='back'?'✓':m.n}</span><span><b>${m.title}</b>${m.line?`<br><i>${m.line}</i>`:''}<br><small>${mapDist(m)}${far(m)}</small></span></div>`).join('');}
  function mapWireMarks(body){body.querySelectorAll('.mk-row').forEach(el=>el.onclick=()=>{const m=mapMarks().find(o=>o.id===el.dataset.id);if(!m)return;const s=baseScale()*MAP.zoom;MAP.ox=mapCssW()/2-m.x*s;MAP.oy=mapCssH()/2-m.z*s;mapClamp();MAP.sel=m.id;MAP.dirty=true;mapMarkPanel(m);});}
  function mapMarkPanel(m){const body=document.getElementById('wm-panel-body');if(!body||!m)return;const near=Math.hypot(m.x-px,m.z-pz)<40;
    body.innerHTML=`<div class="mk-head"><span class="mk-n mk-${m.st}">${m.st==='back'?'✓':m.n}</span>${m.title}</div>${m.line?`<div class="mk-line">${m.line}</div>`:''}<div class="mk-line">${mapDist(m)}${near?'':' '+compassWord(m.x-px,m.z-pz)+' of you'}</div>`;}
  // ── hover card for settlements: prosperity, services, guilds, issues, culture, people ──
  const SHOP_WORD={forge:'smith',goods:'goods',inn:'inn',apothecary:'apothecary',church:'church',armoury:'armoury',shipwright:'shipwright',guild_f:"Fighters' Guild",guild_m:"Mages' Guild",barber:'barber',keep:'keep',castle:'keep',weapon:'smith',armor:'armoury',potion:'apothecary',misc:'goods'};
  function townCard(t){
    const [i,j]=cellOf(t.x,t.z);const nat=nationOf(i,j);const st=TS(t);const S=SETTLE.get(t.id);
    let services,guilds;
    if(S){const types=S.houses.map(h=>h.type);services=[...new Set(types.filter(x=>x!=='home'&&x!=='guild_f'&&x!=='guild_m').map(x=>SHOP_WORD[x]||x))];guilds=[...new Set(types.filter(x=>x==='guild_f'||x==='guild_m').map(x=>SHOP_WORD[x]))];}
    else{const plan=KIND_PLAN[t.kind]||KIND_PLAN.village;const list=[...plan.shops,...(plan.late||[]),...((t.kind==='town'||t.kind==='city')?['guild_f','guild_m']:[])];const open=shopsFor(t,list);services=[...new Set(open.filter(x=>x!=='guild_f'&&x!=='guild_m').map(x=>SHOP_WORD[x]||x))];guilds=open.filter(x=>x==='guild_f'||x==='guild_m').map(x=>SHOP_WORD[x]);}
    st.builds.forEach(b=>{if(b.done){if(b.key==='guild'&&!guilds.includes("Fighters' Guild"))guilds.push("Fighters' Guild");if(b.key==='inn'&&!services.includes('inn'))services.push('inn');if(b.key==='chapel'&&!services.includes('church'))services.push('church');if(b.key==='harbour')services.push('harbour');}});
    // issues
    const issues=[];for(const f in st.flags)issues.push(f==='scaffold'?'building':f);
    let near=null,nd=1e9;for(const o of (SITES.length?SITES:[])){if((o.kind==='lair'||o.kind==='bcamp')&&Math.hypot(o.x-t.x,o.z-t.z)<nd){nd=Math.hypot(o.x-t.x,o.z-t.z);near=o;}}
    if(near&&nd<700&&!(worldState.lairs&&worldState.lairs[near.id]))issues.push(near.kind==='bcamp'?`bandits at ${near.name}`:`a beast at ${near.name}`);
    const cleared=worldState.roadsCleared||{};const rds=ROAD_DEFS.filter(x=>x.a===t.id||x.b===t.id);const unclear=rds.filter(x=>!(cleared[x.a+'|'+x.b]||cleared[x.b+'|'+x.a])).length;if(rds.length&&unclear===rds.length)issues.push('roads unpatrolled');
    if(st.p<35)issues.push('homes shuttered');
    const R=worldState.routes||{};let open=0,broken=0;for(const key in R){if(R[key].a===t.id||R[key].b===t.id){if(R[key].broken)broken++;else open++;}}if(open)services.push(`${open} trade route${open>1?'s':''}`);if(broken)issues.push(`${broken} route${broken>1?'s':''} broken`);
    // people
    let demo;if(S&&S.npcs.length){const c={};S.npcs.forEach(n=>{const p=n.def.people||'gatelander';c[p]=(c[p]||0)+1;});const tot=S.npcs.length;demo=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([p,n])=>`${PEOPLES[p]?PEOPLES[p].name:p} ${Math.round(n/tot*100)}%`).join(', ');}
    else{const base=peopleOfSite(t);const blend=t.kind==='port'||t.islet;const others=Object.keys(PEOPLES).filter(p=>p!==nat.people&&p!=='oldblood');demo=blend?`${PEOPLES[nat.people].name} ~55%, ${PEOPLES[others[0]].name} ~25%, ${PEOPLES[others[1]].name} ~15%, Old Blood ~5%`:`${PEOPLES[nat.people].name} ~94%, Old Blood ~6%`;}
    const culture=(CULTURES[t.reg]||{}).name||t.reg||'';const lord=lordFor(t);
    const HOW={'roads unpatrolled':'clear the road (a quest from the lord) or open a trade route','homes shuttered':'raise prosperity — clear roads, kill the nearby beast, pay for a well','sacked':'give it time; clear the camp that did it','burned':'it will not recover on its own','plague':'clear the province\'s gate','abandoned':'re-found it: clear its roads and invest','scaffold':'building — three days'};
    const withHow=issues.map(i=>{let how=HOW[i];if(!how&&/^bandits at/.test(i))how='clear the camp';if(!how&&/^a beast at/.test(i))how='kill it';if(!how&&/route.*broken/.test(i))how='clear the camp on the road, then reopen it with the lord';return how?`${i} <span style="color:#8a7a60">— ${how}</span>`:i;});
    return `<div style="font:600 15px Georgia,serif;color:#f0e2c0">${t.name}</div>
      <div style="color:#b8a880;font-size:11px;margin:2px 0 6px">${(t.kind.charAt(0).toUpperCase()+t.kind.slice(1))} · ${nat.name} · ${culture} · ${lord.title} ${lord.name}</div>
      <div style="font-size:12px"><span style="color:#8a7a60">Prosperity</span> <b style="color:${st.p>=60?'#9ae090':st.p>=35?'#e8c040':'#e07060'}">${st.p}</b> — ${stateLine(t).split(' (')[0]}</div>
      <div style="font-size:12px"><span style="color:#8a7a60">Services</span> ${services.length?services.join(', '):'none'}</div>
      <div style="font-size:12px"><span style="color:#8a7a60">Guilds</span> ${guilds.length?guilds.join(', '):'none'}</div>
      <div style="font-size:12px"><span style="color:#8a7a60">People</span> ${demo}</div>
      <div style="font-size:12px;color:${issues.length?'#e0a070':'#8a7a60'}"><span style="color:#8a7a60">Issues</span> ${issues.length?withHow.join('<br>'):'none'}</div>`;
  }
  function showTownCard(e,sx,sy){let el=document.getElementById('wm-hover');if(!el){el=document.createElement('div');el.id='wm-hover';el.style.cssText='position:absolute;pointer-events:none;max-width:320px;padding:8px 10px;background:rgba(28,22,14,.97);border:1px solid #8a6a3a;border-radius:5px;box-shadow:0 4px 14px rgba(0,0,0,.5);z-index:20;display:none;color:#e8dcc0;font-family:Georgia,serif;line-height:1.4';MAP.cv.parentElement.appendChild(el);}
    if(!e||!(e.kind in BASE_P)){el.style.display='none';return;}const t=siteAnywhere(e.id);if(!t){el.style.display='none';return;}
    el.innerHTML=townCard(t);el.style.display='block';const r=MAP.cv.getBoundingClientRect();const px_=sx+16,py_=sy+16;el.style.left=Math.min(px_,r.width-310)+'px';el.style.top=Math.min(py_,r.height-el.offsetHeight-10)+'px';}
  function mapPick(sx,sy){const isc=Math.max(.9,Math.min(2.2,SIZE*baseScale()*MAP.zoom/420))*(Math.min(mapCssW(),mapCssH())/700);let best=null,bd=16*isc;(MAP._entries||[]).forEach(e=>{const [x,y]=mapToScreen(e.x,e.z);const d=Math.hypot(sx-x,sy-y);if(d<bd){bd=d;best=e;}});return best;}
  // S496 — notes pinned to the map (Michael's C on DECISION #132, part C): *✎ Note* arms the next click on the map, which
  // opens a box in the panel for up to 500 characters; *Pin it* keeps it in worldState.mapNotes, a character key ({x,z,
  // text,t,tod}, the world spot and the minute). A pin shows its words on hover; a click opens it, with *Take it down*.
  function pinMapNote(x,z,text){const t=String(text||'').replace(/\s+/g,' ').trim().slice(0,500);if(!t||!isFinite(x)||!isFinite(z))return -1;const L=worldState.mapNotes||(worldState.mapNotes=[]);L.push({x:Math.round(x*10)/10,z:Math.round(z*10)/10,text:t,t:Math.floor(worldState.gameTimeAbsMinutes||0),tod:Math.floor(worldState.gameTimeMinutes||0)%1440});MAP.dirty=true;return L.length-1;}
  function unpinMapNote(i){const L=worldState.mapNotes;if(!L||!L[i])return false;L.splice(i,1);if(!L.length)delete worldState.mapNotes;MAP.sel=null;MAP.hover=null;MAP.dirty=true;return true;}
  function mapPickNote(sx,sy){const isc=Math.max(.9,Math.min(2.2,SIZE*baseScale()*MAP.zoom/420))*(Math.min(mapCssW(),mapCssH())/700);let best=null,bd=12*isc;(MAP._notes||[]).forEach(n=>{const d=Math.hypot(sx-n.sx-4*isc,sy-n.sy+8*isc);if(d<bd){bd=d;best=n.i;}});return best;}
  function _mnEsc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function showNoteCard(i,sx,sy){showTownCard(null,0,0);const n=(worldState.mapNotes||[])[i];const el=document.getElementById('wm-hover');if(!n||!el)return;el.innerHTML=`<div style="font:italic 13px Georgia,serif;color:#f0e6cc">${_mnEsc(n.text)}</div><div style="color:#8a7a60;font-size:11px;margin-top:4px">${_mnEsc(typeof gameDateLine==='function'?gameDateLine(n.t,n.tod,'day'):'')}</div>`;el.style.display='block';const r=MAP.cv.getBoundingClientRect();el.style.left=Math.min(sx+16,r.width-310)+'px';el.style.top=Math.min(sy+16,r.height-el.offsetHeight-10)+'px';}
  function mapNoteArm(on){MAP.pinArmed=on===undefined?!MAP.pinArmed:!!on;const b=document.getElementById('wm-pin');if(b){b.style.background=MAP.pinArmed?'#3a2a16':'#0c1008';b.style.color=MAP.pinArmed?'#f0e2c0':'#c8b880';}if(MAP.cv)MAP.cv.style.cursor=MAP.pinArmed?'crosshair':'grab';
    if(MAP.pinArmed){const body=document.getElementById('wm-panel-body');if(body&&!MAP.noteAt)body.innerHTML='<div class="wm-placeholder">Click the map where the note should go.</div>';}}
  function mapNoteClick(sx,sy){
    const ni=mapPickNote(sx,sy);if(ni!=null&&!MAP.pinArmed){MAP.sel='note:'+ni;MAP.noteAt=null;mapNotePanel(ni);MAP.dirty=true;return true;}
    if(!MAP.pinArmed)return false;const [x,z]=screenToMap(sx,sy);if(x<0||z<0||x>SIZE*GRID||z>SIZE*GRID)return true;
    MAP.noteAt={x,z};MAP.sel=null;mapNoteArm(false);MAP.dirty=true;
    const body=document.getElementById('wm-panel-body');if(!body)return true;
    body.innerHTML='<div style="font:600 15px Georgia,serif;color:#e8d8a0;margin-bottom:6px">A note on the map</div><textarea id="wm-note" maxlength="500" rows="4" placeholder="What should you remember here? (Enter pins it)" style="width:100%;box-sizing:border-box;resize:vertical;padding:6px 8px;font:13px Georgia,serif;color:#e8dcc0;background:rgba(0,0,0,.35);border:1px solid rgba(200,168,74,.3);border-radius:3px"></textarea><div style="display:flex;gap:6px;margin-top:6px"><button type="button" id="wm-note-pin" style="flex:1;padding:6px;background:#3a2a16;color:#f0e2c0;border:1px solid #8a6a3a;border-radius:4px;cursor:pointer;font:13px Georgia,serif">Pin it</button><button type="button" id="wm-note-cancel" style="flex:1;padding:6px;background:#2a2020;color:#c8b8a0;border:1px solid #5a4a3a;border-radius:4px;cursor:pointer;font:13px Georgia,serif">Cancel</button></div>';
    const ta=document.getElementById('wm-note');const done=pin=>{const at=MAP.noteAt;MAP.noteAt=null;if(pin&&at){const i=pinMapNote(at.x,at.z,ta.value);if(i>=0){MAP.sel='note:'+i;mapNotePanel(i);MAP.dirty=true;return;}}mapPanel(null);MAP.dirty=true;};
    ['keydown','keyup','keypress'].forEach(t=>ta.addEventListener(t,e=>{e.stopPropagation();if(t==='keydown'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();done(true);}else if(t==='keydown'&&e.key==='Escape'){e.preventDefault();done(false);}}));
    document.getElementById('wm-note-pin').onclick=()=>done(true);document.getElementById('wm-note-cancel').onclick=()=>done(false);ta.focus({preventScroll:true});return true;}
  function mapNotePanel(i){const n=(worldState.mapNotes||[])[i];const body=document.getElementById('wm-panel-body');if(!body)return;if(!n){mapPanel(null);return;}
    body.innerHTML=`<div style="font:600 15px Georgia,serif;color:#e8d8a0">Your note</div><div style="color:#b8a880;font-size:12px;margin:4px 0 8px">${_mnEsc(typeof gameDateLine==='function'?gameDateLine(n.t,n.tod,'day'):'')} · ${Math.round(Math.hypot(n.x-px,n.z-pz))}u away</div><div style="font:italic 13px Georgia,serif;color:#f0e6cc;line-height:1.5;overflow-wrap:anywhere;margin-bottom:10px">${_mnEsc(n.text)}</div><button type="button" id="wm-note-del" style="padding:6px 12px;background:#2a2020;color:#c8b8a0;border:1px solid #5a4a3a;border-radius:4px;cursor:pointer;font:13px Georgia,serif">Take it down</button>`;
    document.getElementById('wm-note-del').onclick=()=>{unpinMapNote(i);mapPanel(null);};}
  function mapPanelCell(c){const body=document.getElementById('wm-panel-body');if(!body)return;const towns=c.sites.filter(t=>t.pad>0&&t.kind!=='portal');const known=towns.filter(t=>discovered(t.id)).length;
    body.innerHTML=`<div style="font:600 16px Georgia,serif;color:#e8d8a0">${c.name||'Open sea'}</div><div style="color:#b8a880;font-size:12px;margin:4px 0 10px">${c.type==='sea'?`Open water · ${nationOf(c.i,c.j).name}`:`${nationSubtitle(c)} · `+`${towns.length} settlements${towns.some(t=>t.kind==='city')?', a city':''}${towns.some(t=>t.kind==='port')?', ports':''} · ${c.doors.length} doors · ${known} known`}</div><div style="color:#8a7a60;font-size:11px;margin-bottom:12px">Scroll to zoom in.</div>`+mapMarksHtml();mapWireMarks(body);}
  function syncMapButtons(){const tg=document.getElementById('w80-maptoggle');if(!tg)return;tg.querySelectorAll('button').forEach(x=>{x.style.background=x.dataset.m===MAP.mode?'#3a2a16':'#2a2020';x.style.color=x.dataset.m===MAP.mode?'#f0e2c0':'#c8b8a0';});}
  // ── search and filters ──
  MAP.filt={towns:true,gates:true,pois:true,quests:true};
  function mapKindClass(e){if(!e||!e.kind)return 'pois';if(e.kind in BASE_P)return 'towns';if(/door|gate/.test(e.kind))return 'gates';if(e.kind==='quest')return 'quests';return 'pois';}
  function mapAllowed(e){return MAP.filt[mapKindClass(e)]!==false;}
  function mapSearch(q){const box=document.getElementById('wm-results');if(!box)return;q=(q||'').trim().toLowerCase();if(!q){box.style.display='none';return;}
    const out=[];for(const c of CELLS.values()){c.sites.forEach(t=>{if(t.name&&t.name.toLowerCase().includes(q)&&discovered(t.id))out.push({name:t.name,sub:t.kind,x:t.x,z:t.z,id:t.id,kind:t.kind});});try{loneFarms(c).forEach(F=>{const t=loneFarmSite(F,c);if(t.name.toLowerCase().includes(q)&&discovered(t.id))out.push({name:t.name,sub:'farm',x:t.x,z:t.z,id:t.id,kind:'farm'});});}catch(e){}(c.doors||[]).forEach(d=>{const n=d.canonicalName||'';if(n.toLowerCase().includes(q)){const p=dungeonWorldPos[d.seed]||d;if(discovered('door_'+d.seed))out.push({name:n,sub:'gate',x:p.x,z:p.z,id:'door_'+d.seed,kind:'door'});}});}
    out.sort((a,b)=>a.name.localeCompare(b.name));box.innerHTML=out.slice(0,12).map((o,i)=>`<div class="wm-res" data-i="${i}" style="padding:5px 10px;cursor:pointer;border-bottom:1px solid rgba(60,80,40,.4);font:12px Georgia,serif;color:#e8dcc0">${o.name} <span style="color:#8a9a70">· ${o.sub}</span></div>`).join('')||'<div style="padding:6px 10px;color:#8a9a70;font:12px Georgia,serif">Nothing you know of by that name.</div>';box.style.display='block';
    box.querySelectorAll('.wm-res').forEach(el=>el.onclick=()=>{const o=out[+el.dataset.i];const s=baseScale()*MAP.zoom;MAP.ox=mapCssW()/2-o.x*s;MAP.oy=mapCssH()/2-o.z*s;mapClamp();MAP.sel=o.id;MAP.dirty=true;mapDraw();mapPanel({id:o.id,name:o.name,kind:o.kind,x:o.x,z:o.z,sub:o.sub});box.style.display='none';});}
  function wireMapSearch(){const inp=document.getElementById('wm-search');if(!inp||inp._wired)return;inp._wired=true;const pb=document.getElementById('wm-pin');if(pb)pb.onclick=()=>mapNoteArm();inp.addEventListener('input',()=>mapSearch(inp.value));['keydown','keyup','keypress'].forEach(ev=>inp.addEventListener(ev,e=>e.stopPropagation()));document.querySelectorAll('.wm-filt').forEach(cb=>cb.addEventListener('change',()=>{MAP.filt[cb.value]=cb.checked;MAP.dirty=true;mapDraw();}));}
  function mapPanel(e){
    const body=document.getElementById('wm-panel-body');if(!body)return;
    let tg=document.getElementById('w80-maptoggle');if(!tg){tg=document.createElement('div');tg.id='w80-maptoggle';tg.style.cssText='margin:0 0 10px;display:flex;gap:6px';tg.innerHTML='<button type="button" data-m="map" style="flex:1;padding:6px;background:#3a2a16;color:#f0e2c0;border:1px solid #8a6a3a;border-radius:4px;cursor:pointer;font:13px Georgia,serif">Map</button><button type="button" data-m="local" style="flex:1;padding:6px;background:#2a2020;color:#c8b8a0;border:1px solid #5a4a3a;border-radius:4px;cursor:pointer;font:13px Georgia,serif">Local</button>';const hdr=document.getElementById('wm-panel-header');if(hdr)hdr.insertAdjacentElement('afterend',tg);tg.querySelectorAll('button').forEach(b=>b.onclick=()=>{MAP.mode=b.dataset.m;syncMapButtons();MAP.dirty=true;});}
    if(!e){const mk=mapMarksHtml();body.innerHTML=mk||'<div class="wm-placeholder">Scroll to zoom, drag to pan.<br><br>Hover a place to learn more; click a discovered place to travel there.<br><br>Places appear as you find them.</div>';if(mk)mapWireMarks(body);return;}
    const k=discovered(e.id);
    const tsite=(e.kind in BASE_P)?siteAnywhere(e.id):null;
    body.innerHTML=`<div style="font:600 16px Georgia,serif;color:#e8d8a0">${e.name}</div><div style="color:#b8a880;font-size:12px;margin:4px 0 10px">${e.sub}${tsite?' · '+stateLine(tsite):''}</div>`+(k&&e.noTravel?`<div style="color:#8a7a60;font-size:12px">Found on foot; no road's end to travel to. ${Math.round(Math.hypot(e.x-px,e.z-pz))}u away</div>`:k?`<button type="button" id="w80-travel" style="padding:8px 12px;background:#3a2a16;color:#f0e2c0;border:1px solid #8a6a3a;border-radius:4px;cursor:pointer;font:14px Georgia,serif">Travel to ${e.name}</button><div style="color:#8a7a60;font-size:11px;margin-top:6px">${Math.round(Math.hypot(e.x-px,e.z-pz))}u away</div>`:(e.pencil?'<div style="color:#8a7a60;font-size:12px">Sighted through the glass. Walk there once to travel.</div>':'<div style="color:#8a7a60;font-size:12px">Not yet discovered.</div>'));
    const b=document.getElementById('w80-travel');if(b)b.onclick=()=>fastTravel(e.id);
  }
  function openMap(){
    const pane=document.getElementById('wm-map-pane');if(!pane)return;
    const wrap=document.getElementById('wm-svg-wrap');if(wrap)wrap.style.display='none';
    const zc=document.getElementById('wm-zoom-controls');if(zc)zc.style.display='none';
    let root=document.getElementById('w80-map');
    if(!root){
      root=document.createElement('canvas');root.id='w80-map';root.style.cssText='position:absolute;inset:0;width:100%;height:100%;cursor:grab;display:block;';pane.appendChild(root);
      root.addEventListener('mousedown',ev=>{MAP.drag={x:ev.clientX,y:ev.clientY,ox:MAP.ox,oy:MAP.oy,moved:false};});
      window.addEventListener('mousemove',ev=>{
        if(MAP.drag){MAP.ox=MAP.drag.ox+(ev.clientX-MAP.drag.x);MAP.oy=MAP.drag.oy+(ev.clientY-MAP.drag.y);if(Math.hypot(ev.clientX-MAP.drag.x,ev.clientY-MAP.drag.y)>3)MAP.drag.moved=true;mapClamp();MAP.dirty=true;return;}
        if(!MAP.cv||MAP.mode!=='map')return;const r=root.getBoundingClientRect();const mk=mapPickMark(ev.clientX-r.left,ev.clientY-r.top);if(mk){showTownCard(null,0,0);if(MAP.hover!==mk.m.id){MAP.hover=mk.m.id;MAP.hoverCell=null;MAP.dirty=true;if(!MAP.sel)mapMarkPanel(mk.m);}return;}const nh=mapPickNote(ev.clientX-r.left,ev.clientY-r.top);if(nh!=null){if(MAP.hover!=='note:'+nh){MAP.hover='note:'+nh;MAP.dirty=true;}showNoteCard(nh,ev.clientX-r.left,ev.clientY-r.top);return;}const e=mapPick(ev.clientX-r.left,ev.clientY-r.top);const id=e?e.id:null;
        if(id!==MAP.hover){MAP.hover=id;MAP.dirty=true;if(!MAP.sel)mapPanel(e);}
        showTownCard(e,ev.clientX-r.left,ev.clientY-r.top);
        if(!e&&!MAP.sel){const [wx,wz]=screenToMap(ev.clientX-r.left,ev.clientY-r.top);const [i,j]=cellOf(wx,wz);const hc=(i>=0&&j>=0&&i<GRID&&j<GRID)?[i,j]:null;if(JSON.stringify(hc)!==JSON.stringify(MAP.hoverCell)){MAP.hoverCell=hc;if(hc)mapPanelCell(getCell(i,j));else mapPanel(null);}}
      });
      root.addEventListener('mouseleave',()=>showTownCard(null,0,0));
      window.addEventListener('mouseup',ev=>{if(!MAP.drag)return;const moved=MAP.drag.moved;MAP.drag=null;if(moved||MAP.mode!=='map')return;const r=root.getBoundingClientRect();const mk=!MAP.pinArmed&&mapPickMark(ev.clientX-r.left,ev.clientY-r.top);if(mk){const m=mk.m;if(mk.edge){const s=baseScale()*MAP.zoom;MAP.ox=mapCssW()/2-m.x*s;MAP.oy=mapCssH()/2-m.z*s;mapClamp();}MAP.sel=m.id;mapMarkPanel(m);MAP.dirty=true;return;}if(mapNoteClick(ev.clientX-r.left,ev.clientY-r.top))return;const e=mapPick(ev.clientX-r.left,ev.clientY-r.top);MAP.sel=e?e.id:null;mapPanel(e);MAP.dirty=true;});
      (function(){const kb=document.getElementById('wm-key'),bx=document.getElementById('wm-keybox');if(kb&&bx){kb.onclick=()=>{bx.style.display=bx.style.display==='none'?'block':'none';};
        if(!document.getElementById('wm-key-bld')){const seen=new Set(),rows=[];for(const k of ['home','castle','guild_f','guild_m','church','inn','weapon','potion','misc','shipwright','barber','barracks','other']){const B=BLD[k];if(seen.has(B.label))continue;seen.add(B.label);rows.push(`<span style="white-space:nowrap;margin-right:8px"><span style="display:inline-block;width:10px;height:10px;background:${B.col};border:1px solid ${B.line};vertical-align:-1px;margin-right:3px"></span>${B.label}</span>`);}
          const d=document.createElement('div');d.id='wm-key-bld';d.style.cssText='margin-top:6px';d.innerHTML=`<div style="color:#e8d8a0;margin-bottom:2px">In town <span style="color:#8a9a70;font-size:11px">(Local view \u00b7 minimap)</span></div><div>${rows.join(' ')}</div><div style="margin-top:2px"><span style="color:${BLD.castle.col}">\u25cf</span> the lord &nbsp; <span style="color:#f6d860">\u25ce</span> where you were directed &nbsp; <span style="color:#f6e27a">\u25a1</span> your house</div>`;
          const tip=bx.lastElementChild;bx.insertBefore(d,tip);}
        if(!document.getElementById('wm-key-bio')){const seen=new Set(),rows=[];
          for(const k of ['plains','forest','autumn','moor','fen','swamp','dunes','tundra','wasteland','coast']){const B=MAPBIO[k];if(!B||seen.has(B.label))continue;seen.add(B.label);
            rows.push(`<span style="white-space:nowrap;margin-right:8px"><span style="display:inline-block;width:10px;height:10px;background:#${B.col.toString(16).padStart(6,'0')};border:1px solid rgba(0,0,0,.4);vertical-align:-1px;margin-right:3px"></span>${B.label}</span>`);}
          const d2=document.createElement('div');d2.id='wm-key-bio';d2.style.cssText='margin-top:6px';
          d2.innerHTML=`<div style="color:#e8d8a0;margin-bottom:2px">The land</div><div>${rows.join(' ')}</div><div style="margin-top:2px;color:#8a9a70;font-size:11px">Colour is the country; shading is the height. Peaks go to rock and snow whatever grows there.</div>`;
          const tip2=bx.lastElementChild;bx.insertBefore(d2,tip2);}}})(); // v80 S131 — the key; S138 — the town colours; S144 — the land
      window.addEventListener('resize',()=>{if(MAP.cv&&MAP.cv.style.display!=='none'){mapFit();mapClamp();MAP.dirty=true;}});
      if(!document.getElementById('mk-style')){const st=document.createElement('style');st.id='mk-style';st.textContent=`.mk-sec{font:600 11px Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#c8b880;margin:0 0 8px}
.mk-row{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-bottom:1px solid rgba(120,100,60,.25);cursor:pointer;font:12px/1.35 Georgia,serif;color:#e8dcc0}
.mk-row:hover{background:rgba(200,168,74,.08)} .mk-row i{color:#b8a880} .mk-row small{color:#8a7a60}
.mk-n{flex:0 0 20px;width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:700 11px Georgia,serif;color:#fbefd6;background:${MK_COL.go};margin-right:6px;vertical-align:2px}
.mk-n.mk-back{background:${MK_COL.back}} .mk-n.mk-way{background:${MK_COL.way}}
.mk-head{font:600 16px Georgia,serif;color:#e8d8a0} .mk-line{color:#b8a880;font-size:12px;margin-top:4px}`;document.head.appendChild(st);}
      root.addEventListener('wheel',ev=>{ev.preventDefault();if(MAP.mode!=='map')return;const r=root.getBoundingClientRect();const mx=ev.clientX-r.left,my=ev.clientY-r.top;const [wx,wz]=screenToMap(mx,my);MAP.zoom=Math.max(1,Math.min(64,MAP.zoom*(ev.deltaY<0?1.18:1/1.18)));const s=baseScale()*MAP.zoom;MAP.ox=mx-wx*s;MAP.oy=my-wz*s;mapClamp();MAP.dirty=true;},{passive:false});
    }
    root.style.display='block';
    MAP.cv=root;MAP.ctx=root.getContext('2d');mapFit();MAP.mode='map';
    // open at province scale, centred on the player
    MAP.zoom=Math.max(1,Math.min(64,(Math.min(MAP.cssW,MAP.cssH)*.55)/(SIZE*baseScale())));wireMapSearch();
    const s=baseScale()*MAP.zoom;MAP.ox=MAP.cssW/2-px*s;MAP.oy=MAP.cssH/2-pz*s;mapClamp();
    MAP.sel=null;MAP.noteAt=null;mapNoteArm(false);mapPanel(null);syncMapButtons();MAP.dirty=true;mapDraw();
    if(!MAP._raf){const loop=()=>{if(MAP.cv&&MAP.cv.style.display!=='none'){mapJobs();if(MAP.dirty)mapDraw();MAP._raf=requestAnimationFrame(loop);}else MAP._raf=null;};MAP._raf=requestAnimationFrame(loop);}
  }
  function closeMap(){
    const root=document.getElementById('w80-map');if(root)root.style.display='none';
    const wrap=document.getElementById('wm-svg-wrap');if(wrap)wrap.style.display='';
    const zc=document.getElementById('wm-zoom-controls');if(zc)zc.style.display='';
  }

  // ═══ INTERIORS (Session 6) ═══════════════════════════════════════════
  // Rooms for generated buildings. Sized from the building's footprint,
  // walls and floors by region, furnished by trade, a gallery floor when
  // the exterior is two-storey. Follows the engine's interior contract:
  // sets interiorScene, fog, intNPCMesh/intNPCPos (+amble), intBedPos.
  // Door is the south wall centre (walk south to exit), player spawns at
  // (W/2, D-2.2) — same as the engine.
  const INT_TEX={};
  function intTex(kind,reg){
    const key=kind+'|'+reg;if(INT_TEX[key])return INT_TEX[key];
    const t=mkTex((ctx,w,h)=>{
      const P=(a,b)=>a+Math.random()*(b-a)|0;
      if(kind==='plaster'){ // lime / cream plaster, faint trowel marks
        const base=reg==='irish'?[232,226,212]:reg==='french'?[222,210,178]:[208,200,186];
        ctx.fillStyle=`rgb(${base})`;ctx.fillRect(0,0,w,h);
        for(let i=0;i<900;i++){const l=P(-12,12);ctx.fillStyle=`rgba(${base[0]+l},${base[1]+l},${base[2]+l},.5)`;ctx.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*6,1+Math.random()*2);}
      } else if(kind==='rubble'){ // grey rubble stone
        ctx.fillStyle='#4a4640';ctx.fillRect(0,0,w,h);
        for(let i=0;i<260;i++){const l=P(96,128);ctx.fillStyle=`rgb(${l},${l-4},${l-10})`;const rw=10+Math.random()*22,rh=7+Math.random()*12;ctx.fillRect(Math.random()*w,Math.random()*h,rw,rh);ctx.strokeStyle='rgba(30,26,22,.6)';ctx.lineWidth=1;ctx.strokeRect(Math.random()*w,Math.random()*h,rw,rh);}
      } else if(kind==='ashlar'){ // dressed stone courses
        ctx.fillStyle='#6a665e';ctx.fillRect(0,0,w,h);
        const ch=20;for(let y=0;y<h;y+=ch){const off=((y/ch)|0)%2?22:0;for(let x=-22;x<w;x+=44){const l=P(150,178);ctx.fillStyle=`rgb(${l},${l-3},${l-10})`;ctx.fillRect(x+off+1,y+1,42,ch-2);}}
      } else if(kind==='plank'){
        ctx.fillStyle='#5a3a1c';ctx.fillRect(0,0,w,h);
        for(let y=0;y<h;y+=16){const l=P(86,120);ctx.fillStyle=`rgb(${l},${(l*.62)|0},${(l*.32)|0})`;ctx.fillRect(0,y+1,w,14);for(let k=0;k<12;k++){ctx.fillStyle=`rgba(40,22,8,.35)`;ctx.fillRect(Math.random()*w,y+2+Math.random()*12,20+Math.random()*40,1);}}
      } else if(kind==='flag'){ // flagstones
        ctx.fillStyle='#3e3a34';ctx.fillRect(0,0,w,h);
        for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){const l=P(108,136);ctx.fillStyle=`rgb(${l},${l-4},${l-10})`;ctx.fillRect(x+2+(y/32%2?8:0),y+2,28,28);}
      }
    },256,256);
    INT_TEX[key]=t;return t;
  }
  function tiled(kind,reg,rx,ry){const t=intTex(kind,reg).clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshLambertMaterial({map:t});}
  // S286 — the room's baked furniture (S289: every bake in it, the counter too): freed when the next room is built, the
  // flames flickered by tickInterior
  let FURN_LIVE=[];
  function furnSwap(room){FURN_LIVE.push(room);}
  // S676 — the house a Mages' hearth task sends you to keeps its hearth cold (ash, no flames, no light) until the task is done;
  // the interior's tick lights it (tickInterior, 84-world-interiors.js) the moment the guild marks the task done
  function coldHearthHouse(house){if(!house||house.type!=='home')return false;const G=worldState.guild,t=G&&G.guild_m&&G.guild_m.active;
    if(!t||t.kind!=='hearth'||t.done)return false;if(t.house&&t.house!==house.id)return false;const S=SETTLE.get(t.siteId);return !!(S&&S.houses.includes(house));}
  function furnFree(){for(const r of FURN_LIVE)r.traverse(o=>{if(o.isMesh)o.geometry.dispose();});FURN_LIVE=[];}
  // S356 — the kit shell's ceiling and four shaded walls, for the generated rooms (S342) and the legacy builder's (S356)
  function shellWalls(sc_,W,D,H,wallKind,reg){
  const ce=new THREE.Mesh(new THREE.PlaneGeometry(W,D),tiled('plank',reg,W/2.2,D/2.2));ce.material.color.setHex(0x8a7a68);ce.rotation.x=Math.PI/2;ce.position.set(W/2,H,D/2);sc_.add(ce);
  [[W/2,0,0,W],[W/2,D,Math.PI,W],[0,D/2,Math.PI/2,D],[W,D/2,-Math.PI/2,D]].forEach(([x,z,ry,len])=>{
    const geo=new THREE.PlaneGeometry(len,H,Math.max(4,Math.round(len/.5)),Math.min(60,Math.max(10,Math.round(H/.2))));
    /* S355 — a wall over 12 high (the tower's 31) takes 60 rows packed towards the foot and the head, where the shading changes */
    if(H>12){const P_=geo.attributes.position,U_=geo.attributes.uv;for(let i=0;i<P_.count;i++){const t=P_.getY(i)/H+.5,t2=.5-.5*Math.cos(Math.PI*t);P_.setY(i,(t2-.5)*H);U_.setY(i,t2);}}
    {const P_=geo.attributes.position,col=new Float32Array(P_.count*3);for(let i=0;i<P_.count;i++){const u=P_.getX(i)+len/2,y=P_.getY(i)+H/2,e=Math.min(u,len-u);
      col[i*3]=col[i*3+1]=col[i*3+2]=Math.max(.45,1-.38*Math.exp(-y/.3)-.3*Math.exp(-(H-y)/.35)-.32*Math.exp(-e/.4));}geo.setAttribute('color',new THREE.BufferAttribute(col,3));}
    const wm=new THREE.Mesh(geo,tiled(wallKind,reg,len/2.6,H/2.6));wm.material.vertexColors=true;wm.userData.shaded=true;wm.position.set(x,H/2,z);wm.rotation.y=ry;sc_.add(wm);
  });
  }
  // the frame, built last so a post gives way to whatever stands against the wall (o.block: a legacy room's furniture test)
function shellFrame(sc_,o){const {W,D,H,type,st,wallKind,FN,FSEED,beams,wins,TALLZ,SOL,FOOTHOLDS}=o;const K=furnKit(),P=K.Parts(),Wd=K.WOOD[FN]||K.WOOD.gatelands,T=Wd.dark,S=0x6e675e,stone=wallKind!=='plaster',close=st==='french';
    let sd=FSEED*7+3;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};const jit=(c,a)=>new THREE.Color(c).offsetHSL(0,0,(r()-.5)*(a||.06));
    const rb=(w,h,d,q)=>SK.rbox(w,h,d,q==null?Math.min(.02,w/3,h/3,d/3):q,1);
    const bh=.22,bw=.2,jh=.09,yB=H-jh-bh/2;
    for(const z of beams)P(rb(W,bh,bw,.03),jit(T,.05),W/2,yB,z);
    for(let x=.3;x<W-.1;x+=.5)P(rb(.09,jh,D,.015),jit(T,.07),x,H-jh/2,D/2);
    // plates and plinth along each wall, the south one broken for the entrance
    [[W/2,0,W,0],[0,D/2,D,1],[W,D/2,D,1],[W/2,D,W,0]].forEach(([cx,cz,L,side])=>{const inset=side?(cx<1?.05:-.05):(cz<1?.05:-.05);
      const gap=type==='church'||type==='castle'?1.1:.9,segs=cz===D?[[0,W/2-gap],[W/2+gap,W]]:[[0,L]];
      for(const [a,b] of segs){const mid=(a+b)/2;
        if(stone){for(let s2=a;s2<b-.05;s2+=.55){const l=Math.min(.55,b-s2)-.02,c=s2+l/2;side?P(rb(.16,.26,l,.03),jit(S,.08),cx+inset*1.6,.13,c):P(rb(l,.26,.16,.03),jit(S,.08),c,.13,cz+inset*1.6);}}
        else side?P(rb(.1,.16,b-a,.015),jit(T),cx+inset,.08,mid):P(rb(b-a,.16,.1,.015),jit(T),mid,.08,cz+inset);}
      side?P(rb(.14,.16,L,.02),jit(T),cx+inset*1.2,H-jh-.08,cz):P(rb(L,.16,.14,.02),jit(T),cx,H-jh-.08,cz+inset*1.2);});
    const nearWin=(z,d)=>wins.some(wz=>Math.abs(wz-z)<d)||TALLZ.some(wz=>Math.abs(wz-z)<d);
    const hits=(x0,x1,z0,z1)=>SOL.some(q=>q.x0<x1&&q.x1>x0&&q.z0<z1&&q.z1>z0)||FOOTHOLDS.some(q=>q.x0!=null&&(q.x1-q.x0)*(q.z1-q.z0)<12&&q.x0<x1&&q.x1>x0&&q.z0<z1&&q.z1>z0)||!!(o.block&&o.block(x0,x1,z0,z1));
    const posts=[];const post=(x,z)=>{if(hits(x-.1,x+.1,z-.1,z+.1))return false;posts.push([x,z]);P(rb(.18,H-jh-.16,.18,.03),jit(T,.05),x,(H-jh-.16)/2,z);return true;};
    if(!stone){for(const [x,z] of [[.09,.09],[W-.09,.09],[.09,D-.09],[W-.09,D-.09]])post(x,z);
      for(const z of beams)for(const sx of [0,1]){const x=sx?W-.09:.09,dir=sx?-1:1;
        if(!nearWin(z,1.2)&&post(x,z)){const L=.75;for(const dz of [-1,1])P(rb(.1,L,.1,.02),jit(T),x+dir*.02,yB-bh/2-L*.35,z+dz*L*.35,dz*.78,0,0);P(rb(.1,.5,.1,.02),jit(T),x+dir*.24,yB-bh/2-.18,z,0,0,-dir*.8);}
        else P(rb(.22,.3,.24,.03),jit(T),x+dir*.03,yB-bh/2-.15,z);}
      const step=close?1.6:2.4;for(let x=step;x<W-.8;x+=step){if(Math.abs(x-W/2)>1.1)post(x,D-.09);post(x,.09);}
      if(close)for(let z=1.6;z<D-.8;z+=1.6)if(!nearWin(z,1.2)&&!beams.some(b=>Math.abs(b-z)<.5)){post(.09,z);post(W-.09,z);}}
    else for(const z of beams)if(!nearWin(z,.8))for(const sx of [0,1]){const x=sx?W:0,dir=sx?-1:1;
      for(let k=0;k<3;k++)P(rb(.16+k*.12,.12,.3,.025),jit(S,.06),x+dir*(.08+k*.06),yB-bh/2-.3+k*.12,z);}
    for(const [x,z] of posts)SOL.push({x0:x-.09,x1:x+.09,z0:z-.09,z1:z+.09,y0:-.5,y1:H,post:true});
    const G=K.bake(P);G.userData.shell={posts:posts.length,stone,at:posts};sc_.add(G);
    // the entrance: plank door with ledges, a brace, strap hinges with nail heads and a ring (local: the wall at z=0, the room +z)
    const big=type==='church'||type==='castle',Q=K.Parts(),w=big?1.5:1.0,h=big?2.3:1.5,I=0x2a2624,SS_=0x9a9284,nbd=big?7:5;
    for(let k=0;k<nbd;k++)Q(rb(w/nbd-.008,h,.05,.01),jit(Wd.wood,.08),-w/2+w/nbd*(k+.5),h/2,.03);
    for(const y of [.25,h-.25])Q(rb(w-.1,.09,.035,.01),jit(Wd.dark),0,y,.07);
    Q(rb(.08,Math.hypot(w-.16,h-.6),.03,.01),jit(Wd.dark),0,h/2,.07,0,0,Math.atan2(w-.16,h-.6));
    for(const y of [.25,h-.25]){Q(rb(w*.7,.045,.012,.005),I,-w*.15,y,.095);for(let k=0;k<4;k++)Q(SK.ball(.012,5,4),I,-w/2+.06+k*w*.19,y,.1);}
    Q(SK.torus(.05,.008,4,12),I,w*.32,h*.52,.1);Q(SK.ball(.02,6,5),I,w*.32,h*.52+.05,.09);
    if(stone){for(const sx of [-1,1])for(let k=0,y=0;k<4;k++){const bh2=h/4,bw2=k%2?.16:.24;Q(rb(bw2,bh2-.012,.2),jit(SS_,.07),sx*(w/2+bw2/2),y+bh2/2,.08);y+=bh2;}Q(rb(w+.6,.22,.22),jit(SS_,.05),0,h+.11,.09);}
    else{for(const sx of [-1,1])Q(rb(.12,h+.1,.14),jit(Wd.dark),sx*(w/2+.06),(h+.1)/2,.06);Q(rb(w+.5,.16,.16),jit(Wd.dark),0,h+.13,.07);}
    const Dr=K.bake(Q);Dr.position.set(W/2,0,D);Dr.rotation.y=Math.PI;Dr.userData.entrance=true;Dr.userData.leaf=[w,h];if(type==='tower')Dr.scale.setScalar(SCALE.ROOM_K); /* S896 — the tower is not scaled (scaleRoom by 1), but its door is, to the 2.17 leaf of every other room */sc_.add(Dr);return {G,Dr,posts};}
  // S896 (F2a) — a room built in the old unit (a man 1.233 tall), made true size: every object in it moves out from the room's
  // corner by k and grows by k, except the people, who are built at their true height already and only move; the lights reach k
  // further; and every record the game keeps of the room (its solids, footholds, beds, doors, the people's boxes, the bed and the
  // stash, the chair, the hatch, the strongbox, the tower's chest, the room's size) is scaled with it, each record once.
  function scaleRoom(sc_,house,k){
    for(const o of sc_.children){o.position.multiplyScalar(k);if(o.isLight){if(o.distance)o.distance*=k;continue;}if(o.userData&&o.userData.rig)continue;o.scale.multiplyScalar(k);}
    if(sc_.fog){sc_.fog.near*=k;sc_.fog.far*=k;}
    const done=new Set(),S=(r,keys)=>{if(!r||done.has(r))return;done.add(r);for(const q of keys)if(typeof r[q]==='number')r[q]*=k;};
    const BOX=['x0','x1','z0','z1','y0','y1'];
    (INT_SOL||[]).forEach(r=>S(r,BOX));
    (FOOTHOLDS||[]).forEach(r=>S(r,[...BOX,'y','cx','cz','r0','r1']));
    (INT_BEDS||[]).forEach(r=>S(r,['x','z','y','cz']));
    (INT_DOORS||[]).forEach(r=>{S(r,['x','z','y','w','h']);S(r.sol,BOX);S(r.box,BOX);});
    (INT_NPCS||[]).forEach(r=>S(r.box,BOX));
    for(const r of [intBedPos,intStashPos,INT_CHAIR,INT_LOOT,INT_BOX,INT_SHELF,house._hatch,house._bench,house._greatForge,...(house._casks||[])])S(r,['x','z','y']);
    if(HATCH.active||HATCH.x!=null)S(HATCH,['x','z','y']);
    house.intW*=k;house.intD*=k;
  }
  // S1161 (card F9, Michael's 2 A on #320) — on the new look, a Gatelands village inn on three bays (the kit's farmhouse outside, S1086)
  // is the kit's taproom inside (PKIT.gl.inn, rooms.js's Session 893): the farmhouse's own walls, the hearth in the west gable, the bar
  // across the back, the stair up the east gable to the passage and three rooms to let. It is drawn in metres, so nothing is scaled
  // (scaleRoom's k is 1, as the tower's); the kit's frame (centre on the ground, front +z, floor at F0) moves to the room's (0 to W,
  // the door at W/2 on z = D, the floor at 0). A coaching inn keeps the old room (its board and its travellers are laid out there).
  // S1276 — a village inn on two bays (7.4 m, its door in the west bay) is the same taproom in the narrower house: one table, two rooms.
  // S2634 — the keeper's own people indoors (S2625's note: the vigil priest was rolled with none, so a Gatelander wherever the church
  // stood). Every keeper built inside a house had no `people`, so whoever had not been built in the street first (the shops' keepers in
  // their hours, the priest) took a Gatelander's body under their island's dress. The def made in the street holds it (`makeDef`).
  function keeperPeople(house){if(!house)return undefined;if(house.people)return house.people;const d=house.dlg;return d&&d.people&&d.name===house.keeper?d.people:undefined;}
  function kitTaproom(house){return !!(house&&house.type==='inn'&&house.kit&&house.kit.inn&&(house.kit.bays===3||house.kit.bays===2)&&!house.coachInn&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.inn);}
  // S1405 — the kit rooms' light by the hour (the critic, 25 Oct: the cottage and the taproom were orange floor to thatch at noon and at
  // night alike, an amber ambient of .45 under a fire of 1.5 in a 4.2 m room). The room's air is a low neutral ambient and the day's
  // sky through its windows and door (a cool hemisphere, as the church hall's); the lamps burn low by day and full at
  // night; the fire is three quarters of what it was, the same at every hour. Returns the factors each room's light helper multiplies by.
  function kitRoomAir(sc_,amb){const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    sc_.add(new THREE.AmbientLight(0xffe2c4,(amb||.45)*.45));sc_.add(new THREE.HemisphereLight(0xdfe6f0,0xa89a84,.06+.4*dayK));
    return {day:dayK,lamp:.3+.7*(1-dayK),fire:.75};}
  // S1490 (#765, Michael's C: the room lit from its own openings, fires and lamps; docs/prototypes/levelup/light.js's lightRoom) — the sky
  // through each opening: a soft spot just inside it, aimed in and down, by the opening's area and the hour (none after dark). ops are
  // in the room's frame: {x,y,z} the opening's middle, {nx,nz} the way into the room, w and h; K the room's own share (1 if not given)
  const KD_SKY=2; /* the spot's strength a square metre of opening at noon: Dáire's hall (S1490) reads 37 at noon with it, 17 without */
  function kitDaylight(sc_,ops,K){const hr=typeof gameHour==='function'?gameHour():12,k=(hr>=7&&hr<18?1:hr>=5&&hr<20?.4:0)*(K||1);if(!k)return [];
    return ops.map(q=>{const s=new THREE.SpotLight(0xd4dcea,Math.min(6,KD_SKY*k*q.w*q.h),9,1.15,1,1);s.position.set(q.x+q.nx*.3,q.y,q.z+q.nz*.3);
      s.target.position.set(q.x+q.nx*3.3,Math.max(0,q.y-1.6),q.z+q.nz*3.3);s.userData.daylight=true;sc_.add(s,s.target);return s;});}
  function buildKitTaproom(house){
    const T=PKIT.gl.inn({paint:house.kit.paint||'green',bays:house.kit.bays},PKIT.stream(house.id+':taproom')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],F1=T.floors[1]-F0,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil[1]-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._taproom=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the boxes the prototype keeps for its checks (every piece of furniture, the stair's treads, the partitions, the
    // rail round the well); a box's top is a foothold, except a wall's, the rail's and the door leaf's
    // (the rail down the well's west side stops 0.25 short of the landing as a solid: the landing is 0.75 deep, and a body of 0.3 would
    // otherwise round its end in a band of 0.2)
    for(const q of T.boxes){if(q.tag==='hearthstone')continue;const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};if(q.tag==='wellrail'&&q.x1-q.x0<.2)b.z0+=.25;SOL.push(b);
      if(!['partition','wellrail','leaf'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the upper floor over the whole house, open over the stair's well
    FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y:F1,hole:{x0:rx(T.well.x0),x1:rx(T.well.x1),z0:rz(T.well.z0),z1:rz(T.well.z1)}});
    // the three rooms off the passage: a door in each doorway (the prototype leaves them open), the bed in each the inn's to let, room k
    T.rooms.forEach((R,k)=>{intDoorAt(sc_,SOL,rx(R.door.x),rz(R.door.z),F1,Math.PI/2,0x4a3420,{w:R.door.w-.04,h:R.door.h-.04});});
    T.beds.forEach((b,k)=>{INT_BEDS.push({x:rx((b.x0+b.x1)/2),z:rz((b.z0+b.z1)/2),y:+F1.toFixed(3),owner:'inn',room:k,cz:rz((b.z0+b.z1)/2)});});
    intBedPos={x:INT_BEDS[INT_BEDS.length-1].x,z:INT_BEDS[INT_BEDS.length-1].z};
    // the cellar's hatch in the flags of the front west corner, off the hearth, the stools and the walks
    if(hasCellar(house)){const hx=rx(-X+.85),hz=rz(Z-(house.kit.bays===2?1.2:.5)); /* S1276 — on two bays the front door's leaf hangs open over that corner: the hatch 0.7 m further in */ const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the windows and the open front door: a plane outside each, lit by the hour (the room's own background is the dark)
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      const out=(x,y,z,w,h,f)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w+.1,h+.1),M);m.position.set(rx(x),ry(y+h/2),rz(z)+f*.08);m.rotation.y=f>0?Math.PI:0;m.userData.daylight=true;sc_.add(m);};
      for(const w of T.windows)if(w.face==='front'||w.face==='back')out(w.x,w.y,w.z,w.w,w.h,w.face==='front'?1:-1);
      out(T.door.x,F0,T.door.z,T.door.w,T.door.h,1);}
    // S1506 — and the day in through them (S1490's kitDaylight): a sky spot inside the open door and each window of the taproom's floor, at
    // the barn's 0.4. From the arrival the taproom read 19 at noon and 27 at 23h (darker by day than by night, the lamps burning low);
    // with them 40 at noon (0.7 → 51, the full share 64, the hands in the door's spot burning white past 0.4), 27 by night unchanged
    kitDaylight(sc_,[...T.windows.filter(q=>(q.face==='front'||q.face==='back')&&ry(q.y)<F1-.3).map(q=>({x:rx(q.x),y:ry(q.y+q.h*.7),z:q.face==='front'?D:0,nx:0,nz:q.face==='front'?-1:1,w:q.w,h:q.h})),
      {x:rx(T.door.x),y:T.door.h*.7,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}],.4);
    // the light: the fire in the hearth, the lantern over the bar, one on the passage upstairs, and the room's warmth
    const KA=kitRoomAir(sc_,.45);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(rx(T.fire[0]+.6),ry(T.fire[1]+.3),rz(T.fire[2]),0xff6a20,1.5,7);L(rx(T.lamp[0]),ry(T.lamp[1]),rz(T.lamp[2]),0xffaa44,1.6,9);L(W/2,F1+2.1,rz(T.passage-.3),0xffaa44,.5,7);
    for(const R of T.rooms)L(rx((R.x0+R.x1)/2),F1+1.6,rz(Z-1.2),0xffb070,.5,4);
    // S1522 (#805, Michael's C: each island its own) — the Gatelands' candle sconces (the concept's halls.js): one in the middle of each
    // stretch of the front and back walls at least 0.6 m clear (0.2 m from a window's or the door's edge, the open leaf and the stair's
    // landing, 0.5 m from a corner), and a candle in a stick on each table. Lamps by the hour, as the lantern over the bar
    if(PKIT.halls){const list=[],M=.2;
      for(const [face,zw,nz] of [['front',Z,-1],['back',-Z,1]]){const bl=[[-X-1,-X+.5],[X-.5,X+1]];
        for(const q of T.windows||[])if(q.face===face&&q.y<F1)bl.push([q.x-q.w/2-M,q.x+q.w/2+M]);
        if(face==='front'){bl.push([T.door.x-T.door.w/2-M,T.door.x+T.door.w/2+M]);for(const q of T.boxes)if(q.tag==='leaf')bl.push([q.x0-M,q.x1+M]);}
        else bl.push([T.stair.x0-M,X+1]);
        bl.sort((a,b)=>a[0]-b[0]);let x=-X;for(const [a,b] of bl){if(a-x>=.6)list.push({type:'sconce',x:rx((x+a)/2),y:0,z:rz(zw),nx:0,nz});x=Math.max(x,b);}}
      for(const t of T.tables)list.push({type:'tablecandle',x:rx((t.x0+t.x1)/2),y:ry(t.y),z:rz((t.z0+t.z1)/2)});
      const HF=PKIT.halls.fixtures(list);sc_.add(HF.group);sc_.userData.hallTick=HF.tick;house._hallFix=HF;
      for(const f of HF.lights){const l=new THREE.PointLight(new THREE.Color(...f.col),f.k*KA.lamp,f.r);l.position.set(...f.p);l.userData.hallFix=f.type;sc_.add(l);}}
    // the innkeeper behind the bar, between it and the rack of kegs, facing the room
    const npc={x:rx((T.bar.x0+T.bar.x1)/2),z:rz(T.bar.z0-.2)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Innkeeper',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:rx(T.bar.x0+.3),maxX:rx(T.bar.x1-.3),speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1392 (card F9, Michael's A on #303; OG-115) — on the new look a Gatelands village home standing as the kit's cottage (2, 3 or 4
  // bays, lot.kit) is the kit's cottage inside (PKIT.gl.cottage, rooms.js's Session 852 laid out by bays in Session 1380): its own walls
  // and thatch, the hearth-lobby kitchen, the room below and (on four bays) the room above; on two bays one room, the hearth in the east
  // gable. Drawn in metres and moved into the room's frame as the taproom is (nothing scaled). The box bed is the resident's, head to the
  // wall (-z) as every home's bed; the home's chest at its foot (beside its head on three bays, by the back wall in one room).
  function kitCottage(house){return !!(house&&house.type==='home'&&house.kit&&house.kit.kind==='cottage'&&[2,3,4].includes(house.kit.bays)&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.cottage);}
  function buildKitCottage(house){
    const T=PKIT.gl.cottage({paint:house.kit.paint||'red',bays:house.kit.bays},PKIT.stream(house.id+':cottage')),I=T.inner,X=I.x1,Z=I.z1,W=2*X,D=2*Z,n=T.bays;
    const rx=x=>x+X,rz=z=>z+Z;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(PKIT.gl.PS.storey.cottage+1.35).toFixed(3);house._exitD=T.one?.8:.4;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._cottage=T; /* the head stops under the collars */
    /* the lobby is 0.9 m deep: you arrive in it 0.3 m east of the door, clear of the breast and the jamb, and the door's reach is its last 0.4 m */
    house._arriveX=T.one?null:+rx(T.door.x+.3).toFixed(3);house._arriveZ=T.one?null:+(D-.5).toFixed(3);
    /* S1406 — and facing the way on, the lobby's first turn (T.path[1]), not the jamb wall 0.4 m ahead (the critic, s896: 60% of the first frame was plaster) */
    house._arriveYaw=T.one?null:+Math.atan2(-(rx(T.path[1][0])-house._arriveX),-(rz(T.path[1][1])-house._arriveZ)).toFixed(4);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    const box=(x0,x1,y0,y1,z0,z1,foot)=>{const b={x0:rx(x0),x1:rx(x1),z0:rz(z0),z1:rz(z1),y0,y1};SOL.push(b);if(foot)FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:y1});return b;};
    // the solids are the boxes the prototype keeps for its checks (every piece of furniture, the hearth's cheeks, the jamb wall; a bed's
    // to the top of its blanket); a box's top is a foothold, except the cheeks' and the jamb's
    for(const q of T.boxes){if(q.tag==='hearthstone')continue;box(q.x0,q.x1,q.y0,/^bed/.test(q.tag)?.55:q.y1,q.z0,q.z1,!['breast','jamb'].includes(q.tag));} /* a bed stands to its tick and blanket (0.55), as the step's rule wants a bed to stop you */
    // the hearth wall and the room above's partition, each open at its door; the chimney breast over the hearth and the hearth's own
    // recess (no walking into the fire); the dresser's rack; the box bed's ends and back
    for(const d of T.doors){const t=d.wall==='hearth'?.3:.05;box(d.x-t,d.x+t,0,9,-Z,d.z-d.w/2);box(d.x-t,d.x+t,0,9,d.z+d.w/2,Z);box(d.x-t,d.x+t,d.h,9,d.z-d.w/2,d.z+d.w/2);}
    {const s=T.one?-1:1,f=T.hearth[0],w=f-s*.55,hz=T.hearth[2];box(Math.min(w,f),Math.max(w,f),1.25,9,hz-1.15,hz+1.15);box(Math.min(w,f),Math.max(w,f),0,1.25,hz-.8,hz+.8);}
    {const q=T.boxes.find(q=>q.tag==='dresser'),f=T.one?-1:1,zw=f>0?q.z0:q.z1;box(q.x0,q.x1,.85,2.16,Math.min(zw,zw+f*.34),Math.max(zw,zw+f*.34));}
    {const b=T.bed;box(b.x0,b.x1,.32,2.0,b.z0,b.z0+.05);box(b.x0,b.x1,.32,2.0,b.z1-.05,b.z1);box(b.x1-.04,b.x1,.32,2.0,b.z0,b.z1);}
    // the doors in the hearth wall and the partition: a leaf hung in each doorway (the prototype leaves them open)
    for(const d of T.doors)intDoorAt(sc_,SOL,rx(d.x),rz(d.z),0,0,0x4a3420,{w:d.w-.04,h:d.h-.04});
    // the box bed is the resident's (the sleeper lies in it, head to -z)
    {const b=T.bed,x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:0,owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest: at the box bed's foot (four bays), in the room below between its bed and the hearth wall (three: the box bed
    // stands in the gable's middle), by the back wall between the bed and the fire (one)
    {const b=T.bed,[cx,cz]=n===4?[(b.x0+b.x1)/2+.07,b.z1+.31]:n===3?[T.doors[0].x-.8,-.5]:[b.x1+.33,-Z+.35],bx=rx(cx),bz=rz(cz);
      const bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x6a4a2c);bg.position.set(bx,0,bz);sc_.add(bg);SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:0,y1:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the kitchen's flags, off the chair, the dresser and the walks (in one room, in the passage)
    if(hasCellar(house)){const [hx0,hz0]=n===4?[.4,-1.1]:n===3?[1.5,-1.1]:[T.door.x,-.4],hx=rx(hx0),hz=rz(hz0);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.07,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.1,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the windows and the open front door: a plane outside each, lit by the hour (the room's own background is the dark)
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      const out=(x,y,z,w,h,f)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w+.1,h+.1),M);m.position.set(rx(x),y+h/2,rz(z)+f*.08);m.rotation.y=f>0?Math.PI:0;m.userData.daylight=true;sc_.add(m);};
      for(const w of T.windows)if(w.face==='front'||w.face==='back')out(w.x,w.y,w.z,w.w,w.h,w.face==='front'?1:-1);
      out(T.door.x,0,T.door.z,T.door.w,T.door.h,1);}
    // the light: the fire on the hearth, the lantern from the kitchen's collar, the room's warmth. The hearth's flames and embers ride in
    // their own group (the candle's flame stays out of it), so the cold hearth of a Mages' task (S676) shows ash and no light until
    // tickInterior lights it
    const KA=kitRoomAir(sc_,.45);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    const cold=coldHearthHouse(house),hl=L(rx(T.fire[0]+(T.one?-.6:.6)),T.fire[1]+.3,rz(T.fire[2]),0xff6a20,cold?0:1.5,7);hl.userData.lit=1.5*KA.fire;L(rx(T.lantern[0]),T.lantern[1],rz(T.lantern[2]),0xffaa44,1.2,7);
    {const hf=new THREE.Group();hf.name='hearthFire';T.room.add(hf);
      for(const m of T.room.children.filter(m=>m.isMesh&&(m.name==='ember'||m.name==='flame'))){if(m.name==='ember'){hf.add(m);continue;}
        const P=m.geometry.attributes.position,lo=[],hi=[];for(let i=0;i<P.count;i+=3){const y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3,dst=y<.6?lo:hi;for(let k=0;k<3;k++)dst.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));}
        const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const q=new THREE.Mesh(g,m.material);q.name='flame';return q;};
        m.geometry.dispose();T.room.remove(m);hf.add(mk(lo));if(hi.length)T.room.add(mk(hi));}
      hf.visible=!cold;const holder=new THREE.Group();holder.userData.hearthFire=hf;holder.userData.hearthLight=hl;if(cold)holder.userData.coldHouse=house;sc_.add(holder);furnSwap(holder);}
    // the resident, in the kitchen where the way from the door turns to the fire, facing into the room
    const np=T.path[T.one?1:2],npc={x:rx(np[0]),z:rz(np[1])};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};
      if(homeAsleepNow(house))laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1437 (card F9, Michael's A on #303; OG-115) — on the new look a Gatelands town's home standing as the kit's townhouse on 3, 4 or 5
  // bays and 6.75 m deep or more (lot.kit, S1072 and S1126) is the kit's townhouse inside (PKIT.gl.townhouse, rooms.js's Session 1189
  // laid out by bays in Session 1427), in its street's render and paint: the hall and the dog-leg stair in the door's bay, the parlour
  // and the kitchen beside it; up the stair the drawing room and the dining room, then the bedroom and the children's room. The room is
  // drawn with its door at the east end; a west-door house is the same room mirrored (s = -1, the group scaled -1 in x). It is drawn in
  // metres and moved into the room's frame as the coaching inn's is (nothing scaled). The curtained bed on the second floor is the
  // resident's, head to the cross wall (-z); the chest at its foot is the home's.
  function kitTownhouse(house){const k=house&&house.kit;return !!(house&&house.type==='home'&&k&&k.kind==='townhouse'&&[3,4,5].includes(k.bays)&&house.d>=6.75-1e-6&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.townhouse);}
  function buildKitTownhouse(house){
    const T=PKIT.gl.townhouse({bays:house.kit.bays,d:+house.d.toFixed(2),color:house.kit.colour,paint:house.kit.paint},PKIT.stream(house.id+':townhouse')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],W=2*X,D=2*Z;
    const s=(house.kit.door||0)<0?-1:1,rx=x=>X+s*x,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3));
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceils[2]-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._townhouse=T;house._mirror=s;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.scale.x=s;T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-T.door.w/2).toFixed(3)];sc_.add(E);} /* the front door's leaf to the fanlight's spring, as the coaching inn's records it */
    const fr=(q,y0,y1)=>{const a=rx(q.x0),b=rx(q.x1);return {x0:Math.min(a,b),x1:Math.max(a,b),z0:rz(q.z0),z1:rz(q.z1),y0,y1};}; /* a box in the room's frame, mirrored or not */
    const foot=b=>FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});
    // the solids are the prototype's boxes (the partitions of each floor cut at their doors, the breasts, the furniture, the front and
    // back doors' open leaves); a seat or a table stands from its floor (its legs are not boxes), so you step up onto a chair, a stool,
    // the settee or the settle (held to STEP_UP); a bed stands to its tick and blanket (0.55); a box's top is a foothold, except a wall's,
    // a leaf's and the tall pieces'
    const TALL=['partition','leaf','breast','press','dresser','clothespress','bunks'];
    for(const q of T.boxes){const f=FL[q.fl];let y0=ry(q.y0),y1=ry(q.y1);
      if(['chair','stool','settee','settle'].includes(q.tag)){y0=f;y1=f+STEP_UP;}else if(['table','halltable','washstand','smalltable'].includes(q.tag))y0=f;else if(q.tag==='bed'){y0=f;y1=f+.55;}
      const b=fr(q,y0,y1);SOL.push(b);if(!TALL.includes(q.tag))foot(b);}
    // the stair's treads and half-landings (the prototype keeps them as lists, not boxes): each a solid of its own thickness and a foothold;
    // the rail round the top of the well on the second floor
    for(const q of T.steps){const b=fr(q,ry(q.y)-.22,ry(q.y));SOL.push(b);foot(b);}
    for(const q of T.landings){const b=fr(q,ry(q.y)-.2,ry(q.y));SOL.push(b);foot(b);}
    for(const q of T.rail)SOL.push(fr({x0:q.x0,x1:q.x1,z0:q.z,z1:q.z+.07},FL[2],ry(q.y)));
    // the two upper floors over the whole house, each open over the stair's well
    const wl=fr(T.well,0,0),hole={x0:wl.x0,x1:wl.x1,z0:wl.z0,z1:wl.z1};
    for(const y of [FL[1],FL[2]])FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y,hole});
    // the doors (the prototype leaves its doorways open): in the hall's partition the parlour's and the kitchen's; upstairs the landing's
    // into the front room's bay over the hall, and the back room's off the landing where it stands clear of the well, else (shallower
    // than 9 m) the second floor's beside the bed; the drawing room's double doors stand open
    {const P=T.part,K=T.kdoor,kz=(K.z0+K.z1)/2,kw=K.z1-K.z0,dr=(x,z,fl,ang,w,h)=>intDoorAt(sc_,SOL,rx(x),rz(z),FL[fl],ang,0x4a3420,{w:w-.04,h:h-.04});
      dr(P.x,Z-1.7,0,0,.9,2.1);dr(P.x,kz,0,0,kw,2.1);
      for(const fl of [1,2]){dr(P.x+1.05,P.h,fl,Math.PI/2,.9,2.05);if(T.upOK)dr(P.x,kz,fl,0,kw,2.05);}
      if(!T.upOK)intDoorAt(sc_,SOL,rx(T.updoor??-X+3.025),rz(P.z),FL[2],s>0?Math.PI*1.5:Math.PI/2,0x4a3420,{w:.81,h:2.01,dir:-s});} /* S2534: the kit's own place for it, inside the partition, hung on the partition's side and opening into the back room (the bed stands in the front room's swing) */
    // the curtained bed on the second floor is the resident's (the sleeper lies in it, head to -z)
    {const b=T.boxes.find(q=>q.tag==='bed'),B=fr(b,0,0),x=(B.x0+B.x1)/2,cz=(B.z0+B.z1)/2;INT_BEDS.push({x,z:cz+.2,y:FL[2],owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest, in the bedroom against the front wall, on the pier between the door bay's window and the next (1.0 m), its lid
    // to the room; the chest drawn at the bed's foot stays the room's furniture
    {const bx=rx(T.door.x-.975),bz=D-.3,bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x6a4a2c);bg.position.set(bx,FL[2],bz);bg.rotation.y=Math.PI;sc_.add(bg);SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:FL[2],y1:FL[2]+.5});
      INT_BOX={x:bx,z:bz,y:FL[2],lid:shell.lid,g:bg,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the hall's flags, in front of the stair's foot
    if(hasCellar(house)){const hx=rx((T.part.x+T.part.t+I.x1)/2),hz=rz(T.well.z1+.75);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx,.05,hz+.25);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond every window of the three floors and the open front and back doors, by the hour: one mesh of planes outside them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hd=T.d/2+.08;
      const P=[],out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.x,q.y,q.face==='front'?hd:-hd,q.w,q.h,q.face==='front'?Math.PI:0);
      out(T.door.x,F0,hd,T.door.w,T.door.h,Math.PI);out(T.back.x,F0,-hd,T.back.w,T.back.h,0);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the light: the four fires on the west gable (the parlour's grate and the kitchen's range, the drawing room's and the dining room's
    // grates), a lamp in the hall and in each of the six rooms but the parlour (its candle), and the room's warmth: ten in all. The fires'
    // embers and flames ride in a group of their own (the candles' flames stay out of it), so a Mages' cold hearth (S676) shows ash and
    // no fire on any of the four until tickInterior lights them
    // S1441 — a household abed (homeAsleepNow, 23h to 5h) has put its lamps out but the hall's, left at a third on the stair's foot, and
    // banked its four grates to 0.4 (the critic, 26 Oct: the top floor at 23h read brighter than at noon, its two lamps at 0.94)
    const KA=kitRoomAir(sc_,.45),abed=homeAsleepNow(house);if(abed)KA.fire*=.4;
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    const cold=coldHearthHouse(house),fls=T.fires.map(F=>{const l=L(rx(F[0]+.5),ry(F[1]),rz(F[2]),0xff6a20,cold?0:1.3,6);l.userData.lit=1.3*KA.fire;return l;});
    T.lamps.forEach((p,i)=>L(rx(p[0]),ry(p[1]),rz(p[2]),0xffaa44,abed?(i?0:.35):1.0,7));
    {const hf=new THREE.Group();hf.name='hearthFire';T.room.add(hf);
      for(const m of T.room.children.filter(m=>m.isMesh&&(m.name==='ember'||m.name==='flame'))){if(m.name==='ember'){hf.add(m);continue;}
        const P=m.geometry.attributes.position,lo=[],hi=[];for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,dst=x<-X+.45?lo:hi;for(let k=0;k<3;k++)dst.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));}
        const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const q=new THREE.Mesh(g,m.material);q.name='flame';return q;};
        m.geometry.dispose();T.room.remove(m);hf.add(mk(lo));if(hi.length)T.room.add(mk(hi));}
      hf.visible=!cold;const holder=new THREE.Group();holder.userData.hearthFire=hf;holder.userData.hearthLight=fls[1];holder.userData.hearthLights=fls;if(cold)holder.userData.coldHouse=house;sc_.add(holder);furnSwap(holder);}
    // the resident, in the kitchen where the way from the hall turns to the back door, facing into the kitchen (its middle; S1437: she
    // faced the hall through the partition 0.35 m off, and the paused sway then turned her to +z, the kitchen's front wall 0.8 m off)
    const np=T.paths[0].pts[4],npc={x:rx(np[0]),z:rz(np[1])},KR=T.rooms.kitchen,nry=Math.atan2(rx((KR.x0+KR.x1)/2)-npc.x,rz((KR.z0+KR.z1)/2)-npc.z);
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=nry;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true,ry:nry};
      if(homeAsleepNow(house))laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S2272 (card F9; Michael's A on #1574; OG-043, OG-115) — on the new look a Gatelands town's armourer, apothecary, goods shop and barber
  // standing as the kit's merchant's house (lot.kit.kind 'merchant', 3 to 5 bays, 6.75 m deep or more) opens on the merchant's house
  // inside (PKIT.gl.townhouse with o.merchant, rooms.js's Session 2240): the shop across the whole front, the counter along the west side
  // with the keeper's walk and the shelves of stock on the gable behind it, the show at the window, the trade's piece against the cross
  // wall; behind and over it the townhouse's hall, dog-leg stair, kitchen and the family's four rooms. Drawn in metres and moved into the
  // room's frame as the townhouse's is. The keeper stands in the walk behind the counter facing the shop; the shop's strongbox is the
  // game's lidded chest at the walk's window end, where the prototype draws it (o.chest false leaves the drawn one out).
  function kitMerchant(house){const k=house&&house.kit;return !!(house&&['armor','potion','misc','barber'].includes(house.type)&&k&&k.kind==='merchant'&&[3,4,5].includes(k.bays)&&house.d>=6.75-1e-6&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.townhouse);}
  function buildKitMerchant(house){
    const T=PKIT.gl.townhouse({merchant:house.type,bays:house.kit.bays,d:+house.d.toFixed(2),color:house.kit.colour,paint:house.kit.paint,chest:false},PKIT.stream(house.id+':merchant')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],W=2*X,D=2*Z;
    const s=(house.kit.door||0)<0?-1:1,rx=x=>X+s*x,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3)),S=T.shop;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceils[2]-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._merchant=T;house._mirror=s;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.scale.x=s;T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-.5).toFixed(3)];sc_.add(E);} /* the shop door's glazed leaf to its transom (the fanlight's 0.5 m over it) */
    const fr=(q,y0,y1)=>{const a=rx(q.x0),b=rx(q.x1);return {x0:Math.min(a,b),x1:Math.max(a,b),z0:rz(q.z0),z1:rz(q.z1),y0,y1};};
    const foot=b=>FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});
    // the solids are the prototype's boxes, as the townhouse's; the shop's counter, shelves, drawers, armour stands and the window's board
    // are solids with no foothold on top (no standing on the counter)
    const TALL=['partition','leaf','breast','press','dresser','clothespress','bunks','counter','shelves','drawers','stand','board'];
    for(const q of T.boxes){const f=FL[q.fl];let y0=ry(q.y0),y1=ry(q.y1);
      if(['chair','stool','settee','settle'].includes(q.tag)){y0=f;y1=f+STEP_UP;}else if(['table','halltable','washstand','smalltable'].includes(q.tag))y0=f;else if(q.tag==='bed'){y0=f;y1=f+.55;}
      const b=fr(q,y0,y1);SOL.push(b);if(!TALL.includes(q.tag))foot(b);}
    for(const q of T.steps){const b=fr(q,ry(q.y)-.22,ry(q.y));SOL.push(b);foot(b);}
    for(const q of T.landings){const b=fr(q,ry(q.y)-.2,ry(q.y));SOL.push(b);foot(b);}
    for(const q of T.rail)SOL.push(fr({x0:q.x0,x1:q.x1,z0:q.z,z1:q.z+.07},FL[2],ry(q.y)));
    const wl=fr(T.well,0,0),hole={x0:wl.x0,x1:wl.x1,z0:wl.z0,z1:wl.z1};
    for(const y of [FL[1],FL[2]])FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y,hole});
    // the doors: on the ground floor the kitchen's in the hall's partition and the hall's off the shop (the hall's bay closed at the
    // landing's front, as upstairs); upstairs as the townhouse's
    {const P=T.part,K=T.kdoor,kz=(K.z0+K.z1)/2,kw=K.z1-K.z0,dr=(x,z,fl,ang,w,h)=>intDoorAt(sc_,SOL,rx(x),rz(z),FL[fl],ang,0x4a3420,{w:w-.04,h:h-.04});
      dr(P.x,kz,0,0,kw,2.1);
      for(const fl of [0,1,2])dr(P.x+1.05,P.h,fl,Math.PI/2,.9,2.05);
      for(const fl of [1,2])if(T.upOK)dr(P.x,kz,fl,0,kw,2.05);
      if(!T.upOK)intDoorAt(sc_,SOL,rx(T.updoor??-X+3.025),rz(P.z),FL[2],s>0?Math.PI*1.5:Math.PI/2,0x4a3420,{w:.81,h:2.01,dir:-s});} /* S2534: the kit's own place for it, inside the partition, hung on the partition's side and opening into the back room (the bed stands in the front room's swing) */
    // the shop's strongbox (S155) in the keeper's walk at the counter's window end, its lid to the walk
    {const bx=rx(S.chest.x),bz=rz(S.chest.z),bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=Math.PI;sc_.add(bg);
      SOL.push({x0:bx-.3,x1:bx+.3,z0:bz-.24,z1:bz+.24,y0:0,y1:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // (Session 2555) a goods shop's rod, and at a harbour its net and glass (#1504 B, S2237's flags, as buildInteriorFor sets them): the
    // kit keeps their places on the shop's cross wall and the counter (S.goods), moved into the room's frame; goodsKitDress hangs them
    if(house.type==='misc'&&S.goods){const st=house.siteId&&typeof SITE!=='undefined'?SITE[house.siteId]:null,port=!!st&&st.kind==='port',G=S.goods,wz=+rz(G.wall).toFixed(3),m=new THREE.Object3D();
      m.userData.goodsKit={rods:true,net:port,glass:port,at:{rods:{x:+rx(G.rods).toFixed(3),z:wz,ry:0},net:{x:+rx(G.net).toFixed(3),z:wz,ry:0},glass:{x:+rx(G.glass.x).toFixed(3),z:+rz(G.glass.z).toFixed(3),y:+ry(G.glass.y).toFixed(3),ry:Math.PI/2}}};sc_.add(m);}
    // the day beyond every window and the open shop and back doors, by the hour, as the townhouse's
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hd=T.d/2+.08;
      const P=[],out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.x,q.y,q.face==='front'?hd:-hd,q.w,q.h,q.face==='front'?Math.PI:0);
      if(S&&S.win)out(S.win.x,S.win.y,hd,S.win.w,S.win.h,Math.PI) /* (Session 2296) the shop window too: it was left black (the critic, s1641) */;out(T.door.x,F0,hd,T.door.w,T.door.h,Math.PI);out(T.back.x,F0,-hd,T.back.w,T.back.h,0);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the light: the three fires (the kitchen's range, the drawing room's and the dining room's grates; the shop keeps none), the lamps
    // (the shop's two, the kitchen's and the rooms' above) and the room's warmth; the fires' flames ride in a group of their own as the
    // townhouse's, so a Mages' cold hearth shows ash
    const KA=kitRoomAir(sc_,.45),abed=homeAsleepNow(house);if(abed)KA.fire*=.4;
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    const cold=coldHearthHouse(house),fls=T.fires.map(F=>{const l=L(rx(F[0]+.5),ry(F[1]),rz(F[2]),0xff6a20,cold?0:1.3,6);l.userData.lit=1.3*KA.fire;return l;});
    T.lamps.forEach((p,i)=>L(rx(p[0]),ry(p[1]),rz(p[2]),0xffaa44,abed?(i?0:.35):1.0,7));
    {const hf=new THREE.Group();hf.name='hearthFire';T.room.add(hf);
      for(const m of T.room.children.filter(m=>m.isMesh&&(m.name==='ember'||m.name==='flame'))){if(m.name==='ember'){hf.add(m);continue;}
        const P=m.geometry.attributes.position,lo=[],hi=[];for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,dst=x<-X+.45?lo:hi;for(let k=0;k<3;k++)dst.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));}
        const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const q=new THREE.Mesh(g,m.material);q.name='flame';return q;};
        m.geometry.dispose();T.room.remove(m);hf.add(mk(lo));if(hi.length)T.room.add(mk(hi));}
      hf.visible=!cold;const holder=new THREE.Group();holder.userData.hearthFire=hf;holder.userData.hearthLight=fls[0];holder.userData.hearthLights=fls;if(cold)holder.userData.coldHouse=house;sc_.add(holder);furnSwap(holder);}
    // the barber's chair before its glass against the cross wall: sit in it (S561, openBarberChair)
    if(house.type==='barber'){const c=T.boxes.find(q=>q.tag==='chair'&&q.fl===0);if(c)INT_CHAIR={x:+rx((c.x0+c.x1)/2).toFixed(3),z:+rz((c.z0+c.z1)/2).toFixed(3),house};}
    // the keeper in the walk behind the counter, 1.6 m short of the strongbox at its window end (or at the counter's cross-wall end, if
    // that is nearer the box), half turned (0.45 rad) from the window toward the shop: the box, every spot it opens from, the shop door and
    // the counter's front are all within 60° of his face (a witness, S368); a spot behind him in his own walk is not one the box opens from
    const kz=Math.max(S.counter.z0+.15,S.chest.z-1.6),npc={x:rx(S.keeper.x),z:rz(kz)},nry=s*.45;
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=nry;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true,ry:nry};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    // where you stand on coming in: a step in from the shop door (0.9 m), on its line or slid along the front to the first spot 0.35 m
    // clear of the ground floor's solids (the open leaf, the corner's sacks), facing the counter's front (S2265's rule for the kit rooms)
    {const az=rz(Z-.9),F1=FL[1],clear=x=>!SOL.some(b=>b.y0<F1-.5&&x+.35>b.x0&&x-.35<b.x1&&az+.35>b.z0&&az-.35<b.z1),ax=[0,-.3,-.5,.3,-.7,.5,-.9].map(d=>rx(T.door.x+d)).find(x=>x>.4&&x<W-.4&&clear(x));
      house._arriveX=+(ax??rx(T.door.x)).toFixed(3);house._arriveZ=+az.toFixed(3);
      const fx=rx(S.front[0]),fz=rz(S.front[1]);house._arriveYaw=+Math.atan2(-(fx-house._arriveX),-(fz-house._arriveZ)).toFixed(4);}
    return sc_;
  }
  // S1459 (card F9; Michael's A on #303, C on #744; OG-115) — on the new look the farmhouse of a Gatelands village's farm (S1455's
  // villageFarm; its home record S1459's) is the farmhouse's own room inside (PKIT.gl.farmhouse, rooms.js's Session 1192), in the
  // farmstead's shell (PLANS.farmhouse, green paint): the hall to the straight stair, the kitchen round the open hearth east of it, the
  // parlour west; upstairs the parents' room and the children's. Drawn in metres and moved into the room's frame as the townhouse's is
  // (nothing scaled, never mirrored: the door is in the middle). The parents' bed is the resident's, head to the back wall (-z).
  function kitFarmhouse(house){return !!(house&&house.type==='home'&&house.kit&&house.kit.kind==='farm'&&house.farm&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.farmhouse);}
  function buildKitFarmhouse(house){
    const T=PKIT.gl.farmhouse({paint:house.kit.paint},PKIT.stream(house.id+':farmhouse')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3));
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceils[1]-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._farmhouse=T;
    house._arriveX=+rx(T.door.x+.42).toFixed(3);house._arriveZ=+(D-.95).toFixed(3); /* you come in by the hall's east half: the stair's foot fills its west half 1.1 m inside the door */
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-T.door.w/2).toFixed(3)];sc_.add(E);} /* the front door's leaf to the fanlight's spring, as the townhouse's records it */
    const fr=(q,y0,y1)=>({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0,y1});
    const foot=b=>FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});
    // the solids are the prototype's boxes (the partitions of both floors cut at their doors, the breasts, the furniture, the front door's
    // open leaf); a seat stands from its floor to the step (the settle, the form, a chair, a stool), a table from its floor, a bed to its
    // tick and blanket (0.55); a box's top is a foothold, but a wall's, the leaf's and the tall pieces'. The hearthstone is the floor, and
    // the well's rail is drawn from the rail's own line below
    const TALL=['partition','leaf','breast','press','dresser','clock','churn','wheel'];
    for(const q of T.boxes){if(q.tag==='hearthstone'||q.tag==='wellrail')continue;const f=FL[q.fl];let y0=ry(q.y0),y1=ry(q.y1);
      if(['chair','stool','settle','bench'].includes(q.tag)){y0=f;y1=f+STEP_UP;}else if(['table','washstand','sidetable','roundtable'].includes(q.tag))y0=f;else if(q.tag==='bed'){y0=f;y1=f+.55;}
      const b=fr(q,y0,y1);SOL.push(b);if(!TALL.includes(q.tag))foot(b);}
    // the stair's 15 treads (the 16th riser is the landing's floor), each a solid of its own thickness and a foothold; the rail round the well upstairs
    for(const q of T.steps){const b=fr(q,ry(q.y)-.22,ry(q.y));SOL.push(b);foot(b);}
    for(const q of T.rail)SOL.push(q.x!=null?fr({x0:q.x-.03,x1:q.x+.06,z0:q.z0,z1:q.z1},FL[1],ry(q.y)):fr({x0:q.x0,x1:q.x1,z0:q.z,z1:q.z+.07},FL[1],ry(q.y)));
    // the upper floor over the whole house, open over the stair's well
    {const wl=fr(T.well,0,0);FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y:FL[1],hole:{x0:wl.x0,x1:wl.x1,z0:wl.z0,z1:wl.z1}});}
    // the doors (the prototype leaves its doorways open): the parlour's and the kitchen's in the hall's two partitions, and upstairs a door
    // off the landing's back into each bedroom
    {const P=T.part,dr=(x,d,fl,h)=>intDoorAt(sc_,SOL,rx(x),rz((d.z0+d.z1)/2),FL[fl],0,0x4a3420,{w:d.z1-d.z0-.04,h:h-.04});
      dr(-P.x,T.doorsIn.parlour,0,2.05);dr(P.x,T.doorsIn.kitchen,0,2.05);dr(-P.x,T.doorsIn.up,1,2.0);dr(P.x,T.doorsIn.up,1,2.0);}
    // the parents' bed in the west room upstairs is the resident's (the sleeper lies in it, head to -z)
    {const b=T.beds[0],x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:FL[1],owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest: in the parents' room against the front wall, on the pier between the window over the parlour's and the middle
    // one, its lid to the room; the chest drawn at the bed's foot and the landing's blanket chest stay the room's furniture
    {const bx=rx(-1.8),bz=D-.3,bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x6a4a2c);bg.position.set(bx,FL[1],bz);bg.rotation.y=Math.PI;sc_.add(bg);SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:FL[1],y1:FL[1]+.5});
      INT_BOX={x:bx,z:bz,y:FL[1],lid:shell.lid,g:bg,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the hall's flags, beside the stair towards the back (the stair takes the hall's west half)
    if(hasCellar(house)){const hx=rx(.42),hz=rz(-1.6);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx,.05,hz+.25);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond every window of both floors and the open front door, by the hour: one mesh of planes outside them (the back door is shut)
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hd=T.d/2+.08;
      const P=[],out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.x,q.y,q.face==='front'?hd:-hd,q.w,q.h,q.face==='front'?Math.PI:0);
      out(T.door.x,F0,hd,T.door.w,T.door.h,Math.PI);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the light: the four fires on the gables (the parlour's grate and the kitchen's open hearth below, a grate in each bedroom above), the
    // kitchen's lantern and the landing's, and the room's warmth. The fires' embers and flames ride in a group of their own (the candles'
    // flames stay out), so a Mages' cold hearth (S676) shows no fire on any of the four until tickInterior lights them. Abed (23h to 5h,
    // as the townhouse, S1441) the kitchen's lantern is out, the landing's at a third, and the grates banked to 0.4
    const KA=kitRoomAir(sc_,.45),abed=homeAsleepNow(house);if(abed)KA.fire*=.4;
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    const cold=coldHearthHouse(house),fls=T.fires.map(F=>{const l=L(rx(F[0]-Math.sign(F[0])*.5),ry(F[1]),rz(F[2]),0xff6a20,cold?0:1.3,6);l.userData.lit=1.3*KA.fire;return l;});
    T.lamps.forEach((p,i)=>L(rx(p[0]),ry(p[1]),rz(p[2]),0xffaa44,abed?(i?.35:0):1.0,7));
    {const hf=new THREE.Group();hf.name='hearthFire';T.room.add(hf);
      for(const m of T.room.children.filter(m=>m.isMesh&&(m.name==='ember'||m.name==='flame'))){if(m.name==='ember'){hf.add(m);continue;}
        const P=m.geometry.attributes.position,lo=[],hi=[];for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,dst=Math.abs(x)>X-.45?lo:hi;for(let k=0;k<3;k++)dst.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));}
        const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const q=new THREE.Mesh(g,m.material);q.name='flame';return q;};
        m.geometry.dispose();T.room.remove(m);hf.add(mk(lo));if(hi.length)T.room.add(mk(hi));}
      hf.visible=!cold;const holder=new THREE.Group();holder.userData.hearthFire=hf;holder.userData.hearthLight=fls[1];holder.userData.hearthLights=fls;if(cold)holder.userData.coldHouse=house;sc_.add(holder);furnSwap(holder);}
    // the resident, in the kitchen where the way from the hall turns to the hearth, between the table and the fire, facing the fire
    const np=T.paths[0].pts[4],npc={x:rx(np[0]),z:rz(np[1])},nry=Math.atan2(rx(T.hearth.x)-npc.x,rz(T.hearth.z)-npc.z);
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=nry;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true,ry:nry};
      if(homeAsleepNow(house))laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1480 (card F9; Michael's C on #744, A on #303; OG-115, OG-114) — on the new look a Gatelands farm's byre (its record S1480's, in
  // buildFarm) is the byre's own room inside (PKIT.gl.byre, rooms.js's Session 1198), in the shell of the farmstead's byre in the farm's
  // paint: six cows' standings in three double stalls facing the back wall, the manger and its rack, the passage along the front from
  // both half-doors, the calf pen at the east end, the hay loft over the west half on its joists, open to the couples over the east.
  // Drawn in metres and moved into the room's frame as the farmhouse's is. You come in by the half-door the record names.
  function kitByre(house){return !!(house&&house.type==='byre'&&house.kit&&house.kit.kind==='byre'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.byre);}
  function buildKitByre(house){
    const paint=['red','green','blue','black'][Math.floor(PKIT.stream(house.kit.farm)()*4)]; /* the farmstead's paint (buildFarm's first draw of the farm's stream) */
    const T=PKIT.gl.byre({paint},PKIT.stream(house.id+':byre')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3)),dr=T.doors[house.kit.door||0]||T.doors[0];
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.under(0)-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._byre=T;
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(1.05).toFixed(3); /* in the passage, a step past the leaf, clear of the dung channel */
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    const fr=(q,y0,y1)=>({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0,y1});
    const foot=b=>FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});
    // the solids are the prototype's boxes on the passage's floor (the loft's hay and the ladder's head are out of reach); the low things'
    // tops are footholds (the manger's kerb, the trough, the stool, a pail, the meal bin), the boards, posts, rails, leaves, the fork and
    // the ladder are not
    const TALL=['division','post','penwall','penfront','leaf','fork','rack','ladder'];
    for(const q of T.boxes){if(q.fl===1)continue;const f=FL[q.fl||0],b=fr(q,Math.max(f,ry(q.y0)),ry(q.y1));SOL.push(b);if(!TALL.includes(q.tag))foot(b);}
    // the cobbled standings, a step up from the passage
    foot(fr({x0:I.x0,x1:T.stalls[T.stalls.length-1].x1+.05,z0:T.standing.z0,z1:T.standing.z1},0,ry(T.standing.y)));
    // the loft is out of reach: under the ridge it stands 2.1 m to the slate and 1.6 m where the ladder comes up, a hay loft you would
    // crawl in, and you cannot crouch under a ceiling yet; the barn's loft is the one you climb to. Its boards and joists are one solid
    // over the passage, so a jump's head stops at the joists; the ladder is a prop
    SOL.push({x0:rx(I.x0),x1:rx(T.loft.x1),z0:0,z1:D,y0:ry(T.loft.joists),y1:FL[1]});
    // the day beyond every window, the open hatch in the west gable and both open half-doors: one mesh of planes outside them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hd=T.d/2+.08,hw=T.w/2+.08;
      const P=[],out=(q)=>{const g=new THREE.PlaneGeometry(q.w+.1,q.h+.1).toNonIndexed(),f=q.face;g.rotateY(f==='front'?Math.PI:f==='back'?0:f==='left'?Math.PI/2:-Math.PI/2);
        g.translate(f==='left'?rx(-hw):f==='right'?rx(hw):rx(q.x),ry(q.y+q.h/2),f==='front'?rz(hd):f==='back'?rz(-hd):rz(q.z));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q);for(const q of T.doors)out({...q,y:F0});
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // S1493 — and the day in through the two half-doors at the barn's 0.4 (S1490's kitDaylight): from the arrival the byre reads 57 at
    // noon (26 without, 110 at the full share); the lights between them (a third of a square metre) and the loft's hatch light only themselves
    kitDaylight(sc_,T.doors.map(q=>({x:rx(q.x),y:q.h*.7,z:D,nx:0,nz:-1,w:q.w,h:q.h})),.4);
    // the light: the two lanterns (the passage's under the loft, the one hung from the couples over the pen) and the room's air
    const KA=kitRoomAir(sc_,.4);
    for(const p of T.lamps){const l=new THREE.PointLight(0xffaa44,1.0*KA.lamp,7);l.position.set(rx(p[0]),ry(p[1]),rz(p[2]));sc_.add(l);}
    return sc_;
  }
  // S2196 (card F9; OG-115's "hunter's cabin"; Michael's A on #303) — the Mark's hunting cabin off the road (offroad kind 'cabin', S2051)
  // opens on its room (PKIT.mk.cabin, rooms.js's markCabin of Session 1199) inside the cabin's own logs: the peis lit against the stack, the
  // bed of furs under the east light, the table under the front's, the woodbox, the shelves, the bow and the traps by the door over a
  // chest, the drying pole, the lantern from the ridge. Drawn in metres and moved into the room's frame as the byre's is (the door on +z).
  // Nobody is in; the fire is lit, as its lights are at night outside. You come in by the door, a step past the open leaf.
  function kitHuntCabin(house){return !!(house&&house.type==='huntcabin'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.cabin);}
  function buildKitHuntCabin(house){
    const T=PKIT.mk.cabin({key:house.siteId}),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.under(X)-F0).toFixed(3);house._exitD=.8;house._exitW=dr.w;house._exitX=+rx(dr.x).toFixed(3);house._huntCabin=T;
    house._arriveX=+rx(dr.x+.15).toFixed(3);house._arriveZ=+(D-.92).toFixed(3); /* a step past the leaf, open on the west jamb, short of the stool at the table */
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    // the solids are the room's boxes on its floor; the low things' tops are footholds (the bed, the table, a stool, the woodbox, the chest),
    // the peis, the stack, the shelves, the pegs, the pole and the leaf are not
    const TALL=['peis','stack','shelf','pegs','pole','leaf'];
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)};SOL.push(b);if(!TALL.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // S2200 — the bed of furs is free to rest in, as the old look's generated room gave this house type (bedOwner 'free': nobody's home,
    // REST_BED.bed's comfort 3); its head against the back wall, the aim box down its length as every bed's
    {const b=T.bed,x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:0,owner:'free',room:null,cz});intBedPos={x,z:cz+.2};}
    // the day beyond the four lights and the open door: one mesh of planes a hand outside the logs
    const hr=typeof gameHour==='function'?gameHour():12;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),P=[],Rl=.2;
      const out=(x,z,nx,nz,w,h,y)=>{const g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(Math.atan2(-nx,-nz));g.translate(rx(x+nx*Rl),ry(y),rz(z+nz*Rl));P.push(g.attributes.position.array);g.dispose();};
      for(const w of T.wins)out(w.x,w.z,w.n[0],w.n[1],T.win.w,T.win.h,w.y);
      out(dr.x,dr.z,0,1,dr.w,dr.h,dr.y0+dr.h/2);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    kitDaylight(sc_,[{x:rx(dr.x),y:ry(dr.y0)+dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}],.4);
    // the light: the fire on the peis, the lantern from the ridge, the candle on the table, and the room's air
    const KA=kitRoomAir(sc_,.4);
    {const f=T.fire,l=new THREE.PointLight(0xff6a20,1.5*KA.fire,7);l.position.set(rx(f[0]+.4),ry(f[1])+.3,rz(f[2]));l.userData.lit=1.5*KA.fire;sc_.add(l);}
    for(const p of T.lamps){const l=new THREE.PointLight(0xffaa44,1.0*KA.lamp,6);l.position.set(rx(p[0]),ry(p[1]),rz(p[2]));sc_.add(l);}
    return sc_;
  }
  // S1860 (card F9; Michael's A on #303 and on the kit in every interior; OG-043) — on the new look a Gatelands smithy that stands as the
  // kit's forge (lot.kit.kind 'forge', S1855) opens on the forge's own room (PKIT.gl.forge, rooms.js's Session 929) inside the street's
  // shell: the hearth against the west gable under its hood, the great bellows, the anvil on its stump, the slack tub and the coal bin,
  // the tool rack, the bench and its vice under the back window, the grindstone and the farrier's box at the east end, open to the
  // couples. Drawn in metres and moved into the room's frame as the byre's is. The smith stands at the anvil; the forge you work at is
  // smithForge's (the shop's type), as before. You come in by the open cart door.
  function kitForge(house){return !!(house&&house.type==='weapon'&&house.kit&&house.kit.kind==='forge'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.forge);}
  function buildKitForge(house){
    const T=PKIT.gl.forge({paint:house.kit.paint,shell:house.kit.shell},PKIT.stream(house.id+':forge')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.tieBeam-F0).toFixed(3);house._exitD=.8;house._exitW=Math.min(1.2,dr.w/2);house._exitX=+rx(dr.x).toFixed(3);house._forge=T;
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(Z-1.0).toFixed(3);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    const fr=q=>({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)});
    // the solids are the prototype's boxes; the coal bin's, the bench's and the farrier's box's tops are footholds (not the fire, the tub's
    // water, the anvil's face, nor the bellows, the rack, the vice, the grindstone or the iron stock)
    const FOOT=['bin','bench','farrier'];
    for(const q of T.boxes){const b=fr(q);SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the hood over the hearth: its foot at 1.85 m, so a jump onto the hearth meets it
    {const H=T.hearth;SOL.push({x0:rx(H.x0),x1:rx(H.x1+.05),z0:rz(H.z0-.1),z1:rz(H.z1+.1),y0:ry(T.hood.y0),y1:ry(T.hood.y1)});}
    // the shop's strongbox (S155) on the cinders under the tool rack, against the back wall, in the smith's sight from the anvil
    {const bx=rx(-1.3),bz=rz(-Z+.36);const bg=new THREE.Group();const shell=buildChestShell(bg,.6,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=0;sc_.add(bg);
      SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:0,y1:.5});FOOTHOLDS.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day beyond every window and the open cart door: one mesh of planes outside them, by the hour
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),P=[];
      const RY={front:Math.PI,back:0,left:Math.PI/2,right:-Math.PI/2},NO={front:[0,1],back:[0,-1],left:[-1,0],right:[1,0]};
      const out=(f,x,y,z,w,h)=>{const g=new THREE.PlaneGeometry(w+.2,h+.2).toNonIndexed();g.rotateY(RY[f]);const n=NO[f];g.translate(rx(x+n[0]*.08),ry(y+h/2),rz(z+n[1]*.08));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.face,q.x,q.y,q.z,q.w,q.h);out('front',dr.x,0,dr.z,dr.w,dr.h);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // and the day in through the cart door (S1490's kitDaylight, at the barn's 0.4); the windows, a square metre or less, light only themselves
    kitDaylight(sc_,[{x:rx(dr.x),y:dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}],.4);
    // the light: the forge's fire under the hood and the lantern from the middle tie beam
    const KA=kitRoomAir(sc_,.4);
    {const l=new THREE.PointLight(0xff6a20,1.8*KA.fire,7);l.position.set(rx(T.fire[0]+.45),ry(T.fire[1]+.35),rz(T.fire[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.2*KA.lamp,8);l.position.set(rx(T.lantern[0]),ry(T.lantern[1]-.15),rz(T.lantern[2]));sc_.add(l);}
    // the smith at the anvil, on its door side, facing the door's half of the room
    const npc={x:rx(T.anvil.x+.62),z:rz(T.anvil.z-.1)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI/2;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1876 (card F9; Michael's A on #303 and on the kit in every interior; OG-043, OG-133) — on the new look a Gatelands village's
  // apothecary that stands as the drawn cottage (lot.kit.kind 'apothecary') opens on the apothecary's own room (PKIT.gl.apothecary,
  // rooms.js's Session 936) inside the street's shell: the customers' side by the door with the open hearth and its pot of decoctions,
  // the settle, the counter and its scales; behind the counter the four steps (the worktable under its drying rack, the mortar on its
  // stump, the still at the east gable with its worm tub, the bottling bench under the back window); through the hearth wall's door the
  // store and the apothecary's bed. Drawn in metres and moved into the room's frame as the forge's is. The apothecary stands behind the
  // counter facing the door's side; the shop's strongbox is in the store, behind the hearth wall's shut door.
  function kitApothecary(house){return !!(house&&house.type==='potion'&&house.kit&&house.kit.kind==='apothecary'&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.apothecary);}
  function buildKitApothecary(house){
    const T=PKIT.gl.apothecary({shell:house.kit.shell},PKIT.stream(house.id+':apothecary')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor||0,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.eave+1.35).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._apothecary=T; /* the head stops under the collars */
    /* you arrive 1 m inside the door and 0.2 m east of its middle, 0.45 m clear of the hearth's cheek, facing the way to the counter */
    house._arriveX=+rx(dr.x+.2).toFixed(3);house._arriveZ=+rz(Z-1.0).toFixed(3);
    {const p=T.paths[0][2];house._arriveYaw=+Math.atan2(-(rx(p[0])-house._arriveX),-(rz(p[1])-house._arriveZ)).toFixed(4);}
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    const box=(x0,x1,y0,y1,z0,z1,foot)=>{const b={x0:rx(x0),x1:rx(x1),z0:rz(z0),z1:rz(z1),y0:Math.max(0,ry(y0)),y1:ry(y1)};SOL.push(b);if(foot)FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});return b;};
    // the solids are the prototype's boxes; the settle's, the worktable's, the bench's, the barrel's, the sacks' and the bed's tops are
    // footholds (not the counter, the mortar, the furnace's fire, the flue, the tub's water, the shelves nor the store's racks)
    const FOOT=['settle','table','bench','barrel','sacks','bed'];
    for(const q of T.boxes)box(q.x0,q.x1,q.y0,q.tag==='bed'?.55:q.y1,q.z0,q.z1,FOOT.includes(q.tag));
    // the hearth wall (0.6 m thick at the plan's stack), open at its door; the chimney breast over the hearth and the hearth's own
    // recess between its cheeks (no walking into the fire)
    {const d=T.doors[0],t=.3,hz=T.hearth[2],f=T.hearth[0];box(d.x-t,d.x+t,0,9,-Z,d.z-d.w/2);box(d.x-t,d.x+t,0,9,d.z+d.w/2,Z);box(d.x-t,d.x+t,d.h,9,d.z-d.w/2,d.z+d.w/2);
      box(d.x+t,f,1.25,9,hz-1.15,hz+1.15);box(d.x+t,f,0,1.25,hz-.8,hz+.8);}
    // the store's door, hung shut in the hearth wall: the strongbox is behind it
    {const d=T.doors[0];intDoorAt(sc_,SOL,rx(d.x),rz(d.z),0,0,0x2e4a30,{w:d.w-.04,h:d.h-.04});}
    // the shop's strongbox (S155) in the store, between the crock shelves and the apothecary's bed, out of the walk to the sacks
    {const bx=rx(-3.6),bz=rz(-1.1);const bg=new THREE.Group();const shell=buildChestShell(bg,.6,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=Math.PI/2;sc_.add(bg);
      SOL.push({x0:bx-.28,x1:bx+.28,z0:bz-.32,z1:bz+.32,y0:0,y1:.5});FOOTHOLDS.push({x0:bx-.28,x1:bx+.28,z0:bz-.32,z1:bz+.32,y:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day beyond every window and the open half door: one mesh of planes outside them, by the hour
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),P=[];
      const RY={front:Math.PI,back:0,left:Math.PI/2,right:-Math.PI/2},NO={front:[0,1],back:[0,-1],left:[-1,0],right:[1,0]};
      const out=(f,x,y,z,w,h)=>{const g=new THREE.PlaneGeometry(w+.2,h+.2).toNonIndexed();g.rotateY(RY[f]);const n=NO[f];g.translate(rx(x+n[0]*.08),ry(y+h/2),rz(z+n[1]*.08));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.face,q.face==='left'?-T.w/2:q.face==='right'?T.w/2:q.x,q.y,q.z,q.w,q.h);out('front',dr.x,0,dr.z,dr.w,dr.h);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    kitDaylight(sc_,[{x:rx(dr.x),y:dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}],.4);
    // the light: the fire on the hearth, the lantern from the shop's collar, the furnace's door glowing under the still
    const KA=kitRoomAir(sc_,.45);
    {const l=new THREE.PointLight(0xff6a20,1.5*KA.fire,7);l.position.set(rx(T.fire[0]+.6),ry(T.fire[1]+.3),rz(T.fire[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.2*KA.lamp,7);l.position.set(rx(T.lantern[0]),ry(T.lantern[1]-.15),rz(T.lantern[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xff8a40,.6*KA.fire,3);l.position.set(rx(T.glow[0]),ry(T.glow[1]),rz(T.glow[2]));sc_.add(l);}
    // the apothecary behind the counter, facing across it to the door's side
    const npc={x:rx(T.counter.x1+.35),z:rz(.2)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=-Math.PI/2;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1865 (card F9; Michael's A on #303 and on the kit in every interior; OG-043) — on the new look an Aurennais smithy that stands as
  // rooms.js's smithy (lot.kit.smithy, the Roman house of 7.2 by 6 m with its arcade) opens on the smith's shop (PKIT.au.smithy, Session
  // 931) inside the street's own shell: the forge of plastered masonry in the back left corner, its lip of blue tile, its sooted hood into
  // the flue; the two goatskin bellows and the apprentice's stool; the anvil on its block of limestone, the quench trough by the left wall;
  // the rail of tongs and hammers and the bench with its vice on the right; charcoal in baskets, iron bars by the door; the cedar joists
  // and the brass lamp. Through the door, the stall of wares and the trough under the arcade. Drawn in metres and moved into the room's
  // frame as the forge's is. The smith stands behind the anvil on the hearth's side, facing the door; the forge you work at is smithForge's.
  function kitAurSmithy(house){return !!(house&&house.type==='weapon'&&house.kit&&house.kit.kind==='aurhouse'&&house.kit.smithy&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.smithy);}
  function buildKitAurSmithy(house){
    const k=house.kit,T=PKIT.au.smithy({shell:k.shell,house:k.o},PKIT.stream(house.id+':aursmithy')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._aurSmithy=T;
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(Z-.9).toFixed(3);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,+(dr.h-dr.w/2).toFixed(3)];sc_.add(E);} /* the arched door's leaf, as the flat's */
    // the solids are the prototype's boxes; the stool's, the baskets' and the bench's tops are footholds (not the hearth's fire, the
    // trough's water, the anvil's face, nor the bellows, the vice or the iron stock)
    const FOOT=['stool','basket','bench'];
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)};SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the hood over the hearth, from 1.9 m to the ceiling, so a jump onto the hearth meets it
    {const H=T.hearth;SOL.push({x0:rx(H.x0),x1:rx(H.x1+.05),z0:rz(H.z0),z1:rz(H.z1+.05),y0:ry(T.hood.y0),y1:ry(T.hood.y1)});}
    // the shop's strongbox (S155) in the back right corner under the rail of tongs, in the smith's sight across the anvil
    {const bx=rx(X-.4),bz=rz(-Z+.4);const bg=new THREE.Group();const shell=buildChestShell(bg,.6,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=-Math.PI/2;sc_.add(bg);
      SOL.push({x0:bx-.28,x1:bx+.28,z0:bz-.32,z1:bz+.32,y0:0,y1:.5});FOOTHOLDS.push({x0:bx-.28,x1:bx+.28,z0:bz-.32,z1:bz+.32,y:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day: one box round the house, 20 m out, facing in (beyond the door, the arcade and every window), and the street's flags under it, by the hour
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,S=Math.max(W,D)+40,g=new THREE.BoxGeometry(S,40,S);g.translate(X,20-.3,Z);
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:day,side:THREE.BackSide,fog:false}));m.userData.daylight=true;sc_.add(m);
      const f=new THREE.Mesh(new THREE.PlaneGeometry(S,S).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(0x9a8c74).multiplyScalar(.25+.6*dayK),fog:false}));f.position.set(X,-.3,Z);sc_.add(f);}
    kitDaylight(sc_,[{x:rx(dr.x),y:1.4,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}],.4);
    // the light: the forge's fire under the hood, the brass lamp from the joists, and the day through the door
    const KA=kitRoomAir(sc_,.4);
    {const l=new THREE.PointLight(0xff6a20,1.8*KA.fire,7);l.position.set(rx(T.fire[0]+.4),ry(T.fire[1]+.35),rz(T.fire[2]+.3));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.1*KA.lamp,8);l.position.set(rx(T.lamp[0]),ry(T.lamp[1]-.12),rz(T.lamp[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xe8eef8,.1+.9*dayK,7);l.position.set(rx(dr.x),2.2,D-.6);l.userData.daylight=true;sc_.add(l);}
    // the smith behind the anvil, between it and the hearth, facing the door across it
    const npc={x:rx(T.anvil.x),z:rz(T.anvil.z-.6)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1894 (card F9; Michael's A on #303 and on the kit in every interior; OG-043, OG-114, OG-133) — on the new look an Aurennais apothecary
  // that stands as rooms.js's (lot.kit.apothecary, the smithy's Roman house of 7.2 by 6 m with its arcade) opens on the shop of glass and
  // glazed jars (PKIT.au.apothecary, Session 938) inside the street's own shell: the tiled counter across the shop with the brass scales on
  // its marble top, the bench for those who wait by the front wall, the back wall of albarelli; behind the counter the four steps (the
  // worktable, the bronze mortar on its block, the glass alembic on its tiled furnace in the back right corner under the hood into the
  // flue, the bench of phials down the right wall); the cedar joists and the brass lamp; under the arcade the stall of jars and herbs.
  // Drawn in metres and moved into the room's frame as the smithy is. The apothecary stands behind the counter, facing the door across it.
  function kitAurApothecary(house){return !!(house&&house.type==='potion'&&house.kit&&house.kit.kind==='aurhouse'&&house.kit.apothecary&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.apothecary);}
  function buildKitAurApothecary(house){
    const k=house.kit,T=PKIT.au.apothecary({shell:k.shell,house:k.o},PKIT.stream(house.id+':aurapo')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._aurApothecary=T;
    /* you arrive 0.9 m inside the door, facing the counter's front */
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(Z-.9).toFixed(3);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,+(dr.h-dr.w/2).toFixed(3)];sc_.add(E);} /* the arched door's leaf, as the smithy's */
    // the solids are the prototype's boxes (the counter, the waiting bench, the shelves of jars, the table, the mortar, the furnace, the
    // receiver's stand, the bench of phials and the shelf over it); the waiting bench's and the bench of phials' tops are footholds (not
    // the counter's scales, the furnace's still nor the table's work)
    const FOOT=['mastaba','bench'];
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)};SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the hood over the furnace, from 1.9 m to the ceiling, so a jump onto the furnace meets it
    {const H=T.furnace;SOL.push({x0:rx(H.x0),x1:rx(H.x1),z0:rz(H.z0),z1:rz(H.z1),y0:ry(T.hood.y0),y1:ry(T.hood.y1)});}
    // the shop's strongbox (S155) against the back wall between the back window and the receiver's stand, past the worktable's end
    {const bx=rx(1.25),bz=rz(-Z+.35);const bg=new THREE.Group();const shell=buildChestShell(bg,.6,0x4a3018);bg.position.set(bx,0,bz);sc_.add(bg);
      SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:0,y1:.5});FOOTHOLDS.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day: one box round the house, 20 m out, facing in (beyond the door, the arcade and every window), and the street's flags under it, by the hour
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,S=Math.max(W,D)+40,g=new THREE.BoxGeometry(S,40,S);g.translate(X,20-.3,Z);
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:day,side:THREE.BackSide,fog:false}));m.userData.daylight=true;sc_.add(m);
      const f=new THREE.Mesh(new THREE.PlaneGeometry(S,S).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(0x9a8c74).multiplyScalar(.25+.6*dayK),fog:false}));f.position.set(X,-.3,Z);sc_.add(f);}
    kitDaylight(sc_,[{x:rx(dr.x),y:1.4,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}],.4);
    // the light: the furnace's fire door, the brass lamp over the customers' side, and the day through the door
    const KA=kitRoomAir(sc_,.4);
    {const l=new THREE.PointLight(0xff7a30,1.2*KA.fire,6);l.position.set(rx(T.glow[0]),ry(T.glow[1]+.2),rz(T.glow[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.1*KA.lamp,8);l.position.set(rx(T.lamp[0]),ry(T.lamp[1]-.12),rz(T.lamp[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xe8eef8,.1+.9*dayK,7);l.position.set(rx(dr.x),2.2,D-.6);l.userData.daylight=true;sc_.add(l);}
    // the apothecary behind the counter's left end, before the wall of jars and beside the mortar, out of the walk behind the counter;
    // facing the door across it
    const npc={x:rx(-2.25),z:rz(T.counter.z0-.45)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1475 (card F9; Michael's C on #744, A on #303; OG-115, OG-114) — on the new look a Gatelands farm's barn (its record S1475's, in
  // buildFarm) is the barn's own rooms inside (PKIT.gl.barn, rooms.js's Session 1198), in the farmstead barn's black-doored shell: below,
  // the cart bay behind the arch (the plough, the harrow, the seed sacks, the scythe and the flail) and through a board partition the
  // stable (two stalls facing the back wall under the manger and rack, the corn bin and the harness); up a straight stair of 16 risers
  // on the west gable, the loft open to the couples (collared at 6.6 m), the hay by the pitching door, the grain in sacks and a chest.
  // Drawn in metres and moved into the room's frame as the farmhouse's is. You come in by the doorway the record names.
  // S1905 (card F9; Michael's A on #475 and on the kit in every interior; OG-114, OG-070) — the room over the market house (PKIT.gl.marketRoom,
  // rooms.js's Session 1188 copied as it stands) inside the town's own shell (its stream, house.kit.shell): the town's room, its long table
  // under two rings of candles, the hearth, the press, the sideboard and the pegs; through the partition the clerk of the market's room,
  // the desk, the press of the standard measures, the strongbox and the board of the tolls. The house's stair door is on its east end, so
  // the room is turned a quarter in the room's frame: the east wall is the frame's front (z = D, where every room's door is), the front
  // wall its x = 0, the west end its z = 0. In the house's own metres a point (x, z) is (Z - z, X + x) here. Nobody keeps it.
  // S1912 — the market house's outside stair as one world platform: its box the flight's and the landing's in the world, and inside() the
  // point taken into the house's frame (the market's c, s), its height the top of the step under it (18 risers of St.rise up the east
  // face from the foot, St.tread each) or the landing's. Tagged market:<site>, dropped with the town (disposeSettlement).
  function marketStairPlat(id,X0,Z0,y0,c,s,St){const La=St.landing,lx0=La.x0,lx1=La.x1,lz0=La.z0,lz1=St.foot[1],xs=[],zs=[];
    for(const lx of [lx0,lx1])for(const lz of [lz0,lz1]){xs.push(X0+lx*c+lz*s);zs.push(Z0-lx*s+lz*c);}
    return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y:y0+La.y,market:id,
      inside(wx,wz){const dx=wx-X0,dz=wz-Z0,lx=dx*c-dz*s,lz=dx*s+dz*c;if(lx<lx0||lx>lx1||lz<lz0||lz>lz1)return false;
        if(lz<=La.z1){this.y=y0+La.y;return true;}const i=Math.min(St.risers-1,Math.max(1,Math.floor((lz1-lz)/St.tread)+1));this.y=y0+i*St.rise;return true;}};}
  function kitMarketRoom(house){return !!(house&&house.type==='market'&&house.kit&&house.kit.kind==='market'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.marketRoom);}
  function buildKitMarketRoom(house){
    const T=PKIT.gl.marketRoom({shell:house.kit.shell},PKIT.stream(house.id+':room')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*Z,D=2*X;
    const qx=(x,z)=>Z-z,qz=(x,z)=>X+x,ry=y=>y-F0,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil-F0).toFixed(3);house._exitD=.8;house._exitW=.5;house._exitX=+qx(0,dr.z).toFixed(3);house._marketRoom=T;
    house._arriveX=house._exitX;house._arriveZ=+(D-1.0).toFixed(3);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.rotation.y=-Math.PI/2;T.group.position.set(Z,-F0,X);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(house._exitX,0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    const fr=q=>({x0:qx(0,q.z1),x1:qx(0,q.z0),z0:qz(q.x0,0),z1:qz(q.x1,0),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)});
    // the solids are the prototype's boxes; the benches', the chairs', the stool's, the table's, the sideboard's, the desk's and the strongbox's tops are
    // footholds (not the partition, the breast, the leaves, the presses)
    const FOOT=['bench','chair','stool','table','sideboard','desk','chest'];
    for(const q of T.boxes){const b=fr(q);SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    house._marketPaths=T.paths.map(P=>P.map(([x,z])=>[qx(x,z),qz(x,z)]));
    // the day beyond every window upstairs and the open stair door: one mesh of planes outside them, by the hour
    const hd=T.d/2+.08,hw=T.w/2+.08,FACE={front:{x:qx(0,hd),r:Math.PI/2,nx:1,nz:0},back:{x:qx(0,-hd),r:-Math.PI/2,nx:-1,nz:0},left:{z:qz(-hw,0),r:0,nx:0,nz:1},right:{z:qz(hw,0),r:Math.PI,nx:0,nz:-1}};
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),P=[];
      const out=(f,x,z,y,w,h)=>{const A=FACE[f],g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(A.r);g.translate(A.x!=null?A.x:qx(0,z),ry(y+h/2),A.z!=null?A.z:qz(x,0));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.face,q.x,q.z,q.y,q.w,q.h);out('right',dr.x,dr.z,F0,dr.w,dr.h);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // and the day in through the stair door and six of the nine windows (the middle two of the front and of the back, the west end's two)
    kitDaylight(sc_,[{x:house._exitX,y:dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h},...T.windows.filter(q=>q.face==='left'||Math.abs(Math.abs(q.x)-2.8)<.01).map(q=>{const A=FACE[q.face];
      return {x:A.x!=null?A.x:qx(0,q.z),y:ry(q.y+q.h*.7),z:A.z!=null?A.z:qz(q.x,0),nx:A.nx,nz:A.nz,w:q.w,h:q.h};})],.4);
    // the light: the hall's fire, the two rings of candles over the table and the clerk's candle
    const KA=kitRoomAir(sc_,.4),P3=([x,y,z])=>[qx(x,z),ry(y),qz(x,z)];
    {const [x,y,z]=P3(T.fire),l=new THREE.PointLight(0xff8a3a,1.2*KA.fire,6);l.position.set(x,y+.3,z);sc_.add(l);}
    for(const p of T.rings){const [x,y,z]=P3(p),l=new THREE.PointLight(0xffc070,.9*KA.lamp,8);l.position.set(x,y+.1,z);sc_.add(l);}
    {const [x,y,z]=P3(T.candle),l=new THREE.PointLight(0xffc070,.5*KA.lamp,4);l.position.set(x,y+.05,z);sc_.add(l);}
    return sc_;
  }
  function kitBarn(house){return !!(house&&house.type==='barn'&&house.kit&&house.kit.kind==='barn'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.barn);}
  function buildKitBarn(house){
    const T=PKIT.gl.barn({},PKIT.stream(house.id+':barn')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3)),dr=T.doors[house.kit.door||0]||T.doors[0];
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(6.6-.14-F0).toFixed(3);house._exitD=.8;house._exitW=Math.min(1.4,dr.w/2);house._exitX=+rx(dr.x).toFixed(3);house._barn=T;
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(Z-1.1).toFixed(3);
    // S1488 — from the stable door you face down the passage to the partition's doorway, the bay and the stair beyond it (straight in, a
    // stall's heel post stood 0.9 m before the eye); from the cart arch, straight in up the bay
    house._arriveYaw=dr.kind==='plank'?+Math.atan2(-(rx(T.part.x)-house._arriveX),-(rz((T.doorIn.z0+T.doorIn.z1)/2)-house._arriveZ)).toFixed(4):null;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    const fr=(q,y0,y1)=>({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0,y1});
    const foot=b=>FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});
    // the solids are the prototype's boxes on both floors; the low things' tops are footholds (the manger, the corn bin, a sack, the hay,
    // the chest), the partition, the stalls' boards and posts, the pegs, the leaf, the rack, the plough and the harrow are not. The
    // well's rail is drawn from the rail's own line below
    const TALL=['partition','stall','post','peg','leaf','rack','plough','harrow','wellrail'];
    for(const q of T.boxes){if(q.tag==='wellrail')continue;const f=FL[q.fl||0],b=fr(q,Math.max(f,ry(q.y0)),ry(q.y1));SOL.push(b);if(!TALL.includes(q.tag))foot(b);}
    // the stair's 15 treads (the 16th riser is the loft's floor), each a solid of its own thickness and a foothold; the rail round the well
    for(const q of T.steps){const b=fr(q,ry(q.y)-.22,ry(q.y));SOL.push(b);foot(b);}
    for(const q of T.rail)SOL.push(q.x!=null?fr({x0:q.x-.03,x1:q.x+.06,z0:q.z0,z1:q.z1},FL[1],ry(q.y)):fr({x0:q.x0,x1:q.x1,z0:q.z,z1:q.z+.07},FL[1],ry(q.y)));
    // the loft's floor: the prototype's three slabs round the stair's well
    for(const q of T.slabs)FOOTHOLDS.push({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y:FL[1]});
    // the day beyond every slit and window, the pitching door on the hoist's gable and both doorways on the yard: one mesh of planes outside them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hd=T.d/2+.08,hw=T.w/2+.08;
      const P=[],out=(q)=>{const g=new THREE.PlaneGeometry(q.w+.1,q.h+.1).toNonIndexed(),f=q.face;g.rotateY(f==='front'?Math.PI:f==='back'?0:f==='left'?Math.PI/2:-Math.PI/2);
        g.translate(f==='left'?rx(-hw):f==='right'?rx(hw):rx(q.x),ry(q.y+q.h/2),f==='front'?rz(hd):f==='back'?rz(-hd):rz(q.z));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q);for(const q of T.doors)out({...q,y:F0});
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // and the day in through the big openings (S1490): both doorways on the yard and the pitching door, at 0.4 (the stable door's
    // spot stands a metre from the partition's boards, which at the full share read 96 from the arrival); the slits, 0.16 m wide, light
    // only themselves
    kitDaylight(sc_,[...T.doors.map(q=>({...q,y:F0})),...T.windows].filter(q=>q.w*q.h>=.5).map(q=>{const f=q.face||'front',fb=f==='front'||f==='back';
      return {x:fb?rx(q.x):f==='right'?W:0,y:ry(q.y+q.h*.7),z:fb?(f==='front'?D:0):rz(q.z||0),nx:fb?0:f==='right'?-1:1,nz:fb?(f==='front'?-1:1):0,w:q.w,h:q.h};}),.4);
    // the light: the three lanterns (the bay's and the stable's under the loft, the loft's from the collars) and the room's air
    const KA=kitRoomAir(sc_,.4);
    for(const p of T.lamps){const l=new THREE.PointLight(0xffaa44,1.0*KA.lamp,8);l.position.set(rx(p[0]),ry(p[1]),rz(p[2]));sc_.add(l);}
    return sc_;
  }
  // S1425 (card F9, Michael's A on #318 and #329; OG-115) — on the new look the courtyard house of an Aurennais town's better quarter
  // (lot.kit.kind 'aurcourt', S1419) is its own rooms inside (PKIT.au.courtyardHouse, rooms.js's Session 899): the street's own shell
  // (its stream keyed by the town and the lot), four ranges two storeys high round the arcaded court, the fountain and the four orange
  // trees open to the sky. Below: the vestibule, the store, the kitchen, the stair hall and its loom, the dining room and the hall across
  // the back; up the stair of 16 risers: the bedroom across the back, the guest room, the children's room, the linen press and the
  // study. Drawn in metres and moved into the room's frame as the tavern is (nothing scaled). The bed across the back upstairs is the
  // resident's, head to the wall (-z); the home's chest stands by the same wall.
  function kitCourtHouse(house){return !!(house&&house.type==='home'&&house.kit&&house.kit.kind==='aurcourt'&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.courtyardHouse);}
  function buildKitCourtHouse(house){
    const wall=Math.floor(PKIT.stream(house.kit.shell)()*PKIT.au.AUR.walls.length); /* the street's wall colour: the shell's first draw */
    const T=PKIT.au.courtyardHouse({shell:house.kit.shell,wall},PKIT.stream(house.id+':courthouse')),sh=T.sh,X=sh.A,Z=sh.A,F0=T.floors[0],W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3));
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(sh.top-F0).toFixed(3);house._exitD=.8;house._exitW=1.3;house._exitX=+rx(T.door.x).toFixed(3);house._courtHouse=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-T.door.w/2).toFixed(3)];sc_.add(E);} /* the street door's leaf, as the coaching inn's records it */
    const box=(q,foot)=>{const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};SOL.push(b);if(foot)FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});return b;};
    // the shell's solids: every wall of both storeys cut at its doors, the arcade's piers, the stair's treads and landing (their tops
    // the footholds), the rail round the well, the gallery's balustrade and columns upstairs, the fountain and the trees' pots
    for(const q of sh.solids)box(q,q.tag==='stair');
    // the rooms' boxes: a bench or a stool stands from its floor to the step (you step up onto it), a bed to its tick and blanket (0.55,
    // so it stops you), a low table from its floor; a box's top is a foothold, except the tall and thin ones and the door's leaf
    const TALL=['leaf','loom','plates','books','press','lectern','toyhorse','dresser'];
    for(const q of T.boxes){const b=box(q,false),f=FL[q.fl];
      if(['bench','stool'].includes(q.tag)){b.y0=f;b.y1=f+STEP_UP;}else if(q.tag==='bed')b.y1=f+.55;else if(q.tag==='lowtable')b.y0=f;
      if(!TALL.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the upper floor: the four ranges and the gallery over the arcade, to the court's kerb (the shell's Rg less 0.13), open over the
    // stair's well; the court open to the sky
    {const B=sh.Rg-.13,A=sh.A,w=sh.well,hole={x0:rx(w.x0),x1:rx(w.x1),z0:rz(w.z0),z1:rz(w.z1)};
      for(const [x0,x1,z0,z1] of [[-A,A,B,A],[-A,A,-A,-B],[-A,-B,-B,B],[B,A,-B,B]])FOOTHOLDS.push({x0:rx(x0),x1:rx(x1),z0:rz(z0),z1:rz(z1),y:FL[1],hole});
      // and the roof's underside over the upper rooms, sloping up from the gallery's eaves to the street walls, as each range's head
      // room (a foothold's underside is the ceiling, headCeil): the corners take the lower of the two
      const E0=sh.Rg-.35,u=d=>+(ry(sh.under(d,0))+.16).toFixed(3);
      FOOTHOLDS.push({x0:0,x1:W,z0:rz(E0),z1:D,axis:'z',y0:u(E0),y1:u(A),y:u(A)},{x0:0,x1:W,z0:0,z1:rz(-E0),axis:'z',y0:u(A),y1:u(E0),y:u(A)},
        {x0:rx(E0),x1:W,z0:0,z1:D,axis:'x',y0:u(E0),y1:u(A),y:u(A)},{x0:0,x1:rx(-E0),z0:0,z1:D,axis:'x',y0:u(A),y1:u(E0),y:u(A)});}
    // the bed across the back upstairs is the resident's (the sleeper lies in it, head to -z)
    {const b=T.beds.find(b=>b.fl===1&&b.z0<-sh.A+.01),x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:FL[1],owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest: in the bedroom by the back wall, east of the bed's own chest, under the window's sill
    {const bx=rx(3.7),bz=rz(-sh.A+.32),bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x6a4a2c);bg.position.set(bx,FL[1],bz);sc_.add(bg);SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:FL[1],y1:FL[1]+.5});
      INT_BOX={x:bx,z:bz,y:FL[1],lid:shell.lid,g:bg,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the store's flags, between the sacks and the way in
    if(hasCellar(house)){const hx=rx(-4.4),hz=rz(4.5);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the street door and the outer windows of both storeys (beyond the lattices on the street), and the sky over the
    // court and the roof, by the hour: one mesh of planes
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),h=sh.w/2,O=sh.outer,Fs=[sh.yW,sh.F1];
      const P=[],out=(x,y,z,w,ht,a)=>{const g=new THREE.PlaneGeometry(w+.1,ht+.1).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+ht/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      for(const s of [0,1]){for(const q of O.front[s])out(q.at,Fs[s]+q.y,h+(s?.6:.08),q.w,q.h,Math.PI);for(const q of O.back[s])out(-q.at,Fs[s]+q.y,-h-.08,q.w,q.h,0);
        for(const q of O.side[s]){out(h+.08,Fs[s]+q.y,q.at,q.w,q.h,-Math.PI/2);out(-h-.08,Fs[s]+q.y,q.at,q.w,q.h,Math.PI/2);}}
      {const g=new THREE.PlaneGeometry(sh.w+30,sh.w+30).toNonIndexed();g.rotateX(Math.PI/2);g.translate(X,ry(sh.top+.4),Z);P.push(g.attributes.position.array);g.dispose();} /* the sky, facing down */
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the light: the day down into the court by the hour; a lantern's light in each room but the linen press (the hall's two as one),
    // the kitchen's braziers, and the room's warmth
    const KA=kitRoomAir(sc_,.45);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i,d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(X,FL[1]+1.4,Z,0xe8eef8,.15+1.1*dayK,13);
    for(const [k,R] of Object.entries(T.rooms)){if(k==='linen')continue;L(rx((R.x0+R.x1)/2),FL[R.fl]+2.0,rz((R.z0+R.z1)/2),0xffaa44,(k==='hall'||k==='bedroom'?.9:.6)*KA.lamp,k==='hall'||k==='bedroom'?9:6);}
    {const b=T.braziers[1];L(rx(b[0]),ry(b[1]+.5),rz(b[2]-.4),0xff6a20,1.0*KA.fire,5);}
    // the resident, in the hall across the back where the way from the door ends, facing the court
    const npc={x:rx(0),z:rz(-4.9)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};
      if(homeAsleepNow(house))laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1831 (card F9, Michael's A on #318; OG-115) — on the new look a two-storey flat-roofed Aurennais street home (lot.kit.kind 'aurhouse',
  // PKIT.au.lot's 'flat' with two storeys, S1287), 6.4 by 6.0 m or more, is the flat over the dyer's shop inside (PKIT.au.home, rooms.js's
  // Session 891 laid to the street's lots in Session 1802): the street's own shell (its options and its stream, so its wall, its door and
  // the door's side are the street's), the shop below, the stair of 16 risers to the flat, the steep stair up through the hatch to the roof
  // terrace under its pergola. Drawn in metres and moved into the room's frame as the courtyard house is (nothing scaled). The bed upstairs
  // is the resident's, head to the back wall (-z); the home's chest is the one at its foot. The dyer keeps the shop, behind the counter.
  // S1975: the two-storey Roman (tiled) home too (PKIT.au.lot's 'tile' with two true), the same shop and flat round its door in the middle,
  // the flat under a ceiling of cedar boards (T.roof false): no roof stair, hatch or terrace, and the room's height is the boards'.
  // S1979: the shallow lots too, 5.0 m deep or more (the bed's head nearer the back wall so its chest clears the divan), and the Roman home
  // down to 6.1 m wide (the table and its rug 0.5 m east of the bed); the flat-roofed one stays at 6.4 m, the width its roof stair needs.
  function kitAurHome(house){const o=house&&house.kit&&house.kit.o;return !!(house&&house.type==='home'&&house.kit&&house.kit.kind==='aurhouse'&&house.kit.shell&&o&&(o.kind==='flat'||o.kind==='tile' /* S1975: the two-storey Roman home */)&&o.two&&o.w>=(o.kind==='tile'?6.1:6.4)&&o.d>=5.0 /* S1979: the shallow lots, down to 5.0 m deep, and the Roman home down to 6.1 m wide */&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.home);}
  function buildKitAurHome(house){
    const k=house.kit,T=PKIT.au.home({w:k.o.w,d:k.o.d,shell:k.shell,house:k.o},PKIT.stream(house.id+':aurhome')),I=T.inner,X=I.x1,Z=I.z1,W=2*X,D=2*Z,F0=T.floors[0];
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3)),ds=T.door.x<0?-1:1,U=u=>-ds*u;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.roof?FL[2]+3.5:T.ceil[1]+.18-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._aurHome=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-T.door.w/2).toFixed(3)];sc_.add(E);} /* the street door's leaf, as the courtyard house records it */
    const box=(q,foot)=>{const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};SOL.push(b);if(foot)FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});return b;};
    // the room's boxes: the stair's treads and landing, the stool and the furniture of both floors, their tops footholds (a bed to its tick
    // and blanket, 0.55, so it stops you); the shelves, the hung cloths, the door's leaf, the rails and the line's posts are not stood on.
    // The roof stair is one box in the prototype: here its ten treads, footholds only. Its going is 0.13 m (a stepladder's), so a tread two
    // ahead is within the walker's 0.3 m and would stop you if it were solid; you climb it as a ladder, its treads under your feet
    const NOFOOT=['shelves','cloths','leaf','wellrail','linepost'];
    for(const q of T.boxes){if(q.tag==='roofstair')continue;const b=box(q,false);if(q.tag==='bed')b.y1=FL[1]+.55;if(!NOFOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    if(T.roofStair){const RS=T.roofStair,gg=(RS.x1-RS.x0)/RS.n;for(let i=1;i<=RS.n;i++)FOOTHOLDS.push({x0:rx(RS.x1-(i+.5)*gg),x1:rx(RS.x1-(i-.5)*gg),z0:rz(RS.z0),z1:rz(RS.z1),y:+(FL[1]+i*RS.rise).toFixed(3)});}
    // the upper floor over the shop, open over the stair's well; the roof over the flat, open at the hatch (each one's underside the head room below)
    {const w=T.well,h=T.hatch,hole=q=>({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1)});
      FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y:FL[1],hole:hole(w)});if(h)FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y:FL[2],hole:hole(h)});}
    // the bed upstairs is the resident's (the sleeper lies in it, head to -z)
    {const b=T.bed,x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:FL[1],owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest: the cedar chest at the bed's foot (drawn in the room, so it has no lid of its own to lift)
    {const q=T.boxes.find(q=>q.tag==='chest');INT_BOX={x:rx((q.x0+q.x1)/2),z:rz((q.z0+q.z1)/2),y:FL[1],lid:null,g:null,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the shop's flags on the door's side, between the jars and the hung cloths
    if(hasCellar(house)){const hx=rx(U(-(X-1.0))),hz=rz(Z-2.2);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day: one box round the house, 20 m out, facing in (beyond the door, every window and the terrace's parapet), and the street's
    // flags under it, by the hour
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,S=Math.max(W,D)+40,g=new THREE.BoxGeometry(S,40,S);g.translate(X,20-.3,Z);
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:day,side:THREE.BackSide,fog:false}));m.userData.daylight=true;sc_.add(m);
      const f=new THREE.Mesh(new THREE.PlaneGeometry(S,S).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(0x9a8c74).multiplyScalar(.25+.6*dayK),fog:false}));f.position.set(X,-.25,Z);sc_.add(f);}
    kitDaylight(sc_,[{x:rx(T.door.x),y:1.5,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}],.4);
    // the light: the brass lamp on the counter, the lantern from the flat's ceiling, the kitchen's braziers, the day on the terrace and
    // down through the hatch, and the room's warmth
    const KA=kitRoomAir(sc_,.45);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i,d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(rx(T.lamp0[0]),ry(T.lamp0[1])+.2,rz(T.lamp0[2]),0xffaa44,.7*KA.lamp,6);
    L(rx(T.lamp[0]),ry(T.lamp[1]),rz(T.lamp[2]),0xffaa44,.9*KA.lamp,8);
    {const b=T.braziers[0];L(rx(b[0])-.4,ry(b[1])+.5,rz(b[2]),0xff6a20,1.0*KA.fire,5);}
    {const l=L(X,FL[2]+4,Z,0xe8eef8,.15+1.4*dayK,16);l.userData.daylight=true;}
    // the dyer, in the shop behind the counter beside the stool, facing the door's side
    const npc={x:rx(U(X-.82)),z:rz(.6)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=ds*Math.PI/2;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};
      if(homeAsleepNow(house))laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1968 (card F9, OG-115; #318 A, the flat's room brought down to one storey) — on the new look a one-storey flat-roofed Aurennais street
  // home (PKIT.au.lot's 'flat' with two false, about one home in three) is the one room of PKIT.au.homeOne (rooms.js's aurenneHomeOne): the
  // street's own shell (its options and its stream, so its wall, its door's side, its dome, pergola and outside stair are the street's), the
  // divan, the bed and its chest, the cooking bench, and, unless the house has its outside stair, the steep stair up through the hatch to the
  // terrace. Moved into the room's frame as the flat is (nothing scaled). The bed is the resident's, head to the back wall (-z); the home's
  // chest is the one at its foot. The resident stands at the cooking bench. S1972: the one-storey Roman (tiled) home too (PKIT.au.lot's 'tile'
  // with two false, about one home in five; 5.4 by 5.0 m or more, as the lot's fit makes them): the same room round its door in the middle, under a
  // ceiling of cedar boards, no roof to stand on.
  function kitAurHomeOne(house){const o=house&&house.kit&&house.kit.o;return !!(house&&house.type==='home'&&house.kit&&house.kit.kind==='aurhouse'&&house.kit.shell&&o&&!o.two&&(o.kind==='flat'?o.w>=6.1&&o.d>=5.0 /* S1979: the flat-roofed home down to 6.1 by 5.0 m */:o.kind==='tile'&&o.w>=5.4&&o.d>=5.0 /* S1972: the lot's fit takes an arcaded Roman house down to 5.4 by 5.0 */)&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.homeOne);}
  function buildKitAurHomeOne(house){
    const k=house.kit,T=PKIT.au.homeOne({w:k.o.w,d:k.o.d,shell:k.shell,house:k.o},PKIT.stream(house.id+':aurhome1')),I=T.inner,X=I.x1,Z=I.z1,W=2*X,D=2*Z,F0=T.floors[0];
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3));
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.roof?FL[1]+3.5:T.ceil+.18-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._aurHomeOne=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-T.door.w/2).toFixed(3)];sc_.add(E);}
    const box=q=>{const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};SOL.push(b);return b;};
    // the room's boxes and the terrace's, their tops footholds (a bed to its tick and blanket, 0.55, so it stops you); the door's leaf and
    // the line's posts are not stood on. The roof stair, as the flat's: its twelve treads footholds only, climbed as a ladder
    const NOFOOT=['leaf','linepost'];
    for(const q of T.boxes){if(q.tag==='roofstair')continue;const b=box(q);if(q.tag==='bed')b.y1=.55;if(!NOFOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    if(T.roofStair){const RS=T.roofStair,gg=(RS.x1-RS.x0)/RS.n;for(let i=1;i<=RS.n;i++)FOOTHOLDS.push({x0:rx(RS.x0+(i-.5)*gg),x1:rx(RS.x0+(i+.5)*gg),z0:rz(RS.z0),z1:rz(RS.z1),y:+(i*RS.rise).toFixed(3)});}
    // the roof over the room, open at the hatch if it has one (its underside the head room below)
    if(T.roof){const h=T.hatch;FOOTHOLDS.push(h?{x0:0,x1:W,z0:0,z1:D,y:FL[1],hole:{x0:rx(h.x0),x1:rx(h.x1),z0:rz(h.z0),z1:rz(h.z1)}}:{x0:0,x1:W,z0:0,z1:D,y:FL[1]});}
    // the bed is the resident's (the sleeper lies in it, head to -z); the home's chest is the cedar chest at its foot (no lid of its own)
    {const b=T.bed,x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:0,owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    {const q=T.chest;INT_BOX={x:rx((q.x0+q.x1)/2),z:rz((q.z0+q.z1)/2),y:0,lid:null,g:null,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the flags in the room's middle, behind the walk in from the door
    if(hasCellar(house)){const hx=rx(0),hz=rz(-.2);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day: one box round the house, 20 m out, facing in, and the street's flags under it, by the hour (the flat's)
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,S=Math.max(W,D)+40,g=new THREE.BoxGeometry(S,40,S);g.translate(X,20-.3,Z);
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:day,side:THREE.BackSide,fog:false}));m.userData.daylight=true;sc_.add(m);
      const f=new THREE.Mesh(new THREE.PlaneGeometry(S,S).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(0x9a8c74).multiplyScalar(.25+.6*dayK),fog:false}));f.position.set(X,-.25,Z);sc_.add(f);}
    kitDaylight(sc_,[{x:rx(T.door.x),y:1.5,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}],.4);
    // the light: the lantern from the ceiling, the first brazier, the day over the terrace, and the room's warmth
    const KA=kitRoomAir(sc_,.45);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i,d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(rx(T.lamp[0]),ry(T.lamp[1]),rz(T.lamp[2]),0xffaa44,1.0*KA.lamp,8);
    if(T.braziers.length){const b=T.braziers[0];L(rx(b[0])-.4,ry(b[1])+.5,rz(b[2]),0xff6a20,1.0*KA.fire,5);}
    {const l=L(X,FL[1]+4,Z,0xe8eef8,.15+1.4*dayK,16);l.userData.daylight=true;}
    // the resident at the cooking bench, facing it (+x)
    const kt=T.kitchen,npc={x:rx(kt.x0-.45),z:rz(Math.min(kt.z0+1.15,(kt.z0+kt.z1)/2))};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI/2;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};
      if(homeAsleepNow(house))laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1765 (card F8, Michael's A on #1026) — a ruined tower house's cellar (PKIT.places.towercellar, places.js's gatelandsTowerHouse below
  // ground): down the stair from the hall's hatch, the cellar under its flags and two beams with the band's store, west through the broken
  // wall along the souterrain, 16.6 m under lintels, to the pit's stair and up into the day. Drawn in the tower house's frame and moved into
  // the room's (the cellar's floor at 0; the room runs from the pit's west wall to the tower's east one). The rock round it is solid, the
  // flags, the hatch's boards and the lintels are the ceiling (headCeil), the treads and the landing are footholds. Two ways out, neither a
  // door in the front wall: up through the hatch from the stair, and out of the pit from its landing (towerCellarPrompt). No one is here.
  // The light: the pit's head under the sky by the hour, a weak ambient; the band's two lanterns are cold
  function kitTowerCellar(house){return !!(house&&house.type==='towercellar'&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.towercellar);}
  function buildKitTowerCellar(house){
    const T=PKIT.places.towercellar({key:house.siteId}),Bd=T.bounds,FY=T.floor,W=+(Bd.x1-Bd.x0).toFixed(3),D=+(Bd.z1-Bd.z0).toFixed(3);
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(ry(T.pit.y)+8).toFixed(3);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._towerCellar=T;
    const via=house._via||'hatch',A=T.arrive[via]||T.arrive.hatch;house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(via==='pit'&&!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])}; /* goToInterior stands you at the floor; the landing is 3.1 m up */
    house._via=null;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x06080a);sc_.fog=new THREE.Fog(0x06080a,16,48);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    for(const b of T.boxes){const q={x0:rx(b.x0),x1:rx(b.x1),z0:rz(b.z0),z1:rz(b.z1),y0:ry(b.y0),y1:ry(b.y1)};SOL.push(q);if(b.foot)FOOTHOLDS.push({x0:q.x0,x1:q.x1,z0:q.z0,z1:q.z1,y:q.y1});}
    for(const b of T.ceil)SOL.push({x0:rx(b.x0),x1:rx(b.x1),z0:rz(b.z0),z1:rz(b.z1),y0:ry(b.y0),y1:ry(b.y0)+.3});
    // the day: the sky over the pit's head by the hour (as a room's windows, S1288's colours), and its light down the pit; in the cellar
    // only what comes 17 m along the souterrain, and a low ambient so the walls keep their shape (0.4 here: under the rooms' tone mapping 0.14 read black)
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    sc_.add(new THREE.AmbientLight(0xc8ccd4,.4));
    {const P=T.pit,M=T.mouth,l=new THREE.PointLight(0xdfe6f0,2.6*dayK,11,1);l.position.set(rx(M.x),ry(P.y)+3.2,rz(M.z));l.userData.daylight=true;sc_.add(l);
      const s=new THREE.SpotLight(0xd4dcea,3.0*dayK,16,.9,.9,1);s.position.set(rx(M.x),ry(P.y)+4,rz(M.z));s.target.position.set(rx(M.x1)+1.2,0,rz(M.z));s.userData.daylight=true;sc_.add(s,s.target);}
    return sc_;
  }
  // the cellar's two ways, from either side: in the world the hall's hatch (stood on it, in the hall) and the pit's mouth (within its lining
  // and a stride round it); below, the stair under the hatch (stood on one of its top three treads that you can stand on) and the pit's landing
  function towerCellarAt(){
    if(isInterior()){const h=currentHouse;if(!h||h.type!=='towercellar'||!h._towerCellar)return null;const T=h._towerCellar,Bd=T.bounds,x=px+Bd.x0,z=pz+Bd.z0,y=jumpY+T.floor,S=T.stair,P=T.pit;
      if(x>S.x0-.1&&x<S.x1+.1&&z>S.z0-.3&&z<S.z1+.3&&y>S.head-.5)return {up:'hatch'};
      if(x<P.x1+.25&&z>P.z0-.3&&z<P.z1+.3&&y>P.y-.4)return {up:'pit'};return null;}
    if(activeZoneId!=='world'||typeof SETTLE==='undefined')return null;
    for(const S of SETTLE.values()){const H=S.towerHouse;if(!H||!H.cellar||Math.abs(px-H.cx)>45||Math.abs(pz-H.cz)>45)continue;const c=Math.cos(H.ry),s_=Math.sin(H.ry),dx=px-H.cx,dz=pz-H.cz,u=dx*c-dz*s_,v=dx*s_+dz*c;
      if(u>H.hatch.x0-.35&&u<H.hatch.x1+.35&&v>H.hatch.z0-.35&&v<H.hatch.z1+.35&&Math.abs(jumpY-(H.y+H.hall.floor))<1.2)return {down:'hatch',S};
      const P=H.pit;if(P&&Math.abs(u-P.u)<P.w/2+.9&&Math.abs(v-P.v)<P.d/2+.9)return {down:'pit',S};}
    return null;}
  function towerCellarPrompt(){const t=towerCellarAt();if(!t)return null;
    return t.up==='hatch'?"Press 'E' to push up the hatch":t.up==='pit'?"Press 'E' to climb out of the pit":t.down==='hatch'?"Press 'E' to lift the hatch":"Press 'E' to go down into the pit";}
  function towerCellarUse(){const t=towerCellarAt();if(!t)return false;
    if(t.down){const h=t.S.towerHouse.cellar;h._via=t.down;goToInterior(h);return true;}
    const h=currentHouse;if(t.up==='pit'){const S=SETTLE.get(h.siteId),P=S&&S.towerHouse&&S.towerHouse.pit;if(P)window._pendingWorldPos={x:P.out.x,z:P.out.z,yaw:P.out.yaw,jumpY:worldH(P.out.x,P.out.z)};}
    exitInterior();return true;}
  // S1768 (card F8, Michael's A on #1026) — a limestone cave (PKIT.places.cave, places.js's gatelandsCave, #313 A) is a place of its own
  // behind its mouth on the hillside (limeCave, 82). The cave is moved into a room's frame: x from its west rock, z from its far end, the
  // floor 0.25 m under the lowest step of the shore's terraces. Its walk is the place's own grid of half-metre cells: each run you can
  // stand on is a foothold at its height and a solid up to it (so a rise of more than a step is a wall from below), each run of rock or
  // deep water a solid to 60 m. Nothing swims in a room: the lake is a wall at the water's edge (in ice, since S1805, a floor at its surface), and the natural bridge is the way over it
  // to the far shelf. The light is the day's alone: in at the mouth along the passage, down the shaft onto the falls' pool, and the
  // flowers' own glow; a low ambient keeps the rock's shape. No one is here.
  function kitLimeCave(house){return !!(house&&house.type==='limecave'&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.cave);}
  function buildKitLimeCave(house){
    const T=PKIT.places.cave(house.ice?{key:house.siteId,ice:true}:{key:house.siteId}),Bd=T.bounds,FY=+(T.low-.25).toFixed(2),W=Bd.x1-Bd.x0,D=Bd.z1-Bd.z0;
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.chamber.h-FY+6).toFixed(2);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._limeCave=T;
    const A=T.arrive;house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])}; /* goToInterior stands you at the floor; the passage is 5.5 m over it */
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x05070a);sc_.fog=new THREE.Fog(0x05070a,24,96);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    for(const c of T.cells){const q={x0:rx(c.x0),x1:rx(c.x1),z0:rz(c.z0),z1:rz(c.z1)};
      if(c.y==null){SOL.push({...q,y0:-5,y1:60});continue;}
      const y=+ry(c.y).toFixed(2);SOL.push({...q,y0:-5,y1:y});FOOTHOLDS.push({...q,y});}
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    sc_.add(house.ice?new THREE.AmbientLight(0xb4cce2,.36):new THREE.AmbientLight(0xbcc6d0,.32)); /* S1777 — the ice gives back a little more, and bluer */
    {const M=T.mouth,l=new THREE.PointLight(0xdfe6f0,3.2*dayK,26,1);l.position.set(rx(M.x),ry(M.y)+2.2,rz(M.z)-1);l.userData.daylight=true;sc_.add(l);}
    {const S=T.shaft,s=new THREE.SpotLight(0xd8e2ee,9*dayK,60,.5,.6,1);s.position.set(rx(S.x),ry(S.top),rz(S.z));s.target.position.set(rx(T.falls.x),ry(T.falls.foot),rz(T.falls.z));s.userData.daylight=true;sc_.add(s,s.target);
      const p=new THREE.PointLight(0xb8d4e0,2.2*dayK+.2,30,1);p.position.set(rx(T.falls.x),ry(T.falls.foot)+3,rz(T.falls.z)+2);sc_.add(p);}
    return sc_;
  }
  // S2473 (Michael's A on #1761, "a Mark gate's way in") — the Hollow Below (PKIT.places.hollow, ruins.js's hollowBelow, Session 2401) is a
  // place of its own behind its mouth, built as the limestone cave is: moved into a room's frame (x from the cavern's west, z from the back
  // plate, the floor 0.25 m under the lowest walked ground), its walk the place's half-metre cells (each standing run a foothold and a solid up
  // to it, each run of cliff, lake or rock a solid to 60 m; the deck walled at its parapet, so nothing falls to the lake). The light is the
  // day's alone: the noon sun down the oculus onto the court (a spot along the shaft, by the hour), the day in at the passage's mouth, a low
  // ambient so the rock keeps its shape. No one is here. The slit door in the back plate is the gate's door (hollowDoorAt).
  function kitHollow(house){return !!(house&&house.type==='hollow'&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.hollow);}
  function buildKitHollow(house){
    const T=PKIT.places.hollow({key:house.siteId}),Bd=T.bounds,FY=+(T.low-.25).toFixed(2),W=Bd.x1-Bd.x0,D=Bd.z1-Bd.z0;
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.chamber.h-FY+6).toFixed(2);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._limeCave=T;house._hollow=T;house._caveFY=FY;
    const A=T.arrive;house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])};
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x05070a);sc_.fog=new THREE.Fog(0x05070a,120,420);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    for(const c of T.cells){const q={x0:rx(c.x0),x1:rx(c.x1),z0:rz(c.z0),z1:rz(c.z1)};
      if(c.y==null){SOL.push({...q,y0:-5,y1:60});continue;}
      const y=+ry(c.y).toFixed(2);SOL.push({...q,y0:-5,y1:y});FOOTHOLDS.push({...q,y});}
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08,noon=Math.max(0,1-Math.abs(hr-12.5)/6.5);
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    /* S2510 — the beam was drawn whole whenever dayK > 0.4, so at 19h and 6h (dusk's 0.45) a full shaft stood over a court the sun's spot
       lit at 0.11. It is now as strong as the spot, against noon's (1.35): 7h 0.31, 9h 0.65, 12h30 1, and gone outside the day. */
    const beamK=dayK<1?0:(1.1*noon+.25)/1.35;
    T.group.children.forEach(m=>{if(m.name==='hollow:beam'){m.visible=beamK>.02;if(m.visible){m.material=m.material.clone();m.material.color.multiplyScalar(beamK);}}});
    sc_.add(new THREE.AmbientLight(0xbcc6d0,.3));
    /* S2496 — the court washed out to flat cream (the critic, s1812): on the legacy scale a point light falls off only linearly to its
       distance, so 3.6 gave every stone within 140 m about 3.3 and the mouth's 3.2 the passage the same, and the spot's 0.2 rad cone from
       165 m lit 40 m across, the whole court and the rings, where the oculus's beam is 13. Now the pool is the beam's (0.085 rad) and the
       fill under it a grey the stone keeps its shading in, as the prototype's court. */
    {const O=T.oculus,s=new THREE.SpotLight(0xfff2dc,(1.1*noon+.25)*dayK,320,.085,.35,1),L=T.roof+40;s.position.set(rx(T.lands.x+T.sun[0]/T.sun[1]*L),ry(L),rz(T.lands.z+T.sun[2]/T.sun[1]*L));s.target.position.set(rx(T.lands.x),ry(0),rz(T.lands.z));s.userData.daylight=true;sc_.add(s,s.target);
      const p=new THREE.PointLight(0xe8e0d0,(.8*noon+.18)*dayK,140,1);p.position.set(rx(T.lands.x),ry(8),rz(T.lands.z+6));p.userData.daylight=true;sc_.add(p);}
    /* S2509 — the arrival's near walls were the brightest thing in view (S2496's note): the mouth's light hung 3 m over your head, 0.4 m
       ahead, and lit the passage's first metres flat from the front. The day comes in at the mouth: the light stands outside it, at its
       middle's height, so the near walls take it grazing from behind and the passage darkens as it goes in. */
    {const M=T.mouth,l=new THREE.PointLight(0xdfe6f0,1.25*dayK,32,1);l.position.set(rx(M.x),ry(M.y)+M.h*.5,rz(M.z)+3);l.userData.daylight=true;sc_.add(l);}
    return sc_;
  }
  // S1773 (card F8, Michael's A on #1026) — a smugglers' sea cave (PKIT.places.cove, places.js's smugglersLair, #314 A) behind its mouth on
  // the land over the shore (seaCove, 82), built as the limestone cave is: moved into a room's frame (the floor 0.25 m under the deck), its
  // walk the place's own half-metre cells at the deck's height, a foothold and a solid up to it where you stand, a solid to 60 m where it is
  // rock or sea, and the walls, posts and cargo as exact boxes 3 m up; the stair's seventeen treads and the gallery over the deck footholds of their own, with no solid
  // under them, so you walk the deck beneath the gallery and climb the stair onto it. The ladder and the ledge's tunnel wait on a rule
  // for climbing. The light: through the arch the day off the sea, by the hour; held, the lanterns' glow and three warm lights (the fire,
  // the deck, the T-head); abandoned, the day alone. No one is here: whoever keeps the lair is the systems builder's to put in.
  function kitSeaCave(house){return !!(house&&house.type==='seacave'&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.cove);}
  function buildKitSeaCave(house){
    if(house.grotto)return buildKitGrotto(house); /* S1787 — Aurenne's sea grotto */
    const T=PKIT.places.cove({key:house.siteId,held:house.held!==false}),Bd=T.bounds,FY=+(T.low-.25).toFixed(2),W=Bd.x1-Bd.x0,D=Bd.z1-Bd.z0;
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.chamber.h-FY+6).toFixed(2);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._limeCave=T;house._seaCave=true;house._caveFY=FY;
    const A=T.arrive;house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])};
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x05070a);sc_.fog=new THREE.Fog(0x05070a,30,110);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    /* S1807 (Michael's A on #1083) — the ladder up the east wall to the ledge, and the escape tunnel east from it: the ledge's slab (from just
       east of the ladder to the tunnel's end, 2.6 m across) a floor at its height, the rock under it cut to it, the tunnel's sides and end walls */
    const Lg=T.ladder&&T.escape?{x0:T.ladder.x+.15,x1:T.escape.xPlane,z0:T.escape.z-1.3,z1:T.escape.z+1.3,y:T.ledge}:null;
    const cut=(q,y1)=>{if(!Lg){SOL.push({...q,y0:-5,y1});return;}const R={x0:rx(Lg.x0),x1:rx(Lg.x1),z0:rz(Lg.z0),z1:rz(Lg.z1)};
      if(q.x1<=R.x0||q.x0>=R.x1||q.z1<=R.z0||q.z0>=R.z1||y1<=ry(Lg.y)){SOL.push({...q,y0:-5,y1});return;}
      if(q.x0<R.x0)SOL.push({...q,x1:R.x0,y0:-5,y1});if(q.x1>R.x1)SOL.push({...q,x0:R.x1,y0:-5,y1});const a=Math.max(q.x0,R.x0),b=Math.min(q.x1,R.x1);
      if(q.z0<R.z0)SOL.push({x0:a,x1:b,z0:q.z0,z1:R.z0,y0:-5,y1});if(q.z1>R.z1)SOL.push({x0:a,x1:b,z0:R.z1,z1:q.z1,y0:-5,y1});
      SOL.push({x0:a,x1:b,z0:Math.max(q.z0,R.z0),z1:Math.min(q.z1,R.z1),y0:-5,y1:+ry(Lg.y).toFixed(2)});};
    for(const c of T.cells){const q={x0:rx(c.x0),x1:rx(c.x1),z0:rz(c.z0),z1:rz(c.z1)};
      if(c.y==null){cut(q,60);continue;}
      const y=+ry(c.y).toFixed(2);SOL.push({...q,y0:-5,y1:y});FOOTHOLDS.push({...q,y});}
    for(const b of T.obs)SOL.push({x0:rx(b.x0),x1:rx(b.x1),z0:rz(b.z0),z1:rz(b.z1),y0:-5,y1:+ry(T.deck+3).toFixed(2)}); /* the walls, posts and cargo, exact */
    INT_LADDERS=[];if(Lg){const L=T.ladder,ly=+ry(Lg.y).toFixed(2),E=T.escape,tz0=rz(E.z-E.w/2),tz1=rz(E.z+E.w/2);
      FOOTHOLDS.push({x0:rx(Lg.x0),x1:rx(Lg.x1),z0:rz(Lg.z0),z1:rz(Lg.z1),y:ly});SOL.push({x0:rx(Lg.x0),x1:rx(Lg.x1),z0:rz(Lg.z0),z1:rz(Lg.z1),y0:+(ly-.3).toFixed(2),y1:ly});
      SOL.push({x0:rx(E.x0),x1:rx(Lg.x1)+1,z0:rz(Lg.z0)-1,z1:tz0,y0:ly,y1:60},{x0:rx(E.x0),x1:rx(Lg.x1)+1,z0:tz1,z1:rz(Lg.z1)+1,y0:ly,y1:60},{x0:rx(Lg.x1)-.05,x1:rx(Lg.x1)+1,z0:rz(Lg.z0)-1,z1:rz(Lg.z1)+1,y0:ly,y1:60}); /* the tunnel's sides and its end */
      house.intW=Math.max(W,+(rx(Lg.x1)+1).toFixed(2));
      INT_LADDERS.push({house:house.id,x:+rx(L.x-.4).toFixed(3),z:+rz(L.z).toFixed(3),foot:{x:+rx(L.x-.75).toFixed(3),z:+rz(L.z).toFixed(3),y:+ry(L.y0).toFixed(2)},head:{x:+rx(L.x+.75).toFixed(3),z:+rz(L.z).toFixed(3),y:ly}});}
    for(const t of T.stair.steps)FOOTHOLDS.push({x0:rx(t.x0),x1:rx(t.x1),z0:rz(t.z0),z1:rz(t.z1),y:+ry(t.y).toFixed(2)});
    {const G=T.gallery;for(let z=G.z1;z<G.z0-.01;z+=.5){const z1=Math.min(G.z0,z+.5),zm=(z+z1)/2;FOOTHOLDS.push({x0:rx(G.x0(zm)),x1:rx(G.x1(zm)),z0:rz(z),z1:rz(z1),y:+ry(G.y).toFixed(2)});}}
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    sc_.add(new THREE.AmbientLight(0xbcc6d0,T.held?.22:.28));
    {const l=new THREE.PointLight(0xd8e4ec,6*dayK+.2,60,1);l.position.set(rx(0),ry(5),rz(T.arch.z+4));l.userData.daylight=true;sc_.add(l);}
    {const l=new THREE.PointLight(0xdfe6f0,2.4*dayK,18,1);l.position.set(rx(T.mouth.x),ry(T.mouth.y)+2,rz(-1));l.userData.daylight=true;sc_.add(l);}
    if(T.held){for(const [x,y,z,k] of [[T.fire.x,T.deck+1.2,T.fire.z,3],[-8,T.deck+2.6,(T.gallery.z0+T.gallery.z1)/2,2.4],[0,T.deck+1.6,T.jetty.z,2.4]]){const l=new THREE.PointLight(0xffb060,k,20,1.4);l.position.set(rx(x),ry(y),rz(z));sc_.add(l);}}
    return sc_;
  }
  // S1790 (card F8; Michael's A on #305 and #1026) — the Mark's silver mine (PKIT.places.mine, places.js's markMine) behind its adit's mouth
  // (mineAt, 82), built as the caves are: moved into a room's frame (the floor 0.25 m under the adit's), its walk the place's own
  // quarter-metre cells (a foothold and a solid up to it where you stand, a solid to 60 m over the void and the rock), the cart, the lamp
  // posts and the basket boxes 1.5 m up. The ladder to the sump is climbed since S1808. The light (#305's 2 A): the day down the adit from its
  // mouth by the hour; worked, the miners' lamps, warm, on the landing, the gallery, at the face and in the kibble; worked out, nothing
  // else, a low ambient keeping the rock's shape, so the stope is seen by your torch. No one is here: who works it is the systems builder's.
  function kitMine(house){return !!(house&&house.type==='mine'&&typeof PKIT!=='undefined'&&PKIT.places&&PKIT.places.mine);}
  function buildKitMine(house){
    const T=PKIT.places.mine({key:house.siteId,worked:house.worked!==false}),Bd=T.bounds,FY=+(T.low-.25).toFixed(2),W=Bd.x1-Bd.x0,D=Bd.z1-Bd.z0;
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.chamber.h-FY+6).toFixed(2);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._limeCave=T;house._mine=true;
    const A=T.arrive;house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])};
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x040506);sc_.fog=new THREE.Fog(0x040506,18,70);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    for(const c of T.cells){const q={x0:rx(c.x0),x1:rx(c.x1),z0:rz(c.z0),z1:rz(c.z1)};
      if(c.y==null){SOL.push({...q,y0:-5,y1:60});continue;}
      const y=+ry(c.y).toFixed(2);SOL.push({...q,y0:-5,y1:y});FOOTHOLDS.push({...q,y});}
    for(const b of T.obs)SOL.push({x0:rx(b.x0),x1:rx(b.x1),z0:rz(b.z0),z1:rz(b.z1),y0:-5,y1:+ry(1.5).toFixed(2)}); /* the cart, the lamp posts, the basket */
    /* S1808 (Michael's A on #1083) — the ladder down the east wall to the sump: the shaft's bottom is the sump's bed under 0.6 m of water
       (INT_WATER: you wade it), its rock round it walls up to under the deck, the rail along the deck's edges over it; the ladder from the
       landing's rail gap to the bed (INT_LADDERS, roomFloorTick, 88) */
    INT_LADDERS=[];INT_WATER=null;if(T.ladder&&T.void){const V=T.void,vx0=rx(V.x0),vx1=rx(V.x1-.3),vz0=rz(V.z1),vz1=rz(V.z0),L=T.ladder,by=+ry(V.floor).toFixed(2);
      for(let n=SOL.length-1;n>=0;n--){const q=SOL[n];if(q.y1!==60||q.x1<=vx0||q.x0>=vx1||q.z1<=vz0||q.z0>=vz1)continue;SOL.splice(n,1); /* the void's rock cells: cut out of the shaft */
        if(q.x0<vx0)SOL.push({...q,x1:vx0});if(q.x1>vx1)SOL.push({...q,x0:vx1});const a=Math.max(q.x0,vx0),b=Math.min(q.x1,vx1);if(q.z0<vz0)SOL.push({...q,x0:a,x1:b,z1:vz0});if(q.z1>vz1)SOL.push({...q,x0:a,x1:b,z0:vz1});SOL.push({x0:a,x1:b,z0:Math.max(q.z0,vz0),z1:Math.min(q.z1,vz1),y0:-.3,y1:60}); /* over the shaft at the deck's level a wall still */}
      SOL.push({x0:vx0-1,x1:vx0,z0:vz0-1,z1:vz1+1,y0:-30,y1:-.3},{x0:vx1,x1:vx1+1,z0:vz0-1,z1:vz1+1,y0:-30,y1:60},{x0:vx0-1,x1:vx1+1,z0:vz0-1,z1:vz0,y0:-30,y1:-.3},{x0:vx0-1,x1:vx1+1,z0:vz1,z1:vz1+1,y0:-30,y1:-.3}); /* round the bottom */
      SOL.push({x0:vx0-.05,x1:vx0+.05,z0:vz0,z1:vz1,y0:0,y1:+ry(1.1).toFixed(2)},{x0:vx0,x1:vx1,z0:vz0-.05,z1:vz0+.05,y0:0,y1:+ry(1.1).toFixed(2)},{x0:vx0,x1:vx1,z0:vz1-.05,z1:vz1+.05,y0:0,y1:+ry(1.1).toFixed(2)}); /* the rail over it */
      INT_WATER={house:house.id,y:+ry(V.water).toFixed(2),bed:(x,z)=>x>vx0&&x<vx1&&z>vz0&&z<vz1?by:null};
      INT_LADDERS.push({house:house.id,x:+rx(L.x-.4).toFixed(3),z:+rz(L.z).toFixed(3),foot:{x:+rx(L.x-.4).toFixed(3),z:+rz(L.z-.75).toFixed(3),y:by},head:{x:+rx(L.x-.4).toFixed(3),z:+rz(V.z0+.7).toFixed(3),y:+ry(L.y1).toFixed(2)}});}
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    sc_.add(new THREE.AmbientLight(0xbcc0c8,T.worked?.14:.2));
    {const l=new THREE.PointLight(0xdfe6f0,2.2*dayK,16,1);l.position.set(rx(0),ry(1.8),rz(-1));l.userData.daylight=true;sc_.add(l);}
    if(T.worked){for(const [x,y,z,k] of [[0,1.9,-9.6,1.4],[0,2.2,(T.landing.z0+T.landing.z1)/2,2.6],[T.gallery.x0+.4,1.7,(T.void.z0+T.void.z1)/2,2.2],[-1.4,1.9,T.face+.6,2.4],[1.3,-6.5,T.landing.z0-.6,1.6]]){
      const l=new THREE.PointLight(0xffb060,k,14,1.4);l.position.set(rx(x),ry(y),rz(z));l.userData.mineLamp=true;sc_.add(l);}} /* the adit's lamps, the landing, the gallery, the face, the kibble's in the shaft */
    return sc_;
  }
  // S1828 (card F8; Michael's A on #335 and #1096) — Aurenne's trade tunnel (PKIT.au.tunnel, places.js's aurenneTunnel) between its two
  // portals (tunnelAt, 82), built as the mine is: moved into a room's frame (the floor 0.25 m under the lower portal's), its walk the place's
  // own half-metre cells along the bore and out onto the dust road at either end, the bench, the table and the amphorae boxes 1.2 m up.
  // You come in at the end you went in by (house._tunEnd, 0 for A, 1 for B) and go out at whichever portal you walk to. The light: the
  // day at both portals and down the shaft by the hour, and four of the lamps, warm (the tunnel is in use: its lamps are lit).
  function kitTunnel(house){return !!(house&&house.type==='tunnel'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.tunnel);}
  function buildKitTunnel(house){
    const T=PKIT.au.tunnel({key:house.siteId,rise:house.rise||0}),Bd=T.bounds,FY=+(T.low-.25).toFixed(2),W=Bd.x1-Bd.x0,D=Bd.z1-Bd.z0;
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.crown+Math.abs(T.rise)-FY+16).toFixed(2);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._limeCave=T;house._tunnel=true;
    const A=T.arrive[house._tunEnd===1?1:0];house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])};
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x0a0806);sc_.fog=new THREE.Fog(0x0a0806,24,80);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;INT_LADDERS=[];INT_WATER=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    for(const c of T.cells){const q={x0:rx(c.x0),x1:rx(c.x1),z0:rz(c.z0),z1:rz(c.z1)};
      if(c.y==null){SOL.push({...q,y0:-5,y1:60});continue;}
      const y=+ry(c.y).toFixed(2);SOL.push({...q,y0:-5,y1:y});FOOTHOLDS.push({...q,y});}
    for(const b of T.obs){const y=T.floorY((b.z0+b.z1)/2);SOL.push({x0:rx(b.x0),x1:rx(b.x1),z0:rz(b.z0),z1:rz(b.z1),y0:-5,y1:+ry(y+1.2).toFixed(2)});} /* the bench, the table and its stool, the amphorae */
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    sc_.add(new THREE.AmbientLight(0xc8bca8,.16));
    for(const M of T.mouths){const l=new THREE.PointLight(0xdfe6f0,2.4*dayK+.1,18,1);l.position.set(rx(M.x),ry(M.y)+2.4,rz(M.z+(M.z<0?-1.5:1.5)));l.userData.daylight=true;sc_.add(l);}
    {const S=T.shaft,l=new THREE.PointLight(0xdfe6f0,1.6*dayK,12,1);l.position.set(rx(S.x),ry(T.floorY(S.z)+3.2),rz(S.z));l.userData.daylight=true;sc_.add(l);}
    if(T.used){const pick=[];for(const z of [-10,-46])pick.push(T.lamps.reduce((a,b)=>Math.abs(b[2]-z)<Math.abs(a[2]-z)?b:a));pick.push(...T.lamps.filter(p=>Math.abs(p[2]-(T.passing.z0+T.passing.z1)/2)<2));
      for(const [x,y,z] of pick){const l=new THREE.PointLight(0xffb060,2.0,14,1.4);l.position.set(rx(x),ry(y),rz(z));l.userData.tunnelLamp=true;sc_.add(l);}}
    return sc_;
  }
  // S1787 (card F8; Michael's A on #339 and #1026) — Aurenne's sea grotto (PKIT.places.grotto, places.js's aurenneGrotto) behind the stair's
  // frame on its outcrop (seaGrotto, 82), built as the sea cove is: moved into a room's frame (the floor 0.25 m under the water stairs'
  // lowest dry tread), its walk the place's own half-metre cells (the stair's treads, the landing and the quay), a foothold and a solid up
  // to it where you stand and a solid to 60 m over rock and sea; the spring's basin and benches and the bollards boxes 1.2 m up. Since
  // S1805 (#1083 A) the sea is swum and the beach walked: only the rock is a wall, and INT_WATER gives the room its water (roomFloorTick, 88). The light: the day off the
  // sea through the arch by the hour, the sea's own glow from under it in two blue lights, and what comes down the stair from its head.
  function QYG(T){return T.quay.y-.05;} /* S1788 — below the quay: the water stairs' treads */
  function buildKitGrotto(house){
    const T=PKIT.places.grotto({key:house.siteId}),Bd=T.bounds,FY=+(T.low-.25).toFixed(2),W=Bd.x1-Bd.x0,D=Bd.z1-Bd.z0;
    const rx=x=>x-Bd.x0,rz=z=>z-Bd.z0,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.chamber.h-FY+6).toFixed(2);house._exitD=.01;house._exitW=.01;house._exitX=-99;house._exitZ=-99;house._exitText=true;house._limeCave=T;house._seaCave=true;
    const A=T.arrive;house._arriveX=+rx(A[0]).toFixed(3);house._arriveZ=+rz(A[2]).toFixed(3);house._arriveYaw=A[3];
    if(!window._pendingPos)window._pendingPos={x:house._arriveX,z:house._arriveZ,yaw:A[3],jumpY:ry(A[1])}; /* goToInterior stands you at the floor; the stair's head is 6 m over it */
    if(house._bySea){house._bySea=false;const ws=T.waterStairs,wx0=Math.min(...ws.map(t=>t.x0)),wx1=Math.max(...ws.map(t=>t.x1)),wz0=Math.min(...ws.map(t=>t.z0)),wz1=Math.max(...ws.map(t=>t.z1));
      const rows=T.cells.filter(c=>c.y!=null&&c.y<QYG(T)&&c.x0<wx1&&c.x1>wx0&&c.z0<wz1&&c.z1>wz0).sort((a,b)=>a.y-b.y),w=rows.find(c=>c.y>rows[0].y+.05)||rows[0]; /* the second tread up: the lowest's seaward edge is the sea, a wall a body's breadth off */
      if(w){house._seaArrive={x:+((Math.max(w.x0,wx0)+Math.min(w.x1,wx1))/2).toFixed(3),z:+((w.z0+w.z1)/2).toFixed(3),y:w.y};window._pendingPos={x:+rx(house._seaArrive.x).toFixed(3),z:+rz(house._seaArrive.z).toFixed(3),yaw:Math.PI,jumpY:+ry(w.y).toFixed(2)};}} /* S1788 — swum in under the arch: up out of the water onto the water stairs, facing up them */
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x05080c);sc_.fog=new THREE.Fog(0x05080c,30,110);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(-Bd.x0,-FY,-Bd.z0);sc_.add(T.group);
    const wet=typeof T.bedAt==='function'; /* S1805 (#1083 A) — the sea and the beach are swum and walked (roomFloorTick, 88): only the rock is a wall */
    INT_WATER=wet?{house:house.id,y:+ry(T.water).toFixed(2),bed:(x,z)=>{const b=T.bedAt(x+Bd.x0,z+Bd.z0);return b==null?null:b-FY;}}:null;
    for(const c of T.cells){const q={x0:rx(c.x0),x1:rx(c.x1),z0:rz(c.z0),z1:rz(c.z1)};
      if(c.y==null&&wet){for(let z=c.z0;z<c.z1-.01;z+=.5){let a=null;for(let x=c.x0;x<=c.x1+.01;x+=.5){const rock=x<c.x1-.01&&T.bedAt(x+.25,z+.25)==null;
          if(rock&&a==null)a=x;else if(!rock&&a!=null){SOL.push({x0:rx(a),x1:rx(x),z0:rz(z),z1:rz(Math.min(c.z1,z+.5)),y0:-20,y1:60});a=null;}}}continue;}
      if(c.y==null){SOL.push({...q,y0:-5,y1:60});continue;}
      const y=+ry(c.y).toFixed(2);SOL.push({...q,y0:-5,y1:y});FOOTHOLDS.push({...q,y});}
    for(const b of T.obs)SOL.push({x0:rx(b.x0),x1:rx(b.x1),z0:rz(b.z0),z1:rz(b.z1),y0:-5,y1:+ry(T.quay.y+1.2).toFixed(2)}); /* the spring's basin and benches, the bollards */
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    T.sky.color.setHex(hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420);
    sc_.add(new THREE.AmbientLight(0xc8c0b0,.16)); /* the grotto's rock is pale: half the cove's light reads as bright */
    {const l=new THREE.PointLight(0xd8e4ec,2.6*dayK+.1,60,1);l.position.set(rx(0),ry(4),rz(T.arch.z+6));l.userData.daylight=true;sc_.add(l);}
    for(const k of [1,3]){const [x,y,z]=T.glow[k],l=new THREE.PointLight(0x3a8ee8,1.3*dayK+.25,30,1.2);l.position.set(rx(x),ry(y),rz(z));l.userData.daylight=true;sc_.add(l);} /* the sea's light from under it */
    {const M=T.mouth,l=new THREE.PointLight(0xdfe6f0,1.6*dayK,16,1);l.position.set(rx(M.x),ry(M.y)+2,rz(M.z-1.5));l.userData.daylight=true;sc_.add(l);}
    return sc_;
  }
  // the cave's one way, from either side: in the world, stood in the mouth's throat; inside, within the passage's first 3 m from its mouth
  // (S1773: the sea caves' too, c._cove beside c._cave)
  function limeCaveAt(){
    if(isInterior()){const h=currentHouse;if(!h||(h.type!=='limecave'&&h.type!=='seacave'&&h.type!=='mine'&&h.type!=='tunnel'&&h.type!=='hollow')||!h._limeCave)return null; /* S2473 — and the Hollow's passage */ /* S1790 — and the mine's adit */const T=h._limeCave,Bd=T.bounds,x=px+Bd.x0,z=pz+Bd.z0;
      if(h.type==='tunnel')return z>-3&&Math.abs(x)<4?{up:true,end:0}:z<-T.L+3&&Math.abs(x)<4?{up:true,end:1}:null;
      if(h.type==='hollow'&&h._hollow&&z<T.plate+2.6&&Math.abs(x)<T.door.w/2)return {gate:true}; /* S2474 — the slit door in the plate: the gate's */ /* S1828 — the tunnel's two portals */
      if(h.grotto&&T.waterStairs){const w=T.waterStairs.filter(t=>t.y>0&&t.y<.7);if(w.some(t=>x>t.x0-.3&&x<t.x1+.3&&z>t.z0-.3&&z<t.z1+.3))return {seaOut:true};} /* S1788 — the water stairs' foot: the sea way out */
      if(h.grotto&&T.arch&&typeof roomSwimming==='function'&&roomSwimming()&&z<T.arch.z+7&&Math.abs(x)<T.arch.w/2+2)return {seaOut:true}; /* S1805 (#1083 A) — swum to the arch from inside: the same way out */
      {const ld=typeof ladderNear==='function'?ladderNear():null;if(ld)return {ladder:ld};} /* S1807 (#1083 A) — a ladder's foot or head */
      if(h._seaCave&&!h.grotto&&T.escape&&x>T.escape.xPlane-1.6&&Math.abs(z-T.escape.z)<1.2&&Math.abs(jumpY-(T.ledge-h._caveFY))<.6)return {escape:true}; /* S1807 — the escape tunnel's end */
      return z>T.mouth.z-3&&Math.abs(x-T.mouth.x)<3?{up:true}:null;}
    if(activeZoneId!=='world'||typeof CELLS==='undefined')return null;const [ci,cj]=cellOf(px,pz);
    for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const c=CELLS.get(cellKey(i,j));if(!c)continue;for(const C of [c._cave,c._cove,c._grotto,c._mine,c._tunnel,c._tunnel&&c._tunnel.far,c._hollow]){ /* S2474 — and the Hollow's mouth */ /* S1828 — and a tunnel's two portals */if(!C||!C.house||Math.abs(px-C.x)>12||Math.abs(pz-C.z)>12)continue;
      const co=Math.cos(C.ry),s_=Math.sin(C.ry),dx=px-C.x,dz=pz-C.z,u=dx*co-dz*s_,v=dx*s_+dz*co;
      if(Math.abs(u)<C.mouth.w/2+.2&&v<1.8&&v>-3.4&&Math.abs(jumpY-C.y)<1.5)return {down:true,C};}
      {const C=c._grotto;if(C&&C.house&&C.arch&&Math.abs(px-C.arch.x)<10&&Math.abs(pz-C.arch.z)<10&&typeof isSwimming==='function'&&isSwimming()){ /* S1788 — swimming at the grotto's sea arch */
        const sx=-Math.sin(C.ry),sz=-Math.cos(C.ry),dx=px-C.arch.x,dz=pz-C.arch.z,along=dx*sx+dz*sz,across=dx*sz-dz*sx;
        if(Math.abs(across)<C.arch.w/2+.5&&along<3.5&&along>-4.5)return {sea:true,C};}}}
    return null;}
  // S1807 (#1083 A) — where the escape tunnel comes out: the cave's frame turned into the world's as the mouth is (+z the land, the mouth
  // at the origin), 1.5 m past the tunnel's end; if that is sea or solid, the nearest dry open ground along its line out to 20 m either way,
  // else the mouth's own spot. Facing out along the tunnel.
  function caveEscapeOut(C,T){if(C._esc&&C._esc.out)return C._esc.out; /* S1811 — before the bolt-hole's face, facing out of it */
    const co=Math.cos(C.ry),s_=Math.sin(C.ry),E=T.escape,W=(fx,fz)=>[C.x+fx*co+fz*s_,C.z-fx*s_+fz*co],yaw=Math.atan2(-co,s_);
    for(const d of [1.5,3,5,8,12,16,20,0,-1.5,-3]){const [x,z]=W(E.xPlane+d,E.z);if(worldH(x,z)>SEA_Y+.5&&!solidAt(x,z))return {x:+x.toFixed(2),z:+z.toFixed(2),yaw};}
    return {x:C.out.x,z:C.out.z,yaw:C.out.yaw};}
  // S2474 (#1761 A) — through the Hollow's slit door onto its gate: out of the room to the mouth (so the door's save stands you at the
  // threshold in the world, as any gate's does), then down into the gate as its own door would take you. Coming up again stands you before
  // the mouth (placeDoor put the gate's door there).
  function hollowGateGo(){const H=hollowSite();if(!H)return false;const e=doorAnywhere(H.seed);if(!e)return false;
    const p=makePortalDef(e),w=dungeonWorldPos[H.seed]||{x:e.x,z:e.z};p.x=w.x;p.z=w.z;p.zone='world';p.cell=H.cell;p.sigil=false;p.theme=p.theme||e.theme;p.hollow=true;
    if(H.out)window._pendingWorldPos={x:H.out.x,z:H.out.z,yaw:H.out.yaw,jumpY:worldH(H.out.x,H.out.z)};exitInterior();
    const t0=performance.now(),go=()=>{if(!isInterior()&&lid==='overworld'&&activeZoneId==='world')goToDungeon(p);else if(performance.now()-t0<8000)setTimeout(go,100);};setTimeout(go,500);return true;}
  function limeCavePrompt(){const t=limeCaveAt();if(!t)return null;if(t.gate){const H=typeof hollowSite==='function'?hollowSite():null;return `Press 'E' to go through the door${H&&H.gate?' into '+H.gate:''}`;} /* S2474 */const gr=t.up?!!(currentHouse&&currentHouse.grotto):!!(t.C&&t.C.house&&t.C.house.grotto); /* S1787 — the grotto's stair */
    if(t.sea)return "Press 'E' to swim in under the arch";if(t.seaOut)return "Press 'E' to swim out under the arch"; /* S1788 */
    if(t.ladder)return t.ladder.up?"Press 'E' to climb the ladder":"Press 'E' to climb down the ladder";if(t.escape)return "Press 'E' to crawl out of the tunnel"; /* S1807 */
    const mn=t.up?!!(currentHouse&&currentHouse.type==='mine'):!!(t.C&&t.C.house&&t.C.house.type==='mine'); /* S1790 — the mine's adit */
    if(mn)return t.up?"Press 'E' to go out of the mine":"Press 'E' to go into the mine";
    const tn=t.up?!!(currentHouse&&currentHouse.type==='tunnel'):!!(t.C&&t.C.house&&t.C.house.type==='tunnel'); /* S1828 */
    if(tn)return t.up?"Press 'E' to go out of the tunnel":"Press 'E' to go into the tunnel";
    return gr?(t.up?"Press 'E' to go up the stair":"Press 'E' to go down the stair"):t.up?"Press 'E' to go out of the cave":"Press 'E' to go into the cave";}
  function limeCaveUse(){const t=limeCaveAt();if(!t)return false;if(t.gate)return hollowGateGo(); /* S2474 */
    if(t.down){if(t.C.house.type==='tunnel')t.C.house._tunEnd=t.C.end||0; /* S1828 — in at the portal you stand at */goToInterior(t.C.house);return true;}
    if(t.sea){t.C.house._bySea=true;goToInterior(t.C.house);return true;} /* S1788 — in from the sea */
    if(t.ladder)return climbLadder(t.ladder.L,t.ladder.up); /* S1807 */
    const h=currentHouse,[ci,cj]=h&&h.siteId?h.siteId.replace(/^(cave|cove|grotto|mine|tunnel)_/,'').split('_').map(Number):[NaN,NaN],c=CELLS.get(cellKey(ci,cj)),C=h&&h.type==='hollow'?hollowSite():c&&(h.grotto?c._grotto:h.type==='seacave'?c._cove:h.type==='mine'?c._mine:h.type==='tunnel'?c._tunnel:c._cave); /* S1790 — and the mine's */ /* S1787 — and the grotto's */
    if(t.escape&&C){const o=caveEscapeOut(C,h._limeCave);window._pendingWorldPos={x:o.x,z:o.z,yaw:o.yaw,jumpY:worldH(o.x,o.z)};} /* S1807 — out at the tunnel's end, on the land over it */
    else if(t.seaOut&&C&&C.arch){const o=C.arch.out;window._pendingWorldPos={x:o.x,z:o.z,yaw:o.yaw,jumpY:SWIM_Y};} /* S1788 — out under the arch, in the water beyond it, facing the sea */
    else if(t.end===1&&C&&C.far)window._pendingWorldPos={x:C.far.out.x,z:C.far.out.z,yaw:C.far.out.yaw,jumpY:worldH(C.far.out.x,C.far.out.z)}; /* S1828 — out of the tunnel's far portal */
    else if(C&&C.out)window._pendingWorldPos={x:C.out.x,z:C.out.z,yaw:C.out.yaw,jumpY:worldH(C.out.x,C.out.z)};
    exitInterior();return true;}
  // S1288 (card F9, Michael's A on #321 and #588) — on the new look a Markish inn standing as the kit's hall (lot.kit.alehall, S1288's
  // planning) is the Mark's alehall inside (PKIT.mk.alehall, rooms.js's Session 894, as drawn: 10 by 18 m): the long hearth under the
  // louver, the long tables, the counter across the back with the kegs behind it, and the furred wall benches the guests sleep on. It is
  // drawn in metres and moved into the room's frame as the taproom is (nothing scaled). The six places to let are three on each bench,
  // room 0 to 5: the left bench as you come in, then the right, each from the door to the counter (innBenchName, 86-world-crime.js).
  function kitAlehall(house){return !!(house&&house.type==='inn'&&house.kit&&house.kit.alehall&&!house.coachInn&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.alehall);}
  function buildKitAlehall(house){
    const T=PKIT.mk.alehall({},PKIT.stream(house.id+':alehall')),I=T.inner,X=I.x1,Z=I.z1,FY=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.tieBeam-FY).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._alehall=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-FY,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the prototype's boxes (the posts, the hearth's kerb, the benches, the tables, the counter, the kegs, the rack, the
    // barrel, the door's leaf); a box's top is a foothold, except a post's and the leaf's. The benches (0.45 high, the plank's top) are
    // held to STEP_UP (0.40), so you step up onto one: the wall bench lies behind the posts and the long table, and the only way to your
    // place is along it, in the 0.54 m between the posts and the wall (furs underfoot, 5 cm sunk)
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};if(q.tag==='wallbench'||q.tag==='bench'){b.y0=0;b.y1=STEP_UP;}SOL.push(b);
      if(!['post','door'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the places to let: three on each wall bench, at the middles of its thirds, the left (-x) bench first, each from the door (+z) inward
    const wall=T.benches.filter(b=>b.kind==='wall').sort((a,b)=>a.x0-b.x0);
    wall.forEach((b,s)=>{const L=b.z1-b.z0;for(let k=0;k<3;k++){const z=b.z1-L*(k+.5)/3;INT_BEDS.push({x:rx((b.x0+b.x1)/2),z:rz(z),y:STEP_UP,owner:'inn',room:s*3+k,cz:rz(z),bench:true});}});
    intBedPos={x:INT_BEDS[0].x,z:INT_BEDS[0].z};
    // the cellar's hatch in the boards of the front right corner, between the right bench's end and the water barrel, off the walk
    if(hasCellar(house)){const hx=rx(X-1.7),hz=rz(Z-1.25);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx-.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the side walls' shuttered windows (the hall's, one every 4 m) and the open front door, by the hour
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      const n=Math.max(1,Math.floor(T.d/4));for(let i=0;i<n;i++){const z=-T.d/2+(i+.5)*T.d/n;for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.6),M);m.position.set(rx(sx*(T.w/2+.08)),ry(FY+1.55),rz(z));m.rotation.y=-sx*Math.PI/2;m.userData.daylight=true;sc_.add(m);}}
      const m=new THREE.Mesh(new THREE.PlaneGeometry(T.door.w+.1,T.door.h+.1),M);m.position.set(rx(T.door.x),T.door.h/2,rz(T.door.z)+.08);m.rotation.y=Math.PI;m.userData.daylight=true;sc_.add(m);}
    // S1507 — and the day in through them, as the longhouse's (S1490's kitDaylight): a sky spot inside each window and the open door. From
    // the arrival the hall read 14 at noon and at 23h alike
    {const n=Math.max(1,Math.floor(T.d/4));kitDaylight(sc_,[...Array.from({length:n},(_,i)=>-T.d/2+(i+.5)*T.d/n).flatMap(z=>[-1,1].map(sx=>({x:rx(sx*X),y:1.55,z:rz(z),nx:-sx,nz:0,w:.6,h:.5}))),
      {x:rx(T.door.x),y:T.door.h*.7,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}]);}
    // the light: the long fire, the three iron lamps over the tables and the aisle, and the hall's warmth
    const KA=kitRoomAir(sc_,.4);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(rx(T.fire[0]),ry(T.fire[1]+.5),rz(T.fire[2]),0xff6a20,1.8,10);for(const P of T.lamps)L(rx(P[0]),ry(P[1]),rz(P[2]),0xffaa44,1.1,8);
    // S1521 (#805, Michael's C: each island its own) — the Mark's torches (the concept's halls.js): a pitch torch in an iron bracket on each
    // side wall halfway between the windows (one every 4.5 m, so three a side), its flame at 2.25 m over the wall bench's sleepers, soot
    // above it. Each is a lamp by the hour as the iron lamps are (KA.lamp); the room's pool of 20 lights takes the nearest
    if(PKIT.halls){const n=Math.max(1,Math.floor(T.d/4)),list=[];for(let i=1;i<n;i++)for(const sx of [-1,1])list.push({type:'torch',x:rx(sx*X),y:0,z:rz(-T.d/2+i*T.d/n),nx:-sx,nz:0});
      const HF=PKIT.halls.fixtures(list);sc_.add(HF.group);sc_.userData.hallTick=HF.tick;house._hallFix=HF;
      for(const f of HF.lights){const l=new THREE.PointLight(new THREE.Color(...f.col),f.k*KA.lamp,f.r);l.position.set(...f.p);l.userData.hallFix=f.type;sc_.add(l);}}
    // the keeper behind the counter, between it and the kegs, facing the hall
    const C=T.counter,npc={x:rx((C.x0+C.x1)/2),z:rz(C.z0-.35)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Innkeeper',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:rx(C.x0+.3),maxX:rx(C.x1-.3),speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1869 (card F9; Michael's A on #303 and on the kit in every interior; OG-043) — on the new look a Markish smithy that stands as
  // rooms.js's smithy (lot.kit.smithy, the Mark hall of 6.4 by 9 m under shingle) opens on the smith's hall (PKIT.mk.smithy, Session 930)
  // inside the street's own shell: a floor of flags on the footing's stone; the forge standing free on the hall's axis under the louver, a
  // waist-high hearth of stone with a clay top; the bellows shield at its back and the twin bag bellows behind it; the anvil on its great
  // stump before the forge, the quench tub at its right; the charcoal bin and the tool chest on the left, tongs and hammers on pegs; the
  // bench with its vice down the right wall, the whetstone in the back corner; spear shafts racked on the back wall and iron bars leaning.
  // The longhouse's frame of posts, tie beams and rafters under a board lining. Drawn in metres and moved into the room's frame as the
  // longhouse is (nothing scaled). The smith stands behind the anvil on the forge's side, facing the door; the forge you work at is smithForge's.
  function kitMarkSmithy(house){return !!(house&&house.type==='weapon'&&house.kit&&house.kit.kind==='markhall'&&house.kit.smithy&&house.kit.o&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.smithy);}
  function buildKitMarkSmithy(house){
    const k=house.kit,T=PKIT.mk.smithy({shell:k.shell,house:k.o,w:k.o.w,d:k.o.d},PKIT.stream(house.id+':marksmithy')),I=T.inner,X=I.x1,Z=I.z1,FY=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-FY,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.tieBeam-FY).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._markSmithy=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-FY,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the prototype's boxes (the posts, the hearth and its shield, the bellows, the anvil, the tub, the bin, the chest, the
    // bench and its vice, the whetstone, the rack, the iron stock, the door's leaf); the chest's and the bench's tops are footholds
    const FOOT=['chest','bench'];
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)};SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the shop's strongbox (S155) in the back left corner, clear of the spear rack and the post, its lid to the room
    {const bx=rx(-X+.35),bz=rz(-Z+.4);const bg=new THREE.Group();const shell=buildChestShell(bg,.6,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=Math.PI/2;sc_.add(bg);
      SOL.push({x0:bx-.28,x1:bx+.28,z0:bz-.32,z1:bz+.32,y0:0,y1:.5});FOOTHOLDS.push({x0:bx-.28,x1:bx+.28,z0:bz-.32,z1:bz+.32,y:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day beyond the side walls' shuttered windows (the hall's, one every 4 m) and the open front door, by the hour, and in through them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      for(const z of T.windows)for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.6),M);m.position.set(rx(sx*(T.w/2+.08)),1.51,rz(z));m.rotation.y=-sx*Math.PI/2;m.userData.daylight=true;sc_.add(m);}
      const m=new THREE.Mesh(new THREE.PlaneGeometry(dr.w+.1,dr.h+.1),M);m.position.set(rx(dr.x),dr.h/2,rz(dr.z)+.08);m.rotation.y=Math.PI;m.userData.daylight=true;sc_.add(m);}
    kitDaylight(sc_,[...T.windows.flatMap(z=>[-1,1].map(sx=>({x:rx(sx*X),y:1.55,z:rz(z),nx:-sx,nz:0,w:.6,h:.5}))),{x:rx(dr.x),y:dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}]);
    // the light: the forge's fire under the louver, the iron lamp from the front tie beam
    const KA=kitRoomAir(sc_,.4);
    {const l=new THREE.PointLight(0xff6a20,1.8*KA.fire,8);l.position.set(rx(T.fire[0]),ry(T.fire[1]+.4),rz(T.fire[2]+.5));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.0*KA.lamp,8);l.position.set(rx(T.lamp[0]),ry(T.lamp[1]-.1),rz(T.lamp[2]));sc_.add(l);}
    // the smith behind the anvil, between it and the forge, facing the door across it
    const npc={x:rx(T.anvil.x),z:rz(T.anvil.z-.6)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1881 (card F9; Michael's A on #303 and on the kit in every interior; OG-043, OG-133) — on the new look a Markish apothecary that
  // stands as rooms.js's healer's hall (lot.kit.apothecary, the Mark hall of 6.4 by 9 m under shingle) opens on it (PKIT.mk.apothecary,
  // Session 937) inside the street's own shell: no counter but a trade board on trestles inside the door with a steelyard over it; the
  // long low hearth under the louver with its two fires, the cauldron on its tripod at the front (heat) and the still at the back, its
  // arm out through a log of snow-water to a jug (distil); the long table down the left wall (prepare), the stamp mortar between it and
  // the hearth (combine), the bench and shelves of horn flasks, birch-bark boxes and soapstone jars down the right wall (bottle); herbs
  // drying from the tie beams; a chest and two casks by the door, the healer's bed of furs across the back. Drawn in metres and moved
  // into the room's frame as the smithy is (nothing scaled). The healer stands behind the board facing the door.
  function kitMarkApothecary(house){return !!(house&&house.type==='potion'&&house.kit&&house.kit.kind==='markhall'&&house.kit.apothecary&&house.kit.o&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.apothecary);}
  function buildKitMarkApothecary(house){
    const k=house.kit,T=PKIT.mk.apothecary({shell:k.shell,house:k.o},PKIT.stream(house.id+':markapo')),I=T.inner,X=I.x1,Z=I.z1,FY=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-FY,dr=T.door;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.tieBeam-FY).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._markApothecary=T;
    /* you arrive 1 m inside the door on the hall's axis, facing the trade board's front */
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(Z-1.0).toFixed(3);
    {const p=T.paths[0][2];house._arriveYaw=+Math.atan2(-(rx(p[0])-house._arriveX),-(rz(p[1])-house._arriveZ)).toFixed(4);}
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-FY,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    // the solids are the prototype's boxes (the posts, the hearth, the trough and its jug, the table, the mortar, the bench and its
    // shelves, the board, the chest, the casks, the bed, the door's leaf). The hearth's kerb is 0.2 m, but its fires and the cauldron's
    // tripod stand to 1.35 m: it is solid to 1.4 m, so you cannot walk into the fire. The chest's, the table's, the bench's, the casks'
    // and the bed's tops are footholds (the bed at its furs).
    const FOOT=['chest','table','bench','cask','cask2','bed'];
    for(const q of T.boxes){const y1=q.tag==='hearth'?q.y0+1.4:q.tag==='bed'?q.y1+.16:q.y1,b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(y1)};SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the shop's strongbox (S155) against the back wall between the bed's foot and the cask, out of the walk round the hearth
    {const bx=rx(1.4),bz=rz(-Z+.35);const bg=new THREE.Group();const shell=buildChestShell(bg,.6,0x4a3018);bg.position.set(bx,0,bz);sc_.add(bg);
      SOL.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y0:0,y1:.5});FOOTHOLDS.push({x0:bx-.32,x1:bx+.32,z0:bz-.28,z1:bz+.28,y:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day beyond the side walls' shuttered windows (the hall's, one every 4 m) and the open front door, by the hour, and in through them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      for(const z of T.windows)for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.6),M);m.position.set(rx(sx*(T.w/2+.08)),1.51,rz(z));m.rotation.y=-sx*Math.PI/2;m.userData.daylight=true;sc_.add(m);}
      const m=new THREE.Mesh(new THREE.PlaneGeometry(dr.w+.1,dr.h+.1),M);m.position.set(rx(dr.x),dr.h/2,rz(dr.z)+.08);m.rotation.y=Math.PI;m.userData.daylight=true;sc_.add(m);}
    kitDaylight(sc_,[...T.windows.flatMap(z=>[-1,1].map(sx=>({x:rx(sx*X),y:1.55,z:rz(z),nx:-sx,nz:0,w:.6,h:.5}))),{x:rx(dr.x),y:dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}]);
    // the light: the long hearth's two fires as one, the iron lamp from the front tie beam
    const KA=kitRoomAir(sc_,.4);
    {const l=new THREE.PointLight(0xff6a20,1.8*KA.fire,8);l.position.set(rx(0),ry(T.hearth.y+.5),rz(T.louver));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.0*KA.lamp,8);l.position.set(rx(T.lamp[0]),ry(T.lamp[1]-.1),rz(T.lamp[2]));sc_.add(l);}
    // the healer behind the trade board, facing the door across it
    const npc={x:rx(T.board.x1-.8),z:rz(T.board.z0-.45)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S2303 (card F9; Michael's A on #1632; OG-043, OG-115) — on the new look a Markish goods shop, armourer or barber that stands as
  // rooms.js's trader's hall (lot.kit.trader, the Mark hall of 6.4 by 9 m under shingle) opens on it (PKIT.mk.trader, Session 2290) inside
  // the street's own shell: the low long hearth under the louver; down the right the counter of upright boards under an oak top, the
  // keeper's walk behind it with the shelves of stock and the strongbox at its door end; down the left the trade's own (furs and wadmal;
  // byrnies on stands under round shields; the barber's chair before a bronze glass, the basin and the kettle over the fire); the bed of
  // furs across the back. Drawn in metres and moved into the room's frame as the healer's hall is (nothing scaled). The shop's strongbox is
  // the game's lidded chest where the prototype draws its own (o.chest false leaves the drawn one out).
  function kitMarkTrader(house){return !!(house&&['misc','armor','barber'].includes(house.type)&&house.kit&&house.kit.kind==='markhall'&&house.kit.trader===house.type&&house.kit.o&&house.kit.shell&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.trader);}
  function buildKitMarkTrader(house){
    const k=house.kit,T=PKIT.mk.trader({trade:house.type,shell:k.shell,house:k.o,chest:false,w:k.o.w,d:k.o.d},PKIT.stream(house.id+':marktrader')),I=T.inner,X=I.x1,Z=I.z1,FY=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-FY,dr=T.door,C=T.counter;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.tieBeam-FY).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(dr.x).toFixed(3);house._markTrader=T;
    /* you arrive 1 m inside the door on the hall's axis, facing where you stand to buy */
    house._arriveX=+rx(dr.x).toFixed(3);house._arriveZ=+rz(Z-1.0).toFixed(3);
    house._arriveYaw=+Math.atan2(-(rx(T.front[0])-house._arriveX),-(rz(T.front[1])-house._arriveZ)).toFixed(4);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-FY,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(dr.x),0,D);E.userData.entrance=true;E.userData.leaf=[dr.w,dr.h];sc_.add(E);}
    // the solids are the prototype's boxes (the posts, the hearth, the counter, the shelves, the trade's pieces, the casks, the bed, the
    // door's leaf). The hearth's kerb is low, but its fire (and the barber's kettle on its tripod) stand to 1.2 m: it is solid to 1.4 m, so
    // you cannot walk into the fire. The counter, the shelves and the stands are solids with no foothold on top; the crate's, the casks',
    // the bench's, the chair's and the bed's tops are footholds (the bed at its furs).
    const FOOT=['crate','cask','cask2','bench','chair','bed','washstand'];
    for(const q of T.boxes){const y1=q.tag==='hearth'?q.y0+1.4:q.tag==='bed'?q.y1+.16:q.y1,b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(y1)};SOL.push(b);if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the shop's strongbox (S155) at the keeper's walk's door end, where the prototype draws its own (o.chest false leaves that out)
    {const bx=rx(T.chest.x),bz=rz(T.chest.z),bg=new THREE.Group(),shell=buildChestShell(bg,.5,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=-Math.PI/2;sc_.add(bg);
      SOL.push({x0:bx-.26,x1:bx+.26,z0:bz-.3,z1:bz+.3,y0:0,y1:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};}
    // the day beyond the side walls' shuttered windows (the hall's, one every 4 m) and the open front door, by the hour, and in through them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      for(const z of T.windows)for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.6),M);m.position.set(rx(sx*(T.w/2+.08)),1.51,rz(z));m.rotation.y=-sx*Math.PI/2;m.userData.daylight=true;sc_.add(m);}
      const m=new THREE.Mesh(new THREE.PlaneGeometry(dr.w+.1,dr.h+.1),M);m.position.set(rx(dr.x),dr.h/2,rz(dr.z)+.08);m.rotation.y=Math.PI;m.userData.daylight=true;sc_.add(m);}
    kitDaylight(sc_,[...T.windows.flatMap(z=>[-1,1].map(sx=>({x:rx(sx*X),y:1.55,z:rz(z),nx:-sx,nz:0,w:.6,h:.5}))),{x:rx(dr.x),y:dr.h*.7,z:D,nx:0,nz:-1,w:dr.w,h:dr.h}]);
    // the light: the long hearth's fire, the iron lamp from the front tie beam over the customers' side
    const KA=kitRoomAir(sc_,.4);
    {const l=new THREE.PointLight(0xff6a20,1.6*KA.fire,8);l.position.set(rx(T.fire[0]),ry(T.fire[1]+.4),rz(T.fire[2]));sc_.add(l);}
    {const l=new THREE.PointLight(0xffaa44,1.0*KA.lamp,8);l.position.set(rx(T.lamp[0]),ry(T.lamp[1]-.1),rz(T.lamp[2]));sc_.add(l);}
    // the barber's chair right of the hearth before its glass: sit in it (S561, openBarberChair)
    if(house.type==='barber'&&T.trade.chair)INT_CHAIR={x:+rx(T.trade.chair.x).toFixed(3),z:+rz(T.trade.chair.z).toFixed(3),house};
    // the keeper in his walk behind the counter, 0.3 m back of where you stand to buy, half turned from the counter toward the door: the strongbox at the
    // walk's door end, the counter's front and the door are all before him (a witness, S368)
    const kx=rx(T.keeper.x),kz=rz(Math.max(C.z0+.3,Math.min(T.front[1]-.3,T.chest.z-1.3))),bxz=[INT_BOX.x-kx,INT_BOX.z-kz],fr=[rx(T.front[0])-kx,rz(T.front[1])-kz];
    const nry=+Math.atan2(bxz[0]/Math.hypot(...bxz)+fr[0]/Math.hypot(...fr),bxz[1]/Math.hypot(...bxz)+fr[1]/Math.hypot(...fr)).toFixed(4);
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Merchant',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=nry;g.position.set(kx,0,kz);sc_.add(g);intNPCMesh=g;intNPCPos={x:kx,z:kz};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:kz,maxZ:kz,minX:kx,maxX:kx,speed:.25,paused:true,ry:nry};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1453 (card F9, Michael's A on #311 and #303; OG-115) — on the new look a Markish home standing as the kit's hall (lot.kit.kind
  // 'markhall', S1286, fitted to its lot: 5.6 to 8.4 m wide, 6.5 to 14.5 deep) is the Mark's longhouse inside (PKIT.mk.longhouse,
  // rooms.js's Session 870, laid out by size in Session 1452), in the street's own shell with its own options: the drawn plan (the long
  // hearth under the louver, the partition and the family quarters) where it fits, else one room, the bed a bench bed of furs at the back
  // of a wall bench; a hall with a chimney round a peis at the shell's stack. Drawn in metres and moved into the room's frame as the
  // alehall is (nothing scaled). The bed is the resident's, head to the back wall (-z); the home's chest takes the drawn chest's place.
  function kitLonghouse(house){return !!(house&&house.type==='home'&&house.kit&&house.kit.kind==='markhall'&&house.kit.o&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.longhouse);}
  function buildKitLonghouse(house){
    const T=PKIT.mk.longhouse(Object.assign({},house.kit.o,{chest:false}),PKIT.stream(house.id+':longhouse')),I=T.inner,X=I.x1,Z=I.z1,FY=T.floor,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-FY;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.tieBeam-FY).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._longhouse=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-FY,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the prototype's boxes (the posts, the hearth's kerb or the peis, the benches, the bed, the cradle, the workbench, the
    // block, the larder's posts and barrels, the door's leaf) and the shell's stack; a box's top is a foothold, except a post's, the
    // leaf's, the larder's posts' and the peis's. The benches (0.45, the plank's top) are held to STEP_UP, as the alehall's; the bed
    // stands to its furs (0.55), as the step's rule wants a bed to stop you
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};if(q.tag==='bench'){b.y0=0;b.y1=STEP_UP;}if(q.tag==='bed')b.y1=.55;SOL.push(b);
      if(!['post','door','larderpost','peis','bed'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    if(T.stack)SOL.push({x0:rx(T.stack.x0),x1:rx(T.stack.x1),z0:rz(T.stack.z0),z1:rz(T.stack.z1),y0:0,y1:9});
    // the partition across the back (the drawn plan), open at its doorway, and a leaf hung there (the prototype leaves it open)
    if(T.partition!=null){const pz=rz(T.partition),d=T.doors[0],dx=rx(d.x);SOL.push({x0:0,x1:dx-d.w/2,z0:pz-.05,z1:pz+.05,y0:0,y1:9});SOL.push({x0:dx+d.w/2,x1:W,z0:pz-.05,z1:pz+.05,y0:0,y1:9});SOL.push({x0:dx-d.w/2,x1:dx+d.w/2,z0:pz-.05,z1:pz+.05,y0:d.h,y1:9});
      intDoorAt(sc_,SOL,dx,pz,0,0,0x4a3420,{w:d.w-.04,h:d.h-.04});}
    // the bed is the resident's (the sleeper lies in it, head to the back wall, -z)
    {const b=T.bed,x=rx((b.x0+b.x1)/2),cz=rz((b.z0+b.z1)/2);INT_BEDS.push({x,z:cz+.2,y:0,owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest in the drawn chest's place, its lid to the room: along the back wall in the quarters, else along the side wall at
    // the bed's foot, turned to the aisle
    {const c=T.chest,bx=rx((c.x0+c.x1)/2),bz=rz((c.z0+c.z1)/2),side=T.plan==='one',rot=side?(c.x0<0?Math.PI/2:-Math.PI/2):0,hx=side?.28:.32,hz=side?.32:.28;
      const bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x6a4a2c);bg.position.set(bx,0,bz);bg.rotation.y=rot;sc_.add(bg);SOL.push({x0:bx-hx,x1:bx+hx,z0:bz-hz,z1:bz+hz,y0:0,y1:.5});
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'home',type:'home',house,open:false};}
    // a bought house's cellar: the hatch in the boards between the door's turn and the fire, on the walk's side away from the bed
    if(hasCellar(house)){const s=T.chimney?-1:1,hx=rx(s*Math.min(1.1,X-1.6)),hz=rz(Z-2.6);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx,.05,hz+.25);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the side walls' shuttered windows (the hall's, one every 4 m) and the open front door, by the hour
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      for(const z of T.windows)for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.6),M);m.position.set(rx(sx*(T.w/2+.08)),ry(T.floor-.04+1.55),rz(z));m.rotation.y=-sx*Math.PI/2;m.userData.daylight=true;sc_.add(m);}
      const m=new THREE.Mesh(new THREE.PlaneGeometry(T.door.w+.1,T.door.h+.1),M);m.position.set(rx(T.door.x),T.door.h/2,rz(T.door.z)+.08);m.rotation.y=Math.PI;m.userData.daylight=true;sc_.add(m);}
    // and the day in through them (S1490): a sky spot inside each window and the open door, the hall's one big opening
    kitDaylight(sc_,[...T.windows.flatMap(z=>[-1,1].map(sx=>({x:rx(sx*X),y:1.55,z:rz(z),nx:-sx,nz:0,w:.6,h:.5}))),{x:rx(T.door.x),y:T.door.h*.7,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}]);
    // the light: the fire (the long hearth or the peis), the iron lamp from the tie beam, the oil lamp by the bed, the hall's warmth. Abed
    // (23h to 5h) the house has put its lamps out but the little one by the bed, at a third, and banked the fire to 0.4 (S1441's rule).
    // The fire's embers and flames ride in a group of their own (the lamps' flames stay out of it), so a Mages' cold hearth (S676) shows
    // ash and no light until tickInterior lights it
    const KA=kitRoomAir(sc_,.4),abed=homeAsleepNow(house);if(abed)KA.fire*=.4;
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    const cold=coldHearthHouse(house),F=T.fire,hl=L(rx(F[0]),ry(F[1]+.45),rz(F[2]),0xff6a20,cold?0:1.6,9);hl.userData.lit=1.6*KA.fire;
    L(rx(T.lamp[0]),ry(T.lamp[1]),rz(T.lamp[2]),0xffaa44,abed?0:1.0,8);L(rx(T.lamp2[0]),ry(T.lamp2[1]+.1),rz(T.lamp2[2]),0xffaa44,abed?.35:.5,4);
    {const hf=new THREE.Group();hf.name='hearthFire';T.room.add(hf);
      for(const m of T.room.children.filter(m=>m.isMesh&&(m.name==='ember'||m.name==='flame'))){if(m.name==='ember'){hf.add(m);continue;}
        const P=m.geometry.attributes.position,lo=[],hi=[];for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3,z=(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3,dst=Math.hypot(x-F[0],z-F[2])<1.4&&y<F[1]+.5?lo:hi;for(let k=0;k<3;k++)dst.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));}
        const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const q=new THREE.Mesh(g,m.material);q.name='flame';return q;};
        m.geometry.dispose();T.room.remove(m);if(lo.length)hf.add(mk(lo));if(hi.length)T.room.add(mk(hi));}
      hf.visible=!cold;const holder=new THREE.Group();holder.userData.hearthFire=hf;holder.userData.hearthLight=hl;if(cold)holder.userData.coldHouse=house;sc_.add(holder);furnSwap(holder);}
    // the resident, by the fire where the walk passes it (before the peis, in a hall with a chimney), facing it
    const p=T.chimney?[T.peis.x1+.55,T.fire[2]]:T.path[2],npc={x:rx(p[0]),z:rz(p[1])},nry=Math.atan2(rx(F[0])-npc.x,rz(F[2])-npc.z);
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=nry;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true,ry:nry};
      if(abed)laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S2216 (card F9, Michael's A on #1518: as drawn, for all 68 town houses; OG-115, OG-034) — on the new look a Markish home standing as
  // the kit's town house (lot.kit.kind 'marktown', S2003: 4.2 to 6.6 m of gable by 3.4 to 7 m, two storeys jettied 0.4 m) is the town
  // house's own two floors inside (PKIT.mk.townroom, rooms.js's Session 2188), in the street's own shell and options (its stream the lot's
  // windows, so the shell inside is the shell outside): below, the stue round the fire on a peis at the stack (or under a stone hood and a
  // boarded flue), the table, the 13-riser stair up the side wall to a landing at the back; above, the loft under the roof with the bed of
  // furs, the cradle and the sacks. Drawn in metres and moved into the room's frame as the longhouse is (nothing scaled). The room is the
  // ground floor's inside; the upper floor runs on 0.4 m over the jetty, which the room's depth does not reach (the sacks stand there).
  // S2327 (Michael's A on #1653: as drawn, each trade with its own piece) — a Markish shop on a tight lot (a goods shop, armourer, barber,
  // healer or weaponsmith standing as the town house) opens on the same two floors with the stue as the trade's floor (rooms.js's
  // Session 2305, o.trade): the low shelf of stock, the keeper's walk and the counter along the wall away from the stair, the strongbox at
  // the walk's dead end, the trade's own piece on the free floor, the household's loft above. A size with no room for a counter (shop
  // null) keeps the generated room: the predicate builds the room once to know, and the build takes that room (MT_SHOP_T).
  let MT_SHOP_T=null;
  const MT_TRADES=['misc','armor','barber','potion','weapon'];
  function kitMarkTownRoom(house){const k=house&&house.kit;if(!(house&&(house.type==='home'||MT_TRADES.includes(house.type))&&k&&k.kind==='marktown'&&k.o&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.mk&&PKIT.mk.townroom))return false;
    if(house.type==='home')return true;if(house._mtShop!==undefined)return house._mtShop;
    const T=mtRoom(house),drop=T=>T.group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});house._mtShop=!!T.shop;if(T.shop){if(MT_SHOP_T)drop(MT_SHOP_T.T);MT_SHOP_T={id:house.id,T};}else drop(T);return house._mtShop;}
  function mtRoom(house){return PKIT.mk.townroom(Object.assign({},house.kit.o,{chest:false,shell:house.kit.shell},house.type==='home'?{}:{trade:house.type}),PKIT.stream(house.id+':marktown'));}
  function buildKitMarkTownRoom(house){
    const T=MT_SHOP_T&&MT_SHOP_T.id===house.id&&house.type!=='home'?MT_SHOP_T.T:mtRoom(house),I=T.inner,X=I.x1,Z=I.z1,FY=T.floors[0],W=2*X,D=2*Z,SH=T.shop;MT_SHOP_T=null;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-FY,F1=+ry(T.floors[1]).toFixed(3),FL=[0,F1],st=T.stair;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+ry(T.top).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._markTown=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-FY,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    const fr=(q,y0,y1)=>({x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0,y1}),foot=b=>FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});
    // the solids are the prototype's boxes on either floor (the peis, the stack, the table, the bench, the woodbox, the barrel, the crock,
    // the bed, the cradle, the sacks, the door's open leaf); the bench is held to STEP_UP and the table stands from its floor, as the
    // townhouse's; the bed stands to its furs (0.55). A box's top is a foothold but a tall one's. The stair's own box (its whole run) and the
    // rail's (the whole well) are the prototype's checks: here the treads and the rail are laid one by one below
    const TALL=['peis','stack','leaf','bed','shelf','cradle','sacks','counter','shelves','stand','chair','rack'];
    for(const q of T.boxes){if(q.tag==='stair'||q.tag==='rail'||q.tag==='chest'||q.tag==='strongbox')continue;const f=FL[q.fl||0];let y0=ry(q.y0),y1=ry(q.y1);
      if(q.tag==='bench'){y0=f;y1=f+STEP_UP;}else if(q.tag==='table')y0=f;else if(q.tag==='bed'){y0=f;y1=f+.55;}
      const b=fr(q,y0,y1);SOL.push(b);if(!TALL.includes(q.tag))foot(b);}
    // the stair's 12 treads (the 13th rise is onto the landing), each a foothold; under each a solid from the floor to 0.45 m below it, so
    // you cannot walk in under the stair, and climbing it nothing ahead stands over a step (the treads are 0.11 to 0.22 m deep: a solid
    // of each tread's own thickness met the body 0.3 m out two treads ahead, 0.41 m up, past STEP_UP)
    for(let k=0;k<st.n-1;k++){const zf=st.z1-k*st.going,y=ry(T.floors[0]+(k+1)*st.rise),q={x0:st.x0,x1:st.x1,z0:zf-st.going-.03,z1:zf};foot(fr(q,y,y));if(y-.45>STEP_UP)SOL.push(fr(q,0,y-.45));}
    // the rail round the well upstairs: along its open side and across its front end
    {const xr=st.x0>-X+.01?st.x0-.03:st.x1+.03,w=T.well;SOL.push(fr({x0:xr-.035,x1:xr+.035,z0:w.z0,z1:w.z1},F1,F1+.94));SOL.push(fr({x0:st.x0,x1:st.x1,z0:w.z1-.06,z1:w.z1},F1,F1+.94));}
    // the upper floor over the whole house, open over the stair's well (the landing is the floor's)
    {const wl=fr(T.well,0,0);FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:rz(T.innerUp.z1),y:F1,hole:{x0:wl.x0,x1:wl.x1,z0:wl.z0,z1:wl.z1}});}
    // the bed of furs in the loft is the resident's (the sleeper lies in it, head to -z)
    if(!SH&&T.bed){const b=fr(T.bed,0,0),x=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;INT_BEDS.push({x,z:cz+.2,y:F1,owner:'home',room:null,cz});intBedPos={x,z:cz+.2};}
    // the home's chest in the drawn chest's place at the bed's foot, its lid to the room
    if(T.chest){const c=T.chest,bx=rx((c.x0+c.x1)/2),bz=rz((c.z0+c.z1)/2),wide=c.x1-c.x0>c.z1-c.z0,rot=wide?(bz<D/2?0:Math.PI):(bx<W/2?Math.PI/2:-Math.PI/2),hx=wide?.32:.28,hz=wide?.28:.32;
      const bg=new THREE.Group(),shell=buildChestShell(bg,.45,0x6a4a2c);bg.position.set(bx,F1,bz);bg.rotation.y=rot;sc_.add(bg);SOL.push({x0:bx-hx,x1:bx+hx,z0:bz-hz,z1:bz+hz,y0:F1,y1:F1+.5});
      if(!SH)INT_BOX={x:bx,z:bz,y:F1,lid:shell.lid,g:bg,id:house.id,kind:'home',type:'home',house,open:false};}
    // a shop's strongbox (S155) at the keeper's walk's dead end, its lid to the walk; the barber's chair before its glass (S561)
    if(SH){const bx=rx(SH.chest.x),bz=rz(SH.chest.z),bg=new THREE.Group(),shell=buildChestShell(bg,.5,0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=SH.open<0?Math.PI:0;sc_.add(bg);
      SOL.push({x0:bx-.26,x1:bx+.26,z0:bz-.22,z1:bz+.22,y0:0,y1:.5});INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:'shop',type:house.type,house,open:false};
      if(house.type==='barber'&&SH.chair)INT_CHAIR={x:+rx(SH.chair.x).toFixed(3),z:+rz(SH.chair.z).toFixed(3),house};}
    // a bought house's cellar: the hatch in the boards between the door's way in and the table's wall, clear of the fire's walk
    if(hasCellar(house)){const tw=-T.ss,hx=rx(tw*Math.max(.1,X-.9)),hz=rz(I.z1-1.6),ok=!intSolidAt(hx,hz,.45,0);const at=ok?[hx,hz]:[rx(T.door.x),rz(I.z1-1.9)];
      const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(at[0],.02,at[1]);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(at[0],.05,at[1]+.25);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:at[0],z:at[1]};HATCH.x=at[0];HATCH.z=at[1];HATCH.y=0;HATCH.active=true;}
    // the day beyond the windows (a bay's on each side of either storey, the one beside the door, the two over the street) and the open
    // door, by the hour; and in through the ground floor's (S1490's sky spots)
    const sill=T.door.y0,y2=T.floors[1]-.1,w=T.w,d=T.d,ops=[],ups=[];
    {const sideAt=(len,z0)=>{const n=Math.max(1,Math.floor(len/3));return Array.from({length:n},(_,i)=>z0+(i+.5)*len/n);};
      for(const z of sideAt(d,-d/2))for(const sx of [-1,1])ops.push({x:sx*w/2,y:sill+1.0,z,sx,w:.56,h:.48});
      for(const z of sideAt(d+T.jetty,-d/2))for(const sx of [-1,1])ups.push({x:sx*w/2,y:y2+.95,z,sx,w:.56,h:.48});
      if(T.door.x)ops.push({x:-T.door.x,y:sill+1.05,z:d/2,sx:0,w:.7,h:.55});const wx=w>=5?w/4:w/4+.05;for(const k of [-1,1])ups.push({x:k*wx,y:y2+.95,z:d/2+T.jetty,sx:0,w:.6,h:.55});}
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day});
      const out=(q,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(q.w+.1,q.h+.1),M);if(q.sx){m.position.set(rx(q.x+q.sx*.08),ry(y),rz(q.z));m.rotation.y=-q.sx*Math.PI/2;}else{m.position.set(rx(q.x),ry(y),rz(q.z+.08));m.rotation.y=Math.PI;}m.userData.daylight=true;sc_.add(m);};
      for(const q of [...ops,...ups])out(q,q.y+q.h/2);out({x:T.door.x,z:d/2,sx:0,w:T.door.w,h:T.door.h},sill+T.door.h/2);}
    kitDaylight(sc_,[...ops.map(q=>({x:rx(q.sx?q.sx*X:q.x),y:ry(q.y+q.h/2),z:q.sx?rz(q.z):D,nx:-q.sx,nz:q.sx?0:-1,w:q.w,h:q.h})),{x:rx(T.door.x),y:T.door.h*.7,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}]);
    // the light: the fire, the lamp from the joists over the table, the loft's from its tie, the candles (the table's, the chest's stone
    // lamp), and the room's warmth. Abed (23h to 5h) the house has put its lamps out but the loft's, at a third, and banked the fire to
    // 0.4 (S1441's rule). The fire's embers and flames ride in a group of their own (the candles' flames stay out of it), so a Mages' cold
    // hearth (S676) shows ash and no light until tickInterior lights it
    const KA=kitRoomAir(sc_,.4),abed=homeAsleepNow(house);if(abed)KA.fire*=.4;
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    const cold=coldHearthHouse(house),F=T.fire,hl=L(rx(F[0]+(T.chimney?.4:0)),ry(F[1]+.35),rz(F[2]+(T.chimney?0:.4)),0xff6a20,cold?0:1.4,7);hl.userData.lit=1.4*KA.fire;
    for(const p of T.lamps)L(rx(p[0]),ry(p[1]),rz(p[2]),0xffaa44,p[3]?(abed?.35:.6):(abed?0:1.0),p[3]?5:7);
    {const hf=new THREE.Group();hf.name='hearthFire';T.room.add(hf);
      for(const m of T.room.children.filter(m=>m.isMesh&&(m.name==='ember'||m.name==='flame'))){if(m.name==='ember'){hf.add(m);continue;}
        const P=m.geometry.attributes.position,lo=[],hi=[];for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3,z=(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3,dst=Math.hypot(x-F[0],z-F[2])<.5&&y<F[1]+.4?lo:hi;for(let k=0;k<3;k++)dst.push(P.getX(i+k),P.getY(i+k),P.getZ(i+k));}
        const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const q=new THREE.Mesh(g,m.material);q.name='flame';return q;};
        m.geometry.dispose();T.room.remove(m);if(lo.length)hf.add(mk(lo));if(hi.length)T.room.add(mk(hi));}
      hf.visible=!cold;const holder=new THREE.Group();holder.userData.hearthFire=hf;holder.userData.hearthLight=hl;if(cold)holder.userData.coldHouse=house;sc_.add(holder);furnSwap(holder);}
    // the resident, before the fire where the walk to it ends, facing it
    // (a shop's keeper in his walk, facing between the strongbox and where you stand to buy: both before him, a witness, S368)
    const hp=T.paths[1].pts[T.paths[1].pts.length-1],npc=SH?{x:rx(SH.keeper.x),z:rz(SH.keeper.z)}:{x:rx(hp[0]),z:rz(hp[1])};let nry=Math.atan2(rx(F[0])-npc.x,rz(F[2])-npc.z);
    if(SH){const a=[rx(SH.chest.x)-npc.x,rz(SH.chest.z)-npc.z],b=[rx(SH.front[0])-npc.x,rz(SH.front[1])-npc.z],la=Math.hypot(...a)||1,lb=Math.hypot(...b)||1;nry=+Math.atan2(a[0]/la+b[0]/lb,a[1]/la+b[1]/lb).toFixed(4);}
    if(npcInsideNow(house)){const g=buildNPCMesh({role:SH?'Merchant':'Resident',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=nry;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true,ry:nry};
      if(abed&&!SH)laySleeper(intNPCMesh);}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    // S2261 — where you stand on coming in: a step in from the door (0.9 m, as the other kit rooms), on the door's line or slid along the
    // front wall to the first spot 0.35 m clear of the ground floor's solids. The room's middle 1.75 m in (intArrivalZ's) fell on the stair's
    // foot where the stair climbs the door's side wall in a shallow house (three of c1_1_s7's, the weekly run of 15 Nov: intreach)
    // (in a shop a step past the door's open leaf, the shop's own way in (S2305), so the leaf does not stand across your view of the counter)
    {const az=rz(Z-(SH?Math.max(.9,T.door.w+.15):.9)),clear=x=>!SOL.some(s=>s.y0<F1-.5&&x+.35>s.x0&&x-.35<s.x1&&az+.35>s.z0&&az-.35<s.z1),ax=[0,-.3,.3,-.5,.5,-.7,.7].map(d=>rx(T.door.x+d)).find(x=>x>.4&&x<W-.4&&clear(x));
      house._arriveX=+(ax??rx(T.door.x)).toFixed(3);house._arriveZ=+az.toFixed(3);
      if(SH)house._arriveYaw=+Math.atan2(-(rx(SH.front[0])-house._arriveX),-(rz(SH.front[1])-house._arriveZ)).toFixed(4);}
    return sc_;
  }
  // S1320 (card F9, Michael's 1 A and 2 B on #602) — on the new look an Aurennais port's inn on the quay (lot.kit.kind 'aurtavern', S1320's
  // planning) is Aurenne's tavern inside (PKIT.au.tavern with its rooms, rooms.js's Sessions 895, 1296 and 1307): the tiled room, the
  // counter across the back under its amphorae, the cooking bench, the stair of 16 risers up the west wall to a passage along the back
  // and three rooms off it, a bed, a chest and a basin in each. The same pieces as the street sees (one stream, by the town), drawn in
  // metres and moved into the room's frame as the taproom is (nothing scaled). Its doorways upstairs hang doors that open and shut (the
  // keeper lets "a bolt on the door"); room 0 is the west room, over the stair's foot, the nearest door on your right at the stair's head.
  const TAVERN_O={rooms:true,gate:1,leaves:false};
  function kitTavern(house){return !!(house&&house.type==='inn'&&house.kit&&house.kit.kind==='aurtavern'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.tavern);}
  function buildKitTavern(house){
    const T=PKIT.au.tavern(TAVERN_O,PKIT.stream(`${house.siteId}:tavern`)),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],F1=T.floors[1]-F0,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil[1]-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._tavern=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the prototype's boxes inside the walls (the loggia's and the terrace's lie outside the front door, out of reach):
    // the furniture, the stair's treads and its landing, the oil jars, the partitions upstairs; a box's top is a foothold, except a
    // partition's and the front door's open leaf
    for(const q of T.boxes){if(q.z0>=Z-.01)continue;const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};SOL.push(b);
      if(!['partition','leaf'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the upper floor over the whole house, open over the stair's well
    FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y:+F1.toFixed(3),hole:{x0:rx(T.well.x0),x1:rx(T.well.x1),z0:rz(T.well.z0),z1:rz(T.well.z1)}});
    // the three rooms off the passage: a door in each doorway, the bed in each the inn's to let, room k from the west
    T.rooms.forEach(R=>{intDoorAt(sc_,SOL,rx(R.door.x),rz(R.door.z),F1,Math.PI/2,0x6a4428,{w:R.door.w-.04,h:R.door.h-.04});});
    T.beds.forEach((b,k)=>{INT_BEDS.push({x:rx((b.x0+b.x1)/2),z:rz((b.z0+b.z1)/2),y:+F1.toFixed(3),owner:'inn',room:k,cz:rz((b.z0+b.z1)/2)});});
    intBedPos={x:INT_BEDS[INT_BEDS.length-1].x,z:INT_BEDS[INT_BEDS.length-1].z};
    // the cellar's hatch in the tiles of the front east corner, between the right table's stool and the door's walk
    if(hasCellar(house)){const hx=rx(X-.75),hz=rz(Z-.7);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx-.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the open front door and every window of both floors (the house's openings, drawn open), by the hour: a plane
    // outside each, the arch's head included (the loggia and the terrace beyond the front are the street's)
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hw=T.w/2+.08,hd=T.d/2+.08;
      const P=[],out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      const O=T.open;for(const q of O.front)out(q.x,T.yW+q.y,hd,q.w,q.h+(q.arch?q.w/2:0),Math.PI);for(const q of O.back)out(-q.x,T.yW+q.y,-hd,q.w,q.h+(q.arch?q.w/2:0),0);
      for(const q of O.side)out(hw,T.yW+q.y,q.x,q.w,q.h+(q.arch?q.w/2:0),-Math.PI/2);for(const q of O.west)out(-hw,T.yW+q.y,-q.x,q.w,q.h+(q.arch?q.w/2:0),Math.PI/2);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;} /* one mesh for them all */
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);
      // S1512 — and the sky in through the ground floor's openings, a spot inside each (kitDaylight, at 0.55): from the
      // arrival the tavern read 44 at noon and 55 at 23h, darker by day than by night as the taproom was before S1506; now 81 by day
      // (0.4 read 71: night 0.77 of the day, where the taproom keeps 0.68)
      const sky=[];for(const q of O.front)sky.push({x:rx(q.x),z:D,nx:0,nz:-1,q});for(const q of O.back)sky.push({x:rx(-q.x),z:0,nx:0,nz:1,q});
      for(const q of O.side)sky.push({x:W,z:rz(q.x),nx:-1,nz:0,q});for(const q of O.west)sky.push({x:0,z:rz(-q.x),nx:1,nz:0,q});
      kitDaylight(sc_,sky.filter(o=>ry(T.yW+o.q.y)<F1-.3).map(o=>({x:o.x,y:ry(T.yW+o.q.y+o.q.h*.7),z:o.z,nx:o.nx,nz:o.nz,w:o.q.w,h:o.q.h})),.55);}
    // the light: the brass lamps (over the left table, by the counter, in the well and over the passage), the braziers' glow, and the
    // room's warmth; one more in each guest room
    const KA=kitRoomAir(sc_,.42);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    for(const P of T.lamps)L(rx(P[0]),ry(P[1]),rz(P[2]),0xffaa44,P[1]>T.floors[1]?.7:1.3,P[1]>T.floors[1]?6:8);
    {const B=T.braziers[0];L(rx(B[0]-.3),ry(B[1]+.4),rz(B[2]+.4),0xff6a20,1.0,5);}
    for(const R of T.rooms)L(rx((R.x0+R.x1)/2),F1+1.6,rz(Z-1.2),0xffb070,.45,4);
    // S1523 (#805, Michael's C: each island its own) — Aurenne's wall lamps and lamp stands (the concept's halls.js). A bronze wall lamp in
    // the middle of each stretch of the east, west and back walls at least 0.6 m clear (0.2 m from a window, the cooking bench, the stair
    // and its landing, the counter's shelves; 0.5 m from a corner); the front's arcade is left to the street's light. Two stands on the
    // floor, each at the clear spot nearest the concept's (±2.2, 0.95): 0.45 m off the furniture, 0.6 m off the walks, 0.8 m off a wall
    if(PKIT.halls){const list=[],M=.2,G=T.boxes.filter(q=>q.y0<T.floors[1]-.3&&q.z0<Z),O=T.open,low=q=>T.yW+q.y<T.floors[1]-.3;
      for(const [along,lim,at,n,wins,tags] of [['z',Z,X,-1,O.side.filter(low).map(q=>[q.x,q.w]),['cookbench']],['z',Z,-X,1,O.west.filter(low).map(q=>[-q.x,q.w]),['stair','landing','oiljar']],['x',X,-Z,1,O.back.filter(low).map(q=>[-q.x,q.w]),['landing','counter']]]){
        const bl=[[-lim-1,-lim+.5],[lim-.5,lim+1]];for(const [c,w] of wins)bl.push([c-w/2-M,c+w/2+M]);
        for(const q of G)if(tags.includes(q.tag))bl.push(along==='z'?[q.z0-M,q.z1+M]:[q.x0-M,q.x1+M]);
        bl.sort((a,b)=>a[0]-b[0]);let s=-lim;for(const [a,b] of bl){if(a-s>=.6){const c=(s+a)/2;list.push(along==='z'?{type:'walllamp',x:rx(at),y:0,z:rz(c),nx:n,nz:0}:{type:'walllamp',x:rx(c),y:0,z:rz(at),nx:0,nz:n});}s=Math.max(s,b);}}
      const rect=(x,z,q)=>Math.hypot(Math.max(q.x0-x,0,x-q.x1),Math.max(q.z0-z,0,z-q.z1)),seg=(x,z,[a,b],[c,d])=>{const L2=(c-a)**2+(d-b)**2,t=L2?Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/L2)):0;return Math.hypot(x-a-t*(c-a),z-b-t*(d-b));};
      const walks=[T.path,T.paths[0][1]],clear=(x,z)=>G.every(q=>rect(x,z,q)>=.45)&&walks.every(P=>P.slice(1).every((p,k)=>seg(x,z,P[k],p)>=.6));
      for(const [tx,tz] of [[-2.2,.95],[2.2,.95]]){let best=null;for(let x=-X+.8;x<=X-.8;x+=.05)for(let z=-Z+.8;z<=Z-.8;z+=.05){const d=Math.hypot(x-tx,z-tz);if((!best||d<best[2])&&clear(x,z))best=[x,z,d];}
        if(best){list.push({type:'stand',x:rx(best[0]),y:0,z:rz(best[1])});SOL.push({x0:rx(best[0])-.18,x1:rx(best[0])+.18,z0:rz(best[1])-.18,z1:rz(best[1])+.18,y0:0,y1:1.55});}}
      const HF=PKIT.halls.fixtures(list);sc_.add(HF.group);sc_.userData.hallTick=HF.tick;house._hallFix=HF;
      for(const f of HF.lights){const l=new THREE.PointLight(new THREE.Color(...f.col),f.k*KA.lamp,f.r);l.position.set(...f.p);l.userData.hallFix=f.type;sc_.add(l);}}
    // the keeper behind the counter, between it and the shelves, facing the room
    const C=T.counter,npc={x:rx((C.x0+C.x1)/2),z:rz(C.z0-.3)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Innkeeper',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:rx(C.x0+.3),maxX:rx(C.x1-.3),speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1368 (card F9, Michael's A on #660) — on the new look a Gatelands town's coaching inn (lot.kit.kind 'coachinn', S1339) is its own
  // room inside (PKIT.gl.coachRoom, rooms.js's Session 1351, with three rooms to let across the first floor's front): the taproom 11.7
  // by 8.1 m inside the street's own 12.6 by 9 m front (the open hearth under the west stack, the bar across the back, three tables and
  // the coach passengers' corner at the east grate), the dog-leg stair in the fourth bay, and up it a corridor on each floor with the
  // rooms off it, eight in all. It is drawn in metres and moved into the room's frame as the taproom is (nothing scaled). Room k is the
  // prototype's order: the first floor's three front rooms from the west, the second floor's three, then the first floor's two behind.
  const COACH_ROOM_NAMES=['west front room on the first floor','middle front room on the first floor','east front room on the first floor','west front room on the second floor','middle front room on the second floor','east front room on the second floor','west back room on the first floor','east back room on the first floor'];
  function kitCoachRoom(house){return !!(house&&house.type==='inn'&&house.kit&&house.kit.kind==='coachinn'&&!house.coachInn&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.coachRoom);}
  function buildKitCoachRoom(house){
    const T=PKIT.gl.coachRoom({first:'rooms',color:house.kit.colour,paint:house.kit.paint},PKIT.stream(house.id+':coachroom')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,FL=T.floors.map(y=>+(y-F0).toFixed(3));
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceils[2]-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(T.door.x).toFixed(3);house._coachRoom=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x120a06);sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8*SCALE.ROOM_K,Math.max(W,D)*2.4*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,+(T.door.h-T.door.w/2).toFixed(3)];sc_.add(E);} /* S1396 — the front door's leaf, as the old builder's door records it (scalerooms) */
    // the solids are the prototype's boxes (the furniture, the partitions of each floor, the breasts, the cupboard under the flights,
    // the rail round the well on the top floor, the doors' leaves); a seat or a table stands from its floor (its legs are not boxes),
    // so you step up onto a bench or a chair (0.44, held to STEP_UP); a box's top is a foothold, except a wall's, the rail's and a leaf's
    for(const q of T.boxes){if(q.tag==='hearthstone')continue;const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};
      if(['bench','chair','stool'].includes(q.tag)){b.y0=FL[q.fl];b.y1=FL[q.fl]+STEP_UP;}else if(q.tag==='table')b.y0=FL[q.fl];SOL.push(b);
      if(!['partition','wellrail','leaf','breast'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the stair's treads and half-landings (the prototype keeps them as lists, not boxes): each a solid of its own thickness and a foothold
    for(const q of T.steps){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y)-.22,y1:ry(q.y)};SOL.push(b);FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    for(const q of T.landings){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y)-.2,y1:ry(q.y)};SOL.push(b);FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the two upper floors over the whole house, each open over the stair's well
    const hole={x0:rx(T.well.x0),x1:rx(T.well.x1),z0:rz(T.well.z0),z1:rz(T.well.z1)};
    for(const y of [FL[1],FL[2]])FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y,hole});
    // the eight rooms off the corridors: a door in each doorway (the prototype leaves them open), the bed in each the inn's to let, room k
    T.rooms.forEach(R=>{intDoorAt(sc_,SOL,rx(R.door.x),rz(R.door.z),FL[R.fl],Math.PI/2,0x4a3420,{w:R.door.w-.04,h:R.door.h-.04});});
    T.rooms.forEach((R,k)=>{const b=R.bed;INT_BEDS.push({x:rx((b.x0+b.x1)/2),z:rz((b.z0+b.z1)/2),y:FL[R.fl],owner:'inn',room:k,cz:rz((b.z0+b.z1)/2)});});
    intBedPos={x:INT_BEDS[INT_BEDS.length-1].x,z:INT_BEDS[INT_BEDS.length-1].z};
    // the cellar's hatch in the flags of the front west corner, between the window table's bench and the gable
    if(hasCellar(house)){const hx=rx(-X+.6),hz=rz(Z-.55);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond every window of the three floors and the open front and back doors, by the hour: one mesh of planes outside them
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hw=T.w/2+.08,hd=T.d/2+.08;
      const P=[],out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.1,h+.1).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows){if(q.face==='front')out(q.x,q.y,hd,q.w,q.h,Math.PI);else if(q.face==='back')out(q.x,q.y,-hd,q.w,q.h,0);else if(q.face==='right')out(hw,q.y,q.z,q.w,q.h,-Math.PI/2);else out(-hw,q.y,q.z,q.w,q.h,Math.PI/2);}
      out(T.door.x,F0,hd,T.door.w,T.door.h,Math.PI);out(T.back.x,F0,-hd,T.back.w,T.back.h,0);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the light: the open hearth and the passengers' grate, the lantern over the bar and the one over their long table, one on each
    // corridor, one over each floor's front rooms and one over the first floor's back rooms, and the room's warmth (nine in all)
    const KA=kitRoomAir(sc_,.45);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    for(const F of T.fires.filter(f=>f[3]===0))L(rx(F[0]+(F[0]<0?.6:-.4)),ry(F[1]+.3),rz(F[2]),0xff6a20,F[4]==='open'?1.5:1.0,F[4]==='open'?7:5);
    const tap=T.lamps.filter(p=>p[3]===0),barL=tap[0],coachL=tap.find(p=>p[0]>4)||tap[tap.length-1];
    for(const p of [barL,coachL])L(rx(p[0]),ry(p[1]),rz(p[2]),0xffaa44,1.4,8);
    const cz=(T.corridor.z0+T.corridor.z1)/2;
    for(const fl of [1,2]){L(W/2,FL[fl]+2.0,rz(cz),0xffaa44,.6,8);L(W/2,FL[fl]+1.7,rz((T.corridor.z1+Z)/2),0xffb070,.55,7);}
    L(W/2,FL[1]+1.7,rz((-Z+T.corridor.z0)/2),0xffb070,.5,7);
    // the innkeeper behind the bar, between it and the rack of kegs, facing the room
    const npc={x:rx((T.bar.x0+T.bar.x1)/2),z:rz(T.bar.z0-.2)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Innkeeper',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=Math.PI;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:rx(T.bar.x0+.3),maxX:rx(T.bar.x1-.3),speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1326 (card F9; OG-043, OG-061) — on the new look an Aurennais town's church standing as the Church of the Weaver (lot.kit.kind
  // 'aurchurch', S1305) is its own room inside (PKIT.au.churchHall, rooms.js's Session 947): the nave 12.4 m square and 10.1 m to the
  // ceiling, open in an oculus into the drum and the painted dome; the bier of the dead under it, the benches by the door, the altar on
  // the sanctuary under the gilt shuttle. The shell is the street's church (one stream, by the town), drawn in metres and moved into the
  // room's frame as the tavern is (nothing scaled). The priest keeps his vigil between the sanctuary's step and the bier's head.
  function kitChurchHall(house){return !!(house&&house.type==='church'&&house.kit&&(house.kit.kind==='aurchurch'||house.kit.kind==='aurchapel')&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.churchHall);}
  function buildKitChurchHall(house){
    const O=(house.kit.kind==='aurchapel'&&house.kit.o)||{rank:'town',w:14,tower:1},T=PKIT.au.churchHall(Object.assign({shell:`${house.siteId}:church`},O),PKIT.stream(house.id+':churchhall')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*X,D=2*Z,Ci=PKIT.au.churchBox(O).inner; /* S1690 — a village's chapel (AU_VCH, S1485) is the same room at its own 12 m */
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil-F0).toFixed(3);house._exitD=.8;house._exitW=1.3;house._exitX=+rx(T.door.x).toFixed(3);house._churchHall=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x0e0c0a);sc_.fog=new THREE.Fog(0x0e0c0a,Math.max(W,D)*1.2*SCALE.ROOM_K,Math.max(W,D)*3*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the prototype's boxes: the sanctuary and its step, the altar, the lectern, the bier, its candlesticks, the benches,
    // the door's leaves; a bench stands from the floor (its legs are not boxes) and the lectern to its desk; a box's top is a foothold,
    // except a candlestick's, the lectern's and a leaf's
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};if(q.tag==='bench')b.y0=0;if(q.tag==='lectern')b.y1=ry(T.lectern.y);SOL.push(b);
      if(!['candlestick','lectern','leaf'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the day beyond the great door and the tall windows (three on each wall, two beside the door), by the hour: one mesh of planes
    // outside them, each as large as its opening with its arch (the wall hides the rest); the drum's twelve lights are the shell's own
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.45:.08;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),hw=Ci.W/2+.08,ww=Math.min(1.5,Ci.W*.08),wh=Ci.H*.42+.2,wy=Ci.pl+3.2;
      const P=[],out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.2,h).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      const tall=[0,1,2].map(i=>-Ci.W/2+(i+.5)*Ci.W/3);
      out(T.door.x,Ci.pl,hw,T.door.w,T.door.h+.2,Math.PI);for(const sx of [-1,1])out(sx*Ci.W*.3,wy,hw,ww,wh,Math.PI);
      for(const x of tall){out(x,wy,-hw,ww,wh,0);out(hw,wy,x,ww,wh,-Math.PI/2);out(-hw,wy,x,ww,wh,Math.PI/2);}
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the light: the day down through the oculus from the drum's lights, the ring of twelve lamps, the altar's candles, the bier's four,
    // the stone's cool dimness, and the day off the pale floor onto the ceiling round the oculus (a hemisphere's ground colour)
    sc_.add(new THREE.AmbientLight(0xffc890,.3));sc_.add(new THREE.HemisphereLight(0xe8ecf0,0xd8c4a4,.15+.35*dayK));
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i,d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(X,ry(T.oculus.y),Z,0xe8eef8,.25+1.35*dayK,22);L(X,ry(T.ring.y-.2),Z,0xffaa44,1.2,10);
    {const A=T.altar;L(rx((A.x0+A.x1)/2),ry(A.y+.9),rz(A.z1+.4),0xffb060,.9,6);}L(X,ry(F0+1.9),Z,0xffb060,.8,5);
    // the priest between the sanctuary's step and the bier's candlesticks, facing the door
    const npc={x:rx(0),z:rz(T.sanctuary.z1+.34+.65)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:'Priest',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1963 (card F9; rooms.js's aurenneLibrary of Session 948; OG-043, the canon's §1.3) — on the new look the Mages' academy in Aurenne's
  // capital (S1959, at the drawn 30 m with three towers) is its library inside: the loggia behind the arcade, the cedar lattice screen and its
  // three doorways, the presses of codices and scrolls between the windows and the towers' feet, the rolling ladder, four reading tables
  // with their benches and brass lamps, two copyists' desks, the armillary sphere under the observatory, the painted beams. The shell is the
  // street's academy (one stream, by the city), drawn in metres and moved into the room's frame as the church is (nothing scaled). The door is
  // the arcade's arch at x 10, where the prototype's walks come in: the middle arch has the loggia's stone bench across it. Nobody keeps it.
  function kitLibrary(house){return !!(house&&house.type==='academy'&&house.kit&&house.kit.kind==='library'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.au&&PKIT.au.library);}
  function buildKitLibrary(house){
    const T=PKIT.au.library({shell:house.kit.shell},PKIT.stream(house.id+':library')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floor,W=2*X,D=2*Z,arch=T.paths[0][0][0];
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0;
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.ceil-F0).toFixed(3);house._exitD=.8;house._exitW=1.0;house._exitX=+rx(arch).toFixed(3);house._library=T;
    house._arriveX=house._exitX;house._arriveZ=+(D-1.0).toFixed(3);
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x0e0c0a);sc_.fog=new THREE.Fog(0x0e0c0a,Math.max(W,D)*1.2*SCALE.ROOM_K,Math.max(W,D)*3*SCALE.ROOM_K);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    // the solids are the prototype's boxes; the screen's are its sill and posts, so each stretch of lattice is stood up to the screen's
    // head (3.3 m) to keep you to its doorways; the tops of the benches, the window seats, the stools, the tables and the loggia's bench
    // are footholds (not the presses, the ladder, the towers' feet, the screen, the desks' legs, the armillary)
    // the armillary's box is taken in to its rings' reach (0.52 m, the prototype's 0.55): the walk from the screen's middle doorway to the ladder
    // passes 0.25 m off it
    const FOOT=['bench','seat','stool','table','loggiabench'];
    for(const q of T.boxes){const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:Math.max(0,ry(q.y0)),y1:ry(q.y1)};if(q.tag==='screen')b.y1=Math.max(b.y1,3.3);if(q.tag==='armillary'){const A_=T.armillary,e=A_.r+.02;b.x0=rx(A_.x-e);b.x1=rx(A_.x+e);b.z0=rz(A_.z-e);b.z1=rz(A_.z+e);}SOL.push(b);
      if(FOOT.includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    house._libraryPaths=T.paths.map(P=>P.map(([x,z])=>[rx(x),rz(z)]));
    // the day: one plane past the arcade's columns, at the apron's edge, so the columns stand against it, and one outside each of the
    // other windows (the front's tall lights over the arcade, the back's and the ends' two rows), by the hour
    const A=PKIT.au.academyBox({w:30,towers:3}).inner,hd=A.D/2,hw=A.W/2;
    const hr=typeof gameHour==='function'?gameHour():12;
    {const day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),P=[];
      const out=(x,y,z,w,h,a)=>{const g=new THREE.PlaneGeometry(w+.2,h+.2).toNonIndexed();g.rotateY(a);g.translate(rx(x),ry(A.pl+y+h/2),rz(z));P.push(g.attributes.position.array);g.dispose();};
      out(0,-A.pl,hd+3.6,A.W+6,5.6,Math.PI);
      const n=Math.round(A.W/3.4),span=A.W/n;for(let i=0;i<n;i++)out(-hw+(i+.5)*span,6.0,hd+.08,1.1,3.2,Math.PI);
      const rest=len=>{const xs=[],k=Math.max(1,Math.round(len/4));for(let i=0;i<k;i++)xs.push(-len/2+(i+.5)*len/k);return xs;};
      for(const x of rest(A.W)){out(x,1.8,-hd-.08,.8,1.6,0);out(x,6.2,-hd-.08,1.0,2.8,0);}
      for(const z of rest(A.D-2*A.T))for(const sx of [-1,1]){out(sx*(hw+.08),1.8,z,.8,1.6,-sx*Math.PI/2);out(sx*(hw+.08),6.2,z,1.0,2.8,-sx*Math.PI/2);}
      const Fa=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){Fa.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Fa,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // the day in through the arcade (its three arches before the screen's doorways), then the four reading lamps
    {const n=Math.round(A.W/3.4),span=A.W/n,aw=span-.9;kitDaylight(sc_,T.screen.doors.map(x=>{const ax=-hw+(Math.floor((x+hw)/span)+.5)*span;return {x:rx(ax),y:3.2,z:D,nx:0,nz:-1,w:aw,h:4.6};}),.25);} /* a quarter: three arches of 2.4 by 4.6 m at the cap would light the loggia whiter than the street */
    const KA=kitRoomAir(sc_,.45);
    for(const [x,y,z] of T.lamps){const l=new THREE.PointLight(0xffc070,.9*KA.lamp,8);l.position.set(rx(x),ry(y),rz(z));sc_.add(l);}
    return sc_;
  }
  // S1703 (card F9, Michael's C on #352; rooms.js's gatelandsGuildHall, Sessions 939, 965 and 966; OG-043) — on the new look a town's guild
  // hall standing as the kit's own hall (PKIT.gl.PLANS.guildhall, lot.kit.kind 'guildhall', S1083) is that hall inside: the hall open to its
  // three arch-braced trusses, the hearth in the west gable, the long table, the steward's desk facing the great door with the notice board
  // behind it, the rack (or the Mages' potion shelves), the stands (or the still), the pell (or the lectern), the gallery along the back wall
  // at 3.2 m, the stair up to it along the partition, the dormitory of six beds over the steward's room, and the steward's room through the
  // partition's door. Drawn in metres and moved into the room's frame as the taproom is (nothing scaled). The beds are the guild's; the three
  // members stand in the hall; the Mages' shelf book is on the gallery's middle press; the cellar's hatch is in the steward's room.
  function kitGuildHall(house){return !!(house&&(house.type==='guild_f'||house.type==='guild_m')&&house.kit&&house.kit.kind==='guildhall'&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.gl&&PKIT.gl.guildHall);}
  function buildKitGuildHall(house){
    const F_=house.type==='guild_f',T=PKIT.gl.guildHall({guild:F_?'fighters':'mages',shell:house.id+':guildshell'},PKIT.stream(house.id+':guildhall')),I=T.inner,X=I.x1,Z=I.z1,F0=T.floors[0],F1=T.floors[1]-F0,W=2*X,D=2*Z;
    const rx=x=>x+X,rz=z=>z+Z,ry=y=>y-F0,reg=house.reg||'irish';
    house._counterFront=null;house.intW=W;house.intD=D;house._roomH=+(T.roofY(0)-T.lining-F0).toFixed(3);house._exitD=.8;house._exitW=1.3;house._exitX=+rx(T.door.x).toFixed(3);house._guildHall=T;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x100c08);sc_.fog=new THREE.Fog(0x100c08,Math.max(W,D)*1.2*SCALE.ROOM_K,Math.max(W,D)*3*SCALE.ROOM_K);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    T.group.position.set(X,-F0,Z);T.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(T.group);
    {const E=new THREE.Object3D();E.position.set(rx(T.door.x),0,D);E.userData.entrance=true;E.userData.leaf=[T.door.w,T.door.h];sc_.add(E);} /* S2018 — the entrance and its leaf, as the other kit rooms mark theirs */
    // the solids are the prototype's boxes (the furniture, the hearth's jambs, the gallery's posts and rail, the stair's treads, the beds and
    // chests, the leaves); a bench, the stool and the chair stand from the floor; a box's top is a foothold, except a leaf's, a rail's, a
    // post's, the stands', the lectern's and the grindstone's
    for(const q of T.boxes){if(q.tag==='hearthstone')continue;const b={x0:rx(q.x0),x1:rx(q.x1),z0:rz(q.z0),z1:rz(q.z1),y0:ry(q.y0),y1:ry(q.y1)};if(['bench','gbench','stool','chair'].includes(q.tag))b.y0=q.fl?F1:0;SOL.push(b);
      if(!['leaf','rail','post','stand','lectern','grind','breast'].includes(q.tag))FOOTHOLDS.push({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.y1});}
    // the hearth's breast whole (its jambs are boxes; the firebox between them is not walked into), and the partition, a wall from the floor
    // to the lining but for its two doors: the steward's room's on the ground floor, the dormitory's off the gallery
    {const H=T.hearth[0];SOL.push({x0:0,x1:rx(H),z0:rz(-1.2),z1:rz(1.2),y0:0,y1:F1+.6});}
    {const P=T.part,x0=rx(P.x0),x1=rx(P.x1),top=house._roomH,dS=T.doors.steward,dD=T.doors.dorm;
      SOL.push({x0,x1,z0:0,z1:rz(dS.z0),y0:0,y1:F1},{x0,x1,z0:rz(dS.z1),z1:D,y0:0,y1:F1});
      SOL.push({x0,x1,z0:0,z1:rz(dD.z0),y0:F1,y1:top},{x0,x1,z0:rz(dD.z1),z1:D,y0:F1,y1:top});}
    // upstairs: the gallery along the back wall (and through the partition's doorway) and the dormitory's floor over the steward's room
    FOOTHOLDS.push({x0:0,x1:rx(T.part.x1),z0:0,z1:rz(T.gallery.z1),y:F1},{x0:rx(T.part.x1),x1:W,z0:0,z1:D,y:F1}); /* the gallery's floor runs through the dormitory's doorway */
    // the dormitory's six beds, the guild's, each recorded by its foot half (0.5 m in from the foot): the chest at its foot (0.45 m, over a
    // step) keeps you in the aisle, 1.77 m from a bed's middle and past the 1.6 m reach (intreach); from the foot half it is 1.3, and the
    // aim's box (0.5 m either way, bedAimed) is still all bed
    T.beds.forEach((b,k)=>{INT_BEDS.push({x:rx(b.x0+.5),z:rz((b.z0+b.z1)/2),y:+F1.toFixed(3),owner:'guild',room:null,cz:rz((b.z0+b.z1)/2)});});
    intBedPos={x:INT_BEDS[0].x,z:INT_BEDS[0].z};
    // the Mages' copy of the guild's book, on the gallery's middle press (shelfPrompt, 86: the press's front at its floor)
    if(!F_&&T.presses&&T.presses.length){const [a,b]=T.presses[Math.floor(T.presses.length/2)];INT_SHELF={x:rx((a+b)/2),z:rz(-Z+.2),y:+F1.toFixed(3),hx:+((b-a)/2).toFixed(3),hz:.2,nx:0,nz:1,id:house.id,house};}
    // the cellar's hatch in the flags of the steward's room, between the chair and the front wall
    if(hasCellar(house)){const hx=rx(X-1.0),hz=rz(Z-1.6);const lid=new THREE.Mesh(new THREE.BoxGeometry(.8,.04,.8),new THREE.MeshLambertMaterial({color:0x3a2612}));lid.position.set(hx,.02,hz);sc_.add(lid);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.015,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.25,.05,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // the day beyond the great door and the windows on all four faces: one mesh of planes outside them, by the hour
    {const hr=typeof gameHour==='function'?gameHour():12,day=hr>=7&&hr<18?0xc4d0dc:hr>=5&&hr<20?0x8a7a7a:0x0e1420,M=new THREE.MeshBasicMaterial({color:day}),P=[];
      const RY={front:Math.PI,back:0,left:Math.PI/2,right:-Math.PI/2},NO={front:[0,1],back:[0,-1],left:[-1,0],right:[1,0]};
      const out=(f,x,y,z,w,h)=>{const g=new THREE.PlaneGeometry(w+.2,h+.2).toNonIndexed();g.rotateY(RY[f]);const n=NO[f];g.translate(rx(x+n[0]*.08),ry(y+h/2),rz(z+n[1]*.08));P.push(g.attributes.position.array);g.dispose();};
      for(const q of T.windows)out(q.face,q.x,q.y,q.z,q.w,q.h);out('front',T.door.x,F0,T.door.z,T.door.w,T.door.h);
      const A=new Float32Array(P.reduce((n,a)=>n+a.length,0));let o=0;for(const a of P){A.set(a,o);o+=a.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));const m=new THREE.Mesh(g,M);m.userData.daylight=true;sc_.add(m);}
    // and the day in through the great door and the hall's ground-floor lights (S1490's kitDaylight, at the barn's 0.4)
    kitDaylight(sc_,[...T.windows.filter(q=>(q.face==='front'||q.face==='back')&&ry(q.y)<F1-.3&&q.x<T.part.x0).map(q=>({x:rx(q.x),y:ry(q.y+q.h*.7),z:q.face==='front'?D:0,nx:0,nz:q.face==='front'?-1:1,w:q.w,h:q.h})),
      {x:rx(T.door.x),y:T.door.h*.7,z:D,nx:0,nz:-1,w:T.door.w,h:T.door.h}],.4);
    // the light: the hearth's fire, the wheel of candles, the dormitory's lamp, a lamp in the steward's room, and the Mages' still
    const KA=kitRoomAir(sc_,.42);
    const L=(x,y,z,c,i,d)=>{const l=new THREE.PointLight(c,i*(c===0xff6a20?KA.fire:KA.lamp),d);l.position.set(x,y,z);sc_.add(l);return l;};
    L(rx(T.fire[0]+.6),ry(T.fire[1]+.3),rz(T.fire[2]),0xff6a20,1.6,8);L(rx(T.lamp[0]),ry(T.lamp[1]),rz(T.lamp[2]),0xffaa44,1.7,11);L(rx(T.dormLamp[0]+.3),ry(T.dormLamp[1]),rz(T.dormLamp[2]),0xffaa44,.7,6);
    L(rx((T.stTable.x0+T.stTable.x1)/2),ry(F0+2.2),rz(T.stTable.z1),0xffb070,.6,5);
    if(T.still&&T.still.glow)L(rx(T.still.glow[0]),ry(T.still.glow[1]+.3),rz(T.still.glow[2]-.4),0x60ff80,.8,4);
    // S1921 (#805, Michael's C: each island its own; what S1523 left owed) — the Gatelands' candle sconces (the concept's halls.js) and
    // candles on the long table. The hall's ground floor west of the partition: one in the middle of each stretch of the front and back
    // walls at least 0.6 m clear (0.2 m from a low window, the great door and its open leaf, the weapon stands, the still, the rack, the
    // shelves and the board; 0.5 m from the hearth's gable and the partition), one on the partition's face between the stair's foot and
    // the steward's door, and one on the hall's face of each of the gallery's three posts; two candles on the table. Lamps by the hour, as the wheel of candles
    if(PKIT.halls){const list=[],M=.2,low=q=>q.y<T.floors[1]-.3,xE=T.part.x0,bx_=t=>T.boxes.filter(q=>q.tag===t);
      const walls=[['front',Z,-1,[...T.windows.filter(q=>q.face==='front'&&low(q)).map(q=>[q.x-q.w/2,q.x+q.w/2]),[T.door.x-T.door.w/2,T.door.x+T.door.w/2],...bx_('leaf').filter(q=>q.z1>Z-.3&&q.y0<1).map(q=>[q.x0,q.x1]),...bx_('stand').map(q=>[q.x0,q.x1]),...bx_('still').map(q=>[q.x0,q.x1])]],
        ['back',-Z,1,[...T.windows.filter(q=>q.face==='back'&&low(q)).map(q=>[q.x-q.w/2,q.x+q.w/2]),...bx_('rack').map(q=>[q.x0,q.x1]),...(T.shelves||[]).map(q=>[q.x0,q.x1]),[T.board.x0,T.board.x1]]]];
      for(const [face,zw,nz,spans] of walls){const bl=[[-X-1,-X+.5],[xE-.5,X+1],...spans.map(([a,b])=>[a-M,b+M])];
        bl.sort((a,b)=>a[0]-b[0]);let x=-X;for(const [a,b] of bl){if(a-x>=.6)list.push({type:'sconce',x:rx((x+a)/2),y:0,z:rz(zw),nx:0,nz});x=Math.max(x,b);}}
      {const a=T.stair.z1+M,b=T.doors.steward.z0-M;if(b-a>=.6)list.push({type:'sconce',x:rx(xE),y:0,z:rz((a+b)/2),nx:-1,nz:0});}
      for(const p of bx_('post'))list.push({type:'sconce',x:rx((p.x0+p.x1)/2),y:0,z:rz(p.z1),nx:0,nz:1});
      {const t=T.table;for(const f of [.3,.7])list.push({type:'tablecandle',x:rx(t.x0+(t.x1-t.x0)*f),y:ry(t.y),z:rz((t.z0+t.z1)/2)});}
      const HF=PKIT.halls.fixtures(list);sc_.add(HF.group);sc_.userData.hallTick=HF.tick;house._hallFix=HF;
      for(const f of HF.lights){const l=new THREE.PointLight(new THREE.Color(...f.col),f.k*KA.lamp,f.r);l.position.set(...f.p);l.userData.hallFix=f.type;sc_.add(l);}}
    // the members, off the arrival and the walks: one behind the long table's far bench, one by the practice floor, one by the hearth
    // under the gallery's west end
    guildMembers(sc_,house,F_,reg,[[rx(-3.9),rz(T.table.z0-1.15)],[rx(T.pell.x+.9),rz(T.pell.z+.7)],[rx(-5.4),rz(T.gallery.z1+.75)]],{x0:rx(-X+1),x1:rx(T.part.x0-.6),z0:rz(T.gallery.z1+.4),z1:D-1});
    // the steward behind the desk, beside the stool, facing the great door
    const npc={x:rx(T.desk.x1-.3),z:rz(T.desk.z0-.32)};
    if(npcInsideNow(house)){const g=buildNPCMesh({role:F_?'guard':'scholar',name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
      g.rotation.y=0;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
      intNPCMesh.userData.amble={wa:0,wt:1,minZ:npc.z,maxZ:npc.z,minX:npc.x,maxX:npc.x,speed:.25,paused:true};}
    else{intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }
  // S1703 — a guild hall's three members, stood at spots [[x, z] ×3] of the room's ground floor (the old room's and the kit hall's)
  function guildMembers(sc_,house,F_,reg,spots,box){
    const memberRoles=F_?['Blade','Warden','Recruit']:['Adept','Novice','Evoker'];
    const names=NAMES[reg]||NAMES.irish;
    for(let k=0;k<3;k++){const nm=pick(Math.random,Math.random()<.5?names.m:names.f);const def={name:nm,role:memberRoles[k]+' of the '+(F_?'Fighters':'Mages'),ico:F_?'⚔':'✨',greeting:F_?["Steward's at the desk.","New? Don't touch the racks.","Come to spar sometime."]:["Mind the cauldron.","Have you read the board?","The Archmage sees everyone eventually."],topics:[{label:'What is it like here?',response:F_?'Beds, bread, and the odd broken nose. Better than the road.':'Quiet, mostly. Until something on a shelf goes off.'},{label:'Any advice?',response:F_?'Take the small jobs first. Beasts don\'t care about your rank.':'Never carry a relic in your bare hands longer than you must.'},{label:'Farewell.',bye:true}]};
      const g=buildNPCMesh({role:F_?'guard':'scholar',name:nm,people:keeperPeople(house),bCol:F_?0x5a2020:0x203a6a,sCol:0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});const [x,z]=spots[k];g.position.set(x,0,z);g.rotation.y=Math.random()*Math.PI*2;sc_.add(g);
      INT_NPCS.push({g,def,wa:0,wt:1,walk:false,box});}
  }
  function buildInteriorFor(house){
    const reg=house.reg||'irish',type=house.type||'misc',st=house.style||'irish';
    INT_BED_NATION=nationAt(house.doorX,house.doorZ); // S288 — the beds' wood
    furnFree();
    house._exitX=null;house._arriveX=null;house._arriveZ=null;house._eyeMax=null;house._exitText=null;house._exitZ=null; /* S1276 (S1392: and where you arrive) — the door in the middle unless the room built now says otherwise */
    if(shipBaseOk(house))return buildShipBase(house); /* S1555 — your kit sloop's hold, in her own lines (85-world-sea.js) */
    if(kitTaproom(house))return buildKitTaproom(house); /* S1161 — the kit's taproom, at its true size */
    if(kitAlehall(house))return buildKitAlehall(house); /* S1288 — the Mark's alehall, at its true size */
    if(kitTavern(house))return buildKitTavern(house); /* S1320 — Aurenne's tavern on the quay, at its true size */
    if(kitCoachRoom(house))return buildKitCoachRoom(house); /* S1368 — a town's coaching inn inside, at its true size */
    if(kitCottage(house))return buildKitCottage(house); /* S1392 — a Gatelands village's cottage inside, at its true size */
    if(kitTownhouse(house))return buildKitTownhouse(house); /* S1437 — a Gatelands town's townhouse inside, at its true size */
    if(kitMerchant(house))return buildKitMerchant(house); /* S2272 — a Gatelands town's shop in the merchant's house, at its true size (#1574 A) */
    if(kitFarmhouse(house))return buildKitFarmhouse(house); /* S1459 — a Gatelands village farm's house inside, at its true size */
    if(kitByre(house))return buildKitByre(house); /* S1480 — a Gatelands farm's byre inside, at its true size */
    if(kitBarn(house))return buildKitBarn(house); /* S1475 — a Gatelands farm's barn inside, at its true size */
    if(kitForge(house))return buildKitForge(house); /* S1860 — a Gatelands smithy's forge inside, at its true size */
    if(kitApothecary(house))return buildKitApothecary(house); /* S1876 — a Gatelands village's apothecary inside, at its true size */
    if(kitCourtHouse(house))return buildKitCourtHouse(house); /* S1425 — Aurenne's courtyard house inside, at its true size */
    if(kitAurSmithy(house))return buildKitAurSmithy(house); /* S1865 — an Aurennais smithy inside, at its true size */
    if(kitAurApothecary(house))return buildKitAurApothecary(house); /* S1894 — an Aurennais apothecary inside, at its true size */
    if(kitMarkSmithy(house))return buildKitMarkSmithy(house); /* S1869 — a Markish smithy inside, at its true size */
    if(kitMarkApothecary(house))return buildKitMarkApothecary(house); /* S1881 — a Markish apothecary inside, at its true size */
    if(kitMarkTrader(house))return buildKitMarkTrader(house); /* S2303 — a Markish goods shop, armourer or barber inside, at its true size (#1632 A) */
    if(kitAurHome(house))return buildKitAurHome(house); /* S1831 — Aurenne's flat over the dyer's shop inside, at its true size */
    if(kitAurHomeOne(house))return buildKitAurHomeOne(house); /* S1968 — Aurenne's one-storey home inside, at its true size */
    if(kitLonghouse(house))return buildKitLonghouse(house); /* S1453 — a Markish home: the longhouse inside, at its true size */
    if(kitMarkTownRoom(house))return buildKitMarkTownRoom(house); /* S2216 — a Markish town house: its two floors inside, at their true size */
    if(kitChurchHall(house))return buildKitChurchHall(house); /* S1326 — the Church of the Weaver inside, at its true size */
    if(kitGuildHall(house))return buildKitGuildHall(house); /* S1703 — a town's guild hall inside, at its true size */
    if(kitHuntCabin(house))return buildKitHuntCabin(house); /* S2196 — the Mark's hunting cabin off the road, its room */
    if(kitLimeCave(house))return buildKitLimeCave(house); /* S1768 — a limestone cave behind its mouth */
    if(kitHollow(house))return buildKitHollow(house); /* S2473 — the Hollow Below, a Mark gate's way in */
    if(kitSeaCave(house))return buildKitSeaCave(house); /* S1773 — a smugglers' sea cave behind its mouth */
    if(kitMine(house))return buildKitMine(house); /* S1790 — the Mark's silver mine behind its adit */
    if(kitTunnel(house))return buildKitTunnel(house); /* S1828 — Aurenne's trade tunnel between its portals */
    if(kitTowerCellar(house))return buildKitTowerCellar(house); /* S1765 — a ruined tower house's cellar, souterrain and pit */
    if(kitMarketRoom(house))return buildKitMarketRoom(house); /* S1905 — the room over a town's market house, at its true size */
    if(kitLibrary(house))return buildKitLibrary(house); /* S1963 — the academy's library, at its true size */
    const two=!!house.two;
    // S896 (F2a) — the room's true size in metres (07-scale.js; visual-foundation.md §1: a cottage room 4 to 6 across, an inn's hall
    // 10 to 14, a church's nave 8 to 12 wide), then laid out in the old unit (÷ SCALE.ROOM_K) and scaled back up at the end
    // (scaleRoom). Before, every room was its footprint × 1.8 (at least 8 across) in units where a man stood 1.23, so a cottage
    // read 15 m across to a 1.78 m eye. A room may still be larger inside than its house outside, as games do: an inn's hall and a
    // church's nave keep their sizes in a small house (F6 grows those buildings). The ceilings are the old ones in the old unit
    // (2.9 to 3.2 m true), the furniture the kit's (F=.62 is the kit's squash of heights, true once scaled).
    house._counterFront=null; /* S896 — set again by counter() below if this room has one */
    const KR=SCALE.ROOM_K,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),hw=house.w||6,hd=house.d||5;
    const SHOP=['weapon','armor','potion','misc','shipwright','barber'].includes(type);
    let Wt=SHOP?cl(hw*1.2,type==='barber'?8:7,9):cl(hw,4.6,6),Dt=SHOP?cl(hd*1.3,7,8.5)+(type!=='barber'&&hd>=4.5?4.7:0):cl(hd+.5,4.5,6); /* a shop is its front room and, in a house 4.5 m deep or more (as before), behind the partition, the keeper's (4.7 m, 3.2 in the kit's unit) */
    let ceil=st==='stone'?2.2:st==='french'?2.1:2.0;
    if(type==='church'){Wt=cl(hw*1.3,8,10);Dt=cl(hd*2,14,18);ceil=5.0;}
    if(type==='castle')ceil=5.6;
    const F=.62;
    if(type==='inn'){Wt=cl(hw*1.6,10,12);Dt=cl(hd*2,11.7,13);} /* the hall, and the gallery's rooms and stair over its north end */
    if(type==='cellar'){Wt=cl(hw*1.3,6,8);Dt=cl(hd*1.3,5,7);ceil=1.8;}
    let W=Wt/KR,D=Dt/KR;
    if(type==='castle'){W=Math.max(18,Math.round(hw*1.5));D=Math.max(22,Math.round(hd*2.2));}   /* the keep's hall and the guild halls keep their old rooms (true 26 by 32 and 32 by 29 m) */
    if(type==="guild_f"||type==="guild_m"){W=Math.max(22,Math.round(hw*1.8));D=Math.max(20,Math.round(hd*2.0));}
    if(type==='cabin'){W=7/KR;D=8/KR;ceil=2.0;}   /* a ship's cabin 7 by 8 m, the Guest's chapel 9 by 12 */
    if(type==='chapel'){W=9/KR;D=12/KR;ceil=3.4;}
    if(type==='tower'){W=9;D=9;ceil=31;}   /* the tower keeps its old size: its stair climbs 30 to the top its outside shows, and is not scaled (scaleRoom by 1) */
    const gallery=two&&(type==='inn'||type==='guild_f'||type==='guild_m'); /* S896 — a cottage or a shop of true size has no room for a gallery and its stair; the upper floor is the inn's and the guilds' */
    const H=gallery?ceil*1.85:ceil;
    house.intW=W;house.intD=D;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_); /* S1257 — the rooms' post on the new look: the neutral curve (89-world-land.js) */
    sc_.background=new THREE.Color(0x120a06);
    sc_.fog=new THREE.Fog(0x120a06,Math.max(W,D)*.8,Math.max(W,D)*2.4);
    intNPCMesh=null;intBedPos=null;intStashPos=null;
    // Furniture helpers scale y and height by F. Shell pieces (walls, beams,
    // deck, pillars) use raw units via boxRaw.
    const boxRaw=(x,y,z,w,h,d,col,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col}));m.position.set(x,y,z);if(ry)m.rotation.y=ry;sc_.add(m);return m;};
    const box=(x,y,z,w,h,d,col,ry)=>boxRaw(x,y*F,z,w,h*F,d,col,ry);
    const cyl=(x,y,z,r0,r1,h,col,seg)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h*F,seg||8),new THREE.MeshLambertMaterial({color:col}));m.position.set(x,y*F,z);sc_.add(m);return m;};
    const glow=(x,y,z,col)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.06,5,5),new THREE.MeshBasicMaterial({color:col}));m.position.set(x,y*F,z);sc_.add(m);return m;};
    const light=(x,y,z,col,i,dist)=>{const l=new THREE.PointLight(col,i,dist);l.position.set(x,y*F,z);sc_.add(l);return l;};
    // interior solids the player can't walk through (AABBs, room coords)
    const SOL=[];
    // solid(x,z,hw,hd,top): a block you can step or jump onto (foothold at `top`).
    const solid=(x,z,hw,hd,top)=>{const t=(top==null?.62:top)*F;SOL.push({x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd,y0:-.5,y1:t});FOOTHOLDS.push({x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd,y:t});};
    INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;intBedPos=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    const bedOwner=type==='inn'?'inn':type==='home'?'home':(type==='guild_f'||type==='guild_m')?'guild':'free';
    // S289 — the room's nation (the furniture's wood) and a seed from the house id; S293: declared before the gallery uses it
    const FN=nationAt(house.doorX,house.doorZ),FSEED=String(house.id||'').split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,13)%100000;
    // Partition wall from (x0,z0) to (x1,z1) on a floor at base `by`, height `hh`,
    // with an optional doorway (gap 1.4) at parameter t (0..1). Full-height solid.
    const wallMat=()=>tiled(st==='anglo'?'rubble':(st==='stone'||st==='garrison')?'ashlar':'plaster',reg,2,1);
    const partition=(x0,z0,x1,z1,by,hh,doorT)=>{
      const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),ang=Math.atan2(dx,dz);
      const seg=(a,b)=>{if(b-a<.05)return;const len=(b-a)*L;const mx=x0+dx*(a+b)/2,mz=z0+dz*(a+b)/2;const m=new THREE.Mesh(new THREE.BoxGeometry(.22,hh,len),wallMat());m.position.set(mx,by+hh/2,mz);m.rotation.y=ang;sc_.add(m);
        const hw=Math.abs(Math.sin(ang))*len/2+.11,hd=Math.abs(Math.cos(ang))*len/2+.11;SOL.push({x0:mx-hw,x1:mx+hw,z0:mz-hd,z1:mz+hd,y0:by-.3,y1:by+hh});};
      if(doorT==null){seg(0,1);}else{const g=.75/L;seg(0,Math.max(0,doorT-g));seg(Math.min(1,doorT+g),1);
        const lx=x0+dx*doorT,lz=z0+dz*doorT;const lint=new THREE.Mesh(new THREE.BoxGeometry(.24,.14,1.6),new THREE.MeshLambertMaterial({color:beamC0}));lint.position.set(lx,by+1.55,lz);lint.rotation.y=ang;sc_.add(lint);
        intDoorAt(sc_,SOL,lx,lz,by,ang,beamC0);} // v80 S143 — a door hangs in the gap
    };
    const beamC0=st==='french'||st==='anglo'?0x2c1e12:0x4a3420;const bedAt=(x,z,y,room)=>INT_BEDS.push({x,z,y:y||0,owner:bedOwner,room:room==null?null:room}); // v80 S141 — a bed belongs to a room
    // shell
    const wallKind=st==='anglo'?'rubble':(st==='stone'||st==='garrison'||type==='church'||type==='castle')?'ashlar':'plaster';
    const floorKind=(st==='stone'||st==='garrison'||type==='church'||type==='castle')?'flag':'plank';
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(W,D),tiled(floorKind,reg,W/2.2,D/2.2));fl.rotation.x=-Math.PI/2;fl.position.set(W/2,0,D/2);sc_.add(fl);
    // S342 (Michael's A on #62) — the generated rooms' shell on the kit: a boarded ceiling over joists, the walls shaded at the foot,
    // the head and the corners, and (built after the furniture, below) the frame; the tower keeps today's (S344: churches and keep
    // halls now take it too, as stone rooms, with a larger door and the corbels clear of their tall windows)
    // S355 — the tower too, as a stone room without beams: its top floor stands at 30 under a ceiling at 31, and a beam there
    // would hang at a person's neck; the joists, the plates, the plinth, the shaded walls and the plank door as elsewhere
    const kitShell=true,tower=type==='tower',TALLZ=[];
    shellWalls(sc_,W,D,H,wallKind,reg);
    const beamC=st==='french'||st==='anglo'?0x2c1e12:0x4a3420;
    // timber studs (french) and beams
    if(st==='french'&&!kitShell){for(let x=1.4;x<W-1;x+=1.6){boxRaw(x,H/2,.06,.14,H,.12,beamC);boxRaw(x,H/2,D-.06,.14,H,.12,beamC);}for(let z=1.4;z<D-1;z+=1.6){boxRaw(.06,H/2,z,.12,H,.14,beamC);boxRaw(W-.06,H/2,z,.12,H,.14,beamC);}}
    const nb=Math.max(2,Math.round(D/3));if(!kitShell)for(let i=1;i<=nb;i++)boxRaw(W/2,H-.1,D*i/(nb+1),W,.16,.22,beamC);
    // windows: lit panes on both long walls
    // S331 (Michael's 2 on #53) — each pane set back on the wall behind a kit frame chosen by the room (winKind); one bake a room
    const winY=H<1.95?H-.75:Math.min(H-.6,1.35); /* S896 — a cellar's 1.8 ceiling (2.6 m true) held the frame's head .04 above it */const WK=furnKit(),WP=WK.Parts(),wKind=WK.winKind(type,false);let wi=0;
    for(let z=D*.3;z<Math.min(D*.9,D-1.05);z+=Math.max(3,D*.3)){[.03,W-.03].forEach(x=>{const west=x<1; /* S896 — not so near the end wall that the frame's shutters pass through it (a cabin of true size, 8 m) */const p=new THREE.Mesh(new THREE.PlaneGeometry(.9,.95),windowMat(type,house));p.position.set(west?.006:W-.006,winY,z);p.rotation.y=west?Math.PI/2:-Math.PI/2;sc_.add(p);
      WP.put(WK.windowFrame(wKind,.9,.95,FN,FSEED+wi++),west?0:W,z,west?Math.PI/2:-Math.PI/2,winY);light(west?.6:W-.6,winY,z,0xc8d0e0,.35,5);});}
    {const G=WK.bake(WP);G.userData.windows=wKind;sc_.add(G);}
    // the tall windows of a church or a keep's hall: a round-headed pane of lit glass in a stone frame (C), one bake for the lot
    const tallWins=(zs,y,w,h,col)=>{const T=WK.Parts();TALLZ.push(...zs);zs.forEach((z,k)=>[0,W].forEach(x=>{const west=x<1,R=w/2,sh=new THREE.Shape();sh.moveTo(-R,-h/2);sh.lineTo(R,-h/2);sh.lineTo(R,h/2-R);sh.absarc(0,h/2-R,R,0,Math.PI,false);sh.lineTo(-R,-h/2);
      const g=new THREE.Mesh(new THREE.ShapeGeometry(sh,12),new THREE.MeshBasicMaterial({color:col}));g.position.set(west?.006:W-.006,y,z);g.rotation.y=west?Math.PI/2:-Math.PI/2;sc_.add(g);
      T.put(WK.windowFrame('C',w,h,FN,FSEED+50+k*2+(west?0:1)),x,z,west?Math.PI/2:-Math.PI/2,y);}));const G=WK.bake(T);G.userData.windows='C';sc_.add(G);};
    sc_.add(new THREE.AmbientLight(0xffb070,type==='church'?.32:type==='castle'?.3:.45));
    const lan=new THREE.PointLight(0xffaa44,2.2,Math.max(W,D)*1.3);lan.position.set(W/2,H-.4,D/2);sc_.add(lan);const lc=new THREE.Mesh(new THREE.SphereGeometry(.06,5,5),new THREE.MeshBasicMaterial({color:0xffdd88}));lc.position.copy(lan.position);sc_.add(lc);
    // door on the south wall + the engine's exit disc
    if(!kitShell)boxRaw(W/2,.7,D-.05,.9,1.4,.08,0x4a2e14);
    const eDisc=new THREE.Mesh(new THREE.CircleGeometry(.5,10),new THREE.MeshBasicMaterial({color:0xc8a84a,transparent:true,opacity:.18,side:THREE.DoubleSide}));eDisc.rotation.x=-Math.PI/2;eDisc.position.set(W/2,.02,D-1.0);sc_.add(eDisc);
    // gallery: mezzanine along the north half, railing, stair on the west wall
    if(gallery){
      // Mezzanine over the north half at gy, reached by a straight stair
      // against the west wall (run = gy/0.62 for a ~32° climb). Both are
      // FOOTHOLDS, so the player actually walks up; the railing is solid
      // except at the stair head.
      const guild=type==='guild_f'||type==='guild_m';const gy=ceil-.1,gd=Math.min(Math.max(D*.4,4.15),6),run=gy/.62,zs=gd+.6; /* S896 — deep enough for the rooms behind the corridor (4.15), the stair's foot inside an inn's hall of true size */
      // stair side varies by house: west or east wall
      const east=guild?false:galleryEast(house); /* S424 — one rule with the innkeeper's directions */const sx0=east?W-1.6:.1,sx1=east?W-.1:1.6,sxc=east?W-.85:.85;
      const deck=new THREE.Mesh(new THREE.BoxGeometry(W,.16,gd),tiled('plank',reg,W/2.2,gd/2.2));deck.position.set(W/2,gy-.08,gd/2);sc_.add(deck);
      FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:gd,y:gy});
      // landing between the deck edge and the top tread — no seam to fall through
      boxRaw(sxc,gy-.08,(gd+zs)/2,1.5,.16,zs-gd+.1,0x5a3a1c);FOOTHOLDS.push({x0:sx0,x1:sx1,z0:gd-.2,z1:zs+.1,y:gy});
      // stair: treads
      const steps=Math.max(6,Math.round(run/.32));
      for(let i=0;i<steps;i++){const t=(i+.5)/steps;const z=zs+run*t;boxRaw(sxc,gy*(1-t)-.05,z,1.3,.1,run/steps+.02,0x5a3a1c);boxRaw(sxc,gy*(1-t)-.18,z+run/steps/2,1.3,.26,.06,0x4a2e14);}
      FOOTHOLDS.push({x0:sx0,x1:sx1,z0:zs,z1:zs+run+.25,axis:'z',y0:gy,y1:-.1});
      // railing along the deck edge, open above the stair
      for(let x=.4;x<W;x+=.8){if(x>=sx0-.2&&x<=sx1+.2)continue;boxRaw(x,gy+.3,gd+.04,.06,.6,.06,beamC);}
      const rx0=east?0:1.7,rx1=east?W-1.7:W;boxRaw((rx0+rx1)/2,gy+.6,gd+.04,rx1-rx0,.06,.06,beamC);
      SOL.push({x0:rx0,x1:rx1,z0:gd-.08,z1:gd+.16,y0:gy-.3,y1:gy+.8}); // railing: on the deck only, and a jump clears it
      boxRaw(east?W-1.6:1.6,gy*.5+.5,zs+run/2,.06,.06,run,beamC).rotation.x=Math.atan2(gy,run);
      // upstairs rooms: a corridor along the deck edge (1.8 deep), rooms behind
      // it, each with a doorway from the corridor.
      const nRooms=Math.max(1,Math.floor(W/3.4)); /* S896 — 3.4 (4.9 m true; it was 4.5 in rooms 1.8 times too wide) */const corr=1.9,roomBack=gd-corr;
      if(roomBack>2.2){
        for(let k=0;k<nRooms;k++){const xa=k*W/nRooms,xb=(k+1)*W/nRooms;partition(xa,roomBack,xb,roomBack,gy,ceil-.3,.5);if(k>0)partition(xa,0,xa,roomBack,gy,ceil-.3,null);}
      }

      // furniture up top: beds, a chest
      const up=o=>{o.position.y+=gy;};
      const lift=n=>sc_.children.slice(-n).forEach(up);
      {const nR=Math.max(1,Math.floor(W/3.4));const many=type==='inn'||type==='guild_f'||type==='guild_m';for(let k=0;k<(many?nR:1);k++){const bx=(k+.5)*W/nR+(k%2?.6:-.6);const k0=sc_.children.length;_intBed(sc_,bx,1.1,'N');sc_.children.slice(k0).forEach(up);bedAt(bx,1.1,gy,type==='inn'?k:null);if(many&&W/nR>4.2){const k1=sc_.children.length;_intBed(sc_,bx+(k%2?-1.6:1.6),1.1,'N');sc_.children.slice(k1).forEach(up);bedAt(bx+(k%2?-1.6:1.6),1.1,gy,type==='inn'?k:null);}}}
      {const K=furnKit(),c=K.bake(K.chest(FN,FSEED+3));c.position.set(W/2,gy,.6);c.userData.furn=true;sc_.add(c);furnSwap(c);} // S293 — the gallery's chest on the kit
      const gl=new THREE.PointLight(0xffaa44,.9,gd*1.5);gl.position.set(W/2,gy+1.2,gd/2);sc_.add(gl);
    }
    // ── trade furnishing ────────────────────────────────────────────────
    // S1258 — a shop with the keeper's room has it at the back, behind the counter: the shop is laid out as a room BZ shorter and
    // moved BZ south (below, after the trade's branch), so the street door opens on the shop and not on the keeper's bed and
    // strongbox (the critic's s782: you came in 2.2 m from the box, the keeper 7.8 m off beyond a shut door)
    const SHOPS=['weapon','armor','potion','misc','shipwright','goods','forge','apothecary','armoury'],BZ=SHOPS.includes(type)&&!gallery&&D>=7?3.2:0,DS=D-BZ,n0=sc_.children.length,s0=SOL.length,f0=FOOTHOLDS.length;
    let npc={x:W/2,z:2.2,minZ:.6,maxZ:Math.min(D*.55,4.5),paused:false}; /* S387 — behind the counter (z 2.6–3.4), not on its edge */
    // S289 — every shop's counter is the kit's panelled counter, bare (the bar without its tankards), its own small bake
    const counter=()=>{const K=furnKit(),c=K.bake(K.counter(W*.5,FN,FSEED+5,true));c.position.set(W/2,0,3.0);c.userData.furn=true;sc_.add(c);furnSwap(c);solid(W/2,3.0,W*.25+.1,.4,1.05);house._counterFront=3.4*KR;}; /* S896 — its front edge in true metres, for the arrival spot (intArrivalZ) */
    // A finished table: thick plank top with a lip, aprons, turned legs, and benches if asked.
    const table=(x,z,w,d,benches)=>{
      box(x,.74,z,w,.09,d,0x6a4a2a);box(x,.79,z,w+.06,.03,d+.06,0x4a3018);
      for(let k=1;k<Math.round(w/.45);k++)box(x-w/2+k*.45,.795,z,.02,.02,d,0x4a3018);
      box(x,.66,z,w-.3,.07,d-.3,0x5a3a1c);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{box(x+sx*(w/2-.18),.37,z+sz*(d/2-.18),.09,.74,.09,0x4a3018);box(x+sx*(w/2-.18),.2,z+sz*(d/2-.18),.12,.06,.12,0x4a3018);});
      solid(x,z,w/2,d/2,.76);
      if(benches)[-1,1].forEach(sd=>{const bz=z+sd*(d/2+.4);box(x,.42,bz,w-.2,.08,.36,0x5a3a1c);box(x,.36,bz,w-.3,.04,.28,0x4a3018);[-1,1].forEach(sx=>box(x+sx*(w/2-.3),.2,bz,.08,.42,.3,0x4a3018));solid(x,bz,w/2-.1,.2,.44);});
    };
    if(type==='weapon'){
      // S289 — the smithy on the kit (#46 A): a coursed forge with a hood, chimney and bellows, an anvil on a stump, a quench
      // tub, racks of the weapon kit's blades and hafts on the east wall, a grindstone, a dagger on the counter; one bake
      {const K=furnKit(),room=K.bake(K.smithy(W,DS,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      solid(1.2,1.4,.9,.8,1.2);light(1.2,1.0,2.0,0xff6a20,1.6,6);solid(W-2.0,1.6,.3,.3,1.0);solid(W-.75,smithyTubZ(DS),.3,.3,.7); /* S1394 — the tub where the kit draws it */
      counter();
    } else if(type==='armor'){
      // S290 — the armourer on the kit (#46 A): three stands (plate, leather, mail) with helms, the kit's shields on the
      // east wall in front of the back room, a bench with leather, rivets and a mallet; one bake
      {const K=furnKit(),room=K.bake(K.armoury(W,DS,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      {const A=furnKit().armouryAt(W,DS);A.stands.forEach(x=>solid(x,1.6,.25,.25,1.8));solid(A.bench,1.6,.7,.3,.76);} /* S896 — the kit's places */
      counter();
    } else if(type==='potion'){
      // S290 — the apothecary on the kit: three shelves of bright potions, herbs hung drying, the still (an iron cauldron
      // glowing green over a small fire, a copper alembic), a mortar and pestle on the counter; one bake
      {const K=furnKit(),room=K.bake(K.apothecary(W,DS,H,FN,FSEED,BZ>0));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      light(W-1.6,1.3,1.8,0x60ff80,1.0,5);solid(W-1.6,1.8,.4,.4,1.0);
      counter();
    } else if(type==='misc'||type==='shipwright'){
      // S290 — the general goods on the kit: crates, sacks tied at the neck, shelves of pots, bowls and plates, a balance on
      // the counter; the barrels are the interiors' kit barrel. The sacks stood in the back room; now in front of it
      {const K=furnKit(),st=house.siteId&&typeof SITE!=='undefined'?SITE[house.siteId]:null,mi=type==='misc',port=mi&&!!st&&st.kind==='port',room=K.bake(K.goods(W,DS,H,FN,FSEED,BZ>0,{rods:mi,net:port,glass:port}));room.userData.furn=true;room.userData.goodsKit={rods:mi,net:port,glass:port};sc_.add(room);furnSwap(room);} /* S2237 — the rod, the net and the glass where survivalFor sells them (#1504 B) */
      if(BZ){_intBarrel(sc_,.6,DS-.7);_intBarrel(sc_,.6,DS-1.45);_intBarrel(sc_,1.3,DS-.75);} /* S1258 — by the street door, west: the east end of the back wall is the keeper's room's door */
      else{_intBarrel(sc_,W-1.0,1.2);_intBarrel(sc_,W-1.9,1.1);_intBarrel(sc_,W-1.4,2.0);}
      counter();
    } else if(type==='inn'){
      // S287 — the taproom on the kit (#46 A): a panelled bar with a brass rail and stools, the dresser of bottles and plates
      // behind it, two casks on cradles, the big stone hearth, four tables with benches, by the nation's wood, one mesh and
      // the flames. The beds are still _intBed's (the rooms' beds are shared with shops and halls); the solids are the old ones.
      {const K=furnKit(),seed=String(house.id||'').split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,11)%100000;
        const room=K.bake(K.inn(W,D,H,nationAt(house.doorX,house.doorZ),seed,true,galleryEast(house)));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      const IA=furnKit().innAt(W,D,galleryEast(house)); /* S896 (F2a) — the taproom's places, shared with the kit's layout */
      solid(W/2,IA.cz,IA.L/2+.1,.45,1.15);
      {const hz=IA.hearth.z,hw=IA.hearth.w/2+.05,hx=IA.hearth.x;light(hx?hx-1.2:1.2,.8,hz,0xff6a20,1.5,7);solid(hx?hx-.35:.35,hz,.35,hw,1.3);}
      IA.tables.forEach(([x,z])=>{solid(x,z,.9,.5,.76);[-1,1].forEach(sd=>solid(x,z+sd*.9,.8,.2,.44));});
      if(!gallery){_intBed(sc_,1.2,D-2.0,'N');_intBed(sc_,W-1.2,D-2.0,'N');bedAt(1.2,D-2.0,0);bedAt(W-1.2,D-2.0,0);intBedPos={x:1.2,z:D-2.0};}else intBedPos={x:W-1.2,z:1.2};
      npc={x:W/2,z:1.4,maxZ:1.8,paused:false};
    } else if(type==='church'){
      // S291 — the church on the kit (#46 A): a flagged stone dais, a moulded altar with its cloth, runner, candlesticks and
      // book, pews with shaped ends and kneelers, an eight-sided pulpit with steps, columns with bases and capitals; one bake
      {const K=furnKit(),room=K.bake(K.church(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      solid(W/2,1.6,1.2,.55,1.3);light(W/2,2.2,1.8,0xffc070,1.4,8);
      {const zs=[];for(let z=2.5;z<D-1.8;z+=Math.max(2.2,D/4))zs.push(z);tallWins(zs,3.4,.9,2.6,0xc89050);
        kitDaylight(sc_,zs.flatMap(z=>[{x:0,y:3.8,z,nx:1,nz:0,w:.9,h:2.6},{x:W,y:3.8,z,nx:-1,nz:0,w:.9,h:2.6}]),.25);} /* S1513 — the sky through each tall window by the hour, in the old unit (scaleRoom carries the spots); 64 at noon and 64 at 23h before */ /* S896 — three a side in a nave of true size (14 to 18 m), as in the old, longer one; from 3 by 3 it held two */
      for(const x of furnKit().churchAt(W,D).colX)for(let z=5.5;z<D-3;z+=3.5)solid(x,z,.4,.4,H/F); /* S896 — between the pews and the walls in a nave of true size */ // S303 — the columns outside the pews (at W/2 ± 3 they stood in them)
      npc={x:W/2,z:3.2,maxZ:3.6,paused:true};
    } else if(type==='castle'){
      // S291 — the keep's hall on the kit (#46 A): a stone dais with a runner and a carved throne, a long runner down the hall,
      // columns with banners, two braziers, the long table with benches, plates, tankards and candles; one bake
      {const K=furnKit(),room=K.bake(K.hall(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      house._greatForge=null; /* S2557 — read again by the cellar's hatch below: by the great forge it opens on the east side, the mirror of its old place under the second anvil */
      if(house.siteKind==='city'){const K=furnKit(),A=K.greatForgeAt(W,D),col=house.lordCol||[0x7a2020,0x203a6a,0x6a5a20,0x2a4a2a][FSEED%4]; /* S2557 — the great forge's corner (workstations A, #1883 C): a wide hearth, a second anvil, the lord's colours */
        const gf=K.bake(K.greatForge(W,D,H,FN,FSEED+300,col));gf.userData.furn=true;gf.userData.greatForge=true;sc_.add(gf);furnSwap(gf);
        solid(A.hearth[0],A.hearth[1],A.hearth[2],A.hearth[3],1.3);solid(A.bellows[0],A.bellows[1],A.bellows[2],A.bellows[3],1.1);
        A.anvils.forEach(a=>solid(a[0],a[1],.3,.3,1.0));solid(A.tub[0],A.tub[1],.32,.32,.7);solid(A.coal[0],A.coal[1],.3,.3,.9);solid(A.rack[0]+.1,A.rack[1],.12,.45,1.5);
        light(A.fire[0],A.fire[1]/F,A.fire[2],0xff6a20,1.8,9);house._greatForge={x:A.spot[0],z:A.spot[1],y:0,col};}
      solid(W/2,1.6,.5,.4,1.0);
      for(let z=6;z<D-3;z+=4)[W/2-5,W/2+5].forEach(x=>solid(x,z,.5,.5,H/F));
      [W/2-3,W/2+3].forEach(x=>{light(x,1.4,5.2,0xff6a20,1.3,8);solid(x,5.2,.3,.3,1.1);});
      {const z=D*.3;solid(W/2,z,4,.8,.76);[-1,1].forEach(sd=>solid(W/2,z+sd*1.2,3.9,.2,.44));}
      {const zs=[];for(let z=4;z<D-3;z+=Math.max(4,D/5))zs.push(z);tallWins(zs,4.2,1.0,2.4,0xa8b8c8);}
      npc={x:W/2,z:4.6,maxZ:6.5,paused:false};
    } else if(type==='guild_f'||type==='guild_m'){
      const F_=type==='guild_f';
      // S292 — the guild halls on the kit (#46 A): the steward's desk (the counter's front with a ledger, inkwell and quill),
      // the notice board of pinned notes; the Fighters' racks of the weapon kit, armour stands, the long table with benches and
      // a grindstone (it stood in a dormitory; now in the hall); the Mages' bookcases, potion shelves either side of the board,
      // the still, a reading table of open books, columns. One bake; the old solids where they were
      {const K=furnKit(),room=K.bake((F_?K.guildF:K.guildM)(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);
        const nb=K.bake(K.noticeBoard(2.6,1.4,FN,FSEED+7));nb.position.set(W/2,1.6,.02);nb.userData.furn=true;sc_.add(nb);furnSwap(nb);}
      solid(W/2,3.4,2.6,.45,1.05);
      if(F_){for(let k=0;k<3;k++)solid(2+k*1.6,5.2,.25,.25,1.8);{const z=D*.3;solid(W/2,z,3,.65,.76);[-1,1].forEach(sd=>solid(W/2,z+sd*1.05,2.9,.2,.44));}}
      else{light(W-2.4,1.3,2.4,0x60ff80,1.0,5);solid(W-2.4,2.4,.4,.4,1.0);solid(W/2,D*.3,2.5,.6,.76);
        for(let x=W/2-4;x<=W/2+4;x+=8)for(let z=6;z<D-3;z+=5)solid(x,z,.4,.4,H/F);
        /* S1121 — the first of the two bookcases on the east wall (furnKit's guildM puts it there): a book can be taken from it (shelfPrompt, 86) */
        {const off=Math.min(0,D*.52-.25-(D*.35+3.85));INT_SHELF={x:W-.2,z:D*.35+off-1.95,y:0,id:house.id,house};}}
      // ground floor rooms: the hall (north) holds desk/board/training; a
      // cross wall with a central doorway; south of it a corridor with two
      // dormitory rooms each side (2 beds each) and the front door at the end.
      const hallZ=D*.52;
      partition(0,hallZ,W,hallZ,0,ceil,.5);
      const corrW=3.2;const lx=W/2-corrW/2,rx=W/2+corrW/2;
      partition(lx,hallZ,lx,D-2.6,0,ceil,null);partition(rx,hallZ,rx,D-2.6,0,ceil,null);
      const midZ=(hallZ+D-2.6)/2;
      partition(0,midZ,lx,midZ,0,ceil,null);partition(rx,midZ,W,midZ,0,ceil,null);
      // doorways from the corridor into each of the four rooms
      [[hallZ,midZ],[midZ,D-2.6]].forEach(([za,zb],ri)=>{const zc=(za+zb)/2;
        // cut door: re-make the side walls as two segments with a gap at zc
        [lx,rx].forEach((wx,side)=>{for(let i=SOL.length-1;i>=0;i--){const q=SOL[i];if(Math.abs(q.x0-(wx-.11))<.02&&Math.abs(q.x1-(wx+.11))<.02){SOL.splice(i,1);}}});
      });
      // (walls were solid segments; rebuild side walls with doorways)
      sc_.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry'&&Math.abs(o.position.x-lx)<.05&&o.geometry.parameters.width===.22||o.isMesh&&o.geometry.type==='BoxGeometry'&&Math.abs(o.position.x-rx)<.05&&o.geometry.parameters.width===.22).forEach(o=>sc_.remove(o));
      [lx,rx].forEach(wx=>{partition(wx,hallZ,wx,midZ,0,ceil,.5);partition(wx,midZ,wx,D-2.6,0,ceil,.5);});
      // beds: two per room
      [[1.4,hallZ+1.2],[1.4,midZ+1.2],[W-1.4,hallZ+1.2],[W-1.4,midZ+1.2]].forEach(([bx,bz],k)=>{_intBed(sc_,bx,bz,'N');bedAt(bx,bz,0);const bz2=bz+2.2;_intBed(sc_,bx,bz2,'N');bedAt(bx,bz2,0);
        const cx_=bx<W/2?bx+2.2:bx-2.2;{const K=furnKit(),c=K.bake(K.chest(FN,FSEED+k));c.position.set(cx_,0,bz+1.0);c.userData.furn=true;sc_.add(c);furnSwap(c);}}); // S292 — a kit chest by each pair of beds
      intBedPos={x:1.4,z:hallZ+1.2};
      // move the desk/board into the hall's south side facing the cross-wall door
      
      // members
      guildMembers(sc_,house,F_,reg,[0,1,2].map(k=>[4+k*(W-8)/2,D*.4+(k%2)*2]),{x0:2,x1:W-2,z0:5,z1:D-4});
      npc={x:W/2,z:2.2,maxZ:2.6,paused:false};
    } else if(type==='barber'){
      // S512 — the barber and dyer (Michael's B on #144): the chair facing the mirror on the back wall, the washstand, a stool,
      // the bench of razors and towels on the west wall, the dyer's vat and hanks of wool along the back wall; no counter,
      // the barber stands at the chair. One bake, the Session 505 prototype's pieces
      {const K=furnKit(),room=K.bake(K.barber(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      const BA=furnKit().barberAt(W,D),cx=BA.cx;solid(cx,1.35,.24,.26,1.2);INT_CHAIR={x:cx,z:1.35,house}; /* S561 — sit in it: openBarberChair */solid(BA.wash[0],BA.wash[1],.17,.17,.75);solid(BA.bench1[0],BA.bench1[1],.22,.47,.76);
      solid(BA.dyer,1.0,.33,.33,.75);solid(BA.dyer+1.95,.8,.57,.25,.76);solid(BA.bench2[0],BA.bench2[1],.14,.82,.44); /* S896 — the kit's places (barberAt) */
      light(cx,1.9,1.6,0xffc880,1.1,6);light(BA.dyer+.8,1.6,1.4,0xffb070,.7,5);
      npc={x:cx+.75,z:1.3,maxZ:1.6,paused:true};
    } else if(type==='tower'){
      // a stone post, a helix of treads to a landing 30u up, a chest in the treasure room
      const TOP=30,turns=5,r0=1.1,r1=3.9;const cx_=W/2,cz_=D/2;
      // S294 — the helix, the post, the far rail and the treasure chest are one bake on the kit: 130 treads of dressed stone
      // (they were 130 boxes, 130 draw calls), the post in drums of coursed stone the whole height (the old cylinder was
      // F-scaled and stopped at 18.6 of the 30), the rail of posts and a top rail, the prototype's chest
      {const K=furnKit(),P=K.Parts(),rr=i=>((Math.sin(i*12.9898+7.1)*43758.5453)%1+1)%1,stoneC=i=>new THREE.Color(0x7a746a).offsetHSL(0,0,(rr(i)-.5)*.08);
        const steps=turns*26;for(let i=0;i<steps;i++){const t=i/steps;const a=t*Math.PI*2*turns;const y=t*TOP;const x=cx_+Math.cos(a)*(r0+r1)/2,z=cz_+Math.sin(a)*(r0+r1)/2;P(SK.rbox(r1-r0+.2,.14,.9,.03,1),stoneC(i),x,y+.05,z,0,-a,0);}
        for(let i=0;i<TOP/.5;i++)P(SK.cyl(.95,.95,.5,14),new THREE.Color(0x6a665e).offsetHSL(0,0,(rr(i+500)-.5)*.1),cx_,.25+i*.5,cz_,0,rr(i+900)*6,0);
        for(let k=0;k<6;k++)P(SK.rbox(.06,1.8,.06,.015,1),0x3a2e22,cx_-1.5+k*.6,TOP+.9,cz_-3.2);P(SK.rbox(3.4,.06,.06,.015,1),0x3a2e22,cx_,TOP+1.8,cz_-3.2);
        P.put(K.chest(FN,FSEED),cx_+2.2,cz_-2.2,0,TOP);
        const room=K.bake(P);room.userData.furn=true;sc_.add(room);furnSwap(room);}
      solid(cx_,cz_,1.0,1.0,TOP/F);
      FOOTHOLDS.push({kind:'spiral',cx:cx_,cz:cz_,r0,r1,y0:0,y1:TOP,turns});
      // landing and treasure room floor
      // the top floor, with the well left open where the helix arrives (so you can go back down), and a hatch to the roof
      const ex=cx_+(r0+r1)/2,ez=cz_; // the helix ends at angle 0: due +x
      boxRaw(cx_-(W-(ex-1.4))/2- (ex-1.4)/2+ (ex-1.4)/2, TOP-.08, cz_, ex-1.4, .16, D, 0x6a665e); // left of the well
      boxRaw((ex-1.4+W)/2, TOP-.08, (ez-1.6)/2, W-(ex-1.4), .16, ez-1.6, 0x6a665e); // right, before the well
      boxRaw((ex-1.4+W)/2, TOP-.08, (ez+1.6+D)/2, W-(ex-1.4), .16, D-(ez+1.6), 0x6a665e); // right, after the well
      FOOTHOLDS.push({x0:0,x1:W,z0:0,z1:D,y:TOP,hole:{x0:ex-1.4,x1:W,z0:ez-1.6,z1:ez+1.6}});
      HATCH.x=cx_;HATCH.z=cz_-2.2;HATCH.y=TOP;HATCH.active=true;HATCH.roof=true; // the roof hatch
      glow(cx_+2.2,(TOP+.9)/F,cz_-2.2,0xffd080); // S294 — glow() scales y by F: the old chest and its glow sat at 18.8, in the shaft
      INT_LOOT={x:cx_+2.2,z:cz_-2.2,y:TOP,id:house.id};
      for(let k=0;k<4;k++){const a=k/4*Math.PI*2;const wx=cx_+Math.cos(a)*(W/2-.4),wz=cz_+Math.sin(a)*(D/2-.4);glow(wx,(TOP+1.6)/F,wz,0xa0c0ff);}
      npc={x:-99,z:-99,maxZ:1,paused:true};
    } else if(type==='chapel'){
      partition(0,D*.55,W*.38,D*.55,0,ceil-.3,null);partition(W*.62,D*.55,W,D*.55,0,ceil-.3,null);
      // S293 — the chapel on the kit: the fallen stones in the gap as they lay, a stone dais with a moulded pillar and its cap,
      // six candles round it, pews either side, a ladder to the hatch; one bake
      {const K=furnKit(),room=K.bake(K.chapel(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      HATCH.x=W/2;HATCH.z=D-1.3;HATCH.y=0;HATCH.active=true;
      npc={x:-99,z:-99,maxZ:1,paused:true};
    } else if(type==='cellar'){
      // S293 — the cellar on the kit: the barrels and crates (the stacked crate now on the others), a wine rack, a chest, a ladder
      house._casks=[];for(let k=0;k<Math.min(3,Math.floor((D-1.6)/.9));k++){_intBarrel(sc_,.7,.8+k*.9);if(house.parent&&house.parent.type==='inn')house._casks.push({x:.7,z:.8+k*.9,y:.44,id:house.id+':cask:'+k});} /* S2062 — an inn's cellar barrels can be searched (86-world-crime.js, caskPrompt) */for(let k=0;k<2;k++){_intCrate(sc_,W-.8-k*.85,.25,.9,.5);}_intCrate(sc_,W-1.22,.5+.225,.9,.45); /* S896 — down the west wall and in the north-east corner of a cellar of true size */
      {const K=furnKit(),room=K.bake(K.cellar(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}
      HATCH.x=W/2;HATCH.z=1.2;HATCH.y=0;HATCH.active=true;
      npc={x:-99,z:-99,maxZ:1,paused:true};
    } else if(type==='cabin'){
      // the captain's cabin: bunk, chart table, lantern, the hold (stash chest)
      _intBed(sc_,1.3,1.6,'N');bedAt(1.3,1.6,0);intBedPos={x:1.3,z:1.6};
      // S293 — the cabin on the kit: the chart table (a chart, a log, dividers and a candle), sacks, the shelves of bottles
      {const K=furnKit(),room=K.bake(K.cabin(W,D,H,FN,FSEED));room.userData.furn=true;sc_.add(room);furnSwap(room);}solid(W/2+.6,D*.45,.9,.55,.76);
      if(typeof _intStashChest==='function'){_intStashChest(sc_,W-1.2,1.2);intStashPos={x:W-1.2,z:1.2};}
      const port=new THREE.Mesh(new THREE.CircleGeometry(.32,12),new THREE.MeshBasicMaterial({color:0x7ac8ff}));port.position.set(W-.04,1.3,D*.6);port.rotation.y=-Math.PI/2;sc_.add(port);
      // S1524 — the cabin's bench (the survival sheet's props; the ship bases' workbench, #418 A): the kit's joiner's bench against the
      // west wall forward of the bunk, its tools racked over it. Drawn in metres, so laid in at 1/KR to be scaled up with the room
      if(typeof PKIT!=='undefined'&&PKIT.props){const B=PKIT.props.bench(),k=1/KR,zc=D-1.6;B.group.rotation.y=Math.PI/2;B.group.scale.setScalar(k);B.group.position.set(0,0,zc);sc_.add(B.group);
        const f=B.foot;SOL.push({x0:f.z0*k,x1:f.z1*k,z0:zc-f.x1*k,z1:zc-f.x0*k,y0:-.5,y1:B.top*k});FOOTHOLDS.push({x0:f.z0*k,x1:f.z1*k,z0:zc-f.x1*k,z1:zc-f.x0*k,y:B.top*k});house._bench={x:(f.z1*k)/2+.1*k,z:zc,draws:B.draws,tris:B.tris};}
      npc={x:-99,z:-99,maxZ:1,paused:true};
    } else { // home
      const HA=furnKit().homeAt(W,D); /* S896 (F2a) — the cottage's places, shared with the kit's layout */
      bedAt(HA.bed[0],HA.bed[1]+.2,0);INT_BEDS[INT_BEDS.length-1].cz=HA.bed[1];/* S752 — the kit's bed (K.home); the sleeper lies in it */if(!gallery)intBedPos={x:HA.bed[0],z:HA.bed[1]+.2};else intBedPos={x:W-1.2,z:1.2};
      // S286 — the home's furniture on the kit (#46 A): a box bed, the stone hearth, a table and two chairs with a candle, the
      // chest, two dressed shelves and a rag rug, by the nation's wood, baked to one mesh (and the flames); the old boxes' places
      {const K=furnKit(),seed=String(house.id||'').split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%100000;
        const cold=coldHearthHouse(house),room=K.bake(K.home(W,D,H,nationAt(house.doorX,house.doorZ),seed,cold));room.userData.furn=true;sc_.add(room);furnSwap(room);
        const hl=light(W-1.2,.7,HA.hearth.z,0xff6a20,cold?0:1.2,6);if(cold){room.userData.coldHouse=house;room.userData.hearthLight=hl;}}
      solid(W-.35,HA.hearth.z,.35,HA.hearth.w/2+.05,1.3);
      solid(HA.table[0],HA.table[1],HA.table[2]/2,HA.table[3]/2,.76);solid(HA.bed[0],HA.bed[1],.45,.78,.5);
      const role=(house.dlg&&house.dlg.role)||'';
      if(/weaver/i.test(house.roleTag||'')){box(.25,.9,D-1.0,.4,1.7,1.0,0x5a3a1c);solid(.25,D-1.0,.2,.5,1.7);}
      if(/fisher/i.test(house.roleTag||'')){const net=new THREE.Mesh(new THREE.ConeGeometry(.7,1.4,6,1,true),new THREE.MeshLambertMaterial({color:0x8a8060,side:THREE.DoubleSide,wireframe:true}));net.position.set(W*.6,H-.9,D*.45);sc_.add(net);}
      if(/farmer/i.test(house.roleTag||''))for(let k=0;k<2;k++)cyl(.4+k*.5,.35,D-.4,.24,.28,.7,0xb8a070,7);
      if(/cooper/i.test(house.roleTag||'')){_intBarrel(sc_,.5,D-.5);_intBarrel(sc_,.5,D-1.15);}
      npc={x:W*.3,z:D*.62,maxZ:Math.min(D*.75,5),paused:false};
    }
    if(BZ){for(const o of sc_.children.slice(n0))o.position.z+=BZ;for(const q of SOL.slice(s0)){q.z0+=BZ;q.z1+=BZ;}for(const q of FOOTHOLDS.slice(f0)){q.z0+=BZ;q.z1+=BZ;} /* S1258 — the shop south of the keeper's room */
      npc.z+=BZ;npc.minZ+=BZ;npc.maxZ+=BZ;if(house._counterFront!=null)house._counterFront+=BZ*KR;}
    house._shopZ=BZ; /* S1258 — where the shop's own layout starts, in the kit's unit (the suites read the forge, the counter and the rest by it) */
    // v80 S131 — interior variety: the shopkeeper's room behind a partition; private rooms at the inn; the coaching inn's board and tack
    try{
      const partition=(z0,x0,x1,doorX,y0,y1)=>{const hh=y1-y0;for(const [a,b] of [[x0,doorX-.6],[doorX+.6,x1]]){if(b-a<.2)continue;boxRaw((a+b)/2,y0+hh/2,z0,b-a,hh,.18,0x5a4630);SOL.push({x0:a,x1:b,z0:z0-.09,z1:z0+.09,y0,y1});}
        boxRaw(doorX,y1-.12,z0,1.3,.24,.22,0x3a2a18);
        intDoorAt(sc_,SOL,doorX,z0,y0,Math.PI/2,0x3a2a18);}; // v80 S143 — the back room gets a door
      const sideWall=(x0,z0,z1,y0,y1)=>{boxRaw(x0,(y0+y1)/2,(z0+z1)/2,.18,y1-y0,z1-z0,0x5a4630);SOL.push({x0:x0-.09,x1:x0+.09,z0,z1,y0,y1});};
      if(BZ){ /* S896 — 7 in the rooms' old unit (a shop of true size is 7.5 to 8.5 deep with the keeper's room); it was 9 */
        // S1258 — the keeper's room is the north end, z 0 to BZ, behind the counter; its door at the end of the back wall the trade
        // leaves clear (the forge and the apothecary's and goods' shelves stand against it), the bed and the strongbox at the other
        const east=type==='weapon'||type==='misc'||type==='shipwright'||type==='goods'||type==='forge',mx=x=>east?W-x:x,doorX=mx(.8);partition(BZ,0,W,doorX,0,ceil);
        _intBed(sc_,mx(W-.55),1.0,'N');bedAt(mx(W-.55),1.0,0);solid(mx(W-.55),1.0,.5,1.0,.5); /* S896 — the keeper's room of true size: the bed down the side wall, the table at its foot, the way from the door clear */
        _intCrate(sc_,mx(1.0),.25,.9,.5);_intCrate(sc_,mx(1.55),.25,.9,.42);box(mx(W-1.6),.68,1.6,.8,.06,.6,0x7a4818);box(mx(W-1.6),.34,1.6,.08,.62,.08,0x5a3010);solid(mx(W-1.6),1.6,.4,.3,.7);
        if(!hasCellar(house))box(mx(W*.62),.02,1.6,1.6,.03,1.4,[0x6a2a2a,0x2a3a5a,0x5a4a2a][(W|0)%3]);light(mx(W*.6),1.4,1.6,0xffb070,.7,5);
        house._backRoom=true;house._backEast=east;
      }else house._backRoom=false;
      if(type==='inn'){
        if(!gallery){const z0=D-3.0,mid=W/2;sideWall(mid,z0,D,0,ceil);
        [[0,W*.25-.6],[W*.25+.6,W*.75-.6],[W*.75+.6,W]].forEach(([a,b])=>{boxRaw((a+b)/2,ceil/2,z0,b-a,ceil,.18,0x5a4630);SOL.push({x0:a,x1:b,z0:z0-.09,z1:z0+.09,y0:0,y1:ceil});});[W*.25,W*.75].forEach(dx=>boxRaw(dx,ceil-.12,z0,1.3,.24,.22,0x3a2a18));
        _intBed(sc_,1.3,D-1.4,'S');bedAt(1.3,D-1.4,0);solid(1.3,D-1.4,.55,1.05,.5);_intBed(sc_,W-1.3,D-1.4,'S');bedAt(W-1.3,D-1.4,0);solid(W-1.3,D-1.4,.55,1.05,.5);
        _intCrate(sc_,mid-1.0,.25,D-.8,.42);_intCrate(sc_,mid+1.0,.25,D-.8,.42);light(mid-2.5,1.3,D-1.6,0xffb070,.6,4);light(mid+2.5,1.3,D-1.6,0xffb070,.6,4);
        house._rooms=2;}
        // a coaching inn: a board by the door and a stable corner if a coach line ends here
        let coachHere=!!house.coachInn;try{const sid=String(house.id||'').replace(/^g_/,'').replace(/_\d+$/,'');const Cs=coaches();for(const k in Cs){if(Cs[k].a===sid||Cs[k].b===sid)coachHere=true;}}catch(e){}
        if(coachHere){ // S296 — the coaching board, the tack and the bales on the kit: one bake
          const K=furnKit(),P=K.Parts();P.put(K.noticeBoard(1.4,.9,FN,FSEED+11),1.2,.14,0,1.35);
          for(let i=0;i<3;i++){const z=2.0+i*.6;P(SK.cyl(.02,.02,.4,6),0x3a2a18,W-.2,1.7,z,0,0,Math.PI/2);P(SK.torus(.12,.025,6,16),[0x5a3a20,0x3a2a1a,0x6a4a2a][i],W-.36,1.56,z,0,Math.PI/2,0);P(SK.rbox(.05,.3,.18,.01,1),0x4a3018,W-.38,1.48,z+.1);}
          for(const [x,y,z,w,h,d] of [[W-1.0,0,D*.5+1.9,1.2,.31,1.0],[W-1.3,.31,D*.5+2.0,.6,.19,.5]]){P(SK.bumpy(SK.rbox(w,h,d,.06,2),.02,31,2),0xc8a850,x,y+h/2,z);for(const t of [-.25,.25])P(SK.rbox(w+.01,.012,.012,.004,1),0x7a5a2a,x,y+h*.5,z+t*d,0,0,0,1,1,1);}
          const room=K.bake(P);room.userData.furn=true;sc_.add(room);furnSwap(room);
          if(house.coachInn)coachInnFolk(house,sc_,W,D,type==='tower'?1:KR); // S238 — the driver and the travellers waiting in the common room
          house._coaching=true;}
      }
    }catch(e){console.warn('interior variety',e);}
    if(hasCellar(house)){const hx=type==='inn'?(galleryEast(house)?.9:W-.9):type==='home'?W*.5:BZ?(house._backEast?W-2.15:2.15):house._greatForge?Math.max(1.6,W-3.2):Math.min(W-1.6,3.2),hz=type==='inn'?D-.8:type==='home'?D*.72:BZ?1.8:D-2.6; /* S896 — by the door, off the stair and the tables, in the rooms of true size; S1258 — a shop's in the keeper's room, between the crates, the table and the door's swing, where the rug was */boxRaw(hx,.06,hz,1.1,.08,1.1,0x3a2612);const ring=new THREE.Mesh(new THREE.TorusGeometry(.12,.025,5,10),new THREE.MeshLambertMaterial({color:0x2a2622}));ring.position.set(hx+.3,.12,hz);ring.rotation.x=Math.PI/2;sc_.add(ring);house._hatch={x:hx,z:hz};HATCH.x=hx;HATCH.z=hz;HATCH.y=0;HATCH.active=true;}
    // v80 S155 — a shop's strongbox in the back room (or behind the counter), a home's small chest: locked, and worth something
    if(BOX_KINDS.includes(type)||type==='home'){const home=type==='home';let bx=home?W-.45:(house._backRoom?(house._backEast?.45:W-.45):W-.6),bz=home?D-.6:(house._backRoom?BZ-.85:D*.55),bry=home||house._backRoom&&!house._backEast?-Math.PI*.5:house._backRoom?Math.PI*.5:Math.PI; /* S896 — a home's in the south-east corner, the room's width from the bed (a sleeper hears 2 m); S1258 — a shop's in the keeper's room against the side wall away from its door (out of the doorway's line from the shop), past the bed's foot and a step in from the partition */
      // S590 — the barber stands still at his chair facing into the room (+z), so his box goes where the 6-unit indoor witness and his
      // 120° cone cover every spot it opens from (1.6 round it): the wall-most free spot in front of him whose worst spot on that ring is
      // within 5.6 of him and 50° of his face (the critic, 6 Oct: at W−1, D×.55 it stood 6.8–8.5 from him and was picked unseen at noon).
      // Against the west wall when the room allows, nearer his chair in a wide one. No such spot: the old one.
      if(type==='barber'&&npc){const fr=(x,z)=>!SOL.some(q=>x+.32>q.x0-.1&&x-.32<q.x1+.1&&z+.32>q.z0-.1&&z-.32<q.z1+.1);
        /* S896 (F2a) — the room is laid out in the kit's unit (÷ KR) and built KR larger: the witness's 6 m and the ring's 1.6 are true metres */
        const wm=.28/KR,ok=(x,z)=>{for(let k=0;k<24;k++){const ux=Math.max(wm,Math.min(W-wm,x+Math.sin(k*Math.PI/12)*1.6/KR)),uz=Math.max(wm,Math.min(D-wm,z+Math.cos(k*Math.PI/12)*1.6/KR)); /* S905 — a point of the ring past a wall is tested where you would stand against it (it was skipped, and the spots nearer the box that way with it: a box 6.3 m from him passed in a room 7.8 deep), the wall's margin in true metres */
          const dx=ux-npc.x,dz=uz-npc.z,d=Math.hypot(dx,dz);if(d>5.6/KR||dz/d<Math.cos(50*Math.PI/180))return false;}return true;};
        found:for(let x=.62;x<=npc.x+.01;x+=.1)for(let z=npc.z+1.4/KR;z<D-1.6/KR;z+=.05)if(fr(x,z)&&ok(x,z)){bx=x;bz=z;bry=Math.PI*.5;break found;}}
      const bg=new THREE.Group();const shell=buildChestShell(bg,home?.45:.6,home?0x6a4a2c:0x4a3018);bg.position.set(bx,0,bz);bg.rotation.y=bry;sc_.add(bg);if(Math.abs(bry)===Math.PI*.5)solid(bx,bz,.28,.32,.5);else solid(bx,bz,.32,.28,.5);
      INT_BOX={x:bx,z:bz,lid:shell.lid,g:bg,id:house.id,kind:home?'home':'shop',type,house,open:false};}
    // S342 (#62 A) — the frame, built last so a post gives way to whatever stands against the wall. Plastered rooms: posts at the
    // corners and under each beam's ends (a short bracket where a window is within 1.2), knee braces, a sole plate and a wall
    // plate; Aurenne's close studding a post every 1.6. Stone and rubble rooms: a plinth course and three stepped corbels under
    // each beam's end. Everywhere: rounded beams .22 deep, joists every .5, and the entrance a plank door in a timber or stone frame.
    if(kitShell){const beams=[];for(let i=1;i<=(tower?0:nb);i++)beams.push(D*i/(nb+1));const wins=[];for(let z=D*.3;z<Math.min(D*.9,D-1.05);z+=Math.max(3,D*.3))wins.push(z);
      shellFrame(sc_,{W,D,H,type,st,wallKind,FN,FSEED,beams,wins,TALLZ,SOL,FOOTHOLDS});}
    // S896 (F2a) — the room was laid out in the old unit; it stands at true size from here on (scaleRoom)
    const KS=type==='tower'?1:KR;scaleRoom(sc_,house,KS);npc.x*=KS;npc.z*=KS;npc.maxZ*=KS;W*=KS;D*=KS;house._roomH=H*KS; /* S1009 — the room's true height, floor to ceiling: the head stops there (headCeil) */
    // keeper / resident — only if the schedule says they're indoors right now
    // (the same person you see in the street is the one behind the counter).
    if(npcInsideNow(house)){
    const roleName=type==='church'?'Priest':type==='home'?'Resident':type==='inn'?'Innkeeper':type==='castle'?'Steward':type==='guild_f'?'guard':type==='guild_m'?'scholar':'Merchant';
    const g=buildNPCMesh({role:roleName,name:house.keeper,people:keeperPeople(house),_twin:house._twin,bCol:house.bCol||0x5a4030,sCol:house.sCol||0xd4a878},{nation:nationAt(house.doorX,house.doorZ),key:house.siteId||''});
    g.rotation.y=type==='church'?0:Math.PI;g.position.set(npc.x,0,npc.z);sc_.add(g);intNPCMesh=g;intNPCPos={x:npc.x,z:npc.z};
    intNPCMesh.userData.amble={wa:Math.random()*Math.PI*2,wt:1+Math.random()*3,minZ:(npc.minZ!=null?npc.minZ:.6)*KS,maxZ:npc.maxZ,minX:.8*KS,maxX:W-.8*KS,speed:.25,paused:npc.paused};
    if(homeAsleepNow(house))laySleeper(intNPCMesh); /* S739 — asleep in bed, 23h to 5h (#240 A) */
    } else {intNPCMesh=null;intNPCPos={x:-99,z:-99};}
    return sc_;
  }

  // ═══ LOCAL MAP (Session 12) ══════════════════════════════════════════
  // North-up map of what's around the player: terrain shade, water, roads,
  // paths, the buildings/walls of any streamed settlement, doors, camps,
  // NPCs and enemies. Drawn at 4 Hz into an offscreen canvas for the HUD
  // minimap and drawn directly, larger, for the hub's Local view.
  const LM={cv:null,t:0};const _snowMapC=new THREE.Color(0xe6ecf0);
  // v80 S138 — buildings by what they are, on the Local view, the minimap and the Key. Michael's scheme:
  // grey-white homes, red Fighters, blue Mages, gold keep and lord, purple church; the rest assigned here.
  const BLD={
    home:{col:'#cdc9c0',line:'#55514a',label:'Home'},
    castle:{col:'#e8b820',line:'#6a5008',label:'Keep \u00b7 the lord',glyph:'\ud83c\udff0'},
    guild_f:{col:'#c8402e',line:'#5a1a12',label:'Fighters\u2019 Guild',glyph:'\u2694'},
    guild_m:{col:'#3f73d6',line:'#16305e',label:'Mages\u2019 Guild',glyph:'\u2727'},
    church:{col:'#9656c8',line:'#3e1e5a',label:'Church',glyph:'\ud83d\udd6f'},
    inn:{col:'#e07a2a',line:'#6a3208',label:'Inn',glyph:'\ud83c\udf7a'},
    weapon:{col:'#5a5a64',line:'#1c1c22',label:'Smith \u00b7 armourer',glyph:'\u2692'},
    potion:{col:'#56b04c',line:'#1e4a18',label:'Apothecary',glyph:'\ud83c\udf3f'},
    misc:{col:'#b88a50',line:'#4a3418',label:'Goods',glyph:'\ud83d\udce6'},
    shipwright:{col:'#2fa39a',line:'#0e4440',label:'Shipwright',glyph:'\u26f5'},
    barber:{col:'#c0605a',line:'#4a1a16',label:'Barber \u00b7 dyer',glyph:'\u2702'}, // S512
    barracks:{col:'#8a4a40',line:'#3a1a14',label:'Barracks'},
    other:{col:'#d8c8a0',line:'#6a5a3a',label:'Other'},
    wall:{col:'#8a857a',line:'#5a5650',label:'Wall'},
  };
  BLD.armor=BLD.weapon;BLD.safehouse=BLD.home;
  function bldOf(t){return BLD[t]||BLD.other;}
  function drawLocalMap(ctx,size,radius,detail){
    const s=size/(radius*2),cx=size/2,cz=size/2;
    const toS=(x,z)=>[cx+(x-px)*s,cz+(z-pz)*s];
    ctx.save();ctx.fillStyle='#1c1a14';ctx.fillRect(0,0,size,size);
    // terrain: coarse cells
    const cell=Math.max(4,radius/14);
    const shoals=typeof navAboard==='function'&&navAboard(); /* S1780 — the navigator at her chart table draws the shoals, a bed under 2 m (#979 B's sheet) */
    for(let z=pz-radius;z<pz+radius;z+=cell)for(let x=px-radius;x<px+radius;x+=cell){
      const h=worldH(x+cell/2,z+cell/2);const dom=dominantRegion(x,z).r;
      let col;if(h<0)col=shoals&&(h>-SHOAL_D||reefRockAt(x+cell/2,z+cell/2,cell*.71))?SHOAL_COL:'#3a5a78'; /* S2637 — a reef's rocks are shoal water */else{const b=BIOME_PROFILES[dom.biome]||BIOME_PROFILES.plains;const c=new THREE.Color(b.groundBase);const k=.75+Math.min(.6,Math.max(0,h)/40)*.5;
        if(WX.cover>.02)c.lerp(_snowMapC,Math.min(.9,WX.cover*.85)); // v80 S146 — snow lying, on the local map too
        col=`rgb(${(c.r*255*k)|0},${(c.g*255*k)|0},${(c.b*255*k)|0})`;}
      const [sx,sz]=toS(x,z);ctx.fillStyle=col;ctx.fillRect(sx,sz,cell*s+1,cell*s+1);
    }
    if(typeof chaseEdge==='function')try{chaseEdge(ctx,toS,px-radius,pz-radius,Math.ceil(radius*2/cell),cell,s);}catch(e){} /* S2241 — a lord's chase tinted, its edge in the Crown's crimson (86) */
    // roads
    ctx.strokeStyle='#b8a070';ctx.lineWidth=Math.max(1.5,3*s);ctx.lineCap='round';
    for(const rd of ROADS){const pts=rd.pts;let on=false;ctx.beginPath();for(let i=0;i<pts.length;i++){const p=pts[i];if(Math.abs(p.x-px)>radius+10||Math.abs(p.z-pz)>radius+10){on=false;continue;}const [sx,sz]=toS(p.x,p.z);if(!on){ctx.moveTo(sx,sz);on=true;}else ctx.lineTo(sx,sz);}ctx.stroke();}
    // settlements: buildings, walls, doors
    for(const S of SETTLE.values()){
      if(Math.abs(S.site.x-px)>radius+S.site.pad||Math.abs(S.site.z-pz)>radius+S.site.pad)continue;
      for(const r of S.sol){
        if(r.bt==='terrace'){const [sx,sz]=toS(r.cx,r.cz);ctx.fillStyle=BLD.wall.col;ctx.fillRect(sx-r.rx*s,sz-r.rz*s,Math.max(1,r.rx*2*s),Math.max(1,r.rz*2*s));continue;} /* S2797 — a terraced town's walls on the map (axis-aligned pieces; the stairs are their gaps) */
        if(r.c===undefined)continue;if(r.dress&&!r.bound&&Math.max(r.rx,r.rz)<1.6)continue; /* S2670 — the dressing's walls and sheds on the map, not its carts and barrels */
        const [sx,sz]=toS(r.cx,r.cz);
        ctx.save();ctx.translate(sx,sz);ctx.rotate(-Math.atan2(r.s,r.c));
        const wall=r.bt==='wall'||(!r.bt&&r.rx>5&&r.rz<1.2);const B=wall?BLD.wall:bldOf(r.bt);
        const own=r.hid&&ownedHouse(r.hid); // v80 S138 — coloured by type; your own house outlined in light gold
        ctx.fillStyle=r.sh?'#85827b':B.col;ctx.strokeStyle=own?'#f6e27a':B.line;ctx.lineWidth=own?2:1;
        ctx.fillRect(-r.rx*s,-r.rz*s,r.rx*2*s,r.rz*2*s);ctx.strokeRect(-r.rx*s,-r.rz*s,r.rx*2*s,r.rz*2*s);ctx.restore();
      }
      if(detail){for(const h of S.houses){const [sx,sz]=toS(h.doorX,h.doorZ);ctx.fillStyle='#1a1610';ctx.strokeStyle=h.type==='home'?'#8a857a':'#f0e4c0';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sz,Math.max(1.5,1.2*s),0,Math.PI*2);ctx.fill();ctx.stroke();}} // v80 S138 — the door: a dark notch on the coloured footprint
    }
    // doors, camps
    for(const r of STATIC_SOL){if(Math.abs(r.cx-px)>radius||Math.abs(r.cz-pz)>radius)continue;if(r.c!==undefined||Math.max(r.rx,r.rz)<3)continue;const [sx,sz]=toS(r.cx,r.cz);ctx.fillStyle='#a89a80';ctx.strokeStyle='#5a5650';ctx.lineWidth=1;ctx.fillRect(sx-r.rx*s,sz-r.rz*s,r.rx*2*s,r.rz*2*s);ctx.strokeRect(sx-r.rx*s,sz-r.rz*s,r.rx*2*s,r.rz*2*s);} // v80 S132 — keeps and other large statics
    for(const e of CELL_DOORS){const p=dungeonWorldPos[e.seed];if(Math.abs(p.x-px)>radius||Math.abs(p.z-pz)>radius)continue;const [sx,sz]=toS(p.x,p.z);ctx.fillStyle=e.kind==='fort_door'?'#c8a060':'#302820';ctx.strokeStyle='#e8d8a0';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sz,Math.max(2.5,2.5*s),0,Math.PI*2);ctx.fill();ctx.stroke();}
    for(const b of beds){if(Math.abs(b.x-px)>radius||Math.abs(b.z-pz)>radius)continue;const [sx,sz]=toS(b.x,b.z);ctx.fillStyle='#ffb060';ctx.fillRect(sx-2,sz-2,4,4);}
    if(SHIP.mesh&&Math.abs(SHIP.x-px)<radius&&Math.abs(SHIP.z-pz)<radius){const [sx,sz]=toS(SHIP.x,SHIP.z);ctx.save();ctx.translate(sx,sz);ctx.rotate(-SHIP.yaw);ctx.fillStyle='#e8d8a0';ctx.strokeStyle='#2a1c10';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(3,4);ctx.lineTo(-3,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
    for(const o of OTHER){if(Math.abs(o.x-px)<radius&&Math.abs(o.z-pz)<radius){const [sx,sz]=toS(o.x,o.z);ctx.fillStyle=o.kind==='pirate'?'#ff4040':'#c8c8c8';ctx.beginPath();ctx.arc(sx,sz,3,0,Math.PI*2);ctx.fill();}}
    // people
    for(const n of npcs){if(!n.g.visible)continue;const [sx,sz]=toS(n.g.position.x,n.g.position.z);if(sx<0||sz<0||sx>size||sz>size)continue;if(n.def&&n.def._lord){ctx.fillStyle=BLD.castle.col;ctx.strokeStyle='#2a1c10';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(sx,sz,Math.max(3,2.2*s),0,Math.PI*2);ctx.fill();ctx.stroke();continue;} ctx.fillStyle=n.sched&&(n.sched.type==='guard'||n.sched.type==='watch'||n.sched.type==='constable')?'#80b0ff':'#ffffff';ctx.beginPath();ctx.arc(sx,sz,Math.max(1.5,1.2*s),0,Math.PI*2);ctx.fill();} // v80 S138 — the lord in gold
    // v80 S138 — the place someone gave you directions to
    if(WAY){const [sx,sz]=toS(WAY.x,WAY.z);const ins=sx>=0&&sz>=0&&sx<=size&&sz<=size;ctx.save();ctx.strokeStyle='#f6d860';ctx.lineWidth=2;
      if(ins){const pr=5+1.5*Math.sin(performance.now()/260);ctx.beginPath();ctx.arc(sx,sz,pr+3,0,Math.PI*2);ctx.stroke();}
      else{const a=Math.atan2(sz-cz,sx-cx),ex=cx+Math.cos(a)*(size/2-9),ez=cz+Math.sin(a)*(size/2-9);ctx.fillStyle='#f6d860';ctx.translate(ex,ez);ctx.rotate(a);ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,4);ctx.lineTo(-4,-4);ctx.closePath();ctx.fill();}
      ctx.restore();}
    for(const e of ZONES.world.enemies){if(e.dead||e.wild||!e.mesh||!e.mesh.visible)continue;const [sx,sz]=toS(e.x,e.z); /* S1707 — the map's red marks foes, not deer */if(sx<0||sz<0||sx>size||sz>size)continue;ctx.fillStyle='#ff4040';ctx.beginPath();ctx.arc(sx,sz,Math.max(1.8,1.4*s),0,Math.PI*2);ctx.fill();}
    // player arrow
    ctx.save();ctx.translate(cx,cz);ctx.rotate(-yaw);ctx.fillStyle='#ffe060';ctx.strokeStyle='#2a1c10';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.fillStyle='rgba(240,228,200,.8)';ctx.font='bold 10px Georgia';ctx.textAlign='center';ctx.fillText('N',cx,10);
    ctx.restore();
  }
  function drawMinimap(mm,size){
    if(!LM.cv){LM.cv=document.createElement('canvas');LM.cv.width=size;LM.cv.height=size;}
    const now=performance.now();
    if(now-LM.t>250){LM.t=now;drawLocalMap(LM.cv.getContext('2d'),size,typeof navMapR==='function'?navMapR():58,false); /* S1737 — the navigator's 116 m at sea */}
    mm.drawImage(LM.cv,0,0);
  }

  // ═══ GUILDS (Session 12) ═════════════════════════════════════════════
  // Fighters' and Mages' guild halls in every town and city: a big two-
  // storey hall with a steward at the desk, members who wander, a dormitory
  // of beds, and paid tasks generated from the live world (doors, herbs,
  // residents, towns). Progress hooks: onKill, onHarvest, onPickup, onTalk,
  // onEnterInterior. State lives in worldState.guild so it saves.
  const GUILD_DEF={
    guild_f:{name:"Fighters' Guild",role:'Guildmaster',ranks:['Recruit','Blade','Warden','Champion','Master'],sign:'guild_f',col:0x7a2020},
    guild_m:{name:"Mages' Guild",role:'Archmage',ranks:['Novice','Adept','Evoker','Warlock','Archmage'],sign:'guild_m',col:0x203a6a},
  };
  function gstate(){if(!worldState.guild)worldState.guild={guild_f:{done:0,active:null},guild_m:{done:0,active:null}};return worldState.guild;}
  // S597 — the article for a word said after it: *an armourer*, *an Adept*, *a farmer* (a vowel letter takes *an*).
  function aOrAn(w){return /^[aeiou]/i.test(String(w||''))?'an':'a';}
  function rankOf(g){const st=gstate()[g];return GUILD_DEF[g].ranks[g==='guild_m'&&typeof mageRank==='function'?mageRank():Math.min(4,Math.floor(st.done/3))];} /* S1629 — the mages' rank reads the Register's beats too */
  function dirWord(fx,fz,tx,tz){return compassWord(tx-fx,tz-fz);}
  function nearSites(site,maxD){return SITES.filter(t=>t.id!==site.id&&t.pad>0&&Math.hypot(t.x-site.x,t.z-site.z)<maxD).sort((a,b)=>Math.hypot(a.x-site.x,a.z-site.z)-Math.hypot(b.x-site.x,b.z-site.z));}
  function nearDoors(site,maxD,fortsOnly){return CELL_DOORS.filter(e=>(!fortsOnly||e.kind==='fort_door')&&Math.hypot(dungeonWorldPos[e.seed].x-site.x,dungeonWorldPos[e.seed].z-site.z)<maxD).sort((a,b)=>Math.hypot(dungeonWorldPos[a.seed].x-site.x,dungeonWorldPos[a.seed].z-site.z)-Math.hypot(dungeonWorldPos[b.seed].x-site.x,dungeonWorldPos[b.seed].z-site.z));}
  const HUNT=['Wolf','Goblin','Spider','Bandit','Skeleton'];
  // v80 S133 — the nearest region whose encounter table carries the creature: a name and a point for the compass
  function huntGround(site,creature){let best=null,bd=1e9;for(const c of CELLS.values()){if(c.type==='sea'||!c.regions)continue;for(const rg of c.regions){const tbl=ENC[rg.id]||ENC_BIOME[rg.biome];if(!tbl||!tbl.some(g=>g.name===creature))continue;const d=Math.hypot(rg.x-site.x,rg.z-site.z);if(d<bd){bd=d;best={x:rg.x,z:rg.z,name:rg.name||rg.id};}}}return best;}
  function genTask(g,site){
    const st=gstate()[g];const tid=g+':'+site.id+':'+(st.n=(st.n||0)+1); /* S503 — an id of place and index (the co-op rules), not a Date.now() */const r=seededRng('task',tid); /* S678 — the task's kind, place and pay roll on its own id (the co-op rules), not Math.random */const tier=Math.floor(st.done/3);
    const gold=60+tier*50+Math.floor(r()*40);
    const doors=nearDoors(site,900,false),sites=nearSites(site,700);
    const housed=sites.filter(t=>{const P=KIND_PLAN[t.kind];return !!P&&P.n[0]>0;}),homed=sites.filter(t=>{const P=KIND_PLAN[t.kind];return !!P&&P.n[0]>P.shops.length;}); /* S675 — a draught wants a keeper and a hearth a home: never a camp, a ruin or a shrine (the critic's s480 Hermit's Camp) */
    const pickDoor=()=>doors[Math.floor(r()*Math.min(doors.length,6))];
    if(g==='guild_f'){
      const kind=['clear','hunt','beast','raid','supply'][Math.floor(r()*5)]; /* S1533 — Supply, a fifth kind (Michael's A on #814) */
      if(kind==='supply'&&typeof supplyOre==='function'){const ore=supplyOre(site.x,site.z,r),n=3+tier,nm=ORE_DEF[ore].name;
        /* S1563 — timber, one Supply in three where the hall's country is wooded (Michael's A on #864) */
        const wood=typeof supplyWood==='function'?supplyWood(site.x,site.z):null;if(wood&&r()<TIMBER_P){const k=4+2*tier,ln=SURV_ITEMS[wood].name;
          return {id:tid,g,kind,wood,need:k,have:0,gold,desc:`The yard is short of timber. Fell trees in this country for ${k} ${ln}s; the yard's carters will haul them. You'll want a hatchet.`,short:`Supply ${k} ${ln}s`};}
        return {id:tid,g,kind,ore,need:n,gold,desc:`The armoury is short of ${nm}. Dig ${n} from the veins of this country and bring them here. You'll want a pick.`,short:`Supply ${n} ${nm}`};}
      if(kind==='clear'&&doors.length){const e=pickDoor();const p=dungeonWorldPos[e.seed];const name=e.canonicalName||(typeof dungeonName==='function'?dungeonName(e.seed,e.theme):'an old gate');return {id:tid,g,kind,portal:'dyn_'+e.seed,need:5+tier*2,have:0,gold,desc:`${name} — ${dirWord(site.x,site.z,p.x,p.z)} of here. Clear it: put down ${5+tier*2} of whatever's inside.`,short:`Clear ${name}`};}
      if(kind==='hunt'){const t=HUNT[Math.floor(r()*HUNT.length)];const n=4+tier*2;const where=huntGround(site,t);return {id:tid,g,kind,target:t,need:n,have:0,gold,x:where?where.x:null,z:where?where.z:null,ground:where?where.name:null,desc:`${t}s have been at the roads. Kill ${n} of them in the open country${where?` — ${where.name}, ${compassWord(where.x-site.x,where.z-site.z)} of here, is their ground`:''} — and come back.`,short:`Hunt ${n} ${t}s${where?` (${where.name})`:''}`};}
      if(kind==='beast'&&sites.length){const t=sites[Math.floor(r()*Math.min(3,sites.length))];const beast=['Cave Bear','Ogre','Forest Troll'][Math.min(2,tier)];const ang=r()*Math.PI*2;const sx=t.x+Math.cos(ang)*(t.pad+70),sz=t.z+Math.sin(ang)*(t.pad+70);return {id:tid,g,kind,siteId:t.id,beast,sx,sz,spawned:false,done:false,gold:gold+40,desc:`A ${beast.toLowerCase()} is taking sheep at ${t.name}, ${dirWord(site.x,site.z,t.x,t.z)} of here. It was last seen ${compassWord(sx-t.x,sz-t.z)} of the village. Kill it.`,short:`The beast at ${t.name}`};}
      if(sites.length){const t=sites.filter(s=>s.kind==='village')[0]||sites[0];return {id:tid,g,kind:'raid',siteId:t.id,count:6+tier*2,spawned:false,have:0,gold:gold+80,desc:`${t.name} sent a rider: bandits are coming, ${dirWord(site.x,site.z,t.x,t.z)} of here. Get there and hold the town until they're all down.`,short:`Defend ${t.name}`};}
    } else {
      const kind=['relic','gather','deliver','hearth','wizard','creature'][Math.floor(r()*6)];
      if(kind==='relic'&&doors.length){const e=nearDoors(site,900,true)[0]||pickDoor();const p=dungeonWorldPos[e.seed];const name=e.canonicalName||'an old gate';return {id:tid,g,kind,x:p.x+8,z:p.z+6,got:false,gold:gold+30,desc:`An old binding-stone lies outside ${name}, ${dirWord(site.x,site.z,p.x,p.z)} of here, by the door. Bring it back unbroken.`,short:`Relic at ${name}`};}
      if(kind==='gather'){const pool=herbPool();const keys=Object.keys(HERB_DEF||{}).filter(k=>HERB_DEF[k].zone!=='gate'&&(typeof herbIsland!=='function'||herbIsland(k)===null||herbIsland(k)===herbIsleAt(site.x,site.z)));const t=keys.length?keys[Math.floor(r()*keys.length)]:null;if(t){return {id:tid,g,kind,herb:t,need:3+tier,have:0,gold,desc:`We're short of ${HERB_DEF[t].name}. Harvest ${3+tier} in the wild and bring them.`,short:`Gather ${HERB_DEF[t].name}`};}}
      if(kind==='deliver'&&housed.length){const t=housed[Math.floor(r()*Math.min(3,housed.length))];return {id:tid,g,kind,siteId:t.id,who:null,gold,desc:`Someone in ${t.name}, ${dirWord(site.x,site.z,t.x,t.z)} of here, is sick. Take this draught to whoever answers to the name we'll give you at the gate — ask the first resident you meet.`,short:`Draught to ${t.name}`};}
      if(kind==='hearth'&&homed.length){const t=homed[Math.floor(r()*Math.min(3,homed.length))];return {id:tid,g,kind,siteId:t.id,house:null,gold:gold-20,desc:`A house in ${t.name}, ${dirWord(site.x,site.z,t.x,t.z)} of here, has a hearth that won't take. Go in and light it — any flame you can cast will do.`,short:`Light a hearth in ${t.name}`};}
      if(kind==='wizard'&&doors.length){const e=pickDoor();const p=dungeonWorldPos[e.seed];const ang=r()*Math.PI*2;return {id:tid,g,kind,sx:p.x+Math.cos(ang)*30,sz:p.z+Math.sin(ang)*30,spawned:false,done:false,gold:gold+60,desc:`A rogue of ours has set up by ${e.canonicalName||'an old gate'}, ${dirWord(site.x,site.z,p.x,p.z)} of here. End him.`,short:`The rogue mage`};}
      const lk=LAKES[0];return {id:tid,g,kind:'creature',sx:lk.x+lk.r+30,sz:lk.z+20,spawned:false,done:false,gold:gold+50,desc:`Something is walking the shore of ${lk.name}, ${dirWord(site.x,site.z,lk.x,lk.z)} of here, that shouldn't be. Unmake it.`,short:`The thing at ${lk.name}`};
    }
    return {id:tid,g,kind:'hunt',target:'Wolf',need:4,have:0,gold,desc:'Wolves. Four of them.',short:'Hunt 4 Wolves'};
  }
  // S501 — dated guild work (DECISION #132, part B, as the lords' jobs in S500): one generated task in three (not the
  // rank commissions) carries a date 7 to 14 days out, from a stream keyed by the guild, the hall's town and the day; done
  // by then (t.doneAt, stamped by the hooks below when it is first done) it pays a quarter more; past it, undone, the guild
  // takes it back (gLapse, from tickDatedWork).
  function gDated(t,g,site){const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);const r=seededRng('dated:'+g+':'+site.id,day);if(r()<1/3)t.due=(day+7+Math.floor(r()*8)+1)*1440;return t;}
  function gStamp(t){if(t&&t.doneAt==null&&taskDone(t)){t.doneAt=Math.floor(worldState.gameTimeAbsMinutes||0);qJournal(t,'ready',`Done — report to the ${(GUILD_DEF[t.g]||{name:'guild'}).name}.`);}} /* S511 — the journal's line under the task's id, as the world's quests (S510) */
  function gDatedPay(t){return t.due&&t.doneAt!=null&&t.doneAt<t.due?Math.round((t.gold||0)*1.25):(t.gold||0);}
  function gLapse(){const G=worldState.guild;if(!G)return;const now=worldState.gameTimeAbsMinutes||0;for(const g in G){const st=G[g],t=st&&st.active;if(!t||!t.due||now<t.due)continue;gStamp(t);if(t.doneAt!=null)continue;
    st.active=null;if(t.kind==='raid'){const S=SETTLE.get(t.siteId);if(S)S.raid=false;}if(t._obj){try{sc.remove(t._obj.m);unregLight(t._obj.l);}catch(e){}const i=pickups.findIndex(p=>p.task===t);if(i>=0)pickups.splice(i,1);}
    if(typeof addLog==='function')addLog('📜',`${GUILD_DEF[g].name}: ${t.short}. The date passed, and the guild has given it to someone else.`);qJournal(t,'lapsed','The date passed, and the guild has given it to someone else.');showMsg(`${GUILD_DEF[g].name}: the date has passed. The task is taken back.`,'#c8b880');}}
  function taskDone(t){
    switch(t.kind){case 'clear':case 'hunt':case 'gather':return t.have>=t.need;case 'supply':return supplyHave(t)>=t.need;case 'raid':return t.spawned&&t.have>=t.count;case 'beast':case 'wizard':case 'creature':return !!t.done;case 'cloak':return typeof cloakMasterDead==='function'&&cloakMasterDead();case 'relic':return !!t.got;case 'deliver':return !!t.done;case 'hearth':return !!t.done;}return false;
  }
  function progressLine(t){
    switch(t.kind){case 'clear':case 'hunt':case 'gather':return `${t.have}/${t.need}`;case 'supply':return `${Math.min(supplyHave(t),t.need)}/${t.need}`;case 'raid':return t.spawned?`${t.have}/${t.count} down`:'not yet there';default:return taskDone(t)?'done':'not yet';}
  }
  // ── hooks ──
  function onKill(e,ctx){
    (worldState.stats||(worldState.stats={})).kills=((worldState.stats||{}).kills||0)+1;
    qOnKill(e,ctx);
    const G=gstate();
    for(const g in G){const t=G[g].active;if(!t)continue;
      if(t.kind==='clear'&&ctx==='dungeon'&&typeof currentPortal!=='undefined'&&currentPortal&&currentPortal.id===t.portal)t.have++;
      if(t.kind==='hunt'&&ctx==='zone'&&(e.name===t.target||e.baseName===t.target))t.have++; /* S667 — a Greater Wolf or a Shadow Skeleton is the creature hunted (its variant's name has a prefix); a Dire Wolf is a kind of its own */
      if((t.kind==='beast'||t.kind==='wizard'||t.kind==='creature')&&e._guildTag===t.id)t.done=true;
      if(t.kind==='raid'&&e._guildTag===t.id){t.have++;if(t.have>=t.count){const S=SETTLE.get(t.siteId);if(S)S.raid=false;showMsg('The raiders are down. The town is safe.','#e8d8a0');}}
      gStamp(t);if(taskDone(t)&&!t._told){t._told=true;showMsg(`${GUILD_DEF[g].name}: task complete — report back.`,'#e8d8a0');}
    }
  }
  function onHarvest(h){const G=gstate();for(const g in G){const t=G[g].active;if(t&&t.kind==='gather'&&h.type===t.herb){t.have++;gStamp(t);if(taskDone(t)&&!t._told){t._told=true;showMsg("Mages' Guild: that's enough — report back.",'#e8d8a0');}}}}
  // S1533 — Supply counts the ore of its metal in your bag (no shop sells ore, so ore carried is ore dug); the guild takes it at turn-in
  function supplyHave(t){if(t.wood)return t.have||0;return typeof oreCount==='function'?oreCount(t.ore):0;} /* S1563 — timber is counted at the fall */
  function onFell(kind,n){const G=gstate();for(const g in G){const t=G[g].active;if(t&&t.kind==='supply'&&t.wood&&t.wood===kind){t.have=(t.have||0)+n;gStamp(t);if(taskDone(t)&&!t._told){t._told=true;showMsg(`${GUILD_DEF[g].name}: that's the timber. Come back.`,'#e8d8a0');}}}}
  function onOre(k){const G=gstate();for(const g in G){const t=G[g].active;if(t&&t.kind==='supply'&&t.ore===k){gStamp(t);if(taskDone(t)&&!t._told){t._told=true;showMsg(`${GUILD_DEF[g].name}: that's the ore. Bring it in.`,'#e8d8a0');}}}}
  function onTalk(def){if(def&&def.name==='Varek'){varekTalked();return false;}if(qOnTalk(def))return true;const G=gstate();const t=G.guild_m.active;if(!t||t.kind!=='deliver'||t.done)return false;
    const S=SETTLE.get(t.siteId);if(!S||!S.houses.some(h=>h.keeper===def.name))return false;
    if(!t.who){t.who=def.name;showMsg(`${def.name} takes the draught. "Bless you." Report back.`,'#e8d8a0');t.done=true;gStamp(t);return true;}return false;}
  function onEnterInterior(house){const G=gstate();const t=G.guild_m.active;if(!t||t.kind!=='hearth'||t.done)return false;if(house.type!=='home')return false;const S=SETTLE.get(t.siteId);if(!S||!S.houses.includes(house))return false;t.house=house.id;showMsg('This is the cold hearth. Stand by it and cast a flame (F).','#c8b880');return true;}
  function onCast(sp){const G=gstate();const t=G.guild_m.active;if(!t||t.kind!=='hearth'||t.done||!t.house)return;if(!sp||sp.school!=='tine')return; /* S672 — only a flame lights it */
    if(typeof currentHouse==='undefined'||!currentHouse||currentHouse.id!==t.house)return;
    const W=currentHouse._roomW||10,D=currentHouse._roomD||10;if(Math.hypot(px-(W-.4),pz-D*.4)<2.6){t.done=true;gStamp(t);showMsg('The hearth catches. Report back.','#e8d8a0');}}
  // world pickups (relics)
  const pickups=[];
  function ensureTaskWorldObjects(){
    const G=gstate();
    for(const g in G){const t=G[g].active;if(!t)continue;
      if(t.kind==='relic'&&!t.got&&!t._obj){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.28,0),new THREE.MeshBasicMaterial({color:0x9ad0ff}));m.position.set(t.x,worldH(t.x,t.z)+.5,t.z);sc.add(m);const l=regLight(0x80c0ff,1.2,6,'task');l.position.copy(m.position);t._obj={m,l};pickups.push({id:t.id+':pickup',x:t.x,z:t.z,task:t});} /* S518 — a task's relic is <task id>:pickup */
      if((t.kind==='beast'||t.kind==='wizard'||t.kind==='creature')&&!t.spawned&&!t.done&&Math.hypot(px-t.sx,pz-t.sz)<220){
        const name=t.kind==='beast'?t.beast:t.kind==='wizard'?'Rogue Mage':'Shore Wisp';
        const fid=t.id+':foe:0'; /* S504 — a job's foe is the job and its index (co-op rules) */ const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,t.sx,t.sz,name,typeof pickVariant==='function'?pickVariant(name,tierLevel(worldTierAt(t.sx,t.sz)),tierDiffKey(worldTierAt(t.sx,t.sz),1)/* S1060 — a grade above the place's (the enemies-by-place sheet); it was 'hard' everywhere */,seededRng('variant',fid)):null)),fid);e._guildTag=t.id;e.hp=Math.round(e.hp*1.6);e.maxHp=e.hp;ZONES.world.enemies.push(e);t.spawned=true;showMsg(`${name} sighted.`,'#ffb060');
      }
      if(t.kind==='raid'&&!t.spawned){const S=SETTLE.get(t.siteId);if(S&&Math.hypot(px-S.site.x,pz-S.site.z)<150){t.spawned=true;S.raid=true;const site=S.site;const pr=seededRng('place',t.id);for(let i=0;i<t.count;i++){const ang=pr()*Math.PI*2;const ex=site.x+Math.cos(ang)*(site.pad+8),ez=site.z+Math.sin(ang)*(site.pad+8);const e=keyFoe(unlockFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,'Bandit',null)),t.id+':foe:'+i);e._guildTag=t.id;e.alert=true;ZONES.world.enemies.push(e);}showMsg(`Raiders! ${t.count} of them. Hold ${site.name}.`,'#ff8060');}}
    }
  }
  function tickPickups(){qPickupTick();for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];if(p.quest)continue;if(Math.hypot(px-p.x,pz-p.z)<1.4){p.task.got=true;gStamp(p.task);sc.remove(p.task._obj.m);unregLight(p.task._obj.l);pickups.splice(i,1);showMsg('You take the binding-stone. Report back.','#e8d8a0');if(typeof addLog==='function')addLog('🔷','Took a binding-stone.');}}}
  function turnIn(g){gLapse();const st=gstate()[g];const t=st.active;if(!t)return "You've no task from us.";if(!taskDone(t))return `Not yet. ${progressLine(t)}.`;
    if(t.kind==='supply'&&!t.wood){gStamp(t);bagTake(b=>b.ore===t.ore,t.need);if(typeof renderHubInv==='function')renderHubInv();}
    st.active=null;st.done++;const paid=questGold(gDatedPay(t));gold+=paid;tallyGold(paid); /* S2982 */xp+=Math.round(t.gold*.8);chkLvl();if(typeof questMarks==='function')questMarks('job');updateHUD();if(typeof addLog==='function')addLog('🏅',`${GUILD_DEF[g].name}: ${t.short} — ${paid} gold.`);qJournal(t,'complete',`Turned in to the ${GUILD_DEF[g].name}: ${paid} gold.`);
    if(g==='guild_m'&&typeof earnReading==='function'&&earnReading()){showMsg('📖 A reading from the shelves is owed you.','#c8b8f0');if(typeof addLog==='function')addLog('📖','A reading from the Mages\u2019 Guild\u2019s shelves.');} /* S1629 — a reading for every mages' task */
    const rk=rankOf(g);return `Good work. ${paid} gold. ${st.done%3===0?`You're ${aOrAn(rk)} ${rk} of the ${GUILD_DEF[g].name} now.`:`Rank: ${rk}.`}`;}
  // S682 — Michael's A on DECISION #217: a task you cannot finish is handed back, with no pay and no mark against your standing,
  // and *Any work?* gives another. Cleared as a lapse clears it (the raid's flag, a relic left lying); a rank commission
  // handed back comes round again, since the rank waits on it. The guild head's line in each people's voice is the quest writer's.
  function handBack(g,gp){gLapse();const st=gstate()[g];const t=st.active;if(!t)return "You've no task from us.";if(taskDone(t))return 'It\u2019s done already. Tell me so.';
    st.active=null;if(t.kind==='raid'){const S=SETTLE.get(t.siteId);if(S)S.raid=false;}if(t._obj){try{sc.remove(t._obj.m);unregLight(t._obj.l);}catch(e){}const i=pickups.findIndex(p=>p.task===t);if(i>=0)pickups.splice(i,1);}
    if(/:c\d+$/.test(String(t.id))&&st.commissions){const at=+String(t.id).split(':c').pop();st.commissions=st.commissions.filter(x=>x!==at);}
    if(typeof addLog==='function')addLog('📜',`${GUILD_DEF[g].name}: ${t.short}. Handed back.`);qJournal(t,'lapsed',`Handed back to the ${GUILD_DEF[g].name}.`);
    return ({gatelander:"Better a thing set down than a thing dropped. It goes back on the board, and there'll be another when you want one.",markman:"Aye. Back on the board. Come back when you want another.",aurennais:"Then the contract is void, Master, and nothing is owed on either side. It returns to the board; another can be drawn up when you wish.",oldblood:"Then it goes back. Someone else will carry it. Come when you want another."})[gp]||"Then it goes back on the board. Come back when you want another.";}
  const OWE_LINES={gatelander:(s,p)=>`You'll not plough two fields with the one ox. Yours is still on the board: ${s}. ${p}.`,markman:(s,p)=>`You still owe us: ${s}. ${p}.`,aurennais:(s,p)=>`Forgive me, Master; one contract is closed before the next is entered. Yours is still open: ${s}. ${p}.`,oldblood:(s,p)=>`Yours is not done: ${s}. ${p}.`};
  function offer(g,site,gp){gLapse();const st=gstate()[g];if(st.active)return (OWE_LINES[gp]||OWE_LINES.markman)(st.active.short,progressLine(st.active));const cm=commissionFor(g,site);const t=cm||gDated(genTask(g,site),g,site);st.active=t;if(typeof addLog==='function')addLog('📜',`${GUILD_DEF[g].name}: ${t.short}.`);qJournal(t,'accept',t.desc);showMsg(`New task: ${t.short}`,'#e8d8a0');return (t.title?`${t.title}. `:'')+t.desc+(t.due?` Pay is ${t.gold} gold; ${Math.round(t.gold*1.25)} if it is done by ${calDateLine(t.due-1)}. After that, the guild gives it to someone else.`:` Pay is ${t.gold} gold.`);}
  // S254 — the guild head greets in the voice of their own people (quest review, run 1, finding 1)
  const GUILD_GREET={
    guild_f:{
      gatelander:["A blade on the wall cuts no bread. The board's behind me.","You've the look of someone who can swing a thing. The board will tell us the rest."],
      markman:   ["The board's behind me. Work if you want it.","You look like you can swing something."],
      aurennais: ["The contracts are posted behind me, Master. Each has its terms and its fee.","You have the look of someone who could take a contract, Master. Read the terms before you sign for one."],
      oldblood:  ["The board is behind me. The work is older than the board.","You carry a blade. Good. Most of the work wants one."]},
    guild_m:{
      gatelander:["Mind the shelves. What sits quiet on a shelf isn't always sleeping.","The Guild's never short of errands, whatever else it's short of. Is it work you're after, or answers?"],
      markman:   ["Mind the shelves. Some of that bites.","Guild needs feet more than minds. You've got feet."],
      aurennais: ["Mind the shelves, Master. Not all of the stock is inert, and breakage is charged.","The Guild has need of runners, Master, more than of scholars. The terms are fair and the pay is prompt."],
      oldblood:  ["Mind the shelves. Some of what is on them was not made to be read.","The Guild wants feet. Minds it has, of a kind."]}};
  function guildDef(g,site,keeper,extra){
    const gd=GUILD_DEF[g];
    const gr=rngFor(site.c*31+(g==='guild_f'?101:211),site.r*17+5); // S172 — the same head every visit (was Math.random: a new name and face each time)
    const gp=peopleOfSite(site);const gb=NAMES[PEOPLES[gp].names]||NAMES.irish;keeper=pickFor(gr,gr()<.4?gb.f:gb.m,true);const tk='tw:'+g,tr=_curNM&&_curNM[tk]?String(_curNM[tk]).split('|'):null;const tw=noteName(keeper,true,tr&&tr[0]===keeper?tr[1]:null);if(_curNM)_curNM[tk]=keeper+'|'+tw;
    return Object.assign({name:keeper,_twin:tw||undefined,_siteId:site.id,people:gp,sCol:pick(gr,PEOPLES[gp].skin),hairCol:pick(gr,PEOPLES[gp].hair),bodyScale:[PEOPLES[gp].width/PEOPLES[gp].height,1,PEOPLES[gp].width/PEOPLES[gp].height],role:gd.role,ico:g==='guild_f'?'⚔':'✨',greeting:(GUILD_GREET[g][gp]||GUILD_GREET[g].markman),
      get topics(){const base=[{label:'Any work?',quest:true,fn:()=>offer(g,site,gp)},{label:"It's done.",quest:true,avail:()=>{gLapse();const t=gstate()[g].active;return !!t&&taskDone(t);},fn:()=>turnIn(g)},{label:'I can\u2019t do it.',quest:true,avail:()=>{gLapse();const t=gstate()[g].active;return !!t&&!taskDone(t);},fn:()=>handBack(g,gp)},{label:'My standing?',quest:true,fn:()=>`${rankOf(g)} of the ${gd.name}. ${gstate()[g].done} task${gstate()[g].done===1?'':'s'} done.`}];{const w=directionTopics(site,this);if(w.length)base.push({label:'Where can I find \u2026',folder:true,response:'Outside these walls? Ask, then.',follow:w});} /* v80 S138 */if(g==='guild_f'&&typeof cloakGuildTopics==='function')base.push(...cloakGuildTopics(site,gp)); /* S789 — the cloak's claimant */if(g==='guild_m')base.push({label:'Browse your wares.',trade:true}); /* S566 — robes at the Mages' Guild (#163) */if(g==='guild_m'&&typeof spellShopTopics==='function')base.push(...spellShopTopics(mageRank()),...rubbingTopics(site));if(typeof sigilLoreTopic==='function')base.push(...sigilLoreTopic(g,gp,site)); /* S1908 — the site, for the rubbing's reading */ /* S1092 — What the Stones Say */return base.filter(t=>!t.avail||t.avail()).concat(this._tail);},_tail:[{label:'What is this place?',response:g==='guild_f'?"The Fighters' Guild. We take contracts the watch won't: beasts, raiders, old doors that need emptying. Beds upstairs for members.":"The Mages' Guild. Ingredients, relics, errands that need a spell at the end of them. There are beds if you've nowhere else."},{label:'Farewell.',bye:true}]},extra||{});
  }
