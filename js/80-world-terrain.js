
// ═══════════════════════════════════════════════════════════════════════
// v80 — STREAMED WORLD (Sessions 1–55 · forts)
//
// One continuous exterior scene. Terrain is a pure function of (x,z) — no
// stored heightmap — so any point is computable from the seed. A chunk
// streamer keeps a ring of terrain tiles + instanced scatter loaded around
// the player. Settlements, forts and dungeon doors are "stamps" at fixed
// world coordinates that flatten the terrain under them.
//
// This registers as a single zone, id 'world', using the existing zone
// contract (ZONES[id] = {scene, getY, portals, enemies, ...}) so combat,
// dungeons, herbs, day/night and the render loop need no changes. The
// zone-cell system (gates, placeholders, buildVillage etc.) is left in
// place and unreachable; it is retired in later sessions as pieces port
// over as stamps.
//
// Coordinates: world is SIZE×SIZE units, x east, z south (yaw 0 = north = -Z,
// matching the engine convention). Mountains are the north wall (low z),
// sea on west/south/east edges.
// ═══════════════════════════════════════════════════════════════════════
  const VC_MAT=new THREE.MeshLambertMaterial({vertexColors:true}); // one shared material for every vertex-coloured (non-instanced) mesh
  const HERB_MAT=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}); // instanced without instance colour: its own program; both sides, for the plants' flat leaves (S167)
  // S1577 (backlog L8, OG-039) — the herbs that glow by nature: HERB_MAT, and the parts the bake marks `glow` give out their own colour at
  // .55 of it (herbs.js's GLOW_MAT). Only the kinds with such parts take it, one InstancedMesh a kind as before, so no draw is added.
  const HERB_GLOW_MAT=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0xffffff,emissiveIntensity:.55});
  HERB_GLOW_MAT.onBeforeCompile=s=>{s.vertexShader='attribute float glow;\nvarying float vGlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGlow=glow;');
    s.fragmentShader='varying float vGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=diffuseColor.rgb*vGlow;');};
  HERB_GLOW_MAT.customProgramCacheKey=()=>'herbglow';
  const SIZE=2400;        // world side length
  const CHUNK=64;         // chunk side length
  const SEGS=16;          // terrain segments per chunk (4u per vertex)
  let RADIUS=4;           // chunks loaded each side of the player (9×9); WORLD.setRadius(n) to tune
  const SEA_Y=0;          // sea level
  const SEED=(()=>{try{const c=SS_JUMP!=null?null:JSON.parse(localStorage.getItem('og_carry')||'null');if(c&&c.seed)return 8080+(c.seed%90000);}catch(e){}return (typeof window!=='undefined'&&window.OG_SEED)||8080;})();
  const FAR_STEP=16;      // far-terrain vertex spacing
  const BUILD_PER_FRAME=1;// chunk builds per frame after initial load

  // ── Regions ──────────────────────────────────────────────────────────
  // Lore cardinal layout: Windward Coast far west, Deepwood/Ashen SW-center,
  // Bealach center-west, Ferrous Reach center-north, Wastes dead center,
  // Greywood center-east, Gilded Coast far east. Each region is a soft
  // radial field; weights blend so borders are gradients, not seams.
  // biome keys reference BIOME_PROFILES (forest/plains/coast/wastes).
  // Layout follows the lore map grid (MAP_LAYOUT col/row → world): mountains
  // and foothill villages along the north wall, the Royale/capital in the
  // north-east, An Bealach Mór through the centre, the coast down the west,
  // Ashenmoor in the south-west, the Wastes in the south-east, the Greywood
  // between Wastes and Royale, the Deepwood on the Thorngate→La Porte Grise
  // corridor.
  const HOME_REGIONS=[
    {id:'coastal',   x:250,  z:1750, r:620, biome:'coast',  amp:7, trees:'scrub',    density:.10, rocks:1.4, music:'coast',     enc:.08},
    {id:'ashen',     x:850,  z:1950, r:520, biome:'plains', amp:8, trees:'broadleaf',density:.42, rocks:.5,  music:'overworld', enc:.16},
    {id:'bealach',   x:1200, z:1450, r:560, biome:'plains', amp:5, trees:'broadleaf',density:.20, rocks:.4,  music:'road',      enc:.14},
    {id:'deepwood',  x:1330, z:920,  r:400, biome:'forest', amp:9, trees:'conifer',  density:.85, rocks:.5,  music:'forest',    enc:.22},
    {id:'foothills', x:1500, z:330,  r:640, biome:'forest', amp:16,  trees:'conifer',  density:.50, rocks:1.8, music:'forest',    enc:.18},
    {id:'royale',    x:1800, z:780,  r:560, biome:'plains', amp:5, trees:'broadleaf',density:.20, rocks:.4,  music:'road',      enc:.08},
    {id:'wastes',    x:1750, z:1850, r:440, biome:'wastes', amp:4, trees:'dead',     density:.12, rocks:1.0, music:'wastes',    enc:.2},
    {id:'greywood',  x:2120, z:1420, r:400, biome:'forest', amp:10, trees:'broadleaf',density:.72, rocks:.6,  music:'forest',    enc:.2},
  ];
  const REGIONS=[]; // live: regions of loaded cells
  const BIOME_TREE={forest:'conifer',plains:'broadleaf',coast:'scrub',wastes:'dead',tundra:'snowpine',fen:'willow',moor:'scrub',autumn:'autumn',dunes:'scrub',swamp:'mushroom',wasteland:'dead'};
  // new ground profiles (the engine's table only knows the original four)
  // Full profiles (sky, fog colour, fog density, ground) — a partial one makes the atmosphere NaN and the whole scene renders black.
  // S2702 — the open moor's and the tundra's clear-weather fog thinned to about the plains' (.010 → .005, .011 → .004): the new look's haze
  // layers the distance now, and at the old figures a Mark fell 600 m off was 93% fog colour (the weather's own floor still closes a snowfall)
  if(typeof BIOME_PROFILES!=='undefined'){const base=BIOME_PROFILES.plains||BIOME_PROFILES.forest||{};const mk=(o)=>Object.assign({},base,o);Object.assign(BIOME_PROFILES,{
    tundra:mk({groundBase:'#cfd6d8',bgCol:0xa8bcd0,fogCol:0xc4d0dc,fogDen:.004}),fen:mk({groundBase:'#4a5a34',bgCol:0x7a8a7a,fogCol:0x8a9a86,fogDen:.016}),moor:mk({groundBase:'#6a5a4e',bgCol:0x8a96a8,fogCol:0x9aa4b0,fogDen:.005}),
    autumn:mk({groundBase:'#8a6a34',bgCol:0xa8b8d0,fogCol:0xc8b8a0,fogDen:.009}),dunes:mk({groundBase:'#d8c48c',bgCol:0x9cc0e8,fogCol:0xe0d4b8,fogDen:.007}),swamp:mk({groundBase:'#3a4a2a',bgCol:0x6a7a68,fogCol:0x707e68,fogDen:.018}),wasteland:mk({groundBase:'#4e4a46',bgCol:0x6a6260,fogCol:0x76706a,fogDen:.014})});}

  // Region weights at a point. Returns array of {r,w} with w summing to 1.
  const _rwBuf=[];
  function regionWeights(x,z){
    while(_rwBuf.length<REGIONS.length)_rwBuf.push({r:null,w:0});_rwBuf.length=REGIONS.length;
    for(let i=0;i<REGIONS.length;i++)_rwBuf[i].r=REGIONS[i];
    let sum=0;
    for(let i=0;i<REGIONS.length;i++){
      const r=REGIONS[i];
      const d=Math.hypot(x-r.x,z-r.z);
      let w=Math.max(0,1-d/r.r); w=w*w;
      _rwBuf[i].w=w; sum+=w;
    }
    if(!REGIONS.length){return _rwBuf;}
    if(sum<1e-6){
      // Outside every field — nearest region wins.
      let best=0,bd=Infinity;
      for(let i=0;i<REGIONS.length;i++){const r=REGIONS[i];const d=Math.hypot(x-r.x,z-r.z)/r.r;if(d<bd){bd=d;best=i;}}
      for(let i=0;i<REGIONS.length;i++)_rwBuf[i].w=(i===best)?1:0;
      return _rwBuf;
    }
    for(let i=0;i<REGIONS.length;i++)_rwBuf[i].w/=sum;
    return _rwBuf;
  }
  const _fallbackRegion={id:'sea',biome:'coast',amp:3,trees:'scrub',density:.28,rocks:.5,music:'coast',enc:0};
  function dominantRegion(x,z){
    const ws=regionWeights(x,z);if(!ws.length)return {r:_fallbackRegion,w:1};let best=ws[0];
    for(const e of ws)if(e.w>best.w)best=e;
    return best;
  }
  // Weighted scalar over regions.
  function regionScalar(x,z,key){
    const ws=regionWeights(x,z);let v=0;
    for(const e of ws)v+=e.w*e.r[key];
    return v;
  }

  // ── Noise ────────────────────────────────────────────────────────────
  // Uses the engine's _smoothNoise (value noise, smoothstep fade). fbm
  // stacks octaves; the (x,z) offsets per octave decorrelate them.
  function fbm(x,z,scale,seed,oct){
    let a=1,s=scale,sum=0,norm=0;
    for(let i=0;i<oct;i++){
      sum+=a*_smoothNoise(x+i*173.1,z-i*91.7,seed+i*7919,s);
      norm+=a;a*=.5;s*=.5;
    }
    return sum/norm; // 0..1
  }
  function sstep(e0,e1,v){const t=Math.max(0,Math.min(1,(v-e0)/(e1-e0)));return t*t*(3-2*t);}

  // ── Height ───────────────────────────────────────────────────────────
  // rawH: the land before stamps. worldH: with stamp flattening.
  function rawH(x,z){
    if(!RV.ready)routeWorld();
    let h=landH(x,z);
    // S432 — the routed rivers and lakes, from the carve grid: the same cut whether the cell is loaded or not. A deep cut
    // (a channel through high ground) widens its blend, so it reads as a valley and not a slot
    const bk=RVG.get(sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG)));
    if(bk){for(let q=0;q<bk.length;q++){const e=bk[q];
      if(e.lk){const lk=e.lk;let d=Math.hypot(x-lk.x,z-lk.z);if(lk.routed)d+=(_smoothNoise(x,z,SEED+63,lk.r*.6)-.5)*lk.r*.5; /* a routed lake's shore wanders: a disc reads as a dish */const bl=Math.max(lk.blend,Math.min(160,(h-lk.depth)*1.2));if(d>=lk.r+bl)continue;const t=d<=lk.r?1:1-(d-lk.r)/bl,ee=t*t*(3-2*t);h=h*(1-ee)+lk.depth*ee;continue;}
      const rv=e.rv;riverSample(rv,e.i0,e.i1,x,z,_rs);const d=_rs[0],w=_rs[1];const depth=rv.depth!=null?rv.depth:rvDepth(w);let bl=rv.blend!=null?rv.blend:8+w;bl=Math.max(bl,Math.min(60,(h-depth)*.9));if(d>=w+bl)continue;
      const t=d<=w?1:1-(d-w)/bl,ee=t*t*(3-2*t);const bed=Math.min(h,depth);h=h*(1-ee)+bed*ee;}}
    for(const inl of INLETS){
      const d=polyDist(inl.pts,x,z);if(d>=inl.w+inl.blend)continue;
      const t=d<=inl.w?1:1-(d-inl.w)/inl.blend,e=t*t*(3-2*t);
      h=h*(1-e)+inl.depth*e;
    }
    return h;
  }

  // ═══ LANDMARKS ═══════════════════════════════════════════════════════
  // Two named peaks you can climb; rivers with fords where roads cross;
  // a lake in the west; a sea inlet that brings the coast to the capital.
  const HOME_PEAKS=[
    {id:'sliabh_mor',name:'Sliabh Mór',x:1010,z:900,r:300,h:150,kind:'peak'},
    {id:'the_cinder',name:'The Cinder',x:1820,z:1600,r:190,h:95,kind:'peak'},
  ];
  const HOME_RIVERS=[
    {id:'redwater',pts:[[1200,300],[1150,700],[1220,1100],[1245,1510],[1200,1800],[1060,2100],[1000,2330]],w:5,depth:-2.6,blend:22},
    {id:'westwater',pts:[[930,1010],[880,1150],[640,1230],[520,1310],[350,1400],[120,1420]],w:4,depth:-2.2,blend:18},
  ];
  const HOME_LAKES=[{id:'loch_liath',name:'Loch Liath',x:560,z:1250,r:105,depth:-4,blend:70}];
  const HOME_INLETS=[{id:'gilded_bay',pts:[[2420,1140],[2150,1125],[1960,1065]],w:44,depth:-7,blend:36}];
  const PEAKS=[],RIVERS=[],LAKES=[],INLETS=[],CELL_DOORS=[]; // live: landmarks/doors of loaded cells
  const RV={ready:false,routing:false,spines:null,masses:null,peaks:null,reaches:[],great:[],lakes:[],stats:null}; // S432 — the ranges and the routed rivers
  function polyDist(pts,x,z){ // nearest distance to a polyline, with bbox reject
    let best=1e9;
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1];
      if(x<Math.min(a[0],b[0])-80||x>Math.max(a[0],b[0])+80||z<Math.min(a[1],b[1])-80||z>Math.max(a[1],b[1])+80)continue;
      const vx=b[0]-a[0],vz=b[1]-a[1],l2=vx*vx+vz*vz||1;
      let t=((x-a[0])*vx+(z-a[1])*vz)/l2;t=t<0?0:t>1?1:t;
      const d=Math.hypot(x-(a[0]+vx*t),z-(a[1]+vz*t));if(d<best)best=d;
    }
    return best;
  }
  function ridged(x,z,scale,seed){const v=fbm(x,z,scale,seed,3);return 1-Math.abs(v*2-1);}
  /* S2852 — the Mark's fells as crags, not domes (P10b's *Snowy Peaks*, OG-147; the critic's mark-upland). On the Mark's spine only, by
     how high on it a point stands (mt³): ridged noise squared, so its crests are sharp creases and its troughs gullies, at two scales (130 m
     the buttresses, 48 m the teeth on them). The range's own swell is unchanged; this is added on it, about ±35 m at the spine. */
  function markCrag(x,z,mt){const a=ridged(x,z,130,SEED+81),b=ridged(x,z,48,SEED+82);return mt*mt*mt*(a*a*(.55+.45*b*b)-.36)*100;}
  /* a Mark peak is a horn: a steeper cone (t^1.7), its faces cut by arêtes (ridged at 60 m, squared) and a pointed summit (t^6) */
  function markHorn(x,z,p,t){const r=ridged(x,z,60,SEED+83);return p.h*(Math.pow(t,1.7)*(.55+.9*r*r)+.5*Math.pow(t,6)+.06*t);}
  /* S3050 — the sea's bed (under the sea B, session 1; docs/design/under-the-sea-build.md, Michael's B on #2292). The open sea was a
     plain 8 m down. Now it has a deep: the bed as before within 300 m of land, a slope from there to the deep's floor by 700 m, and the
     deep at 35 m, ±5 (fbm at 400 m) and ±1 (at 60 m). Distance from land is read off one grid of 50 m squares over the whole world
     (576 × 576), land where seaBare (the bare land mask, keyed by seed and cell, never by what has loaded; no port pad) is under .5 at a
     square's middle, two chamfer passes, kept as whole metres to 1,000 m. It is built once, at the first sea point a terrain call asks
     for (the routing's lattice, at boot), so the bed is the same from any boot. The distance used is the grid's, read bilinearly, plus
     (fbm at 600 m − .5) × 160 m, so the shelf's edge is not a clean offset of the coast. The slope runs from −8 to the deep's own floor
     (not to a flat −30), so it meets the deep without a step. -> metres (SEA_Y 0) */
  const SEA_BED={G:50,N:0,d:null,ms:0,busy:0,flat:0,SHELF:300,FOOT:700}; /* flat: a search that reads the old flat bed (the Gate Isles') */
  function seaBedGrid(){
    if(SEA_BED.d||SEA_BED.busy)return SEA_BED.d;SEA_BED.busy=1;
    const t0=performance.now(),G=SEA_BED.G,N=Math.round(SIZE*GRID/G),kf=SEA_F,ki=SEA_ISL;
    try{const D=new Float32Array(N*N),R2=Math.SQRT2;
      for(let b=0;b<N;b++)for(let a=0;a<N;a++){const x=(a+.5)*G,z=(b+.5)*G,c=getCell(Math.floor(x/SIZE),Math.floor(z/SIZE));D[b*N+a]=seaBare(x,z,c?c.islets:null)<.5?0:1e9;}
      for(let b=0;b<N;b++)for(let a=0;a<N;a++){const n=b*N+a;let d=D[n];if(!d)continue;if(a>0)d=Math.min(d,D[n-1]+1);if(b>0){d=Math.min(d,D[n-N]+1);if(a>0)d=Math.min(d,D[n-N-1]+R2);if(a<N-1)d=Math.min(d,D[n-N+1]+R2);}D[n]=d;}
      for(let b=N-1;b>=0;b--)for(let a=N-1;a>=0;a--){const n=b*N+a;let d=D[n];if(!d)continue;if(a<N-1)d=Math.min(d,D[n+1]+1);if(b<N-1){d=Math.min(d,D[n+N]+1);if(a<N-1)d=Math.min(d,D[n+N+1]+R2);if(a>0)d=Math.min(d,D[n+N-1]+R2);}D[n]=d;}
      const U=new Uint16Array(N*N);for(let n=0;n<N*N;n++)U[n]=Math.min(1000,Math.round(D[n]*G));
      SEA_BED.N=N;SEA_BED.d=U;}
    finally{SEA_F=kf;SEA_ISL=ki;SEA_BED.busy=0;}
    SEA_BED.ms=Math.round(performance.now()-t0);return SEA_BED.d;}
  /* the grid's distance from land at x,z, bilinear between the four squares' middles (clamped at the world's edge) -> metres */
  function seaGridDist(x,z){const U=seaBedGrid();if(!U)return 0;const N=SEA_BED.N,G=SEA_BED.G;
    let u=x/G-.5,v=z/G-.5;u=u<0?0:u>N-1?N-1:u;v=v<0?0:v>N-1?N-1:v;const a=Math.min(N-2,Math.floor(u)),b=Math.min(N-2,Math.floor(v)),fu=u-a,fv=v-b,n=b*N+a;
    return (U[n]*(1-fu)+U[n+1]*fu)*(1-fv)+(U[n+N]*(1-fu)+U[n+N+1]*fu)*fv;}
  /* the distance the bed is laid by: the grid's plus the shelf edge's wander (±80 m at most) -> metres */
  function seaDistAt(x,z){const g=seaGridDist(x,z);return g<=SEA_BED.SHELF-80?g:g+(fbm(x,z,600,SEED+96,2)-.5)*160;}
  /* on the shelf: within 300 m of land, where the bed is −8 as it always was -> bool */
  function seaShelfAt(x,z){return seaDistAt(x,z)<=SEA_BED.SHELF;}
  function seaBedAt(x,z){if(SEA_BED.flat)return -8;const d=seaDistAt(x,z);if(d<=SEA_BED.SHELF)return -8;
    const deep=-35+(fbm(x,z,400,SEED+97,2)-.5)*10+(_smoothNoise(x,z,SEED+98,60)-.5)*2;
    return d>=SEA_BED.FOOT?deep:-8+(deep+8)*sstep(SEA_BED.SHELF,SEA_BED.FOOT,d);}
  // Land without water carving — what pads and road beds are measured from.
  function landH(x,z){
    const amp=RV.routing?0:regionScalar(x,z,'amp'); /* S433 — the routing reads the bare land: no cell's regions, whatever is loaded, so the rivers are the same from any boot */
    const cont=(fbm(x,z,420,SEED+1,3)-.5)*2*11+7;
    const hills=(fbm(x,z,110,SEED+2,3)-.5)*2*amp;
    const rg=(ridged(x,z,60,SEED+7)-.5)*amp*.55;         // ridgelines
    const det=(_smoothNoise(x,z,SEED+3,24)-.5)*1.4+(_smoothNoise(x,z,SEED+4,8)-.5)*.4;
    let h=cont+hills+rg+det;
    const bf=basinAt(x,z);if(bf<1)h*=bf; // S432 — the horseshoe's basin floor and the valley out through its gap
    const mt=ridgeAt(x,z),crag=mt>0&&RIDGE_NAT==='mark';
    if(mt>0)h+=mt*mt*(70+fbm(x,z,70,SEED+5,3)*60);
    if(crag)h+=markCrag(x,z,mt);
    for(const p of PEAKS){
      const d=Math.hypot(x-p.x,z-p.z);if(d>=p.r)continue;
      const t=1-d/p.r;
      if(crag){h+=markHorn(x,z,p,t);continue;}
      const prof=Math.pow(t,1.35);
      h+=p.h*prof*(.7+.6*ridged(x,z,45,SEED+8))+p.h*.08*t;
    }
    const sea=seaAt(x,z);
    if(sea>0)h=h*(1-sea)+(RV.routing?-8:seaBedAt(x,z))*sea; /* S3050 — the bed: −8 on the shelf, the deep past it. The routing's lattice reads the old flat bed (it only asks where the sea is), so the rivers are routed exactly as before */
    if(sea<.02&&h<1.6)h=1.6-.6*(1-Math.exp((h-1.6)/1.5));
    if(!RV.routing&&SEA_F<.68&&SEA_F>.3)h=coastCliff(x,z,h,SEA_F,SEA_ISL);
    return h;
  }
  /* S2861 — the Gatelands' sea cliffs (P10b's *Coastal Cliffs*, OG-147; OG-099's "sea cliffs with arches and stacks"; the critic's
     gatelands-coast, far for six sheets). Every shore was a strand: the land fell to the sea over 60–80 m. On the Gatelands, along most of
     the open coast (about 85%: fbm at 900 m over .24 to .36), the land now rises toward the sea over the last 150–300 m (f, seaBare's land field, from .66 to .50) by 18–52 m
     and drops at the brink (f .50 to .485, about 15 m) to below the water, so the old strand's low ground is sea at the cliff's foot.
     Never within 260 m past a site's pad (ports keep their quays, towns their ground; the 3×3 cells' sites, from getCell, so it is the same
     whatever has loaded), never by an islet, never in the routing's land (RV.routing), so the rivers are routed as before and their carve
     cuts each mouth through the cliff as a cove. -> h */
  const CLIFF_SITES=new Map();let _cliffBusy=0;
  function cliffSites(x,z){const ci=Math.floor(x/SIZE),cj=Math.floor(z/SIZE),k=ci+','+cj;let L=CLIFF_SITES.get(k);if(L)return L;
    if(_cliffBusy)return null;_cliffBusy=1;
    try{let nat='gatelands';try{nat=nationKeyOf(ci,cj)||nat;}catch(e){}L={on:nat==='gatelands',d:[]};
      if(L.on)for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);if(!c)continue;
        for(const t of c.sites)if(t.pad>0||t.kind==='port')L.d.push(t.x,t.z,(t.pad||0)+260);}
      CLIFF_SITES.set(k,L);}
    finally{_cliffBusy=0;}
    return L;}
  function coastCliff(x,z,h,f,isl){const c=coastCliffBase(x,z,h,f,isl);return f<.49?seaStackH(x,z,c):c;}
  function coastCliffBase(x,z,h,f,isl){
    const L=cliffSites(x,z);if(!L||!L.on)return h;
    const kc=sstep(.24,.36,fbm(x,z,900,SEED+90,2))*sstep(.6,1,isl);if(kc<=0)return h;let kr=1;
    const D=L.d;for(let q=0;q<D.length;q+=3){const dx=x-D[q],dz=z-D[q+1],R=D[q+2];if(dx*dx+dz*dz<R*R){kr*=sstep(R-120,R,Math.hypot(dx,dz));if(kr<=0)return h;}}
    const H=18+34*fbm(x,z,420,SEED+91,2),u=f>=.5?sstep(.66,.5,f):1,t=sstep(.5,.485,f);
    /* S3135 — the rise and the drop weighed apart. Both were k, so where the coverage faded (fbm .24 to .36, hundreds of metres of coast) a
       cliff of 10 to 20 m stood behind 15 to 30 m of strand a metre or two over the sea (gatelands-coast's near cliff; P10b's cliffs fall
       straight into surf). The drop now takes full weight by a third of the coverage (kd), while the rise keeps k: where the cliffs thin, they
       grow lower but still stand in the water; only the coast's gaps (fbm under about .26) and a site's clearance keep a strand. */
    const k=kc*kr,kd=Math.min(1,kc*3)*kr;
    return h+k*H*u*(1-t)+kd*t*(Math.min(h,-3)-h);}
  /* S2868 — sea stacks off the Gatelands' cliffs (P10b's *Coastal Cliffs*, OG-147: dark pillars standing in the sea below the brink; OG-099's
     "sea cliffs with arches and stacks"). One candidate a 140 m square of a grid, jittered inside its middle 60%, so a stack's reach (under
     27 m) never leaves its square and a height reads one square only. 60% of the squares hold one, and only where the point is within about
     140 m of a brink (seaBare's f .36 to .475), with no islet, and the cliff's weight there over .5 (the coverage fbm read from .20 to .32, a
     little wider than the cliffs' own .24 to .36, and the sites' clearances as coastCliff's): so never by a port or a town. A stack is 6–14 m in
     radius and stands 26–56 m. Its body is a mesh (placeSeaStacks); the land under it (seaStackH) rises inside that body, 1 m short of its rim
     and 12% of its height under its cap, so a swimmer or a ship meets rock and the 4 m terrain grid never shows its cone through the stone.
     Cached by square; a square read while the cells are being made (cliffSites null) is not cached. -> h */
  const STACK_G=140,SEA_STACKS=new Map();
  function seaStackAt(gi,gj){const k=gi+','+gj;if(SEA_STACKS.has(k))return SEA_STACKS.get(k);
    let S=0;
    if(hash01(gi,gj,61)<.6)for(let n=0;n<3;n++){const x=(gi+.2+.6*hash01(gi+n*977,gj,62))*STACK_G,z=(gj+.2+.6*hash01(gi,gj+n*977,63))*STACK_G; /* S2896: three spots tried, the one nearest the brink kept */
      const L=cliffSites(x,z);if(!L)return 0;
      if(L.on){const kf=SEA_F,ki=SEA_ISL;let f=1,isl=1;
        try{const c=cellOf(x,z),cl=getCell(c[0],c[1]);seaBare(x,z,cl?cl.islets:null);f=SEA_F;isl=SEA_ISL;}finally{SEA_F=kf;SEA_ISL=ki;}
        let w=(f>.36&&f<.475&&isl>=1)?sstep(.2,.32,fbm(x,z,900,SEED+90,2)):0;
        const D=L.d;for(let q=0;w>0&&q<D.length;q+=3){const dx=x-D[q],dz=z-D[q+1],R=D[q+2];if(dx*dx+dz*dz<R*R)w*=sstep(R-120,R,Math.hypot(dx,dz));}
        if(w>.5&&(!S||f>S.f)){const a=hash01(gi,gj,64),b=hash01(gi,gj,65);S={x,z,r:6+8*a,H:26+30*b*(.6+.4*a),f};}}}
    if(S)S.sats=seaStackSats(gi,gj,S);
    SEA_STACKS.set(k,S);return S;}
  /* S2896 — the stacks crowded under the brink (P10b's *Coastal Cliffs*, OG-147: low rocks and lesser stacks scattered in the water between
     the stacks and the cliff's foot; the critic's gatelands-coast, "the stacks stand in a row rather than crowded under the brink"). Each
     stack keeps 3 to 6 lesser rocks: seven in ten on its landward side (up seaBare's f), 3–29 m past its rim, the rest round it 3–17 m;
     2.5–7 m in radius, 4–30 m tall, most of them low. Each stays in the stack's square with its reach, in the sea (f under .484), and clear of
     the others. They are stacks without a keep, drawn in the stack's mesh, raised in the land as it is and walled as it is. -> [rock] */
  function seaFAt(x,z){const kf=SEA_F,ki=SEA_ISL;try{const c=cellOf(x,z),cl=getCell(c[0],c[1]);seaBare(x,z,cl?cl.islets:null);return SEA_F;}finally{SEA_F=kf;SEA_ISL=ki;}}
  function seaStackSats(gi,gj,S){
    const gx=seaFAt(S.x+20,S.z)-seaFAt(S.x-20,S.z),gz=seaFAt(S.x,S.z+20)-seaFAt(S.x,S.z-20),la=Math.atan2(gx,gz),n=3+Math.floor(4*hash01(gi,gj,71)),L=[];
    for(let k=0;k<n;k++){const h=s=>hash01(gi*7+k*131,gj*13-k*71,s),land=h(72)<.7,a=land?la+(h(73)-.5)*2.4:h(73)*6.2832,d=S.r+3+(land?26:14)*h(74);
      const r=2.5+4.5*h(75),x=S.x+Math.sin(a)*d,z=S.z+Math.cos(a)*d,m=r*1.3+8;
      if(x-m<gi*STACK_G||x+m>(gi+1)*STACK_G||z-m<gj*STACK_G||z+m>(gj+1)*STACK_G)continue;
      if(L.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r+2))continue;
      const f=seaFAt(x,z);if(f>.484)continue;
      L.push({x,z,r,H:4+26*Math.pow(h(76),1.3),f,keep:0,sat:1});}
    return L;}
  /* S2878 — the sea keep (P10b's *Coastal Cliffs*, OG-147: a keep on a crag standing in the sea under the cliffs; the critic's gatelands-coast,
     "no keep on a stack"). A stack holds one when it is the nearest the brink (seaBare's f, highest) of every stack within five squares
     (700 m) each way, so keeps stand at least 700 m apart along a cliffed coast, each on the stack crowded closest under its cliff. That stack
     is a crag: 15 m in radius or more, no lean, its sides falling steep to a flat top 95% of its height up, and on it the Gatelands' tower house
     bare (PKIT.places.towerhouse, o.bare: the tower alone; Michael's A on #401), its door turned to the land. Decided once every square round it
     has been read outside the cells' making (a square read then is not cached, and neither is this). -> the stack, its .keep set, or 0 */
  const SEA_KEEP_R=15,SEA_KEEP_N=5;
  function seaStackKeep(gi,gj){const S=seaStackAt(gi,gj);if(!S||S.keep!==undefined)return S;
    let win=true;
    for(let j=gj-SEA_KEEP_N;j<=gj+SEA_KEEP_N;j++)for(let i=gi-SEA_KEEP_N;i<=gi+SEA_KEEP_N;i++){if(i===gi&&j===gj)continue;
      const T=seaStackAt(i,j);if(!SEA_STACKS.has(i+','+j))return S;if(T&&T.f>S.f)win=false;}
    S.keep=win?1:0;
    if(win){S.r=Math.max(S.r,SEA_KEEP_R);if(S.sats)S.sats=S.sats.filter(T=>Math.hypot(T.x-S.x,T.z-S.z)>S.r+T.r+2); /* S2896: no rock inside the crag */S.H=Math.max(S.H,30);S.lx=0;S.lz=0;
      let best=-1e9;for(let q=0;q<16;q++){const a=q/16*6.2832,h=rawH(S.x+Math.sin(a)*70,S.z+Math.cos(a)*70);if(h>best){best=h;S.ry=a;}}} /* the door (+z) to the highest ground 70 m off: the land */
    return S;}
  function seaStackH(x,z,h){const S=seaStackKeep(Math.floor(x/STACK_G),Math.floor(z/STACK_G));if(!S)return h;
    h=seaStackH1(S,x,z,h);if(S.sats)for(const T of S.sats)h=seaStackH1(T,x,z,h);return h;}
  function seaStackH1(S,x,z,h){
    const dx=x-S.x,dz=z-S.z;if(dx*dx+dz*dz>(S.r*1.3+8)*(S.r*1.3+8))return h;
    const d=Math.hypot(dx,dz)/(1+.55*(fbm(x,z,22,SEED+92,2)-.5));
    const s=sstep(S.r-1,S.r-8,d);if(s<=0)return h;
    return h+(Math.max(h,seaStackTop(S,x,z,d)-.12*S.H)-h)*s;}
  function seaStackTop(S,x,z,d){return S.H*(.9+.1*fbm(x,z,9,SEED+93,2))-S.H*.08*Math.min(1,d/S.r);}
  /* S2868 — the stacks' bodies. The terrain's 4 m grid draws a pillar 12–28 m across as a cone, and the far sheet (16–32 m a vertex) not at
     all, so a stack is a mesh, one per cell that has any (one draw): nine sides, five rings (the sea floor, the waterline, then 38%, 72% and the
     top of its height), each ring narrower than the one under it and jittered, faceted, the cliff's limestone with a darker wet foot, and
     a cap of the stack's own ground colour; colours cut as the far sheet's are. 81 triangles a stack. S2871: six rings tapering to 58% at the top, a lean and a ragged crown, the stone lifted toward a lit blue: 99 triangles. Two crossed boxes in STATIC_SOL keep
     you off the land inside it. Tracked by the cell, as its other statics and solids. -> the mesh, or null */
  function placeSeaStacks(c){
    const x0=c.ox,z0=c.oz,L=[];
    for(let j=Math.floor(z0/STACK_G);j<=Math.floor((z0+SIZE)/STACK_G);j++)for(let i=Math.floor(x0/STACK_G);i<=Math.floor((x0+SIZE)/STACK_G);i++){
      const S=seaStackKeep(i,j);if(S&&S.x>=x0&&S.x<x0+SIZE&&S.z>=z0&&S.z<z0+SIZE){L.push(S);if(S.sats)L.push(...S.sats);}} /* S2896: and its lesser rocks */
    if(!L.length)return null;
    const N=9,P=[],C=[],I=[],col=new THREE.Color(),cut=cc=>{if(window.OG_LOOK==='new'&&typeof LAND!=='undefined'){const l=cc.r*.299+cc.g*.587+cc.b*.114,k=LAND.k.value.x;cc.multiplyScalar(k+(.82-k)*sstep(.5,.78,l));}else cc.multiplyScalar(.72);return cc;};
    const put=(x,y,z,cc)=>{P.push(x,y,z);C.push(cc.r,cc.g,cc.b);return P.length/3-1;};
    const KEEP_RING=[[-10,1.3,0],[0,1.14,1],[.3,1.04,2],[.6,.97,2],[.85,.92,2],[1,.88,2]]; /* S2878 — a keep's crag: steep, no spire, a flat top */
    const RING=[[-10,1.3,0],[0,1.14,1],[.3,1.02,2],[.58,.86,2],[.82,.7,2],[1,.58,2]]; /* the stack's rings: [height (-10 m, the waterline, then a part of its top), radius ×, colour: 0 the sea floor, 1 the wet foot, 2 the stone]; S2871: six, tapering to a spire's 58% (was a drum's 90%) */
    const ROCK_RING=[[-10,1.3,0],[0,1.15,1],[.35,1.06,2],[.65,.92,2],[.88,.72,2],[1,.45,2]]; /* S2896 — a low rock: a worn hump, not a spire */
    for(const S of L){
      for(const q of [0,Math.PI/4])STATIC_SOL.push({cx:S.x,cz:S.z,rx:S.r*.75,rz:S.r*.75,c:Math.cos(q),s:Math.sin(q),seaStack:1}); /* two boxes crossed, an octagon about its body: no walking up the land inside it */
      if(S.lx===undefined){const la=hash01(Math.round(S.x),Math.round(S.z),69)*Math.PI*2,lm=S.r*.25*hash01(Math.round(S.z),Math.round(S.x),70);S.lx=Math.cos(la)*lm;S.lz=Math.sin(la)*lm;} /* S2871: a lean, up to a quarter of its radius at the top, growing as the square of the height */
      const KP=S.keep===1,RG=KP?KEEP_RING:S.sat&&S.H<12?ROCK_RING:RING,Y=S.H*.95,ctr=KP?Y:seaStackTop(S,S.x,S.z,0)*1.04,R=[];
      for(let a=0;a<N;a++){const th=a/N*Math.PI*2+S.r,co=Math.cos(th),sn=Math.sin(th),rho=S.r*(1+.55*(fbm(S.x+co*S.r,S.z+sn*S.r,22,SEED+92,2)-.5)),ty=seaStackTop(S,S.x+co*rho,S.z+sn*rho,S.r);
        R.push(RG.map(([t,f,k],q)=>{const rr=rho*f*(1+(hash01(a+q*31,Math.round(S.x+S.z),67)-.5)*(KP?.12:.3)),y=t<=0?t:KP?Y*t:ty*t*(q===RG.length-1?.88+.24*hash01(a,Math.round(S.z),68):1),lt=Math.max(0,t)*t;
          if(k===0)col.copy(DEEP_C);else if(k===1)col.copy(STACK_FOOT_C);else col.copy(STACK_C).lerp(STACK_LIT_C,.35+.25*t).multiplyScalar(1.15+.4*hash01(q,Math.round(S.x)+a,66));
          return put(S.x+co*rr+S.lx*lt,y,S.z+sn*rr+S.lz*lt,cut(col));}));}
      groundColor(S.x,S.z,ctr,1,col);cut(col);const m=put(S.x+S.lx,ctr,S.z+S.lz,col),cap=[];
      for(let a=0;a<N;a++){const q=R[a][RG.length-1];cap.push(put(P[q*3],P[q*3+1],P[q*3+2],col));}
      for(let a=0;a<N;a++){const b=(a+1)%N;
        for(let q=0;q<RG.length-1;q++)I.push(R[a][q+1],R[b][q],R[a][q],R[a][q+1],R[b][q+1],R[b][q]);
        I.push(m,cap[b],cap[a]);}}
    let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
    geo.setIndex(I);geo=geo.toNonIndexed();geo.computeVertexNormals(); /* faceted, as cut stone: every face its own normal */
    const fm=new THREE.Mesh(geo,seaStackMat());fm.name='sea stacks';fm.userData.seaStacks=L.length;fm.castShadow=false;fm.receiveShadow=true;fm.onBeforeRender=seaStackSky;sc.add(fm);
    if(window.OG_LOOK==='new')try{placeStackSurf(L);}catch(e){console.warn('stack surf',e);}
    for(const S of L)if(S.keep===1)try{placeSeaKeep(S);}catch(e){console.warn('sea keep',e);}
    return fm;}
  /* S2897 — white water at the stacks' and the rocks' feet (P10b's *Coastal Cliffs*, OG-147: every rock in the panel's sea stands in surf; the
     critic's gatelands-coast). A ragged ring a stack or rock, laid 0.3 m over the sea (the swell's crests, ±0.36 m, wash over it): from its
     waterline (1.1 of its radius, under the stone) out 2.5–8 m by its size, 20 spokes whose reach (a quarter to 1.35 of it) is noise at 9 m round the rock, white at the stone
     and thinning to nothing by alpha (a four-part colour), its middle band broken by noise at 4 m. One mesh a cell, one shared lit material
     (so it darkens with the hour, as the water does) drawn after the water (renderOrder 1), no depth write; its opacity breathes .6–.85 on a
     5.7 s swell.
     The new look only. 80 triangles a ring. -> the mesh, or null */
  let STACK_SURF_MAT=null;
  function placeStackSurf(L){
    if(!L.length)return null;
    const m=new THREE.Mesh(stackSurfGeo(L,S=>Math.min(8,2.5+S.r*.45),20),stackSurfMat());m.name='stack surf';m.renderOrder=1;m.castShadow=false;m.receiveShadow=false;
    m.onBeforeRender=stackSurfBreathe;sc.add(m);return m;}
  function stackSurfMat(){if(!STACK_SURF_MAT){STACK_SURF_MAT=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.75});STACK_SURF_MAT.name='stack surf';}return STACK_SURF_MAT;}
  function stackSurfBreathe(){STACK_SURF_MAT.opacity=.725+.125*Math.sin(performance.now()*.0011);}
  /* S2979 — S2897's rings as one geometry: L the rocks ({x,z,r}), reachOf(S) how far out the white runs, N spokes a ring */
  function stackSurfGeo(L,reachOf,N){
    const P=[],C=[],I=[];
    for(const S of L){const r0=S.r*1.1,reach=reachOf(S),b=P.length/3;
      for(let a=0;a<N;a++){const th=a/N*Math.PI*2+S.r,co=Math.cos(th),sn=Math.sin(th),ex=S.x+co*(r0+reach),ez=S.z+sn*(r0+reach),h=fbm(ex,ez,9,SEED+81,2),w=reach*(.25+1.1*h),m=fbm(ex,ez,4,SEED+82,1);
        const R=[[r0,.8],[r0+w*.4,.05+.6*m*m],[r0+w,0]];
        for(const [rr,al] of R){P.push(S.x+co*rr,SEA_Y+.3,S.z+sn*rr);C.push(.9,.95,1,al);}}
      for(let a=0;a<N;a++){const q=(a+1)%N;for(let k=0;k<2;k++){const A=b+a*3+k,B=b+q*3+k;I.push(A,B+1,A+1,A,B,B+1);}}}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,4));geo.setIndex(I);geo.computeVertexNormals();
    return geo;}
  /* S2951 — surf along the shore (P10b's *Coastal Cliffs*, OG-147: white water breaks along the cliffs' foot as round the rocks; S2897's
     *Needs eyes*, "the cliff's own foot has no surf: the waterline along the wall is clean"). On the new look, a near chunk on the Gatelands'
     shore traces its waterline on its own height grid (the vertices it was just built from: no sampling), square by square, and lays a ragged
     strip on the sea's side of it in S2897's surf material: from 0.8 m under the land out 1–13 m, wider and whiter where the land climbs
     steeply from the water (a cliff's foot) than on a strand, by noise at 9 m along the shore, white at the land (broken by noise at 5 m) and gone by alpha. Laid 0.3 m
     over the sea, so on a strand it washes the sand up to where the sand rises past it. Every value is read at the point, so two squares (or
     two chunks) meeting on a crossing lay the same edge. None within a port's pad and 90 m (its quay's walls), none on the other islands.
     One mesh a chunk on the shore, about six triangles a metre of 4 m of waterline; rebuilt when the chunk's heights are, disposed with it.
     -> the mesh, or null */
  function shoreSurf(ch){
    if(ch.surf){ch.group.remove(ch.surf);ch.surf.geometry.dispose();ch.surf=null;}
    if(window.OG_LOOK!=='new')return null;
    const ox=ch.cx*CHUNK,oz=ch.cz*CHUNK,mx=ox+CHUNK/2,mz=oz+CHUNK/2;if(shoreIsleAt(mx,mz)!=='gatelands')return null;
    if(calmAt(mx,mz)||calmAt(ox,oz)||calmAt(ox+CHUNK,oz)||calmAt(ox,oz+CHUNK)||calmAt(ox+CHUNK,oz+CHUNK))return null; /* S3005 — no surf on a fen's still water */
    const pa=ch.terrain.attributes.position,sg=ch.segs||SEGS,n=sg+1,st=CHUNK/sg,H=new Float32Array(n*n);let lo=1e9,hi=-1e9;
    for(let i=0;i<pa.count;i++){const gx=Math.round((pa.getX(i)+CHUNK/2)/st),gz=Math.round((pa.getZ(i)+CHUNK/2)/st);const v=pa.getY(i)-SEA_Y;H[gz*n+gx]=v;if(v<lo)lo=v;if(v>hi)hi=v;}
    if(lo>=0||hi<=0)return null;
    {const [ci,cj]=cellOf(mx,mz);for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);if(!c)continue;
      for(const t of c.sites)if((t.kind==='port'||t.shore)&&Math.hypot(t.x-mx,t.z-mz)<(t.pad||70)+90+CHUNK*.71)return null;}}
    const hAt=(x,z)=>{const u=Math.max(0,Math.min(sg-1e-4,(x-ox)/st)),v=Math.max(0,Math.min(sg-1e-4,(z-oz)/st)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
      return (H[j*n+i]*(1-a)+H[j*n+i+1]*a)*(1-b)+(H[(j+1)*n+i]*(1-a)+H[(j+1)*n+i+1]*a)*b;};
    const edge=(x,z)=>{let gx=hAt(x+2,z)-hAt(x-2,z),gz=hAt(x,z+2)-hAt(x,z-2);const g=Math.hypot(gx,gz)||1;gx/=g;gz/=g; /* the seaward way: downhill */
      const steep=sstep(.25,.9,g/4),k=fbm(x,z,9,SEED+83,2),w=(2+7*steep)*(.35+1.1*k),m=fbm(x,z,4,SEED+84,1),wh=(.55+.4*steep)*(.45+.75*fbm(x,z,5,SEED+85,2));
      return [[x+gx*.8,z+gz*.8,wh],[x-gx*w*.4,z-gz*w*.4,(.05+.6*m*m)*wh],[x-gx*w,z-gz*w,0]];};
    const P=[],C=[],I=[],Y=SEA_Y+.3,memo=new Map(),vtx=(x,z)=>{const key=x.toFixed(2)+','+z.toFixed(2);let r=memo.get(key);if(r)return r;
      r=edge(x,z).map(([ex,ez,al])=>{P.push(ex,Y,ez);C.push(.9,.95,1,al);return P.length/3-1;});memo.set(key,r);return r;};
    const cross=(i0,j0,i1,j1)=>{const a=H[j0*n+i0],b=H[j1*n+i1],t=a/(a-b);return vtx(ox+(i0+(i1-i0)*t)*st,oz+(j0+(j1-j0)*t)*st);};
    const seg=(A,B)=>{for(let k=0;k<2;k++){const a=A[k],b=B[k],c=A[k+1],d=B[k+1];I.push(a,b,d,a,d,c);}};
    for(let j=0;j<sg;j++)for(let i=0;i<sg;i++){const h0=H[j*n+i],h1=H[j*n+i+1],h2=H[(j+1)*n+i+1],h3=H[(j+1)*n+i],q=(h0>0?1:0)|(h1>0?2:0)|(h2>0?4:0)|(h3>0?8:0);if(q===0||q===15)continue;
      const E=[];if((h0>0)!==(h1>0))E.push(cross(i,j,i+1,j));if((h1>0)!==(h2>0))E.push(cross(i+1,j,i+1,j+1));if((h2>0)!==(h3>0))E.push(cross(i+1,j+1,i,j+1));if((h3>0)!==(h0>0))E.push(cross(i,j+1,i,j));
      if(E.length===2)seg(E[0],E[1]);else if(E.length===4){seg(E[0],E[1]);seg(E[2],E[3]);}}
    if(!I.length)return null;
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cy=(P[c]-P[a])*(P[b+2]-P[a+2])-(P[c+2]-P[a+2])*(P[b]-P[a]);if(cy<0){const s=I[t+1];I[t+1]=I[t+2];I[t+2]=s;}} /* every triangle faces up */
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,4));geo.setIndex(I);
    const nr=new Float32Array(P.length);for(let i=1;i<nr.length;i+=3)nr[i]=1;geo.setAttribute('normal',new THREE.BufferAttribute(nr,3));geo.computeBoundingSphere();
    if(!STACK_SURF_MAT){STACK_SURF_MAT=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.75});STACK_SURF_MAT.name='stack surf';}
    const m=new THREE.Mesh(geo,STACK_SURF_MAT);m.name='shore surf';m.renderOrder=1;m.castShadow=false;m.receiveShadow=false;
    m.onBeforeRender=()=>{STACK_SURF_MAT.opacity=.725+.125*Math.sin(performance.now()*.0011);};ch.group.add(m);ch.surf=m;return m;}
  /* S2891 — the stacks' shaded faces read near black where P10b's Coastal Cliffs (OG-147) lights them blue from the sky: a faceted pillar has
     half its faces from the sun, and the hemisphere alone leaves them at a tenth of the lit side. The stacks get VC_MAT's twin (the same
     program) whose emissive is the hour's hemisphere sky × its intensity × SEA_STACK_SKY, set per frame by the mesh before it draws, so the
     floor follows the day and is gone at night with the hemisphere's own fall. -> the shared material */
  let SEA_STACK_MAT=null;const SEA_STACK_SKY=.22;
  function seaStackMat(){if(SEA_STACK_MAT)return SEA_STACK_MAT;if(window.OG_LOOK!=='new')return VC_MAT;
    const m=new THREE.MeshLambertMaterial({vertexColors:true});m.name='sea stack stone';SEA_STACK_MAT=m;return m;}
  function seaStackSky(){const m=SEA_STACK_MAT;if(!m||!hemi)return;m.emissive.copy(hemi.color).multiplyScalar(hemi.intensity*SEA_STACK_SKY);}
  /* S2878 — the sea keep's body: the bare tower house on its crag's flat top (0.06 under it, as a ruin on its pad), its middle (0, -6 in the kit's
     frame) over the crag's, its door to the land; near, the kit as drawn, and past SEA_KEEP_LOD the kit's far copy (one draw on VC_MAT). No solids
     of its own (the crag's keep you off it) and no record: nobody goes up. In SEA_KEEPS while its cell stands. -> the LOD */
  const SEA_KEEPS=[],SEA_KEEP_LOD=420;
  function placeSeaKeep(S){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.towerhouse)return null;
    const id=`seakeep_${Math.round(S.x)}_${Math.round(S.z)}`,A=PKIT.places.towerhouse({key:id,bare:true}),g=A.group;g.name='sea keep near';g.userData.noBake=true;
    const lo=A.far.map(([fg,col])=>[fg,new THREE.Matrix4(),new THREE.Color(col)]),far=new THREE.Mesh(mergeGeos(lo),VC_MAT);lo.forEach(([fg])=>fg.dispose());far.name='sea keep far';far.castShadow=true;far.receiveShadow=true;
    const LD=new THREE.LOD();LD.name='sea keep';LD.position.set(S.x+6*Math.sin(S.ry),S.H*.95-.06,S.z+6*Math.cos(S.ry));LD.rotation.y=S.ry;LD.addLevel(g,0);LD.addLevel(far,SEA_KEEP_LOD,.05);sc.add(LD);
    for(let i=SEA_KEEPS.length-1;i>=0;i--)if(SEA_KEEPS[i].id===id||!SEA_KEEPS[i].group.parent)SEA_KEEPS.splice(i,1);
    SEA_KEEPS.push({id,x:S.x,z:S.z,y:S.H*.95,r:S.r,ry:S.ry,group:LD,tris:A.tris,draws:A.draws,farTris:Math.round(far.geometry.attributes.position.count/3)});return LD;}
  // S1758 — the land keyed by place. landH reads the live REGIONS and PEAKS and rawH the INLETS: the loaded cells' only, so a height far
  // from the player depended on what had loaded (S1752: wreck beds 2.91 m apart between two boots). withPlace(x,z,fn) runs fn with those
  // three lists holding the 3×3 cells round the point's own cell (getCell), which is exactly what is loaded when the player stands in that
  // cell: a region reaches at most 540 m past its cell and a peak less, so nothing farther counts, and with no field over the point the
  // nearest of the nine wins, as it does in play. The lists are given back after. placeH is rawH so (no stamps, no roads: those also
  // hang on what has loaded), and its sea is the bare sea, as the routing's is: seaAt's pull of a loaded site's pad is left out (PLACE.on). For a walk over the whole world; never while a cell is being made (getCell), never per frame.
  const PLACE={on:0};
  function withPlace(x,z,fn){
    const [ci,cj]=cellOf(x,z),keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()];
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;PLACE.on++;
    try{for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);if(!c)continue;
        (c.regions||[]).forEach(q=>REGIONS.push(q));(c.peaks||[]).forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));}
      return fn();}
    finally{PLACE.on--;REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
  }
  function placeH(x,z){return withPlace(x,z,()=>rawH(x,z));}
  const STAMPS=[]; // {id,x,z,r,blend,y}
  function addStamp(s){
    if(s.y==null)s.y=landH(s.x,s.z);
    if(s.blend==null)s.blend=Math.max(10,s.r*.6);
    if(!s.cell)s.cell=cellKey(...cellOf(s.x,s.z));
    STAMPS.push(s);sgAdd(s);return s;
  }
  function stampAt(x,z){ // stamp whose core radius contains the point, or null
    const arr=stampsNear(x,z);
    for(let i=0;i<arr.length;i++){const s=arr[i];if(s.kind!=='graze'&&!s.off&&Math.hypot(x-s.x,z-s.z)<s.r&&(!s.inside||s.inside(x,z))&&!(s.wild&&s.wild(x,z)))return s;} /* S3005 — a wild stamp of a height (the Wildbloom Fens' easing) is no stamp where wild() says: the scatter and the grass go on over it */
    return null;
  }
  /* S3005 — calm water: inside a calm stamp (the Wildbloom Fens) no surf is laid and no shore rock stands. -> true inside one */
  function calmAt(x,z){const arr=stampsNear(x,z);for(let i=0;i<arr.length;i++){const s=arr[i];if(s.calm&&!s.off&&Math.hypot(x-s.x,z-s.z)<s.r&&(!s.inside||s.inside(x,z)))return true;}return false;}
  /* S2088 — a grazed stamp (kind 'graze', noFlat) is no stamp to the ground, the grass or anything that asks stampAt: it only thins the trees
     the scatter would stand in it (the shepherd's pasture). -> true inside one */
  function grazeAt(x,z){const arr=stampsNear(x,z);for(let i=0;i<arr.length;i++){const s=arr[i];if(s.kind==='graze'&&Math.hypot(x-s.x,z-s.z)<s.r)return true;}return false;}
  // baseH: land + stamp pads. worldH: baseH + road bed. Roads are built
  // after stamps, so a road crossing a site pad sits at pad height.
  function baseH(x,z){
    let h=rawH(x,z);
    const arr=stampsNear(x,z);
    for(let i=0;i<arr.length;i++){
      const s=arr[i];if(s.noFlat||s.off)continue; /* S433 — a stamp that only clears the scatter (a river quay's bank); S2491 — one switched off while the ground it covers is read as it was */
      if(s.inside&&!s.inside(x,z))continue; /* S2491 — a stamp of a shape: within its r it holds only where inside() says (the Forgotten Aqueducts' hole and halls), sunk to its y outright */
      if(s.fn){h=s.fn(x,z,h);continue;} /* S2524 — a stamp of a height (the Frostborn Vault's gorge and cliff): within its shape the ground is fn of the ground as it was there; fn meets it at the shape's edge */
      const dx=x-s.x,dz=z-s.z;
      const R=s.r+s.blend;
      if(dx>R||dx<-R||dz>R||dz<-R)continue;
      const d=Math.hypot(dx,dz);
      if(d>=R)continue;
      const t=d<=s.r?1:1-(d-s.r)/s.blend;
      const e=t*t*(3-2*t);
      h=h*(1-e)+s.y*e;
    }
    return h;
  }
  /* S2793 (fable/terraced-towns; Michael's C on #2110, and his note of 27 Nov: "terraced areas and stairs instead of flat paths") — a town
     on terraces. On the new look a site may stand on a stack of level bands instead of one pad: rows across the slope, each band a street
     with its two rows of lots, its edge a retaining wall, the climbing streets taking each wall by a flight of stairs. The bands run across
     U, the way uphill, which is one of the world's axes (a port's is away from its sea edge, shoreDir's), so every edge lies on a line of the
     terrain's vertices: the chunks under a terraced town are drawn 2 m a vertex (TERR.SEGS), and an edge's bank is exactly one of their quads.
     A spec (terrSpec) is made once per site from its id and its place alone, so it is the same whatever loaded first:
       - s, v: a point's distance along U and across it from the site's middle; the streets across the slope at s = sO + m·G, the climbing
         streets at v = m·G (the generator lays its grid on these, genSettlement);
       - E[k]: the k-th edge, half a block above a street (sO + G/2 + m·G), on the 2 m grid; y[k]: the band's level above it, rise a band;
       - the bank: the last WALL metres below an edge ramp from the band below to the band above (the retaining wall stands over it, its face
         at E-WALL); where a climbing street meets an edge, its stair: the ground ramps over the stair's run, from E-run to E, 2.8 m wide;
       - inside the core (R) the ground is the stack; over the next B metres it eases into the hillside (terrHill), a smooth slope through the
         bands' middles that runs on up behind the top row and dies away into the land round it.
     -> null where the site stands on one pad, as before. */
  const TERR={G:28,WALL:2,STAIR_HW:1.4,SEGS:32,HILL:.16};
  /* while on, the ground is read as drawn: a terraced town's stairs are the walked ground's (worldH), never the terrain's vertices, which
     would heap the land in a ridge 2 m either side of each flight. buildChunk, refreshChunkTerrain and meshH read the ground so */
  const TERR_DRAW={on:0};
  /* S2797 (Michael's B on #2180: "the land, plus a seeded share raised onto a hill") — which sites climb, and how:
       - a port, on every island, climbs from its quay up a made hill behind it (U away from its sea edge). Aurenne's as #2110 drew them
         (3 or 4 bands of 3–4.4 m); the other islands' 2 to 4 bands of 1.5–4 m;
       - a town, city or village whose ground slopes climbs by it: U the world axis its land rises along most, the rise a band the land's own
         over one block (×0.85–1.15 by the roll), 1 to 5 m; as many bands as the pad holds, the stack centred on the ground at its middle, so
         it cuts into the high side and builds up the low one about as much (`kind:'land'`, no made hill behind it);
       - besides those, one town or city in three and one village in five is rolled onto a made hill as the ports are: 2 to 4 bands of
         1.5–4 m, the lowest on the land at its middle (`kind:'hill'`);
       - Dunmore and the authored towns (the home cell's), islets, forts and the rest stay on one pad, as before.
     The rolls come from the site's id, the slope from landH at four points of its pad, so the stack is the same whatever loaded first. */
  const TERR_KINDS={town:1,city:1,village:1};
  function terrSpec(t){
    if(window.OG_LOOK!=='new'||!t||t.pad<=0||!/^c\d+_\d+_s\d+$/.test(t.id||''))return null;
    const port=t.kind==='port';if(!port&&!TERR_KINDS[t.kind])return null;
    if(!port&&SITES.some(o=>o!==t&&o.cell===t.cell&&o.pad>0&&o.kind!=='portal'&&Math.hypot(o.x-t.x,o.z-t.z)<t.pad+o.pad))return null; /* a town whose pad overlaps another site's stays on its pad: two stacks never cross (its cell's sites are all loaded with it) */
    let nat='';try{nat=nationKeyOf(...cellOf(t.x,t.z));}catch(e){return null;}
    const X=t.x,Z=t.z,G=TERR.G,R=t.pad-4,B=30;
    let ux,uz,rise,n,y0,kind,E0,r;
    if(port){
      let sd=null;try{sd=shoreDir(t);}catch(e){}if(!sd||(sd.dx&&sd.dz))return null;
      ux=-sd.dx;uz=-sd.dz;r=pRng(pHash(t.id+'|terraces'));kind='port';
      if(nat==='aurenne'){rise=+(3+r()*1.4).toFixed(2);n=r()<.35?3:4;} /* #2110 C: Aurenne's, as Session 2793 made them */
      else{rise=+(1.5+r()*2.5).toFixed(2);n=2+Math.floor(r()*3);}
      y0=Math.max(SEA_Y+1.3,Math.min(landH(X,Z),3.0));
      E0=G/2-2*G; /* the waterfront's two streets on the quay's level; the first edge behind them */
    }else{
      const q=t.pad*.8,hx=landH(X+q,Z)-landH(X-q,Z),hz=landH(X,Z+q)-landH(X,Z-q),hc=landH(X,Z);
      if(Math.abs(hx)>=Math.abs(hz)){ux=hx>=0?1:-1;uz=0;}else{ux=0;uz=hz>=0?1:-1;}
      const span=Math.max(Math.abs(hx),Math.abs(hz)),fit=Math.max(0,Math.floor(2*(R-G/2)/G)+1);
      r=pRng(pHash(t.id+'|terraces'));const roll=r(),vary=.85+r()*.3,hr=r(),hn=r();
      const lr=span/(2*q)*G*vary; /* the land's rise over one block */
      if(lr>=1&&fit>=1){kind='land';rise=+Math.min(5,lr).toFixed(2);n=Math.min(fit,5);}
      else if(roll<(t.kind==='village'?.2:1/3)&&fit>=1){kind='hill';rise=+(1.5+hr*2.5).toFixed(2);n=Math.min(fit,2+Math.floor(hn*3));}
      else return null;
      E0=-(n-1)/2*G;
      y0=kind==='land'?hc+rise*(E0/G-.5):hc;y0=Math.max(SEA_Y+1.6,y0);
    }
    const w0=ux?X:Z,u1=ux||uz; /* along U the world's coordinate is x (or z), and U is +1 or -1 of it */
    const target=2*Math.round((w0+u1*E0)/2),e0=u1*(target-w0); /* the first edge on the 2 m grid, and with it every edge */
    let sO=e0-G/2;sO-=G*Math.round(sO/G); /* the cross streets half a block below each edge (only sO mod G counts) */
    const vx=-uz,vz=ux,E=[],Y=[y0];for(let k=0;k<n;k++){E.push(e0+k*G);Y.push(y0+rise*(k+1));}
    const r0=port?t.pad*.72:t.pad,b0=port?t.pad*.3:Math.max(30,t.pad*.7);
    return {id:t.id,kind,X,Z,ux,uz,vx,vz,G,sO:+sO.toFixed(3),rise,n,E,Y,y0,top:Y[n],R,B,r0,b0,more:kind==='land'?0:kind==='hill'?8:14,fade:kind==='port'?null:[40,160],run:Math.max(4.4,+(rise/.62).toFixed(1)),reach:R+B+(kind==='port'?260:160)};
  }
  function terrSV(T,x,z){const dx=x-T.X,dz=z-T.Z;return [dx*T.ux+dz*T.uz,dx*T.vx+dz*T.vz];}
  /* the band a point of the stack is on (0 the waterfront's), and its level: a bank or a stair between two bands reads -1 and its height */
  function terrBand(T,s){let k=0;while(k<T.n&&s>=T.E[k])k++;return k;}
  function terrLevel(T,s,v){
    for(let k=0;k<T.n;k++){const E=T.E[k],a=T.Y[k],b=T.Y[k+1];
      if(s>=E||s<E-T.run)continue;
      if(!TERR_DRAW.on&&Math.abs(v-Math.round(v/T.G)*T.G)<TERR.STAIR_HW)return a+(b-a)*(s-(E-T.run))/T.run; /* a climbing street's stair: walked, not drawn (the stair's own mesh is the drawing) */
      if(s>=E-TERR.WALL)return a+(b-a)*(s-(E-TERR.WALL))/TERR.WALL; /* the bank under the wall */
    }
    return T.Y[terrBand(T,s)];
  }
  function terrHill(T,s,v){
    const c=Math.max(0,Math.min(T.n,(s-T.E[0]+T.G/2)/T.G))*T.rise,top=T.E[T.n-1]+T.G/2;
    const more=Math.min(T.more==null?14:T.more,Math.max(0,s-top)*TERR.HILL),fade=1-sstep(top+(T.fade?T.fade[0]:60),top+(T.fade?T.fade[1]:260),s),wide=1-sstep(T.R*.8,T.R+140,Math.abs(v));
    return T.y0+(c+more)*fade*wide;
  }
  function terrFn(T){return (x,z,h)=>{const dx=x-T.X,dz=z-T.Z;if(dx>T.reach||dx<-T.reach||dz>T.reach||dz<-T.reach)return h;
    const d=Math.hypot(dx,dz);let old=h;if(d<T.r0+T.b0){const t=d<=T.r0?1:1-(d-T.r0)/T.b0,e=t*t*(3-2*t);old=h*(1-e)+T.y0*e;} /* the port's one pad, as it was: kept seaward */
    const [s,v]=terrSV(T,x,z),up=sstep(T.E[0]-T.G,T.E[0],s);if(up<=0)return old;
    const hill=h+Math.max(0,terrHill(T,s,v)-h)*sstep(SEA_Y-1.5,SEA_Y+1.2,h); /* the hill rises from the land, never out of the sea */let nw=hill;if(d<T.R+T.B){const t=d<=T.R?1:1-(d-T.R)/T.B,e=t*t*(3-2*t);nw=hill*(1-e)+terrLevel(T,s,v)*e;}
    return old*(1-up)+nw*up;};}
  /* the terraced site whose stack (core and ease) holds a point, or null; terrChunkSegs: the chunk's vertices, 2 m under a terraced town */
  const TERR_SITES=[];
  function terrAt(x,z){for(const T of TERR_SITES){if(Math.hypot(x-T.X,z-T.Z)<T.R+T.B)return T;}return null;}
  function terrChunkSegs(cx,cz){const x0=cx*CHUNK,z0=cz*CHUNK;for(const T of TERR_SITES){const R=T.R+T.B+4;if(T.X+R>x0&&T.X-R<x0+CHUNK&&T.Z+R>z0&&T.Z-R<z0+CHUNK)return TERR.SEGS;}return SEGS;}
  const ROAD_HALF=2.6,ROAD_BLEND=9.5;
  // v80 S132 — F8: a survey of everything built within 60u, written to the log, so a playtest can say what is actually there
  function devSurvey(){const lines=[];const R=60;
    for(const S of SETTLE.values()){const d=Math.hypot(S.site.x-px,S.site.z-pz);if(d>R+ (S.site.pad||30))continue;lines.push(`settlement ${S.site.id} (${S.site.kind}) at ${d.toFixed(0)}u — ${S.sol.length} solids, ${S.houses.length} houses, group of ${S.group.children.length}`);}
    const st=STATIC_SOL.filter(r=>Math.hypot(r.cx-px,r.cz-pz)<R);const big=st.filter(r=>Math.max(r.rx,r.rz)>=3);lines.push(`static solids within ${R}u: ${st.length} (${big.length} large: ${big.map(r=>`${(r.rx*2).toFixed(0)}×${(r.rz*2).toFixed(0)} at ${Math.hypot(r.cx-px,r.cz-pz).toFixed(0)}u`).join(', ')})`);
    const ks=STAMPS.filter(t=>String(t.id||'').startsWith('keep_')&&Math.hypot(t.x-px,t.z-pz)<R);lines.push(`keeps within ${R}u: ${ks.length}`);
    const ds=CELL_DOORS.filter(e=>{const p=dungeonWorldPos[e.seed];return p&&Math.hypot(p.x-px,p.z-pz)<R;});lines.push(`doors within ${R}u: ${ds.map(e=>`${e.canonicalName||e.seed} [${e.kind}]`).join(', ')||'none'}`);
    let meshes=0,tris=0,inst=0;sc.updateMatrixWorld(true);sc.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const c=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);if(Math.hypot(c.x-px,c.z-pz)>R)return;if(o.isInstancedMesh){inst++;return;}meshes++;tris+=g.index?g.index.count/3:g.attributes.position.count/3;});lines.push(`meshes centred within ${R}u: ${meshes} (${tris|0} triangles), instanced ${inst}`);
    if(typeof addLog==='function')lines.forEach(l=>addLog('🔎',l));showMsg('Survey written to the log (Character tab).','#c8b880');console.log('SURVEY\n'+lines.join('\n'));return lines;}
  function propH(x,z){const g=TERR_SITES.length?CHUNK/terrChunkSegs(Math.floor(x/CHUNK),Math.floor(z/CHUNK)):CHUNK/SEGS;const x0=Math.floor(x/g)*g,z0=Math.floor(z/g)*g;const u=(x-x0)/g,v=(z-z0)/g;const h00=worldH(x0,z0),h10=worldH(x0+g,z0),h01=worldH(x0,z0+g),h11=worldH(x0+g,z0+g);const bil=h00*(1-u)*(1-v)+h10*u*(1-v)+h01*(1-u)*v+h11*u*v;const tri=(u+v<1)?(h00+(h10-h00)*u+(h01-h00)*v):(h11+(h01-h11)*(1-u)+(h10-h11)*(1-v));return Math.max(worldH(x,z),bil,tri)+.06;}
  window.propH=propH;
  function meshH(x,z){if(TERR_SITES.length&&!TERR_DRAW.on){TERR_DRAW.on++;try{return meshH(x,z);}finally{TERR_DRAW.on--;}}const g=TERR_SITES.length?CHUNK/terrChunkSegs(Math.floor(x/CHUNK),Math.floor(z/CHUNK)):CHUNK/SEGS; /* S2793 — 2 m under a terraced town, read as drawn */const x0=Math.floor(x/g)*g,z0=Math.floor(z/g)*g;const u=(x-x0)/g,v=(z-z0)/g;const h00=worldH(x0,z0),h10=worldH(x0+g,z0),h01=worldH(x0,z0+g),h11=worldH(x0+g,z0+g);return (u+v<1)?(h00+(h10-h00)*u+(h01-h00)*v):(h11+(h01-h11)*(1-u)+(h10-h11)*(1-v));}
  // S2281 — a bridge down (bridgeFit, 82-world-structures.js): the gap under its fallen span, by the bridge's id, in its own frame (along
  // its axis z0 to z1, across within the road's blend). There the ground is the river's bed: the road's causeway is gone with the span.
  const BRIDGE_GAPS=new Map();
  function inBridgeGap(x,z){for(const G of BRIDGE_GAPS.values()){const dx=x-G.x,dz=z-G.z,u=dx*G.s+dz*G.c;if(u<G.z0||u>G.z1)continue;if(Math.abs(dx*G.c-dz*G.s)<ROAD_BLEND+.5)return true;}return false;}
  /* S2810 — how far a road's bed blends into the ground: ROAD_BLEND, but a terraced town's switchback (terrRoute, 82) 1.6 m past its edge */
  function roadBlendOf(ri){return ri&&ri.seg&&ri.seg.tr?ROAD_HALF+1.6:ROAD_BLEND;}
  function worldH(x,z){
  // v80 S132 — the height of the drawn ground: the chunk mesh is worldH sampled every 4u and interpolated, so between vertices it can sit above the analytic surface; small props sit on the drawn ground
    let h=baseH(x,z);
    if(BRIDGE_GAPS.size&&inBridgeGap(x,z))return h;
    const ri=roadInfo(x,z);
    if(ri){
      const t=1-sstep(ROAD_HALF,roadBlendOf(ri),ri.d);
      if(t>0)h=h*(1-t)+ri.y*t;
    }
    return h;
  }
  function slopeNormalY(x,z){
    const e=1.5;
    const hx=worldH(x+e,z)-worldH(x-e,z);
    const hz=worldH(x,z+e)-worldH(x,z-e);
    const len=Math.sqrt(hx*hx+hz*hz+(2*e)*(2*e));
    return (2*e)/len; // normal.y
  }

  // ── Ground colour ────────────────────────────────────────────────────
  const _tmpC=new THREE.Color(),_tmpC2=new THREE.Color();
  const _bioCol={};
  function biomeGround(b){
    if(_bioCol[b])return _bioCol[b];
    const p=BIOME_PROFILES[b]||BIOME_PROFILES.plains;
    const c=new THREE.Color(p.groundBase);
    // Lift the authored ground bases a touch — they were tuned for a
    // texture that darkened them; here vertex colour × detail map.
    c.multiplyScalar(1.25);
    _bioCol[b]=c;return c;
  }
  /* S2861 — a Gatelands sea cliff (coastCliff) is a blue-grey limestone, dark as P10b's Coastal Cliffs' faces are, not the inland crag's
     brown-grey: the land shader keeps a rock bluer than it is red under its strata (S2852). Below 70 m, within the cliffs' band of the shore */
  const CLIFF_SEA_C=new THREE.Color(0x3e4656),STACK_C=new THREE.Color(0x4a3d33),STACK_FOOT_C=new THREE.Color(0x2a2b24),STACK_LIT_C=new THREE.Color(0x9c7a56); /* S2871: the stacks' stone lifted toward P10b's lit blue (OG-147). S3034: the stacks the foreshore's umber (S3031) with a warm lit stone and a wet, weedy foot, as the panel's crags; the shade's blue is the sky's (seaStackSky). CLIFF_SEA_C stays the cliff's vertex colour, which the land shader reads as the mark of a sea cliff and turns to the same umber */
  function seaCliffRock(x,z,h){if(h>70||h<-2)return false;seaBare(x,z,null);if(SEA_F>.68)return false;return shoreIsleAt(x,z)==='gatelands';}
  const ALP_C=new THREE.Color(0x45484f),ROCK_C=new THREE.Color(0x6a655c),SNOW_C=new THREE.Color(0xd8dce0),SAND_C=new THREE.Color(0xb8ac88),ROCK_COLD_C=new THREE.Color(0x1a2030),ALP_COLD_C=new THREE.Color(0x2c3e70),DEEP_C=new THREE.Color(0x36485a);
  // S2714 — the shore by island (the Gatelands' coast against P10b's Coastal Cliffs and its regional palettes: the Gatelands moss and
  // soft blue with green-grey water, the Mark slate, Aurenne ochre with a turquoise sea). Every shore was one pale sand, which on the
  // new look keeps the pale ground's brightness: a Gatelands beach read white and its shallows Caribbean cyan through the water. Now
  // the Gatelands' shore is a grey-brown sand with shingle, the Mark's dark slate shingle, Aurenne's the pale sand as before; the
  // strand a metre either side of the waterline is wet and darker. Keyed by the point's own cell (as snowLineAt is), never by the
  // loaded regions, so a chunk laid after a far jump takes its own island's shore; the islands are apart, so no shore has a seam.
  const SHORE_C={gatelands:new THREE.Color(0x67645c),mark:new THREE.Color(0x4f5052),aurenne:SAND_C},SHINGLE_C=new THREE.Color(0x5a5650),_shC=new THREE.Color();
  function shoreIsleAt(x,z){let k='gatelands';try{const c=cellOf(x,z);k=nationKeyOf(c[0],c[1])||k;}catch(e){}return SHORE_C[k]?k:'gatelands';}
  function shoreColor(x,z,h){
    if(typeof LAND==='undefined'||!LAND.on)return SAND_C;
    const k=shoreIsleAt(x,z);_shC.copy(SHORE_C[k]);if(k==='aurenne')return _shC;
    const sh=_smoothNoise(x,z,SEED+21,6)*.7+_smoothNoise(x,z,SEED+22,1.8)*.3;
    _shC.lerp(SHINGLE_C,.55*sstep(.48,.68,sh));
    _shC.multiplyScalar(1-.22*sstep(1.6,.2,h));
    return _shC;}
  // S2718 — the sea's bed by island (the Gatelands' coast against P10b's Coastal Cliffs, after S2714). Under the waterline the shore's
  // sand ran on to -6 m before it reached the deep bed, and the water (opacity .8) showed it, so a gentle shelf a hundred metres wide
  // read as bright Caribbean shallows on the Gatelands' coast. On the new look the Gatelands' bed turns to a dark green-grey silt and
  // weed within 2.6 m of the surface and the Mark's to a darker slate; Aurenne keeps its pale sand and turquoise shallows, as before.
  const SEABED_C={gatelands:new THREE.Color(0x24302b),mark:new THREE.Color(0x1c2226)};
  function seabedColor(x,z){
    if(typeof LAND==='undefined'||!LAND.on)return null;
    return SEABED_C[shoreIsleAt(x,z)]||null;}
  // S2718 — the sea's body follows the island under the camera (one plane serves every sea), eased over a second or two so a crossing
  // between islands, out in open water, never snaps.
  const SEA_BODY={gatelands:[new THREE.Color(0x101c34),new THREE.Color(0x030a14)],mark:[new THREE.Color(0x101c34),new THREE.Color(0x030a14)],
    aurenne:[new THREE.Color(0x103c50),new THREE.Color(0x03141c)]};
  function seaBody(m,dt){const b=SEA_BODY[shoreIsleAt(px,pz)]||SEA_BODY.gatelands,k=dt>=5?1:Math.min(1,(dt||0)*2);
    m.color.lerp(b[0],k);m.emissive.lerp(b[1],k);}
  /* S3005 — the Wildbloom Fens' ground laid over the land's colour by its stamp's weight (wonderFenTint, js/82) */
  function groundColor(x,z,h,ny,out){groundColorLand(x,z,h,ny,out);if(typeof wonderFenTint==='function')wonderFenTint(x,z,h,out);if(typeof wonderVeilTint==='function')wonderVeilTint(x,z,h,out);return out;}
  function groundColorLand(x,z,h,ny,out){
    const ws=regionWeights(x,z);
    out.setRGB(0,0,0);
    for(const e of ws){if(e.w<=0)continue;const c=biomeGround(e.r.biome);out.r+=c.r*e.w;out.g+=c.g*e.w;out.b+=c.b*e.w;}
    if(dominantRegion(x,z).r.biome==='autumn'){const lit=_smoothNoise(x,z,SEED+14,2.2);_tmpC2.setHex(lit>.55?0xb85a24:0xc8902c);out.lerp(_tmpC2,.35*sstep(.4,.8,lit));} // leaf litter
    // Micro variation so a flat field isn't a flat colour.
    const v=(_smoothNoise(x,z,SEED+11,13)-.5)*.16+(_smoothNoise(x,z,SEED+12,3.5)-.5)*.08;
    out.r*=1+v;out.g*=1+v*.9;out.b*=1+v*.7;
    // Road verge: worn ground beside the ribbon.
    const ri=roadInfo(x,z);
    if(ri&&ri.d<ROAD_BLEND){_tmpC2.setHex(0x8a7a5a);out.lerp(_tmpC2,.35*(1-sstep(ROAD_HALF,ROAD_BLEND,ri.d)));}
    /* S2945 — a ring gate's court and way in: worn earth and grit, not a lawn (ringGateWorn, js/82; the new look's gates only) */
    if(typeof RING_GATES!=='undefined'&&RING_GATES.size){const gw=ringGateWorn(x,z);if(gw>0){const gn=_smoothNoise(x,z,SEED+62,2.3)*.7+_smoothNoise(x,z,SEED+63,9)*.3;_tmpC2.setHex(gn>.52?0x968e80:gn<.34?0x54483a:0x7a6850);out.lerp(_tmpC2,gw*.88);}}
    // S2705 — the Mark's low ground (the Mark upland's view against P10b's Snowy Peaks; the canon's "black moor"): in a cold cell the
    // moor is dark heather in patches with tawny dead grass between, not the Gatelands' brown, and old snow lies on the flat ground
    // under the snow line, in drifts that thin out 45 m below it. The Gatelands' and Aurenne's ground is unchanged.
    // S2819 (the critic's s2129: "the foreground is a purple-brown that reads as mud"): the heather is a cold blue-black (it was 2e272c,
    // a plum that the day's lilac light turned to mud), the dead grass a paler straw, and the old snow reaches 80 m under the line and
    // lies on up to two thirds of the flat ground near it, so the upland reads as P10b's Snowy Peaks: snow with dark ground and spires in it.
    const sl=snowLineAt(x,z),cold=sl<30;
    if(cold&&h>3.2){
      let mw=0;for(const e of ws)if(e.r.biome==='moor')mw+=e.w;
      if(mw>0){const hn2=_smoothNoise(x,z,SEED+18,17);_tmpC2.setHex(hn2>.52?0x23272d:0x7a6c50);out.lerp(_tmpC2,mw*(.6+.3*sstep(.3,.7,Math.abs(hn2-.52)*4)));
        /* S2927 — the critic's and S2914's "tawny dead-grass band across the middle distance" (mark-upland against P10b's Snowy Peaks,
           OG-147, whose low ground is snow with dark growth through it): old snow lies on the moor's flat dead grass at any height, so
           below the 80 m reach the heather alone breaks through (S2914's shader cuts its edge); steep ground and the heather keep theirs */
        const dg=mw*sstep(.5,.44,hn2)*sstep(.88,.97,ny);if(dg>0)out.lerp(SNOW_C,dg*.9);}
      const below=sstep(sl-80,sl-2,h);
      if(below>0){const t=1-.62*below,n=_smoothNoise(x,z,SEED+19,14)*.65+_smoothNoise(x,z,SEED+20,5)*.35;
        const lie=sstep(t,t+.08,n)*sstep(.86,.97,ny);
        if(lie>0)out.lerp(SNOW_C,lie*.9);}
    }
    // Steep = rock.
    const rock=sstep(.86,.62,ny);
    if(rock>0)out.lerp(cold?ROCK_COLD_C:seaCliffRock(x,z,h)?CLIFF_SEA_C:ROCK_C,rock); /* S2852 — on cold ground (the Mark) the rock is a blue-black slate, as P10b's Snowy Peaks' faces are: the brown-grey hazed to white at a fell's range */
    // High = snow / scree.
    // S2702 — the mountain shows its rock (the Mark upland's view against P10b's Snowy Peaks): over the line the turf gives way to
    // scree, steep faces shed the snow and windswept patches are scoured to a dusting, so a fell reads as snow over rock, not one
    // smooth white cone. The settled cover below (WX.cover) is unchanged.
    const hn=h+_smoothNoise(x,z,SEED+13,20)*8;
    const alp=sstep(sl-6,sl+14,hn);
    /* S2954 — over the Mark's snow line the scree is the cold slate's blue-grey, not the Gatelands' neutral: a fell's flanks were ALP_C over
       most of their height, mid-grey under the 13h sun (the mark-upland view looks away from it, so no face of Heifialos Fell is in shade),
       where P10b's Snowy Peaks (OG-147) has its mountains white snow over blue */
    if(alp>0){out.lerp(cold?ALP_COLD_C:ALP_C,alp*.8);
      const shed=sstep(cold?.86:.8,cold?.97:.95,ny+(_smoothNoise(x,z,SEED+15,9)-.5)*.16) /* S2852 — the Mark's crags shed their snow from a gentler face, so a fell is snow on ledges over dark rock */,scour=1-.88*sstep(.5,.64,_smoothNoise(x,z,SEED+16,30)*.7+_smoothNoise(x,z,SEED+17,11)*.3);
      const snow=sstep(sl,sl+20,hn)*shed*scour;
      if(snow>0)out.lerp(SNOW_C,snow);}
    // v80 S146 — snow that has settled. Flat ground holds it, steep ground sheds it, and it thickens
    // with altitude. Blended here so a chunk built during a snowfall looks like one recoloured by it.
    if(WX.cover>0&&h>SEA_Y+.4){
      const flat=Math.max(0,(ny-.70)/.30);
      const amt=Math.min(1,WX.cover*flat*(.72+.55*sstep(0,70,h)));
      if(amt>.01)out.lerp(SNOW_C,amt*.94);
    }
    // Shore = sand, then deep water bed.
    if(h<3.2){
      const sand=sstep(3.2,.6,h);out.lerp(shoreColor(x,z,h),sand);
      const bed=h<0?seabedColor(x,z):null;
      if(bed){out.lerp(bed,sstep(-.2,-2.6,h));return out;}
      if(h<-1.0)out.lerp(DEEP_C,sstep(-1.0,-6,h));
    }
    return out;
  }

  // ── Scene / rig state ────────────────────────────────────────────────
  let sc=null,sun=null,sunTarget=null,amb=null,hemi=null,skyDome=null,skyMat=null,water=null,farMesh=null;
  let terrainTex=null,terrainMat=null;
  const chunks=new Map(); // key -> {cx,cz,group,sol,terrain}
  const buildQueue=[];
  let lastCX=null,lastCZ=null;
  const STATIC_SOL=[]; // solids from stamps (portal doors etc.)
  const portals=[]; // live, mutated in place (PORTALS aliases it)

  function chunkKey(cx,cz){return cx+','+cz;}

  // ── Detail texture ───────────────────────────────────────────────────
  function makeTerrainTex(){
    const t=mkTex((ctx,w,h)=>{
      ctx.fillStyle='#b4b4b4';ctx.fillRect(0,0,w,h);
      // Dense fine grain (grass blades / grit) plus sparse dark flecks and a
      // few pale patches; multiplied against the vertex colour. Crisp, not
      // blurry — the blotches are small and hard-edged.
      for(let i=0;i<26000;i++){
        const l=120+Math.random()*120|0;ctx.fillStyle=`rgb(${l},${l},${l})`;
        const x=Math.random()*w,y=Math.random()*h;
        ctx.fillRect(x,y,1,1+Math.random()*3);
      }
      for(let i=0;i<900;i++){
        const l=70+Math.random()*50|0;ctx.fillStyle=`rgb(${l},${l},${l})`;
        ctx.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);
      }
      for(let i=0;i<120;i++){
        const l=175+Math.random()*40|0;ctx.fillStyle=`rgba(${l},${l},${l},.5)`;
        ctx.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*4,1+Math.random()*2);
      }
    },512,512);
    if(REN&&REN.capabilities)t.anisotropy=Math.min(8,REN.capabilities.getMaxAnisotropy());
    return t;
  }

  // ── Prototype geometry (built once, vertex-coloured, non-indexed) ────
  // Merged from primitives without BufferGeometryUtils (not bundled with
  // r128 on the CDN): everything is converted to non-indexed and the
  // attribute arrays are concatenated.
  function mergeParts(parts,ao){ // parts: [{geo, color:THREE.Color, x,y,z, rx,ry,rz, sx,sy,sz}]; ao: shade the creases (personAO's options)
    const pos=[],nor=[],col=[],PR=[];
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();
    parts.forEach(p=>{
      const g=p.geo.index?p.geo.toNonIndexed():p.geo;
      e.set(p.rx||0,p.ry||0,p.rz||0);q.setFromEuler(e);
      m.compose(new THREE.Vector3(p.x||0,p.y||0,p.z||0),q,new THREE.Vector3(p.sx==null?1:p.sx,p.sy==null?1:p.sy,p.sz==null?1:p.sz));
      nm.getNormalMatrix(m);
      const pa=g.attributes.position,na=g.attributes.normal;
      for(let i=0;i<pa.count;i++){
        v.set(pa.getX(i),pa.getY(i),pa.getZ(i)).applyMatrix4(m);pos.push(v.x,v.y,v.z);
        n.set(na.getX(i),na.getY(i),na.getZ(i)).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z);
        // per-vertex jitter keeps big flat colour fields from reading as plastic
        const j=1+(Math.random()-.5)*(p.jitter==null?.08:p.jitter);
        col.push(p.color.r*j,p.color.g*j,p.color.b*j);
      }
      PR.push([pos.length/3-pa.count,pa.count]);
      if(g!==p.geo)g.dispose();
    });
    const raw=ao&&ao.keep?{pos:pos.slice(),nor:nor.slice(),col:col.slice(),PR}:null; // a comparison's copy, before the shading
    if(ao){const t0=performance.now();personAO(pos,nor,col,PR,ao);HAO.ms+=performance.now()-t0;HAO.n++;}
    const out=new THREE.BufferGeometry();if(raw)out.userData.raw=raw;
    out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    out.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    out.computeBoundingSphere();
    return out;
  }
  const PROTO={};
  // S192 — the species that grow among each biome's main tree, and how often (the rest is the main tree)
  const TREE_MIX={conifer:[['spruce',.2],['broadleaf',.1],['pine',.1],['birch',.06]],broadleaf:[['oak',.25],['birch',.14],['conifer',.08]],
    autumn:[['autumnRed',.2],['autumnGold',.18],['birchAutumn',.14],['oakAutumn',.12],['conifer',.1]],snowpine:[['spruce',.16],['dead',.08]],willow:[['birch',.25],['dead',.1]],
    mushroom:[['mushroomBrown',.2],['mushroomPurple',.15],['mushroomTan',.12],['mushroomBlue',.15]]}; // S526 — the swamp's mushrooms in kinds; the red the rest
  // S519 — a limb from the point it grows out of: a tapered cylinder turned by rx then rz (mergeParts' Euler order),
  // placed so its wide end sits at `base` (on the trunk's axis, or on a parent limb). Each call logs its base and tip.
  const LIMB_LOG=[];
  function limbPart(rTop,rBot,h,seg,base,rx,rz,color){
    const d=new THREE.Vector3(0,1,0).applyEuler(new THREE.Euler(rx,0,rz));
    const c=new THREE.Vector3(...base).addScaledVector(d,h/2);LIMB_LOG.push({base:base.slice(),tip:[c.x+d.x*h/2,c.y+d.y*h/2,c.z+d.z*h/2],r:rBot});
    return {geo:new THREE.CylinderGeometry(rTop,rBot,h,seg),color,x:c.x,y:c.y,z:c.z,rx,rz,jitter:.06};
  }
  const AUTUMN_KINDS=['autumn','autumnRed','autumnGold','birchAutumn','oakAutumn'],MUSH_KINDS=['mushroom','mushroomBrown','mushroomPurple','mushroomTan','mushroomBlue'];
  function buildProtos(){
    const bark=new THREE.Color(0x4a3220),barkDk=new THREE.Color(0x3a2618);
    // Conifer: tapered trunk + three stacked cones, each slightly offset.
    // Old forest: conifers ~15u, broadleafs ~12u at scale 1 (player 1.7u).
    PROTO.conifer=mergeParts([
      {geo:new THREE.CylinderGeometry(.34,.62,6.5,7),color:bark,y:3.25},
      {geo:new THREE.ConeGeometry(3.4,5.6,8),color:new THREE.Color(0x2f6a2a),y:7.2,ry:.3},
      {geo:new THREE.ConeGeometry(2.7,5.0,8),color:new THREE.Color(0x357a30),y:10.0,ry:.9,x:.15},
      {geo:new THREE.ConeGeometry(1.9,4.6,8),color:new THREE.Color(0x3e8a38),y:12.6,ry:1.5,z:.1},
    ]);
    // Broadleaf: trunk + three low-poly blobs. S521: the leaves' four colours are a parameter, for the autumn variants
    const broadleafParts=L=>[
      {geo:new THREE.CylinderGeometry(.38,.7,6.0,7),color:barkDk,y:3.0},
      {geo:new THREE.CylinderGeometry(.12,.22,3.2,5),color:barkDk,y:6.6,x:1.2,rz:-.7,jitter:.05},
      {geo:new THREE.CylinderGeometry(.12,.22,3.0,5),color:barkDk,y:6.4,x:-1.1,z:.4,rz:.75,jitter:.05},
      {geo:new THREE.IcosahedronGeometry(3.6,1),color:new THREE.Color(L[0]),y:8.6,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(2.8,1),color:new THREE.Color(L[1]),y:9.6,x:2.2,z:.8,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(2.6,1),color:new THREE.Color(L[2]),y:9.4,x:-2.0,z:-1.0,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(2.2,1),color:new THREE.Color(L[3]),y:11.4,x:.3,z:.3,jitter:.14},
    ];
    PROTO.broadleaf=mergeParts(broadleafParts([0x4f8a34,0x5a9a3a,0x45803a,0x559040]));
    // Dead tree: a bare trunk that forks and ends in a broken stub, its limbs rooted on the trunk (S519 — Michael, the
    // inspector: "one is floating unconnected"; the old top limb began above the trunk's cut and the others poked through).
    {const bk=new THREE.Color(0x3a3028),bk2=new THREE.Color(0x342a22),bk3=new THREE.Color(0x2e261e);
      PROTO.dead=mergeParts([
        {geo:new THREE.CylinderGeometry(.2,.58,7.4,7),color:bk,y:3.7},
        {geo:new THREE.CylinderGeometry(.04,.2,1.1,6),color:bk3,y:7.9,x:.05,rz:-.12,jitter:.1},
        limbPart(.08,.22,4.2,5,[0,5.7,0],0,-.95,bk),
        limbPart(.05,.11,1.6,4,[1.85,7.0,0],.3,-.25,bk2),
        limbPart(.07,.2,3.4,5,[0,4.6,0],.32,.95,bk2),
        limbPart(.05,.14,2.6,4,[0,6.6,0],-.85,.35,bk2),
        limbPart(.04,.09,1.3,4,[-.05,3.2,0],.9,-.5,bk3)]);
      PROTO.dead.userData.limbs=LIMB_LOG.splice(0);}
    // Coastal scrub: one squat wind-stunted blob.
    // autumn broadleaf (tinted per instance), snow-capped pine, mushroom, willow
    const c=x=>new THREE.Color(x);
    // S521 — autumn's trees in autumn's colours (Michael, the inspector: "Leaves of this tree are still green ... variants of the
    // current trees with red, yellow, orange and mixed leaves"). The autumn tree was the broadleaf itself, and the instance tint,
    // a multiplier near white, only browned its green. Each is now the broadleaf, oak or birch with the leaves coloured.
    PROTO.autumn=mergeParts(broadleafParts([0xb8421e,0xd8862a,0xd6aa30,0x9a3a1c]));       // mixed: red, orange, gold
    PROTO.autumnRed=mergeParts(broadleafParts([0xa8321c,0xbe4422,0x922a18,0xc85a26]));
    PROTO.autumnGold=mergeParts(broadleafParts([0xd8a42a,0xe6bc3a,0xc89026,0xeccb52]));
    // S522 — the snow lies on each tier's upper slope (Michael, the inspector: "Snow does not really 'sit' on the tree / leaves. it
    // billows out like a skirt"): the old snow was three flat cones as wide as the tiers' feet, set high up each tier where the
    // needles had narrowed to a point, so they stood out as rings. Each cap is now its tier's own cone cut at the same apex,
    // a hair wider so it rests on the needles, covering the upper part; below it the tier's green shows, as under a real fall.
    // S2709 — the Mark's snow-pine as a spire, not three cartoon tiers (P10b's *Snowy Peaks*: dark, narrow conifers dusted white; the
    // Mark upland's view had green cones on a 4.5 m bare trunk, half their faces white). Five dark tiers from 1.2 m to the top, half as
    // wide for the height (.37 against .52), the snow on the upper part of each (the S522 rule), and the trunk only where it shows.
    // Eight sides a tier; the snow cones are open (their feet are inside the needles): 130 triangles a tree, the old one 124.
    {const TIERS=[[2.35,3.6,3.0,0x12221c,.5,0],[2.0,3.3,5.2,0x14251d,.52,.5],[1.65,3.0,7.3,0x16281f,.55,1],[1.3,2.7,9.3,0x182a21,.6,1.5],[.9,2.6,11.4,0x1a2d23,.7,2]],
      parts=[{geo:new THREE.CylinderGeometry(.14,.3,4,5,1,true),color:c(0x3a2818),y:2}];
      for(const [R,H,y,col,f,ry] of TIERS){parts.push({geo:new THREE.ConeGeometry(R,H,8),color:c(col),y,ry});
        const h=H*f,apex=y+H/2+.04;parts.push({geo:new THREE.ConeGeometry(R*f*1.045,h,8,1,true),color:c(0xf0f2f4),y:apex-h/2,ry,jitter:.05});}
      PROTO.snowpine=mergeParts(parts);PROTO.snowpine.userData.tiers=TIERS;}
    // S526 — the swamp's giant mushrooms in kinds (Michael, the inspector: "we need more variants — red, brown, purple, blue,
    // varying shapes and sizes"). One cap on a stem: a dome, a bell, a flat parasol; the red the old one with the fly agaric's
    // pale warts; a blue clump of three; each its own colours in the vertex colours (the tint only lights them, MUSH_KINDS).
    const cap=(R,H,y,col,o)=>{o=o||{};const sh=o.shape||'dome',parts=[],n=R>=2.5?12:8; /* the smaller caps in fewer sides */
      if(sh==='dome')parts.push({geo:new THREE.SphereGeometry(R,n,n>8?6:4,0,Math.PI*2,0,Math.PI/2),color:c(col),y,sy:H/R,x:o.x||0,z:o.z||0,rz:o.tilt||0,jitter:.1});
      if(sh==='bell')parts.push({geo:new THREE.ConeGeometry(R,H,n,1,true),color:c(col),y:y+H/2,x:o.x||0,z:o.z||0,rz:o.tilt||0,jitter:.1},{geo:new THREE.SphereGeometry(R*.32,8,4,0,Math.PI*2,0,Math.PI/2),color:c(col),y:y+H*.92,x:o.x||0,z:o.z||0,jitter:.1});
      if(sh==='flat')parts.push({geo:new THREE.CylinderGeometry(R*.55,R,H,n+2),color:c(col),y:y+H/2,x:o.x||0,z:o.z||0,jitter:.1},{geo:new THREE.SphereGeometry(R*.3,8,4,0,Math.PI*2,0,Math.PI/2),color:c(col),y:y+H*.9,sy:.6,x:o.x||0,z:o.z||0,jitter:.1});
      parts.push({geo:new THREE.CylinderGeometry(R*.98,R*.86,.22*Math.min(1,R/2),n),color:c(o.gill||0xe8dcc0),y:y-.06,x:o.x||0,z:o.z||0,rz:o.tilt||0,jitter:.06});
      if(o.spots)for(let i=0;i<o.spots;i++){const a=i*2.39996,t=.25+.6*((i*.618)%1),rr=R*Math.sin(t*1.3),hh=H*Math.cos(t*1.3);
        parts.push({geo:new THREE.SphereGeometry(R*.09,5,3),color:c(0xf2ecdc),x:(o.x||0)+Math.sin(a)*rr,y:y+hh,z:(o.z||0)+Math.cos(a)*rr,sy:.45,jitter:.04});}
      return parts;};
    const stem=(r0,r1,h,col,o)=>{o=o||{};return [{geo:new THREE.CylinderGeometry(r0,r1,h,r0>.45?9:7,1,true),color:c(col),y:h/2,x:o.x||0,z:o.z||0,rz:o.tilt||0,jitter:.08},
      ...(o.ring?[{geo:new THREE.CylinderGeometry(r0*1.7,r0*1.05,.18,10),color:c(col),y:h*o.ring,x:o.x||0,z:o.z||0,jitter:.05}]:[])];};
    PROTO.mushroom=mergeParts([...stem(.9,1.3,5.2,0xd8cfa8),...cap(3.6,2.6,5.0,0xa8301e,{spots:10})]);                        // red, warted
    PROTO.mushroomBrown=mergeParts([...stem(1.25,1.6,3.4,0xd8ccae),...cap(3.0,2.1,3.3,0x7a5230,{gill:0xc8b890})]);                // a fat penny bun
    PROTO.mushroomPurple=mergeParts([...stem(.42,.6,6.2,0xcfc4d4),...cap(1.9,2.6,6.0,0x6a3a86,{shape:'bell',gill:0xb8a8c4})]);  // a tall bell
    PROTO.mushroomTan=mergeParts([...stem(.32,.5,6.8,0xe0d4b8,{ring:.72}),...cap(3.2,.7,6.7,0xa8865a,{shape:'flat',spots:6,gill:0xece0c8})]); // a parasol
    PROTO.mushroomBlue=mergeParts([...stem(.5,.75,4.2,0xc8d4dc),...cap(1.9,1.3,4.1,0x2e5aa0,{gill:0xa8c0d8}),                     // a clump of three
      ...stem(.34,.5,2.6,0xc8d4dc,{x:1.5,z:.6,tilt:-.18}),...cap(1.25,.9,2.5,0x3a6ab0,{x:1.95,z:.6,tilt:-.18,gill:0xa8c0d8}),
      ...stem(.26,.4,1.7,0xc8d4dc,{x:-1.1,z:-.9,tilt:.22}),...cap(.95,.7,1.6,0x2a5096,{x:-1.45,z:-.9,tilt:.22,gill:0xa8c0d8})]);
    PROTO.willow=mergeParts([
      {geo:new THREE.CylinderGeometry(.3,.55,4.4,7),color:c(0x4a3a24),y:2.2},
      {geo:new THREE.ConeGeometry(3.2,5.0,9),color:c(0x5a7a3a),y:5.5,rx:Math.PI},
      {geo:new THREE.ConeGeometry(2.2,3.5,9),color:c(0x6a8a44),y:7.6,rx:Math.PI}]);
    // S192 — more species (Michael, playtest s162: variety, not density): birch, oak, spruce, Scots pine
    const birchBark=c(0xdcd8cc),mark=c(0x2a2622);
    const birchParts=L=>[
      {geo:new THREE.CylinderGeometry(.14,.26,7.6,7),color:birchBark,y:3.8,jitter:.05},
      ...[[1.1,.3],[2.0,2.1],[2.9,4.0],[3.8,1.2],[4.9,3.3],[5.9,.6]].map(([y,a])=>({geo:new THREE.CylinderGeometry(.262-.0155*y,.262-.0155*y,.09,7,1,true,a,1.1),color:mark,y,jitter:.02})),
      {geo:new THREE.CylinderGeometry(.05,.09,2.6,4),color:birchBark,y:6.2,x:.7,rz:-.6,jitter:.05},
      {geo:new THREE.CylinderGeometry(.05,.08,2.2,4),color:birchBark,y:5.8,x:-.6,z:.3,rz:.65,jitter:.05},
      {geo:new THREE.IcosahedronGeometry(1.7,1),color:c(L[0]),y:7.2,x:1.3,sy:1.2,jitter:.16},
      {geo:new THREE.IcosahedronGeometry(1.5,1),color:c(L[1]),y:6.6,x:-1.2,z:.4,sy:1.2,jitter:.16},
      {geo:new THREE.IcosahedronGeometry(1.6,1),color:c(L[2]),y:8.6,z:-.2,sy:1.3,jitter:.16}];
    PROTO.birch=mergeParts(birchParts([0x7aa84a,0x86b050,0x72a044]));
    PROTO.birchAutumn=mergeParts(birchParts([0xe0b432,0xeec848,0xd29a28]));  // S521 — a birch turns butter-yellow
    const oakParts=L=>[
      {geo:new THREE.CylinderGeometry(.6,1.0,4.4,8),color:c(0x3a2a1a),y:2.2,jitter:.1},
      {geo:new THREE.CylinderGeometry(.22,.42,3.6,6),color:c(0x3a2a1a),y:4.9,x:1.3,rz:-.85,jitter:.08},
      {geo:new THREE.CylinderGeometry(.2,.4,3.4,6),color:c(0x362618),y:4.8,x:-1.2,z:.5,rz:.8,rx:.2,jitter:.08},
      {geo:new THREE.CylinderGeometry(.18,.34,3.0,6),color:c(0x362618),y:5.2,z:-1.1,rx:-.8,jitter:.08},
      {geo:new THREE.IcosahedronGeometry(3.3,1),color:c(L[0]),y:7.0,x:2.4,z:.4,sy:.78,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(3.1,1),color:c(L[1]),y:6.9,x:-2.3,z:.9,sy:.78,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(3.0,1),color:c(L[2]),y:7.1,z:-2.2,sy:.78,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(3.4,1),color:c(L[3]),y:8.4,x:.2,z:.2,sy:.72,jitter:.14}];
    PROTO.oak=mergeParts(oakParts([0x3f6f2a,0x467a30,0x3a6a28,0x4a7e34]));
    PROTO.oakAutumn=mergeParts(oakParts([0xa8561e,0x8e4418,0xb86a26,0x7a3a16]));  // S521 — an oak goes russet and copper
    PROTO.spruce=mergeParts([
      {geo:new THREE.CylinderGeometry(.2,.42,8,6),color:c(0x3a2818),y:4},
      {geo:new THREE.ConeGeometry(2.6,3.4,8),color:c(0x1f4430),y:4.4,ry:.2},{geo:new THREE.ConeGeometry(2.2,3.2,8),color:c(0x234a32),y:6.4,ry:.7},
      {geo:new THREE.ConeGeometry(1.8,3.0,8),color:c(0x26503a),y:8.3,ry:1.2},{geo:new THREE.ConeGeometry(1.3,2.8,7),color:c(0x2a5638),y:10.1,ry:1.7},
      {geo:new THREE.ConeGeometry(.8,2.4,7),color:c(0x2e5c3c),y:11.8}]);
    PROTO.pine=mergeParts([
      {geo:new THREE.CylinderGeometry(.3,.5,3.6,7),color:c(0x4a3020),y:1.8},
      {geo:new THREE.CylinderGeometry(.22,.3,7.2,7),color:c(0x9a5a30),y:7.2,jitter:.06},
      {geo:new THREE.CylinderGeometry(.07,.12,2.4,4),color:c(0x8a5030),y:10.4,x:.9,rz:-1.0},
      {geo:new THREE.CylinderGeometry(.07,.12,2.2,4),color:c(0x8a5030),y:9.9,x:-.8,z:.4,rz:1.0},
      {geo:new THREE.IcosahedronGeometry(2.2,1),color:c(0x2f5a2a),y:11.2,x:1.4,sy:.5,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(2.0,1),color:c(0x355f2e),y:10.6,x:-1.4,z:.5,sy:.5,jitter:.14},
      {geo:new THREE.IcosahedronGeometry(2.4,1),color:c(0x2c5528),y:12.1,z:-.3,sy:.55,jitter:.14}]);
    PROTO.ember=mergeParts([{geo:new THREE.DodecahedronGeometry(.6,0),color:c(0x2a2220),y:.35},{geo:new THREE.DodecahedronGeometry(.32,0),color:c(0xff6a20),y:.55}]);
    PROTO.scrub=mergeParts([
      {geo:new THREE.CylinderGeometry(.08,.14,.5,5),color:bark,y:.25},
      {geo:new THREE.IcosahedronGeometry(.9,1),color:new THREE.Color(0x5c6e3e),y:.85,sy:.7,jitter:.16},
    ]);
    PROTO.bush=mergeParts([
      {geo:new THREE.IcosahedronGeometry(.75,1),color:new THREE.Color(0x4a7a2c),y:.45,sy:.75,jitter:.18},
      {geo:new THREE.IcosahedronGeometry(.55,1),color:new THREE.Color(0x558a34),y:.55,x:.5,sy:.7,jitter:.18},
    ]);
    /* S2763 — the Mark's moor (a cold cell): juniper, not the Gatelands' blob on a stick, and heather, not a green pill. The Mark upland's
       view had 128 bright lumps between the camera and the fell. Juniper: a short bole and four dark cones, the tallest 1.5 m, two
       leaning out; heather: three low mounds, purple-brown and bracken, a hand's height under the knee. */
    PROTO.juniper=mergeParts([
      {geo:new THREE.CylinderGeometry(.05,.09,.4,4),color:barkDk,y:.2},
      {geo:new THREE.ConeGeometry(.48,1.5,7,1,true),color:c(0x24362c),y:.95,jitter:.2},
      {geo:new THREE.ConeGeometry(.4,1.05,6,1,true),color:c(0x2c3e30),y:.6,x:.32,z:.08,rz:-.3,jitter:.2},
      {geo:new THREE.ConeGeometry(.38,.9,6,1,true),color:c(0x203228),y:.52,x:-.3,z:-.14,rz:.34,rx:-.12,jitter:.2},
      {geo:new THREE.ConeGeometry(.34,.62,6,1,true),color:c(0x34443a),y:.34,z:.34,rx:.42,jitter:.2},
    ]);
    PROTO.heath=mergeParts([
      {geo:new THREE.DodecahedronGeometry(.62,0),color:c(0x3c3032),y:.08,sy:.5,jitter:.24},
      {geo:new THREE.DodecahedronGeometry(.48,0),color:c(0x4a4232),y:.07,x:.55,z:.2,sy:.52,jitter:.24},
      {geo:new THREE.DodecahedronGeometry(.42,0),color:c(0x36302c),y:.06,x:-.4,z:.38,sy:.48,jitter:.24},
    ]);
    PROTO.rock=mergeParts([
      {geo:new THREE.DodecahedronGeometry(1,0),color:new THREE.Color(0x77726a),jitter:.12},
      {geo:new THREE.DodecahedronGeometry(.7,0),color:new THREE.Color(0x6a655c),x:.7,y:-.2,z:.3,jitter:.12},
    ]);
  }
  const SCATTER_MAT=new THREE.MeshLambertMaterial({vertexColors:true}); // instanced with per-instance colour: its own program
  // S264 — the world's rocks (Michael's A on Session 228: all three kinds, dressed by biome, mixed by the ground's dice): an
  // icosphere pushed out by noise, cut by fracture planes (flat faces and hard edges where it split), its normals smoothed
  // only across faces within 38°, darker in its hollows; an outcrop is a tilted slab in strata; a cluster a boulder with three
  // smaller stones half sunk round it. Each dressed by where it lies: lichen on the moor and the plains, moss on the forest's
  // and the fen's tops, sandstone in the dunes, basalt in the wastes, snow on the tundra's tops. One geometry per dressing
  // and kind, built on first use and instanced as the old rock was.
  const ROCK_DRESS={moor:{base:0x7a766c,lichen:0xb8b060,band:0x5a564c},forest:{base:0x6a6860,top:0x3e5a24,topCover:.38,lichen:0x8a9a6a,band:0x4a4840},
    fen:{base:0x5a5a50,top:0x4a6a2a,topCover:.3,band:0x3a3a30},dunes:{base:0xc0a070,band:0x9a7040},wastes:{base:0x3a3634,band:0x2a2624},
    tundra:{base:0x6e7278,top:0xeef2f6,topCover:.25,lichen:0x9aa4a0,band:0x50545a},
    shore:{base:0x4a4540,lichen:0xb08a40,band:0x2e2c2d,foot:0x23271f,cuts:9,cutAt:.42,sharp:.93,lump:.45}};
  /* S2979: the Gatelands' foreshore. S3031 (the critic, 4 Dec: "mid blue-grey, smooth and few-faced … a row of boulders laid along a beach";
     P10b's *Coastal Cliffs*, OG-147, paints the shore's rock dark umber, broken into blocks, its sunlit faces warm): a dark brown-grey stone
     with the sea's orange lichen in flecks and a wet, weedy foot; nine fracture planes cut nearer the middle and normals smoothed only
     within 21°, so a stone is all flat faces and hard edges; and in rockProto it stands up (see there) */
  const ROCK_OF_BIOME={plains:'moor',coast:'moor',moor:'moor',forest:'forest',autumn:'forest',fen:'fen',swamp:'fen',dunes:'dunes',wasteland:'wastes',wastes:'wastes',tundra:'tundra'};
  function rockBake(o){const hsh=(x,y,z,s)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7+s*17.3)*43758.5453;return v-Math.floor(v);};
    const vn=(x,y,z,s)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z;const u=t=>t*t*(3-2*t);let r=0;
      for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++)r+=hsh(X+i,Y+j,Z+k,s)*(i?u(fx):1-u(fx))*(j?u(fy):1-u(fy))*(k?u(fz):1-u(fz));return r;};
    const fb=(x,y,z,s)=>vn(x,y,z,s)*.55+vn(x*2.1,y*2.1,z*2.1,s+3)*.3+vn(x*4.3,y*4.3,z*4.3,s+7)*.15;
    const g0=new THREE.IcosahedronGeometry(1,o.detail==null?3:o.detail),g1=g0.index?g0.toNonIndexed():g0,p=g1.attributes.position,disp=new Float32Array(p.count),cuts=[];
    for(let c=0;c<(o.cuts||6);c++){const th=hsh(c,1,2,o.seed)*Math.PI*2,ph=(hsh(c,3,4,o.seed)-.35)*2.2;cuts.push([Math.cos(th)*Math.cos(ph),Math.sin(ph),Math.sin(th)*Math.cos(ph),(o.cutAt||.55)+hsh(c,5,6,o.seed)*.22]);}
    const sx=o.sx||1,sy=o.sy||.7,sz=o.sz||1;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const big=fb(x*1.3+5,y*1.3,z*1.3,o.seed)-.5,crack=Math.abs(vn(x*5,y*5,z*5,o.seed+9)-.5)*2;
      let k=1+big*(o.lump||.7)-(1-crack)*(1-crack)*.08;for(const [dx,dy,dz,off] of cuts){const d=(x*dx+y*dy+z*dz)*k;if(d>off)k*=off/d;}
      if(o.layers){const t=(y+1)*o.layers/2,f=t-Math.floor(t);k*=1-.13*Math.max(0,(f-.65)/.35)+.04*(Math.floor(t)%2);}
      disp[i]=k;p.setXYZ(i,x*k*sx,y*k*sy,z*k*sz);}
    {const fn=[],at=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();const key=i=>Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4);
      for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const n0=new THREE.Vector3().subVectors(c,b).cross(a.clone().sub(b)).normalize();fn.push(n0);for(let j=0;j<3;j++){const kk=key(i+j);(at.get(kk)||at.set(kk,[]).get(kk)).push(n0);}}
      const nn=new Float32Array(p.count*3),v=new THREE.Vector3();for(let i=0;i<p.count;i++){const own=fn[Math.floor(i/3)];v.set(0,0,0);for(const f of at.get(key(i)))if(f.dot(own)>(o.sharp||.79))v.add(f);v.normalize();nn[i*3]=v.x;nn[i*3+1]=v.y;nn[i*3+2]=v.z;}
      g1.setAttribute('normal',new THREE.BufferAttribute(nn,3));}
    const n=g1.attributes.normal,col=new Float32Array(p.count*3),cc=new THREE.Color();
    for(let i=0;i<p.count;i++){const y=p.getY(i),ny=n.getY(i);cc.set(o.base);const sp=fb(p.getX(i)*3,y*3,p.getZ(i)*3,o.seed+1);
      cc.multiplyScalar(.82+sp*.36);if(disp[i]<1)cc.multiplyScalar(.7+disp[i]*.3);if(y<-.1)cc.multiplyScalar(.85);
      if(o.layers){const bb=Math.floor((y/sy+1)*o.layers/2)%2;cc.lerp(new THREE.Color(o.band),bb*.75);}
      if(o.top&&ny>.45){const m=(ny-.45)/.55*(fb(p.getX(i)*2.5,y,p.getZ(i)*2.5,o.seed+4)>(o.topCover||.45)?1:0);cc.lerp(new THREE.Color(o.top),Math.min(1,m));}
      if(o.lichen&&ny>-.2){const l=vn(p.getX(i)*9,y*9,p.getZ(i)*9,o.seed+5);if(l>.8)cc.lerp(new THREE.Color(o.lichen),.4);}
      if(o.foot){const f=1-sstep(-.35,.25,y/sy);if(f>0){cc.lerp(new THREE.Color(o.foot),f*.85);}} /* S3031 — the shore's wet foot and its weed, dark to the tide's line */
      col[i*3]=cc.r;col[i*3+1]=cc.g;col[i*3+2]=cc.b;}
    g1.setAttribute('color',new THREE.BufferAttribute(col,3));g1.translate(0,sy*.55,0);if(g1!==g0)g0.dispose();return g1;}
  // one rock geometry per dressing and kind (the key the scatter instances by), made on first use
  // far (S3026): the same rock from an icosahedron of detail 1 (80 triangles a stone, not 320), seeded as the near one
  function rockProto(dress,kind,far){const k0='rock_'+dress+'_'+kind,key=k0+(far?'_far':'');if(PROTO[key])return key;const D=ROCK_DRESS[dress]||ROCK_DRESS.moor,sd=pHash(k0)%997;
    const one=(o,s,x,y,z,rz)=>{const g=rockBake(Object.assign({},D,o,far?{detail:1}:null));if(rz)g.rotateZ(rz);g.scale(s,s,s);g.translate(x||0,y||0,z||0);return g;};
    let parts;const sh=dress==='shore'; /* S3031 — the shore's stones stand: the outcrop a block of steep-tilted beds, the cluster's boulder as tall as it is wide with a split leaning on it */
    if(kind==='outcrop')parts=sh?[one({seed:sd,sy:1.05,sx:1.25,sz:.75,layers:5,lump:.35},1,0,-.1,0,.62),one({seed:sd+5,sy:1.2,sx:.6,sz:.55,layers:4,lump:.3},.62,-.95,0,.35,.5)]
      :[one({seed:sd,sy:.6,sx:1.4,sz:1,layers:6,lump:.4},1,0,-.08,0,.22)];
    else if(kind==='cluster')parts=sh?[one({seed:sd,sy:1.15,sx:.9,sz:.85},1),...[[1.0,.1,.3,.55,1.3],[-.85,0,.55,.42,1.1],[.25,-.1,-.9,.38,.8]].map(([x,y,z,r,yy],i)=>one({seed:sd+i*11+1,sy:yy},r,x,y*r,z,(i-1)*.35))]
      :[one({seed:sd},1),...[[1.05,.1,.35,.42],[-.8,-.1,.6,.3],[.3,-.15,-.95,.36]].map(([x,y,z,r],i)=>one({seed:sd+i*11+1,sy:.75},r,x,y*r,z))];
    else parts=[one({seed:sd},1)];
    const P=[],N=[],C=[];for(const g of parts){const a=g.attributes;P.push(...a.position.array);N.push(...a.normal.array);C.push(...a.color.array);g.dispose();}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
    g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y-.32,0);g.computeBoundingSphere(); // seated by its own lowest point, .32 into the ground (the old rock sank .35) (the fracture cuts flatten the underside)
    PROTO[key]=g;return key;}

  // ── Deterministic per-chunk scatter ──────────────────────────────────
  function hash01(a,b,c){return _nrand(a*3+c*17,b*5-c*29,SEED*31+c*101);}
  let _treePts=[],_treeRecs=[];
  // S1511 — a tree's id is `<cx,cz>:<i>`, i its cell of the chunk's lattice (iz*100+ix): stable whatever else had loaded, because a
  // stamp or a road that skips one tree moves no other's. `ch.trees` holds each tree's id, place, species and trunk; each tree mesh
  // names its instances' ids (`userData.tids`) and each trunk's collider its tree (`tid`), so felling (50-travel.js) can take one out.
  // S2073 — the tundra's share of the ground at a point (regionWeights, as groundColor blends it), and the leafed kinds that may not stand in it
  const SNOWLEAF=new Set(['broadleaf','oak','birch','willow','spruce']),_snowBushC=new THREE.Color(1.3,1.32,1.36);
  // S2696 — the Mark (a cold cell, by its nation): the leafed kinds that give way to its own woods, and the heather's cast on a bush there
  const COLD_SWAP=new Set(['broadleaf','oak','willow','autumn','autumnRed','autumnGold','oakAutumn','birchAutumn']),_heathC=new THREE.Color(.5,.56,.6);
  function coldCellAt(x,z){const [i,j]=cellOf(x,z);return climateOfCell(i,j)==='cold';}
  /* S2907 — the Mark's stands of snow-pine (S2720) as one field, read by the scatter (which trees stand), by the near ground's woods from
     afar (landMask) and by the far terrain (buildFarFor), so a stand past the chunks' ring still reads as a dark wood on the snow, as P10b's
     Snowy Peaks paints its conifers, where before it ended at the ring's edge and the moor beyond was bare white. 0 outside a cold cell, up to
     .3 in a stand's core (a lattice point takes a tree one time in three); the slope (ny) and the height (h) thin it */
  /* S3084 — copses on the open moor between the stands (the critic's mark-upland, 5 Dec: "the near conifers are short dark stubs scattered on
     the snow, not a forest at the frame's sides"; P10b's Snowy Peaks, OG-147). The stubs were the moor's juniper, 1.5 m, and no stand reached the
     view. A second, finer field (about 90 m) gathers clumps of snow-pine some 40-80 m across over about a fifth of the Mark's ground: thinner
     than a stand's core (.22, about a tree a lattice point in three once the scatter thickens it), so a copse reads as a clump on open snow */
  function markStand(x,z,ny,h){if(!coldCellAt(x,z))return 0;
    return Math.max(sstep(.50,.58,fbm(x,z,260,SEED+37,2))*.3,sstep(.60,.68,fbm(x,z,90,SEED+41,2))*.22)*sstep(.6,.8,ny)*(1-sstep(55,95,h));}
  // Read from the 3×3 cells round the point's own (as withPlace does), never the live REGIONS: a chunk scattered before its neighbour's
  // tundra had loaded drew its trees from the plains, and the ground was recoloured white when the neighbour came (the gotcha of S701)
  const _twRing=new Map();
  function tundraW(x,z){const [ci,cj]=cellOf(x,z),key=ci+','+cj;let regs=_twRing.get(key);
    if(!regs){regs=[];for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);if(c&&c.regions)regs.push(...c.regions);}
      if(_twRing.size>64)_twRing.clear();_twRing.set(key,regs);}
    let sum=0,tw=0,near=null,nd=1e9;for(const r_ of regs){const d=Math.hypot(x-r_.x,z-r_.z);let w=Math.max(0,1-d/r_.r);w*=w;sum+=w;if(r_.biome==='tundra')tw+=w;if(d/r_.r<nd){nd=d/r_.r;near=r_;}}
    return sum>1e-6?tw/sum:(near&&near.biome==='tundra'?1:0);}
  /* S2979 — the Gatelands' foreshore (P10b's *Coastal Cliffs*, OG-147: dark broken rock at the water, white surf round it; the critic's
     gatelands-coast, "the pale strand underfoot"). The scatter skipped every point under 1.6 m, so a strand was bare sand to the water. On the
     new look, a Gatelands lattice point from 1.6 m down to 1.2 m under the sea takes a rock of the sea cliffs' blue-grey stone: thick along
     rocky reaches (a field at about 140 m, so sand and rock take turns along a shore), thin elsewhere, bigger and half sunk toward the water,
     so the low ones break the surface and the surf (S2951) washes round them. Never on a stamp or a road. Keyed by the lattice's hash and the
     point's own cell, as every rock is. Two kinds (a cluster, an outcrop), so a shore chunk adds two draws. S2714's Gatelands sand is darker with it
     (SHORE_C, 0x7f7764 to 0x67645c). -> true when it placed one */
  function shoreRockRoll(x,z,gx,gz,h0,rocks){
    if(typeof LAND==='undefined'||!LAND.on||shoreIsleAt(x,z)!=='gatelands')return false;
    const reach=sstep(.36,.56,fbm(x,z,140,SEED+71,2)),p=.12+.7*reach,roll=hash01(gx,gz,17);if(roll>=p)return false;
    if(stampAt(x,z)||calmAt(x,z))return false;const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF+3)return false;
    const kind=hash01(gx,gz,13)<.45?'cluster':'outcrop',wet=sstep(1.6,-1.2,h0);
    const s=(1.1+hash01(gx,gz,8)*1.6)*(1+.7*wet)*(1+.5*reach);
    rocks.push({x,z,h:meshH(x,z)-.04,s,r:hash01(gx,gz,9)*Math.PI*2,ny:slopeNormalY(x,z),sink:-.25*s*hash01(gx,gz,18),proto:rockProto('shore',kind),surf:h0<.3});
    return true;}
  function scatterChunk(cx,cz,group,sol){
    _treePts=[];_treeRecs=[];
    const ox=cx*CHUNK,oz=cz*CHUNK;
    const trees={},bushes=[],rocks=[],embers=[];
    // Candidate lattice at 4u; each cell rolls against local density.
    const STEP=6;
    /* S2748 — the scatter's region reads (the dominant region, the tree density, the rocks) keyed by place: under withPlace for the
       chunk's own cell, never the live REGIONS, which hold what has loaded (S701). The same lattice point grew a spruce on one boot and
       nothing on another, by where the player had come from (the Mark upland's view, beside Heifialos Fell). A region reaches 540 m past
       its cell and a chunk is 64 m, so the ring round the chunk's middle holds every region that reaches any of its points. */
    const NL=Math.ceil(CHUNK/STEP),_sDom=new Array(NL*NL),_sDens=new Float32Array(NL*NL),_sRock=new Float32Array(NL*NL);
    withPlace(ox+CHUNK/2,oz+CHUNK/2,()=>{for(let iz=0;iz<CHUNK/STEP;iz++)for(let ix=0;ix<CHUNK/STEP;ix++){
      const gx=cx*CHUNK/STEP+ix,gz=cz*CHUNK/STEP+iz,x=ox+(ix+.15+hash01(gx,gz,1)*.7)*STEP,z=oz+(iz+.15+hash01(gx,gz,2)*.7)*STEP,k=iz*NL+ix;
      _sDom[k]={r:dominantRegion(x,z).r};_sDens[k]=regionScalar(x,z,'density');_sRock[k]=regionScalar(x,z,'rocks');}});
    for(let iz=0;iz<CHUNK/STEP;iz++)for(let ix=0;ix<CHUNK/STEP;ix++){
      const gx=cx*CHUNK/STEP+ix,gz=cz*CHUNK/STEP+iz,_sk=iz*NL+ix;
      const x=ox+(ix+.15+hash01(gx,gz,1)*.7)*STEP;
      const z=oz+(iz+.15+hash01(gx,gz,2)*.7)*STEP;
      if(x<2||z<2||x>SIZE*GRID-2||z>SIZE*GRID-2)continue;
      const h0=worldH(x,z);
      if(h0<1.6){if(h0>-1.2)shoreRockRoll(x,z,gx,gz,h0,rocks);continue;}
      if(stampAt(x,z))continue;
      const h=meshH(x,z)-.04; // v80 S133 — trees, rocks and bushes stand on the drawn ground, not the analytic one (trunks floated, bushes sank)
      const _ri=roadInfo(x,z);if(_ri&&_ri.d<ROAD_HALF+3)continue;
      const ny=slopeNormalY(x,z);
      const roll=hash01(gx,gz,3);
      const dom=_sDom[_sk];
      const cold=coldCellAt(x,z);
      // Trees: density × clumping noise (clearings and thickets).
      const dens=_sDens[_sk];
      const clump=fbm(x,z,60,SEED+21,2);
      let p=dens*(.5+clump*1.3)*sstep(.55,.8,ny)*(1-sstep(30,44,h));
      /* S2720 — the Mark's moor stands in dark stands of pine (P10b's Snowy Peaks), not one lone tree in a hundred metres: in a cold cell a broad
         field (stands about 150–300 m across) gathers its trees, so where it is high the lattice point takes a tree about one time in three, whatever the region's
         density, and the moor between is open. Its trees are the dark conifers (below), and the slope and the height still thin it */
      /* S2929 — a stand's core is a wood, not a scatter: P10b's Snowy Peaks paints its conifers shoulder to shoulder, and at one lattice
         point in three a stand read from 250 m as pines dotted on the snow. Past the field's half-way (.15) the core thickens to a tree about
         one time in two (.54); a stand's thin edge is as it was, so the view's clearing at a stand's edge (S2748) keeps its trees */
      let stand=cold?markStand(x,z,ny,h):0;stand+=stand*sstep(.15,.3,stand)*.8;
      if(stand>p)p=stand;
      if(roll<p){
        if(grazeAt(x,z)&&hash01(gx,gz,15)>=.08)continue; /* S2088 — a pasture keeps one tree in twelve, a lone thorn or ash in the grass */
        // Species by dominant biome, with a broadleaf minority in conifer land and vice versa.
        // S192 — each biome's own mix: its main tree and the species that grow among it
        let sp=dom.r.trees;const base=sp;
        const mix=hash01(gx,gz,4);const MX=TREE_MIX[sp];if(MX){let acc=0;for(const [k,w] of MX){acc+=w;if(mix<acc){sp=k;break;}}}
        if(h>26&&sp!=='dead'&&sp!=='snowpine'&&sp!=='spruce')sp=(snowLineAt(x,z)<30?'snowpine':'conifer');
        // S2073 — the Mark's snow is the ground's blend of the tundra (groundColor), but the tree is the dominant region's: where the plains
        // won by a little, summer-green oaks stood on white ground (the critic, 10 Nov, at the cabin and the unfinished camp). A leafed tree
        // takes the tundra's own, the snowpine, as the tundra's weight rises from .25 to .55, by its own die (S2076: a spruce in the snow too, since
        // the new look draws the spruce from green leaf cards and the snowpine with its snow)
        if(SNOWLEAF.has(sp)&&hash01(gx,gz,14)<sstep(.25,.55,tundraW(x,z)))sp='snowpine';
        /* S2696 — the Mark's woods are the canon's snow-pines ("Tundra, black moor, snow-pines"): in a cold cell a summer-leafed tree that
           the plains or the moor's mix put there (an oak, a broadleaf, a willow, an autumn kind) is a spruce, a snowpine or a birch, by its own
           die. Keyed by the cell's climate (getCell's nation), never by what has loaded. The Mark upland's view had oaks against the fell. */
        if(cold&&COLD_SWAP.has(sp)){const d=hash01(gx,gz,16);sp=d<.5?'spruce':d<.8?'snowpine':'birch';}
        if(!cold&&typeof veilDeadAt==='function'&&veilDeadAt(x,z,gx,gz))sp='dead'; /* S3120 — the Veilwood (#2481 C): one tree in five stands dead round its chapel */
        if(stand>.2&&roll<stand&&sp!=='dead')sp='snowpine'; /* S2720 — a stand is snow-pine alone, no birch, scrub or spruce: the spruce's leaf cards read a bright summer green against the panel's dark spires */
        const sc_=hash01(gx,gz,5);const gi=.84+hash01(gx,gz,12)*.34;(trees[sp]=trees[sp]||[]).push({id:cx+','+cz+':'+(iz*100+ix),x,z,h,s:sc_<.06?1.7+sc_*3:.8+sc_*.7,r:hash01(gx,gz,6)*Math.PI*2,t:hash01(gx,gz,7),g:gi,sy:1+(1-gi)*.7,au:base==='autumn',cold}); // .8–1.5, rare giants; the girth (S192) a squat tree wider, a tall one slimmer
        _treePts.push(x,z);
        continue;
      }
      // Rocks: more on slopes and in rocky regions.
      if(dom.r.biome==='wasteland'&&roll<.9&&hash01(gx,gz,9)<.045){embers.push({x,z,h,s:.7+hash01(gx,gz,10)*.8,r:hash01(gx,gz,6)*Math.PI*2,t:0});continue;}
      const rockP=.012*_sRock[_sk]*(1+sstep(.9,.6,ny)*4);
      if(roll<p+rockP){const kr=hash01(gx,gz,13),kind=ny<.8&&kr<.55?'outcrop':kr<.5?'boulder':kr<.8?'outcrop':'cluster';rocks.push({x,z,h,s:.5+hash01(gx,gz,8)*1.3,r:hash01(gx,gz,9)*Math.PI*2,ny,proto:rockProto(ROCK_OF_BIOME[dom.r.biome]||'moor',kind)});continue;} // S264 — its kind by the ground's dice (outcrops likelier on a slope), dressed by its biome
      // Bushes: open ground only.
      const bushP=(dom.r.biome==='wastes'?.02:.06)*(1-dens)*sstep(.7,.9,ny);
      if(roll<p+rockP+bushP)bushes.push({x,z,h,s:.7+hash01(gx,gz,10)*.7,r:hash01(gx,gz,11)*Math.PI*2,sn:sstep(.25,.55,tundraW(x,z)),cold}); /* S2073 — sn, how much of the tundra's snow the bush stands in */
    }
    const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s3=new THREE.Vector3(),c=new THREE.Color();
    function place(list,proto,tint,castShadow,solR){
      if(!list.length)return;
      // Per-mesh geometry clone with a chunk-sized bounding sphere. r128
      // frustum-culls an InstancedMesh by its geometry's bounding sphere
      // (the prototype's, at the origin), which silently drops every chunk
      // from the shadow pass and mis-culls the main pass. A clone is a few
      // KB; the sphere covers the chunk plus tree height.
      const geo=PROTO[proto].clone();
      geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(ox+CHUNK/2,worldH(ox+CHUNK/2,oz+CHUNK/2),oz+CHUNK/2),CHUNK*.75+14);
      const im=new THREE.InstancedMesh(geo,SCATTER_MAT,list.length);
      list.forEach((t,i)=>{
        e.set(0,t.r,0);q.setFromEuler(e);
        v.set(t.x,t.h+(t.sink||0),t.z);s3.set(t.s*(t.g||1),t.s*(t.sy||1),t.s*(t.g||1));
        m4.compose(v,q,s3);im.setMatrixAt(i,m4);
        tint(t,c);im.setColorAt(i,c);
        if(solR)sol.push({cx:t.x,cz:t.z,rx:solR*t.s*(t.g||1),rz:solR*t.s*(t.g||1),tid:t.id});
      });
      im.instanceMatrix.needsUpdate=true;
      if(im.instanceColor)im.instanceColor.needsUpdate=true;
      im.castShadow=castShadow;im.receiveShadow=true;im.userData.scatter=proto; // S192 — which prototype (tests and the frame check read it)
      im.frustumCulled=true;
      group.add(im);
    }
    for(const sp in trees){
      const dead=sp==='dead';
      const tint=(t,c)=>{
        // Whole-tree tint: hue drift + brightness, warmer in wastes/coast.
        // S192 — a wider spread of greens tree to tree, and the new species' own
        let hue=dead?.06:(sp==='conifer'||sp==='snowpine'?.30:.24)+(t.t-.5)*.09,sat=dead?.15:.3+t.t*.3,lig=.47+(t.t-.5)*.18;
        if(sp==='birch'){hue=t.au?.1+t.t*.04:.2+t.t*.06;sat=t.au?.8:.45;lig=.55+(t.t-.5)*.1;}
        if(sp==='oak'){hue=t.au?.05+t.t*.07:.25+(t.t-.5)*.08;sat=t.au?.7:.3+t.t*.2;lig=.44+(t.t-.5)*.12;}
        if(sp==='spruce'){hue=.37+(t.t-.5)*.05;sat=.3;lig=.42+(t.t-.5)*.1;}
        if(sp==='pine'){hue=.28+(t.t-.5)*.06;sat=.35;lig=.47+(t.t-.5)*.1;}
        if(AUTUMN_KINDS.includes(sp)||MUSH_KINDS.includes(sp)){const k=.9+(t.t-.5)*.22;c.setRGB(k,k*(.97+t.t*.06),k*.94);return;} // S521 — the colour is in the leaves; the tint only lights it
        if(sp==='willow'){hue=.22+t.t*.05;sat=.3;lig=.42;}
        c.setHSL(hue,sat,lig);
        // Vertex colour already carries the base; the tint is a multiplier
        // around white, so normalise toward 1.
        c.r=.72+c.r*.5;c.g=.72+c.g*.5;c.b=.72+c.b*.5;
        if(t.cold&&sp==='scrub'){const k=.9+(t.t-.5)*.16;c.copy(_heathC).multiplyScalar(k);} /* S2696 — the Mark's scrub is juniper and heather, dark and blue-green, not the Gatelands' bright blob */
        if(t.cold&&sp==='snowpine'){const k=.9+(t.t-.5)*.16;c.setRGB(k*.74,k*.84,k);} /* S2908 — the Mark’s snow-pines blue-black spires (P10b's Snowy Peaks, OG-147), not green: the tint was a multiplier round white that lifted the green; this one cools the needles and lays the snow on them in blue shade */
      },solR=sp==='scrub'?0:({oak:.85,oakAutumn:.85,birch:.35,birchAutumn:.35,spruce:.45,pine:.45}[sp]||.5);
      if(sp==='scrub'){ /* S2763 — the Mark's scrub is the juniper; each half names its own trees */
        for(const L of [trees[sp].filter(t=>!t.cold),trees[sp].filter(t=>t.cold)]){if(!L.length)continue;
          place(L,L[0].cold?'juniper':'scrub',L[0].cold?(t,c)=>{const k=.86+(t.t-.5)*.24;c.setRGB(k,k*1.02,k*1.04);}:tint,true,solR);
          const im=group.children[group.children.length-1];if(im&&im.isInstancedMesh)im.userData.tids=L.map(t=>t.id);}
        for(const t of trees[sp])_treeRecs.push({id:t.id,x:t.x,z:t.z,h:t.h,sp,r:0});continue;}
      if(!landTrees(group,trees[sp],sp,tint,solR,sol))place(trees[sp],sp,tint,true,solR); // S1182 (F3): the new look draws the leafy kinds and conifers from leaf cards, at the same places
      {const im=group.children[group.children.length-1];if(im&&im.isInstancedMesh)im.userData.tids=trees[sp].map(t=>t.id);
        for(const t of trees[sp])_treeRecs.push({id:t.id,x:t.x,z:t.z,h:t.h,sp,r:solR*t.s*(t.g||1)});} /* S1511 — felling's records */
    }
    {const by={},rt=(t,c)=>{c.setRGB(.9+t.ny*.1,.9+t.ny*.08,.9);};rocks.forEach(r=>{r.sink=r.sink||0;(by[r.proto]||(by[r.proto]=[])).push(r);});
      for(const k in by){place(by[k],k,rt,true,.55);
        /* S3026 — the foreshore's rocks (S2979) took 78k triangles and 22 calls from Dunmore's street at Middle, all of them 170-320 m off
           (QA, S3025: the street over the 2.4 M ceiling). A shore chunk's rocks are a THREE.LOD at the chunk's middle: the rocks as they were
           within 120 m, past it the same rocks from rockProto's far copy, a quarter of the triangles and no shadow. The solids are the near's */
        if(k.startsWith('rock_shore_')){const near=group.children.pop(),lod=new THREE.LOD();lod.name='shore rocks';lod.position.set(ox+CHUNK/2,0,oz+CHUNK/2);
          place(by[k],rockProto('shore',k.slice(11),true),rt,false,0);const far=group.children.pop();
          for(const m of [near,far])m.position.set(-ox-CHUNK/2,0,-oz-CHUNK/2);lod.addLevel(near,0);lod.addLevel(far,120);group.add(lod);}}}
    /* S2980 — white water round the foreshore's rocks that stand in the sea (S2979's shoreRockRoll; P10b's *Coastal Cliffs*, OG-147: every
       rock at the water stands in surf). S2897's ring, smaller (out 1.2–3.5 m by the rock's size, 12 spokes, 48 triangles), one mesh a chunk
       in the stacks' surf material, laid 0.3 m over the sea. The new look only (shoreRockRoll's rocks are). */
    {const W=[];for(const r of rocks)if(r.surf)W.push({x:r.x,z:r.z,r:r.s*.85});
      if(W.length){const m=new THREE.Mesh(stackSurfGeo(W,S=>Math.min(3.5,1.2+S.r*.6),12),stackSurfMat());m.name='rock surf';m.userData.rockSurf=W.length;
        m.renderOrder=1;m.castShadow=false;m.receiveShadow=false;m.onBeforeRender=stackSurfBreathe;group.add(m);}} // S264 — one instanced mesh per kind of rock in the chunk
    place(bushes.filter(t=>!t.cold),'bush',(t,c)=>{c.setRGB(.92+(t.s-1)*.2,1,.9);if(t.sn)c.lerp(_snowBushC,.55*t.sn);},false,0);
    place(bushes.filter(t=>t.cold),'heath',(t,c)=>{const k=.85+(t.s-1)*.3;c.setRGB(k,k*.97,k*.98);if(t.sn)c.lerp(_snowBushC,.3*t.sn);},false,0); /* S2763 — in the Mark a bush is a clump of heather, frosted where the snow lies */ /* S2073 — a bush in the Mark's snow is frosted, not bright green */
    if(embers.length){place(embers,'ember',(t,c)=>{c.setRGB(1,1,1);},false,0);const gl=group.children[group.children.length-1];if(gl&&gl.isInstancedMesh){gl.material=new THREE.MeshBasicMaterial({vertexColors:true});}}
  }

  // ── Chunk terrain ────────────────────────────────────────────────────
  // v80 S134 — a chunk built before a neighbouring cell's rivers, lakes and inlets were loaded has uncarved ground
  // over them (a green sheet at a river's end, no collision under it). When a cell's water arrives, the chunks it
  // touches take their heights and colours again.
  function refreshChunkTerrain(ch){terrResegment(ch);const geo=ch.terrain;const pa=geo.attributes.position;const col=geo.attributes.color;const ox=ch.cx*CHUNK,oz=ch.cz*CHUNK;const c=_tmpC;
    TERR_DRAW.on++;try{for(let i=0;i<pa.count;i++){const x=pa.getX(i)+ox+CHUNK/2,z=pa.getZ(i)+oz+CHUNK/2;const h=worldH(x,z);pa.setY(i,h);const ny=slopeNormalY(x,z);groundColor(x,z,h,ny,c);col.setXYZ(i,c.r,c.g,c.b);}}finally{TERR_DRAW.on--;}
    pa.needsUpdate=true;col.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();landMask(geo,ox,oz);landGrassDrop(ch);try{shoreSurf(ch);}catch(e){console.warn('shore surf',e);}} // S1184 (F3): new heights (a stamp, a river) leave no grass floating; it grows again on the new ground
  /* S2793 — a chunk built before a terraced town's stamp was laid takes the town's 2 m vertices when it is refreshed (and gives them back
     when the stamp goes): a new sheet of the right count, its colours and mask written by refreshChunkTerrain as for any chunk */
  function terrResegment(ch){const sg=terrChunkSegs(ch.cx,ch.cz);if((ch.segs||SEGS)===sg||!ch.mesh)return;
    const geo=new THREE.PlaneGeometry(CHUNK,CHUNK,sg,sg);geo.rotateX(-Math.PI/2);geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3));
    const old=ch.terrain;ch.mesh.geometry=geo;ch.terrain=geo;ch.segs=sg;old.dispose();}
  // S252 — stamps that arrive after a chunk was built (a cell placing its doors and pads after you jumped, fast-travelled
  // or loaded a save into it) left the chunk's trees, bushes and rocks standing on them: a forest in a fort's courtyard.
  // Scatter skips a stamp's core, so take out what stands in one now (the mesh's last instance fills the gap), drop its
  // collider and tree point, and refresh the ground so the stamp's flattening shows. Nothing is rebuilt or respawned.
  function clearScatterUnder(stamps){let n=0;const m=new THREE.Matrix4(),v=new THREE.Vector3(),c=new THREE.Color();
    for(const ch of chunks.values()){const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK;const hit=stamps.filter(st=>st.x+st.r>x0&&st.x-st.r<x0+CHUNK&&st.z+st.r>z0&&st.z-st.r<z0+CHUNK);if(!hit.length)continue;const inSt=(st,x,z)=>Math.hypot(x-st.x,z-st.z)<st.r&&(!st.inside||st.inside(x,z)); /* S2491 — a stamp of a shape clears only its shape */
      const gone=[];for(const o of ch.group.children){if(!o.isInstancedMesh||!o.userData.scatter)continue;let k=0;const T=o.userData.tids;
        for(let i=0;i<o.count;){o.getMatrixAt(i,m);v.setFromMatrixPosition(m);if(!hit.some(st=>inSt(st,v.x,v.z))){i++;continue;}
          gone.push(v.x,v.z);k++;const last=o.count-1;if(i<last){o.getMatrixAt(last,m);o.setMatrixAt(i,m);if(o.instanceColor){o.getColorAt(last,c);o.setColorAt(i,c);}}if(T){T[i]=T[last];T.length=last;}o.count=last;} // the last instance takes the gap (and its tree's id, S1511)
        if(k){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;n+=k;}}
      if(gone.length){const at=(x,z)=>{for(let i=0;i<gone.length;i+=2)if(Math.abs(gone[i]-x)<.05&&Math.abs(gone[i+1]-z)<.05)return true;return false;}; // float32 positions against the colliders' own
        for(let i=ch.sol.length-1;i>=0;i--)if(at(ch.sol[i].cx,ch.sol[i].cz))ch.sol.splice(i,1);
        if(ch.treePts){const tp=[];for(let i=0;i<ch.treePts.length;i+=2)if(!hit.some(st=>inSt(st,ch.treePts[i],ch.treePts[i+1])))tp.push(ch.treePts[i],ch.treePts[i+1]);ch.treePts=tp;}}
      if(typeof stumpsClearUnder==='function')stumpsClearUnder(ch,hit); /* S1511 — no tree to fell, and no stump, in a stamp's core */
      refreshChunkTerrain(ch);}
    return n;}
  function refreshChunksNearWater(feats){let n=0;for(const ch of chunks.values()){const cx0=ch.cx*CHUNK,cz0=ch.cz*CHUNK;let hit=false;
      for(const f of feats){const reach=(f.w!=null?f.w:f.r||0)+(f.blend||0)+CHUNK;if(f.pts){for(const p of f.pts){if(p[0]>cx0-reach&&p[0]<cx0+CHUNK+reach&&p[1]>cz0-reach&&p[1]<cz0+CHUNK+reach){hit=true;break;}}}else if(f.x!=null&&f.x>cx0-reach&&f.x<cx0+CHUNK+reach&&f.z>cz0-reach&&f.z<cz0+CHUNK+reach)hit=true;if(hit)break;}
      if(hit){refreshChunkTerrain(ch);n++;}}return n;}
  function buildChunk(cx,cz){
    const key=chunkKey(cx,cz);
    if(chunks.has(key))return;
    const ox=cx*CHUNK,oz=cz*CHUNK;
    const sg=terrChunkSegs(cx,cz),geo=new THREE.PlaneGeometry(CHUNK,CHUNK,sg,sg); /* S2793 — a terraced town's chunks 2 m a vertex, so its edges are drawn */
    geo.rotateX(-Math.PI/2);
    const pa=geo.attributes.position;
    const colArr=new Float32Array(pa.count*3);
    const c=_tmpC;
    TERR_DRAW.on++;try{for(let i=0;i<pa.count;i++){
      const x=pa.getX(i)+ox+CHUNK/2,z=pa.getZ(i)+oz+CHUNK/2;
      const h=worldH(x,z);
      pa.setY(i,h);
      const ny=slopeNormalY(x,z);
      groundColor(x,z,h,ny,c);
      colArr[i*3]=c.r;colArr[i*3+1]=c.g;colArr[i*3+2]=c.b;
    }}finally{TERR_DRAW.on--;}
    geo.setAttribute('color',new THREE.BufferAttribute(colArr,3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    landMask(geo,ox,oz); // S1180 (F3): the new look's land reads roads, stamps, woods and fields per vertex; nothing on the old look
    const mesh=new THREE.Mesh(geo,terrainMat);
    mesh.position.set(ox+CHUNK/2,0,oz+CHUNK/2);
    mesh.receiveShadow=true;
    const group=new THREE.Group();
    group.add(mesh);
    const sol=[];
    scatterChunk(cx,cz,group,sol);
    buildRoadRibbons(cx,cz,group);
    sc.add(group);
    const ch={cx,cz,group,sol,terrain:geo,mesh,segs:sg,enemies:[],herbs:[],treePts:_treePts.slice(),trees:_treeRecs.slice()};
    chunks.set(key,ch);
    try{shoreSurf(ch);}catch(e){console.warn('shore surf',e);} // S2951: the surf along its waterline (the new look's Gatelands)
    spawnChunkEncounters(ch);
    spawnChunkHerbs(ch);spawnSeaHerbs(ch);spawnChunkVeins(ch);spawnChunkStumps(ch);spawnWreck(ch);spawnWhaleFall(ch);spawnSunkenVillage(ch);spawnSunkenQuarter(ch);spawnFishSchool(ch);
  }
  function dropChunk(key){
    const ch=chunks.get(key);if(!ch)return;
    despawnChunkEncounters(ch);
    if(ch.fish){const i=LIFE.fish.indexOf(ch.fish);if(i>=0)LIFE.fish.splice(i,1);hcSchoolDrop(ch.fish);} /* S1599 — the kit's herring is shared by every school: the school's own cone goes back before the dispose below */
    ch.herbs.forEach(h=>{if(h.g&&h.g.parent)h.g.parent.remove(h.g);const i=ZONES.world.herbs.indexOf(h);if(i>=0)ZONES.world.herbs.splice(i,1);});ch.herbs.length=0;
    if(ch.loot&&typeof ZONE_CORPSES!=='undefined')ch.loot.forEach(c=>{const i=ZONE_CORPSES.indexOf(c);if(i>=0)ZONE_CORPSES.splice(i,1);});
    landGrassDrop(ch); // S1181 (F3): the grass's blade and flower are shared by every chunk; only its instances go
    sc.remove(ch.group);
    ch.terrain.dispose();if(ch.surf)ch.surf.geometry.dispose();
    ch.group.traverse(o=>{if(o.isInstancedMesh){o.geometry.dispose();o.dispose();}else if(o.userData.rockSurf)o.geometry.dispose();});
    chunks.delete(key);
  }
  // Keep the ring around (x,z) current. `sync` builds everything now
  // (used on entry, behind the fade); otherwise builds are time-sliced.
  function stream(x,z,sync){
    const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);
    if(cx!==lastCX||cz!==lastCZ){
      lastCX=cx;lastCZ=cz;
      // Drop far chunks.
      for(const key of Array.from(chunks.keys())){
        const ch=chunks.get(key);
        if(Math.abs(ch.cx-cx)>RADIUS+1||Math.abs(ch.cz-cz)>RADIUS+1)dropChunk(key);
      }
      // Queue missing chunks nearest-first.
      buildQueue.length=0;
      const maxC=Math.ceil(SIZE*GRID/CHUNK)-1;
      for(let dz=-RADIUS;dz<=RADIUS;dz++)for(let dx=-RADIUS;dx<=RADIUS;dx++){
        const qx=cx+dx,qz=cz+dz;
        if(qx<0||qz<0||qx>maxC||qz>maxC)continue;
        if(!chunks.has(chunkKey(qx,qz)))buildQueue.push({cx:qx,cz:qz,d:dx*dx+dz*dz});
      }
      buildQueue.sort((a,b)=>a.d-b.d);
    }
    if(sync){while(buildQueue.length){const b=buildQueue.shift();buildChunk(b.cx,b.cz);}return;}
    const t0=performance.now();while(buildQueue.length&&performance.now()-t0<4){const b=buildQueue.shift();buildChunk(b.cx,b.cz);} // budgeted: light chunks batch, heavy ones go one per frame
  }

  // ── Far terrain (coarse, whole world, sits just under the near tiles) ─
  /* S2491 — a place open to the sky under the land (a stamp of a shape with farR: the Forgotten Aqueducts' sinkhole and its halls) takes the
     far ground down with it, as S2190's sinks do: a far point goes 3 m under the stamp's y when any ground within one far step of it is in
     the stamp's shape, so no far triangle rises through the hole or the halls (the far sheet was the land 3 m down, a floor across the hole
     and an orange slope through the halls past it). farSinkUnder() does it to the far sheets built before the stamp was added. -> points moved */
  function farSinkHoles(geo,ox,oz,st){let n=0;const pa=geo.attributes.position;
    for(const t of STAMPS){if(!t.farR||t.off||!t.inside)continue;const R=t.r+st*1.5,cx=t.x-ox-SIZE/2,cz=t.z-oz-SIZE/2;if(cx<-SIZE/2-R||cx>SIZE/2+R||cz<-SIZE/2-R||cz>SIZE/2+R)continue;
      for(let i=0;i<pa.count;i++){const vx=pa.getX(i),vz=pa.getZ(i);if(Math.abs(vx-cx)>R||Math.abs(vz-cz)>R||pa.getY(i)<=t.y-3)continue;let hit=false;
        for(let b=-4;b<=4&&!hit;b++)for(let a=-4;a<=4;a++)if(t.inside(vx+ox+SIZE/2+a*st/4,vz+oz+SIZE/2+b*st/4)){hit=true;break;}
        if(hit){pa.setY(i,t.y-3);n++;}}}
    /* S2524 — a stamp of a height (farFn: the Frostborn Vault's gorge): a far point within one step of its shape goes 3 m under the least of
       the ground round it (its own and eight points half a step off), so a far triangle spanning the gorge's wall never stands in front of it */
    for(const t of STAMPS){if(!t.farFn||t.off||!t.fn)continue;const R=t.r+st,cx=t.x-ox-SIZE/2,cz=t.z-oz-SIZE/2;if(cx<-SIZE/2-R||cx>SIZE/2+R||cz<-SIZE/2-R||cz>SIZE/2+R)continue;
      for(let i=0;i<pa.count;i++){const vx=pa.getX(i),vz=pa.getZ(i);if(Math.abs(vx-cx)>R||Math.abs(vz-cz)>R)continue;const wx=vx+ox+SIZE/2,wz=vz+oz+SIZE/2;let hit=false,lo=1e9;
        for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const x=wx+a*st/2,z=wz+b*st/2;if(t.inside(x,z))hit=true;lo=Math.min(lo,worldH(x,z));}
        if(hit&&lo-3<pa.getY(i)){pa.setY(i,lo-3);n++;}}}
    return n;}
  function farSinkUnder(){let n=0;if(!sc)return 0;for(const o of sc.children){const F=o.userData&&o.userData.far;if(!F)continue;const k=farSinkHoles(o.geometry,F.ox,F.oz,F.st);if(k){o.geometry.attributes.position.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();n+=k;}}return n;}
  function buildFar(){}
  function buildFarFor(cell){
    const n=Math.floor(SIZE/(cell.home?FAR_STEP:FAR_STEP*2));
    const geo=new THREE.PlaneGeometry(SIZE,SIZE,n,n);
    geo.rotateX(-Math.PI/2);
    const pa=geo.attributes.position;
    const colArr=new Float32Array(pa.count*3);
    const c=_tmpC;
    /* S2987 — on the new look each far vertex says whether its ground is cold (the Mark's), for the far material's rock ribs (landFarMat, js/89) */
    const farNew=typeof LAND!=='undefined'&&LAND.on,coldArr=farNew?new Float32Array(pa.count):null;
    for(let i=0;i<pa.count;i++){
      const x=pa.getX(i)+cell.ox+SIZE/2,z=pa.getZ(i)+cell.oz+SIZE/2;
      const h=worldH(x,z);
      if(coldArr)coldArr[i]=snowLineAt(x,z)<30?1:0;
      pa.setY(i,h-3.0); // horizon only: sits well under the near tiles so it never pokes through
      const ny=slopeNormalY(x,z);
      groundColor(x,z,h,ny,c);
      // Forested regions read as canopy from afar — darken/green the far
      // mesh by tree density so the treeline pop-in is less abrupt.
      const dens=regionScalar(x,z,'density');
      // S521 — the autumn wood's canopy russet from afar, as its trees are near
      if(h>1.6&&h<30){if(dominantRegion(x,z).r.biome==='autumn')_tmpC2.setRGB(.5,.26,.1);else _tmpC2.setRGB(.22,.36,.18);c.lerp(_tmpC2,Math.min(.75,dens*.9));}
      /* S2907 — the Mark's stands from afar: the snow-pine's own dark (blue-black spires, a little snow on them) over the snow, by the stand's field */
      {const ms=markStand(x,z,ny,h);if(ms>0)c.lerp(_tmpC2.setRGB(.07,.11,.12),Math.min(1,ms/.3)*.72);}
      /* match the near tiles: the old look's detail texture averages ~0.72; S2702 — on the new look the land's own albedo cut (89's landCol:
         the country at LAND.k's .5, snow and pale ground at .82), so a far fell's rock is as dark as the near rock and its snow as bright */
      if(window.OG_LOOK==='new'&&typeof LAND!=='undefined'){const l=c.r*.299+c.g*.587+c.b*.114,k=LAND.k.value.x;let cut=k+(.82-k)*sstep(.5,.78,l);
        /* S3063 — a warm crag keeps landCol's lighter cut (.66 by its slope, not the Mark's slate or a sea cliff), so near and far meet */
        const rk=sstep(.32,.55,1-ny)*(1-sstep(.01,.05,c.b-c.r)*(1-sstep(.4,.6,l)))*(1-sstep(.62,.8,l));cut+=(.66-cut)*rk;c.multiplyScalar(cut);}
      else c.multiplyScalar(.72);
      colArr[i*3]=c.r;colArr[i*3+1]=c.g;colArr[i*3+2]=c.b;
    }
    /* S2190 — a place cut into the world's ground (the cove, the falls, the ice mouth) sinks its 4 m points under its floor (offroadStamps).
       One far vertex on a sunk point dropped to it while its neighbours 32 m off kept the land, so a far triangle sloped up through the cut
       (the cove's water, once its cut was the inlet alone): every corner of a far square holding a sunk point goes under that sink */
    {const st=SIZE/n,lo=new Map();for(const t of STAMPS){if(!t.sink)continue;const fx=(t.x-cell.ox)/st,fz=(t.z-cell.oz)/st;if(fx<-1||fz<-1||fx>n+1||fz>n+1)continue;
        const i0=Math.floor(fx),j0=Math.floor(fz);for(let j=j0;j<=j0+1;j++)for(let i=i0;i<=i0+1;i++){if(i<0||j<0||i>n||j>n)continue;const q=j*(n+1)+i,y=t.y-3;if(!(lo.get(q)<=y))lo.set(q,y);}}
      if(lo.size)for(let i=0;i<pa.count;i++){const q=Math.round((pa.getZ(i)+SIZE/2)/st)*(n+1)+Math.round((pa.getX(i)+SIZE/2)/st),y=lo.get(q);if(y!==undefined&&y<pa.getY(i))pa.setY(i,y);}}
    /* S2882 — a cliff to the shore (the Gatelands' sea cliffs, OG-147's Coastal Cliffs): one far square spans the brink, so its triangle
       from a point on the top to one on the strand stood up to half the cliff's height over the near strand, a pale smooth dome at the cliff's
       foot. A far point 6 m or more over the least of its eight neighbours, where that least is the shore (under 7 m), goes 3 m under the least
       ground within half a step of it and those neighbours; from afar the brink stands one step further in, still steep.S3135: 4 m, not 6, since the
       cliff's foot now stands in the water where the coverage thins (coastCliffBase), and a far point 4 to 6 m up stood 0.2 m over the sea there. */
    {const st=SIZE/n,N=n+1,hs=new Float32Array(N*N),dn=[];for(let i=0;i<pa.count;i++)hs[i]=pa.getY(i)+3;
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,h=hs[q];if(h<4||h>90)continue;let lo=h;
        for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>n||jj>n)continue;lo=Math.min(lo,hs[jj*N+ii]);}
        if(lo>=7||h-lo<4)continue;const x=pa.getX(q)+cell.ox+SIZE/2,z=pa.getZ(q)+cell.oz+SIZE/2;
        for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(a||b)lo=Math.min(lo,worldH(x+a*st/2,z+b*st/2));
        dn.push(q,lo-3);}
      for(let k=0;k<dn.length;k+=2)if(dn[k+1]<pa.getY(dn[k]))pa.setY(dn[k],dn[k+1]);}
    farSinkHoles(geo,cell.ox,cell.oz,SIZE/n);
    geo.setAttribute('color',new THREE.BufferAttribute(colArr,3));
    if(coldArr)geo.setAttribute('aCold',new THREE.BufferAttribute(coldArr,1));
    geo.computeVertexNormals();
    const fm=new THREE.Mesh(geo,coldArr?landFarMat():VC_MAT);fm.userData.far={ox:cell.ox,oz:cell.oz,st:SIZE/n};
    fm.position.set(cell.ox+SIZE/2,0,cell.oz+SIZE/2);
    sc.add(fm);return fm;
  }

  // ── Sky, water, sun ──────────────────────────────────────────────────
  function buildSky(){
    const cv=document.createElement('canvas');cv.width=8;cv.height=256;
    const ctx=cv.getContext('2d');
    const g=ctx.createLinearGradient(0,0,0,256);
    // Luminance gradient only; material.color carries the hue per frame.
    g.addColorStop(0,'#6f7f92');g.addColorStop(.45,'#b9c3cc');g.addColorStop(.62,'#ffffff');g.addColorStop(1,'#ffffff');
    ctx.fillStyle=g;ctx.fillRect(0,0,8,256);
    const tex=new THREE.CanvasTexture(cv);
    skyMat=new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,fog:false,depthWrite:false});
    skyDome=new THREE.Mesh(new THREE.SphereGeometry(2900,24,12,0,Math.PI*2,0,Math.PI*.62),skyMat);
    skyDome.renderOrder=-1;
    sc.add(skyDome);
    sc.userData.skyRingMat=skyMat; // lets the engine's night tint reach it if it ever runs
  }
  function buildWater(){
    // S2714 — on the new look the sea's own colour is deep water's, not a lit cyan: 0x2f7fb2 under the hour's sun (1.6 at noon) clipped to a pale
    // Caribbean turquoise from any height, on every island, and the island's tint (LIGHT_PAL's sea) could only shade it. The sheen and the
    // sky's reflection (landWater) now carry the brightness at a low angle, the island's tint the hue (Aurenne's still turquoise).
    // S2718 — the sea's body by island (seaBody, below): measured on the Gatelands' coast at 13h the near water was (42,125,136), a teal
    // made almost wholly by the lit body (the sky's reflection alone gave (6,35,50)). The Gatelands' and the Mark's body is a dark slate,
    // 0x101c34, which gives (42,82,119), Coastal Cliffs' dark blue-grey; Aurenne keeps S2714's 0x103c50 for its turquoise.
    const wmat=new THREE.MeshLambertMaterial({color:LAND.on?0x103c50:0x2f7fb2,emissive:LAND.on?0x03141c:0x0a2a40,transparent:true,opacity:.8});
    wmat.onBeforeCompile=sh=>{waterShader(sh);if(LAND.on)landWater(sh);wmat.userData.shader=sh;}; // S1180 (F3): the new look's sheen and glint
    water=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000,140,140),wmat);
    water.rotation.x=-Math.PI/2;
    water.position.y=SEA_Y;
    water.receiveShadow=true;
    sc.add(water);
  }
  // ═══ LIGHT POOL ════════════════════════════════════════════════════
  // A fixed set of point lights lives in the scene for the whole session;
  // the world registers virtual light *sources* (lamps, fires, torches,
  // glows) and the nearest ones are mapped onto the pool every quarter
  // second. The light count never changes, so three.js never recompiles
  // every material — which is what froze the game whenever a settlement,
  // camp or torch appeared or vanished.
  const LPOOL=[],LSRC=[];const LPOOL_N=qualityRow().lights; /* S1341 — 24, 12 at Low (QUALITY); read once, at the start */
  class VLight{constructor(color,intensity,distance,owner){this.color=new THREE.Color(color);this.intensity=intensity;this.distance=distance;this.position=new THREE.Vector3();this.follow=null;this.owner=owner||null;this.visible=true;}}
  function regLight(color,intensity,distance,owner){const v=new VLight(color,intensity,distance,owner);LSRC.push(v);return v;}
  function unregLights(owner){for(let i=LSRC.length-1;i>=0;i--)if(LSRC[i].owner===owner)LSRC.splice(i,1);}
  function unregLight(v){const i=LSRC.indexOf(v);if(i>=0)LSRC.splice(i,1);}
  // a real PointLight the engine keeps mutating (enemy glows): register a source that copies it each tick
  function mirrorLight(el){const v=regLight(el.color.getHex(),el.intensity,el.distance,'mirror');v.mirror=el;return v;}
  const _lwp=new THREE.Vector3();let _lpT=0;
  // Sweep: any real PointLight that isn't the pool (engine-made door glows, fort torches, herb
  // glows, enemy lights) becomes a virtual source following its parent, and leaves the scene.
  // Runs every tick so the scene's light count never changes after build.
  const _poolSet=new Set();
  function sweepLights(){
    if(!_poolSet.size)LPOOL.forEach(L=>_poolSet.add(L));
    const found=[];sc.traverse(o=>{if(o.isPointLight&&!_poolSet.has(o))found.push(o);});
    const now=performance.now();
    for(const l of found){const par=l.parent;
      if(l._swept){ /* the engine re-added a light we already mirror (the torch does this every frame) */ l._swept._seen=now;par&&par.remove(l);continue;}
      l.getWorldPosition(_lwp);const v=regLight(l.color.getHex(),l.intensity,l.distance||10,'swept');v.mirror=l;v.position.copy(_lwp);v._seen=now;
      if(par&&par!==sc){v.follow=par;v.offset=l.position.clone();}else{v.loose=true;}
      par&&par.remove(l);l._swept=v;}
  }
  function inScene(o){let p=o;while(p){if(p===sc)return true;p=p.parent;}return false;}
  function tickLightPool(dt){
    _lpT-=dt;if(_lpT>0&&LSRC.length>40)return;_lpT=.12;
    const cand=[];
    const nowMs=performance.now();
    for(let i=LSRC.length-1;i>=0;i--){const v=LSRC[i];if(v.mirror){const m=v.mirror;v.intensity=m.intensity;v.color.copy(m.color);
      if(v.follow){if(!inScene(v.follow)){LSRC.splice(i,1);continue;}v.follow.getWorldPosition(_lwp);if(v.offset)_lwp.add(v.offset);v.position.copy(_lwp);}
      else{v.position.copy(m.position);if(v.loose&&nowMs-(v._seen||0)>1200){LSRC.splice(i,1);continue;} /* a loose light the engine stopped re-adding is gone */}
      if(m.intensity===0&&v._zeroT>20){LSRC.splice(i,1);continue;}v._zeroT=m.intensity===0?(v._zeroT||0)+.25:0;}}
    for(const v of LSRC){if(!v.visible||v.intensity<=0)continue;if(v.follow&&!v.mirror){v.follow.getWorldPosition(_lwp);v.position.copy(_lwp);}const d=Math.hypot(v.position.x-px,v.position.z-pz);if(d>v.distance+90)continue;cand.push([d,v]);}
    cand.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<LPOOL.length;i++){const L=LPOOL[i];const c=cand[i];if(!c){L.intensity=0;continue;}const v=c[1];L.position.copy(v.position);L.color.copy(v.color);L.intensity=v.intensity;L.distance=v.distance;}
  }
  function buildLights(){
    for(let i=0;i<LPOOL_N;i++){const L=new THREE.PointLight(0xffffff,0,10);L.position.set(0,-100,0);sc.add(L);LPOOL.push(L);}
    sun=new THREE.DirectionalLight(0xfff0d0,1.15);
    sun.castShadow=true;
    sun.shadow.mapSize.set(qualityRow().shadow,qualityRow().shadow);
    const S=qualityRow().box; /* S1341 — 70 m, Low 45, High 100 (QUALITY) */
    sun.shadow.camera.left=-S;sun.shadow.camera.right=S;sun.shadow.camera.top=S;sun.shadow.camera.bottom=-S;
    sun.shadow.camera.near=1;sun.shadow.camera.far=420;
    sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.6;
    sun.shadow.camera.updateProjectionMatrix(); // bounds above don't apply until this runs
    sunTarget=new THREE.Object3D();
    sc.add(sunTarget);sun.target=sunTarget;sc.add(sun);
    amb=new THREE.AmbientLight(0x90a0c0,.55);sc.add(amb);
    hemi=new THREE.HemisphereLight(0xbcd6ff,0x6b7a48,.55);sc.add(hemi);
  }

  // ── v80 S148: what's in the sky ──────────────────────────────────────
  // The dome was flat colour. A sun and a moon now ride the same angle the sun *light* uses, so the
  // disc is where the shadows say it is; stars come up with the existing night factor; and the
  // weather draws a curtain over all three — a storm has no stars.
  const SKY={built:false,sun:null,moon:null,moonDark:null,stars:null,R:620};
  function buildSkyBodies(){
    if(SKY.built||!sc)return;SKY.built=true;
    const sunGeo=new THREE.CircleGeometry(26,28);
    SKY.sun=new THREE.Mesh(sunGeo,new THREE.MeshBasicMaterial({color:0xfff3c8,transparent:true,opacity:0,fog:false,depthWrite:false}));
    SKY.sun.renderOrder=-3;sc.add(SKY.sun);
    SKY.moon=new THREE.Mesh(new THREE.CircleGeometry(17,26),new THREE.MeshBasicMaterial({color:0xe8ecf2,transparent:true,opacity:0,fog:false,depthWrite:false}));
    SKY.moon.renderOrder=-3;sc.add(SKY.moon);
    // the phase is a second disc in the sky's own colour, slid across the face
    SKY.moonDark=new THREE.Mesh(new THREE.CircleGeometry(17.4,26),new THREE.MeshBasicMaterial({color:0x0b1020,transparent:true,opacity:0,fog:false,depthWrite:false}));
    SKY.moonDark.renderOrder=-2;sc.add(SKY.moonDark);
    const N=760,pos=new Float32Array(N*3),sz=new Float32Array(N);
    for(let i=0;i<N;i++){
      const u=Math.random()*Math.PI*2,v=Math.random();const el=Math.asin(.06+v*.94); // upper sky only
      pos[i*3]=Math.cos(u)*Math.cos(el);pos[i*3+1]=Math.sin(el);pos[i*3+2]=Math.sin(u)*Math.cos(el);
      sz[i]=.6+Math.random()*Math.random()*2.4;
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aSize',new THREE.BufferAttribute(sz,1));
    SKY.stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xf2f4ff,size:2.4,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));
    SKY.stars.renderOrder=-4;SKY.stars.frustumCulled=false;sc.add(SKY.stars);
  }
  function skyBodies(dt){
    buildSkyBodies();if(!SKY.sun)return;
    const hr=(typeof gameHour==='function')?gameHour():12;
    const t=(typeof _nightFactor==='function')?_nightFactor():0;
    const dayAng=Math.PI*(hr-6)/12;                 // the same angle the sun light rides
    const az=-.6+Math.cos(dayAng)*.9;
    const place=(o,e,R)=>{const c=Math.sqrt(Math.max(0,1-e*e));
      o.position.set(px+Math.sin(az)*R*c,worldH(px,pz)+e*R,pz+Math.cos(az)*R*c);
      o.lookAt(px,worldH(px,pz)+1.6,pz);};
    // weather draws the curtain: cloud from rain/storm/overcast/snow, plus fog
    const cur=WX.type,nxt=WX.next,mix=(nxt!==cur)?WX.k:0;
    const amt=k=>(cur===k?1:0)*(1-mix)+(nxt===k?1:0)*mix;
    const cloud=Math.min(1,amt('overcast')*.75+amt('rain')*.9+amt('storm')*1+amt('snow')*.85+amt('fog')*.95);
    const clear=1-cloud;
    const eSun=Math.sin(dayAng);
    place(SKY.sun,eSun,SKY.R);
    const horizon=sstep(-.06,.10,eSun);            // fades as it sets, gone below
    SKY.sun.material.opacity=horizon*clear*.95;
    SKY.sun.material.color.setRGB(1,.95-.12*(1-horizon),.78-.22*(1-horizon)); // redder on the horizon
    SKY.sun.visible=SKY.sun.material.opacity>.01;
    const eMoon=Math.sin(dayAng+Math.PI);
    place(SKY.moon,eMoon,SKY.R-40);
    const mUp=sstep(-.04,.12,eMoon);
    SKY.moon.material.opacity=mUp*clear*(.30+.62*t); // pale by day, bright at night
    SKY.moon.visible=SKY.moon.material.opacity>.01;
    // phase: 0 new, .5 full — the shadow disc slides off the face over a month
    const day=Math.floor((worldState.gameTimeAbsMinutes||0)/1440);
    const ph=((day+14)%29)/29;                       // day 0 is a full moon, not a dark sky
    const lit=(1-Math.cos(ph*Math.PI*2))/2;          // 0 new, 1 full
    const off=lit*34.8*(ph<.5?1:-1);                 // the shadow slides off the face and back, waxing then waning
    SKY.moonDark.position.copy(SKY.moon.position);
    SKY.moonDark.quaternion.copy(SKY.moon.quaternion);
    SKY.moonDark.translateX(off);SKY.moonDark.translateZ(.6);
    SKY.moonDark.material.color.copy(sc.background);
    SKY.moonDark.material.opacity=SKY.moon.material.opacity;
    SKY.moonDark.visible=SKY.moon.visible&&Math.abs(off)<33;
    SKY.stars.position.set(px,worldH(px,pz),pz);
    SKY.stars.scale.setScalar(SKY.R+60);
    SKY.stars.material.opacity=(LAND.on?sstep(.85,1,t):t)*clear*.9; /* S2682 — on the new look the stars wait for the blue hour, not a sunset sky. S2847: from 18.5h, not 18.2h (0.6 at the gates’ dusk of 18.5h, against P10b’s Gate Light, which has none; 0 there now, 0.2 at 18.6h, full by 19h) */
    SKY.stars.visible=SKY.stars.material.opacity>.01;
  }
  // ── Atmosphere per frame (sky/fog/lights blend by region + time) ─────
  const _atm={sky:new THREE.Color(),fog:new THREE.Color(),cur:null};
  const NIGHT_SKY=new THREE.Color(0x0b1020),NIGHT_FOG=new THREE.Color(0x0e1420);
  const _dayC=new THREE.Color();
  function atmosphere(dt){
    const ws=regionWeights(px,pz);
    _atm.sky.setRGB(0,0,0);_atm.fog.setRGB(0,0,0);let den=0;
    for(const e of ws){
      if(e.w<=0)continue;
      const b=BIOME_PROFILES[e.r.biome];
      _dayC.setHex(b.bgCol);_atm.sky.r+=_dayC.r*e.w;_atm.sky.g+=_dayC.g*e.w;_atm.sky.b+=_dayC.b*e.w;
      _dayC.setHex(b.fogCol);_atm.fog.r+=_dayC.r*e.w;_atm.fog.g+=_dayC.g*e.w;_atm.fog.b+=_dayC.b*e.w;
      den+=e.w*b.fogDen;
    }
    // The authored forest sky is very dark (it was a canopy-ceiling reading);
    // in an open world the sky above a forest is still sky. Lift toward the
    // plains sky so the dome stays plausible.
    _dayC.setHex(BIOME_PROFILES.plains.bgCol);_atm.sky.lerp(_dayC,.55);
    const t=(typeof _nightFactor==='function')?_nightFactor():0;
    if(LAND.on)den=landHour(ws,den); /* S2682 — the new look's sky and haze by the hour and the island (89-world-land.js) */
    else{_atm.sky.lerp(NIGHT_SKY,t);_atm.fog.lerp(NIGHT_FOG,t*.92);}
    WX.fogMul=1;WX.sunMul=1;WX.fogFloor=0;applyWeather();if(typeof veilHaze==='function')veilHaze(_atm.fog);den*=WX.fogMul;if(WX.fogFloor>0)den=Math.max(den,WX.fogFloor); // v80 S145
    if(cameraUnderwater()){_atm.sky.setHex(0x1a4a6a);_atm.fog.setHex(0x1a4a6a);den=.06;}
    // Ease toward target so region borders never snap.
    const k=Math.min(1,dt*1.5);
    sc.background.lerp(_atm.sky,k);
    sc.fog.color.lerp(_atm.fog,k);
    // Haze thins as you climb: from a summit the whole country is in view.
    const altK=Math.max(.22,1-Math.max(0,worldH(px,pz))/130);
    // v80 S145 — the floor is clamped on the final density: the .55 × altitude scaling below was
    // swallowing four fifths of it, which is why 'fog' looked like a clear day with a tint.
    let _fogTarget=cameraUnderwater()?den:den*.55*altK*(1+t*.5);
    if(!cameraUnderwater()&&WX.fogFloor>0)_fogTarget=Math.max(_fogTarget,WX.fogFloor);
    sc.fog.density+=(_fogTarget-sc.fog.density)*Math.min(1,cameraUnderwater()?dt*6:k);
    skyMat.color.copy(sc.background).multiplyScalar(1.15);
    skyBodies(dt); // v80 S148 — sun, moon and stars
    landAtmosphere(); // S1180 (F3): the new look's sky dome follows the clock, the sky and the haze
    // Sun: elevation by hour, dimmed and cooled at night.
    const hr=(typeof gameHour==='function')?gameHour():12;
    const dayAng=Math.PI*(hr-6)/12; // 0 at 6h, π at 18h
    const elev=Math.max(.32,Math.sin(dayAng));
    const az=-.6+Math.cos(dayAng)*.9;
    sunTarget.position.set(px,worldH(px,pz),pz);
    sun.position.set(px+Math.sin(az)*260*(1-elev*.5),sunTarget.position.y+elev*260,pz+Math.cos(az)*260*(1-elev*.5));
    sun.intensity=(1.15*(1-t)+.16*t)*(WX.sunMul||1);
    sun.color.setRGB(1-.02*t,.94-.35*t,.82-.3*t);
    amb.intensity=(.55*(1-t)+.16*t)*((typeof fxOn==='function'&&fxOn('nighteye'))?1+t*2.2:1);
    hemi.intensity=.55*(1-t)+.13*t;
    if(LAND.on)landLights(); // S2682 — the new look's sun (or moon), ambient and hemisphere from the hour's curve
    // Water and sky follow the camera; grid-snap so nothing swims.
    water.position.x=Math.round(px/8)*8;water.position.z=Math.round(pz/8)*8;
    if(LAND.on)seaBody(water.material,dt);
    if(water.material.userData.shader)water.material.userData.shader.uniforms.uTime.value=performance.now()*.001;
    skyDome.position.set(px,-60,pz);
    // Music by dominant region, with hysteresis.
    const dom=dominantRegion(px,pz);
    if(dom.w>.62&&_atm.cur!==dom.r.id){
      _atm.cur=dom.r.id;
      if(typeof startMusic==='function')startMusic(dom.r.music||'road');
    }
  }
