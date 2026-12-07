
// ══════════════════════════════════════════════════════════════════════════
// ── NPC Mesh Builder — role-differentiated visuals ────────────────────────
// Builds a THREE.Group for an NPC with visual traits based on their role.
// Supports: guard, elder, farmer, kid, merchant, scholar, priest, town crier,
//           and a generic fallback for anything else.
// ═══ PEOPLE (v80 S153) — the shape kit and the townsperson ═══════════════════════════════
// Every person is one skinned mesh (one draw call, vertex colours) on seventeen bones, shaped by a
// genome seeded from the NPC's name and place, so the same person looks the same on every visit and
// behind the counter as in the street. The parts are lathed and rounded rather than boxed. The walk
// is a gait cycle with planted feet, driven by how far the figure actually moved (tickPeople, in the
// main loop so it runs indoors too). Roles dress over the top: a guard's helm and spear, a smith's
// apron and hammer. Prototyped at claude.ai/artifact/WmgDqFPQ1dyBBKX3u8P6Ma (backlog H).
const PEOPLE_RIGS=new Set();
const PEOPLE_GENOMES=new Map();
const PEOPLE_MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0,side:THREE.DoubleSide,...SKINNED});
// ── the shape kit: geometries any builder can draw from ──
// SK.q scales the segment counts: 1 for a person up close, lower for the distant copy (buildPerson's lod)
const SK={
  q:1,seg:(n,lo)=>SK.q>=1?n:Math.max(lo,Math.round(n*SK.q)),
  v2:(x,y)=>new THREE.Vector2(x,y),
  lathe(pts,seg){return new THREE.LatheGeometry(pts.map(q=>SK.v2(Math.max(1e-4,q[0]),q[1])),SK.seg(seg||12,8));},
  // a tapered limb: radius r0 at the joint, r1 at the far end, rounded at both
  limb(len,r0,r1){const p=[];for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push(SK.v2(Math.max(1e-4,r1*Math.sin(a)),-len-r1*Math.cos(a)));}
    for(let i=1;i<=5;i++){const a=i/5*Math.PI/2;p.push(SK.v2(Math.max(1e-4,r0*Math.cos(a)),r0*Math.sin(a)));}return new THREE.LatheGeometry(p,SK.seg(8,5));},
  torus(r,t,rs,ts,arc){return new THREE.TorusGeometry(r,t,SK.seg(rs||8,4),SK.seg(ts||6,6),arc);},
  cyl(r0,r1,h,rs,hs,open,a0,a1){return new THREE.CylinderGeometry(r0,r1,h,SK.seg(rs||8,4),hs||1,open,a0,a1);},
  cone(r,h,rs,hs,open){return new THREE.ConeGeometry(r,h,SK.seg(rs||8,4),hs||1,open);},
  ball(r,w,h,a0,a1,b0,b1){return new THREE.SphereGeometry(r,SK.seg(w||10,5),SK.seg(h||7,4),a0||0,a1==null?Math.PI*2:a1,b0||0,b1==null?Math.PI:b1);},
  // a lumpy surface for curls, wool and beards
  bumpy(geo,amp,freq,k){const pos=geo.attributes.position,v=new THREE.Vector3(),n=new THREE.Vector3();
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);n.copy(v).normalize();
      const b=Math.sin(n.x*freq+k)*Math.sin(n.y*freq*1.27+k*.7)*Math.sin(n.z*freq*.91+k*1.3);
      v.addScaledVector(n,amp*Math.pow(Math.abs(b),.55));pos.setXYZ(i,v.x,v.y,v.z);}
    geo.computeVertexNormals();return geo;},
  // S191 — a box with rounded edges and corners (radius r, n steps round each edge), smooth-shaded: the kit's owed
  // rounded box, for stone, crates and the dungeon's props
  rbox(w,h,d,r,n){n=n||3;const g=new THREE.BoxGeometry(w,h,d,n*2,n*2,n*2),p=g.attributes.position,hw=w/2-r,hh=h/2-r,hd=d/2-r;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const ix=Math.max(-hw,Math.min(hw,x)),iy=Math.max(-hh,Math.min(hh,y)),iz=Math.max(-hd,Math.min(hd,z));
      let dx=x-ix,dy=y-iy,dz=z-iz;const l=Math.hypot(dx,dy,dz)||1;p.setXYZ(i,ix+dx/l*r,iy+dy/l*r,iz+dz/l*r);}
    g.computeVertexNormals();return SK.smooth(g);},
  // normals averaged over every vertex at the same place (a box's faces are separate; this shades across the seams)
  smooth(g){const p=g.attributes.position,n=g.attributes.normal,acc=new Map();const key=i=>Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4);
    for(let i=0;i<p.count;i++){const k=key(i);const a=acc.get(k)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);acc.set(k,a);}
    for(let i=0;i<p.count;i++){const a=acc.get(key(i));const l=Math.hypot(a[0],a[1],a[2])||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l);}n.needsUpdate=true;return g;}
};
// ── the peoples' looks (canon §2) and the nations' dyes; palettes match PEOPLES in the world ──
const PEOPLE_LOOK={
  gatelander:{skin:[0xe8c8a8,0xf0d0b0,0xe0b898,0xd8b090],hair:[0x2a1a10,0x4a2c14,0x8a3a1a,0xa04a20,0x3a2a1a],eyes:[0x4a6a3a,0x3a5a8a,0x6a5a2a,0x4a3020],freckles:.34,ruddy:.5,beard:.35,
    styles:{f:[['straight',.2],['braid',.15],['twin',.1],['curly',.15],['bun',.12],['tied',.1],['shaggy',.08],['warrior',.1]],m:[['crop',.22],['shaggy',.15],['curly',.12],['straight',.08],['tied',.1],['warrior',.1],['buzz',.1],['mohawk',.08],['braid',.05]]},
    beards:[['full',.16],['short',.18],['walrus',.1],['mutton',.1],['goatee',.08],['vandyke',.08],['handlebar',.06],['long',.06],['horseshoe',.06],['chinstrap',.06],['stubble',.06]]},
  markman:{skin:[0xf0dcc8,0xecd4c0,0xf4e0d0,0xe8d0b8],hair:[0xd8c8a0,0xb8a070,0x8a8a80,0xe8dcc0,0x5a4a3a],eyes:[0x7a8288,0x6a8aa8,0x5a6a78],freckles:.08,ruddy:.6,beard:.65,
    styles:{f:[['straight',.2],['warrior',.25],['braid',.2],['twin',.15],['bun',.1],['tied',.1]],m:[['warrior',.3],['straight',.12],['mohawk',.15],['shaggy',.13],['buzz',.15],['crop',.15]]},
    beards:[['long',.15],['braided',.2],['full',.18],['forked',.1],['short',.08],['walrus',.1],['horseshoe',.1],['mutton',.05],['stubble',.04]]},
  aurennais:{skin:[0xc8a078,0xb88860,0xa87850,0xd0a880],hair:[0x1a1210,0x2a1a10,0x3a2818,0x1a1a1a],eyes:[0x3a2414,0x24160c,0x5a4420],freckles:.03,ruddy:.1,beard:.4,
    styles:{f:[['curly',.25],['afro',.2],['straight',.12],['bun',.15],['braid',.13],['tied',.15]],m:[['curly',.25],['afro',.15],['crop',.25],['buzz',.15],['tied',.1],['straight',.1]]},
    beards:[['short',.2],['goatee',.15],['vandyke',.15],['pencil',.14],['handlebar',.1],['chinstrap',.1],['full',.08],['stubble',.08]]},
  oldblood:{skin:[0xd8d0cc,0xcfc8c4,0xe0d8d4,0xc8c0bc],hair:[0x0e0c0c,0x141212,0x1a1616],eyes:[0xb4bcc2],freckles:0,ruddy:0,beard:.25,tattoo:true,
    styles:{f:[['straight',.4],['braid',.3],['bun',.15],['twin',.15]],m:[['straight',.3],['crop',.25],['buzz',.2],['braid',.25]]},
    beards:[['short',.2],['goatee',.2],['long',.2],['pencil',.2],['stubble',.2]]}
};
const NATION_DRESS={
  gatelands:{cloth:[0x5a4030,0x4a5a30,0x7a3a22,0x9a7a3a,0x3a4a5a,0x6a5a3a],trim:0x2a1c10,cloak:.12,hats:[['coif',.28],['flatcap',.2],['none',.52]]},
  mark:{cloth:[0x4a4a4c,0x26262c,0x8a7a60,0x2a3448,0x5a4a3a],trim:0x6a5a48,cloak:.6,hats:[['fur',.3],['hood',.25],['none',.45]]},
  aurenne:{cloth:[0x1e3a7a,0xe4e0d4,0xb08a3a,0x6a2a3a,0x2a5a5a],trim:0xc8a850,cloak:.1,hats:[['chaperon',.3],['coif',.15],['none',.55]]}
};
const PEOPLE_CAPPED=new Set(['crop','straight','braid','twin','bun','tied','buzz','thin']); // styles a coif or cap can sit on
// a seeded dice: the same name and place always roll the same person
function pHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function pRng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const pPick=(r,a)=>a[Math.floor(r()*a.length)];
const pPickW=(r,a)=>{let q=r();for(const [v,w] of a){if((q-=w)<=0)return v;}return a[a.length-1][0];};
const pGauss=r=>{let u=0;for(let i=0;i<4;i++)u+=r();return (u-2)*1.732;};
function personGenome(def,opts){
  opts=opts||{};const role=(def.role||'').toLowerCase();
  const pk=(def.people&&PEOPLE_LOOK[def.people])?def.people:'gatelander';const P=PEOPLE_LOOK[pk];
  const nk=NATION_DRESS[opts.nation]?opts.nation:'gatelands';const N=NATION_DRESS[nk];
  const seed=pHash((def.name||role||'?')+'|'+(opts.key||''));const r=pRng(seed);
  const banks=(typeof WORLD!=='undefined'&&WORLD.NAMES)||null;
  let female=def.female!=null?!!def.female:null;
  if(female==null&&banks&&def.name){const bs=Object.values(banks);if(bs.some(b=>b&&b.f&&b.f.includes(def.name)))female=true;else if(bs.some(b=>b&&b.m&&b.m.includes(def.name)))female=false;}
  if(female==null)female=/sister|lady|queen|mother|wife|maid|matron/.test(role)?true:/brother|lord|king|father|priest|monk/.test(role)?false:r()<.5;
  const child=/kid|child/.test(role);
  const age=child?'child':/elder|old/.test(role)?'elder':r()<.16?'elder':r()<.4?'young':'adult';
  const C=x=>new THREE.Color(x);
  const skin=C(def.sCol!=null?def.sCol:pPick(r,P.skin)).lerp(C(pPick(r,P.skin)),r()*.4);
  const hair=C(def.hairCol!=null?def.hairCol:pPick(r,P.hair)).lerp(C(pPick(r,P.hair)),r()*.3);
  const grey=age==='elder'?.55+r()*.35:age==='adult'&&r()<.2?.2:0;hair.lerp(C(0xd4d0c8),grey);
  const styles=child?[['crop',.4],['shaggy',.3],['braid',.15],['twin',.15]]:(age==='elder'&&!female&&r()<.45)?[['thin',1]]:P.styles[female?'f':'m'];
  const beard=(child||female)?'none':(age==='young'&&r()<.7)?'none':(r()<P.beard?pPickW(r,P.beards):r()<.35?'stubble':'none');
  const dyeA=pPick(r,N.cloth);let dyeB=pPick(r,N.cloth);if(dyeB===dyeA)dyeB=N.cloth[(N.cloth.indexOf(dyeA)+2)%N.cloth.length];
  const plain=P.tattoo?.35:0;
  const g={seed,people:pk,nation:nk,name:def.name||'',role,female,age,child,
    height:(1+pGauss(r)*.035)*(female?.95:1)*(age==='elder'?.97:child?.72:1),
    build:(1+pGauss(r)*.06)*(female?.93:1)*(child?.9:1),
    head:(child?1.12:1)*(1+pGauss(r)*.03),jaw:1+pGauss(r)*.05+(female?-.03:.02),nose:[1+pGauss(r)*.15,1+pGauss(r)*.15],
    brow:[.7+r()*.7+(female?-.15:.1),pGauss(r)*.12],ears:1+pGauss(r)*.1,
    skin,hair,eye:C(pPick(r,P.eyes)),freckles:r()<P.freckles,ruddy:r()<P.ruddy,style:pPickW(r,styles),beard,
    dress:female&&!child&&r()<.7,
    cloth:def.bCol!=null?C(def.bCol):C(dyeA).lerp(C(0x3a3a3a),plain),
    sleeve:def.bCol!=null?C(def.bCol).multiplyScalar(.88):C(dyeB).lerp(C(0x3a3a3a),plain),
    legs:C(pPick(r,[0x3a2a10,0x4a3a28,0x3a3a40,0x2a2420])),boot:C(pPick(r,[0x2a1c10,0x3a2616,0x1e1a16])),trim:C(N.trim),
    cloak:!child&&r()<N.cloak,hat:child?'none':pPickW(r,N.hats),apron:null,tattoo:!!P.tattoo,gear:null,extras:[],
    phase:r()*20,tempo:.85+r()*.3,bodyScale:def.bodyScale||null};
  if(g.hat==='coif'&&!female&&r()<.7)g.hat='none';
  if(g.hat==='flatcap'&&female)g.hat='coif';
  // the role dresses over the top
  if(/guard|captain|sergeant|watch|blade|warden|recruit|soldier/.test(role)){g.hat='helm';g.gear='spear';g.cloak=false;g.dress=false;}
  else if(/farmer/.test(role)){g.hat='straw';g.gear='hoe';}
  else if(/fisher/.test(role)){g.hat='straw';}
  else if(/elder|hermit/.test(role)){g.gear='stick';}
  else if(/smith|armourer/.test(role)){g.apron=0x3a2010;g.gear='hammer';g.hat='none';g.dress=false;}
  else if(/apothecary|herbalist/.test(role)){g.extras.push('satchel');g.hat='kerchief';}
  else if(/merchant|trader/.test(role)){g.hat='brim';g.extras.push('bag');}
  else if(/scholar|adept|novice|evoker|mage/.test(role)){g.extras.push('spectacles','book');}
  else if(/lord|lady|regent|king|queen/.test(role)){g.hat='crown';g.extras.push('mantle');g.cloak=false;}
  else if(/priest|sister|brother|prior/.test(role)){g.hat='hood';}
  else if(/innkeeper/.test(role)){g.apron=0xd8d0b8;}
  else if(/carpenter/.test(role)){g.apron=0x3a2010;g.hat='none';g.cloak=false;} /* S1779 — her crew below deck */
  else if(/cook/.test(role)){g.apron=0xd8d0b8;g.cloak=false;}
  else if(/navigator/.test(role)){g.cloak=false;g.hat='none';}
  if(!PEOPLE_CAPPED.has(g.style)&&(g.hat==='coif'||g.hat==='flatcap'||g.hat==='fur'||g.hat==='chaperon'))g.hat='none';
  // S268 — wealth in clothes (Michael's A on Session 246: from the role and the town's prosperity): a base by role, moved by
  // the town's fortune by ±.25 and ±.1 on the person's own seed (drawn last, so no other trait moves). Poor (under .3) is
  // cloth faded towards undyed wool, foot-wraps, no fur hat or chaperon, and in the bake a rope belt and patches; well-off
  // (over .7) deeper dyes, gilt trim, dark boots, and a buckle, a chain and a pendant. Only a person of a place (opts.key a
  // settlement) and not in uniform; the rest dress as before. The clothes follow the town when its people are rebuilt.
  if(opts.key&&!/guard|captain|sergeant|watch|blade|warden|recruit|soldier/.test(role)&&typeof WORLD!=='undefined'){let pr=null;try{const st=WORLD.siteAnywhere(opts.key);if(st)pr=WORLD.prosperity(st);}catch(e){}
    if(pr!=null){const base=/lord|lady|regent|king|queen/.test(role)?.95:/merchant|trader|innkeeper|scholar|adept|mage|shipwright|harbour/.test(role)?.7:/smith|armourer|apothecary|herbalist|priest|sister|brother|prior|steward|mayor|elder/.test(role)?.55:/farmer|fisher/.test(role)?.35:/hermit/.test(role)?.15:.45;
      const w=Math.max(0,Math.min(1,base+(pr-50)/50*.25+(r()-.5)*.2));g.wealth=w;const C=x=>new THREE.Color(x);
      if(w<.3){const u=C(0x7a6c5a);g.cloth=g.cloth.clone().lerp(u,.45);g.sleeve=g.sleeve.clone().lerp(u,.45);g.legs=g.legs.clone().lerp(u,.3);g.trim=g.cloth.clone().multiplyScalar(.8);g.boot=C(0x7a6a52);if(g.hat==='chaperon'||g.hat==='fur')g.hat='none';}
      else if(w>.7){for(const k of ['cloth','sleeve']){const h={};g[k].getHSL(h);g[k]=new THREE.Color().setHSL(h.h,Math.min(1,h.s*1.15+.03),h.l*.82);}g.trim=C(0xc8a040);g.boot=C(0x1a120c);g.legs=g.legs.clone().multiplyScalar(.8);}}}
  // S395 — a town's guards in the armour kit by its fortune (Michael's C on #87): Wooden lamellar in a poor town (prosperity
  // under 40: the outposts and the poorer villages), Iron mail anywhere better off, Steel plate for a captain. Helm, cuirass,
  // vambraces and greaves from the kit; the guard's own boots, and the coat's colour at the skirt and the sleeves under it.
  // No draw from r(), so every other trait stays as it was.
  if(opts.key&&GUARD_ROLE.test(role)&&typeof WORLD!=='undefined'&&typeof MATERIALS!=='undefined'){let pr=null;try{const st=WORLD.siteAnywhere(String(opts.key).split('#')[0]);if(st)pr=WORLD.prosperity(st);}catch(e){}
    if(pr!=null){const t=guardArmourTier(role,pr),m=MATERIALS[t-1],pc=()=>({tier:t,fam:AR_FAM[t],sig:null,metal:m.blade,guard:m.guard,glow:m.glow});
      g.eq=Object.assign({amulet:false,quiver:false},g.eq||{},{armour:{head:pc(),chest:pc(),hands:pc(),legs:pc(),feet:null}});g.hat='none';g.guardTier=t;}}
  return g;
}
// ── the body: rounded parts on bones, baked into one skinned mesh ──
// personBake builds the figure at a quality q (SK.q) and returns its geometry and bones. At q<1 it is the
// distant copy: fewer segments, and the tiny parts (pupils, irises, freckles) left out. Bones are created
// in the same order at every quality, so either geometry skins to either skeleton.
const PEOPLE_LOD={q:.5,far:17,near:15,tiny:.012,shadowLo:true};
// S2742 — what a far body carries (a foe's weapon, shield, quiver and eye-glow; anything in its group but the driver's own mesh) is put on
// a layer the camera does not see past PEOPLE_LOD.gear metres by quality (Low, Middle, High), and back inside it less 10 m. From Dunmore's
// street at noon on Low, 23 foes 190 to 313 m north drew their gear in 2 to 6 calls each, about 55k triangles and 80 calls, where a sword
// is 3 px. Layers, not .visible, which the drawing, sheathing and hiding code owns; nothing else in the game sets a layer
PEOPLE_LOD.gear=[90,130,180];PEOPLE_LOD.gearLayer=7;
// S2746 — a weapon, shield or glow a far body takes up while its gear is off joins on layer 0 and was drawn until the body crossed the line
// again (S2742's note). While off, each body's group is swept again every PEOPLE_LOD.gearSweep ms (by the clock, read once a tick): one
// traverse of its few dozen nodes, a second at most late, and only what is still on layer 0 is moved
PEOPLE_LOD.gearSweep=1000;
function peopleGearSweep(rig,top,now){rig.gearT=now;const m=1<<PEOPLE_LOD.gearLayer;let n=0;top.traverse(o=>{if(o!==rig.mesh&&(o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.layers.mask!==m){o.layers.mask=m;n++;}});return n;}
function peopleGearOff(rig,top,off){const m=off?1<<PEOPLE_LOD.gearLayer:1;top.traverse(o=>{if(o!==rig.mesh&&(o.isMesh||o.isLine||o.isPoints||o.isSprite))o.layers.mask=m;});}
// S265 — shading in the people's creases (Michael's A on Session 243, this strength): after the bake, each part stands in
// as one to six spheres along its longest axis (the radius the mean of its two shorter half-extents), and each vertex is
// darkened by the spheres of every other part it faces, the analytic sphere occlusion (the cosine to the centre times
// r²/d², capped at 1), summed, times .75, capped at a darkening of .5. A part never shades itself. Once per bake, in the
// bind pose, into the colours: no triangles, no shader, nothing per frame. PAO.on turns it off for a comparison.
const PAO={k:.75,max:.5,on:true};
const HAO={k:.75,max:.5,on:true,cut:4,minR:.35,keep:false,ms:0,n:0}; // S276 — the houses' creases; S284 on, the large parts only (Michael's B, #49): minR and cut as personAO describes
function personAO(pos,nor,col,PR,O){O=O||PAO;if(!O.on)return;const S=[];
  PR.forEach(([s,c],pi)=>{const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=s;i<s+c;i++)for(let k=0;k<3;k++){const v=pos[i*3+k];if(v<mn[k])mn[k]=v;if(v>mx[k])mx[k]=v;}
    const e=[0,1,2].map(k=>(mx[k]-mn[k])/2),ax=e.indexOf(Math.max(e[0],e[1],e[2])),o=[0,1,2].filter(k=>k!==ax),r=Math.max(.004,(e[o[0]]+e[o[1]])/2),n=Math.min(6,Math.max(1,Math.round(e[ax]/r)));
    if(O.minR&&r<O.minR)return;for(let j=0;j<n;j++){const c3=[0,1,2].map(k=>(mn[k]+mx[k])/2);c3[ax]=mn[ax]+e[ax]*2*(j+.5)/n;S.push(c3[0],c3[1],c3[2],Math.min(r,e[ax]),pi);}});
  // S1487 — the same sums, faster (a foe's two bakes spent 56% of buildFoe here): the spheres in typed columns with r² made once; a
  // part's own spheres, which lie together in S, skipped as one range instead of asked one by one; the facing tested on the dot
  // before the square root (cs≤0 exactly when the dot is). Every term is added in the same order, so every colour is the same to the bit.
  const nS=S.length/5,SX=new Float64Array(nS),SY=new Float64Array(nS),SZ=new Float64Array(nS),SR=new Float64Array(nS),SP=new Int32Array(nS);
  for(let j=0;j<nS;j++){SX[j]=S[j*5];SY[j]=S[j*5+1];SZ[j]=S[j*5+2];SR[j]=S[j*5+3]*S[j*5+3];SP[j]=S[j*5+4];}
  const occAt=(Q,j0,j1,x,y,z,nx,ny,nz,occ)=>{for(let j=j0;j<j1;j++){const q=Q?Q[j]:j,dx=SX[q]-x,dy=SY[q]-y,dz=SZ[q]-z,dt=dx*nx+dy*ny+dz*nz;if(dt<=0)continue;
    const L2=dx*dx+dy*dy+dz*dz,L=Math.sqrt(L2)||1e-6;occ+=dt/L*Math.min(1,SR[q]/L2);}return occ;};
  // O.cut (the houses, S276): a part only asks the spheres within cut radii of its own box; past that a sphere darkens by
  // under 1/cut², and a house has thousands of them. O.minR: only parts at least that thick (twice it) shade others.
  let own=0;
  PR.forEach(([s,c],pi)=>{let Q=null,nQ=nS,a0=own;while(a0<nS&&SP[a0]<pi)a0++;let a1=a0;while(a1<nS&&SP[a1]===pi)a1++;own=a1;
    if(O.cut){const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=s;i<s+c;i++)for(let k=0;k<3;k++){const v=pos[i*3+k];if(v<mn[k])mn[k]=v;if(v>mx[k])mx[k]=v;}
      Q=new Int32Array(nS);nQ=0;for(let q=0;q<S.length;q+=5){if(S[q+4]===pi)continue;let d2=0;for(let k=0;k<3;k++){const v=S[q+k],e=v<mn[k]?mn[k]-v:v>mx[k]?v-mx[k]:0;d2+=e*e;}const R=O.cut*S[q+3];if(d2<R*R)Q[nQ++]=q/5;}}
    for(let i=s;i<s+c;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],nx=nor[i*3],ny=nor[i*3+1],nz=nor[i*3+2];
      const occ=Q?occAt(Q,0,nQ,x,y,z,nx,ny,nz,0):occAt(null,a1,nS,x,y,z,nx,ny,nz,occAt(null,0,a0,x,y,z,nx,ny,nz,0));
    const a=1-Math.min(O.max,occ*O.k);col[i*3]*=a;col[i*3+1]*=a;col[i*3+2]*=a;}});}
// S384 — the worn armour kit (Michael's B on decision #76; the concept artist's prototype, docs/prototypes/armour on
// auto/concept). The armour each material makes, dressed on the people's bones and baked with the body, so it bends and
// walks with them: Wooden laced lamellar, Bronze a muscle cuirass with pteruges and a crested helm, Iron a mail hauberk
// with a nasal helm, Steel articulated plate with a closed helm; Mithril to Cosmic wear the plate in their own metal with
// a mark each: fluted, heavy, faceted, scaled, spiked, inlaid with light. AR_FROM_EQ reads the worn pieces that makeItem
// made (a material of MATERIALS and its tier); ARMOUR_DRESS runs in personBakeQ's kit block with that function's own
// `part`, bones and genome. The glow parts are baked vertex colours.
const AR_FAM=[null,'lamellar','muscle','mail','plate','plate','plate','plate','plate','plate','plate'];
const AR_SIG=[null,null,null,null,null,'fluted','heavy','faceted','scaled','spiked','inlaid'];
const GUARD_ROLE=/guard|captain|sergeant|watch|blade|warden|recruit|soldier|constable/;
function guardArmourTier(role,pr){return /captain/.test(role)?4:pr<40?1:3;}
function AR_FROM_EQ(EQ,mode){
  const piece=it=>{if(!it||!it.material||!it.tier)return null;const t=Math.max(1,Math.min(10,it.tier)),m=MATERIALS[t-1];if(m.name!==it.material)return null;
    const ln=it.line==='light'||it.line==='robe'?it.line:null; /* S569 — a light or robe piece is dressed by ARMOUR_LINE */
    return {tier:t,fam:ln||AR_FAM[t],line:ln,sig:mode==='A'||ln?null:AR_SIG[t],metal:m.blade,guard:m.guard,glow:m.glow};};
  const o={head:piece(EQ.head),chest:piece(EQ.chest),hands:piece(EQ.hands),legs:piece(EQ.legs),feet:piece(EQ.feet)};
  return (o.head||o.chest||o.hands||o.legs||o.feet)?o:null;}

// S569 — the light and robe lines (Michael's B on #156, and A on #161: both as Session 556's prototype showed them): a piece with
// `line` 'light' (the archer's: a jerkin, bracers, soft boots, a hood) or 'robe' (the mage's: an open coat, an under-robe, bell
// sleeves, a mantle, a cowl) is dressed here, and ARMOUR_DRESS gets the rest. The item's `line` is the systems builder's (S564). The tier colours the line: the light line's leather darkens and takes the material's
// colour from Mithril up, its rivets and buckles are the metal; the robe's cloth is a dye per tier, its trim gold or the metal.
const LINE_ROBE=[null,0x7a6e5a,0x8a5a2a,0x2e3e5e,0x4a4e5a,0x2a3a7a,0x1e5030,0x241c30,0x7a1812,0x40125a,0xd8e4ee];
const LINE_LEA=[null,0x7a5634,0x6a4628,0x5a3a22,0x4a3020];
// the light line's leather at a tier, as a hex: tpBuild gives it to the foot under the soft boots
function armourLineLeather(t){t=Math.max(1,Math.min(10,t||1));const c=new THREE.Color(LINE_LEA[Math.min(4,t)]);if(t>4)c.lerp(new THREE.Color(MATERIALS[t-1].guard),.45);return c.getHex();}
function ARMOUR_LINE(X,E){
  const {part,B,C,SK,THREE,bw,chestPts,g}=X;const PI=Math.PI,L1=PW.L1,L2=PW.L2,DL=PW.DL,hs=g.head||1,Z=.78,LR=[['L',1],['R',-1]];
  const cp=chestPts.map(q=>[q[0]*bw,q[1]]);
  const rAt=y=>{for(let i=1;i<cp.length;i++){const a=cp[i-1],b=cp[i];if(a[1]!==b[1]&&(y-a[1])*(y-b[1])<=0)return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);}return cp[1][0];};
  const ring=(r,t,y,col,b,sz,seg)=>{const o=part(SK.torus(r,t,4,seg||22),col,b,0,y,0);o.rotation.x=PI/2;o.scale.y=sz||Z;return o;};
  const onBody=(b,geo,col,a,r,y,z)=>{const o=part(geo,col,b,Math.sin(a)*r,y,Math.cos(a)*r*(z||Z));o.rotation.order='YXZ';o.rotation.y=a;return o;};
  const openLathe=(pts,seg,gap)=>new THREE.LatheGeometry(pts.map(q=>SK.v2(Math.max(1e-4,q[0]),q[1])),SK.seg(seg,8),gap/2,PI*2-gap);
  const O=Object.assign({},E);
  const LT=P=>{const t=P.tier,m=MATERIALS[t-1];const lea=t<=4?C(LINE_LEA[t]):C(LINE_LEA[4]).clone().lerp(C(m.guard),.45);
    return {t,lea,dk:lea.clone().multiplyScalar(.62),hi:lea.clone().lerp(C(0xd8c098),.3),met:C(m.blade).clone().multiplyScalar(.8),gl:m.glow!=null?C(m.glow):null};};
  const RT=P=>{const t=P.tier,m=MATERIALS[t-1],main=C(LINE_ROBE[t]);const inner=t===10?main.clone().lerp(C(0x4a90b0),.45):main.clone().lerp(C(0x000000),.35);
    const trim=t<=2?main.clone().lerp(C(0xffffff),.28):t<=4?C(0xb8963e):C(m.blade).clone().lerp(C(0xffffff),.2);
    return {t,main,inner,trim,dk:main.clone().multiplyScalar(.7),gl:m.glow!=null?C(m.glow):null};};
  // ── the chest ──
  const P=E.chest;
  if(P&&P.line==='light'){O.chest=null;const T=LT(P);
    part(SK.lathe(cp.filter(q=>q[1]>=-.01).map(q=>[q[0]*1.07+.008,q[1]]),22),T.lea,B.spine).scale.z=Z;
    part(SK.cyl(.062,.07,.05,14,1,true),T.lea,B.neck,0,.005,0);
    onBody(B.spine,SK.rbox(.014,.3,.006,.003,1),T.dk,0,rAt(.2)*1.07+.012,.2);
    for(let i=0;i<6;i++){const y=.08+i*.05;onBody(B.spine,SK.rbox(.03,.005,.004,.002,1),T.hi,0,rAt(y)*1.07+.016,y).rotation.z=i%2?.6:-.6;}
    if(T.t>=3)for(const y of [.1,.17,.24])for(let k=-4;k<=4;k++){if(!k)continue;const a=k*.24;onBody(B.spine,SK.ball(.0065,4,3),T.met,a,rAt(y)*1.07+.011,y);}
    [.42,-.42,PI-.48,PI+.48].forEach(a=>{const f=onBody(B.hips,SK.rbox(.14*bw,.17,.012,.005,1),T.lea,a,.205*bw,-.09,.8);f.rotation.x=-.12;});
    ring(.19*bw,.016,.02,T.dk,B.hips,.76);part(SK.rbox(.034,.03,.012,.004,1),T.met,B.hips,0,.02,.19*bw*.76+.012);
    // S575 — the quiver strap .36 long, lowered .02 (was .42 at .2): its ends stood through the hood's cape at the collar
    onBody(B.spine,SK.rbox(.034,.36,.008,.003,1),T.dk,0,rAt(.18)*1.07+.014,.18).rotation.z=.62;
    onBody(B.spine,SK.rbox(.034,.36,.008,.003,1),T.dk,PI,rAt(.18)*1.07+.014,.18).rotation.z=-.62;
    LR.forEach(([k,s])=>{const b=B['sh'+k],c=s>0?PI/2:PI*1.5;part(SK.ball(.074,12,6,0,PI*2,0,PI*.5),T.lea,b,0,-.004,0).scale.set(1,.62,1.1); /* S575 — a flatter lame, in at the shoulder (was 1.1,.72,1.15 at .012 out), so the hood's cape covers it */
      part(SK.cyl(.07,.078,.04,10,1,true,c-1,2),T.dk,b,s*.008,-.035,0).scale.z=1.05;
      if(T.t>=3)part(SK.ball(.009,5,4),T.met,b,s*.064,.019,0);});
    if(T.gl)ring(rAt(.36)*1.07+.012,.004,.355,T.gl,B.spine);}
  if(P&&P.line==='robe'){O.chest=null;const T=RT(P);
    part(SK.lathe(cp.filter(q=>q[1]>=-.01).map(q=>[q[0]*1.06+.006,q[1]]),22),T.main,B.spine).scale.z=Z;
    part(SK.lathe([[.235*bw,-.36],[.232*bw,-.2],[.226*bw,-.12],[.205*bw,-.05],[.18*bw,.02],[.17*bw,.045]],20),T.inner,B.hips).scale.z=.8;
    part(openLathe([[.275*bw,-.36],[.282*bw,-.345],[.25*bw,-.2],[.235*bw,-.12],[.21*bw,-.05],[.19*bw,.02],[.18*bw,.045]],22,.5),T.main,B.hips).scale.z=.8;
    [-1,1].forEach(sd=>{onBody(B.hips,SK.rbox(.024,.38,.008,.003,1),T.trim,sd*.26,.24*bw,-.16,.8).rotation.x=-.17;
      const l=onBody(B.spine,SK.rbox(.026,.3,.008,.003,1),T.trim,sd*.13,rAt(.2)*1.06+.01,.2);l.rotation.z=-sd*.22;});
    ring(.182*bw,.024,.02,T.trim,B.hips,.76);const tl=part(SK.rbox(.04,.2,.008,.003,1),T.trim,B.hips,-.08*bw,-.09,.14*bw);tl.rotation.z=.08;
    // S575 — the mantle rounds over the shoulder before it slopes to the neck: the straight slope from .28 to .2 let the top of the shirt's shoulder cap through from the side
    part(SK.lathe([[0,-.06],[.27*bw,-.06],[.28*bw,-.04],[.262*bw,.02],[.232*bw,.055],[.15*bw,.075],[0,.08]],18),T.dk,B.spine,0,.3,0).scale.z=.8;ring(.275*bw,.008,.245,T.trim,B.spine,.8);
    LR.forEach(([k,s])=>{part(SK.cyl(.06*bw,.064*bw,.155,12,1,true),T.main,B['sh'+k],0,-.08,0);
      part(SK.cyl(.052*bw,.1*bw,.15,14,1,true),T.main,B['el'+k],0,-.07,0);ring(.1*bw,.007,-.145,T.trim,B['el'+k],1,16);
      if(T.gl)ring(.1*bw,.004,-.13,T.gl,B['el'+k],1,16);});
    if(T.gl)ring(.28*bw,.004,.257,T.gl,B.spine,.8);}
  // ── the hands ──
  const H=E.hands;
  if(H&&H.line==='light'){O.hands=null;const T=LT(H);B.handL.userData.col=B.handR.userData.col=T.lea;
    LR.forEach(([k,s])=>{const el=B['el'+k],bow=k==='L';part(SK.cyl(.052*bw*(bow?1.06:1),.046*bw,bow?.13:.11,12,1,true),T.lea,el,0,-.08,0);
      [-.035,-.08,-.125].forEach(y=>ring(.05*bw,.003,y,T.hi,el,1,12));
      if(T.t>=3)for(let i=-1;i<=1;i++)part(SK.rbox(.01,.1,.006,.003,1),T.met,el,s*.044*Math.cos(i*.4),-.08,.044*Math.sin(i*.4)).rotation.y=s*PI/2-i*.4;
      if(bow)part(SK.rbox(.05,.08,.01,.004,1),T.dk,el,0,-.08,.05);});}
  if(H&&H.line==='robe'){O.hands=null;const T=RT(H);
    LR.forEach(([k,s])=>{const el=B['el'+k];part(SK.cyl(.046*bw,.04*bw,.07,12,1,true),T.inner,el,0,-.11,0);ring(.042,.006,-.142,T.trim,el,1,14);
      if(T.gl)ring(.044,.0035,-.128,T.gl,el,1,14);});}
  // ── the legs ──
  const Lg=E.legs;
  if(Lg&&Lg.line==='light'){O.legs=null;const T=LT(Lg);
    // S575 — each thigh strap sized to the thigh at its height (SK.limb's straight run, .05 at the knee to .951 of .066 at the hip), its
    // inner edge pressed 4 mm into the cloth: they stood 6–7 mm off the leg at .072 and .068
    const thR=f=>(.05+(.066*.951-.05)*(1-f)*L1/(L1+.066*.309))*bw;
    LR.forEach(([k,s])=>{const th=B['th'+k],kn=B['kn'+k];ring(thR(.35)+.004,.008,-L1*.35,T.dk,th,1,14);ring(thR(.75)+.004,.008,-L1*.75,T.dk,th,1,14);
      part(SK.ball(.05,10,7,0,PI*2,0,PI*.6),T.lea,kn,0,.0,.03).rotation.x=PI/2-.2;if(T.t>=3)part(SK.ball(.012,6,4),T.met,kn,0,.0,.075);});}
  if(Lg&&Lg.line==='robe'){O.legs=null;const T=RT(Lg);
    part(SK.lathe([[0,-.44-DL],[.25*bw,-.44-DL],[.256*bw,-.425-DL],[.215*bw,-.22-DL*.6],[.18*bw,-.05],[.165*bw,.02],[0,.045]],20),T.inner,B.hips).scale.z=.76;
    ring(.252*bw,.008,-.43-DL,T.trim,B.hips,.76);}
  // ── the feet: soft boots for the light line, slippers in the under-robe's colour for the robe ──
  const Ft=E.feet;
  if(Ft&&Ft.line==='light'){O.feet=null;const T=LT(Ft);
    LR.forEach(([k])=>{const kn=B['kn'+k];part(SK.cyl(.058*bw,.05*bw,L2*.72,12,1,true),T.lea,kn,0,-L2*.62,0);
      const cf=part(SK.torus(.06*bw,.012,5,14),T.dk,kn,0,-L2*.27,0);cf.rotation.x=PI/2;ring(.054*bw,.005,-L2*.6,T.dk,kn,1,12);});}
  if(Ft&&Ft.line==='robe'){O.feet=null;}
  // ── the head: a hood and a short cape at the shoulders (light), a deep cowl draped at the neck (robe) ──
  const Hd=E.head;
  if(Hd&&Hd.line==='light'){O.head=null;const T=LT(Hd),hc=T.lea.clone().lerp(C(0x2a3424),.5);
    const h=part(SK.ball(.168*hs,18,9,0,PI*2,0,PI*.62),hc,B.head,0,.125,-.045);h.rotation.x=-.8;h.scale.set(g.jaw||1,1.05,1.1);
    // S575 — the hood's cape rounds over the jerkin's shoulder lames before it slopes to the neck (they stood 4.7 cm through its straight slope from .285 to .2)
    part(SK.lathe([[.28*bw,.205],[.29*bw,.22],[.285*bw,.285],[.255*bw,.335],[.17*bw,.38],[.1,.405],[.07,.415]],18),hc,B.spine).scale.z=.82;
    const tp=part(SK.cone(.035,.12,6),hc,B.head,0,.2,-.16);tp.rotation.x=-2.2;}
  if(Hd&&Hd.line==='robe'){O.head=null;const T=RT(Hd);
    const h=part(SK.ball(.176*hs,18,10,0,PI*2,0,PI*.64),T.main,B.head,0,.12,-.05);h.rotation.x=-.88;h.scale.set((g.jaw||1)*1.02,1.06,1.12);
    const cw=part(SK.torus(.105,.04,6,18),T.main,B.neck,0,.0,-.01);cw.rotation.x=PI/2;cw.scale.y=.9;
    if(T.gl){const c=part(SK.ball(.012,8,6),T.gl,B.head,0,.24,.13*hs);c.scale.set(1,1.3,.6);}}
  return O;}

function ARMOUR_DRESS(X){
  const {part,B,C,SK,THREE,bw,chestPts,g}=X;const E=ARMOUR_LINE(X,X.E);const PI=Math.PI,L1=PW.L1,L2=PW.L2;
  const hs=g.head||1,jaw=g.jaw||1,Z=.78,LR=[['L',1],['R',-1]];
  const leather=C(0x4a3020),dark=C(0x120e0c),MT=h=>C(h).clone().multiplyScalar(.72),GD=h=>C(h).clone().multiplyScalar(.85);
  // S538 — the Demonic plate's carvings (Michael, the inspector: "red carved designs across the armour, similar to Daedric armor",
  // purple dominant): thin lines of red laid in the plate along its edges and in chevrons, the 'spiked' signature's alone
  const CARVE=C(0xc41c1c),cut=(geo,b,x,y,z)=>part(geo,CARVE,b,x,y,z);
  const cp=chestPts.map(q=>[q[0]*bw,q[1]]);
  const rAt=y=>{for(let i=1;i<cp.length;i++){const a=cp[i-1],b=cp[i];if(a[1]!==b[1]&&(y-a[1])*(y-b[1])<=0)return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);}return cp[1][0];};
  // shapes: a thick flared hoop (a lame), a profile made dense for the mail's rings, a front keel, facets
  const hoop=(y0,y1,r0,r1,t,seg)=>SK.lathe([[r0-t,y0+t*.4],[r0,y0],[r1,y1],[r1-t,y1]],seg||20);
  const dense=(pts,n)=>{const o=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];for(let k=0;k<n;k++){const t=k/n;o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}o.push(pts[pts.length-1]);return o;};
  const mailTex=geo=>SK.bumpy(geo,.0045,170,3);
  const keel=(geo,amt,pw)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(z>0){const c=z/(Math.hypot(x,z)||1);p.setZ(i,z+amt*Math.pow(c,pw||8));}}geo.computeVertexNormals();return geo;};
  const facet=geo=>{const n=geo.index?geo.toNonIndexed():geo;n.computeVertexNormals();return n;};
  const ring=(r,t,y,col,b,sz,seg)=>{const o=part(SK.torus(r,t,4,seg||22),col,b,0,y,0);o.rotation.x=PI/2;o.scale.y=sz||Z;return o;};
  const onBody=(b,geo,col,a,r,y,z)=>{const o=part(geo,col,b,Math.sin(a)*r,y,Math.cos(a)*r*(z||Z));o.rotation.y=a;return o;};

  // ── the chest piece: the body, the skirt below the belt, and the shoulders and upper arms ──
  const P=E.chest;
  if(P){const m=MT(P.metal),gd=GD(P.guard),gl=P.glow!=null?C(P.glow):null,S=P.sig,F=S==='faceted'?facet:(x=>x);
    if(P.fam==='lamellar'){
      // S395 — the distant copy laces every third slat and rounds its hoops in half the segments (a guard's lamellar was
      // .58 of the full figure there, the heaviest distant copy in a town)
      // five laced hoops of slats from the belt to the chest, each flared over the one below; two more over the hips
      // S540 — wooden boards, not a leather hoop (Michael, the inspector: the wooden kit "reads as leather, not wood"): each hoop is
      // a ring of separate boards in three tones of the wood, lighter than the old hide brown, a gap between each onto a dark
      // leather backing (the distant copy has none, and eight boards a ring), and the lacing through every other board. A board is
      // an open sector of the hoop: four triangles.
      const WB=[.98,.86,1.1].map((k,i)=>C(P.metal).clone().lerp(C(0xc89a62),.28+.1*i).multiplyScalar(k)),backing=C(0x2a1a10);
      // a ring's boards of one tone are one part (their sectors share the ring's centre, so they simply join): one part per tone
      // keeps the ring one occluder to personAO, as the hoop was, instead of sixteen small ones pressed on the tunic beneath
      const joinG=gs=>{const P=[],Nn=[];gs.forEach(q=>{const u=q.index?q.toNonIndexed():q;P.push(...u.attributes.position.array);Nn.push(...u.attributes.normal.array);u.dispose();q.dispose();});
        const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));return o;};
      const boards=(b,ya,yb,ra,rb,n,a0,len,sz,x,ti)=>{const w=len/n,by=[[],[],[]];for(let k=0;k<n;k++)by[(k*7+ti*5)%3].push(SK.cyl(rb,ra,yb-ya,2,1,true,a0+k*w+w*.06,w*.88));
        by.forEach((gs,t)=>{if(gs.length){const o=part(joinG(gs),WB[t],b,x||0,(ya+yb)/2,0);o.scale.z=sz;}});};
      const N=5,y0=0,y1=.34,nb=SK.q<1?8:16;for(let i=0;i<N;i++){const ya=y0+(y1-y0)*i/N-.004,yb=y0+(y1-y0)*(i+1)/N+.01,ra=rAt(Math.max(.01,ya))*1.1+.016,rb=rAt(yb)*1.08+.004;
        if(SK.q>=1)part(hoop(ya,yb,ra-.004,rb-.004,.008,SK.seg(14,8)),backing,B.spine).scale.z=Z;boards(B.spine,ya,yb,ra,rb,nb,0,PI*2,Z,0,i);ring(rb,.0045,yb,gd,B.spine);
        for(let k=0;k<nb;k+=SK.q<1?3:2){const a=(k+.5)/nb*PI*2;onBody(B.spine,SK.cyl(.003,.003,yb-ya-.006,3,1,true),gd,a,(ra+rb)/2+.003,(ya+yb)/2);}}
      [[.0,-.085,.235,.2],[-.075,-.16,.255,.225]].forEach(([yb,ya,ra,rb],j)=>{if(SK.q>=1)part(hoop(ya,yb,(ra-.004)*bw,(rb-.004)*bw,.008,SK.seg(14,8)),backing,B.hips).scale.z=.78;
        boards(B.hips,ya,yb,ra*bw,rb*bw,nb,0,PI*2,.78,0,j+N);ring(rb*bw,.0045,yb,gd,B.hips,.78);
        for(let k=0;k<nb;k+=SK.q<1?3:2){const a=(k+.5)/nb*PI*2;onBody(B.hips,SK.cyl(.003,.003,yb-ya-.006,3,1,true),gd,a,(ra+rb)/2*bw+.003,(ya+yb)/2);}});
      LR.forEach(([k,s])=>{const b=B['sh'+k],c=s>0?PI/2:PI*1.5;for(let i=0;i<3;i++){const r=.078-.004*i;if(SK.q>=1)part(SK.cyl(r-.003,r+.011,.045,10,1,true,c-1.2,2.4),backing,b,s*.01,-.02-i*.036,0).scale.z=1.1;
          boards(b,-.0425-i*.036,.0025-i*.036,r+.014,r,6,c-1.2,2.4,1.1,s*.01,i+7);}
        part(SK.ball(.074,12,6,0,PI*2,0,PI*.5),leather,b,s*.012,-.004,0).scale.set(1.1,.7,1.15);});
    } else if(P.fam==='muscle'){
      // a cuirass modelled on the body: pectorals and belly in the bronze, rolled rims, leather strips (pteruges) over the hips
      const pr=cp.filter(q=>q[1]>=0&&q[1]<=.37).map(q=>[q[0]*1.1+.01,q[1]]);part(SK.lathe(pr,22),m,B.spine).scale.z=Z;
      ring(rAt(0)*1.1+.012,.012,0,m,B.spine);ring(rAt(.36)*1.1+.012,.01,.36,m,B.spine);
      [-1,1].forEach(sd=>{onBody(B.spine,SK.ball(.072,12,8),m,sd*.4,rAt(.25)*1.1-.012,.25).scale.set(1.15,.72,.34);
        [.08,.13,.18].forEach(y=>onBody(B.spine,SK.ball(.032,8,6),m,sd*.17,rAt(y)*1.1-.004,y).scale.set(1.1,.78,.32));});
      for(let k=0;k<14;k++){const a=k/14*PI*2;onBody(B.hips,SK.rbox(.052,.13,.012,.004,1),leather,a,.212*bw,-.07,.78);onBody(B.hips,SK.rbox(.054,.02,.014,.004,1),m,a,.215*bw,-.13,.78);}
      LR.forEach(([k,s])=>{const b=B['sh'+k];part(SK.ball(.07,12,6,0,PI*2,0,PI*.5),m,b,s*.012,-.004,0).scale.set(1.1,.72,1.12);
        for(let i=0;i<5;i++){const c=(s>0?PI/2:PI*1.5)-.8+i*.4;part(SK.rbox(.03,.085,.01,.003,1),leather,b,Math.sin(c)*.066,-.075,Math.cos(c)*.07).rotation.y=c;}});
    } else if(P.fam==='mail'){
      // a hauberk: mail to mid-thigh and the elbows, a leather belt; the rings are the kit's bumpy surface at a fine grain
      const pr=dense(cp.filter(q=>q[1]>=-.01).map(q=>[q[0]*1.08+.006,q[1]]),3);part(mailTex(SK.lathe(pr,30)),m,B.spine).scale.z=Z;
      part(mailTex(SK.lathe(dense([[.25*bw,-.25],[.238*bw,-.14],[.21*bw,-.03],[.195*bw,.04]],4),30)),m,B.hips).scale.z=.78;
      ring(.2*bw,.018,.02,leather,B.hips,.74);part(SK.rbox(.05,.04,.014,.005,1),C(0x8a8070),B.hips,0,.02,.2*bw*.74+.01);
      LR.forEach(([k,s])=>{const b=B['sh'+k];part(mailTex(SK.ball(.074,16,10,0,PI*2,0,PI*.55)),m,b,s*.01,-.004,0).scale.set(1.05,.8,1.1);
        part(mailTex(SK.cyl(.058*bw,.054*bw,.13,16,4,true)),m,b,0,-.075,0);});
    } else {
      // plate: a keeled breastplate, three fauld lames and tassets, a gorget, pauldrons of three lames under a cap,
      // a rerebrace, a couter with its wing (the vambrace and gauntlet are the hands' piece)
      const heavy=S==='heavy'?1.12:1,seg=S==='faceted'?8:22;
      const pr=[[rAt(.1)*1.12+.014,.095]].concat(cp.filter(q=>q[1]>.1).map(q=>[q[0]*1.12*heavy+.008,q[1]]));
      part(F(keel(SK.lathe(pr,seg),.024,6)),m,B.spine).scale.z=Z;
      for(let i=0;i<3;i++){const yb=.1-i*.042,ya=yb-.05;part(F(hoop(ya,yb,rAt(Math.max(0,ya))*1.12+.016+i*.006,rAt(yb)*1.1+.006+i*.004,.008,seg)),m,B.spine).scale.z=Z;}
      part(F(hoop(-.02,.035,.085*heavy,.07,.008,seg)),m,B.neck);part(F(hoop(.02,.065,.07,.058,.008,seg)),m,B.neck);
      LR.forEach(([k,s])=>{const b=B['sh'+k],c=s>0?PI/2:PI*1.5,ps=heavy*(S==='spiked'?1.08:1);
        part(F(SK.ball(.09*ps,14,7,0,PI*2,0,PI*.5)),m,b,s*.014,-.006,0).scale.set(1.12,.72,1.2);
        for(let i=0;i<3;i++){const r=(.084-.005*i)*ps;part(F(SK.cyl(r,r+.012,.044,14,1,true,c-1.35,2.7)),m,b,s*.014,-.03-i*.034,0).scale.z=1.15;}
        part(F(SK.cyl(.05*bw,.047*bw,.1,12,1,true)),m,b,0,-.1,0);
        const el=B['el'+k];part(F(SK.ball(.046*heavy,10,7)),m,el,0,.004,-.008).scale.set(1,1,.95);part(F(SK.cyl(.036*heavy,.036*heavy,.008,12)),m,el,s*.047,0,0).rotation.z=PI/2;
        if(S==='heavy')part(SK.rbox(.02,.075,.15,.006,1),m,b,s*.03,.055,0);
        if(S==='fluted')for(let i=-1;i<=1;i++)part(SK.cyl(.004,.004,.1,4),m,b,s*.03+i*.028*s*.3,.03,i*.04).rotation.z=s*.9;
        if(S==='spiked')for(let i=0;i<3;i++){const sp=part(SK.cone(.024,.15-.03*i,6),gd,b,s*(.06+.02*i),.05-.02*i,-.04+.04*i);sp.rotation.z=-s*(.7+.3*i);}
        if(S==='spiked')for(let i=0;i<3;i++){const r=(.084-.005*i)*ps+.0125,o=cut(SK.cyl(r,r,.005,9,1,true,c-1.35,2.7),b,s*.014,-.052-i*.034,0);o.scale.z=1.15;}
        if(S==='scaled')for(let i=0;i<9;i++){const c2=c-1.1+i%3*1.1,y=-.005-Math.floor(i/3)*.035;const sc=part(SK.ball(.024,4,3),gd,b,Math.sin(c2)*.096+s*.014,y,Math.cos(c2)*.1);sc.rotation.set(.35,c2,0);sc.scale.set(1,1.25,.4);}
        if(gl&&(S==='faceted'||S==='inlaid'||S==='fluted'))ring(.086*ps,.004,-.06,gl,b,1.15);});
      // tassets hang from the faulds over the front of each thigh, on the thigh's own bone so a stride carries them
      LR.forEach(([k,s])=>{const th=B['th'+k];for(let i=0;i<2;i++){const t=part(F(SK.rbox(.13*bw*heavy,.075,.016,.006,1)),m,th,s*.012,-.035-i*.058,.083*bw+i*.004);t.rotation.x=.14;}});
      if(S==='fluted')for(let i=-3;i<=3;i++){const a=i*.2;onBody(B.spine,SK.cyl(.0045,.0035,.2,4),m,a,rAt(.22)*1.12+.012+(i===0?.02:0),.22).rotation.z=-i*.04;}
      if(S==='heavy')for(let i=0;i<10;i++){const a=(i-4.5)*.3;onBody(B.spine,SK.ball(.009,5,4),gd,a,rAt(.1)*1.12+.02,.098);}
      if(S==='scaled')for(let r=0;r<5;r++)for(let i=0;i<9;i++){const a=(i-4+(r%2)*.5)*.19,y=.3-r*.045;const sc=onBody(B.spine,SK.ball(.026,4,3),gd,a,rAt(y)*1.12+.016+.02*Math.pow(Math.cos(a),8),y);sc.rotation.x=.35;sc.scale.set(1,1.3,.42);}
      if(S==='spiked')[-1,1].forEach(sd=>{const sp=onBody(B.spine,SK.cone(.013,.07,6),gd,sd*.5,rAt(.26)*1.12+.02,.26);sp.rotation.x=PI/2;});
      if(S==='spiked'){const sr=(y,a)=>rAt(y)*1.12+.008+.024*Math.pow(Math.max(0,Math.cos(a)),6)+.003;
        // the edge of each lame of the faulds, a ridge down the breastplate's keel, and three chevrons either side of it
        for(let i=0;i<3;i++){const ya=.1-i*.042-.05;ring(rAt(Math.max(0,ya))*1.12+.017+i*.006,.0032,ya+.003,CARVE,B.spine,Z,14);}
        ring(rAt(.1)*1.12+.016,.0032,.098,CARVE,B.spine,Z,14);
        onBody(B.spine,SK.cyl(.0035,.0035,.2,4),CARVE,0,sr(.21,0),.21);
        [.29,.22,.15].forEach((y,j)=>[-1,1].forEach(sd=>{const a=sd*(.2+.03*j),o=onBody(B.spine,SK.rbox(.0055,.075-.008*j,.004,.002,1),CARVE,a,sr(y,a),y);o.rotation.z=sd*.95;}));
        [-1,1].forEach(sd=>{const a=sd*.62,o=onBody(B.spine,SK.rbox(.005,.11,.004,.002,1),CARVE,a,sr(.24,a)-.002,.24);o.rotation.z=-sd*.25;});}
      if(gl&&S==='inlaid')[.14,.24,.32].forEach(y=>ring(rAt(y)*1.12+.013+.004,.004,y,gl,B.spine));
      if(gl&&S==='faceted')[.096,.058,.016].forEach(y=>ring(rAt(y)*1.12+.02,.0035,y,gl,B.spine));
      if(gl&&S==='fluted'){ring(rAt(.1)*1.12+.02,.004,.095,gl,B.spine);ring(.08,.004,.064,gl,B.neck,1);}
    }
  }
  // ── the hands' piece: gauntlets, and for plate the vambrace ──
  const H=E.hands;
  if(H){const m=MT(H.metal),F=H.sig==='faceted'?facet:(x=>x);B.handL.userData.col=B.handR.userData.col=H.fam==='lamellar'||H.fam==='muscle'?leather:m;
    LR.forEach(([k,s])=>{const el=B['el'+k],wr=B['wr'+k];
      // S585 — in the distant copy the vambraces' and greaves' boards are plain boxes (a rounded board is 48 triangles at any
      // quality, 12 here) and the aventail's lathe takes half its segments: a guard's wooden kit kept 55% of its triangles far off
      if(H.fam==='lamellar'){for(let i=0;i<4;i++){const a=i/4*PI*2+.4;part(SK.q<1?new THREE.BoxGeometry(.02,.1,.008):SK.rbox(.02,.1,.008,.003,1),C(H.metal).clone().lerp(C(0xc89a62),.28+.1*(i%3)),el,Math.sin(a)*.047,-.085,Math.cos(a)*.047).rotation.y=a;}ring(.047,.004,-.05,GD(H.guard),el,1);ring(.045,.004,-.12,GD(H.guard),el,1);}
      else if(H.fam==='muscle')part(SK.cyl(.052*bw,.044*bw,.11,14,1,true),m,el,0,-.08,0);
      else if(H.fam==='mail'){part(mailTex(SK.cyl(.05*bw,.045*bw,.12,16,3,true)),m,el,0,-.075,0);part(SK.cyl(.054,.044,.045,12,1,true),GD(H.guard),wr,0,.0,0);}
      else{part(F(SK.cyl(.049*bw,.043*bw,.12,12,1,true)),m,el,0,-.075,0);part(F(SK.cyl(.058,.044,.055,12,1,true)),m,wr,0,-.004,0);
        part(F(SK.rbox(.052,.016,.04,.006,1)),m,wr,0,-.052,.014);
        if(H.sig==='spiked'){part(SK.cone(.012,.06,6),GD(H.guard),el,s*.03,.0,-.04).rotation.set(-1.2,0,s*.5);
          [-.03,-.125].forEach(y=>cut(SK.torus(.047*bw,.003,3,12),el,0,y,0).rotation.x=PI/2);
          [-1,1].forEach(sd=>{const o=cut(SK.rbox(.004,.05,.004,.002,1),el,sd*.012,-.078,.046*bw);o.rotation.z=sd*.5;});}}});}
  // ── the legs' piece ──
  const Lg=E.legs;
  if(Lg){const m=MT(Lg.metal),gd=GD(Lg.guard),F=Lg.sig==='faceted'?facet:(x=>x);
    LR.forEach(([k,s])=>{const th=B['th'+k],kn=B['kn'+k];
      if(Lg.fam==='lamellar'){for(let i=0;i<5;i++){const a=(i-2)*.42;part(SK.q<1?new THREE.BoxGeometry(.022,L2*.62,.01):SK.rbox(.022,L2*.62,.01,.004,1),C(Lg.metal).clone().lerp(C(0xc89a62),.28+.1*(i%3)),kn,Math.sin(a)*.058*bw,-L2*.48,Math.cos(a)*.058*bw).rotation.y=a;}
        ring(.06*bw,.005,-L2*.25,gd,kn,1);ring(.056*bw,.005,-L2*.7,gd,kn,1);}
      else if(Lg.fam==='muscle'){part(SK.cyl(.062*bw,.052*bw,L2*.72,14,2,true,-1.9,3.8),m,kn,0,-L2*.5,0);part(SK.ball(.036,10,7),m,kn,0,-.01,.05).scale.set(1,1.1,.6);}
      else if(Lg.fam==='mail'){part(mailTex(SK.cyl(.074*bw,.062*bw,L1*.8,16,4,true)),m,th,0,-L1*.52,0);part(mailTex(SK.cyl(.06*bw,.05*bw,L2*.7,16,4,true)),m,kn,0,-L2*.5,0);
        part(SK.ball(.046,10,7,0,PI*2,0,PI*.6),m,kn,0,.0,.03).rotation.x=PI/2-.2;}
      else{part(F(SK.cyl(.078*bw,.066*bw,L1*.62,12,1,true)),m,th,0,-L1*.55,0);part(F(SK.cyl(.062*bw,.05*bw,L2*.74,12,1,true)),m,kn,0,-L2*.52,0);
        part(F(SK.ball(.052,10,7)),m,kn,0,.0,.024).scale.set(1,.92,.85);part(F(SK.cyl(.034,.034,.008,12)),m,kn,s*.052,0,.01).rotation.z=PI/2;
        if(Lg.sig==='spiked'){const sp=part(SK.cone(.013,.07,6),gd,kn,0,.01,.07);sp.rotation.x=PI/2;
          [-L2*.17,-L2*.88].forEach(y=>cut(SK.torus((.062-.012*(-y/L2))*bw+.002,.0032,3,12),kn,0,y,0).rotation.x=PI/2);
          [-1,1].forEach(sd=>{const o=cut(SK.rbox(.005,.08,.004,.002,1),kn,sd*.016,-L2*.45,.058*bw);o.rotation.z=sd*.45;});
          [-1,1].forEach(sd=>{const o=cut(SK.rbox(.005,.06,.004,.002,1),th,sd*.018,-L1*.5,.074*bw);o.rotation.z=-sd*.4;});}
        if(Lg.glow!=null&&(Lg.sig==='inlaid'||Lg.sig==='faceted'))ring(.058*bw,.0035,-L2*.3,C(Lg.glow),kn,1);}});}
  // ── the feet: sabatons for plate (the boots take the metal's colour already) ──
  const Ft=E.feet;
  if(Ft&&Ft.fam==='plate'){const m=MT(Ft.metal);LR.forEach(([k])=>{const an=B['an'+k];for(let i=0;i<3;i++){const gg=SK.cyl(.046-.004*i,.046-.004*i,.032,10,1,true,PI-1.4,2.8);gg.rotateX(PI/2);part(gg,m,an,0,-.012,.006+i*.03);}});}
  // ── the helm (replaces the bowl helm) ──
  const Hd=E.head;
  if(Hd){const m=MT(Hd.metal),gd=GD(Hd.guard),gl=Hd.glow!=null?C(Hd.glow):null,S=Hd.sig,F=S==='faceted'?facet:(x=>x),hd=B.head,R=.158*hs;
    const bowl=(pts,tilt,col,seg)=>{const o=part(SK.lathe(pts.map(q=>[q[0]*hs,q[1]*hs]),seg||20),col||m,hd,0,.12,-.004);o.rotation.x=tilt;o.scale.x=jaw;return o;};
    const aventail=(col,tex)=>{const geo=new THREE.LatheGeometry(dense([[.19,-.16],[.168,-.08],[.157,-.01],[.152,.03]],3).map(q=>new THREE.Vector2(q[0]*hs,q[1])),SK.seg(26,10),.75,PI*2-1.5);
      part(tex?mailTex(geo):geo,col,hd,0,.12,-.004).scale.x=jaw;};
    if(Hd.fam==='lamellar'){bowl([[.158,.02],[.156,.06],[.138,.12],[.1,.165],[.05,.19],[.012,.2],[0,.2]],-.3,C(Hd.metal).clone().lerp(C(0xc89a62),.33)); /* S540 — the wood's own tone, as the boards */
      ring(.16*hs,.009,.14,gd,hd,1.02).rotation.x=PI/2-.3;ring(.15*hs,.006,.19,gd,hd,1.02).rotation.x=PI/2-.3;
      part(SK.cone(.018,.05,6),gd,hd,0,.33,-.06).rotation.x=-.3;aventail(leather,false);}
    // S536 — the bronze helm is a Corinthian (Michael, the inspector: "It splits right down the middle" at the forehead — the old
    // shell was a sphere with its face gap running up to the crown — "expected more like a classic hoplite helmet"; long hair cut
    // through it). Three bands of one lathed profile (BRONZE_HELM, r and y on the head bone): the crown closed over the brow, the eye
    // band open across the face, and the cheek and neck guards down to a flared rim with only the mouth's slit between them; a
    // nasal down from the brow, a raised brow ridge, and the red crest front to back. The guards stand clear of the hair beneath.
    else if(Hd.fam==='muscle'){const band=(y0,y1,w)=>{const pts=BRONZE_HELM.filter(q=>q[1]<=y0+1e-6&&q[1]>=y1-1e-6).reverse(); /* bottom to top, so the faces look out */
        const geo=new THREE.LatheGeometry(pts.map(q=>SK.v2(Math.max(1e-4,q[0]*hs),.12+(q[1]-.12)*hs)),SK.seg(24,12),w,PI*2-2*w);const o=part(geo,m,hd,0,0,.004);o.scale.x=jaw;return o;};
      band(1,BRONZE_HELM_EYE[0],0);band(BRONZE_HELM_EYE[0],BRONZE_HELM_EYE[1],.62);band(BRONZE_HELM_EYE[1],-1,.15);
      const yb=.12+(BRONZE_HELM_EYE[0]-.12)*hs,rb=.172*hs;
      const br=part(SK.torus(rb,.006,4,20,1.5),gd,hd,0,yb,.004);br.rotation.set(PI/2,0,PI/2-.75);br.scale.y=jaw;
      const na=part(SK.rbox(.022,.06*hs,.01,.004,1),m,hd,0,yb-.026*hs,.172*hs+.008);na.rotation.x=-.08;
      const cg=SK.torus(.2*hs,.03,6,18,PI*.7);cg.rotateZ(PI*.12);const cr=part(cg,C(0x8a2016),hd,0,.12,-.02);cr.rotation.y=PI/2;cr.scale.set(1,1,.45);}
    else if(Hd.fam==='mail'){bowl([[.16,.02],[.159,.05],[.14,.12],[.095,.18],[.04,.22],[.008,.235],[0,.236]],-.28);ring(.162*hs,.011,.13,gd,hd,1.02).rotation.x=PI/2-.28;
      part(SK.rbox(.02,.085,.012,.004,1),m,hd,0,.14,.162).rotation.x=-.12;aventail(m,true);}
    else{const g2=keel(SK.ball(R,S==='faceted'?9:22,S==='faceted'?7:14,0,PI*2,0,PI*.8),.045,5);const o=part(F(g2),m,hd,0,.12,.004);o.scale.set(jaw*1.02,1.06,1.08);
      const sl=SK.torus(R+.003,.0075,4,16,1.7);sl.rotateZ(PI/2-.85);sl.rotateX(PI/2);keel(sl,.045,5);const so=part(sl,dark,hd,0,.14,.004);so.scale.set(jaw*1.02,1,1.08);const bl=SK.torus(R+.004,.011,5,16,1.9);bl.rotateZ(PI/2-.95);bl.rotateX(PI/2);keel(bl,.045,5);part(F(bl),m,hd,0,.158,.004).scale.set(jaw*1.02,1,1.08);[-1,1].forEach(sd=>part(SK.ball(.016,8,6),gd,hd,sd*R*jaw*1.02,.14,.004));for(let i=0;i<6;i++)part(SK.ball(.0055,5,4),dark,hd,-(.03+(i%3)*.018),.085+Math.floor(i/3)*.02,.004+Math.sqrt(Math.max(0,R*R-.04*.04-.03*.03))*1.08+.02);
      if(S==='heavy'){const cb=part(SK.torus(R*1.1,.02,6,18,PI),m,hd,0,.12,0);cb.rotation.y=PI/2;cb.scale.z=.5;}
      if(S==='fluted')for(let i=-2;i<=2;i++){const o2=part(SK.torus(R*1.02,.004,4,16,PI*.9),m,hd,0,.12,.004);o2.rotation.set(0,PI/2+i*.35,PI*.05);o2.scale.set(jaw*1.02,1.06,1.08);}
      const horn=(sd,fwd)=>{const p=new THREE.Vector3(sd*.1*hs,.25,fwd?.02:-.01),d=new THREE.Vector3(sd*.8,.6,fwd?.1:-.2).normalize(),up=new THREE.Vector3(0,1,0);let r=.034;
        for(let i=0;i<6;i++){const len=.055;const h=part(SK.cyl(r*.72,r,len,7,1,true),gd,hd,p.x+d.x*len/2,p.y+d.y*len/2,p.z+d.z*len/2);h.quaternion.setFromUnitVectors(up,d);
          p.addScaledVector(d,len*.96);r*=.74;d.applyAxisAngle(new THREE.Vector3(0,0,1),-sd*.32);d.applyAxisAngle(new THREE.Vector3(1,0,0),fwd?.35:-.25);d.normalize();}
        const tip=part(SK.cone(r,.05,7),gd,hd,p.x+d.x*.025,p.y+d.y*.025,p.z+d.z*.025);tip.quaternion.setFromUnitVectors(up,d);};
      if(S==='scaled'){[-1,1].forEach(sd=>horn(sd,false));for(let i=0;i<5;i++){const sp=part(SK.cone(.014,.045,5),gd,hd,0,.28-i*.045,-.06-i*.03);sp.rotation.x=-.6-i*.25;}}
      if(S==='spiked'){[-1,1].forEach(sd=>horn(sd,true));
        const cr=part(SK.torus(R*1.05,.0035,3,12,PI*.95),CARVE,hd,0,.12,.004);cr.rotation.set(0,PI/2,PI*.03);cr.scale.set(1,1.06,1.08);
        ring(Math.sqrt(R*R-(.055/1.06)**2)+.004,.0032,.175,CARVE,hd,1.08,14).scale.x=jaw*1.02; /* the shell's own radius at that height */
        [-1,1].forEach(sd=>{const o=part(SK.rbox(.005,.05,.004,.002,1),CARVE,hd,sd*.07*jaw,.21,R*.82);o.rotation.set(-.6,sd*.4,sd*.7);});}
      if(gl&&S==='inlaid'){const ha=part(SK.torus(.13*hs,.007,4,28),gl,hd,0,.2,-.16);ha.rotation.x=-.2;ring(R*1.02,.004,.19,gl,hd,1.08).scale.x=jaw*1.02;}
      if(gl&&(S==='faceted'||S==='fluted'))ring(R*1.03,.004,.2,gl,hd,1.08).scale.x=jaw*1.02;}}
}
// S536 — the Corinthian helm's profile, [radius, height] on the head bone (the head's ball is .13 about .12): the crown, the eye
// band between BRONZE_HELM_EYE's two heights, then the cheek and neck guards flaring to the rim below the jaw
const BRONZE_HELM=[[0,.292],[.06,.287],[.11,.268],[.146,.236],[.166,.198],[.173,.165],[.174,.15],[.174,.115],[.174,.08],[.174,.04],[.177,.01],[.185,-.02],[.198,-.045]];
const BRONZE_HELM_EYE=[.15,.115];
// S525 — the drape of what hangs from the hips: top, how far below the hip joint it starts to follow the thighs; d, the depth
// over which it comes to follow them fully; k, how much (1 would be the thigh's own swing).
const SK_DRAPE={top:.015,d:.1,k:.5};
function personBake(g,q){SK.q=q;try{return personBakeQ(g,q);}finally{SK.q=1;}}
function personBakeQ(g,q){
  const bones=[],B={};
  const bone=(name,parent,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x||0,y||0,z||0);if(parent)parent.add(b);b.userData.i=bones.length;bones.push(b);B[name]=b;return b;};
  const parts=[];
  // a skeleton (g.skel, S172) is laid out on the same bones but none of the flesh, hair or clothes is hung on them:
  // until bodyOpen, a part is thrown away; the bones go on after the skeleton is built (skelParts below)
  let bodyOpen=!g.skel&&!g.golem;const eyes=[]; // where the eyes went (buildFoe hangs a glow there for the dead)
  const part=(geo,col,b,x,y,z)=>{const o=new THREE.Object3D();o.position.set(x||0,y||0,z||0);if(!bodyOpen){geo.dispose();return o;}o.userData.geo=geo;o.userData.col=col;b.add(o);parts.push(o);return o;};
  const C=x=>(x&&x.isColor)?x:new THREE.Color(x);const mixC=(a,b,t)=>C(a).clone().lerp(C(b),t);
  const bw=g.build,fem=g.female,hs=g.head;
  const cloth=C(g.cloth),sleeve=C(g.sleeve),skin=C(g.skin),legs=C(g.legs),hair=C(g.hair),boot=C(g.boot),trim=C(g.trim),dark=C(0x1b1410),steel=C(0x9a9c9e);
  const hips=bone('hips',null,0,PW.HIPS,0);const DL=PW.DL;
  // the tunic's skirt, or a dress to the shin
  // S394 — g.shirt (the player's empty chest slot, Michael's B on #83): an undyed linen shirt, plainer and shorter than a
  // tunic, with no trim at the hem
  const hem=g.dress?[[0,-.37-DL],[.25,-.37-DL],[.255,-.355-DL],[.215,-.2-DL*.6],[.18,-.05],[.16,.02],[0,.045]]:g.shirt?[[0,-.085],[.2,-.085],[.205,-.075],[.19,-.04],[.176,0],[.168,.04],[0,.045]]:[[0,-.13],[.215,-.13],[.222,-.115],[.2,-.06],[.178,0],[.168,.04],[0,.045]];
  // S527 — a wraith's robe (Michael, the inspector: "No legs or feet: they hover and float"): longer than a dress, flaring, its
  // hem torn into ragged tongues that hang to different lengths, with nothing under it
  if(g.wraith){const W=[[0,-.44-DL],[.27,-.44-DL],[.272,-.41-DL],[.225,-.22-DL*.6],[.185,-.05],[.16,.02],[0,.045]];const rg=SK.lathe(W.map(q=>[q[0]*bw,q[1]]),20),rp=rg.attributes.position;
    for(let i=0;i<rp.count;i++){const y=rp.getY(i);if(y>-.38-DL)continue;const a=Math.atan2(rp.getX(i),rp.getZ(i)),k=Math.min(1,(-.38-DL-y)/.06);
      rp.setY(i,y-k*(.03+.11*Math.pow(.5+.5*Math.sin(a*6+Math.sin(a*2.3)*1.7),2)));rp.setX(i,rp.getX(i)*(1-.1*k));rp.setZ(i,rp.getZ(i)*(1-.1*k));}
    rg.computeVertexNormals();part(rg,cloth,hips).scale.z=.8;}
  else part(SK.lathe(hem.map(q=>[q[0]*bw*(fem?1.04:1),q[1]])),g.dress&&g.skirtCol?C(g.skirtCol):cloth,hips).scale.z=.76;
  // the trim on the hem follows the skirt it edges: the same width (a woman's skirt is 4% wider) and the same flattening
  // front to back (the torus's y is the body's depth once it is laid flat); round, it stood off the cloth (playtest s162)
  if(!g.shirt&&!g.wraith){const r=part(SK.torus((g.dress?.247:.214)*bw*(fem?1.04:1),.012,5,22),trim,hips,0,g.dress?-.36-DL:-.125,0);r.rotation.x=Math.PI/2;r.scale.y=.76;}
  const WL=g.wealth==null?.5:g.wealth,gold=C(0xc8a040); /* S268 — wealth in the bake: a rope belt and patches, or a buckle, a chain and a pendant */const belt=part(SK.torus(.172*bw*(fem?.96:1),WL<.3?.016:.02,5,20),WL<.3?C(0x9a8458):dark,hips,0,.02,0);belt.rotation.x=Math.PI/2;belt.scale.y=.74;if(WL<.3){if(!g.dress)part(SK.ball(.034,7,5),mixC(cloth,0x3a3024,.45),hips,.085*bw,-.075,.136*bw).scale.set(1.1,.9,.28);part(SK.ball(.016,6,5),C(0x9a8458),hips,.06*bw,.0,.128*bw);}if(WL>.7)part(SK.rbox(.042,.034,.012,.005,2),gold,hips,0,.02,.13*bw);
  if(g.apron)part(SK.lathe([[0,-.3],[.12,-.3],[.13,-.02],[0,0]],8),C(g.apron),hips,0,0,.11).scale.set(1,1,.12);
  const spine=bone('spine',hips,0,.03,0);
  const chestPts=fem?[[0,-.01],[.155,-.01],[.15,.06],[.17,.15],[.172,.22],[.15,.3],[.095,.36],[.052,.39],[0,.4]]:[[0,-.01],[.165,-.01],[.172,.05],[.19,.17],[.188,.25],[.16,.32],[.1,.37],[.055,.395],[0,.4]];
  part(SK.lathe(chestPts.map(q=>[q[0]*bw,q[1]])),cloth,spine).scale.z=.72;if(WL<.3)part(SK.ball(.036,7,5),mixC(cloth,0x3a3024,.4),spine,-.07*bw,.13,.124*bw).scale.set(1,1.1,.26);if(WL>.7){const ch=part(SK.torus(.085*bw,.005,4,18),gold,spine,0,.35,.035);ch.rotation.x=Math.PI/2-.55;part(SK.ball(.018,8,6),gold,spine,0,.285,.13*bw).scale.z=.5;}
  // S560 — your cloak (Michael's B on #148, the look half; docs/design/capes-and-cloaks.md): g.cloakCol dyes it, g.cloakCut 'short'
  // drops the lower half (a cape to the waist, trimmed at the hem in g.cloakTrim), g.cloakHood lays a hood down on the shoulders,
  // g.cloakFur rings them with a fur collar. A townsperson's cloak is as it was.
  if(g.cloak){const cb=bone('cloak',spine,0,.33,-.1),cb2=bone('cloak2',cb,0,-.31,-.08),cc=g.cloakCol!=null?C(g.cloakCol):mixC(cloth,0x000000,.3); /* S267 — the cloak hangs from its own bone at the shoulders, in two halves hinged at the middle of the back (peopleSwing) */part(SK.cyl(.17*bw,.225*bw,.34,14,2,true,Math.PI/2+.25,Math.PI-.5),cc,cb,0,-.17,.095).scale.z=.8;if(g.cloakCut!=='short')part(SK.cyl(.215*bw,.27*bw,.34,14,2,true,Math.PI/2+.25,Math.PI-.5),cc,cb2,0,-.14,.175).scale.z=.8;part(SK.ball(.018,8,6),C(0xb89a4a),spine,0,.33,.12);
    if(g.cloakCut==='short'&&g.cloakTrim!=null)part(SK.cyl(.228*bw,.228*bw,.022,14,1,true,Math.PI/2+.25,Math.PI-.5),C(g.cloakTrim),cb,0,-.33,.095).scale.z=.8;
    if(g.cloakHood){const h=part(SK.ball(.12*bw,14,7,0,Math.PI*2,0,Math.PI*.55),mixC(cc,0x000000,.12),cb,0,.03,-.01);h.rotation.x=1.15;h.scale.set(1.05,.8,.75);}
    if(g.cloakFur!=null){const f=part(SK.bumpy(SK.torus(.135*bw,.04,7,20),.012,23,3),C(g.cloakFur),spine,0,.345,-.005);f.rotation.x=Math.PI/2;f.scale.y=.82;}}
  if(g.extras.includes('mantle'))part(SK.lathe([[0,-.06],[.27*bw,-.06],[.28*bw,-.04],[.2*bw,.06],[0,.08]],18),C(0x6a1010),spine,0,.3,0).scale.z=.8;
  if(g.ogre)part(SK.ball(.12*bw,12,9),skin,spine,0,.1,.085*bw).scale.set(1.1,.85,.9); // S221 — an ogre's belly, bare below the jerkin
  const neck=bone('neck',spine,0,.39,0);part(SK.cyl(.043,.05,.09,10),skin,neck,0,.03,0);
  const head=bone('head',neck,0,.07,0);
  // S555 — a hollow-hooded wraith (Michael's B on #158) has no head, face or hair: the darkness under its hood is its own unlit
  // mesh (buildFoe), and anything of a face behind it showed through the see-through body. The bones stay; nothing is hung on them.
  if(g.hollow)bodyOpen=false;
  part(SK.ball(.13*hs,14,10),skin,head,0,.12,0).scale.set(g.jaw,fem?1.05:1.08,1.02);
  if(g.troll)part(SK.ball(.12*hs,12,8),skin,head,0,.06,.03).scale.set(1.1,.6,1); // S208 — the troll's heavy jaw
  // every feature sits on the head's own surface: zs(x,y) is how far forward the skin is at that point
  const R=.13*hs,zs=(x,y)=>R*1.02*Math.sqrt(Math.max(0,1-(x/(R*g.jaw))**2-((y-.12)/(R*(fem?1.05:1.08)))**2));
  part(SK.ball(.017,8,6),skin,head,0,.102,zs(0,.102)+.002).scale.set(g.nose[0]*.9,g.nose[1]*1.25,1);
  part(SK.cyl(.005,.005,.036,5),mixC(skin,0x7a3a30,.45),head,0,.066,zs(0,.066)+.001).rotation.z=Math.PI/2;
  // S535 — a goblin's face: a long hooked nose, a wide dark mouth with two fangs up from the lower lip
  if(g.goblin){const n=part(SK.cone(.018,.095,6),skin,head,0,.097,zs(0,.1)+.03);n.rotation.set(Math.PI/2+.35,0,0);
    part(SK.cyl(.007,.007,.085,6),C(0x1e1410),head,0,.064,zs(0,.064)+.001).rotation.z=Math.PI/2;
    [-1,1].forEach(s=>part(SK.cone(.008,.03,5),C(0xe0d8a8),head,s*.026,.071,zs(s*.026,.071)+.005).rotation.set(-.2,0,s*.15));}
  [-1,1].forEach(s=>{const ex=s*.046*g.jaw,ez=zs(ex,.135);
    part(SK.ball(.0165,8,6),C(0xf0ece4),head,ex,.135,ez-.002).scale.set(1,.78,.45);
    part(SK.ball(.0095,8,6),C(g.eye),head,ex,.135,ez+.0035);eyes.push([ex,.135,ez+.006]);
    part(SK.ball(.0042,5,4),C(0x0a0806),head,ex,.135,ez+.0078);
    const bx=s*.047*g.jaw;part(SK.cyl(.006*g.brow[0],.006*g.brow[0],.05,5),hair,head,bx,.163,zs(bx,.163)+.002).rotation.z=Math.PI/2+s*(.1+g.brow[1]);
    if(g.goblin){const e=part(SK.cone(.045,.26,6),skin,head,s*(.1*hs+.1),.15,-.01);e.rotation.set(0,0,-s*1.3);e.scale.set(1,1,.45);} // S184 — a goblin's long pointed ears
    else if(g.gargoyle){const e=part(SK.cone(.035,.16,5),skin,head,s*(.1*hs+.05),.17,-.02);e.rotation.set(-.3,0,-s*1.1);e.scale.set(1,1,.45);} // S210 — a gargoyle's pointed ears
    if(g.troll)part(SK.cone(.022,.09,6),C(0xe8dcc0),head,s*.042*hs,.052,zs(s*.042*hs,.06)+.012).rotation.set(-.3,0,s*.3); // S208 — a troll's tusks, up from the underbite
    else part(SK.ball(.026,8,6),skin,head,s*.128*g.jaw,.115,-.005).scale.set(.45,g.ears,.8);
    const cx=s*.07*g.jaw;if(g.ruddy)part(SK.ball(.03,8,6),mixC(skin,0xc8604e,.3),head,cx,.093,zs(cx,.093)-.005).scale.set(1,.7,.3);
    if(g.extras.includes('spectacles'))part(SK.torus(.024,.004,4,12),C(0x888860),head,ex,.135,ez+.012);
  });
  if(g.freckles){const fr=pRng(g.seed+99);const fc=mixC(skin,0x7a4a2a,.45);for(let i=0;i<12;i++){const x=(fr()<.5?-1:1)*(.02+fr()*.07),y=.09+fr()*.04;part(SK.ball(.0045,5,4),fc,head,x,y,zs(x,y));}}
  // S529 — a ghoul's face blotched and blemished (Michael, the inspector: "more facial blemishes/discoloration"): patches of
  // rot-green, bruise-purple, black and jaundiced yellow laid flat on the face, a few raised sores among them, seeded per ghoul
  if(g.ghoul){const br=pRng(g.seed+131),bc=[mixC(skin,0x34442a,.55),mixC(skin,0x5a3448,.5),mixC(skin,0x1e1e18,.5),mixC(skin,0x9a9248,.4)];
    for(let i=0;i<14;i++){const x=(br()-.5)*.19,y=.035+br()*.14,r=.013+br()*.02,sore=i%6===0;const b=part(SK.ball(sore?r*.45:r,8,5),bc[i%4],head,x,y,zs(x,y)-(sore?0:r*.1));b.scale.set(1,.7+br()*.5,sore?.6:.1);}}
  // hair: a bumped sphere for texture, a chain of offset lobes with a tie for a plait
  const plait=(pts,r,col,pb)=>{const n=pts.length-1,per=4;let last=null;const PB=pb||head;if(pb)pts=pts.map(p=>[p[0]-pb.position.x,p[1]-pb.position.y,p[2]-pb.position.z]);
    for(let i=0;i<n*per;i++){const u=i/(n*per),seg=Math.floor(u*n),f=u*n-seg,a=pts[seg],b=pts[seg+1];
      const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;const rr=r*(1-.3*u),side=(i%2?1:-1)*rr*.38;
      const lobe=part(SK.ball(rr,6,5),col||hair,PB,x+side,y,z);lobe.scale.set(1,1.5,.9);lobe.rotation.z=side*6;last=[x,y,z,rr];}
    part(SK.torus(last[3]*.8,.006,4,8),trim,PB,last[0],last[1]-.012,last[2]).rotation.x=Math.PI/2;
    part(SK.cone(last[3]*.85,.05,6),col||hair,PB,last[0],last[1]-.045,last[2]).rotation.x=Math.PI;};
  const shorn=(t)=>{const c=part(SK.ball(R*1.012,14,8,0,Math.PI*2,0,Math.PI*.56),mixC(skin,hair,t||.4),head,0,.125,-.006);c.rotation.x=-.3;c.scale.set(g.jaw,1.06,1.03);return c;};
  const capHair=()=>{const cap=part(SK.ball(.139*hs,14,7,0,Math.PI*2,0,Math.PI*.52),hair,head,0,.13,-.008);cap.rotation.x=-.32;cap.scale.set(g.jaw,1.06,1.04);return cap;};
  // S398 — under a helm of the armour kit the full styles (curls, an afro, a shag, a crest, warrior braids, a bun) are cut to
  // the skull, or they stood out through the helm (Session 397's prototype); hair that hangs below the helm stays
  // S547 — and under a closed plate helm (Steel and up; Michael, the inspector: "hair and clothing break through many of the armour
  // sets") a braid, two braids or a tied tail are tucked away too: the shell closes to .8π from the crown, and they went out through
  // its back and sides (191, 311 and 9 hair vertices, up to 12 cm out), or, pulled under its rim, through the gorget below it.
  // The bronze, mail and wooden helms are open below and keep them.
  const HD=g.eq&&g.eq.armour&&g.eq.armour.head;
  let cap=null;const st=HD&&(/^(curly|afro|shaggy|mohawk|warrior|bun)$/.test(g.style)||(/^(braid|twin|tied)$/.test(g.style)&&!/^(muscle|mail|lamellar|light|robe)$/.test(HD.fam)))?'buzz':g.style;
  if(st==='thin'){const f=part(SK.torus(.118*hs,.03,5,14,Math.PI*1.2),hair,head,0,.135,-.01);f.rotation.set(-Math.PI/2,0,Math.PI*-.1);f.scale.set(g.jaw,1,1);}
  else if(st==='buzz')cap=shorn(.7);
  else if(st==='mohawk'){shorn();for(let i=0;i<11;i++){const a=-.95+i*.2,rr=.142*hs;const h=1+.9*Math.cos(a*1.1);const t=part(SK.cone(.042,.11*h,6),hair,head,0,.12+rr*Math.cos(a),rr*Math.sin(-a));t.rotation.x=-a;t.scale.set(.5,1,1.25);}}
  else if(st==='curly')part(SK.bumpy(SK.ball(.15*hs,20,14),.022,23,g.seed%13),hair,head,0,.17,-.045).scale.set(g.jaw,.98,1);
  else if(st==='afro')part(SK.bumpy(SK.ball(.2*hs,24,16),.014,27,g.seed%11),hair,head,0,.2,-.07).scale.set(g.jaw,.95,1);
  else if(st==='shaggy'){const c=part(SK.bumpy(SK.ball(.147*hs,18,11,0,Math.PI*2,0,Math.PI*.5),.016,15,g.seed%7),hair,head,0,.125,-.012);c.rotation.x=-.4;c.scale.set(g.jaw*1.03,1.12,1.06);
    part(SK.bumpy(SK.ball(.12*hs,16,10,Math.PI*.85,Math.PI*1.3,Math.PI*.35,Math.PI*.4),.014,15,3),hair,head,0,.06,-.04).scale.set(g.jaw*1.12,1.3,1.02);}
  else if(st==='warrior'){shorn();const top=part(SK.ball(.141*hs,18,8,0,Math.PI*2,0,Math.PI*.3),hair,head,0,.13,-.01);top.rotation.x=-.2;top.scale.set(g.jaw*.8,1.08,1.08);
    part(SK.ball(.034,10,8),hair,head,0,.265,-.07).scale.set(1,.85,1);
    plait([[0,.26,-.1],[0,.2,-.16],[0,.12,-.17],[0,.04,-.16]],.022,null,bone('hairB',head,0,.26,-.1));
    [-1,1].forEach(sd=>plait([[sd*.118*g.jaw,.14,.03],[sd*.125*g.jaw,.04,.05],[sd*.12*g.jaw,-.08,.07],[sd*.115*g.jaw,-.2,.075]],.017));}
  else cap=capHair();
  if(st==='straight')part(SK.cyl(.136*hs*g.jaw,.155*g.jaw,.36,16,1,true,Math.PI*.3,Math.PI*1.4),hair,head,0,-.01,-.006).scale.z=.95;
  if(st==='braid')plait([[0,.1,-.135],[0,-.02,-.16],[0,-.15,-.15],[0,-.27,-.13],[0,-.35,-.12]],.024,null,bone('hairB',head,0,.1,-.135));
  if(st==='twin')[-1,1].forEach(sd=>plait([[sd*.1*g.jaw,.08,-.07],[sd*.135*g.jaw,-.02,-.03],[sd*.14*g.jaw,-.13,0],[sd*.135*g.jaw,-.22,.02]],.019));
  if(st==='bun')part(SK.ball(.052,10,8),hair,head,0,.2,-.1);
  if(st==='tied')part(SK.cone(.035,.17,8),hair,bone('hairB',head,0,.1,-.12),0,-.07,-.025).rotation.x=Math.PI+.35;
  // beards: a shell over the jaw, a chin mass, moustaches from two drooping halves
  if(g.beard&&g.beard!=='none'){
    const bc=g.beard==='stubble'?mixC(skin,hair,.22):mixC(hair,0x8a4a2a,.12);
    const shell=(w,t0,t1,rad,amp,freq,ys)=>{const geo=SK.ball(rad,18,10,Math.PI/2-w,2*w,t0,t1);if(amp)SK.bumpy(geo,amp,freq,g.seed%9);const m=part(geo,bc,head,0,.12,0);m.scale.set(g.jaw,ys,1.02);return m;};
    const lump=(r,x,y,z,sx,sy,sz,amp)=>{const m=part(amp?SK.bumpy(SK.ball(r,12,10),amp,26,g.seed%5):SK.ball(r,12,10),bc,head,x,y,z);m.scale.set(sx,sy,sz);return m;};
    const my=.082,mz=zs(0,.082)+.003;
    const tache=(kind)=>{
      if(kind==='pencil'){part(SK.cyl(.0035,.0035,.05,5),bc,head,0,.079,zs(0,.079)+.002).rotation.z=Math.PI/2;return;}
      const big=kind==='walrus',r=big?.028:.021;
      [-1,1].forEach(sd=>{const h=lump(r,sd*(big?.02:.018),my-(big?.005:0),mz,big?1.45:1.5,big?.75:.42,big?.7:.55,big?.004:0);h.rotation.z=-sd*(big?.45:.25);});
      if(kind==='handlebar')[-1,1].forEach(sd=>{const c=part(SK.torus(.011,.0045,4,10,Math.PI*1.4),bc,head,sd*.047,my+.009,mz-.006);c.rotation.set(0,sd*.35,sd>0?-.4:Math.PI+.4);});};
    const Bd=g.beard;
    if(Bd==='stubble')shell(Math.PI*.5,Math.PI*.63,Math.PI*.33,R*1.008,0,0,1.08);
    if(Bd==='chinstrap')shell(Math.PI*.52,Math.PI*.8,Math.PI*.17,R*1.02,.004,30,1.1);
    if(Bd==='short'||Bd==='braided'){shell(Math.PI*.55,Math.PI*.62,Math.PI*.37,R*1.035,.008,30,1.12);tache('bar');}
    if(Bd==='full'||Bd==='long'||Bd==='forked'){shell(Math.PI*.6,Math.PI*.6,Math.PI*.4,R*1.06,.014,22,1.25);lump(.065,0,-.03,.075,1.15,1.15,.85,.012);tache('bar');}
    if(['short','braided','full','long','forked'].includes(Bd))[-1,1].forEach(sd=>{const x=sd*.112*g.jaw;lump(.028,x,.1,zs(x,.1)-.014,.5,1.6,.9,.006).rotation.z=sd*.15;});
    if(Bd==='long')part(SK.bumpy(SK.cone(.075,.24,14,4),.006,30,2),bc,head,0,-.13,.085).rotation.x=Math.PI+.15;
    if(Bd==='forked')[-1,1].forEach(sd=>part(SK.bumpy(SK.cone(.036,.14,10,3),.004,30,3),bc,head,sd*.03,-.1,.09).rotation.set(Math.PI+.1,0,sd*.22));
    if(Bd==='braided')plait([[0,-.02,.11],[0,-.1,.12],[0,-.18,.11],[0,-.25,.1]],.02,bc);
    if(Bd==='goatee'||Bd==='vandyke')lump(.03,0,.006,zs(0,.006)-.004,1,1.5,.8,.005);
    if(Bd==='vandyke')tache('bar');
    if(Bd==='walrus'||Bd==='handlebar'||Bd==='pencil')tache(Bd==='walrus'?'walrus':Bd);
    if(Bd==='horseshoe'){tache('bar');[-1,1].forEach(sd=>lump(.012,sd*.04,.045,zs(sd*.04,.045)+.002,1,3.2,.8,0));}
    if(Bd==='mutton'){tache('walrus');[-1,1].forEach(sd=>{const x=sd*.1*g.jaw;lump(.04,x,.075,zs(x,.075)-.012,.55,1.6,.9,.008).rotation.z=sd*.25;});}
  }
  if(g.hollow)bodyOpen=true;
  // hats
  if(g.hat==='coif'&&cap){cap.userData.col=C(0xd8d0c0);cap.scale.set(g.jaw*1.05,1.1,1.08);}
  if(g.hat==='kerchief'&&cap){const kc=g.hatCol!=null?C(g.hatCol):mixC(cloth,0xffffff,.2);cap.userData.col=kc;cap.scale.set(g.jaw*1.06,1.1,1.1);part(SK.ball(.03,8,6),kc,head,0,.06,-.13);}
  if(g.hat==='flatcap')part(SK.lathe([[0,0],[.15,0],[.155,.02],[.14,.05],[0,.06]],16),mixC(sleeve,0x000000,.2),head,0,.21,.01).rotation.x=-.2;
  if(g.hat==='fur'){part(SK.cyl(.15*hs,.145*hs,.12,14),C(0x6a5a48),head,0,.225,-.01);part(SK.torus(.145*hs,.03,6,16),C(0x7a6a56),head,0,.17,-.01).rotation.x=Math.PI/2;}
  // S555 — the wraith's hood is deeper, its opening turned to the front and a little down, with a peak at the back of the crown
  if(g.hat==='hood'&&g.hollow){const hc=mixC(cloth,0x000000,.2),h=part(SK.ball(.18*hs,18,10,0,Math.PI*2,0,Math.PI*.72),hc,head,0,.125,0);h.rotation.x=-1.27;h.scale.set(g.jaw*1.03,1.08,1.08);
    const pk=part(SK.cone(.04,.1,6),hc,head,0,.29,-.1);pk.rotation.x=-.6;}
  else   if(g.hat==='hood'){const h=part(SK.ball(.16*hs,18,9,0,Math.PI*2,0,Math.PI*.62),g.hoodCol!=null?C(g.hoodCol):mixC(cloth,0x000000,.2),head,0,.12,-.02);h.rotation.x=-.5;h.scale.set(g.jaw,1.05,1.1);}
  if(g.hat==='chaperon'){part(SK.torus(.125*hs,.042,8,20),sleeve,head,0,.2,-.01).rotation.x=Math.PI/2;part(SK.ball(.1*hs,14,7,0,Math.PI*2,0,Math.PI*.5),sleeve,head,0,.21,-.01);}
  if(g.hat==='straw'){part(SK.lathe([[0,0],[.27,0],[.28,.012],[.26,.02],[.135,.035],[.125,.1],[.09,.14],[0,.15]],20),C(0xd4a830),head,0,.2,-.01).rotation.x=-.12;part(SK.torus(.128,.012,6,20),C(0x6a3a1a),head,0,.24,-.01).rotation.x=Math.PI/2-.12;}
  // S520 — the brim hat at a hat's size (Michael, the inspector, of the highwayman: "comically large"): a brim of .2 (was .245, twice
  // the head) curling at its lip, a crown of .12 (was a .19 stovepipe) sized to the hair as the other hats are, a darker band
  if(g.hat==='brim'){const hc=C(0x3a2808);part(SK.lathe([[0,0],[.19,-.004],[.2,.008],[.192,.014],[.14*hs,.018],[.132*hs,.1],[.118*hs,.118],[0,.122]],20),hc,head,0,.2,-.01).rotation.x=-.1;
    part(SK.torus(.136*hs,.009,5,20),mixC(hc,0x000000,.45),head,0,.228,-.007).rotation.x=Math.PI/2-.1;}
  if(g.hat==='helm')part(SK.lathe([[0,0],[.19,0],[.195,.01],[.15,.022],[.143,.07],[.125,.12],[.07,.155],[0,.163]],20),g.helmCol!=null?C(g.helmCol):steel,head,0,.155,0);
  if(g.hat==='crown'){part(SK.cyl(.125*hs,.13*hs,.07,12,1,true),C(0xd4a020),head,0,.25,0);for(let ci=0;ci<5;ci++){const a=ci*Math.PI*2/5;part(SK.cone(.02,.07,4),C(0xd4a020),head,Math.sin(a)*.12*hs,.31,Math.cos(a)*.12*hs);}}
  // arms and legs: side 1 is the figure's left (+x), -1 its right
  ['L','R'].forEach((k,i)=>{const s=i===0?1:-1;
    // S394 — g.bareArms: the shirt is cut at the shoulder, so the shoulder's cap is the shirt and the arm below it skin, no cuff
    // S535 — g.armK lengthens the upper arm and forearm (a goblin's reach to its knees)
    const ak=g.armK||1,sh=bone('sh'+k,spine,s*(fem?.17:.185)*bw,.305,0);part(SK.ball(.062*bw,10,7),g.bareArms?cloth:sleeve,sh).scale.set(1,.9,.9);
    part(SK.limb(.155*ak,.05*bw,.044*bw),g.bareArms?skin:sleeve,sh);
    const el=bone('el'+k,sh,0,-.155*ak,0);part(SK.limb(.13*ak,.043*bw,.036*bw),g.bareArms?skin:sleeve,el);
    if(!g.bareArms)part(SK.torus(.036*bw,.008,5,12),trim,el,0,-.12,0).rotation.x=Math.PI/2;
    if(g.tattoo)[-.105,-.09].forEach(y=>part(SK.torus(.031,.0045,4,14),C(0x26283a),el,0,y-.035,0).rotation.x=Math.PI/2);
    const wr=bone('wr'+k,el,0,-.14*ak,0);
    // S411 — g.fists[k] (Michael's D on #99, the player's empty hand): a folded fist in place of the mitten, a squarer palm,
    // four knuckles across the front, the curled fingers under them and the thumb laid across; B['fist'+k] lists its
    // pieces so a glove or gauntlet colours all of them
    if(g.fists&&g.fists[k]){const hand=part(SK.rbox(.056,.066,.05,.018,2),skin,wr,0,-.04,.004);B['hand'+k]=hand;const F=[];
      for(let q=0;q<4;q++){const kn=part(SK.ball(.0105,6,5),skin,wr,0,-.071,-.015+q*.0105);kn.scale.set(1.15,.9,1);F.push(kn);}
      F.push(part(SK.rbox(.03,.03,.048,.012,2),skin,wr,s*-.016,-.06,.005));
      const tb=part(SK.ball(.012,6,5),skin,wr,s*-.024,-.052,.026);tb.scale.set(1,1,1.7);F.push(tb);B['fist'+k]=F;}
    // S555 — a wraith's hand (Michael's B on #158): a narrow palm and four long bone-white claws, splayed and hooked
    else if(g.wraith){const hand=part(SK.ball(.034,8,6),skin,wr,0,-.03,.004);hand.scale.set(.8,1.2,.55);B['hand'+k]=hand;
      for(let q=0;q<4;q++){const cl=part(SK.cone(.0075,.12,5),C(0xd8d2bc),wr,s*(q-1.5)*.012,-.1,.012-Math.abs(q-1.5)*.004);cl.rotation.set(Math.PI-.3,0,s*(q-1.5)*.12);}
      const th=part(SK.cone(.007,.07,5),C(0xd8d2bc),wr,s*-.03,-.06,.022);th.rotation.set(Math.PI-.6,0,s*-.5);}
    else{const hand=part(SK.ball(.04,8,6),skin,wr,0,-.035,.004);hand.scale.set(.78,1.15,.6);B['hand'+k]=hand;
      part(SK.ball(.016,5,4),skin,wr,s*-.028,-.022,.02).scale.set(1,1.4,1);
      // S535 — a goblin's hand ends in three hooked claws, yellowed
      if(g.goblin)for(let q=0;q<3;q++){const cl=part(SK.cone(.008,.045,5),C(0xc8b880),wr,s*(q-1)*.012,-.085,.012);cl.rotation.set(Math.PI-.35,0,0);}}
    // S527 — a wraith has the leg bones (its ragdoll and poses read them) but no legs or feet hung on them
    const th=bone('th'+k,hips,s*.085*bw,-.02,0);if(!g.wraith)part(SK.limb(PW.L1,.066*bw,.05*bw),legs,th);
    const kn=bone('kn'+k,th,0,-PW.L1,0);if(!g.wraith)part(SK.limb(PW.L2,.05*bw,.04*bw),legs,kn);
    if(g.wraith){}else if(!g.bareFeet)part(SK.cyl(.05*bw,.046*bw,.1,10),boot,kn,0,.04-PW.L2,0);else part(SK.cyl(.043*bw,.04*bw,.07,10),skin,kn,0,.025-PW.L2,0);
    const an=bone('an'+k,kn,0,-PW.L2,0);
    // S394 — g.bareFeet: a foot of its own in place of the boot: a narrower, flatter sole-to-instep, the heel and the ball
    // of the toes, all on the same ground line as the boot (its underside at -.06)
    if(g.wraith){}else if(g.bareFeet){part(SK.ball(.046,10,7),skin,an,0,-.024,.035).scale.set(.92,.78,1.8);part(SK.ball(.036,8,6),skin,an,0,-.034,-.01).scale.set(1,.72,1);
      const toe=part(SK.ball(.032,8,6),skin,an,s*-.004,-.042,.1);toe.scale.set(1.3,.56,.85);}
    else part(SK.ball(.05,10,7),boot,an,0,-.02,.035).scale.set(1.02,.8,1.85);
  });
  // S210 — the gargoyle (Michael's answer on Session 201: gargoyle A, with better wings): horns, a tail on its own bone,
  // and bat wings on a bone each at the shoulder blades: a leading edge of arm and forearm, three fingers from the wrist,
  // the membrane between them scalloped at the trailing edge. tickPeople folds them while it sleeps as a statue.
  if(g.gargoyle){const dk=mixC(skin,0x000000,.28),mem=mixC(skin,0x2a2420,.35),up=new THREE.Vector3(0,1,0);
    const seg=(b,a,c,r0,r1,col)=>{const d=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]),L=d.length();const o=part(SK.cyl(r1,r0,L,6),col,b,(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2);o.quaternion.setFromUnitVectors(up,d.normalize());return o;};
    [-1,1].forEach(s=>{seg(B.head,[s*.06*hs,.2,-.01],[s*.1*hs,.29,-.07],.026,.016,dk);seg(B.head,[s*.1*hs,.29,-.07],[s*.1*hs,.33,-.16],.016,.004,dk);});
    const tl=bone('tail',B.hips,0,-.03,-.13);const TP=[[0,0,0],[0,-.08,-.14],[0,-.13,-.3],[0,-.1,-.46],[0,-.02,-.58]];
    for(let i=0;i<4;i++)seg(tl,TP[i],TP[i+1],.04-.008*i,.032-.008*i,skin);
    {const sp=part(SK.cone(.05,.1,4),dk,tl,0,.02,-.63);sp.rotation.x=-1.2;sp.scale.set(1,1,.3);}
    ['L','R'].forEach((k,i)=>{const sd=i===0?1:-1;const wb=bone('wing'+k,B.spine,sd*.07*bw,.3,-.1);const P=(x,y)=>[sd*x,y,0];
      const J=[[0,0],[.2,.17],[.4,.29]],T=[[.66,.24],[.62,-.02],[.46,-.2]];
      seg(wb,P(...J[0]),P(...J[1]),.024,.02,dk);seg(wb,P(...J[1]),P(...J[2]),.02,.014,dk);part(SK.ball(.022,6,5),dk,wb,...P(...J[2]));
      T.forEach(t=>seg(wb,P(...J[2]),P(...t),.012,.004,dk));part(SK.cone(.012,.05,4),dk,wb,...P(.2,.22)).rotation.z=-sd*.5;
      const sh=new THREE.Shape(),M=(x,y)=>sh.lineTo(sd*x,y);sh.moveTo(0,.01);M(...J[1]);M(...J[2]);M(...T[0]);
      M(.54,.12);M(...T[1]);M(.44,.02);M(...T[2]);M(.3,-.12);M(.1,-.24);M(0,-.06);
      part(new THREE.ShapeGeometry(sh),mem,wb,0,0,-.004);});
  }
  if(g.skel){bodyOpen=true; // the bones: a skull with dark sockets, a spine, a ribcage open at the front, a pelvis, the limb bones and joints
    const bc=C(0xd8d0b8),bd=C(0xa89c80),sock=C(0x140e0a);const head=B.head,spine=B.spine,neck=B.neck;
    part(SK.ball(.075,12,9),bc,head,0,.085,.005).scale.set(.88,1,1.05);
    part(SK.lathe([[.001,0],[.05,0],[.056,.03],[.042,.05],[.001,.05]],10),bc,head,0,0,.02).scale.set(1,1,.9);
    for(const s2 of [1,-1])part(SK.ball(.021,8,6),sock,head,s2*.028,.09,.058);
    part(SK.cone(.012,.022,4),sock,head,0,.064,.071).rotation.x=Math.PI;
    part(new THREE.BoxGeometry(.05,.012,.012),C(0xe8e0c8),head,0,.034,.062);
    for(let i=0;i<3;i++)part(SK.cyl(.017,.017,.02,6),bd,neck,0,i*.026,0);
    for(let i=0;i<8;i++)part(SK.cyl(.02,.022,.03,6),bd,spine,0,.02+i*.045,-.045);
    for(let i=0;i<5;i++){const r=(.125-.012*Math.abs(i-2.4))*bw;const rb=part(SK.torus(r,.011,4,14,Math.PI*1.5),bc,spine,0,.16+i*.042,-.015);rb.rotation.set(-Math.PI/2,0,-Math.PI/4);rb.scale.set(1,.72,1);}
    part(SK.cyl(.012,.012,.16,5),bc,spine,0,.25,.085*bw);
    for(const s2 of [1,-1]){const cl=part(SK.cyl(.01,.01,.17*bw,4),bc,spine,s2*.09*bw,.325,.025);cl.rotation.z=Math.PI/2;}
    part(SK.lathe([[.045,-.035],[.085,-.012],[.095,.02],[.075,.034]],12),bd,B.hips,0,0,0).scale.z=.62;part(SK.cyl(.018,.012,.07,5),bd,B.hips,0,-.01,-.05);
    ['L','R'].forEach(k=>{const sh=B['sh'+k],el=B['el'+k],wr=B['wr'+k],th=B['th'+k],kn=B['kn'+k],an=B['an'+k];
      part(SK.ball(.03,7,5),bc,sh);part(SK.limb(.14,.02,.017),bc,sh);part(SK.ball(.02,6,5),bd,el);
      for(const o2 of [.012,-.012])part(SK.limb(.13,.011,.009),bc,el,o2,0,0);
      part(SK.ball(.022,6,5),bc,wr,0,-.02,0).scale.set(1,.8,.7);for(let f=0;f<3;f++)part(SK.cyl(.005,.004,.05,4),bc,wr,-.012+f*.012,-.05,.004);
      part(SK.ball(.03,7,5),bc,th);part(SK.limb(PW.L1,.024,.019),bc,th);part(SK.ball(.022,6,5),bc,kn,0,0,.016);
      part(SK.limb(PW.L2-.01,.018,.014),bc,kn);part(SK.limb(PW.L2-.02,.008,.007),bc,kn,.02,0,-.01);
      part(SK.ball(.03,8,5),bc,an,0,-.02,.035).scale.set(.85,.45,1.9);});
  }
  // held gear sits in the right fist: the shaft runs through the hand, fingers wrap it, the wrist keeps it upright
  const gear=bone('gear',B.wrR,0,-.035,.006);
  if(g.gear){part(SK.torus(.028,.014,6,12),skin,gear).rotation.x=Math.PI/2;B.handR.scale.set(.72,.85,.7);}
  if(g.gear==='spear'){part(SK.cyl(.015,.017,1.55,8),C(0x5a3a22),gear,0,.225,0);part(SK.cone(.034,.16,10),steel,gear,0,1.08,0);}
  // S2522 — on the new look the builder's hoe (S2517) is walked as a staff, its blade down on the ground 4-9 cm ahead of the haft's foot,
  // so the far level's hoe is laid the same way: the haft from 3 cm off the ground at the walk's fist to 39 cm over the fist, a short
  // neck and the blade leaning back to it; the old look keeps S153's hoe, blade up over the shoulder
  if(g.gear==='hoe'&&hbOn()){part(SK.cyl(.014,.016,.9,8),C(0x6a4a2a),gear,0,-.13,0);part(new THREE.BoxGeometry(.018,.012,.04),C(0x55524e),gear,0,-.515,.022);
    part(new THREE.BoxGeometry(.125,.075,.008),C(0x8a8a8a),gear,0,-.545,.05).rotation.x=-.49;}
  else if(g.gear==='hoe'){part(SK.cyl(.014,.016,.9,8),C(0x6a4a2a),gear,0,-.1,0);part(new THREE.BoxGeometry(.16,.06,.012),C(0x8a8a8a),gear,0,.33,.05).rotation.x=.9;}
  if(g.gear==='stick'){part(SK.cyl(.013,.017,.56,8),C(0x4a3018),gear,0,-.24,0);part(SK.ball(.024,8,6),C(0x5a4028),gear,0,.03,0);}
  if(g.gear==='hammer'){part(SK.cyl(.014,.016,.36,8),C(0x4a3018),gear,0,.06,0);part(new THREE.BoxGeometry(.16,.07,.07),C(0x666666),gear,0,.24,0);}
  // S208 — a troll's maul: a long haft wrapped at the grip, a heavy iron head with bands at its faces
  if(g.gear==='maul'){part(SK.cyl(.017,.021,.66,8),C(0x4a3420),gear,0,.16,0);part(SK.cyl(.024,.024,.12,8),C(0x2e2218),gear,0,-.02,0);
    part(SK.rbox(.24,.12,.12,.025,2),C(0x55585a),gear,0,.5,0);[-1,1].forEach(sd=>part(SK.cyl(.066,.066,.018,10),C(0x3a3c3e),gear,sd*.11,.5,0).rotation.z=Math.PI/2);}
  // S221 — an ogre's club: a tree limb, thin at the grip and swelling to a head, with knots left where the branches were
  if(g.gear==='club'){const wd=C(0x5a4028),kn=C(0x4a3420);part(SK.cyl(.05,.024,.78,8),wd,gear,0,.27,0);part(SK.ball(.052,8,6),wd,gear,0,.66,0).scale.set(1,.7,1);
    for(let i=0;i<5;i++)part(SK.ball(.03+(i%2)*.008,6,5),kn,gear,Math.sin(i*2)*.042,.3+i*.075,Math.cos(i*2)*.042);}
  // the player's kit (tpBuild): a cuirass and pauldrons over the tunic, greaves, gauntlets, an amulet, a quiver
  if(g.eq&&g.eq.armour)ARMOUR_DRESS({part,B,C,SK,THREE,bw,chestPts,E:g.eq.armour,g});
  if(g.eq){const A=g.eq.armour,E=A?Object.assign({},g.eq,{chest:A.chest?null:g.eq.chest,legs:A.legs?null:g.eq.legs,hands:A.hands?null:g.eq.hands}):g.eq;
    if(E.chest&&!E.chest.cloth){const ac=C(E.chest.col);part(SK.lathe(chestPts.map(q=>[q[0]*bw*1.08,q[1]]),14),ac,spine,0,-.005,0).scale.z=.78;
      [-1,1].forEach(sd=>part(SK.ball(.085*bw,10,7),ac,spine,sd*.19*bw,.31,0).scale.set(1,.7,1));
      part(SK.torus(.2*bw,.03,5,18),ac,hips,0,-.05,0).rotation.x=Math.PI/2;}
    if(E.legs&&!E.legs.cloth){const lc=C(E.legs.col);['L','R'].forEach(k=>part(SK.cyl(.056*bw,.05*bw,.16,10,1,true),lc,B['kn'+k],0,-.09,0));}
    if(E.hands){const hc=C(E.hands.col);B.handL.userData.col=hc;B.handR.userData.col=hc;['L','R'].forEach(k=>part(SK.cyl(.046*bw,.04*bw,.06,10),hc,B['el'+k],0,-.115,0));}
    if(E.amulet)part(SK.ball(.018,8,6),C(0xd8b040),spine,0,.3,.13*bw);
    if(E.quiver){part(SK.cyl(.04,.035,.34,8),C(0x5a3a20),spine,.09,.2,-.14).rotation.z=-.35;for(let i=0;i<3;i++)part(SK.cyl(.006,.006,.1,4),C(0xd8d0c0),spine,.1+i*.015,.4+i*.01,-.14).rotation.z=-.35;}}
  if(g.extras.includes('satchel')){part(new THREE.BoxGeometry(.14,.16,.06),C(0x5a7a30),hips,-.2*bw,-.02,.06);part(SK.cyl(.03,.04,.16,6),C(0x4a8a28),hips,-.2*bw,.1,.06).rotation.z=.3;}
  if(g.extras.includes('bag'))part(new THREE.BoxGeometry(.13,.13,.08),C(0x8a6030),hips,-.21*bw,-.05,.05);
  // S209 — a golem (Michael's answer on Session 201): dressed stone blocks on the people's bones and none of the flesh;
  // each block its own tone of the stone, bevelled; the rune-light is hung on the bones by buildFoe (unlit)
  if(g.golem){bodyOpen=true;const gr=pRng(g.seed+13),s0=C(g.skin),tone=k=>s0.clone().multiplyScalar(k*(.94+gr()*.12));
    const blk=(b,w,h,d,x,y,z,k)=>part(SK.rbox(w,h,d,Math.min(w,h,d)*.18,2),tone(k||1),b,x,y,z);
    blk(B.hips,.38,.22,.28,0,-.02,0,.86);blk(B.spine,.5,.42,.34,0,.2,0);blk(B.spine,.58,.14,.37,0,.38,0,.86);
    blk(B.neck,.13,.1,.13,0,.03,0,.8);blk(B.head,.24,.22,.22,0,.1,.01);blk(B.head,.26,.05,.09,0,.165,.075,.86);
    ['L','R'].forEach((k,i)=>{const sd=i===0?1:-1;const sh=B['sh'+k];part(SK.ball(.11,8,6),tone(.9),sh,sd*.02,.02,0).scale.set(1,.8,1);
      blk(sh,.17,.2,.17,0,-.1,0);blk(B['el'+k],.15,.18,.15,0,-.09,0);blk(B['wr'+k],.17,.13,.13,0,-.06,0,.86);
      blk(B['th'+k],.19,PW.L1*.86,.19,0,-PW.L1/2,0);blk(B['kn'+k],.16,PW.L2*.86,.16,0,-PW.L2/2,0);blk(B['an'+k],.18,.08,.26,0,-.03,.04,.86);});
  }
  if(g.extras.includes('book'))part(new THREE.BoxGeometry(.13,.17,.04),C(0x2a1a50),B.wrL,.03,-.06,.04);
  ['L','R'].forEach(k=>{if(B['fist'+k])B['fist'+k].forEach(o=>o.userData.col=B['hand'+k].userData.col);});
  // bake: every part into one geometry, each vertex bound to its bone
  const pos=[],nor=[],col=[],idx=[],si=[],sw=[],PR=[];const m=new THREE.Matrix4(),nm=new THREE.Matrix3(),v=new THREE.Vector3(),n=new THREE.Vector3();let base=0;const jr=pRng(g.seed+5);
  hips.updateMatrixWorld(true); // the bind pose: each part is baked in the figure's space, through its bone
  // S525 — what hangs from the hips over the legs follows them (Michael, the inspector: "the legs punch right through the fabric
  // while walking"): a vertex of a part on the hips bone that lies below the hip joints is weighted towards the thigh on its side,
  // more the further out it lies (none at the middle, where two thighs swinging opposite ways would pinch it), fully from SK_DRAPE.d
  // below the joint, so a skirt, a dress, an apron or an armour's skirt swings
  // with the stride instead of standing still while the thigh passes through it. Stone and bone bodies stay rigid.
  const drape=!g.golem&&!g.skel&&B.thL&&B.thR,thY=drape?new THREE.Vector3().setFromMatrixPosition(B.thL.matrixWorld).y:0,
    thX=drape?Math.abs(B.thL.matrixWorld.elements[12]-hips.matrixWorld.elements[12])||.085:.085,hx=hips.matrixWorld.elements[12],
    iH=hips.userData.i,iL=drape?B.thL.userData.i:0,iR=drape?B.thR.userData.i:0;
  for(const o of parts){o.updateMatrix();m.multiplyMatrices(o.parent.matrixWorld,o.matrix);nm.getNormalMatrix(m);const geo=o.userData.geo,c=o.userData.col,bi=o.parent.userData.i;const pa=geo.attributes.position,na=geo.attributes.normal;
    if(q<1){if(!geo.boundingSphere)geo.computeBoundingSphere();if(geo.boundingSphere.radius*o.scale.x<PEOPLE_LOD.tiny){o.parent.remove(o);geo.dispose();continue;}}
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z);
      const j=1+(jr()-.5)*.05;col.push(c.r*j,c.g*j,c.b*j);
      const d=drape&&bi===iH?thY-SK_DRAPE.top-v.y:0;
      if(d>0){const a=Math.min(1,Math.abs(v.x-hx)/thX),w=SK_DRAPE.k*Math.min(1,d/SK_DRAPE.d)*a*a*(3-2*a);si.push(iH,v.x>hx?iL:iR,0,0);sw.push(1-w,w,0,0);}
      else{si.push(bi,0,0,0);sw.push(1,0,0,0);}}
    if(geo.index){const ia=geo.index;for(let i=0;i<ia.count;i++)idx.push(ia.getX(i)+base);}else for(let i=0;i<pa.count;i++)idx.push(i+base);
    PR.push([base,pa.count]);base+=pa.count;o.parent.remove(o);geo.dispose();}
  personAO(pos,nor,col,PR);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geo.setIndex(idx);
  geo.computeBoundingSphere();geo.boundingSphere.radius*=1.35;
  return {geo,bones,B,hips,tris:idx.length/3,eyes};
}
// S1487 — opts.lazyHi (a foe, buildFoe): the far copy is baked first and carries the skeleton (every quality makes the same bones), and
// the near copy waits until the driver is seen within PEOPLE_LOD.far (personHiAsk, then personHi, one a frame). On the new look a human
// foe's builder body is on before then and the driver shows only past 42 m, so the near copy is seldom baked at all: a chunk's foes
// were 30–68 ms of two bakes each as you arrived.
function buildPerson(g,opts){
  const lazy=!!(opts&&opts.lazyHi),lo0=lazy?personBake(g,PEOPLE_LOD.q):null;
  const {geo,bones,B,hips,tris,eyes}=lazy?lo0:personBake(g,1);
  B.thL.rotation.order=B.thR.rotation.order='YXZ'; // a thigh's turn is about the pelvis's upright, before it swings (pwRun)
  // the distant copy, on the same skeleton: tickPeople swaps it in past PEOPLE_LOD.far (opts.noLod for the player)
  const lo=lazy?lo0:opts&&opts.noLod?null:personBake(g,PEOPLE_LOD.q);
  const mesh=new THREE.SkinnedMesh(geo,PEOPLE_MAT);mesh.add(hips);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow=true;mesh.receiveShadow=false;
  // Bone matrices stay local to the mesh. three.js feeds the shader world-space bone matrices and cancels the
  // world position back out in float32; at this world's coordinates (x, z around 25,000) that cancellation
  // loses the figure entirely. Detached binding with identity bind matrices, and bones composed from the mesh.
  mesh.bindMode='detached';mesh.bindMatrix.identity();mesh.bindMatrixInverse.identity();
  {const sk=mesh.skeleton,mats=bones.map(()=>new THREE.Matrix4()),off=new THREE.Matrix4();
    sk.update=function(){for(let i=0;i<bones.length;i++){const b=bones[i];b.updateMatrix();const p=b.parent&&b.parent.isBone?mats[b.parent.userData.i]:null;
      if(p)mats[i].multiplyMatrices(p,b.matrix);else mats[i].copy(b.matrix);off.multiplyMatrices(mats[i],this.boneInverses[i]);off.toArray(this.boneMatrices,i*16);}
      if(this.boneTexture)this.boneTexture.needsUpdate=true;};}
  const root=new THREE.Group();root.add(mesh);
  root.scale.setScalar(g.height*PW.BODY*personScale(g)); /* S880 (F2a) — at the people's stature in metres (07-scale.js) */if(g.bodyScale)root.scale.multiply(new THREE.Vector3(g.bodyScale[0],g.bodyScale[1],g.bodyScale[2]));
  const rig={root,mesh,B,g,eyes,w:{idle:1,walk:0,run:0,wave:0},phase:g.phase%1,v:0,run:false,lx:null,lz:null,lastNear:99,wavedAt:-1e9,holds:!!g.gear,tris,
    geoHi:lazy?null:geo,geoLo:lo?lo.geo:null,trisLo:lo?lo.tris:tris,lod:lazy?1:0};
  root.userData.rig=rig;PEOPLE_RIGS.add(rig);
  return rig;
}
// S1487 — the near copy owed by a lazy rig, asked for when the driver is seen near and baked a few a frame by tickPeople (personHiDrain);
// a named foe's is baked straight in its genome's colours, as hbFoeTint would have tinted it (the shape does not read the colours)
const PEOPLE_HIQ=[];
function personHiAsk(rig){if(rig.hiAsked||rig.geoHi||!rig.geoLo)return;rig.hiAsked=true;PEOPLE_HIQ.push(rig);}
function personHi(rig){if(rig.geoHi||!rig.geoLo)return rig.geoHi;let g=rig.g;if(rig.hbG&&HB_RIGS.has(rig)){g=Object.assign({},rig.g);hbTint(g,rig.hbG);}
  const b=personBake(g,1);rig.geoHi=b.geo;rig.tris=b.tris;if(!rig.lod)rig.mesh.geometry=b.geo;PEOPLE_LOD.hiBaked=(PEOPLE_LOD.hiBaked||0)+1;return b.geo;}
// one bake a frame at most (10–40 ms, as each was at the spawn); a rig gone, dead, hidden or far again by now is passed over, to be asked again
function personHiDrain(){while(PEOPLE_HIQ.length){const rig=PEOPLE_HIQ.shift();rig.hiAsked=false;
  if(rig.geoHi||!PEOPLE_RIGS.has(rig)||rig.lod||!rig.mesh.visible||(rig.e&&rig.e.dead))continue;
  try{personHi(rig);}catch(e){console.warn('the near copy failed for',rig.g&&rig.g.name,e);rig.hiAsked=true;}return;}}
// ── Foes on the townsfolk's body (backlog H.4, Session 171): bandits and the other human enemies ──
// A human enemy is a person: a genome seeded from its kind and where it was met (so each bandit in a camp is someone),
// dressed for what it is, on its own copy of the people's material (a wind-up's red flash, a corpse's darkening, touch it
// alone). tickPeople walks it by its enemy's position; the attack pose swings its right arm (limbs.armR is the shoulder).
// ── S226 — the weapon kit (Michael's answer A on Session 220): blades extruded from an outline with a bevel so they have an
// edge, wrapped grips, guards and pommels, a bearded axe, a flanged mace, a spiked war hammer, a staff with a crystal, a
// recurve bow, a planked round shield and a kite shield. Built once per kind (and once rusted, for the dead), merged by
// material into at most four meshes that every foe of that kind shares; hung on the gear bone (the bow in the left hand,
// a shield on the left forearm). Looks only: what a foe deals is unchanged. The grip is at the origin, the blade up +y.
const WPN_MAT={metal:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.7,roughness:.34}),matte:new THREE.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.85}),
  glow:new THREE.MeshBasicMaterial({vertexColors:true}),halo:new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.15,depthWrite:false})};
const WPN_GEO=new Map();
// S1509 — the kit's pieces are drawn to the old person (1.233 tall) and grow with the body that carries them (×1.2 to ×1.35), which
// brings most of them to their true length: a sword 0.89 m, a longsword 1.17, an axe 0.76. Three were drawn in true metres and came out
// too big: the knife 0.49 m, the spear 2.97, the crossbow 1.40. These are carried at their own size, whatever the stature (wpnTrue)
const WPN_TRUE=new Set(['dagger','spear','crossbow','pick','hatchet','impl','rod','glass']);
function wpnIsTrue(kind){return WPN_TRUE.has(kind)||/^(sword|spear|crossbow):/.test(kind||'');} /* S2118 — a sword by its make is drawn in metres */
function wpnTrue(kind,w,holder){if(wpnIsTrue(kind)&&holder&&holder.scale.x>0)w.scale.setScalar(1/holder.scale.x);return w;}
// S1550 — the length of Bowyer's two bows to the plain bow's (#851 A: the longbow 1.5×, the war bow 1.7×), by the item's bowKind
const BOW_LEN={longbow:1.5,warbow:1.7};
function bowLenOf(w){return (w&&BOW_LEN[w.bowKind])||1;}
const WPN_KINDS=['dagger','sword','cutlass','longsword','claymore','axe','greataxe','mace','flail','warhammer','greatclub','staff','bow','spear','crossbow','pick','hatchet','rod','glass','round','kite','tower'];
// tint (S227, the player's weapons): {metal, guard, wood, glow} colours in place of steel, brass, the bow's wood and the crystal
function wpnBuild(kind,rust,tint){tint=tint||{};
  const L=[],o=new THREE.Object3D();const RU=0x6a3e24;
  const col=(m,c)=>rust&&m==='metal'?new THREE.Color(c).lerp(new THREE.Color(RU),.62):new THREE.Color(c);
  const add=(geo,m,c,p,r,sc)=>{o.position.set(...(p||[0,0,0]));o.rotation.set(...(r||[0,0,0]));o.scale.set(...(sc||[1,1,1]));o.updateMatrix();L.push([geo,rust&&m==='metal'?'matte':m,col(m,c),o.matrix.clone()]);};
  const STEEL=tint.metal!=null?tint.metal:0xc8ccd4,DSTEEL=tint.metal!=null?new THREE.Color(tint.metal).multiplyScalar(.55).getHex():0x6a6e76,BRASS=tint.guard!=null?tint.guard:0xc8a050,WOOD=tint.wood!=null?tint.wood:0x6a4428,DWOOD=0x4a2e18,LEATH=0x3a2618;
  const GLOW=tint.glow!=null?tint.glow:0x88c0ff,HALO=tint.glow!=null?new THREE.Color(tint.glow).multiplyScalar(.7).getHex():0x4080ff;
  const blade=(len,w,tip,curve)=>{const sh=new THREE.Shape();const cv=curve||0;sh.moveTo(-w/2,0);sh.lineTo(-w/2*.92+cv*.3,len*.8);sh.quadraticCurveTo(-w/2*.7+cv,len*.93,cv,len*(1+tip));sh.quadraticCurveTo(w/2*.7+cv,len*.93,w/2*.92+cv*.3,len*.8);sh.lineTo(w/2,0);sh.lineTo(-w/2,0);
    const g=new THREE.ExtrudeGeometry(sh,{depth:.004,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2,curveSegments:6});g.translate(0,0,-.002);return g;};
  const grip=(len,r,y0)=>{add(SK.cyl(r,r,len,10),'matte',LEATH,[0,y0+len/2,0]);for(let i=0;i<6;i++)add(SK.torus(r*1.02,r*.18,4,10),'matte',DWOOD,[0,y0+len*(i+.5)/6,0],[Math.PI/2,0,0]);};
  // the bow along +y, its belly toward −z: a stave of half-length .34·len bowed back at the grip and reflexed at the tips, the
  // leather grip, and the string across the tips unless bare (first person draws its own)
  const bowParts=(len,r,bare)=>{const h=.34*len,pts=[];for(let i=0;i<=20;i++){const t=i/20*2-1;pts.push(new THREE.Vector3(0,t*h,-.05*(1-t*t)+.025*Math.pow(Math.abs(t),6)));}
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),30,r,6),'matte',WOOD);add(SK.cyl(.016,.016,.09,8),'matte',LEATH,[0,0,-.05]);if(bare!==true)add(SK.cyl(.0025,.0025,2*h,4),'matte',0xe8e0c8,[0,0,.025]);};
  const K={
    sword:()=>{grip(.1,.014,-.05);add(SK.ball(.022,10,8),'metal',BRASS,[0,-.06,0]);add(SK.rbox(.15,.022,.03,.008,2),'metal',BRASS,[0,.06,0]);add(SK.ball(.012,6,5),'metal',BRASS,[.075,.06,0]);add(SK.ball(.012,6,5),'metal',BRASS,[-.075,.06,0]);add(blade(.46,.042,.08),'metal',STEEL,[0,.07,0]);},
    cutlass:()=>{grip(.1,.014,-.05);add(SK.ball(.02,10,8),'metal',BRASS,[0,-.06,0]);add(SK.torus(.045,.007,5,14,Math.PI),'metal',BRASS,[.0,.0,.0],[0,Math.PI/2,Math.PI/2]);add(SK.rbox(.1,.02,.03,.007,2),'metal',BRASS,[0,.06,0]);add(blade(.42,.05,.06,.05),'metal',STEEL,[0,.07,0]);},
    longsword:()=>{grip(.16,.015,-.1);add(SK.ball(.026,10,8),'metal',STEEL,[0,-.115,0]);add(SK.rbox(.19,.024,.034,.009,2),'metal',DSTEEL,[0,.065,0]);add(blade(.6,.046,.07),'metal',STEEL,[0,.077,0]);},
    dagger:()=>{grip(.08,.013,-.04);add(SK.ball(.018,8,6),'metal',BRASS,[0,-.05,0]);add(SK.rbox(.09,.018,.026,.006,2),'metal',BRASS,[0,.045,0]);add(blade(.2,.034,.15),'metal',STEEL,[0,.054,0]);},
    axe:()=>{add(SK.cyl(.016,.019,.5,8),'matte',WOOD,[0,.15,0]);grip(.1,.02,-.08);const sh=new THREE.Shape();sh.moveTo(0,-.03);sh.lineTo(-.06,-.05);sh.quadraticCurveTo(-.15,-.08,-.14,.02);sh.quadraticCurveTo(-.155,.1,-.1,.12);sh.lineTo(0,.04);sh.lineTo(0,-.03);
      add(new THREE.ExtrudeGeometry(sh,{depth:.006,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:2}),'metal',STEEL,[-.012,.34,-.003]);add(SK.rbox(.04,.07,.036,.01,2),'metal',DSTEEL,[0,.36,0]);},
    mace:()=>{add(SK.cyl(.015,.018,.4,8),'matte',DWOOD,[0,.12,0]);grip(.1,.019,-.08);add(SK.ball(.045,12,9),'metal',DSTEEL,[0,.34,0]);
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add(SK.rbox(.012,.09,.05,.004,1),'metal',DSTEEL,[Math.cos(a)*.035,.34,Math.sin(a)*.035],[0,-a,0]);}add(SK.cone(.02,.05,6),'metal',DSTEEL,[0,.4,0]);},
    warhammer:()=>{add(SK.cyl(.018,.022,.72,8),'matte',WOOD,[0,.22,0]);grip(.14,.023,-.12);add(SK.rbox(.2,.085,.085,.018,2),'metal',DSTEEL,[.02,.56,0]);add(SK.cone(.03,.12,6),'metal',DSTEEL,[-.14,.56,0],[0,0,Math.PI/2]);add(SK.cone(.02,.08,6),'metal',DSTEEL,[0,.64,0]);},
    // S1379 — the kobold's mattock (Michael's B on Session 178: the old mine-sprite's tool): an ash haft, an iron head through it, a
    // narrow adze blade on one side and a pick on the other, both drooping a little toward the hand
    mattock:()=>{add(SK.cyl(.015,.019,.62,8),'matte',WOOD,[0,.18,0]);grip(.12,.02,-.1);add(SK.rbox(.05,.06,.045,.01,2),'metal',DSTEEL,[0,.47,0]);
      add(SK.cyl(.023,.023,.012,8),'metal',DSTEEL,[0,.505,0]);add(SK.cone(.017,.2,6),'metal',DSTEEL,[-.12,.455,0],[0,0,Math.PI/2+.18]);
      add(SK.rbox(.15,.011,.062,.004,1),'metal',DSTEEL,[.095,.455,0],[0,0,-.2]);add(SK.rbox(.014,.016,.068,.004,1),'metal',STEEL,[.168,.44,0],[0,0,-.2]);},
    // S1520 — the miner's pick and the woodsman's hatchet (50-travel.js's tools), drawn in true metres (WPN_TRUE): the pick an ash haft
    // 0.85 m, an iron head 0.5 m across, a point each way drooping toward the hand; the hatchet a haft 0.4 m, a bearded head 11 cm deep
    pick:()=>{add(SK.cyl(.014,.018,.84,8),'matte',WOOD,[0,.32,0]);grip(.13,.019,-.1);add(SK.rbox(.05,.055,.04,.01,2),'metal',DSTEEL,[0,.7,0]);
      for(const sd of [-1,1])add(SK.cone(.016,.23,6),'metal',DSTEEL,[sd*.135,.685,0],[0,0,-sd*(Math.PI/2+.16)]);},
    hatchet:()=>{add(SK.cyl(.013,.016,.4,8),'matte',WOOD,[0,.12,0]);grip(.09,.017,-.07);const sh=new THREE.Shape();sh.moveTo(0,-.02);sh.lineTo(-.04,-.035);sh.quadraticCurveTo(-.1,-.06,-.095,.015);sh.quadraticCurveTo(-.1,.07,-.065,.08);sh.lineTo(0,.03);sh.lineTo(0,-.02);
      add(new THREE.ExtrudeGeometry(sh,{depth:.005,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:2}),'metal',STEEL,[-.01,.27,-.0025]);add(SK.rbox(.032,.055,.03,.008,2),'metal',DSTEEL,[0,.285,0]);},
    // S2224 — the fishing rod (#1504 B, 50-travel.js's ROD_ITEM), in true metres: a hazel rod of three lengths, 2.86 m from the butt to
    // the tip's loop, the fist on a cord-whipped grip 0.25 m up from the butt; the joints bound with cord, the lengths tapering from 3 cm
    // at the butt to 5 mm at the tip, where the line is tied to a small loop (ROD_TIP, the line's end in 54-thirdperson.js)
    rod:()=>{const HZ=0x8a6a44,DH=0x5e4630,CD=0xcfc4a0;add(SK.cyl(.0125,.015,.34,8),'matte',HZ,[0,-.08,0]);add(SK.cyl(.0165,.0165,.24,10),'matte',CD,[0,-.03,0]);
      for(let i=0;i<5;i++)add(SK.torus(.0168,.0022,4,10),'matte',DH,[0,-.14+i*.055,0],[Math.PI/2,0,0]);add(SK.ball(.016,8,6),'matte',DH,[0,-.25,0]);
      add(SK.cyl(.0085,.0125,1.02,8),'matte',HZ,[0,.6,0]);add(SK.cyl(.011,.011,.05,8),'matte',CD,[0,1.1,0]);
      add(SK.cyl(.0055,.0085,.9,6),'matte',HZ,[0,1.55,0]);add(SK.cyl(.0075,.0075,.04,6),'matte',CD,[0,2,0]);
      add(SK.cyl(.0025,.0055,.6,6),'matte',HZ,[0,2.3,0]);add(SK.torus(.006,.0012,4,8),'matte',DH,[0,2.606,0]);},
    // S2236 — the spyglass (#1504 B, 50-travel.js's GLASS_ITEM), in true metres, drawn out to its length as it is only shown raised: three
    // brass draws from the eyepiece to a leather-covered barrel, 0.77 m from the eye cup to the objective's rim. The fist is on the
    // first draw at the origin, the eye cup 0.115 m behind it (GLASS_EYE, 54-thirdperson.js), the barrel ahead along +y
    glass:()=>{const BR=BRASS,DB=new THREE.Color(BRASS).multiplyScalar(.7).getHex(),LG=0x2e1e12,LS=0x1a2228;
      add(SK.cyl(.0175,.016,.03,12),'metal',DB,[0,-.1,0]);add(SK.cyl(.011,.011,.002,10),'metal',LS,[0,-.1155,0]);
      add(SK.cyl(.0145,.0145,.26,12),'metal',BR,[0,.045,0]);add(SK.torus(.0152,.0016,4,12),'metal',DB,[0,-.084,0],[Math.PI/2,0,0]);
      add(SK.cyl(.0195,.0195,.23,12),'metal',BR,[0,.27,0]);add(SK.cyl(.021,.021,.018,12),'metal',DB,[0,.16,0]);add(SK.torus(.0202,.0018,4,12),'metal',DB,[0,.382,0],[Math.PI/2,0,0]);
      add(SK.cyl(.026,.025,.24,14),'matte',LG,[0,.5,0]);add(SK.cyl(.0275,.0275,.026,14),'metal',DB,[0,.385,0]);
      for(let i=0;i<3;i++)add(SK.torus(.026,.0015,4,14),'matte',0x1e140c,[0,.43+i*.06,0],[Math.PI/2,0,0]);
      add(SK.cyl(.0285,.03,.04,16),'metal',BR,[0,.635,0]);add(SK.cyl(.024,.024,.002,14),'metal',LS,[0,.651,0]);
      add(SK.torus(.0285,.002,4,16),'metal',DB,[0,.655,0],[Math.PI/2,0,0]);},
    staff:()=>{add(SK.bumpy(SK.cyl(.016,.022,1.0,8,10),.004,23,30),'matte',DWOOD,[0,.22,0]);for(let i=0;i<3;i++){const a=i/3*Math.PI*2;add(SK.cone(.008,.12,5),'matte',DWOOD,[Math.cos(a)*.022,.76,Math.sin(a)*.022],[Math.sin(a)*-.35,0,Math.cos(a)*.35]);}
      add(new THREE.OctahedronGeometry(.04,0),'glow',GLOW,[0,.8,0],null,[1,1.5,1]);add(SK.ball(.09,10,8),'halo',HALO,[0,.8,0]);},
    claymore:()=>{grip(.22,.016,-.14);add(SK.ball(.028,10,8),'metal',DSTEEL,[0,-.155,0]);add(SK.rbox(.27,.026,.036,.01,2),'metal',DSTEEL,[0,.065,0]);[-1,1].forEach(sd=>add(SK.ball(.016,6,5),'metal',DSTEEL,[sd*.135,.065,0]));add(blade(.76,.052,.06),'metal',STEEL,[0,.078,0]);},
    greataxe:()=>{add(SK.cyl(.018,.022,.86,8),'matte',WOOD,[0,.27,0]);grip(.14,.023,-.12);const sh=new THREE.Shape();sh.moveTo(0,-.04);sh.lineTo(-.08,-.08);sh.quadraticCurveTo(-.22,-.12,-.2,.03);sh.quadraticCurveTo(-.22,.16,-.14,.18);sh.lineTo(0,.06);sh.lineTo(0,-.04);
      add(new THREE.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:2}),'metal',STEEL,[-.014,.6,-.004]);add(SK.rbox(.05,.1,.046,.012,2),'metal',DSTEEL,[0,.63,0]);add(SK.cone(.022,.09,6),'metal',DSTEEL,[.06,.63,0],[0,0,-Math.PI/2]);},
    flail:()=>{add(SK.cyl(.016,.019,.34,8),'matte',DWOOD,[0,.1,0]);grip(.1,.02,-.08);add(SK.cyl(.022,.022,.03,8),'metal',DSTEEL,[0,.28,0]);for(let i=0;i<4;i++)add(SK.torus(.014,.004,4,8),'metal',DSTEEL,[0,.31+i*.024,0],[0,i%2?Math.PI/2:0,0]);
      add(SK.ball(.045,12,9),'metal',DSTEEL,[0,.44,0]);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=i%2?.5:-.5;add(SK.cone(.012,.04,5),'metal',STEEL,[Math.cos(a)*.045*Math.cos(b),.44+Math.sin(b)*.045,Math.sin(a)*.045*Math.cos(b)],[0,-a,-Math.PI/2+b]);}},
    greatclub:()=>{add(SK.bumpy(SK.cyl(.055,.024,.8,9,6),.006,19,4),'matte',WOOD,[0,.28,0]);grip(.12,.026,-.1);for(const y of [.46,.6])add(SK.torus(.047,.009,5,14),'metal',DSTEEL,[0,y,0],[Math.PI/2,0,0]);
      for(let i=0;i<6;i++){const a=i*1.05;add(SK.cone(.012,.035,5),'metal',DSTEEL,[Math.cos(a)*.052,.53+(i%2)*.05,Math.sin(a)*.052],[0,-a,-Math.PI/2]);}},
    bow:bare=>bowParts(1,.011,bare),
    // S1550 — Bowyer's two bows (#851 A, S1549's BOW_KINDS): the plain bow's limbs drawn out to BOW_LEN of its length, the grip
    // the same leather in the same fist. The longbow is one stave, slender and its curve shallow; the war bow is thicker in the
    // limb, with a horn nock at each tip and a second wrap above the grip where the arrow rides
    longbow:bare=>bowParts(BOW_LEN.longbow,.0125,bare),
    warbow:bare=>{bowParts(BOW_LEN.warbow,.0155,bare);const h=.34*BOW_LEN.warbow;
      for(const sd of [-1,1])add(SK.cone(.012,.05,6),'matte',0xd8ccb0,[0,sd*(h-.012),.004],[sd<0?Math.PI:0,0,0]);
      add(SK.cyl(.0175,.0175,.035,8),'matte',LEATH,[0,.075,-.05]);},
    // S1458 — your spear (#745 1 A, a one-handed thrust): the builder's Gatelands spear (people.js, buildSpear: an ash shaft 2.6 cm
    // thick, an iron shoe, a socket bound with two bronze rings, a leaf head 18 cm long with a midrib) at 2.2 m, gripped at its
    // balance 0.85 m up from the butt, the leaf's flat across x as a sword's blade is
    // S2182 — `spear:<head>`, the item's island head (S2180's it.spearHead) from the kit's own table (people.js SPEAR_HEADS: the Mark's
    // winged head with its two lugs and silver rings, Aurenne's long head banded in gold; the leaf as before): the spear as long, the shaft
    // giving up what a longer head and socket take, as the kit's does; the rings keep the head's own metal, not the item's guard colour
    spear:(hd)=>{const SH=hd&&typeof HB!=='undefined'&&HB.SPEAR_HEADS&&HB.SPEAR_HEADS[hd],R=.013,B=-.85,L=2.2,HB2=SH?SH.blade:.18,SO=SH?SH.sock:.09,top=B+L-HB2,s0=top-SO,fc=SH?SH.facets:10;
      add(SK.cyl(R*.92,R,s0-B-.06,10),'matte',WOOD,[0,(B+.06+s0)/2,0]);grip(.13,R+.0012,-.07);
      add(SK.cyl(R+.001,R*.55,.06,10),'metal',DSTEEL,[0,B+.03,0]);add(SK.cyl(R*.62,R*.95,SO,fc),'metal',STEEL,[0,s0+SO/2,0]);
      const RC=SH?new THREE.Color(...SH.ring).getHex():BRASS;for(const f of (SH?SH.rings:[.2,.8]))add(SK.torus(R*(.95-.33*f)+.0012,.0016,4,14),'metal',RC,[0,s0+SO*f,0],[Math.PI/2,0,0]);
      const wf=SH?SH.w:(t=>.0235*Math.sin(Math.PI*Math.min(1,t*1.25)**.8)*(1-t*.15)+.007*(1-t)),prof=[];for(let k=0;k<=16;k++){const t=k/16;prof.push([t<1?Math.max(4e-4,wf(t)):4e-4,t*HB2]);}
      add(SK.lathe(prof,4),'metal',STEEL,[0,top,0],null,[1,1,.22]);
      if(SH&&SH.wings)for(const sg of [-1,1]){const a=Math.PI/4,r=R*.7+.016;add(SK.cone(.009,.034,4),'metal',STEEL,[sg*r*Math.cos(a),top-.014,-sg*r*Math.sin(a)],[0,a,-sg*Math.PI/2],[1,1,.45]);}},
    // S1458 — your crossbow (#745 2 A): the builder's (people.js, crossbowParts: Session 941's wood make) in the kit's frame, +y from
    // the grip to the prod as a blade runs from the hilt; the tiller round in the fist, squared to the prod 0.54 ahead and deepening to
    // the butt 0.31 behind, the prod bowed back 5 cm at its tips over a 0.66 m span, the string braced across, the nut, the bolt's
    // groove along the top (+x), the trigger lever under the belly and the stirrup at the front. The prod is the item's metal
    // S2185 — `crossbow:<make>`, the item's island make (S2180's it.crossbowMake) from the kit's own table (people.js CROSSBOWS): the
    // Gatelands' yew prod lashed with cord on a bone nut, the Mark's short iron prod in an iron bridle (the item's metal), Aurenne's
    // lacquered horn-and-sinew prod with horn tips, bound and ferruled in gold. Its span and bow set the string's tips (xbowRigK)
    crossbow:(bare,mk)=>{const CB=mk&&typeof HB!=='undefined'&&HB.CROSSBOWS&&HB.CROSSBOWS[mk],hx=c=>new THREE.Color(...c).getHex();
      const R=.013,PY=.54,SP=CB?CB.span:.66,BD=CB?CB.bend:.05,px=.03,yAt=z=>PY-BD*(2*z/SP)**2;
      add(SK.rbox(.044,.48,.036,.008,2),'matte',WOOD,[0,.36,0]);add(SK.cyl(R,R,.27,10),'matte',WOOD,[0,0,0]);
      add(SK.rbox(.07,.2,.042,.012,2),'matte',WOOD,[-.012,-.215,0],[0,0,-.08]);add(SK.rbox(.03,.04,.03,.006,1),'matte',WOOD,[0,.135,0]);
      const pts=[];for(let k=0;k<=16;k++){const z=-SP/2+SP*k/16;pts.push(new THREE.Vector3(px,yAt(z),z));}
      const pg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,CB?.0135:.011,6);
      if(CB){const a=pg.attributes.position;for(let i=0;i<a.count;i++){const z=a.getZ(i),t=Math.min(1,Math.abs(2*z/SP)),k=1-.42*t,cy=yAt(Math.max(-SP/2,Math.min(SP/2,z)));a.setX(i,px+(a.getX(i)-px)*k);a.setY(i,cy+(a.getY(i)-cy)*k);}pg.computeVertexNormals();}
      add(pg,CB&&!CB.metal?'matte':'metal',CB&&!CB.metal?hx(CB.prod):STEEL);
      if(CB&&CB.tips)for(const sd of [-1,1])add(SK.cyl(.0072,.0085,.05,8),'matte',hx(CB.tips),[px,yAt(SP/2)+.002,sd*(SP/2-.022)],[Math.PI/2,0,0]);
      if(bare!==true)add(SK.cyl(.0022,.0022,SP-.02,4),'matte',0xe8e0c8,[px,yAt(SP/2)-.004,0],[Math.PI/2,0,0]);
      if(!CB)for(const y of [PY-.026,PY+.026])add(SK.rbox(.05,.01,.042,.003,1),'metal',DSTEEL,[0,y,0]);
      else{const bm=CB.bindMetal?'metal':'matte',bc=hx(CB.bind);for(let k=0;k<CB.binds;k++)for(const sd of [-1,1])add(SK.rbox(.05,.006,.042,.002,1),bm,bc,[0,PY+sd*(.024+k*.011),0]);
        if(mk==='horn'){for(const y of [.125,-.125])add(SK.torus(R+.0012,.0022,5,14),'metal',bc,[0,y,0],[Math.PI/2,0,0]);add(SK.rbox(.074,.007,.046,.002,1),'metal',bc,[-.012,-.302,0],[0,0,-.08]);}}
      add(SK.cyl(.012,.012,.03,10),CB&&mk==='wood'?'matte':'metal',CB?hx(CB.nut):BRASS,[.022,.15,0],[Math.PI/2,0,0]);add(SK.rbox(.003,.33,.006,.001,1),'matte',0x141008,[.0222,.335,0]);
      add(SK.rbox(.007,.075,.008,.002,1),'metal',DSTEEL,[-.026,.115,0],[0,0,.06]);
      add(SK.torus(.05,.0055,5,18),'metal',CB?hx(CB.stirrup):DSTEEL,[0,PY+.112,0],[0,Math.PI/2,0],[1,1.3,1]);},
    // S1476 — your crossbow without its string, which xbowRig draws as two lengths that come back to the nut over the span; the
    // string's length is one metre along +y from 0, set by xbowRigSet. The bolt: an ash shaft 9 mm thick, an iron bodkin, two vanes
    crossbowbare:()=>K.crossbow(true),
    xbowstring:()=>add(SK.cyl(.0022,.0022,1,4),'matte',0xe8e0c8,[0,.5,0]),
    xbowbolt:()=>{add(SK.cyl(.0045,.0045,.35,6),'matte',0x8a6a44,[0,.175,0]);add(SK.cone(.0065,.045,6),'metal',DSTEEL,[0,.3725,0]);
      for(const sd of [-1,1])add(SK.rbox(.0016,.065,.02,.0006,1),'matte',0x5a3a22,[0,.045,sd*.011]);},
    // S266 — the bow without its string, for first person, where the view model's own string draws back
    bowbare:()=>K.bow(true),longbowbare:()=>K.longbow(true),warbowbare:()=>K.warbow(true),
    round:()=>{const R=.19;for(let i=0;i<5;i++){const w=R*2/5,x=-R+w*(i+.5),h=2*Math.sqrt(Math.max(0,R*R-x*x));add(SK.rbox(.02,h*.98,w*.96,.004,1),'matte',tint.face!=null?new THREE.Color(tint.face).multiplyScalar([1,.88,1.08][i%3]).getHex():[0x7a5230,0x6a4628,0x82583a][i%3],[0,0,x]);}
      add(SK.torus(R,.012,6,28),'metal',DSTEEL,[0,0,0],[0,Math.PI/2,0]);add(SK.ball(.05,12,8,0,Math.PI*2,0,Math.PI/2),'metal',DSTEEL,[.012,0,0],[0,0,-Math.PI/2]);},
    // S231 — a tower shield: four planks bowed round the bearer (the edges swept back), iron bands at the edges and across,
    // a boss; faced +x like the others
    tower:()=>{const bend=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setX(i,p.getX(i)-z*z*.9);}g.computeVertexNormals();return g;};const W=.46,H=.74;
      for(let i=0;i<4;i++){const w=W/4,z=-W/2+w*(i+.5);add(bend(SK.rbox(.024,H,w*.97,.005,1).translate(0,0,z)),'matte',tint.face!=null?new THREE.Color(tint.face).multiplyScalar([1,.9,1.06,.94][i]).getHex():[0x6a4a2a,0x5e4226,0x74502e,0x644628][i]);}
      for(const z of [-W/2,W/2])add(bend(SK.rbox(.036,H+.02,.02,.006,1).translate(.004,0,z)),'metal',DSTEEL);for(const y of [-H/2,0,H/2])add(bend(SK.rbox(.034,.022,W,.006,1).translate(.004,y,0)),'metal',DSTEEL);
      add(SK.ball(.055,12,8,0,Math.PI*2,0,Math.PI/2),'metal',BRASS,[.016,.04,0],[0,0,-Math.PI/2]);},
    kite:()=>{const sh=new THREE.Shape();sh.moveTo(0,.24);sh.quadraticCurveTo(.17,.24,.16,.1);sh.quadraticCurveTo(.13,-.12,0,-.3);sh.quadraticCurveTo(-.13,-.12,-.16,.1);sh.quadraticCurveTo(-.17,.24,0,.24);
      add(new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2}),'matte',tint.face!=null?tint.face:0x7a2020,[0,0,0],[0,Math.PI/2,0]);
      // S231 — the boss and rivets on the +x face, the face every shield turns outward from the left forearm (it faced the body)
      add(SK.ball(.045,12,8,0,Math.PI*2,0,Math.PI/2),'metal',BRASS,[.028,.05,0],[0,0,-Math.PI/2]);for(const [a,b2] of [[.2,.1],[-.24,0]])add(SK.ball(.012,6,5),'metal',BRASS,[.03,a,b2]);}
  };
  const IM=/^impl:(staff|wand|maul|orb|tome):(gatelands|mark|aurenne):(\w*)$/.exec(kind),SM=/^sword:(\w+)$/.exec(kind),PM=/^spear:(\w+)$/.exec(kind),XM=/^crossbow(bare)?:(\w+)$/.exec(kind);
  if(IM)wpnImpl(add,IM[1],IM[2],IM[3]);else if(SM&&!wpnSword(L,col,SM[1],STEEL,rust))K.sword();else if(PM)K.spear(PM[1]);else if(XM)K.crossbow(!!XM[1],XM[2]);else if(!SM)(K[kind]||K.sword)();
  // merge by material: vertex colours carry each part's colour
  const by={};for(const [geo,m,c,mx] of L)(by[m]=by[m]||[]).push([geo,c,mx]);
  const out=[];const v=new THREE.Vector3(),nm=new THREE.Matrix3();
  for(const m in by){const P=[],N=[],C=[],I=[],U=[],tx=m.startsWith('fit:');for(const [geo,c,mx] of by[m]){const g=geo.index?geo:geo,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,b=P.length/3;nm.getNormalMatrix(mx);
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mx);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);C.push(c.r,c.g,c.b);if(tx)U.push(uv?uv.getX(i):0,uv?uv.getY(i):0);}
      if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)I.push(ix[i]+b);}else for(let i=0;i<p.count;i++)I.push(b+i);geo.dispose();}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));if(tx)g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();
    out.push({geo:g,mat:m});}
  return out;
}
// S1856 — the magical implements' meshes (#1111 B, magical-implements.md: "four shapes in three makes and six emblem heads"; OG-094,
// Tine redone as fire). A kit kind `impl:<shape>:<make>:<school>`: the staff (two hands, 1.80 to 1.91 m), the wand (0.45 m; Cloch's is the
// maul, 0.68 m, a stone head), the orb (a glass on a short grip) and the tome (a book 24 by 17 cm, its covers facing ±x as a shield's
// face is), each in its island's make (implementMake): the Gatelands' wood, bone and leather; the Mark's stone and iron; Aurenne's
// gilt metal and carving. They are drawn in true metres (WPN_TRUE's 'impl'), along +y from the fist at 0 as every kit piece is.
// The emblem (implEmblem) is the school's, OG-094's: Uisce a crescent moon, Cloch a mountain, Scáth an eye, Solas a sun, Gaoth a
// spiral, Tine a flame; no school, a plain crystal. Its body is the make's (bone, iron, gilt) and its heart glows the school's colour.
const IMPL_MAKE={
  gatelands:{wood:0x7a5636,shaft:0x6a4a2e,leath:0x5a3a22,band:0x3e2816,fit:0xe2d6bc,fitM:'matte',stone:0x8a8276,cover:0x6a4426},
  mark:     {wood:0x3a2c20,shaft:0x3a2c20,leath:0x2e2420,band:0x1e1814,fit:0x5a5d63,fitM:'metal',stone:0x6e6c66,cover:0x2e2622},
  aurenne:  {wood:0xb08a5a,shaft:0xb89868,leath:0x5a1e28,band:0x3a1218,fit:0xd8b25a,fitM:'metal',stone:0xc8bca8,cover:0x5a1e28}};
// an implement item's kit kind: its shape, its island's make (`make`, which the guild's stock sets: 'gatelands', 'mark' or 'aurenne';
// Gatelands when it has none) and its school's emblem
// S1862 — a held implement's own glow (#1111 B, the hold): implGlowOwn gives the piece its own copies of the kit's shared glow and halo
// materials, so one orb's light leaves every other piece's alone; implGlowSet sets how it burns, 1 the kit's own: the emblem's heart and
// the glass's colour (a halo's opacity goes as k², so a kept word fills the glass)
function implGlowOwn(g){const m=new Map();g.traverse(o=>{if(!o.isMesh||(o.material!==WPN_MAT.glow&&o.material!==WPN_MAT.halo))return;let c=m.get(o.material);
    if(!c){c=o.material.clone();c.userData.base=o.material.transparent?o.material.opacity:1;m.set(o.material,c);}o.material=c;});
  g.userData.glowMats=[...m.values()];return g;}
function implGlowSet(g,k){const L=g&&g.userData.glowMats;if(!L)return;for(const m of L){if(m.transparent)m.opacity=Math.min(.85,m.userData.base*k*k);else m.color.setScalar(k);}}
function implKind(it){const m=it&&IMPL_MAKE[it.make]?it.make:'gatelands';return 'impl:'+((typeof implementOf==='function'&&implementOf(it))||'wand')+':'+m+':'+((it&&it.school)||'');}
function implSchoolCol(sc){return typeof SCHOOL_DEF!=='undefined'&&SCHOOL_DEF[sc]?new THREE.Color(SCHOOL_DEF[sc].col).getHex():0xdde8ff;}
// the emblem in a unit's square in the xy plane, facing ±z, scaled s, turned ry about y and set at P; its body in mat/c, its heart glowing
function implEmblem(add,sc,mat,c,P,s,ry,allGlow){const G=implSchoolCol(sc),bodyM=allGlow?'glow':mat,bodyC=allGlow?G:c;
  const put=(geo,m,cc)=>{geo.scale(s,s,s);if(ry)geo.rotateY(ry);geo.translate(P[0],P[1],P[2]);add(geo,m,cc);};
  const ext=(sh,d,holes)=>{if(holes)sh.holes.push(...holes);const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:1,curveSegments:10});g.translate(0,0,-d/2);return g;};
  if(sc==='uisce'){const sh=new THREE.Shape(),a=Math.atan2(.78,.625),b=Math.atan2(.78,.175);sh.absarc(0,0,1,a,Math.PI*2-a,false);sh.absarc(.45,0,.8,Math.PI*2-b,b,true);
    put(ext(sh,.22),bodyM,bodyC);put(SK.ball(.24,10,8).translate(.6,0,0),'glow',G);}
  else if(sc==='cloch'){const sh=new THREE.Shape();[[-1,-.7],[-.45,.35],[-.22,.08],[.15,.92],[.52,.28],[.68,.42],[1,-.7]].forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));
    put(ext(sh,.24),bodyM,bodyC);put(new THREE.OctahedronGeometry(.2,0).scale(1,1.3,1).translate(.12,.18,0),'glow',G);}
  else if(sc==='scath'){const alm=(k)=>{const sh=new THREE.Shape();for(let i=0;i<24;i++){const x=i<12?-1+i/6:1-(i-12)/6,y=(i<12?1:-1)*.62*k*(1-x*x);i?sh.lineTo(x*k,y):sh.moveTo(x*k,y);}sh.closePath();return sh;};
    put(ext(alm(1),.2,[alm(.74)]),bodyM,bodyC);put(SK.ball(.3,12,9),'glow',G);put(SK.ball(.12,8,6).translate(0,0,.22),'matte',0x101018);}
  else if(sc==='solas'){put(SK.cyl(.42,.42,.24,16).rotateX(Math.PI/2),'glow',G);put(SK.torus(.46,.06,5,18),bodyM,bodyC);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2,L=i%2?.34:.5;put(SK.cone(.12,L,4).scale(1,1,.6).rotateZ(-a).translate(Math.sin(a)*(.56+L/2),Math.cos(a)*(.56+L/2),0),bodyM,bodyC);}}
  else if(sc==='gaoth'){const pts=[];for(let i=0;i<=40;i++){const t=i/40,a=t*Math.PI*2*2.1,r=.12+.82*t;pts.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0));}
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.09,5),bodyM,bodyC);put(SK.ball(.17,8,6),'glow',G);}
  else if(sc==='tine'){const fl=(k,dy)=>{const sh=new THREE.Shape(),m=(x,y)=>[x*k,y*k+dy];sh.moveTo(...m(0,-.9));sh.bezierCurveTo(...m(.75,-.9),...m(.8,-.1),...m(.4,.35));sh.quadraticCurveTo(...m(.36,.6),...m(.52,.78));
      sh.quadraticCurveTo(...m(.1,.62),...m(0,1));sh.quadraticCurveTo(...m(-.16,.55),...m(-.46,.56));sh.quadraticCurveTo(...m(-.3,.36),...m(-.42,.2));sh.bezierCurveTo(...m(-.8,-.2),...m(-.72,-.9),...m(0,-.9));return sh;};
    put(ext(fl(1,0),.2),bodyM,bodyC);put(ext(fl(.5,-.3),.36),'glow',G);}
  else put(new THREE.OctahedronGeometry(.42,0).scale(1,1.6,1),'glow',G);}
function wpnImpl(add,shape,make,sc){const M=IMPL_MAKE[make]||IMPL_MAKE.gatelands,FIT=M.fit,FM=M.fitM,EM=make==='gatelands'?'matte':'metal';
  const ring=(r,t,y,m,c)=>add(SK.torus(r,t,4,14),m||FM,c!=null?c:FIT,[0,y,0],[Math.PI/2,0,0]);
  const tube=(pts,r,m,c,rs)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(...q))),rs||10,r,4),m,c);
  const helix=(r,y0,y1,turns,t)=>{const P=[];for(let i=0;i<=turns*12;i++){const k=i/(turns*12),a=k*turns*Math.PI*2;P.push([Math.cos(a)*r,y0+(y1-y0)*k,Math.sin(a)*r]);}tube(P,t,'metal',FIT,turns*16);};
  const wrap=(r,y0,y1,n)=>{add(SK.cyl(r,r,y1-y0,10),'matte',M.leath,[0,(y0+y1)/2,0]);for(let i=0;i<n;i++)ring(r*1.03,r*.16,y0+(y1-y0)*(i+.5)/n,'matte',M.band);};
  if(shape==='staff'){const B=-.55,T=1.02,E=1.13;
    if(make==='gatelands'){add(SK.bumpy(SK.cyl(.017,.023,T-B,8,16),.004,23,30),'matte',M.shaft,[0,(B+T)/2,0]);wrap(.025,-.1,.12,3);
      add(SK.cone(.023,.07,8),FM,FIT,[0,B-.03,0],[Math.PI,0,0]);ring(.02,.006,T-.02);
      for(const sd of [-1,1])add(SK.cone(.012,.17,6),'matte',M.shaft,[sd*.045,T+.07,0],[0,0,-sd*.42]);
      tube([[.018,T-.03,0],[.03,T-.09,.004],[.032,T-.15,0]],.0016,'matte',M.band,6);for(const y of [T-.155,T-.185])add(SK.ball(.008,6,5),'matte',FIT,[.032,y,0]);
      implEmblem(add,sc,EM,FIT,[0,E,0],.05);}
    else if(make==='mark'){add(SK.cyl(.019,.024,T-B,8),'matte',M.shaft,[0,(B+T)/2,0]);wrap(.026,-.1,.12,3);
      for(const y of [-.32,.38,.72])ring(.024,.005,y);add(SK.cone(.025,.08,8),'metal',FIT,[0,B-.035,0],[Math.PI,0,0]);
      add(SK.ball(.034,10,8),'matte',M.stone,[0,T+.01,0],null,[1,.8,1]);
      for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4,c=Math.cos(a),s2=Math.sin(a);tube([[0,T+.03,0],[.05*c,T+.07,.05*s2],[.068*c,E,.068*s2],[.05*c,E+.07,.05*s2],[0,E+.105,0]],.0055,'metal',FIT);}
      add(SK.cone(.012,.05,6),'metal',FIT,[0,E+.13,0]);implEmblem(add,sc,EM,0x8a8d93,[0,E,0],.042);}
    else{add(SK.cyl(.015,.019,T-B,10),'matte',M.shaft,[0,(B+T)/2,0]);wrap(.02,-.09,.11,2);
      add(SK.cone(.019,.06,10),'metal',FIT,[0,B-.03,0],[Math.PI,0,0]);for(const y of [-.11,.13,.66,T-.01])ring(.019,.004,y);helix(.0165,.68,T-.02,4,.0028);
      add(SK.torus(.074,.0065,6,28),'metal',FIT,[0,E,0]);add(SK.cyl(.008,.012,.05,8),'metal',FIT,[0,T+.02,0]);add(SK.cone(.01,.05,8),'metal',FIT,[0,E+.1,0]);add(SK.ball(.01,8,6),'metal',FIT,[0,E+.076,0]);
      implEmblem(add,sc,EM,FIT,[0,E,0],.052);}}
  else if(shape==='wand'){const T=.29,E=.318;
    if(make==='gatelands'){add(SK.bumpy(SK.cyl(.006,.011,T-.06,8,8),.0015,31,9),'matte',M.wood,[0,(T+.06)/2,0]);wrap(.0125,-.07,.06,3);
      add(SK.ball(.015,8,6),'matte',FIT,[0,-.082,0],null,[1,1.2,1]);add(SK.cyl(.008,.006,.02,8),'matte',FIT,[0,T+.004,0]);implEmblem(add,sc,EM,FIT,[0,E,0],.026);}
    else if(make==='mark'){add(SK.cyl(.0055,.009,T-.06,8),'metal',FIT,[0,(T+.06)/2,0]);wrap(.012,-.07,.06,3);
      add(SK.rbox(.03,.03,.03,.006,1),'matte',M.stone,[0,-.088,0],[0,Math.PI/4,0]);ring(.012,.004,.065);ring(.008,.003,T-.004);implEmblem(add,sc,EM,0x8a8d93,[0,E,0],.026);}
    else{add(SK.lathe([[.0001,-.096],[.012,-.09],[.013,-.08],[.009,-.074],[.012,-.068],[.011,.06],[.014,.066],[.009,.075],[.0075,.2],[.009,.21],[.006,.22],[.0045,T],[.0001,T+.002]],10),'matte',M.shaft);
      for(const y of [-.076,.068,.212])ring(.011,.0025,y);helix(.0095,.08,.2,3,.0018);add(SK.torus(.034,.0035,5,22),'metal',FIT,[0,E,0]);implEmblem(add,sc,EM,FIT,[0,E,0],.024);}}
  else if(shape==='maul'){const H=.5,hw=.2;add(SK.cyl(.016,.02,.6,8),'matte',make==='mark'?M.shaft:M.wood,[0,.18,0]);wrap(.021,-.1,.04,3);
    add(SK.bumpy(SK.rbox(hw,.11,.11,.025,2),make==='aurenne'?.002:.006,13,11),'matte',M.stone,[0,H,0]);
    if(make==='gatelands'){for(const sd of [-1,1])add(SK.rbox(.02,.118,.118,.008,1),'matte',M.leath,[sd*.035,H,0]);tube([[0,H-.06,.03],[.02,H-.11,.024],[0,H-.16,.02]],.003,'matte',M.leath,6);}
    else if(make==='mark'){for(const sd of [-1,1])add(SK.rbox(.022,.12,.12,.006,1),'metal',FIT,[sd*(hw/2-.016),H,0]);add(SK.cyl(.02,.023,.07,8),'metal',FIT,[0,H-.085,0]);}
    else{add(SK.cyl(.019,.024,.05,10),'metal',FIT,[0,H-.075,0]);for(const sd of [-1,1])add(SK.rbox(.006,.116,.116,.003,1),'metal',FIT,[sd*hw/2,H,0]);}
    for(const sd of [-1,1])implEmblem(add,sc,EM,make==='mark'?0x8a8d93:make==='gatelands'?M.band:FIT,[0,H,sd*.058],.038);}
  else if(shape==='orb'){const C=.14,R=.058;wrap(.014,-.06,.05,2);add(SK.cyl(.01,.016,.04,8),FM,FIT,[0,.07,0]);
    add(SK.ball(R,18,14),'halo',implSchoolCol(sc),[0,C,0]);add(SK.ball(R*.94,18,14),'halo',implSchoolCol(sc),[0,C,0]);
    implEmblem(add,sc,'glow',0,[0,C,0],.024,0,true);
    if(make==='gatelands'){for(let i=0;i<3;i++){const a=i/3*Math.PI*2,c=Math.cos(a),s2=Math.sin(a);tube([[0,.08,0],[.03*c,.088,.03*s2],[(R+.006)*c,C-.02,(R+.006)*s2],[(R-.005)*c,C+.035,(R-.005)*s2]],.0045,'matte',M.wood,8);}
      ring(.016,.004,.09);}
    else if(make==='mark'){add(SK.torus(R+.005,.005,5,24),'metal',FIT,[0,C,0],[Math.PI/2,0,0]);for(let i=0;i<4;i++){const a=i/4*Math.PI*2,c=Math.cos(a),s2=Math.sin(a);tube([[0,.088,0],[(R*.7)*c,C-R*.85,(R*.7)*s2],[(R+.005)*c,C,(R+.005)*s2],[(R*.7)*c,C+R*.75,(R*.7)*s2]],.0042,'metal',FIT,8);}
      add(SK.rbox(.034,.02,.034,.006,1),'matte',M.stone,[0,.088,0]);}
    else{add(SK.lathe([[.0001,.08],[.014,.08],[.02,.088],[.03,.094],[.04,C-R*.75],[.001,C-R*.75]],12),'metal',FIT);for(const r of [[0,0,0],[0,Math.PI/2,0]])add(SK.torus(R+.004,.0022,4,30),'metal',FIT,[0,C,0],r);
      add(SK.torus(R+.004,.0026,4,30),'metal',FIT,[0,C,0],[Math.PI/2,0,0]);add(SK.ball(.006,6,5),'metal',FIT,[0,C+R+.008,0]);}
  }
  else if(shape==='tome'){const H=.24,W=.17,Tk=.06,cv=.0075;add(SK.rbox(Tk-2*cv+.002,H-.012,W-.012,.003,1),'matte',0xe6dac0,[0,0,.004]);
    for(const sd of [-1,1])add(SK.rbox(cv,H,W,.0025,1),'matte',M.cover,[sd*(Tk/2-cv/2),0,0]);
    add(SK.cyl(Tk/2,Tk/2,H,12,1,false,Math.PI,Math.PI),'matte',M.cover,[0,0,-W/2+.004],[0,Math.PI/2,0],[1,1,.45]);
    for(const y of [-.07,0,.07])add(SK.rbox(Tk+.004,.008,.016,.003,1),'matte',M.band,[0,y,-W/2-.004]);
    const ex=Tk/2+.001;
    if(make==='gatelands'){add(SK.rbox(Tk+.006,.03,.012,.004,1),'matte',FIT,[0,0,W/2+.002]);for(const sd of [-1,1])add(SK.ball(.006,6,5),'matte',FIT,[sd*(Tk/2+.003),0,W/2-.005]);
      for(const y of [-.1,.1])add(SK.rbox(.002,.006,W-.03,.001,1),'matte',M.band,[ex,y,0]);implEmblem(add,sc,EM,FIT,[ex+.003,.01,.006],.045,Math.PI/2);}
    else if(make==='mark'){for(const sd of [-1,1])for(const y of [-1,1])for(const z of [-1,1])add(SK.rbox(.003,.032,.032,.002,1),'metal',FIT,[sd*(Tk/2+.001),y*(H/2-.014),z*(W/2-.014)]);
      add(SK.rbox(Tk+.008,.034,.014,.003,1),'metal',FIT,[0,0,W/2+.003]);add(SK.cyl(.036,.038,.008,14),'matte',M.stone,[ex+.003,.01,.006],[0,0,Math.PI/2]);
      implEmblem(add,sc,EM,0x8a8d93,[ex+.01,.01,.006],.03,Math.PI/2);}
    else{for(const sd of [-1,1]){const x=sd*(Tk/2+.0005);for(const y of [-1,1])add(SK.rbox(.002,.005,W-.012,.001,1),'metal',FIT,[x,y*(H/2-.006),0]);for(const z of [-1,1])add(SK.rbox(.002,H-.012,.005,.001,1),'metal',FIT,[x,0,z*(W/2-.006)]);}
      add(SK.torus(.05,.003,4,24),'metal',FIT,[ex+.002,.01,.006],[0,Math.PI/2,0]);implEmblem(add,sc,EM,FIT,[ex+.004,.01,.006],.036,Math.PI/2);}}}
// S1476 — the crossbow's span drawn (#745 2 A's 2.0 s, XBOW): the string in two lengths from the prod's tips (the kit's frame: 0.33
// across, 0.49 up the tiller) to a middle that comes back from where it is braced (0.486) to the nut's catch (0.163), and the bolt
// laid in the groove ahead of the nut once it is spanned. xbowRig adds them to the kit's crossbow; xbowRigSet poses any copy of it
const XBOW_RIG={px:.03,tipY:.49,tipZ:.33,restY:.486,nutY:.163,boltX:.0265,boltY:.17};
// S2185 — a make's prod spans and bows its own (CROSSBOWS' span and bend), so its string leaves from its own tips: xbowRigK(make)
function xbowRigK(mk){const CB=mk&&typeof HB!=='undefined'&&HB.CROSSBOWS&&HB.CROSSBOWS[mk];if(!CB)return XBOW_RIG;const tipY=.54-CB.bend;return Object.assign({},XBOW_RIG,{tipY,tipZ:CB.span/2,restY:tipY-.004});}
function xbowRig(w,mk){w.userData.xbowK=xbowRigK(mk);for(const nm of ['xbowStringL','xbowStringR']){const s=buildWeapon('xbowstring');s.name=nm;w.add(s);}
  const b=buildWeapon('xbowbolt');b.name='xbowBolt';b.position.set(XBOW_RIG.boltX,XBOW_RIG.boltY,0);w.add(b);xbowRigSet(w,0,false);return w;}
const _xbA=new THREE.Vector3(),_xbB=new THREE.Vector3(),_xbY=new THREE.Vector3(0,1,0);
function xbowRigSet(root,f,bolt,RK){const P=root.userData.xbowParts||(root.userData.xbowParts=(()=>{const o={};root.traverse(c=>{if(/^xbow(StringL|StringR|Bolt)$/.test(c.name))o[c.name]=c;});return o;})());
  const K=RK||root.userData.xbowK||XBOW_RIG,my=K.restY+(K.nutY-K.restY)*f;
  for(const [nm,sd] of [['xbowStringL',-1],['xbowStringR',1]]){const s=P[nm];if(!s)continue;_xbA.set(K.px,K.tipY,sd*K.tipZ);_xbB.set(K.px,my,0).sub(_xbA);
    const L=_xbB.length();s.position.copy(_xbA);s.quaternion.setFromUnitVectors(_xbY,_xbB.multiplyScalar(1/L));s.scale.set(1,L,1);}
  if(P.xbowBolt)P.xbowBolt.visible=!!bolt;}
// Session 2118: a sword by its make (#1425 B; the item's `swordMake`, S2117): the builder's own blade (people.js swordParts, S2096: the
// Gatelands' arming sword, the Mark's Norse sword, Aurenne's takouba, nimcha, falchion and flyssa), drawn in true metres along +y from the
// fist's middle at 0 as every kit piece is (WPN_TRUE takes `sword:<make>`). The blade takes the item's metal; the grip, the guard and the
// pommel keep the make's own colours, since they are what tells one island's sword from another's (its fittings' knotwork and filigree, the
// builder's textures, are kept since S2189: wpnFitMat). The fist's run is the kit's: the guard 5 cm
// over the fist's middle, the grip its make's length down from there, not pared. Only on the new look (the builder's bundle); otherwise false
// S2195 — a rusted sword by its make (a skeleton's) is drawn matte, fittings and all, as wpnBuild's own pieces are (rust: no part on metal)
const SWORD_FIT={yG1:.052,kx:.062};
function wpnSword(L,col,make,steel,rust){if(typeof HB==='undefined'||!HB.swordParts||!HB.SWORDS||!HB.SWORDS[make])return false;
  const K0=HB.SWORDS[make],P=HB.swordParts({},make,{yG1:SWORD_FIT.yG1,yG0:SWORD_FIT.yG1-K0.grip,rIn:null,kx:SWORD_FIT.kx}),fit=new THREE.Color(...K0.fit),grip=new THREE.Color(...K0.gripCol),dark=new THREE.Color(.08,.07,.07);
  for(const m of P.parts){m.updateMatrix();const n=m.name,metal=n!=='swordGrip'&&n!=='swordRunes',c=n==='swordBlade'?col('metal',steel):n==='swordGrip'?grip:n==='swordRunes'?dark:col('metal',fit.getHex());
    const M=Array.isArray(m.material)?m.material:null,G=m.geometry;
    if(!M){L.push([G,metal&&!rust?wpnFitMat(m.material):'matte',c,m.matrix.clone()]);continue;}
    for(const gr of G.groups){const sub=new THREE.BufferGeometry();for(const a in G.attributes)sub.setAttribute(a,G.attributes[a]);sub.setIndex(new THREE.BufferAttribute(G.index.array.slice(gr.start,gr.start+gr.count),1));
      L.push([sub,rust?'matte':wpnFitMat(M[gr.materialIndex]),c,m.matrix.clone()]);}}
  return true;}
// S2189 — the fittings' work in the hand (owed from S2119; the kit's fitTex, S2100): a guard, collar or pommel the kit cuts with knotwork
// or filigree keeps its texture here, as one more weapon material per pattern (`fit:knotBand`, `fit:knotRing`, `fit:filiBand`,
// `fit:filiRing`): the metal's own, vertex-coloured, with the kit's canvas as colour and bump. The canvas is read raw (no sRGB decode: the
// game's output is linear, so the ground keeps the kit's 0.66 as it shows on the builder page). A plain fitting stays `metal`
function wpnFitMat(mt){const k=mt&&mt.map&&mt.name;if(!k)return'metal';const key='fit:'+k;if(WPN_MAT[key])return key;
  const t=new THREE.Texture(mt.map.image);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;
  const w=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.7,roughness:.34,map:t,bumpMap:t,bumpScale:mt.bumpScale||2.4});w.name=key;w.userData.fitMetal=true;WPN_MAT[key]=w;return key;}
function buildWeapon(kind,opts){opts=opts||{};const t=opts.tint;const key=kind+(opts.rust?'|rust':'')+(t?'|'+[t.metal,t.guard,t.wood,t.glow,t.face].join(','):'');let parts=WPN_GEO.get(key);if(!parts){parts=wpnBuild(kind,!!opts.rust,t);WPN_GEO.set(key,parts);}
  const G=new THREE.Group();G.name='weapon:'+kind;G.userData.wpn=kind;for(const p of parts){const m=new THREE.Mesh(p.geo,WPN_MAT[p.mat]);m.castShadow=false;G.add(m);}return G;}
// S2129 — the foes' swords by island (Michael's B on #1425): a foe's sword takes the make of the island it stands on (a gate's or a fort's
// by its portal, isleHere), the arming sword in the Gatelands, the Norse in the Mark, in Aurenne the takouba (1 in 2), the falchion or the
// flyssa from the genome's own stream, as an item's is. The genome's `wpn` stays 'sword' (the rules read it); only the kit's piece changes.
function foeIsle(x,z){let isle='gatelands';try{isle=(typeof activeZoneId!=='undefined'&&activeZoneId==='world'&&typeof isleAt==='function')?isleAt(x,z):typeof isleHere==='function'?(isleHere()||'gatelands'):'gatelands';}catch(e){}return isle||'gatelands';}
// S2178 — a foe's spear head is its island's too (L7, OG-028; S918's SPEAR_HEADS): the Mark's winged head, Aurenne's long head, else the leaf
function foeSpearHead(x,z){const isle=foeIsle(x,z);return isle==='mark'?'winged':isle==='aurenne'?'long':'leaf';}
function foeSwordMake(g,x,z){const isle=foeIsle(x,z);
  if(isle==='aurenne'){const r=pRng((g.seed|0)+31)();return r<.5?'takouba':r<.75?'falchion':'flyssa';}return isle==='mark'?'norse':'arming';}
function foeWpnKit(g){const m=g&&g.wpn==='sword'&&g.swordMake;return m&&window.OG_LOOK==='new'&&typeof HB!=='undefined'&&HB.SWORDS&&HB.SWORDS[m]?'sword:'+m:g.wpn;}
const FOE_DRESS={
  'Bandit':        {cloth:0x4a3a2a,hat:'hood',wpn:['sword','axe'],shield:'round',shieldP:.35}, // S226 — armed from the weapon kit (wpn), a shield at shieldP
  'Bandit Archer': {cloth:0x3a4a2a,hat:'hood',wpn:'bow'},
  'Highwayman':    {cloth:0x2a2a30,hat:'brim',wpn:['sword','axe']},
  'Deserter':      {cloth:0x5a5a4a,hat:'helm',wpn:['mace','spear'],shield:'kite',kit:{head:3,chest:3}},
  'Cultist':       {cloth:0x3a1414,hat:'hood',wpn:'dagger'},
  'Rogue Mage':    {cloth:0x2a2a5a,hat:'hood',wpn:'staff'},
  'Pirate':        {cloth:0x3a2a2a,hat:'kerchief',wpn:'cutlass'},
  'Bandit Captain':{cloth:0x3a2418,hat:'helm',wpn:'sword',kit:{head:3,chest:1,hands:1}}, // S175 — the shield on the left shoulder; tickPeople holds the guard
  'Skeleton':      {skel:true}, // S172 — the bones on the people's own skeleton: it walks, runs and strikes as they do
  'Hollowed':      {dead:true,skin:0x8a8478,cloth:0x46423a,hat:'none',gear:null}, // S173 — the risen dead
  'Ghoul':         {dead:true,ghoul:true,skin:0x6a7a5a,cloth:0x34362a,hat:'none',gear:null},
  'Ash Wight':     {dead:true,skin:0x5a5450,cloth:0x24201e,hat:'helm',gear:'spear',kit:{head:3,chest:3,legs:3},rust:0x4a3e34},
  'Wraith':        {dead:true,wraith:true,skin:0x5e6c84,cloth:0x3a4458,hat:'hood',gear:null}, // S176 — robed, pale, see-through, gliding
  'Phantom':       {dead:true,wraith:true,phantom:true,skin:0x8a9ac8,cloth:0x2e3a78,hat:'none',gear:null}, // S212 — the dungeon's lesser ghost: bare-headed, bluer, fainter
  'Goblin':        {goblin:true,cloth:0x5a4a32,wpn:'dagger'}, // S184 — the folklore goblin (Michael's A): green, big-headed, long ears, ragged hide; S535 — a rusted knife, not a cane
  'Goblin Slinger':{goblin:true,cloth:0x4e4430,gear:null},
  'Marsh Hag':     {hag:true,cloth:0x3a4a2a,hat:'hood',gear:'stick'}, // S216 — the fen's witch, a lair's mistress: an old woman in bog rags, hooded, a crooked staff
  'Shieldbearer':  {cloth:0x3a3e4a,hat:'helm',wpn:'mace',kit:{head:4,chest:4,hands:3,legs:3}}, // S199 — the dungeon's shield wall: a person, the shield on the left arm as the captain's
  'Kobold Thief':  {kobold:true,cloth:0x4a3a2a,hat:'hood',gear:'hammer',wpn:'mattock'}, // S196 — the dungeon's kobold, on the same body
  'Kobold':        {kobold:true,cloth:0x6a3a22,hat:'hood',gear:'hammer',wpn:'mattock'}, // S184 — the old mine-sprite (Michael's B): bearded, hooded, a mattock
  // S208 — the trolls on the people's body (Michael's answer on Session 201: as shown, a hammer for the cane): heavy, stooped,
  // tusked, in a hide tunic, carrying a maul; the hide by where they live
  'Cave Troll':    {troll:true,skin:0x6e7a5c,skin2:0x5a664c,hair:0x3a3e30,eye:0xd0a020,cloth:0x4e4030,gear:'maul'},
  'Forest Troll':  {troll:true,skin:0x5a6e40,skin2:0x4a5a34,hair:0x2e3420,eye:0xd8b030,cloth:0x4a3a26,gear:'maul'},
  'Gargoyle':      {gargoyle:true,skin:0x77746c,eye:0xff5020}, // S210 — a winged stone figure that sleeps as a statue, crouched, until you come close
  'Golem':         {golem:true,skin:0x7c776e,rune:0x6ab0ff}, // S209 — dressed stone on the people's bones, a blue rune-light in the seams
  'Frost Troll':   {troll:true,skin:0xaebac2,skin2:0x96a4ae,hair:0xe0e4e8,eye:0x70b0ff,cloth:0x5a5048,gear:'maul'},
  // S221 — the Ogre (Michael's answer on Session 214: as shown): the people's body grown huge and fat, bald and ruddy,
  // sometimes bearded, in a leather kilt, carrying a knotted tree-limb club
  'Ogre':          {ogre:true,cloth:0x6a5034,gear:'club',wpn:'greatclub'} /* S1386 — the weapon kit's greatclub, held by the builder's fist on the new look */
};
// S1709 — `arm` ({wpn, shield}), when a caller passes it, is the weapon in the foe's fist instead of its dress's roll, and the shield
// is the caller's too (none unless named). A spear is the gear kit's, built with the body: the driver's shaft, the thrust (FOE_THRUST)
// and on the new look the builder's spear (hbFoeGenome), so foeRearm, which swaps a kit weapon after the build, cannot give one.
function buildFoe(type,x,z,genome,eyeCol,arm){
  let g=genome;
  if(g&&!g.hbKey&&hbOn()){const m=/^Hand (.+:hand:\d+)$/.exec(g.name||'');if(m)hbPrep(g,m[1]+':Deckhand');} /* S1941 — a merchantman's hand is keyed for the builder's body */
  if(!g){const dr=FOE_DRESS[type]||FOE_DRESS.Bandit;const def={name:type+' '+Math.round(x)+','+Math.round(z),role:'villager',bCol:dr.cloth||0x3a3a3a};
    g=personGenome(def,{key:'foe'});g.hat=dr.hat||'none';g.gear=dr.gear;g.cloak=false;g.dress=false;g.apron=null;g.extras=[];
    g.legs=new THREE.Color(0x2a2218);g.sleeve=new THREE.Color(dr.cloth||0x3a3a3a).multiplyScalar(.8);
    if(dr.goblin){const r=pRng(g.seed+7);g.goblin=true;g.skin=new THREE.Color(0x7a9a4a).lerp(new THREE.Color(0x5a7a3a),r());g.head=1.32;g.build=.92;g.height*=.88;g.armK=1.22;g.brow=[1.5,.35];g.nose=[1.7,1.5];g.beard='none';g.age='adult';g.ruddy=false;g.freckles=false;
      g.style=r()<.5?'shaggy':'buzz';g.hair=new THREE.Color(0x2a2016);g.eye=new THREE.Color(0xd8b030);g.cloth=new THREE.Color(dr.cloth);g.sleeve=new THREE.Color(dr.cloth).multiplyScalar(.8);g.legs=new THREE.Color(0x3a2e20);g.boot=new THREE.Color(0x2a2016);}
    if(dr.kobold){g.style='buzz';g.head=1.25;g.build=1.05;g.age='elder';g.beard='long';g.hair=new THREE.Color(0x8a8a82);g.skin=new THREE.Color(0xb08a6a);g.nose=[1.5,1.4];g.height=Math.min(g.height,.86);
      g.cloth=new THREE.Color(dr.cloth);g.sleeve=new THREE.Color(dr.cloth).multiplyScalar(.85);g.legs=new THREE.Color(0x3a3028);}
    if(dr.troll){const r=pRng(g.seed+11);g.troll=true;g.skin=new THREE.Color(dr.skin).lerp(new THREE.Color(dr.skin2),r());g.height=1;g.build=1.75;g.head=1.15;g.age='elder';g.beard='none';g.hat='none';
      g.style=r()<.5?'buzz':'shaggy';g.hair=new THREE.Color(dr.hair);g.nose=[2.2,1.8];g.ears=1.3;g.eye=new THREE.Color(dr.eye);g.ruddy=false;g.freckles=false;g.female=false;
      g.cloth=new THREE.Color(dr.cloth);g.sleeve=g.skin.clone();g.legs=g.skin.clone().multiplyScalar(.9);g.boot=g.skin.clone().multiplyScalar(.7);g.bodyScale=[1.15,1,1.1];}
    if(dr.ogre){const r=pRng(g.seed+13);g.ogre=true;g.skin=new THREE.Color(0xb88a68).lerp(new THREE.Color(0x9a7050),r());g.height=1;g.build=1.95;g.head=1.1;g.style='thin';g.hair=new THREE.Color(0x3a2a1a);
      g.beard=r()<.5?'short':'none';g.nose=[2.3,1.7];g.ears=1.5;g.eye=new THREE.Color(0x6a4a20);g.ruddy=true;g.freckles=false;g.female=false;g.age='adult';g.hat='none';
      g.cloth=new THREE.Color(dr.cloth);g.sleeve=g.skin.clone();g.legs=g.skin.clone().multiplyScalar(.92);g.boot=new THREE.Color(0x3a2a1a);g.bodyScale=[1.2,1,1.25];}
    if(dr.hag){g.female=true;g.age='elder';g.beard='none';g.style='straight';g.hair=new THREE.Color(0x8a8a78);g.skin.lerp(new THREE.Color(0x9aa078),.35);g.nose=[1.8,1.7];g.ruddy=false;g.freckles=false;
      g.dress=true;g.cloak=true;g.cloth=new THREE.Color(dr.cloth);g.sleeve=new THREE.Color(dr.cloth).multiplyScalar(.8);g.trim=new THREE.Color(0x2a3020);g.legs=new THREE.Color(0x2a2a20);g.boot=new THREE.Color(0x1e1a14);g.eye=new THREE.Color(0xc8c060);}
    if(dr.gargoyle){const r=pRng(g.seed+17);g.gargoyle=true;g.skin=new THREE.Color(dr.skin).multiplyScalar(.94+r()*.1);g.height=.95;g.build=1.05;g.head=1.1;g.style='buzz';g.hair=g.skin.clone().multiplyScalar(.8);
      g.cloth=g.skin.clone().multiplyScalar(.9);g.sleeve=g.skin.clone();g.legs=g.skin.clone();g.boot=g.skin.clone().multiplyScalar(.8);g.trim=g.skin.clone().multiplyScalar(.75);g.eye=new THREE.Color(dr.eye);
      g.nose=[1.4,1.1];g.ears=1.4;g.beard='none';g.hat='none';g.gear=null;g.ruddy=false;g.freckles=false;g.female=false;g.age='elder';g.tattoo=false;}
    if(dr.golem){g.golem=true;g.skin=new THREE.Color(dr.skin);g.build=1.5;g.height=1;g.gear=null;g.hat='none';g.female=false;g.rune=dr.rune;}
    if(dr.skel){g.skel=true;g.skin=new THREE.Color(0xd8d0b8);g.gear=(g.seed&1)?'spear':'stick';g.build=1;g.height*=.98;}
    // the risen dead (S173): the living genome gone grey, in rags, stooped (the elder's stoop), the eyes lit
    if(dr.dead){g.dead=true;if(dr.ghoul)g.ghoul=true;g.skin.lerp(new THREE.Color(dr.skin),.75);g.hair.lerp(new THREE.Color(0x5a5a52),.55);g.age='elder';g.ruddy=false;g.freckles=false;
      g.cloth=new THREE.Color(dr.cloth);g.sleeve=new THREE.Color(dr.cloth).multiplyScalar(.75);g.boot=new THREE.Color(0x1e1a16);if(eyeCol!=null)g.eye=new THREE.Color(eyeCol);}
    // S403 — the helmed foes in the armour kit (Michael's B on #94), each as his story dresses him, by tier (MATERIALS):
    // the Deserter his old army's Iron mail and nasal helm; the Bandit Captain looted pieces, Wooden lamellar and vambraces
    // under an Iron helm; the Shieldbearer Steel plate over Iron mail sleeves and greaves; the Ash Wight Iron mail rusted
    // nearly black, as the dead's blades are. The kit's helm takes the bowl helm's place; the boots stay the foe's own.
    if(dr.kit&&typeof MATERIALS!=='undefined'){const k=dr.kit,pc=t=>{if(!t)return null;const m=MATERIALS[t-1];return {tier:t,fam:AR_FAM[t],sig:null,metal:dr.rust!=null?dr.rust:m.blade,guard:m.guard,glow:null};};
      g.eq=Object.assign({amulet:false,quiver:false},g.eq||{},{armour:{head:pc(k.head),chest:pc(k.chest),hands:pc(k.hands),legs:pc(k.legs),feet:null}});g.hat='none';}
    // a wraith: a long robe to the ground under a cloak and hood, the feet lost in it; it glides (tickPeople)
    if(dr.wraith){g.wraith=true;g.dress=true;g.cloak=true;g.beard='none';g.style='buzz';g.brow=[1.2,.25];g.legs=new THREE.Color(dr.cloth).multiplyScalar(.6);g.boot=g.legs.clone();g.trim=new THREE.Color(dr.cloth).multiplyScalar(.7);g.hair.set(0x2a2e38);
      g.armK=1.25;g.hollow=!dr.phantom;} // S555 — arms a quarter longer for the claws' reach; the wraith's hood is hollow, the phantom keeps its face
    if(dr.phantom){g.phantom=true;g.style='straight';g.hair.set(0x9aa4c4);}
    // S226 — a weapon from the kit by what the foe is (a spear stays the gear kit's); a skeleton's club becomes a rusted sword
    if(dr.wpn||(arm&&arm.wpn)){const r=pRng(g.seed+23);let w=dr.wpn?(Array.isArray(dr.wpn)?dr.wpn[Math.floor(r()*dr.wpn.length)]:dr.wpn):null;
      if(arm&&arm.wpn)w=arm.wpn;
      if(w==='spear'){g.gear='spear';g.wpn=null;}else{g.wpn=w;g.gear=w==='bow'?null:'kit';}
      if(arm&&arm.wpn)g.shieldKit=arm.shield||null;else if(dr.shield&&r()<(dr.shieldP==null?1:dr.shieldP))g.shieldKit=dr.shield;}
    if(g.skel&&g.gear==='stick'){g.gear='kit';g.wpn='sword';}}
  const rig=buildPerson(g,{lazyHi:true});rig.foe=true;rig.mesh.material=PEOPLE_MAT.clone();
  // S226 — the kit's weapon in the fist (the bow in the left hand), a shield on the left forearm; the dead's are rusted
  // S520 — the kit is built with its edge (and an axe's bit) along x, which held in the fist put the flat towards the foe's target
  // and the edge to the side (Michael, the inspector: the bandit's axe turned the wrong way, the cultist's sword sideways): a
  // quarter turn about the shaft puts the edge forward. The bow was drawn belly-out; a half turn puts its back to the target.
  // S2129 — a foe's sword is its island's (#1425 B, the foes' half): the make by where it stands (foeSwordMake), the kit's blade on the new look
  if(g.wpn==='sword'&&!g.swordMake)g.swordMake=foeSwordMake(g,x,z);
  if(g.gear==='spear'&&!g.spearHead)g.spearHead=foeSpearHead(x,z);
  if(g.wpn){const wk=foeWpnKit(g),w=buildWeapon(wk,{rust:!!(g.skel||g.dead||g.goblin)});if(g.wpn==='bow'){w.position.set(0,-.05,.01);w.rotation.y=Math.PI;rig.B.wrL.add(w);}else{w.rotation.y=Math.PI/2;rig.B.gear.add(w);}wpnTrue(wk,w,rig.root);rig.weapon=w;}
  if(g.shieldKit){const sh=buildWeapon(g.shieldKit);sh.position.set(.07,-.05,.02);sh.scale.setScalar(.9);rig.B.elL.add(sh);rig.shieldKit=sh;}
  if(g.wraith){const m=rig.mesh.material;m.transparent=true;m.opacity=g.phantom?.5:.68;rig.mesh.castShadow=false;}
  // a golem's rune-light: a slit for eyes and an X cut in the chest, unlit, on the head and spine bones
  if(g.golem){const rm=new THREE.MeshBasicMaterial({color:g.rune||0x6ab0ff});const hang=(b,w,h,x,y,z,rz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.02),rm);m.position.set(x,y,z);m.rotation.z=rz||0;b.add(m);return m;};
    rig.runes=[hang(rig.B.head,.15,.026,0,.11,.126),hang(rig.B.spine,.022,.3,0,.2,.175,.6),hang(rig.B.spine,.022,.3,0,.2,.175,-.6)];}
  // a skeleton's eyes burn in its sockets (the enemy's eye colour), one small unlit mesh on the head
  if(g.gargoyle){rig.w.idle=0;rig.w.crouch=1;rig.fold=1;eyeCol=0xff5020;}
  // S555 — the darkness under a wraith's hood (Michael's B on #158): an unlit, opaque mesh of its own on the head bone, filling the
  // hood (a dark part baked into the see-through body let the head show through it), and in it two narrow slanted slits of the
  // wraith's eye colour with a faint halo. rig.hollow is the three meshes.
  if(g.hollow){const hs=g.head,ec=eyeCol!=null?eyeCol:0xa0e0ff,hb=rig.B.head;
    const dk=new THREE.Mesh(new THREE.SphereGeometry(.16*hs,16,12),new THREE.MeshBasicMaterial({color:0x06070b}));dk.position.set(0,.12,-.005);dk.scale.set(g.jaw,1.05,1);hb.add(dk);
    const sg=new THREE.BufferGeometry(),P=[],I=[];[-1,1].forEach(sd=>{const g1=new THREE.SphereGeometry(.013,8,4),a=g1.attributes.position.array,ix=g1.index.array,n0=P.length/3,cz=Math.cos(sd*.3),sz=Math.sin(sd*.3);
      for(let i=0;i<a.length;i+=3){const x=a[i]*1.7,y=a[i+1]*.32,z=a[i+2]*.5;P.push(sd*.036*hs+x*cz-y*sz,.128+x*sz+y*cz,.156*hs+z);}for(let i=0;i<ix.length;i++)I.push(ix[i]+n0);g1.dispose();});
    sg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));sg.setIndex(I);const sl=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:ec}));hb.add(sl);
    const ha=new THREE.Mesh(new THREE.SphereGeometry(.055*hs,10,6),new THREE.MeshBasicMaterial({color:ec,transparent:true,opacity:.1,depthWrite:false,blending:THREE.AdditiveBlending}));ha.position.set(0,.128,.16*hs);ha.scale.set(1.35,.42,.3);hb.add(ha);
    rig.hollow=[dk,sl,ha];}
  if((g.skel||g.dead||g.gargoyle)&&eyeCol!=null&&!g.hollow){const at=g.skel?[[.028,.09,.066],[-.028,.09,.066]]:rig.eyes;const P=[],I=[];for(const [ex,ey,ez] of at){const g1=new THREE.SphereGeometry(g.skel?.011:.008,6,4),a=g1.attributes.position.array,ix=g1.index.array,n0=P.length/3;for(let i=0;i<a.length;i+=3)P.push(a[i]+ex,a[i+1]+ey,a[i+2]+ez);for(let i=0;i<ix.length;i++)I.push(ix[i]+n0);g1.dispose();}
    const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));eg.setIndex(I);rig.eyeGlow=new THREE.Mesh(eg,new THREE.MeshBasicMaterial({color:eyeCol}));rig.B.head.add(rig.eyeGlow);}
  if(g.skel&&typeof hcOn==='function'&&hcOn()){rig.hcKind=hcSkelKind(g.gear==='spear'?'Skeleton (spear)':'Skeleton');HC_RIGS.add(rig);} /* S1878 — in an Uisce gate the drowned skeleton (OG-018) */ /* S1867 — in a failing gate the failing skeleton (OG-073) */ /* S1356 (F4) — the Skeleton wears the creature kit's skeleton on this driver (34-creatures.js, hcTick) */
  if(g.goblin&&typeof hcOn==='function'&&hcOn()){rig.hcKind=g.wpn?'Goblin':'Goblin Slinger';HC_RIGS.add(rig);} /* S1364 (F4) — and the goblins the kit's goblin, the knife's or the slinger's empty hands */
  if(g.troll&&typeof hcOn==='function'&&hcOn()&&HC_KINDS[type]){rig.hcKind=hcTrollKind(type);HC_RIGS.add(rig);} /* S1877 — in a Tine, Uisce or Cloch gate the cave troll its school's (OG-018, OG-088) */ /* S1378 (F4) — the trolls the kit's troll, with its maul, in their kind's hide */
  if(g.golem&&typeof hcOn==='function'&&hcOn()){rig.hcKind=hcFailing()?'Golem (failing)':'Golem';HC_RIGS.add(rig);} /* S1868 — in a failing gate the failing golem (OG-073) */ /* S1371 (F4) — the Golem the kit's golem, its eyes rune-lit */
  if(g.wraith&&typeof hcOn==='function'&&hcOn()){rig.hcKind=g.phantom?'Phantom':hcFailing()?'Wraith (failing)':'Wraith';HC_RIGS.add(rig);} /* S1866 — in a failing gate the failing wraith (OG-073) */ /* S1429 (F4) — the Wraith and the Phantom the kit's, floating legless with their claws (hcPose takes off the driver's stance) */
  if(g.gargoyle&&typeof hcOn==='function'&&hcOn()){rig.hcKind=hcGargKind();HC_RIGS.add(rig);} /* S2082 — by its gate, hcGargKind */ /* S1872 — in a failing gate the failing gargoyle (OG-073) */ /* S1375 (F4) — the Gargoyle the kit's gargoyle, its stone wings folded by its fold (hcGarg) */
  if(hbOn()&&hbFoeOk(type,genome,g)){rig.hbFoe=type;if(g.hbKey)rig.hbG=HB_GENOMES.get(g.hbKey);HB_RIGS.add(rig);} /* S1201 (F4) — a human foe wears the builder's body too, its genome rolled at its first attach, by its id */
  return rig;
}
function buildNPCMesh(def,opts){
  opts=opts||{};if(def._twin)opts=Object.assign({},opts,{key:(opts.key||'')+'#'+def._twin}); // S248 — a second Cathal in Dunmore is another man
  if(def.roadfolk!=null)opts=Object.assign({},opts,{key:(opts.key||'')+'#road:'+def.roadfolk}); // S2291 — one of the road's people is not the namesake at home (a rider was Hearthwick's guard Cormac, spear and all)
  const key=(def.name||'')+'|'+(opts.key||'');
  // the same name in the same place is the same person, behind the counter as in the street
  let g=def.name&&!def.authored?PEOPLE_GENOMES.get(key):null;
  if(!g){g=personGenome(def,opts);if(def.name)PEOPLE_GENOMES.set(key,g);}
  if(def.authored&&def.name)g.castOk=true;
  if(def.rider)g.rider=true; /* S2291 — the road's rider: both hands at the reins, so stripped as the carter is */
  if(def.carter)g.carter=true; /* S2282 — a handcart's pusher: stripped of what is held and of a cloak by hbGenome */
  if(def.bearer)g.bearer=def.bearer; /* S2273 — a bier's bearer (the road's mourners): stripped and in mourning by hbGenome */
  if(hbOn()&&!opts.noBuilder&&!g.hbKey){const pw=hbPowerOf(def,g);if(pw){g.power=pw;g.gear=HB_POWER[pw].staff?'stick':null;}}
  if(hbOn()&&!opts.noBuilder&&!g.hbKey&&!g.power){const gh=hbGuildOf(def);if(gh){g.guildHead=gh;g.gear=gh==='m'?'stick':null;}} /* S2329 (#1658 B) — a guild's head: the Archmage's driver holds the staff */ /* S2260 (#1566 B) — the town's head dressed by office; the driver holds a staff or nothing (a Mark captain's guard spear dropped) */
  if(hbOn()&&!opts.noBuilder)hbPrep(g,(opts.key||'')+':'+(def.name||def.role||'?')); /* S1195 (F4) — the builder's genome, keyed by place and name */
  let gb=g,G=g.hbKey&&hbOn()?HB_GENOMES.get(g.hbKey):null;
  if(G){const W=hbSeasonDress(g,G);if(W!==G&&W.dress.coat&&!(G.dress||{}).coat){gb=Object.assign({},g,{cloth:new THREE.Color(...W.dress.coat)});gb.sleeve=gb.cloth.clone().multiplyScalar(.9);}if(W!==G&&!G.cast)hbDriverHead(gb=gb===g?Object.assign({},g):gb,W.dress||{});G=W;} /* S2332 — a winter coat's hood up on the stand-in too */ /* S1763 — the distant copy in the coat's colour */
  const rig=buildPerson(gb);if(G){rig.hbG=G;HB_RIGS.add(rig);rig.mesh.visible=false;rig.hbHid=true;} /* S2661 — not seen until hbTick has looked: no frame of the old body near (hbTick) */
  return rig.root;
}
// ── poses: joint -> [x,y,z] rotations, plus the height of the hips ──
// S187 — the legs a quarter longer (Michael, playtest s162: the legs read short, the torso long). LEGK scales the thigh and
// shin, DL is what that adds under the hips, and BODY scales the whole figure back so a person stands as tall as before
// (buildPerson's root): the head and trunk come out 8% smaller, the legs 15% longer, of the same height.
const PW={JOINTS:['hips','spine','neck','head','shL','elL','wrL','shR','elR','wrR','thL','knL','anL','thR','knR','anR'],LEGK:1.4,FOOT:.07,HIPJ:.02,DUTY:.62};
PW.L1=.2*PW.LEGK;PW.L2=.19*PW.LEGK;PW.DL=.38*(PW.LEGK-1);PW.STRIDE=.16*PW.LEGK;PW.HIPS=.47+PW.DL;PW.BODY=1.225/(1.225+PW.DL);
PW.GREET=false; // S185 — townsfolk no longer wave as you walk up (tickPeople)
PW.cycle=2*PW.STRIDE/PW.DUTY; // ground covered per stride cycle, in figure units
function pwZero(){const p={};PW.JOINTS.forEach(j=>p[j]=[0,0,0]);p.sway=0;p.hipsY=0;return p;}
const pwClamp=x=>Math.max(-1,Math.min(1,x));
// two-bone IK in the leg's plane: the thigh and knee angles that put the ankle at (z, y) from the hip joint
function pwIK(z,y){const L1=PW.L1,L2=PW.L2,h=-y;const d=Math.min(Math.hypot(z,h),L1+L2-1e-4);
  const k=Math.PI-Math.acos(pwClamp((L1*L1+L2*L2-d*d)/(2*L1*L2)));const b=Math.acos(pwClamp((L1*L1+d*d-L2*L2)/(2*L1*d)));return [Math.atan2(-z,h)-b,k];}
function pwReach(th,kn){return PW.L1*Math.cos(th)+PW.L2*Math.cos(th+kn)+PW.FOOT;}
function pwHold(p,swing,gear){const bend=gear==='stick'?-.45:-1.2;p.shR=[-.12+swing,0,-.1];p.elR=[bend,0,0];p.wrR=[0,0,0];}
function pwIdle(t,o){const p=pwZero();const b=Math.sin(t*1.7),w=Math.sin(t*.37),old=o.elder?1:0;
  p.spine=[.02*b-.01+.13*old,0,.015*w];p.hips=[0,.04*w,-.02*w];p.neck=[-.01*b-.08*old,.35*Math.sin(t*.23)*Math.sin(t*.11+1),0];p.head=[.03*Math.sin(t*.29)-.04*old,0,.02*w];
  p.shL=[.02*b,0,.07+.01*b];p.shR=[.02*b,0,-.07-.01*b];p.elL=[-.12,0,0];p.elR=[-.12,0,0];p.wrL=[0,0,.05];p.wrR=[0,0,-.05];
  p.thL=[-.03,0,.02*w+.02];p.thR=[.03,0,.02*w-.02];p.knL=[.06+.04*Math.max(0,w)+.06*old,0,0];p.knR=[.06+.04*Math.max(0,-w)+.06*old,0,0];
  p.anL=[-.03,0,-.02];p.anR=[-.03,0,.02];p.sway=.012*w;
  if(o.goblin){p.thL=[-.62,0,.16+.02*w];p.thR=[-.62,0,-.16+.02*w];p.knL=[1.2+.05*Math.max(0,w),0,0];p.knR=[1.2+.05*Math.max(0,-w),0,0];p.anL=[-.58,0,-.16];p.anR=[-.58,0,.16];}
  p.hipsY=Math.max(pwReach(p.thL[0],p.knL[0]),pwReach(p.thR[0],p.knR[0]))+PW.HIPJ;
  if(o.goblin)pwGoblin(p,b*.05);
  if(o.wraith)pwWraith(p,t);
  if(o.stoop>0)pwStoop(p,o.stoop);
  if(o.holds)pwHold(p,.02*b,o.gear);return p;}
// S1779 — stooped under a low deck (her crew in a hold): o.stoop is the share of the body's height to lose at the crown. The back bends
// forward up to 0.55 rad (the trunk above the hips is about 0.6 of the figure's units, so that alone lowers the crown by up to 0.09),
// the neck and head tip back to keep the eyes ahead, and the knees bend for the rest (up to 0.15), the feet staying flat
function pwStoop(p,s){const D=s*1.225/PW.BODY,a=Math.min(.55,Math.acos(Math.max(-1,1-D/.6))),dh=Math.min(.15,Math.max(0,D-.6*(1-Math.cos(a))));
  p.spine[0]+=a;p.neck[0]-=a*.45;p.head[0]-=a*.35;p.shL[0]-=a*.6;p.shR[0]-=a*.6;
  if(dh>0){const [th,kn]=pwIK(.03,-(PW.L1+PW.L2-dh));p.thL[0]+=th;p.thR[0]+=th;p.knL[0]+=kn;p.knR[0]+=kn;p.anL[0]-=th+kn;p.anR[0]-=th+kn;p.hipsY-=dh;}}
// A stride: each foot is planted for DUTY of it, sliding back under the body at a steady speed, then swings
// forward on an eased arc. The two feet overlap on the ground, so something is always carrying the body.
// S534 — a ghoul's limp (Michael, the inspector: "Their walk should probably have a limp as well / be more zombie-like"):
// o.limp is the bad leg's side (1 the left, -1 the right). That leg swings stiff and low, its toe scuffing the ground, the
// hip on its side hitched to clear it; standing on it the knee gives and the body drops and lurches over it.
function pwWalk(ph,o){const p=pwZero();const S=PW.STRIDE,D=PW.DUTY,phL=ph%1,phR=(phL+.5)%1,a=Math.PI*2*phL;
  p.hipsY=PW.FOOT+PW.HIPJ+(.352-.01*Math.cos(2*a))*PW.LEGK; // the hip joint's height over the foot, scaled with the leg
  const c=Math.cos(a),s=Math.sin(a);
  p.hips=[0,-.07*c,.025*s];
  if(o.goblin)p.hipsY-=.075*PW.LEGK; // S535 — a goblin walks crouched, the knees well bent
  const lim=o.limp||0,fb=lim>0?phL:phR,bs=fb<D?Math.sin(Math.PI*fb/D):0,bw=fb<D?0:Math.sin(Math.PI*(fb-D)/(1-D));
  if(lim){p.hipsY-=.045*PW.LEGK*bs;p.hips[2]+=lim*(.07*bw-.03*bs);}
  // the pelvis turns and tips as it walks, which carries each hip joint fore and aft: the leg aims from where
  // the joint actually is, so the planted foot stays put and the joint moves around it
  const foot=(f,sd)=>{let z,lift=0,toe=0;
    if(f<D){z=S-2*S*(f/D);}else{const u=(f-D)/(1-D),e=u*u*(3-2*u);z=-S+2*S*e;lift=.055*PW.LEGK*Math.sin(Math.PI*u);toe=.3*Math.sin(Math.PI*Math.min(1,u*1.4));
      if(sd===lim){lift=.008*PW.LEGK*Math.sin(Math.PI*u);toe=-.3*Math.sin(Math.PI*u);}} // the bad leg drags, its toe down
    const x0=sd*.085;const r=pwIK(z+x0*Math.sin(p.hips[1]),PW.FOOT+lift-(p.hipsY-PW.HIPJ)-x0*Math.sin(p.hips[2]));return [r[0],r[1],-(r[0]+r[1])+toe];};
  const L=foot(phL,1),Rr=foot(phR,-1);
  // the pelvis sways and tips sideways over the standing foot; the thighs aim across so the feet stay put
  p.sway=.014*s+(lim?lim*.022*bs:0);const Lz=p.hipsY-PW.HIPJ-PW.FOOT,lat=-(p.sway+Lz*Math.sin(p.hips[2]))/Lz;
  p.thL=[L[0],-p.hips[1],.02+lat];p.knL=[L[1],0,0];p.anL=[L[2],0,0];p.thR=[Rr[0],-p.hips[1],-.02+lat];p.knR=[Rr[1],0,0];p.anR=[Rr[2],0,0];
  p.spine=[.07,.11*c,-.02*s];p.neck=[-.05,-.04*c,0];p.head=[-.02,0,-.01*s];
  p.shL=[.32*c,0,.09];p.shR=[-.32*c,0,-.09];
  p.elL=[-.24-.2*Math.max(0,-Math.cos(a-.6)),0,0];p.elR=[-.24-.2*Math.max(0,Math.cos(a-.6)),0,0];
  p.wrL=[-.08,0,.05];p.wrR=[-.08,0,-.05];
  if(lim)pwShamble(p,c,s,lim,bs);
  if(o.goblin){pwGoblin(p,.3*c);p.thL[2]+=.1;p.thR[2]-=.1;p.anL[2]-=.1;p.anR[2]+=.1;}
  if(o.wraith)pwWraith(p,ph*6.28); // the game never walks a wraith (tickPeople); the inspector's walk shows it reaching as it glides
  if(o.holds){pwHold(p,-.08*c,o.gear);if(o.hoe)pwHoeCarry(p);else if(o.staff)pwStaffWalk(p,phL);}return p;}
// S1977 (L1, OG-001/OG-065: the old who walk leaning on a staff; owed since Session 1130) — a staff in the right fist goes down with the
// left foot and stays where it went down while that foot carries the body, then swings on with it, as a stick is used: the right
// upper arm follows the left foot's way under the body (PW.STAFF.REACH, the shoulder to the staff's foot in figure units) and the trunk
// leans forward onto it. The builder's body plants the foot exactly (hbStaffWalk); this is the swing that brings it near
PW.STAFF={REACH:1.19,LEAN:.06};
/* S2529 (S2517's and S2522's owed note: "a shouldered carry on the move would be truer to life") — on the new look a farmer walking
   carries the hoe on the right shoulder: the upper arm a little forward, the elbow bent so the fist comes up in front of the chest, and
   the hoe turned in it (hbHoeCarry for the builder's, pwHoeGear for the far driver's own) so the haft runs from the fist up over the
   shoulder and the blade hangs behind. Standing, the hoe is planted as before; the pose's blend carries the arm between the two */
PW.HOE={SH:-.1,ABD:-.04,EL:-1.05,UP:.06,IN:-.03,BACK:0,FOOT:.16};
/* a long cloak with no cape holds the staff's arm under it (hbCloakArms), so that farmer plants the hoe as before */
function hoeCarries(D){return !!(D&&D.staff&&D.staffMake==='hoe'&&!(D.cloak&&!D.cape));}
function pwHoeCarry(p){p.shR=[PW.HOE.SH,0,PW.HOE.ABD];p.elR=[PW.HOE.EL,0,0];p.wrR=[0,0,0];}
function pwStaffWalk(p,f){const S=PW.STRIDE,D=PW.DUTY;let z;if(f<D)z=S-2*S*(f/D);else{const u=(f-D)/(1-D);z=-S+2*S*u*u*(3-2*u);}
  p.shR[0]=-.12-Math.asin(pwClamp(z/PW.STAFF.REACH));p.spine[0]+=PW.STAFF.LEAN;}
// S535 — a goblin (Michael, the inspector: "Looks a bit too friendly/humanoid", distort and contort it): crouched and hunched,
// the head thrust forward on the neck so the face stays up, the long arms hanging wide and swinging (sw)
function pwGoblin(p,sw){p.spine[0]+=.38;p.neck[0]-=.32;p.head[0]-=.06;
  p.shL=[-.18+sw,0,.22];p.shR=[-.18-sw,0,-.22];p.elL=[-.4,0,0];p.elR=[-.4,0,0];p.wrL=[.2,0,.1];p.wrR=[.2,0,-.1];}
// S555 — a wraith's hunting stance (Michael's B on #158): hunched, the head low and thrust forward with the hood's dark turned up
// at you, both clawed arms reaching out at chest height, the elbows a little bent, the claws flexing. It is its idle, and a
// wraith takes no other (tickPeople). A blow (attackPose) swings the right arm from here; rig.wraithArm is its rest.
function pwWraith(p,t){const b=Math.sin(t*1.3),f=Math.sin(t*2.1);p.spine=[.42+.03*b,0,p.spine[2]];p.neck=[.22,0,0];p.head=[-.42+.03*b,0,0];
  p.shL=[-1.8+.07*b,0,.08];p.shR=[-1.74-.07*b,0,-.08];p.elL=[-.3,0,.04];p.elR=[-.3,0,-.04];p.wrL=[.28+.12*f,0,0];p.wrR=[.28-.12*f,0,0];}
// the ghoul's trunk and arms over its limp: hunched forward, lurching over the bad leg as it takes the weight, the head
// lolling to that side, the arms hanging forward and swinging little, the bad side's lower and slacker
function pwShamble(p,c,s,lim,bs){p.spine=[.3+.06*bs,.05*c,-lim*(.05+.1*bs)];p.neck=[.12,-.03*c,-lim*.12];p.head=[.1,0,-lim*(.14+.06*bs)];
  const q=lim>0?['shL','elL','wrL','shR','elR','wrR']:['shR','elR','wrR','shL','elL','wrL'],sg=lim>0?1:-1;
  p[q[0]]=[-.2+.08*c*sg,0,.05*sg];p[q[1]]=[-.1,0,0];p[q[2]]=[.15,0,.05*sg];
  p[q[3]]=[-.45-.1*c*sg,0,-.08*sg];p[q[4]]=[-.5,0,0];p[q[5]]=[.25,0,-.05*sg];}
// A run (S162): each foot is down for only a third of the stride, so both are off the ground between steps. The
// body sits lowest over the standing foot and rises through the flight; the heel kicks up behind as the leg swings
// through, the trunk leans in, and the arms pump bent. Past PW.RUN.on figure-heights a second (a person is about a
// unit tall) the gait blends from the walk into this; back under PW.RUN.off.
PW.RUN={STRIDE:.25*PW.LEGK,DUTY:.33,HIPS:PW.FOOT+PW.HIPJ+.288*PW.LEGK,BOB:.018*PW.LEGK,LIFT:.15*PW.LEGK,on:1.4,off:1.15};
// S2561 — the run stood up. Its stance was ±STRIDE about the hip, a sprinter's ±0.64 leg lengths, and the pelvis sat low enough (HIPS .493,
// 74% of the leg's reach; the walk's is 98%) for the foot to be reached at both ends: the builder's bodies ran 23 cm lower than they stood,
// knees near 90° through the stance. A runner lands nearer under the hip than he pushes off behind it, and pushes off with the heel up,
// pivoting on the ball of the foot. So the stance runs from FRONT ahead of the hip to BACK behind it, the heel rises about the ball (BALL
// ahead of the ankle) only as far as the leg needs to reach (pwHeel), and the pelvis rides at HIPS, with a deeper bob at the stance's middle.
// STRIDE is kept as half the stance's length for whatever reads it; the cycle (ground a stride covers) is the stance over the duty.
Object.assign(PW.RUN,{FRONT:.157*PW.LEGK,BACK:.243*PW.LEGK,DUTY:.3,HIPS:PW.FOOT+PW.HIPJ+.354*PW.LEGK,BOB:.025*PW.LEGK,BALL:.11,HEEL:.75,SWP:.65});
// S2566 — and out of its crouch. S2561's pelvis still sank to 0.551 at the stance's middle, the knee bent 64° there (a runner's is about 40–45°),
// and the swing brought the thigh 59° forward with the knee folded 120°: the bent-kneed run S2561's pictures showed. The bob is now the
// body's own over the standing leg: it sinks BOB from the touch-down to the stance's middle and rises back by the push-off (a half sine
// over the stance), then flies over a half sine BOB*flight/duty high, so its rate carries on through both joins. Touch-down is at HIPS,
// not above it, so the pelvis rides higher (HIPS .605) with the landing still flat. The foot lands nearer under the hip (FRONT .16),
// pushes off a little nearer (BACK .32), and is down a little less of the stride (DUTY .26), which keeps the cycle (1.85, was 1.87).
// The swing lifts the ankle less (LIFT .15, was .21) and earlier, behind the hip (SWP .45: the heel leads, the knee does not climb).
// At the stance's middle the knee is 46°, at touch-down 21°; through the swing the thigh comes 40° forward and the knee folds 88°.
Object.assign(PW.RUN,{FRONT:.16,BACK:.32,DUTY:.26,HIPS:.605,BOB:.015,LIFT:.15,SWP:.45});
PW.RUN.STRIDE=(PW.RUN.FRONT+PW.RUN.BACK)/2;
// S880 (F2a) — people grew 1.44 times (07-scale.js) and the world's speeds did not, so the pace at which one breaks into a run is
// kept in metres a second: the thresholds are divided by the growth (1.4 and 1.15 of the old root scale, about 1.25 and 1.0 m/s)
PW.RUN.on/=SCALE.PEOPLE.gatelander.m/SCALE.PERSON_MODEL;PW.RUN.off/=SCALE.PEOPLE.gatelander.m/SCALE.PERSON_MODEL;
PW.RUN.cycle=2*PW.RUN.STRIDE/PW.RUN.DUTY;
// the heel's rise about the ball (radians, foot toe-down) that brings the ankle within the leg's reach of the hip joint: the ankle at
// (z, y) from the hip joint with the foot flat; none when it is already in reach. Returns [heel, z', y'], the ankle where the heel puts it.
function pwHeel(z,y){const L=(PW.L1+PW.L2)*.995,B=PW.RUN.BALL,F=PW.FOOT,at=h=>{const c=Math.cos(h),s=Math.sin(h);return [z+B*(1-c)+F*s,y+B*s+F*(c-1)];};
  if(Math.hypot(z,y)<=L)return [0,z,y];let lo=0,hi=PW.RUN.HEEL;const r0=at(hi);if(Math.hypot(r0[0],r0[1])>L)return [hi,r0[0],r0[1]];
  for(let i=0;i<14;i++){const m=(lo+hi)/2,r=at(m);if(Math.hypot(r[0],r[1])>L)lo=m;else hi=m;}const r=at(hi);return [hi,r[0],r[1]];}
function pwRun(ph,o){const p=pwZero();const R=PW.RUN,S=R.STRIDE,D=R.DUTY,phL=ph%1,phR=(phL+.5)%1,a=Math.PI*2*phL;
  /* S2566 — the stance's sink and the flight's rise, see PW.RUN */const q=phL%.5,Fl=.5-D;p.hipsY=R.HIPS+(q<D?-R.BOB*Math.sin(Math.PI*q/D):R.BOB*Fl/D*Math.sin(Math.PI*(q-D)/Fl))-(o.goblin?.06*PW.LEGK:0);
  const c=Math.cos(a),s=Math.sin(a);
  p.hips=[0,-.09*c,.02*s];
  const Fr=R.FRONT,Bk=R.BACK;p.reach=0;
  const foot=(f,sd)=>{let z,lift=0,toe=0;
    if(f<D){z=Fr-(Fr+Bk)*(f/D);}else{const u=(f-D)/(1-D),e=u*u*(3-2*u);z=-Bk+(Fr+Bk)*e;lift=R.LIFT*Math.sin(Math.PI*Math.pow(u,R.SWP));toe=.45*Math.sin(Math.PI*Math.min(1,u*1.3));}
    const x0=sd*.085,hl=pwHeel(z+x0*Math.sin(p.hips[1]),PW.FOOT+lift-(p.hipsY-PW.HIPJ)-x0*Math.sin(p.hips[2]));
    p.reach=Math.max(p.reach,Math.hypot(hl[1],hl[2])/(PW.L1+PW.L2));if(f<D)p[sd>0?'heelL':'heelR']=hl[0];
    const r=pwIK(hl[1],hl[2]);return [r[0],r[1],-(r[0]+r[1])+Math.max(toe,hl[0])];};
  const L=foot(phL,1),Rr=foot(phR,-1);
  p.sway=.008*s;const Lz=p.hipsY-PW.HIPJ-PW.FOOT,lat=-(p.sway+Lz*Math.sin(p.hips[2]))/Lz;
  // the thighs turn back against the pelvis's twist (their Euler order is YXZ), so a planted foot is not dragged sideways
  p.thL=[L[0],-p.hips[1],.01+lat];p.knL=[L[1],0,0];p.anL=[L[2],0,0];p.thR=[Rr[0],-p.hips[1],-.01+lat];p.knR=[Rr[1],0,0];p.anR=[Rr[2],0,0];
  p.spine=[.2,.15*c,-.015*s];p.neck=[-.14,-.08*c,0];p.head=[-.04,0,-.01*s];
  p.shL=[.6*c,0,.12];p.shR=[-.6*c,0,-.12];
  p.elL=[-1.2-.3*Math.max(0,-Math.cos(a-.4)),0,0];p.elR=[-1.2-.3*Math.max(0,Math.cos(a-.4)),0,0];
  p.wrL=[-.1,0,.1];p.wrR=[-.1,0,-.1];
  if(o.goblin){p.spine[0]+=.25;p.neck[0]-=.25;p.thL[2]+=.08;p.thR[2]-=.08;}
  if(o.holds){pwHold(p,-.15*c,o.gear);if(o.hoe)pwHoeCarry(p);}return p;}
// the ground one stride cycle covers, for a mix of walk and run
function pwCycle(w){const a=w.walk||0,b=w.run||0;return a+b>.001?(a*PW.cycle+b*PW.RUN.cycle)/(a+b):PW.cycle;}
function pwWave(t,o){const p=pwIdle(t,o);const w=Math.sin(t*7.5);
  if(o.holds){p.shL=[-.25,0,2.35];p.elL=[0,.2,.55-.42*w];p.wrL=[0,0,-.25*w];p.neck=[0,.18,0];p.head=[.04,0,.08];p.spine=[p.spine[0],.06,-.03];}
  else{p.shR=[-.25,0,-2.35];p.elR=[0,-.2,-.55+.42*w];p.wrR=[0,0,.25*w];p.neck=[0,-.18,0];p.head=[.04,0,-.08];p.spine=[p.spine[0],-.06,.03];}
  return p;}
// the pose options a rig walks and stands with; a ghoul limps on the leg its seed picks (S534); a farmer's hoe on the builder's body is walked as a staff (S2517)
function pwOpts(rig){const g=rig.g,hd=rig.hbG&&rig.hbG.dress,st=(g.gear==='stick'||g.gear==='hoe'&&!!rig.hbG)&&(!rig.hbG||!!(hd&&hd.staff));return {holds:rig.holds,gear:st?'stick':g.gear,staff:st,hoe:g.gear==='hoe'&&hbOn()&&(!rig.hbG||hoeCarries(hd)),elder:g.age==='elder',limp:g.ghoul?((g.seed>>>0)%2?1:-1):0,goblin:!!g.goblin,wraith:!!g.wraith,stoop:rig.stoop||0,sit:rig.sit||null,ride:rig.ride||null,play:rig.play||null,bear:rig.bear||0,push:rig.push||0};}
// blend toward the chosen motion over about a third of a second
// S210 — a crouch on the haunches, leaning forward with the head up, the hands down by the feet: the gargoyle's statue pose
function pwCrouch(t,o){const p=pwZero();const h=.2,z=.07;const [th,kn]=pwIK(z,-h);
  p.thL=[th,0,.12];p.thR=[th,0,-.12];p.knL=[kn,0,0];p.knR=[kn,0,0];p.anL=[-(th+kn)+.05,0,-.08];p.anR=[-(th+kn)+.05,0,.08];
  p.spine=[.6,0,0];p.neck=[-.35,0,0];p.head=[-.3,0,0];p.shL=[-.75,0,.18];p.shR=[-.75,0,-.18];p.elL=[-.35,0,0];p.elR=[-.35,0,0];p.wrL=[.3,0,0];p.wrR=[.3,0,0];
  p.hipsY=h+PW.FOOT+PW.HIPJ;return p;}
// S2916 — cowering (foes and bosses B, the break below ground: a broken pack's survivor "runs to the reachable cell farthest from you and
// cowers there, killable, no blow"; Michael's A on #2253). Down on its haunches, the knees apart, the trunk curled over them and the head
// down; the left hand clasped to the nape, its elbow forward by the face, and the right fist drawn in under the chin, the weapon's point to the floor (tickPeople); it shakes.
// Set by the rules with e._cower (the systems builder's break); a look only, blended in and out as any mode.
const PW_COWER={h:.3,z:.05,spine:.85,neck:.35,head:.3,shL:[-2.5,0,-.4],elL:-2.4,shR:[-.85,0,-.3],elR:-1.75,shake:23,amp:.025,tip:2.35};
function pwCower(t,o){const p=pwZero(),C=PW_COWER,[th,kn]=pwIK(C.z,-C.h),q=Math.sin(t*C.shake)*C.amp;
  p.thL=[th,0,.3];p.thR=[th,0,-.3];p.knL=[kn,0,0];p.knR=[kn,0,0];p.anL=[-(th+kn),0,-.12];p.anR=[-(th+kn),0,.12];
  p.spine=[C.spine+q,0,0];p.neck=[C.neck,0,0];p.head=[C.head,0,0];
  p.shL=[C.shL[0]+q,C.shL[1],C.shL[2]];p.elL=[C.elL,0,0];p.wrL=[.2,0,0];p.shR=[C.shR[0]-q,C.shR[1],C.shR[2]];p.elR=[C.elR,0,0];p.wrR=[0,0,0];
  p.hipsY=C.h+PW.FOOT+PW.HIPJ;return p;}
// S752 — asleep in bed (the look half of Michael's A on #240): on the left side, the knees drawn up, the under arm bent with
// its hand by the pillow, the upper arm laid forward over the hip; nothing moves but a slow breath. personLie turns the body.
function pwSleep(t,o){const p=pwZero();const br=Math.sin(t*1.2);
  p.spine=[.24+.02*br,0,0];p.neck=[.14,0,0];p.head=[.08,0,0];
  p.shL=[-1.3,0,.08];p.elL=[-1.6,0,0];p.wrL=[.25,0,0];p.shR=[-.6+.015*br,0,-.04];p.elR=[-.75,0,0];p.wrR=[.15,0,0];
  p.thL=[-1.0,0,.05];p.knL=[1.3,0,0];p.anL=[.35,0,0];p.thR=[-1.2,0,-.03];p.knR=[1.55,0,0];p.anR=[.35,0,0];
  p.hipsY=PW.HIPS;return p;}
// S2197 — seated on a bench (the ring's watchers, arenas L; Michael's B on #914): the thighs level, the shins straight down, the feet
// flat. o.sit = {v, look, c}: v 0 sits up with the hands on the thighs, 1 leans in with the forearms on the knees; look turns the
// head and neck toward the fight (radians, the body's own yaw); c (0 to 1) throws the right fist up, a shout for a blow landed.
function pwSit(t,o){const p=pwZero(),S=o.sit||{},br=Math.sin(t*1.3),c=S.c||0,lk=S.look||0;
  p.thL=[-1.45,0,.12];p.thR=[-1.45,0,-.12];p.knL=[1.6,0,0];p.knR=[1.6,0,0];p.anL=[-.15,0,-.06];p.anR=[-.15,0,.06];
  if(S.v===1){p.spine=[.48+.015*br,0,0];p.neck=[-.22,0,0];p.head=[-.22,0,0];p.shL=[-1.0,0,.1];p.elL=[-1.25,0,0];p.wrL=[.25,0,0];p.shR=[-1.0,0,-.1];p.elR=[-1.25,0,0];p.wrR=[.25,0,0];}
  else{p.spine=[.1+.015*br,0,0];p.neck=[-.03,0,0];p.head=[0,0,0];p.shL=[-.6,0,.14];p.elL=[-.6,0,0];p.wrL=[.1,0,0];p.shR=[-.6,0,-.14];p.elR=[-.6,0,0];p.wrR=[.1,0,0];}
  p.neck[1]=lk*.4;p.head[1]=lk*.6;
  if(c>0){const r=p.shR,e=p.elR;p.shR=[r[0]+(-2.75-r[0])*c,0,r[2]+(-.3-r[2])*c];p.elR=[e[0]+(-.35-e[0])*c,0,0];p.spine[0]-=.12*c;p.head[0]-=.25*c;}
  p.hipsY=PW.L2+PW.FOOT+PW.HIPJ;return p;}
// S2289 — astride a horse (#1587 B's rider; the systems builder's S2275 sat him on the bench pose, the shins hanging straight down through
// the horse's shoulder and the seat 0.3 m inside its back). The thighs open 0.4 and turn out 0.7 round the pelvis's upright, pitched
// 0.85 forward, the knees bent 1.15: at a rider's 1.24 the knee stands 0.35 m out from the spine at 1.32 m, the ankle 0.32 out at 1.0,
// both clear of the barrel (0.22–0.26 m a side, measured on the kit's horse). The hands are low and forward at the reins over the withers,
// the back upright and giving to the horse's stride. o.ride.hy (figure units) puts the hips on the saddle: set each frame by rideTick.
/* S3142 — the seat's legs (the thigh, knee and ankle, the left; the right mirrored). S2289's opened the thighs so wide that the knees stood
   25 cm off a Gatelands horse's barrel and the boots 20 cm off its sides, a rider astride a barrel twice the horse's width (seen front on,
   riding's jump). Fitted on your body astride the kit's Gatelands horse: the knee's joint 7 cm off the hide beside it (the saddle's flap
   and the leg between), the shin down the barrel 6 cm off it at its nearest, the foot under the seat with its toe level and a little out.
   The fjord horse, the mule, the reindeer and the camel take the same seat, none with a leg inside its hide */
const RIDE_LEG={th:[-.55,.64,.07],kn:[.87,0,0],an:[-.41,0,-.15]};
function pwRide(t,o){const p=pwZero(),R=o.ride||{},br=Math.sin(t*1.3),bob=R.bob||0;
  const L=RIDE_LEG;p.thL=L.th.slice();p.thR=[L.th[0],-L.th[1],-L.th[2]];p.knL=L.kn.slice();p.knR=L.kn.slice();p.anL=L.an.slice();p.anR=[L.an[0],-L.an[1],-L.an[2]];
  p.spine=[.06+.015*br-.25*bob,0,0];p.neck=[-.04+.2*bob,0,0];p.head=[0,0,0];
  // S2291: the hands together at the reins, a fist's breadth either side of the withers' line (the builder's palms ±0.11 m, 0.39 m before the hips,
  // 0.3 m over the seat); the upper arms turned in, where S2289's held them out at ±0.29, as a staff or a spear had them
  p.shL=[-.25,-.3,-.2];p.elL=[-1.05,0,0];p.wrL=[.1,0,0];p.shR=[-.25,.3,.2];p.elR=[-1.05,0,0];p.wrR=[.1,0,0];
  p.hipsY=R.hy||(PW.L2+PW.FOOT+PW.HIPJ);return p;}
// the seat on a horse: the hips' joint RIDE.pad over the back, the back RIDE.back over the horse's feet at its build (scaled by the driver's
// root), riding its stride (the driver's hips over their rest). rig.ride = {beast: the horse's driver rig}, set by rideMount.
const RIDE={back:1.45,at:1.6,pad:.08};
const _rideV=new THREE.Vector3();
// S2291 — the horse he rides is saddled (the kit's riding kinds, HC_KINDS' 'Riding Horse': P.saddle where his hips sit) unless its body is built
function rideMount(rig,beast){if(!rig)return;delete rig.sit;rig.ride={beast:beast||null,hy:0,bob:0};for(const k in rig.w)rig.w[k]=0;rig.w.ride=1;
  if(beast&&!beast.hc&&!beast.hcKind&&(beast.name==='Horse'||beast.name==='Grey Horse'))beast.hcKind=beast.name==='Horse'?'Riding Horse':'Grey Riding Horse';}
function rideTick(rig){const R=rig.ride,H=R.beast;rig.root.updateWorldMatrix(true,false);const s=_rideV.setFromMatrixScale(rig.root.matrixWorld).y||1;_rideV.setFromMatrixPosition(rig.root.matrixWorld);const y0=_rideV.y;
  if(!H||!H.root||!H.root.parent){R.hy=PW.L2+PW.FOOT+PW.HIPJ;R.bob=0;return;}
  H.root.updateWorldMatrix(true,false);const k=_rideV.setFromMatrixScale(H.root.matrixWorld).y||RIDE.at;_rideV.setFromMatrixPosition(H.root.matrixWorld);
  const bob=H.B&&H.B.hips&&H.k?(H.B.hips.position.y-wolfHipY(H.k))*k:0;R.bob+=(bob-R.bob)*.5;
  R.hy=(_rideV.y+(R.back!=null?R.back:RIDE.back*k/RIDE.at)+R.bob+RIDE.pad-y0)/s;} /* S2992 — R.back: a beast's own back in metres (your own mount's kinds, TP_RIDE_BACK) */
/* S2300 — a rider's skirt (the tunic's, a coat's or mail's) sits on the saddle. The pack weights a skirt to the thighs, and pwRide swings
   them forward and out, so its back panel came up with the backs of the thighs and stood out behind him over the cantle as a flat shelf
   (S2291's road-tack-back.jpg). Once he is posed astride (and his horse's body built), each point of the skirt is re-seated on the pelvis
   alone, where it should be drawn: in front and at the sides where the thighs carry it now (the ride's legs do not move), behind him as
   it hangs standing (pelvis-only, its own rest), blended between by the point's angle round the hips (HB_RIDE_SKIRT.back to .side), and
   anything under the top of what the horse has there (the saddle, the hide) laid on it, .clear over it. The skinIndex and skinWeight are
   the pack's, shared by every body (CLAUDE.md), so they are replaced, not written; the position and normal are the garment's own. Then
   the middle level is baked again from the seated skirt. Once per rider. */
const HB_RIDE_SKIRT={re:/^(skirt|coatSkirt|mailSkirt)$/,back:100*Math.PI/180,side:150*Math.PI/180,legClear:.025,clear:.008,cell:.015,d0:-.03,d1:.02,rounds:8,smooth:3,lam:.5,pin:.03,capA:2.6,capB:2.7,cap:0,capPass:6,alt:10,vent:{w:.04,top:-.05,ang:.8,a0:.35,a1:1.2}};
/* S2374 — the vent (the critic, 17 Nov: from behind, the skirt over the croup read as a saddle-cloth). A riding tunic is slit behind as well
   as before (S2300's parting over the horn), so its back does not lie across the horse's croup as one sheet: the triangles of the skirt's
   back middle (within vent.w of the middle, from the hem to vent.top under the hip joints) are left out, and each half's hanging place is
   turned round the hips away from the middle, vent.ang at the hem and nothing at the vent's top, most at the back (vent.a0 rad round the
   hips) and none past vent.a1, so the two halves fall either side of the cantle and the saddle shows between them. */
function hbRideSkirt(rig){const H=rig.hb,R=rig.ride,G=R&&R.beast;if(!H||H.rideSkirt)return;
  if(G&&G.root&&!G.hc&&!G.hcFail)return; /* the horse's own body first: the skirt is laid on its saddle */
  H.rideSkirt=true;const P=H.P,sk=P.skeleton,by=P.byName,ip=sk.bones.indexOf(by.root),C=HB_RIDE_SKIRT;if(ip<0)return;
  const list=[];P.root.traverse(o=>{if(o.isSkinnedMesh&&C.re.test(o.name))list.push(o);});if(!list.length)return;
  H.root.updateMatrixWorld(true);const v=new THREE.Vector3(),w=new THREE.Vector3(),Mp=new THREE.Matrix4().multiplyMatrices(by.root.matrixWorld,sk.boneInverses[ip]),Mi=Mp.clone().invert();
  /* what the horse has under him: the top of its saddle and hide on a grid in its root's frame, round the seat */
  let F=null,Gi=null,Gm=null;if(G&&G.hc){G.root.updateWorldMatrix(true,false);Gm=G.root.matrixWorld;Gi=Gm.clone().invert();by.root.getWorldPosition(v).applyMatrix4(Gi);
    const cx=v.x,cz=v.z,ext=.45,n=Math.ceil(2*ext/C.cell),top=new Float32Array(n*n).fill(-1e9);
    G.root.traverse(o=>{if(!o.isSkinnedMesh||!(o.name===''||o.name==='hide'))return;const pa=o.geometry.attributes.position,seen=new Uint8Array(pa.count),ix=o.geometry.index;
      for(let q=0;q<(ix?ix.count:pa.count);q++){const i=ix?ix.getX(q):q;if(seen[i])continue;seen[i]=1;w.fromBufferAttribute(pa,i);o.applyBoneTransform(i,w);if(o.bindMode!=='detached'||!o.bindMatrix.equals(_hbIdM))w.applyMatrix4(o.matrixWorld);w.applyMatrix4(Gi);
        const a=Math.floor((w.x-cx+ext)/C.cell),b=Math.floor((w.z-cz+ext)/C.cell);if(a<0||b<0||a>=n||b>=n)continue;const k=a*n+b;if(w.y>top[k])top[k]=w.y;}});
    F=(x,z)=>{const a=Math.floor((x-cx+ext)/C.cell),b=Math.floor((z-cz+ext)/C.cell);if(a<0||b<0||a>=n||b>=n)return -1e9;return top[a*n+b];};}
  /* the hips' middle in the body's rest (bind) frame, and its forward: the angle round it is read there */
  const hl=by['upperleg01.L'],hr=by['upperleg01.R'],bL=new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(hl)].clone().invert()),bR=new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(hr)].clone().invert());
  const mid=bL.clone().add(bR).multiplyScalar(.5),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  /* the thighs as he sits: each one's axis from the hip joint to the knee, and how far its flesh (or the trousers over it) reaches from
     the axis at twelve steps along it; a point that hangs inside one is pushed out to it */
  const legs=[];for(const s of ['L','R']){const a=by['upperleg01.'+s].getWorldPosition(new THREE.Vector3()),b=by['lowerleg01.'+s].getWorldPosition(new THREE.Vector3()),d=b.clone().sub(a),len=d.length();d.divideScalar(len);
    const own=new Set(['upperleg01.'+s,'upperleg02.'+s].map(n=>sk.bones.indexOf(by[n]))),r=new Float32Array(12);
    P.root.traverse(o=>{if(!o.isSkinnedMesh||!/^(|body|trousers)$/.test(o.name))return;const pa=o.geometry.attributes.position,si=o.geometry.attributes.skinIndex,sw=o.geometry.attributes.skinWeight,ids=new Set(o.geometry.index?o.geometry.index.array:[]);
      for(const i of ids){let k=0;for(let c=0;c<4;c++)if(own.has(si.getComponent(i,c)))k+=sw.getComponent(i,c);if(k<.5)continue;w.fromBufferAttribute(pa,i);o.applyBoneTransform(i,w);
        const t=w.clone().sub(a).dot(d)/len;if(t<0||t>=1)continue;const q=Math.floor(t*12),rr=w.clone().sub(a).addScaledVector(d,-t*len).length();if(rr>r[q])r[q]=rr;}});
    legs.push({a,d,len,r});}
  /* S2311 — how far a point is inside a thigh (its radius there plus legClear, less its distance from the axis; under 0 outside), and a point
     inside pushed out along the side its lap place lies on (lp, which the thigh carries round itself): the old push went straight out from the
     axis, so two neighbours either side of it were thrown to opposite sides of the thigh, 0.2 to 0.3 m apart (the seam's tear, #1652) */
  const _u=new THREE.Vector3(),_e=new THREE.Vector3(),_x=new THREE.Vector3(),legAt=(L,q,o)=>{o.copy(q).sub(L.a);const t=o.dot(L.d)/L.len;if(t<0||t>=1)return 0;const r=L.r[Math.floor(t*12)];if(!r)return 0;o.addScaledVector(L.d,-t*L.len);return r+C.legClear;};
  const inLegs=q=>{let b=-1;for(const L of legs){const R=legAt(L,q,_u);if(R)b=Math.max(b,R-_u.length());}return b;};
  const outOfLegs=(q,lp)=>{for(const L of legs){const R=legAt(L,q,_u);if(!R||_u.length()>=R)continue;_e.copy(lp).sub(L.a);_e.addScaledVector(L.d,-_e.dot(L.d));const el=_e.length();if(el<1e-5)continue;_e.divideScalar(el);
      const c=_u.dot(_e),ax=_x.copy(_u).addScaledVector(_e,-c).length(),need=Math.sqrt(Math.max(0,R*R-ax*ax));if(c<need)q.addScaledVector(_e,need-c);}return q;};
  /* S2316 — a point's place hanging from the pelvis pushed straight out of the thighs (S2300's), and the hips' middle: how far that place
     reaches out from the hips across the ground is the cap on the hanging part's reach below */
  const outRad=q=>{for(const L of legs){const R=legAt(L,q,_u);if(!R)continue;const rr=_u.length();if(rr<R&&rr>1e-5)q.addScaledVector(_u,(R-rr)/rr);}return q;};
  const hw=legs[0].a.clone().add(legs[1].a).multiplyScalar(.5),hReach=(x,z)=>Math.hypot(x-hw.x,z-hw.z);
  const kScale=new THREE.Vector3().setFromMatrixScale(Gm||H.root.matrixWorld).y||1,clear=C.clear*(Gm?1/kScale:1);let moved=0,laid=0,ventCut=0;
  for(const o of list){const g=o.geometry,pa=g.attributes.position,sI=g.attributes.skinIndex,sW=g.attributes.skinWeight,nI=new Uint16Array(sI.count*4),nW=new Float32Array(sW.count*4);
    nI.set(sI.array);nW.set(sW.array);const N=pa.count;let ids=new Set(g.index?g.index.array:[]);
    const Vt=C.vent&&g.index?(()=>{let y0=1e9;for(const i of ids)y0=Math.min(y0,pa.getY(i));const yt=mid.y+C.vent.top,ia=g.index.array,keep=[];if(yt<=y0+.02)return null;
      for(let t=0;t<ia.length;t+=3){let cx=0,cy=0,cz=0;for(let e=0;e<3;e++){cx+=pa.getX(ia[t+e]);cy+=pa.getY(ia[t+e]);cz+=pa.getZ(ia[t+e]);}
        if(cz/3<mid.z&&Math.abs(cx/3-mid.x)<C.vent.w&&cy/3<yt)continue;keep.push(ia[t],ia[t+1],ia[t+2]);}
      g.setIndex(keep);ids=new Set(keep);ventCut+=(ia.length-keep.length)/3;return {y0,yt};})():null;
    const vTurn=(q,th)=>{if(!Vt||q.y>=Vt.yt)return th;const dx=q.x-mid.x,dz=q.z-mid.z,r=Math.hypot(dx,dz),d=C.vent.ang*Math.min(1,(Vt.yt-q.y)/(Vt.yt-Vt.y0))*(1-ss(C.vent.a0,C.vent.a1,th));
      if(d<1e-4||r<1e-4)return th;const t2=th+d;q.x=mid.x+Math.sign(dx||1)*r*Math.sin(t2);q.z=mid.z-r*Math.cos(t2);return t2;};
    /* S2311 — the seam (#1652). Each point (welded at the shell's seams) goes to its lap place where the thighs carry it, or its rest place
       hanging from the pelvis, by its angle round the hips as before, and now also to its lap place wherever its rest place would be inside a
       thigh (the lap place is on the thigh's surface). Then the moves are smoothed over the cloth (the mean of the neighbours', smooth passes,
       the waistband's top pin held) and anything inside a thigh pushed out to the lap's side, rounds times, so the lap's part and the hanging
       part meet without tearing: edges at most 0.10 m and 2.8 times their rest length (were 0.30 m and 5.6 times) */
    const rep=new Int32Array(N).fill(-1),weld=new Map(),R0=new Float32Array(N*3),LP=new Float32Array(N*3),Dv=new Float32Array(N*3),TH=new Float32Array(N),HG=new Float32Array(N),U=[];let top=-1e9;
    for(const i of ids){v.fromBufferAttribute(pa,i);const k=Math.round(v.x*2e3)+','+Math.round(v.y*2e3)+','+Math.round(v.z*2e3);if(!weld.has(k)){weld.set(k,i);U.push(i);}rep[i]=weld.get(k);if(rep[i]!==i)continue;
      const th=vTurn(v,Math.atan2(Math.abs(v.x-mid.x),-(v.z-mid.z))),rv=v.clone().applyMatrix4(Mp);w.copy(v);o.applyBoneTransform(i,w);
      const f=(1-ss(C.back,C.side,th))*(1-ss(C.d0,C.d1,inLegs(rv)));R0.set([rv.x,rv.y,rv.z],i*3);LP.set([w.x,w.y,w.z],i*3);w.lerp(rv,f);Dv.set([w.x-rv.x,w.y-rv.y,w.z-rv.z],i*3);if(rv.y>top)top=rv.y;
      TH[i]=th;outRad(w.copy(rv));HG[i]=hReach(w.x,w.z);}
    const nb=new Map(),ix=g.index.array;for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const a=rep[ix[t+e]],b=rep[ix[t+(e+1)%3]];if(a===b)continue;
      for(const [p,q] of [[a,b],[b,a]]){if(R0[p*3+1]>top-C.pin)continue;let z=nb.get(p);if(!z)nb.set(p,z=new Set());z.add(q);}}
    const fr=[...nb].map(([p,z])=>[p,[...z]]),nD=new Float32Array(N*3),lp=new THREE.Vector3();
    for(let r=0;r<C.rounds;r++){for(let it=0;it<C.smooth;it++){nD.set(Dv);for(const [p,q] of fr)for(let c=0;c<3;c++){let x=0;for(const j of q)x+=Dv[j*3+c];nD[p*3+c]=Dv[p*3+c]*(1-C.lam)+C.lam*x/q.length;}Dv.set(nD);}
      for(const p of U){w.set(R0[p*3]+Dv[p*3],R0[p*3+1]+Dv[p*3+1],R0[p*3+2]+Dv[p*3+2]);outOfLegs(w,lp.fromArray(LP,p*3));Dv.set([w.x-R0[p*3],w.y-R0[p*3+1],w.z-R0[p*3+2]],p*3);}}
    /* S2316 — the bell (#1652). The push along the lap's side closed the seam, but the side hem then followed the lap's own swing out, 0.37 to
       0.42 m a side behind the hips. So the part under capB round the hips (149°) has its reach across the ground capped at its S2300 hanging
       place's (cap over it), fading to none at capB from capA; then, alt times, whatever the cap left inside a thigh is pushed out to the lap's
       side again, the moves smoothed, and capped again; last, every such point pushed clear. Offline, on the road rider: longest edge 0.098 m
       (2.3 times its rest; S2311 0.100), none over 0.10, 0.284 m a side behind the hips (S2311 0.425, S2300 0.248), no point inside a thigh */
    const sm=k=>{for(let it=0;it<k;it++){nD.set(Dv);for(const [p,q] of fr)for(let c=0;c<3;c++){let x=0;for(const j of q)x+=Dv[j*3+c];nD[p*3+c]=Dv[p*3+c]*(1-C.lam)+C.lam*x/q.length;}Dv.set(nD);}};
    const cap=()=>{for(const p of U){const wg=1-ss(C.capA,C.capB,TH[p]);if(!wg)continue;const x=R0[p*3]+Dv[p*3],z=R0[p*3+2]+Dv[p*3+2],r=hReach(x,z),lim=HG[p]+C.cap;if(r<=lim)continue;
      const k=1-wg*(1-lim/r);Dv[p*3]=hw.x+(x-hw.x)*k-R0[p*3];Dv[p*3+2]=hw.z+(z-hw.z)*k-R0[p*3+2];}};
    const clearLegs=all=>{for(const p of U){if(TH[p]>C.capB)continue;w.set(R0[p*3]+Dv[p*3],R0[p*3+1]+Dv[p*3+1],R0[p*3+2]+Dv[p*3+2]);if(!all&&inLegs(w)<=0)continue;
      outOfLegs(w,lp.fromArray(LP,p*3));Dv.set([w.x-R0[p*3],w.y-R0[p*3+1],w.z-R0[p*3+2]],p*3);}};
    for(let k=0;k<C.capPass;k++){cap();sm(2);}
    for(let k=0;k<C.alt;k++){clearLegs(false);sm(2);if(k<C.alt-1)cap();}
    clearLegs(true);
    for(const i of ids){const r=rep[i];v.fromBufferAttribute(pa,i);w.set(R0[r*3]+Dv[r*3],R0[r*3+1]+Dv[r*3+1],R0[r*3+2]+Dv[r*3+2]);
      if(F){w.applyMatrix4(Gi);const t=F(w.x,w.z)+clear;if(w.y<t){w.y=t;laid++;}w.applyMatrix4(Gm);}
      w.applyMatrix4(Mi);if(w.distanceToSquared(v)>1e-10)moved++;pa.setXYZ(i,w.x,w.y,w.z);for(let c=0;c<4;c++){nI[i*4+c]=c?0:ip;nW[i*4+c]=c?0:1;}}
    pa.needsUpdate=true;g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(nI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(nW,4));g.computeVertexNormals();}
  H.rideSkirtN={moved,laid,vent:ventCut};
  hbMidRebake(H);}
/* the middle level baked again from the full body's pieces as they are now (a skirt seated or let down again) */
function hbMidRebake(H){const P=H.P,by=P.byName;
  if(H.mid){const old=H.mid,cards=new Set();old.parent&&old.parent.remove(old);P.root.traverse(o=>{if(o.isMesh&&(HBODY.cards.test(o.name)||o.parent===by.head))cards.add(o);});
    try{const m=hbMerge(P,cards);m.geometry.boundingSphere=old.geometry.boundingSphere;m.material=old.material;m.visible=old.visible;P.root.add(m);H.mid=m;old.geometry.dispose();}catch(e){P.root.add(old);console.warn('F4: the rider\'s middle level was not baked again',e);}}}
const _hbIdM=new THREE.Matrix4();
// ═══ THE REINS (S2291; S2289's rider held nothing) ═══
// A rider's reins: one leather strap from the bit's left ring to his left fist, across between his fists in a loose bight over the withers,
// and from his right fist to the bit's right ring. The bit is on the kit horse's head bone (the corners of its mouth, from the kit's own
// headFrame: every kit bone's rest rotation is the identity, so the offset in body space is the offset in the bone's frame); the fists are
// his palms (kidPalm; the driver's wrists beyond the builder's level). One ribbon mesh of three spans under the horse's group, its points
// rewritten each frame by reinsTick in that group's frame (never world coordinates in the vertices). No reins until the horse's kit body is
// built. The saddle's and the blanket's colours are RIDE_TACK's.
const RIDE_TACK={blanket:0x5c2c22,leather:0x3c2414,w:.018,n:10,sag:[.035,.15,.035],mat:null};
const _rtv=[0,1,2,3,4,5,6].map(()=>new THREE.Vector3()),_rtm=new THREE.Matrix4();
function reinsBuild(spans){const k=spans||3,n=RIDE_TACK.n,V=k*(n+1)*2,g=new THREE.BufferGeometry(),I=[]; /* S3011 — of k spans (3 unless given) */
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(V*3),3));
  for(let sp=0;sp<k;sp++)for(let i=0;i<n;i++){const a=(sp*(n+1)+i)*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}g.setIndex(I);
  const M=RIDE_TACK.mat||(RIDE_TACK.mat=new THREE.MeshStandardMaterial({color:RIDE_TACK.leather,roughness:.7,metalness:0,side:THREE.DoubleSide}));
  const m=new THREE.Mesh(g,M);m.name='reins';m.castShadow=true;m.frustumCulled=false;m.matrixAutoUpdate=false;return m;}
// the bit's two rings, in the world: the mouth's corners on the kit head (H: the horse's driver rig, its kit body H.hc)
function reinsBit(H,L,R){const C=H&&H.hc&&H.hc.C,F=C&&C.B&&C.B.headFrame,hb=C&&C.byName&&C.byName.head;if(!F||!hb)return false;
  hb.updateWorldMatrix(true,false);
  /* S2294 — a bridled horse's reins are tied at its bit's rings (P.bridle's, in the body's space; the head bone's rest is its base, unrotated) */
  const rg=C.B.bridle&&C.B.bridle.rings;if(rg){L.copy(rg[0]).sub(F.base).applyMatrix4(hb.matrixWorld);R.copy(rg[1]).sub(F.base).applyMatrix4(hb.matrixWorld);return true;}
  for(const [o,sd] of [[L,1],[R,-1]]){o.copy(F.dir).multiplyScalar(F.len*.8).addScaledVector(F.up,-F.r*.3);o.x+=sd*F.r*.6;o.applyMatrix4(hb.matrixWorld);}return true;}
function reinsTick(D){const N=D.npc,rig=N&&N.g.userData.rig,H=rig&&rig.ride&&rig.ride.beast,G=D.beast;if(!G||!H)return;
  let m=D.reins;const L=_rtv[0],R=_rtv[1],hand=[_rtv[2],_rtv[3]];
  if(!reinsBit(H,L,R)||!bierHands(N,hand)){if(m)m.visible=false;return;}
  if(!m){m=D.reins=reinsBuild();G.add(m);}m.visible=N.g.visible!==false&&H.root.visible!==false&&!hbUnseen(N);
  reinsLay(m,G,[L,hand[0],hand[1],R]);
  D.reinsAt={L:L.clone(),R:R.clone(),hl:hand[0].clone(),hr:hand[1].clone()};}
/* S3011 — the strap laid through its spans, one between each two of pts (world points, from the bit's left ring by way of the hands to its
   right: turned into G's frame here, so the points passed are changed), each sagging by its own share (sagK, RIDE_TACK.sag unless given);
   reinsTick's own body until this session (three spans), now your own beast's reins too (tpReins, 54-thirdperson.js: five) */
function reinsLay(m,G,pts,sagK){
  G.updateMatrixWorld(true);_rtm.copy(G.matrixWorld).invert();for(const v of pts)v.applyMatrix4(_rtm);
  const n=RIDE_TACK.n,w=RIDE_TACK.w/2,P=m.geometry.attributes.position,Nn=m.geometry.attributes.normal,spans=pts.slice(1).map((b,k)=>[pts[k],b]),q=_rtv[4],t=_rtv[5],s=_rtv[6],SG=sagK||RIDE_TACK.sag;
  // G may carry a scale; the strap's width is the world's
  const gs=1/(new THREE.Vector3().setFromMatrixScale(G.matrixWorld).y||1);
  spans.forEach(([a,b],sp)=>{const sag=SG[sp]*gs;t.copy(b).sub(a).normalize();s.set(-t.z,0,t.x);if(s.lengthSq()<1e-6)s.set(1,0,0);s.normalize().multiplyScalar(w*gs);
    const nx=t.y*s.z-t.z*s.y,ny=t.z*s.x-t.x*s.z,nz=t.x*s.y-t.y*s.x,nl=Math.hypot(nx,ny,nz)||1;
    for(let i=0;i<=n;i++){const u=i/n;q.copy(a).lerp(b,u);q.y-=sag*4*u*(1-u);const k=(sp*(n+1)+i)*2;
      P.setXYZ(k,q.x-s.x,q.y-s.y,q.z-s.z);P.setXYZ(k+1,q.x+s.x,q.y+s.y,q.z+s.z);Nn.setXYZ(k,nx/nl,ny/nl,nz/nl);Nn.setXYZ(k+1,nx/nl,ny/nl,nz/nl);}});
  P.needsUpdate=true;Nn.needsUpdate=true;m.matrix.identity();m.matrixWorldNeedsUpdate=true;}
function pwBlend(rig,mode,t,ph,dt,o){const w=rig.w;const k=1-Math.exp(-dt/.11);for(const m in w)w[m]+=((m===mode?1:0)-w[m])*k;
  const out=pwZero();let tot=0;
  for(const m in w){const wm=w[m];if(wm<.001)continue;tot+=wm;const p=m==='walk'?pwWalk(ph,o):m==='run'?pwRun(ph,o):m==='wave'?pwWave(t,o):m==='crouch'?pwCrouch(t,o):m==='cower'?pwCower(t,o):m==='sleep'?pwSleep(t,o):m==='sit'?pwSit(t,o):m==='ride'?pwRide(t,o):m==='play'?pwPlay(t,o,ph):pwIdle(t,o);
    PW.JOINTS.forEach(j=>{const a=out[j],b=p[j];a[0]+=b[0]*wm;a[1]+=b[1]*wm;a[2]+=b[2]*wm;});out.sway+=p.sway*wm;out.hipsY+=p.hipsY*wm;}
  if(tot>0){PW.JOINTS.forEach(j=>{const a=out[j];a[0]/=tot;a[1]/=tot;a[2]/=tot;});out.sway/=tot;out.hipsY/=tot;}
  if(o.bear&&!w.sleep)pwBear(out,o.bear); /* S2273 — a bier's bearer: the arms on its poles, whatever the legs do */
  if(o.push&&!w.sleep)pwPush(out); /* S2282 — a handcart's pusher: the hands on its grips */
  return out;}
function pwApply(rig,P){const B=rig.B;PW.JOINTS.forEach(j=>{const r=P[j];B[j].rotation.set(r[0],r[1],r[2]);});
  B.hips.position.y=P.hipsY;B.hips.position.x=P.sway;
  // the wrist keeps a held shaft upright whatever the arm is doing
  B.gear.rotation.x=-(P.hips[0]+P.spine[0]+P.shR[0]+P.elR[0]+P.wrR[0]);B.gear.rotation.z=-(P.hips[2]+P.spine[2]+P.shR[2]+P.elR[2]+P.wrR[2]);
  if(rig.foe&&rig.weapon)foeUnderRoof(rig);}
// S1548 — the upright shaft under a dungeon's roof (QA's s1008: a lair's Ogre master, 3.45 m, held its greatclub's head 3.63–3.67 m
// up in a 3.6 m cavern). Where the weapon standing straight up from the fist would reach the rock, it tips forward, the head out
// in front of the foe, just far enough to clear it by 18 cm (a lair's master stands to 14 cm under it). The roof is the foe's own floor's (`D_CEIL`). The weapon's box is taken
// once in its own frame; its reach above the fist is read each frame from last frame's matrices, the gear bone's and the weapon's,
// in the bone's own units (the pivot does not move with the tilt, so nothing feeds back).
const _fur={inv:new THREE.Matrix4(),m:new THREE.Matrix4(),v:new THREE.Vector3()};
function foeUnderRoof(rig){const need=foeRoofNeed(rig);if(need>0)rig.B.gear.rotation.x+=need;}
/* S2898 — the turn off upright the roof asks of what the fist holds (0 when it fits, or outside a dungeon); the reach is kept (rig._wReach) */
function foeRoofNeed(rig){if(activeZoneId!=='dungeon'||typeof D_CEIL==='undefined')return 0;const e=rig.e;if(!e)return 0;
  const G=rig.B.gear,W=rig.weapon,m=G.matrixWorld.elements;
  if(!rig._wBox){const b=new THREE.Box3();W.updateMatrixWorld(true);_fur.inv.copy(W.matrixWorld).invert();
    W.traverse(o=>{if(!o.isMesh||!o.geometry)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(_fur.m.multiplyMatrices(_fur.inv,o.matrixWorld)));});
    rig._wBox=b.isEmpty()?null:b;if(!rig._wBox)return 0;}
  const B=rig._wBox,M=_fur.m.multiplyMatrices(_fur.inv.copy(G.matrixWorld).invert(),W.matrixWorld);let r=0;
  for(let k=0;k<8;k++)r=Math.max(r,_fur.v.set(k&1?B.max.x:B.min.x,k&2?B.max.y:B.min.y,k&4?B.max.z:B.min.z).applyMatrix4(M).y);
  const L=r*Math.hypot(m[4],m[5],m[6]);rig._wReach=L;if(L<=0)return 0;
  const f=D_CEIL[e.floor||1],room=(e.baseY||0)+(f?f(e.x/DCELL,e.z/DCELL):FLOOR_HEIGHT)-.18-m[13];if(room>=L)return 0;
  return Math.acos(Math.max(0,room)/L);}
// The sun's shadow pass draws every townsperson from the distant copy, whatever the range: a person's shadow is
// ~25 texels tall in the 2048 map, where the two copies cast the same shape. The renderer has already listed each
// mesh's geometry for the eye before it draws the shadows, so swapping it for the shadow pass alone costs nothing.
// (A second mesh on a shadow-only layer does not work in r128: its shadow pass tests layers against the eye's camera.)
{const _smRender=REN.shadowMap.render;
  REN.shadowMap.render=function(){const sw=[],hv=[];
    for(const rig of HB_RIGS)if(rig.hb&&!rig.mesh.visible){rig.mesh.visible=true;hv.push(rig);} // S1195 (F4) — the builder's body casts its driver's shadow
    if(PEOPLE_LOD.shadowLo)for(const rig of PEOPLE_RIGS){if(rig.geoLo&&rig.mesh.geometry===rig.geoHi){rig.mesh.geometry=rig.geoLo;sw.push(rig);}}
    if(WOLF_LOD.shadowLo)for(const rig of WOLF_RIGS){if(rig.geoLo&&rig.mesh.geometry===rig.geoHi){rig.mesh.geometry=rig.geoLo;sw.push(rig);}}
    try{return _smRender.apply(this,arguments);}finally{for(const rig of sw)rig.mesh.geometry=rig.geoHi;for(const rig of hv)rig.mesh.visible=false;}};}
// Every person in the active scene, each frame: the stride is driven by how far the figure moved, so the
// feet stay planted whatever moves it (the town's schedules, an interior amble, a legacy zone's wander).
// S267 — cloaks and hair that swing (Michael's A on Session 242: the cloak and the back hair, for everyone who wears them):
// the cloak's two bones and the back hair's are each a damped pendulum in pitch and roll, driven by how the bone's pivot
// moves in the world (its acceleration along the heading and across it, gravity plus the vertical, a drag with the square
// of the forward speed), less what the parent bone has already turned, so it hangs in the world; clamped so the cloak never
// swings into the back. Near people only (the full-detail copy); standing still it settles to the rest pose.
const PEND={cloak:{L:.3,c:3.4,drag:.3,lo:-.05,hi:.85,side:.45},cloak2:{L:.2,c:3,drag:.2,lo:0,hi:.6,side:.35},hairB:{L:.26,c:2.2,drag:.12,lo:-.5,hi:1.1,side:.8}};
const _pw=new THREE.Vector3(),_pq=new THREE.Quaternion(),_pq2=new THREE.Quaternion(),_pe=new THREE.Euler();
function peopleSwing(rig,dt){if(!(dt>0))return;const sw=rig.sw||(rig.sw={});const root=rig.root;root.updateMatrixWorld(true);root.getWorldQuaternion(_pq).invert();
  const ry=(rig.foe&&root.parent?root.parent.rotation.y:0)+root.rotation.y,fw0=Math.sin(ry),fw1=Math.cos(ry),sx0=Math.cos(ry),sx1=-Math.sin(ry),G=9.8;dt=Math.min(dt,.05);
  for(const k in PEND){const b=rig.B[k];if(!b)continue;const P=PEND[k],L=P.L*(root.scale.x||1);
    const st=sw[k]||(sw[k]={p:0,vp:0,r:0,vr:0,last:null,vel:null});b.getWorldPosition(_pw);
    let vx=0,vy=0,vz=0,ax=0,ay=0,az=0;if(st.last){vx=(_pw.x-st.last[0])/dt;vy=(_pw.y-st.last[1])/dt;vz=(_pw.z-st.last[2])/dt;}
    if(st.vel){ax=(vx-st.vel[0])/dt;ay=(vy-st.vel[1])/dt;az=(vz-st.vel[2])/dt;const al=Math.hypot(ax,ay,az);if(al>40){ax*=40/al;ay*=40/al;az*=40/al;}}
    if(Math.hypot(vx,vy,vz)>30){vx=vy=vz=ax=ay=az=0;} // a jump (a teleport, a rebuild) is not a swing
    st.last=[_pw.x,_pw.y,_pw.z];st.vel=[vx,vy,vz];
    const vf=vx*fw0+vz*fw1,af=ax*fw0+az*fw1,as=ax*sx0+az*sx1,gy=G+ay;
    st.vp+=(-gy/L*Math.sin(st.p)+af/L*Math.cos(st.p)+P.drag*vf*Math.abs(vf)/L-P.c*st.vp)*dt;st.p+=st.vp*dt;
    st.vr+=(-gy/L*Math.sin(st.r)-as/L*Math.cos(st.r)-P.c*st.vr)*dt;st.r+=st.vr*dt;
    b.parent.getWorldQuaternion(_pq2).premultiply(_pq);_pe.setFromQuaternion(_pq2,'XZY');
    b.rotation.x=Math.max(P.lo,Math.min(P.hi,st.p-_pe.x));b.rotation.z=Math.max(-P.side,Math.min(P.side,st.r-_pe.z));}}
// S419 — a defeated foe falls as a ragdoll (Michael's C on #102): a point at each of the body's 21 joints (the 17 bones'
// joints, the crown, the hands' ends, the toes), moved by Verlet integration under gravity and held at the bones' lengths
// by ten passes of distance constraints; the torso box and the head are braced rigid, the knees bend only forward and the
// elbows only back (a joint that crosses its limb's line is reflected back across it). The blow pushes harder the higher the
// joint, so the body tips from the feet; the knees are kicked forward and the hips dropped, so the legs give. The ground is
// the caller's (the world's height, a dungeon's floor), with friction, and a point may not step into a solid cell. The bones
// then follow the points: the pelvis by its frame, every other bone turned onto its next point, parent first. A body that has
// stopped moving is frozen and costs nothing more. Prototype: Session 415, docs/prototypes/ragdoll-grid.png.
const RAGDOLLS=new Set();
// S466 — static friction: a point on the floor or against a wall moving slower than this a step (in m at scale 1) is held
// where the step began; without it a body slumped against a wall slid on, driven by its own lean, for seconds
const RD_GRIP={floor:.002,wall:.006};
const RD_DT=1/60,_rv1=new THREE.Vector3(),_rv2=new THREE.Vector3(),_rv3=new THREE.Vector3(),_rq1=new THREE.Quaternion(),_rq2=new THREE.Quaternion(),_rm=new THREE.Matrix4();
const RD_CHAIN=[['hips','spine'],['spine','neck'],['neck','head'],['head','top'],['shL','elL'],['elL','wrL'],['wrL','hdL'],['elL','hdL'],['shR','elR'],['elR','wrR'],['wrR','hdR'],['elR','hdR'],
  ['thL','knL'],['knL','anL'],['anL','toL'],['knL','toL'],['thR','knR'],['knR','anR'],['anR','toR'],['knR','toR']];
const RD_AIM=[['spine','neck'],['neck','head'],['head','top'],['shL','elL'],['elL','wrL'],['wrL','hdL'],['shR','elR'],['elR','wrR'],['wrR','hdR'],['thL','knL'],['knL','anL'],['anL','toL'],['thR','knR'],['knR','anR'],['anR','toR']];
// ragdollStart(rig, push, opts): push is the blow's velocity (a Vector3, m/s); opts.ground(x,z) is the ground's height under a
// world point, opts.solid(x,z) (optional) says a point is inside a wall. Returns the ragdoll, or null when the rig has no body.
function ragdollStart(rig,push,opts){
  const B=rig&&rig.B;if(!B||!B.hips||!B.anL||!B.wrR||!opts||!opts.ground)return null;
  for(const r of RAGDOLLS)if(r.rig===rig)RAGDOLLS.delete(r);rig.limp=true;
  const top=rig.foe?rig.root.parent:rig.root;top.updateMatrixWorld(true);
  const O=top.getWorldPosition(new THREE.Vector3()),V=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0);
  const s=rig.root.getWorldScale(new THREE.Vector3()).y||1;
  const J=[['hips',B.hips],['spine',B.spine],['neck',B.neck],['head',B.head],['top',B.head,V(0,.22,.02)],
    ['shL',B.shL],['elL',B.elL],['wrL',B.wrL],['hdL',B.wrL,V(0,-.08,0)],['shR',B.shR],['elR',B.elR],['wrR',B.wrR],['hdR',B.wrR,V(0,-.08,0)],
    ['thL',B.thL],['knL',B.knL],['anL',B.anL],['toL',B.anL,V(0,-.05,.1)],['thR',B.thR],['knR',B.knR],['anR',B.anR],['toR',B.anR,V(0,-.05,.1)]];
  const I={},P=J.map(([n,b,off],i)=>{I[n]=i;const w=b.localToWorld(off?off.clone():V()).sub(O);return {p:w,q:w.clone(),b,off};});
  const L=(a,b)=>[I[a],I[b],P[I[a]].p.distanceTo(P[I[b]].p)],C=RD_CHAIN.map(([a,b])=>L(a,b));
  const box=['hips','spine','neck','shL','shR','thL','thR'];
  for(let i=0;i<box.length;i++)for(let j=i+1;j<box.length;j++)C.push(L(box[i],box[j]));
  [['head','shL'],['head','shR'],['top','neck'],['top','shL'],['top','shR'],['head','spine']].forEach(([a,b])=>C.push(L(a,b)));
  const rad=P.map((o,i)=>(i===I.top||i===I.head?.1:i===I.hips||i===I.spine?.09:.045)*s);
  const R={rig,top,O,P,I,C,rad,s,ground:opts.ground,solid:opts.solid||null,acc:0,t:0,quiet:0,done:false};
  // the frame the pelvis keeps: across the hips, up the back
  R.frame=q=>{const y=_rv1.subVectors(P[I.neck].p,P[I.hips].p).normalize(),x=_rv2.subVectors(P[I.thL].p,P[I.thR].p);x.addScaledVector(y,-x.dot(y)).normalize();
    return q.setFromRotationMatrix(_rm.makeBasis(x,y,_rv3.crossVectors(x,y)));};
  R.F0inv=R.frame(new THREE.Quaternion()).invert();R.hipsQ0=B.hips.getWorldQuaternion(new THREE.Quaternion());
  R.hipsOff=B.hips.getWorldPosition(V()).sub(O).sub(P[I.hips].p);
  // the blow: the higher the joint, the harder it is pushed; the legs give as it lands
  const rnd=Math.random,hi=P[I.top].p.y||1,face=V().crossVectors(_rv1.subVectors(P[I.thL].p,P[I.thR].p),_rv2.subVectors(P[I.neck].p,P[I.hips].p));face.y=0;face.normalize();
  const vel=P.map(o=>V().copy(push).multiplyScalar(.25+.75*Math.max(0,o.p.y/hi)).add(V((rnd()-.5)*.3,(rnd()-.5)*.2,(rnd()-.5)*.3)));
  vel[I.knL].addScaledVector(face,1.1+rnd()*.5);vel[I.knR].addScaledVector(face,.8+rnd()*.5);vel[I.hips].y-=1.2;vel[I.spine].y-=.8;
  P.forEach((o,i)=>o.q.copy(o.p).addScaledVector(vel[i],-RD_DT));
  rig.mesh.frustumCulled=false; // the bounds are the standing body's
  RAGDOLLS.add(R);return R;
}
function ragdollStep(R){
  const {P,I,C,O}=R;
  // the knees bend forward, the elbows back: a joint across its limb's line is set back onto it (S428: reflected over it,
  // it flipped to and fro and kept a limb moving; Session 427 found the same in the beasts)
  const hinge=(a,m,c,sign)=>{const f=_rv3.crossVectors(_rv1.subVectors(P[I.thL].p,P[I.thR].p),_rv2.subVectors(P[I.neck].p,P[I.hips].p)).normalize();
    const A=P[I[a]].p,M=P[I[m]].p,d=_rv1.subVectors(P[I[c]].p,A),t=_rv2.subVectors(M,A).dot(d)/Math.max(1e-6,d.lengthSq());
    const off=_rv2.copy(M).sub(A).addScaledVector(d,-t),k=off.dot(f);if(k*sign<0)M.addScaledVector(f,-k);};
  // once it is down (it is by .4 s) the air drags harder from 1 s, so a raised knee comes to rest, not topples for seconds
  const dm=R.t<1?.995:.9;
  for(const o of P){const vx=(o.p.x-o.q.x)*dm,vy=(o.p.y-o.q.y)*dm,vz=(o.p.z-o.q.z)*dm;o.q.copy(o.p);o.sx=o.p.x;o.sz=o.p.z;o.sy=o.p.y;o.w0=o.w;o.w=false;o.p.x+=vx;o.p.y+=vy-9.8*RD_DT*RD_DT;o.p.z+=vz;}
  for(let it=0;it<10;it++){
    for(const [a,b,len] of C){const pa=P[a].p,pb=P[b].p,d=_rv1.subVectors(pb,pa),l=d.length()||1e-6,k=(l-len)/l*.5;pa.addScaledVector(d,k);pb.addScaledVector(d,-k);}
    hinge('thL','knL','anL',1);hinge('thR','knR','anR',1);hinge('shL','elL','wrL',-1);hinge('shR','elR','wrR',-1);
    for(let i=0;i<P.length;i++){const o=P[i],gy=R.ground(O.x+o.p.x,O.z+o.p.z)-O.y+R.rad[i];
      if(o.p.y<gy){o.p.y=gy;o.q.x=o.p.x-(o.p.x-o.q.x)*.55;o.q.z=o.p.z-(o.p.z-o.q.z)*.55;if(o.q.y<o.p.y)o.q.y=o.p.y;
        // S466: and a point on the ground creeping slower than RD_GRIP.floor a step is held where the step began
        if(Math.abs(o.p.x-o.sx)+Math.abs(o.p.z-o.sz)<RD_GRIP.floor*R.s){o.p.x=o.q.x=o.sx;o.p.z=o.q.z=o.sz;}}}
    // a wall stops a point where it stood at the step's start, and takes its way across (every point in the last two passes
    // only: the world's test reads nine chunks). S466: a point the wall stopped last step is held in every pass, so the wall
    // pushes back on the body through the bones; held in the last two only, the passes before drove a leaning head into the
    // wall and shoved the rest of the body off it, step after step, and a body slumped against a dungeon wall crept for 2–4 s
    // S1136: and a held point never rises, though it may always fall at half its pace, as the beasts' since S1132: held in height
    // whenever it moved less than RD_GRIP.wall, a point at rest on a wall never fell; no person was seen to climb as the bear did,
    // but a Bandit dropped against a wall kept its hips 0.29 up on it, and lies at 0.16 now (tests/peoplewall)
    if(R.solid)for(const o of P)if((it>=8||o.w0)&&R.solid(O.x+o.p.x,O.z+o.p.z)&&!R.solid(O.x+o.sx,O.z+o.sz)){o.p.x=o.q.x=o.sx;o.p.z=o.q.z=o.sz;o.w=true;
      const vy=o.p.y-o.sy;if(vy>=0)o.p.y=o.q.y=o.sy;else o.q.y=o.p.y-vy*.5;}
  }
}
function ragdollApply(R){
  const {P,I,O}=R,B=R.rig.B;
  const d=R.frame(_rq1).multiply(R.F0inv);
  const hw=_rv1.copy(R.hipsOff).applyQuaternion(d).add(P[I.hips].p).add(O);B.hips.parent.updateMatrixWorld(true);
  B.hips.position.copy(B.hips.parent.worldToLocal(hw));d.multiply(R.hipsQ0);B.hips.parent.getWorldQuaternion(_rq2);B.hips.quaternion.copy(_rq2.invert().multiply(d));B.hips.updateMatrixWorld(true);
  for(const [a,c] of RD_AIM){const o=P[I[a]],t=P[I[c]],b=o.b;b.updateMatrixWorld(true);
    const from=b.getWorldPosition(_rv1),cur=(t.b===b?b.localToWorld(_rv2.copy(t.off)):t.b.getWorldPosition(_rv2)).sub(from),want=_rv3.copy(t.p).add(O).sub(from);
    if(cur.lengthSq()<1e-8||want.lengthSq()<1e-8)continue;
    _rq1.setFromUnitVectors(cur.normalize(),want.normalize());b.getWorldQuaternion(_rq2);_rq1.multiply(_rq2);b.parent.getWorldQuaternion(_rq2);b.quaternion.copy(_rq2.invert().multiply(_rq1));b.updateMatrixWorld(true);}
}
// fixed steps of 1/60 s, at most four a frame (a long frame slows the fall, it never jumps it); a body still for a quarter
// second, or falling for four, is frozen where it lies
function tickRagdolls(dt){
  for(const R of RAGDOLLS){
    if(!R.top.parent||!R.rig.root.parent){RAGDOLLS.delete(R);continue;}
    R.acc=Math.min(R.acc+Math.max(0,dt||0),4*RD_DT);let n=0,mv=0;
    // S1091 — how far each point went in the step, from where it began (sx, sy, sz), not p less q: the ground's friction sets q
    // part way back in a pass, and a forepaw dragged off and back by the bones each step kept a velocity it never spent, so a body
    // lying still read as moving and met the four-second cap (one beast's fall in 200, CI's beastfall)
    while(R.acc>=RD_DT){R.acc-=RD_DT;n++;R.t+=RD_DT;(R.step||ragdollStep)(R);for(const o of R.P){const m=o.sy===undefined?Math.abs(o.p.x-o.q.x)+Math.abs(o.p.y-o.q.y)+Math.abs(o.p.z-o.q.z):Math.abs(o.p.x-o.sx)+Math.abs(o.p.y-o.sy)+Math.abs(o.p.z-o.sz);if(m>mv)mv=m;}}
    if(!n)continue;
    (R.apply||ragdollApply)(R); // S427 — a beast's ragdoll brings its own step and apply (34-creatures.js)
    R.quiet=mv<.0015*R.s?R.quiet+n:0;
    if((R.t>.2&&R.quiet>=15)||R.t>4){R.done=true;RAGDOLLS.delete(R);}
  }
}
// the kill paths' one call (killE, killZoneEnemy): a people-bodied foe, not a wraith, falls away from you, harder for a power
// blow or a finisher, softer for an arrow; the group stands at the foe's own spot on the ground. False leaves the old slump.
function ragdollFoe(e,tag,ground,solid){
  const beast=e&&e.limbs&&e.limbs.wolf; // S427 — the beasts on the wolf's bones (Michael's C on #107); the spiders keep their curl, where they stand
  if(beast&&beast.spider&&e.mesh){e.mesh.position.set(e.x,ground(e.x,e.z),e.z);return true;}
  const rig=e&&e.limbs&&(e.limbs.person||(beast&&!beast.k.dragon&&!beast.k.horse&&beast));if(!rig||!rig.B||(rig.g&&rig.g.wraith)||!e.mesh)return false;
  tag=tag||'';let dx=e.x-px,dz=e.z-pz;const dl=Math.hypot(dx,dz);if(dl<1e-3){dx=-Math.sin(yaw);dz=-Math.cos(yaw);}else{dx/=dl;dz/=dl;}
  const heavy=/POWER|FINISHER/.test(tag),k=(heavy?3.2:/ARROW/.test(tag)?1.4:1.8)+Math.random()*.8;
  if(typeof isInterior==='function'&&isInterior())solid=(x,z)=>intSolidAt(x,z,.05,0); // indoors the room sits at its own coordinates: the world's test reads empty ground there
  e.mesh.position.set(e.x,ground(e.x,e.z),e.z);e.mesh.updateMatrixWorld(true);
  return !!(rig===beast?creatureRagdollStart:ragdollStart)(rig,new THREE.Vector3(dx*k,heavy?.6:0,dz*k),{ground,solid});
}
// S752 — a townsperson laid in a kit bed (1.5 long, .86 wide, the head at -z; bed = {x,z} its middle, y its floor): the sleep pose,
// the body turned on its left side facing +x and fitted to the mattress from its own skinned vertices, the head on the pillow, and
// the quilt drawn up over it to the neck, draped on the body's shape (a height field over the bed, the cloth falling off the body
// at about 50°), hanging over the sides and the foot. One mesh, 1,000-odd triangles, built once; personRise takes it away.
const SLEEP_BED=(k=>({L:1.5*k,W:.86*k,TOP:.42*k,SIDE:.255*k}))(SCALE.ROOM_K); /* S896 (F2a) — the kit's bed as the rooms build it, at true size (×1.444) */const SLEEP_LID=[new THREE.SphereGeometry(.0178,10,6),new THREE.BoxGeometry(.03,.0016,.004)];
function personSkinPts(rig){if(rig.hb)return hbSkinPts(rig);const mesh=rig.mesh,geo=rig.geoHi||mesh.geometry,sk=mesh.skeleton;rig.root.updateMatrixWorld(true);sk.update();
  const M=sk.boneMatrices,P=geo.attributes.position.array,SI=geo.attributes.skinIndex.array,SW=geo.attributes.skinWeight.array,E=mesh.matrixWorld.elements,n=P.length/3,out=new Float32Array(n*3);
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let tx=0,ty=0,tz=0;
    for(let k=0;k<4;k++){const w=SW[i*4+k];if(!w)continue;const o=SI[i*4+k]*16;tx+=w*(M[o]*x+M[o+4]*y+M[o+8]*z+M[o+12]);ty+=w*(M[o+1]*x+M[o+5]*y+M[o+9]*z+M[o+13]);tz+=w*(M[o+2]*x+M[o+6]*y+M[o+10]*z+M[o+14]);}
    out[i*3]=E[0]*tx+E[4]*ty+E[8]*tz+E[12];out[i*3+1]=E[1]*tx+E[5]*ty+E[9]*tz+E[13];out[i*3+2]=E[2]*tx+E[6]*ty+E[10]*tz+E[14];}
  return out;}
function personLie(m,bed){const rig=m&&m.userData.rig;if(!rig||!m.parent)return false;personRise(m);
  for(const k in rig.w)rig.w[k]=0;rig.w.sleep=1;rig.sleep=true;rig.bed=bed;pwApply(rig,pwSleep(0,pwOpts(rig)));
  if(rig.hb){hbPose(rig);hbEyes(rig,true);} /* S1224 (F4) — the builder's body is the one fitted to the bed and draped, its eyes shut */
  const B=SLEEP_BED,y0=bed.y||0;m.rotation.set(-Math.PI/2,Math.PI/2,0);m.position.set(bed.x,y0,bed.z);
  let pts=personSkinPts(rig),x0=1e9,x1=-1e9,ym=1e9,zm=1e9;
  for(let i=0;i<pts.length;i+=3){x0=Math.min(x0,pts[i]);x1=Math.max(x1,pts[i]);ym=Math.min(ym,pts[i+1]);zm=Math.min(zm,pts[i+2]);}
  // the side on the mattress (sunk .02 into it), the crown a hand from the headboard, the body across the middle of the bed
  m.position.set(bed.x+bed.x-(x0+x1)/2,y0+y0+B.TOP-.02-ym,bed.z+(bed.z-B.L/2+.07)-zm);
  pts=personSkinPts(rig);const neck=new THREE.Vector3();rig.B.neck.getWorldPosition(neck);
  // the quilt: columns across the bed with a hanging one at each side, rows from the neck to the foot with a hanging one past it
  const NX=15,NZ=22,za=neck.z-bed.z+.1,zb=B.L/2+.02,hw=B.W/2-.03,xs=[-B.W/2-.005],zs=[];
  for(let i=0;i<NX;i++)xs.push(-hw+2*hw*i/(NX-1));xs.push(B.W/2+.005);for(let j=0;j<NZ;j++)zs.push(za+(zb-za)*j/(NZ-1));zs.push(zb+.012);
  const h=new Float32Array(NX*NZ).fill(B.TOP+.006),dx=2*hw/(NX-1),dz=(zb-za)/(NZ-1);
  for(let i=0;i<pts.length;i+=3){const lx=pts[i]-bed.x,ly=pts[i+1]-y0+.03,lz=pts[i+2]-bed.z;if(lz<za-.12||ly<B.TOP)continue;
    for(let c=0;c<NX;c++){const ex=Math.abs(xs[c+1]-lx);if(ex>.3)continue;for(let r=0;r<NZ;r++){const ez=Math.abs(zs[r]-lz);if(ez>.3)continue;
      const v=ly-1.2*Math.max(0,Math.hypot(ex,ez)-.05);if(v>h[r*NX+c])h[r*NX+c]=v;}}}
  {const t=h.slice();for(let r=0;r<NZ;r++)for(let c=0;c<NX;c++){let a=0,n=0;for(let rr=Math.max(0,r-1);rr<=Math.min(NZ-1,r+1);rr++)for(let cc=Math.max(0,c-1);cc<=Math.min(NX-1,c+1);cc++){a+=t[rr*NX+cc];n++;}h[r*NX+c]=Math.max(B.TOP+.006,a/n);}}
  const K=furnKit(),cl=(K.WOOD[INT_BED_NATION]||K.WOOD.gatelands).cloth,pos=[],col=[],idx=[],C=new THREE.Color(),GX=NX+2,GZ=NZ+1;
  for(let r=0;r<GZ;r++)for(let c=0;c<GX;c++){const edge=c===0||c===GX-1||r===GZ-1,hr=Math.min(r,NZ-1),hc=Math.min(Math.max(c-1,0),NX-1);
    pos.push(xs[c],edge?B.SIDE:h[hr*NX+hc],zs[r]);const z=zs[r];
    if(z<za+.13)C.setHex(0xe0d4b8);else{C.setHex(cl[Math.min(2,Math.floor((z-za-.13)/((zb-za-.13)/3)))]);}C.multiplyScalar(edge?.85:1);col.push(C.r,C.g,C.b);}
  for(let r=0;r<GZ-1;r++)for(let c=0;c<GX-1;c++){const a=r*GX+c;idx.push(a,a+GX,a+1,a+1,a+GX,a+GX+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  // the eyes closed: a lid of the skin's tone over each eye (the eyes are baked into the body), and the crease under it, on the head bone
  if(rig.eyes&&rig.eyes.length&&!rig.lids){const G=new THREE.Group(),lm=new THREE.MeshStandardMaterial({color:new THREE.Color(rig.g.skin).multiplyScalar(.9),roughness:.86}),
      dm=new THREE.MeshStandardMaterial({color:0x3a2418,roughness:.9});G.userData.mats=[lm,dm];
    for(const [ex,ey,ez] of rig.eyes){const l=new THREE.Mesh(SLEEP_LID[0],lm);l.position.set(ex,ey,ez-.008);l.scale.set(1.02,.82,.85);G.add(l);
      const c=new THREE.Mesh(SLEEP_LID[1],dm);c.position.set(ex,ey-.0035,ez+.0062);G.add(c);}
    rig.B.head.add(G);rig.lids=G;}
  const cover=new THREE.Mesh(geo,K.MAT);cover.position.set(bed.x,y0,bed.z);cover.receiveShadow=true;cover.userData.sleepCover=true;m.parent.add(cover);m.userData.cover=cover;
  return true;}
function personRise(m){const rig=m&&m.userData.rig,cv=m&&m.userData.cover;if(cv){if(cv.parent)cv.parent.remove(cv);cv.geometry.dispose();m.userData.cover=null;}
  if(rig&&rig.lids){rig.lids.parent&&rig.lids.parent.remove(rig.lids);rig.lids.userData.mats.forEach(x=>x.dispose());rig.lids=null;}
  if(rig&&rig.sleep){rig.sleep=false;for(const k in rig.w)rig.w[k]=0;rig.w.idle=1;}
  if(rig&&rig.hb)hbEyes(rig,false);}
function tickPeople(dt,now){
  if(RAGDOLLS.size)tickRagdolls(dt); // S419 — the fallen
  if(dead&&typeof TP_DEATH!=='undefined'&&TP_DEATH.on)try{tpDeathTick(dt);}catch(e){} /* S2694 — your own body and, in first person, the eye on it, while the loop stands at death */
  for(const rig of PEOPLE_RIGS){
    const root=rig.root;
    // a foe's body (S171) hangs in its enemy's group: that group is what stands in the scene, and the enemy's own
    // position is where it is (the lunge's lurch moves the group, not the feet)
    const top=rig.foe?root.parent:root;
    if(!root.parent||(rig.foe&&!top.parent)){PEOPLE_RIGS.delete(rig);if(rig.hb){hbDrop(rig);HB_RIGS.delete(rig);}try{if(rig.geoHi)rig.geoHi.dispose();if(rig.geoLo)rig.geoLo.dispose();if(rig.foe)rig.mesh.material.dispose();}catch(e){}continue;}
    if(top.parent!==scene||!top.visible||!root.visible)continue;
    if(rig.foe&&rig.e&&rig.e.dead)continue; // a body on the ground lies still
    const at=rig.foe&&rig.e?rig.e:top.position;
    // level of detail by distance from the eye, with a gap between the two thresholds so no one flickers at the line
    if(rig.geoLo){const cd=Math.hypot(CAM.position.x-at.x,CAM.position.z-at.z);
      const lod=rig.lod?(cd>PEOPLE_LOD.near?1:0):(cd>PEOPLE_LOD.far?1:0);
      if(lod!==rig.lod){rig.lod=lod;rig.mesh.geometry=lod||!rig.geoHi?rig.geoLo:rig.geoHi;}
      if(!lod&&!rig.geoHi&&rig.mesh.visible)personHiAsk(rig);} /* S1487 — a lazy rig's near copy, owed until it is baked */
    {const gd=Math.hypot(CAM.position.x-at.x,CAM.position.z-at.z),qi=typeof SETTINGS!=='undefined'&&SETTINGS.quality!=null?Math.max(0,Math.min(2,SETTINGS.quality|0)):1,G=PEOPLE_LOD.gear[qi],off=rig.gearOff?gd>G-10:gd>G;
      if(off!==!!rig.gearOff){rig.gearOff=off;rig.gearT=now;peopleGearOff(rig,top,off);}
      else if(off&&!(now-rig.gearT<PEOPLE_LOD.gearSweep))peopleGearSweep(rig,top,now);} /* S2742 — a far body's gear off the eye's layer; S2746 — and what it takes up there */
    let d=rig.lx==null?0:Math.hypot(at.x-rig.lx,at.z-rig.lz);rig.lx=at.x;rig.lz=at.z;
    // a teleport, not a stride: a jump, or more than 12 m/s, which no one walks or runs (S1223: the town's schedule moving someone on
    // through a hitch, or ticks with no tickPeople between, read as one step of a metre in a frame and latched the run for half a second)
    if(d>1.5||(dt>0&&d/dt>(rig.foe&&rig.e&&rig.e._charge?20:12)))d=0; /* S2866 — a master's charge crosses 8 m in 0.6 s (13.3 m/s): a run, not a jump */
    const spd=dt>0?d/dt:0,s=(root.scale.x||1)*(rig.foe?(top.scale.x||1):1);
    rig.phase=(rig.phase+d/(pwCycle(rig.w)*s))%1;
    // walk or run by the pace, smoothed over a few frames, in heights a second
    rig.v+=(spd-rig.v)*(1-Math.exp(-dt/.15));
    if(!rig.run&&rig.v/s>PW.RUN.on)rig.run=true;else if(rig.run&&rig.v/s<PW.RUN.off)rig.run=false;
    const near=Math.hypot(px-at.x,pz-at.z);
    // the greeting wave when you walk up is switched off (Michael, playtest s162: it looks odd in the street); the pose
    // stays in the kit for scripted moments: set rig.wavedAt=performance.now() and the rig waves for 2.2 seconds
    if(PW.GREET&&!rig.foe&&near<2.8&&rig.lastNear>=2.8&&spd<.05&&now-rig.wavedAt>25000)rig.wavedAt=now;
    rig.lastNear=near;
    let mode=now-rig.wavedAt<2200?'wave':spd>.08?(rig.run?'run':'walk'):'idle';
    if(rig.g.gargoyle&&rig.e&&rig.e.dormant)mode='crouch'; // S210 — a sleeping gargoyle is a statue
    if(rig.sleep)mode='sleep'; // S752 — asleep in bed (personLie)
    if(rig.sit)mode='sit'; // S2197 — on a bench (the ring's watchers, ringCrowdTick)
    if(rig.ride){mode='ride';rideTick(rig);} /* S2289 — astride a horse (the road's rider) */
    if(rig.play)mode='play'; /* S2206 — a child at a game (kidsTick) */
    if(rig.foe&&rig.e&&rig.e._cower&&!rig.limp){mode='cower';if(rig.w.cower==null)rig.w.cower=0;} /* S2916 — a broken survivor cowers below ground (pwCower) */
    if(rig.g.ghoul&&mode==='run')mode='walk'; // S534 — a ghoul never runs: a fast hobble on its limp
    if(rig.g.wraith){mode='idle';root.position.y=(.24+.05*Math.sin(now*.0021+rig.g.phase))*SCALE.ROOM_K;} // a wraith takes no steps: it glides, a little off the ground (S905, F2a: as high against its taller body as before)
    const t=now/1000*rig.g.tempo+rig.g.phase;
    {const o=pwOpts(rig),P=pwBlend(rig,mode,t,rig.phase,dt,o);pwApply(rig,P);if(rig.w.cower>.001)rig.B.gear.rotation.x+=PW_COWER.tip*rig.w.cower;if(rig.g.wraith)rig.wraithArm=P.shR[0];if(o.hoe&&rig.holds&&(!rig.hb||rig.hb.L>=2))pwHoeGear(rig);}
    if(rig.foe&&rig.g.wpn==='bow'&&rig.e)foeBowPose(rig,dt); /* S2853 — an archer's draw */
    else if(rig.foe&&rig.e&&(rig.e._gs||rig._gdK))foeGuardStance(rig,dt); /* S2854 — a defender's guard at its spot, and easing out of it */
    if(rig.foe&&rig.e&&rig.g.wpn==='sword'&&!rig._gdK)foeSwordRest(rig,dt); /* S3121 — a sword carried lowered until its foe wakes */
    if(rig.foe&&rig.e&&(rig.e.master||rig._bpK))foeBossPose(rig,dt); /* S2866 — a master rears, slams, stands winded, and lowers its head to charge */
    if(rig.hb&&rig.hb.lean&&!rig.sleep&&!rig.limp)hbCloakLean(rig); // S2045 — under a long cloak the spine's lean is the pelvis's
    if((rig.B.cloak||rig.B.hairB)&&!rig.lod&&!rig.sleep)peopleSwing(rig,dt); // S267; a sleeper's hair and cloak lie still (S752)
    // a captain's shield guard (S175): while it is up the left arm holds the shield across the body, the elbow bent
    // a gargoyle's wings fold down its back while it sleeps and spread and beat slowly once it wakes; the tail sways
    if(rig.g.gargoyle){const f=rig.e&&rig.e.dormant?1:0;rig.fold+=(f-rig.fold)*(1-Math.exp(-dt/.3));const fo=rig.fold,beat=Math.sin(now*.005+rig.g.phase)*(1-fo);rig.beat=beat;rig.beatA=now*.005+rig.g.phase; /* S1872 — the beat's angle, for a second pair of wings on its own phase (hcGarg) */
      rig.B.wingL.rotation.set(.1+.2*fo,.35+.95*fo,-.75*fo+.3*beat);rig.B.wingR.rotation.set(.1+.2*fo,-.35-.95*fo,.75*fo-.3*beat);
      rig.B.tail.rotation.set(.35*fo,.3*Math.sin(now*.0017+rig.g.phase)*(1-fo),0);}
    if(rig.foe&&rig.e&&rig.e.shieldUp){const L=rig.e.limbs;if(L&&L.shieldArm){if(rig.hb&&rig.hb.L<2&&!rig.hb.cold&&L.shieldArm===rig.B.shL){const G=HB_SHIELD_GUARD;rig.B.shL.rotation.set(G.sh[0],G.sh[1],G.sh[2]);rig.B.elL.rotation.set(G.el,0,0);} /* S2857 — the builder's own guard (hbHold) */
      else{L.shieldArm.rotation.x=L.shieldArmUpX;L.shieldArm.rotation.z=L.shieldArmUpZ;rig.B.elL.rotation.x=-1.1;}}}
  }
  if(HB_TINTQ.length)hbTintDrain(4); // S1468 — the named foes' drivers take their genome's colours, a few a frame
  if(HB_RIGS.size)hbTick(now); // S1195 (F4) — the builder's bodies follow their drivers
  if(RING_CROWD.on)ringCrowdTick(now); /* S2197 — the ring's watchers */
  if(KIDS.on)kidsTick(now,dt); /* S2206 — children at play in the towns by day */
  if(PEOPLE_HIQ.length)personHiDrain(); // S1487 — a foe's near copy, once its driver is seen near without a builder's body over it
}
// ═══ THE RING'S WATCHERS (S2197; arenas L, Michael's B on #914, owed since S1662) ════════════════════════════════════════════
// While a ladder bout is fought (WORLD.ladder, 87-world-quests.js) and you are within RING_CROWD.far of its ring, the ring's stands
// hold a crowd: 10 to 22 townsfolk of the Mark (more as the ladder climbs), seated on the planks (pwSit) facing the ring, their heads
// following the fight, a few throwing a fist up when either of you lands a blow. Who sits where is seeded by the ring and the day; a
// seat is always the same person (keyed `ring:<site>:s<seat>`, so the builder's genome is rolled once). Nobody in it talks, fights or
// is saved: it is a body only, gone a while after the bout ends or as soon as you leave. The seats come from the ring's stand solids
// (S.ring.sols, PKIT.mk.ring's arcs in 38-kit.js: three tiers 0.75 m deep, seats 0.45 m apart in height, a footboard under each upper tier).
const RING_CROWD={on:true,list:[],key:null,R:null,endAt:0,far:70,linger:25000,hp:null,tier:.75,arc:.95/6};
function ringOfSite(id){if(typeof SETTLE==='undefined')return null;for(const S of SETTLE.values())if(S.ring&&S.ring.site===id)return S.ring;return null;}
function ringCrowdSeats(R){const c=Math.cos(R.ry),s=Math.sin(R.ry),TD=RING_CROWD.tier,out=[];
  const W=(lx,lz)=>[R.x+lx*c+lz*s,R.z-lx*s+lz*c];
  for(const q of (R.sols||[]).slice(0,-1)){const dx=q.cx-R.x,dz=q.cz-R.z,lx=dx*c-dz*s,lz=dx*s+dz*c,am=Math.atan2(lz,lx),r0=Math.hypot(lx,lz)-1.5*TD,base=q.h-1.4;
    for(let k=0;k<3;k++){const rr=r0+k*TD+TD/2;for(const da of [-.25,.25]){const a=am+da*RING_CROWD.arc,[x,z]=W(Math.cos(a)*rr,Math.sin(a)*rr);
      out.push({x,z,y:R.y+base+.45*(k+1)+.03,ry:Math.atan2(R.x-x,R.z-z),k});}}}
  return out;}
function ringCrowdDrop(){const C=RING_CROWD;for(const g of C.list)if(g.parent)g.parent.remove(g);C.list=[];C.key=null;C.R=null;C.hp=null;}
function ringCrowdFill(R,key,bout){const C=RING_CROWD,seats=ringCrowdSeats(R);if(!seats.length||typeof scene==='undefined'||!scene)return 0;
  const r=pRng(pHash('ringcrowd|'+key)),n=Math.min(seats.length,10+Math.floor(r()*5)+Math.round((bout||1)*.6)),idx=seats.map((_,i)=>i);
  for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
  const V=new THREE.Vector3();
  for(const i of idx.slice(0,n).sort((a,b)=>a-b)){const S=seats[i],pr=pRng(pHash(`ring:${R.site}:s${i}`)),u=pr();
    const people=u<.8?'markman':u<.93?'gatelander':'oldblood';
    const g=buildNPCMesh({role:pr()<.15?'Old Onlooker':'Onlooker',people},{nation:'mark',key:`ring:${R.site}:s${i}`}),rig=g.userData.rig;
    rig.sit={v:pr()<.35?1:0,look:0,c:0,at:-1e9,seat:i};for(const k in rig.w)rig.w[k]=0;rig.w.sit=1;
    g.rotation.y=S.ry;g.position.set(S.x,S.y,S.z);scene.add(g);pwApply(rig,pwSit(0,pwOpts(rig)));g.updateMatrixWorld(true);
    rig.B.hips.getWorldPosition(V);const ox=(S.x-R.x),oz=(S.z-R.z),ol=Math.hypot(ox,oz)||1;
    g.position.x+=S.x+ox/ol*.05-V.x;g.position.z+=S.z+oz/ol*.05-V.z;g.position.y+=S.y+.1-V.y; /* the hip joint a hand over the plank, a little behind its middle */
    g.userData.ringSeat=S;C.list.push(g);}
  C.key=key;C.R=R;return C.list.length;}
function ringCrowdTick(now){const C=RING_CROWD;if(!C.on||typeof WORLD==='undefined')return;
  const out=typeof activeZoneId!=='undefined'&&activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior());
  let L=null;try{L=WORLD.ladder;}catch(e){}
  if(L&&!out){const R=ringOfSite(L.site);if(R&&Math.hypot(px-R.x,pz-R.z)<C.far){const key=`${L.site}:${L.day}:${L.bout}`;if(C.key!==key){ringCrowdDrop();ringCrowdFill(R,key,L.bout);}C.endAt=now+C.linger;}}
  if(!C.list.length)return;const R=C.R;
  if(out||!R||now>C.endAt||Math.hypot(px-R.x,pz-R.z)>C.far+10||C.list.some(g=>g.parent!==scene)){ringCrowdDrop();return;}
  // where they look: between you and the fighter while the bout runs, at you after it; a blow landed either way brings a few to their feet's worth of shout
  const f=L&&L.foe,lx=f&&!f.dead?(px+f.x)/2:px,lz=f&&!f.dead?(pz+f.z)/2:pz,hp=[f?f.hp||0:0,typeof PHP!=='undefined'?PHP:0];
  if(C.hp&&(hp[0]<=C.hp[0]-1||hp[1]<=C.hp[1]-1))for(const g of C.list)if(Math.random()<.4)g.userData.rig.sit.at=now+Math.random()*350; /* a blow, not a breath of regained health */
  if(!C.hp||hp[0]<C.hp[0]-.99||hp[1]<C.hp[1]-.99||hp[0]>C.hp[0]||hp[1]>C.hp[1])C.hp=hp;
  for(const g of C.list){const S=g.userData.rig.sit;let d=Math.atan2(lx-g.position.x,lz-g.position.z)-g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));
    S.look+=(Math.max(-1,Math.min(1,d))-S.look)*.08;const u=(now-S.at)/1100;S.c=u>0&&u<1?Math.sin(u*Math.PI):0;}}
// ═══ CHILDREN AT PLAY (S2206; Michael's B on #1445: "at play, by island"; backlog L9, OG-116) ═══════════════════════════════
// The concept artist's kids.js (docs/prototypes/levelup/kids.js, S1111) in the game. By day (KIDS.from to KIDS.to, the clock's hours) a
// town or village you are within KIDS.far of has two to four children out at its island's games near its square: the Gatelands' hoop
// driven with a hazel stick, a ball thrown between two, a rag doll held; the Mark's play fight with ash swords and quartered shields;
// Aurenne's kite on its line, knucklebones on the ground between two, a terracotta horse pulled on a string. At dusk they are indoors
// (gone), and they go at once when you leave or go in. Who plays what, and where, is seeded by the town and the day; a child is always
// the same child (keyed `kid:<site>:<i>`, so the builder's genome, a child's, 11 to 15, is rolled once). Nobody in it talks, is a
// witness or is saved: bodies and toys only, as the ring's watchers. The pose is the driver's (pwPlay, a mode in pwBlend like the sit),
// so the builder's body takes it through hbPose; what a hand holds rides the builder's palm (kidPalm), and goes with the body past
// HBODY.mid, where only the driver's distant copy stands. The toys are kids.js's, in metres.
const KIDS={on:true,from:9,to:18,far:80,list:[],key:null,site:null,mats:{}};
const KID_GAMES={gatelands:[['hoop'],['ball','ball'],['doll']],mark:[['spar','spar'],['spar','spar']],aurenne:[['kite'],['bones','bones'],['horse']]};
// the clear ground a game wants round its middle (m)
const KID_ROOM={hoop:4.6,ball:3.4,doll:1.2,spar:1.8,kite:2,bones:1.6,horse:3.4};
const KID_PEOPLE={gatelands:'gatelander',mark:'markman',aurenne:'aurennais'};
function kidMat(k,col,o){const M=KIDS.mats;if(M[k])return M[k];o=o||{};let map=null;
  if(o.draw){const c=document.createElement('canvas');c.width=o.w||64;c.height=o.h||64;o.draw(c.getContext('2d'),c.width,c.height);map=new THREE.CanvasTexture(c);if(!THREE_LEGACY)map.colorSpace=THREE.SRGBColorSpace;}
  return M[k]=new THREE.MeshStandardMaterial({color:map?0xffffff:col,map,roughness:o.rough!=null?o.rough:.75,metalness:o.metal||0,side:o.side||THREE.FrontSide});}
function kidMesh(geo,m,x,y,z,rx,ry,rz){const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);if(rx||ry||rz)o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;return o;}
function kidRod(g,a,b,r,m,seg,r2){const d=b.clone().sub(a),L=d.length(),geo=new THREE.CylinderGeometry(r2!=null?r2:r,r,L,seg||6,1);geo.translate(0,L/2,0);
  const o=kidMesh(geo,m,a.x,a.y,a.z);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(o);return o;}
// the toys, each in its own frame in metres (kids.js's TOYS, the same sizes)
const KID_TOYS={
  // an ash hoop 0.6 m across in its XY plane, the centre at the origin
  hoop:()=>{const g=new THREE.Group();g.add(kidMesh(new THREE.TorusGeometry(.3,.011,6,40),kidMat('ash',0xb89466)));return g;},
  // the hazel stick, its grip at the origin, along +y; scaled to the reach each frame
  stick:()=>{const g=new THREE.Group(),V=THREE.Vector3;kidRod(g,new V(),new V(0,.22,0),.009,kidMat('hazelP',0x9a7650),6);kidRod(g,new V(0,.22,0),new V(0,1,0),.009,kidMat('hazel',0x6c5238),6,.006);return g;},
  // a stitched leather ball, 0.16 m
  ball:()=>{const g=new THREE.Group();g.add(kidMesh(new THREE.SphereGeometry(.08,14,10),kidMat('ball',0,{w:128,h:64,rough:.8,draw:(x,w,h)=>{x.fillStyle='#8a5a34';x.fillRect(0,0,w,h);x.strokeStyle='#3a2414';x.lineWidth=2;x.setLineDash([4,3]);for(let i=0;i<4;i++){x.beginPath();x.moveTo(i*w/4,0);x.lineTo(i*w/4,h);x.stroke();}x.beginPath();x.moveTo(0,h/2);x.lineTo(w,h/2);x.stroke();}})));return g;},
  // a rag doll 0.3 m: a linen head with a stitched face, wool hair, a dyed dress; its middle at the origin, facing +z
  doll:()=>{const g=new THREE.Group(),V=THREE.Vector3,lin=kidMat('linen',0xe0d0b4,{rough:.9}),dress=kidMat('dollDress',0x9e3428,{rough:.95});
    g.add(kidMesh(new THREE.SphereGeometry(.045,12,9),kidMat('dollFace',0,{rough:.9,draw:(x,w,h)=>{x.fillStyle='#e2d6bc';x.fillRect(0,0,w,h);x.fillStyle='#2a2018';x.fillRect(20,26,5,5);x.fillRect(39,26,5,5);x.strokeStyle='#8a3a2a';x.lineWidth=2;x.beginPath();x.arc(32,36,7,.3,Math.PI-.3);x.stroke();}}),0,.11,0,0,-Math.PI/2,0));
    g.add(kidMesh(new THREE.SphereGeometry(.048,10,6,0,Math.PI*2,0,1.4),kidMat('dollHair',0x8c5628,{rough:1}),0,.113,-.004));
    g.add(kidMesh(new THREE.ConeGeometry(.062,.15,10,1,true),dress,0,-.015,0));g.add(kidMesh(new THREE.CylinderGeometry(.03,.036,.07,8),dress,0,.045,0));
    for(const s of [-1,1]){kidRod(g,new V(s*.03,.065,0),new V(s*.075,0,.02),.012,lin,5);kidRod(g,new V(s*.022,-.08,0),new V(s*.028,-.15,.01),.013,lin,5);}return g;},
  // a child's sword of ash, 0.56 m; the grip's middle at the origin, the blade up +y
  sword:()=>{const g=new THREE.Group(),w=kidMat('ashS',0xb4906a),sh=new THREE.Shape();sh.moveTo(-.022,0);sh.lineTo(.022,0);sh.lineTo(.02,.36);sh.lineTo(0,.41);sh.lineTo(-.02,.36);sh.closePath();
    const blade=new THREE.ExtrudeGeometry(sh,{depth:.01,bevelEnabled:true,bevelThickness:.003,bevelSize:.004,bevelSegments:1});blade.translate(0,.07,-.005);g.add(kidMesh(blade,w));
    g.add(kidMesh(new THREE.BoxGeometry(.13,.022,.03),w,0,.06,0));g.add(kidMesh(new THREE.CylinderGeometry(.014,.014,.1,8),kidMat('cord',0x5c3824,{rough:.9})));g.add(kidMesh(new THREE.SphereGeometry(.02,8,6),w,0,-.06,0));return g;},
  // a round shield 0.36 m of limewood boards, quartered as the Mark paints its own, a black rim and an iron boss; the grip at the origin, the face to +z
  shield:(blue)=>{const g=new THREE.Group(),cols=blue?['#2a5a8a','#e6d8b4']:['#a8382a','#e6d8b4'];
    const face=kidMat('shield'+(blue?'B':'R'),0,{w:128,h:128,rough:.8,draw:(x,w,h)=>{for(let i=0;i<4;i++){x.fillStyle=cols[i%2];x.beginPath();x.moveTo(64,64);x.arc(64,64,64,i*Math.PI/2,(i+1)*Math.PI/2);x.fill();}x.strokeStyle='#1e1a16';x.lineWidth=8;x.beginPath();x.arc(64,64,60,0,7);x.stroke();}});
    const disc=new THREE.CylinderGeometry(.18,.18,.012,28);disc.rotateX(Math.PI/2);const uv=disc.attributes.uv,P=disc.attributes.position;for(let i=0;i<P.count;i++)if(Math.abs(P.getZ(i))>.005)uv.setXY(i,P.getX(i)/.36+.5,P.getY(i)/.36+.5);
    const bk=kidMat('board',0x5c4230,{rough:.9}),o=kidMesh(disc,[bk,face,bk],0,0,.03);g.add(o);
    g.add(kidMesh(new THREE.SphereGeometry(.045,12,6,0,Math.PI*2,0,Math.PI/2),kidMat('boss',0x292624,{rough:.5,metal:.4}),0,0,.036,Math.PI/2,0,0));return g;},
  // a kite of split cane and dyed linen, 0.66 by 0.95 m, an ochre sun on indigo, a tail of rag bows; the bridle's knot at the origin, the face to +z
  kite:()=>{const g=new THREE.Group(),V=THREE.Vector3,cane=kidMat('cane',0xc6ac76),sh=new THREE.Shape();sh.moveTo(0,.5);sh.lineTo(.33,.14);sh.lineTo(0,-.45);sh.lineTo(-.33,.14);sh.closePath();
    const geo=new THREE.ShapeGeometry(sh),uv=geo.attributes.uv,P=geo.attributes.position;for(let i=0;i<P.count;i++)uv.setXY(i,P.getX(i)/.66+.5,(P.getY(i)+.45)/.95);
    g.add(kidMesh(geo,kidMat('kite',0,{w:128,h:128,rough:.85,side:THREE.DoubleSide,draw:(x,w,h)=>{x.fillStyle='#26407a';x.fillRect(0,0,w,h);x.fillStyle='#d8a238';x.beginPath();x.arc(64,75,22,0,7);x.fill();
      for(let i=0;i<12;i++){const a=i*Math.PI/6;x.beginPath();x.moveTo(64+Math.cos(a)*25,75+Math.sin(a)*25);x.lineTo(64+Math.cos(a+.13)*37,75+Math.sin(a+.13)*37);x.lineTo(64+Math.cos(a+.26)*25,75+Math.sin(a+.26)*25);x.fill();}x.strokeStyle='#b8402a';x.lineWidth=5;x.strokeRect(3,3,w-6,h-6);}})));
    kidRod(g,new V(0,-.45,-.006),new V(0,.5,-.006),.004,cane,4);kidRod(g,new V(-.33,.14,-.008),new V(.33,.14,-.008),.004,cane,4);
    const bows=kidMat('bowW',0xd8c69a,{rough:.95,side:THREE.DoubleSide}),red=kidMat('bowR',0xb83424,{rough:.95,side:THREE.DoubleSide}),tail=new THREE.Group();tail.name='tail';g.add(tail);
    for(let i=1;i<10;i++)tail.add(kidMesh(new THREE.PlaneGeometry(.07,.025),i%2?red:bows,0,-.45-i*.22,-.02-i*.04,0,0,Math.sin(i)*.4));return g;},
  // five knucklebones, ivory and worn, 2.5 cm, scattered about the origin on the ground
  bones:(seed)=>{const g=new THREE.Group(),m=kidMat('bone',0xe6dcbc,{rough:.55}),r=pRng(seed||1);
    for(let i=0;i<5;i++){const geo=new THREE.DodecahedronGeometry(1,0);geo.scale(.0125,.008,.009);const a=r()*6.3,d=.03+r()*.16;g.add(kidMesh(geo,m,Math.cos(a)*d,.008,Math.sin(a)*d,r(),r()*6,r()*.5));}return g;},
  bone1:()=>{const g=new THREE.Group(),geo=new THREE.DodecahedronGeometry(1,0);geo.scale(.0125,.008,.009);g.add(kidMesh(geo,kidMat('bone',0xe6dcbc,{rough:.55}),0,0,0,.6,.3,.2));return g;},
  // a terracotta horse on four wheels, 0.2 m long; its nose to +z, the string's knot at its chest
  horse:()=>{const g=new THREE.Group(),V=THREE.Vector3,clay=kidMat('clay',0xb8643a,{rough:.85}),wd=kidMat('wheel',0x806048);
    const body=new THREE.CapsuleGeometry(.035,.1,4,10);body.rotateX(Math.PI/2);g.add(kidMesh(body,clay,0,.1,0));
    kidRod(g,new V(0,.11,.06),new V(0,.17,.1),.022,clay,8,.018);const head=new THREE.CapsuleGeometry(.018,.045,3,8);head.rotateX(1.1);g.add(kidMesh(head,clay,0,.175,.125));
    g.add(kidMesh(new THREE.BoxGeometry(.012,.05,.07),kidMat('mane',0x2a1a12,{rough:.9}),0,.17,.085,-.75,0,0));
    for(const sx of [-1,1])for(const sz of [-1,1]){kidRod(g,new V(sx*.022,.1,sz*.05),new V(sx*.024,.035,sz*.05),.011,clay,6);const wh=new THREE.CylinderGeometry(.028,.028,.01,12);wh.rotateZ(Math.PI/2);g.add(kidMesh(wh,wd,sx*.04,.028,sz*.05));}return g;},
};
// a line through world points, as a thin line (the kite's line, the horse's string); its points are set each frame
function kidLine(n){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const l=new THREE.Line(geo,KIDS.mats.line||(KIDS.mats.line=new THREE.LineBasicMaterial({color:0xd8ccb0})));l.frustumCulled=false;return l;}
function kidLineSet(l,pts){const a=l.geometry.attributes.position;for(let i=0;i<pts.length&&i<a.count;i++)a.setXYZ(i,pts[i].x,pts[i].y,pts[i].z);a.needsUpdate=true;}
// S2206 — a child's game, the driver's pose (kids.js's play() poses the builder's bones by reach; in the game the driver is posed and
// the builder copies it). o.play = {game, k: 0 or 1 of a pair, u: the game's own phase 0..1, set by kidsTick}. Moving games (the hoop at a
// run, the horse at a walk) take the gait from the stride's phase ph and set the arms over it.
function pwPlay(t,o,ph){const K=o.play||{},G=K.game,u=K.u||0,br=Math.sin(t*1.6);let p;
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x),bump=(a,b,x)=>ease((x-a)/(b-a));
  if(G==='hoop'){p=pwRun(ph,o);p.shR=[-.75,0,-.12];p.elR=[-.55,0,0];p.wrR=[.2,0,0];p.spine[0]+=.08;}
  else if(G==='horse'){p=pwWalk(ph,o);p.shR=[.42,0,-.18];p.elR=[-.18,0,0];p.wrR=[0,0,0];p.neck[1]=-.55;p.head[1]=-.25;}
  else{p=pwZero();p.hipsY=PW.HIPS;p.spine=[.02*br,0,0];p.shL=[0,0,.08];p.shR=[0,0,-.08];p.elL=[-.15,0,0];p.elR=[-.15,0,0];
    if(G==='doll'){p.spine[0]+=.08;p.neck=[.3,0,0];p.head=[.15,0,0];p.shL=[-.5,0,.04];p.elL=[-1.15,0,0];p.shR=[-.42,0,-.04];p.elR=[-1.3,0,0];p.hips=[0,.06*Math.sin(t*.7),0];}
    else if(G==='ball'){
      // u on the child's own clock: 0 the release (its mate's comes at .5); the mate's ball lands in both hands at .8, raised from .62,
      // and is drawn back over the shoulder through the wind-up to 1
      const wind=bump(.8,.98,u),fol=u<.18?1-u/.18:0,cat=bump(.62,.74,u)*(1-bump(.8,.88,u));
      p.thL=[-.3*wind,0,.05];p.knL=[.15,0,0];p.thR=[.22,0,-.05];p.knR=[.25,0,0];p.anR=[.1,0,0];p.spine=[.06-.12*wind+.12*fol,-.25*wind,0];p.neck=[-.12,0,0];
      p.shR=[-(.3+2.3*wind+1.1*fol)*(1-cat)-1.35*cat,0,-.12-.2*wind];p.elR=[-(.2+1.3*wind)*(1-cat)-.35*cat,0,0];
      p.shL=[-(.2+1.1*wind)*(1-cat)-1.35*cat,0,.12];p.elL=[-.3*(1-cat)-.35*cat,0,0];}
    else if(G==='spar'){
      // u: 0 to .3 a blow down at the other's shield, else the guard; the other's shield comes up for it
      const s=Math.sin(Math.min(1,u/.3)*Math.PI),blk=K.blk||0;
      p.thL=[-.38,0,.1];p.knL=[.42,0,0];p.anL=[-.04,0,0];p.thR=[.28,0,-.1];p.knR=[.38,0,0];p.anR=[-.66,0,0];p.hipsY=PW.HIPS-.035;
      p.spine=[.1+.22*s,.25,0];p.neck=[-.08,-.2,0];p.head=[-.04,-.05,0];
      p.shR=[-2.3+1.5*s,0,-.32+.1*s];p.elR=[-.95+.75*s,0,0];p.wrR=[.3*s,0,0];
      p.shL=[-1.15-.35*blk,0,.32];p.elL=[-1.35+.2*blk,0,0];}
    else if(G==='kite'){const tg=Math.sin(t*.9)*.5+Math.sin(t*2.3)*.2;
      p.thL=[-.25,0,.06];p.knL=[.12,0,0];p.anL=[.13,0,0];p.thR=[.12,0,-.06];p.knR=[.14,0,0];p.anR=[-.26,0,0];
      p.spine=[-.14+.04*tg,0,0];p.neck=[-.42,0,0];p.head=[-.32,0,0];p.shR=[-1.75-.12*tg,0,-.05];p.elR=[-.45,0,0];p.shL=[-1.5-.12*tg,0,.08];p.elL=[-.65,0,0];}
    else if(G==='bones'){
      // kneeling: k 0 tosses a bone up off the back of the hand and catches it (u), k 1 sweeps the rest up from the ground
      p.thL=[-.12,0,.12];p.thR=[-.12,0,-.12];p.knL=[1.78,0,0];p.knR=[1.78,0,0];p.anL=[.62,0,0];p.anR=[.62,0,0];p.hipsY=PW.L1*Math.cos(.12)+.045+PW.HIPJ;
      if(!K.k){const up=Math.sin(u*Math.PI*2);p.spine=[.36,0,0];p.neck=[.1,0,0];p.head=[.12-.25*Math.max(0,up),0,0];p.shR=[-1.05-.25*up,0,-.08];p.elR=[-.75+.2*up,0,0];p.wrR=[-.4*up,0,0];p.shL=[-.25,0,.1];p.elL=[-.5,0,0];}
      else{const sw=Math.sin(u*Math.PI*2);p.spine=[.72,0,0];p.neck=[-.18,0,0];p.head=[.2,0,0];p.shR=[-.95+.2*sw,0,-.25+.15*sw];p.elR=[-.15,0,0];p.shL=[-.3,0,.12];p.elL=[-.6,0,0];}}}
  return p;}
// where a held thing sits: the builder's palm while its body is shown (fingers f, palm out n, the hand's breadth k index-ward),
// or null past HBODY.mid (the distant copy has no hands to fill)
const _kv=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
function kidPalm(rig,s){const H=rig.hb;if(!H||!H.P||H.L===2||!H.root.visible)return null;const by=H.P.byName,w=by['wrist.'+s],f3=by['finger3-1.'+s],f2=by['finger2-1.'+s],f5=by['finger5-1.'+s];if(!w||!f3||!f2||!f5)return null;
  const W=_kv[0].setFromMatrixPosition(w.matrixWorld),F=_kv[1].setFromMatrixPosition(f3.matrixWorld).sub(W),len=F.length();F.normalize();
  const Kd=_kv[2].setFromMatrixPosition(f2.matrixWorld).sub(_kv[3].setFromMatrixPosition(f5.matrixWorld)).normalize(),N=(s==='L'?F.clone().cross(Kd):Kd.clone().cross(F)).normalize();
  return {p:W.clone().addScaledVector(F,len*.75).addScaledVector(N,.012),f:F.clone(),k:Kd.clone(),n:N};}
// a toy placed in the world frame: at p, its own +y along Y, its +z toward Z
function kidPlace(o,p,Y,Z){const y=Y.clone().normalize(),z=Z.clone().addScaledVector(y,-Z.dot(y)).normalize(),x=y.clone().cross(z);
  o.matrixAutoUpdate=false;o.matrix.makeBasis(x,y,z).setPosition(p);o.matrixWorldNeedsUpdate=true;}
function kidSpots(S,isle,r){const site=S.site,units=KID_GAMES[isle]||KID_GAMES.gatelands,idx=units.map((_,i)=>i);
  for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
  const want=2+Math.floor(r()*3),out=[],taken=[];let n=0;
  const clear=(x,z,R)=>{if(solidAt(x,z))return false;for(let a=0;a<8;a++){const A=a*Math.PI/4;for(const f of [.5,1])if(solidAt(x+Math.cos(A)*R*f,z+Math.sin(A)*R*f))return false;}
    const h=groundY(x,z);for(let a=0;a<4;a++){const A=a*Math.PI/2;if(Math.abs(groundY(x+Math.cos(A)*R,z+Math.sin(A)*R)-h)>R*.18)return false;}return !(typeof SWIM_Y!=='undefined'&&h<=SWIM_Y);};
  for(const ui of idx){const U=units[ui];if(n+U.length>want&&n>=2)continue;const R=KID_ROOM[U[0]];
    for(let t=0;t<40;t++){const a=r()*Math.PI*2,d=4+r()*Math.max(6,Math.min(26,(site.pad||30)*.5)),x=site.x+Math.cos(a)*d,z=site.z+Math.sin(a)*d;
      if(taken.some(q=>Math.hypot(q.x-x,q.z-z)<q.R+R+1.5))continue;if(!clear(x,z,R))continue;
      taken.push({x,z,R});out.push({games:U,x,z,y:groundY(x,z),ry:r()*Math.PI*2,ui});n+=U.length;break;}
    if(n>=want)break;}
  return out;}
function kidsDrop(){const C=KIDS;for(const k of C.list){if(k.g.parent)k.g.parent.remove(k.g);for(const o of k.toys)if(o.parent)o.parent.remove(o);}C.list=[];C.key=null;C.site=null;}
function kidsFill(S,key){const C=KIDS,site=S.site;if(typeof scene==='undefined'||!scene)return 0;let isle='gatelands';
  try{const c=cellOf(site.x,site.z),n=nationKeyOf(c[0],c[1]);if(KID_GAMES[n])isle=n;}catch(e){}
  const r=pRng(pHash('kids|'+key)),spots=kidSpots(S,isle,r);let ci=0;
  for(const U of spots){const pair=U.games.length===2,gap=U.games[0]==='ball'?5:U.games[0]==='spar'?1.5:U.games[0]==='bones'?.95:0,c=Math.cos(U.ry),s=Math.sin(U.ry),T=performance.now()/1000+r()*10;
    U.games.forEach((G,k)=>{const i=ci++,pr=pRng(pHash(`kid:${site.id}:${i}`)),u=pr(),people=isle==='gatelands'&&u<.14?'oldblood':KID_PEOPLE[isle];
      const g=buildNPCMesh({role:'Child',people},{nation:isle,key:`kid:${site.id}:${i}`}),rig=g.userData.rig;
      for(const q in rig.w)rig.w[q]=0;rig.w.play=1;rig.play={game:G,k,u:0,blk:0};
      const off=pair?(k?.5:-.5)*gap:0,x=U.x+s*off,z=U.z+c*off;g.position.set(x,groundY(x,z),z);g.rotation.y=pair&&k?U.ry+Math.PI:U.ry; /* a pair face each other along the line between them */scene.add(g);
      const K={g,rig,G,k,U,T0:T,toys:[],i,dir:pr()<.5?1:-1,a0:pr()*Math.PI*2};
      const add=(o)=>{o.matrixAutoUpdate=false;scene.add(o);K.toys.push(o);return o;};
      if(G==='hoop'){K.hoop=add(KID_TOYS.hoop());K.stick=add(KID_TOYS.stick());}
      else if(G==='ball'&&!k){K.ball=add(KID_TOYS.ball());}
      else if(G==='doll')K.doll=add(KID_TOYS.doll());
      else if(G==='spar'){K.sword=add(KID_TOYS.sword());K.shield=add(KID_TOYS.shield(k===1));}
      else if(G==='kite'){K.kite=add(KID_TOYS.kite());K.line=add(kidLine(13));}
      else if(G==='bones'&&!k){K.bones=add(KID_TOYS.bones(pHash(site.id)));K.bone=add(KID_TOYS.bone1());}
      else if(G==='horse'){K.horse=add(KID_TOYS.horse());K.str=add(kidLine(2));}
      if(pair)K.mate=k?C.list[C.list.length-1]:null;C.list.push(K);});
    const L=C.list;if(pair){L[L.length-1].mate=L[L.length-2];L[L.length-2].mate=L[L.length-1];}}
  C.key=key;C.site=S;return C.list.length;}
// S2397 — no children at play in a town that is dead (burned, abandoned: S.dead or its flags, read live), sick or besieged; read without creating the town's record
function kidsTownOk(S){if(!S||!S.site||S.dead)return false;const T=typeof worldState!=='undefined'&&worldState.towns&&worldState.towns[S.site.id],f=T&&T.flags;
  return !(f&&(f.burned!=null||f.abandoned!=null||f.plague!=null||f.besieged!=null));}
function kidsTick(now,dt){const C=KIDS;if(!C.on||typeof WORLD==='undefined'||typeof SETTLE==='undefined'||typeof hbOn!=='function'||!hbOn())return;
  const out=typeof activeZoneId!=='undefined'&&activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior());
  const h=typeof gameHour==='function'?gameHour():12,day=h>=C.from&&h<C.to;
  if(!out&&day&&(!C.site||Math.hypot(px-C.site.site.x,pz-C.site.site.z)>C.far+10)){let best=null,bd=C.far;
    for(const S of SETTLE.values()){const k=S.site&&S.site.kind;if(k!=='village'&&k!=='town'&&k!=='city'||!kidsTownOk(S))continue;const d=Math.hypot(px-S.site.x,pz-S.site.z);if(d<bd){bd=d;best=S;}}
    if(best){const key=`${best.site.id}:${typeof gameDayNow==='function'?gameDayNow():0}`;if(C.key!==key){kidsDrop();kidsFill(best,key);}}}
  if(!C.list.length)return;
  if(out||!day||!C.site||!kidsTownOk(C.site)||Math.hypot(px-C.site.site.x,pz-C.site.site.z)>C.far+10||C.list.some(k=>k.g.parent!==scene)){kidsDrop();return;}
  const t=now/1000,V=THREE.Vector3,up=new V(0,1,0);
  for(const K of C.list){const g=K.g,rig=K.rig,P=rig.play,U=K.U,fw=new V(Math.sin(g.rotation.y),0,Math.cos(g.rotation.y));
    if(K.G==='hoop'||K.G==='horse'){const R=K.G==='hoop'?3.2:2.2,w=(K.G==='hoop'?2.3:.75)/R*K.dir,a=K.a0+w*(t-K.T0);
      g.position.set(U.x+Math.cos(a)*R,0,U.z+Math.sin(a)*R);g.position.y=groundY(g.position.x,g.position.z);
      const vx=-Math.sin(a)*K.dir,vz=Math.cos(a)*K.dir;g.rotation.y=Math.atan2(vx,vz);fw.set(vx,0,vz);
      if(K.hoop){const b=a+.95/R*K.dir,hx=U.x+Math.cos(b)*R,hz=U.z+Math.sin(b)*R,hy=groundY(hx,hz)+.3,spin=(t-K.T0)*2.3/.3;
        const ax=new V(Math.cos(b),0,Math.sin(b));K.hoop.matrix.makeBasis(up.clone().cross(ax),up,ax).multiply(new THREE.Matrix4().makeRotationZ(-spin*K.dir));
        K.hoop.matrix.setPosition(hx,hy,hz);K.hoop.matrixWorldNeedsUpdate=true;K.hoopAt=new V(hx,hy,hz).addScaledVector(new V(vx,0,vz),-.21).add(new V(0,.2,0));}
      if(K.horse){const b=a-.95/R*K.dir,hx=U.x+Math.cos(b)*R,hz=U.z+Math.sin(b)*R;K.horseAt=new V(hx,groundY(hx,hz),hz);
        kidPlace(K.horse,K.horseAt,up,new V(-Math.sin(b)*K.dir,0,Math.cos(b)*K.dir));}}
    else g.position.y=groundY(g.position.x,g.position.z);
    // the game's phase: a pair shares one clock, half a turn apart (a ball goes there and back; blows are traded)
    const per=K.G==='ball'?3.4:K.G==='spar'?2.6:K.G==='bones'?2.2:1;P.u=(((t-K.T0)/per+(K.k?.5:0))%1+1)%1;
    if(K.G==='spar'&&K.mate){const mu=(((t-K.T0)/per+(K.mate.k?.5:0))%1+1)%1;P.blk=mu<.32?Math.sin(Math.min(1,mu/.3)*Math.PI):0;}
    g.updateMatrixWorld(true);
    const pR=kidPalm(rig,'R'),pL=kidPalm(rig,'L'),shown=!!pR;
    /* S3136 — a child not drawn while the builder's body waits (hbHid, S2661: nearer than HBODY.near) takes its toys out of sight too: the
       hoop rolled round the square on its own, and a doll, a kite and its line, the horse on its string and a pair's ball hung where no child stood */
    const hid=!!rig.hbHid&&!rig.hb;for(const o of [K.hoop,K.doll,K.kite,K.line,K.horse,K.str])if(o)o.visible=!hid;if(K.ball)K.ball.visible=!hid&&!(K.mate&&K.mate.rig.hbHid&&!K.mate.rig.hb);
    if(K.stick){K.stick.visible=shown;if(shown&&K.hoopAt){const d=K.hoopAt.clone().sub(pR.p),L=d.length()+.12;kidPlace(K.stick,pR.p.clone().addScaledVector(d,-.12/(L-.12)),d,fw);K.stick.matrix.scale(new V(1,L,1));}}
    if(K.doll){const ch=g.position.clone().add(new V(0,(rig.g.height||1)*.78*SCALE.PERSON_MODEL*.92,0)).addScaledVector(fw,.17);if(pR&&pL)ch.copy(pR.p).lerp(pL.p,.5).add(new V(0,.05,0)).addScaledVector(fw,.03);kidPlace(K.doll,ch,new V(0,1,0).addScaledVector(fw,-.2),fw);}
    if(K.sword){K.sword.visible=shown;if(shown)kidPlace(K.sword,pR.p,pR.k.clone().addScaledVector(up,.9),pR.n);}
    if(K.shield){K.shield.visible=!!pL;if(pL)kidPlace(K.shield,pL.p.clone().addScaledVector(fw,.04),up,fw);}
    if(K.kite){const tg=Math.sin(t*.9),kp=g.position.clone().addScaledVector(fw,16).add(new V(0,9+.8*tg,0)).add(new V(fw.z,0,-fw.x).multiplyScalar(1.4*Math.sin(t*.37)));
      kidPlace(K.kite,kp,new V(0,1,0).addScaledVector(fw,-.4).add(new V(fw.z,0,-fw.x).multiplyScalar(.25*Math.sin(t*.6))),fw.clone().negate().add(new V(0,-.35,0)));
      const a=pR?pR.p:g.position.clone().add(new V(0,1.3,0)).addScaledVector(fw,.35),pts=[];for(let i=0;i<=12;i++){const q=i/12;pts.push(a.clone().lerp(kp,q).add(new V(0,-1.1*4*q*(1-q),0)));}kidLineSet(K.line,pts);
      const tl=K.kite.getObjectByName('tail');if(tl)tl.children.forEach((b,i)=>{b.position.x=Math.sin(t*2.1+i*.7)*.05*i/9;});}
    if(K.horse&&K.horseAt){const a=pR?pR.p:g.position.clone().add(new V(0,.6,0));kidLineSet(K.str,[a,K.horseAt.clone().add(new V(0,.12,0)).addScaledVector(fw,.05)]);}
    if(K.bones){const mid=K.mate?g.position.clone().lerp(K.mate.g.position,.5):g.position.clone().addScaledVector(fw,.45);mid.y=groundY(mid.x,mid.z);kidPlace(K.bones,mid,up,fw);
      const up1=Math.max(0,Math.sin(P.u*Math.PI*2));K.bone.visible=shown;if(shown){const bp=pR.p.clone().add(new V(0,.04+.3*up1,0));kidPlace(K.bone,bp,up,fw);}}
    if(K.ball){const A=K,B=K.mate;if(B){const u=P.u,hA=kidPalm(A.rig,'R'),hB=kidPalm(B.rig,'R'),cA=kidPalm(A.rig,'L'),cB=kidPalm(B.rig,'L');
      // on the thrower's clock: in flight to B to .3, in B's hand to its release at .5, back in flight to .8, in A's hand to 1
      const fwOf=k=>new V(Math.sin(k.g.rotation.y),0,Math.cos(k.g.rotation.y)),hand=(k,h)=>h?h.p.clone().addScaledVector(h.n,.07):k.g.position.clone().add(new V(0,1.15,0)).addScaledVector(fwOf(k),.3),
        both=(k,h,c)=>h&&c?h.p.clone().lerp(c.p,.5).addScaledVector(fwOf(k),.07):hand(k,h),arc=(a,b,q)=>a.lerp(b,q).add(new V(0,1.1*4*q*(1-q),0));
      const bp=u<.3?arc(hand(A,hA),both(B,hB,cB),u/.3):u<.5?(u<.34?both(B,hB,cB):hand(B,hB)):u<.8?arc(hand(B,hB),both(A,hA,cA),(u-.5)/.3):(u<.84?both(A,hA,cA):hand(A,hA));
      kidPlace(K.ball,bp,up,fw);}}}
}
// ═══ THE BIER (S2273; the road's mourners, Michael's B on #1587, "one in six bound for a gate are mourners with a bier") ════
// Two walk the road with their dead to a gate for the Church's blessing (canon §3.1, the Clearing). Session 2270 walked them side by side
// with nothing between them; now one goes before and one behind, BIER.gap apart, and the bier rides their four hands: two ash poles
// BIER.len long and BIER.w apart, three cross-bars and a board, the dead wrapped in a linen shroud (head behind, feet first) and a pall
// of dark wool over the legs. The bearers' arms are the driver's (pwBear, set on rig.bear: 1 before the bier, -1 behind it), hanging a
// little out to the poles and a little toward the load, the head bowed; the legs walk as ever. Each frame bierTick reads the four palms
// (kidPalm, the builder's body; the driver's wrists beyond it) and lays the poles through them: their middle, their slope from the back
// pair to the front pair, their width. One mesh a material, three draws, about 1,100 triangles, built once a bier. No roll decides
// anything here; the shroud's length is the dead's, seeded by the traveller's id.
const BIER={len:2.9,w:.56,gap:2.5,y:.012,mats:{}};
function bierMat(k){const M=BIER.mats;if(M[k])return M[k];const C={wood:[0x8a6c48,.8],linen:[0xd9d0bb,.92],pall:[0x2a2622,.95]}[k];
  return M[k]=new THREE.MeshStandardMaterial({color:C[0],roughness:C[1],metalness:0,side:k==='pall'?THREE.DoubleSide:THREE.FrontSide});}
function pwBear(p,s){p.shL=[.1*s,0,.13];p.shR=[.1*s,0,-.13];p.elL=[-.12,0,0];p.elR=[-.12,0,0];p.wrL=[0,.3,.05];p.wrR=[0,-.3,-.05];
  p.neck=[p.neck[0]+.08,0,0];p.head=[p.head[0]+.12,0,0];}
function bierBuild(id){const r=pRng(pHash('bier|'+(id||''))),L=1.55+r()*.25,g=new THREE.Group(),parts={wood:[],linen:[],pall:[]};
  const put=(k,geo,x,y,z,rx)=>{if(rx)geo.rotateX(rx);geo.translate(x,y,z);parts[k].push(geo);};
  for(const sx of [-1,1])put('wood',new THREE.CylinderGeometry(.022,.022,BIER.len,7,1),sx*BIER.w/2,0,0,Math.PI/2);
  for(const z of [-.95,0,.95])put('wood',new THREE.BoxGeometry(BIER.w+.03,.035,.05),0,.004,z);
  put('wood',new THREE.BoxGeometry(BIER.w-.06,.018,2.0),0,.03,0);
  // the shroud: a lathe of the body's breadth by length, laid along z, flattened; the feet at +z (the way they go), the head at -z
  const prof=[[0,0],[.045,.01],[.085,.05],[.1,.14],[.095,.3],[.115,.42],[.13,.5],[.155,.62],[.17,.72],[.18,.8],[.19,.86],[.2,.9],[.19,.94],[.12,.965],[.1,.975],[.108,1.0],[.105,1.05],[.085,1.09],[.045,1.115],[0,1.12]];
  const pts=prof.map(([a,b])=>new THREE.Vector2(a,b*L/1.12)),sh=new THREE.LatheGeometry(pts,14);sh.rotateX(-Math.PI/2);sh.scale(1,.62,1);
  sh.translate(0,.039+.2*.62,L/2);parts.linen.push(sh);
  // the pall: a cloth over the legs, laid on the shroud's top and falling over its sides to the board
  const PL=L*.56,pg=new THREE.PlaneGeometry(.66,PL,16,14);pg.rotateX(-Math.PI/2);const pa=pg.attributes.position,rad=t=>{const u=t*1.12;let i=1;while(i<prof.length-1&&prof[i][1]<u)i++;const [a0,b0]=prof[i-1],[a1,b1]=prof[i];return a0+(a1-a0)*Math.max(0,Math.min(1,(u-b0)/((b1-b0)||1)));};
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i)+L/2-PL/2,t=(L/2-z)/L,R=rad(t)+.012,ax=Math.abs(x);let y;
    if(ax<R)y=.039+.2*.62+Math.sqrt(R*R-ax*ax)*.62;else y=.039+.2*.62-Math.min(.2*.62+.005,(ax-R)*2.2);pa.setXYZ(i,x,y,z);}
  pg.computeVertexNormals();parts.pall.push(pg);
  let tris=0;for(const k in parts){const geo=hbMergeGeos(parts[k]);parts[k].forEach(q=>q.dispose());const m=new THREE.Mesh(geo,bierMat(k));m.name='bier:'+k;m.castShadow=true;m.receiveShadow=k!=='pall';g.add(m);tris+=(geo.index?geo.index.count:geo.attributes.position.count)/3;}
  g.userData.tris=tris;g.userData.bier=true;g.matrixAutoUpdate=false;return g;}
// three's mergeGeometries for the few plain geometries the bier is made of (position, normal, an index; the vendored three has no addons)
function hbMergeGeos(list){const P=[],N=[],I=[];for(const q of list){const g=q.index?q:q,p=g.attributes.position,n=g.attributes.normal,b=P.length/3;
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));}
    if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)I.push(ix[i]+b);}else for(let i=0;i<p.count;i++)I.push(b+i);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);g.computeBoundingSphere();return g;}
// a bearer's dress: nothing held, no long cloak, cape or mantle over the arms that go out to the poles, and its cloth greyed and darkened for mourning
const HB_BEARER_STRIP={cloak:null,cloakFur:null,cape:null,mantle:null,spear:null,staff:null,crossbow:null,basket:null,basketCloth:null,lantern:null,shield:null,
  chair:null,sword:null,book:null,tankard:null,hammer:null,pipe:null,backpack:null,satchel:null};
function hbBearerDress(G){const D=Object.assign({},G.dress,HB_BEARER_STRIP);
  for(const k in D){const v=D[k];if(Array.isArray(v)&&v.length===3&&v.every(c=>typeof c==='number'&&c>=0&&c<=1)){const l=.3*v[0]+.59*v[1]+.11*v[2];D[k]=v.map(c=>(c*.35+l*.65)*.5+.03);} /* toward grey, then darker */}return D;}
// the road's tick hands the bier its two bearers (D.npc before, D.follow[0].npc behind) once, and calls bierTick after it has set them
function bierAttach(D){const F=D.follow&&D.follow[0];if(!F)return null;F.side=0;F.back=BIER.gap;F.trail=true;
  const a=D.npc.g.userData.rig,b=F.npc.g.userData.rig;if(a)a.bear=1;if(b)b.bear=-1;const g=bierBuild(D.T&&D.T.id);D.bier=g;return g;}
const _bv=[0,1,2,3,4,5,6].map(()=>new THREE.Vector3()),_bm=new THREE.Matrix4();
/* S3137 — a walker not drawn while the builder's body waits (hbHid, S2661): what rides in its hands (a bier, a handcart, a led horse's reins) waits with it, as a child's toys do (S3136) */
function hbUnseen(N){const r=N&&N.g&&N.g.userData.rig;return !!(r&&r.hbHid&&!r.hb);} /* a body attached by another road (a room's rush, a suite) leaves hbHid as it was */
function bierHands(N,o){const g=N.g,rig=g.userData.rig;g.updateMatrixWorld(true);const pl=rig&&kidPalm(rig,'L'),pr=rig&&kidPalm(rig,'R');
  if(pl&&pr){o[0].copy(pl.p);o[1].copy(pr.p);return true;}
  if(rig&&rig.B&&rig.B.wrL&&rig.B.wrR){rig.B.wrL.getWorldPosition(o[0]);rig.B.wrR.getWorldPosition(o[1]);const d=.07*(rig.g.height||1);o[0].y-=d;o[1].y-=d;return true;}return false;}
function bierTick(D){const G=D.bier,F=D.follow&&D.follow[0];if(!G||!F)return;const A=[_bv[0],_bv[1]],B=[_bv[2],_bv[3]];
  if(!bierHands(D.npc,A)||!bierHands(F.npc,B)){G.visible=false;return;}G.visible=D.npc.g.visible!==false&&!hbUnseen(D.npc)&&!hbUnseen(F.npc);
  const fm=_bv[4].copy(A[0]).add(A[1]).multiplyScalar(.5),bm=_bv[5].copy(B[0]).add(B[1]).multiplyScalar(.5);
  const z=_bv[6].copy(fm).sub(bm);if(z.lengthSq()<1e-6)return;z.normalize();
  const x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),w=(A[0].distanceTo(A[1])+B[0].distanceTo(B[1]))/2,k=Math.max(.7,Math.min(1.5,w/BIER.w));
  const c=fm.add(bm).multiplyScalar(.5).addScaledVector(y,-BIER.y);
  _bm.makeBasis(x.multiplyScalar(k),y,z).setPosition(c);G.matrix.copy(_bm);G.matrixWorldNeedsUpdate=true;G.userData.w=w;}
// ═══ THE HANDCART (S2282; the road's families, Michael's B on #1587, "a family with a handcart from a town you let fall") ═══
// Session 2276 walked a fallen town's families as a man and a woman side by side, with nothing of their goods. Now the man pushes a
// two-wheeled handcart before him and the woman walks at his side. The cart: two ash shafts CART.len from the grips to the axle, a bed of
// boards with low sides, an iron-shod pair of spoked wheels CART.r in radius, and what they could carry, seeded by the family's id: a
// chest, sacks, a rolled bedding, a pot, a stool. The pusher's arms are the driver's (pwPush, on rig.push), reaching forward and down to
// the grips, the back a little bent; the legs walk as ever. Each frame cartTick reads his palms (kidPalm; the driver's wrists beyond the
// builder's level), lays the grips through them, and pitches the shafts down to the axle, which it sets on the road CART.len ahead; the
// wheels turn by the ground the axle covers. One mesh a material for the cart and two for the wheels, under 2,500 triangles, built once a
// cart. Nothing here decides an outcome: the load is the family's own, by its id.
const CART={len:1.7,hw:.3,r:.42,track:.52,mats:{}};
function cartMat(k){const M=CART.mats;if(M[k])return M[k];const C={wood:[0x8f7250,.82],dark:[0x5a4532,.85],iron:[0x3a3836,.6,.5],hemp:[0xb09a72,.95],wool:[0x6e5a48,.95],blue:[0x4a5868,.95],red:[0x7a4438,.95]}[k];
  return M[k]=new THREE.MeshStandardMaterial({color:C[0],roughness:C[1],metalness:C[2]||0});}
function pwPush(p){p.shL=[-.36,0,.1];p.shR=[-.36,0,-.1];p.elL=[-.3,0,0];p.elR=[-.3,0,0];p.wrL=[.15,.3,.05];p.wrR=[.15,-.3,-.05];
  p.spine=[p.spine[0]+.16,p.spine[1]*.3,p.spine[2]];p.head=[p.head[0]-.1,0,0];}
function cartBuild(id){const r=pRng(pHash('cart|'+(id||''))),g=new THREE.Group(),parts={wood:[],dark:[],iron:[],hemp:[],wool:[],blue:[],red:[]},wp={wood:[],iron:[]};
  const L=CART.len,hw=CART.hw,R=CART.r,T=CART.track;
  const box=(k,w,h,d,x,y,z,ry,P)=>{const q=new THREE.BoxGeometry(w,h,d);if(ry)q.rotateY(ry);q.translate(x,y,z);(P||parts)[k].push(q);};
  // the shafts, the grips at z 0, the axle at z L; the bed sits on them from 0.55 m to past the axle
  for(const sx of [-1,1]){const q=new THREE.CylinderGeometry(.024,.024,L+.3,7,1);q.rotateX(Math.PI/2);q.translate(sx*hw,0,(L+.3)/2-.02);parts.wood.push(q);}
  const z0=.55,z1=L+.28,bw=.86,by=.045;box('wood',bw,.025,z1-z0,0,by,(z0+z1)/2);
  for(const z of [z0+.06,(z0+z1)/2,z1-.06])box('dark',bw+.04,.04,.06,0,by-.03,z);
  for(const sx of [-1,1])box('wood',.025,.2,z1-z0,sx*(bw/2),by+.11,(z0+z1)/2);
  box('wood',bw,.2,.025,0,by+.11,z1);box('wood',bw,.12,.025,0,by+.07,z0);
  // the axle, under the shafts at the hub
  {const q=new THREE.CylinderGeometry(.03,.03,2*T+.12,6,1);q.rotateZ(Math.PI/2);q.translate(0,0,L);parts.iron.push(q);}
  // the load: a chest at the front, then two or three sacks, the bedding rolled across, a pot or a stool on top; by the family's id
  const top=by+.0125,dye=['wool','blue','red'][Math.floor(r()*3)];let z=z1-.06;
  const chest=r()<.75;if(chest){const cw=.5+r()*.15,cd=.32,ch=.3;box('dark',cw,ch,cd,(r()-.5)*.1,top+ch/2,z-cd/2);box('iron',cw+.01,.03,cd+.01,0,top+ch-.04,z-cd/2);z-=cd+.03;}
  const ns=2+Math.floor(r()*2);for(let i=0;i<ns;i++){const q=new THREE.SphereGeometry(.2,10,7);const sx=.9+r()*.25,sy=.75+r()*.3,sz=.8+r()*.3;q.scale(sx,sy,sz);
    const x=(i%2?1:-1)*(.17+r()*.05),zz=z-.18-Math.floor(i/2)*.32;q.translate(x,top+.2*sy*.92,zz);parts.hemp.push(q);}
  const zb=z-.18-Math.floor((ns-1)/2)*.32-.3;{const q=new THREE.CylinderGeometry(.13,.13,bw-.06,12,1);q.rotateZ(Math.PI/2);q.translate(0,top+.13,Math.max(z0+.15,zb));parts[dye].push(q);
    for(const sx of [-.25,.25]){const t=new THREE.TorusGeometry(.135,.012,4,12);t.rotateY(Math.PI/2);t.translate(sx,top+.13,Math.max(z0+.15,zb));parts.hemp.push(t);}}
  if(r()<.6){const pts=[[0,0],[.1,0],[.13,.04],[.14,.1],[.12,.15],[.1,.17],[.11,.18]].map(([a,b])=>new THREE.Vector2(a,b)),q=new THREE.LatheGeometry(pts,12);q.translate(-.05+(r()-.5)*.1,top+.33,z-.15);parts.iron.push(q);}
  else{const sy0=top+.36,sz0=z-.2;box('dark',.32,.035,.32,0,sy0,sz0);for(const a of [0,1,2,3]){const ax=(a%2?1:-1)*.11,az=(a<2?1:-1)*.11;const q=new THREE.CylinderGeometry(.016,.016,.28,5,1);q.translate(ax,sy0+.155,sz0+az);parts.dark.push(q);}} /* a stool, legs up */
  // the wheels: an iron tyre, a felloe, a hub and eight spokes, centred on the axle (their own group, turned by cartTick)
  for(const sx of [-1,1]){const x=sx*T;
    {const q=new THREE.TorusGeometry(R-.02,.022,5,22);q.rotateY(Math.PI/2);q.translate(x,0,0);wp.iron.push(q);}
    {const q=new THREE.TorusGeometry(R-.06,.03,4,22);q.rotateY(Math.PI/2);q.translate(x,0,0);wp.wood.push(q);}
    {const q=new THREE.CylinderGeometry(.06,.06,.12,8,1);q.rotateZ(Math.PI/2);q.translate(x,0,0);wp.wood.push(q);}
    for(let i=0;i<8;i++){const q=new THREE.BoxGeometry(.022,R-.08,.03);q.translate(0,(R-.08)/2+.03,0);q.rotateX(i*Math.PI/4);q.translate(x,0,0);wp.wood.push(q);}}
  let tris=0;const add=(P,par,nm)=>{for(const k in P){if(!P[k].length)continue;const geo=hbMergeGeos(P[k]);P[k].forEach(q=>q.dispose());const m=new THREE.Mesh(geo,cartMat(k));m.name=nm+k;m.castShadow=true;m.receiveShadow=true;par.add(m);tris+=geo.index.count/3;}};
  add(parts,g,'cart:');const W=new THREE.Group();W.position.set(0,0,L);W.name='cart:wheels';add(wp,W,'wheel:');g.add(W);
  g.userData.tris=tris;g.userData.cart=true;g.userData.wheels=W;g.userData.roll=0;g.matrixAutoUpdate=false;return g;}
// the road's tick hands the cart its pusher (D.npc) once, and calls cartTick after it has set him
function cartAttach(D){const a=D.npc&&D.npc.g.userData.rig;if(!a)return null;a.push=1;const g=cartBuild(D.T&&D.T.id);D.cart=g;return g;}
const _cv=[0,1,2,3,4].map(()=>new THREE.Vector3()),_cm=new THREE.Matrix4();
function cartTick(D){const G=D.cart;if(!G)return;const H=[_cv[0],_cv[1]];if(!bierHands(D.npc,H)){G.visible=false;return;}G.visible=D.npc.g.visible!==false&&!hbUnseen(D.npc);
  const h=_cv[2].copy(H[0]).add(H[1]).multiplyScalar(.5),ang=D.npc.g.rotation.y,fx=Math.sin(ang),fz=Math.cos(ang),L=CART.len,gy=(x,z)=>typeof roadY==='function'?roadY(x,z):typeof worldH==='function'?worldH(x,z):0;
  // the axle CART.len from the grips, on the ground ahead: two passes find where the shafts' slope lands it
  let ax=h.x+fx*L*.9,az=h.z+fz*L*.9,ay=gy(ax,az)+CART.r;
  for(let i=0;i<2;i++){const dy=Math.min(L*.95,Math.abs(h.y-ay)),dh=Math.sqrt(L*L-dy*dy);ax=h.x+fx*dh;az=h.z+fz*dh;ay=gy(ax,az)+CART.r;}
  const z=_cv[3].set(ax-h.x,ay-h.y,az-h.z).normalize(),x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),w=H[0].distanceTo(H[1]),k=Math.max(.8,Math.min(1.3,w/(2*CART.hw)));
  _cm.makeBasis(x.multiplyScalar(k),y,z).setPosition(h);G.matrix.copy(_cm);G.matrixWorldNeedsUpdate=true;G.userData.w=w;
  const U=G.userData,last=U.axle;if(last){const d=Math.hypot(ax-last.x,az-last.z);if(d<3)U.roll+=d*Math.sign((ax-last.x)*fx+(az-last.z)*fz||1);last.x=ax;last.z=az;}else U.axle={x:ax,z:az};
  U.wheels.rotation.x=U.roll/CART.r;U.ay=ay-CART.r;}
// ═══ THE BUILDER'S BODIES (v80 S1195, card F4) ═══════════════════════════════════════════════════════════════════════════
// On the new look a townsperson wears the builder's body (docs/design/character-builder.md): MakeHuman's CC0 body morphed by
// a genome, its 163-bone skeleton, the wardrobe and the hair cards, all from docs/prototypes/levelup/people.js, which the
// new look loads as vendor/people.builder.js beside MakeHuman's pack, vendor/mh-pack.js (both made by
// scripts/people_bundle.py; window.HB is the builder). The old body stays underneath as the driver: personGenome still decides
// who someone is (name, role, sex, age, people, stature), buildPerson still builds the 17-bone rig, and tickPeople still poses
// it (idle, walk, run, wave, sleep, the ragdoll). The builder's skeleton copies the driver's joints each frame (hbPose), so
// every pose the game has today reaches the new body with no code of its own. Three levels by the eye's distance:
//   0, under HBODY.near: the builder's body whole;
//   1, to HBODY.mid: the same body baked into one mesh (hbMerge, Session 1196): the skin, the garments and what is carried, in
//      their colours, on the same skeleton, without the cards (hair, brows, beard, moustache) and eyes; one draw call;
//   2, beyond: the driver's own distant copy (geoLo), tinted from the genome's skin, hair and clothes, one draw call.
// The shadow is always the driver's distant copy (the townsfolk's swap below), so the builder's meshes cast none.
// A genome is seeded by place and name (`<site>:<name>`, the cache key buildNPCMesh already uses for "the same person in the
// same place"), never Math.random: the same villager looks the same on every load and to everyone. A body is built when its
// person first comes within HBODY.build of the eye, the nearest first, one at a time at most every HBODY.gap ms, and never while
// the world still has cells to load (makePerson takes 0.3 to 1.1 s on a CI runner's CPU, and the loading comes first); until then
// the distant copy stands in. Only the body changes: names, roles, schedules and outcomes do not.
const HBODY={on:true,near:16,mid:42,build:46,gap:250,holdMs:1500,room:null,rush:0,held:false,heldAt:0,heldMs:0,slice:8,job:null,worst:0,frames:0,last:-1e9,ms:0,n:0,swap:null,cards:/^(hair|brows|beard|moust)$/};
const HB_RIGS=new Set();
const HB_GENOMES=new Map();
/* S1259 (F10) — how many builder bodies have been hung on drivers: a corpse's search (bodyAimed) collects its bones again when it moves */
let HB_ATTACH_N=0;
// the driver's joints and the builder's bones they move, parents first
const HB_MAP=[['hips','root'],['spine','spine05'],['neck','neck01'],['head','head'],['shL','upperarm01.L'],['elL','lowerarm01.L'],['wrL','wrist.L'],
  ['shR','upperarm01.R'],['elR','lowerarm01.R'],['wrR','wrist.R'],['thL','upperleg01.L'],['knL','lowerleg01.L'],['anL','foot.L'],
  ['thR','upperleg01.R'],['knR','lowerleg01.R'],['anR','foot.R']];
function hbOn(){return HBODY.on&&window.OG_LOOK==='new'&&typeof HB!=='undefined'&&typeof MH_PACK!=='undefined';}
// the builder's genome for a game genome: its people, sex and age from personGenome, the rest rolled inside the people's ranges
function hbGenome(g){let G=HB_GENOMES.get(g.hbKey);if(G&&(G.guardTier||0)===(g.guardTier||0))return G;HB.loadPack(); /* S2541 — a guard's genome is made again when the town's fortune changes his tier */
  const people=HB.PEOPLES[g.people]?g.people:'gatelander',cast=hbCastName(g);
  G=cast?HB.castGenome(cast,{people}):HB.rollGenome(g.hbKey,{people,g:g.female?0:1,child:!!g.child,old:g.age==='elder'});
  // a guard is known by his mail, helm and spear (the town's guards keep their old kit's role; the armour tiers are F10's)
  if(GUARD_ROLE.test(g.role||''))G.dress=hbGuardDress(people,G,g.guardTier);
  if(/:hand:\d+:Deckhand$/.test(g.hbKey||''))G.dress=hbDeckDress(g.hbKey); /* S1941 — a merchantman's hand, dressed for her deck */
  if(/^crew:/.test(g.hbKey||'')){const m=/carpenter|cook|navigator/.exec(g.role||''),C=m&&CREW_BODY[m[0]];if(C){G.dress=Object.assign({},G.dress,CREW_STRIP,C.dress);if(m[0]==='cook')hbApronShows(g,G.dress,pHash(g.hbKey+'|trade')>>>0);}} /* S1779 — her crew's working dress; S2525 the cook's apron set on a darker tunic */
  if(/^(ring|kid):/.test(g.hbKey||''))G.dress=Object.assign({},G.dress,{cloak:null,hood:null,staff:null,spear:null,crossbow:null,shield:null,basket:null,lantern:null,sword:null,chair:null,book:null,tankard:null,hammer:null,pipe:null,satchel:null}); /* S2197 — a watcher on the ring's planks carries nothing and wears no cloak to pass through the bench */
  if(g.carter||g.rider)G.dress=Object.assign({},G.dress,HB_BEARER_STRIP); /* S2282 — a handcart's pusher: nothing in the hands, no cloak for the arms to reach through */
  if(g.bearer)G.dress=hbBearerDress(G); /* S2273 — a bier's bearer: in mourning, nothing in the hands, no cloak for the arms to pass through */
  if(!cast&&g.gear==='stick'&&!(G.dress&&G.dress.staff))G.dress=hbRoleStaff(g,G); /* S1980 — the elder's and the hermit's staff */
  if(!cast&&!g.child&&HB_PACK_ROLE.test(g.role||''))G.dress=hbRolePack(g,G); /* S2239 — a traveller's pack, by island */
  if(!cast)G.dress=hbRoadVeil(g,G); /* S2343 — an Aurennais on the road draws the wrap's end across the face */
  if(!cast&&!g.child){const O=hbOfficeDress(g,G);if(O)G.dress=O;} /* S2242 — the lord's forester and the Church's inquisitor */
  if(!cast&&g.guildHead)G.dress=hbGuildDress(g,G); /* S2329 (#1658 B) — a guild's head in its livery over their people's own */
  if(!cast&&!g.child&&!g.guildHead&&!g.power){const T=hbTradeDress(g,G);if(T)G.dress=T;} /* S2503 — the smith's leather apron and hammer, the innkeeper's linen apron */
  G=hbCloakWorn(G,hbColdLand(g)); /* S2724 (#2082 C) — a long cloak worn back over the shoulders, unless drawn round for a reason */
  HB_GENOMES.set(g.hbKey,G);return G;}
/* S2724 (Michael's C on #2082, 26 Nov: "A, closed only for hood up, burnous and snow"). A townsperson's long cloak was hung closed at
   the throat (people.js: 0.38 rad either side of the front open), so it wrapped the arms, which were held still at the hips under it
   (hbCloakArms) and came out through the front at any gesture. Now it is worn back as S2699's prototype drew it (the kit's D.cloakBack:
   1.3 rad open, over the tops and fronts of the shoulders, pinned at each), and the arms swing free in front of it. It stays closed round
   the front only where it is drawn round for a reason: its hood up, the burnous (sewn shut, the kit's own rule), and in the snow, which
   is the Mark's cold land (its nation's climate) and anywhere out of doors in winter (hbSeasonDress). A shoulder cape is unchanged */
function hbColdLand(g){return !!(g&&typeof NATIONS!=='undefined'&&NATIONS[g.nation]&&NATIONS[g.nation].climate==='cold');}
function hbCloakWorn(G,cold){const D=G&&G.dress;if(!D||!D.cloak||D.cape)return G;const back=D.hood!=='up'&&!D.burnous&&!cold;
  return !!D.cloakBack===back?G:{...G,dress:{...D,cloakBack:back}};}
/* S2353 (backlog L1: OG-048's Crown guards, OG-025's hold guards, OG-044's Compact guards) — a town's guard dressed by their people, in the
   kit's own guard dress (builder.check.mjs's pictures: builder-armour-crown, -shield-crown, builder-scales-guard, -scales-kit). Every guard
   wore the same iron mail, kettle helm and spear. Now a Gatelander guard is the Crown's: the mail under a crimson tabard edged in gold. A
   Markman is a hold guard: the mail and the helm with a round shield on the left arm, painted red and quartered in blue (the Mark's cuff
   bands). An Aurennais is the Compact's: blue and white (not the Crown's red), a cuirass of bronze scales, a bronze helm and a bronze-faced
   round shield. The Old Blood rule nobody, so a guard of theirs keeps the plain mail. Each keeps their own roll under it (face, hair, the
   tunic's colour but the Compact's blue); what the hands held, a cloak (the spear's arm reaches through it, and a shield would be slung)
   and what the armour covers go. The spear is every guard's (the driver holds it) */
const HB_GUARD_STRIP={mail:[.55,.56,.58],helm:[.42,.43,.45],spear:[.46,.33,.2],cloak:null,cloakFur:null,hood:null,cape:null,basket:null,basketCloth:null,
  staff:null,lantern:null,shield:null,crossbow:null,sword:null,tankard:null,hammer:null,book:null,pipe:null,chair:null,satchel:null,backpack:null,apron:null,
  coat:null,coatFur:null,coatHood:null,robe:null,burnous:null,mantle:null,shoulderWrap:null,sash:null,sashBelt:null,waistcoat:null,wrap:null,scarf:null,veil:null};
const HB_GUARD={
  gatelander:{tabard:[.55,.08,.08],tabardTrim:[.72,.55,.2],tabardLen:.7},
  markman:{mail:[.5,.51,.53],helm:[.46,.47,.49],shield:[.5,.14,.12],shieldPaint:[.2,.28,.45]},
  aurennais:{tunic:[.16,.3,.55],trousers:[.86,.84,.78],mail:[.62,.45,.22],scales:true,helm:[.62,.45,.22],shield:[.62,.45,.22],shieldRim:[.6,.45,.22],
    shieldMetal:true,cuffs:null,beltCoins:null,necklace:null}};
/* S2359 (L1, OG-025; S2353's owed note) — the hold guard's fur. OG-025 draws the Mark's guard with fur over the shoulders of the mail, and
   S2353 stripped it with the cloak. A cloak cannot go back on (the kit slings a shield under one, and the spear's arm reaches through it),
   but the kit's fur mantle (S1203's cut) ends at the shoulder's point, over the mail and clear of both arms: a hold guard keeps the mantle
   they rolled (most Markmen roll one) and one who rolled none wears it in wolf grey */
const HB_GUARD_FUR=[.4,.37,.33];
function hbGuardDress(people,G,tier){const D=Object.assign({},G.dress||{},HB_GUARD_STRIP,JSON.parse(JSON.stringify(HB_GUARD[people]||{})));
  if(people==='aurennais'&&D.skirtColor)D.skirtColor=D.tunic.slice(); /* a woman of the Compact in its blue to the ankle, as builder-scales-woman */
  if(people==='markman')D.mantle=((G.dress||{}).mantle||HB_GUARD_FUR).slice(); /* S2359 — OG-025's hold guard in fur at the shoulders: their own mantle, or wolf grey */
  hbGuardTierDress(D,tier);G.guardTier=tier||0;
  return D;}
/* S2541 (the systems builder's note of 22 Nov; S2387's owed change) — a guard's armour by the town's fortune again, on the builder's body.
   S395 (Michael's C on #87) put a poor town's guards (prosperity under 40) in wooden lamellar, the rest in iron mail and a captain in steel
   plate; the builder's guard dress (S2353) was by people alone, so on the new look a town's fortune changed nothing a guard wore. The
   people's dress stays (the Crown's tabard, the hold's shield and fur, the Compact's blue), and the armour under it is the tier's, as the
   player's own is (tpHBDress, S1260 and S1263): Wooden the builder's scales in the wood's own tone over the tunic's sleeves, boards on the
   forearms and a boiled-leather helm; Iron the people's own (mail; the Compact's bronze scales); Steel a plate cuirass with gauntlets,
   greaves and cuisses, and the kettle helm in steel, not the tier's shut helm, so a captain is still known by his face */
/* S2547 — the Wooden boards and the boiled-leather helm matte, with no metal (people.js's scales 'wood' and helmKind 'leather'): in the
   bronze's shader they read as polished copper */
const HB_GUARD_TIER={1:{c:()=>new THREE.Color(MATERIALS[0].blade).lerp(new THREE.Color(0xc89a62),.3),helm:[.36,.24,.14]},4:{c:()=>new THREE.Color(MATERIALS[3].blade)}};
function hbGuardTierDress(D,tier){const T=HB_GUARD_TIER[tier];if(!T||typeof MATERIALS==='undefined')return D;const c=T.c(),m=[c.r,c.g,c.b];
  if(tier===1){D.mail=m;D.scales='wood';D.plate=null;D.helm=T.helm.slice();D.helmKind='leather';D.vambrace=m.slice();D.vambraceKind='wood';D.gloves=[.29,.19,.13];D.glovesKind='leather';}
  else{D.mail=m;D.scales=null;D.plate='plate';D.helm=m.slice();D.vambrace=m.slice();D.vambraceKind='sheet';D.gloves=m.slice();D.glovesKind='sheet';D.greaves=m.slice();D.greavesKind='sheet';D.cuisses=true;}
  return D;}
/* S2343 (backlog L1, OG-109's Aurenne travel column; the kit's veil, S1237, worn by no one until the road had people) — the veil on
   the road. One of the road's people (a merchant, a pilgrim or a mourner, the post rider, a family with its cart: def.roadfolk, keyed
   `#road:`) who is Aurennais and wears a wrap that is not a headscarf draws its end across the face, three in five, against the dust and
   the sun: in the Aurennais' indigo two in three, else the wrap's own cloth. people.js's own rule leaves it off under a helm or a raised
   hood. From a stream keyed by the genome's key, so a traveller wears it every time you meet them; nobody at home wears it. */
const HB_VEIL={p:.6,indigo:[.12,.14,.3],pIndigo:2/3};
function hbRoadVeil(g,G){const D=G.dress||{},k=g.hbKey||'';if(!/#road:/.test(k)||g.people!=='aurennais'||!D.wrap||D.scarf||D.veil)return D;
  const r=pRng(pHash(k+'|veil'));if(r()>=HB_VEIL.p)return D;return Object.assign({},D,{veil:r()<HB_VEIL.pIndigo?HB_VEIL.indigo:true});}
/* S2239 (#1504 B; owed by Session 2217's "Needs eyes") — a traveller's pack. The pack the player buys is on their back by island (S2217,
   TP_PACK in 54-thirdperson.js), and nobody else wore one. Whoever's role says they are on the road (the coaching inns' travellers waiting
   for the coach, a travelling merchant or scholar, a pedlar, a pilgrim) now carries the same pack by the nation they stand in: the
   Gatelands' willow creel, the Mark's birch frame, Aurenne's saddle-roll. The cast keep their sheet (Corwin). A walking staff stays; the
   pack is rigid on the chest bone, so nothing else changes */
const HB_PACK_ROLE=/travel|pedlar|pilgrim/;
/* S2242 (#1540 B, law in three registers: "one bodies for the forester and the inquisitor"; OG-048, OG-091) — two officers of the law,
   dressed by their office whatever they rolled. The lord's forester, the witness of a chase in the Gatelands: moss-green wool and a leather
   jerkin for the wood, leg wraps and boots, a crossbow in the fist, and the lord's crimson only as a short hooded cape, so he reads as
   the lord's man at the chase's crimson edge. The Church's inquisitor in a Prior's town, who hears the sacrilege notes (OG-091's Brother
   Alain: "hooded, white over mail", the sheet's red cross made the Weaver's shuttle, canon §4.1): mail under a long white tabard edged
   in red with the red shuttle on the breast, a white hood (the kit's cowl, so no cloak hides the mail or the sign), and nothing in his hands (the kit's book carries the herald's wheel). No one has the role yet: the
   systems builder's forester and inquisitor take it by their role's word. Not a guard (GUARD_ROLE, whose "warden" a forester avoids) */
const HB_OFFICE_STRIP={cowl:null,cloak:null,cloakFur:null,hood:null,cape:null,mantle:null,spear:null,staff:null,crossbow:null,basket:null,basketCloth:null,
  lantern:null,shield:null,chair:null,burnous:null,apron:null,bib:null,robe:null,coat:null,hammer:null,tankard:null,book:null,pipe:null,backpack:null,
  sash:null,sashBelt:null,shoulderWrap:null,skirt:null,skirtColor:null,helm:null,mail:null,scales:null,plate:null,wrap:null,scarf:null,sandals:null};
const HB_OFFICE=[
  {re:/forester|gamekeeper|verderer/,dress:{tunic:[.26,.33,.2],trousers:[.3,.27,.2],boots:[.24,.17,.11],legWraps:[.45,.38,.3],belt:[.24,.17,.11],
    waistcoat:[.36,.24,.15],waistcoatLeather:true,cloak:[.5,.12,.1],cape:true,cloakLen:.55,hood:'up',crossbow:[.42,.3,.2]}},
  {re:/inquisitor/,dress:{tunic:[.3,.3,.32],trousers:[.3,.3,.32],boots:[.2,.16,.12],belt:[.24,.17,.11],mail:[.55,.56,.58],tabard:[.88,.86,.8],
    tabardTrim:[.62,.1,.08],tabardLen:.9,tabardSign:'shuttle',tabardSignCol:[.62,.1,.08],cowl:[.86,.84,.78]}}];
function hbOfficeDress(g,G){const P=g.power&&HB_POWER[g.power];
  if(P){const D=Object.assign(Object.fromEntries((HB.GARMENTS||[]).map(k=>[k,null])),HB.DRESS_FLAGS,HB_OFFICE_STRIP,{skirt:g.female?'long':'short'},JSON.parse(JSON.stringify(P)));
    if(g.female&&g.power==='lord'){D.sword=null;D.swordMake=null;D.skirtColor=D.trousers;}
    if(!g.female&&!D.trousers&&!D.robe)D.trousers=[.24,.2,.16];return D;} /* a man under a woman's sheet (the Elder's) takes dark wool trousers */
  const o=HB_OFFICE.find(o=>o.re.test(String(g.role||'').toLowerCase()));if(!o)return null;
  return Object.assign({},G.dress||{},HB_OFFICE_STRIP,o.dress);}
/* S2260 (#1566 B, "Dressed by rank, nation by nation"; L1, OG-042) — the powers' costume. The head of every town stands by its well
   (lordFor, `_lord`, titled by its nation's NATIONS.titles), and wore what the townsfolk roll, a Mark captain a guard's mail and spear.
   Now the office is dressed as the concept artist's sheet has it at level b (docs/prototypes/levelup/powers.js, the kit's own garments):
   the Crown's lord or lady (and a town's Mayor, the Crown's man over a town) in crimson with fur, a gold hem, the herald's brooch and
   the gold chain, an arming sword in a lord's hand, a lady's long gown in its place; a Gatelands village Elder in the green cape with the
   crimson hem and the carved staff; the League's captain in black with the wolf collar and iron, the Norse sword; the Mark's reeve (a
   town's and a port's) in plain good wool, the leather waistcoat, a short grey cape with wolf and the ash staff; the Compact's Prior in
   white with the blue stole edged gold, a gold amulet and the gilt book; the Factor in ivory with a blue border, the circlet with its
   blue stone, gold earrings, the ledger and the seal on a sandal-leather belt (the seal hangs from it). The person keeps their own roll (face, sex, age, stature); only the dress is the
   office's. The Old Blood rule nobody, so no town has an elder of theirs; a Gatelands Harbour Reeve or garrison Captain, the Mark's and
   Aurenne's village Elders and Aurenne's Marshal have no sheet and keep the roll */
const HB_POWER_TITLE={gatelands:{lord:'lord',lady:'lord',mayor:'lord',elder:'elder'},mark:{captain:'captain',reeve:'reeve','harbour reeve':'reeve'},
  aurenne:{prior:'prior',factor:'factor'}};
const HB_POWER={
  lord:{tunic:[.2,.16,.14],trousers:[.14,.12,.11],boots:[.16,.1,.07],belt:[.16,.1,.07],necklace:[.74,.56,.2],cloak:[.46,.07,.06],cape:true,cloakLen:.95,
    cloakFur:[.5,.42,.32],cloakHem:[.74,.56,.2],brooch:[.74,.56,.2],broochMake:'herald',sword:[.62,.45,.22],swordMake:'arming'},
  elder:{tunic:[.62,.56,.44],skirtColor:[.3,.22,.16],boots:[.3,.2,.13],belt:[.36,.25,.16],cuffs:[.3,.36,.22],cloak:[.16,.26,.17],cape:true,cloakLen:.95,
    brooch:[.6,.6,.62],cloakHem:[.46,.07,.06],staff:[.36,.26,.16],staffMake:'carved'},
  captain:{tunic:[.16,.15,.15],trousers:[.1,.1,.1],boots:[.1,.08,.07],belt:[.12,.09,.07],coat:[.07,.07,.08],coatLen:.7,coatFur:[.52,.5,.47],
    coatTrim:[.42,.43,.45],sword:[.42,.43,.45],swordMake:'norse'},
  reeve:{tunic:[.3,.28,.25],trousers:[.18,.17,.16],boots:[.2,.13,.09],belt:[.2,.13,.09],waistcoat:[.24,.16,.1],waistcoatLeather:true,cloak:[.2,.2,.21],
    cape:true,cloakLen:.8,cloakFur:[.52,.5,.47],brooch:[.42,.43,.45],staff:[.4,.32,.22],staffMake:'ash'},
  prior:{tunic:[.86,.84,.78],robe:[.86,.84,.78],skirtColor:[.86,.84,.78],sandals:[.3,.2,.12],cord:[.74,.6,.3],sash:[.1,.2,.46],sashBorder:[.74,.56,.2],
    sashPrint:false,amulet:[.74,.56,.2],book:[.12,.18,.4],bookGilt:[.74,.56,.2]},
  factor:{tunic:[.84,.78,.64],skirtColor:[.84,.78,.64],skirt:'long',sandals:[.36,.24,.14],belt:[.36,.24,.14],sash:[.1,.2,.46],sashBorder:[.74,.56,.2],gownBorder:[.1,.2,.46],
    earrings:[.74,.56,.2],circlet:[.74,.56,.2],circletStone:[.1,.2,.46],book:[.12,.18,.4],bookGilt:[.74,.56,.2],seal:[.74,.56,.2]}};
/* S2329 (#1658 B, "the guild's livery over their people's own"; L2, OG-064) — the guild heads. Every town with a hall has a Fighters'
   Guildmaster and a Mages' Archmage of the town's people (guildDef, 83-world-generator.js), and both wore what the townsfolk roll. Now the
   guild is worn as the hall sign has it (the concept artist's level b, docs/prototypes/levelup/guildheads.js): the Guildmaster in mail
   under an oxblood tabard with a pale border, the sign's crossed swords on the breast (the kit's tabardSign 'swords'), and a sword of
   their people's make; the Archmage in a deep blue robe with pale cuffs and cord, the guild's star at the breast (the kit's guildStar)
   and a staff of their people's wood. Each keeps their own roll (face, hair, stature, the cloak and its fur, the charms and the amulet);
   what the hands held and what the livery covers (a sash, an apron, a coat) go; a cloak is worn as a cape (0.85 at most). The driver holds the Archmage's staff ('stick') */
/* S2364 (the critic's 17 Nov note on S2329) — a head's rolled cloak, worn as a cape closed to the throat, hid the livery: Gráinne's plaid cape
   over both shoulders left the tabard showing only between its edges, and the crossed swords barely read from the door; a closed cape
   also covers the Archmage's star (S2329's own note). The kit's cape now opens by D.capeOpen (radians either side of the front, .14 closed):
   at 1.0 it sits back on the shoulders, pinned at each with a brooch, and the breast is the guild's. A Guildmaster under mail wears boots
   (the Aurennais's sandals showed bare feet under the mail, the sheet's third) */
const HB_GUILD_CAPE_OPEN=1;
const HB_GUILD_OX=[.42,.1,.1],HB_GUILD_OXT=[.84,.74,.56],HB_GUILD_MB=[.12,.2,.4],HB_GUILD_MBT=[.76,.8,.9];
const HB_GUILD_MAKE={gatelander:{sword:'arming',staff:'hazel'},markman:{sword:'norse',staff:'ash'},aurennais:{sword:'nimcha',staff:'olive'},oldblood:{sword:'falchion',staff:'carved'}};
const HB_GUILD_STRIP={spear:null,staff:null,crossbow:null,shield:null,basket:null,basketCloth:null,lantern:null,tankard:null,hammer:null,chair:null,book:null,
  pipe:null,backpack:null,satchel:null,sword:null,helm:null,apron:null,bib:false,coat:null,coatFur:null,coatHood:null,waistcoat:null,sash:null,sashBorder:null,
  sashBelt:null,shoulderWrap:null,burnous:false,mantle:null,tabard:null,tabardSign:null,robe:null,mail:null,scales:false,plate:null,dots:null};
function hbGuildOf(def){if(!def||!def._siteId)return null;const r=String(def.role||'');return r==='Guildmaster'?'f':r==='Archmage'?'m':null;}
function hbGuildDress(g,G){const D=Object.assign({},G.dress||{},HB_GUILD_STRIP),M=HB_GUILD_MAKE[G.people]||HB_GUILD_MAKE.gatelander;
  if(D.hood==='up')D.hood=null;if(D.cloak){D.cape=true;D.cloakLen=Math.min(D.cloakLen??.8,.85);D.capeOpen=HB_GUILD_CAPE_OPEN;} /* their cloak worn as a cape, as the sheet has it: a closed cloak hides the sword (swordOn) and the livery; S2364: worn back off the breast, pinned at each shoulder */
  if(g.guildHead==='f'){Object.assign(D,{mail:[.42,.43,.45],tabard:HB_GUILD_OX.slice(),tabardTrim:HB_GUILD_OXT.slice(),tabardLen:.7,tabardSign:'swords',
    sword:[.56,.58,.62],swordMake:M.sword,skirt:'short',skirtColor:null});if(!D.trousers)D.trousers=[.24,.2,.16];D.boots=D.boots||D.sandals||[.2,.14,.1];D.sandals=null;return D;}
  return Object.assign(D,{tunic:HB_GUILD_MB.slice(),robe:HB_GUILD_MB.slice(),skirtColor:HB_GUILD_MB.slice(),skirt:'long',trousers:null,cuffs:HB_GUILD_MBT.slice(),
    cuffBand:null,cord:D.cord||HB_GUILD_MBT.slice(),guildStar:HB_GUILD_MBT.slice(),staff:[.36,.27,.18],staffMake:M.staff,bands:null,gownBorder:null,coatTrim:null});}
function hbPowerOf(def,g){if(!def||!def._lord)return null;const T=HB_POWER_TITLE[g.nation];return (T&&T[String(def.role||'').toLowerCase()])||null;}
function hbRolePack(g,G){const Pk=(typeof TP_PACK!=='undefined'&&(TP_PACK[g.nation]||TP_PACK.gatelands))||{kind:'creel',col:[.92,.74,.48]};
  return Object.assign({},G.dress||{},{backpack:Pk.col.slice(),backpackKind:Pk.kind});}
/* S1980 (L1, OG-001/OG-065; owed by Session 1977) — the role's staff. An elder or a hermit carries the driver's stick (personGenome's role),
   but people.js rolls its walking staff on only a third of the old, so four of Dunmore's six (Sinéad, Lorcan, Maeve, Fíachra) held the
   driver's grip, the elbow bent at pwHold's 0.45, round an empty fist. Their genome now takes the staff the builder would have rolled for
   their people (the same woods), seeded by their key, and gives up what the right fist held instead (a basket, a lantern), as the roll does */
const HB_ROLE_STAFF={oldblood:[[.2,.16,.13],[.3,.24,.19]],aurennais:[[.5,.4,.28],[.42,.32,.2]],other:[[.45,.33,.2],[.36,.26,.16],[.52,.42,.3]]};
function hbRoleStaff(g,G){const D=G.dress||{};if(D.spear||D.crossbow||D.chair)return D;let h=2166136261;for(const c of String(g.hbKey)+'|staff')h=Math.imul(h^c.charCodeAt(0),16777619);
  const W=HB_ROLE_STAFF[G.people]||HB_ROLE_STAFF.other;return Object.assign({},D,{staff:W[(h>>>0)%W.length],basket:null,basketCloth:null,lantern:null,tankard:null,hammer:null});}
/* S1792 (L2, OG-069) — the cast: a named person of Act I (the builder's CAST: Bram, Edna, Corwin, Niamh, Áine) wears the sheet's body and
   dress wherever they stand, not a roll of their key. Only at their own place (Ashenmoor; Niamh at Inis Rua, Áine at Carraig Mór) or
   when the game authors them (Corwin at the harbours), so a generated town's own Edna is still her own woman */
const HB_CAST_SITE={Bram:'ashenmoor',Edna:'ashenmoor',Corwin:'ashenmoor',Niamh:'inis_rua',Áine:'carraig_mor'};
// the driver follows the sheet: its sex (the gait, the far copy's skirt), its age and the cast's stature, so the builder's body, scaled to
// the driver's, stands as tall as the sheet has them (Edna's town roll had made her a young man of 1.85)
function hbCastDriver(g,G){const C=HB.CAST[G.cast];g.female=G.g<.5;g.dress=hbLongSkirt(G.dress||{});g.age=G.age>=.8?'elder':G.age<.58?'young':'adult';
  g.height=C.metres/(personScale(g)*SCALE.PERSON_MODEL);if(G.beard<.05)g.beard='none';hbCastDress(g,G);}
/* S1832 (section I, critic 4 Nov) — and the sheet's dress, not the role's or the roll's: past 42 m Corwin wore the merchant's brimmed hat
   and bag, Edna the herbalist's kerchief and no stick, and both changed at the line. The cast wear no hat (a hood only when it is up); a
   staff is the driver's stick and a spear its spear, nothing else in the fist (the driver has no tankard or lantern); no bag, satchel,
   book or mantle; the apron and the cloak as the sheet has them; the hair's style the nearest of the driver's. S1835: a hammer (Bram's,
   the kit's since that session) is the driver's hammer, head up in the fist as the builder holds it */
const HB_CAST_HAIR={bun:'bun',plait:'braid',loose:'straight',short:'crop'};
function hbCastDress(g,G){const D=G.dress||{},hx=a=>(Math.round(a[0]*255)<<16)|(Math.round(a[1]*255)<<8)|Math.round(a[2]*255);
  g.hat=D.helm?'helm':D.hood==='up'?'hood':'none';if(D.hood==='up'&&D.cloak)g.hoodCol=hx(D.cloak);
  g.gear=D.spear?'spear':D.staff?'stick':D.hammer?'hammer':null;g.extras=[];g.apron=D.apron?hx(D.apron):null;g.cloak=!!D.cloak;
  const st=G.hair&&HB_CAST_HAIR[G.hair.style];if(st)g.style=st;}
function hbCastName(g){if(typeof HB.castGenome!=='function'||!g.hbKey)return null;const m=/^([^:#]*)(?:#[^:]*)?:(.+)$/.exec(g.hbKey);if(!m||!HB.CAST[m[2]])return null;
  return g.castOk||HB_CAST_SITE[m[2]]===m[1]?m[2]:null;}
// the distant copy in the genome's colours, so the body does not change colour when it comes near
function hbTint(g,G){const C=a=>new THREE.Color(a[0],a[1],a[2]),D=G.dress||{};
  if(G.skin)g.skin=C(G.skin);if(G.hairCol)g.hair=C(G.hairCol);
  if(D.tunic){g.cloth=C(D.tunic);g.sleeve=C(D.tunic).multiplyScalar(.9);}
  /* S1846 — a coat worn over it (the builder's coatOn: Corwin's open coat, the navigator's) is the outer colour, body and sleeves */
  if(D.coat&&!D.robe&&!D.mail&&!D.scales&&!D.tabard&&!D.chair){g.cloth=C(D.coat);g.sleeve=C(D.coat).multiplyScalar(.9);}
  /* S2242 — a tabard (the inquisitor's white) is the body's colour far off, over mail's sleeves */
  if(D.tabard){g.cloth=C(D.tabard);if(D.mail&&!D.scales&&!D.plate)g.sleeve=C(D.mail);} /* S2541 — scales and plate stop short at the elbow, so the sleeves stay the tunic's */
  /* S2353 — mail with no tabard over it is the body's colour far off too: a hold guard grey, the Compact's bronze (whose scales stop short at the elbow, so the sleeves stay the tunic's) */
  else if(D.mail&&!D.robe&&!D.chair){g.cloth=C(D.mail);if(!D.scales&&!D.plate)g.sleeve=C(D.mail).multiplyScalar(.9);}
  const leg=D.trousers||D.skirtColor;if(leg)g.legs=C(leg);if(D.boots)g.boot=C(D.boots);
  g.skirtCol=g.dress&&(D.skirtColor||D.robe)?C(D.robe||D.skirtColor):null;} /* S2349 — the long skirt in its own colour, not the tunic's */
/* S2332 (section I, critic 17 Nov, s1674) — the stand-in wears the genome's head, beard, hair and apron. The driver is drawn until the builder's
   body is made (and stays the far copy), and it wore its own roll: a white-haired doll became a turbaned man with a grey beard, a hatted rider
   a bareheaded one. Colours were already the genome's (hbTint); now its headwear is people.js's own order (a helm, then a hood up, then a wrap
   or headscarf, drawn as the kerchief in the wrap's colour), and no hat the builder does not draw (straw, brim, coif, cap, fur, chaperon); a
   beard by the genome's length; the hair's style the nearest of the driver's; the apron, the cloak, the satchel and the book as worn. The
   gear and the sex stay the driver's (the gait and the hands' pose drive the builder's body) */
const HB_DRIVER_HAIR={short:'crop',loose:'straight',braid:'braid',braids:'twin',tail:'tied',bun:'bun',crown:'braid',plait:'braid',shaved:'buzz'};
function hbDriverHead(g,D){const hx=a=>(Math.round(a[0]*255)<<16)|(Math.round(a[1]*255)<<8)|Math.round(a[2]*255);
  const coat=!!(D.coat&&!D.robe&&!D.mail&&!D.scales&&!D.tabard&&!D.chair),cowl=!!(D.cowl&&!(D.cloak&&D.hood)&&!coat);
  const hood=D.cloak&&D.hood==='up'?D.cloak:coat&&D.coatHood==='up'?D.coat:cowl?(Array.isArray(D.cowl)?D.cowl:null):null;
  g.hatCol=null;
  if(D.helm){g.hat='helm';if(Array.isArray(D.helm))g.helmCol=hx(D.helm);}
  else if(hood||cowl){g.hat='hood';g.hoodCol=hood?hx(hood):null;}
  else if(D.wrap||D.scarf){g.hat='kerchief';const w=Array.isArray(D.wrap)?D.wrap:Array.isArray(D.scarf)?D.scarf:null;if(w)g.hatCol=hx(w);if(g.style==='thin'||!PEOPLE_CAPPED.has(g.style))g.style='crop';} /* the kerchief is drawn on the hair's cap, which a balding head has none of */
  else if(g.hat!=='crown')g.hat='none';}
/* S2349 (S2329's owed note) — the far copy's skirt is the genome's: a long skirt or a robe is the driver's dress to the shin, anything else
   its tunic's skirt over the legs. The driver rolled its own (seven women in ten), so 46 of 208 townsfolk changed shape at the builder's
   ring: an Archmage in the guild's robe was a man in blue trousers far off, a Guildmaster in mail and trousers a woman in a gown */
function hbLongSkirt(D){return !!(D.robe||D.skirt==='long');}
function hbDriverLook(g,G){const D=G.dress||{},H=G.hair||{};g.dress=hbLongSkirt(D);
  const st=HB_DRIVER_HAIR[H.style];if(st&&!(g.style==='thin'&&st==='crop'))g.style=st;
  if(!g.female&&!g.child){const b=+G.beard||0;g.beard=b<.05?'none':b<.25?'stubble':b<.5?'short':b<.85?'full':'long';}
  hbDriverHead(g,D);
  g.apron=D.apron?(Array.isArray(D.apron)?(Math.round(D.apron[0]*255)<<16)|(Math.round(D.apron[1]*255)<<8)|Math.round(D.apron[2]*255):g.apron||0x5a4a38):null;
  g.cloak=!!D.cloak&&!D.cape;
  g.extras=(g.extras||[]).filter(x=>x==='satchel'||x==='bag'?!!D.satchel:x==='book'?!!D.book:true);
  /* S2387 (critic 18 Nov, note 3) — a town guard's stand-in no longer wears the old armour kit by the town's fortune (S395): its steel
     chest, arms and legs covered the cloth, so Dunmore's guard was a pale doll in steel until his body came, though hbTint gave the cloth
     the tabard's crimson (S2353). The builder dresses a guard by their people, not by tier: the driver is that dress's colours and the helm */
  if(g.guardTier&&g.eq&&g.eq.armour){const e=Object.assign({},g.eq);delete e.armour;g.eq=e;}}
/* S2503 (backlog L1, the wardrobe matrix's workwear; the old rig's role dress, S153) — dressed by the trade. The old rig gives a smith or an
   armourer a leather apron and the hammer, and an innkeeper or a cook a linen one, whatever the roll. The builder's body rolled what
   anyone rolls, so on the new look every smith in reach of Dunmore stood at the forge in a cloak, three with a basket, none in an apron, and
   the hammer the driver holds was never drawn (the builder draws its own only in an empty fist, under no long cloak: people.js hammerOn).
   Now the trade dresses over the roll, as the kit's cast dresses Bram (CAST.Bram): a smith's leather apron with its bib, the sleeves
   rolled, the hammer in the right fist; an innkeeper's or a cook's apron of undyed linen with its bib, the sleeves rolled. Each keeps
   their own face, tunic, trousers and hair. What the work has no room for goes: the cloak and its hood, a cape, a coat, whatever the hands
   held. A smith keeps out of the winter coat too (the forge is warm; hbSeasonDress reads the hammer). Not a guard, an office, a guild's
   head, the cast, a child or a crew hand (CREW_BODY dresses hers). S2504, the rest of the old rig's trades that the kit can draw, over the
   roll and nothing taken but what is in the way: an apothecary's or a herbalist's leather satchel (the rig's satchel); a merchant's or a
   trader's two purses at the belt (the rig's bag; the purses hang only from a belt with no apron or tabard over it, so those go); a
   scholar's, an adept's or a novice's book in the right fist (what the fist held goes). The kit's lenses are a band of goggles with a
   loupe pushed up on the brow (Philo's tell, S2307), not the rig's spectacles; S2507 gave the kit spectacles (people.js buildSpecs: two
   wire rims before the eyes, a bridge, arms to the ears), so a scholar, an adept and a novice wear them, in brass, steel or horn. S2511 gave
   the kit hats (people.js buildHat): a farmer or a fisher wears the rig's straw hat, a merchant or a trader its brimmed one, in felt with a
   band; a raised hood, a head-wrap or a scarf comes off for it (an eyepatch keeps the hat off). S2517 gave the kit the hoe (people.js
   STAFFS.hoe: a straight ash haft in the staff's walking grip, its iron blade resting on the ground ahead of the foot), so a farmer holds
   one in the right fist (what the fist held goes) and the driver walks with it as with a staff (pwOpts). The priest's dress: S2625 (hbPriestDress);
   before it, the Church's to say */
const HB_TRADE_STRIP={cloak:null,cloakFur:null,cloakHem:null,hood:null,cape:null,mantle:null,coat:null,coatFur:null,coatHood:null,burnous:null,
  spear:null,staff:null,crossbow:null,shield:null,sword:null,basket:null,basketCloth:null,lantern:null,book:null,tankard:null,chair:null,backpack:null};
const HB_TRADE=[
  {re:/smith|armourer/,dress:{apronLeather:true,bib:true,hammer:[.62,.5,.34],sleevesRolled:true,waistcoat:null,sash:null,shoulderWrap:null},
    aprons:[[.36,.25,.16],[.3,.2,.13],[.24,.17,.11]]},
  {re:/innkeeper|^cook$/,dress:{apronLeather:false,bib:true,sleevesRolled:true},aprons:[[.94,.93,.89],[.92,.91,.86],[.95,.93,.87]],bleach:true},
  {re:/apothecary|herbalist/,strip:{},dress:{},satchels:[[.34,.22,.13],[.4,.28,.16],[.28,.2,.13]]},
  {re:/merchant|trader/,strip:{apron:null,bib:false,tabard:null},dress:{hatKind:'felt'},purses:[[.22,.14,.09],[.3,.2,.12],[.36,.12,.1]],
    hats:[[.3,.22,.16],[.2,.19,.18],[.34,.16,.12],[.26,.25,.2]],hatBands:[[.12,.09,.07],[.5,.12,.1],[.62,.5,.3]]},
  {re:/farmer/,strip:{spear:null,crossbow:null,basket:null,basketCloth:null,lantern:null,tankard:null,hammer:null,sword:null,book:null},dress:{hatKind:'straw',staffMake:'hoe'},
    hats:[[.86,.74,.48],[.78,.66,.42],[.9,.8,.56]],hafts:[[.55,.42,.27],[.5,.38,.24],[.62,.5,.34]]},
  {re:/fisher/,strip:{},dress:{hatKind:'straw'},hats:[[.86,.74,.48],[.78,.66,.42],[.9,.8,.56]]},
  {re:/scholar|adept|novice|evoker|^mage/,strip:{basket:null,basketCloth:null,lantern:null,spear:null,crossbow:null,staff:null,tankard:null,hammer:null},
    dress:{},books:[[.32,.15,.09],[.2,.24,.36],[.36,.3,.2]],specs:[[.62,.5,.3],[.55,.56,.58],[.24,.2,.16]]}];
function hbTradeDress(g,G){const role=String(g.role||'').toLowerCase();if(/^crew:/.test(g.hbKey||'')||GUARD_ROLE.test(role))return null;
  if(/^priest$/.test(role))return hbPriestDress(g,G);
  const t=HB_TRADE.find(t=>t.re.test(role));if(!t)return null;const D=G.dress||{},h=pHash((g.hbKey||'')+'|trade')>>>0,pick=A=>A[h%A.length];
  const T=Object.assign({},D,t.strip||HB_TRADE_STRIP,t.dress);if(t.aprons)T.apron=pick(t.aprons);if(t.bleach)hbApronShows(g,T,h);if(t.satchels)T.satchel=pick(t.satchels);
  if(t.purses){T.purses=pick(t.purses);if(!T.belt)T.belt=[.24,.17,.11];}if(t.books)T.book=pick(t.books);if(t.specs&&!T.lenses&&!T.eyepatch)T.specs=pick(t.specs);if(t.hafts)T.staff=t.hafts[(h>>>5)%t.hafts.length];
  if(t.hats){T.hat=pick(t.hats);T.hatBand=t.hatBands?t.hatBands[(h>>>3)%t.hatBands.length]:null;T.wrap=null;T.scarf=false;T.veil=null;if(T.hood==='up')T.hood='down';if(T.coatHood==='up')T.coatHood='down';T.cowl=null;}return T;}
/* S2625 (#1936 B, "By island, as the canon has the faiths"; L1, the wardrobe matrix's clergy column) — a church's keeper (role `Priest`)
   dressed by the church's island (g.nation, the cell's), as docs/prototypes/levelup/clergy.js draws it at level b. The Gatelands keep the
   six gods' temples: a habit of undyed wool to the ground under a moss-green scapular, a rope cord, the cowl, a book in the right fist
   (Sister Elidan's cut in the temples' own colour). Aurenne's Church of the Weaver: a white robe and scapular with the red shuttle on the
   breast, a gold cord, sandals, a woman's white head-cloth, the book. The Mark scorns priests: its church's keeper wears what their people
   rolled and carries the shrine's lamp that is always lit (OG-113), the hands and the cloak cleared as any trade's. The face, the hair and
   the stature are the people's own roll; only the cloth changes. A robe takes no winter coat and no feast bands (their own rules) */
const HB_PRIEST={
  gatelands:{tunic:[.6,.56,.48],robe:[.6,.56,.48],tabard:[.17,.25,.16],tabardLen:.85,cord:[.55,.48,.36],cowl:[.6,.56,.48],boots:[.22,.14,.09],book:[.3,.17,.1]},
  aurenne:{tunic:[.86,.85,.8],robe:[.86,.85,.8],tabard:[.86,.85,.8],tabardLen:.85,tabardSign:'shuttle',tabardSignCol:[.62,.1,.08],cord:[.74,.56,.2],
    sandals:[.4,.28,.18],book:[.3,.17,.1]}};
function hbPriestDress(g,G){const nk=HB_PRIEST[g.nation]?g.nation:g.nation==='mark'?'mark':'gatelands';
  if(nk==='mark')return Object.assign({},G.dress||{},HB_TRADE_STRIP,{lantern:[.22,.22,.22]});
  const D=Object.assign(Object.fromEntries((HB.GARMENTS||[]).map(k=>[k,null])),HB.DRESS_FLAGS,{skirt:'long'},JSON.parse(JSON.stringify(HB_PRIEST[nk])));
  if(nk==='aurenne'&&g.female)D.wrap=[.86,.85,.8];return D;}
/* S2525 (critic 22 Nov, s1849: "Ruairí's linen apron does not show ... on his tan tunic the bib is the same tan and reads as a fold in the
   shirt", as S2503 had feared for Eoin) — the innkeeper's and the cook's apron is bleached linen now (luminance 0.90-0.93, was 0.67-0.83,
   the old rig's 0xd8d0b8), and it is set on something darker. A light tunic (an undyed one, the Aurennais' cream) is the same linen to
   the eye under an inn's warm lamps, so where the cloth the apron lies on (the tunic, or a robe, under the bib; a woman's skirt under the
   skirt of it) is within HB_APRON_DY of the apron's luminance, that cloth is dyed one of the wearer's people's darker wools instead (Y at
   most 0.58, from the trade's own stream; a madder if the people has none). The face, the hair and everything else rolled stay */
const HB_APRON_DY=.38,HB_APRON_DARK=[.45,.16,.12];
function hbLum(c){return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function hbApronShows(g,T,h){const ya=hbLum(T.apron),P=(typeof HB!=='undefined'&&HB.PEOPLES&&HB.PEOPLES[g.people])||{},
  dk=(P.wool||[]).filter(c=>hbLum(c)<=.58),dark=k=>dk.length?dk[((h>>>(7+k))>>>0)%dk.length]:HB_APRON_DARK,low=c=>Array.isArray(c)&&ya-hbLum(c)<HB_APRON_DY;
  if(T.robe&&low(T.robe)){T.robe=dark(0);T.robeStripe=null;}else if(!T.robe&&low(T.tunic))T.tunic=dark(0);
  if(low(T.skirtColor))T.skirtColor=dark(3);return T;}
// called by buildNPCMesh before the bake: the key, the genome and the tint, once per cached genome
// S1763 (L1, OG-109's winter column) — the winter dress: in winter (calDay's season) a share of each people, out of doors, wear the
// kit's winter coat (S1147) over what they rolled: a Gatelander one in two (fur-trimmed on half), a Markman nearly all (fur-lined,
// the hood down, up on three in ten, S1152-1153), the Old Blood one in three (plain, in their own dark wool); an Aurennais one in
// four the burnous (S1236, the hooded cloak for the cold nights, striped in a robe's colours). From a stream of its own keyed by the
// genome's key and the season, so the same person wears the same coat every winter; a body built indoors, a guard (mail), a robe
// (the coat's own rule) and the chair wear none. A body keeps what it was built in until it is built again.
const HB_WINTER={gatelander:.5,markman:.85,oldblood:.35,aurennais:.25},HB_WINTER_FUR=[[.45,.38,.3],[.52,.38,.24],[.24,.2,.17],[.55,.5,.44]];
function hbIndoors(){return (typeof isInterior==='function'&&isInterior())||(typeof currentHouse!=='undefined'&&!!currentHouse);}
function hbWinter(){return typeof calDay==='function'&&calDay().season==='winter';}
// S1767 (L1, OG-109's Mark formal column) — the feast dress: on the four feasts (FEASTS, 60-shop.js) the Mark's folk wear their formal
// dress (S1156): seven in ten of them the tablet-woven bands at the tunic's neck, round the cuffs and up the hem, the ground ochre,
// undyed or woad and the lozenges madder or woad (never the tunic's own colour), a man's tunic worn to the knee (S1164) and the apron
// left off; indoors and out, as the feast is kept in both. Not on a guard (mail, a tabard), scale, a robe or the chair. From a stream of
// its own (`<key>|feast`), the same bands every feast; a winter coat goes over them out of doors (the coat hides them, the kit's rule)
const HB_FEAST={markman:.7},HB_FEAST_GROUND=[[.62,.47,.22],[.8,.76,.66],[.2,.28,.45]],HB_FEAST_MOTIF=[[.5,.14,.12],[.2,.28,.45]];
function hbFeast(){return typeof feastOn==='function'&&!!feastOn();}
function hbFeastDress(g,G){const k=g.hbKey+'|feast';let F=HB_GENOMES.get(k);if(F)return F;F=G;
  const D=G.dress||{},people=HB.PEOPLES[g.people]?g.people:'gatelander',r=pRng(pHash(k)),pick=a=>a[Math.floor(r()*a.length)%a.length],same=(a,b)=>!!a&&!!b&&a.every((v,i)=>Math.abs(v-b[i])<.02);
  if(D.tunic&&!D.mail&&!D.scales&&!D.tabard&&!D.robe&&!D.chair&&r()<(HB_FEAST[people]||0)){
    let gr=pick(HB_FEAST_GROUND);if(same(gr,D.tunic))gr=HB_FEAST_GROUND[(HB_FEAST_GROUND.indexOf(gr)+1)%3];
    const ms=HB_FEAST_MOTIF.filter(c=>!same(c,gr)&&!same(c,D.tunic)),m=ms.length?pick(ms):[.5,.14,.12];
    F={...G,dress:{...D,bands:gr,bandsMotif:m,apron:null,apronLeather:false,bib:false,...(D.skirt==='short'?{skirt:'knee'}:{})}};}
  HB_GENOMES.set(k,F);return F;}
function hbSeasonDress(g,G){if(G&&hbFeast())G=hbFeastDress(g,G);if(!G||!hbWinter()||hbIndoors())return G;const fe=!!(G.dress&&G.dress.bands),k=g.hbKey+'|winter',kc=k+(fe?'|feast':'');let W=HB_GENOMES.get(kc);if(W)return W;W=G;
  const D=G.dress||{},people=HB.PEOPLES[g.people]?g.people:'gatelander',P=HB.PEOPLES[people],r=pRng(pHash(k)),pick=a=>a[Math.floor(r()*a.length)%a.length];
  if(!D.mail&&!D.scales&&!D.tabard&&!D.chair&&!D.hammer&&r()<(HB_WINTER[people]||0)){
    if(people==='aurennais'){const R=pick(P.robes||[[[.88,.84,.74],[.36,.24,.15]]]);
      W={...G,dress:{...D,cloak:R[0],burnous:true,burnousStripe:R[1],cape:null,cloakFur:null,cloakHem:null,tartan:null,tartanLine:null,hood:!D.wrap&&r()<.3?'up':'down'}};}
    else if(!D.robe){const fur=people==='markman'||people==='gatelander'&&r()<.5;
      W={...G,dress:{...D,coat:pick(P.wool),coatLen:.75,coatFur:fur?pick(HB_WINTER_FUR):null,coatHood:people==='markman'?(r()<.3?'up':'down'):null}};}}
  W=hbCloakWorn(W,true); /* S2724 — and in winter out of doors a long cloak is drawn round the front (#2082 C, snow) */
  HB_GENOMES.set(kc,W);return W;}
// S1779 (backlog L6, #979 B's session 4: "their bodies below deck ... left to the bodies builder") — her crew in her hold. Each hand
// aboard (worldState.ship.crew) stands at their station when you go below: the carpenter at the workbench, the cook by the water cask
// or the barrels (the galley is not drawn in the hold yet), the navigator at the chart table, else at the alchemist's table or a chest;
// where the hold has none of a hand's own (the sloop's has no bench), by the mast. Each hand's own station is taken before any fallback.
// A spot is 0.38 m off the item's face (along it, in the gap between two deck beams), the side nearest her centreline first, clear of the solids and each other, and 2.3 m from the
// ladder's foot where the hold allows (1.2 where it does not), so E there goes on deck; facing the item. Dressed for the work: the carpenter's leather apron and bib, the cook's linen one, the navigator's wool coat to the
// knee; nothing carried. Their people are drawn from a stream keyed by the role and her name, so a hand looks the same on every visit.
const CREW_BODY={
  carpenter:{role:"Ship's carpenter",at:['workbench','mast','sea chest'],dress:{apron:[.36,.25,.16],apronLeather:true,bib:true,coat:null}},
  cook:{role:"Ship's cook",at:['water cask','barrel','mast','sea chest'],dress:{apron:[.94,.93,.89],apronLeather:false,bib:true,coat:null}},
  navigator:{role:'Navigator',at:['chart table','alchemy table','chest','sea chest','mast'],dress:{coat:[.18,.22,.32],coatLen:.8,coatHood:null,coatFur:null,apron:null,bib:null}}};
// S1941 — a merchantman's two hands (the systems builder's S1935, Michael's A on #1225) dressed for her deck. They were built on a bare
// townsman's genome (personGenome, no key), so on the new look they stood on the 17-bone driver alone, the only people at sea with no
// builder's body. Now buildFoe gives that genome its key, `<her id>:hand:<k>:Deckhand`, and the dress is the deck's, nothing of the
// town's: a linen shirt with its sleeves rolled, canvas slops to the ankle, barefoot (a wet deck, and the rigging), a waist sash in one
// of two and a knotted kerchief on the head in one of two (the Gatelanders' headscarf, tied the same way), else a leather belt and the
// hair bare. No hat, coat, apron, cloak, bag or jewellery; a woman's skirt goes too. From a stream keyed by the hand's key, so a hand is
// the same each time her ship is met. The colours are the hard-wearing ones: undyed, faded blue or red linen, tarred or blue canvas; the kerchief never the shirt's cream.
const DECK_SHIRT=[[.8,.76,.66],[.66,.62,.52],[.42,.5,.6],[.62,.34,.28]],DECK_SLOPS=[[.5,.47,.4],[.22,.22,.24],[.26,.3,.42],[.4,.36,.28]],
  DECK_SASH=[[.55,.18,.12],[.2,.26,.5],[.74,.52,.16],[.3,.36,.22]],DECK_KERCHIEF=[[.55,.16,.12],[.2,.3,.42],[.3,.36,.22],[.74,.52,.16]];
function hbDeckDress(key){const r=pRng(pHash(key+'|deck')),pick=A=>A[Math.floor(r()*A.length)];
  const D={tunic:pick(DECK_SHIRT),trousers:pick(DECK_SLOPS),sleevesRolled:true,boots:null,sandals:null,skirt:null,skirtColor:null};
  if(r()<.5)D.sashBelt=pick(DECK_SASH);else D.belt=[.24,.17,.11];
  if(r()<.5){D.wrap=pick(DECK_KERCHIEF);D.scarf=true;}
  return D;}
const CREW_STRIP={cloak:null,hood:null,cape:null,mantle:null,spear:null,staff:null,crossbow:null,basket:null,basketCloth:null,lantern:null,shield:null,chair:null,burnous:null};
const CREW_PEOPLE=[['gatelander','gatelands'],['markman','mark'],['aurennais','aurenne']];
function crewHoldSpot(house,B,a,taken,far){const X=house.intW/2,z1=B.hold.z1,x0=X-a[3],x1=X-a[0],z0=z1-a[5],zz1=z1-a[2],cx=(x0+x1)/2,cz=(z0+zz1)/2,o=.38;
  let gz=cz;if(Array.isArray(B.beams)){const k=z1-cz,bs=B.beams.slice().sort((p,q)=>p-q),i=bs.findIndex(v=>v>k);if(i>0){const m=(bs[i-1]+bs[i])/2;if(Math.abs(m-k)<(zz1-z0)/2)gz=z1-m;}} /* beside the item, between two deck beams: a head stands clear of them */
  const c=[[x0-o,gz],[x1+o,gz],[cx,z0-o],[cx,zz1+o]].sort((p,q)=>Math.abs(p[0]-X)-Math.abs(q[0]-X));
  for(const [x,z] of c){if(x<.3||x>house.intW-.3||z<.3||z>house.intD-.3)continue;if(intSolidAt(x,z,.28,0))continue;
    if(Math.hypot(x-house._arriveX,z-house._arriveZ)<far||taken.some(t=>Math.hypot(t[0]-x,t[1]-z)<.7))continue;return {x,z,ry:Math.atan2(cx-x,cz-z)};}
  return null;}
// S1798 — a hand's people and nation: the port's where they were met (the systems builder's crewPeople, S1791, from ship.met), else, for a
// hand from a save made before it, a stream keyed by the role and her name as in S1779
function crewPeopleOf(r,st){let P=null;try{if(typeof crewPeople==='function')P=crewPeople(r);}catch(e){P=null;}
  return Array.isArray(P)&&P[0]&&P[1]?P:CREW_PEOPLE[pHash(r+'|'+((st&&st.name)||''))%3];}
function crewHoldBodies(sc_,house){const st=typeof worldState!=='undefined'&&worldState.ship,B=house&&house._base;const out=[];
  if(!B||!st||st.sunk||!Array.isArray(st.crew)||typeof INT_NPCS==='undefined')return out;const taken=[],spot={};
  const find=(r,names)=>{for(const n of names)for(const far of [2.3,1.2])for(const q of B.items.filter(q=>q.name===n)){const sp=crewHoldSpot(house,B,q.box,taken,far);if(sp){taken.push([sp.x,sp.z]);sp.at=n;return sp;}}return null;};
  for(const r of st.crew)if(CREW_BODY[r])spot[r]=find(r,CREW_BODY[r].at.slice(0,1)); /* each hand's own station first, then the fallbacks */
  for(const r of st.crew)if(CREW_BODY[r]&&!spot[r])spot[r]=find(r,CREW_BODY[r].at.slice(1));
  for(const r of st.crew){const C=CREW_BODY[r],sp=spot[r];if(!C||!sp)continue;
    const P=crewPeopleOf(r,st),nm=typeof crewName==='function'?crewName(r,1):r;
    const def={name:nm,role:C.role,people:P[0],ico:r==='cook'?'\u{1F372}':r==='navigator'?'\u{1F9ED}':'\u{1F528}',greeting:[crewLine(r,P[0])],topics:[{label:'Farewell.',bye:true}]};
    const g=buildNPCMesh(def,{nation:P[1],key:'crew'});g.position.set(sp.x,0,sp.z);g.rotation.y=sp.ry;sc_.add(g);
    {const rig=g.userData.rig,G=rig&&rig.g;if(G){const st=G.height*personScale(G)*SCALE.PERSON_MODEL,kz=B.hold.z1-sp.z,clear=Array.isArray(B.beams)&&B.beams.some(v=>Math.abs(v-kz)<.25)?B.beamBottom-B.floor:house._roomH;
      const need=st+.05-clear;if(need>0)rig.stoop=need/st;}} /* S1779 — stooped to the beams or the deck over them (pwStoop) */
    INT_NPCS.push({g,def,wa:0,wt:1,walk:false,box:{x0:sp.x,x1:sp.x,z0:sp.z,z1:sp.z},crew:r,station:sp.at});out.push(r);}
  return out;}
const CREW_LINES={
  gatelander:{carpenter:(h,m)=>`She's ${h} of ${m} sound. A patch is a prayer with nails in it, so under way I pray, while the chest has planks and pitch.`,
    cook:'Six each morning I cook a fish from the chest, or a joint when the sea\'s been mean, and back in the chest it goes.',
    cookNo:'No galley, no fire. You can’t cook on good intentions, though the Weaver knows I’ve tried.',
    nav:'With the chart table I see twice as far round her. A map\'s an eye that never sleeps.',
    navNo:'Fit her a chart table and I’ll earn my bunk. A pilot with no table is a harper with no harp.'},
  markman:{carpenter:(h,m)=>`${h} of ${m}. I patch her under way. Keep planks and pitch in the chest.`,
    cook:'Six each morning. Fish from the chest, or a joint if there\'s none. Back in the chest.',
    cookNo:'No galley. No fire. No supper.',
    nav:'Good table. I see twice as far round her.',
    navNo:'No table, no use. Fit one, aye, and I earn my bunk.'},
  aurennais:{carpenter:(h,m)=>`Her hull stands at ${h} of ${m}, Master. Under way I keep her in repair, provided the chest holds planks and pitch.`,
    cook:'At six each morning, Master, I cook a fish from the chest, or a joint should there be none, and return it there.',
    cookNo:'Without a galley there is no fire, Master. I was engaged to cook, not to wish.',
    nav:'With the chart table, Master, I read twice as far round her as I could without it.',
    navNo:'Fit her a chart table, Master, and I will earn my bunk. Until then the terms are only half met.'}};
/* quest review run 36, Finding 41: each hand speaks as the people of the port they were met at; any other people takes the Gatelander's line */
function crewLine(r,people){const L=CREW_LINES[people]||CREW_LINES.gatelander;try{if(r==='carpenter'){const b=shipBars();return L.carpenter(Math.round(b.hull),b.hullMax);}
  if(r==='cook')return crewAt('cook')?L.cook:L.cookNo;
  if(r==='navigator')return crewAt('navigator')?L.nav:L.navNo;}catch(e){}return '';}
function hbPrep(g,key){if(g.hbKey)return;g.hbKey=key;try{const G=hbGenome(g);if(G.cast)hbCastDriver(g,G);else hbDriverLook(g,G);hbTint(g,G);}catch(e){console.warn('F4: no genome for',key,e);g.hbKey=null;}}
// the human foes (S1201): which of FOE_DRESS wear the builder's body (the people, not the dead, the stone or the folk of the hills),
// and what each wears over the builder's own rolled clothes, from its FOE_DRESS colour (c): the weapon and shield stay the game's
// kit, held by the driver's bones, so the builder's own spear, staff, crossbow, basket and shield are taken off every one
const HB_FOE_NOT=/^(skel|dead|goblin|troll|gargoyle|golem|wraith)$/;
// S1404 — of the risen dead, the Hollowed and the Ghoul wear the builder's body (its skin's rot, S1403); the Ash Wight since S1409; the ghosts not yet
const HB_FOE_DEAD=/^(Hollowed|Ghoul|Ash Wight)$/;
function hbFoeOk(type,genome,g){if(genome)return !!g.hbKey;const dr=FOE_DRESS[type];return !!dr&&!Object.keys(dr).some(k=>dr[k]&&HB_FOE_NOT.test(k)&&!(k==='dead'&&HB_FOE_DEAD.test(type)));}
const HB_FOE_DRESS={
  'Bandit':        c=>({cloak:c.map(v=>v*.8),cape:true,hood:'up'}),
  'Bandit Archer': c=>({cloak:c.map(v=>v*.85),cape:true,hood:'up'}),
  'Highwayman':    c=>({coat:c,coatLen:.8,coatHood:null,cloak:null,hood:null}),
  'Deserter':      c=>({mail:[.5,.5,.52],helm:[.4,.41,.43],cloak:null,hood:null}),
  'Cultist':       c=>({robe:c,cloak:c.map(v=>v*.7),cloakLen:.9,hood:'up'}),
  'Rogue Mage':    c=>({robe:c,cloak:c.map(v=>v*.75),cloakLen:.85,hood:'up'}),
  'Pirate':        c=>({wrap:[.55,.18,.12],cloak:null,hood:null}),
  'Bandit Captain':c=>({mail:[.42,.42,.44],helm:[.38,.39,.41],cloak:c,cape:true,hood:null}),
  'Shieldbearer':  c=>({mail:[.5,.5,.52],helm:[.44,.45,.47],tabard:c,cloak:null,hood:null}),
  // S1379 — the kobolds (Michael's B on Session 178: the old mine-sprite): hooded, a short cape over the shoulders (HB_FOE_BODY ages them)
  'Kobold':        c=>({cloak:c.map(v=>v*.75),cape:true,hood:'up',mantle:null}),
  'Kobold Thief':  c=>({cloak:c.map(v=>v*.7),cape:true,hood:'up',mantle:null}),
  // S1386 — the Ogre (Michael's answer on Session 214, S221's look): bare to the waist and barefoot, a knee-length leather kilt under a belt
  'Ogre':          c=>({tunic:null,trousers:null,boots:null,mantle:null,cuffs:null,cloak:null,hood:null,skirt:'knee',skirtColor:c,belt:c.map(v=>v*.6)}),
  // S1389 — the Marsh Hag (S216: the fen's witch, an old woman in bog rags, hooded, a crooked staff): a robe in her bog green under a
  // long cloak of peat brown, its hood up, a cord at the waist, and the builder's own walking staff of hazel with its root's knob (S1085)
  // for her crooked staff, in the right fist where the driver's stick was
  // S1404 — the risen dead (S173) in what they were buried in: a tunic and trousers of the grave's drab, barefoot, nothing over them
  'Hollowed':      c=>({trousers:c.map(v=>v*.85),skirtColor:c.map(v=>v*.9),boots:null,belt:null,mantle:null,cuffs:null,cuffBand:null,cloak:null,hood:null,helm:null,brooch:null,necklace:null,earrings:null,circlet:null,tartan:null,tartanLine:null,bands:null,bandsMotif:null}),
  'Ghoul':         c=>({trousers:c.map(v=>v*.8),skirtColor:c.map(v=>v*.85),boots:null,belt:null,mantle:null,cuffs:null,cuffBand:null,cloak:null,hood:null,helm:null,brooch:null,necklace:null,earrings:null,circlet:null,tartan:null,tartanLine:null,bands:null,bandsMotif:null}),
  // S1409 — the Ash Wight (S403: Iron mail rusted nearly black, as the dead's blades are): the builder's mail, Iron's kettle helm (tier 3,
  // as the player's, tpHBDress) and mail greaves with cuisses, all in the rust; under them the grave's drab, and boots, the foe's own;
  // the builder's spear in his right fist, as the hag has its staff: the driver's spear is baked into the driver's hidden mesh
  'Ash Wight':     c=>({mail:[.29,.24,.2],helm:[.29,.24,.2],tier:3,greaves:[.29,.24,.2],greavesKind:'mail',cuisses:true,spear:[.3,.25,.19],trousers:c.map(v=>v*1.2),boots:[.12,.1,.09],belt:[.16,.12,.09],mantle:null,cuffs:null,cuffBand:null,cloak:null,hood:null,brooch:null,necklace:null,earrings:null,circlet:null,tartan:null,tartanLine:null,bands:null,bandsMotif:null}),
  'Marsh Hag':     c=>({robe:c,cord:[.3,.27,.18],cloak:[.2,.18,.12],tartan:null,tartanLine:null,cloakLen:.85,cape:false,hood:'up',cloakFur:null,cloakHem:null,brooch:null,mantle:null,belt:null,staff:[.3,.23,.15],staffMake:'hazel',necklace:null,earrings:null,circlet:null})};
// S1379 — what a foe's genome is beyond its clothes: a kobold is an old man, short and thickset, with a long grey beard (the driver's
// greybeard, S184); it is sized to its driver's stature like every foe, so its height slider only moves its proportions
const HB_FOE_BODY={
  'Kobold':        G=>{G.g=1;G.age=.86;G.beard=1;G.height=0;G.prop=.15;G.weight=.68;G.muscle=.6;G.hairCol=[.56,.56,.52];G.skin=[.69,.54,.42];},
  'Kobold Thief':  G=>{G.g=1;G.age=.8;G.beard=.8;G.height=0;G.prop=.15;G.weight=.6;G.muscle=.6;G.hairCol=[.5,.49,.45];G.skin=[.66,.52,.4];},
  // S1386 — an ogre is huge and fat: MakeHuman's fat body is its least muscle at its most weight (average muscle at weight 1 is a lean
  // man, S1379's try), here a little past it; cropped to the scalp, ruddy, half of them with a short beard (the people's own roll)
  // S1389 — a hag is an old woman, thin and bony, her skin sallow toward the fen's green (the driver's lerp to 0x9aa078), her hair grey
  'Marsh Hag':     G=>{G.g=0;G.age=.95;G.height=0;G.prop=.2;G.weight=.3;G.muscle=.25;G.hair={style:'loose',len:.8};G.hairCol=[.54,.54,.47];G.skin=[.64,.6,.46];},
  // S1404 — the risen dead: old and wasted, their hair greyed and their skin the driver's (a .75 lerp to FOE_DRESS's), rotted in the
  // builder's skin (people.js's rot, S1403): the Hollowed at .7, the Ghoul, longer in the fen, at 1; the hair short and lank (the people's
  // braids took a body to 113k triangles)
  'Hollowed':      G=>{G.hair={style:'short',len:.3};G.age=.82;G.height=0;G.weight=.22;G.muscle=.3;G.hairCol=[.42,.41,.38];G.beard=Math.min(G.beard||0,.4);G.skin=[.56,.54,.49];G.rot=.7;},
  'Ghoul':         G=>{G.hair={style:'short',len:.2};G.age=.8;G.height=0;G.weight=.15;G.muscle=.25;G.hairCol=[.36,.37,.33];G.beard=Math.min(G.beard||0,.3);G.skin=[.44,.5,.37];G.rot=1;},
  // S1409 — the Ash Wight: a man dead longer than the Hollowed, rotted at .85 under the rusted iron, the driver's ash-grey skin (0x5a5450 at .75),
  // shaven (the armour took him over 70k triangles with a beard)
  'Ash Wight':     G=>{G.g=1;G.hair={style:'short',len:.2};G.age=.75;G.height=0;G.weight=.2;G.muscle=.35;G.hairCol=[.36,.35,.33];G.beard=0;G.skin=[.4,.38,.36];G.rot=.85;},
  'Ogre':          G=>{G.g=1;G.age=.6;G.height=1;G.prop=.35;G.weight=1.35;G.muscle=0;G.hair={style:'short',len:0};G.hairCol=[.23,.16,.1];G.beard=G.beard>.8?.35:0;G.skin=[.74,.55,.42];}};
// a foe's genome, at its first attach (its id is given after it is built, keyFoe): `foe:<id>`, the co-op rule's place and index; a
// foe with no id yet (the inspector's) takes its type and its old genome's seed, which is the same each time it is built
function hbFoeGenome(rig){const g=rig.g,dr=FOE_DRESS[rig.hbFoe]||{},id=rig.e&&rig.e.id;
  const key='foe:'+(id!=null?id:rig.hbFoe+':'+g.seed);HB.loadPack();
  const G=HB.rollGenome(key,{people:HB.PEOPLES[g.people]?g.people:'gatelander',g:g.female?0:1});
  const h=dr.cloth!=null?dr.cloth:0x3a3a3a,c=[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
  if(HB_FOE_BODY[rig.hbFoe])HB_FOE_BODY[rig.hbFoe](G);
  G.dress=Object.assign({},G.dress,{tunic:c,spear:null,staff:null,crossbow:null,basket:null,basketCloth:null,lantern:null,shield:null,chair:null,apron:null,bib:null,cape:null,coat:null,scarf:null,wrap:null},(HB_FOE_DRESS[rig.hbFoe]||(()=>({})))(c));
  // S1464 — a foe that rolled the gear kit's spear (a Deserter one time in two) holds the builder's, as the Ash Wight does: the driver's is baked into its hidden mesh
  if(g.gear==='spear'&&!G.dress.spear)G.dress.spear=[.46,.33,.2];
  if(G.dress.spear&&g.spearHead)G.dress.spearHead=g.spearHead; /* S2178 — its island's head (foeSpearHead) */
  HB_GENOMES.set(key,G);return G;}
// S1224 — named (keyFoe), a foe rolls its genome at once, and the driver's two baked copies take its colours: the skin, the hair, the
// tunic, the legs and the boots, from a bake of the same shape in the genome's colours (the vertices are the same, so only the colour
// attribute is copied). Rolled at the first attach instead (S1201), the driver beyond 42 m kept the old genome's colours, and a foe's
// skin and hair changed at the line every time it crossed it.
// S1468 — the genome is still rolled at the naming (5 ms since heightFor's stature reads only the heights), but the two bakes for the
// driver's colours (10–20 ms a foe, a Bandit Captain 60–80) wait in HB_TINTQ, taken one or more a frame by tickPeople within 4 ms
// (hbTintDrain): a chunk names all its foes in one job, and twenty chunks come in a row as you arrive. A foe's own body is never built
// before its driver is tinted (hbAttach takes it first), so the far driver never shows the old genome's colours past the first frames.
/* S2859 — the elite's mark (foes and bosses B, Michael's B on #2204: "the bodies builder marks it (a scar, a better weapon)"; the systems
   builder's elites, S2855, foeElitePack in 74-strikes.js). An elite is chosen when its pack is spawned, after its genome is rolled at the
   naming and before its body is built, so the mark is laid on a copy of its genome as the build begins (the job's start in hbTick, or
   hbAttach): an old cut across one eye (the builder's scar, its side from the foe's id), the hood thrown back so the face shows, and its
   weapon made again from the same kit in a finer make: the steel polished bright and the fittings gilt (a sword by its make keeps its
   island's fittings and takes the bright blade). A bow, and the rusted kit of the dead, keep theirs. The far driver is as it was. Nothing is
   saved: the elite is rolled again at each spawn, and the copy is never put back into HB_GENOMES, so the plain genome of the id is unchanged */
const HB_ELITE={metal:0xeef2f8,guard:0xe2b440};
function hbFoeElite(rig){const e=rig&&rig.e,G=rig&&rig.hbG;if(!rig||!rig.foe||!e||!e.elite||!G||G.elite)return;
  const D=Object.assign({},G.dress||{});if(D.hood==='up')D.hood='down';
  rig.hbG=Object.assign({},G,{dress:D,elite:true,scar:G.scar||(seededRng('eliteMark',String(e.id))()<.5?'L':'R')});
  const g=rig.g,old=rig.weapon;if(!old||!old.parent||g.wpn==='bow'||g.skel||g.dead||g.goblin)return;
  const w=buildWeapon(foeWpnKit(g),{tint:{metal:HB_ELITE.metal,guard:HB_ELITE.guard}});w.position.copy(old.position);w.quaternion.copy(old.quaternion);w.scale.copy(old.scale);
  old.parent.add(w);old.parent.remove(old);rig.weapon=w;w.userData.elite=true;}
const HB_TINTQ=[];
function hbFoeKeyed(rig,e){if(!hbOn()||!HB_RIGS.has(rig)||rig.hbG||!rig.hbFoe||!e||e.id==null)return;rig.e=rig.e||e;
  try{rig.hbG=hbFoeGenome(rig);}catch(err){rig.hbFail=true;console.warn('F4: no genome for the foe',rig.hbFoe,err);return;}
  rig.hbTintOwed=[[rig.geoLo,PEOPLE_LOD.q],[rig.geoHi,1]].filter(x=>x[0]);for(const x of rig.hbTintOwed)HB_TINTQ.push(rig);}
// one bake a turn, the far copy first (it is the one drawn when a chunk's foes are named); `all` takes every copy still owed
function hbTintDrain(ms){const t=performance.now();do{const rig=HB_TINTQ.shift();if(rig)hbFoeTint(rig);}while(HB_TINTQ.length&&performance.now()-t<ms);}
function hbFoeTint(rig,all){const W=rig.hbTintOwed;if(!W||!W.length)return;if(!HB_RIGS.has(rig)||!rig.hbG){rig.hbTintOwed=null;return;}
  const g=Object.assign({},rig.g);hbTint(g,rig.hbG);
  do{const [geo,q]=W.shift(),b=personBake(g,q),c=b.geo.attributes.color,o=geo.attributes.color;
    if(c&&o&&c.count===o.count){o.array.set(c.array);o.needsUpdate=true;}else console.warn('F4: the tinted bake does not match the foe',rig.hbFoe);b.geo.dispose();}while(all&&W.length);}
// a garment's material carries its weave and cut in onBeforeCompile, which Material.copy leaves behind: a foe's corpse is darkened by
// cloning every material on it (killE, killZoneEnemy), so the builder's materials clone with their shaders
function hbClone(){const c=new this.constructor().copy(this);c.onBeforeCompile=this.onBeforeCompile;c.customProgramCacheKey=this.customProgramCacheKey;c.clone=hbClone;return c;}
const _hbq=new THREE.Quaternion(),_hbq2=new THREE.Quaternion(),_hbq3=new THREE.Quaternion(),_hbqH=new THREE.Quaternion(),_hbqA=new THREE.Quaternion(),_hbv=new THREE.Vector3(),_hbv2=new THREE.Vector3();
// a bone's rotation in the frame of `top` (an ancestor), from the local quaternions up the chain: no matrices, no world numbers
function hbRel(b,top,q){q.copy(b.quaternion);let p=b.parent;while(p&&p!==top){q.premultiply(p.quaternion);p=p.parent;}return q;}
function hbAttach(rig,P){if(rig.hbTintOwed)hbFoeTint(rig,true);const tA=performance.now();
  if(!P)hbFoeElite(rig);if(!P)try{P=HB.makePerson(rig.hbG,HB_LEAN);}catch(e){rig.hbFail=true;console.warn('F4: makePerson failed for',rig.g.hbKey,e);return;}
  const root=P.root,by=P.byName,sk=P.skeleton;
  for(const [,n] of HB_MAP)if(!by[n]){rig.hbFail=true;console.warn('F4: the builder has no bone',n);return;}
  // its stature: the tallest skinned mesh's rest geometry (the body, sole to crown; hair cards have more vertices but less height)
  let bb=null,st=0;root.traverse(o=>{if(!o.isSkinnedMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(b.max.y-b.min.y>st){st=b.max.y-b.min.y;bb=b;}});
  // at the driver's stature: rig.root is scaled g.height·PW.BODY·personScale, and the driver stands PERSON_MODEL tall at PW.BODY
  // (in a group of its own: makePerson stands its root on the ground with an offset of its own, which must not be scaled)
  const W=new THREE.Group();W.name='builder';W.scale.setScalar(SCALE.PERSON_MODEL/(PW.BODY*st));W.add(root);rig.root.add(W);HB_ATTACH_N++;
  // skinned in the body's own frame (CLAUDE.md: bone matrices kept local to the mesh): the bones' world matrices less the
  // root's, in float64, so nothing at x, z ≈ 13,000–25,000 passes through float32 in the shader
  {const inv=new THREE.Matrix4(),off=new THREE.Matrix4();
    sk.update=function(){inv.copy(root.matrixWorld).invert();const bs=this.bones;
      for(let i=0;i<bs.length;i++){off.multiplyMatrices(inv,bs[i].matrixWorld).multiply(this.boneInverses[i]);off.toArray(this.boneMatrices,i*16);}
      if(this.boneTexture)this.boneTexture.needsUpdate=true;};}
  hbSkinLoose(P);
  const sph=new THREE.Sphere(new THREE.Vector3(0,(bb.min.y+bb.max.y)/2,0),st*.8),full=[],cards=new Set();
  root.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=true;full.push(o);
    if(o.isSkinnedMesh){o.bindMode='detached';o.bindMatrix.identity();o.bindMatrixInverse.identity();o.geometry.boundingSphere=sph.clone();o.frustumCulled=true;}
    if(HBODY.cards.test(o.name)||o.parent===by.head)cards.add(o);});
  /* S2041 — a foe in a long cloak takes the hem's bones too (the Cultist, the Rogue Mage, the Marsh Hag: 167 bones); a caped foe's sheet ends
     above the hips and stays at 163. A foe's front has no `upF`: its hanging hands came out through the front edges with it (the hag 6.7 → 15.8 cm) */
  const fG=rig.foe&&rig.hbG&&rig.hbG.dress;hbCloakLegs(P,!rig.foe||!!(fG&&fG.cloak&&!fG.cape),!rig.foe&&(rig.hbLazy?'you':true));hbHairOnCloak(P);if(rig.hbG&&rig.hbG.dress&&rig.hbG.dress.cape)hbCapeChest(P);if(!rig.foe&&!rig.hbLazy)hbSkirtHeel(P); /* S3102 */
  // F10 (Session 1256) — a body that is only ever seen near (the player's, rig.hbLazy) bakes its middle level when it is first asked for
  // (hbMid: first person's hands, a bed), not at attach: the bake was 200 to 700 ms of every change of what the player wears
  let mid=null;if(!rig.hbLazy){try{mid=hbMerge(P,cards);}catch(e){rig.root.remove(W);rig.hbFail=true;console.warn('F4: the middle level failed for',rig.g.hbKey,e);return;}mid.geometry.boundingSphere=sph.clone();root.add(mid);
  // a foe's body glows as its driver's does (the tell, the guard-break, the parry's stagger: enemyBodyMesh is the driver's), so its
  // middle level has a material of its own (hbGlow)
  if(rig.foe)mid.material=HB_MID_MAT.clone();}
  root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)m.clone=hbClone;});
  // which side is which: the driver's left shoulder and the builder's `.L` on the same side of the body (checked once)
  if(HBODY.swap==null){rig.root.updateMatrixWorld(true);const a=rig.root.worldToLocal(rig.B.shL.getWorldPosition(_hbv)).x,b=rig.root.worldToLocal(by['upperarm01.L'].getWorldPosition(_hbv2)).x;HBODY.swap=a*b<0;}
  const map=HB_MAP.map(([j,n])=>[j,by[HBODY.swap?n.replace(/\.L$/,'.X').replace(/\.R$/,'.L').replace(/\.X$/,'.R'):n]]);
  // the rest: the builder's standing pose (arms down) is what the driver's zero pose means
  const B=rig.B,keep=map.map(([j])=>B[j].quaternion.clone());map.forEach(([j])=>B[j].quaternion.identity());
  const s0=map.map(([j])=>hbRel(B[j],rig.root,new THREE.Quaternion()).invert()),t0=map.map(([,b])=>hbRel(b,W,new THREE.Quaternion()));
  map.forEach(([j],i)=>B[j].quaternion.copy(keep[i]));
  // the hips' travel (S1201): the driver's hips moved from their rest, in the person's own frame (rig.root's), across at full measure
  // and up at the ratio of the two hip heights (the walk's bob and sway; the ragdoll's fall to the ground), then into the frame of the
  // builder's root bone's parent; the old copy took the driver's numbers for the builder's frame and scaled them all by .23, so a
  // fallen foe's builder body stayed standing on its driver
  const rb=by.root;rig.root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(rig.root.matrixWorld).invert(),Ah=new THREE.Matrix4().multiplyMatrices(inv,B.hips.parent.matrixWorld),Bp=new THREE.Matrix4().multiplyMatrices(inv,rb.parent.matrixWorld);
  const hD=new THREE.Vector3(0,PW.HIPS,0).applyMatrix4(Ah).y,hB=rb.position.clone().applyMatrix4(Bp).y;
  // S1426 — a spear or staff in the builder's own fist (a guard's, the Ash Wight's, the hag's) is held by the builder's grip, the
  // forearm turned forward and the wrist set so the shaft stands as people.js stood it; the driver's hold (pwHold) bends its elbow
  // 1.2 rad (.45 for a stick) to stand its own spear, and copied over the builder's grip that bend laid the spear 69° off plumb across
  // the body. So the right forearm and wrist keep the grip's turn (from the upper arm, which still takes the walk's swing and a blow's
  // wind-up) while the driver holds and stands; a ragdoll or a sleeper takes the driver's again
  const gD=rig.hbG&&rig.hbG.dress||{},grip=(gD.spear||gD.staff)&&!gD.chair?map.map(([j],i)=>j==='elR'||j==='wrR'?i:-1).filter(i=>i>=0).map(i=>({i,q:map[i][1].quaternion.clone()})):null;
  rig.hb={root:W,P,map,s0,t0,grip,hold:hbSwordArm(hbCloakArms(gD,map),gD,map,P),tw:!rig.hbLazy&&gD&&gD.cloak&&!gD.cape?HB_CLOAK_TWIST:1,lean:!rig.hbLazy&&!!gD&&!!gD.cloak&&!gD.cape,full,mid,cards:mid?null:cards,sph:mid?null:sph,pos0:rb.position.clone(),A:new THREE.Matrix3().setFromMatrix4(Ah),Bi:new THREE.Matrix3().setFromMatrix4(Bp).invert(),kh:hB/hD,L:-1,st,glow:!!rig.foe,drv:rig.mesh.material,em:0,held:[]};
  // a foe's weapon (the game's kit, on the driver's gear bone, or the bow in its left hand) and shield (on the left forearm) hang on
  // the driver's bones, inside the driver's mesh, which is hidden while the builder's body shows: so they are carried in the builder's
  // group then, following their bone each frame (hbHold), the weapon's grip in the builder's fist, closed on it as people.js closes a
  // hand on a shield's grip (closeFist); a shield closes the left hand too
  // S2857 — and a Captain's or a Shieldbearer's shield (attachShieldProp), which hangs on the driver's left shoulder: it is set on the builder's own left fist (sg)
  const sP=rig.foe&&rig.e&&rig.e.limbs&&rig.e.limbs.person===rig&&rig.e.limbs.shieldProp;
  for(const o of [rig.weapon,rig.shieldKit,sP]){if(!o||!o.parent)continue;const sd=o===rig.weapon?(o.parent===B.wrL?'L':'R'):'L';hbCloseFist(by,sd);
    rig.hb.held.push({o,par:o.parent,m0:o.matrix.clone().compose(o.position,o.quaternion,o.scale),f:o===rig.weapon?[2,3,4,5].map(f=>by[`finger${f}-2.${sd}`]).filter(Boolean):null,sd,
      sg:o===sP&&by['wrist.L']&&by['lowerarm01.L']&&by['finger3-1.L']?{el:by['lowerarm01.L'],wr:by['wrist.L'],kn:by['finger3-1.L'],w:null}:null});}
  // S1224 — one already asleep when the body comes (it is built after the room, so a sleeper always is) is laid again by its own shape:
  // the builder's head is longer than the driver's, and laid by the driver's shape its head bone sat 6 cm past the mattress's end, in the headboard, under the driver's quilt
  if(rig.sleep&&rig.bed&&rig.root.parent)personLie(rig.root,rig.bed);
  if(rig.eyeGlow)hbEyeGlow(rig);
  HBODY.ms+=performance.now()-tA;HBODY.n++;}
// S1404 — the risen dead's burning eyes (S173) on the builder's body: the driver's lit eyes sit where the driver's eyes are, which the
// builder's face does not share, so a copy is laid in the builder's head over its own eyeballs, a little in front of them, at the driver's
// size in the world; it shows with the builder's body and the driver's with the driver (hbLevel)
function hbEyeGlow(rig){const H=rig.hb,hd=H.P.byName.head,eyes=[];hd.children.forEach(o=>{if(o.isMesh&&o.geometry.type==='SphereGeometry')eyes.push(o);});if(eyes.length<2)return;
  rig.root.updateMatrixWorld(true);const ws=new THREE.Vector3(),hs=new THREE.Vector3();rig.eyeGlow.getWorldScale(ws);hd.getWorldScale(hs);
  const r=.008*ws.x/hs.x,fwd=new THREE.Vector3(0,0,1).applyQuaternion(rig.root.getWorldQuaternion(new THREE.Quaternion())),P=[],I=[];
  for(const e of eyes.slice(0,2)){e.geometry.computeBoundingSphere();const b=e.geometry.boundingSphere,c=e.localToWorld(b.center.clone()),ew=new THREE.Vector3();e.getWorldScale(ew);
    hd.worldToLocal(c.addScaledVector(fwd,b.radius*ew.x*.55));
    const g1=new THREE.SphereGeometry(r,6,4),a=g1.attributes.position.array,ix=g1.index.array,n0=P.length/3;for(let i=0;i<a.length;i+=3)P.push(a[i]+c.x,a[i+1]+c.y,a[i+2]+c.z);for(let i=0;i<ix.length;i++)I.push(ix[i]+n0);g1.dispose();}
  const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));eg.setIndex(I);
  const m=new THREE.Mesh(eg,rig.eyeGlow.material);m.name='eyeGlow';m.frustumCulled=false;hd.add(m);H.eyeGlow=m;}
// S1259 (F10) — what people.js hangs on the person's root and not on a bone (the cloak, its hood laid down, the brooch and its knot)
// stood where the body stood: a dead bandit fell out of his cloak and left it upright on the road, searchable. Each is skinned whole to
// the builder's root bone (the pelvis, which takes the driver's hips), as hbMerge already bakes it for the middle level, so the cloak
// turns with the hips and lies down with a ragdoll or a sleeper. Weighted to the chest above the waist it bent the cloak's top with
// the spine, but the builder's pose when it is built is not its bind pose, so no one bind position serves two bones (a sleeper's cloak
// stood half a metre past its head); a cloak that bends is the cloth's own card
function hbSkinLoose(P){const sk=P.skeleton,lo=P.byName.root,il=sk.bones.indexOf(lo);if(il<0)return;
  P.root.updateMatrixWorld(true);const loose=[];
  P.root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;let p=o.parent;while(p&&!p.isBone)p=p.parent;if(!p)loose.push(o);});
  const M=new THREE.Matrix4(),I=new THREE.Matrix4(),N=new THREE.Matrix3();
  for(const o of loose){const g=o.geometry.clone(),n=g.attributes.position.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    M.copy(sk.boneInverses[il]).invert().multiply(I.copy(lo.matrixWorld).invert()).multiply(o.matrixWorld);g.applyMatrix4(M);
    for(let i=0;i<n;i++){si[i*4]=il;sw[i*4]=1;}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
    const m=new THREE.SkinnedMesh(g,o.material);m.name=o.name;m.renderOrder=o.renderOrder;m.visible=o.visible;m.bind(sk,new THREE.Matrix4());
    o.parent.remove(o);P.root.add(m);o.geometry.dispose();}}
/* S1974 — braids and a tail laid over a long cloak ride the cloak. people.js lays them on the sheet (hairOverCloak, S1966), but here the cloak
   is skinned whole to the pelvis (hbSkinLoose) and the hair to the head's bone, so in the walk 55 to 69 in a hundred of their points near
   the sheet went under it, by up to 3 cm. Each point of the braids, their ties and brushes and a tail is weighted to the pelvis by how
   near the sheet it lies (in full within 2 cm, none past 7), and given the rest position that draws it where it is drawn now, so the
   build is unchanged and the hair on the cloth goes where the cloth goes; the hair at the nape keeps to the head. Before the bind
   matrices are cleared nothing here is read: they are identity by now (hbAttach), and a bone's matrix is root⁻¹·bone·inverse, as sk.update makes it */
/* S1987 — a long cloak's skirts go with the legs. Skinned whole to the pelvis (hbSkinLoose), the cloak stood still while the thighs swung
   under it, so in the walk the stride carried a skirt, a tunic's hem or the trousers out through its sides and front edges (Sinéad in
   Dunmore: 886 of 4,471 skirt points, out by up to 25 cm). Each point of the sheet and its hem below the hips is weighted in part to the
   legs: none from 8 cm over the hip joints, eased in to w at the knees and to w2 at the ankles, shared between the two thighs by its side
   of the body (half each at the middle of the back, so the two legs' swings cancel there), and below the knee part of its own side's
   share goes to that side's shin. In front of the hips the whole weight; behind them only `back` of it, eased over `depth`: a long skirt's
   back panel hangs between the legs and does not swing with either, and a cloak's back that went with each thigh cut through it. As
   hbHairOnCloak does, each point is given the rest position that draws it where it is drawn now, so the build is unchanged */
/* S1989 — the hem pushed by the heel. The back of the cloak shared between the two thighs stood still at the middle of the back, where the
   two legs' swings cancel, while a trailing heel passed behind it (Clodagh of Dunmore: a boot 16 cm out through the back hem). A helper
   bone at the middle of the hips (`hem`, a child of the pelvis' root bone, added to the skeleton here) takes the back below the hips, up to
   `heel` of each point's weight, eased in from `low` of the way from the hips to the knee, and only on the back within `arc` (the cosine) of straight back (S1989: the hands hang and swing at the sides, and a hem there carried the cloak in through them); hbHem swings it back each frame by `k` of the angle of whichever leg
   trails further behind its rest, never forward, so the hem goes out over the heel and never in through a skirt's back panel. The
   townsfolk's only for now (`heel`): a foe's and the player's skeletons stay at 163 bones (their suites count them) */
/* S2036 — and the player's own long cloak (`heel` is every body but a foe's): your skeleton is 167 bones in a long cloak, 163 without one.
   Your legs out of it by 3 mm or more over a 120-tick walk, 702 of 10,657 points to 530 of 9,323 (worst 27 to 19 cm); at a run 926 to 639 */
/* S1990 — the front of the thigh: in front of the hips the thighs' share eased in from `up` above the hips, so the top of the front stayed
   with the pelvis while the leading thigh came forward under it (Maeve of Dunmore's apron and skirt out by up to 12.7 cm). On the front the
   ease starts `upF` higher (by the front-ness past the hips' line), so the cloak's front rides the thigh from nearer the waist
   (S2014: the townsfolk's only, with the hem's bones: on your own body that front rode the thigh past your held right forearm, f10motion's
   cloak check 2 points out by 11 mm since S1990) */
/* S2031 — none of the thighs over the hip joints: a thigh turns about its head, so a point of the sheet above it that took any of the
   thigh went back into the body as that thigh came forward (`upF` eased the front's share in from 58 cm over the joints). At the waist,
   20 to 40 cm up, the cloak's front edges came in by up to 1.5 cm on each stride and the tunic stood out through them (every cloaked
   walker in Dunmore; Clodagh 2.9 cm). On the townsfolk (`heel`) the thighs' share now falls away over the joints, to none `capF` above
   them; below them the ease is as before */
/* S1999 — the front pushed by the knee (STUCK #1313): the cloak's front took at most `w2` of the thighs, so a stride put a leading thigh's
   apron (3 to 4.2 cm off the skin) out through it (Maeve of Dunmore, 8.2 cm). More of the thighs on the front came back onto the hands when
   a thigh swung back. A second helper bone at the hips (`hemBoneF`) takes the front below `lowF` of the way to the knee, up to `toe` of each
   point's weight, within `arcF` (the cosine) of straight ahead; hbHem swings it forward by `kF` of whichever leg leads further past its
   rest, never back, so the front goes out over the knee and never in onto the hands */
/* S2026 — the heel off the middle of the back: the hem's bone takes only the back within `arc` (37 degrees), so a heel trailing 30 to 60
   degrees off straight back went out through the cloak (Clodagh of Dunmore's skirt and boots, by up to 16 cm). Two more helper bones at the
   hips (`hemBoneL`, `hemBoneR`) take the back on their own side from `arcS` (the cosine, about 70 degrees off straight back) in to `arc`,
   and share it with the middle bone from `arc` to straight back. Each swings back by its own leg's angle past its rest only: the arm on a
   side swings forward as that side's leg trails, so the side's hem goes back away from its hand, and never forward onto the other */
/* S2057 — the side bones swing back by twice their leg's angle past its rest (`kS` 1.1 → 2): at 30 to 60 degrees off straight back the
   cloak hangs further from the hips than the middle, so at 1.1 a trailing boot under the knee still came through it (Clodagh of Dunmore,
   63 points of a 160-tick walk, 4.8 cm; now 2, 1.2 cm). 1.5 halved it; 2.4 lifted the hem off more of the legs and gained nothing. Never
   past `capS` (0.9 rad); your own body keeps 1.1 (`kSYou`): at your run the thigh comes to 1.5 rad, and twice that threw the cloak's back
   corners up off your legs (f10motion's legs 5.1% → 6.1% out, with fewer of them under it) */
/* S2061 — the front edges over a leading thigh: 15 to 25 cm under the hip joints, near straight ahead, the leading thigh's boots, trousers
   and leg wraps came out through the cloak's front by up to 3.2 cm (Dunmore's cloaked walkers, 120 points of a 160-tick walk; Lorcan's
   leg wraps). The front bone now swings forward by 2.2 of the leading leg's angle (`kF` 1.6), and takes the front from further down
   (`lowF` .4 → .55: at mid-thigh more of it goes with the thighs, which carry it better than the bone at the hips' middle). Each alone:
   `kF` 2.2, 72 points; `lowF` .55, 100; `lowF` .2, 151 (worse); `kF` 2.8 lifted the cloak off a quarter of the legs. Your own body keeps
   1.6 and .4 (`kFYou`, `lowFYou`) */
/* S2064 — the thighs' share at mid-thigh: the tops of a leading thigh's boots, 20 to 25 cm under the hip joints and 15 to 45 degrees off
   straight ahead, still came out through the cloak (Clodagh, Niamh and Pádraig of Dunmore, 46 points of a 160-tick walk, 2 cm), at the
   front band's top edge and past its arc, where the sheet goes with the thighs by `w` near the joints. `w` .7 → .8: 1 point, 5 mm.
   `arcF` .8 or .7 (a wider band), `lowF` .7, `toe` 1 and `kF` 2.5 were each worse or no better (81, 154, 78, 73 and 38 points).
   Your own body shares it: f10motion's legs 232 of 4,520 → 19 of 3,412 out, worst 14.1 → 9.3 cm */
/* S2067 — your own front edges at a run: your thigh comes to 1.5 rad, level with the hips, and the leading thigh's trousers and boot tops,
   30 to 45 degrees off straight ahead and up to 15 cm over the hip joints, came out through the cloak's front edges (16 of 3,340 points of
   f10motion's 120-tick walk, 9.5 cm). There the sheet's share of the thighs is faded out above the hips by `capF` and starts low at the
   front by `upF`. Your body alone (`capFYou` .3, `upFYou` .7; the townsfolk keep .2 and .5): 5 of 3,325, 2.3 cm. Each alone: capF .3,
   11 (7.5 cm); upF .9 with it, 12; capF .25 or .4, 13 and 20; `kFYou` 2, 14; `arcFYou` .9, 58 */
/* S2070 — your heel at a run: as the thigh swings through, the shin folds right back, and the heel comes up 14 cm behind the hip joint and
   23 cm under it (gait phase 0.12). There, 45 to 60 degrees off straight back, the hem's bones took none of the sheet (their band starts half
   way to the knee, `low` .5), so the boot's heel came out by 8.9 cm (105 of 42,240 points over the whole stride, every tick, four starts).
   Your body alone: within 66 degrees of straight back the band starts at .15 of the way (`lowYou`, blended in from `bk` .4, `arcLYou`), and
   the side bones swing 1.6 of their leg's angle (`kSYou`, was 1.1): 82 points, 3.0 cm. Further forward the band stays at .5: there the front
   edges sit far enough round to take the side bones' weight, and lost the leading thigh (`lowYou` .15 everywhere: 25.6 cm). `lowYou` .2,
   84 points, 4.0 cm; `kSYou` 1.8, 74, 3.0; `lowYou` .05, 79 (3.5 cm); `heel` 1, `arc` .6, `back` .5, `capS` 1.3 alone: none reached the heel
   S2077 — the last of it, read at every point (not every other): 143 of 83,423 out, worst 5.2 cm, in two places. The right thigh's boot
   top and trousers 23 degrees off straight ahead, 4 cm over the hip joints, at gait phase .22 (84 points): the thighs' share of your sheet
   is `wYou` .83 (the townsfolk's `w` stays .8), so the front edges go a little further with the leading thigh and lie beside it, not over
   it (5% fewer points under the sheet: the opening is a little wider). `wYou` .9 also took them, with 20% fewer; `capFYou` .45, `upFYou` 1
   and `arcFYou` .92 did not reach them (84, 110, 411). Then both heels, 48 to 54 degrees off straight back, 18 to 21 cm under the hip
   joints (32 points, 4.8 cm): the back's low band blends in from `bk` .25, 75 degrees off back (`arcLYou`, was .4): 13 points, 2.4 cm.
   `lowYou` .05 took the heels further (3.1 cm) but put the band at your held hands' height, and they came out by 10 cm; `lowYou` .1 put
   the left thigh through at the side (13.5 cm) */
const HB_CLOAK_LEGS={w:.8,w2:.9,back:.3,depth:.12,shin:.5,side:1,up:.08,heel:.8,k:1.1,arc:.8,low:.5,upF:.5,toe:.9,kF:2.2,kFYou:1.6,arcF:.85,lowF:.55,lowFYou:.4,arcS:.1,kS:2,kSYou:1.6,capS:.9,capF:.2,arcFYou:.96,capFYou:.3,upFYou:.7,lowYou:.15,arcLYou:.25,wYou:.83};
function hbCloakLegs(P,heel,front){const sk=P.skeleton,by=P.byName,ix=n=>by[n]?sk.bones.indexOf(by[n]):-1,il=ix('root'),iL=ix('upperleg01.L'),iR=ix('upperleg01.R'),sL=ix('lowerleg01.L'),sR=ix('lowerleg01.R');
  if(il<0||iL<0||iR<0||sL<0||sR<0||!by['foot.L']||!by['foot.R']||!by['toe1-1.L'])return null;
  if(P.cloakLegs)return P.cloakLegs;const sheet=[];P.root.traverse(o=>{if(o.isSkinnedMesh&&/^(cloak|cloakHem|cloakPatches)$/.test(o.name))sheet.push(o);});if(!sheet.length)return null;
  P.root.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(P.root.matrixWorld).invert(),Mb=i=>new THREE.Matrix4().multiplyMatrices(inv,sk.bones[i].matrixWorld).multiply(sk.boneInverses[i]);
  const at=n=>by[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inv),hL=at('upperleg01.L'),hR=at('upperleg01.R'),kY=(at('lowerleg01.L').y+at('lowerleg01.R').y)/2,aY=(at('foot.L').y+at('foot.R').y)/2;
  const hY=(hL.y+hR.y)/2,mid=hL.clone().add(hR).multiplyScalar(.5),ax=hL.clone().sub(hR).setY(0),half=ax.length()/2||.1;ax.normalize();
  const fw=new THREE.Vector3(-ax.z,0,ax.x);if(fw.dot(at('toe1-1.L').sub(at('foot.L')))<0)fw.negate();
  /* the hem's bone: at the hips' middle, its rest the identity (its inverse is its own matrix now); the skeleton's matrices are made again
     at the new count (the bone texture is made at the first draw, after this) */
  let ih=-1,iF=-1,iSL=-1,iSR=-1,hem=null;if(heel){const rb=by.root,mk=nm=>{const hb=new THREE.Bone();hb.name=nm;rb.add(hb);hb.position.copy(rb.worldToLocal(mid.clone().applyMatrix4(P.root.matrixWorld)));hb.updateMatrixWorld(true);
  sk.bones.push(hb);sk.boneInverses.push(new THREE.Matrix4().multiplyMatrices(inv,hb.matrixWorld).invert());return hb;},hb=mk('hemBone'),fb=mk('hemBoneF'),lb=mk('hemBoneL'),rb2=mk('hemBoneR');sk.boneMatrices=new Float32Array(sk.bones.length*16);
  if(sk.boneTexture){sk.boneTexture.dispose();sk.boneTexture=null;}ih=sk.bones.length-4;iF=sk.bones.length-3;iSL=sk.bones.length-2;iSR=sk.bones.length-1;
  /* the hem's frame in the pelvis bone's: the hips' axis, forward and down, and each leg's rest angle behind the vertical */
  const qr=rb.getWorldQuaternion(new THREE.Quaternion()).invert(),qp=P.root.getWorldQuaternion(new THREE.Quaternion()),inL=v=>v.clone().applyQuaternion(qp).applyQuaternion(qr);
  hem={bone:hb,front:fb,side:[lb,rb2],you:front==='you',aS:[0,0],ax:inL(ax),fw:inL(fw),dn:inL(new THREE.Vector3(0,-1,0)),rest:[0,0],a:0,aF:0};hem.rest=[hbHemAngle(P,hem,'L'),hbHemAngle(P,hem,'R')];}
  const B=[Mb(il),Mb(iL),Mb(iR),Mb(sL),Mb(sR),ih>=0?Mb(ih):null,iF>=0?Mb(iF):null,iSL>=0?Mb(iSL):null,iSR>=0?Mb(iSR):null],C=HB_CLOAK_LEGS,ss=u=>u<=0?0:u>=1?1:u*u*(3-2*u),M=new THREE.Matrix4(),E=new THREE.Matrix4(),p=new THREE.Vector3(),d=new THREE.Vector3();let n=0;
  /* the sheet's weights at a point p of the hips' frame: the pelvis, the thighs and the fourth bone (a shin or a hem's), or null for the pelvis alone */
  const sch=p=>{const lo=ss((kY-p.y)/Math.max(.05,kY-aY)),fr=ss(.5+.5*d.copy(p).sub(mid).dot(fw)/C.depth),uf=C.up+(heel&&front!==false?(front==='you'?C.upFYou:C.upF):0)*ss(2*fr-1),w=(C.back+(1-C.back)*fr)*((front==='you'?C.wYou:C.w)*ss((hY+uf-p.y)/Math.max(.05,hY+uf-kY))+(C.w2-(front==='you'?C.wYou:C.w))*lo)*(heel?1-ss((p.y-hY)/(front==='you'?C.capFYou:C.capF)):1);if(w<=1e-3)return{w,wq:[1,0,0,0],bq:[0,1,2,3]};
      /* the thighs share w by the point's side; below the knee part of its own side's share goes to that side's shin, none at the middle */
      const aL=ss(.5+.5*d.copy(p).sub(mid).dot(ax)/(half*C.side)),dom=aL>=.5,dz=d.copy(p).sub(mid).dot(fw),dx=d.copy(p).sub(mid).dot(ax),bk=-dz/Math.max(1e-3,Math.hypot(dx,dz)),lo2=front==='you'?C.low+(C.lowYou-C.low)*ss((bk-C.arcLYou)/.3):C.low,lw=ss((hY-lo2*(hY-kY)-p.y)/Math.max(.05,(1-lo2)*(hY-kY))),hb0=ih<0?0:C.heel*ss((bk-C.arc)/(1-C.arc))*lw,hs=iSL<0?0:C.heel*ss((bk-C.arcS)/(C.arc-C.arcS))*lw,aF=front==='you'?C.arcFYou:C.arcF,lF=front==='you'?C.lowFYou:C.lowF,hf=iF<0?0:C.toe*ss((-bk-aF)/(1-aF))*ss((hY-lF*(hY-kY)-p.y)/Math.max(.05,(1-lF)*(hY-kY))),hw=Math.max(hb0,hf),hx=hf>hb0?6:5,sh=hw>.02?0:C.shin*lo*Math.abs(2*aL-1),wl=w*aL*(1-hw),wr=w*(1-aL)*(1-hw);
      /* the back: the hem's bone in the fourth place, the shin's share left with the thigh */
      /* S2026 — the back off its middle: the hem's weight (hs, the side band's) shared between the middle bone (hb0's part of it) and the
         point's own side's bone; where both take a part the far thigh's small share goes to the pelvis, so four bones still carry it */
      if(hs>hf&&hs>.02){const hm=hb0/hs,wn=dom?wl:wr,sw=hs*(1-hm),q=1-hs;const wN=wn*q/(1-hw||1);
        if(hm>.02&&sw>.02)return{w,wq:[1-wN-hs,wN,hs*hm,sw],bq:[0,dom?1:2,5,dom?7:8]};
        const wL=w*aL*q,wR=w*(1-aL)*q;return{w,wq:[1-wL-wR-hs,wL,wR,hs],bq:[0,1,2,hm>.5?5:dom?7:8]};}
      const wq=hw>.02?[1-wl-wr-hw,wl,wr,hw]:[1-w,dom?wl*(1-sh):wl,dom?wr:wr*(1-sh),dom?wl*sh:wr*sh],bq=[0,1,2,hw>.02?hx:dom?3:4];return{wq,bq,w};};
  const bix=[il,iL,iR,sL,sR,ih,iF,iSL,iSR];
  for(const m of sheet){const g=m.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    for(let i=0;i<pa.count;i++){if(si.getComponent(i,0)!==il||sw.getComponent(i,0)<.999)continue;p.fromBufferAttribute(pa,i).applyMatrix4(B[0]);
      const S=sch(p);if(!S||S.w<=1e-3)continue;const{wq,bq}=S;
      const e=M.elements;e.fill(0);for(let k=0;k<4;k++)if(wq[k]){const b=B[bq[k]].elements;for(let j=0;j<16;j++)e[j]+=b[j]*wq[k];}
      if(Math.abs(M.determinant())<1e-9)continue;p.applyMatrix4(E.copy(M).invert());pa.setXYZ(i,p.x,p.y,p.z);
      si.setXYZW(i,bix[bq[0]],bix[bq[1]],bix[bq[2]],bix[bq[3]]);sw.setXYZW(i,wq[0],wq[1],wq[2],wq[3]);n++;}
    pa.needsUpdate=si.needsUpdate=sw.needsUpdate=true;}
  /* S2020 — the apron's sides ride as the sheet over them (STUCK #1313): an apron goes wholly with the leading thigh, and the long cloak's
     front only within its front bone's arc, so at the cloak's front edges, 20 to 40 degrees off straight ahead, the apron came out through it
     (Maeve 5.4 cm). Under a long cloak, the apron's points from apronA[0] to apronA[1] (the cosine off straight ahead) take the sheet's own
     weights at their place, blended from their own; the middle keeps the thigh, where the front bone carries the cloak with it. The skirt
     under the apron is weighted the same way at the same points, so it keeps its place under the apron and never comes through it */
  let na=0;if(hem){const ap=[];P.root.traverse(o=>{if(o.isSkinnedMesh&&o.name==='apron')ap.push(o);});const C2=HB_CLOAK_APRON,Mk=[],Mi=k=>Mk[k]||(Mk[k]=new THREE.Matrix4().multiplyMatrices(inv,sk.bones[k].matrixWorld).multiply(sk.boneInverses[k])),q=new THREE.Vector3();
    /* the shell's skin is the pack's, shared by every body: the apron takes its own copy first; only the points its triangles use are read */
    /* S2049 — and with no apron, the skirt's own front edges: a leading thigh carried a skirt's sides out through the cloak's front edges
       (your skirt at a run, 19 cm, 10 cm over the hip joints) */
    const sk2=[];P.root.traverse(o=>{if(o.isSkinnedMesh&&o.name==='skirt')sk2.push(o);});const under=ap.length?new Uint8Array(ap[0].geometry.attributes.position.count):null;if(under)for(const m of ap)for(const i of m.geometry.index.array)under[i]=1;
    for(const m of ap.concat(sk2)){const g=m.geometry,pa=g.attributes.position;g.setAttribute('skinIndex',g.attributes.skinIndex.clone());g.setAttribute('skinWeight',g.attributes.skinWeight.clone());
      const si=g.attributes.skinIndex,sw=g.attributes.skinWeight,used=new Uint8Array(pa.count);for(const i of g.index.array)used[i]=m.name==='apron'||!under||under[i];
      for(let i=0;i<pa.count;i++){if(!used[i])continue;q.fromBufferAttribute(pa,i);p.set(0,0,0);for(let k=0;k<4;k++){const wk=sw.getComponent(i,k);if(wk)p.addScaledVector(d.copy(q).applyMatrix4(Mi(si.getComponent(i,k))),wk);}
        const dz=d.copy(p).sub(mid).dot(fw),dx=d.copy(p).sub(mid).dot(ax),cs=dz/Math.max(1e-3,Math.hypot(dx,dz)),t=ss((C2[0]-cs)/(C2[0]-C2[1]));if(t<=1e-3)continue;
        const S=sch(p),acc=new Map(),add=(b,wk)=>{if(wk>0)acc.set(b,(acc.get(b)||0)+wk);};
        for(let k=0;k<4;k++)add(si.getComponent(i,k),sw.getComponent(i,k)*(1-t));if(S)for(let k=0;k<4;k++)add(bix[S.bq[k]],S.wq[k]*t);else add(il,t);
        const top=[...acc].sort((a,b)=>b[1]-a[1]).slice(0,4);let tw=0;for(const x of top)tw+=x[1];while(top.length<4)top.push([il,0]);
        const e=M.elements;e.fill(0);for(const[b,wk]of top)if(wk){const be=Mi(b).elements;for(let j=0;j<16;j++)e[j]+=be[j]*wk/tw;}
        if(Math.abs(M.determinant())<1e-9)continue;p.applyMatrix4(E.copy(M).invert());pa.setXYZ(i,p.x,p.y,p.z);
        si.setXYZW(i,top[0][0],top[1][0],top[2][0],top[3][0]);sw.setXYZW(i,top[0][1]/tw,top[1][1]/tw,top[2][1]/tw,top[3][1]/tw);na++;}
      pa.needsUpdate=si.needsUpdate=sw.needsUpdate=true;}}
  if(hem)P.hem=hem;return P.cloakLegs={n,apron:na};}
const HB_CLOAK_APRON=[.94,.8];
/* S3102 — a long skirt with no long cloak over it: the back of the skirt and the trailing heel. The pack weights a skirt to the thighs
   and shins, so a leg trailing behind the hips bent its knee and lifted its boot back out through the skirt's back panel (Bríd of
   Dunmore, `docs/prototypes/f4/skirtheel-3098.jpg`). The long cloak's hem bones (S1989, S2026) already answer this for a cloak: here a
   skirt alone takes the middle and side bones, its points behind the hips eased in from `low` of the way from the hips to the knee,
   each blended from its own weights by up to `heel`, and hbHem swings them back by the trailing leg. No front bone: the pack's own
   thigh weights carry the front. The townsfolk's only (a foe's and the player's skeletons keep their counts); 4 bones, 0 triangles */
/* S3115 — the side bones take a long skirt's sides from a little before the hip's line (arcS -.25, was .1) and carry their full share
   from arcS2 (.45) back, not only from arc (.8): at a run the trailing heel kicks up behind its own hip, off the back's middle, where
   half of the skirt stayed on the pelvis and the boot came out through it. That side now swings back with its leg and lifts over the boot.
   Only the middle bone's share moves its thigh weights to the pelvis now (S3110's pel, by hw·hm): a side keeps its own thigh's, or the
   leading knee comes out through the side it no longer follows */
const HB_SKIRT_HEEL={heel:.8,low:.35,arc:.8,arcS:-.25,arcS2:.45,k:1.1,pel:1,kS:1.1};
function hbSkirtHeel(P){if(P.hem||P.skirtHeel)return P.skirtHeel||null;const sk=P.skeleton,by=P.byName;const skirt=[];P.root.traverse(o=>{if(o.isSkinnedMesh&&o.name==='skirt')skirt.push(o);});if(!skirt.length)return null;
  if(!by.root||!by['upperleg01.L']||!by['upperleg01.R']||!by['lowerleg01.L']||!by['lowerleg01.R']||!by['foot.L']||!by['foot.R']||!by['toe1-1.L'])return null;
  P.root.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(P.root.matrixWorld).invert(),at=n=>by[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const hL=at('upperleg01.L'),hR=at('upperleg01.R'),hY=(hL.y+hR.y)/2,kY=(at('lowerleg01.L').y+at('lowerleg01.R').y)/2,mid=hL.clone().add(hR).multiplyScalar(.5),ax=hL.clone().sub(hR).setY(0);ax.normalize();
  const fw=new THREE.Vector3(-ax.z,0,ax.x);if(fw.dot(at('toe1-1.L').sub(at('foot.L')))<0)fw.negate();
  /* the skirt's own points read where they are drawn before any bone is added, so a point keeps its place at the build */
  const Mk=[],Mi=k=>Mk[k]||(Mk[k]=new THREE.Matrix4().multiplyMatrices(inv,sk.bones[k].matrixWorld).multiply(sk.boneInverses[k]));
  const rb=by.root,mk=nm=>{const hb=new THREE.Bone();hb.name=nm;rb.add(hb);hb.position.copy(rb.worldToLocal(mid.clone().applyMatrix4(P.root.matrixWorld)));hb.updateMatrixWorld(true);
    sk.bones.push(hb);sk.boneInverses.push(new THREE.Matrix4().multiplyMatrices(inv,hb.matrixWorld).invert());return hb;};
  const C=HB_SKIRT_HEEL,ss=u=>u<=0?0:u>=1?1:u*u*(3-2*u),q=new THREE.Vector3(),p=new THREE.Vector3(),d=new THREE.Vector3(),M=new THREE.Matrix4(),E=new THREE.Matrix4();
  const plan=[];for(const m of skirt){const g=m.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,used=new Uint8Array(pa.count);for(const i of g.index.array)used[i]=1;
    for(let i=0;i<pa.count;i++){if(!used[i])continue;q.fromBufferAttribute(pa,i);p.set(0,0,0);for(let k=0;k<4;k++){const wk=sw.getComponent(i,k);if(wk)p.addScaledVector(d.copy(q).applyMatrix4(Mi(si.getComponent(i,k))),wk);}
      const dz=d.copy(p).sub(mid).dot(fw),dx=d.copy(p).sub(mid).dot(ax),bk=-dz/Math.max(1e-3,Math.hypot(dx,dz)),lw=ss((hY-C.low*(hY-kY)-p.y)/Math.max(.05,(1-C.low)*(hY-kY)));
      const hb0=C.heel*ss((bk-C.arc)/(1-C.arc))*lw,hs=C.heel*ss((bk-C.arcS)/((C.arcS2||C.arc)-C.arcS))*lw,hw=Math.max(hb0,hs);if(hw<=.02)continue;plan.push([m,i,p.clone(),hw,hs>hb0?hb0/hs:1,dx>=0]);}}
  if(!plan.length)return null;
  const hb=mk('hemBone'),fb=mk('hemBoneF'),lb=mk('hemBoneL'),rb2=mk('hemBoneR'),n0=sk.bones.length,iH=n0-4,iSL=n0-2,iSR=n0-1;sk.boneMatrices=new Float32Array(n0*16);if(sk.boneTexture){sk.boneTexture.dispose();sk.boneTexture=null;}
  const qr=rb.getWorldQuaternion(new THREE.Quaternion()).invert(),qp=P.root.getWorldQuaternion(new THREE.Quaternion()),inL=v=>v.clone().applyQuaternion(qp).applyQuaternion(qr);
  const hem={bone:hb,front:null,side:[lb,rb2],you:false,aS:[0,0],ax:inL(ax),fw:inL(fw),dn:inL(new THREE.Vector3(0,-1,0)),rest:[0,0],a:0,aF:0,skirt:true};hem.rest=[hbHemAngle(P,hem,'L'),hbHemAngle(P,hem,'R')];
  /* the shell's skin is the pack's, shared by every body (S2020's gotcha): the skirt takes its own copy first */
  for(const m of skirt){const g=m.geometry;g.setAttribute('skinIndex',g.attributes.skinIndex.clone());g.setAttribute('skinWeight',g.attributes.skinWeight.clone());}
  const iP=sk.bones.indexOf(rb),legB=new Set();sk.bones.forEach((b,k)=>{if(/^(upperleg|lowerleg)/.test(b.name))legB.add(k);});
  for(const[m,i,pp,hw,hm,left]of plan){const g=m.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,acc=new Map(),add=(b,wk)=>{if(wk>0)acc.set(b,(acc.get(b)||0)+wk);};
    const fp=Math.min(1,(C.pel||0)*hw*hm/C.heel);for(let k=0;k<4;k++){const b=si.getComponent(i,k),wk=sw.getComponent(i,k)*(1-hw);if(legB.has(b)){add(iP,wk*fp);add(b,wk*(1-fp));}else add(b,wk);}add(iH,hw*hm);add(left?iSL:iSR,hw*(1-hm));
    const top=[...acc].sort((a,b)=>b[1]-a[1]).slice(0,4);let tw=0;for(const x of top)tw+=x[1];while(top.length<4)top.push([iH,0]);
    const e=M.elements;e.fill(0);for(const[b,wk]of top)if(wk){const be=Mi(b).elements;for(let j=0;j<16;j++)e[j]+=be[j]*wk/tw;}
    if(Math.abs(M.determinant())<1e-9)continue;q.copy(pp).applyMatrix4(E.copy(M).invert());pa.setXYZ(i,q.x,q.y,q.z);
    si.setXYZW(i,top[0][0],top[1][0],top[2][0],top[3][0]);sw.setXYZW(i,top[0][1]/tw,top[1][1]/tw,top[2][1]/tw,top[3][1]/tw);}
  for(const m of skirt){const g=m.geometry;g.attributes.position.needsUpdate=g.attributes.skinIndex.needsUpdate=g.attributes.skinWeight.needsUpdate=true;}
  P.hem=hem;return P.skirtHeel={n:plan.length};}
/* a leg's angle behind the vertical, in the pelvis bone's frame: the hip joint to the ankle, on the hips' plane of forward and down */
const _hbhA=new THREE.Vector3(),_hbhB=new THREE.Vector3(),_hbhQ=new THREE.Quaternion(),_hbhR=new THREE.Quaternion();
function hbHemAngle(P,hem,s){const rb=P.byName.root;rb.getWorldQuaternion(_hbhR).invert();P.byName['upperleg01.'+s].getWorldPosition(_hbhA);P.byName['foot.'+s].getWorldPosition(_hbhB);
  _hbhB.sub(_hbhA).applyQuaternion(_hbhR);return Math.atan2(-_hbhB.dot(hem.fw),Math.max(1e-3,_hbhB.dot(hem.dn)));}
/* each frame the full and middle levels are drawn: the hem's bone swung back by the further-trailing leg's angle past its rest, never forward */
function hbHem(rig){const P=rig.hb.P,hem=P&&P.hem;if(!hem)return;P.byName.root.updateMatrixWorld(true);
  const aL=hbHemAngle(P,hem,'L')-hem.rest[0],aR=hbHemAngle(P,hem,'R')-hem.rest[1],a=Math.max(0,aL,aR)*(hem.skirt?HB_SKIRT_HEEL.k:HB_CLOAK_LEGS.k);hem.a=a;
  _hbhA.copy(hem.dn).multiplyScalar(Math.cos(a)).addScaledVector(hem.fw,-Math.sin(a));hem.bone.quaternion.setFromUnitVectors(hem.dn,_hbhA.normalize());
  /* S3119 — a long skirt's side bones swing at kS (1.1, the middle's own gain) at a walk, rising to the cloak's kS (2) by the run's share of
     the gait: at the cloak's gain the trailing side's hem rose over the middle's and opened a notch over the boot at the end of each stride */
  const wr=rig.w||{},rs=Math.max(0,Math.min(1,(wr.run||0)/Math.max(.001,(wr.walk||0)+(wr.run||0)))),kSk=HB_SKIRT_HEEL.kS+(HB_CLOAK_LEGS.kS-HB_SKIRT_HEEL.kS)*rs;
  if(hem.side){for(let j=0;j<2;j++){const b=Math.min(HB_CLOAK_LEGS.capS,Math.max(0,j?aR:aL)*(hem.you?HB_CLOAK_LEGS.kSYou:hem.skirt?kSk:HB_CLOAK_LEGS.kS));hem.aS[j]=b;
    _hbhA.copy(hem.dn).multiplyScalar(Math.cos(b)).addScaledVector(hem.fw,-Math.sin(b));hem.side[j].quaternion.setFromUnitVectors(hem.dn,_hbhA.normalize());}}
  if(!hem.front)return;const f=Math.max(0,-aL,-aR)*(hem.you?HB_CLOAK_LEGS.kFYou:HB_CLOAK_LEGS.kF);hem.aF=f;
  _hbhA.copy(hem.dn).multiplyScalar(Math.cos(f)).addScaledVector(hem.fw,Math.sin(f));hem.front.quaternion.setFromUnitVectors(hem.dn,_hbhA.normalize());}
/* S2266 — a shoulder cape rides the chest. Its sheet, hem, fur collar and brooch hung from the root, while since S2255 loose hair below
   the neck rides the chest bone (spine03): each bend and breath of the driver's spine carried the hair out through the cape's back by up to
   2.2 cm (dunmore#4:Niamh, 2.8% of her hair by it; dunmore#3:Caoimhe 10%). A cape is cut to the elbows and sits on the shoulders, so every
   weight it had on the root passes to the chest; a long cloak, which falls to the legs, keeps the root and its hem's bones */
function hbCapeChest(P){const sk=P.skeleton,il=sk.bones.indexOf(P.byName.root),ic=P.byName.spine03?sk.bones.indexOf(P.byName.spine03):-1;if(il<0||ic<0)return 0;let n=0;
  P.root.traverse(o=>{if(!o.isSkinnedMesh||!/^(cloak|cloakHem|cloakPatches|brooch|collar\d)$/.test(o.name))return;const g=o.geometry,si=g.attributes.skinIndex.clone(),a=si.array;
    for(let i=0;i<a.length;i++)if(a[i]===il){a[i]=ic;n++;}g.setAttribute('skinIndex',si);});return n;}
const HB_HAIR_CLOAK={in:.02,out:.07,cell:.07};
function hbHairOnCloak(P){const st=P.cloak&&P.cloak.hairOver;if(!st)return null;const sk=P.skeleton,lo=P.byName.root,il=sk.bones.indexOf(lo);if(il<0)return null;
  const hair=[],sheet=[];P.root.traverse(o=>{if(!o.isSkinnedMesh)return;if(/^(braid\d|tie|brush|tail)$/.test(o.name))hair.push(o);else if(/^(cloak|cloakHem|hood|collar\d)$/.test(o.name))sheet.push(o);});
  if(!hair.length||!sheet.length)return null;
  P.root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(P.root.matrixWorld).invert(),Ms=[],Mb=i=>Ms[i]||(Ms[i]=new THREE.Matrix4().multiplyMatrices(inv,sk.bones[i].matrixWorld).multiply(sk.boneInverses[i]));
  const v=new THREE.Vector3(),w=new THREE.Vector3(),rel=new THREE.Matrix4(),posed=(m,i,out)=>{const g=m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;v.fromBufferAttribute(g.attributes.position,i);out.set(0,0,0);
    for(let k=0;k<4;k++){const q=sw.getComponent(i,k);if(q)out.addScaledVector(w.copy(v).applyMatrix4(Mb(si.getComponent(i,k))),q);}return out;};
  const C=HB_HAIR_CLOAK,key=(x,y,z)=>Math.floor(x/C.cell)+','+Math.floor(y/C.cell)+','+Math.floor(z/C.cell),grid=new Map(),pt=new THREE.Vector3();
  for(const m of sheet){rel.multiplyMatrices(inv,m.matrixWorld);const n=m.geometry.attributes.position.count;for(let i=0;i<n;i++){posed(m,i,pt).applyMatrix4(rel);const h=key(pt.x,pt.y,pt.z);let l=grid.get(h);if(!l)grid.set(h,l=[]);l.push(pt.x,pt.y,pt.z);}}
  const near=p=>{let bd=C.out*C.out;const cx=Math.floor(p.x/C.cell),cy=Math.floor(p.y/C.cell),cz=Math.floor(p.z/C.cell);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const l=grid.get((cx+a)+','+(cy+b)+','+(cz+c));if(l)for(let q=0;q<l.length;q+=3){const d=(l[q]-p.x)**2+(l[q+1]-p.y)**2+(l[q+2]-p.z)**2;if(d<bd)bd=d;}}return Math.sqrt(bd);};
  const M=new THREE.Matrix4(),E=new THREE.Matrix4(),Wq=[0,0,0,0],Iq=[0,0,0,0];let n=0,full=0;
  for(const m of hair){const g=m.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;rel.multiplyMatrices(inv,m.matrixWorld);
    for(let i=0;i<pa.count;i++){posed(m,i,pt);const p=pt.clone(),d=near(pt.clone().applyMatrix4(rel)),t=d<=C.in?1:d>=C.out?0:(u=>1-u*u*(3-2*u))((d-C.in)/(C.out-C.in));if(t<=0)continue;
      /* the weights: the pelvis's t, the rest scaled by 1-t; four at most, the smallest dropped and the rest made whole */
      const ws=new Map();for(let k=0;k<4;k++){const q=sw.getComponent(i,k);if(q)ws.set(si.getComponent(i,k),(ws.get(si.getComponent(i,k))||0)+q*(1-t));}ws.set(il,(ws.get(il)||0)+t);
      const top=[...ws].filter(e=>e[1]>1e-4).sort((x,y)=>y[1]-x[1]).slice(0,4),sum=top.reduce((s,e)=>s+e[1],0);
      M.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);for(let k=0;k<4;k++){Iq[k]=top[k]?top[k][0]:0;Wq[k]=top[k]?top[k][1]/sum:0;if(Wq[k]){const a=M.elements,e=Mb(Iq[k]).elements;for(let j=0;j<16;j++)a[j]+=e[j]*Wq[k];}}
      if(Math.abs(M.determinant())<1e-9)continue;E.copy(M).invert();p.applyMatrix4(E);pa.setXYZ(i,p.x,p.y,p.z);for(let k=0;k<4;k++){si.setComponent(i,k,Iq[k]);sw.setComponent(i,k,Wq[k]);}n++;if(t>=1)full++;}
    pa.needsUpdate=si.needsUpdate=sw.needsUpdate=true;}
  return st.ride={n,full};}
// S1224 — the builder's body as points in the world, for the bed (personLie): its middle level's vertices that a triangle uses (the whole
// body baked, less the hair's cards and what a garment's cut discards), each skinned on the CPU by the posed bones
function hbSkinPts(rig){const H=rig.hb,mid=hbMid(rig);if(!mid)return new Float32Array(0);const G=mid.geometry,pa=G.attributes.position,v=new THREE.Vector3();
  if(!H.used){const u=new Uint8Array(pa.count),ix=G.userData.ix0||G.index.array,hr=G.userData.hair||[];for(let i=0;i<ix.length;i++)u[ix[i]]=1;for(let k=0;k<hr.length;k+=2)u.fill(0,hr[k],hr[k+1]); /* S2232 — not the hair's ribbons */const a=[];for(let i=0;i<u.length;i++)if(u[i])a.push(i);H.used=Uint32Array.from(a);}
  rig.root.updateMatrixWorld(true);const out=new Float32Array(H.used.length*3);
  for(let k=0;k<H.used.length;k++){v.fromBufferAttribute(pa,H.used[k]);mid.applyBoneTransform(H.used[k],v);out[k*3]=v.x;out[k*3+1]=v.y;out[k*3+2]=v.z;}
  return out;}
// a sleeper's eyes shut: each eyeball (people.js's, a sphere on the head bone) in a lid of the skin's tone, as the driver's lids are
function hbEyes(rig,shut){const H=rig.hb;if(!H.eyes){H.eyes=[];H.P.byName.head.traverse(o=>{if(o.isMesh&&o.parent===H.P.byName.head&&o.geometry.type==='SphereGeometry')H.eyes.push({o,m:o.material});});}
  if(shut&&!H.lid)H.lid=new THREE.MeshStandardMaterial({color:new THREE.Color(rig.g.skin).multiplyScalar(.9),roughness:.86});
  for(const e of H.eyes)e.o.material=shut?H.lid:e.m;}
// people.js's closeFist: the four fingers' joints bent 1.15, 1.35 and .95 rad about the knuckles' line in the metacarpal's frame.
// S2660 (Michael, 25 Nov: "the bare hands look horribly mangled … standard balled fists, primed for punching. Fingers balled into a fist,
// thumb laid on top of the balled fingers"): each finger now bends about its own axis, the knuckles' line made square to that finger's
// own run (one shared axis bent the splayed little and index fingers across their neighbours), and further, 1.45, 1.6 and 1.15 rad,
// so the tips tuck into the palm and the middle bones make the fist's flat front
const HB_FIST=[1.45,1.6,1.15];
function hbCloseFist(by,sd){const n=k=>by[k];if(!n(`finger2-1.${sd}`)||!n(`finger5-1.${sd}`)||!n(`metacarpal2.${sd}`))return;
  const at=k=>new THREE.Vector3().setFromMatrixPosition(n(k).matrixWorld);
  for(let f=2;f<=5;f++)for(let j=1;j<=3;j++){const b=n(`finger${f}-${j}.${sd}`);if(b)b.quaternion.identity();}
  by.root.parent.updateMatrixWorld(true);
  const h=at(`finger2-1.${sd}`).sub(at(`finger5-1.${sd}`)).normalize().applyQuaternion(n(`metacarpal2.${sd}`).getWorldQuaternion(new THREE.Quaternion()).invert()),sg=sd==='R'?1:-1;
  for(let f=2;f<=5;f++){const b2=n(`finger${f}-2.${sd}`),a=h.clone();
    if(b2&&b2.position.lengthSq()>1e-12){const d=b2.position.clone().normalize();a.addScaledVector(d,-a.dot(d));if(a.lengthSq()>1e-6)a.normalize();else a.copy(h);}
    for(let j=1;j<=3;j++){const b=n(`finger${f}-${j}.${sd}`);if(b)b.quaternion.setFromAxisAngle(a,sg*HB_FIST[j-1]);}}}
// F10, part two — the thumb laid across the folded fingers (the player's fist, both views). S2660: the thumb bends at its own two joints
// (.55 and .45 rad, toward the palm) and is then turned at its root so its tip, a third of its last bone past the last joint, lies on
// the front of the index and middle fingers' middle bones, 1 cm out from them; before, it stayed straight and its line was aimed at a
// point 1.5 cm out, so the thumb stood up off the fist like a hitch-hiker's in first person
function hbThumb(by,sd){const t1=by[`finger1-1.${sd}`],t2=by[`finger1-2.${sd}`],t3=by[`finger1-3.${sd}`],a=by[`finger2-2.${sd}`],b=by[`finger3-2.${sd}`],a3=by[`finger2-3.${sd}`],b3=by[`finger3-3.${sd}`],mc=by[`metacarpal3.${sd}`];if(!t1||!t2||!t3||!a||!b||!mc)return;
  const W=k=>new THREE.Vector3().setFromMatrixPosition(k.matrixWorld),up=()=>by.root.parent.updateMatrixWorld(true);
  t1.quaternion.identity();t2.quaternion.identity();t3.quaternion.identity();up();
  // the thumb's bend toward the palm: about the axis square to its run and to the line from its root to the palm's middle
  const p1=W(t1),run=W(t3).sub(W(t2)).normalize(),toP=W(mc).sub(p1),ax=new THREE.Vector3().crossVectors(run,toP).normalize(),pq=new THREE.Quaternion();
  if(ax.lengthSq()>.5)for(const [bn,ang] of [[t2,.55],[t3,.45]]){bn.parent.getWorldQuaternion(pq);const l=ax.clone().applyQuaternion(pq.invert());bn.quaternion.setFromAxisAngle(l,ang);up();}
  const tip=()=>{const q3=W(t3),q2=W(t2);return q3.clone().add(q3.clone().sub(q2).multiplyScalar(.7));};
  // where it lies: the middle of the two middle bones, 1 cm out from the palm's middle (scaled by the hand)
  const mid=W(a).add(W(b)).multiplyScalar(.5);if(a3&&b3)mid.lerp(W(a3).add(W(b3)).multiplyScalar(.5),.5);
  const sc=p1.distanceTo(W(by[`finger2-1.${sd}`]))||1,T=mid.clone().addScaledVector(mid.clone().sub(W(mc)).normalize(),.12*sc);
  for(let it=0;it<2;it++){const P1=W(t1),from=tip().sub(P1).normalize(),to=T.clone().sub(P1).normalize(),q=new THREE.Quaternion().setFromUnitVectors(from,to);
    t1.getWorldQuaternion(pq);q.multiply(pq);t1.parent.getWorldQuaternion(pq);t1.quaternion.copy(q.premultiply(pq.invert()));up();}}
// what the driver holds, in the builder's group: its bone's turn and scale as before, and a weapon's grip at the middle of the builder's
// curled fingers' second joints; given back to its bone (hbGive) when the driver's own body shows again, or the builder's is dropped
const _hbm=new THREE.Matrix4(),_hbm2=new THREE.Matrix4();
function hbHold(rig){const H=rig.hb,top=rig.foe?rig.root.parent:rig.root;top.updateMatrixWorld(true);_hbm2.copy(H.root.matrixWorld).invert();
  for(const h of H.held){const o=h.o;if(o.parent!==H.root&&o.parent!==h.par)continue;if(o.parent!==H.root)H.root.add(o);
    _hbm.multiplyMatrices(_hbm2,h.par.matrixWorld).multiply(h.mB||h.m0); /* S2853 — mB: the bow turned upright in the fist through an archer's draw (foeBowPose) */_hbm.decompose(o.position,o.quaternion,o.scale);
    if(h.sg){hbShieldOn(rig,h,o);continue;}
    if(h.f&&h.f.length){const v=_hbv.set(0,0,0);for(const b of h.f)v.add(_hbv2.setFromMatrixPosition(b.matrixWorld));o.position.copy(v.multiplyScalar(1/h.f.length).applyMatrix4(_hbm2));}
    if(rig.limp&&!rig.sleep)hbHoldFall(rig,h,o);}}
/* S2893 — a weapon in a fallen fist lies down with it (backlog I, the critic's s2204). Its turn is the driver's gear bone's, which the
   ragdoll never rolls about the forearm, so a killed Captain's sword stood plumb out of the corpse (0.88 of upright, its tip 1.09 m over
   the ground with the wrist at 0.25). Limp, it is turned about its grip in the fist: its long axis laid level across the forearm (still
   square to it, as a grip holds it), its tip on the side away from the hips, its flat side down, the point let down to the ground when the hand lies propped (at most 44°); blended in as the wrist comes down from
   HB_FALL.hi to HB_FALL.lo over the ground (× the body's scale), so it tips over through the fall, and read from the pose alone (no clock),
   so a body built after the death lies the same. The weapon's long axis and its thinnest are found once from its geometry (h.ax, h.th) */
const HB_FALL={hi:.8,lo:.35,rest:.02};
const _hfQ=new THREE.Quaternion(),_hfQ2=new THREE.Quaternion(),_hfA=new THREE.Vector3(),_hfT=new THREE.Vector3(),_hfF=new THREE.Vector3(),_hfC=new THREE.Vector3(),_hfW=new THREE.Vector3(),_hfE=new THREE.Vector3(),_hfS=new THREE.Vector3();
function hbHoldAxes(h,o){if(h.ax)return;const bb=new THREE.Box3(),inv=new THREE.Matrix4();o.updateMatrixWorld(true);inv.copy(o.matrixWorld).invert();
  o.traverse(m=>{if(!m.isMesh||!m.geometry)return;if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox.clone().applyMatrix4(_hsM.multiplyMatrices(inv,m.matrixWorld)));});
  const e=[bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z],L=e.indexOf(Math.max(...e)),T=e.indexOf(Math.min(...e)),k='xyz';
  h.ax=new THREE.Vector3();h.ax[k[L]]=Math.abs(bb.max[k[L]])>=Math.abs(bb.min[k[L]])?1:-1;h.len=Math.max(Math.abs(bb.max[k[L]]),Math.abs(bb.min[k[L]]));h.th=new THREE.Vector3();h.th[k[T===L?(L+1)%3:T]]=1;}
function hbHoldFall(rig,h,o){const by=rig.hb.P&&rig.hb.P.byName,sd=h.sd||'R',el=by&&by[`lowerarm01.${sd}`],wr=by&&by[`wrist.${sd}`],hp=rig.B&&rig.B.hips;if(!el||!wr||!hp)return;
  hbHoldAxes(h,o);const ws=rig.root.getWorldScale(_hfS).y||1;_hfW.setFromMatrixPosition(wr.matrixWorld);_hfE.setFromMatrixPosition(el.matrixWorld);
  const gy=typeof WORLD!=='undefined'&&WORLD.worldH&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())?WORLD.worldH(_hfW.x,_hfW.z):_hfW.y-HB_FALL.lo*ws;
  const k=THREE.MathUtils.smoothstep((HB_FALL.hi-(_hfW.y-gy)/ws)/(HB_FALL.hi-HB_FALL.lo),0,1);if(k<=0)return;
  _hfF.subVectors(_hfW,_hfE).normalize();_hfC.set(-_hfF.z,0,_hfF.x);if(_hfC.lengthSq()<.04)return; /* the forearm on end: nothing level is square to it */
  _hfC.normalize();_hfE.setFromMatrixPosition(hp.matrixWorld).sub(_hfW);if(_hfC.dot(_hfE)>0)_hfC.negate();
  const ln=h.len*o.getWorldScale(_hfS).x,sn=ln>.05?Math.min(.7,Math.max(0,(_hfW.y-gy-HB_FALL.rest*ws)/ln)):0;_hfC.multiplyScalar(Math.sqrt(1-sn*sn)).y=-sn; /* the loosened grip lets the point down to the ground */
  rig.hb.root.getWorldQuaternion(_hfQ2);const qw=_hfQ.copy(_hfQ2).multiply(o.quaternion),q0=qw.clone();
  _hfA.copy(h.ax).applyQuaternion(qw);qw.premultiply(_hsQ.setFromUnitVectors(_hfA,_hfC));
  _hfT.copy(h.th).applyQuaternion(qw);_hfT.addScaledVector(_hfC,-_hfT.dot(_hfC));_hfA.set(0,1,0).addScaledVector(_hfC,-_hfC.y);if(_hfT.dot(_hfA)<0)_hfT.negate();
  if(_hfT.lengthSq()>1e-8&&_hfA.lengthSq()>1e-8){_hfT.normalize();_hfA.normalize();qw.premultiply(_hsQ.setFromUnitVectors(_hfT,_hfA));}
  o.quaternion.copy(_hfQ2.invert().multiply(q0.slerp(qw,k)));}
/* S2857 — the shield guard on the builder's arm (backlog I, S2854). The kit's shield hung on the driver's left shoulder, inside the driver's
   mesh, which is hidden while the builder's body shows, so near a Captain held nothing, and the raised guard laid out for the driver's arm
   (the upper arm x −1.15, z −0.5, the elbow −1.1) put the builder's left fist at its cheek. With the builder's body shown the guard is the
   builder's own: the upper arm forward and down and twisted in (x −0.3, y −1.2, z 0.3), the elbow bent 1.6, so the forearm lies across the
   chest at the breastbone's height, the fist in front of the right breast. The shield is centred on the fist (between the wrist and the
   middle knuckle), its face forward (`off` metres out from the fist), upright, as a round shield is held by its boss's grip. Lowered (the
   guard broken) the arm hangs and the shield is at the hip, its face out to the left. Fallen, it keeps its last place on the wrist */
/* S2901 (the critic, 1 Dec: "the high guard hides the whole face from in front"; S2857's own worry) — carried a hand lower: the upper arm
   less raised (x −0.3 → −0.1) and turned further in (y −1.2 → −1.4, so the forearm still lies square across the body and the face stays
   to the front), the elbow opened (−1.6 → −1.4). The rim stood 7 mm over the eyes; it is now about 10 cm under them, at the mouth, the
   shield's centre at 0.8 of the head's height (was 0.87), so from in front the eyes show over it and tell you where he looks */
/* S2912 (S2857's and S2901's owed note: the Shieldbearer's tower takes the same guard and was never pictured) — the tower is 0.9 m tall and was
   set by its middle on the fist like the round shield, so its rim stood 0.10 m over the eyes and hid the whole head from in front (its foot
   0.21 m over the knee). Raised, it is now held by its upper part, `tower` metres lower along its own height: the rim under the eyes, the foot
   at the knee. The round shield and the lowered guard are unchanged */
const HB_SHIELD_GUARD={sh:[-.1,-1.4,.3],el:-1.4,off:.07,tower:.2};
const _hsA=new THREE.Vector3(),_hsB=new THREE.Vector3(),_hsU=new THREE.Vector3(),_hsN=new THREE.Vector3(),_hsY=new THREE.Vector3(),_hsX=new THREE.Vector3(),_hsS=new THREE.Vector3(),_hsM=new THREE.Matrix4(),_hsQ=new THREE.Quaternion();
function hbShieldOn(rig,h,o){const S=h.sg,H=rig.hb;
  if(rig.limp||rig.sleep){if(S.w){_hsM.multiplyMatrices(S.wr.matrixWorld,S.w).premultiply(_hbm2);_hsM.decompose(o.position,o.quaternion,o.scale);}return;}
  o.updateMatrixWorld();o.getWorldScale(_hsS);
  _hsA.setFromMatrixPosition(S.el.matrixWorld);_hsB.setFromMatrixPosition(S.wr.matrixWorld);_hsU.subVectors(_hsB,_hsA).normalize();
  const up=!!(rig.e&&rig.e.shieldUp);_hsN.set(up?0:1,0,up?1:0).transformDirection(rig.root.matrixWorld);
  _hsN.addScaledVector(_hsU,up?-_hsN.dot(_hsU):0).normalize();
  _hsY.set(0,1,0).addScaledVector(_hsN,-_hsN.y).normalize();_hsX.crossVectors(_hsY,_hsN);
  _hsQ.setFromRotationMatrix(_hsM.makeBasis(_hsX,_hsY,_hsN));
  const ws=rig.root.getWorldScale(_hsA).x;_hsA.setFromMatrixPosition(S.kn.matrixWorld).add(_hsB).multiplyScalar(.5).addScaledVector(_hsN,HB_SHIELD_GUARD.off*ws);if(up&&o.userData.kit==='tower')_hsA.addScaledVector(_hsY,-HB_SHIELD_GUARD.tower*ws);
  _hsM.compose(_hsA,_hsQ,_hsS);S.w=(S.w||new THREE.Matrix4()).copy(S.wr.matrixWorld).invert().multiply(_hsM);
  _hsM.premultiply(_hbm2);_hsM.decompose(o.position,o.quaternion,o.scale);}
// S2853 — an archer's draw (foes and bosses B, S2845: archerStep's 0.7 s, counted down on e._draw). It stood through it with the bow
// hanging at its side and the arrow left from its hip. Now, as the player's own draw (tpPose), the trunk turns side-on (the spine 0.55 rad),
// the bow arm comes up straight along the aim (pitched to your height; swung back toward you about the trunk's own up, since an arm's Euler y is a twist about the arm and the player's pose's 0.55 there never undid the turn), and the right hand reaches the string and draws it to the cheek by
// 70% of the draw, held there to the loose and through any wait for a clear line. The head turns back to you. In by τ 0.08 s, out by 0.18
// (the loose lets go from full draw). The bow, hung along the forearm at rest, is turned in the fist so its limbs stand upright (the turn
// from its long axis to plumb, in the wrist's frame): on the driver's bow itself, or on the builder's carried copy (hbHold's mB)
// S2902 (the critic, 1 Dec: "from in front it is a man holding a bow") — the drawing arm reached, not posed: the hand goes along the arrow's
// line from the bow hand to the anchor under the right cheek (`anc`: right, up, forward of the head, ×the body's scale), from `nock` of the
// way at the nock to all of it at full draw, and the elbow is found from the arm's two lengths, bent toward `pole` (back along the arrow, up and
// out to the right), so at full draw it stands out behind the head at the shoulder's height where it was folded in front of the chest. The
// bow is canted `cant` rad, its top toward the drawing side, so it no longer lies along the body's own upright line
const FOE_BOW={torso:-.9,arm:.9,swing:.9,inT:.08,outT:.18,full:.7,eye:1.45,sh:1.4,cant:.3,nock:.25,anc:[.05,-.07,.05],pole:[-.5,-.5,1]};
const _fbS=new THREE.Vector3(),_fbE=new THREE.Vector3(),_fbH=new THREE.Vector3(),_fbF=new THREE.Vector3(),_fbR=new THREE.Vector3(),_fbP=new THREE.Vector3(),_fbX=new THREE.Vector3(),_fbM=new THREE.Matrix4(),_fbq3=new THREE.Quaternion(),_fbW=new THREE.Vector3();
function foeBowReach(rig,T,k,s,sc){const B=rig.B,F=FOE_BOW,H=rig.hb,P=H&&!H.cold&&H.L<2&&H.P&&H.P.byName;rig.root.parent&&rig.root.parent.updateMatrixWorld(true);
  /* near, solved on the builder's own arm (its lengths and shoulder, last frame's), whose bones take the driver's turns: its proportions are
     not the driver's, so a reach solved on the driver lands the builder's hand off its cheek */
  const J=P&&P['upperarm01.R']&&P['lowerarm01.R']&&P['wrist.R']&&P['wrist.L']&&P.head?(H.root.updateMatrixWorld(true),{sh:P['upperarm01.R'],el:P['lowerarm01.R'],wr:P['wrist.R'],wl:P['wrist.L'],hd:P.head}):{sh:B.shR,el:B.elR,wr:B.wrR,wl:B.wrL,hd:B.head};
  const S=J.sh.getWorldPosition(_fbS),l1=S.distanceTo(J.el.getWorldPosition(_fbE)),l2=_fbE.distanceTo(J.wr.getWorldPosition(_fbH));
  _fbF.set(T.x-S.x,0,T.z-S.z);if(_fbF.lengthSq()<1e-6)return false;_fbF.normalize();_fbR.set(-_fbF.z,0,_fbF.x);
  const Wl=J.wl.getWorldPosition(_fbW);J.hd.getWorldPosition(_fbH);
  _fbH.addScaledVector(_fbR,F.anc[0]*sc);_fbH.y+=F.anc[1]*sc;_fbH.addScaledVector(_fbF,F.anc[2]*sc);
  _fbH.sub(Wl).multiplyScalar(F.nock+(1-F.nock)*s).add(Wl);
  let d=_fbH.distanceTo(S);const lo=Math.abs(l1-l2)+.01,hi=l1+l2-.005;_fbX.subVectors(_fbH,S).normalize();if(d<lo)d=lo;if(d>hi)d=hi;_fbH.copy(S).addScaledVector(_fbX,d);
  const x=(l1*l1-l2*l2+d*d)/(2*d),r=Math.sqrt(Math.max(0,l1*l1-x*x));
  _fbP.copy(_fbF).multiplyScalar(F.pole[0]).addScaledVector(_fbR,F.pole[2]);_fbP.y+=F.pole[1];_fbP.addScaledVector(_fbX,-_fbP.dot(_fbX));if(_fbP.lengthSq()<1e-8)return false;_fbP.normalize();
  _fbE.copy(S).addScaledVector(_fbX,x).addScaledVector(_fbP,r);
  const u=_fbS.subVectors(_fbE,S).normalize(),f=_fbF.subVectors(_fbH,_fbE).normalize(),yW=_fbR.copy(u).negate(),zW=_fbP.copy(f).addScaledVector(u,-f.dot(u));
  if(zW.lengthSq()<1e-8)zW.copy(_fbX.set(0,1,0)).addScaledVector(u,-u.y);zW.normalize();const xW=_fbX.crossVectors(yW,zW);
  _fbq3.setFromRotationMatrix(_fbM.makeBasis(xW,yW,zW));B.shR.parent.getWorldQuaternion(_fbq2).invert();_fbq2.multiply(_fbq3);
  B.shR.quaternion.slerp(_fbq2,k);const a=Math.acos(Math.max(-1,Math.min(1,u.dot(f))));B.elR.rotation.set(B.elR.rotation.x+(-a-B.elR.rotation.x)*k,B.elR.rotation.y*(1-k),B.elR.rotation.z*(1-k));
  B.wrR.rotation.set(B.wrR.rotation.x*(1-k),B.wrR.rotation.y*(1-k),B.wrR.rotation.z*(1-k));return true;}
const _fbe=new THREE.Euler(),_fbq=new THREE.Quaternion(),_fbq2=new THREE.Quaternion(),_fbv=new THREE.Vector3(),_fbu=new THREE.Vector3();
function foeBowPose(rig,dt){const e=rig.e,B=rig.B,W=rig.weapon;if(!e||!W)return;const on=e._draw!=null&&!e._knife&&!e.dead&&!rig.limp;
  const C=typeof ARCHER_COVER!=='undefined'?ARCHER_COVER.draw:.7;if(on)rig._bowS=Math.max(0,Math.min(1,1-e._draw/C));
  const k0=rig._bowK||0;rig._bowK=k0+((on?1:0)-k0)*(1-Math.exp(-dt/(on?FOE_BOW.inT:FOE_BOW.outT)));if(!on&&rig._bowK<.004)rig._bowK=0;
  const k=rig._bowK,H=rig.hb,h=H&&H.held&&H.held.find(x=>x.o===W);
  if(!rig._bowQ0){rig._bowQ0=(h?new THREE.Quaternion().setFromRotationMatrix(h.m0):W.quaternion.clone());
    const b=new THREE.Box3();W.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(W.matrixWorld).invert();
    W.traverse(o=>{if(o.isMesh&&o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)));}});
    const sz=b.getSize(new THREE.Vector3());rig._bowAx=sz.y>=sz.x&&sz.y>=sz.z?new THREE.Vector3(0,1,0):sz.x>=sz.z?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1);}
  if(k<=0){if(rig._bowOn){rig._bowOn=false;if(h)h.mB=null;else W.quaternion.copy(rig._bowQ0);}return;}
  rig._bowOn=true;const top=rig.root.parent||rig.root,T=typeof targetOf==='function'?targetOf(e):{x:px,z:pz,y:0},sc=(rig.root.scale.y||1)*(top.scale.y||1);
  const d=Math.hypot(T.x-e.x,T.z-e.z)||1,pitch=Math.max(-.6,Math.min(.6,Math.atan2((T.y||0)+FOE_BOW.eye-(top.position.y+FOE_BOW.sh*sc),d)));
  const s0=Math.min(1,(rig._bowS||0)/FOE_BOW.full),s=s0*s0*(3-2*s0),aim=-Math.PI/2-pitch*.9,L=(o,x,y,z)=>o.rotation.set(o.rotation.x+(x-o.rotation.x)*k,o.rotation.y+(y-o.rotation.y)*k,o.rotation.z+(z-o.rotation.z)*k);
  L(B.spine,B.spine.rotation.x,FOE_BOW.torso,B.spine.rotation.z);L(B.neck,B.neck.rotation.x,-FOE_BOW.torso*.4,B.neck.rotation.z);L(B.head,B.head.rotation.x+pitch*.3,-FOE_BOW.torso*.6,B.head.rotation.z);
  const Q=(o,x,y,z)=>{_fbe.set(x,y,z);_fbq.setFromEuler(_fbe).premultiply(_fbq2.setFromAxisAngle(_fbu.set(0,1,0),FOE_BOW.swing));o.quaternion.slerp(_fbq,k);};
  Q(B.shL,aim,FOE_BOW.arm,0);L(B.elL,-.05,0,0);L(B.wrL,0,0,0);
  if(!foeBowReach(rig,T,k,s,sc)){Q(B.shR,aim,FOE_BOW.arm+.3+s*.45,0);L(B.elR,-.4-s*2.0,0,0);L(B.wrR,0,0,0);}
  top.updateMatrixWorld(true);B.wrL.getWorldQuaternion(_fbq);_fbv.copy(rig._bowAx).applyQuaternion(rig._bowQ0).applyQuaternion(_fbq);
  {const sg=_fbv.y<0?-1:1,fy=e.mesh?e.mesh.rotation.y:0,c=Math.cos(FOE_BOW.cant),n=Math.sin(FOE_BOW.cant);_fbu.set(-Math.cos(fy)*n*sg,c*sg,Math.sin(fy)*n*sg);}_fbq2.setFromUnitVectors(_fbv,_fbu);_fbq2.slerp(_fbq.set(0,0,0,1),1-k);B.wrL.getWorldQuaternion(_fbq);
  const ql=_fbq.clone().invert().multiply(_fbq2).multiply(B.wrL.getWorldQuaternion(new THREE.Quaternion())).multiply(rig._bowQ0);
  if(h){const p=new THREE.Vector3(),q=new THREE.Quaternion(),z=new THREE.Vector3();h.m0.decompose(p,q,z);h.mB=(h.mB||new THREE.Matrix4()).compose(p,ql,z);}
  else W.quaternion.copy(ql);}
// S2854 — a defender's guard at its spot (foes and bosses B, S2851: a Captain or a Shieldbearer holds a spot on its archer's line to you,
// foeGuardSpot, js/74-strikes.js). It stood there in the town's idle. Now, at its spot (within 0.6 m and walking under 0.6 m/s) and in no tell,
// it sets its feet: the left forward and the right back, both knees bent to the same height (the left thigh −0.6, knee 0.9; the right
// thigh 0.3, knee 0.3: each leg's height the same 1.78 of 2 lengths), the feet flat, the hips let down by as much as the folded legs lift
// the feet (read from the driver's ankles before and after, so the lower foot stays on the ground), the trunk leaning in, and the weapon
// held before it, point toward you. The shield's arm is the raised guard's (shieldUp, below), as before. In and out by τ 0.2 s
const FOE_GUARD={near:.6,slow:.6,tau:.2,thL:-.6,knL:.9,thR:.3,knR:.3,lean:.16,shR:[-.35,0,-.15],elR:-1.0,tip:1.0};
const _fgv=new THREE.Vector3(),_fgm=new THREE.Matrix4();
function foeGuardStance(rig,dt){const e=rig.e,B=rig.B,G=FOE_GUARD;if(!e)return;const sp=e._gs;
  const on=!!sp&&!e.dead&&!rig.limp&&!(e.telegraphT>0)&&!(e._wind>0)&&e._lunge==null&&Math.hypot(e.x-sp.x,e.z-sp.z)<G.near&&rig.v<G.slow*(rig.root.scale.x||1);
  const k0=rig._gdK||0;rig._gdK=k0+((on?1:0)-k0)*(1-Math.exp(-dt/G.tau));if(!on&&rig._gdK<.004)rig._gdK=0;const k=rig._gdK;if(k<=0)return;
  const top=rig.root.parent||rig.root,ank=()=>{top.updateMatrixWorld(true);_fgm.copy(rig.root.matrixWorld).invert();return Math.min(B.anL.getWorldPosition(_fgv).applyMatrix4(_fgm).y,B.anR.getWorldPosition(_fgv).applyMatrix4(_fgm).y);};
  const a0=ank(),X=(o,x)=>{o.rotation.x+=(x-o.rotation.x)*k;},Z=(o,z)=>{o.rotation.z+=(z-o.rotation.z)*k;};
  X(B.thL,G.thL);X(B.knL,G.knL);X(B.anL,-(G.thL+G.knL));X(B.thR,G.thR);X(B.knR,G.knR);X(B.anR,-(G.thR+G.knR));Z(B.thL,B.thL.rotation.z*(1-k));Z(B.thR,B.thR.rotation.z*(1-k));
  X(B.spine,G.lean);X(B.shR,G.shR[0]);Z(B.shR,G.shR[2]);X(B.elR,G.elR);X(B.wrR,0);
  B.hips.position.y+=a0-ank();
  B.gear.rotation.x=-(B.hips.rotation.x+B.spine.rotation.x+B.shR.rotation.x+B.elR.rotation.x+B.wrR.rotation.x)+G.tip*k;B.gear.rotation.z=-(B.hips.rotation.z+B.spine.rotation.z+B.shR.rotation.z+B.elR.rotation.z+B.wrR.rotation.z);}
/* S3121 — a foe's sword carried lowered at rest. The driver's wrist keeps whatever the fist holds plumb (pwApply), so a camp's Bandit or
   its Captain, asleep among the tents, stood with the blade straight up beside the head, its tip 0.6 m over the crown: the pose S2366 took
   from the townsfolk (SWORD_REST in people.js). Until the foe wakes (e.alert), the gear bone is tipped `tip` rad forward off plumb, the
   blade run forward and down from the fist at the thigh; it comes up to plumb in `tau` as the foe wakes, before any blow, tell or guard
   (each of which is set only on a woken foe), or as it dies or cowers. A mace, an axe, a spear or a staff is carried upright as before. A look only */
const FOE_SWORD_REST={tip:2.05,tau:.25};
function foeSwordRest(rig,dt){const e=rig.e,R=FOE_SWORD_REST;
  const on=!e.alert&&!e.dead&&!rig.limp&&!rig.sleep&&!e._cower&&!(e.telegraphT>0); /* a cowering survivor keeps PW_COWER's own tip */
  const k0=rig._srK==null?(on?1:0):rig._srK;rig._srK=k0+((on?1:0)-k0)*(1-Math.exp(-Math.max(0,dt||0)/R.tau));
  if(rig._srK>.999)rig._srK=1;else if(rig._srK<.002)rig._srK=0;if(rig._srK>0)rig.B.gear.rotation.x+=R.tip*rig._srK;}
// Session 2866 — a lair master's poses for the phase machine and the charge (S2865, S2864; the systems builder's asks: "the rear has no pose
// of its own", "no charging pose"). Through those the dungeon's tick returns before attackPose, so it stood in its idle with only the glow.
// The rear (1.2 s, e._rearUntil on the play clock): it rises, the chest thrown up and back, the head up, both arms raised out wide with the
// fists by the head (not over it: a master stands 14 cm under its cavern's roof), to 0.8 of the rear; then it brings both fists down to the
// floor in front of it in the last 0.2 s, bent at the hips and knees, as the 4 m ring strikes. Standing open (1.5 s, e._openUntil): winded,
// bent over its knees, the head hung, the trunk heaving; up again through the last third. The charge's tell (0.9 s, "lowers its head"): the
// left foot forward and both knees bent, the trunk down, the head lowered and the arms drawn back; the run (0.6 s): its run (tickPeople now
// lets a charging foe go to 20 m/s) leaned in head-down with the arms back. The hips are let down by what the bent legs lift, read from the
// driver's ankles as the guard's. Each pose is read from the clock (a dropped frame lands in the same place); in and out by τ 0.08 s. A look
// only: the times and the blows are the rules' (74-strikes.js). The kit's body over the driver (a Frost Troll's) copies it.
const BOSS_POSE={tau:.08,rise:.35,top:.8,
  raise:{spine:[-.28,0,0],neck:[-.25,0,0],head:[-.2,0,0],shL:[-.15,0,1.55],shR:[-.15,0,-1.55],elL:[0,0,1.35],elR:[0,0,-1.35],thL:[0,0,.1],thR:[0,0,-.1]},
  spread:{spine:[-.2,0,0],neck:[-.3,0,0],head:[-.12,0,0],shL:[-.15,-.5,1.45],shR:[-.15,.5,-1.45],elL:[0,0,.4],elR:[0,0,-.4],thL:[0,0,.1],thR:[0,0,-.1]},
  over:{spine:[-.12,0,0],neck:[-.1,0,0],head:[-.15,0,0],shL:[-.1,0,2.5],shR:[-.1,0,-2.5],elL:[0,0,.2],elR:[0,0,-.2],thL:[0,0,.1],thR:[0,0,-.1]},lifts:[1,.8,.6,.4,.2,0],fist:.12,
  slam:{spine:[1.0,0,0],neck:[-.5,0,0],head:[-.15,0,0],shL:[-.35,0,.2],shR:[-.35,0,-.2],elL:[-.05,0,0],elR:[-.05,0,0],thL:[-.75,0,.14],knL:[1.15,0,0],thR:[-.75,0,-.14],knR:[1.15,0,0]},
  open:{spine:[.6,0,0],neck:[.05,0,0],head:[.25,0,0],shL:[-.45,0,.2],shR:[-.45,0,-.2],elL:[-.35,0,0],elR:[-.35,0,0],thL:[-.4,0,.1],knL:[.7,0,0],thR:[-.4,0,-.1],knR:[.7,0,0]},
  tell:{spine:[.55,0,0],neck:[-.2,0,0],head:[.25,0,0],shL:[.5,0,.3],shR:[.5,0,-.3],elL:[-.6,0,0],elR:[-.6,0,0],thL:[-.65,0,.06],knL:[.95,0,0],thR:[.3,0,-.06],knR:[.45,0,0]},
  run:{spine:.45,neck:-.15,head:.25,sh:[.35,0,.25],el:-.6},breath:.07};
const _bpv=new THREE.Vector3(),_bpm=new THREE.Matrix4(),_bpS=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
function bossPoseWhat(e){if(!e||e.dead||typeof playClockS==='undefined')return null;const P=BOSS_POSE,now=playClockS;
  if(e._rearUntil>now&&typeof BOSS_PHASES!=='undefined'){const k=1-(e._rearUntil-now)/BOSS_PHASES.rear;return k<P.top?{m:'raise',k:_bpS(k/P.rise)}:{m:'slam',k:_bpS((k-P.top)/(1-P.top))};}
  if(e._openUntil>now&&typeof BOSS_PHASES!=='undefined'){const j=1-(e._openUntil-now)/BOSS_PHASES.open;return {m:'open',k:_bpS(j/.2),j,up:_bpS((j-.67)/.33)};}
  if(e._charge&&typeof CHARGE!=='undefined'){const el=now-e._charge.t0;return el<CHARGE.tell?{m:'tell',k:_bpS(el/.3)}:{m:'run',k:1};}
  return null;}
function foeBossPose(rig,dt){const e=rig.e,B=rig.B,P=BOSS_POSE;if(!e)return;const W=rig.limp||rig.sleep?null:bossPoseWhat(e);
  const k0=rig._bpK||0;rig._bpK=k0+((W?1:0)-k0)*(1-Math.exp(-dt/P.tau));if(!W&&rig._bpK<.004){rig._bpK=0;rig._bpW=null;return;}
  if(W)rig._bpW=W;const w=rig._bpW;if(!w)return;const K=rig._bpK;
  const top=rig.root.parent||rig.root,ank=()=>{top.updateMatrixWorld(true);_bpm.copy(rig.root.matrixWorld).invert();return Math.min(B.anL.getWorldPosition(_bpv).applyMatrix4(_bpm).y,B.anR.getWorldPosition(_bpv).applyMatrix4(_bpm).y);};
  const a0=ank(),to=(j,r,f)=>{const o=B[j].rotation;o.x+=(r[0]-o.x)*f;o.y+=(r[1]-o.y)*f;o.z+=(r[2]-o.z)*f;};
  const pose=(T,f)=>{for(const j in T)to(j,T[j],f);for(const s of ['L','R']){if(T['th'+s]||T['kn'+s]){const th=B['th'+s].rotation.x,kn=B['kn'+s].rotation.x;B['an'+s].rotation.x+=(-(th+kn)-B['an'+s].rotation.x)*f;}}};
  const R=w.m==='raise'||w.m==='slam'?bossRaiseFor(rig):null;
  if(w.m==='raise')pose(R,K*w.k);
  else if(w.m==='slam'){pose(R,K);pose(P.slam,K*w.k);}
  else if(w.m==='open'){const f=K*(1-w.up);pose(P.slam,f);pose(P.open,f*w.k);B.spine.rotation.x+=P.breath*Math.sin(playClockS*Math.PI*2*1.1)*K*(1-w.up);}
  else if(w.m==='tell')pose(P.tell,K*w.k);
  else if(w.m==='run'){const R=P.run;B.spine.rotation.x+=R.spine*K;B.neck.rotation.x+=R.neck*K;B.head.rotation.x+=R.head*K;
    to('shL',[R.sh[0],0,R.sh[2]],K*.8);to('shR',[R.sh[0],0,-R.sh[2]],K*.8);B.elL.rotation.x+=(R.el-B.elL.rotation.x)*K*.8;B.elR.rotation.x+=(R.el-B.elR.rotation.x)*K*.8;}
  if(w.m!=='run'&&w.m!=='raise')B.hips.position.y+=a0-ank();
  B.gear.rotation.x=-(B.hips.rotation.x+B.spine.rotation.x+B.shR.rotation.x+B.elR.rotation.x+B.wrR.rotation.x);B.gear.rotation.z=-(B.hips.rotation.z+B.spine.rotation.z+B.shR.rotation.z+B.elR.rotation.z+B.wrR.rotation.z);
  if(!rig.weapon)return;foeUnderRoof(rig);
  /* S2898 — the weapon's turn built in the foe's own frame (the summed angles above hold only while the arm stays near the body's plane: with the
     arms out wide in the rear they pitched it about the wrong axis), pitched by the pose and kept off the roof on its own side, eased in by K */
  let th=bossHeldPitch(rig,w);const need=foeRoofNeed(rig);if(Math.abs(th)<need)th=th<0?-need:need;
  top.updateMatrixWorld(true);const G=B.gear,qa=_bhQ3.copy(G.quaternion);G.parent.getWorldQuaternion(_bhQ4).invert().multiply(rig.root.getWorldQuaternion(_bhQ2));
  const turn=t=>{G.quaternion.copy(qa).slerp(_bhQ.copy(_bhQ4).multiply(_bhQ2.setFromAxisAngle(_bhX,t)),K);G.updateMatrixWorld(true);};turn(th);
  /* the roof by the weapon's own corners: tipped back or across, its head's thickness stands higher than its reach alone (the Ogre's club by
     0.4 m in the rear), so it is tipped further, on its own side, until it clears */
  const Bx=rig._wBox;
  if(Bx&&activeZoneId==='dungeon'&&typeof D_CEIL!=='undefined'){const f=D_CEIL[e.floor||1],roof=(e.baseY||0)+(f?f(e.x/DCELL,e.z/DCELL):FLOOR_HEIGHT)-.18,W=rig.weapon,hi=()=>{let y=-1e9;for(let k=0;k<8;k++)y=Math.max(y,_fur.v.set(k&1?Bx.max.x:Bx.min.x,k&2?Bx.max.y:Bx.min.y,k&4?Bx.max.z:Bx.min.z).applyMatrix4(W.matrixWorld).y);return y;};
    for(let i=0;i<16&&hi()>roof&&Math.abs(th)<Math.PI*.95;i++){th+=th<0?-.06:.06;turn(th);}}}
/* S2905 — the rear seen from in front (the critic, 1 Dec: "the rear raises the fists only to the cheeks, so from in front the rear and the
   idle differ by less than a hand"). S2866 kept every master's fists by its head for the roof, but only the Ogre stands near it: the Hag's
   and the Wight's builder heads are 1.2 and 1 m under a 3.6 m cavern's. So the rear now throws both arms up over the head in a V (BOSS_POSE.over)
   as far as the master's own room allows: the lift (1 = the V, 0 = S2866's fists by the head) is fitted once a rear, as it starts, by trying
   each of BOSS_POSE.lifts on the driver and reading where the hands would stand, on the builder's longer arms where it shows (its shoulder
   and arm length, last frame's), a fist's height over the wrist, against the roof 0.14 m under the ceiling at its spot (fitted again if the builder's body comes or goes mid-rear). Outside a dungeon
   (or with no roof) the lift is 1. A look only; 0 bones, 0 triangles.
   S2911 — the low end is BOSS_POSE.spread, not S2866's raise. The Ogre (whose builder body stands near the roof) took lift 0, and S2866's fists
   by the head put its hands 0.46 m behind it and its club out of sight, so from in front its rear still read close to its idle. The spread
   throws the arms out wide and a little forward (the hands ahead of the shoulders, at the head's height), and the fit then lifts it toward
   the V as far as the roof allows (the Ogre 0.2 in a 3.6 m cavern). Where the V fits (lift 1) nothing changes. */
const _brA=new THREE.Vector3(),_brB=new THREE.Vector3(),_brC=new THREE.Vector3();
function bossRaiseFor(rig){const e=rig.e,P=BOSS_POSE;const key=e._rearUntil+(rig.hb&&rig.hb.map?'b':'d');if(rig._brKey===key&&rig._brPose)return rig._brPose;
  const mix=L=>{const o={};for(const j in P.spread)o[j]=P.spread[j].map((v,i)=>v+((P.over[j]||P.spread[j])[i]-v)*L);return o;};
  let lift=1;const B=rig.B;
  if(activeZoneId==='dungeon'&&typeof D_CEIL!=='undefined'&&e){const f=D_CEIL[e.floor||1],base=e.baseY||0,roof=base+(f?f(e.x/DCELL,e.z/DCELL):FLOOR_HEIGHT)-.14;
    const top=rig.root.parent||rig.root,J=Object.keys(P.spread),keep=J.map(j=>B[j].rotation.clone()),wy=b=>b.getWorldPosition(_brA).y;
    top.updateMatrixWorld(true);const s=rig.root.getWorldScale(_brC).y||1,len=(a,b,c)=>a.getWorldPosition(_brA).distanceTo(b.getWorldPosition(_brB))+b.getWorldPosition(_brA).distanceTo(c.getWorldPosition(_brB));
    const hm=rig.hb&&rig.hb.map?Object.fromEntries(rig.hb.map):null,sh0=[wy(B.shL),wy(B.shR)];
    const k=['L','R'].map(x=>hm&&hm['sh'+x]?len(hm['sh'+x],hm['el'+x],hm['wr'+x])/Math.max(.01,len(B['sh'+x],B['el'+x],B['wr'+x])):1);
    const hs=['L','R'].map((x,i)=>hm&&hm['sh'+x]?wy(hm['sh'+x]):sh0[i]);
    lift=0;for(const L of P.lifts){const T=mix(L);for(const j of J)B[j].rotation.set(T[j][0],T[j][1],T[j][2]);top.updateMatrixWorld(true);
      const hi=Math.max(...['L','R'].map((x,i)=>{const sy=wy(B['sh'+x]);return hs[i]+(sy-sh0[i])+(wy(B['wr'+x])-sy)*k[i];}))+P.fist*s;
      if(hi<=roof){lift=L;break;}}
    J.forEach((j,i)=>B[j].rotation.copy(keep[i]));top.updateMatrixWorld(true);}
  rig._brKey=key;rig._brLift=lift;rig._brPose=mix(lift);return rig._brPose;}
const _bhQ=new THREE.Quaternion(),_bhQ2=new THREE.Quaternion(),_bhQ3=new THREE.Quaternion(),_bhQ4=new THREE.Quaternion(),_bhX=new THREE.Vector3(1,0,0);
/* S2898 — what a master holds follows its blow (backlog I, split from s2204 in S2893; S2866's note: the Ogre's club stood upright in its fist
   through the rear and the slam). The gear bone is pitched off upright (forward +, in the foe's own frame): cocked back over the shoulder as it
   rears (BOSS_HELD.back), swung over and down with the fists in the slam, late, so the fists are down before the head passes the roof, to lie
   along the floor in front, its head on the floor (read from the fist's height and the weapon's reach, last frame's); left lying there while
   it stands winded and lifted as it straightens; trailed behind for the charge (BOSS_HELD.trail). The roof's rule still holds (foeUnderRoof,
   on the pitch's own side). A look only; 0 bones, 0 triangles. */
const BOSS_HELD={back:-.9,trail:-1.3,floor:.08};
function bossHeldPitch(rig,w){const P=BOSS_HELD,down=()=>{const L=rig._wReach||0,e=rig.e,h=rig.B.gear.matrixWorld.elements[13]-((e&&e.baseY)||0)-P.floor;
    return L>.05?Math.PI/2+Math.asin(Math.min(1,Math.max(0,h/L))):Math.PI/2;};
  if(w.m==='raise')return P.back*w.k;
  if(w.m==='slam'){const s=_bpS((w.k-.25)/.6);return P.back+(down()-P.back)*s;} /* late (the fists are coming down first), and down before the blow lands */
  if(w.m==='open')return down()*(1-w.up);
  if(w.m==='tell')return P.trail*w.k;
  if(w.m==='run')return P.trail;return 0;}
// S1464 — a spearman's blow is a thrust (Michael's A on #755: 2.4 m in a 40° line), not the overhand swing every armed foe has
// (attackPose): through the tell the head comes down level at the foe's front and the arm draws back; on the blow the arm drives
// forward and comes back as the spear rises again. rig.thrust (0 to 1) is how level the spear lies: the hand holding it (the builder's
// grip, the kit's, or the driver's gear bone) is turned so the shaft points along the foe's facing, a little down, after the arm is posed
// (hbPose, hcPose), so the head stays on its line whatever the shoulder does; at 0, or fallen (limp), every hold is its own again
// Session 1898 (Michael's A on #1192, the deflect: "the foe's blade beaten aside and the foe rocked back and open, nothing held"): a foe
// you parried perfectly (74-strikes.js sets e._ripAt) has its weapon arm flung out wide and low, its off arm (the shield's) thrown open and
// its trunk rocked back, over the riposte's beat: in by .1 s, held to .45, back by .9, read on the clock (a dropped frame lands it in the
// same place). A person-bodied foe's driver is blended toward it after tickPeople has posed it, and the builder's or the kit's body copies
// it; any other foe (a wolf, a troll on its old rig, a slime) is rocked back whole about its feet. A look only: the stagger, the window
// and the riposte's damage are the rules', untouched. The foe's right is its -x, so its right arm goes out on -z and its left on +z
// Session 1928 (the critic, 6 Nov: "reads as a shrug", the two arms out level and mirrored, close to a T-pose at 4 m): the
// two sides are no longer alike. The weapon arm is flung further out and back (.7, -1.15) with the wrist broken back; the shield arm drops
// low and bent across the hip (.35, .22; the elbow -.7), so the foe is beaten, not standing open; and the trunk is turned away from the
// blade (spine y -.35, the neck and head a little after it), the weapon's shoulder carried back with the blow
const FOE_DEFLECT={rise:.1,hold:.45,out:.9,lean:.16,j:{shR:[.7,0,-1.15],elR:[-.2,0,0],wrR:[.5,0,0],shL:[.35,0,.22],elL:[-.7,0,0],spine:[-.3,-.35,0],neck:[.12,.15,0],head:[.08,.1,0]}};
function foeDeflectK(e){if(!e||typeof e._ripAt!=='number'||e.dead)return 0;const D=FOE_DEFLECT,t=performance.now()/1000-e._ripAt;if(t<0||t>=D.out)return 0;
  const u=t<D.rise?t/D.rise:t<D.hold?1:1-(t-D.hold)/(D.out-D.hold);return u*u*(3-2*u);}
function foeDeflect(e){const k=foeDeflectK(e);if(!k)return 0;const P=e.limbs&&e.limbs.person,B=P&&P.B;
  if(B&&B.shR){for(const [j,v] of Object.entries(FOE_DEFLECT.j)){const b=B[j];if(!b)continue;b.rotation.x+=(v[0]-b.rotation.x)*k;b.rotation.y+=(v[1]-b.rotation.y)*k;b.rotation.z+=(v[2]-b.rotation.z)*k;}
    if(B.gear&&P.g&&P.g.gear==='spear')B.gear.rotation.x*=1-k; /* the spear's aim (foeThrust) let go: it goes out with the arm */
    if(P.hb)hbRepose(P);else if(P.hc)hcRepose(P);}
  else if(e.mesh)e.mesh.rotateX(-FOE_DEFLECT.lean*k);
  return k;}
const FOE_THRUST={back:.6,fwd:-1.15,dip:-.08};
function foeThrust(rig,w,st){const T=FOE_THRUST,f=st>0?Math.sin((1-st)*Math.PI):0,lv=Math.max(w,st>0?Math.min(1,st*2):0),B=rig.B;
  rig.thrust=lv*lv*(3-2*lv);B.shR.rotation.x=T.back*(st>0?st*(1-f):w)+T.fwd*f;
  B.gear.rotation.x=-(B.hips.rotation.x+B.spine.rotation.x+B.shR.rotation.x+B.elR.rotation.x+B.wrR.rotation.x);if(rig.thrust>0)foeSpearAim(rig,B.gear,null);}
const _fsa={m:new THREE.Vector3(),a:new THREE.Vector3(),t:new THREE.Vector3(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),r:new THREE.Quaternion()};
// turn bone wb so the shaft (s's own +y, or wb's when s is null) points along the foe's facing, by rig.thrust
function foeSpearAim(rig,wb,s){const top=rig.root.parent,k=rig.thrust;if(!top||!wb||!wb.parent||!(k>0))return;const V=_fsa;
  wb.parent.updateWorldMatrix(true,false);wb.updateMatrixWorld(true);V.a.set(0,1,0).transformDirection((s||wb).matrixWorld);
  V.t.set(0,0,1).transformDirection(top.matrixWorld);V.t.y=FOE_THRUST.dip;V.t.normalize();
  // part-way, the shaft's pitch in the foe's own frame goes from its own to level over the top (the Skeleton's is sloped back and down
  // at rest, and one slerp from it across to the facing swung it out sideways or under), its sideways lean easing out with it
  if(k<1){top.getWorldQuaternion(V.q2);V.m.copy(V.a).applyQuaternion(V.q2.invert());let th=Math.atan2(V.m.y,V.m.z);if(th<-Math.PI/2)th+=2*Math.PI;
    const tt=Math.atan2(FOE_THRUST.dip,1),p=th+(tt-th)*k,x=V.m.x*(1-k),c=Math.sqrt(Math.max(0,1-x*x));
    V.t.set(x,Math.sin(p)*c,Math.cos(p)*c).applyQuaternion(V.q2.invert());}
  V.r.setFromUnitVectors(V.a,V.t);
  wb.getWorldQuaternion(V.q);wb.parent.getWorldQuaternion(V.q2);wb.quaternion.copy(V.q2.invert().multiply(V.r.multiply(V.q)));}
// the held spear of a builder's or a kit's body (by name, under the hand), found once
function foeSpearOf(rig,root,wb){if(rig._spearOf!==root){rig._spearOf=root;rig._spear=null;wb.traverse(o=>{if(!rig._spear&&o.name==='spear')rig._spear=o;});}return rig._spear;}
// S1415 — a blow's pose (attackPose, 42-zone-enemies.js) is set on the driver after tickPeople has copied it to the builder's body,
// so the body and what it holds showed no wind-up and no strike: copied again here, for a foe whose body is near enough to pose
function hbRepose(rig){if(rig&&rig.hb&&rig.hb.L<2&&!rig.hb.cold){hbPose(rig);if(rig.hb.held.length)hbHold(rig);}}
function hbGive(rig){const H=rig.hb;for(const h of H.held)if(h.o.parent===H.root){h.par.add(h.o);h.m0.decompose(h.o.position,h.o.quaternion,h.o.scale);}}
// S1434 — the arms under a cloak (Michael's #274: "as long as this doesn't have the arms phasing through the clothing"). The cloak is
// skinned whole to the pelvis (hbSkinLoose), built round the arms where they hang, and the driver's walk swung them 0.13 to 0.26 m out
// through it (a quarter of the hand and forearm points under it, on every cloaked walker in Dunmore). So the arms it covers are held
// to the hips as the gait comes in, HB_CLOAK_HOLD of the swing taken off: both under a full cloak or a shoulder cape, the left alone
// under one thrown back off the right shoulder (a spear, a crossbow, a staff, a basket). A blow, a ragdoll and a sleeper are left alone
// (S1435: your own body's arms are held side by side, each by rig.tpHold.L/.R, which tpPose sets while that arm is on the gait's swing)
const HB_CLOAK_HOLD=1;
/* S2053 — and a walking staff's arm too (the Marsh Hag's right). The long cloak is thrown back off that shoulder (people.js: it starts just
   forward of the right side), so the arm was left free, and the gait swung the robe's sleeve back under the cloak's start edge, 90 to 120
   degrees round from the front (a 160-tick run at 1.3 m/s: 308 and 263 points out, 4.7 cm; at a walk 337 and 287, 5.5 cm). A staff is
   planted, not swung: under a long cloak with no cape, the staff's arm is held to the hips as the other is, HB_CLOAK_STAFF.k of the swing
   taken off (1: at a run 15 and 26 points out, at most 1.4 cm; .5 left 131 and 121 at 3 cm). A spear, a crossbow, a basket or a lantern
   keeps its arm free */
const HB_CLOAK_STAFF={k:1};
/* S2381 — a sword carried lowered at rest (S2366's SWORD_REST) and the walk. The driver swings the right arm 0.32 rad either way, and the
   blade, 0.8 to 0.9 m beyond the fist, turned that into an arc: a walking Guildmaster's tip went from 0.39 m to 1.32 m off the ground and
   back each stride, brandished at the hip. So the sword's arm is held to the hips as a cloak's is, HB_SWORD_HOLD.k of the swing taken off,
   when no cloak holds it already; a blow (hbHoldF) and standing still are left alone */
/* S2382 — a correction: S2381's 1.3 m/s is past these bodies' run (PW.RUN.on, 1.21 m/s at their scale of 1.25), so its numbers are the run's.
   At the townsfolk's walk (npcStep, 0.7; a guard 0.95) the unheld blade rose to 1.15 m, held 0.82; under a cape the tip walks 0.35-0.40 m
   off the ground (0.19 at the run, where the hips drop) */
const HB_SWORD_HOLD={k:.75};
function hbSwordArm(S,D,map,P){if(!P||!P.sword||!D||D.spear||D.staff||D.hammer||D.crossbow&&!D.chair)return S;
  const i=map.map(([j],k)=>/^(sh|el|wr)R$/.test(j)?k:-1).filter(k=>k>=0),free=i.filter(k=>!S||!S.has(k));if(!free.length)return S;
  const T=S||new Set();T.sword=new Set(free);free.forEach(k=>T.add(k));return T;}
/* S2014 — the twist left out under a long cloak (Pádraig of Dunmore's left fingertips, out through the front edge by 5 to 11 mm in 13 of 20
   start phases of f4people's walk, at gait phase .61 to .63: the suite's red one run in two). The held arms took the hips' whole turn, so the
   pelvis' yaw swung the forward-hanging hands 5 cm in toward the middle, under the cloak's front edge, which falls back as that knee trails.
   A townsperson's arms under a long cloak (rig.hb.tw) now take the hips' tilt and none of their twist about the vertical; a cape (it hangs
   from the shoulders: its arms came out by 3.6 mm without the twist), a foe and your own body keep all of it */
/* S2042 — and a foe in a long cloak (the Cultist, the Rogue Mage, the Marsh Hag): its held arms too take none of the twist while it walks
   (a swing, a wind-up or a lunge lets the arm go, hbHoldF). Arm points out of the cloak over a 160-tick walk: Cultist 1,720 → 1,086, the
   hag 1,642 → 1,269; what is left is the hag's robe sleeve at the front edge as she leans into the walk (6.6 cm) */
const HB_CLOAK_TWIST=0;
/* S2045 — and the spine's lean taken into the pelvis under a long cloak. The cloak rides the pelvis (hbSkinLoose), and the arms it covers are
   held to the hips' frame, but they hang from the shoulders, which the spine's forward lean carried out over the cloak's front: at a run
   (pwRun's spine .2 rad) a long-cloaked foe's forearms and the robe's sleeves came through the front edges (a 160-tick run at 1.3 m/s:
   the Cultist 1,815 points out, the Marsh Hag 945, at most 7 cm). Now that lean is set on the pelvis and taken off the spine and both
   thighs, so the chest and the legs keep their angles in the world and the cloak leans with the chest. The townsfolk's long cloaks
   too; a cape (from the shoulders) and your own body (tpPose) keep the driver's pose. HB_CLOAK_LEAN.k is the share moved */
const HB_CLOAK_LEAN={k:1},_hbLX=new THREE.Vector3(1,0,0),_hbLq=new THREE.Quaternion();
function hbCloakLean(rig){const B=rig.B,d=HB_CLOAK_LEAN.k*B.spine.rotation.x;if(Math.abs(d)<1e-4||!B.thL||!B.thR)return;
  B.hips.quaternion.multiply(_hbLq.setFromAxisAngle(_hbLX,d));_hbLq.setFromAxisAngle(_hbLX,-d);
  B.spine.quaternion.premultiply(_hbLq);B.thL.quaternion.premultiply(_hbLq);B.thR.quaternion.premultiply(_hbLq);}
function hbCloakArms(D,map){if(!D||!D.cloak||D.cloakBack&&!D.cape&&!D.burnous)return null; /* S2724 — a long cloak worn back leaves both arms free (#2082 C) */
  const thrown=!!(D.spear||D.crossbow||D.staff||D.basket||D.lantern)&&(!D.cape||!!D.staff&&!D.spear&&!D.crossbow),sides=thrown?/L$/:/[LR]$/; /* S1798: a cape over a staff opens on the staff's side, as people.js's buildCloak */
  const low=thrown&&!!D.staff&&!D.spear&&!D.crossbow&&!D.basket&&!D.lantern&&!D.cape,i=map.map(([j],k)=>/^(sh|el|wr)[LR]$/.test(j)&&(sides.test(j)||low)?k:-1).filter(k=>k>=0);
  if(!i.length)return null;const S=new Set(i);if(low)S.staff=new Set(i.filter(k=>/R$/.test(map[k][0])));return S;}
function hbHoldF(rig){const H=rig.hb,w=rig.w;if(!H.hold||!w||rig.limp||rig.sleep)return 0;if(rig.tpHold)return HB_CLOAK_HOLD;const e=rig.e;
  if(e&&((e._wind||0)>0||(e._lunge!=null&&e._lunge>0)||(e.atkAnim||0)>0))return 0;return HB_CLOAK_HOLD*Math.min(1,(w.walk||0)+(w.run||0));}
function hbPose(rig){const H=rig.hb,B=rig.B,map=H.map,grip=H.grip&&rig.holds&&!rig.limp&&!rig.sleep?H.grip:null,hf=hbHoldF(rig),hw=grip&&rig.hbG&&hoeCarries(rig.hbG.dress)?hoeW(rig.w):0;
  if(hf>0){hbRel(B[map[0][0]],rig.root,_hbqH);if(H.tw<1){_hbqA.set(0,_hbqH.y,0,_hbqH.w).normalize();_hbq3.copy(_hbqA).invert();_hbqH.multiply(_hbq3);_hbq3.identity().slerp(_hbqA,H.tw);_hbqH.multiply(_hbq3);}_hbqH.multiply(H.s0[0]);}
  for(let i=0;i<map.length;i++){const [j,b]=map[i];
    const gq=grip&&(i===grip[0].i||grip[1]&&i===grip[1].i)?(grip[0].i===i?grip[0].q:grip[1].q):null;
    if(gq&&!(hw>0&&j==='elR')){b.quaternion.copy(gq);continue;} /* S2529 — the hoe's carry bends the elbow as the driver does */
    hbRel(B[j],rig.root,_hbq).multiply(H.s0[i]);if(hf>0&&H.hold.has(i)){const k=rig.tpHold?hf*(rig.tpHold[j.slice(-1)]||0):H.hold.staff&&H.hold.staff.has(i)?hf*HB_CLOAK_STAFF.k:H.hold.sword&&H.hold.sword.has(i)?hf*HB_SWORD_HOLD.k:hf;if(k>0)_hbq.copy(_hbqA.copy(_hbq).slerp(_hbqH,k));}_hbq.multiply(H.t0[i]);
    if(b.parent&&b.parent!==H.P.root){hbRel(b.parent,H.root,_hbq2).invert();b.quaternion.copy(_hbq2.multiply(_hbq));}else b.quaternion.copy(_hbq);if(gq)b.quaternion.copy(_hbq2.copy(gq).slerp(b.quaternion,hw));}
  const hp=B.hips.position,rb=map[0][1];_hbv.set(hp.x,hp.y-PW.HIPS,hp.z).applyMatrix3(H.A);_hbv.y*=H.kh;rb.position.copy(H.pos0).add(_hbv.applyMatrix3(H.Bi));
  if(grip&&rig.thrust>0){const wb=(map.find(m=>m[0]==='wrR')||[])[1],sp=wb&&foeSpearOf(rig,H.root,wb);if(sp)foeSpearAim(rig,wb,sp);}
  if(grip&&!rig.foe)hbStaffWalk(rig);if(H.P.hem&&H.L<2)hbHem(rig);}
// S1977 — the staff planted (L1; pwStaffWalk swings it near): while the left foot is down the staff's foot stays on the ground where it
// went down, and through the left foot's swing it is carried on to the next, lifted HB_STAFF.LIFT at the middle, by bending the right
// elbow and turning the upper arm toward it. Its weight is the walk's, so standing, running
// or a blow the arm is the pose's. Only the builder's own staff, on townsfolk; the far driver keeps pwStaffWalk's swing. The elbow does
// most of it: the arm hangs nearly straight down the staff (164° at the elbow), and as the body passes over the foot the shoulder comes
// 7 cm nearer it, which takes up to 0.67 rad more bend (HB_STAFF.BEND)
const HB_STAFF={LIFT:.05,TURN:1,BEND:1},_hbsT=new THREE.Vector3(),_hbsA=new THREE.Vector3(),_hbsB=new THREE.Vector3(),_hbsP=new THREE.Vector3(),_hbsQ=new THREE.Quaternion(),_hbsR=new THREE.Quaternion();
function hbStaffWalk(rig){const H=rig.hb,w=rig.w;
  if(H.staffW===undefined){let st=null;H.root.traverse(o=>{if(o.name==='staff')st=o;});const ua=(H.map.find(m=>m[0]==='shR')||[])[1],la=(H.map.find(m=>m[0]==='elR')||[])[1];
    H.staffW=st&&ua&&la?{st,ua,la,P:null,from:null,on:false}:null;}
  const S=H.staffW;if(!S||!w)return;if(rig.hbG&&hoeCarries(rig.hbG.dress)){hbHoeCarry(rig,S);return;}
  const k=Math.max(0,Math.min(1,(w.walk||0)-(w.run||0)-(w.wave||0)));if(k<.02||rig.thrust>0){S.P=null;S.on=false;return;}
  H.root.updateMatrixWorld(true);S.st.getWorldPosition(_hbsT);
  const open=activeZoneId==='world'&&!hbIndoors()&&typeof worldH==='function',gy=(x,z)=>{rig.root.getWorldPosition(_hbsP);return open?_hbsP.y+worldH(x,z)-worldH(_hbsP.x,_hbsP.z):_hbsP.y;};
  const f=(rig.phase%1+1)%1,D=PW.DUTY,tg=_hbsB;
  if(f<D){if(!S.on||!S.P){S.P=new THREE.Vector3(_hbsT.x,gy(_hbsT.x,_hbsT.z),_hbsT.z);S.on=true;}tg.copy(S.P);}
  else{if(S.on){S.from=S.P;S.on=false;}const u=(f-D)/(1-D),e=u*u*(3-2*u);tg.set(_hbsT.x,gy(_hbsT.x,_hbsT.z)+HB_STAFF.LIFT*Math.sin(Math.PI*u),_hbsT.z);if(S.from)tg.lerp(S.from,1-e);}
  tg.lerp(_hbsT,1-k);
  // the elbow first, bent in the plane of the arm and the staff until the shoulder reaches the staff's foot as far as the target is;
  // then the upper arm turned to aim it there
  S.ua.getWorldPosition(_hbsP);S.la.getWorldPosition(_hbsA);const a=_hbsA.distanceTo(_hbsP),b=_hbsA.distanceTo(_hbsT),es=_hbsP.clone().sub(_hbsA),et=_hbsT.clone().sub(_hbsA);
  const c=Math.max(Math.abs(a-b)+1e-3,Math.min(a+b-1e-3,tg.distanceTo(_hbsP))),g0=es.angleTo(et),g1=Math.acos(pwClamp((a*a+b*b-c*c)/(2*a*b))),n=es.clone().cross(et);
  if(n.lengthSq()>1e-10)hbStaffTurn(S.la,_hbsQ.setFromAxisAngle(n.normalize(),Math.max(-HB_STAFF.BEND,Math.min(HB_STAFF.BEND,g1-g0))));
  S.st.getWorldPosition(_hbsT);_hbsA.subVectors(_hbsT,_hbsP);const t2=tg.clone().sub(_hbsP);
  if(_hbsA.lengthSq()>1e-8&&t2.lengthSq()>1e-8){_hbsQ.setFromUnitVectors(_hbsA.normalize(),t2.normalize());const ang=2*Math.acos(Math.min(1,Math.abs(_hbsQ.w)));
    if(ang>HB_STAFF.TURN)_hbsQ.slerp(_hbsR.identity(),1-HB_STAFF.TURN/ang).normalize();hbStaffTurn(S.ua,_hbsQ);}}
// S2529 — the hoe on the shoulder (pwHoeCarry). O (the builder's staff group, or the driver's gear bone) is turned about the grip, the point
// of the haft in the fist, from where the hold leaves it to where the haft runs from the grip over the shoulder (HOE.UP over the shoulder
// joint, HOE.IN toward the neck) with the blade's face turned down, by the walk's weight (the walk and the run, not a wave). Its rest
// (position, turn) is kept and put back first each frame, so nothing builds up. A = the haft's way to the blade in O's frame, F the blade's
// face across it, G the grip
const _hoeA=new THREE.Vector3(),_hoeB=new THREE.Vector3(),_hoeC=new THREE.Vector3(),_hoeD=new THREE.Vector3(),_hoeM=new THREE.Matrix4(),_hoeN=new THREE.Matrix4(),_hoeQ=new THREE.Quaternion(),_hoeR=new THREE.Quaternion(),_hoeP=new THREE.Quaternion();
function hoeAim(rig,O,C,sh,k){if(!C.q0){C.q0=O.quaternion.clone();C.p0=O.position.clone();}O.quaternion.copy(C.q0);O.position.copy(C.p0);
  if(k<.002){O.updateMatrixWorld(true);return 0;}O.updateMatrixWorld(true);
  const Gw=_hoeA.copy(C.G).applyMatrix4(O.matrixWorld);O.getWorldQuaternion(_hoeQ);
  rig.root.getWorldQuaternion(_hoeR);const fwd=_hoeB.set(0,0,1).applyQuaternion(_hoeR);fwd.y=0;fwd.normalize();
  sh.getWorldPosition(_hoeC);const side=_hoeD.set(0,1,0).cross(fwd);const inw=Math.sign(side.dot(_hoeC)-side.dot(rig.root.getWorldPosition(new THREE.Vector3())))||1;
  _hoeC.y+=PW.HOE.UP;_hoeC.addScaledVector(side,-inw*PW.HOE.IN).addScaledVector(fwd,-PW.HOE.BACK);
  const d=_hoeC.sub(Gw).normalize(),ft=new THREE.Vector3(0,-1,0).addScaledVector(d,d.y).normalize();
  const aw=C.A.clone().applyQuaternion(_hoeQ),fw=C.F.clone().applyQuaternion(_hoeQ);
  _hoeM.makeBasis(d,ft,_hoeB.copy(d).cross(ft));_hoeN.makeBasis(aw,fw,aw.clone().cross(fw)).transpose();_hoeM.multiply(_hoeN);
  _hoeP.setFromRotationMatrix(_hoeM).multiply(_hoeQ);_hoeP.copy(_hoeQ.clone().slerp(_hoeP,k));
  O.parent.getWorldQuaternion(_hoeR);O.quaternion.copy(_hoeR.invert().multiply(_hoeP));
  const s=O.scale,g0=C.G.clone().multiply(s).applyQuaternion(C.q0),g1=C.G.clone().multiply(s).applyQuaternion(O.quaternion);O.position.copy(C.p0).add(g0).sub(g1);
  if(C.slide)O.position.add(C.A.clone().multiply(s).applyQuaternion(O.quaternion).multiplyScalar(C.slide*k)); /* the fist slid down the haft toward its foot */
  O.updateMatrixWorld(true);return d.angleTo(_hoeB.set(0,1,0));}
function hoeW(w){return w?Math.max(0,Math.min(1,(w.walk||0)+(w.run||0)-(w.wave||0))):0;}
function hbHoeCarry(rig,S){const H=rig.hb,st=S.st;
  if(!S.hoe){const ws={};st.traverse(o=>{if(o.isMesh&&!ws[o.name]){o.geometry.computeBoundingBox();ws[o.name]=o;}});
    const inv=new THREE.Matrix4().copy(st.matrixWorld).invert(),cen=n=>{const o=ws[n];if(!o)return null;const b=o.geometry.boundingBox.getCenter(new THREE.Vector3());return b.applyMatrix4(o.matrixWorld).applyMatrix4(inv);};
    const sock=cen('hoeSocket'),edge=cen('hoeEdge')||cen('hoeBlade');let top=null;st.traverse(o=>{if(o.isMesh&&o.name==='staffWood'){const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).applyMatrix4(inv);if(!top||c.distanceTo(sock)>top.distanceTo(sock))top=c;}});
    const wb=(H.map.find(m=>m[0]==='wrR')||[])[1];if(!sock||!edge||!top||!wb){S.hoe={none:true};return;}
    const A=sock.clone().sub(top).normalize(),hand=wb.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv),G=top.clone().addScaledVector(A,hand.clone().sub(top).dot(A));
    const F=edge.clone().sub(sock);F.addScaledVector(A,-F.dot(A)).normalize();S.hoe={A,F,G,sh:S.ua,slide:Math.max(0,G.distanceTo(top)-PW.HOE.FOOT)};}
  if(S.hoe.none)return;S.hoe.tilt=hoeAim(rig,st,S.hoe,S.hoe.sh,hoeW(rig.w));}
// the far level: the driver's own hoe (S2522's, blade down) on its gear bone, its grip at the bone, the haft along its -y to the blade
function pwHoeGear(rig){const B=rig.B;if(!B||!B.gear||!B.shR)return;if(!rig.hoeG)rig.hoeG={A:new THREE.Vector3(0,-1,0),F:new THREE.Vector3(0,0,1),G:new THREE.Vector3(0,0,0)};
  hoeAim(rig,B.gear,rig.hoeG,B.shR,hoeW(rig.w));}
// a bone turned by a rotation given in the world's frame, its children with it
function hbStaffTurn(b,q){b.parent.getWorldQuaternion(_hbsR);b.getWorldQuaternion(_hbq3);b.quaternion.copy(_hbsR.invert().multiply(q.multiply(_hbq3)));b.updateMatrixWorld(true);}
// Session 2092 (Michael's B on #1278, 8 Nov: "the weapon's edge carries it"): a foe on the builder's body no longer lights up whole in
// its tell's last 0.15 s (telegraphPulse's emissive on the driver, which hbGlow copied to the body). The body keeps its own colours and the
// pose carries the warning; the colour runs along what it holds, gold for a light blow and red for a heavy one, at the tell's height:
// a blade's two edges as thin bright strips from the guard to the point (a sword, a knife, a claymore; an axe's or a spear's head round
// its outline), a blunt head (a mace, a hammer, a club, a staff's top, a bow) in a skin of light a little larger than itself, and a
// glare of the same colour on the weapon's middle. An unarmed foe (a ghoul, the risen dead) carries the glare on its right hand.
// The prototype's point light is left out: a light added and taken away recompiles every lit material in sight, a stutter in every
// fight, and the glare reads without it. Built once per weapon at its first tell, from the kit's own geometry (buildWeapon: the grip
// at the origin, the blade up +y, its flat across x); the parry's gold and the hit's flash still light the body, as before
const HB_TELL={edge:{sword:1,cutlass:1,longsword:1,dagger:1,claymore:1},outline:{axe:1,hatchet:1,greataxe:1,spear:1},bins:24,glare:.5,shell:1.12};
let _hbTellTex=null;
function hbTellTex(){if(_hbTellTex)return _hbTellTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  _hbTellTex=new THREE.CanvasTexture(c);return _hbTellTex;}
// the weapon's triangles (in the group's own frame) of the meshes that are not light already, as [a,b,c] Vector3 triples, metal only if asked
function hbTellTris(w,metal){const T=[];for(const o of w.children){if(!o.isMesh||!o.geometry||o.userData.tell)continue;const mt=o.material;
    if(mt===WPN_MAT.glow||mt===WPN_MAT.halo||(metal&&mt!==WPN_MAT.metal&&!(mt&&mt.userData.fitMetal)))continue;const pa=o.geometry.attributes.position,ix=o.geometry.index;if(!pa)continue;o.updateMatrix();
    const n=ix?ix.count:pa.count,v=i=>new THREE.Vector3().fromBufferAttribute(pa,ix?ix.getX(i):i).applyMatrix4(o.matrix);for(let i=0;i+2<n;i+=3)T.push([v(i),v(i+1),v(i+2)]);}
  return T;}
// a blade's outline: the metal's x-extent in bins up its length, from the top down to the guard (a bin a half again wider than the
// widest above it, once a fifth of the length is past) or to the first bin with no metal (an axe's head ends at its haft)
function hbTellOutline(T,guard){let y0=1e9,y1=-1e9;for(const t of T)for(const p of t){y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}if(!(y1>y0))return null;
  const n=HB_TELL.bins,h=(y1-y0)/n,lo=new Array(n).fill(1e9),hi=new Array(n).fill(-1e9),zc=new Array(n).fill(0),zn=new Array(n).fill(0);
  for(const t of T)for(const p of t){const i=Math.min(n-1,Math.floor((p.y-y0)/h));if(p.x<lo[i])lo[i]=p.x;if(p.x>hi[i])hi[i]=p.x;zc[i]+=p.z;zn[i]++;}
  const R=[];let wMax=0;for(let i=n-1;i>=0;i--){if(!zn[i])break;const w=hi[i]-lo[i];if(guard&&R.length>n*.2&&w>wMax*1.5)break;wMax=Math.max(wMax,w);R.push({y:y0+(i+.5)*h,lo:lo[i],hi:hi[i],z:zc[i]/zn[i]});}
  if(R.length<3)return null;R.reverse();R[R.length-1].y=y1;R[0].y=Math.max(y0,R[0].y-h*.5);return R;}
// two strips, one along each side of the outline: the outer line a hair outside the metal, the inner .7 cm in toward the flat
function hbTellStrips(R,mat){const g=new THREE.Group();for(const s of [-1,1]){const P=[],I=[],n=R.length;
    for(const r of R){const x=s<0?r.lo:r.hi,half=Math.max(.002,(r.hi-r.lo)/2),inn=Math.min(.007,half*.6);P.push(x+s*.0008,r.y,r.z-.0012,x+s*.0008,r.y,r.z+.0012,x-s*inn,r.y,r.z);}
    for(let i=0;i<n-1;i++){const a=i*3;I.push(a,a+3,a+2,a+2,a+3,a+5,a+1,a+2,a+4,a+2,a+5,a+4,a,a+1,a+3,a+1,a+4,a+3);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setIndex(I);const e=new THREE.Mesh(geo,mat);e.userData.tell=1;e.castShadow=false;g.add(e);}
  return g;}
// the blunt head: the top two-fifths of the weapon (its metal, or all of it if no metal is there) drawn again, additive, a tenth larger
function hbTellShell(T,mat){let y0=1e9,y1=-1e9;for(const t of T)for(const p of t){y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}const cut=y1-(y1-y0)*.4,P=[],c=new THREE.Vector3();let nc=0;
  for(const t of T)if(t[0].y>=cut&&t[1].y>=cut&&t[2].y>=cut){for(const p of t){c.add(p);nc++;}}if(!nc)return null;c.multiplyScalar(1/nc);
  for(const t of T)if(t[0].y>=cut&&t[1].y>=cut&&t[2].y>=cut)for(const p of t){const q=p.clone().sub(c).multiplyScalar(HB_TELL.shell).add(c);P.push(q.x,q.y,q.z);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));const e=new THREE.Mesh(geo,mat);e.userData.tell=1;e.castShadow=false;return e;}
function hbTellBuild(w){const kind=(w.userData.wpn||'').replace(/^sword:.*/,'sword'),D={g:new THREE.Group(),kind,mid:new THREE.Vector3()};D.g.name='tellEdge';D.g.visible=false;
  D.mat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});D.shell=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  const metal=hbTellTris(w,true),all=metal.length?metal:hbTellTris(w,false);let part=null;D.look='none';
  if((HB_TELL.edge[kind]||HB_TELL.outline[kind])&&metal.length){const R=hbTellOutline(metal,!!HB_TELL.edge[kind]);if(R){part=hbTellStrips(R,D.mat);D.look='edge';D.mid.set((R[0].lo+R[0].hi)/2,(R[0].y+R[R.length-1].y)/2,R[0].z);}}
  if(!part&&all.length){part=hbTellShell(all,D.shell);if(part){D.look='shell';part.geometry.computeBoundingSphere();D.mid.copy(part.geometry.boundingSphere.center);}}
  if(part)D.g.add(part);
  D.glare=new THREE.Sprite(new THREE.SpriteMaterial({map:hbTellTex(),color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  D.glare.position.copy(D.mid);D.g.add(D.glare);w.add(D.g);w.userData.tell=D;return D;}
// the tell's colour by the driver's emissive (telegraphPulse: gold .75,.52,.08 or red .75,.08,.05, times the glow's share k), on what
// the foe holds or, unarmed, on its right hand; em 0 puts it out
function hbTell(rig,em){const H=rig.hb,w=rig.weapon&&rig.weapon.parent?rig.weapon:null;
  const r=(em>>16&255)/255,gC=(em>>8&255)/255,b=(em&255)/255,k=Math.min(1,r/.75);H.tellK=k;
  let D=null;if(w)D=w.userData.tell||hbTellBuild(w);
  else{const hand=H.P&&H.P.byName&&(H.P.byName['metacarpal3.R']||H.P.byName['hand.R']);if(!hand)return;D=hand.userData.tell;
    if(!D){D={g:new THREE.Group(),look:'hand',mid:new THREE.Vector3()};D.g.name='tellEdge';D.glare=new THREE.Sprite(new THREE.SpriteMaterial({map:hbTellTex(),color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      D.g.add(D.glare);hand.add(D.g);hand.userData.tell=D;}}
  H.tellD=D;hbTellLight(D,em);}
// the tell's group lit by the driver's emissive at its height k (0 puts it out); the kit's armed people use it too (hcTell, Session 2192)
function hbTellLight(D,em){const r=(em>>16&255)/255,gC=(em>>8&255)/255,b=(em&255)/255,k=Math.min(1,r/.75);if(!k){D.g.visible=false;return 0;}
  D.g.visible=true;const hue=r>0?[1,gC/r,b/r]:[1,1,1];
  if(D.mat)D.mat.color.setRGB(hue[0]*(.35+.65*k),hue[1]*(.35+.65*k),hue[2]*(.35+.65*k));if(D.shell)D.shell.color.setRGB(hue[0]*k*.9,hue[1]*k*.9,hue[2]*k*.9);
  D.glare.material.color.setRGB(hue[0],hue[1],hue[2]);D.glare.material.opacity=.6*k;
  D.g.updateMatrixWorld(true);const ws=new THREE.Vector3().setFromMatrixScale(D.g.matrixWorld).x||1;D.glare.scale.setScalar(HB_TELL.glare/ws);return k;}
// a foe's glow: the driver's emissive on every material of the builder's body, and the parry's stagger (which swaps the driver's
// material for a yellow clone, 74-strikes.js) as a strong gold; the materials the kill clones are the ones on the meshes now
function hbGlow(rig){const H=rig.hb,m=rig.mesh.material;let em=m&&m.emissive?m.emissive.getHex():0;if(m!==H.drv&&m&&m.color&&m.color.getHex()===0xffdd44)em=0xb08010;
  const tell=m===H.drv&&em&&em!==0xffaa00&&(!rig.e||rig.e._wind>0);if(tell||H.tellK)hbTell(rig,tell?em:0);if(tell)em=0; /* S2092 — the tell is the weapon's (Michael's B on #1278) */
  if(em===H.em)return;H.em=em;for(const o of H.mid?[...H.full,H.mid]:H.full)for(const x of Array.isArray(o.material)?o.material:[o.material])if(x.emissive)x.emissive.setHex(em);} // the body's own: what it holds keeps the kit's shared materials
// S2182 — the hair's cards by the quality level. A groomed head is ~97k card segments (a strand point every 9 mm): Caoimhe's loose hair
// was 194k of her 232k triangles at the full level, and one townsperson inside HBODY.near put Dunmore's street over Middle's 2.0 M
// (backlog I, QA S2179). At the full level a strand card (hair, tail, brush: strandCards in people.js, one run of point pairs a strand)
// is drawn through every HB_HAIR_STEP-th of its points, its root and tip kept: the index only, the points untouched, so the strand's
// line, width and texture are as built. Every point at High, every 3rd (27 mm chords; side by side at 1.5 m no different) at Middle:
// Niamh's hair 220k to 75k. The player's own body is always whole.
// S2253 — every 6th (54 mm chords) at Low: a loose head still read 67–75k at every 3rd, and one or two townsfolk inside Low's 10 m put
// Dunmore's street over Low's 1.2 M (backlog I, QA S2249). Low's ring is 10 m, where a 54 mm chord on a curl is a few pixels.
// S2610 — and never more than HB_HAIR_CAP card triangles a mesh: the step rises past the level's until it fits. A loose head to the
// shoulders or below is 165–215k triangles whole (2,200 strands at a point every 9 mm), three times any other style (20–68k), and at High
// one in Portclare's square was a tenth of Middle's ceiling (backlog I, QA S2608). It takes every 3rd or 4th point at High now, the
// 27–36 mm chords S2182 judged no different at 1.5 m; every other style, under the cap, is drawn whole as before.
// S2739 — the brows too (buildBrows: about 1,300 hairs of three segments each, 7–8.6k triangles, more than the tunic): below High each
// hair is drawn root to tip as one quad, 2 triangles where it was 6. A hair is 4 to 8 mm long and its lift over the skin a fraction of that.
const HB_HAIR_STEP=[6,3,1],HB_HAIR_CARDS=/^(hair|tail|brush|brows)$/,HB_HAIR_CAP=70000;
function hbHairFit(g,k){let a=hbHairIndex(g,k);while(a.count/3>HB_HAIR_CAP&&k<8)a=hbHairIndex(g,++k);return a;}
function hbHairIndex(g,k){const ix=g.userData.hairIx||(g.userData.hairIx={});if(ix[k])return ix[k];const a0=ix[1]||(ix[1]=g.index),A=a0.array,out=[];
  const emit=rows=>{for(let i=0;i+1<rows.length;i++){const a=rows[i],b=rows[i+1];out.push(a,a+1,b,a+1,b+1,b);}};
  let rows=null,prev=-9,n=0;const flush=()=>{if(!rows)return;const keep=[];for(let i=0;i<rows.length;i+=k)keep.push(rows[i]);if(keep[keep.length-1]!==rows[rows.length-1])keep.push(rows[rows.length-1]);emit(keep);};
  for(let q=0;q<A.length;q+=6){const a=A[q];if(a!==prev+2){flush();rows=[a];}rows.push(a+2);prev=a;n++;}flush();
  return ix[k]=new THREE.BufferAttribute(new (A.constructor)(out),1);}
function hbHairQ(rig){const H=rig.hb;if(rig.hbLazy)return;const q=SETTINGS&&SETTINGS.quality,k=window.OG_LOOK==='new'?HB_HAIR_STEP[Math.max(0,Math.min(2,(q==null?1:q)|0))]:1;
  if(H.hairK===k)return;H.hairK=k;for(const m of H.full)if(HB_HAIR_CARDS.test(m.name)&&m.geometry.index){const g=m.geometry,a=hbHairFit(g,k);if(g.index!==a)g.setIndex(a);}}
function hbLevel(rig,L){const H=rig.hb;if(L===0)hbHairQ(rig);if(H.L===L)return;H.L=L;if(L===2&&H.tellK)hbTell(rig,0);if(H.eyeGlow&&rig.eyeGlow)rig.eyeGlow.visible=L===2;if(L===2)hbGive(rig);if(L===1)hbMid(rig);H.root.visible=L<2;rig.mesh.visible=L===2;for(const m of H.full)m.visible=L===0;if(H.mid)H.mid.visible=L===1;}
// the middle level, baked now if the body was attached without it (rig.hbLazy); null if the bake fails
function hbMid(rig){const H=rig.hb;if(!H)return null;if(H.mid||H.midFail)return H.mid;const t=performance.now();
  try{const m=hbMerge(H.P,H.cards);m.geometry.boundingSphere=H.sph.clone();m.visible=H.L===1;if(rig.foe)m.material=HB_MID_MAT.clone();
    if(m.material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)m.material.clone=hbClone;if(H.em&&m.material.emissive)m.material.emissive.setHex(H.em);
    H.P.root.add(m);H.mid=m;H.cards=null;}catch(e){H.midFail=true;console.warn('F4: the middle level failed for',rig.g&&rig.g.hbKey,e);}
  HBODY.midMs=(HBODY.midMs||0)+performance.now()-t;return H.mid;}
// the middle level: every solid part of the body in one skinned mesh on the same skeleton, coloured by vertex from its material
// (and its own vertex colours: the skin's), the shaders' weaves and cut hems left out. A part that hangs on a bone (the basket in
// the hand, the helm, the spear) is put into the bind pose through that bone and weighted wholly to it; one on the body's root
// (the cloak, the brooch) goes to the root bone. Built once, at attach, in a few tens of milliseconds.
// a garment's cut ([low, high, half-width], people.js's CUT) and hole (a GLSL test over vB) as one JS test, or null; the hole's noise
// term (nz) is taken at its middle, .5, and a hole that will not translate is left out (the triangles are kept)
const HB_HOLES=new Map();
function hbCutFn(u){const c=u.cut;let h=null;
  if(u.hole){if(!HB_HOLES.has(u.hole)){let f=null;try{const e=u.hole.replace(/nz\([^()]*\([^()]*\)\)/g,'.5').replace(/vB\./g,'b.').replace(/\b(abs|pow|min|max|sqrt)\(/g,'Math.$1(');
      if(!/vB|vec|fract|sin\(/.test(e))f=new Function('b','return ('+e+');');}catch(e){f=null;}HB_HOLES.set(u.hole,f);}h=HB_HOLES.get(u.hole);}
  if(!c&&!h)return null;
  const key=u.hole;return b=>{if(c&&(b.y<c[0]||b.y>c[1]||Math.abs(b.x)>(c[2]!=null?c[2]:9)))return true;if(!h)return false;
    try{return !!h(b);}catch(e){h=null;HB_HOLES.set(key,null);return false;}};}
const HB_MID_MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0,side:THREE.DoubleSide});
// S2232 — the hair in the middle level. The bake left the strand cards out (they are cut by their texture's alpha, which a vertex colour
// cannot carry), so from 16 to 42 m a head of long hair was its scalp's shell, a beard was gone and every townsperson read cropped or bald.
// Now each of the hair's, the beard's and the moustache's cards (strandCards in people.js: one run of point pairs a strand) gives the bake
// every `str`-th strand through every `pts`-th of its points, root and tip kept, each pair spread `w` times about its middle so the fewer,
// opaque ribbons cover what the many cut ones did, in the card's colour darkened to the texture's mean (`col`). The head's hair by HB_MID_HAIR.hair
// (Niamh's loose hair 220k card triangles to about 7k), the beard and moustache, short and few, by .face. Read from the cards' whole index
// (S2182's every-3rd at Middle is only what the full level draws). A card laid any other way is left out.
const HB_MID_HAIR={re:/^(hair|beard|moust)$/,hair:{str:5,pts:6,w:3.2},face:{str:1,pts:4,w:1.6},col:.6};
function hbHairLow(o){const g=o.geometry,K=o.name==='hair'?HB_MID_HAIR.hair:HB_MID_HAIR.face,ix=(g.userData.hairIx&&g.userData.hairIx[1])||g.index,pa=g.attributes.position,na=g.attributes.normal,s=g.attributes.skinIndex,w=g.attributes.skinWeight;
  if(!ix||!pa||!s||!w||!o.material||Array.isArray(o.material))return null;const A=ix.array,runs=[];let r=null,prev=-9;
  for(let q=0;q+5<A.length;q+=6){const a=A[q];if(A[q+1]!==a+1||A[q+2]!==a+2)return null;if(a!==prev+2){r=[a];runs.push(r);}r.push(a+2);prev=a;}
  const pos=[],nor=[],si=[],sw=[],idx=[];let nv=0;
  for(let t=0;t<runs.length;t+=K.str){const R=runs[t],keep=[];for(let i=0;i<R.length;i+=K.pts)keep.push(R[i]);if(keep[keep.length-1]!==R[R.length-1])keep.push(R[R.length-1]);if(keep.length<2)continue;
    for(let i=0;i<keep.length;i++){const a=keep[i];
      for(let e=0;e<2;e++){const v=a+e;for(let c=0;c<3;c++){const m=(pa.getComponent(a,c)+pa.getComponent(a+1,c))/2;pos.push(m+(pa.getComponent(v,c)-m)*K.w);nor.push(na?na.getComponent(a,c):c===1?1:0);}
        for(let c=0;c<4;c++){si.push(s.getComponent(a,c));sw.push(w.getComponent(a,c));}}
      if(i){const b=nv-2;idx.push(b,b+1,nv,b+1,nv+1,nv);}nv+=2;}}
  if(!idx.length)return null;const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  G.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));G.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));G.setIndex(idx);
  return {isMesh:true,isSkinnedMesh:true,name:o.name,geometry:G,material:{color:o.material.color.clone().multiplyScalar(HB_MID_HAIR.col)},userData:{},hair:true};}
// S2739 — the middle level thinned (backlog I, QA S2736: Dunmore's street over Low's 1.2 M with two townsfolk baked at 10 m and one whole at
// 7). The bake was every garment at its full mesh: 33–50k triangles for a person 10 to 42 m off (the skin 15,484, a cloak 12–14k, a hood
// 7,168), where the person stands 60 to 250 px tall. Each source mesh's vertices are gathered into HB_MID_CELL cells of the rest pose,
// one vertex standing for its cell (its weights, normal and colour), and a triangle whose corners fall in fewer than three cells, or that
// repeats one kept already, is dropped: the index only, so the vertices, the hair's ranges and the bed's points (G.userData.ix0, the
// index as baked) are as they were. The hair's ribbons are never gathered (a card is thinner than a cell). One mesh to another is never
// joined, so a garment does not close onto the skin under it.
const HB_MID_CELL=.018;
// S2757 — the face in the middle level (S2739's and S2749's note: since #2125 A it is drawn at Low from 6 m, and at 1.8 cm cells the eyes
// and mouth went mottled). A vertex led by one of the face's own bones (every bone under the head but the head: the eyes, lids, brows'
// muscles, the mouth and jaw) is gathered in cells HB_MID_FACE of the size, so the eyes (two 1,472-triangle balls 2.4 cm across) and
// the lips keep their shape; the scalp, the ears' backs and the hood ride the head and are thinned as before.
const HB_MID_FACE=1/3;
function hbThin(pos,ix,src,h,nor,fine){const rep=new Int32Array(src.length).fill(-1),cell=new Map(),q=1/h,qf=q/HB_MID_FACE;
  /* the normal's side too (its largest axis and sign, 6 bins): a sheet's two faces, or a fold, within one cell stay apart */
  const side=i=>{const x=nor[i*3],y=nor[i*3+1],z=nor[i*3+2],ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z);return ax>=ay&&ax>=az?(x<0?1:0):ay>=az?(y<0?3:2):(z<0?5:4);};
  for(let i=0;i<src.length;i++){if(!src[i]){rep[i]=i;continue;}const f=fine&&fine[i]?1:0,Q=f?qf:q,k=((((src[i]*6+side(i))*2+f)*4096+Math.floor(pos[i*3]*Q)+2048)*4096+Math.floor(pos[i*3+1]*Q)+2048)*4096+Math.floor(pos[i*3+2]*Q)+2048;
    const r=cell.get(k);if(r===undefined){cell.set(k,i);rep[i]=i;}else rep[i]=r;}
  const out=[],seen=new Set(),dot=(a,b)=>nor[a*3]*nor[b*3]+nor[a*3+1]*nor[b*3+1]+nor[a*3+2]*nor[b*3+2];
  for(let i=0;i<ix.length;i+=3){const a=rep[ix[i]],b=rep[ix[i+1]],c=rep[ix[i+2]];if(a===b||b===c||a===c)continue;
    if(src[a]&&(dot(a,b)<.05||dot(b,c)<.05||dot(a,c)<.05))continue; /* corners facing apart: their normal would pass through nothing (NaN shading, smeared by the bloom) */
    if(src[a]){const lo=Math.min(a,b,c),hi=Math.max(a,b,c),k=lo+','+(a+b+c-lo-hi)+','+hi;if(seen.has(k))continue;seen.add(k);}out.push(a,b,c);}
  return Uint32Array.from(out);}
function hbMerge(P,skip){const sk=P.skeleton,bones=sk.bones,bi=new Map(bones.map((b,i)=>[b,i])),rootI=bi.get(P.byName.root);
  P.root.updateMatrixWorld(true);
  // S1294 — what is baked, counted first, so the arrays are made once at their size (the bake pushed into plain arrays: 60 to 340 ms a body)
  const list=[];let NV=0,NI=0;
  P.root.traverse(o=>{if(!o.isMesh||o.userData.tell)return; /* S2192 — never a tell's strips */
    if(skip.has(o)){const lo=HB_MID_HAIR.re.test(o.name)&&hbHairLow(o);if(lo){list.push(lo);NV+=lo.geometry.attributes.position.count;NI+=lo.geometry.index.count;}return;}
    const g=o.geometry,pa=g.attributes.position,m=o.material;
    if(!pa||Array.isArray(m)||m.transparent)return;list.push(o);NV+=pa.count;NI+=g.index?g.index.count:pa.count;});
  const pos=new Float32Array(NV*3),nor=new Float32Array(NV*3),col=new Float32Array(NV*3),si=new Uint16Array(NV*4),sw=new Float32Array(NV*4),idx=new Uint32Array(NI),v=new THREE.Vector3(),n=new THREE.Vector3(),M=new THREE.Matrix4(),N=new THREE.Matrix3(),I=new THREE.Matrix4(),c=new THREE.Color(),hair=[];let base=0,ni=0;
  const src=new Uint8Array(NV);let sn=0;
  for(const o of list){const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ca=g.attributes.color,m=o.material;if(o.hair)hair.push(base,base+pa.count);else src.fill(Math.min(255,++sn),base,base+pa.count);
    c.copy(m.color||c.setRGB(1,1,1));const vc=!!(ca&&m.vertexColors),rigid=!o.isSkinnedMesh;let b=0;
    if(rigid){let p=o.parent;while(p&&!p.isBone)p=p.parent;b=p?bi.get(p):rootI;M.copy(sk.boneInverses[b]).invert().multiply(I.copy(bones[b].matrixWorld).invert()).multiply(o.matrixWorld);N.getNormalMatrix(M);}
    const s=g.attributes.skinIndex,w=g.attributes.skinWeight;
    for(let i=0;i<pa.count;i++){const k=(base+i)*3,k4=(base+i)*4;v.fromBufferAttribute(pa,i);if(rigid)v.applyMatrix4(M);pos[k]=v.x;pos[k+1]=v.y;pos[k+2]=v.z;
      if(na){n.fromBufferAttribute(na,i);if(rigid)n.applyMatrix3(N).normalize();nor[k]=n.x;nor[k+1]=n.y;nor[k+2]=n.z;}else nor[k+1]=1;
      col[k]=c.r*(vc?ca.getX(i):1);col[k+1]=c.g*(vc?ca.getY(i):1);col[k+2]=c.b*(vc?ca.getZ(i):1);
      if(rigid){si[k4]=b;sw[k4]=1;}else{si[k4]=s.getX(i);si[k4+1]=s.getY(i);si[k4+2]=s.getZ(i);si[k4+3]=s.getW(i);sw[k4]=w.getX(i);sw[k4+1]=w.getY(i);sw[k4+2]=w.getZ(i);sw[k4+3]=w.getW(i);}}
    // what the garment's shader discards (its cut and hole, over the rest position aBase) is left out, by each triangle's middle
    const ab=g.attributes.aBase,gone=ab&&hbCutFn(m.userData||{}),q={x:0,y:0,z:0},n3=g.index?g.index.count:pa.count,ix=g.index?g.index.array:null;
    for(let i=0;i<n3;i+=3){const a=ix?ix[i]:i,b2=ix?ix[i+1]:i+1,c3=ix?ix[i+2]:i+2;
      if(gone){q.x=(ab.getX(a)+ab.getX(b2)+ab.getX(c3))/3;q.y=(ab.getY(a)+ab.getY(b2)+ab.getY(c3))/3;q.z=(ab.getZ(a)+ab.getZ(b2)+ab.getZ(c3))/3;if(gone(q))continue;}
      idx[ni++]=base+a;idx[ni++]=base+b2;idx[ni++]=base+c3;}
    base+=pa.count;}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  G.setAttribute('color',new THREE.BufferAttribute(col,3));G.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));G.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));G.userData.hair=hair;
  const face=new Uint8Array(bones.length),fine=new Uint8Array(NV),hd=P.byName&&P.byName.head;if(hd)hd.traverse(b=>{if(b.isBone&&b!==hd&&bi.has(b))face[bi.get(b)]=1;}); /* a creature's bake has no such head: nothing is fine */
  for(let i=0;i<NV;i++){const k4=i*4;let m=0;for(let j=1;j<4;j++)if(sw[k4+j]>sw[k4+m])m=j;fine[i]=face[si[k4+m]];}
  const ix0=idx.subarray(0,ni),thin=HB_MID_CELL>0?hbThin(pos,ix0,src,HB_MID_CELL,nor,fine):ix0;if(thin!==ix0)G.userData.ix0=NV>65536?ix0.slice():Uint16Array.from(ix0);
  G.setIndex(new THREE.BufferAttribute(NV>65536?(thin===ix0?ix0.slice():thin):Uint16Array.from(thin),1));
  const mesh=new THREE.SkinnedMesh(G,HB_MID_MAT);mesh.name='mid';mesh.bind(sk,new THREE.Matrix4());mesh.bindMode='detached';mesh.bindMatrixInverse.identity();
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.visible=false;return mesh;}
function hbDrop(rig){const H=rig.hb;if(!H)return;hbGive(rig);if(H.eyes)for(const e of H.eyes)e.o.material=e.m;if(H.lid)H.lid.dispose();if(H.root.parent)H.root.parent.remove(H.root);
  H.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==HB_MID_MAT){const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(m.map&&m.map.isCanvasTexture&&o.parent===H.P.byName.head)m.map.dispose();m.dispose();}}});
  if(H.P.skeleton.boneTexture)H.P.skeleton.dispose();rig.hb=null;rig.mesh.visible=true;}
// S1284 — a body's programs before it is seen (Michael's stutter in towns, backlog D; S1279 measured it). The first body drawn in a
// garment kind compiled that kind's programs on the frame it was drawn (13 programs, 2.0 s, for a cloaked woman with a basket).
// A new body is now cold: its driver's distant copy stands in until every material on it has a program. Where the GPU compiles
// in parallel (KHR_parallel_shader_compile, every desktop Chrome) they are handed over at once and the body comes in when they are
// ready; where it does not (SwiftShader), one material a frame at most that makes a new program, on a frame no body is built.
// The program is keyed as the frame will draw it: the scene's own tone mapping (landPost's onBeforeRender), and a target when the
// world's frame goes through bloom (three keys no tone mapping into a target).
let HB_WARM_RT=null;
function hbCompile(o,async){const s=scene,rt0=REN.getRenderTarget(),pre=s.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender;
  let rt=null;if(typeof LAND!=='undefined'&&LAND.on&&typeof sc!=='undefined'&&s===sc&&landQ().bloom)rt=HB_WARM_RT||(HB_WARM_RT=new THREE.WebGLRenderTarget(1,1));
  let r=null;try{if(pre)s.onBeforeRender(REN,s,CAM);if(rt)REN.setRenderTarget(rt);r=async?REN.compileAsync(o,CAM,s):REN.compile(o,CAM,s);}
  finally{if(rt)REN.setRenderTarget(rt0);if(pre)s.onAfterRender(REN,s,CAM);}return r;}
function hbWarm(rig){const H=rig.hb;if(!H||typeof REN==='undefined'||!REN.compile)return;
  if(HBODY.par==null)HBODY.par=!!(REN.extensions&&REN.extensions.has('KHR_parallel_shader_compile')); /* has, not get: get warns when it is missing */
  // the middle level's one material (baked later, at 42 m): once, on a stand-in that shares the body's skeleton
  let mid=null;if(!HBODY.midWarm){const o=H.full.find(x=>x.isSkinnedMesh);if(o){mid=new THREE.SkinnedMesh(o.geometry,HB_MID_MAT);mid.skeleton=o.skeleton;mid.receiveShadow=true;HBODY.midWarm=true;}}
  if(HBODY.par){H.cold=true;try{if(mid)hbCompile(mid,false);hbCompile(H.root,true).then(()=>{H.cold=false;},()=>{H.cold=false;});}catch(e){H.cold=false;}return;}
  H.cold=H.full.slice();if(mid)H.cold.unshift(mid);}
// the next cold body's materials, one at a time, until one of them makes a program (that is this frame's compile) or all are done
/* S2715 — or the one asked for (hbTick's nearest cold body within HBODY.near) */
function hbWarmStep(only){for(const rig of only?[only]:HB_RIGS){const H=rig.hb;if(!H||!Array.isArray(H.cold))continue;
    const n0=REN.info.programs.length;
    while(H.cold.length){const o=H.cold.pop();try{hbCompile(o,false);hbUpload(o);}catch(e){}if(REN.info.programs.length!==n0)break;}
    // Chrome links a program when it is first asked about it: ask now, so the wait is this frame's and not the first draw's
    const ps=REN.info.programs;for(let i=n0;i<ps.length;i++)try{ps[i].getUniforms();}catch(e){}
    if(!H.cold.length)H.cold=false;return;}}
// a mesh's textures sent to the GPU (a face's painted canvas, a weave): three uploads one on the frame it first draws it
const HB_TEX=['map','normalMap','roughnessMap','metalnessMap','alphaMap','bumpMap','emissiveMap','aoMap'];
function hbUpload(o){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k of HB_TEX)if(m[k]&&m[k].isTexture)REN.initTexture(m[k]);}
// each frame, after the driver is posed: the level by distance, the pose copied, and at most one new body built
// S1294 — a body is built a few pieces a frame (people.js's makePersonIter: the body, each garment, the hair, the brows, the hood, the
// pose, each thing hung on after), at most HBODY.slice ms of a frame and always one piece, instead of 0.3 to 1.3 s in one; the driver's
// distant copy stands in meanwhile, as before the build began. Hung on the driver (hbAttach) on the frame its last piece is made.
// A body left behind (its person gone from the scene) is dropped half made, and one that fails is never tried again
// S1315 — the numbers the builder works out only for its checks (the hair's strands under the skin and on the face, the coat's, the
// mail's and the robe's stand-off), which the game never reads: a third of the hair's piece, the dearest left in a body's build
// S1328 — and a raised hood's count of the head's points outside it, 9 of its 46 ms
const HB_LEAN={hairStats:false,coatStats:false,mailStats:false,robeStats:false,hoodStats:false};
function hbBuildStep(now){const J=HBODY.job,rig=J.rig,top=rig.foe?rig.root.parent:rig.root;
  if(!rig.root.parent||!top||!top.parent){HBODY.job=null;return null;}
  const t0=performance.now();let r;
  try{do{r=J.it.next();J.steps++;}while(!r.done&&performance.now()-t0<HBODY.slice);}
  catch(e){HBODY.job=null;rig.hbFail=true;console.warn('F4: makePerson failed for',rig.g.hbKey,e);return null;}
  const dt=performance.now()-t0;J.ms+=dt;HBODY.ms+=dt;HBODY.worst=Math.max(HBODY.worst,dt);HBODY.frames++;
  if(!r.done)return null;
  HBODY.job=null;rig.hbP=r.value;return rig;}
/* S2678 — a room's near people built behind the fade (S2661's owed item; Michael, 25 Nov: Bram's forge). From the frame a room is entered,
   for at most HBODY.holdMs, the bodies are built back to back (no HBODY.gap) and the black of the door's fade is held while a townsperson
   within HBODY.near still waits for the builder's body or warms its shaders. Then the fade lifts on everyone at once. A room with nobody near,
   or the old look (no builder rigs), is never held */
function hbRoomHold(now){const room=typeof isInterior==='function'&&isInterior()?lid:null;
  if(room!==HBODY.room){HBODY.room=room;HBODY.rush=room?now+HBODY.holdMs:0;}
  let wait=false;if(now<HBODY.rush)for(const rig of HB_RIGS){if(rig.hbFoe||rig.hbFail)continue;const top=rig.root;if(!top.parent||top.parent!==scene||!top.visible)continue;
    if(Math.hypot(CAM.position.x-top.position.x,CAM.position.z-top.position.z)<HBODY.near&&(!rig.hb||rig.hb.cold)){wait=true;break;}}
  if(!wait&&HBODY.rush)HBODY.rush=0;const el=typeof document!=='undefined'&&document.getElementById('fd');
  if(wait){if(el&&el.style.opacity!=='1')el.style.opacity='1';if(!HBODY.held){HBODY.held=true;HBODY.heldAt=now;}}
  else if(HBODY.held){HBODY.held=false;HBODY.heldMs=now-HBODY.heldAt;if(el)el.style.opacity='0';}
  return now<HBODY.rush;}
function hbTick(now){let best=null,bd=HBODY.build,warm=null,wd=1e9;const rush=hbRoomHold(now);
  const busy=(!rush&&now-HBODY.last<HBODY.gap)||(typeof JOBS!=='undefined'&&JOBS.length&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())); /* S1591 — the world's queue holds a body back only where the world runs it (WORLD.tick: the open world, not a room); in a gate its town jobs wait, and every body there waited with them */
  for(const rig of HB_RIGS){const root=rig.root,top=rig.foe?root.parent:root; // a foe's body hangs in its enemy's group (tickPeople)
    if(!root.parent||!top.parent){hbDrop(rig);HB_RIGS.delete(rig);continue;}
    if(top.parent!==scene||!top.visible||!root.visible)continue;
    const d=Math.hypot(CAM.position.x-top.position.x,CAM.position.z-top.position.z);
    // S2661 (Michael, 25 Nov: "the cartoony-looking version of him still before his new mesh loaded"): a townsperson waiting for the
    // builder's body is not drawn at all nearer than HBODY.near; the driver shows only past it (the far level's own look) or if the build
    // failed. A foe keeps its driver until then: one coming at you is never invisible
    if(!rig.hb){if(!rig.hbFoe){const hide=!rig.hbFail&&d<HBODY.near;if(hide!==!!rig.hbHid){rig.hbHid=hide;rig.mesh.visible=!hide;}}
      if(!busy&&!HBODY.job&&!rig.hbFail&&d<bd){bd=d;best=rig;}continue;}
    if(Array.isArray(rig.hb.cold)&&d<HBODY.near&&d<wd){wd=d;warm=rig;}
    const L=rig.hb.L,a=HBODY.near+(L>0?-1:1),b=HBODY.mid+(L>1?-1:1);hbLevel(rig,rig.hb.cold?2:d<a?0:d<b?1:2);
    if(!rig.hbFoe&&rig.hb.L===2)rig.mesh.visible=!(rig.hb.cold&&d<HBODY.near); /* S2661 — nor while its shaders warm (cold, drawn as the far level) */
    if(rig.hb.L<2){hbPose(rig);if(rig.hb.glow)hbGlow(rig);if(rig.hb.held.length)hbHold(rig);if(rig.ride&&!rig.hb.rideSkirt&&rig.w&&rig.w.ride>.99)hbRideSkirt(rig);}} /* S2300 — a rider's skirt seated on the saddle, once */
  /* S2715 — a built body still warming its shaders is drawn as the driver (a foe) or not at all (a townsperson near), and the warm step
     ran only on a frame with no build: where programs compile one a frame (no KHR_parallel_shader_compile; SwiftShader), a Bandit 3 m off
     built first stood as the old doll for 590 s while the 16 townsfolk round the start's hamlet were built after it (the critic, 26 Nov).
     The nearest cold body within HBODY.near now takes the frame before any build goes on */
  if(warm){hbWarmStep(warm);return;}
  if(best&&best.hbFoe&&!best.hbG){try{best.hbG=hbFoeGenome(best);}catch(e){best.hbFail=true;console.warn('F4: no genome for the foe',best.hbFoe,e);best=null;}}
  if(best&&HB.makePersonIter){hbFoeElite(best);try{HBODY.job={rig:best,it:HB.makePersonIter(best.hbG,HB_LEAN),ms:0,steps:0};}catch(e){best.hbFail=true;console.warn('F4: makePerson failed for',best.g.hbKey,e);}best=null;}
  const step=!best&&HBODY.job&&!busy;if(step)best=hbBuildStep(now);
  if(best){hbAttach(best,best.hbP);best.hbP=null;best.hbHid=false;if(!best.hb)best.mesh.visible=true;HBODY.last=now;if(best.hb){const t=best.foe?best.root.parent:best.root,d=Math.hypot(CAM.position.x-t.position.x,CAM.position.z-t.position.z);hbWarm(best);hbLevel(best,best.hb.cold?2:d<HBODY.near?0:d<HBODY.mid?1:2);if(!best.hbFoe&&best.hb.L===2)best.mesh.visible=!(best.hb.cold&&d<HBODY.near);if(best.hb.L<2)hbPose(best);}}
  else if(!step)hbWarmStep();}
