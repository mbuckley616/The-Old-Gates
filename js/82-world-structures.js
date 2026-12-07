  // ── fort compounds: a curtain wall with corner towers, a gate on the road
  // side, two barracks, banners and torches around every fort exterior.
  // S256 — the fort's keep in detail: a battered plinth, walls of coursed rubble on a mortar core, stepped buttresses, a
  // string course, dressed arrow slits, a corbelled crenellated parapet over a hipped lead roof, coursed round turrets
  // with slated caps, a round-arched doorway of voussoirs with its two plank leaves standing open, round-headed windows
  // with sills, torch brackets and the nation's banner on a pole. The old keep's footprint (11 by 9, 7.2 to the walk),
  // door, windows and lights are where they were; y 0 at the ground, the south face at +D/2.
  function fortKeepGeoHi(W,D,H,banner,rr){const P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+rr()*a*2).getHex(),wc=0x5a4a40,pale=0xc8b8a0,dk=0x2a2622,mortar=0x3e342e,iron=0x2a2624,wood=0x5a3d22;
    const frustum=(w0,d0,w1,d1,h)=>{const g=new THREE.BoxGeometry(1,h,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const up=p.getY(i)>0;p.setX(i,p.getX(i)*(up?w1:w0));p.setZ(i,p.getZ(i)*(up?d1:d0));}g.computeVertexNormals();return g;};
    const PL=1.0,DW=1.2,DY=3.0; // the plinth's height; the doorway's half-width and the arch's springing
    // the plinth splays out at the foot and runs a metre into the ground for a slope; the core behind the courses
    add(frustum(W+1.0,D+1.0,W+.3,D+.3,PL+1.0),vary(0x4a3e36,.04),0,PL/2-.5,0,0,0,0,.06);
    add(new THREE.BoxGeometry(W+.5,.18,D+.5),vary(pale,.04),0,PL+.02,0,0,0,0,.03);
    add(new THREE.BoxGeometry(W-.1,H-PL,D-1.0),mortar,0,(H+PL)/2,-.5,0,0,0,.02);
    add(new THREE.BoxGeometry(W/2-DW-.05,H-PL,1.0),mortar,-(W/2+DW)/2,(H+PL)/2,D/2-.55,0,0,0,.02);
    add(new THREE.BoxGeometry(W/2-DW-.05,H-PL,1.0),mortar,(W/2+DW)/2,(H+PL)/2,D/2-.55,0,0,0,.02);
    {const top=DY+DW+.6,s=new THREE.Shape();s.moveTo(-DW,DY);s.lineTo(-DW,top);s.lineTo(DW,top);s.lineTo(DW,DY);s.absarc(0,DY,DW,0,Math.PI,false);
      add(new THREE.ExtrudeGeometry(s,{depth:1.0,bevelEnabled:false,curveSegments:10}),mortar,0,0,D/2-1.05,0,0,0,.02);
      add(new THREE.BoxGeometry(2*DW+.1,H-top,1.0),mortar,0,(H+top)/2,D/2-.55,0,0,0,.02);
      const b=new THREE.Shape();b.moveTo(-DW,0);b.lineTo(DW,0);b.lineTo(DW,DY);b.absarc(0,DY,DW,0,Math.PI,false);b.lineTo(-DW,0);add(new THREE.ShapeGeometry(b,10),0x0c0908,0,0,D/2-.95,0,0,0,0);}
    // courses of rubble on each face, laid broken-joint, leaving the doorway and the windows open
    const WINX=3.4,WY=H*.62,faces=[[0,D/2,W,0],[0,-D/2,W,Math.PI],[W/2,0,D,Math.PI/2],[-W/2,0,D,-Math.PI/2]];
    for(const [fx,fz,L,ry] of faces){const south=ry===0,nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry);
      const gaps=south?[[-DW-.25,DW+.25,0,DY+DW+.4],[-WINX-.55,-WINX+.55,WY-.7,WY+.85],[WINX-.55,WINX+.55,WY-.7,WY+.85]]:[];
      for(let y=PL+.12;y<H-.05;){const ch=Math.min(H-y,.48+rr()*.26);let x=-L/2+.2;
        while(x<L/2-.25){let bl=Math.min(L/2-.2-x,.8+rr()*1.3);const g=gaps.find(q=>y+ch>q[2]&&y<q[3]&&x+bl>q[0]&&x<q[1]);
          if(g){if(x<g[0]-.05)bl=g[0]-x;else{x=g[1];continue;}}
          const t=.14+(rr()-.5)*.06,cx=x+bl/2;add(new THREE.BoxGeometry(bl-.05,ch-.05,t),vary(wc,.16),fx+tx*cx+nx*(t/2-.04),y+ch/2,fz+tz*cx+nz*(t/2-.04),0,ry,0,.05);x+=bl;}
        y+=ch;}}
    // stepped buttresses on the long sides, the string course, arrow slits in dressed surrounds
    for(const k of [-1,1])for(const q of [-1,1]){const bz=q*D*.28,bx=k*(W/2+.35);add(SK.rbox(.8,H*.5,.9,.06,1),vary(pale,.06),bx,H*.25,bz,0,0,0,.05);add(SK.rbox(.6,H*.3,.75,.06,1),vary(pale,.06),bx-k*.1,H*.62,bz,0,0,0,.05);add(new THREE.BoxGeometry(.6,.4,.8),vary(pale,.05),bx-k*.12,H*.78,bz,0,0,k*.7,.04);}
    add(SK.rbox(W+.34,.24,D+.34,.06,1),vary(pale,.04),0,H*.55,0,0,0,0,.03);
    const slit=(x,y,z,ry)=>{const nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry);add(new THREE.BoxGeometry(.14,1.0,.1),0x100c0a,x+nx*.06,y,z+nz*.06,0,ry,0,0);
      for(const s of [-1,1])add(new THREE.BoxGeometry(.2,1.3,.18),vary(pale,.06),x+tx*s*.17+nx*.06,y,z+tz*s*.17+nz*.06,0,ry,0,.04);add(new THREE.BoxGeometry(.56,.2,.2),vary(pale,.06),x+nx*.07,y+.72,z+nz*.07,0,ry,0,.04);add(new THREE.BoxGeometry(.56,.14,.22),vary(pale,.06),x+nx*.07,y-.68,z+nz*.07,0,ry,0,.04);};
    for(let k=0;k<3;k++){slit(-3.5+k*3.5,H*.8,-D/2,Math.PI);slit(W/2,H*.72,-3+k*3,Math.PI/2);slit(-W/2,H*.72,-3+k*3,-Math.PI/2);}
    // the parapet: corbels carry a projecting walk, merlons on the old spacing, a hipped lead roof inside it
    for(const [fx,fz,L,ry] of faces){const nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry);
      for(let t=-L/2+.5;t<L/2-.3;t+=1.1)add(new THREE.BoxGeometry(.26,.42,.34),vary(pale,.05),fx+tx*t+nx*.14,H-.2,fz+tz*t+nz*.14,0,ry,0,.04);
      add(SK.rbox(L+.6,.34,.46,.06,1),vary(pale,.04),fx+nx*.2,H+.1,fz+nz*.2,0,ry,0,.03);}
    for(let k=0;k<Math.floor(W/1.4);k++)for(const s of [1,-1])add(SK.rbox(.8,.8,.46,.07,1),vary(pale,.08),-W/2+.7+k*1.4,H+.66,s*(D/2-.06),0,0,0,.05);
    for(let k=0;k<Math.floor(D/1.4);k++)for(const s of [1,-1])add(SK.rbox(.46,.8,.8,.07,1),vary(pale,.08),s*(W/2-.06),H+.66,-D/2+.7+k*1.4,0,0,0,.05);
    {const g=new THREE.ConeGeometry(Math.SQRT1_2,1,4,1);g.rotateY(Math.PI/4);g.scale(W-1.4,1.3,D-1.4);add(g,0x4a4c52,0,H+.65,0,0,0,0,.04);add(SK.rbox(W-.6,.12,D-.6,.04,1),0x6a6258,0,H+.02,0,0,0,0,.03);}
    // corner turrets: coursed round towers on a battered foot, slits, a corbelled crenellated top, a slated cone and finial
    const TT=H+2.4,R0=1.2,R1=1.4;for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const x=sx*(W/2-.2),z=sz*(D/2-.2),out=Math.atan2(sx,sz);
      add(new THREE.CylinderGeometry(R1+.05,R1+.22,PL+1.0,12),vary(0x4a3e36,.04),x,PL/2-.5,z,0,0,0,.05);
      add(new THREE.CylinderGeometry(R0,R1,TT-PL,12,2),vary(pale,.05),x,(TT+PL)/2,z,0,0,0,.08);
      for(let y=PL+.8;y<TT-.6;y+=1.3){const rad=R1-(R1-R0)*((y-PL)/(TT-PL))+.01;add(SK.torus(rad,.045,3,10),0x8a7c68,x,y,z,Math.PI/2,0,0,.03);}
      for(let q=0;q<2;q++){const a=out+(q-.5)*1.1,y=3.0+q*2.4,rad=R1-(R1-R0)*((y-PL)/(TT-PL))+.02;add(new THREE.BoxGeometry(.13,.8,.1),0x100c0a,x+Math.sin(a)*rad,y,z+Math.cos(a)*rad,0,a,0,0);}
      for(let k=0;k<7;k++){const a=k/7*Math.PI*2;add(new THREE.BoxGeometry(.26,.34,.3),vary(pale,.05),x+Math.sin(a)*(R0+.08),TT-.25,z+Math.cos(a)*(R0+.08),0,a,0,.04);}
      add(new THREE.CylinderGeometry(R0+.32,R0+.32,.3,12),vary(pale,.04),x,TT+.05,z);
      for(let k=0;k<6;k++){const a=k/6*Math.PI*2+.3;add(new THREE.BoxGeometry(.62,.55,.3),vary(pale,.07),x+Math.sin(a)*(R0+.16),TT+.47,z+Math.cos(a)*(R0+.16),0,a,0,.05);}
      for(let k=0;k<4;k++){const r1=(R0+.18)*(1-k/4),r2=(R0+.18)*(1-(k+1)/4);add(new THREE.CylinderGeometry(Math.max(.03,r2),r1,.45,12,1,true),vary(dk,.1),x,TT+.35+k*.45+.22,z,0,0,0,.05);}
      add(SK.cyl(.04,.04,.5,4),0x8a7a4a,x,TT+2.35,z);add(SK.ball(.1,6,5),0xc8a850,x,TT+2.62,z);}
    // the doorway: dressed jambs in long and short stones, a ring of voussoirs with a keystone, the leaves (shut, Session 583),
    // a threshold and the old two steps
    for(const s of [-1,1]){let y=0,k=0;while(y<DY-.02){const h=Math.min(DY-y,.5+rr()*.12),long=k++%2===0;add(SK.rbox(long?.62:.42,h-.04,.34,.05,1),vary(pale,.07),s*(DW+(long?.29:.19)),y+h/2,D/2+.03,0,0,0,.05);y+=h;}}
    for(let k=0;k<=10;k++){const a=k/10*Math.PI,key=k===5,rad=DW+(key?.36:.3);add(SK.rbox(.34,key?.72:.6,.36,.05,1),vary(pale,.07),Math.cos(a)*rad,DY+Math.sin(a)*rad,D/2+(key?.06:.03),0,0,a-Math.PI/2,.05);}
    // S583 — the leaves shut (Michael, 5 Oct: "Fortress Doors are wide open when they should probably be closed"): two leaves
    // meet in the middle of the doorway .85 in, five planks each cut to the arch, iron straps, a ring on each leaf by the meeting
    for(const s of [-1,1]){const pw=DW/5,zl=D/2-.85;
      for(let k=0;k<5;k++){const xc=s*(k+.5)*pw,top=DY+Math.sqrt(DW*DW-((k+.5)*pw)**2)-.02;add(new THREE.BoxGeometry(pw-.012,top-.13,.09),vary(wood,.12),xc,.13+(top-.13)/2,zl,0,0,0,.06);}
      for(const y of [.6,1.75,DY-.3])add(new THREE.BoxGeometry(DW-.12,.1,.03),iron,s*DW/2,y,zl+.06,0,0,0,.03);
      add(SK.torus(.09,.018,4,8),iron,s*.2,1.25,zl+.08,0,0,0,.02);}
    add(new THREE.BoxGeometry(.03,DY+DW-.1,.1),0x1a120a,0,(DY+DW)/2,D/2-.84,0,0,0,0);
    add(SK.rbox(2*DW+.3,.12,.9,.04,1),vary(pale,.05),0,.02,D/2-.4,0,0,0,.03);
    add(SK.rbox(3.6,.3,1.6,.06,1),vary(pale,.06),0,.15,D/2+1.0,0,0,0,.04);add(SK.rbox(4.4,.3,1.2,.06,1),vary(pale,.06),0,-.05,D/2+2.2,0,0,0,.04);
    // windows: a dark recess, dressed jambs, a round head and a sill on the string course; the lit panes stay the old planes
    for(const s of [-1,1]){const x=s*WINX;add(new THREE.BoxGeometry(.8,1.0,.1),0x14100c,x,WY,D/2-.06,0,0,0,0);
      for(const q of [-1,1])add(SK.rbox(.2,1.1,.24,.04,1),vary(pale,.06),x+q*.5,WY-.02,D/2+.04,0,0,0,.04);
      add(SK.torus(.5,.1,4,10,Math.PI),vary(pale,.05),x,WY+.52,D/2+.04,0,0,0,.04);add(new THREE.BoxGeometry(.8,.4,.06),0x14100c,x,WY+.55,D/2-.04,0,0,0,0);
      add(SK.rbox(1.24,.14,.4,.04,1),vary(pale,.05),x,WY-.6,D/2+.12,0,0,0,.03);}
    // torch brackets under the old flames, and the banner on a pole with its finials, cut to a point
    for(const s of [-1,1]){const x=s*2.2;add(SK.cyl(.03,.03,.55,5),iron,x,2.58,D/2+.26,Math.PI/2,0,0,.02);add(SK.lathe([[.001,0],[.06,0],[.1,.14],[.001,.14]],8),iron,x,2.6,D/2+.5,0,0,0,.02);add(SK.cyl(.02,.02,.3,4),iron,x,2.45,D/2+.36,-.8,0,0,.02);}
    add(SK.cyl(.04,.04,1.6,6),iron,0,7.02,D/2+.14,0,0,Math.PI/2,.02);for(const s of [-1,1]){add(SK.ball(.06,6,4),0xa89048,s*.82,7.02,D/2+.14);add(SK.cyl(.025,.025,.2,4),iron,s*.55,7.02,D/2+.06,Math.PI/2,0,0,.02);}
    {const b=new THREE.Shape();b.moveTo(-.6,0);b.lineTo(.6,0);b.lineTo(.6,-1.7);b.lineTo(0,-2.05);b.lineTo(-.6,-1.7);b.lineTo(-.6,0);const g=new THREE.ExtrudeGeometry(b,{depth:.03,bevelEnabled:false});add(g,banner,0,6.98,D/2+.1,0,0,0,.04);
      add(new THREE.BoxGeometry(1.2,.12,.045),new THREE.Color(banner).multiplyScalar(.6).getHex(),0,6.9,D/2+.13,0,0,0,.02);}
    return mergeParts(P);}
  const FORT_KEEP={}; // S256 — a fort keep's pieces, left by buildFortKeep (the doors step) for its compound (the next step)
  function buildFortKeep(p){
    // a stone keep whose door is the portal: a recessed arched doorway in the south face, buttresses, arrow slits,
    // a crenellated parapet, corner turrets, a banner — and solid all the way through (no corridor inside the face)
    const r=(function(){let q=(p.seed||7)%2147483647;return()=>{q=(q*48271)%2147483647;return q/2147483647;};})();
    // v80 S132 — a keep at the player's scale, with a door you can see from the gate
    const W_=11,D_=9,H_=7.2;const cx=p.x,cz=p.z-D_/2;const y=worldH(cx,cz);const c=x=>new THREE.Color(x);const parts=[];
    const wallC=c(0x5a4a40),wall2=c(0xc8b8a0),dark=c(0x2a2622); // v80 S132 — the keep in warm dark stone with pale quoins; the ring stays grey, so the two never read as one wall
    parts.push({geo:new THREE.BoxGeometry(W_,H_,D_),color:wallC,y:H_/2,jitter:.02});
    // buttresses on the long sides, a string course, arrow slits, the parapet
    for(let k=-1;k<=1;k+=2){for(let q=-1;q<=1;q+=2)parts.push({geo:new THREE.BoxGeometry(.9,H_*.8,.9),color:wall2,x:k*(W_/2+.3),z:q*(D_*.28),y:H_*.4});}
    parts.push({geo:new THREE.BoxGeometry(W_+.4,.3,D_+.4),color:wall2,y:H_*.55});
    for(let k=0;k<3;k++){parts.push({geo:new THREE.BoxGeometry(.25,1.1,.2),color:dark,x:-3.5+k*3.5,z:D_/2+.02,y:H_*.72});parts.push({geo:new THREE.BoxGeometry(.2,1.1,.25),color:dark,x:W_/2+.02,z:-3+k*3,y:H_*.72});parts.push({geo:new THREE.BoxGeometry(.2,1.1,.25),color:dark,x:-W_/2-.02,z:-3+k*3,y:H_*.72});}
    for(let k=0;k<Math.floor(W_/1.4);k++){parts.push({geo:new THREE.BoxGeometry(.8,.8,.5),color:wall2,x:-W_/2+.7+k*1.4,z:D_/2-.25,y:H_+.4});parts.push({geo:new THREE.BoxGeometry(.8,.8,.5),color:wall2,x:-W_/2+.7+k*1.4,z:-D_/2+.25,y:H_+.4});}
    for(let k=0;k<Math.floor(D_/1.4);k++){parts.push({geo:new THREE.BoxGeometry(.5,.8,.8),color:wall2,x:W_/2-.25,z:-D_/2+.7+k*1.4,y:H_+.4});parts.push({geo:new THREE.BoxGeometry(.5,.8,.8),color:wall2,x:-W_/2+.25,z:-D_/2+.7+k*1.4,y:H_+.4});}
    // corner turrets with caps
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{parts.push({geo:new THREE.CylinderGeometry(1.2,1.4,H_+2.4,8),color:wall2,x:sx*(W_/2-.2),z:sz*(D_/2-.2),y:(H_+2.4)/2,jitter:.03});parts.push({geo:new THREE.ConeGeometry(1.5,1.6,8),color:dark,x:sx*(W_/2-.2),z:sz*(D_/2-.2),y:H_+2.4+.8});});
    // the doorway: a recess in the south face with an arch, and the dark of the door itself
    parts.push({geo:new THREE.BoxGeometry(2.6,3.4,.9),color:c(0x3a2a18),z:D_/2-.3,y:1.7}); /* S583 — the shut door, far */
    parts.push({geo:new THREE.BoxGeometry(3.6,.3,1.6),color:wall2,z:D_/2+1.0,y:.15});parts.push({geo:new THREE.BoxGeometry(4.4,.3,1.2),color:wall2,z:D_/2+2.2,y:-.05}); // steps
    for(let k=-1;k<=1;k+=2)parts.push({geo:new THREE.BoxGeometry(.8,1.0,.15),color:c(0x2a2010),x:k*3.4,z:D_/2+.05,y:H_*.62}); // windows
    parts.push({geo:new THREE.TorusGeometry(1.5,.28,6,10,Math.PI),color:wall2,z:D_/2+.15,y:3.3,rx:0});
    parts.push({geo:new THREE.BoxGeometry(.35,3.4,.7),color:wall2,x:-1.55,z:D_/2+.15,y:1.7});parts.push({geo:new THREE.BoxGeometry(.35,3.4,.7),color:wall2,x:1.55,z:D_/2+.15,y:1.7});
    // a banner over the door, and torches either side
    parts.push({geo:new THREE.BoxGeometry(1.2,2.0,.06),color:c(nationOf(...cellOf(cx,cz)).banner),z:D_/2+.1,y:6.0});
    // S256 — the keep's meshes go into the compound's group (buildFortCompound), in detail near and these boxes far
    FORT_KEEP[p.seed]={lo:parts,x:cx,z:cz,y:y-.06,banner:nationOf(...cellOf(cx,cz)).banner};
    // the windows are lit, so the keep reads from the gate at night
    // S583 — the door is shut now: the warm line of light under it, not a glowing doorway
    // S1502 — the line under the door, the two windows and the two torches' flames are one mesh on one shared unlit material (five draws a keep, each its own material, before)
    {const lit=[{geo:new THREE.PlaneGeometry(2.2,.05),color:c(0xffa040),y:.045,z:D_/2-.85,jitter:0}]; /* the keep stands .06 down: the sill's top is y+.02, the leaves' foot y+.07 */
      for(let k=-1;k<=1;k+=2){lit.push({geo:new THREE.PlaneGeometry(.6,.8),color:c(0xffc870),x:k*3.4,y:H_*.62,z:D_/2+.14,jitter:0});lit.push({geo:new THREE.ConeGeometry(.12,.35,6),color:c(0xffa030),x:k*2.2,y:2.9,z:D_/2+.5,jitter:0});}
      const glow=new THREE.Mesh(mergeParts(lit),KEEP_LIT_MAT());glow.position.set(cx,y,cz);glow.userData.keepLit=p.seed;sc.add(glow);}
    for(let k=-1;k<=1;k+=2){const l=regLight(0xffb060,1.4,9,'keep:'+p.seed);l.position.set(cx+k*2.2,y+2.8,cz+D_/2+.7);}
    // solids: the whole keep is a mass — the door is the portal, not a way in
    STATIC_SOL.push({cx,cz,rx:W_/2+.5,rz:D_/2+.5});
    addStamp({id:'keep_'+p.seed,kind:'site',x:cx,z:cz,r:Math.max(W_,D_)*.9,blend:6,y});
  }
  let _keepLit=null;function KEEP_LIT_MAT(){return _keepLit||(_keepLit=new THREE.MeshBasicMaterial({vertexColors:true}));}
  function buildFortCompound(e,p,cellK){
    const cx=p.x,cz=p.z+4,R=27;const st=STYLE.garrison;const c=x=>new THREE.Color(x);const wallC=c(st.wall),capC=c(st.wall2);
    const r=(function(){let q=e.seed%2147483647;return()=>{q=(q*48271)%2147483647;return q/2147483647;};})();
    const group=new THREE.Group();const sol=[];const y0=worldH(cx,cz);
    const gateAng=Math.PI/2; // the door faces +z; the spur leaves south
    const segs=Math.round(2*Math.PI*R/3.2);
    for(let i=0;i<segs;i++){
      const a0=i/segs*Math.PI*2,a1=(i+1)/segs*Math.PI*2,am=(a0+a1)/2;
      let d=am-gateAng;d=Math.atan2(Math.sin(d),Math.cos(d));
      if(Math.abs(d)<.16)continue; // the gate gap
      const mx=cx+Math.cos(am)*R,mz=cz+Math.sin(am)*R;const len=2*R*Math.sin(Math.PI/segs)+.3;const wry=-am-Math.PI/2;
      // S251 — each segment coursed stone near (the town walls' builder, no buttresses on so short a run), its old box and
      // three caps (v80 S132: 3.4 tall, a wall, not a cliff) the distant copy
      {const lp=[{geo:new THREE.BoxGeometry(len,3.4,1.0),color:wallC,y:1.7,jitter:.06}];for(let k=-1;k<=1;k++)lp.push({geo:new THREE.BoxGeometry(.8,.55,1.1),color:capC,x:k*len*.3,y:3.65,jitter:.05});
        const tx_=-Math.sin(am)*len/2,tz_=Math.cos(am)*len/2;const hiG=wallSegHi('stone',len,3.4,1.0,wallC,capC,worldH(mx-tx_,mz-tz_)-y0,worldH(mx+tx_,mz+tz_)-y0,pRng(pHash('fort|'+e.seed+'|'+i)),true);
        for(const [geo,lod] of [[hiG,'hi'],[mergeParts(lp),'lo']]){const m=new THREE.Mesh(geo,VC_MAT);m.position.set(mx,y0,mz);m.rotation.y=wry;m.castShadow=true;m.receiveShadow=true;m.userData.lod=lod;group.add(m);}}
      sol.push({cx:mx,cz:mz,rx:len/2,rz:.8,c:Math.cos(wry),s:Math.sin(wry),bt:'wall'});
    }
    // corner towers and gate towers
    const towers=[Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4,gateAng-.24,gateAng+.24];
    towers.forEach((a,i)=>{const tx=cx+Math.cos(a)*R,tz=cz+Math.sin(a)*R;const gate=i>=4;const h=gate?5.6:4.8;sol.push({cx:tx,cz:tz,rx:2.0,rz:2.0});
      // S251 — a coursed round tower near, the old tower its distant copy, both where the tower stands
      for(const [geo,lod] of [[gateTowerHi('stone',h-2.4,capC,c(st.roof),pRng(pHash('fortT|'+e.seed+'|'+i))),'hi'],[mergeParts([{geo:new THREE.CylinderGeometry(1.4,1.6,h,8),color:capC,y:h/2,jitter:.05},{geo:new THREE.ConeGeometry(1.7,1.4,8),color:c(st.roof),y:h+.8,jitter:.05}]),'lo']]){const m=new THREE.Mesh(geo,VC_MAT);m.position.set(tx,y0,tz);m.castShadow=true;m.receiveShadow=true;m.userData.lod=lod;group.add(m);}
      if(gate){ /* S251 — the banner hangs clear of the wider tower */ const pole=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,1.0),new THREE.MeshLambertMaterial({color:0x2a2622}));pole.position.set(tx,y0+h+.4,tz+2.05);group.add(pole);const cloth=new THREE.Mesh(new THREE.BoxGeometry(.9,2.6,.02),new THREE.MeshLambertMaterial({color:nationOf(...cellOf(cx,cz)).banner}));/* S1502 — a thin box, not a two-sided plane, so the bake takes it with the pole (a draw a banner before) */cloth.position.set(tx,y0+h-.9,tz+2.3);group.add(cloth);}});
    // S256 — the keep, in detail near and its old boxes far, both where the keep stands so they share a bake cluster
    {const K=FORT_KEEP[e.seed];if(K){delete FORT_KEEP[e.seed];for(const [geo,lod] of [[fortKeepGeoHi(11,9,7.2,K.banner,pRng(pHash('fortK|'+e.seed))),'hi'],[mergeParts(K.lo),'lo']]){const m=new THREE.Mesh(geo,VC_MAT);m.position.set(K.x,K.y,K.z);m.castShadow=true;m.receiveShadow=true;m.userData.lod=lod;m.userData.keep=true;group.add(m);}}}
    // barracks either side of the yard, doors toward the keep
    const S={site:{id:'fort_'+e.seed,x:cx,z:cz,pad:R+2,kind:'fort'},group,sol,houses:[],npcs:[],reg:'anglo',residents:[],lamps:[],_gates:[],reach:R+6,chimneys:[]};
    [[-1,0],[1,0]].forEach(([sx])=>{const bx=cx+sx*15,bz=cz+9;HOUSE_SEED=houseSeedFor('fort_'+e.seed,sx>0?1:0);const geo=buildingGeo(7,5,STYLE.garrison,r,{chimney:true,twoStory:false,h:2.8,rise:1.2});HOUSE_SEED=null; /* S2032 — keyed by the fort and the side */const m=new THREE.Mesh(geo,VC_MAT);m.position.set(bx,worldH(bx,bz)-.06,bz);m.rotation.y=sx>0?Math.PI/2:-Math.PI/2;{const ch=chimneyAt(geo,m,'barracks');if(ch)S.chimneys.push(ch);} /* S345 — the barracks' smoke */m.castShadow=true;m.receiveShadow=true;group.add(m);if(geo.userData.lo){m.userData.lod='hi';const l=new THREE.Mesh(geo.userData.lo,VC_MAT);l.position.copy(m.position);l.rotation.y=m.rotation.y;l.castShadow=true;l.userData.lod='lo';group.add(l);} /* S202 — its distant copy, baked into the POI's clusters */sol.push({cx:bx,cz:bz,rx:2.7,rz:3.7,c:Math.cos(m.rotation.y),s:Math.sin(m.rotation.y),bt:'barracks'});});
    // v80 S132 — a paved way from the gate to the keep's steps, so the courtyard reads as a courtyard
    {const z0=cz+R-1,z1=cz-8.5+4.5+2.4;const segs2=Math.max(4,Math.round(Math.abs(z0-z1)/3));for(let i=0;i<segs2;i++){const zz=z0+(z1-z0)*(i+.5)/segs2;const m=new THREE.Mesh(new THREE.BoxGeometry(2.6,.12,Math.abs(z1-z0)/segs2+.1),new THREE.MeshLambertMaterial({color:0x8a8078}));m.position.set(cx,worldH(cx,zz)+.05,zz);group.add(m);}}
    // torches on the gate towers
    towers.slice(4).forEach(a=>{const tx=cx+Math.cos(a)*R*.86,tz=cz+Math.sin(a)*R*.86;const glass=new THREE.Group();const fl=new THREE.Mesh(new THREE.ConeGeometry(.12,.35,6),new THREE.MeshBasicMaterial({color:0xffa030}));glass.add(fl);glass.position.set(tx,y0+5.4,tz);group.add(glass);const l=regLight(0xffb050,0,14,S.site.id);l.position.copy(glass.position);S.lamps.push({glass,light:l});});
    bakeSettlement(S);if(S.chimneys.length)try{smokeFor(S);}catch(err){console.warn('smoke',err);}sc.add(group);SETTLE.set(S.site.id,S);if(IMPOSTORS['door_'+e.seed])IMPOSTORS['door_'+e.seed].visible=false; // v80 S132 — the fort's stand-in (a 48u grey cylinder) was never hidden: it was the "ring inside the fort"
    S.impostorId='door_'+e.seed;return S;
  }
  // Heavy statics (door rocks, fort exteriors, signposts, camps) only for a
  // cell the player is in or within NEAR_STATIC of — ~9 cells of them is
  // thousands of draw calls.
  const NEAR_STATIC=420,FAR_STATIC=900;
  function cellRectDist(c){const dx=Math.max(c.ox-px,0,px-(c.ox+SIZE)),dz=Math.max(c.oz-pz,0,pz-(c.oz+SIZE));return Math.hypot(dx,dz);}
  function staticSteps(L){
    const c=L.cell,k=cellKey(c.i,c.j);let solStart=0;L.statics2=[];
    const track=fn=>{const before=sc.children.length;fn();for(let n=before;n<sc.children.length;n++)L.statics2.push(sc.children[n]);};
    return [
      ()=>{solStart=STATIC_SOL.length;track(()=>{const pts=c.doors.filter(e=>dungeonWorldPos[e.seed]&&!(e.hollow&&hollowSite()&&hollowSite().seed===e.seed)).map(e=>{ /* S2474 — the Hollow's gate has no door of its own in the world */const p=makePortalDef(e);const w=dungeonWorldPos[e.seed];p.x=w.x;p.z=w.z;p.zone='world';p.cell=k;p.sigil=!!(e.sigil||e.kind==='fort_door');p.theme=p.theme||e.theme;if(e.ring)p.ringGate=true;if(e.lair)p.lair=e.lair;return p;});
        // caves get the engine's door rocks; forts get our keep (the exterior kit had stray shells and walk-through walls)
        spawnPortalMeshes(sc,pts.filter(p=>p.kind!=='fort_door'),STATIC_SOL,worldH);pts.filter(p=>p.kind==='fort_door').forEach(p=>buildFortKeep(p));pts.forEach(p=>{portals.push(p);L.portals.push(p);});});},
      ()=>{L.forts=[];c.doors.filter(e=>e.kind==='fort_door'&&dungeonWorldPos[e.seed]).forEach(e=>{const S=buildFortCompound(e,dungeonWorldPos[e.seed],k);L.forts.push(S);});},
      ()=>track(()=>buildSiteMarkersFor(c)),
      ()=>track(()=>buildCampsFor(c,k)),
      ()=>{for(let n=solStart;n<STATIC_SOL.length;n++)if(STATIC_SOL[n].cell==null){STATIC_SOL[n].cell=k;STATIC_SOL[n].statics=true;} /* S2288 — a solid that names its cell keeps it (a bridge redrawn while another cell loads); the statics' own are marked, for dropStatics */L.staticsBuilt=true;L.staticsPending=false;
        // bake: every plain top-level static mesh in this cell into cluster meshes
        const flat=[];(L.statics2||[]).forEach(o=>{if(o.isMesh&&!o.userData.noBake)flat.push(o);else if(o.isGroup)o.children.filter(c=>c.isMesh).forEach(c=>{c.userData.parentGroup=o;});});
        const baked=bakeMeshes(flat,sc,new Set());L.statics2=(L.statics2||[]).filter(o=>o.parent).concat(baked);},
    ];
  }
  function dropStatics(L){
    const k=cellKey(L.cell.i,L.cell.j);
    (L.statics2||[]).forEach(o=>sc.remove(o));L.statics2=[];
    (L.forts||[]).forEach(S=>{sc.remove(S.group);SETTLE.delete(S.site.id);unregLights(S.site.id);if(S.impostorId&&IMPOSTORS[S.impostorId])IMPOSTORS[S.impostorId].visible=true;});L.forts=[];unregLights('cell:'+k);
    L.portals.forEach(p=>{const i=portals.indexOf(p);if(i>=0)portals.splice(i,1);});L.portals=[];
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell===k&&STATIC_SOL[i].statics&&STATIC_SOL[i].rx!==undefined)STATIC_SOL.splice(i,1); /* S2288 — the statics' own solids: the cell's (a bridge's rails, a quay's walls) stay until the cell unloads, as their meshes do; they went at 900 m and never came back */
    for(let i=beds.length-1;i>=0;i--)if(beds[i].cell===k)beds.splice(i,1);
    for(let i=STAMPS.length-1;i>=0;i--)if(STAMPS[i].cell===k&&String(STAMPS[i].id).startsWith('camp_')){sgRemove(STAMPS[i]);STAMPS.splice(i,1);}
    L.staticsBuilt=false;
  }
  function loadCell(i,j){const st=loadCellSteps(i,j);if(st){st.forEach(f=>f());const L=LOADED.get(cellKey(i,j));if(L&&!L.staticsBuilt){L.staticsPending=true;staticSteps(L).forEach(f=>f());}}}
  function unloadCell(k){
    const L=LOADED.get(k);if(!L)return;const c=L.cell;
    // settlements in this cell go first
    c.sites.forEach(t=>{if(SETTLE.has(t.id))disposeSettlement(t.id);});
    if(c._cave&&c._cave.house){const i=ZONES.world.houses.indexOf(c._cave.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S1768 — the cave's record */if(c._cove&&c._cove.house){const i=ZONES.world.houses.indexOf(c._cove.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S1773 — the sea cave's */if(c._grotto&&c._grotto.house){const i=ZONES.world.houses.indexOf(c._grotto.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S1787 — the grotto's */if(c._mine&&c._mine.house){const i=ZONES.world.houses.indexOf(c._mine.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S1790 — the mine's */if(c._hollow&&c._hollow.house){const i=ZONES.world.houses.indexOf(c._hollow.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S2474 — the Hollow's */
    if(c._aq&&c._aq.walks){aqWalkDrop(c._aq.id);c._aq.walks=null;} /* S1927 — the aqueduct's channel */
    bridgeWalkDrop(null,k); /* S2288 — the bridges' decks */
    if(c._wayside&&c._wayside.lamp){unregLight(c._wayside.lamp.light);c._wayside.lamp=null;} /* S2048 — the coach's lamp */
    if(c._wayside&&c._wayside.patch)offroadPatchDrop(c._wayside.id); /* S2065 — the expedition's laid-back ground */
    if(c._offroad&&c._offroad.patch)offroadPatchDrop(c._offroad.id); /* S2044 — a place off the road's own ground */
    if(c._offroad&&c._offroad.house){const i=ZONES.world.houses.indexOf(c._offroad.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S2196 — the hunting cabin's record */
    if(c._tunnel&&c._tunnel.house){const i=ZONES.world.houses.indexOf(c._tunnel.house);if(i>=0)ZONES.world.houses.splice(i,1);} /* S1828 — the tunnel's */
    (c._lone||[]).forEach(F=>{if(SETTLE.has(F.id))disposeSettlement(F.id);const i=F._site?LONE_FARMS.indexOf(F._site):-1;if(i>=0)LONE_FARMS.splice(i,1);}); /* S1473 — and its lone farms */
    if(L.staticsBuilt||L.staticsPending)dropStatics(L);
    L.statics.forEach(o=>{sc.remove(o);});
    c.regions.forEach(r_=>{const i=REGIONS.indexOf(r_);if(i>=0)REGIONS.splice(i,1);});
    c.peaks.forEach(p=>{const i=PEAKS.indexOf(p);if(i>=0)PEAKS.splice(i,1);});c.lakes.forEach(l=>{const i=LAKES.indexOf(l);if(i>=0)LAKES.splice(i,1);});c.rivers.forEach(rv=>{const i=RIVERS.indexOf(rv);if(i>=0)RIVERS.splice(i,1);});(c.inlets||[]).forEach(inl=>{const i=INLETS.indexOf(inl);if(i>=0)INLETS.splice(i,1);});
    c.sites.forEach(t=>{const i=SITES.indexOf(t);if(i>=0)SITES.splice(i,1);delete SITE[t.id];});
    L.stamps.forEach(s=>{const i=STAMPS.indexOf(s);if(i>=0)STAMPS.splice(i,1);sgRemove(s);if(s.terr){const j=TERR_SITES.indexOf(s.terr);if(j>=0)TERR_SITES.splice(j,1);}});
    L.portals.forEach(p=>{const i=portals.indexOf(p);if(i>=0)portals.splice(i,1);});
    L.doorSeeds.forEach(sd=>{delete dungeonWorldPos[sd];const i=CELL_DOORS.findIndex(e=>e.seed===sd);if(i>=0)CELL_DOORS.splice(i,1);});
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell===k)STATIC_SOL.splice(i,1);
    for(let i=beds.length-1;i>=0;i--)if(beds[i].cell===k)beds.splice(i,1);
    {let n=0;for(let i=impostorList.length-1;i>=0;i--)if(impostorList[i].cell===k){const m=IMPOSTORS[impostorList[i].id];if(m)m.geometry.dispose();delete IMPOSTORS[impostorList[i].id];impostorList.splice(i,1);n++;}if(n)impostorMerge();} /* S1502 — the batch drops them too */
    // roads: drop this cell's segments and rebuild the grid
    L.roads.forEach(rd=>{const i=ROADS.indexOf(rd);if(i>=0)ROADS.splice(i,1);});
    rebuildRoadGrid();
    LOADED.delete(k);
  }
  let _cellT=0;
  function tickCells(dt,force){
    _cellT+=dt;if(!force&&_cellT<.75)return;_cellT=0;
    const [pi,pj]=cellOf(px,pz);
    // unload far cells
    for(const k of Array.from(LOADED.keys())){const L=LOADED.get(k);if(Math.abs(L.cell.i-pi)>1||Math.abs(L.cell.j-pj)>1)unloadCell(k);}
    // load the 3×3, nearest first, through the job queue
    const want=[];for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const i=pi+di,j=pj+dj;if(i<0||j<0||i>=GRID||j>=GRID)continue;if(!LOADED.has(cellKey(i,j)))want.push([i,j,di*di+dj*dj]);}
    want.sort((a,b)=>a[2]-b[2]);
    if(force)want.forEach(([i,j])=>loadCell(i,j));
    // S458 — a cell unloaded while its job is part-way stops the job: its later steps (doors above all) went on into a cell
    // no longer listed, and loaded again its doors stood twice in DOORS, so the next unload left one with no position
    else want.forEach(([i,j])=>{if(!JOBS.some(x=>x.cellKey===cellKey(i,j))){let steps=null,L0=null;const job={fn:()=>{if(!steps){steps=loadCellSteps(i,j);if(!steps)return false;L0=LOADED.get(cellKey(i,j));}if(LOADED.get(cellKey(i,j))!==L0)return false;const f=steps.shift();if(f)f();return steps.length>0;},prio:5,cellKey:cellKey(i,j)};JOBS.push(job);}});
    // statics near the player, dropped when far
    for(const L of LOADED.values()){if(L.pending)continue;const d=cellRectDist(L.cell);
      if(d<NEAR_STATIC&&!L.staticsBuilt&&!L.staticsPending){L.staticsPending=true;if(force){staticSteps(L).forEach(f=>f());}else{let st=null;const lk=cellKey(L.cell.i,L.cell.j);JOBS.push({fn:()=>{if(LOADED.get(lk)!==L)return false;if(!st)st=staticSteps(L);const f=st.shift();if(f)f();return st.length>0;},prio:6});}}
      else if(d>FAR_STATIC&&L.staticsBuilt)dropStatics(L);}
  }

  // ═══ SITES ═══════════════════════════════════════════════════════════
  // Settlement / POI table. Positions follow MAP_LAYOUT's col/row grid so
  // the world matches the lore map. `r` is the flattened pad radius (the
  // Session 3 settlement generator builds inside it). Nothing is built on
  // a site yet except a cairn + signpost (and the trader tent at Ashenmoor).
  const GX=c=>250+c*270, GZ=r=>330+r*295;
  const HOME_SITES=[
    {id:'mur_pierre',    name:'Mur Pierre',      kind:'garrison', x:800,z:700, pad:70},
    {id:'colmans_rest',  name:"Colmán's Rest",   kind:'village',  x:1000,z:1250, pad:45},
    {id:'la_grise',      name:'La Grise',        kind:'village',  x:1350,z:1050, pad:45},
    {id:'la_porte_grise',name:'La Porte Grise',  kind:'outpost',  x:450,z:350, pad:26},
    {id:'vieux_marche',  name:'Vieux Marché',    kind:'town',     x:1500,z:800, pad:95},
    {id:'ironhaven',     name:'Ironhaven',       kind:'town',     x:1900,z:450, pad:100},
    {id:'dunmore',       name:'Dunmore',         kind:'town',     x:1550,z:1400, pad:95},
    {id:'portclare',     name:'Portclare',       kind:'port',     x:1950,z:1250, pad:90},
    {id:'coeur_de_vie',  name:'Coeur de Vie',    kind:'city',     x:1150,z:380, pad:135},
    {id:'thorngate',     name:'The Thorngate',   kind:'outpost',  x:450,z:800, pad:26},
    {id:'salthaven',     name:'Salthaven',       kind:'village',  x:350,z:1050, pad:45},
    {id:'hearthwick',    name:'Hearthwick',      kind:'village',  x:1100,z:1450, pad:45},
    {id:'droichead',     name:'Droichead',       kind:'village',  x:1250,z:1200, pad:45},
    {id:'cill_beag',     name:'Cill Beag',       kind:'village',  x:1350,z:1650, pad:40},
    {id:'carraig_mor',   name:'Carraig Mór',     kind:'town',     x:450,z:1800, pad:90},
    {id:'ashenmoor',     name:'Ashenmoor',       kind:'village',  x:800,z:1750, pad:58},
    {id:'hermit_camp',   name:"Hermit's Camp",   kind:'camp',     x:1750,z:1000, pad:16},
    {id:'caer_uaigneach',name:'Caer Uaigneach',  kind:'ruin',     x:2100,z:900, pad:45},
    {id:'inis_rua',      name:'Inis Rua',        kind:'poi',      x:150,z:2050, pad:0},
    {id:'ashfeld',       name:'The Ashfeld',     kind:'poi',      x:600,z:2000, pad:35},
    {id:'redwater_ford', name:'Redwater Ford',   kind:'village',  x:950,z:2050, pad:45},
  ];
  HOME_SITES.forEach(t=>{if(t.x==null){t.x=GX(t.c);t.z=GZ(t.r);}}); // v80 S134 — the province laid out by hand (x,z), the grid kept for anything still on it
  const SITES=[],SITE={}; // live: sites of loaded cells
  let ASH_X=0,ASH_Z=0; // set when the home cell loads
  const ASH_LOCAL=60; // old overworld zone content centre (local coords)

  // Roads: settlement pairs. `via` names the lore corridor (for signposts
  // later); `fort` places that fort a little off the road's midpoint.
  const HOME_ROAD_DEFS=[
    {a:'ashenmoor',b:'hearthwick',   via:'An Bealach Mór'},
    {a:'ashenmoor',b:'ashfeld',      via:'South Road'},
    {a:'ashfeld',b:'redwater_ford',  via:'South Road'},
    {a:'ashenmoor',b:'salthaven',    via:'West Track'},
    {a:'salthaven',b:'carraig_mor',  via:'Coastal Road'},
    {a:'hearthwick',b:'thorngate',   via:'An Bealach Mór'},
    {a:'thorngate',b:'la_porte_grise',via:'The Deepwood Road', fort:7106, fortAt:.55, fortOff:90},
    {a:'la_porte_grise',b:'vieux_marche',via:'La Route Royale'},
    {a:'vieux_marche',b:'ironhaven', via:'La Route Royale', fort:7104},
    {a:'vieux_marche',b:'dunmore',   via:'La Route Royale'},
    {a:'dunmore',b:'portclare',      via:'Coastal Road', fort:7103},
    {a:'ironhaven',b:'portclare',    via:'Garrison Road'},
    {a:'portclare',b:'coeur_de_vie', via:'Capital Road'},
    {a:'hearthwick',b:'droichead',   via:'An Bealach Mór', fort:7100},
    {a:'thorngate',b:'droichead',    via:'The North Approach', fort:7099},
    {a:'droichead',b:'cill_beag',    via:'Cill Beag Path'},
    {a:'vieux_marche',b:'la_grise',  via:'Northern Road', fort:7105},
    {a:'la_grise',b:'colmans_rest',  via:'Foothill Track'},
    {a:'colmans_rest',b:'mur_pierre',via:'Mountain Pass', fort:7102, fortAt:.5},
    {a:'cill_beag',b:'hermit_camp',  via:'The Wastes'},
    {a:'hermit_camp',b:'caer_uaigneach',via:'The Wastes', fort:7101},
  ];
  const ROAD_DEFS=[]; // live

  // ═══ ROADS ═══════════════════════════════════════════════════════════
  // Each road is a Catmull-Rom spline through its two sites and three
  // interior points pushed sideways by hashed noise, sampled every 6u.
  // Sample heights are baseH smoothed along the spline so the road bed
  // rolls with the land instead of stair-stepping. Segments are indexed in
  // a 32u grid so roadInfo() is one lookup.
  const ROADS=[];            // {def, pts:[{x,z,y}]}
  const RSEG=[];             // {ax,az,bx,bz,ay,by,len2,road}
  const RGRID=new Map();     // cellId -> [segIdx]
  const RCELL=32;
  const RREACH=ROAD_BLEND+2;
  function rcell(x,z){return (Math.floor(x/RCELL)+1)*4096+(Math.floor(z/RCELL)+1);} // x up to 28,800 → cx ≤ 900, fits
  function catmull(p0,p1,p2,p3,t){
    const t2=t*t,t3=t2*t;
    return {x:.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
            z:.5*((2*p1.z)+(-p0.z+p2.z)*t+(2*p0.z-5*p1.z+4*p2.z-p3.z)*t2+(-p0.z+3*p1.z-3*p2.z+p3.z)*t3)};
  }
  function buildRoads(){/* superseded by buildRoad(def) per cell */}
  function buildRoad(def){
      const A=SITE[def.a],B=SITE[def.b];if(!A||!B)return null;
      ROAD_DEFS.push(def);
      let pts=roadCurve(def,A,B);if(def.via!=='quay'&&def.via!=='spur')for(const t of [B,A]){const T=t.terr||null;if(T)try{const q=terrRoute(T,pts,t===A);if(q)pts=q;}catch(e){console.warn('switchback',e);}} /* S2810 — up a terraced town by its switchback */
      return registerRoad(def,pts);
  }
  /* S2810 (fable/terraced-towns, part five: "a cart road may switchback where a stair would be too steep") — a cart road up a terraced
     town's stack. Straight through the bands a road climbs a band's rise in a block (28 m) or less, and the bed smoothed over it (registerRoad)
     reached 1 in 3 at a 5 m stack. Where the rise is over TERR_SW.RISE (a block's run at 1 in 8), the road's part inside the core leaves its
     line: from where it comes in, it runs on its band to its column (16 or 56 m off the main street, on its own side), up it to the foot of the next
     wall, along the wall's foot on a ramp to the next band's column (40 m: 1 in 8 at the 5 m cap, 1 in 9.4 at Qarara's 4.24), across the edge level onto the band above, and so
     on, back and forth, to the band the town's middle stands on, then along the cross street to the middle. Its points carry their heights (fy), so the bed
     is graded, not smoothed; its segments are marked (seg.tr) and blend into the ground over 1.6 m past the road's edge instead of ROAD_BLEND,
     so the ramp runs beside the retaining wall without dragging the band above it down. The same whatever loaded: the stack and the road's
     line alone. Any waypoint outside the core and the road keeps its line. -> the new points, or null (no climb, or none that fits). */
  const TERR_SW={RISE:3.5,FOOT:TERR.WALL+ROAD_HALF+1.4,ROUND:5,STEP:5,C0:16,C1:56};
  function terrRoute(T,pts0,atStart){
    if(!T||T.rise<=TERR_SW.RISE||!pts0||pts0.length<3)return null;
    const pts=atStart?pts0.slice().reverse():pts0.slice(),G=T.G,Rin=T.R-3;
    const SV=p=>terrSV(T,p.x,p.z),inCore=p=>Math.hypot(p.x-T.X,p.z-T.Z)<Rin;
    const C=pts[pts.length-1];if(Math.hypot(C.x-T.X,C.z-T.Z)>2)return null; /* the road ends at the town's middle */
    let j=pts.length-1;while(j>0&&inCore(pts[j-1]))j--;const A=pts[j-1]||pts[0],a0=j-1>=0?j-1:0;
    const [sA,vA]=SV(A),[sC,vC]=SV(C);
    const mid=b=>b<=0?T.E[0]-G/2:b>=T.n?T.E[T.n-1]+G/2:(T.E[b-1]+T.E[b])/2;
    const bandOf=s=>{const b=terrBand(T,s);return b;};
    let bA=bandOf(sA),bC=bandOf(sC); /* on one band, the road still keeps to the band's own street, not the edge it may run along (an odd stack's middle is on an edge) */
    /* the climb from the lower end to the upper, as waypoints (s, v, y) */
    const up=bA<bC,lo=up?{s:sA,v:vA,b:bA}:{s:sC,v:vC,b:bC},hi=up?{s:sC,v:vC,b:bC}:{s:sA,v:vA,b:bA};
    const sd=vA>=0?1:-1,col=k=>sd*(((k-bC)&1)?TERR_SW.C1:TERR_SW.C0); /* a band's column is the band's own, on the side the road comes in from: C0 off the main street on the middle's band and every second one, C1 on the rest; so the roads from one side climb one switchback, its ramps all one way, and none crosses the main street below the heart, where the church stands astride it (townPlots, 83: on a stack only the main street runs through the heart) */
    const inV=(s,v)=>{const m=Math.sqrt(Math.max(0,(Rin-1)*(Rin-1)-s*s));return Math.max(-m,Math.min(m,v));}; /* a waypoint on the rim's band drawn in to the core */
    const W=[{s:mid(lo.b),v:inV(mid(lo.b),lo.v),y:T.Y[lo.b]}];if(lo.b<hi.b)W.push({s:mid(lo.b),v:col(lo.b),y:T.Y[lo.b]});
    for(let k=lo.b;k<hi.b;k++){const f=T.E[k]-TERR_SW.FOOT;
      W.push({s:f,v:col(k),y:T.Y[k]});W.push({s:f,v:col(k+1),y:T.Y[k+1]});W.push({s:mid(k+1),v:col(k+1),y:T.Y[k+1]});}
    W.push({s:mid(hi.b),v:inV(mid(hi.b),hi.v),y:T.Y[hi.b]});
    if(W.some(w=>Math.hypot(w.s,w.v)>Rin)){ /* no switchback fits (a small village's core): the road keeps its line, graded evenly from where it comes in to the middle's band */
      let b0=a0;const y1=T.Y[bC],len=k=>{let L=0;for(let i=k+1;i<pts.length;i++)L+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);return L;};
      while(b0>0&&len(b0)<8.5*Math.abs(y1-baseH(pts[b0].x,pts[b0].z)))b0--; /* S2997: the grade starts far enough out for 1 in 8.5 (c7_1_s1's road to the shore fell 10 m in 75, 1 in 7.5) */
      const run=pts.slice(b0),Ls=[0];for(let i=1;i<run.length;i++)Ls.push(Ls[i-1]+Math.hypot(run[i].x-run[i-1].x,run[i].z-run[i-1].z));
      const y0=baseH(pts[b0].x,pts[b0].z),tot=Ls[Ls.length-1]||1;return (o=>atStart?o.reverse():o)(pts.slice(0,b0).concat(run.map((p,i)=>({x:p.x,z:p.z,fy:+(y0+(y1-y0)*Ls[i]/tot).toFixed(3)}))));}
    if(!up)W.reverse();
    /* the corners rounded (a quadratic bend of ROUND metres each way), then the line sampled every STEP metres; heights along it by length */
    const L=[];for(let i=0;i<W.length;i++){const w=W[i],p=W[i-1],q=W[i+1];
      if(!p||!q){L.push(w);continue;}
      const d1=Math.hypot(w.s-p.s,w.v-p.v),d2=Math.hypot(q.s-w.s,q.v-w.v);if(d1<1e-6||d2<1e-6)continue;
      const r1=Math.min(TERR_SW.ROUND,d1/2),r2=Math.min(TERR_SW.ROUND,d2/2);
      const P0={s:w.s+(p.s-w.s)*r1/d1,v:w.v+(p.v-w.v)*r1/d1,y:w.y+(p.y-w.y)*r1/d1},P2={s:w.s+(q.s-w.s)*r2/d2,v:w.v+(q.v-w.v)*r2/d2,y:w.y+(q.y-w.y)*r2/d2};
      for(let t=0;t<=4;t++){const u=t/4,a=(1-u)*(1-u),b=2*u*(1-u),c=u*u;L.push({s:a*P0.s+b*w.s+c*P2.s,v:a*P0.v+b*w.v+c*P2.v,y:a*P0.y+b*w.y+c*P2.y});}}
    const out=pts.slice(0,a0+1),toW=w=>({x:T.X+w.s*T.ux+w.v*T.vx,z:T.Z+w.s*T.uz+w.v*T.vz,fy:+w.y.toFixed(3)});
    for(let i=0;i<L.length;i++){const w=L[i],n=L[i+1];out.push(toW(w));if(!n)break;const d=Math.hypot(n.s-w.s,n.v-w.v),m=Math.floor(d/TERR_SW.STEP);
      for(let k=1;k<m;k++){const u=k/m;out.push(toW({s:w.s+(n.s-w.s)*u,v:w.v+(n.v-w.v)*u,y:w.y+(n.y-w.y)*u}));}}
    out.push({x:C.x,z:C.z,fy:+T.Y[bC].toFixed(3)});
    const q=out.filter((p,i)=>i===0||Math.hypot(p.x-out[i-1].x,p.z-out[i-1].z)>.5); /* no point on another's heels (a bend's ends can meet) */
    return atStart?q.reverse():q;}
  // S1455 — the road's line from its def and its two ends alone (buildRoad's, unchanged), so a farm can be laid beside a road before it is built
  function roadCurve(def,A,B){
      // S619 — the bends are seeded by the road itself. They were seeded by ROAD_DEFS.length, the count of roads loaded before
      // it, so a road and every town planned along it moved with the order the cells loaded in (house ids with them). A home
      // road keeps the number it always had, its place in HOME_ROAD_DEFS (the home cell loads first); any other, its ends.
      const hi=HOME_ROAD_DEFS.indexOf(def);const ri=hi>=0?hi+1:1000+String(def.a+'|'+def.b+'|'+(def.via||'')).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%50000;
      const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);
      const nx=-dz/L,nz=dx/L; // left normal
      const ctrl=[{x:A.x,z:A.z}];
      for(let k=1;k<=3;k++){
        const t=k/4;
        const off=(_smoothNoise(ri*37+k*11,ri*5,SEED+40,1)-.5)*2*L*.11;
        ctrl.push({x:A.x+dx*t+nx*off,z:A.z+dz*t+nz*off});
      }
      ctrl.push({x:B.x,z:B.z});
      // sample
      const pts=[];
      const n=ctrl.length;
      for(let i=0;i<n-1;i++){
        const p0=ctrl[Math.max(0,i-1)],p1=ctrl[i],p2=ctrl[i+1],p3=ctrl[Math.min(n-1,i+2)];
        const segL=Math.hypot(p2.x-p1.x,p2.z-p1.z);
        const steps=Math.max(2,Math.round(segL/6));
        for(let sI=0;sI<steps;sI++){pts.push(catmull(p0,p1,p2,p3,sI/steps));}
      }
      pts.push({x:B.x,z:B.z});
      return pts;
  }
  // S1455 (card F6, Michael's C on #744: a farm at each village's edge, and a few alone in the country) — a Gatelands village's farm on
  // the new look: the kit's farmstead round its yard (#498 A), beside one of the village's roads out, its front 10.2 m off the road's line
  // (clear of the road's bed, which blends 9.5 m out) and its gate to the road, its middle 60 to 150 m past the village's last lots (inner, pad less 5). Laid from the cells alone, by a
  // stream keyed by the village, so it stands in the same place whatever has loaded: the roads' lines from their defs (roadCurve), the
  // sea and the routed rivers and lakes (seaBare, the carve grid), the pads of the sites round it and the farms of villages before it
  // by id, and the gates and forts round it (fixedDoorSpot). -> {id, x, z, ry, cx, cz} (the farmstead's origin, its turn and the lot's middle), kept on the site, or null.
  const FARM_N=5000,FARM_LOT={x0:-11.4,x1:12.4,z0:-18.7,z1:3.27},FARM_SET=ROAD_BLEND+.7,FARM_R=23; /* the pad flat 23 m round the middle: the lot reaches 16.6, and the ground is drawn from a vertex every 4 m */ /* the kit's yard farm's lot (PKIT.gl.farmstead's userData.lot) */
  function villageFarm(t,c){
    if(t._farm!==undefined)return t._farm;t._farm=null;
    if(t.kind!=='village'||!(t.pad>0)||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.gl||!PKIT.gl.farmstead)return null;
    if(!c){const [ci,cj]=cellOf(t.x,t.z);c=getCell(ci,cj);}
    if(c.type==='sea'||nationOf(c.i,c.j).people!=='gatelander')return null;
    const X=farmNear(c),near=X.near,roads=X.roads;
    const outs=roads.filter(R=>(R.def.a===t.id||R.def.b===t.id)&&R.def.via!=='spur');if(!outs.length)return null;
    X.pads=near.flatMap(n=>n.sites).filter(s=>s.pad>0);X.gates=farmGates(near);
    X.farms=near.flatMap(n=>n.sites.filter(s=>s!==t&&s.kind==='village'&&s.id<t.id).map(s=>villageFarm(s,n))).filter(Boolean);
    const inner=t.pad-5,r=PKIT.stream('farm:'+t.id),k0=Math.floor(r()*outs.length),s0=r()<.5?1:-1,a0=60+r()*90;
    for(let q=0;q<outs.length;q++){const R=outs[(k0+q)%outs.length],P=R.def.a===t.id?R.pts:R.pts.slice().reverse(),cand=[];
      for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/L,tz=(b.z-a.z)/L;
        for(const sd of [s0,-s0]){const nx=-tz*sd,nz=tx*sd,ox=a.x+nx*(FARM_SET+FARM_LOT.z1),oz=a.z+nz*(FARM_SET+FARM_LOT.z1),ry=Math.atan2(-nx,-nz),c_=Math.cos(ry),s_=Math.sin(ry);
          const mu=(FARM_LOT.x0+FARM_LOT.x1)/2,mv=(FARM_LOT.z0+FARM_LOT.z1)/2,cx=ox+mu*c_+mv*s_,cz=oz-mu*s_+mv*c_,past=Math.hypot(cx-t.x,cz-t.z)-inner;
          if(past<60||past>150)continue;cand.push({ox,oz,ry,cx,cz,c_,s_,k:Math.abs(past-a0)});}}
      cand.sort((A,B)=>A.k-B.k);
      for(const C of cand){const ok=farmFits(C,X,0);
        if(ok){t._farm={id:'farm_'+t.id,x:+C.ox.toFixed(3),z:+C.oz.toFixed(3),ry:C.ry,cx:+C.cx.toFixed(3),cz:+C.cz.toFixed(3)};return t._farm;}}}
    return null;
  }
  // S1473 — what villageFarm and loneFarms both read: the cell and its eight neighbours, their roads' lines (roadCurve), the gates and
  // forts where the world draws them, and whether a farm's lot fits a spot (farmFits: clear of the pads by gap more than a village's
  // farm keeps, of the farms already laid, of the gates, of the sea, the rivers and the lakes, and of every road's bed)
  function farmNear(c){
    if(!RV.ready)routeWorld();
    const near=[];for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const i=c.i+di,j=c.j+dj;if(i>=0&&j>=0&&i<GRID&&j<GRID)near.push(getCell(i,j));}
    const byId={};near.forEach(n=>n.sites.forEach(s=>{byId[s.id]=s;}));
    const roads=[];near.forEach(n=>n.roadDefs.forEach(d=>{const A=byId[d.a],B=byId[d.b];if(A&&B)roads.push({def:d,pts:roadCurve(d,A,B)});}));
    return {near,byId,roads};
  }
  /* the gates' and forts' pads by where the world draws them (fixedDoorSpot): a gate nudged off a road or a pad moves 25 m at most, and a
     home fort stands 90 to 120 m off its road's line at its fortAt; a gate or fort placed in a cell loaded before this one must not stand in the yard */
  function farmGates(near){return near.flatMap(n=>n.doors.filter(e=>!e.wet).map(e=>{const p=fixedDoorSpot(e);if(!p)return null;const home=e.kind==='fort_door'&&HOME_ROAD_DEFS.some(d=>d.fort===e.seed);
      return {x:p.x,z:p.z,m:home?240:e.kind==='fort_door'?46+34+FARM_R+25:7+12+FARM_R+30};})).filter(Boolean);}
  function farmSegD(x,z,P){let b=1e9;for(let i=0;i<P.length-1;i++){const a=P[i],q=P[i+1],vx=q.x-a.x,vz=q.z-a.z,l2=vx*vx+vz*vz||1;let u=((x-a.x)*vx+(z-a.z)*vz)/l2;u=u<0?0:u>1?1:u;const d=Math.hypot(x-a.x-vx*u,z-a.z-vz*u);if(d<b)b=d;}return b;}
  function farmWet(x,z){const [i,j]=cellOf(x,z);if(seaBare(x,z,getCell(i,j).islets)>0)return true;const bk=RVG.get(sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG)));
    if(bk)for(const e of bk){if(e.lk){if(Math.hypot(x-e.lk.x,z-e.lk.z)<e.lk.r+15)return true;continue;}riverSample(e.rv,e.i0,e.i1,x,z,_rs);if(_rs[0]<_rs[1]+12)return true;}return false;}
  function farmFits(C,X,gap){
    for(const s of X.pads){if(Math.hypot(C.cx-s.x,C.cz-s.z)<s.pad+Math.max(30,s.pad*.7)+FARM_R+5+gap)return false;}
    for(const f of X.farms)if(Math.hypot(C.cx-f.cx,C.cz-f.cz)<2*FARM_R+20+gap)return false;
    for(const q of X.gates)if(Math.hypot(C.cx-q.x,C.cz-q.z)<q.m)return false;
    for(let u=FARM_LOT.x0-1;u<=FARM_LOT.x1+1.01;u+=(FARM_LOT.x1-FARM_LOT.x0+2)/8)for(let v=FARM_LOT.z0-1;v<=FARM_LOT.z1+1.01;v+=(FARM_LOT.z1-FARM_LOT.z0+2)/8){
      const x=C.ox+u*C.c_+v*C.s_,z=C.oz-u*C.s_+v*C.c_;if(farmWet(x,z))return false;const uu=Math.max(FARM_LOT.x0,Math.min(FARM_LOT.x1,u)),vv=Math.max(FARM_LOT.z0,Math.min(FARM_LOT.z1,v)); /* the roads' beds kept off the lot itself */
      for(const R2 of X.roads)if(farmSegD(C.ox+uu*C.c_+vv*C.s_,C.oz-uu*C.s_+vv*C.c_,R2.pts)<ROAD_BLEND+.4)return false;}
    return true;
  }
  // S2331 (Michael's A on #1672) — Riverfair's butts stand all year as a Gatelands town's practice ground: a lane 76 m long outside every
  // town, village, city and port of the island on the new look, the first near-flat strip off the town's pad and away from its roads. Laid
  // from the cells alone, by a stream keyed by the town, as villageFarm is (the roads' lines from their defs, the pads, gates and farms
  // round it, the wayside and off-road places, the sea and the rivers), and the ground read by placeH under the town's own pad, so the lane
  // stands in the same place whatever has loaded. Candidates: the mark 8, 20, then 34 m off the pad's edge on 24 bearings, the lane running
  // straight out or along the pad either way. A lane fits when its 20 m by 6 m samples are dry, off every road's bed, clear of the rest, its
  // ground steps at most 0.5 m in 4 m and tilts at most 0.6 m across, and an arrow from the mark (1.5 m up) to each butt's face clears the
  // ground by 0.3 m. -> {id, x, z, dx, dz, ry, y} (the mark's middle, downrange, the kit's turn, the mark's ground), kept on the site, or null.
  const BUTTS_KINDS={city:1,town:1,village:1,port:1},BUTTS_LEN=76,BUTTS_BACK=4,BUTTS_HALF=3,BUTTS_ENDS=[30,50,70];
  function buttsLane(t,c){
    if(t._butts!==undefined)return t._butts;
    if(!BUTTS_KINDS[t.kind]||!(t.pad>0)||t.islet||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.butts){t._butts=null;return null;}
    if(!c){const m=typeof t.cell==='string'?t.cell.split(','):cellOf(t.x,t.z);c=getCell(+m[0],+m[1]);} /* S3112: the site's own cell, not the one it stands in: a port moved along its shore (spreadSites) can stand over its cell's edge, in the sea's */
    if(c.type==='sea'||nationOf(c.i,c.j).people!=='gatelander'){t._butts=null;return null;}
    const port=t.kind==='port',R0=port?t.pad*.72:t.pad,B0=port?t.pad*.3:Math.max(30,t.pad*.7);let Y0=0; /* S3112: the pad's height is read inside withPlace below, not from the loaded cells' regions */
    t._butts=null;const N=c._buttsNear||(c._buttsNear=(()=>{const X=farmNear(c),near=X.near; /* the cell's neighbourhood once, for all its towns */
      return {roads:X.roads,sites:near.flatMap(n=>n.sites).filter(s=>s.pad>0&&s.kind!=='portal'),gates:farmGates(near),
        farms:[...near.flatMap(n=>n.sites.filter(s=>s.kind==='village').map(s=>villageFarm(s,n))),...near.flatMap(n=>loneFarms(n))].filter(Boolean),
        places:near.flatMap(n=>{const o=[];try{const w=waysideAt(n);if(w)o.push(w);}catch(e){}try{const w=offroadAt(n);if(w)o.push(w);}catch(e){}return o;})};})());
    const reach=R0+34+BUTTS_LEN+20,by=(x,z,m)=>Math.hypot(x-t.x,z-t.z)<reach+m; /* only what can come near a lane */
    const pads=N.sites.filter(s=>s!==t&&by(s.x,s.z,s.pad+40)),gates=N.gates.filter(q=>by(q.x,q.z,q.m)),farms=N.farms.filter(f=>by(f.cx,f.cz,FARM_R+6)),places=N.places.filter(p=>by(p.x,p.z,45));
    const X={roads:N.roads.map(R2=>{const P=[];for(let i=0;i<R2.pts.length-1;i++){const a=R2.pts[i],b=R2.pts[i+1];if(by((a.x+b.x)/2,(a.z+b.z)/2,Math.hypot(b.x-a.x,b.z-a.z)/2+ROAD_BLEND+2)){if(!P.length||P[P.length-1]!==a)P.push(a);P.push(b);}else if(P.length&&P[P.length-1]!==null)P.push(null);}
      const out=[];let cur=[];for(const q of P){if(q===null){if(cur.length>1)out.push({pts:cur});cur=[];}else cur.push(q);}if(cur.length>1)out.push({pts:cur});return out;}).flat()};
    const hAt=(x,z)=>{const h=rawH(x,z),d=Math.hypot(x-t.x,z-t.z);if(d>=R0+B0)return h;const q=d<=R0?1:1-(d-R0)/B0,e=q*q*(3-2*q);return h*(1-e)+Y0*e;};
    const fits=(mx,mz,dx,dz)=>{const ry=Math.atan2(-dx,-dz),co=Math.cos(ry),s_=Math.sin(ry),W=(lx,lz)=>[mx+lx*co+lz*s_,mz-lx*s_+lz*co],hc=[];
      for(let v=-BUTTS_BACK;v<=BUTTS_LEN-BUTTS_BACK+.01;v+=4){const row=[];
        for(const u of [-BUTTS_HALF,0,BUTTS_HALF]){const [x,z]=W(u,-v);
          if(Math.hypot(x-t.x,z-t.z)<R0+3)return null;
          for(const s of pads)if(Math.hypot(x-s.x,z-s.z)<s.pad+40)return null;
          for(const q of gates)if(Math.hypot(x-q.x,z-q.z)<Math.max(20,q.m-FARM_R))return null;
          for(const f of farms)if(Math.hypot(x-f.cx,z-f.cz)<FARM_R+6)return null;
          for(const p of places)if(Math.hypot(x-p.x,z-p.z)<45)return null;
          for(const R2 of X.roads)if(farmSegD(x,z,R2.pts)<ROAD_BLEND+1.5)return null;
          if(farmWet(x,z))return null;const h=hAt(x,z);if(h<2)return null;row.push(h);}
        if(Math.abs(row[0]-row[1])>.6||Math.abs(row[2]-row[1])>.6)return null;hc.push(row[1]);}
      for(let i=1;i<hc.length;i++)if(Math.abs(hc[i]-hc[i-1])>.5)return null;
      const at=v=>{const f=(v+BUTTS_BACK)/4,i=Math.min(hc.length-2,Math.floor(f));return hc[i]+(hc[i+1]-hc[i])*(f-i);},eye=at(0)+1.5;
      for(const D of BUTTS_ENDS){const fy=at(D)+1.2;for(let v=2;v<D-1;v+=2)if(eye+(fy-eye)*v/D<at(v)+.3)return null;}
      return {ry,y:+at(0).toFixed(3),rise:+(Math.max(...hc)-Math.min(...hc)).toFixed(2)};};
    withPlace(t.x,t.z,()=>{const h0=landH(t.x,t.z);Y0=port?Math.max(SEA_Y+1.3,Math.min(h0,3.0)):Math.max(SEA_Y+1.6,h0);const r=PKIT.stream('butts:'+t.id),a0=r()*Math.PI*2,turn=r()<.5?1:-1;
      for(const off of [8,20,34])for(let k=0;k<24&&!t._butts;k++){const a=a0+k*Math.PI/12,ux=Math.sin(a),uz=Math.cos(a),mx=t.x+ux*(R0+off),mz=t.z+uz*(R0+off);
        for(const [dx,dz] of [[ux,uz],[uz*turn,-ux*turn],[-uz*turn,ux*turn]]){const F=fits(mx,mz,dx,dz);
          if(F){t._butts={id:'butts_'+t.id,x:+mx.toFixed(3),z:+mz.toFixed(3),dx:+dx.toFixed(5),dz:+dz.toFixed(5),ry:F.ry,y:F.y,rise:F.rise,off};break;}}}});
    return t._butts;
  }
  // the lane where it stands (genSettlement's S.butts, else as chosen from the cells) and the standing butt shown or lifted: what buttsStart
  // and buttsEnd (87) read, so the contest is shot down the town's own lane with the kit's butt
  function buttsLaneOf(site){const s=typeof site==='string'?(SITE[site]||null):site;if(!s)return null;const S=SETTLE.get(s.id);if(S&&S.butts)return S.butts;const L=buttsLane(s);return L?{id:L.id,x:L.x,z:L.z,dx:L.dx,dz:L.dz,ry:L.ry}:null;}
  // S2378 — and its solid with it: lifted, the stand and bales no longer stop you or an arrow 30 m down the lane (S.butts.sol, 83), so the
  // 50 m and 70 m ends can be hit; shown again, the solid is put back once
  function buttsLaneShow(site,on){const s=typeof site==='string'?site:site&&site.id,S=s&&SETTLE.get(s);if(!S||!S.butts)return;if(S.butts.butt)S.butts.butt.visible=!!on;
    const B=S.butts.sol;if(!B||!S.sol)return;const i=S.sol.indexOf(B);if(on&&i<0)S.sol.push(B);else if(!on&&i>=0)S.sol.splice(i,1);}
  // the lane's clearing: noFlat stamps down its middle, so the scatter stands no tree or rock on it and the ground is worn as a mown lane is
  function buttsLaneStamps(c,k){const out=[];for(const t of c.sites){const L=buttsLane(t,c);if(!L)continue;
      for(let v=-BUTTS_BACK;v<=BUTTS_LEN-BUTTS_BACK+.01;v+=5){const st=addStamp({id:`${L.id}_${Math.round(v)}`,kind:'door',noFlat:true,butts:true,x:L.x+L.dx*v,z:L.z+L.dz*v,r:3.8,blend:1,y:0,cell:k});out.push(st);dropHerbsOnPad(st);}}
    return out;}
  /* S2354 — no herb grows on the lane: the scatter's okSpot asks this (a lane's stamp may sit under a site's or another's, so stampAt's first is not enough) */
  function onButtsLane(x,z){const arr=stampsNear(x,z);for(let i=0;i<arr.length;i++){const s=arr[i];if(s.butts&&Math.hypot(x-s.x,z-s.z)<s.r)return true;}return false;}
  // S1473 (card F6, Michael's C on #744, its second half) — the farms alone in the country: in a Gatelands cell on the new look, one
  // (one cell in three, two) beside the cell's own roads between its places, each on a road of its own, the house to the road as a
  // village's farm stands. Each stands at least LONE_GAP farther from every pad than a village's farm may, and as far from another lone
  // farm, so it is out in the fields; and on ground that rises no more than 5 m across its lot, so its pad is not a cutting. Laid from
  // the cells alone, by a stream keyed by the cell, after the village farms round it and the lone farms of the cells before it (by j,
  // then i), so the same farms stand whatever has loaded. -> [{id, x, z, ry, cx, cz, lone, cell}], kept on the cell (c._lone)
  const LONE_GAP=170,LONE_OPEN=.3;
  /* how open the country is at a spot: the fields' weight of its regions (89's LAND_FIELD_BIOMES, the F3 land's patchwork) less their
     woods' (the trees' density), read from the cell's and its neighbours' own regions (never REGIONS, which holds what has loaded, S701) */
  function farmOpen(x,z,near){let f=0,w=0,W=0;for(const n of near)for(const r_ of n.regions){const k=Math.max(0,1-Math.hypot(x-r_.x,z-r_.z)/r_.r);if(k<=0)continue;W+=k;
      f+=k*({plains:1,autumn:.8,moor:.25}[r_.biome]||0);w+=k*(r_.density||0)*(r_.trees&&r_.trees!=='dead'?1:.3);}
    return W>0?(f-w)/W:-1;}
  function loneFarms(c){
    if(c._lone!==undefined)return c._lone;c._lone=[];
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.gl||!PKIT.gl.farmstead)return c._lone;
    if(nationOf(c.i,c.j).people!=='gatelander')return c._lone;
    /* S2542 — laid under withPlace: the lot's rise is read by landH, whose hills are regionScalar's over REGIONS, the loaded cells' regions
       only (S701), so the first answer hung on what had loaded (kitfarm: 3 cells changed on a recompute, Maeve's farm moved 55 m). The
       cell's and its eight neighbours' own regions, the same from any boot */
    return withPlace((c.i+.5)*SIZE,(c.j+.5)*SIZE,()=>loneFarmsLay(c));
  }
  /* S2798 (fable/terraced-towns) — the ground a lone farm stands on: landH, and over it the made hill of any port or hill town near
     (terrFn of its terrSpec), so the farm's pad is laid on the hill, not cut into it. The specs are made from the near cells' own sites
     (pads), the overlap rule read from them too, so the answer does not hang on which cells have loaded */
  function loneFarmGround(x,z,pads){let h=landH(x,z);for(const t of pads){if(t.kind!=='port'&&pads.some(o=>o!==t&&o.cell===t.cell&&o.pad>0&&o.kind!=='portal'&&Math.hypot(o.x-t.x,o.z-t.z)<t.pad+o.pad))continue;
      const T=terrSpec(t);if(!T||T.kind==='land'||Math.hypot(x-T.X,z-T.Z)>T.reach*1.42)continue;h=terrFn(T)(x,z,h);}return h;}
  function loneFarmsLay(c){
    const X=farmNear(c),near=X.near,k=cellKey(c.i,c.j);
    const own=X.roads.filter(R=>c.roadDefs.includes(R.def)&&R.def.via!=='spur'&&X.byId[R.def.a].kind!=='portal'&&X.byId[R.def.b].kind!=='portal');if(!own.length)return c._lone;
    X.pads=near.flatMap(n=>n.sites).filter(s=>s.pad>0);X.gates=farmGates(near);
    X.farms=near.flatMap(n=>n.sites.filter(s=>s.kind==='village').map(s=>villageFarm(s,n))).filter(Boolean);
    for(const n of near)if(n!==c&&(n.j<c.j||(n.j===c.j&&n.i<c.i)))X.farms.push(...loneFarms(n));
    const r=PKIT.stream('lonefarm:'+k),want=r()<1/3?2:1,k0=Math.floor(r()*own.length),s0=r()<.5?1:-1;
    for(let q=0;q<own.length&&c._lone.length<want;q++){const P=own[(k0+q)%own.length].pts,a0=.3+r()*.4;let len=0;const at=[0];
      for(let i=1;i<P.length;i++){len+=Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z);at.push(len);}
      const cand=[];
      for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/L,tz=(b.z-a.z)/L;
        for(const sd of [s0,-s0]){const nx=-tz*sd,nz=tx*sd,ox=a.x+nx*(FARM_SET+FARM_LOT.z1),oz=a.z+nz*(FARM_SET+FARM_LOT.z1),ry=Math.atan2(-nx,-nz),c_=Math.cos(ry),s_=Math.sin(ry);
          const mu=(FARM_LOT.x0+FARM_LOT.x1)/2,mv=(FARM_LOT.z0+FARM_LOT.z1)/2,cx=ox+mu*c_+mv*s_,cz=oz-mu*s_+mv*c_;
          if(cellOf(cx,cz)[0]!==c.i||cellOf(cx,cz)[1]!==c.j)continue;cand.push({ox,oz,ry,cx,cz,c_,s_,k:Math.abs(at[i-1]/len-a0)+(sd===s0?0:.001)});}}
      cand.sort((A,B)=>A.k-B.k);
      for(const C of cand){if(farmOpen(C.cx,C.cz,near)<LONE_OPEN||!farmFits(C,X,LONE_GAP))continue;
        let lo=1e9,hi=-1e9;for(const [u,v] of [[FARM_LOT.x0,FARM_LOT.z0],[FARM_LOT.x1,FARM_LOT.z0],[FARM_LOT.x0,FARM_LOT.z1],[FARM_LOT.x1,FARM_LOT.z1],[0,(FARM_LOT.z0+FARM_LOT.z1)/2]]){const y=loneFarmGround(C.ox+u*C.c_+v*C.s_,C.oz-u*C.s_+v*C.c_,X.pads);lo=Math.min(lo,y);hi=Math.max(hi,y);}
        if(hi-lo>5)continue;
        const F={id:`c${c.i}_${c.j}_f${c._lone.length}`,x:+C.ox.toFixed(3),z:+C.oz.toFixed(3),ry:C.ry,cx:+C.cx.toFixed(3),cz:+C.cz.toFixed(3),lone:true,cell:k};{const y=loneFarmGround(C.cx,C.cz,X.pads);if(Math.abs(y-landH(C.cx,C.cz))>.05)F.y=+y.toFixed(3);} /* S2798 — on a made hill: its pad's height */
        c._lone.push(F);X.farms.push(F);break;}}
    return c._lone;
  }
  // a lone farm as a place the settlements' tick builds and drops (genSettlement's 'farm' kind): kept out of the cell's sites, which the
  // rivers' routing, the gates and the roads all read, so no farm moves anything drawn before it
  const LONE_FARMS=[];
  function loneFarmSite(F,c){if(F._site)return F._site;
    F._site={id:F.id,name:'',kind:'farm',x:F.cx,z:F.cz,pad:FARM_R,cell:F.cell,reg:REGISTER[dominantRegionOf(c.regions,F.cx,F.cz).id]||'irish',lordless:true,_farm:F};
    F._site.name=loneFarmName(F._site);return F._site;}
  /* S1482 — its name before it is built (the map, the search, discovery): genSettlement's first two draws of the farmer's stream, as
     buildFarm's nameFn makes them (its makeDef keeps that name, keepName), and *Your Farm* once it is bought; genSettlement still
     names it from the house it builds */
  function loneFarmName(t){if(typeof ownedHouse==='function'&&ownedHouse(`g_${t.id}_${FARM_N}`))return 'Your Farm';
    const r=PKIT.stream('farmer:'+t.id),nm=NAMES[t.reg]||NAMES.irish;return `${pick(r,r()<.5?nm.m:nm.f)}'s Farm`;}
  // S1768 (card F8, Michael's A on #1026: "through a mouth, into a place of its own") — the Gatelands' limestone caves (PKIT.places.cave,
  // places.js's gatelandsCave). One Gatelands cell in two keeps one, by its own stream (limecave:<cell>), so the draws of the cell's sites,
  // doors and farms are untouched. Its mouth is on a hillside of the bare land read by place (withPlace over the cell's middle: the 3x3 cells,
  // never REGIONS), so the same caves stand whatever has loaded: the ground 5 m or more over the sea, a slope of 1 in 8 to 1 in 1.3, dry
  // before the mouth, 80 m off every pad, 90 m off every door, 70 m off the line of every road and 40 m off every lake's rim; the mouth
  // faces down the slope. -> {id, x, z, ry, name, cell} or null, kept on the cell (c._cave)
  // S1777 — in the Mark the same rule finds an ice cave (the hall in ice, PKIT.places.cave({ice:true}), places.js's markIceCave, Session 903;
  // OG-121's "ice caverns, snowed-in mouths"), its mouth an outcrop of ice (cavemouth, rock 'ice'), only where the ground lies under snow all through
  // (20 m over the cell's snow line, snowLineAt, 84: 38 m in a cold cell)
  function limeCave(c){
    if(c._cave!==undefined)return c._cave;c._cave=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.cave)return null;
    const ppl=nationOf(c.i,c.j).people,ice=ppl==='markman';if(ppl!=='gatelander'&&!ice)return null; /* S1777 — the Mark's cells keep the same hall in ice */
    const k=cellKey(c.i,c.j),r=PKIT.stream('limecave:'+k);if(r()>=.5)return null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<60&&!c._cave;t++){const x=c.ox+260+r()*(SIZE-520),z=c.oz+260+r()*(SIZE-520);
      if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+80)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<90))continue;
      if(c.roadDefs.some(d=>byId[d.a]&&byId[d.b]&&segD(x,z,byId[d.a],byId[d.b])<70)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40))continue;
      const h=rawH(x,z);if(h<(ice?snowLineAt(x,z)+20:5))continue;const gx=(rawH(x+4,z)-rawH(x-4,z))/8,gz=(rawH(x,z+4)-rawH(x,z-4))/8,g=Math.hypot(gx,gz);if(g<.125||g>.77)continue;
      const dx=-gx/g,dz=-gz/g;if(rawH(x+dx*6,z+dz*6)<3||rawH(x-dx*8,z-dz*8)<h)continue;
      c._cave={id:`cave_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(dx,dz).toFixed(4),name:`${genName(r,c.reg)} ${ice?'Ice Cave':'Cave'}`,cell:k,ice};}});
    return c._cave;}
  // its pad (in the cell's first step, so the chunks are built with it): flat at the ground before the mouth over the throat, 4.6 m round
  // its middle, so the rising slope is cut out of the throat; and a wider stamp that only clears the trees and rocks off the outcrop
  function limeCaveStamps(c,k){const C=limeCave(c);if(!C)return [];const s=Math.sin(C.ry),co=Math.cos(C.ry),y=landH(C.x,C.z);
    return [addStamp({id:C.id+'_pad',kind:'door',x:C.x-s*2.4,z:C.z-co*2.4,r:4.6,blend:5,y,cell:k}),addStamp({id:C.id+'_clear',kind:'door',noFlat:true,x:C.x-s*4,z:C.z-co*4,r:10,blend:2,y,cell:k})];}
  // the mouth (PKIT.places.cavemouth) stood on its pad, turned down the slope; the outcrop's solids; and the cave's record in the world's
  // houses for a save made inside (byAim: no door finds it by nearness; caveAt does), taken out when the cell unloads (unloadCell)
  function placeLimeCave(c,k){const C=limeCave(c);if(!C)return null;const M=PKIT.places.cavemouth(C.ice?{key:C.id,rock:'ice'}:{key:C.id}),y=worldH(C.x,C.z),co=Math.cos(C.ry),s_=Math.sin(C.ry);
    M.group.position.set(C.x,y,C.z);M.group.rotation.y=C.ry;M.group.name=C.ice?'ice cave mouth':'cave mouth';sc.add(M.group);
    for(const b of M.sol)STATIC_SOL.push({cx:C.x+b.x*co+b.z*s_,cz:C.z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h,cave:true});
    C.y=y;C.tris=M.tris;C.draws=M.draws;C.mouth=M.mouth;C.out={x:C.x+s_*2.2,z:C.z+co*2.2,yaw:C.ry+Math.PI};
    C.house={id:`g_${C.id}`,type:'limecave',byAim:true,siteId:C.id,name:C.name,keeper:'',reg:c.reg,style:'irish',w:50,d:86,two:false,doorX:C.x,doorZ:C.z,doorFace:'S',exitX:C.out.x,exitZ:C.out.z,exitYaw:C.out.yaw,ice:!!C.ice};
    if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===C.house.id))ZONES.world.houses.push(C.house);
    return M.group;}
  // S2474 (Michael's A on #1761: "one of the Mark's lesser gates in each seed has the Hollow for its outside; you walk the viaduct through the
  // light and the door opens on the gate") — the Hollow Below's mouth (PKIT.places.hollow, the room buildKitHollow, 83). One per seed: the
  // Mark's land cells are taken in an order drawn from their own stream (hollow:cells), and the first whose bare land (read by place, as the
  // caves' are) has a hillside under the fell is the one: the ground 12 m or more over the sea, a slope of 1 in 5 to 1 in 1.3, the land
  // rising behind the mouth 4 m by 20 m in and 12 m by 50 m (the fell the cavern lies under), dry before it, 80 m off every pad, 70 m off the
  // line of every road, 40 m off every lake's rim, 200 m off the cell's cave and mine. Its gate is the cell's lesser gate nearest the mouth
  // (an unsealed cave door, not a lair's); that gate's door stands nowhere else (placeDoor puts it at the mouth, and no rocks are raised for it),
  // so the Hollow is its only way in. -> {id, x, z, ry, name, cell, seed} or null, the same whatever has loaded.
  let HOLLOW_SITE;
  function hollowSite(){
    if(HOLLOW_SITE!==undefined)return HOLLOW_SITE;HOLLOW_SITE=null;
    if(window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.hollow)return null;
    const L=[];for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){if(!isLandCell(i,j)||(i===HOME_I&&j===HOME_J)||nationKeyOf(i,j)!=='mark')continue;L.push([i,j]);}
    const rs=PKIT.stream('hollow:cells');for(let n=L.length-1;n>0;n--){const m=Math.floor(rs()*(n+1));[L[n],L[m]]=[L[m],L[n]];}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    for(const [i,j] of L){const c=getCell(i,j);if(!c||c.type==='sea'||c.home)continue;
      const doors=c.doors.filter(e=>e.kind==='cave_door'&&!e.lairDoor&&!e.sigil&&e.zone==='gen');if(!doors.length)continue;
      const k=cellKey(i,j),r=PKIT.stream('hollow:'+k),byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let jj=j-1;jj<=j+1;jj++)for(let ii=i-1;ii<=i+1;ii++){const n=getCell(ii,jj);if(n&&n.lakes)lakes.push(...n.lakes);}
      const cave=limeCave(c),mine=mineAt(c);let found=null;
      withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<160&&!found;t++){const x=c.ox+260+r()*(SIZE-520),z=c.oz+260+r()*(SIZE-520);
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+80)||(cave&&Math.hypot(cave.x-x,cave.z-z)<200)||(mine&&Math.hypot(mine.x-x,mine.z-z)<200))continue;
        if(c.roadDefs.some(d=>byId[d.a]&&byId[d.b]&&segD(x,z,byId[d.a],byId[d.b])<70)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40))continue;
        const h=rawH(x,z);if(h<12)continue;const gx=(rawH(x+4,z)-rawH(x-4,z))/8,gz=(rawH(x,z+4)-rawH(x,z-4))/8,g=Math.hypot(gx,gz);if(g<.2||g>.77)continue;
        const dx=-gx/g,dz=-gz/g;if(rawH(x+dx*6,z+dz*6)<3||rawH(x-dx*20,z-dz*20)<h+4||rawH(x-dx*50,z-dz*50)<h+12)continue;
        found={x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(dx,dz).toFixed(4)};}});
      if(!found)continue;
      let e=doors[0],bd=1e18;for(const d of doors){const dd=Math.hypot(d.x-found.x,d.z-found.z);if(dd<bd){bd=dd;e=d;}}
      HOLLOW_SITE={id:'hollow_'+e.seed,...found,name:'The Hollow Below',cell:k,seed:e.seed,gate:e.canonicalName||null};e.hollow=true;e.x=found.x;e.z=found.z;break;} /* the gate's own record moved to the mouth, so the maps and the quests find it there before its cell loads */
    return HOLLOW_SITE;}
  // its pad before the mouth and the clearing round the outcrop, as a limestone cave's (in the cell's first step)
  function hollowStamps(c,k){const C=hollowSite();if(!C||C.cell!==k)return [];const s=Math.sin(C.ry),co=Math.cos(C.ry),y=landH(C.x,C.z);
    return [addStamp({id:C.id+'_pad',kind:'door',x:C.x-s*2.4,z:C.z-co*2.4,r:4.6,blend:5,y,cell:k}),addStamp({id:C.id+'_clear',kind:'door',noFlat:true,x:C.x-s*4,z:C.z-co*4,r:12,blend:2,y,cell:k})];}
  // the mouth (PKIT.places.cavemouth) on its pad, turned down the slope, its solids, and the Hollow's record in the world's houses (c._hollow)
  function placeHollow(c,k){const C=hollowSite();if(!C||C.cell!==k)return null;const M=PKIT.places.cavemouth({key:C.id}),y=worldH(C.x,C.z),co=Math.cos(C.ry),s_=Math.sin(C.ry);
    M.group.position.set(C.x,y,C.z);M.group.rotation.y=C.ry;M.group.name='hollow mouth';sc.add(M.group);
    for(const b of M.sol)STATIC_SOL.push({cx:C.x+b.x*co+b.z*s_,cz:C.z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h,cave:true});
    C.y=y;C.tris=M.tris;C.draws=M.draws;C.mouth=M.mouth;C.out={x:+(C.x+s_*2.2).toFixed(2),z:+(C.z+co*2.2).toFixed(2),yaw:C.ry+Math.PI};c._hollow=C;
    C.house={id:`g_${C.id}`,type:'hollow',byAim:true,siteId:C.id,name:C.name,keeper:'',reg:c.reg,style:'irish',w:50,d:86,two:false,doorX:C.x,doorZ:C.z,doorFace:'S',exitX:C.out.x,exitZ:C.out.z,exitYaw:C.out.yaw,gateSeed:C.seed};
    if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===C.house.id))ZONES.world.houses.push(C.house);
    return M.group;}
  // S1790 (card F8; Michael's A on #305: "the levels as built, lamps only while worked", and his A on #1026: "through a mouth, into a place
  // of its own") — the Mark's silver mines (PKIT.places.mine, places.js's markMine; the canon's Mark sells "iron and silver from the
  // ranges"). One cell of the Mark in two keeps one, by its own stream (mine:<cell>), so no other draw of the cell moves; one mine in two
  // is still worked (its lamps lit), the rest worked out and dark. Its adit is driven into a hillside read by place (withPlace over the
  // cell's middle), as the limestone cave's mouth is: the ground 8 m or more over the sea, a slope of 1 in 5 to 1 in 1.3, dry before the
  // mouth, the hill rising behind it over the level's whole length (3 m and more over the mouth at 20 and 34 m in), 80 m off every pad, 90 m
  // off every door, 70 m off the line of every road, 40 m off every lake's rim and 200 m off the cell's ice cave; the adit faces down the
  // slope. -> {id, x, z, ry, name, cell, worked, snow} or null, kept on the cell (c._mine)
  function mineAt(c){
    if(c._mine!==undefined)return c._mine;c._mine=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.mine)return null;
    if(nationOf(c.i,c.j).people!=='markman')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('mine:'+k);if(r()>=.5)return null;const worked=r()<.5;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    const cave=limeCave(c);
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<80&&!c._mine;t++){const x=c.ox+260+r()*(SIZE-520),z=c.oz+260+r()*(SIZE-520);
      if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+80)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<90)||(cave&&Math.hypot(cave.x-x,cave.z-z)<200))continue;
      if(c.roadDefs.some(d=>byId[d.a]&&byId[d.b]&&segD(x,z,byId[d.a],byId[d.b])<70)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40))continue;
      const h=rawH(x,z);if(h<8)continue;const gx=(rawH(x+4,z)-rawH(x-4,z))/8,gz=(rawH(x,z+4)-rawH(x,z-4))/8,g=Math.hypot(gx,gz);if(g<.2||g>.77)continue;
      const dx=-gx/g,dz=-gz/g;if(rawH(x+dx*6,z+dz*6)<3||rawH(x-dx*8,z-dz*8)<h||rawH(x-dx*20,z-dz*20)<h+3||rawH(x-dx*34,z-dz*34)<h+3)continue;
      c._mine={id:`mine_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(dx,dz).toFixed(4),name:`${genName(r,c.reg)} Mine`,cell:k,worked,snow:h>=snowLineAt(x,z)};}});
    return c._mine;}
  // its pad and the clearing round its outcrop, as the cave's, and a clearing of the scatter 8 m out before it (the cell's first step, so the chunks are built with them)
  function mineStamps(c,k){const C=mineAt(c);if(!C)return [];const s=Math.sin(C.ry),co=Math.cos(C.ry),y=landH(C.x,C.z);
    return [addStamp({id:C.id+'_pad',kind:'door',x:C.x-s*2.4,z:C.z-co*2.4,r:4.6,blend:5,y,cell:k}),addStamp({id:C.id+'_clear',kind:'door',noFlat:true,x:C.x-s*4,z:C.z-co*4,r:10,blend:2,y,cell:k}),
    addStamp({id:C.id+'_way',kind:'door',noFlat:true,x:C.x+s*8,z:C.z+co*8,r:7,blend:2,y,cell:k}),...mineHeadStamps(C,y,k)];} /* and the approach, where the tramway ran out to the tip: no tree in front of the adit */
  // S2620 (Michael's A on #1958: "the head as drawn at every worked mine") — a worked mine's head (PKIT.places.minehead, places.js's
  // markMineHead): its frame's origin 8 m east and 10 m out of the adit's mouth (the head's adit at (-8, -10)), +z down the slope, y the pad's.
  // The terrace (39 by 18 m) and the tip's tongue are a stamp of a height: level at the mouth's pad, cut back into the hill at 50° and built
  // out in front at 35° until each meets the land (PKIT.mineheadShape), within 14 m of the terrace; its ground the trodden ground of a pad.
  // -> [stamp] for a worked mine, [] for one worked out (the bare mouth) or on the old look
  function mineHeadFrame(C){const s=Math.sin(C.ry),co=Math.cos(C.ry),ox=C.x+8*co+10*s,oz=C.z-8*s+10*co;
    return {ox,oz,s,co,toL:(wx,wz)=>{const dx=wx-ox,dz=wz-oz;return [dx*co-dz*s,dx*s+dz*co];},toW:(lx,lz)=>[ox+lx*co+lz*s,oz-lx*s+lz*co]};}
  function mineHeadStamps(C,y,k){if(!C.worked||!PKIT.places.minehead||!PKIT.places.mineheadShape)return [];const H=mineHeadFrame(C),Sh=PKIT.places.mineheadShape,[cx,cz]=H.toW(-1.5,1.5);
    const dTer=(lx,lz)=>{const rd=q=>Math.hypot(Math.max(q[0]-lx,0,lx-q[1]),Math.max(q[2]-lz,0,lz-q[3]));return Math.min(rd([-21,18,-10,8]),rd([-10.5,-5.5,8,13]));};
    C.head={ox:H.ox,oz:H.oz,y};
    return [addStamp({id:C.id+'_head',kind:'door',x:cx,z:cz,r:36,blend:0,y,cell:k,inside:(wx,wz)=>dTer(...H.toL(wx,wz))<14,fn:(wx,wz,h)=>{const [lx,lz]=H.toL(wx,wz);return y+Sh(lx,lz,h-y);}})];}
  // the adit's mouth (PKIT.places.cavemouth, rock 'mark', its timber sets and tramway) stood on its pad, turned down the slope; its solids;
  // and the mine's record in the world's houses (type 'mine', byAim), taken out when the cell unloads
  function placeMine(c,k){const C=mineAt(c);if(!C)return null;const M=PKIT.places.cavemouth({key:C.id,rock:'mark',snow:C.snow,adit:true}),y=worldH(C.x,C.z),co=Math.cos(C.ry),s_=Math.sin(C.ry);
    M.group.position.set(C.x,y,C.z);M.group.rotation.y=C.ry;M.group.name='mine mouth';sc.add(M.group);
    for(const b of M.sol)STATIC_SOL.push({cx:C.x+b.x*co+b.z*s_,cz:C.z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h,cave:true});
    C.y=y;C.tris=M.tris;C.draws=M.draws;C.mouth=M.mouth;C.out={x:C.x+s_*2.2,z:C.z+co*2.2,yaw:C.ry+Math.PI};
    if(C.worked)try{placeMineHead(C,M.group,y);}catch(e){console.warn('minehead',e);} /* S2620 — a worked mine's head before its mouth */
    C.house={id:`g_${C.id}`,type:'mine',byAim:true,siteId:C.id,name:C.name,keeper:'',reg:c.reg,style:'mark',w:13,d:35,two:false,doorX:C.x,doorZ:C.z,doorFace:'S',exitX:C.out.x,exitZ:C.out.z,exitYaw:C.out.yaw,worked:C.worked};
    if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===C.house.id))ZONES.world.houses.push(C.house);
    return M.group;}
  // S2620 — the head built in its frame, a child of the mouth's group (so it goes with the cell), laid on the land as the stamp left it;
  // its solids (the adit house's side walls, the sorting house, the cart, the fenced shaft, the whim's posts and drum) in STATIC_SOL
  function placeMineHead(C,mouth,y){if(!PKIT.places.minehead)return null;const H=mineHeadFrame(C),y0=C.head?C.head.y:y;
    const K=PKIT.places.minehead({key:C.id,snow:C.snow,ground:(lx,lz)=>worldH(...H.toW(lx,lz))-y0});
    K.group.name='mine head';K.group.position.set(8,y0-y,10);mouth.add(K.group);
    for(const b of K.sol){const [wx,wz]=H.toW(b.x,b.z);STATIC_SOL.push({cx:wx,cz:wz,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h});}
    C.headKit={tris:K.tris,draws:K.draws,sol:K.sol.length,ox:+H.ox.toFixed(2),oz:+H.oz.toFixed(2)};return K;}
  // S2621 (Michael's A on #1983: "by what each serves, the windmill and the lighthouse first"; OG-046's "farms and windmills") — the
  // Gatelands' tower mill (PKIT.places.mill, places.js's gatelandsMill) on a rise 150 to 400 m out of one village in two, among its fields.
  // Read by place (withPlace over the village), each by its own stream (mill:<site>): up to 48 spots on that ring, inside the village's own
  // cell (20 m off its edge), in open country (the land's field weight .6 or more and its wood .3 or less, as landMask reads them), the ground 3 m or more over the sea and within 1.2 m of the spot's 7 m round, 40 m off every pad, 60 m off
  // every door, 30 m off the line of every road and 30 m off every lake's rim; the highest wins. Its front door turns toward the village,
  // its sails into the west wind. -> [{ id, x, z, y, ry, wind, site }] kept on the cell (c._mills); none on the old look
  const MILL_FIELD=.6,MILL_WOOD=.3;
  function millsAt(c){
    if(c._mills!==undefined)return c._mills;c._mills=[];
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.mill)return c._mills;
    if(nationKeyOf(c.i,c.j)!=='gatelands')return c._mills;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    for(const t of c.sites){if(t.kind!=='village')continue;const r=PKIT.stream('mill:'+t.id);if(r()>=.5)continue;let best=null;
      withPlace(t.x,t.z,()=>{for(let n=0;n<48;n++){const a=r()*Math.PI*2,d=150+r()*250,x=t.x+Math.sin(a)*d,z=t.z+Math.cos(a)*d;
        if(x<c.ox+20||x>c.ox+SIZE-20||z<c.oz+20||z>c.oz+SIZE-20)continue;
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+40)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<60))continue;
        if(c.roadDefs.some(q=>byId[q.a]&&byId[q.b]&&segD(x,z,byId[q.a],byId[q.b])<30)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+30))continue;
        {let field=0,wood=0;for(const e of regionWeights(x,z)){if(e.w<=0)continue;field+=e.w*(LAND_FIELD_BIOMES[e.r.biome]||0);wood+=e.w*(e.r.density||0)*(e.r.trees&&e.r.trees!=='dead'?1:.3);}if(field<MILL_FIELD||wood>MILL_WOOD)continue;} /* among the fields (the land's own mask: 89-world-land.js), not in a wood */
        const h=rawH(x,z);if(h<3)continue;let ok=true;for(let k=0;k<8&&ok;k++){const b=k/8*Math.PI*2;if(Math.abs(rawH(x+Math.sin(b)*7,z+Math.cos(b)*7)-h)>1.2)ok=false;}if(!ok)continue;
        if(!best||h>best.y)best={x:+x.toFixed(2),z:+z.toFixed(2),y:+h.toFixed(2)};}});
      if(!best)continue;const ry=Math.atan2(t.x-best.x,t.z-best.z);
      c._mills.push({id:`mill_${t.id}`,...best,ry:+ry.toFixed(4),wind:+(-Math.PI/2-ry+(r()-.5)*.5).toFixed(4),site:t.id});}
    return c._mills;}
  // each mill's knoll: level 7 m round its tower, easing into the land over 8, a clearing of 16 m, and its fields 45 m round kept open (the cell's first step, so the chunks are built with it)
  function millStamps(c,k){return millsAt(c).flatMap(m=>[addStamp({id:m.id+'_pad',kind:'door',x:m.x,z:m.z,r:7,blend:8,y:m.y,cell:k}),addStamp({id:m.id+'_clear',kind:'door',noFlat:true,x:m.x,z:m.z,r:16,blend:2,y:m.y,cell:k}),addStamp({id:m.id+'_fields',kind:'graze',noFlat:true,x:m.x,z:m.z,r:45,blend:0,y:m.y,cell:k})]);} /* no tree where the sails sweep, and its fields kept open round it (a pasture's one tree in twelve, S2088), so it reads from the road */
  // the mills built on their knolls; the tower solid (two boxes, square and turned 45°, its round); the sails turned by tickMills
  const MILLS=[];
  function placeMills(c,k){const out=[];for(const m of millsAt(c)){const y=worldH(m.x,m.z),co=Math.cos(m.ry),s_=Math.sin(m.ry);
      const K=PKIT.places.mill({key:m.id,wind:m.wind,working:true,ground:(lx,lz)=>worldH(m.x+lx*co+lz*s_,m.z-lx*s_+lz*co)-y});
      const F=millFar(K),LD=new THREE.LOD(),reach=K.sail?K.sail.len+5:14;K.group.name='mill near';LD.name='mill';LD.position.set(m.x,y,m.z);LD.rotation.y=m.ry;LD.addLevel(K.group,0);LD.addLevel(F.group,MILL_LOD+reach/2,.05);sc.add(LD); /* S2629 — near as drawn, its far copy in two draws past MILL_LOD */
      for(const a of [0,Math.PI/4])STATIC_SOL.push({cx:m.x,cz:m.z,rx:2.85,rz:2.85,c:Math.cos(m.ry+a),s:Math.sin(m.ry+a),h:9.6});
      m.kit={tris:K.tris,draws:K.draws,tipLow:K.tipLow,hub:K.hub,farTris:F.tris,farDraws:F.draws};m.group=LD;m.spin=K.spin;m.spinFar=F.spin;
      for(let i=MILLS.length-1;i>=0;i--)if(MILLS[i].id===m.id)MILLS.splice(i,1);MILLS.push(m);out.push(K.group);}
    return out;}
  // the sails turn, about a turn every eight seconds, while the mill is in the scene
  function tickMills(dt){ringGateShow(); /* S2633 — and the ring gates drawn only where their chunks stand */tickLighthouses(); /* S2639 — and the lighthouses' lamps by the clock */for(let i=MILLS.length-1;i>=0;i--){const m=MILLS[i];if(!m.group.parent){MILLS.splice(i,1);continue;}m.spin.rotation.z-=.78*Math.min(dt,.1);if(m.spinFar)m.spinFar.rotation.z=m.spin.rotation.z;}}
  // S2629 (QA's S2628, section I: six mills in view put Dunmore's street at 743 calls at Low, 78 of them the mills') — a mill's far copy:
  // the kit's own meshes baked into two vertex-coloured meshes on VC_MAT, the tower, cap and yard in one and the sails in the other, on an
  // axle and spin of their own so they still turn. The same triangles, 2 draws in place of 13, shadows kept. -> { group, spin, tris, draws }
  const MILL_LOD=70,MILL_FAR_SAIL={}; /* the sails' cloth is one plane: their far copy is drawn both sides;  HOUSE_LOD.near, as the aqueduct's: the far copy from 70 m past half the mill's reach */
  function millFar(K){const G=new THREE.Group(),body=[],sails=[],tint=m=>(m&&m.color?m.color.clone():new THREE.Color(0x999999)).multiplyScalar(m&&m.map?.85:1);G.name='mill far';
    K.group.updateMatrixWorld(true);const inv=K.group.matrixWorld.clone().invert(),sInv=K.spin.matrixWorld.clone().invert();
    K.group.traverse(o=>{if(!o.isMesh)return;let inS=false;for(let p=o;p;p=p.parent)if(p===K.spin){inS=true;break;}
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;(inS?sails:body).push([g,(inS?sInv:inv).clone().multiply(o.matrixWorld),tint(o.material),g!==o.geometry]);});
    const mk=(L,mat)=>{const me=new THREE.Mesh(mergeGeos(L),mat);L.forEach(([g,,,tmp])=>{if(tmp)g.dispose();});me.castShadow=true;me.receiveShadow=true;return me;};
    const b=mk(body,VC_MAT);b.name='mill far body';G.add(b);const ax=K.spin.parent,axle=new THREE.Group(),spin=new THREE.Group();axle.position.copy(ax.position);axle.quaternion.copy(ax.quaternion);
    axle.add(spin);G.add(axle);const sm=mk(sails,MILL_FAR_SAIL.m||(MILL_FAR_SAIL.m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));sm.name='mill far sails';sm.castShadow=true;spin.add(sm);
    const tris=Math.round((b.geometry.attributes.position.count+sm.geometry.attributes.position.count)/3);return {group:G,spin,tris,draws:2};}
  // S2639 (Michael's A on #1983: "by what each serves, the windmill and the lighthouse first"; the question's A: "a lighthouse on the
  // nearest point of shore to each port within a kilometre"; OG-046, OG-058) — the Gatelands' lighthouse (PKIT.places.lighthouse,
  // places.js's gatelandsLighthouse) on the shore by each Gatelands port. Read by place (withPlace over the port), by its own stream
  // (lighthouse:<site>, which turns the bearings): rings from 70 m past its pad out to 1,000 m, 10 m apart, 64 bearings each, inside its cell (20 m off the edge), where the land stands 3 to
  // 40 m over the sea and within 1.5 m of the spot's 6 m round, the sea (the bare land under 0) on at least 4 of 16 bearings 32 m out and
  // the land under the yard (16 m back from the sea) over 1.5 m; 60 m off every pad, 60 m off every door, 25 m off the line of every road,
  // 30 m off every lake's rim and 50 m off every mill. The first found, the nearest ring to the port, wins. Its lantern faces the sea (the kit's +z down the
  // middle of the sea's bearings), its cottage landward; the headland level at the higher of the tower's ground and the yard's, so it stands on a rise and never in a dip. -> [{ id, x, z, y, ry, site, sea }] kept on the cell (c._lights); none on the old look
  function lighthousesAt(c){
    if(c._lights!==undefined)return c._lights;c._lights=[];
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.lighthouse)return c._lights;
    if(nationKeyOf(c.i,c.j)!=='gatelands')return c._lights;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    const mills=millsAt(c);
    for(const t of c.sites){if(t.kind!=='port')continue;const a0=PKIT.stream('lighthouse:'+t.id)()*Math.PI*2/64;let best=null;
      withPlace(t.x,t.z,()=>{for(let d=(t.pad||0)+70;d<=1000&&!best;d+=10)for(let n=0;n<64&&!best;n++){const a=a0+n/64*Math.PI*2,x=t.x+Math.sin(a)*d,z=t.z+Math.cos(a)*d;
        if(x<c.ox+20||x>c.ox+SIZE-20||z<c.oz+20||z>c.oz+SIZE-20)continue;
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+60)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<60)||mills.some(m=>Math.hypot(m.x-x,m.z-z)<50))continue;
        if(c.roadDefs.some(q=>byId[q.a]&&byId[q.b]&&segD(x,z,byId[q.a],byId[q.b])<25)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+30))continue;
        const h=rawH(x,z);if(h<3||h>40)continue;let ok=true;for(let k=0;k<8&&ok;k++){const b=k/8*Math.PI*2;if(Math.abs(rawH(x+Math.sin(b)*6,z+Math.cos(b)*6)-h)>1.5)ok=false;}if(!ok)continue;
        let sx=0,sz=0,ns=0;for(let k=0;k<16;k++){const b=k/16*Math.PI*2;if(rawH(x+Math.sin(b)*32,z+Math.cos(b)*32)<0){sx+=Math.sin(b);sz+=Math.cos(b);ns++;}}
        if(ns<4||Math.hypot(sx,sz)<.5)continue;const g=Math.hypot(sx,sz),fx=sx/g,fz=sz/g;
        if(rawH(x-fx*16,z-fz*16)<1.5||rawH(x-fx*20-fz*6,z-fz*20+fx*6)<1.5||rawH(x-fx*20+fz*6,z-fz*20-fx*6)<1.5)continue;
        const hy=Math.max(h,rawH(x-fx*9.5,z-fz*9.5));best={x:+x.toFixed(2),z:+z.toFixed(2),y:+hy.toFixed(2),ry:+Math.atan2(fx,fz).toFixed(4),d,sea:ns};}});
      if(!best)continue;const {d,...L}=best;c._lights.push({id:`light_${t.id}`,...L,site:t.id,far:+d.toFixed(1)});}
    return c._lights;}
  // a lighthouse's frame: local (lx, lz), +z to the sea, to the world and back
  function lightFrame(L){const s=Math.sin(L.ry),co=Math.cos(L.ry);return {toW:(lx,lz)=>[L.x+lx*co+lz*s,L.z-lx*s+lz*co]};}
  // its headland: the tower's pad level 5 m round, easing over 6; the yard's level 11 m round its middle (10 m landward), easing over 6; a
  // clearing of 24 m over the whole and open turf to 45 m (the cell's first step, so the chunks are built with them)
  function lighthouseStamps(c,k){return lighthousesAt(c).flatMap(L=>{const F=lightFrame(L),[yx,yz]=F.toW(-1,-9.5),[cx,cz]=F.toW(0,-8);
    return [addStamp({id:L.id+'_pad',kind:'door',x:L.x,z:L.z,r:5,blend:6,y:L.y,cell:k}),addStamp({id:L.id+'_yard',kind:'door',x:yx,z:yz,r:11,blend:6,y:L.y,cell:k}),
      addStamp({id:L.id+'_clear',kind:'door',noFlat:true,x:cx,z:cz,r:24,blend:2,y:L.y,cell:k}),addStamp({id:L.id+'_turf',kind:'graze',noFlat:true,x:cx,z:cz,r:45,blend:0,y:L.y,cell:k})];});} /* and its headland kept open turf 45 m round (a pasture's one tree in twelve, as the mill's fields), so the tower reads from the sea and the shore */
  // the lighthouses built on their headlands in a THREE.LOD (near as drawn, far one baked mesh and the lamp from LIGHT_LOD); the tower solid
  // (two boxes, square and turned 45°, its round), the cottage's and the yard wall's; the lamp lit from dusk to dawn by tickLighthouses
  const LIGHTS=[],LIGHT_LOD=70;
  function placeLighthouses(c,k){const out=[];for(const L of lighthousesAt(c)){const y=worldH(L.x,L.z),F=lightFrame(L),co=Math.cos(L.ry),s_=Math.sin(L.ry);
      const K=PKIT.places.lighthouse({key:L.id,ground:(lx,lz)=>worldH(...F.toW(lx,lz))-y}),Fa=lightFar(K),LD=new THREE.LOD();
      K.group.name='lighthouse near';LD.name='lighthouse';LD.position.set(L.x,y,L.z);LD.rotation.y=L.ry;LD.addLevel(K.group,0);LD.addLevel(Fa.group,LIGHT_LOD+12,.05);sc.add(LD);
      for(const a of [0,Math.PI/4])STATIC_SOL.push({cx:L.x,cz:L.z,rx:K.tower.r0,rz:K.tower.r0,c:Math.cos(L.ry+a),s:Math.sin(L.ry+a),h:K.tower.h});
      for(const b of K.sol){const [wx,wz]=F.toW(b.x,b.z);STATIC_SOL.push({cx:wx,cz:wz,rx:b.w/2,rz:b.d/2,c:Math.cos(L.ry+b.ry),s:Math.sin(L.ry+b.ry),h:b.h});}
      L.y=y;L.kit={tris:K.tris,draws:K.draws,top:K.top,focal:K.focal,door:K.door,cottage:K.cottage,sol:K.sol.length+2,farTris:Fa.tris,farDraws:Fa.draws};L.group=LD;
      for(let i=LIGHTS.length-1;i>=0;i--)if(LIGHTS[i].id===L.id)LIGHTS.splice(i,1);LIGHTS.push(L);out.push(LD);}
    return out;}
  // the far copy: every mesh but the glazing and the lens baked into one vertex-coloured mesh on VC_MAT (each coloured by its material, ×0.85
  // where it carries a texture), and the lamp kept on its own material, three times its size, so the light still shows far out by night
  function lightFar(K){const G=new THREE.Group(),body=[],tint=m=>(m&&m.color?m.color.clone():new THREE.Color(0x999999)).multiplyScalar(m&&m.map?.85:1);G.name='lighthouse far';let lamp=null;
    K.group.updateMatrixWorld(true);const inv=K.group.matrixWorld.clone().invert();
    K.group.traverse(o=>{if(!o.isMesh)return;if(o.name==='glass'||o.name==='lens')return;if(o.name==='lamp'&&o.parent===K.group){lamp=o;return;}const mt=Array.isArray(o.material)?o.material[0]:o.material;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;body.push([g,inv.clone().multiply(o.matrixWorld),tint(mt),g!==o.geometry]);});
    const b=new THREE.Mesh(mergeGeos(body),VC_MAT);body.forEach(([g,,,tmp])=>{if(tmp)g.dispose();});b.castShadow=true;b.receiveShadow=true;b.name='lighthouse far body';G.add(b);
    let tris=Math.round(b.geometry.attributes.position.count/3),draws=1;
    if(lamp){const l=new THREE.Mesh(lamp.geometry,lamp.material);l.name='lighthouse far lamp';const f=K.focal;l.scale.setScalar(3);l.position.set(-f[0]*2,-f[1]*2,-f[2]*2); /* the lamp's geometry is baked at the focal point: scaled about it */
      G.add(l);tris+=Math.round(lamp.geometry.attributes.position.count/3);draws++;}
    return {group:G,tris,draws};}
  // the lamps burn from dusk to dawn (lit at 19h, out at 7h), read from the clock; one shared material, so one switch for every lighthouse
  let LIGHT_ON=null;
  function tickLighthouses(){if(!LIGHTS.length||!PKIT.places.lighthouseLit)return;for(let i=LIGHTS.length-1;i>=0;i--)if(!LIGHTS[i].group.parent)LIGHTS.splice(i,1);
    const h=typeof gameHour==='function'?gameHour():12,on=h>=19||h<7;if(on!==LIGHT_ON){LIGHT_ON=on;PKIT.places.lighthouseLit(on);}}
  // S2771 (Michael's A on #1983, the question's A: "the shipyard beside a port's quay, one port in three"; OG-046, OG-014) — the Gatelands'
  // shipyard (PKIT.places.shipyard, places.js's gatelandsShipyard) on the shore beside one Gatelands port in three (by its id, pHash of
  // <site>|shipyard), on the side of the quay away from the shipwright's pad, the berth and the breakwater, else past them. Read by place (withPlace over
  // the port): lines parallel to the quay, from 24 m off its line out to 150 m (from 30 m on the shipwright's side), 3 m apart; on each the shore is where the land first falls under
  // the sea walking out from the town, and the kit's frame stands 2 m seaward of it, +z inland, the slip down to the sea. A line passes when
  // the yard's ground (10 to 32 m inland, across its 32 m) stands 0.2 to 6 m over the sea, the sea is 1.2 m deep 10 m out from the slip's
  // line and 1.6 m at its foot, and the whole yard (shipyardFoot's box) is inside its cell (30 m off the edge) or over the open sea's, 4 m off every pad, 40 m off
  // every door, 50 m off every mill and lighthouse, 10 m off the line of every road and 30 m off every lake's rim; where the port may keep
  // the drowned arches (one in two, S2200, on this side 22-30 m out), the yard stays 38 m off the quay's line. The nearest line wins.
  // -> [{ id, x, z, ry, site, u }] kept on the cell (c._yards); none on the old look
  function shipyardsAt(c){
    if(c._yards!==undefined)return c._yards;c._yards=[];
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.shipyard)return c._yards;
    if(nationKeyOf(c.i,c.j)!=='gatelands')return c._yards;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    const F=PKIT.places.shipyardFoot,others=[...millsAt(c),...lighthousesAt(c)];
    for(const t of c.sites){if(t.kind!=='port'||pHash(t.id+'|shipyard')%3!==0)continue;const sd=shoreDir(t);if(!sd)continue;
      const p={x:-sd.dz,z:sd.dx},ry=Math.atan2(-sd.dx,-sd.dz),co=Math.cos(ry),s_=Math.sin(ry),arches=pHash(t.id+'|arches')%1000/1000<.5;let best=null;
      withPlace(t.x,t.z,()=>{for(const side of [-1,1])for(let a=side<0?24:30;a<=150&&!best;a+=3){const u=side*a;if(side<0&&arches&&u+F.X1>-38)continue;
        let s0=null,land=false;for(let s=0;s<=400;s+=1.5){const h=rawH(t.x+sd.dx*s+p.x*u,t.z+sd.dz*s+p.z*u);if(h>.3)land=true;else if(land&&h<0){s0=s;break;}}if(s0==null)continue;
        const ox=t.x+sd.dx*(s0+2)+p.x*u,oz=t.z+sd.dz*(s0+2)+p.z*u,W=(lx,lz)=>[ox+lx*co+lz*s_,oz-lx*s_+lz*co];let ok=true;
        for(let lx=F.X0;lx<=F.X1+.1&&ok;lx+=8)for(let lz=F.Z0;lz<=F.Z1+.1&&ok;lz+=7){const [x,z]=W(lx,lz);
          if(x<c.ox+30||x>c.ox+SIZE-30||z<c.oz+30||z>c.oz+SIZE-30){const n=getCell(...cellOf(x,z));if(!n||n.type!=='sea'){ok=false;break;}} /* over the cell's edge only into the open sea */
          if(c.sites.some(q=>Math.hypot(q.x-x,q.z-z)<(q.pad||0)+4)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<40)||others.some(m=>Math.hypot(m.x-x,m.z-z)<50))ok=false;
          else if(c.roadDefs.some(q=>byId[q.a]&&byId[q.b]&&segD(x,z,byId[q.a],byId[q.b])<10)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+30))ok=false;}
        if(!ok)continue;
        for(const lz of [10,18,26,32])for(const lx of [-19,-11,-3,5,11]){const h=rawH(...W(lx,lz));if(h<.2||h>6){ok=false;break;}}
        if(!ok)continue;
        if([-3,0,3].some(lx=>rawH(...W(lx,-10))>-1.2)||rawH(...W(0,-15))>-1.6)continue;
        best={x:+ox.toFixed(2),z:+oz.toFixed(2),ry:+ry.toFixed(4),u};}});
      if(best)c._yards.push({id:`yard_${t.id}`,...best,site:t.id});}
    return c._yards;}
  // a shipyard's frame: local (lx, lz), +z inland, to the world and back
  function yardFrame(Y){const s=Math.sin(Y.ry),co=Math.cos(Y.ry);return {toW:(lx,lz)=>[Y.x+lx*co+lz*s,Y.z-lx*s+lz*co],toL:(wx,wz)=>{const dx=wx-Y.x,dz=wz-Y.z;return [dx*co-dz*s,dx*s+dz*co];}};}
  // its shore: a stamp of a height over the yard's box and 8 m round it (PKIT.places.shipyardShape: the yard level at 1.4 m, the strand cut
  // down to the slip's foot, the slip's bed under the ways), the cell's first step, so the chunks are built with it; nothing grows in it
  function shipyardStamps(c,k){return shipyardsAt(c).map(Y=>{const F=PKIT.places.shipyardFoot,Sh=PKIT.places.shipyardShape,Fr=yardFrame(Y),[cx,cz]=Fr.toW((F.X0+F.X1)/2,(F.Z0+F.Z1)/2);
    const dBox=(lx,lz)=>Math.hypot(Math.max(F.X0-lx,0,lx-F.X1),Math.max(F.Z0-lz,0,lz-F.Z1)),R=Math.hypot((F.X1-F.X0)/2,(F.Z1-F.Z0)/2)+F.BL+1;
    return addStamp({id:Y.id+'_shore',kind:'door',x:cx,z:cz,r:R,blend:0,y:SEA_Y+F.LAND,cell:k,inside:(wx,wz)=>dBox(...Fr.toL(wx,wz))<F.BL,fn:(wx,wz,h)=>{const [lx,lz]=Fr.toL(wx,wz);return SEA_Y+Sh(lx,lz,h-SEA_Y);}});});}
  // the yards built on their shore in a THREE.LOD (near as drawn, far one baked mesh from YARD_LOD), at the sea's level; their solids (the hull
  // and its staging, the sawpit's log, the steam box and its boiler, the plank stacks, the pile of logs); the slip, the shed and the yard open
  const YARDS=[],YARD_LOD=90;
  function placeShipyards(c,k){const out=[];for(const Y of shipyardsAt(c)){const Fr=yardFrame(Y);
      const K=PKIT.places.shipyard({key:Y.id,ground:(lx,lz)=>worldH(...Fr.toW(lx,lz))-SEA_Y}),Fa=lightFar(K),LD=new THREE.LOD();
      Fa.group.name='shipyard far';Fa.group.children.forEach(m=>{m.name='shipyard far body';});
      K.group.name='shipyard near';LD.name='shipyard';LD.position.set(Y.x,SEA_Y,Y.z);LD.rotation.y=Y.ry;LD.addLevel(K.group,0);LD.addLevel(Fa.group,YARD_LOD,.05);sc.add(LD);
      for(const b of K.sol){const [wx,wz]=Fr.toW(b.x,b.z);STATIC_SOL.push({cx:wx,cz:wz,rx:b.w/2,rz:b.d/2,c:Math.cos(Y.ry+b.ry),s:Math.sin(Y.ry+b.ry),h:b.h});}
      Y.kit={tris:K.tris,draws:K.draws,sol:K.sol.length,farTris:Fa.tris,farDraws:Fa.draws,hull:K.hull,blocks:K.blocks,ways:K.ways,staging:K.staging};Y.group=LD;
      for(let i=YARDS.length-1;i>=0;i--)if(YARDS[i].id===Y.id||!YARDS[i].group.parent)YARDS.splice(i,1);YARDS.push(Y);out.push(LD);}
    return out;}
  // S2875 (the gap: gatelands-valley against P10b's *Hope & Life · Green Valley*, OG-147, its keep on a rise over the valley; OG-099's "river
  // country with falls and a hilltop castle"; OG-146's "a river village under a hill keep") — a hill keep: the Gatelands' ruined tower house
  // (PKIT.places.towerhouse, Michael's A on #401, the kit the generated ruins already wear) on the best knoll of a Gatelands cell, in seven
  // cells of ten. Read by place (withPlace over the cell's middle, the bare land, rawH), by its own stream (hillkeep:<cell>): points every
  // 40 m (jittered) 150 m inside the cell, 14 m or more over the sea and 8 m under the snow line; its prominence, the point's height over the
  // mean of 12 points 160 m round it, 14 m or more; the knoll's top within 4 m of the point 22 m round it (the pad's reach) and 7 m at 34 m,
  // and no slope there over 1 in 2.5. Clear of: every pad by 160 m, every door by 110, every lake's rim by 40, every road's line by
  // 70, the cell's farms, mills, lighthouses and shipyards by 120, its other places off and by the road by 150, its made hills, and the
  // Gatelands' wonders by 450. The most prominent wins. Its gate (+z) turns toward the nearest site. -> [{ id, x, z, y, ry, prom }] on c._keeps
  const HK_R=22.5,HK_PROM=14,HK_ODDS=1;
  // what a keep keeps clear of round a cell (S2875's list, gathered once for the hill keep and the towns' keeps; S2917)
  function keepNear(c){if(c._kn)return c._kn;
    const sites=[],defs=[],lakes=[],doors=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(!n)continue;sites.push(...(n.sites||[]));defs.push(...(n.roadDefs||[]));lakes.push(...(n.lakes||[]));doors.push(...(n.doors||[]).filter(d=>d.x!=null));}
    const byId={};for(const t of sites)byId[t.id]=t;const roads=[];for(const d of defs){const A=byId[d.a],B=byId[d.b];if(!A||!B)continue;try{roads.push(roadCurve(d,A,B));}catch(e){roads.push([A,B]);}}
    const others=[],farms=[];
    try{for(const f of [limeCave,seaCove,mineAt,weaverDoorAt,roadCarvingAt,watcherAt,aqueductAt,waysideAt,offroadAt]){const o=f(c);if(o)others.push(o);}}catch(e){}
    try{loneFarms(c).forEach(F=>farms.push({x:F.cx,z:F.cz}));c.sites.forEach(t=>{const F=villageFarm(t,c);if(F)farms.push({x:F.cx,z:F.cz});});}catch(e){}
    try{for(const m of [...millsAt(c),...lighthousesAt(c),...shipyardsAt(c)])farms.push({x:m.x,z:m.z});}catch(e){}
    const wonders=[];try{for(const K of WONDER_KINDS)if(K.nation==='gatelands'){const st=K.site();if(st)wonders.push(st);}}catch(e){}
    let hills=[];try{hills=madeHillsNear(c);}catch(e){}
    return c._kn={sites,lakes,doors,roads,others,farms,wonders,hills};}
  // S2917 (Michael's A on #2300; the gap: gatelands-valley against P10b's *Green Valley*, OG-147, its keep on a rise over the valley; OG-146's
  // "a river village under a hill keep") — a town's keep: the tower house whole (PKIT.places.towerhouse, o.whole), the lord's, on a rise within
  // TK_REACH of a Gatelands city's, town's or port's pad (not a village's: Michael's words were towns). Points every 24 m, 150 m inside the cell and within the pad and TK_REACH
  // of one of its places, 6 m or more over the sea and 8 m under the snow line; the prominence as the hill keep's (12 points 160 m round) but
  // TK_PROM, 8 m; the same knoll (4 m at 22.5, 7 m at 34, no slope over 1 in 2.5). Clear of every pad by 40 m, every door by 60, every
  // road's line and every butts lane by 30, every lake's rim by 30, the cell's farms, mills, lighthouses and shipyards by 80, its places off
  // and by the road by 100, its made hills, the wild rivers and the Gatelands' wonders by 450. The places take their pick by size (city,
  // town, port, then by id): each the most prominent rise in its reach that stands TK_GAP from every keep already chosen, the hill
  // keeps of this cell and its neighbours first. Its gate turns to its place. -> [{ id, x, z, y, ry, prom, whole, site, cell }]
  const TK_REACH=600,TK_PROM=8,TK_GAP=1000,TK_RANK={city:0,town:1,port:2};
  function townKeepsOf(c){
    if(c._tk!==undefined)return c._tk;c._tk=[];
    if(c.type==='sea'||!c.sites||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.towerhouse)return c._tk;
    if(nationKeyOf(c.i,c.j)!=='gatelands')return c._tk;
    const towns=c.sites.filter(t=>TK_RANK[t.kind]!==undefined&&t.pad>0&&!t.islet).sort((a,b)=>TK_RANK[a.kind]-TK_RANK[b.kind]||(a.id<b.id?-1:1));if(!towns.length)return c._tk;
    const k=cellKey(c.i,c.j),{sites,lakes,doors,roads,others,farms,wonders,hills}=keepNear(c),taken=[];
    for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(!n)continue;try{const H=hillKeepOf(n);if(H)taken.push(H);}catch(e){}}
    const lanes=[];for(const t of sites){try{const L=buttsLane(t);if(L)lanes.push([{x:L.x-L.dx*80,z:L.z-L.dz*80},{x:L.x+L.dx*80,z:L.z+L.dz*80}]);}catch(e){}}
    const cand=[];
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{
      for(let z=c.oz+150;z<=c.oz+SIZE-150;z+=24)for(let x=c.ox+150;x<=c.ox+SIZE-150;x+=24){
        if(!towns.some(t=>Math.hypot(t.x-x,t.z-z)<=t.pad+TK_REACH))continue;
        if(sites.some(s=>s.kind!=='portal'&&Math.hypot(s.x-x,s.z-z)<(s.pad||0)+40)||doors.some(e=>Math.hypot(e.x-x,e.z-z)<60))continue;
        const h=rawH(x,z);if(h<6||h>snowLineAt(x,z)-8)continue;
        /* the cheap tests first: four points of the twelve (a rise 4 m short of the mark on them is never one), then the twelve, then the lines */
        if(h-(rawH(x,z+160)+rawH(x+160,z)+rawH(x,z-160)+rawH(x-160,z))/4<TK_PROM-4)continue;
        let m=0;for(let q=0;q<12;q++){const a=q/12*6.2832;m+=rawH(x+Math.sin(a)*160,z+Math.cos(a)*160);}const prom=h-m/12;if(prom<TK_PROM)continue;
        if(farms.some(F=>Math.hypot(F.x-x,F.z-z)<80)||others.some(o=>Math.hypot(o.x-x,o.z-z)<100)||wonders.some(w=>Math.hypot(w.x-x,w.z-z)<450))continue;
        if(lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+30)||roads.some(P=>farmSegD(x,z,P)<30)||lanes.some(P=>farmSegD(x,z,P)<30))continue;
        let ok=true;for(let q=0;q<16&&ok;q++){const a=q/16*6.2832,sa=Math.sin(a),ca=Math.cos(a),h1=rawH(x+sa*HK_R,z+ca*HK_R),h2=rawH(x+sa*34,z+ca*34);
          if(Math.abs(h1-h)>4||Math.abs(h2-h)>7)ok=false;else{const g=Math.hypot(rawH(x+sa*HK_R+3,z+ca*HK_R)-rawH(x+sa*HK_R-3,z+ca*HK_R),rawH(x+sa*HK_R,z+ca*HK_R+3)-rawH(x+sa*HK_R,z+ca*HK_R-3))/6;if(g>.4)ok=false;}}
        if(!ok)continue;
        if(hills.length&&madeHillLift(hills,x,z)>.5)continue;
        if(typeof wildRiverNear==='function'&&(wildRiverNear(x,z,30)||wildLakeNear(x,z)))continue;
        cand.push({x,z,h,prom});}});
    cand.sort((a,b)=>b.prom-a.prom||a.x-b.x||a.z-b.z);
    for(const t of towns){const C=cand.find(C=>Math.hypot(t.x-C.x,t.z-C.z)<=t.pad+TK_REACH&&!taken.some(K=>Math.hypot(K.x-C.x,K.z-C.z)<TK_GAP));if(!C)continue;
      const K={id:`townkeep_${t.id}`,x:+C.x.toFixed(2),z:+C.z.toFixed(2),y:+C.h.toFixed(2),ry:+Math.atan2(t.x-C.x,t.z-C.z).toFixed(4),prom:+C.prom.toFixed(1),whole:true,site:t.id,cell:k};
      taken.push(K);c._tk.push(K);}
    return c._tk;}
  // S2917: the cell's keeps are its hill keep (hillKeepOf) and its towns' keeps (townKeepsOf), in that order
  function hillKeepsAt(c){
    if(c._keeps!==undefined)return c._keeps;c._keeps=[];
    const H=hillKeepOf(c);if(H)c._keeps.push(H);
    try{c._keeps.push(...townKeepsOf(c));}catch(e){console.warn('town keep',e);}
    return c._keeps;}
  function hillKeepOf(c){
    if(c._hk!==undefined)return c._hk;c._hk=null;
    if(c.type==='sea'||!c.sites||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.towerhouse)return null;
    if(nationKeyOf(c.i,c.j)!=='gatelands')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('hillkeep:'+k);if(r()>=HK_ODDS)return null;
    const X=keepNear(c),{sites,lakes,doors,roads,others,farms,wonders,hills}=X,near=farmSegD;
    const cand=[];
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{
      for(let gz=c.oz+150;gz<c.oz+SIZE-150;gz+=40)for(let gx=c.ox+150;gx<c.ox+SIZE-150;gx+=40){const x=gx+(r()-.5)*30,z=gz+(r()-.5)*30,h=rawH(x,z);
        if(h<14||h>snowLineAt(x,z)-8)continue;let m=0;for(let q=0;q<12;q++){const a=q/12*6.2832;m+=rawH(x+Math.sin(a)*160,z+Math.cos(a)*160);}const prom=h-m/12;
        if(prom>=HK_PROM)cand.push({x,z,h,prom});}
      cand.sort((a,b)=>b.prom-a.prom);
      for(const C of cand){const {x,z,h}=C;
        if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+160)||doors.some(e=>Math.hypot(e.x-x,e.z-z)<110))continue;
        if(farms.some(F=>Math.hypot(F.x-x,F.z-z)<120)||others.some(o=>Math.hypot(o.x-x,o.z-z)<150)||wonders.some(w=>Math.hypot(w.x-x,w.z-z)<450))continue;
        if(lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40)||roads.some(P=>near(x,z,P)<70))continue;
        let ok=true;for(let q=0;q<16&&ok;q++){const a=q/16*6.2832,sa=Math.sin(a),ca=Math.cos(a),h1=rawH(x+sa*HK_R,z+ca*HK_R),h2=rawH(x+sa*34,z+ca*34);
          if(Math.abs(h1-h)>4||Math.abs(h2-h)>7)ok=false;else{const g=Math.hypot(rawH(x+sa*HK_R+3,z+ca*HK_R)-rawH(x+sa*HK_R-3,z+ca*HK_R),rawH(x+sa*HK_R,z+ca*HK_R+3)-rawH(x+sa*HK_R,z+ca*HK_R-3))/6;if(g>.4)ok=false;}}
        if(!ok)continue;
        if(hills.length&&madeHillLift(hills,x,z)>.5)continue;
        if(typeof wildRiverNear==='function'&&(wildRiverNear(x,z,30)||wildLakeNear(x,z)))continue;
        let t0=null,td=1e9;for(const s of sites){if(s.kind==='portal')continue;const d=Math.hypot(s.x-x,s.z-z);if(d<td){td=d;t0=s;}}
        const ry=t0?Math.atan2(t0.x-x,t0.z-z):r()*6.2832;
        c._hk={id:`hillkeep_${c.i}_${c.j}`,x:+x.toFixed(2),z:+z.toFixed(2),y:+h.toFixed(2),ry:+ry.toFixed(4),prom:+C.prom.toFixed(1),cell:k};break;}});
    return c._hk;}
  // its knoll's top: level HK_R round the middle, easing into the land over 14 m, and the scatter cleared 8 m past it (the cell's first step, so the chunks are built with it)
  function hillKeepStamps(c,k){return hillKeepsAt(c).flatMap(K=>[addStamp({id:K.id+'_pad',kind:'door',x:K.x,z:K.z,r:HK_R,blend:14,y:K.y,cell:k}),addStamp({id:K.id+'_clear',kind:'door',noFlat:true,x:K.x,z:K.z,r:HK_R+8,blend:2,y:K.y,cell:k})]);}
  // the ruin built on its knoll as a generated ruin's is (its group 0.06 under the pad, its solids), and its far copy, the kit's own (one draw on
  // VC_MAT), past HOUSE_LOD.near and half its reach. No cellar and no record: its hatch stays shut, and nothing in it is anyone's
  const HILL_KEEPS=[];
  function placeHillKeeps(c,k){const out=[];for(const K of hillKeepsAt(c)){const y=worldH(K.x,K.z)-.06,co=Math.cos(K.ry),s_=Math.sin(K.ry);
      const A=PKIT.places.towerhouse({key:K.id,whole:!!K.whole}),g=A.group;g.name=K.whole?'town keep near':'hill keep near';g.userData.noBake=true;
      const lo=A.far.map(([fg,col])=>[fg,new THREE.Matrix4(),new THREE.Color(col)]),far=new THREE.Mesh(mergeGeos(lo),VC_MAT);lo.forEach(([fg])=>fg.dispose());
      far.name=K.whole?'town keep far':'hill keep far';far.castShadow=true;far.receiveShadow=true;
      const LD=new THREE.LOD();LD.name=K.whole?'town keep':'hill keep';LD.position.set(K.x,y,K.z);LD.rotation.y=K.ry;LD.addLevel(g,0);LD.addLevel(far,HOUSE_LOD.near+HK_R/2,.05);sc.add(LD);
      for(const b of A.sol)STATIC_SOL.push({cx:K.x+b.x*co+b.z*s_,cz:K.z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(K.ry+b.ry),s:Math.sin(K.ry+b.ry),h:b.h,bt:'wall',towerhouse:true});
      K.kit={tris:A.tris,draws:A.draws,top:A.top,sol:A.sol.length,farTris:Math.round(far.geometry.attributes.position.count/3),farDraws:1,tower:A.tower,bawn:A.bawn};K.group=LD;
      for(let i=HILL_KEEPS.length-1;i>=0;i--)if(HILL_KEEPS[i].id===K.id||!HILL_KEEPS[i].group.parent)HILL_KEEPS.splice(i,1);HILL_KEEPS.push(K);out.push(LD);}
    return out;}
  // S1828 (card F8; Michael's A on #335, "a road", and his A on #1096, "inland, under a ridge beside a road") — Aurenne's trade tunnels
  // (PKIT.au.tunnel, places.js's aurenneTunnel): the road's short way under a hill, a bore of 56 m with a portal each side of the ridge
  // beside one of the cell's roads. Every Aurenne cell whose land holds one keeps one. Read by place (withPlace over the cell's middle, the
  // bare land, rawH), from the roads' lines (roadCurve): from points 20 to 40 m off a road, every 12 m along it, lines of 56 m in 16 ways
  // whose far end is also within 60 m of the same road, the two portals' ground 3 m or more over the sea and within a cart's grade of each
  // other (1 in 12, 4.7 m), the ground 6 m out of each within 3 m of its portal, and the hill over the bore: TUN_ROCK m or more over the
  // floor from 8 to 48 m in (the crown is 4.2). Each portal 40 m off every pad, 60 m off every door, 30 m off every lake's rim and 120 m
  // off the cell's grotto, and 12 m off the line of every road. The most rock over the floor wins. -> {id, x, z, ry, x1, z1, ry1, y0, y1,
  // rise, rock, road, name, cell} (portal A at x, z facing out along ry; portal B at x1, z1 facing out along ry1) or null, kept on c._tunnel
  const TUN_L=56,TUN_ROCK=5;
  function tunnelAt(c){
    if(c._tunnel!==undefined)return c._tunnel;c._tunnel=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.au||!PKIT.au.tunnel)return null;
    if(nationKeyOf(c.i,c.j)!=='aurenne')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('tunnel:'+k);
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const roads=c.roadDefs.filter(d=>d.via!=='quay'&&d.via!=='spur'&&byId[d.a]&&byId[d.b]).map(d=>({d,pts:roadCurve(d,byId[d.a],byId[d.b])}));if(!roads.length)return null;
    const near=(pts,x,z)=>{let b=1e9;for(let i=0;i<pts.length-1;i++){const a=pts[i],q=pts[i+1],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(a.x+dx*t-x,a.z+dz*t-z));}return b;};
    const grotto=seaGrotto(c),clear=(x,z)=>!(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+40)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<60)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+30)||(grotto&&Math.hypot(grotto.x-x,grotto.z-z)<120)||roads.some(o=>near(o.pts,x,z)<12));
    let best=null;const L=TUN_L;
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(const R of roads){const P=R.pts;
      for(let i=0;i<P.length-1;i+=2){const a=P[i],b=P[i+1],Lr=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/Lr,nz=(b.x-a.x)/Lr;
        for(const off of [-40,-30,-20,20,30,40]){const x0=a.x+nx*off,z0=a.z+nz*off;if(x0<c.ox+60||x0>c.ox+SIZE-60||z0<c.oz+60||z0>c.oz+SIZE-60)continue;const h0=rawH(x0,z0);if(h0<3)continue;
          for(let d=0;d<16;d++){const tx=Math.sin(d/16*Math.PI*2),tz=Math.cos(d/16*Math.PI*2),x1=x0+tx*L,z1=z0+tz*L;if(rawH(x0+tx*L/2,z0+tz*L/2)<h0+TUN_ROCK-L/24)continue; /* the hill at the middle first: the cheap test */const h1=rawH(x1,z1);if(h1<3||Math.abs(h1-h0)>L/12)continue;
            if(Math.abs(rawH(x0-tx*6,z0-tz*6)-h0)>3||Math.abs(rawH(x1+tx*6,z1+tz*6)-h1)>3)continue;
            let lo=1e9;for(let t=8;t<=48&&lo>=TUN_ROCK;t+=4)lo=Math.min(lo,rawH(x0+tx*t,z0+tz*t)-(h0+(h1-h0)*t/L));if(lo<TUN_ROCK||(best&&lo<=best.rock))continue;
            const n1=near(P,x1,z1);if(n1>60||!clear(x0,z0)||!clear(x1,z1))continue;
            best={x:+x0.toFixed(2),z:+z0.toFixed(2),ry:+Math.atan2(-tx,-tz).toFixed(4),x1:+x1.toFixed(2),z1:+z1.toFixed(2),ry1:+Math.atan2(tx,tz).toFixed(4),rock:+lo.toFixed(2),road:R.d.via||''};}}}}});
    if(!best)return null;
    c._tunnel={id:`tunnel_${k.replace(',','_')}`,...best,name:`${genName(r,c.reg)} Tunnel`,cell:k};return c._tunnel;}
  // each portal's pad and the clearing before it (the cell's first step), as the mine's
  function tunnelStamps(c,k){const C=tunnelAt(c);if(!C)return [];const out=[];
    for(const [x,z,ry,e] of [[C.x,C.z,C.ry,'a'],[C.x1,C.z1,C.ry1,'b']]){const s=Math.sin(ry),co=Math.cos(ry),y=landH(x,z);
      out.push(addStamp({id:`${C.id}_${e}pad`,kind:'door',x:x+s*1.5,z:z+co*1.5,r:5.5,blend:6,y,cell:k}),addStamp({id:`${C.id}_${e}clear`,kind:'door',noFlat:true,x:x+s*5,z:z+co*5,r:11,blend:2,y,cell:k}));}
    return out;}
  // the two portals (PKIT.places.cavemouth, rock 'aurenne' with the tunnel's frame), each on its pad facing out of the hill, their solids;
  // the floor's climb from A to B as the pads stand (the room's o.rise); and the tunnel's record in the world's houses (type 'tunnel'), taken
  // out when the cell unloads. The far portal is C.far, a mouth of its own that opens the same room at its other end.
  function placeTunnel(c,k){const C=tunnelAt(c);if(!C)return null;const G=new THREE.Group();G.name='tunnel portals';
    const mouth=(x,z,ry,key)=>{const M=PKIT.places.cavemouth({key,rock:'aurenne',frame:true,tunnel:true}),y=worldH(x,z),co=Math.cos(ry),s_=Math.sin(ry);
      M.group.position.set(x,y,z);M.group.rotation.y=ry;M.group.name='tunnel portal';G.add(M.group);
      for(const b of M.sol)STATIC_SOL.push({cx:x+b.x*co+b.z*s_,cz:z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(ry+b.ry),s:Math.sin(ry+b.ry),h:b.h,cave:true});
      return {y,M,out:{x:+(x+s_*2.2).toFixed(2),z:+(z+co*2.2).toFixed(2),yaw:ry+Math.PI}};};
    const A=mouth(C.x,C.z,C.ry,C.id+':a'),Bm=mouth(C.x1,C.z1,C.ry1,C.id+':b');sc.add(G);
    C.y=A.y;C.y1=Bm.y;C.rise=+Math.max(-TUN_L/12,Math.min(TUN_L/12,Bm.y-A.y)).toFixed(2);C.mouth=A.M.mouth;C.out=A.out;C.tris=A.M.tris+Bm.M.tris;C.draws=A.M.draws+Bm.M.draws;C.group=G;
    C.house={id:`g_${C.id}`,type:'tunnel',byAim:true,siteId:C.id,name:C.name,keeper:'',reg:c.reg,style:'aurenne',w:10,d:TUN_L+10,two:false,doorX:C.x,doorZ:C.z,doorFace:'S',exitX:C.out.x,exitZ:C.out.z,exitYaw:C.out.yaw,rise:C.rise};
    C.far={x:C.x1,z:C.z1,ry:C.ry1,y:Bm.y,mouth:Bm.M.mouth,out:Bm.out,house:C.house,end:1};C.end=0;
    if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===C.house.id))ZONES.world.houses.push(C.house);
    return G;}
  // S1773 (card F8, Michael's A on #1026) — the smugglers' sea caves on the Gatelands' coast (PKIT.places.cove, places.js's smugglersLair,
  // #314 A). One coastal Gatelands cell in two keeps one, by its own stream (seacove:<cell>), so no other draw of the cell moves. Its mouth
  // is on the land behind the shore, read by place (withPlace over the cell's middle), and its passage runs seaward under the land to the
  // cave, whose arch opens on the sea: the ground 4 to 30 m over the sea, the nearest sea in any of 24 ways 30 m off or more, and in the
  // way the cave runs the sea begins 45 to 85 m out and is still sea 20 m past that, with land over all of the passage; the ground before
  // the mouth dry and within 3 m of it; 80 m off every pad, 90 m off every door, 70 m off the line of every road, 40 m off every lake's
  // rim and 200 m off the cell's limestone cave. The candidates are a 60 m lattice over the cell, taken in the stream's order; one lair in
  // two is held (its lanterns lit, the sloop at the jetty), the rest abandoned. -> {id, x, z, ry, name, cell, held, sea} or null (c._cove)
  function seaCove(c){
    if(c._cove!==undefined)return c._cove;c._cove=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.cove)return null;
    if(nationOf(c.i,c.j).people!=='gatelander')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('seacove:'+k);if(r()>=.5)return null;const held=r()<.5;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    const cave=limeCave(c);
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{const cand=[];
      for(let z=c.oz+60;z<c.oz+SIZE-60;z+=60)for(let x=c.ox+60;x<c.ox+SIZE-60;x+=60){const h=rawH(x,z);if(h<4||h>30)continue;if([[70,0],[-70,0],[0,70],[0,-70]].some(([a,b])=>rawH(x+a,z+b)<0))cand.push([x,z,r()]);}
      cand.sort((a,b)=>a[2]-b[2]);
      for(let q=0;q<cand.length&&q<80&&!c._cove;q++){const [x,z]=cand[q],h=rawH(x,z);
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+80)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<90)||(cave&&Math.hypot(cave.x-x,cave.z-z)<200))continue;
        if(c.roadDefs.some(d=>byId[d.a]&&byId[d.b]&&segD(x,z,byId[d.a],byId[d.b])<70)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40))continue;
        let best=null,near=1e9;for(let a=0;a<24;a++){const dx=Math.sin(a/24*Math.PI*2),dz=Math.cos(a/24*Math.PI*2);let t=10;while(t<=100&&rawH(x+dx*t,z+dz*t)>=-.5)t+=5;near=Math.min(near,t);if(t>100)continue;if(!best||t<best.t)best={t,dx,dz};}
        if(!best||near<30||best.t<45||best.t>85)continue;const {t,dx,dz}=best;
        if(rawH(x+dx*(t+20),z+dz*(t+20))>-.5)continue;let land=true;for(let u=5;u<=Math.min(30,t-10);u+=5)if(rawH(x+dx*u,z+dz*u)<1.5){land=false;break;}if(!land)continue;
        const hb=rawH(x-dx*6,z-dz*6);if(hb<3||Math.abs(hb-h)>3)continue;
        c._cove={id:`cove_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(-dx,-dz).toFixed(4),name:`${genName(r,c.reg)} Cove`,cell:k,held,sea:t};}});
    return c._cove;}
  // its pad and clearing, as the limestone cave's (the cell's first step); the mouth, in the coast's grey rock, stood on the pad with its
  // face to the land; the outcrop's solids; the record in the world's houses for a save made inside, taken out when the cell unloads
  function seaCoveStamps(c,k){const C=seaCove(c);if(!C)return [];const s=Math.sin(C.ry),co=Math.cos(C.ry),y=landH(C.x,C.z),E=seaCoveEscape(C);
    const st=[addStamp({id:C.id+'_pad',kind:'door',x:C.x-s*2.4,z:C.z-co*2.4,r:4.6,blend:5,y,cell:k}),addStamp({id:C.id+'_clear',kind:'door',noFlat:true,x:C.x-s*4,z:C.z-co*4,r:10,blend:2,y,cell:k})];
    if(E)st.push(addStamp({id:C.id+'_esc',kind:'door',noFlat:true,x:E.x,z:E.z,r:6,blend:2,y:landH(E.x,E.z),cell:k})); /* S1811 — no tree in the bolt-hole */
    return st;}
  // S1811 — the escape tunnel's land end (Session 1807 crawls you out of it; until now onto bare grass): where the tunnel's line (the cove's
  // own numbers, PKIT.places.coveEscape, in the cave's frame turned into the world's as the mouth is) comes up, a bolt-hole in the coast's
  // grey rock, the cave mouth's outcrop at COVE_HOLE_K of its size (its hole 2.4 m wide and 2.0 high, the tunnel's 1.9 by 2.35 crawled
  // out of), its face out along the tunnel. It stands at the tunnel's end, or up to 8 m back along it toward the cave, wherever first both
  // its foot and the spot 1.5 m before its face are dry land (0.5 m over the sea) no more than 1.2 m apart; none, and the way out is
  // Session 1807's search. -> {x, z, d, yaw, out {x, z, yaw}} or null, kept on C (C._esc)
  const COVE_HOLE_K=.55;
  function seaCoveEscape(C){
    if(C._esc!==undefined)return C._esc;C._esc=null;if(!PKIT.places.coveEscape)return null;
    const E=PKIT.places.coveEscape(C.id),co=Math.cos(C.ry),s_=Math.sin(C.ry),W=(fx,fz)=>[C.x+fx*co+fz*s_,C.z-fx*s_+fz*co],yaw=Math.atan2(-co,s_);
    for(const d of [0,-2,-4,-6,-8]){const [x,z]=W(E.xPlane+d,E.z),[ox,oz]=W(E.xPlane+d+1.5,E.z),h=landH(x,z),ho=landH(ox,oz);
      if(h>SEA_Y+.5&&ho>SEA_Y+.5&&Math.abs(h-ho)<1.2){C._esc={x:+x.toFixed(2),z:+z.toFixed(2),d,yaw:C.ry+Math.PI/2,out:{x:+ox.toFixed(2),z:+oz.toFixed(2),yaw}};break;}}
    return C._esc;}
  // the bolt-hole built: a child of the mouth's group (it goes when the cell does), its solids beside the mouth's, shrunk with it
  function placeCoveHole(C,G,y){const E=seaCoveEscape(C);if(!E)return;
    const M=PKIT.places.cavemouth({key:C.id+':escape',rock:'sea'}),K=COVE_HOLE_K,hy=worldH(E.x,E.z),co=Math.cos(C.ry),s_=Math.sin(C.ry),fx=(E.x-C.x)*co-(E.z-C.z)*s_,fz=(E.x-C.x)*s_+(E.z-C.z)*co;
    M.group.position.set(fx,hy-y,fz);M.group.rotation.y=Math.PI/2;M.group.scale.setScalar(K);M.group.name='sea cave bolt-hole';G.add(M.group);
    const ry=E.yaw,c2=Math.cos(ry),s2=Math.sin(ry);
    for(const b of M.sol)STATIC_SOL.push({cx:E.x+K*(b.x*c2+b.z*s2),cz:E.z+K*(-b.x*s2+b.z*c2),rx:b.w*K/2,rz:b.d*K/2,c:Math.cos(ry+b.ry),s:Math.sin(ry+b.ry),h:b.h*K,cave:true});
    E.y=hy;E.tris=M.tris;E.draws=M.draws;E.w=+(M.mouth.w*K).toFixed(2);E.h=+(M.mouth.h*K).toFixed(2);}
  function placeSeaCove(c,k){const C=seaCove(c);if(!C)return null;const M=PKIT.places.cavemouth({key:C.id,rock:'sea'}),y=worldH(C.x,C.z),co=Math.cos(C.ry),s_=Math.sin(C.ry);
    M.group.position.set(C.x,y,C.z);M.group.rotation.y=C.ry;M.group.name='sea cave mouth';sc.add(M.group);
    for(const b of M.sol)STATIC_SOL.push({cx:C.x+b.x*co+b.z*s_,cz:C.z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h,cave:true});
    C.y=y;C.tris=M.tris;C.draws=M.draws;C.mouth=M.mouth;C.out={x:C.x+s_*2.2,z:C.z+co*2.2,yaw:C.ry+Math.PI};
    try{placeCoveHole(C,M.group,y);}catch(e){console.warn('cove hole',e);} /* S1811 — the escape tunnel's land end */
    C.house={id:`g_${C.id}`,type:'seacave',byAim:true,siteId:C.id,name:C.name,keeper:'',reg:c.reg,style:'irish',w:44,d:70,two:false,doorX:C.x,doorZ:C.z,doorFace:'S',exitX:C.out.x,exitZ:C.out.z,exitYaw:C.out.yaw,held:C.held};
    if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===C.house.id))ZONES.world.houses.push(C.house);
    return M.group;}
  // S1787 (card F8; Michael's A on #339, "both ways, as drawn", and his A on #1026) — Aurenne's sea grottoes (PKIT.places.grotto, places.js's
  // aurenneGrotto): the sea cove's rule on Aurenne's coast, by its own stream (grotto:<cell>), one coastal cell in two. The stair's head
  // is on the land behind the shore and the grotto runs seaward under it, its arch 83 m out: the ground 4 to 30 m over the sea, the
  // nearest sea in any of 24 ways 40 m off or more, and in the way the grotto runs the sea begins 75 to 100 m out and is still sea 20 m
  // past that, with land over the stair and the hall (to 60 m out); the ground before the mouth dry and within 3 m of it; 80 m off every
  // pad, 90 m off every door, 70 m off the line of every road and 40 m off every lake's rim. The candidates are a 60 m lattice over the
  // cell, taken in the stream's order. -> {id, x, z, ry, name, cell, sea} or null (c._grotto). The way in from the sea is owed.
  function seaGrotto(c){
    if(c._grotto!==undefined)return c._grotto;c._grotto=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.grotto)return null;
    if(nationKeyOf(c.i,c.j)!=='aurenne')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('grotto:'+k);if(r()>=.5)return null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{const cand=[];
      for(let z=c.oz+60;z<c.oz+SIZE-60;z+=60)for(let x=c.ox+60;x<c.ox+SIZE-60;x+=60){const h=rawH(x,z);if(h<4||h>30)continue;if([[100,0],[-100,0],[0,100],[0,-100]].some(([a,b])=>rawH(x+a,z+b)<0))cand.push([x,z,r()]);}
      cand.sort((a,b)=>a[2]-b[2]);
      for(let q=0;q<cand.length&&q<80&&!c._grotto;q++){const [x,z]=cand[q],h=rawH(x,z);
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+80)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<90))continue;
        if(c.roadDefs.some(d=>byId[d.a]&&byId[d.b]&&segD(x,z,byId[d.a],byId[d.b])<70)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40))continue;
        let best=null,near=1e9;for(let a=0;a<24;a++){const dx=Math.sin(a/24*Math.PI*2),dz=Math.cos(a/24*Math.PI*2);let t=10;while(t<=110&&rawH(x+dx*t,z+dz*t)>=-.5)t+=5;near=Math.min(near,t);if(t>110)continue;if(!best||t<best.t)best={t,dx,dz};}
        if(!best||near<40||best.t<75||best.t>100)continue;const {t,dx,dz}=best;
        if(rawH(x+dx*(t+20),z+dz*(t+20))>-.5)continue;let land=true;for(let u=5;u<=Math.min(60,t-15);u+=5)if(rawH(x+dx*u,z+dz*u)<1.5){land=false;break;}if(!land)continue;
        const hb=rawH(x-dx*6,z-dz*6);if(hb<3||Math.abs(hb-h)>3)continue;
        c._grotto={id:`grotto_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(-dx,-dz).toFixed(4),name:`${genName(r,c.reg)} Grotto`,cell:k,sea:t};}});
    return c._grotto;}
  // its pad and clearing (the cell's first step), as the sea cove's; the mouth, the outcrop in Aurenne's pale rock with the stair's frame on
  // its face, stood on the pad with its face to the land; the outcrop's solids; the record in the world's houses for a save made inside
  // (type 'seacave', so the way out is the caves'; grotto marks it), taken out when the cell unloads
  function seaGrottoStamps(c,k){const C=seaGrotto(c);if(!C)return [];const s=Math.sin(C.ry),co=Math.cos(C.ry),y=landH(C.x,C.z);
    return [addStamp({id:C.id+'_pad',kind:'door',x:C.x-s*2.4,z:C.z-co*2.4,r:4.6,blend:5,y,cell:k}),addStamp({id:C.id+'_clear',kind:'door',noFlat:true,x:C.x-s*4,z:C.z-co*4,r:10,blend:2,y,cell:k})];}
  function placeSeaGrotto(c,k){const C=seaGrotto(c);if(!C)return null;const M=PKIT.places.cavemouth({key:C.id,rock:'aurenne',frame:true}),y=worldH(C.x,C.z),co=Math.cos(C.ry),s_=Math.sin(C.ry);
    M.group.position.set(C.x,y,C.z);M.group.rotation.y=C.ry;M.group.name='grotto mouth';sc.add(M.group);
    for(const b of M.sol)STATIC_SOL.push({cx:C.x+b.x*co+b.z*s_,cz:C.z-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h,cave:true});
    C.y=y;C.tris=M.tris;C.draws=M.draws;C.mouth=M.mouth;C.out={x:C.x+s_*2.2,z:C.z+co*2.2,yaw:C.ry+Math.PI};
    try{seaGrottoArch(C,M.group,y);}catch(e){console.warn('grotto arch',e);} /* S1788 — the way in from the sea */
    C.house={id:`g_${C.id}`,type:'seacave',grotto:true,byAim:true,siteId:C.id,name:C.name,keeper:'',reg:c.reg,style:'aurenne',w:48,d:84,two:false,doorX:C.x,doorZ:C.z,doorFace:'S',exitX:C.out.x,exitZ:C.out.z,exitYaw:C.out.yaw};
    if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===C.house.id))ZONES.world.houses.push(C.house);
    return M.group;}
  // S1788 (card F8; Michael's A on #339, "both ways, as drawn") — the grotto's way in from the sea: its sea arch where the grotto's line
  // meets the sea. Down the line from the stair's head (seaward, the way the grotto runs) the first point 50 to 140 m out where the sea
  // floor is GROTTO_ARCH_D under the surface: there the cave's outcrop in the same pale rock (PKIT.places.cavemouth, no frame) stands
  // with its face to the sea, its throat's floor that far down, so the mouth (4.4 m wide, 3.6 high) clears the water by 1.9 m: a
  // swimmer's way, not a hull's. A child of the mouth's group (it goes when the cell does); its solids beside the mouth's.
  // -> C.arch {x, z, u, w, out {x, z, yaw}} or none, when the sea floor never falls that far on the line
  const GROTTO_ARCH_D=1.7;
  function seaGrottoArch(C,G,y){
    const sx=-Math.sin(C.ry),sz=-Math.cos(C.ry);let u=0;
    for(let t=50;t<=140;t+=.5)if(worldH(C.x+sx*t,C.z+sz*t)<SEA_Y-GROTTO_ARCH_D){u=t;break;}
    if(!u)return;
    const A=PKIT.places.cavemouth({key:C.id+':arch',rock:'aurenne'}),ay=SEA_Y-GROTTO_ARCH_D;
    A.group.position.set(0,ay-y,-u);A.group.rotation.y=Math.PI;A.group.name='grotto sea arch';G.add(A.group);
    const ax=C.x+sx*u,az=C.z+sz*u,ry=C.ry+Math.PI,co=Math.cos(ry),s_=Math.sin(ry);
    for(const b of A.sol)STATIC_SOL.push({cx:ax+b.x*co+b.z*s_,cz:az-b.x*s_+b.z*co,rx:b.w/2,rz:b.d/2,c:Math.cos(ry+b.ry),s:Math.sin(ry+b.ry),h:b.h,cave:true});
    C.arch={x:+ax.toFixed(2),z:+az.toFixed(2),u,w:A.mouth.w,tris:A.tris,draws:A.draws,out:{x:+(ax+sx*5).toFixed(2),z:+(az+sz*5).toFixed(2),yaw:C.ry}};}
  // S1782 (backlog L5, OG-096; Michael's B on #1005, "one impossible element each, nothing lit") — the Weaver doors: the gate kit's arch at
  // half its size, alone in a Gatelands pasture within sight of a road, standing a hand clear of the grass (PKIT.wonders.weaverDoor). One
  // Gatelands cell in three keeps one, by its own stream (weaverdoor:<cell>), so no other draw of the cell moves. Read by place (withPlace
  // over the cell's middle): the bare land 4 m or more over the sea and nearly level (no more than 0.35 m between the highest and lowest
  // ground under the jambs' span), 25 to 60 m off the line of one of the cell's roads and 25 m off every other, 80 m off every pad, 80 m off
  // every door, 50 m off a farm's yard, 150 m off the cell's cave and sea cave, 40 m off every lake's rim, and where the scatter's odds
  // of a tree (scatterChunk's density by its clumping) average no more than WDOOR_WOOD over 25 m round: a pasture, not a wood. Its opening faces the road, so a passer-by looks through
  // it. Nothing names it, marks it or answers E: it is found by looking. -> {id, x, z, ry, cell} or null, kept on the cell (c._wdoor)
  const WDOOR_WOOD=.2,WDOOR_GLADE=11;
  function weaverDoorAt(c){
    if(c._wdoor!==undefined)return c._wdoor;c._wdoor=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.weaverDoor)return null;
    if(nationOf(c.i,c.j).people!=='gatelander')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('weaverdoor:'+k);if(r()>=1/3)return null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const lines=c.roadDefs.filter(d=>byId[d.a]&&byId[d.b]).map(d=>[byId[d.a],byId[d.b]]);if(!lines.length)return null;
    const segP=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return [a.x+dx*t,a.z+dz*t];};
    const cave=limeCave(c),cove=seaCove(c),farms=[];try{loneFarms(c).forEach(F=>farms.push(F));c.sites.forEach(t=>{const F=villageFarm(t,c);if(F)farms.push(F);});}catch(e){}
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<160&&!c._wdoor;t++){const L=lines[Math.floor(r()*lines.length)],u=.15+r()*.7,ax=L[0].x+(L[1].x-L[0].x)*u,az=L[0].z+(L[1].z-L[0].z)*u,
        len=Math.hypot(L[1].x-L[0].x,L[1].z-L[0].z)||1,nx=-(L[1].z-L[0].z)/len,nz=(L[1].x-L[0].x)/len,sd=r()<.5?-1:1,off=25+r()*35,x=ax+nx*sd*off,z=az+nz*sd*off;
      if(x<c.ox+40||z<c.oz+40||x>c.ox+SIZE-40||z>c.oz+SIZE-40)continue;
      if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+80)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<80))continue;
      if(farms.some(F=>Math.hypot(F.cx-x,F.cz-z)<FARM_R+50)||[cave,cove].some(C=>C&&Math.hypot(C.x-x,C.z-z)<150)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+40))continue;
      if(lines.some(([a,b])=>{const [qx,qz]=segP(x,z,a,b);return Math.hypot(qx-x,qz-z)<25;}))continue;
      const ry=Math.atan2(-nx*sd,-nz*sd),co=Math.cos(ry),s_=Math.sin(ry);let hi=-1e9,lo=1e9;
      for(let i=-4;i<=4;i++)for(const v of [-.6,0,.6]){const lx=i*.9,h=rawH(x+lx*co+v*s_,z-lx*s_+v*co);hi=Math.max(hi,h);lo=Math.min(lo,h);}
      if(lo<4||hi-lo>.35)continue;
      let wood=0;for(let q=0;q<13;q++){const a=q*2.4,d=q?6+q*1.6:0,qx=x+Math.cos(a)*d,qz=z+Math.sin(a)*d;wood+=regionScalar(qx,qz,'density')*(.5+fbm(qx,qz,60,SEED+21,2)*1.3);}if(wood/13>WDOOR_WOOD)continue; /* a pasture: the scatter's own odds of a tree (scatterChunk), low over 25 m round */
      c._wdoor={id:`wdoor_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+ry.toFixed(4),cell:k};}});
    return c._wdoor;}
  // its clearing (the cell's first step, so the chunks are built without trees or rocks under it): a stamp that only clears the scatter
  // (noFlat, so the turf keeps its own lie), 11 m round, so no crown hangs over the arch; the land's grass keeps out of a stamp, so the door
  // brings its own turf to that radius
  function weaverDoorStamps(c,k){const D=weaverDoorAt(c);if(!D)return [];return [addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x:D.x,z:D.z,r:WDOOR_GLADE,blend:1,y:0,cell:k})];}
  // the door built on the drawn ground (meshH) in its own frame, turned to face the road; a solid on each jamb (the solids are square, so
  // each takes the jamb's larger side round its middle)
  function placeWeaverDoor(c,k){const D=weaverDoorAt(c);if(!D)return null;const co=Math.cos(D.ry),s_=Math.sin(D.ry),W=(lx,lz)=>[D.x+lx*co+lz*s_,D.z-lx*s_+lz*co];
    const tc=new THREE.Color();groundColor(D.x,D.z,meshH(D.x,D.z),1,tc);const M=PKIT.wonders.weaverDoor((lx,lz)=>meshH(...W(lx,lz)),{key:D.id,tint:[tc.r*.85,tc.g*.85,tc.b*.85],r:WDOOR_GLADE});
    M.group.position.set(D.x,0,D.z);M.group.rotation.y=D.ry;M.group.name='weaver door';sc.add(M.group);
    for(const j of M.jambs){const [cx,cz]=W(j.x,j.z),h=Math.max(j.w,j.d)/2;STATIC_SOL.push({cx,cz,rx:h,rz:h,wdoor:true});}
    D.foot=M.foot;D.spread=M.spread;D.tris=Math.round(M.tris);D.draws=M.draws;D.jambs=M.jambs.map(j=>W(j.x,j.z));D.group=M.group;
    return M.group;}
  // S1783 (backlog L5, OG-096; Michael's B on #1005) — the carving: a stele at the edge of a Gatelands road, its face to the road, the
  // adventurer on it freshly cut in a stone worn everywhere else (PKIT.wonders.carving). One Gatelands cell in three keeps one, by its own
  // stream (carving:<cell>). Laid from the cells alone, as a village's farm is: the road's line from its def (roadCurve), the stele 3.9 m
  // off it (clear of the road's 2.6 m half), between a fifth and four fifths of the road's length; read by place (withPlace), on bare land
  // 2 m or more over the sea and no steeper than 1 in 5; 15 m off every pad, 40 m off every door, 30 m off a farm's yard, 12 m off every
  // other road's line, 60 m off the cell's caves and its Weaver door, 10 m off every lake's rim. Nothing names it or answers E.
  // -> {id, x, z, ry, cell} or null (c._carving)
  function roadCarvingAt(c){
    if(c._carving!==undefined)return c._carving;c._carving=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.carving)return null;
    if(nationOf(c.i,c.j).people!=='gatelander')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('carving:'+k);if(r()>=1/3)return null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const roads=c.roadDefs.filter(d=>d.via!=='quay'&&d.via!=='spur'&&byId[d.a]&&byId[d.b]).map(d=>({d,pts:roadCurve(d,byId[d.a],byId[d.b])}));if(!roads.length)return null;
    const others=[limeCave(c),seaCove(c),weaverDoorAt(c)].filter(Boolean),farms=[];try{loneFarms(c).forEach(F=>farms.push(F));c.sites.forEach(t=>{const F=villageFarm(t,c);if(F)farms.push(F);});}catch(e){}
    const near=(pts,x,z)=>{let b=1e9;for(let i=0;i<pts.length-1;i++){const a=pts[i],q=pts[i+1],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(a.x+dx*t-x,a.z+dz*t-z));}return b;};
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<60&&!c._carving;t++){const R=roads[Math.floor(r()*roads.length)],P=R.pts,i=Math.min(P.length-2,Math.floor(P.length*(.2+r()*.6))),a=P[i],b=P[i+1],L=Math.hypot(b.x-a.x,b.z-a.z)||1,
        nx=-(b.z-a.z)/L,nz=(b.x-a.x)/L,sd=r()<.5?-1:1,u=r(),x=a.x+(b.x-a.x)*u+nx*sd*3.9,z=a.z+(b.z-a.z)*u+nz*sd*3.9;
      if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+15)||c.doors.some(e=>Math.hypot(e.x-x,e.z-z)<40)||farms.some(F=>Math.hypot(F.cx-x,F.cz-z)<FARM_R+30))continue;
      if(others.some(C=>Math.hypot(C.x-x,C.z-z)<60)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+10)||roads.some(o=>o!==R&&near(o.pts,x,z)<12))continue;
      const h=rawH(x,z);if(h<2||Math.hypot(rawH(x+2,z)-rawH(x-2,z),rawH(x,z+2)-rawH(x,z-2))/4>.2)continue;
      c._carving={id:`carving_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(-nx*sd,-nz*sd).toFixed(4),cell:k};}});
    return c._carving;}
  // the stele stood 0.25 m into the drawn ground at the lowest of its four corners, its face to the road; one square solid
  function placeRoadCarving(c,k){const D=roadCarvingAt(c);if(!D)return null;const M=PKIT.wonders.carving(),co=Math.cos(D.ry),s_=Math.sin(D.ry);let lo=1e9;
    for(const [u,v] of [[-.5,-.17],[.5,-.17],[-.5,.17],[.5,.17]])lo=Math.min(lo,meshH(D.x+u*co+v*s_,D.z-u*s_+v*co));
    M.group.position.set(D.x,lo-.25,D.z);M.group.rotation.y=D.ry;M.group.name='carving';sc.add(M.group);STATIC_SOL.push({cx:D.x,cz:D.z,rx:.5,rz:.5,carving:true});
    D.y=lo-.25;D.tris=M.tris;D.draws=M.draws;D.group=M.group;return M.group;}
  // S2007 (card F8, OG-124; Michael's A on #1292: "by the land, unmarked until found") — the places by a road. One cell in three of an
  // island keeps one, by its own stream (wayside:<cell>), so no other draw of the cell moves: its kind drawn from its island's list (the
  // Gatelands' charcoal burners, merchants' camp, overturned coach, locked cellar and perched stone; the Mark's hunters' camp and
  // unfinished camp; Aurenne's abandoned expedition), and a kind the kit has not built yet keeps the cell empty until it has (so the
  // kinds come in one at a time and none moves another). It stands off the line of a road between two places (never a quay's, a spur's
  // or a gate's), between a fifth and four fifths of its length, facing it: 20 to 60 m off by the decision, each kind at its own distance
  // in that (the coach 20 to 24, where it went over the verge); read by place (withPlace over the cell's middle), on dry bare land 2 m or
  // more over the sea that rises no more than 1.2 m across its pad; 40 m off every pad, 60 m off every door, 30 m off a farm's yard, 60 m
  // off the cell's caves, mine, Weaver door, carving and watcher, 15 m off every lake's rim, and no nearer another road than its own.
  // Nothing marks it until you come within 40 m (tickDiscovery, 83), and then the map has it, with no travel to it.
  // -> {id, kind, name, x, z, ry, off, cell} or null, kept on the cell (c._wayside)
  const WAYSIDE={gatelander:['charcoal','merchants','carriage','cellar','erratic'],markman:['hunters','unfinished'],aurennais:['expedition']};
  const WAYSIDE_OFF={carriage:[20,24],hunters:[20,34],charcoal:[22,34],cellar:[20,28],erratic:[24,34],unfinished:[14,22],merchants:[14,24],expedition:[16,24]},WAYSIDE_NAME={carriage:'An overturned coach',hunters:'A hunters’ camp',charcoal:'A charcoal burners’ camp',cellar:'A fallen cottage',erratic:'A perched stone',unfinished:'An unfinished camp',merchants:'A merchants’ camp',expedition:'An abandoned expedition'},WAYSIDE_FIND=40; /* S2025 — the hunters' camp in sight of its road */
  /* S2029 — the charcoal burners' four stances in the camp's own frame (the kit's CC_PADS turned half round: the burning stack's pitstead, the opened
     one's, the hut's and the cordwood's), [x, z, r]; the land under them may rise 2 m across the camp, where the coach's pad allows 1.2 */
  /* S2030 — the fallen cottage's floor, 7 by 4.6 m, levelled as one stance */
  /* S2034 — the perched stone's pavement, flat under the pavement's oval (21 by 16.4 m round (0, 1), the piece's frame): its middle and eight points
     on its rim are read by the land check, the usual 1.2 m of rise */
  /* S2059 — the unfinished camp in the Mark's tundra alone, where the world's ground is snow (the prototype's "snow has fallen on all of it") */
  /* S2063 — the merchants' camp's four stances in the camp's own frame (the kit's MC_PADS turned half round: the stall under its fly with the first
     waggon, the fire, the tent and the second waggon), [x, z, r]; the picket line's two posts and the stacked goods are read by the land check
     alone (r 0), and the green may rise 1.6 m across them; no stance's blend reaches another's flat, so each reads level */
  const WAYSIDE_BIOME={unfinished:['tundra'],expedition:['plains','coast','wastes','wasteland']}; /* S2065 — the expedition on Aurenne's dry ground, not in its swamp's giant caps or on its dunes */
  const WAYSIDE_PADS={charcoal:[[0,0,4.6],[12,1,4.2],[-9,5,2.4],[4,10.5,3.4]],cellar:[[0,0,4.4]],merchants:[[3,-6.6,3.2],[0,1,1.8],[-6.6,4.2,2.2],[9.5,1.5,3.2],[-8.4,-1.6,0],[-14.4,-1.6,0],[6.55,5.15,0]],erratic:[[0,1,11.5],...[0,1,2,3,4,5,6,7].map(k=>[+(Math.cos(k*Math.PI/4)*10).toFixed(2),+(1+Math.sin(k*Math.PI/4)*8).toFixed(2),0])]},WAYSIDE_RISE={charcoal:2,merchants:1.6,expedition:2.4};
  /* S2065 — the abandoned expedition's camp and its dig on the old terrace behind the wall (the kit's frame: the road at -z), read by the land check; the hill may rise 2.4 m across them */
  WAYSIDE_PADS.expedition=[[0,0,5],[2.5,8.5,4],[-6,4,0],[8,4,0],[2.5,12,0]];
  /* S2083 — Michael's C on #1385: a second chance for cells that drew nothing. A cell whose roll missed by less than a sixth (1/3 to 1/2)
     keeps a place only of a kind its island (its nation) has drawn nowhere on the first chance, so nothing that stands moves. The first
     chance is its own (waysideFirst, cached), the island's census reads only first chances, and the second keeps clear of the first
     chance's places off the road, as those keep clear of the first chance's places by it */
  function waysideAt(c){
    if(!c||c._wayside!==undefined)return c?c._wayside:null;c._wayside=null;
    c._wayside1=waysideTry(c,null);c._wayside=c._wayside1||waysideTry(c,placeMissing(c,WAYSIDE,waysideFirst));return c._wayside;}
  function waysideFirst(c){if(!c)return null;if(c._wayside1===undefined){c._wayside1=null;c._wayside1=waysideTry(c,null);}return c._wayside1;}
  /* the kinds of a nation's list the kit has built and no cell of the nation drew on the first chance (one census a nation and kind of place) */
  const PLACE_CENSUS={};
  function placeMissing(c,LISTS,first){const n=nationKeyOf(c.i,c.j),list=LISTS[nationOf(c.i,c.j).people];if(!list)return [];const key=(LISTS===WAYSIDE?'w:':'o:')+n;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places)return []; /* no census taken before the kit's places are there */
    if(!PLACE_CENSUS[key]){const s=new Set();for(const q of CELLS.values()){if(q.type==='sea'||q.home||nationKeyOf(q.i,q.j)!==n)continue;const D=first(q);if(D)s.add(D.kind);}PLACE_CENSUS[key]=s;}
    return [...new Set(list)].filter(k=>PKIT.places[k]&&!PLACE_CENSUS[key].has(k));}
  /* S2833 — the made hills near a cell: the terraced ports' and hill towns' specs (terrSpec) of its own and its eight neighbours' sites, made
     from those cells' own pads as loneFarmGround does (the overlap rule read from them), so the answer does not hang on what has loaded;
     madeHillLift: how far those hills lift the bare land at a point. A place by the road whose ground the hill lifts was laid at the bare
     land's height and left as a pit in the hill (wayside_5_6's merchants' camp, 5 m under the hill of Grarma's port) */
  function madeHillsNear(c){if(c._hills)return c._hills;const pads=[],out=[];
    for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const n=getCell(i,j);if(n&&n.sites)n.sites.forEach(t=>{if(t.pad>0)pads.push(t);});}
    for(const t of pads){if(t.kind!=='port'&&pads.some(o=>o!==t&&o.cell===t.cell&&o.pad>0&&o.kind!=='portal'&&Math.hypot(o.x-t.x,o.z-t.z)<t.pad+o.pad))continue;
      let T=null;try{T=withPlace(t.x,t.z,()=>terrSpec(t));}catch(e){}if(T&&T.kind!=='land')out.push({T,fn:terrFn(T)});}
    return c._hills=out;}
  function madeHillLift(H,x,z){let b=0;for(const q of H){const T=q.T;if(Math.abs(x-T.X)>T.reach||Math.abs(z-T.Z)>T.reach)continue;const h=landH(x,z);b=Math.max(b,q.fn(x,z,h)-h);}return b;}
  function waysideTry(c,miss){
    if(c.type==='sea'||c.home||!c.sites||!c.roadDefs||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places)return null;
    const list=WAYSIDE[nationOf(c.i,c.j).people];if(!list)return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('wayside:'+k),v=r();let kind;
    if(!miss){if(v>=1/3)return null;kind=list[Math.floor(r()*list.length)];if(!PKIT.places[kind])return null;} /* drawn, not built yet: the cell waits for it */
    else{if(v<1/3||v>=.5||!miss.length)return null;kind=miss[Math.floor(r()*miss.length)];}
    let out=null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const roads=c.roadDefs.filter(d=>d.via!=='quay'&&d.via!=='spur'&&byId[d.a]&&byId[d.b]&&byId[d.a].kind!=='portal'&&byId[d.b].kind!=='portal').map(d=>({d,pts:roadCurve(d,byId[d.a],byId[d.b])}));if(!roads.length)return null;
    const others=[];try{for(const f of [limeCave,seaCove,mineAt,weaverDoorAt,roadCarvingAt,watcherAt]){const o=f(c);if(o)others.push(o);}}catch(e){}
    if(miss){try{const o=offroadFirst(c);if(o)others.push({x:o.x,z:o.z,far:150});}catch(e){}} /* S2083 — a second chance keeps 150 m from the cell's place off the road, as that keeps from a place by it */
    const farms=[];try{loneFarms(c).forEach(F=>farms.push(F));c.sites.forEach(t=>{const F=villageFarm(t,c);if(F)farms.push(F);});}catch(e){}
    const near=(pts,x,z)=>{let b=1e9;for(let i=0;i<pts.length-1;i++){const a=pts[i],q=pts[i+1],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(a.x+dx*t-x,a.z+dz*t-z));}return b;};
    const OFF=WAYSIDE_OFF[kind]||[20,60],hills=madeHillsNear(c);
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<80&&!out;t++){const R=roads[Math.floor(r()*roads.length)],P=R.pts;if(P.length<2)continue;
        const i=Math.min(P.length-2,Math.floor(P.length*(.2+r()*.6))),a=P[i],b=P[i+1],L=Math.hypot(b.x-a.x,b.z-a.z)||1,
        nx=-(b.z-a.z)/L,nz=(b.x-a.x)/L,sd=r()<.5?-1:1,u=r(),off=OFF[0]+r()*(OFF[1]-OFF[0]),rx=a.x+(b.x-a.x)*u,rz=a.z+(b.z-a.z)*u,x=rx+nx*sd*off,z=rz+nz*sd*off;
        if(cellOf(x,z)[0]!==c.i||cellOf(x,z)[1]!==c.j)continue;
        if(c.sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+40)||(c.doors||[]).some(e=>Math.hypot(e.x-x,e.z-z)<60)||farms.some(F=>Math.hypot(F.cx-x,F.cz-z)<FARM_R+30))continue;
        if(others.some(C=>Math.hypot(C.x-x,C.z-z)<(C.far||60))||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+15)||roads.some(o=>o!==R&&near(o.pts,x,z)<off-1)||near(P,x,z)<OFF[0]-1)continue;
        const ry=Math.atan2(nx*sd,nz*sd),co=Math.cos(ry),s_=Math.sin(ry);let lo=1e9,hi=-1e9,wet=false;
        const pads=(WAYSIDE_PADS[kind]||[]).map(([u,v])=>[u,v,1]);
        for(const [lx,lz,pd] of [[0,0],[-5,-3],[5,-3],[-5,5],[5,5],[0,-off*.5],[10,-off*.7],...pads]){const qx=x+lx*co+lz*s_,qz=z-lx*s_+lz*co,h=rawH(qx,qz);if(pd||(Math.abs(lx)<=5&&lz>-4)){lo=Math.min(lo,h);hi=Math.max(hi,h);}if(farmWet(qx,qz)||(hills.length&&madeHillLift(hills,qx,qz)>.25))wet=true;} /* S2833 — nor on a town's made hill */
        if(wet||lo<2||hi-lo>(WAYSIDE_RISE[kind]||1.2))continue;
        if(WAYSIDE_BIOME[kind]&&!WAYSIDE_BIOME[kind].includes(dominantRegion(x,z).r.biome))continue;
        out={id:`wayside_${c.i}_${c.j}`,kind,name:WAYSIDE_NAME[kind]||kind,x:+x.toFixed(2),z:+z.toFixed(2),ry:+ry.toFixed(4),off:+off.toFixed(2),cell:k};if(miss)out.second=true;}});
    return out;}
  // its stamps (the cell's first step, so the chunks are built with them): a pad flat at the ground under the coach, so it lies on level
  // turf, and clearings of the scatter (noFlat) round it and along the gouges to the road, so no tree stands in the way it went
  function waysideStamps(c,k){const D=waysideAt(c);if(!D)return [];const co=Math.cos(D.ry),s_=Math.sin(D.ry),W=(lx,lz)=>[D.x+lx*co+lz*s_,D.z-lx*s_+lz*co],y=landH(D.x,D.z),out=[];
    if(D.kind==='hunters'){ /* S2025 — the camp's two stances flat at their own ground (the tent's and the rack's, as the prototype levels them), the clearing
      it keeps round it (the tent, the rack, the frame, the woodpile and the game pole's pines), and the path to the road */
      for(const [n,lx,lz,r] of [['tent',3,0,3.3],['rack',-4,1.2,2.4]]){const [x,z]=W(lx,lz);out.push(addStamp({id:`${D.id}_${n}`,kind:'door',x,z,r,blend:1.6,y:landH(x,z),cell:k}));}
      {const [x,z]=W(-1.2,-.4);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:13.5,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(2.4-.8*t,-7+(-D.off+7)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3,blend:1.5,y:0,cell:k}));}
      return out;}
    if(D.kind==='charcoal'){ /* S2029 — the charcoal burners' four stances flat at their own ground (the pitsteads, the hut's, the cordwood's), a clearing of the
      scatter over the camp, and the path to the road */
      WAYSIDE_PADS.charcoal.forEach(([lx,lz,r],n)=>{const [x,z]=W(lx,lz);out.push(addStamp({id:`${D.id}_pad${n}`,kind:'door',x,z,r:r+.4,blend:1.8,y:landH(x,z),cell:k}));});
      {const [x,z]=W(2,4);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:17,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(-3.6-.6*t,-9.5+(-D.off+9.5)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3,blend:1.5,y:0,cell:k}));}
      return out;}
    if(D.kind==='merchants'){ /* S2063 — the merchants' four stances flat at their own ground (the stall's, the fire's, the tent's and the second waggon's), a
      clearing of the scatter over the green to the picket line and the goods, and the two paths to the road */
      WAYSIDE_PADS.merchants.forEach(([lx,lz,r],n)=>{if(!r)return;const [x,z]=W(lx,lz);out.push(addStamp({id:`${D.id}_pad${n}`,kind:'door',x,z,r:r+.4,blend:1.6,y:landH(x,z),cell:k}));});
      {const [x,z]=W(-2.5,-1.5);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:16,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(2.6,-9+(-D.off+9)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3.5,blend:1.5,y:0,cell:k}));}
      return out;}
    if(D.kind==='expedition'){ /* S2065 — the camp's terrace flat at its own ground; the old terrace behind the wall flat at its ground, or 0.6 m over the camp's if
      the hill does not rise so far; the grid's points round the trench sunk 2.4 m under the terrace (every corner of every 4 m square the trench, 0.3 m
      wider, reaches), so the trench the piece cuts has nothing of the world's ground in it, and placeWayside lays the ground back over the squares
      they touch; the scatter cleared over the camp and the dig, and the path to the road */
      const yc=landH(...W(0,0)),yt=Math.max(landH(...W(2.5,9.5)),yc+.6),T=PKIT.places.expedition.trench,g=CHUNK/SEGS;
      {const [x,z]=W(0,0);out.push(addStamp({id:D.id+'_camp',kind:'door',x,z,r:5,blend:3,y:yc,cell:k}));}
      {const [x,z]=W(2,10.5);out.push(addStamp({id:D.id+'_terrace',kind:'door',x,z,r:4.6,blend:2.5,y:yt,cell:k}));}
      let ax=1e9,bx=-1e9,az=1e9,bz=-1e9;for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const [x,z]=W(T.x+u*(T.L/2+.3),T.z+v*(T.W/2+.3));ax=Math.min(ax,x);bx=Math.max(bx,x);az=Math.min(az,z);bz=Math.max(bz,z);}
      for(let vz=Math.floor(az/g)*g;vz<=Math.floor(bz/g)*g+g;vz+=g)for(let vx=Math.floor(ax/g)*g;vx<=Math.floor(bx/g)*g+g;vx+=g)out.push(addStamp({id:D.id+'_sink',kind:'door',sink:true,x:vx,z:vz,r:.3,blend:.3,y:yt-2.4,cell:k}));
      {const [x,z]=W(0,3);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:16,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(-.6,-6+(-D.off+6)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3,blend:1.5,y:0,cell:k}));}
      return out;}
    if(D.kind==='cellar'){ /* S2030 — the cottage's floor flat at its ground, a clearing of the scatter round the footings, the elder and the thorn, and the path to the road */
      {const [x,z]=W(0,0);out.push(addStamp({id:D.id+'_floor',kind:'door',x,z,r:4.4,blend:2.5,y,cell:k}));}
      {const [x,z]=W(0,-2);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:9.5,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(-.6-.6*t,-6+(-D.off+6)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3,blend:1.5,y:0,cell:k}));}
      return out;}
    if(D.kind==='erratic'){ /* S2034 — the pavement's ground flat at the ground under its middle (its clints a hand proud of it), a clearing of the scatter over
      the pavement, the lace wall and the hawthorn above it (S2072: the thorn moved off the road side), and the path to the road */
      {const [x,z]=W(0,1);out.push(addStamp({id:D.id+'_pave',kind:'door',x,z,r:11.5,blend:3,y:landH(x,z),cell:k}));}
      {const [x,z]=W(0,3);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:18,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(-1.6-.9*t,-7.6+(-D.off+7.6)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3,blend:1.5,y:0,cell:k}));}
      return out;}
    if(D.kind==='unfinished'){ /* S2059 — the camp's stance flat at the ground under its middle (the tent, the fire, the pulk and the round on it), the scatter cleared
      round it to the kit's ring of spruce at 9 m, and toward the road so the camp is seen from it; no path is trodden: nobody came back */
      {const [x,z]=W(0,0);out.push(addStamp({id:D.id+'_stance',kind:'door',x,z,r:5,blend:2.5,y,cell:k}));}
      {const [x,z]=W(0,1);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:8.5,blend:2,y:0,cell:k}));}
      for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(0,-6+(-D.off+6)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3,blend:1.5,y:0,cell:k}));}
      return out;}
    {const [x,z]=W(0,-.3);out.push(addStamp({id:D.id+'_pad',kind:'door',x,z,r:3.4,blend:3,y,cell:k}));}
    {const [x,z]=W(0,1);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:9,blend:2,y:0,cell:k}));}
    for(let q=1;q<=4;q++){const t=q/4,[x,z]=W(2+17*t,-.8+(-D.off+2.6+.8)*t);out.push(addStamp({id:`${D.id}_way${q}`,kind:'door',noFlat:true,x,z,r:3.5,blend:1.5,y:0,cell:k}));}
    return out;}
  // S2065 — inside the scatter's clearing of a place by a road or off it (its _clear stamp's core): the ore veins keep out of it (spawnChunkVeins,
  // 50), as the trees and rocks do; they seek a chunk's steepest ground, and the expedition's sunk points under its laid ground were the steepest
  function placeClearAt(x,z){const arr=stampsNear(x,z);for(let i=0;i<arr.length;i++){const t=arr[i];if(t.noFlat&&/^(wayside|offroad)_.*_clear$/.test(t.id)&&Math.hypot(x-t.x,z-t.z)<t.r)return true;}return false;}
  // S2065 — the ground laid back over a trench's sunk points (the expedition's): the world's ground is drawn on a 4 m grid, so waysideStamps
  // sinks every point of the squares the trench reaches, and this draws those squares and their neighbours (every square a sunk point
  // touches, and one more round them) again as they were before the sink, in the world's own terrain material: each point's height, colour, land mask and normal
  // read with the sinks lifted, as buildChunk reads them, split on the chunk's diagonal and cut every 0.5 m, so it meets the world's ground
  // at the squares' edges exactly. Only the cut squares over the trench (0.6 m wider than it) are left out; the piece's ring of trodden
  // earth covers their edge. -> { h(x, z) the laid-back height (meshH elsewhere), mesh, rect(co, s) its bounds in the piece's frame, cells }
  function waysideLaidBack(D){const g=CHUNK/SEGS,sinks=STAMPS.filter(t=>t.id===D.id+'_sink');if(!sinks.length)return null;
    const cells=new Set(),V=new Map(),vk=(x,z)=>x+','+z;for(const t of sinks)for(let dz=-2*g;dz<=g;dz+=g)for(let dx=-2*g;dx<=g;dx+=g)cells.add(vk(t.x+dx,t.z+dz)); /* the squares a sunk point touches, and one more round them, so no square left to the world has a point whose normal saw the pit */
    const pts=new Set();for(const ck of cells){const [x,z]=ck.split(',').map(Number);for(const [dx,dz] of [[0,0],[g,0],[0,g],[g,g],[-g,0],[0,-g],[2*g,0],[0,2*g],[g,-g],[-g,g],[2*g,g],[g,2*g]])pts.add(vk(x+dx,z+dz));}
    const H=(x,z)=>{const v=V.get(vk(x,z));return v?v.h:worldH(x,z);};
    /* each point's normal as computeVertexNormals gives it: the six faces round it (each square split from (x+g, z) to (x, z+g)), weighted by area */
    const fA=(x,z)=>{const a=H(x,z),b=H(x,z+g),c=H(x+g,z);return [(a-c)*g,g*g,(a-b)*g];},fB=(x,z)=>{const b=H(x,z+g),d=H(x+g,z+g),c=H(x+g,z);return [(b-d)*g,g*g,(c-d)*g];};
    const nrm=v=>{if(v.n)return v.n;const {x,z}=v,s=[0,0,0];for(const f of [fA(x,z),fA(x-g,z),fB(x-g,z),fA(x,z-g),fB(x,z-g),fB(x-g,z-g)]){s[0]+=f[0];s[1]+=f[1];s[2]+=f[2];}const l=Math.hypot(...s);return v.n=s.map(q=>q/l);};
    sinks.forEach(t=>t.noFlat=true);
    try{for(const pk of pts){const [x,z]=pk.split(',').map(Number),h=worldH(x,z),cc=new THREE.Color();groundColor(x,z,h,slopeNormalY(x,z),cc);V.set(pk,{x,z,h,c:[cc.r,cc.g,cc.b],m:[0,0,0],n:null});}
      if(LAND.on){const arr=[...V.values()],geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(arr.flatMap(v=>[v.x,v.h,v.z]),3));landMask(geo,-CHUNK/2,-CHUNK/2);const m=geo.attributes.aMask;arr.forEach((v,i)=>v.m=[m.getX(i),m.getY(i),m.getZ(i)]);geo.dispose();}
      for(const ck of cells){const [x0,z0]=ck.split(',').map(Number);for(const [dx,dz] of [[0,0],[g,0],[0,g],[g,g]])nrm(V.get(vk(x0+dx,z0+dz)));}}
    finally{sinks.forEach(t=>t.noFlat=false);}
    const h=(x,z)=>{const x0=Math.floor(x/g)*g,z0=Math.floor(z/g)*g;if(!cells.has(vk(x0,z0)))return meshH(x,z);const u=(x-x0)/g,w=(z-z0)/g,h00=H(x0,z0),h10=H(x0+g,z0),h01=H(x0,z0+g),h11=H(x0+g,z0+g);
      return (u+w<1)?(h00+(h10-h00)*u+(h01-h00)*w):(h11+(h01-h11)*(1-u)+(h10-h11)*(1-w));};
    const T=PKIT.places.expedition.trench,co=Math.cos(D.ry),s_=Math.sin(D.ry),cut=(x,z)=>{const dx=x-D.x,dz=z-D.z,lx=dx*co-dz*s_,lz=dx*s_+dz*co;return Math.abs(lx-T.x)<T.L/2+.6&&Math.abs(lz-T.z)<T.W/2+.6;};
    const pos=[],col=[],msk=[],nor=[],idx=[];
    for(const ck of cells){const [x0,z0]=ck.split(',').map(Number),N=Array.from({length:64},(_,q)=>cut(x0+((q&7)+.5)/8*g,z0+((q>>3)+.5)/8*g)).some(Boolean)?8:1 /* cut every 0.5 m only where the trench reaches */,c4=[[0,0],[g,0],[0,g],[g,g]].map(([dx,dz])=>{const v=V.get(vk(x0+dx,z0+dz));nrm(v);return v;}),base=pos.length/3;
      for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=i/N,w=j/N,[A,Bq,Cq,wa,wb,wc]=(u+w<1||(u+w===1&&u<1))?[c4[0],c4[1],c4[2],1-u-w,u,w]:[c4[3],c4[2],c4[1],u+w-1,1-u,1-w]; /* barycentric in the chunk's own triangle */
        const L=(f,q)=>A[f][q]*wa+Bq[f][q]*wb+Cq[f][q]*wc;pos.push(x0+u*g-D.x,A.h*wa+Bq.h*wb+Cq.h*wc,z0+w*g-D.z);col.push(L('c',0),L('c',1),L('c',2));msk.push(L('m',0),L('m',1),L('m',2));const nx=L('n',0),ny=L('n',1),nz=L('n',2),nl=Math.hypot(nx,ny,nz);nor.push(nx/nl,ny/nl,nz/nl);}
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(cut(x0+(i+.5)/N*g,z0+(j+.5)/N*g))continue;const a=base+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,c,d,b);}}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    if(LAND.on)geo.setAttribute('aMask',new THREE.Float32BufferAttribute(msk,3));geo.setIndex(idx);geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,terrainMat);mesh.position.set(D.x,0,D.z);mesh.receiveShadow=true;mesh.name='wayside laid ground';
    const rect=(co,s)=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const ck of cells){const [cx,cz]=ck.split(',').map(Number);for(const [dx,dz] of [[0,0],[g,0],[0,g],[g,g]]){const ex=cx+dx-D.x,ez=cz+dz-D.z,lx=ex*co-ez*s,lz=ex*s+ez*co;x0=Math.min(x0,lx);x1=Math.max(x1,lx);z0=Math.min(z0,lz);z1=Math.max(z1,lz);}}return {x0,x1,z0,z1};};
    return {h,mesh,rect,cells:cells.size,keys:[...cells],tris:idx.length/3};}
  // the piece built on the drawn ground (meshH) in its own frame, turned to face the road; its solids, squares along the coach's length
  // (the world's solids are squares, so a turned body is three of them, each as wide as it)
  function placeWayside(c,k){const D=waysideAt(c);if(!D)return null;const co=Math.cos(D.ry),s_=Math.sin(D.ry),W=(lx,lz)=>[D.x+lx*co+lz*s_,D.z-lx*s_+lz*co];
    const LB=D.kind==='expedition'?waysideLaidBack(D):null,bare=LB?LB.h:meshH,y0=bare(D.x,D.z); /* S2065 — the expedition stands on the ground laid back over its trench's sunk points */
    const M=PKIT.places[D.kind]({key:D.id,road:-D.off,ground:(lx,lz)=>bare(...W(lx,lz))-y0});
    M.group.position.set(D.x,y0,D.z);M.group.rotation.y=D.ry;M.group.name='wayside '+D.kind;sc.add(M.group);
    for(const b of M.sol||[]){const ca=Math.cos(b.ry),sa=Math.sin(b.ry),along=b.w>=b.d,L=Math.max(b.w,b.d),h=Math.min(b.w,b.d)/2,n=Math.max(1,Math.ceil(L/(2*h)));
      for(let q=0;q<n;q++){const t=n>1?-L/2+h+q*(L-2*h)/(n-1):0,lu=along?t:0,lv=along?0:t,[cx,cz]=W(b.x+lu*ca+lv*sa,b.z-lu*sa+lv*ca);STATIC_SOL.push({cx,cz,rx:h,rz:h,top:Math.max(y0,bare(cx,cz))+b.h,wayside:true});}} /* S2833 — a solid's height from the ground under it where that stands higher than the place's middle: the chopping round (0.45 m) on ground 5 cm up was under the 0.40 m step */
    D.y=y0;D.tris=M.tris;D.draws=M.draws;D.group=M.group;D.lying=M.lying;D.coach=M.coach;D.tent=M.tent;D.stands=M.stands;D.stack=M.stack;D.hut=M.hut;D.pits=M.pits;D.house=M.house;D.hatch=M.hatch;D.stone=M.stone;D.other=M.other;D.clints=M.clints;D.wall=M.wall;D.pave=M.pave;D.thorn=M.thorn;D.fire=M.fire;D.sledge=M.sledge;D.round=M.round;D.capped=M.capped;D.trees=M.trees;D.wagons=M.wagons;D.tables=M.tables;
    if(LB){sc.add(LB.mesh);D.laid=LB;D.trench=M.trench;D.inTrench=M.inTrench;D.cart=M.cart;D.tents=M.tents;D.wall=M.wall;offroadPatchDrop(D.id); /* the laid-back ground drawn always (the pit under it is seen from afar), and walked on (groundY) with the trench's floor */
      const P=LB.rect(co,s_);OFFROAD_PATCHES.push({id:D.id,x:D.x,z:D.z,y:y0,co,s:s_,...P,R2:(Math.hypot(Math.max(-P.x0,P.x1),Math.max(-P.z0,P.z1))+1)**2,ground:(lx,lz)=>M.inTrench(lx,lz)?M.trench.floor:LB.h(...W(lx,lz))-y0});D.patch=P;}
    if(M.lamp){const[ax,ay,az]=M.lamp.at,[lx,lz]=W(ax,az);D.lamp={mat:M.lamp.mat,light:regLight(0xffb060,0,9,'wayside:'+D.id),lit:null};D.lamp.light.position.set(lx,y0+ay,lz);} /* S2048 — the coach's lamp, lit at dusk (waysideLamps) */
    return M.group;}
  // S2048 — the coach's lamp still burns on its bracket: dark from 19:00 to 06:30 (the towns' lamps' hours), its glass glows and it throws
  // a 9 m pool on the pool of lights; by day the glass is a faint ember. The glass's material is the kit's, one for every coach.
  function waysideLamps(){iceDayGlow();gateSpillTick();const h=hourNow(),dark=isNight()||h<6.5||h>=19; /* S2150 — and the ice's glow by the hour */
    for(const L of LOADED.values()){const D=L.cell&&L.cell._wayside;if(!D||!D.lamp||!D.group||D.lamp.lit===dark)continue;D.lamp.lit=dark;D.lamp.mat.emissiveIntensity=dark?1.6:.25;D.lamp.light.intensity=dark?1.5:0;}}
  // S2150 — the ice's blue glows with the day and goes out with it (the critic, 12 Nov: at 19:30 the ice mouth's tunnel was the brightest
  // thing in view, lit by nothing): the kit's ice materials (PKIT.dayGlow) at full by day, none from 19:00 to 05:00, eased between by the
  // sky's own dusk and dawn (_nightFactor); set only when it changes by a hundredth
  let ICE_GLOW=-1;
  // S2744 — the ring gates' light on their courts (PKIT.gateSpill) by the hour: a tenth of its strength by day (the sun's ground is lit already), all of it by night
  let GATE_SPILL=-1;
  function gateSpillTick(){if(typeof PKIT==='undefined'||!PKIT.gateSpill||!PKIT.gateSpill.size)return;const f=.1+.9*(typeof _nightFactor==='function'?_nightFactor():1);
    if(Math.abs(f-GATE_SPILL)<.01)return;GATE_SPILL=f;for(const m of PKIT.gateSpill){const k=m.userData.spill*f,c=m.userData.spillC||(m.userData.spillC=m.color.clone().multiplyScalar(1/m.userData.spill));m.color.copy(c).multiplyScalar(k);}}
  function iceDayGlow(){if(typeof PKIT==='undefined'||!PKIT.dayGlow||!PKIT.dayGlow.size)return;const f=typeof _nightFactor==='function'?1-_nightFactor():1;
    if(Math.abs(f-ICE_GLOW)<.01)return;ICE_GLOW=f;for(const m of PKIT.dayGlow)m.emissiveIntensity=f;}
  // S2063 — the places by a road and off it drawn only within 450 m of you (QA, S2060: two shepherd's huts 2.5 km out cost Dunmore's view 31
  // calls at Low, drawn whole with no draw distance). Their solids, stamps, ground and discovery are untouched: only the group is hidden.
  const PLACE_FAR=450;
  function placesFar(){for(const L of LOADED.values()){const c=L.cell;if(!c)continue;for(const D of [c._wayside,c._offroad]){if(!D||!D.group)continue;const v=Math.hypot(D.x-px,D.z-pz)<PLACE_FAR;if(D.group.visible!==v)D.group.visible=v;}}}
  // S2038 (card F8, OG-124; Michael's A on #1292, "by the land, unmarked until found") — the places off the road. One cell in three of an
  // island keeps one, by its own stream (offroad:<cell>), so no other draw of the cell moves: its kind drawn from its island's list (the
  // Gatelands' shepherd's hut, peat-cutting camp and falls with the cave behind; the Mark's hunting cabin and logging camp), and a kind the
  // kit has not built yet keeps the cell empty until it has, as the places by a road do. Each stands on the ground it was drawn for, read by
  // place (withPlace over the cell's middle, the bare land, rawH): the shepherd's hut on a hill pasture of 1 in 10 to 1 in 4.5, its door down
  // the slope, its fold below and its spring above on dry land 4 m or more over the sea and under the snow line, none of the three on ground
  // steeper than 1 in 3, on open ground (the moor, the plains or the coast's grass, and the scatter's odds of a tree under 0.3 round it). Every kind keeps 150 m off every road's line and every pad of the cell and its eight neighbours (the decision's
  // 150 m), 100 m off every door, 60 m off a farm's yard, 150 m off the cell's caves, mine, Weaver door, carving, watcher, aqueduct and place
  // by a road, 30 m off every lake's rim, and 200 m inside its cell. Found within 40 m (tickDiscovery, 83), then on the map, with no travel to it.
  // -> {id, kind, name, x, z, ry, cell} or null, kept on the cell (c._offroad)
  /* S2111 — the kit's piece for an off-road kind: Aurenne's cove is PKIT.places.inlet, since PKIT.places.cove is the Gatelands' sea cave (S1773) */
  function offroadPiece(kind){return typeof PKIT!=='undefined'&&PKIT.places?PKIT.places[kind==='cove'?'inlet':kind]:null;}
  const OFFROAD={gatelander:['shepherd','peat','falls'],markman:['cabin','logging','icemouth'],aurennais:['watchtower','cove']},OFFROAD_NAME={shepherd:'A shepherd’s hut',peat:'A peat-cutting camp',cabin:'A hunting cabin',logging:'A logging camp',falls:'A waterfall',watchtower:'A watchtower',icemouth:'An ice cave mouth',cove:'A smuggler’s cove'},OFFROAD_ODDS=1/3,OFFROAD_WOOD=.3;
  /* S2098 — the first chance draws from the kinds each island had before #1385 C (the Mark's first two): a kind added since comes by the second chance only, so nothing that stands moves */
  const OFFROAD_FIRST={markman:2,aurennais:1}; /* S2105 — and Aurenne's first, the watchtower */
  /* the ground each kind was drawn for, by the biome at its middle: the shepherd's hut on the hill pasture (the moor, the open plains, the coast's grass) */
  const OFFROAD_BIOME={shepherd:['moor','plains','coast'],peat:['moor','fen','plains'],falls:['plains','forest','autumn','moor'],cabin:['tundra'],logging:['tundra','forest'],watchtower:['coast','plains','wastes','wasteland','dunes'],icemouth:['tundra'],cove:['coast','plains','wastes','wasteland','dunes']}; /* S2101 — Aurenne's watchtower on its dry coast, not in its swamp */
  /* the shepherd's hut's three grounds in the piece's frame (the hut, the fold, the spring): each is read for its slope and its water */
  const OFFROAD_GROUND={logging:[[0,0],[6,-9],[11,4],[2,-4],[-6,-11]],cabin:[[0,0],[5.6,-3.6],[-3.6,3],[3.9,3.1],[0,12]],shepherd:[[0,0],[11,5.5],[-8,-6.5]],falls:[[0,-12],[0,5],[0,30],[-20,8],[20,8]],watchtower:[[0,0],[8.6,-6.3],[6.5,-12],[-8,-14],[9.6,-30]],peat:[[0,0],[-30,-30],[30,-30],[-30,24],[30,24],[0,-24],[0,12]],icemouth:[[0,2],[0,-20],[-24,-8],[24,-8],[0,24]],cove:[[0,-12],[-16,-4],[16,-4],[18,14]]};
  /* S2044 — the peat camp on the raised bog: its patch (80 by 66 m) within 2.4 m of level, its middle no steeper than 1 in 25, and every ground of it 6 m or more over the sea */
  const OFFROAD_FLAT={peat:{spread:2.4,grade:.04,sea:6},cabin:{spread:1.6,grade:.12,sea:4,snow:true}};
  /* S2051 — the hunting cabin in the tundra's snow (its ground the snow's own, so the snow line does not bar it): the cabin, the store, the block, the frame and the path's first reach within 1.6 m of level, its middle no steeper than 1 in 8 */
  /* S2083 — the second chance (#1385 C), as waysideAt's: a cell whose roll missed by under a sixth keeps a place off the road of a kind its nation drew nowhere */
  function offroadAt(c){
    if(!c||c._offroad!==undefined)return c?c._offroad:null;c._offroad=null;
    c._offroad1=offroadTry(c,null);c._offroad=c._offroad1||offroadTry(c,placeMissing(c,OFFROAD,offroadFirst));return c._offroad;}
  function offroadFirst(c){if(!c)return null;if(c._offroad1===undefined){c._offroad1=null;c._offroad1=offroadTry(c,null);}return c._offroad1;}
  function offroadTry(c,miss){
    if(c.type==='sea'||c.home||!c.sites||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places)return null;
    const ppl=nationOf(c.i,c.j).people,list=OFFROAD[ppl];if(!list)return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('offroad:'+k),v=r();let kind;
    if(!miss){if(v>=OFFROAD_ODDS)return null;kind=list[Math.floor(r()*(OFFROAD_FIRST[ppl]||list.length))];if(!offroadPiece(kind))return null;} /* drawn, not built yet: the cell waits for it */
    else{if(v>=.5||!miss.length)return null; /* S2105 — and a cell that drew a kind on the first chance but found no ground for it: it stood empty, so nothing moves */kind=miss[Math.floor(r()*miss.length)];}
    let out=null;
    const sites=[],defs=[],lakes=[],doors=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(!n)continue;sites.push(...(n.sites||[]));defs.push(...(n.roadDefs||[]));lakes.push(...(n.lakes||[]));doors.push(...(n.doors||[]));}
    const byId={};for(const t of sites)byId[t.id]=t;const roads=[];for(const d of defs){const A=byId[d.a],B=byId[d.b];if(!A||!B)continue;try{roads.push(roadCurve(d,A,B));}catch(e){roads.push([A,B]);}}
    /* S2051 — a fort's spur (addFortSpur): a straight track from 33 m before its gate to the nearest point of a road, laid when the fort loads, so drawn here the same way from the roads round it */
    {const spurs=[];for(const e of doors){if(e.kind!=='fort_door')continue;const gx=e.x,gz=e.z+33;let best=null,bd=1e9;for(const P of roads)for(const q of P){const d=Math.hypot(q.x-gx,q.z-gz);if(d<bd){bd=d;best=q;}}if(best)spurs.push([{x:gx,z:gz},best]);}roads.push(...spurs);}
    const others=[];try{for(const f of [limeCave,seaCove,mineAt,weaverDoorAt,roadCarvingAt,watcherAt,aqueductAt,miss?waysideAt:waysideFirst]){const o=f(c);if(o)others.push(o);}}catch(e){} /* S2083 — the first chance reads the first chance's place by the road, so a second chance by the road moves nothing off it */
    const farms=[];try{loneFarms(c).forEach(F=>farms.push(F));c.sites.forEach(t=>{const F=villageFarm(t,c);if(F)farms.push(F);});}catch(e){}
    const near=(pts,x,z)=>{let b=1e9;for(let i=0;i<pts.length-1;i++){const a=pts[i],q=pts[i+1],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(a.x+dx*t-x,a.z+dz*t-z));}return b;};
    const grad=(x,z)=>{const gx=(rawH(x+4,z)-rawH(x-4,z))/8,gz=(rawH(x,z+4)-rawH(x,z-4))/8;return [gx,gz,Math.hypot(gx,gz)];};
    const LOG=kind==='logging',FAL=kind==='falls',WT=kind==='watchtower',ICE=kind==='icemouth',CV=kind==='cove';let fb=null; /* S2056 — the logging camp: a fall line into fresh water first, the sea's shore kept as the fallback */
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(let t=0;t<(LOG?360:FAL||WT||ICE||CV?1200:120)&&!out;t++){let x=c.ox+200+r()*(SIZE-400),z=c.oz+200+r()*(SIZE-400);
      if(LOG){const [ax,az,ag]=grad(x,z);if(ag<.08)continue;let sh=null;for(let s=0;s<=80;s++)if(rawH(x-ax/ag*s,z-az/ag*s)<0){sh=s;break;}if(sh===null)continue;x-=ax/ag*(sh-28);z-=az/ag*(sh-28);} /* slid down its fall line till the water lies 28 m below it */
      if(WT){const [ax,az,ag]=grad(x,z);if(ag<.05)continue;let sh=null;for(let s=0;s<=120;s+=2)if(rawH(x-ax/ag*s,z-az/ag*s)<0){sh=s;break;}if(sh===null)continue;x-=ax/ag*(sh-18);z-=az/ag*(sh-18);} /* S2101 — the watchtower slid down to its coast till the shore lies about 18 m below it */
      if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+150)||doors.some(e=>Math.hypot(e.x-x,e.z-z)<100)||farms.some(F=>Math.hypot(F.cx-x,F.cz-z)<FARM_R+60))continue;
      if(others.some(C=>Math.hypot(C.x-x,C.z-z)<150)||(!LOG&&lakes.some(l=>Math.hypot(l.x-x,l.z-z)<(l.r||60)+30))||roads.some(P=>near(P,x,z)<150))continue;
      const [gx,gz,g]=grad(x,z),FL=OFFROAD_FLAT[kind];let ry,shore=null,fresh=true;
      if(LOG){if(g<.1||g>.4)continue;ry=Math.atan2(-gx/g,-gz/g);const c1=Math.cos(ry),s1=Math.sin(ry),Hl=(lx,lz)=>rawH(x+lx*c1+lz*s1,z-lx*s1+lz*c1);
        for(let lz=-3;lz<=40;lz+=.5)if(Hl(-6,lz)<0){shore=lz;break;}if(shore===null||shore<22||shore>34||Math.abs(Hl(0,shore)-Hl(-6,shore))>3)continue;
        const cy0=Hl(-6,-11)+.45,gr=(cy0-.9)/(shore+14);if(cy0<6)continue;let lo=1e9,hi=-1e9;for(let lz=-10;lz<shore;lz+=1){const q=cy0-gr*(lz+11)-Hl(-6,lz);lo=Math.min(lo,q);hi=Math.max(hi,q);}const lift=Math.max(0,.3-lo);if(lift>1.2||hi+lift>4.5)continue; /* the chute's line clear of the bank, its head lifted up to 1.2 m on its first trestle */
        const wx=x+(-6)*c1+(shore+4)*s1,wz=z-(-6)*s1+(shore+4)*c1;fresh=wildRiverNear(wx,wz,0)||wildLakeNear(wx,wz);if(!fresh&&fb)continue;}
      else if(FL){if(g>FL.grade)continue;ry=r()*6.2832;} /* level ground: the face turned by the stream */
      else if(FAL){if(g<.07||g>.38)continue;ry=Math.atan2(-gx/g,-gz/g);const c1=Math.cos(ry),s1=Math.sin(ry),Hl=(lx,lz)=>rawH(x+lx*c1+lz*s1,z-lx*s1+lz*c1); /* S2071 — the falls: the head-wall square to the fall line, the glen cut down it */
        const top=Hl(0,-3),drop=top-Hl(0,56);if(drop<8.25)continue;const lip=Math.min(12,drop-1.25),y0=top-lip,Hp=(lx,lz)=>{const d=Math.hypot(lx,lz+12),t=d<=14?1:Math.max(0,1-(d-14)/12),e=t*t*(3-2*t);return Hl(lx,lz)*(1-e)+top*e;}; /* the land with the plateau's stamp, as offroadStamps lays it */
        if(y0<2.5||Hl(0,46)<y0-14||Math.abs(Hl(-22,-6)-Hl(22,-6))>4)continue; /* the head-wall as high as the land falls by 56 m, the patch's end, less the glen's floor there (7 to 12 m); the pool 2.5 m over the sea; the lip level across */
        if([[-7,5],[7,5],[0,10.5],[-5,9],[5,9]].some(([u,v])=>Hp(u,v)<y0+.8)||[3,11.5,19].some(u=>Hp(u,17)<y0-.2)||[-24,24].some(u=>Hp(u,10)<y0+lip*.4))continue; /* the land holds the pool and the arcade's pad; the glen's sides stand 0.4 of the wall's height over it */
        fb={top,y0,lip};}
      else if(WT){ /* S2101 — the watchtower faces the nearest shore of 24 bearings, 12 to 26 m out, over the open sea (60 and 120 m on still under it, no lake or river), its middle 4 m or more up and land under its seaward scarp */
        let best=null;for(let q=0;q<24;q++){const a=q/24*6.2832,sa=Math.sin(a),ca=Math.cos(a);for(let d=0;d<=30;d+=.5)if(rawH(x+sa*d,z+ca*d)<0){if(!best||d<best[1])best=[a,d];break;}}
        if(!best||best[1]<12||best[1]>26)continue;ry=best[0];shore=best[1];const c1=Math.cos(ry),s1=Math.sin(ry),Hl=(lx,lz)=>rawH(x+lx*c1+lz*s1,z-lx*s1+lz*c1);
        if(Hl(0,0)<4||Hl(0,5)<1.5||Hl(0,shore+60)>-1||Hl(0,shore+120)>-1||Hl(-25,shore+40)>-1||Hl(25,shore+40)>-1)continue;const wx=x+(shore+4)*s1,wz=z+(shore+4)*c1;if(wildRiverNear(wx,wz,0)||wildLakeNear(wx,wz))continue;}
      else if(CV){ /* S2105 — the cove: an inlet cut from a coast that stands 4.5 m or more, run out along the bearing (of 16) whose shore lies 30 to 90 m off, its two sides 4.5 m up all the way to 12 m short of the shore, the open sea beyond its mouth */
        if(rawH(x,z)<4.5)continue;let best=null;for(let q=0;q<16&&!best;q++){const a=(q+r())/16*6.2832,sa=Math.sin(a),ca=Math.cos(a),H=(lx,lz)=>rawH(x+lx*ca+lz*sa,z-lx*sa+lz*ca);let sh=null;for(let d=0;d<=100;d+=2)if(H(0,d)<0){sh=d;break;}
          if(sh===null||sh<30||sh>90)continue;let mn=H(0,-12);for(let d=-8;d<sh-12;d+=4)for(const lx of [-16,16])mn=Math.min(mn,H(lx,d));if(mn<4.5)continue;
          if(H(0,sh+40)>-1||H(0,sh+80)>-1||H(-30,sh+30)>-1||H(30,sh+30)>-1)continue;const wx=x+(sh+4)*sa,wz=z+(sh+4)*ca;if(wildRiverNear(wx,wz,0)||wildLakeNear(wx,wz))continue;best=[a,sh];}
        if(!best)continue;ry=best[0];shore=best[1];}
      else if(ICE){if(g<.03||g>.4)continue;ry=Math.atan2(-gx/g,-gz/g);const c1=Math.cos(ry),s1=Math.sin(ry),Hl=(lx,lz)=>rawH(x+lx*c1+lz*s1,z-lx*s1+lz*c1); /* S2098 — the ice cave mouth: the glacier's tongue up the fall line, its face across it, the stream out down it */
        const m0=Math.min(Hl(0,.6),Hl(-3,.6),Hl(3,.6));if(Hl(0,-30)-Hl(0,1)<.5||Hl(0,-80)<Hl(0,1)-1||Math.abs(Hl(-30,-4)-Hl(30,-4))>10||Math.abs(Hl(-5,3)-Hl(5,3))>1.5||[6,14].some(v=>Hl(0,v)>m0+.3))continue; /* the land rising behind the face (0.5 m or more in 30, and 80 m back no lower than the mouth), the face's two ends within 10 m of each other, the mouth level across and the land falling away before it */
        fb={y0:m0-.15};}
      else{if(g<.1||g>.222)continue;ry=Math.atan2(-gx/g,-gz/g);}
      const co=Math.cos(ry),s_=Math.sin(ry);
      let ok=true,lo=1e9,hi=-1e9;for(const [lx,lz] of OFFROAD_GROUND[kind]||[[0,0]]){const qx=x+lx*co+lz*s_,qz=z-lx*s_+lz*co,h=rawH(qx,qz);lo=Math.min(lo,h);hi=Math.max(hi,h);
        if(h<(FL?FL.sea:LOG||FAL?1.5:WT?2:CV?4.5:4)||(!(FL&&FL.snow)&&!LOG&&!ICE&&typeof snowLineAt==='function'&&h>snowLineAt(qx,qz)-5)||grad(qx,qz)[2]>(FL?FL.grade*2:LOG?.42:FAL||ICE?.5:WT||CV?.45:.33)||farmWet(qx,qz)){ok=false;break;}}
      if(!ok||(FL&&hi-lo>FL.spread))continue;
      /* open ground: the scatter's own odds of a tree (scatterChunk's, the slope's share left at 1) under 0.3 on the average of the place and a ring 18 m round it */
      let wood=0,nw=0;for(const [lx,lz] of [...(OFFROAD_GROUND[kind]||[[0,0]]),...[0,1,2,3,4,5].map(q=>[Math.cos(q*1.047)*18,Math.sin(q*1.047)*18])]){const qx=x+lx*co+lz*s_,qz=z-lx*s_+lz*co,h=rawH(qx,qz);
        wood+=regionScalar(qx,qz,'density')*(.5+fbm(qx,qz,60,SEED+21,2)*1.3)*(1-sstep(30,44,h));nw++;}
      const bio=dominantRegion(x,z).r.biome;if((!LOG&&!FAL&&wood/nw>=OFFROAD_WOOD)||!OFFROAD_BIOME[kind].includes(bio))continue; /* the felling stands in its wood: no bar on the trees */
      const D={id:`offroad_${c.i}_${c.j}`,kind,name:OFFROAD_NAME[kind]||kind,x:+x.toFixed(2),z:+z.toFixed(2),ry:+ry.toFixed(4),cell:k};
      if(FAL){D.lip=+fb.top.toFixed(3);D.y0=+fb.y0.toFixed(3);D.wall=+fb.lip.toFixed(3);fb=null;} /* S2071 — the plateau's level, the pool's water and the head-wall's height */
      if(WT)D.shore=shore;
      if(CV){D.shore=shore;D.y0=SEA_Y;} /* S2105 — the inlet's reach to the shore; the cove stands at the sea */
      if(ICE){D.y0=+fb.y0.toFixed(3);fb=null;} /* S2098 — the mouth's floor, a hand under the land at its sill */
      if(miss)D.second=true;
      if(LOG){D.shore=shore;D.snow=bio==='tundra';D.fresh=!!fresh;if(!fresh){fb=D;continue;}}out=D;}});
    if(!out&&fb&&LOG)out=fb;
    return out;}
  // its stamps (the cell's first step, so the chunks are built with them): the hut's stance flat at the ground under its middle, cut into the
  // slope as the prototype's is; a clearing of the scatter over the hut, the fold and the spring, so no tree stands in the walls
  function offroadStamps(c,k){const D=offroadAt(c);if(!D)return [];const co=Math.cos(D.ry),s_=Math.sin(D.ry),W=(lx,lz)=>[D.x+lx*co+lz*s_,D.z-lx*s_+lz*co],out=[];
    if(D.kind==='peat'){ /* S2044 — the bog levelled under the camp's patch (55 m round its lip's middle), then sunk 1.85 m under the cut (the piece's sinks), so the camp's own ground lies over the world's everywhere; the scatter cleared over all of it */
      const [x0,z0]=W(0,-3),y=landH(x0,z0);out.push(addStamp({id:D.id+'_bog',kind:'door',x:x0,z:z0,r:55,blend:15,y,cell:k}));
      for(const [lx,lz,r] of OFFROAD_SINKS){const [x,z]=W(lx,lz);out.push(addStamp({id:D.id+'_sink',kind:'door',x,z,r,blend:4,y:y-1.85,cell:k}));}
      out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x:x0,z:z0,r:52,blend:2,y:0,cell:k}));return out;}
    if(D.kind==='cabin'){ /* S2051 — the cabin's yard levelled at the ground under the cabin (the cabin, the store, the block and the frame on it), the scatter cleared 11 m round, and along the path away into the trees */
      {const [x,z]=W(1.2,-.4);out.push(addStamp({id:D.id+'_stance',kind:'door',x,z,r:7.2,blend:3,y:landH(...W(0,0)),cell:k}));}
      {const [x,z]=W(1,0);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:11,blend:2,y:0,cell:k}));}
      for(const [lx,lz] of [[1,10],[.6,14],[-.3,18],[-1.5,22],[-2.4,26],[-3.2,30],[-4,34]]){const [x,z]=W(lx,lz);out.push(addStamp({id:D.id+'_path',kind:'door',noFlat:true,x,z,r:2.6,blend:1,y:0,cell:k}));}
      return out;}
    if(D.kind==='falls'){ /* S2071 — the plateau levelled behind the lip at the land 3 m back from it, the scatter cleared over the glen and the lip, and every point of
      the world's 4 m grid round the cut ground sunk under the pool's floor (every corner of every square where the cut lies under the land), so the
      piece's head-wall and the ground laid back over them (offroadLaidCarve) have nothing of the world's in them */
      {const [x,z]=W(0,-12);out.push(addStamp({id:D.id+'_plateau',kind:'door',x,z,r:14,blend:12,y:D.lip,cell:k}));}
      {const [x,z]=W(0,8);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:30,blend:2,y:0,cell:k}));}
      const FG=offroadFallsGround(D);for(const pk of FG.sunk){const [x,z]=pk.split(',').map(Number);out.push(addStamp({id:D.id+'_sink',kind:'door',sink:true,x,z,r:.3,blend:.3,y:D.y0-4.2,cell:k}));}
      return out;}
    if(D.kind==='watchtower'){ /* S2101 — the tower on the world's own coast: only the scatter cleared round the tower, the stair, the well and the cypresses, and along the path inland */
      {const [x,z]=W(0,-4);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:14,blend:2,y:0,cell:k}));}
      for(const lz of [-14,-20,-26,-32,-38]){const [x,z]=W(9.6,lz);out.push(addStamp({id:D.id+'_path',kind:'door',noFlat:true,x,z,r:2.6,blend:1,y:0,cell:k}));}
      return out;}
    if(D.kind==='cove'){ /* S2105 — the scatter cleared over the inlet, its cliffs' tops and the lookout, and the falls' sinks under every 4 m point round the cut */
      const FG=offroadFallsGround(D),L=FG.S.look;for(let lz=-14;lz<D.shore+8;lz+=12){const [x,z]=W(0,lz);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:24,blend:2,y:0,cell:k}));}
      {const [x,z]=W(L.x,L.z);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:8,blend:2,y:0,cell:k}));}
      for(const pk of FG.sunk){const [x,z]=pk.split(',').map(Number);out.push(addStamp({id:D.id+'_sink',kind:'door',sink:true,x,z,r:.3,blend:.3,y:D.y0-8,cell:k}));}
      return out;}
    if(D.kind==='icemouth'){ /* S2098 — the scatter cleared over the tongue and before its face, and every point of the world's 4 m grid round the ground cut into it
      (the tunnel, the apron before the mouth, the stream's channel) sunk under the tunnel's floor, so the ground laid back over them (offroadLaidCarve) is the only ground there */
      for(const [lx,lz,r] of [[0,22,34],[0,-14,40],[-34,-30,26],[34,-30,26],[0,-56,46],[0,-98,40]]){const [x,z]=W(lx,lz);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r,blend:2,y:0,cell:k}));}
      const FG=offroadFallsGround(D);for(const pk of FG.sunk){const [x,z]=pk.split(',').map(Number);out.push(addStamp({id:D.id+'_sink',kind:'door',sink:true,x,z,r:.3,blend:.3,y:D.y0-4.2,cell:k}));}
      return out;}
    if(D.kind==='logging'){ /* S2056 — the felling on the world's own slope: only the scatter cleared over it, down to the shore */
      const [x,z]=W(-1,2);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:25,blend:2,y:0,cell:k}));return out;}
    {const [x,z]=W(0,0);out.push(addStamp({id:D.id+'_stance',kind:'door',x,z,r:4.4,blend:2.6,y:landH(x,z),cell:k}));}
    {const [x,z]=W(1.5,0);out.push(addStamp({id:D.id+'_clear',kind:'door',noFlat:true,x,z,r:17,blend:2,y:0,cell:k}));}
    /* S2088 (the critic, 10 Nov: "a ruin in a forest"; OG-124's hut on open hill) — the hill pasture the flock kept: the trees thinned to one in
       twelve over a field round the hut and the fold, wider down the slope and across it than up, its edge in six lobes of its own stream, so
       the wood stands back 45 to 65 m. Only the trees: the grass, the bushes, the rocks and the ground are the world's */
    {const g=PKIT.stream(D.id+':graze'),[x0,z0]=W(3,6);out.push(addStamp({id:D.id+'_graze',kind:'graze',noFlat:true,x:x0,z:z0,r:38,blend:0,y:0,cell:k}));
      for(let q=0;q<6;q++){const a=q*1.0472+(g()-.5)*.6,d=24+g()*10,dn=Math.max(0,Math.cos(a)),[x,z]=W(3+Math.sin(a)*d,6+Math.cos(a)*d*(1+.35*dn));
        out.push(addStamp({id:D.id+'_graze',kind:'graze',noFlat:true,x,z,r:18+g()*8+dn*6,blend:0,y:0,cell:k}));}}
    return out;}
  // the piece built on the drawn ground (meshH) in its own frame, its door down the slope; its solids as squares (the world's solids are
  // squares, so a long wall is a row of them, each as wide as it), as a place by a road's are
  /* S2044 — the peat camp's sinks, as gatelandsPeatCamp gives them (two rows of ten circles of 7 m over the cut), here so the stamps need no piece built */
  const OFFROAD_SINKS=[];for(const z of [1.5,12])for(let x=-24;x<=21;x+=5)OFFROAD_SINKS.push([x,z,7]);
  /* S2044 — a place off the road that brings its own ground (the peat camp): the height you walk at over its patch, from the piece (groundY, 85) */
  const OFFROAD_PATCHES=[];
  function offroadGroundAt(x,z){for(let i=0;i<OFFROAD_PATCHES.length;i++){const P=OFFROAD_PATCHES[i],dx=x-P.x,dz=z-P.z;if(dx*dx+dz*dz>P.R2)continue;
      const lx=dx*P.co-dz*P.s,lz=dx*P.s+dz*P.co;if(lx<P.x0||lx>P.x1||lz<P.z0||lz>P.z1)continue;return P.y+P.ground(lx,lz);}return null;}
  function offroadPatchDrop(id){for(let i=OFFROAD_PATCHES.length-1;i>=0;i--)if(OFFROAD_PATCHES[i].id===id)OFFROAD_PATCHES.splice(i,1);}
  function placeOffroad(c,k){const D=offroadAt(c);if(!D)return null;const co=Math.cos(D.ry),s_=Math.sin(D.ry),W=(lx,lz)=>[D.x+lx*co+lz*s_,D.z-lx*s_+lz*co],bogS=D.kind==='peat'&&STAMPS.find(t=>t.id===D.id+'_bog'),FG=D.kind==='falls'||D.kind==='icemouth'||D.kind==='cove'?offroadFallsGround(D):null,y0=FG?D.y0:bogS?bogS.y:meshH(D.x,D.z); /* S2071 — the falls stand at the pool's water, on the world's ground cut into (offroadFallsGround) */ /* S2044 — the peat camp stands at its bog's level, not on the cut sunk under its middle */
    const M=offroadPiece(D.kind)({key:D.id,ground:(lx,lz)=>meshH(...W(lx,lz))-y0,water:SEA_Y-y0,snow:D.snow,land:FG?FG.land:undefined,lip:D.wall,reach:D.shore}); /* S2056 — the water's level and the snow, for the logging camp */
    M.group.position.set(D.x,y0,D.z);M.group.rotation.y=D.ry;M.group.name='offroad '+D.kind;sc.add(M.group);
    for(const b of M.sol||[]){const ca=Math.cos(b.ry),sa=Math.sin(b.ry),along=b.w>=b.d,L=Math.max(b.w,b.d),h=Math.min(b.w,b.d)/2,n=Math.max(1,Math.ceil(L/(2*h)));
      for(let q=0;q<n;q++){const t=n>1?-L/2+h+q*(L-2*h)/(n-1):0,lu=along?t:0,lv=along?0:t,[cx,cz]=W(b.x+lu*ca+lv*sa,b.z-lu*sa+lv*ca);STATIC_SOL.push({cx,cz,rx:h,rz:h,top:y0+b.h,offroad:true});}}
    if(M.patch){offroadPatchDrop(D.id);const P=M.patch;OFFROAD_PATCHES.push({id:D.id,x:D.x,z:D.z,y:y0,co,s:s_,x0:P.x0,x1:P.x1,z0:P.z0,z1:P.z1,R2:(Math.hypot(Math.max(-P.x0,P.x1),Math.max(-P.z0,P.z1))+1)**2,ground:M.ground});
      D.patch=P;D.rim=M.rim;D.bank=M.bank;D.rick=M.rick;D.fire=M.fire;D.footings=M.footings;D.heather=M.heather;D.ground=M.ground;D.slean=M.slean;D.sinks=M.sinks;}
    D.y=y0;D.tris=M.tris;D.draws=M.draws;D.group=M.group;D.stands=M.stands;D.hut=M.hut;D.fold=M.fold;D.spring=M.spring;D.rowan=M.rowan;D.cabin=M.cabin;D.store=M.store;D.trees=M.trees;
    /* S2196 (card F9; OG-115) — the hunting cabin's door opens on its room (markCabinRoom, buildKitHuntCabin, 83): its record in the world's
       houses, found by its door as a house's is (not byAim), never locked and nobody in; taken out when the cell unloads */
    if(D.kind==='cabin'&&M.cabin&&PKIT.mk&&PKIT.mk.cabin){const Cb=M.cabin,dz=Cb.z1+Cb.R,[dx_,dz_]=W(Cb.door.x,dz),[ex,ez]=W(Cb.door.x,dz+1.2);
      D.house={id:`g_${D.id}`,type:'huntcabin',siteId:D.id,name:'the hunting cabin',keeper:'',reg:c.reg,style:'mark',w:2*(Cb.x1-Cb.R),d:2*(Cb.z1-Cb.R),two:false,doorX:+dx_.toFixed(3),doorZ:+dz_.toFixed(3),doorFace:'S',exitX:+ex.toFixed(3),exitZ:+ez.toFixed(3),exitYaw:+Math.atan2(-s_,-co).toFixed(4)};
      if(ZONES.world&&ZONES.world.houses&&!ZONES.world.houses.some(h=>h.id===D.house.id))ZONES.world.houses.push(D.house);}
    if(D.kind==='watchtower'){D.tower=M.tower;D.door=M.door;D.stair=M.stair;D.terrace=M.terrace;D.well=M.well;D.path=M.path;D.top=M.top;}
    if(D.kind==='logging'){D.chute=M.chute;D.deck=M.deck;D.stumps=M.stumps;D.shelter=M.shelter;D.sledge=M.sledge;D.ice=M.ice;D.shoreAt=M.shore;}
    if(FG&&D.kind==='cove'){const LB=offroadLaidCarve(D,FG),S=M.shape;sc.add(LB.mesh);D.laid=LB;D.shape=S;D.houses=M.houses;D.slip=M.slip;D.steps=M.steps;D.stairTop=M.stairTop;D.lookout=M.lookout;D.boats=M.boats;D.cargo=M.cargo;offroadPatchDrop(D.id); /* S2105 — the inlet's ground drawn always, and walked on (groundY): the stair's treads, else the cut */
      const P=S.patch;OFFROAD_PATCHES.push({id:D.id,x:D.x,z:D.z,y:y0,co,s:s_,...P,R2:(Math.hypot(Math.max(-P.x0,P.x1),Math.max(-P.z0,P.z1))+1)**2,ground:(lx,lz)=>Math.max(S.walk(lx,lz),SWIM_Y-y0)});D.patch=P;} /* swum over the water, as the world's own sea */
    else if(FG&&D.kind==='icemouth'){const LB=offroadLaidCarve(D,FG),S=M.shape;sc.add(LB.mesh);D.laid=LB;D.shape=S;D.mouth=M.mouth;D.blocks=M.blocks;D.cairn=M.cairn;offroadPatchDrop(D.id); /* S2098 — the cut ground drawn always, and walked on (groundY): the tunnel's floor while you are under its roof, the ice's top over the tongue */
      const P=S.patch;OFFROAD_PATCHES.push({id:D.id,x:D.x,z:D.z,y:y0,co,s:s_,...P,R2:(Math.hypot(Math.max(-P.x0,P.x1),Math.max(-P.z0,P.z1))+1)**2,ground:(lx,lz)=>S.walk(lx,lz,jumpY-y0)});D.patch=P;}
    else if(FG){const LB=offroadLaidCarve(D,FG),S=M.shape;sc.add(LB.mesh);D.laid=LB;D.shape=S;D.fall=M.fall;D.pool=M.pool;D.cave=M.cave;D.arcade=M.arcade;D.rise=M.rise;D.path=M.path;offroadPatchDrop(D.id); /* the cut ground drawn always (the pit under it is seen from afar), and walked on (groundY): the cave's floor while you are under its roof */
      const P=S.patch;OFFROAD_PATCHES.push({id:D.id,x:D.x,z:D.z,y:y0,co,s:s_,...P,R2:(Math.hypot(Math.max(-P.x0,P.x1),Math.max(-P.z0,P.z1))+1)**2,ground:(lx,lz)=>S.inCave(lx,lz)&&jumpY<y0+S.LY+3?S.LY:S.walk(lx,lz)});D.patch=P;}
    return M.group;}
  // S2071 — the falls' ground: the world's drawn ground before the sinks (each point of its 4 m grid read with them lifted, split on the
  // chunk's diagonal, so it is the world's own triangles), in the piece's frame from the pool's water, and the shape cut from it
  // (PKIT.places.falls.shape); the squares of the grid where the cut lies under the land or meets the face (5 by 5 points a square), and
  // their corners, which offroadStamps sinks. -> { land(lx, lz), H(x, z), S, carved (Set of 'x,z' squares), sunk (Set of 'x,z' points), W, L }
  function offroadFallsGround(D){const g=CHUNK/SEGS,co=Math.cos(D.ry),s_=Math.sin(D.ry),W=(lx,lz)=>[D.x+lx*co+lz*s_,D.z-lx*s_+lz*co],Lc=(x,z)=>{const dx=x-D.x,dz=z-D.z;return [dx*co-dz*s_,dx*s_+dz*co];};
    const HV=new Map(),vk=(x,z)=>x+','+z,H=(x,z)=>{const q=vk(x,z);let v=HV.get(q);if(v===undefined){const sk=STAMPS.filter(t=>t.id===D.id+'_sink');sk.forEach(t=>t.noFlat=true);try{v=worldH(x,z);}finally{sk.forEach(t=>t.noFlat=false);}HV.set(q,v);}return v;};
    const hW=(x,z)=>{const x0=Math.floor(x/g)*g,z0=Math.floor(z/g)*g,u=(x-x0)/g,w=(z-z0)/g,h00=H(x0,z0),h10=H(x0+g,z0),h01=H(x0,z0+g),h11=H(x0+g,z0+g);return (u+w<1)?(h00+(h10-h00)*u+(h01-h00)*w):(h11+(h01-h11)*(1-u)+(h10-h11)*(1-w));};
    const land=(lx,lz)=>hW(...W(lx,lz))-D.y0,S=offroadPiece(D.kind).shape(D.id,land,D.kind==='cove'?D.shore:D.wall),P=S.patch; /* S2098 — the falls' or the ice cave mouth's */
    let ax=1e9,bx=-1e9,az=1e9,bz=-1e9;for(const [u,v] of [[P.x0,P.z0],[P.x1,P.z0],[P.x0,P.z1],[P.x1,P.z1]]){const [x,z]=W(u,v);ax=Math.min(ax,x);bx=Math.max(bx,x);az=Math.min(az,z);bz=Math.max(bz,z);}
    const carved=new Set(),sunk=new Set();
    for(let z0=Math.floor(az/g)*g;z0<bz;z0+=g)for(let x0=Math.floor(ax/g)*g;x0<bx;x0+=g){let hit=false;
      for(let j=0;j<=4&&!hit;j++)for(let i=0;i<=4&&!hit;i++){const [lx,lz]=Lc(x0+i*g/4,z0+j*g/4);if(lx<P.x0||lx>P.x1||lz<P.z0||lz>P.z1)continue;if(S.carve(lx,lz)<land(lx,lz)-.01||S.cut(lx,lz))hit=true;}
      if(hit){carved.add(vk(x0,z0));for(const [dx,dz] of [[0,0],[g,0],[0,g],[g,g]])sunk.add(vk(x0+dx,z0+dz));}}
    return {land,H,hW,S,carved,sunk,W,L:Lc};}
  // S2071 — the falls' ground laid back over its sunk points in the world's own terrain material, as waysideLaidBack lays the expedition's:
  // every square a sunk point touches and one more round them; a square the cut reaches is cut every 1 m, its points at the cut's height,
  // each coloured by groundColor at its own slope and masked by landMask where the cut lies under the land (as the world's own ground is
  // coloured), and read from the world's corners where it does not; a square of the 1 m grid across the face is left out (the piece's lip
  // and scree cover the seam). -> { h(x, z), mesh, cells, tris }
  function offroadLaidCarve(D,FG){const g=CHUNK/SEGS,{H,S,land,carved,sunk,L:Lc}=FG,vk=(x,z)=>x+','+z,cells=new Set(),V=new Map();
    for(const pk of sunk){const [sx,sz]=pk.split(',').map(Number);for(let dz=-2*g;dz<=g;dz+=g)for(let dx=-2*g;dx<=g;dx+=g)cells.add(vk(sx+dx,sz+dz));}
    const fA=(x,z)=>{const a=H(x,z),b=H(x,z+g),c=H(x+g,z);return [(a-c)*g,g*g,(a-b)*g];},fB=(x,z)=>{const b=H(x,z+g),d=H(x+g,z+g),c=H(x+g,z);return [(b-d)*g,g*g,(c-d)*g];};
    const corner=(x,z)=>{const q=vk(x,z);let v=V.get(q);if(v)return v;const h=H(x,z),cc=new THREE.Color(),s=[0,0,0];for(const f of [fA(x,z),fA(x-g,z),fB(x-g,z),fA(x,z-g),fB(x,z-g),fB(x-g,z-g)]){s[0]+=f[0];s[1]+=f[1];s[2]+=f[2];}const l=Math.hypot(...s);
      groundColor(x,z,h,s[1]/l,cc);v={x,z,h,c:[cc.r,cc.g,cc.b],m:[0,0,0],n:s.map(q=>q/l)};V.set(q,v);return v;};
    const cW=(x,z)=>S.carve(...Lc(x,z))+D.y0;
    const pos=[],col=[],msk=[],nor=[],idx=[],own=[];
    for(const ck of cells){const [x0,z0]=ck.split(',').map(Number),N=carved.has(ck)?4:1,c4=[[0,0],[g,0],[0,g],[g,g]].map(([dx,dz])=>corner(x0+dx,z0+dz)),base=pos.length/3;
      for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=i/N,w=j/N,[A,Bq,Cq,wa,wb,wc]=(u+w<1||(u+w===1&&u<1))?[c4[0],c4[1],c4[2],1-u-w,u,w]:[c4[3],c4[2],c4[1],u+w-1,1-u,1-w];
        const Li=(f,q)=>A[f][q]*wa+Bq[f][q]*wb+Cq[f][q]*wc,x=x0+u*g,z=z0+w*g,hL=A.h*wa+Bq.h*wb+Cq.h*wc,[lx,lz]=Lc(x,z),inP=N>1&&lx>=S.patch.x0&&lx<=S.patch.x1&&lz>=S.patch.z0&&lz<=S.patch.z1,hC=inP?S.carve(lx,lz)+D.y0:hL,k=inP?S.sm((hL-hC)/.4):0;
        pos.push(x-D.x,hC,z-D.z);let n=[Li('n',0),Li('n',1),Li('n',2)],c=[Li('c',0),Li('c',1),Li('c',2)];
        if(k>0){const e=.5,gx=(cW(x+e,z)-cW(x-e,z))/(2*e),gz=(cW(x,z+e)-cW(x,z-e))/(2*e),nl=Math.hypot(gx,1,gz),nc=[-gx/nl,1/nl,-gz/nl],cc=new THREE.Color();groundColor(x,z,hC,nc[1],cc);
          n=n.map((q,t)=>q*(1-k)+nc[t]*k);c=[cc.r,cc.g,cc.b].map((q,t)=>c[t]*(1-k)+q*k);own.push([pos.length/3-1,k,x,hC,z]);}
        const nl=Math.hypot(...n);nor.push(n[0]/nl,n[1]/nl,n[2]/nl);col.push(...c);msk.push(0,0,0);}
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(N>1){const [lx,lz]=Lc(x0+(i+.5)/N*g,z0+(j+.5)/N*g);if(S.cut(lx,lz))continue;}const a=base+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,c,d,b);}}
    if(LAND.on){const cs=[...cells].flatMap(ck=>{const [x0,z0]=ck.split(',').map(Number);return [[0,0],[g,0],[0,g],[g,g]].map(([dx,dz])=>corner(x0+dx,z0+dz));}),uniq=[...new Set(cs)],own2=own,geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute([...uniq.flatMap(v=>[v.x,v.h,v.z]),...own2.flatMap(o=>[o[2],o[3],o[4]])],3));const sk=STAMPS.filter(t=>t.id===D.id+'_sink');sk.forEach(t=>{t.r0=t.r;t.r=0;});try{landMask(geo,-CHUNK/2,-CHUNK/2);}finally{sk.forEach(t=>t.r=t.r0);} /* the sunk points read as no stamp, as they were */const m=geo.attributes.aMask;
      uniq.forEach((v,i)=>v.m=[m.getX(i),m.getY(i),m.getZ(i)]);geo.dispose();
      /* the corners' masks over the uncut points of every square, and each cut point's own where the cut lies under the land */
      let q=0;for(const ck of cells){const [x0,z0]=ck.split(',').map(Number),N=carved.has(ck)?4:1,c4=[[0,0],[g,0],[0,g],[g,g]].map(([dx,dz])=>V.get(vk(x0+dx,z0+dz)));
        for(let j=0;j<=N;j++)for(let i=0;i<=N;i++,q++){const u=i/N,w=j/N,[A,Bq,Cq,wa,wb,wc]=(u+w<1||(u+w===1&&u<1))?[c4[0],c4[1],c4[2],1-u-w,u,w]:[c4[3],c4[2],c4[1],u+w-1,1-u,1-w];for(let t=0;t<3;t++)msk[q*3+t]=A.m[t]*wa+Bq.m[t]*wb+Cq.m[t]*wc;}}
      own2.forEach((o,i)=>{const r=uniq.length+i,k=o[1];msk[o[0]*3]=msk[o[0]*3]*(1-k)+m.getX(r)*k;msk[o[0]*3+1]=msk[o[0]*3+1]*(1-k)+m.getY(r)*k;msk[o[0]*3+2]=msk[o[0]*3+2]*(1-k)+m.getZ(r)*k;});}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    if(LAND.on)geo.setAttribute('aMask',new THREE.Float32BufferAttribute(msk,3));geo.setIndex(idx);geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,terrainMat);mesh.position.set(D.x,0,D.z);mesh.receiveShadow=true;mesh.name='falls laid ground';
    const h=(x,z)=>{const [lx,lz]=Lc(x,z),P=S.patch;return lx>=P.x0&&lx<=P.x1&&lz>=P.z0&&lz<=P.z1?S.carve(lx,lz)+D.y0:meshH(x,z);};
    return {h,mesh,cells:cells.size,carved:carved.size,tris:idx.length/3};}
  // S1800 (card F8; Michael's A on #333, "broken, as drawn", and his A on #1072, "fit the arcade to the land") — Aurenne's ruined aqueducts
  // (PKIT.places.aqueduct, places.js's aurenneAqueduct): an arcade across a river's valley, one tier where it is under 12 m deep and two where
  // deeper. One Aurenne cell in three keeps one, by its own stream (aqueduct:<cell>), so no other draw of the cell moves. Read by place
  // (withPlace over the cell's middle, the bare land, rawH), from the cell's own routed rivers (never a navigable one or a delta's arm): every
  // 20 m along each, 150 m inside the cell, the line square to the stream; the channel's walk is at the lower of the two shoulders (the
  // highest ground 15 to 75 m out each side), and the arcade runs from where the ground comes up to it on one side to the other. Kept:
  // 36 to 130 m long, 7 m or more deep from the walk to the stream's bed, the walk 3 m or more over the sea, 18 m or more of the line 6 m
  // under the walk (where an arch opens); its ends and middle 60 m off every pad, 80 m off every door, 40 m off the line of every road, 40 m
  // off every lake's rim and 150 m off the cell's grotto. A line deep enough for two tiers (12 m) wins, then the one with the most ground low enough for arches, then the deepest. Unnamed, unmarked: found by looking. -> {id, x, z, ry, y, x0, x1, depth, cell} or null, kept on the cell (c._aq)
  const AQ_ODDS=1/3,AQ_LOW=6,AQ_ARCHES=18; /* the ground an arch opens over (6 m under the walk) and how much of the line must lie that low: two bays and more */
  function aqueductAt(c){
    if(c._aq!==undefined)return c._aq;c._aq=null;
    if(c.type==='sea'||c.home||window.OG_LOOK!=='new'||window.OG_KIT_TOWNS===false||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.aqueduct)return null;
    if(nationKeyOf(c.i,c.j)!=='aurenne')return null;
    const k=cellKey(c.i,c.j),r=PKIT.stream('aqueduct:'+k);if(r()>=AQ_ODDS)return null;
    const byId={};for(const t of c.sites)byId[t.id]=t;const lakes=[];for(let j=c.j-1;j<=c.j+1;j++)for(let i=c.i-1;i<=c.i+1;i++){const n=getCell(i,j);if(n&&n.lakes)lakes.push(...n.lakes);}
    const segD=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
    const grotto=seaGrotto(c);let best=null;
    withPlace(c.ox+SIZE/2,c.oz+SIZE/2,()=>{for(const rv of c.rivers){if(rv.nav||rv.arm)continue;const P=rv.pts;
      for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L,nx=-tz,nz=tx;
        for(let s=0;s<L;s+=20){const x=a[0]+tx*s,z=a[1]+tz*s;if(x<c.ox+150||x>c.ox+SIZE-150||z<c.oz+150||z>c.oz+SIZE-150)continue;
          const pr=[];for(let u=-90;u<=90;u++)pr.push(rawH(x+nx*u,z+nz*u));const at=u=>pr[u+90];let mL=-1e9,mR=-1e9;for(let u=15;u<=75;u++){mL=Math.max(mL,at(-u));mR=Math.max(mR,at(u));}
          const W=Math.min(mL,mR);let xl=-15,xr=15;while(xl>-90&&at(xl)<W)xl--;while(xr<90&&at(xr)<W)xr++;
          let lo=1e9,ud=0,low=0;for(let u=xl;u<=xr;u++){if(at(u)<lo){lo=at(u);ud=u;}if(at(u)<=W-AQ_LOW)low++;}const D=W-lo,span=xr-xl;
          if(span<36||span>130||D<7||W<3||low<AQ_ARCHES)continue;const rank=[D>=12?1:0,low,D];if(best&&(rank[0]<best.rank[0]||(rank[0]===best.rank[0]&&(rank[1]<best.rank[1]||(rank[1]===best.rank[1]&&rank[2]<=best.rank[2])))))continue;
          const pts=[xl,(xl+xr)/2,xr].map(u=>[x+nx*u,z+nz*u]);
          if(pts.some(([qx,qz])=>c.sites.some(t=>Math.hypot(t.x-qx,t.z-qz)<(t.pad||0)+60)||c.doors.some(e=>Math.hypot(e.x-qx,e.z-qz)<80)||lakes.some(l=>Math.hypot(l.x-qx,l.z-qz)<(l.r||60)+40)||(grotto&&Math.hypot(grotto.x-qx,grotto.z-qz)<150)))continue;
          if(c.roadDefs.some(d=>byId[d.a]&&byId[d.b]&&pts.some(([qx,qz])=>segD(qx,qz,byId[d.a],byId[d.b])<40)))continue;
          best={id:`aq_${k.replace(',','_')}`,x:+x.toFixed(2),z:+z.toFixed(2),ry:+Math.atan2(-nz,nx).toFixed(4),y:+W.toFixed(2),x0:xl,x1:xr,deep:ud,depth:+D.toFixed(2),low,rank,cell:k};}}}});
    if(best)delete best.rank;c._aq=best;return c._aq;}
  // the line kept clear of the scatter (the cell's first step, so the chunks are built without trees or rocks in the arcade): stamps that only
  // clear (noFlat, so the land keeps its own lie) every 8 m along it, 6 m round
  function aqueductStamps(c,k){const C=aqueductAt(c);if(!C)return [];const co=Math.cos(C.ry),s_=Math.sin(C.ry),out=[];
    for(let u=C.x0-4;u<=C.x1+4.01;u+=8)out.push(addStamp({id:`${C.id}_clear${out.length}`,kind:'door',noFlat:true,x:C.x+u*co,z:C.z-u*s_,r:6,blend:2,y:0,cell:k}));return out;}
  // the arcade laid to the drawn ground (meshH): the lowest of it across the arcade's width at each metre, under the walk; its solids
  function placeAqueduct(c,k){const C=aqueductAt(c);if(!C)return null;const co=Math.cos(C.ry),s_=Math.sin(C.ry),W=(u,v)=>[C.x+u*co+v*s_,C.z-u*s_+v*co];
    const G=new Map(),ground=u=>{const q=Math.round(u*2)/2;let h=G.get(q);if(h===undefined){h=1e9;for(const v of [-1.5,0,1.5])h=Math.min(h,meshH(...W(q,v)));h-=C.y;G.set(q,h);}return h;},groundAt=(u,v)=>meshH(...W(u,v))-C.y;
    const M=PKIT.places.aqueduct({key:C.id,x0:C.x0,x1:C.x1,deep:C.deep,ground,groundAt});
    /* S1932 — near, the arcade as drawn; from AQ_LOD m past half its reach (houseLod's rule: HOUSE_LOD.near, less half the reach), its far copy in one draw */
    const F=M.far.map(([fg,col])=>[fg,new THREE.Matrix4(),new THREE.Color(col)]),lo=new THREE.Mesh(mergeGeos(F),VC_MAT);F.forEach(([fg])=>fg.dispose());lo.name='aqueduct far';lo.castShadow=true;lo.receiveShadow=true;
    const LD=new THREE.LOD(),reach=Math.max(-C.x0,C.x1);LD.name='aqueduct lod';LD.position.set(C.x,C.y,C.z);LD.rotation.y=C.ry;M.group.name='aqueduct';LD.addLevel(M.group,0);LD.addLevel(lo,AQ_LOD+reach/2,.05);sc.add(LD);
    /* S1927 — over a run of the channel a solid's top is the channel's bed (C.y): walked from the bed you pass over the arcade */
    const onRun=x=>M.channel.runs.some(([a,b])=>x>=a-.01&&x<=b+.01);
    for(const b of M.sol){const [cx,cz]=W(b.x,b.z);STATIC_SOL.push({cx,cz,rx:b.w/2,rz:b.d/2,c:Math.cos(C.ry+b.ry),s:Math.sin(C.ry+b.ry),h:b.h,aqueduct:true,...(onRun(b.x)?{top:C.y}:{})});}
    aqWalkDrop(C.id);C.walks=M.channel.runs.map(([a,b],i)=>aqWalk(C,co,s_,a,b,M.channel.w,i));C.walks.forEach(P=>{ZONES.world.platforms.push(P);AQ_WALKS.push(P);});
    C.tris=M.tris;C.draws=M.draws;C.two=M.two;C.bays=M.bays;C.piers=M.piers;C.gap=M.gap;C.arch=M.arch;C.sol=M.sol.length;C.group=M.group;C.lod=LD;C.far=lo;C.farTris=M.farTris;C.farAt=+(AQ_LOD+reach/2).toFixed(1);
    return M.group;}
  // S1927 — the channel walked (OG-121, OG-124; places.js's aurenneAqueduct is "the walk from the west terrace", #333 A): each unbroken run of
  // it a world platform at its bed, the channel's inner width plus its walls (the bed's height under a foot that strays into a wall, never
  // the ground 5 to 16 m under it). It holds a point whose drawn ground lies within 0.6 m under the bed (the ends, where the hill comes up
  // to it), or the player's own spot while their feet are within 0.6 m of the bed; so nothing under an arch is lifted onto it, and a foe
  // never climbs onto it but from the hill. At the bed's level the walls either side block (aqWalkBlocks, read by solidAt with a height);
  // a run's ragged end over the breach is open, a drop to the ground or the string course. Tagged aqueduct:<id>, dropped with its cell.
  const AQ_WALL=1.05; /* the walls' copings over the bed */
  const AQ_LOD=70; /* S1932 — HOUSE_LOD.near: the far copy from 70 m past half the arcade's reach */
  function aqWalk(C,co,s,u0,u1,cw,i){const hw=cw/2+.55,xs=[],zs=[];
    for(const u of [u0,u1])for(const v of [-hw,hw]){xs.push(C.x+u*co+v*s);zs.push(C.z-u*s+v*co);}
    return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y:C.y,aqueduct:C.id,run:i,u0,u1,cw,hw,X:C.x,Z:C.z,co,s,
      local(wx,wz){const dx=wx-this.X,dz=wz-this.Z;return [dx*this.co-dz*this.s,dx*this.s+dz*this.co];},
      inside(wx,wz){const [u,v]=this.local(wx,wz);if(u<this.u0||u>this.u1||Math.abs(v)>this.hw)return false;
        if(wx===px&&wz===pz&&jumpY>=this.y-.6)return true;return meshH(wx,wz)>=this.y-.6;}};}
  function aqWalkBlocks(x,z,y,R){for(const P of AQ_WALKS){if(y<P.y-STEP_UP||y>=P.y+AQ_WALL-STEP_UP)continue;const [u,v]=P.local(x,z);
      if(u<P.u0-R||u>P.u1+R||Math.abs(v)>P.hw+R)continue;if(Math.abs(v)>P.cw/2-R)return true;}return false;}
  function aqWalkDrop(id){for(const L of [ZONES.world.platforms,AQ_WALKS])for(let i=L.length-1;i>=0;i--)if(L[i].aqueduct===id)L.splice(i,1);}
  function rebuildRoadGrid(){
    RSEG.length=0;RGRID.clear();ROAD_DEFS.length=0;
    ROADS.forEach(road=>{ROAD_DEFS.push(road.def);indexRoad(road);});
  }
  function indexRoad(road){
    const pts=road.pts;
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1];
      const seg={ax:a.x,az:a.z,bx:b.x,bz:b.z,ay:a.y,by:b.y,len2:(b.x-a.x)**2+(b.z-a.z)**2,road,tr:a.fy!=null&&b.fy!=null}; /* S2810 — tr: a switchback's, its bed blended narrow (roadBlendOf) */
      const idx=RSEG.push(seg)-1;
      const x0=Math.min(a.x,b.x)-RREACH,x1=Math.max(a.x,b.x)+RREACH,z0=Math.min(a.z,b.z)-RREACH,z1=Math.max(a.z,b.z)+RREACH;
      for(let cz=Math.floor(z0/RCELL);cz<=Math.floor(z1/RCELL);cz++)for(let cx=Math.floor(x0/RCELL);cx<=Math.floor(x1/RCELL);cx++){
        const id=(cx+1)*4096+(cz+1);let arr=RGRID.get(id);if(!arr){arr=[];RGRID.set(id,arr);}arr.push(idx);}
    }
  }
  function registerRoad(def,pts){
    {
      // heights: baseH smoothed over ±5 samples (~30u each way)
      const raw=pts.map(p=>baseH(p.x,p.z));
      for(let i=0;i<pts.length;i++){
        let acc=0,w=0;
        for(let k=-5;k<=5;k++){const j=i+k;if(j<0||j>=raw.length)continue;const wt=6-Math.abs(k);acc+=raw[j]*wt;w+=wt;}
        pts[i].y=Math.max(SEA_Y+.6,acc/w);
        if(pts[i].fy!=null){pts[i].y=pts[i].fy;continue;} /* S2810 — a switchback's point keeps its graded height (terrRoute) */
        // inside a site pad the bed is the pad — no smoothed-in dip from outside
        const st=stampAt(pts[i].x,pts[i].z);
        if(st&&st.kind==='site'&&!st.terr){const d=Math.hypot(pts[i].x-st.x,pts[i].z-st.z);const t=1-sstep(st.r-14,st.r,d);pts[i].y=pts[i].y*(1-t)+st.y*t;}
      }
      const road={def,pts};
      ROADS.push(road);indexRoad(road);
      return road;
    }
  }
  // Spur paths from each fort's gate to the nearest point on its road.
  // v80 S134 — a stone bridge where a road crosses a river: a deck above the ford, parapets, piers; a named place on the map
  // S248 — a stone bridge in one vertex-coloured mesh, along local z, the deck's top at .22 where the old deck's was .25
  // and its width, rails and piers where they were (the collision is unchanged). The side's profile is extruded across
  // the bridge with the arches cut out of it, so the piers, spandrels and barrel vaults are one solid; a ring of arch
  // stones stands proud on each face, the piers get pointed cutwaters up- and downstream, a string course runs under
  // the rails, the deck is paved in setts, and the rails are two courses of blocks on a mortar core with a coping and
  // a post at each end. drop: from the deck down to the river bed.
  // S2281 (#1587 B, the road's one look session: the broken span) — down: the pier nearest the middle has gone and both arches it
  // carried with it. Each side keeps a stub of its arch (a tenth to a fifth of the vault from the springing) under a ragged break up to
  // the deck; the setts, rails and coping end raggedly over the gap; the pier is a stump to the water, and the fallen stone lies about it on
  // the bed, two slabs of the deck among it, tilted. geo.userData.gap is the gap at the deck in local z (z0 < z1), what the ground reads.
  function bridgeGeo(len,drop,seed,down){const r=pRng(seed>>>0),P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.06:j});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+r()*a*2).getHex();
    const W=2.6,top=.22,crown=-.6,yb=-drop+.15,piers=Math.max(1,Math.round(len/9)),pz=[];for(let q=0;q<piers;q++)pz.push(-len/2+len*(q+.5)/piers);
    const spans=[];const edges=[-len/2+2,...pz.flatMap(z=>[z-1.1,z+1.1]),len/2-2];for(let q=0;q<edges.length;q+=2){const z0=edges[q],z1=edges[q+1],sp=z1-z0;if(sp<2)continue;
      const ys=Math.max(yb+.4,crown-sp/2),h=Math.max(.3,Math.min(sp/2,crown-ys)),R=(sp*sp/4+h*h)/(2*h);spans.push({z0,z1,ys,h,R,zc:(z0+z1)/2,yc:ys+h-R,al:Math.asin(Math.min(1,sp/2/R))});}
    const arcPath=(h,a,t0,t1,N)=>{for(let i=1;i<N;i++){const t=t0+(t1-t0)*i/N;h.lineTo(a.zc+a.R*Math.cos(t),a.yc+a.R*Math.sin(t));}};
    let gone=null; // the fallen pier (profile u), its two spans, how much of each vault stands (fL, fR), and the break's ends at the deck (uL < uR)
    if(down){let pk=0;for(let q=1;q<pz.length;q++)if(Math.abs(pz[q])<Math.abs(pz[pk]))pk=q;const p=pz[pk];
      const sL=spans.find(a=>Math.abs(a.z1-(p-1.1))<1e-6)||null,sR=spans.find(a=>Math.abs(a.z0-(p+1.1))<1e-6)||null;
      const fL=.1+r()*.1,fR=.1+r()*.1;const end=(a,f,s)=>{if(!a)return {u:p-s*1.1,y:yb};const t=s<0?Math.PI/2+a.al-2*a.al*f:Math.PI/2-a.al+2*a.al*f;return {u:a.zc+a.R*Math.cos(t),y:a.yc+a.R*Math.sin(t)};};
      const eL=end(sL,fL,-1),eR=end(sR,fR,1);gone={p,sL,sR,fL,fR,eL,eR,uL:eL.u+.25+r()*.5,uR:eR.u-.25-r()*.5};}
    const body=(sh)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:W*2,bevelEnabled:false,curveSegments:4});g.translate(0,0,-W);add(g,0x8a8078,0,0,0,0,Math.PI/2,0,.02);};
    const holeOf=a=>{const h=new THREE.Path();h.moveTo(a.z0,yb);h.lineTo(a.z1,yb);h.lineTo(a.z1,a.ys);arcPath(h,a,Math.PI/2-a.al,Math.PI/2+a.al,14);h.lineTo(a.z0,a.ys);h.lineTo(a.z0,yb);return h;};
    if(!gone){const sh=new THREE.Shape();sh.moveTo(-len/2,-drop);sh.lineTo(len/2,-drop);sh.lineTo(len/2,top);sh.lineTo(-len/2,top);sh.lineTo(-len/2,-drop);
      for(const a of spans)sh.holes.push(holeOf(a));body(sh);}
    else{const G=gone;
      // the ragged break from the vault's stub up to the deck: three teeth between the stub's end and the deck's
      const teeth=(sh,a,b)=>{for(let i=1;i<4;i++){const t=i/4,o=(i%2?.35:-.25)*(.5+r());sh.lineTo(a.u+(b.u-a.u)*t+o,a.y+(b.y-a.y)*t+(r()-.5)*.3);}};
      const L=new THREE.Shape(),aL=G.sL;L.moveTo(-len/2,-drop);
      if(aL){L.lineTo(aL.z0,-drop);L.lineTo(aL.z0,aL.ys);arcPath(L,aL,Math.PI/2+aL.al,Math.PI/2+aL.al-2*aL.al*G.fL,6);}else L.lineTo(G.p-1.1,-drop);
      L.lineTo(G.eL.u,G.eL.y);teeth(L,G.eL,{u:G.uL,y:top});L.lineTo(G.uL,top);L.lineTo(-len/2,top);L.lineTo(-len/2,-drop);
      for(const a of spans)if(a.z1<=(aL?aL.z0:G.p-1.1)+1e-6)L.holes.push(holeOf(a));body(L);
      const Rr=new THREE.Shape(),aR=G.sR;Rr.moveTo(len/2,-drop);Rr.lineTo(len/2,top);Rr.lineTo(G.uR,top);teeth(Rr,{u:G.uR,y:top},G.eR);Rr.lineTo(G.eR.u,G.eR.y);
      if(aR){arcPath(Rr,aR,Math.PI/2-aR.al+2*aR.al*G.fR,Math.PI/2-aR.al,6);Rr.lineTo(aR.z1,aR.ys);Rr.lineTo(aR.z1,-drop);}else Rr.lineTo(G.p+1.1,-drop);
      Rr.lineTo(len/2,-drop);for(const a of spans)if(a.z0>=(aR?aR.z1:G.p+1.1)-1e-6)Rr.holes.push(holeOf(a));body(Rr);}
    // in local z (minus the profile's u) the gap at the deck runs from zg0 to zg1; a piece over it is left out, its edge ragged by j
    const zg0=gone?-gone.uR:0,zg1=gone?-gone.uL:0,over=(z0,z1,j)=>!!gone&&z1>zg0-j&&z0<zg1+j;
    // the arch stones: a ring on each face, the keystone a little larger (local z is minus the profile's u); a fallen vault keeps its stub's
    for(const a of spans){const N=Math.max(7,Math.round(a.R*2*a.al/.55));for(let i=0;i<N;i++){const t=Math.PI/2+a.al-2*a.al*(i+.5)/N,rr=a.R+.22,key=i===(N>>1);
      if(gone&&((a===gone.sL&&(i+.5)/N>gone.fL)||(a===gone.sR&&(i+.5)/N<1-gone.fR)))continue;
      const L=a.R*2*a.al/N-.05;for(const sx of [-1,1])add(new THREE.BoxGeometry(.14,key?.56:.44,L),vary(0x9a9084,.08),sx*(W+.05),a.yc+rr*Math.sin(t)+(key?.04:0),-(a.zc+rr*Math.cos(t)),t-Math.PI/2,0,0,.04);}}
    // cutwaters, pointed up- and downstream, to the arches' springing, capped with a stone pyramid
    const yCut=Math.min(...spans.map(a=>a.ys),crown-.4),ch=yCut+drop;
    if(ch>.3)for(const z of pz){if(gone&&z===gone.p)continue;for(const sx of [-1,1]){const rr=1.27;add(new THREE.CylinderGeometry(rr,rr,ch,3),0x6e675e,sx*(W+rr*.5-.02),-drop+ch/2,-z,0,sx*Math.PI/2,0,.08);add(SK.cone(rr,.9,3),0x7a7268,sx*(W+rr*.5-.02),yCut+.45,-z,0,sx*Math.PI/2,0,.06);}}
    // a string course under the rails, the deck paved in rows of slabs laid broken-joint
    const runs=gone?[[-len/2,zg0],[zg1,len/2]]:[[-len/2,len/2]];
    for(const sx of [-1,1])for(const [z0,z1] of runs)add(SK.rbox(.24,.18,z1-z0,.05,1),0x7a7268,sx*(W-.02),.04,(z0+z1)/2,0,0,0,.05);
    for(let z=-len/2+.45;z<len/2-.3;z+=.9){let x=-2.15;while(x<2.1){const w=Math.min(2.15-x,.9+r()*.9);if(w>.2&&!(gone&&over(z-.42,z+.42,r()*.5)))add(new THREE.BoxGeometry(w-.05,.06,.84),vary(0x736c62,.12),x+w/2,top+.03,z,0,0,0,.05);x+=w;}}
    // the rails: a mortar core, two courses of blocks laid broken-joint, a coping, a post at each end
    for(const sx of [-1,1]){const x=sx*2.45;for(const [z0,z1] of runs){const a=Math.max(z0,-len/2+.3)+(gone&&z0>-len/2?.3:0),b=Math.min(z1,len/2-.3)-(gone&&z1<len/2?.3:0);if(b-a>.1)add(new THREE.BoxGeometry(.26,.78,b-a),0x4e4940,x,top+.39,(a+b)/2,0,0,0,.03);}
      for(let c=0;c<2;c++){let z=-len/2+.6,L=c?.5+r()*.5:1.1+r()*.5;while(z<len/2-.65){L=Math.min(len/2-.6-z,L);if(!(gone&&over(z,z+L,c*.4+r()*.4)))add(new THREE.BoxGeometry(.34,.36,L-.05),vary(0x8e8478,.12),x,top+.2+c*.39,z+L/2,0,0,0,.05);z+=L;L=1.1+r()*.5;}}
      for(let z=-len/2+.6;z<len/2-.65;){const L=Math.min(len/2-.6-z,2.4);if(!(gone&&over(z,z+L,.6+r()*.5)))add(SK.rbox(.44,.14,L-.03,.05,1),vary(0xa0978a,.06),x,top+.86,z+L/2,0,0,0,.04);z+=L;}
      for(const e of [-1,1]){add(SK.rbox(.6,1.3,.6,.08,1),vary(0x8a8078,.06),x,top+.65,e*(len/2-.3),0,0,0,.05);add(SK.cone(.43,.35,4),0x9a9084,x,top+1.47,e*(len/2-.3),0,Math.PI/4,0,.04);}}
    if(gone){const zp=-gone.p,hS=Math.max(.6,drop*.55),zA=gone.sR?-gone.sR.z1:zp-1.1,zB=gone.sL?-gone.sL.z0:zp+1.1;
      // the pier's stump, broken off ragged, a cutwater's stub on each side; then the fallen stone heaped about it, highest by the pier
      add(new THREE.BoxGeometry(W*2-.2,hS,2.2),0x6e675e,0,-drop+hS/2,zp,0,0,0,.08);
      for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.7+r()*1.2,.3+r()*.5,.6+r()*.9),vary(0x7a7268,.1),(r()-.5)*(W*2-1),-drop+hS+.1,zp+(r()-.5)*1.4,(r()-.5)*.5,r()*3,(r()-.5)*.5,.06);
      for(const sx of [-1,1])add(new THREE.CylinderGeometry(1.27,1.27,hS*.7,3),0x6e675e,sx*(W+.6),-drop+hS*.35,zp,0,sx*Math.PI/2,0,.08);
      const n=14+Math.round(zB-zA);for(let i=0;i<n;i++){const z=zA+r()*(zB-zA),k=1-Math.min(1,Math.abs(z-zp)/((zB-zA)/2)),w=.4+r()*1.1;
        add(new THREE.BoxGeometry(w,.3+r()*.5,.4+r()*.9),vary(0x8a8078,.14),(r()-.5)*(W*2+3),-drop+.15+k*hS*.6*r(),z,(r()-.5)*1.2,r()*3,(r()-.5)*1.2,.06);}
      for(const e of [-1,1]){const z=zp+e*(1.6+r()*1.5);add(new THREE.BoxGeometry(W*1.5,.5,2.2+r()*.8),vary(0x736c62,.08),(r()-.5)*1.5,-drop+.6+r()*.4,z,e*(.35+r()*.25),(r()-.5)*.5,(r()-.5)*.4,.04);}}
    const geo=mergeParts(P);geo.userData.gap=gone?{z0:zg0,z1:zg1}:null;return geo;}
  // S803 — one name per place reaches the bridges (poinames, the producer's filing of 13 Oct): a bridge took its river's or its
  // road's name, and every border road is *the Border Road*, so five *Border Road Bridge*s stood in ten cells and two *Stanwater
  // Bridge*s in one. A name already held by a place in the world gives way to the nearest settlement's (*Dunmore Bridge*), then
  // to both (*Dunmore Stanwater Bridge*). The nearest settlement is read from the cell and its neighbours' data, not what loaded.
  function bridgeName(base,x,z,c){const held=new Set();for(const cc of CELLS.values())for(const t of cc.sites)if(t.name)held.add(t.name);if(!held.has(base))return base;
    let near=null,nd=1e18;for(let i=c.i-1;i<=c.i+1;i++)for(let j=c.j-1;j<=c.j+1;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const cc=getCell(i,j);
      for(const t of cc.sites){if(!['city','town','port','village','hamlet','outpost'].includes(t.kind)||!t.name)continue;const d=(t.x-x)**2+(t.z-z)**2;if(d<nd){nd=d;near=t;}}}
    if(!near)return base;const a=`${near.name} Bridge`;if(!held.has(a))return a;const b=`${near.name} ${base}`;return held.has(b)?base:b;}
  function buildBridges(c,k,L){const rivers=RIVERS.filter(rv=>rv.w);if(!rivers.length)return;const built=new Set();
    for(const rd of L.roads){if(!rd.pts||rd.pts.length<4)continue;
      for(const rv of rivers){let run=[];const runs=[];for(let i=0;i<rd.pts.length;i++){const p=rd.pts[i];riverSample(rv,0,rv.pts.length-2,p.x,p.z,_rs);if(_rs[0]<_rs[1]+(rv.ws?.4*(8+_rs[1]):0)+1.5)run.push(i);else if(run.length){runs.push(run);run=[];}}if(run.length)runs.push(run);
        for(const rn of runs){const i0=rn[0],i1=rn[rn.length-1];const a=rd.pts[Math.max(0,i0-1)],b=rd.pts[Math.min(rd.pts.length-1,i1+1)];const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;riverSample(rv,0,rv.pts.length-2,mx,mz,_rs);const bed=rv.depth!=null?rv.depth:rvDepth(_rs[1]); /* S432 — a routed piece's bed follows its width at the crossing */
        if(rn.length<2)continue;if(Math.min(...rn.map(i=>rd.pts[i].y))>bed+5)continue; /* on a bank, not a crossing */
          // S248 — a crossing already bridged in this pass is skipped; one bridged when the cell last loaded keeps its site
          // (the cell is cached with it) and is built again: the old test skipped it, so a reloaded cell lost its bridges
          const prev=c.sites.find(t=>t.kind==='bridge'&&Math.hypot(t.x-mx,t.z-mz)<40);if(prev&&built.has(prev))continue;
          const len=Math.hypot(b.x-a.x,b.z-a.z)+6;const ang=Math.atan2(b.x-a.x,b.z-a.z);const y=Math.max(a.y,b.y,SEA_Y+.9)+.25;
          // S248 — a stone arch bridge on the kit (it was a deck, two rails and piers as boxes); S2281 — built down when the world says so (bridgeIsDown)
          const id=prev?prev.id:`bridge_${k}_${c.sites.length}`,drop=y-bed+.05,seed=Math.round(mx)*31+Math.round(mz);
          const g=new THREE.Mesh(bridgeGeo(len,drop,seed,bridgeIsDown(id)),VC_MAT);g.position.set(mx,y,mz);g.rotation.y=ang;g.castShadow=true;g.receiveShadow=true;g.userData.bridge=true;g.userData.bridgeId=id;
          g.userData.span={len,drop,seed,ang,cell:k};sc.add(g);bridgeFit(g);
          if(prev){built.add(prev);continue;}const name=bridgeName(`${(rv.name||rd.def.via||'the river').replace(/^the /,'')} Bridge`,mx,mz,c);const site={id,name,kind:'bridge',x:mx,z:mz,pad:0,cell:k,bridge:{y,len,ang}};c.sites.push(site);SITES.push(site);SITE[site.id]=site;built.add(site);
        }}}}
  // S2281 (#1587 B: the broken span) — what a bridge's state asks of the look. The state is the systems builder's (the page's bridge
  // session: `worldState.bridges`, the world's, down and mended, by the site's id); the look reads it here and nowhere else, so the
  // record's shape can change in this one line. bridgeFit lays a bridge's rails (two solids, or four either side of a gap) and its
  // ground: a gap (BRIDGE_GAPS, read by worldH) takes the road's causeway out from under the fallen span, so the ground there is the
  // river's bed and you fall from the break into the water; the chunks under it take their heights again and their road strips are
  // laid again (a strip follows worldH). bridgeRedraw(id) builds a loaded bridge again from the state, after the systems builder's
  // action has changed it; a bridge not loaded is built from the state when its cell loads.
  function bridgeIsDown(id){return typeof bridgeDownId==='function'&&!!bridgeDownId(id);} /* S2283 — the systems builder's roll (bridgeDownId, 87): the week's fall, a mend, or a hand's `down` */
  function bridgeFit(g){const id=g.userData.bridgeId,S=g.userData.span,ang=S.ang,len=S.len,mx=g.position.x,mz=g.position.z,s_=Math.sin(ang),c_=Math.cos(ang);
    const gap=g.geometry.userData.gap,runs=gap?[[-len/2,gap.z0],[gap.z1,len/2]]:[[-len/2,len/2]];
    // S2288 — the rails are rewritten in place, not spliced out: a cell loading now tags its solids by their index from where it began
    // (solStart), so a splice under it would shift them. A rail no longer wanted (mended, four to two) is emptied and lets go of its bridge.
    const had_=STATIC_SOL.filter(q=>q.bridge===id),want=[];
    for(const sx of [-1,1])for(const [a,b] of runs){const u=(a+b)/2;want.push({cx:mx+c_*sx*2.45+s_*u,cz:mz-s_*sx*2.45+c_*u,rx:.2,rz:(b-a)/2,c:c_,s:s_,cell:S.cell,bridge:id});}
    want.forEach((q,i)=>{if(had_[i])Object.assign(had_[i],q);else STATIC_SOL.push(q);});for(let i=want.length;i<had_.length;i++)Object.assign(had_[i],{rx:-1,rz:-1,bridge:null});solIdxDirty();
    bridgeWalkDrop(id);for(const [a,b] of runs)ZONES.world.platforms.push(bridgeWalk(id,S.cell,mx,mz,g.position.y+BRIDGE_SETTS,s_,c_,a,b,len));
    const had=BRIDGE_GAPS.has(id);if(gap)BRIDGE_GAPS.set(id,{x:mx,z:mz,s:s_,c:c_,z0:gap.z0,z1:gap.z1});else BRIDGE_GAPS.delete(id);
    if(gap||had)bridgeGround(mx,mz,len/2+ROAD_BLEND+2);}
  // S2288 — the deck you walk. The ground under a bridge is the road's causeway, 0.5 to 0.8 m under the setts (12 m at a deep
  // crossing), so you walked through the deck with the rails at your chest. Each run of the deck (one, or two either side of a gap) is
  // a platform of the world's, as an aqueduct's channel is, its top the setts' (BRIDGE_SETTS over the mesh's origin) between the rails.
  // The road meets the deck's ends at its own height, so the last BRIDGE_RAMP metres of each end ramp from the ground under you up to
  // the setts; where a bank stands over the deck's end the ground wins. You take the deck from its ends only: the player when the feet
  // are within 0.6 of its top, anyone else when the ground is (as the aqueduct's walk), so a swimmer under the arches stays in the water.
  // top(x,z) is the deck's height at a point of the run whoever stands there (S2290: the road's walkers, caravans and coaches, roadY in 87).
  const BRIDGE_SETTS=.28,BRIDGE_RAMP=2.5,BRIDGE_HW=2.25;
  function bridgeWalk(id,cell,X,Z,y,s,c,u0,u1,len){const hw=BRIDGE_HW,xs=[],zs=[];for(const u of [u0,u1])for(const v of [-hw,hw]){xs.push(X+u*s+v*c);zs.push(Z+u*c-v*s);}
    return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y,deck:y,bridge:id,cell,
      top(wx,wz){const dx=wx-X,dz=wz-Z,u=dx*s+dz*c,v=dx*c-dz*s;if(u<u0||u>u1||Math.abs(v)>hw)return null;
        const e=len/2-Math.abs(u),gr=meshH(wx,wz),yy=e<BRIDGE_RAMP?gr+(this.deck-gr)*Math.max(0,e)/BRIDGE_RAMP:this.deck;return gr>yy?null:yy;},
      inside(wx,wz){const yy=this.top(wx,wz);if(yy==null)return false;this.y=yy;
        if(wx===px&&wz===pz)return jumpY>=yy-.6;return meshH(wx,wz)>=yy-.6;}};}
  function bridgeWalkDrop(id,cell){const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].bridge&&(id!=null?P[i].bridge===id:P[i].cell===cell))P.splice(i,1);}
  function bridgeGround(x,z,R){for(const ch of chunks.values()){const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK;if(x+R<x0||x-R>x0+CHUNK||z+R<z0||z-R>z0+CHUNK)continue;refreshChunkTerrain(ch);
    for(const o of [...ch.group.children])if(o.userData.ribbon){ch.group.remove(o);o.geometry.dispose();}buildRoadRibbons(ch.cx,ch.cz,ch.group);}}
  function bridgeRedraw(id){const g=sc.children.find(o=>o.userData.bridgeId===id);if(!g)return false;const S=g.userData.span,old=g.geometry;
    g.geometry=bridgeGeo(S.len,S.drop,S.seed,bridgeIsDown(id));old.dispose();bridgeFit(g);return true;}
  function addFortSpurs(){}
  function addFortSpur(e,cellK){
    {
      const p=dungeonWorldPos[e.seed];if(!p)return;const gx=p.x,gz=p.z+33; // just outside the compound gate
      let best=null,bd=1e9;
      for(const r of ROADS){if(r.def.via==='spur'||r.def.via==='quay')continue;for(const q of r.pts){const d=Math.hypot(q.x-gx,q.z-gz);if(d<bd){bd=d;best=q;}}}
      if(!best)return;
      const n=Math.max(2,Math.round(bd/6));const pts=[];
      for(let i=0;i<=n;i++){const t=i/n;pts.push({x:gx+(best.x-gx)*t,z:gz+(best.z-gz)*t});}
      const rd=registerRoad({a:'door_'+e.seed,b:'road',via:'spur'},pts);if(rd){rd.cell=cellK;const L=LOADED.get(cellK);if(L)L.roads.push(rd);}
    }
  }
  // S618 — a port's lane: from the town's ring (the perimeter lane, pad-8 out) straight down to the quay head, graded evenly
  // from the pad's height to the quay's, so it cuts through a rise rather than climbing it (Portclare's quay lies under a
  // 13-unit ridge). Its own def, not the site's: the site's roads (sieges, road jobs, the coaches) never find it.
  function addQuayLane(t){const A=t.quayLane.a,B=t.quayLane.b,L=Math.hypot(B.x-A.x,B.z-A.z);if(L<3)return null;
    const ya=baseH(A.x,A.z),yb=Math.max(SEA_Y+.6,baseH(B.x,B.z)),n=Math.max(2,Math.round(L/3)),pts=[];
    for(let i=0;i<=n;i++){const u=i/n;pts.push({x:A.x+(B.x-A.x)*u,z:A.z+(B.z-A.z)*u,y:ya+(yb-ya)*u});}
    const road={def:{a:'quay_'+t.id,b:'road',via:'quay'},pts};ROADS.push(road);indexRoad(road);return road;}
  // S1938 (card F8, #1096 A; owed since S1828) — a lane from each of a trade tunnel's portals to its road. It leaves 4 m before the throat
  // straight out of the hill and bends (a quadratic curve, its handle 6 to 14 m out) to a point on the cell's roads, in points about 3 m
  // apart. The road runs beside the ridge, often level with a portal or behind it, so the nearest point would take the lane back over the
  // outcrop and the hill: every point of the roads within 100 m (every 4 m along them) is tried, and a line that passes behind either
  // portal's face within 10.5 m of its outcrop's middle is refused. Its bed holds the pad's height for 6 m and then climbs evenly to the
  // road's bed, cut into the ground or built up over it as the road's own bed is; of the lines left, the one whose length, grade over 1 in
  // 12 and deepest cut or fill cost least is taken (TL_GRADE, TL_CUT). A spur's def (via 'spur', with tunnel and end), so the coaches, the
  // camps and the night's roads never take it. -> the lanes (C.lanes)
  const TL_GRADE=25,TL_CUT=1.5;
  function addTunnelLanes(c,k,L){const C=tunnelAt(c);if(!C)return [];const out=[];
    const roads=L.roads.filter(rd=>rd.def&&rd.def.via!=='spur'&&rd.def.via!=='quay'&&rd.pts&&rd.pts.length>1);if(!roads.length)return out;
    const ends=[[C.x,C.z,C.ry,'a'],[C.x1,C.z1,C.ry1,'b']],behind=(x,z)=>ends.some(([ex,ez,ery])=>{const s=Math.sin(ery),co=Math.cos(ery),dx=x-ex,dz=z-ez,u=dx*co-dz*s,v=dx*s+dz*co;return v<2&&Math.hypot(u,v+5.4)<10.5;});
    for(const [x,z,ry,e] of ends){const s=Math.sin(ry),co=Math.cos(ry),x0=x+s*4,z0=z+co*4,pad=baseH(x+s*1.5,z+co*1.5);
      const cand=[];for(const rd of roads){const P=rd.pts;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],sl=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(sl/4));
        for(let j=0;j<n;j++){const t=j/n,q={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y+(b.y-a.y)*t};const d=Math.hypot(q.x-x0,q.z-z0);if(d>=6&&d<=100)cand.push(q);}}}
      let best=null;
      for(const q of cand){const d=Math.hypot(q.x-x0,q.z-z0),h=Math.max(6,Math.min(14,d*.45)),hx=x0+s*h,hz=z0+co*h,n=Math.max(3,Math.round(d/3)),pts=[];let len=0,ok=true;
        for(let i=0;i<=n;i++){const u=i/n,w0=(1-u)*(1-u),w1=2*u*(1-u),w2=u*u,p={x:w0*x0+w1*hx+w2*q.x,z:w0*z0+w1*hz+w2*q.z};if(i&&behind(p.x,p.z)){ok=false;break;}if(i)len+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);p.s=len;pts.push(p);}
        if(!ok)continue;const run=Math.max(1,len-6),grade=Math.abs(q.y-pad)/run;if(best&&len>=best.cost)continue;let cut=0;
        for(const p of pts){p.y=p.s<=6?pad:pad+(q.y-pad)*(p.s-6)/run;cut=Math.max(cut,Math.abs(baseH(p.x,p.z)-p.y));}
        const cost=len+TL_GRADE*Math.max(0,grade-1/12)*len+TL_CUT*cut;if(!best||cost<best.cost)best={cost,pts,len,grade,cut};}
      if(!best)continue;const pts=best.pts.map(p=>({x:p.x,z:p.z,y:Math.max(SEA_Y+.6,p.y)}));
      const road={def:{a:`${C.id}_${e}`,b:'road',via:'spur',tunnel:C.id,end:e},pts,cell:k,len:+best.len.toFixed(1),grade:+best.grade.toFixed(3),cut:+best.cut.toFixed(2)};ROADS.push(road);indexRoad(road);out.push(road);}
    C.lanes=out;if(out.length)laneChunks(out);return out;}
  // a lane laid after the chunks round it were built: their ground, the new look's mask and their road ribbon are made again under it
  // (the ribbon's old geometry dropped from the snow's list by losing its colour)
  function laneChunks(lanes){const reach=ROAD_HALF+ROAD_BLEND;
    for(const ch of chunks.values()){const x0=ch.cx*CHUNK-reach,z0=ch.cz*CHUNK-reach,x1=x0+CHUNK+2*reach,z1=z0+CHUNK+2*reach;
      if(!lanes.some(rd=>rd.pts.some(p=>p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1)))continue;refreshChunkTerrain(ch);
      for(const o of ch.group.children.filter(o=>o.userData.ribbon)){ch.group.remove(o);o.geometry.dispose();o.geometry.deleteAttribute('color');}buildRoadRibbons(ch.cx,ch.cz,ch.group);}}
  // S744 — Michael's A on #236: where a port's lane cuts deeper than 1.2 into the ground (the ground 8 out over the lane), a
  // dry-stone retaining wall stands at the foot of each bank: coursed grey stone in courses of about .35, a tone a stone, broken
  // joint course on course, the face battered back 1 in 5, a cap of flat stones, at most 2.6 over the lane. Behind the cap a
  // strip of turf in the ground's own colour runs back 3.5 to the drawn bank, so the bank sits on the wall rather than dipping
  // behind it. One mesh on VC_MAT, built with the lane in its cell; solid along its foot (posts of .45 every 1.2).
  const QW_DEEP=1.2,QW_MAX=2.6,QW_OFF=ROAD_HALF+.3;
  function quayWallGeo(rd){const P=rd.pts,A=P[0],B=P[P.length-1],L=Math.hypot(B.x-A.x,B.z-A.z);if(L<3)return null;
    const dx=(B.x-A.x)/L,dz=(B.z-A.z)/L,yAt=s=>A.y+(B.y-A.y)*s/L,pos=[],col=[],sol=[],_c=new THREE.Color();
    const stone=[0x857d70,0x7c7468,0x8a8275,0x77706a],capC=new THREE.Color(0x6a6458),capT=new THREE.Color(0x7a7366);
    const tri=(a,b,c,cl)=>{for(const q of [a,b,c]){pos.push(q[0],q[1],q[2]);col.push(cl.r,cl.g,cl.b);}};
    // a quad a→b→c→d, wound so its face looks along the cross product of a→b and a→d, or the other way when flip
    const quad=(a,b,c,d,cl,flip)=>{if(flip){tri(a,c,b,cl);tri(a,d,c,cl);}else{tri(a,b,c,cl);tri(a,c,d,cl);}};
    for(const sd of [1,-1]){const nx=dz*sd,nz=-dx*sd,fl=sd<0;let run=[];
      const at=(r,o,y)=>[r.x+nx*o,y,r.z+nz*o];
      const flush=()=>{if(run.length<2){run=[];return;}
        // the face: courses following the top, each laid in stones of .45–1.25 along, broken joint course on course
        const n=run.length-1,courses=Math.max(2,Math.round(run.reduce((a,r)=>a+r.top-r.y0,0)/run.length/.35));
        const R=f=>{const i=Math.min(n-1,Math.floor(f)),t=f-i,a=run[i],b=run[i+1];return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y0:a.y0+(b.y0-a.y0)*t,top:a.top+(b.top-a.top)*t};};
        const F=(r,u)=>{const y=r.y0+(r.top-r.y0)*u;return at(r,QW_OFF+(y-r.y0)*.2,y);};
        for(let c=0;c<courses;c++){const u0=c/courses,u1=(c+1)/courses;let f=0,j=0;
          while(f<n-1e-6){const h=((c*131+j*977+Math.round(run[0].x*7)+sd*53)*2654435761>>>0)%1000/1000,l=Math.min(n-f,j===0&&(c&1)?.5:.45+.8*h);
            const cl=_c.setHex(stone[(c*3+j)%4]).clone().multiplyScalar(.95+.09*(((h*1000)|0)%7)/6);const a=R(f),b=R(f+l);
            quad(F(a,u0),F(b,u0),F(b,u1),F(a,u1),cl,fl);f+=l;j++;}}
        for(let k=0;k+1<run.length;k++){const p=run[k],q=run[k+1];
          // the cap: a front lip, the top, the back
          const C=(r,o,y)=>at(r,QW_OFF+(r.top-r.y0)*.2+o,y);
          quad(C(p,-.12,p.top),C(q,-.12,q.top),C(q,-.12,q.top+.18),C(p,-.12,p.top+.18),capC,fl);
          quad(C(p,-.12,p.top+.18),C(q,-.12,q.top+.18),C(q,.55,q.top+.18),C(p,.55,p.top+.18),capT,fl);
          // the turf behind: from the cap's back edge to the drawn bank 3.5 further out, never below the cap
          const T=(r,o)=>{const a=C(r,o,0);a[1]=Math.max(r.top+.16,meshH(a[0],a[2])+.04);return a;};
          const gp=C(p,2,0),g0=groundColor(gp[0],gp[2],p.top,1,_c).clone();
          quad(C(p,.55,p.top+.16),C(q,.55,q.top+.16),T(q,4),T(p,4),g0,fl);}
        // the run's two ends: the coursed face turned back into the bank
        for(const [r,e] of [[run[0],-1],[run[run.length-1],1]]){const o0=QW_OFF,o1=QW_OFF+(r.top-r.y0)*.2+.55;
          const a=at(r,o0,r.y0),b=at(r,o1,r.y0),c=at(r,o1,r.top+.18),d=at(r,o0-.12,r.top+.18);quad(a,b,c,d,capC,(e>0)!==fl);}
        run=[];};
      for(let s=0;s<=L;s+=1){const x=A.x+dx*s,z=A.z+dz*s,y=yAt(s),hn=baseH(x+nx*8,z+nz*8);
        if(hn-y>QW_DEEP)run.push({x,z,y0:y-.15,top:Math.min(hn-.4,y+QW_MAX)});else flush();}
      flush();
      for(let s=0;s<=L;s+=1.2){const x=A.x+dx*s,z=A.z+dz*s,y=yAt(s);if(baseH(x+nx*8,z+nz*8)-y>QW_DEEP)sol.push({cx:x+nx*(QW_OFF+.2),cz:z+nz*(QW_OFF+.2),rx:.45,rz:.45});}}
    if(!pos.length)return null;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
    return {geo:g,sol};}
  function addQuayWalls(rd,k){const W=quayWallGeo(rd);if(!W)return null;const m=new THREE.Mesh(W.geo,VC_MAT);m.name='quaywall';m.castShadow=true;m.receiveShadow=true;m.userData.quayWall=true;sc.add(m);
    for(const s of W.sol){s.cell=k;STATIC_SOL.push(s);}rd.wall={mesh:m,tris:W.geo.attributes.position.count/3,sol:W.sol.length};return m;}
  // Nearest road within RREACH: {d, y, seg} or null. noLane: a port's lane is not counted (the town's own plan, S618)
  function roadInfo(x,z,noLane){
    const arr=RGRID.get(rcell(x,z));
    if(!arr)return null;
    let best=null,bd=RREACH;
    for(let i=0;i<arr.length;i++){
      const s=RSEG[arr[i]];if(noLane&&s.road.def.via==='quay')continue;
      const vx=s.bx-s.ax,vz=s.bz-s.az;
      let t=s.len2>0?((x-s.ax)*vx+(z-s.az)*vz)/s.len2:0;
      t=t<0?0:t>1?1:t;
      const px_=s.ax+vx*t,pz_=s.az+vz*t;
      const d=Math.hypot(x-px_,z-pz_);
      if(d<bd){bd=d;best={d,y:s.ay+(s.by-s.ay)*t,seg:s,t};}
    }
    return best;
  }
  // Point on a road at parameter u (0..1 along its samples) plus its left normal.
  function roadPoint(road,u){
    const i=Math.min(road.pts.length-2,Math.max(0,Math.floor(u*(road.pts.length-1))));
    const a=road.pts[i],b=road.pts[i+1];
    const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;
    return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,nx:-dz/L,nz:dx/L,dx:dx/L,dz:dz/L};
  }
  // Road ribbon per chunk: a quad strip along every segment whose midpoint
  // is inside the chunk, laid on the (already flattened) terrain.
  const ROAD_MAT=VC_MAT;
  const _roadTone={};
  function roadTone(x,z){
    const ws=regionWeights(x,z);_tmpC2.setRGB(0,0,0);
    for(const e of ws){if(e.w<=0)continue;let c=_roadTone[e.r.biome];if(!c){c=_roadTone[e.r.biome]=new THREE.Color((BIOME_PROFILES[e.r.biome]||BIOME_PROFILES.plains).pathCol);}_tmpC2.r+=c.r*e.w;_tmpC2.g+=c.g*e.w;_tmpC2.b+=c.b*e.w;}
    return _tmpC2;
  }
  function buildRoadRibbons(cx,cz,group){
    const ox=cx*CHUNK,oz=cz*CHUNK;
    const pos=[],col=[];
    const W=ROAD_HALF*.85;
    // S1938 — each end of a quad is cut on the bisector of the turn there (its half-width over the half-angle's cosine, at most twice
    // it), so a bend is one strip, not a run of slabs with wedges open on the outside of the turn (a tunnel's lane bends hard)
    const miter=(p,i,o)=>{const a=p[Math.max(0,i-1)],b=p[i],q=p[Math.min(p.length-1,i+1)];let d1x=b.x-a.x,d1z=b.z-a.z,d2x=q.x-b.x,d2z=q.z-b.z;
      const l1=Math.hypot(d1x,d1z),l2=Math.hypot(d2x,d2z);if(l1<1e-6){d1x=d2x;d1z=d2z;}else{d1x/=l1;d1z/=l1;}if(l2<1e-6){d2x=d1x;d2z=d1z;}else{d2x/=l2;d2z/=l2;}
      const sx=d1x+d2x,sz=d1z+d2z,sl=Math.hypot(sx,sz);const ux=sl>1e-6?sx/sl:d1x,uz=sl>1e-6?sz/sl:d1z,k=W/Math.max(.5,ux*(o.x)+uz*(o.z));o.nx=-uz*k;o.nz=ux*k;return o;};
    function addQuad(a,b,P,i){
      const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,d={x:dx/L,z:dz/L};
      const c=roadTone((a.x+b.x)/2,(a.z+b.z)/2);
      const y=(x,z)=>worldH(x,z)+.07;
      const ma=miter(P,i,{x:d.x,z:d.z}),mb=miter(P,i+1,{x:d.x,z:d.z});
      const v=[[a.x+ma.nx,a.z+ma.nz],[a.x-ma.nx,a.z-ma.nz],[b.x-mb.nx,b.z-mb.nz],[b.x+mb.nx,b.z+mb.nz]];
      // Winding: counter-clockwise seen from above (+y), whichever way the road runs.
      const cross=(v[1][0]-v[0][0])*(v[2][1]-v[0][1])-(v[1][1]-v[0][1])*(v[2][0]-v[0][0]);
      const tri=cross<0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
      for(const k of tri){
        const [x,z]=v[k];pos.push(x,y(x,z),z);
        // darker, worn edges; a little grain
        const edge=(k===0||k===3)?.82:(k===1||k===2)?.82:1;
        const g=1+(Math.random()-.5)*.14;
        const mid=(k===0||k===1)?1.0:1.0;
        col.push(c.r*edge*g*mid,c.g*edge*g*mid,c.b*edge*g*mid);
      }
    }
    const paved={list:()=>paved.A,A:{P:pos,N:[],C:col}}; /* S2670 — a road through a paved town is laid in its setts (tdrStrip), its normals set up below with the rest */
    for(const road of ROADS){
      const pts=road.pts;
      for(let i=0;i<pts.length-1;i++){
        const mx=(pts[i].x+pts[i+1].x)/2,mz=(pts[i].z+pts[i+1].z)/2;
        if(mx<ox||mx>=ox+CHUNK||mz<oz||mz>=oz+CHUNK)continue;
        const T=tdrTownAt(mx,mz);if(T){const st=tdrStyle(isleAt(T.x,T.z),'sett'),sq=Math.hypot(mx-T.x,mz-T.z)<26;st.y=.07;st.verge=sq?0:.6;st.vdark=.5;st.vout=.65;st.vskip=(x,z)=>Math.hypot(x-T.x,z-T.z)<24;st.band=sq?0:.5;st.gap=0; /* clean-edged across the square, which meets it; and no stone missing on a road (a ray at it met the turf: lookpair). S2737: past the square a worn verge, 0.6 m of dark earth going to moss and dipping under the turf, so the setts no longer stop in a hard line on the lawn (the critic's street, 27 Nov) */paved.A.N.length=0;tdrStrip(paved,pts[i],pts[i+1],W,st,seededRng(T.id,'dress:road:'+Math.round(mx)+','+Math.round(mz)),new Map());continue;}
        addQuad(pts[i],pts[i+1],pts,i);
      }
    }
    if(!pos.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    // Road beds are near-flat: straight-up normals (the quad winding varies
    // with road direction, so computed normals could face down and get culled).
    const nor=new Float32Array(pos.length);for(let i=1;i<nor.length;i+=3)nor[i]=1;
    g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    g.computeBoundingSphere();
    const m=new THREE.Mesh(g,ROAD_MAT);m.receiveShadow=true;m.userData.ribbon=true;m.userData.towns=tdrTownsNear(ox,oz); /* S2670 — the paved towns known when it was laid */
    snowWatch(g); // v80 S147 — a road takes snow too, but trodden: half of what the fields take
    group.add(m);
  }

  // ═══ STAMPS: sites, dungeon doors, forts ═════════════════════════════
  // Old zone-local dungeon coords → world. Each old zone maps to an anchor
  // site and a scale; entries are spread around that anchor.
  const ZONE_ANCHOR={
    overworld:{x:()=>ASH_X,z:()=>ASH_Z,local:60,scale:3.4}, // v80 S134 — the seven gates that ringed Ashenmoor at 75u now lie within ~200u
    forest:{x:()=>(SITE.thorngate.x+SITE.la_porte_grise.x)/2+40,z:()=>(SITE.thorngate.z+SITE.la_porte_grise.z)/2,local:150,scale:1.5},
    ironhaven:{x:()=>SITE.ironhaven.x,z:()=>SITE.ironhaven.z,local:100,scale:2.6},
  };
  let dungeonWorldPos={}; // seed -> {x,z}
  const DOOR_PLACED=new Map(); /* S2732 — seed -> the {x,z} placeDoor first gave it, kept when its cell unloads */
  /* S2274 — a home fort's ring clear of every road. A fort is set 120 m off its road, then pushed out of each pad by the pad and
     120 m, one pad at a time; where three villages crowd a short road (Hearthwick, Droichead and Colmán's Rest round the Old
     Garrison) the pushes put it back over the road: its ring stood 25 m from the line, its wall across the road, and every
     traveller walked into it. A spot whose ring (27 m round x, z+4) keeps HF_CLEAR from every home road's line is kept as it is,
     so every other fort stands where it stood. Otherwise the nearest spot that does, along the road (u .2 to .8), either side,
     90 to 180 m off, out of every pad by its 120 m (or, failing that, by the ring and 40 m), and within 165 m of the road's
     straight midpoint, where the farms' plan (`farmGates`, 240 m) leaves the fort its room. placeDoor and doorSpot (88) both ask it. */
  const HF_CLEAR=27+14;let _hfLines=null;
  function homeFortLines(){if(_hfLines)return _hfLines;const out=[];for(const d of HOME_ROAD_DEFS){const A=siteAnywhere(d.a),B=siteAnywhere(d.b);if(A&&B)out.push(roadCurve(d,A,B));}return (_hfLines=out);}
  function homeFortRoadD(x,z){let b=1e9;for(const P of homeFortLines())for(let i=0;i<P.length-1;i++){const a=P[i],q=P[i+1],vx=q.x-a.x,vz=q.z-a.z,l2=vx*vx+vz*vz||1;let u=((x-a.x)*vx+(z-a.z)*vz)/l2;u=u<0?0:u>1?1:u;const e=Math.hypot(x-a.x-vx*u,z-a.z-vz*u);if(e<b)b=e;}return b;}
  function homeFortClear(wx,wz,fd,road,pads){
    if(homeFortRoadD(wx,wz+4)>=HF_CLEAR)return {x:wx,z:wz};
    const A=siteAnywhere(fd.a),B=siteAnywhere(fd.b),mx=A&&B?(A.x+B.x)/2:wx,mz=A&&B?(A.z+B.z)/2:wz;
    let best=null,bc=1e9;
    for(const strict of [true,false]){
      for(let u=.2;u<=.801;u+=.05)for(const side of [-1,1])for(let off=90;off<=180;off+=10){
        const p=roadPoint(road,u),nx=p.nx!=null?p.nx:Math.cos(p.ang),nz=p.nz!=null?p.nz:-Math.sin(p.ang),x=p.x+nx*off*side,z=p.z+nz*off*side;
        if(Math.hypot(x-mx,z-mz)>165)continue;
        if(homeFortRoadD(x,z+4)<HF_CLEAR)continue;
        if(pads.some(t=>Math.hypot(x-t.x,z-t.z)<(strict?t.pad+120:t.pad+27+40)))continue;
        const c=Math.hypot(x-wx,z-wz);if(c<bc){bc=c;best={x,z};}}
      if(best)return best;}
    return {x:wx,z:wz};
  }
  function placeDungeons(){}
  function placeDoor(e,cellK){
    {const H=e.zone==='gen'&&e.kind==='cave_door'?hollowSite():null;if(H&&H.seed===e.seed){const co=Math.cos(H.ry),s_=Math.sin(H.ry);dungeonWorldPos[e.seed]={x:+(H.x+s_*2.2).toFixed(2),z:+(H.z+co*2.2+2.5).toFixed(2)};CELL_DOORS.push(e);return dungeonWorldPos[e.seed];}} /* S2474 — the Hollow's gate: its door is the Hollow's slit door, and you come up from it before the mouth (goToOW stands you 2.5 m short of a cave door's z) */
    const fortRoad={};ROAD_DEFS.forEach(d=>{if(d.fort)fortRoad[d.fort]=d;});
    {
      let wx,wz;
      if(e.kind==='fort_door'&&fortRoad[e.seed]){
        const d=fortRoad[e.seed];
        const road=ROADS.find(r=>r.def===d);
        // Pick the point on the road farthest from any settlement, then
        // push 120u off it into the wilderness (north side of E–W roads so
        // the south-facing gate looks back toward the road). A spur path
        // links gate and road (addFortSpurs).
        let bestU=.5,bestD=-1;
        for(let u=.2;u<=.8;u+=.05){const q=roadPoint(road,u);let md=1e9;for(const t of SITES){if(t.pad<=0)continue;md=Math.min(md,Math.hypot(q.x-t.x,q.z-t.z));}if(md>bestD){bestD=md;bestU=u;}}
        const p=roadPoint(road,d.fortAt==null?bestU:d.fortAt);
        const nx=p.nx!=null?p.nx:Math.cos(p.ang),nz=p.nz!=null?p.nz:-Math.sin(p.ang); // v80 S131 — roadPoint gives an angle now; the old normal fields made every fort NaN
        const autoSide=nz>0?-1:1;
        const off=(d.fortOff==null?120:d.fortOff)*(d.fortSide==null?autoSide:d.fortSide);
        wx=p.x+nx*off;wz=p.z+nz*off;
        for(const t of SITES){if(t.pad<=0)continue;const dd=Math.hypot(wx-t.x,wz-t.z);const min=t.pad+120;if(dd<min){const dx=wx-t.x,dz=wz-t.z,L=Math.hypot(dx,dz)||1;wx=t.x+dx/L*min;wz=t.z+dz/L*min;}}
        {const q=homeFortClear(wx,wz,d,road,SITES.filter(t=>t.pad>0));wx=q.x;wz=q.z;} /* S2274 — off every road's line */
      } else if(e.zone==='gen'){
        wx=e.x;wz=e.z;const RG=ringGateOk(e); /* S2633 — a ring gate keeps its hill off the roads and other doors */
        for(let k=0;k<10;k++){if(RG){const q=ringGateRoad(wx,wz);if(q){wx+=q.nx*14;wz+=q.nz*14;continue;}}const ri=roadInfo(wx,wz);const st=e.lairDoor?(stampsNear(wx,wz).find(o=>o.id!=='site_'+e.lairSite&&o.kind!=='graze'&&Math.hypot(wx-o.x,wz-o.z)<o.r)||null):stampAt(wx,wz); /* S702 — a lair's own pad does not push its cavern door out */
          if(ri&&ri.d<=16){const sg=ri.seg,vx=sg.bx-sg.ax,vz=sg.bz-sg.az,L=Math.hypot(vx,vz)||1;const side=(hash01(e.seed,1,77)<.5?-1:1);wx+=(-vz/L)*side*(18-ri.d+4);wz+=(vx/L)*side*(18-ri.d+4);continue;}
          if(st&&st.kind!=='door'){const dx=wx-st.x,dz=wz-st.z,L=Math.hypot(dx,dz)||1;wx=st.x+dx/L*(st.r+(RG?50:14));wz=st.z+dz/L*(st.r+(RG?50:14));continue;}
          let near=null,nd=1e9;for(const o of stampsNear(wx,wz)){if(o.kind!=='door')continue;const d=Math.hypot(wx-o.x,wz-o.z);if(d<nd){nd=d;near=o;}}
          const minD=Math.max(near&&near.r>10?near.r+22:30,RG?60:0);if(near&&nd<minD){const dx=wx-near.x,dz=wz-near.z,L=Math.hypot(dx,dz)||1e-3;const ang=L<1?hash01(e.seed,k,78)*Math.PI*2:Math.atan2(dz,dx);wx=near.x+Math.cos(ang)*(minD+2);wz=near.z+Math.sin(ang)*(minD+2);continue;}
          break;}
        if(e.wet)return null; /* S447 — one answer per gate, decided once on the bare land (dryDoors), not on what is loaded */
      } else {
        const an=ZONE_ANCHOR[e.zone]||ZONE_ANCHOR.overworld;
        wx=an.x()+(e.x-an.local)*an.scale;wz=an.z()+(e.z-an.local)*an.scale;
        // Keep cave doors off the road bed (push straight away from the
        // road) and out of site pads (push away from the pad centre).
        const RG=ringGateOk(e); /* S2641 — an authored home gate is a ring gate too: its hill kept off the roads, the pads and other doors as a generated one's */
        for(let k=0;k<10;k++){
          if(RG){const q=ringGateRoad(wx,wz);if(q){wx+=q.nx*14;wz+=q.nz*14;continue;}}
          const ri=roadInfo(wx,wz);const st=stampAt(wx,wz);
          if(ri&&ri.d<=16){
            const sg=ri.seg,vx=sg.bx-sg.ax,vz=sg.bz-sg.az,L=Math.hypot(vx,vz)||1;
            const side=(hash01(e.seed,1,77)<.5?-1:1);
            wx+=(-vz/L)*side*(18-ri.d+4);wz+=(vx/L)*side*(18-ri.d+4);continue;
          }
          if(st&&st.kind!=='door'){
            const dx=wx-st.x,dz=wz-st.z,L=Math.hypot(dx,dz)||1;
            wx=st.x+dx/L*(st.r+(RG?50:14));wz=st.z+dz/L*(st.r+(RG?50:14));continue;
          }
          // Minimum spacing from any other door / fort.
          // v80 S134 — never inside a settlement's pad
          {let ps=null,pd=1e9;for(const t of SITES){if(!t.pad)continue;const d=Math.hypot(wx-t.x,wz-t.z);if(d<t.pad+(RG?48:18)&&d<pd){pd=d;ps=t;}}if(ps){const dx=wx-ps.x,dz=wz-ps.z,L=Math.hypot(dx,dz)||1e-3;const ang=L<1?hash01(e.seed,k,79)*Math.PI*2:Math.atan2(dz,dx);wx=ps.x+Math.cos(ang)*(ps.pad+(RG?50:20));wz=ps.z+Math.sin(ang)*(ps.pad+(RG?50:20));continue;}}
          let near=null,nd=1e9;
          for(const o of STAMPS){if(o.kind!=='door')continue;const d=Math.hypot(wx-o.x,wz-o.z);if(d<nd){nd=d;near=o;}}
          const minD=Math.max(near&&near.r>10?near.r+22:30,RG?60:0);
          if(near&&nd<minD){
            const dx=wx-near.x,dz=wz-near.z,L=Math.hypot(dx,dz)||1e-3;
            const ang=L<1?hash01(e.seed,k,78)*Math.PI*2:Math.atan2(dz,dx);
            wx=near.x+Math.cos(ang)*(minD+2);wz=near.z+Math.sin(ang)*(minD+2);continue;
          }
          break;
        }
      }
      /* S2732 — a door keeps the spot it was first given this page: the pushes above read the roads, stamps and doors loaded now, so gate 137
         stood at (12976, 25636) facing 2.97 from the start and at (12963, 25695) facing 3.14 once its cells came back from the Mark (the look sheets' hump) */
      {const m=DOOR_PLACED.get(e.seed);if(m){wx=m.x;wz=m.z;}else DOOR_PLACED.set(e.seed,{x:wx,z:wz});}
      dungeonWorldPos[e.seed]={x:wx,z:wz};CELL_DOORS.push(e);
      const isFort=e.kind==='fort_door';
      e.ring=ringGateOk(e);if(e.ring){ringGateStamp(e,wx,wz,cellK);return dungeonWorldPos[e.seed];} /* S2633 — the rings' hill in place of the door's pad */
      addStamp({id:'door_'+e.seed,kind:'door',x:wx,z:wz,r:isFort?46:7,blend:isFort?34:12,cell:cellK});
      return dungeonWorldPos[e.seed];
    }
  }
  // S2633 (Michael's A on #1991: "Medium: rings 26 m across"; OG-037, his answer of 12 Oct) — a lesser gate's outside on the new look:
  // PKIT.places.gatemouth (Session 2616's prototype, gatemouth.js, at its size 'm') in place of S578's turf mound, at every plain lesser gate
  // (a cave door of the world's own cells, not a lair's cavern, the Root or the Hollow's). Its door is the slit in the back plate, where the
  // gate's door has always stood (dungeonWorldPos): the rings face -z as the mound did, so you still come up 2.5 m before the door, now on the
  // floor between the rings. The hill is a stamp of a height (the kit's shape(), the land under it read as it was): a dome of 27 m over the
  // court behind the face, the notch and the camp before it kept level, easing into the land at the hill's foot. The world's ground is a 4 m
  // grid and cannot make the hill's cut face or keep out of the rings, so the stamp sinks every grid point within the rings' reach 1.5 m under
  // the court, and the ground there is laid again, cut every metre, in the world's own terrain material (ringGateLaid, as the expedition's
  // trench, S2065): the hill over the rings, its step inside the headwall, and nothing in the rings' opening. The condition is the gate's own
  // (gateCondRoll), so the outside agrees with the halls behind it. Near, the kit as drawn with the laid ground; from RG_LOD m one mesh, the
  // laid ground and the stone in the terrain's material. -> RING_GATES, by seed: { seed, ox, oz, y, toL, toW, sink, stamp, lift, ... }
  const RING_GATES=new Map(),RG_LOD=90,RG_SINK=1.5;let RG_SHAPE=null;
  function ringGateOk(e){return !!e&&(e.zone==='gen'||!!ZONE_ANCHOR[e.zone])&&(e.kind||'cave_door')==='cave_door'&&!e.tutorial&&!e.lairDoor&&!e.root&&!e.hollow&&!e.wet&&window.OG_LOOK==='new'&&window.OG_KIT_TOWNS!==false&&typeof PKIT!=='undefined'&&!!PKIT.places&&!!PKIT.places.gatemouth;}
  function rgShape(){return RG_SHAPE||(RG_SHAPE=PKIT.places.gatemouthShape('m'));}
  /* the gate faces down its slope (the bare land 24 m either side of the door, read by place, as the mines' adits are); on level ground (under
     1 in 30) it faces -z, as the mound did. -> ry, the kit's +z (its front) in the world: (sin ry, cos ry) */
  function ringGateFacing(x,z){return withPlace(x,z,()=>{const gx=(rawH(x+24,z)-rawH(x-24,z))/48,gz=(rawH(x,z+24)-rawH(x,z-24))/48;return Math.hypot(gx,gz)<1/30?Math.PI:Math.atan2(-gx,-gz);});}
  /* the kit's frame for a gate whose door stands at (x, z), facing ry: its origin the court at the face's line, PLATE in front of the door */
  function ringGateFrame(x,z,ry){const S=rgShape(),co=Math.cos(ry),s_=Math.sin(ry),ox=x-S.PLATE*s_,oz=z-S.PLATE*co;
    return {ox,oz,ry,co,s:s_,toL:(wx,wz)=>{const dx=wx-ox,dz=wz-oz;return [dx*co-dz*s_,dx*s_+dz*co];},toW:(lx,lz)=>[ox+lx*co+lz*s_,oz-lx*s_+lz*co]};}
  /* a road within the hill's reach of a door at (x, z): the first of 49 points over its foot and court that a road's bed reaches, with the way out from it */
  function ringGateRoad(x,z){const F=ringGateFrame(x,z,ringGateFacing(x,z));for(let lz=-46;lz<=32;lz+=13)for(let lx=-36;lx<=36;lx+=12){const [wx,wz]=F.toW(lx,lz),ri=roadInfo(wx,wz);if(!ri)continue;
      const sg=ri.seg,vx=sg.bx-sg.ax,vz=sg.bz-sg.az,L=Math.hypot(vx,vz)||1;let nx=-vz/L,nz=vx/L;if((x-wx)*nx+(z-wz)*nz<0){nx=-nx;nz=-nz;}return {nx,nz};}return null;}
  // the hill's stamp, from the door's spot: kind 'door' (so the doors keep 22 m past its reach) and natural (no trodden ground in the land's mask)
  /* Session 2649 (s1963, the critic: Carrigbeg's Silence faced down its hill and the walk up saw only the court's bank) — a flight down the bank on
     the axis, where the land falls 2 m or more in the 12 m the court eases out over: from the court's front edge (z0) a plane falls at s, the
     gentlest of 0.35 to 0.9 that meets the bank again (the plane over it, then under it) by 35 m, inside the stamp's 44 m reach, so no gate's
     place moves. -> null, or { z0, z1 (where the plane meets the bank), s, r (the rise), t (the going), n (treads), half, band, blend } */
  function ringGateStairPlan(F,y,S){const z0=S.ZF0+S.R0*1.55,ZM=35,r=.18,v=lz=>{const [wx,wz]=F.toW(0,lz);return S.shape(0,lz,landH(wx,wz)-y);};
    if(v(z0+12)>-2)return null;const V=[];for(let z=z0;z<=ZM+1e-6;z+=.5)V.push([z,v(z)]);
    for(let s=.35;s<=.9+1e-6;s+=.05){let over=false,z1=null;for(const [z,vv] of V){if(-s*(z-z0)-r>=vv)over=true;else if(over){z1=z;break;}}
      if(z1===null)continue;const t=r/s,n=Math.floor((z1-z0)/t);if(n<4)continue;return {z0,z1,s:+s.toFixed(2),r,t,n,half:1.7,band:6,blend:5};}
    return null;}
  /* the ground over the flight: the plane across a 12 m band, eased into the bank over 5 m either side and over the last 2 m before it meets it */
  function ringGateStairAt(T,lx,lz,v){if(lz<T.z0||lz>T.z1)return v;const ax=Math.abs(lx);if(ax>=T.band+T.blend)return v;
    const q=Math.min(1,Math.max(0,(ax-T.band)/T.blend)),e=Math.min(1,Math.max(0,(T.z1-lz)/2)),w=(1-q*q*(3-2*q))*e*e*(3-2*e);return v+(-T.s*(lz-T.z0)-T.r-v)*w;}
  function ringGateStamp(e,x,z,cellK){const S=rgShape(),F=ringGateFrame(x,z,ringGateFacing(x,z)),[cx,cz]=F.toW(0,-7),[yx,yz]=F.toW(0,4),y=landH(yx,yz),g=CHUNK/SEGS,SX=S.R0+5;
    const SZ0=S.PLATE-5,SZ1=S.FZ+2,cs=[[-SX,SZ0],[SX,SZ0],[-SX,SZ1],[SX,SZ1]].map(([u,v])=>F.toW(u,v)),ST=ringGateStairPlan(F,y,S);
    const G={seed:e.seed,x,z,...F,y,lift:false,stair:ST,sink:{x0:Math.min(...cs.map(q=>q[0])),x1:Math.max(...cs.map(q=>q[0])),z0:Math.min(...cs.map(q=>q[1])),z1:Math.max(...cs.map(q=>q[1])),
      at:(wx,wz)=>{const [lx,lz]=F.toL(wx,wz);return Math.abs(lx)<=SX&&lz>=SZ0&&lz<=SZ1;}}};
    const lat=v=>Math.abs(v-Math.round(v/g)*g)<1e-3,K=G.sink;
    G.stamp=addStamp({id:'door_'+e.seed,kind:'door',ring:true,natural:true,x:cx,z:cz,r:44,blend:0,y,cell:cellK,
      inside:(wx,wz)=>{const [lx,lz]=F.toL(wx,wz);return S.foot(lx,lz)>0||S.court(lx,lz)>0||!!ST&&lz>=ST.z0&&lz<=ST.z1&&Math.abs(lx)<ST.band+ST.blend;},
      fn:(wx,wz,h)=>{if(!G.lift&&wx>=K.x0&&wx<=K.x1&&wz>=K.z0&&wz<=K.z1&&lat(wx)&&lat(wz)&&K.at(wx,wz))return y-RG_SINK;const [lx,lz]=F.toL(wx,wz),v=S.shape(lx,lz,h-y);return y+(ST?ringGateStairAt(ST,lx,lz,v):v);}});
    /* the far sheet (32 m a step, 3 m under the near ground) would cross the rings: every far point within a step of the rings' box goes under the court (farSinkHoles' farR) */
    {const bx=S.R0+1,b0=S.PLATE-1,b1=S.FZ+1,[hx,hz]=F.toW(0,(b0+b1)/2);G.farHole=addStamp({id:'door_'+e.seed+'_far',kind:'farhole',noFlat:true,natural:true,farR:true,x:hx,z:hz,r:Math.hypot(bx,(b1-b0)/2)+1,blend:0,y,cell:cellK,
      inside:(wx,wz)=>{const [lx,lz]=F.toL(wx,wz);return Math.abs(lx)<=bx&&lz>=b0&&lz<=b1;}});}
    RING_GATES.set(e.seed,G);try{refreshChunksNearWater([G.stamp]);}catch(err){console.warn('ring gate',err);}return G;}
  /* the ground as it is without the sink: what the laid ground draws and you walk on */
  function ringGateLifted(G,wx,wz){G.lift=true;try{return worldH(wx,wz);}finally{G.lift=false;}}
  /* Session 2945 (the look sheets' gate at dusk against P10b's Gate Light, OG-147: the panel's foreground is bare ground and broken stone lit
     amber to the frame's foot; ours was a dark lawn with the way's flags laid on it like stepping stones) — the ground a gate's comers have worn:
     the court before the rings and the way in out to its last slabs, wide at the court and narrowing outward, its edge ragged. -> 0..1, read by
     groundColor (earth and grit), so the world's chunks, the laid ground and the far copy agree; no mesh, no triangle */
  function ringGateWorn(x,z){if(!RING_GATES.size)return 0;const S=rgShape(),R0=S.R0,WZ0=S.ZF0+R0*.85,WZ1=S.ZF0+R0*3.3;let w=0;
    for(const G of RING_GATES.values()){if(Math.abs(x-G.ox)>R0*3.6+8||Math.abs(z-G.oz)>R0*3.6+8)continue;const [lx,lz]=G.toL(x,z);if(lz<S.FZ-1||lz>WZ1+9)continue;
      const t=Math.min(1,Math.max(0,(lz-WZ0)/(WZ1-WZ0))),half=lz<WZ0?R0*1.05:R0*.28+5-3*t+(_smoothNoise(x,z,SEED+61,7)-.5)*4;
      const e=sstep(half+3,half-1,Math.abs(lx))*sstep(WZ1+9,WZ1+1,lz);if(e>w)w=e;}
    return w;}
  // the ground laid again over the sunk grid points (S2065's laid-back ground, for a hill): every square a sunk point touches drawn from the
  // ground without the sink, cut every metre, its normals and colours by point, the triangles that cross the hill's step in front of the rings'
  // opening left out; and the ring of squares round those again as the world's own (each point's height, colour, mask and normal as buildChunk
  // has them, the sink lifted), laid 3 cm over them so the world's squares whose normals saw the pit do not show (a depth offset instead drew the court's ground over the rings' floor at a grazing eye). In the frame of the
  // gate's court (x, z off ox, oz; y off the court). -> { geo, rect: {x0, x1, z0, z1} in the kit's frame, tris, squares }
  function ringGateLaid(G){const S=rgShape(),g=CHUNK/SEGS,N=4,K=G.sink,vk=(x,z)=>x+','+z;
    const sunk=new Set();for(let x=Math.ceil(K.x0/g)*g;x<=K.x1;x+=g)for(let z=Math.ceil(K.z0/g)*g;z<=K.z1;z+=g)if(K.at(x,z))sunk.add(vk(x,z));
    const inner=new Set(),outer=new Set();for(const k of sunk){const [x,z]=k.split(',').map(Number);for(const [dx,dz] of [[-g,-g],[0,-g],[-g,0],[0,0]])inner.add(vk(x+dx,z+dz));}
    for(const k of inner){const [x,z]=k.split(',').map(Number);for(let dz=-g;dz<=g;dz+=g)for(let dx=-g;dx<=g;dx+=g){const q=vk(x+dx,z+dz);if(!inner.has(q))outer.add(q);}}
    const HL=new Map(),hl=(x,z)=>{const k=x.toFixed(3)+','+z.toFixed(3);let v=HL.get(k);if(v===undefined){v=ringGateLifted(G,x,z);HL.set(k,v);}return v;};
    /* a grid point as buildChunk has it: height, colour by slopeNormalY, the normal computeVertexNormals gives (the six faces round it), mask by landMask */
    const V=new Map(),gp=(x,z)=>{const k=vk(x,z);let v=V.get(k);if(v)return v;const h=hl(x,z),cc=new THREE.Color();groundColor(x,z,h,slopeNormalY(x,z),cc);v={x,z,h,c:[cc.r,cc.g,cc.b],n:null};V.set(k,v);return v;};
    const fA=(x,z)=>{const a=gp(x,z).h,b=gp(x,z+g).h,c=gp(x+g,z).h;return [(a-c)*g,g*g,(a-b)*g];},fB=(x,z)=>{const b=gp(x,z+g).h,d=gp(x+g,z+g).h,c=gp(x+g,z).h;return [(b-d)*g,g*g,(c-d)*g];};
    const nrm=v=>{if(v.n)return v.n;const {x,z}=v,s=[0,0,0];for(const f of [fA(x,z),fA(x-g,z),fB(x-g,z),fA(x,z-g),fB(x,z-g),fB(x-g,z-g)]){s[0]+=f[0];s[1]+=f[1];s[2]+=f[2];}const l=Math.hypot(...s);return v.n=s.map(q=>q/l);};
    const pos=[],col=[],nor=[],idx=[],wpos=[],own=[],cc=new THREE.Color();let x0b=1e9,x1b=-1e9,z0b=1e9,z1b=-1e9;
    const squares=[...inner].map(k=>[k,true]).concat([...outer].map(k=>[k,false]));
    for(const [sk,isIn] of squares){const [x0,z0]=sk.split(',').map(Number),n=isIn?N:1,c4=[[0,0],[g,0],[0,g],[g,g]].map(([dx,dz])=>{const v=gp(x0+dx,z0+dz);nrm(v);return v;}),base=pos.length/3;
      const nb={l:inner.has(vk(x0-g,z0)),r:inner.has(vk(x0+g,z0)),t:inner.has(vk(x0,z0-g)),b:inner.has(vk(x0,z0+g))};
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n,w=j/n,x=x0+u*g,z=z0+w*g;
        const edge=!isIn||(i===0&&!nb.l)||(i===n&&!nb.r)||(j===0&&!nb.t)||(j===n&&!nb.b);let h,c3,n3;
        if(edge){const [A,Bq,Cq,wa,wb,wc]=(u+w<1||(u+w===1&&u<1))?[c4[0],c4[1],c4[2],1-u-w,u,w]:[c4[3],c4[2],c4[1],u+w-1,1-u,1-w];
          h=A.h*wa+Bq.h*wb+Cq.h*wc;c3=[0,1,2].map(q=>A.c[q]*wa+Bq.c[q]*wb+Cq.c[q]*wc);n3=[0,1,2].map(q=>A.n[q]*wa+Bq.n[q]*wb+Cq.n[q]*wc);}
        else{h=hl(x,z);const e=g/N,hx=(hl(x+e,z)-hl(x-e,z))/(2*e),hz=(hl(x,z+e)-hl(x,z-e))/(2*e),L=Math.hypot(hx,1,hz);n3=[-hx/L,1/L,-hz/L];groundColor(x,z,h,n3[1],cc);c3=[cc.r,cc.g,cc.b];}
        const nl=Math.hypot(...n3);if(!isIn)h+=.03; /* the world's own squares again, 3 cm over them */pos.push(x-G.ox,h-G.y,z-G.oz);wpos.push(x,h,z);col.push(...c3);nor.push(n3[0]/nl,n3[1]/nl,n3[2]/nl);
        const [lx,lz]=G.toL(x,z);x0b=Math.min(x0b,lx);x1b=Math.max(x1b,lx);z0b=Math.min(z0b,lz);z1b=Math.max(z1b,lz);}
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=base+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
        if(isIn){const ls=[a,b,c,d].map(q=>G.toL(wpos[q*3],wpos[q*3+2])),mx=Math.abs((ls[0][0]+ls[1][0]+ls[2][0]+ls[3][0])/4),lzs=ls.map(p=>p[1]);
          if(mx<S.holeR+1.5&&Math.min(...lzs)<S.cut&&Math.max(...lzs)>=S.cut-1e-6)continue;} /* the step in front of the rings' opening: left open */
        idx.push(a,c,b,c,d,b);}}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    if(LAND.on){const t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute(wpos,3));landMask(t,-CHUNK/2,-CHUNK/2);geo.setAttribute('aMask',t.attributes.aMask);}
    geo.setIndex(idx);geo.computeBoundingSphere();return {geo,rect:{x0:x0b,x1:x1b,z0:z0b,z1:z1b},tris:idx.length/3,squares:{inner:inner.size,outer:outer.size,sunk:sunk.size}};}
  /* the far copy's material: the terrain's own, a hair forward (from 90 m the 3 cm the laid ground stands over the world's is under the depth's grain) */
  let RG_MAT=null;function ringGateMat(){if(RG_MAT&&RG_MAT.src===terrainMat)return RG_MAT.m;const m=terrainMat.clone();m.onBeforeCompile=terrainMat.onBeforeCompile;if(terrainMat.customProgramCacheKey)m.customProgramCacheKey=terrainMat.customProgramCacheKey;
    m.polygonOffset=true;m.polygonOffsetFactor=-.25;m.polygonOffsetUnits=-4; /* by the depth's units more than the slope's: a full slope's pull at a grazing eye drew the court's ground over the rings' floor */RG_MAT={src:terrainMat,m};return m;}
  // the gate's far copy: the laid ground and the kit's stone (not its script, its sigil or its door's dark) in one mesh of the terrain's material
  function ringGateFar(K,LB){const list=[],tint=m=>(m&&m.color?m.color.clone():new THREE.Color(.6,.6,.6)).multiplyScalar(m&&m.map?.85:1);K.group.updateMatrixWorld(true);
    const M0=new THREE.Matrix4().makeRotationY(K.group.rotation.y);K.group.rotation.y=0;K.group.updateMatrixWorld(true);K.group.traverse(o=>{if(!o.isMesh||o.userData.glow)return;list.push([o.geometry,M0.clone().multiply(o.matrixWorld),tint(o.material)]);});
    let n=LB.geo.attributes.position.count;for(const [g] of list)n+=g.index?g.index.count:g.attributes.position.count;
    const P=new Float32Array(n*3),Nn=new Float32Array(n*3),C=new Float32Array(n*3),Mk=new Float32Array(n*3),I=[];let o=0;
    {const g=LB.geo,c=g.attributes.position.count;P.set(g.attributes.position.array,0);Nn.set(g.attributes.normal.array,0);C.set(g.attributes.color.array,0);if(g.attributes.aMask)Mk.set(g.attributes.aMask.array,0);for(const q of g.index.array)I.push(q);o=c;}
    const v=new THREE.Vector3(),nm=new THREE.Matrix3();for(const [g0,m,cl] of list){const g=g0.index?g0.toNonIndexed():g0,pa=g.attributes.position,na=g.attributes.normal;nm.getNormalMatrix(m);
      for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);P[(o+i)*3]=v.x;P[(o+i)*3+1]=v.y;P[(o+i)*3+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();Nn[(o+i)*3]=v.x;Nn[(o+i)*3+1]=v.y;Nn[(o+i)*3+2]=v.z;C[(o+i)*3]=cl.r;C[(o+i)*3+1]=cl.g;C[(o+i)*3+2]=cl.b;I.push(o+i);}
      o+=pa.count;if(g!==g0)g.dispose();}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P.subarray(0,o*3),3));geo.setAttribute('normal',new THREE.BufferAttribute(Nn.subarray(0,o*3),3));geo.setAttribute('color',new THREE.BufferAttribute(C.subarray(0,o*3),3));
    if(LAND.on)geo.setAttribute('aMask',new THREE.BufferAttribute(Mk.subarray(0,o*3),3));geo.setIndex(I);geo.computeBoundingSphere();
    const me=new THREE.Mesh(geo,ringGateMat());me.name='ring gate far';me.castShadow=true;me.receiveShadow=true;return {mesh:me,tris:I.length/3,draws:1};}
  // every ring gate of the cell built at its door: the kit on the land laid for it, as a LOD; its solids (the headwall either side of the
  // opening, the reveals' walls, the back plate, the pillars, the fallen stones, the tents), each topped where you walk over it on the hill;
  // and its ground walked (OFFROAD_PATCHES): the floor between the rings while you are under the crown, the laid ground everywhere else
  function placeRingGates(c,k){const out=[];if(!RING_GATES.size)return out;const S=rgShape();if(c.doors.some(e=>e.ring))try{farSinkUnder();}catch(err){console.warn('ring gate far',err);} /* the far sheets built before the rings' holes */
    for(const e of c.doors){if(!e.ring||!dungeonWorldPos[e.seed])continue;const G=RING_GATES.get(e.seed);if(!G)continue;
      const cond=(typeof GATE_CONDS!=='undefined'&&GATE_CONDS.includes(e.cond))?e.cond:gateCondRoll(e.seed),gl=(lx,lz)=>ringGateLifted(G,...G.toW(lx,lz))-G.y;
      const K=PKIT.places.gatemouth({key:'gate:'+e.seed,cond,ground:gl,stair:G.stair}),LB=ringGateLaid(G);K.group.rotation.y=G.ry;const F=ringGateFar(K,LB);
      K.group.rotation.y=G.ry;K.group.name='ring gate near';const lm=new THREE.Mesh(LB.geo,terrainMat);lm.name='ring gate ground';lm.receiveShadow=true;
      const near=new THREE.Group();near.add(K.group,lm);const LD=new THREE.LOD();LD.name='ringGate';LD.position.set(G.ox,G.y,G.oz);LD.addLevel(near,0);LD.addLevel(F.mesh,RG_LOD,.05);sc.add(LD);
      for(const b of K.sol){const [wx,wz]=G.toW(b.x,b.z);STATIC_SOL.push({cx:wx,cz:wz,rx:b.w/2,rz:b.d/2,c:G.co,s:G.s,top:G.y+b.h,ringGate:e.seed});}
      {const [ex,ez]=G.toW(0,S.PLATE+2.5);G.exit={x:ex,z:ez,yaw:G.ry+Math.PI};} /* where the gate's exit stands you (goToOW): on the floor 2.5 m before the slit, looking out */
      const floors=K.floors,inTube=(lx,lz)=>{for(const f of floors)if(lz>=f.z0&&lz<=f.z1&&Math.abs(lx)<f.half+.3)return true;return false;},crown=G.y+S.CY+4;
      const courtX=S.R0*.95,cz0=S.ZF0+.4,cz1=S.ZF0+S.R0*.85;
      offroadPatchDrop('gate_'+e.seed);const R=LB.rect;OFFROAD_PATCHES.push({id:'gate_'+e.seed,x:G.ox,z:G.oz,y:G.y,co:G.co,s:G.s,x0:R.x0,x1:R.x1,z0:R.z0,z1:R.z1,R2:(Math.hypot(Math.max(-R.x0,R.x1),Math.max(-R.z0,R.z1))+1)**2,
        ground:(lx,lz)=>{if(inTube(lx,lz)&&jumpY<crown)return 0;const h=gl(lx,lz);return Math.abs(lx)<courtX&&lz>cz0&&lz<cz1?Math.max(h,.01):h;}});
      offroadPatchDrop('gatestair_'+e.seed);if(K.stair){const T=G.stair,z1=T.z0+T.n*T.t; /* the flight walked half a rise over the plane its nosings lie on: the treads stand 0 to a rise over it */
        OFFROAD_PATCHES.push({id:'gatestair_'+e.seed,x:G.ox,z:G.oz,y:G.y,co:G.co,s:G.s,x0:-T.half,x1:T.half,z0:T.z0,z1,R2:(Math.hypot(T.half,z1)+1)**2,ground:(lx,lz)=>Math.max(-T.s*(lz-T.z0)-T.r*.5,gl(lx,lz))});}
      Object.assign(G,{cond,group:LD,kit:{tris:K.tris,draws:K.draws,counts:K.counts,lost:K.lost.length,hung:K.hung.length,sol:K.sol.length},laid:{tris:LB.tris,...LB.squares},flight:K.stair,far:{tris:F.tris,draws:F.draws},door:K.door,floors,plate:K.plate,face:K.face});
      out.push(LD);}
    return out;}
  // a ring gate is drawn while a chunk under its sunk points stands: the laid ground covers the world's pit there, and past the chunks' reach
  // (RADIUS, about 300 m) the far sheet's own hill, 3 m under, is the gate's hill and nothing is drawn over it (a quarter of a second apart)
  let RG_SHOW_T=0;
  function ringGateShow(){const t=performance.now();if(t-RG_SHOW_T<250)return;RG_SHOW_T=t;
    for(const G of RING_GATES.values()){if(!G.group||!G.group.parent)continue;if(!G.chunks){const K=G.sink,ks=[];for(let cz=Math.floor(K.z0/CHUNK);cz<=Math.floor(K.z1/CHUNK);cz++)for(let cx=Math.floor(K.x0/CHUNK);cx<=Math.floor(K.x1/CHUNK);cx++)ks.push(chunkKey(cx,cz));G.chunks=ks;}
      G.group.visible=G.chunks.some(k=>chunks.has(k));}}
  function defineSiteStamps(){}
  function definePortals(){}

  // ═══ SITE MARKERS: cairn + signpost, and the Ashenmoor trader ═════════
  // Trade sign: painted board with a symbol per business and the name below.
  const SIGN_STYLE={shipwright:{bg:'#1e3040',fg:'#d8e8f0'},guild_f:{bg:'#4a1818',fg:'#f0d8b0'},guild_m:{bg:'#182a4a',fg:'#d8e0f8'},weapon:{bg:'#3a2a1a',fg:'#e8d8b0'},armor:{bg:'#2a3040',fg:'#d8dce8'},potion:{bg:'#2e4a2a',fg:'#dce8c0'},misc:{bg:'#4a3a22',fg:'#f0e0b8'},inn:{bg:'#5a2a1e',fg:'#f2dcb0'},church:{bg:'#3a3230',fg:'#f4e8c8'},castle:{bg:'#2a2430',fg:'#e0d0a0'}};
  const _signCache={};
  function signTexture(type,name){
    const key=type+'|'+name;if(_signCache[key])return _signCache[key];
    const cv=document.createElement('canvas');cv.width=256;cv.height=256;const ctx=cv.getContext('2d');
    const st=SIGN_STYLE[type]||SIGN_STYLE.misc;
    ctx.fillStyle=st.bg;ctx.fillRect(0,0,256,256);
    ctx.strokeStyle=st.fg;ctx.lineWidth=6;ctx.strokeRect(10,10,236,236);
    ctx.fillStyle=st.fg;ctx.strokeStyle=st.fg;ctx.lineWidth=10;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.save();ctx.translate(128,104);
    if(type==='weapon'){ // hammer over anvil
      ctx.fillRect(-52,18,104,14);ctx.fillRect(-34,32,68,10);ctx.fillRect(-12,42,24,18);
      ctx.save();ctx.rotate(-.7);ctx.fillRect(-6,-70,12,70);ctx.fillRect(-26,-84,52,26);ctx.restore();
    } else if(type==='armor'){ // shield
      ctx.beginPath();ctx.moveTo(-50,-50);ctx.lineTo(50,-50);ctx.lineTo(50,10);ctx.quadraticCurveTo(50,50,0,64);ctx.quadraticCurveTo(-50,50,-50,10);ctx.closePath();ctx.fill();
      ctx.fillStyle=st.bg;ctx.fillRect(-6,-36,12,80);ctx.fillRect(-36,-8,72,12);
    } else if(type==='potion'){ // bottle with leaf
      ctx.fillRect(-12,-62,24,18);ctx.beginPath();ctx.moveTo(-14,-44);ctx.lineTo(14,-44);ctx.lineTo(38,10);ctx.quadraticCurveTo(44,56,0,60);ctx.quadraticCurveTo(-44,56,-38,10);ctx.closePath();ctx.fill();
      ctx.fillStyle=st.bg;ctx.beginPath();ctx.ellipse(6,18,14,26,-.6,0,Math.PI*2);ctx.fill();
    } else if(type==='misc'){ // sack
      ctx.beginPath();ctx.moveTo(-20,-56);ctx.lineTo(20,-56);ctx.lineTo(26,-40);ctx.quadraticCurveTo(58,20,40,58);ctx.lineTo(-40,58);ctx.quadraticCurveTo(-58,20,-26,-40);ctx.closePath();ctx.fill();
      ctx.strokeStyle=st.bg;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-30,-42);ctx.lineTo(30,-42);ctx.stroke();
    } else if(type==='inn'){ // tankard
      ctx.fillRect(-40,-50,64,100);ctx.beginPath();ctx.arc(30,0,26,-Math.PI/2,Math.PI/2);ctx.lineWidth=14;ctx.stroke();
      ctx.fillStyle=st.bg;ctx.fillRect(-32,-42,48,16);ctx.fillRect(-32,-18,48,10);
    } else if(type==='church'){ // candle flame over a cross
      ctx.fillRect(-8,-10,16,70);ctx.fillRect(-36,10,72,14);ctx.beginPath();ctx.moveTo(0,-64);ctx.quadraticCurveTo(26,-36,0,-14);ctx.quadraticCurveTo(-26,-36,0,-64);ctx.fill();
    } else if(type==='shipwright'){ // anchor
      ctx.beginPath();ctx.arc(0,-44,12,0,Math.PI*2);ctx.lineWidth=10;ctx.stroke();ctx.fillRect(-6,-32,12,88);ctx.fillRect(-34,-18,68,10);ctx.beginPath();ctx.arc(0,18,40,.15*Math.PI,.85*Math.PI);ctx.lineWidth=12;ctx.stroke();
    } else if(type==='guild_f'){ // crossed swords
      ctx.save();ctx.rotate(.78);ctx.fillRect(-8,-62,16,110);ctx.fillRect(-28,10,56,10);ctx.restore();ctx.save();ctx.rotate(-.78);ctx.fillRect(-8,-62,16,110);ctx.fillRect(-28,10,56,10);ctx.restore();
    } else if(type==='guild_m'){ // six-point star
      for(let k=0;k<2;k++){ctx.save();ctx.rotate(k*Math.PI);ctx.beginPath();ctx.moveTo(0,-60);ctx.lineTo(52,30);ctx.lineTo(-52,30);ctx.closePath();ctx.fill();ctx.restore();}ctx.fillStyle=st.bg;ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();
    } else { // tower
      ctx.fillRect(-30,-30,60,90);for(let i=-30;i<30;i+=20)ctx.fillRect(i,-48,12,18);
    }
    ctx.restore();
    ctx.fillStyle=st.fg;ctx.font='bold 22px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const words=name.split(' ');let lines=[''];words.forEach(w=>{if((lines[lines.length-1]+' '+w).trim().length>16)lines.push(w);else lines[lines.length-1]=(lines[lines.length-1]+' '+w).trim();});
    lines.slice(0,2).forEach((ln,i)=>ctx.fillText(ln,128,196+i*26,230));
    const tex=new THREE.CanvasTexture(cv);_signCache[key]=tex;return tex;
  }
  // Bracket from the wall above the door, board hanging beneath it, both faces painted.
  // S258 — a town's ironwork on the kit, each piece one vertex-coloured mesh in its own frame (local +z out from the wall or
  // towards the street, y 0 at the ground or the lantern's middle); the lit glass and flames stay the old groups.
  const IRON=0x2a2622,IRON2=0x3a3430;
  const ironAdd=P=>(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.04:j});
  // a lantern's housing round its middle: a base plate, four ribs, a pyramid cap with a ring on top (s the half-width)
  function lanternCage(add,s,h,z,y){y=y||0;add(SK.rbox(2*s+.04,.035,2*s+.04,.012,1),IRON,0,y-h/2-.02,z);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])add(SK.cyl(.012,.012,h,4),IRON,a*s,y,z+b*s);
    add(SK.cone(s*1.55,h*.45,4),IRON,0,y+h/2+h*.2,z,0,Math.PI/4,0);add(SK.torus(.035,.01,3,8),IRON2,0,y+h/2+h*.48,z);}
  /* Session 3039 (the look sheets' town at night, the critic of 5 Dec: "the square is lit blue and flat … almost no warm light in this frame";
     P10b's Night, OG-147: warm points of fire against cold blue) — on the new look a town's lamps read as fire. Each lantern's glass
     and flame go a deep amber, bright enough for the bloom to catch, and every lamp of the town gets a halo: one THREE.Points a size
     (the posts and the harbour's lamps, which carry a light, at 3 m; the shops' wall lanterns at 1.5 m), additive, so two draws a town.
     The halos join S.lamps, so the lamps' switch (tickSettlements) shows them from dusk to dawn. A lamp with a light burns at 3.2,
     not 2.4 (l.on), in a deeper orange than 0xffb050, which the moon's blue turned to white on the cobbles. Called once, before the bake. */
  let _haloTex=null;
  function lampHaloTex(){if(_haloTex)return _haloTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.12,'rgba(255,255,255,.55)');gr.addColorStop(.4,'rgba(255,255,255,.14)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
    return _haloTex=new THREE.CanvasTexture(c);}
  const LAMP_HALO={lit:{size:3,op:.7},wall:{size:1.5,op:.7},col:[1,.4,.1],pane:[1,.56,.2],paneK:1.8,flame:[1,.78,.42],flameK:3,light:0xff8a36,on:3.2};
  function lampHalos(S){if(!(typeof LAND!=='undefined'&&LAND.on)||!S||!S.lamps||!S.lamps.length)return;
    const H=LAMP_HALO,pts={lit:[],wall:[]};
    for(const l of S.lamps){const g=l.glass;if(!g||!g.isObject3D||g.isPoints)continue;
      g.traverse(o=>{if(!o.isMesh||!o.material||!o.material.isMeshBasicMaterial)return;const f=o.geometry&&o.geometry.type==='ConeGeometry';
        o.material.color.setRGB(...(f?H.flame:H.pane)).multiplyScalar(f?H.flameK:H.paneK);});
      if(l.light){l.on=H.on;if(l.light.distance<=16)l.light.color.setHex(H.light);}
      (l.light?pts.lit:pts.wall).push(g.position.x,g.position.y,g.position.z);}
    for(const k of ['lit','wall']){const P=pts[k];if(!P.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
      const m=new THREE.PointsMaterial({map:lampHaloTex(),color:new THREE.Color(...H.col),size:H[k].size,sizeAttenuation:true,transparent:true,opacity:H[k].op,depthWrite:false,blending:THREE.AdditiveBlending});
      const p=new THREE.Points(geo,m);p.name='lamp halos';p.userData.noBake=true;p.frustumCulled=false;p.renderOrder=3;p.visible=false;S.group.add(p);S.lamps.push({glass:p,light:null});}}
  /* Session 3104 — fire in a town at night (Michael's B on #2497: "the basket, and torches at the night doors"; the look sheets' town-night
     against P10b's Night, OG-147). The two props of S3074's prototype (docs/prototypes/levelup/townfire.js), in metres: a fire basket of iron
     straps 0.62 m across on a three-legged stand, its rim at 1.05 m, split logs and coals in it and a flame 0.9 m tall (836 triangles), in the
     square; and a pitch torch in an iron bracket, its flame at 2.49 m (178), two at each door open by night (the inns', and the market house's
     middle arch). A town's fire is one group at the square's middle, merged by material: the iron and wood one mesh, the flames' cards two
     (an outer and a paler core, additive, so the bloom takes them), the coals one and the halos two Points, so six draws a town however many
     doors. The basket has a light from the pool of 12 m, and each pair of torches one of 8 m between them. Lit from dusk to midnight (S.fires, tickSettlements);
     townFireTick flickers the flames' brightness and every light on the clock. New look only; the old look builds none. */
  const TOWNFIRE={basket:{r:.31,rim:1.05,deep:.34,legs:3,flame:.9,halo:2.4,light:[0xff7a2a,4.5,12]},torch:{up:2.05,len:.55,lean:.35,flame:.32,halo:1.2,light:[0xff7a2a,3.8,8]},
    iron:[.09,.085,.08],wood:[.36,.25,.16],char:[.08,.06,.05],coal:[1,.38,.1],outer:[1,.62,.3,2.2],core:[1,.85,.6,2.6],halo:[1,.42,.12,.75]};
  let _tfMats=null,_tfTex=null;
  function townFireMats(){if(_tfMats)return _tfMats;
    const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),gr=x.createRadialGradient(32,100,2,32,86,60);
    gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(.25,'rgba(255,190,90,.95)');gr.addColorStop(.55,'rgba(255,110,30,.6)');gr.addColorStop(1,'rgba(200,40,0,0)');x.fillStyle=gr;
    x.beginPath();x.moveTo(32,2);x.bezierCurveTo(44,40,62,70,56,104);x.bezierCurveTo(50,126,14,126,8,104);x.bezierCurveTo(2,70,20,40,32,2);x.fill();
    _tfTex=new THREE.CanvasTexture(c);const T=TOWNFIRE,card=k=>new THREE.MeshBasicMaterial({map:_tfTex,color:new THREE.Color(T[k][0],T[k][1],T[k][2]).multiplyScalar(T[k][3]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
    const halo=sz=>new THREE.PointsMaterial({map:lampHaloTex(),color:new THREE.Color(T.halo[0],T.halo[1],T.halo[2]),size:sz,sizeAttenuation:true,transparent:true,opacity:T.halo[3],depthWrite:false,blending:THREE.AdditiveBlending});
    return _tfMats={iron:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.25}),outer:card('outer'),core:card('core'),
      coal:new THREE.MeshBasicMaterial({color:new THREE.Color(T.coal[0],T.coal[1],T.coal[2]).multiplyScalar(1.6)}),haloB:halo(T.basket.halo),haloT:halo(T.torch.halo)};}
  // a rod from a to b, radius r, s sides
  function tfRod(a,b,r,s){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),g=new THREE.CylinderGeometry(r,r,A.distanceTo(B),s||5,1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()));const m=A.add(B).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return g;}
  // the accumulator of one town's fire: parts in the props' own frame, put into the town's by M (the group sits at the square's middle)
  function townFireNew(ox,oy,oz){return{o:[ox,oy,oz],iron:[],outer:[],core:[],coal:[],hB:[],hT:[],lights:[],tris:0,n:{basket:0,torch:0}};}
  function tfPut(F,list,geo,M,rgb){geo=geo.index?geo.toNonIndexed():geo;geo.applyMatrix4(M);
    if(rgb){const n=geo.attributes.position.count,C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set(rgb,i*3);geo.setAttribute('color',new THREE.BufferAttribute(C,3));}
    list.push(geo);F.tris+=geo.attributes.position.count/3;}
  function tfMerge(list){const out=new THREE.BufferGeometry();for(const k of ['position','normal','uv','color']){if(!list.every(g=>g.attributes[k]))continue;
    const sz=list[0].attributes[k].itemSize,A=new Float32Array(list.reduce((n,g)=>n+g.attributes[k].count,0)*sz);let o=0;for(const g of list){A.set(g.attributes[k].array,o);o+=g.attributes[k].array.length;}
    out.setAttribute(k,new THREE.BufferAttribute(A,sz));}out.computeBoundingSphere();return out;}
  function tfFrame(F,x,y,z,ry){return new THREE.Matrix4().makeRotationY(ry||0).setPosition(x-F.o[0],y-F.o[1],z-F.o[2]);}
  // a flame's cards and halo, its foot at p (in the prop's frame)
  function tfFlame(F,M,p,h,big){const w=h*.55;
    for(let k=0;k<3;k++)tfPut(F,F.outer,new THREE.PlaneGeometry(w,h).translate(0,h/2,0).rotateY(k*Math.PI/3).translate(p[0],p[1],p[2]),M);
    for(let k=0;k<2;k++)tfPut(F,F.core,new THREE.PlaneGeometry(w*.5,h*.55).translate(0,h*.27,0).rotateY(k*Math.PI/2+.4).translate(p[0],p[1],p[2]),M);
    const q=new THREE.Vector3(p[0],p[1]+h*.45,p[2]).applyMatrix4(M);(big?F.hB:F.hT).push(q.x,q.y,q.z);}
  function tfLight(F,M,p,spec,site,ph){const q=new THREE.Vector3(...p).applyMatrix4(M),L=regLight(spec[0],0,spec[2],site);L.position.set(q.x+F.o[0],q.y+F.o[1],q.z+F.o[2]);F.lights.push({light:L,on:spec[1],ph});}
  function townFireBasket(F,x,z,seed,site){const B=TOWNFIRE.basket,I=TOWNFIRE.iron,M=tfFrame(F,x,worldH(x,z)-.04,z,0),r=pRng(seed),iron=g=>tfPut(F,F.iron,g,M,I);
    for(let k=0;k<B.legs;k++){const a=k/B.legs*Math.PI*2+.3,c=Math.cos(a),s=Math.sin(a);iron(tfRod([c*B.r*.55,B.rim-B.deep,s*B.r*.55],[c*.46,0,s*.46],.022));iron(new THREE.BoxGeometry(.09,.025,.09).translate(c*.46,.012,s*.46));}
    iron(new THREE.TorusGeometry(.33,.012,4,14).rotateX(Math.PI/2).translate(0,.42,0));
    iron(new THREE.TorusGeometry(B.r,.016,4,18).rotateX(Math.PI/2).translate(0,B.rim,0));
    iron(new THREE.TorusGeometry(B.r*.72,.014,4,16).rotateX(Math.PI/2).translate(0,B.rim-B.deep*.55,0));
    iron(new THREE.CylinderGeometry(B.r*.42,B.r*.42,.02,12).translate(0,B.rim-B.deep,0));
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2;iron(tfRod([Math.cos(a)*B.r*.42,B.rim-B.deep,Math.sin(a)*B.r*.42],[Math.cos(a)*B.r,B.rim+.04,Math.sin(a)*B.r],.011,4));}
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2+r()*.5,R=B.r*(.55+r()*.2),y0=B.rim-B.deep+.05;
      tfPut(F,F.iron,tfRod([Math.cos(a)*R,y0,Math.sin(a)*R],[Math.cos(a)*.04,y0+.3+r()*.08,Math.sin(a)*.04],.035+r()*.01,5),M,k%2?TOWNFIRE.char:TOWNFIRE.wood);}
    tfPut(F,F.coal,new THREE.SphereGeometry(B.r*.62,10,4,0,Math.PI*2,0,Math.PI/2).scale(1,.35,1).translate(0,B.rim-B.deep+.03,0),M);
    tfFlame(F,M,[0,B.rim-B.deep*.5,0],B.flame,true);tfLight(F,M,[0,B.rim+.45,0],B.light,site,seed%7);F.n.basket++;}
  // a torch on a wall at (x, z), the wall's face toward ry (the bracket's plate at the face, the torch out along it), on ground y
  function townFireTorch(F,x,y,z,ry,site,ph){const T=TOWNFIRE.torch,M=tfFrame(F,x,y,z,ry),iron=g=>tfPut(F,F.iron,g,M,TOWNFIRE.iron);
    iron(new THREE.BoxGeometry(.1,.2,.02).translate(0,T.up,.01));
    iron(tfRod([0,T.up,.02],[0,T.up+.02,.16],.012,4));iron(tfRod([0,T.up-.09,.02],[0,T.up+.01,.15],.01,4));
    iron(new THREE.TorusGeometry(.035,.008,4,10).rotateX(Math.PI/2-T.lean).translate(0,T.up+.02,.16));
    const d=[0,Math.cos(T.lean),Math.sin(T.lean)],at=s=>[0,T.up+.02+d[1]*s,.16+d[2]*s];
    tfPut(F,F.iron,tfRod(at(-.22),at(T.len-.22),.02,5),M,TOWNFIRE.wood);tfPut(F,F.iron,tfRod(at(T.len-.34),at(T.len-.2),.034,6),M,TOWNFIRE.char);
    const tip=at(T.len-.22);tfFlame(F,M,tip,T.flame,false);F.n.torch++;return tip;}
  // two torches either side of a door or an arch, half apart from its middle, and one light between them (a pair's, so a town's doors take half the pool)
  function townFireTorchPair(F,x,y,z,ry,half,site,ph){const sx=Math.cos(ry),sz=-Math.sin(ry);let tip=null;for(const sd of [-1,1])tip=townFireTorch(F,x+sx*sd*half,y,z+sz*sd*half,ry,site,ph);
    tfLight(F,tfFrame(F,x,y,z,ry),[0,tip[1]+TOWNFIRE.torch.flame*.35,tip[2]+.25],TOWNFIRE.torch.light,site,ph);}
  // the town's fire as one group: the iron (shown always) and the flames, coals and halos (shown when lit); S.fires the switch's list
  function townFireDone(F,S){if(!F.iron.length)return null;const Mt=townFireMats(),G=new THREE.Group();G.name='town fire';G.position.set(...F.o);G.userData.noBake=true;
    const flame=new THREE.Group();flame.name='town fire flames';flame.visible=false;G.add(flame);
    const mesh=(list,mat,par,name)=>{if(!list.length)return;const m=new THREE.Mesh(tfMerge(list),mat);m.name=name;par.add(m);list.forEach(g=>g.dispose());return m;};
    const im=mesh(F.iron,Mt.iron,G,'town fire iron');im.castShadow=true;im.receiveShadow=true;
    for(const [k,o] of [['outer',4],['core',5]]){const m=mesh(F[k],Mt[k],flame,'town fire '+k);if(m)m.renderOrder=o;}
    mesh(F.coal,Mt.coal,flame,'town fire coals');
    for(const [k,mat] of [['hB',Mt.haloB],['hT',Mt.haloT]]){if(!F[k].length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(F[k],3));
      const p=new THREE.Points(g,mat);p.name='town fire halos';p.frustumCulled=false;p.renderOrder=6;flame.add(p);}
    S.group.add(G);S.fire={g:G,flame,lights:F.lights,tris:Math.round(F.tris),n:F.n};S._fire=null;return S.fire;}
  // dusk to midnight: the lamps' dark (tickSettlements' _dark) before 24h
  function townFireSwitch(S,dark){if(!S.fire)return;const lit=dark&&hourNow()>=12;if(S._fire===lit)return;S._fire=lit;S.fire.flame.visible=lit;for(const l of S.fire.lights)l.light.intensity=lit?l.on:0;}
  // the flicker: the flames' cards a little brighter and dimmer together, each light on its own phase (cosmetic)
  function townFireTick(){if(!_tfMats)return;const t=performance.now()*.001,T=TOWNFIRE,k=1+.12*Math.sin(t*9.3)+.08*Math.sin(t*14.1+1.3);
    _tfMats.outer.color.setRGB(T.outer[0],T.outer[1],T.outer[2]).multiplyScalar(T.outer[3]*k);_tfMats.core.color.setRGB(T.core[0],T.core[1],T.core[2]).multiplyScalar(T.core[3]*(.6+.4*k));
    for(const S of SETTLE.values()){if(!S._fire||!S.fire)continue;for(const l of S.fire.lights)l.light.intensity=l.on*(1+.1*Math.sin(t*8.7+l.ph*2.1)+.07*Math.sin(t*13.3+l.ph));}}
  // a lamp post: a stone footing, a lathed iron post with collars and a finial, a scrolled arm and the lantern hung at .42
  function lampPostGeo(){const P=[],add=ironAdd(P);
    add(SK.rbox(.46,.22,.46,.05,1),0x7a746a,0,.09,0,0,0,0,.06);
    add(SK.lathe([[.001,.2],[.12,.2],[.12,.3],[.085,.38],[.07,1.15],[.095,1.2],[.07,1.26],[.055,3.18],[.085,3.22],[.085,3.31],[.001,3.35]],8),IRON,0,0,0);
    add(SK.ball(.055,6,4),IRON2,0,3.4,0);
    add(SK.cyl(.022,.022,.5,5),IRON,0,3.26,.25,Math.PI/2,0,0);add(SK.ball(.035,5,4),IRON2,0,3.26,.5);
    add(SK.torus(.13,.015,3,10,Math.PI*1.1),IRON,0,3.13,.14,0,Math.PI/2,-.1);
    add(SK.cyl(.012,.012,.08,4),IRON,0,3.23,.42);lanternCage(add,.13,.36,.42,2.85);
    return mergeParts(P);}
  // a door lantern: a wall plate, a bracket with a scroll under it, the lantern hung at .25 out, its middle at y 0
  function doorLanternGeo(){const P=[],add=ironAdd(P);
    add(SK.rbox(.1,.26,.03,.01,1),IRON,0,.12,.015);add(SK.cyl(.016,.016,.3,4),IRON,0,.14,.15,Math.PI/2,0,0);
    add(SK.torus(.08,.01,3,8,Math.PI),IRON,0,.06,.08,0,Math.PI/2,Math.PI/2);lanternCage(add,.08,.24,.25);return mergeParts(P);}
  // a hanging trade sign: a wall plate, the arm out to 1.3 with a finial, a scrolled brace below it, rings and short chains,
  // and a framed board round the old painted faces (1.0 square at x ±.035, its middle 1.15 out and 2.1 up)
  function tradeSignGeo(){const P=[],add=ironAdd(P);
    add(SK.rbox(.12,.5,.035,.012,1),IRON,0,2.55,.018);add(SK.cyl(.028,.028,1.3,5),IRON,0,2.65,.65,Math.PI/2,0,0);
    add(SK.ball(.045,6,4),IRON2,0,2.65,1.32);
    for(const [r_,y,z] of [[.36,2.32,.34],[.16,2.52,.72]])add(SK.torus(r_,.016,3,10,Math.PI/2),IRON,0,y,z,0,Math.PI/2,Math.PI/2);
    add(SK.cyl(.018,.018,.7,4),IRON,0,2.36,.27,.95,0,0);
    for(const s of [-1,1]){const z=1.15+s*.38;add(SK.torus(.03,.008,3,6),IRON2,0,2.62,z);add(SK.torus(.025,.007,3,6),IRON2,0,2.64,z,0,Math.PI/2,0);}
    add(SK.rbox(.06,1.02,1.02,.015,1),0x4a3a26,0,2.1,1.15,0,0,0,.06);
    for(const [w,h,y,dz] of [[1.12,.06,2.63,0],[1.12,.06,1.57,0],[.06,1.12,2.1,-.53],[.06,1.12,2.1,.53]])add(SK.rbox(.078,h,w===1.12?1.12:.06,.012,1),0x3a2a1a,0,y,1.15+dz,0,0,0,.06);
    return mergeParts(P);}
  function buildTradeSign(group,type,name,doorX,doorZ,tx,tz,ry,y){
    if(type==='barber'){buildBasinSign(group,doorX,doorZ,tx,tz,y);return;}
    const armLen=1.3;const bx=doorX+tx*(armLen-.15),bz=doorZ+tz*(armLen-.15);
    {const m=new THREE.Mesh(tradeSignGeo(),VC_MAT);m.position.set(doorX,y,doorZ);m.rotation.y=ry;m.castShadow=true;group.add(m);} // S258 — the arm, brace, chains and framed board on the kit
    const tex=signTexture(type,name);
    [1,-1].forEach(sd=>{const f=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.0),new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));
      // board faces along the wall: normal = wall tangent
      f.position.set(bx+(-tz)*sd*.035,y+2.1,bz+(tx)*sd*.035);f.rotation.y=ry-Math.PI/2*sd;f.userData.sign=name;group.add(f);}); // front of each face points away from the board
  }
  // S512 — the barber's sign: the furniture kit's three brass basins on an iron arm (no painted board), at the world's scale
  // (the kit is drawn at the rooms' scale, a man 1.28 tall), the arm out from the wall over the door
  function buildBasinSign(group,doorX,doorZ,tx,tz,y){const K=furnKit(),P=K.basinSign(1),m=new THREE.Mesh(K.merge(P.list,true),VC_MAT);
    m.scale.setScalar(1.9);m.position.set(doorX,y+2.32,doorZ);m.rotation.y=Math.atan2(-tz,tx);m.castShadow=true;m.userData.sign='barber';group.add(m);}
  const _txtCache={};
  function textPlane(str,w,h,fg,bg){
    const key=str+'|'+w+'|'+h;
    let tex=_txtCache[key];
    if(!tex){
      const cv=document.createElement('canvas');cv.width=256;cv.height=64;
      const ctx=cv.getContext('2d');ctx.fillStyle=bg||'#6b4a26';ctx.fillRect(0,0,256,64);
      ctx.fillStyle=fg||'#f0e0b8';ctx.font='bold 34px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(str,128,34,240);
      tex=new THREE.CanvasTexture(cv);_txtCache[key]=tex;
    }
    return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:tex}));
  }
  // S1502 — lettering by the road is two faces of one texture, drawn as one mesh, and not drawn at all past `far` (a 0.26 m
  // arm's letters are 2 px at 60 m): each face was its own draw at every distance, 74 of Dunmore's at noon, most 0.1–1.5 km off.
  // `faces` are [x,y,z,ry] about the LOD's own origin; the planks themselves are the posts' meshes and stay.
  const TEXT_FAR={arm:60,board:90};
  function textFaces(str,w,h,fg,bg,faces,far){const one=textPlane(str,w,h,fg,bg),P=[];
    for(const [x,y,z,ry] of faces){const g=one.geometry.clone();g.rotateY(ry);g.translate(x,y,z);P.push(g);}
    const n=P[0].attributes.position.count,ix=P[0].index.array,geo=new THREE.BufferGeometry();
    for(const a of ['position','normal','uv']){const k=P[0].attributes[a].itemSize,arr=new Float32Array(n*k*P.length);P.forEach((g,i)=>arr.set(g.attributes[a].array,i*n*k));geo.setAttribute(a,new THREE.BufferAttribute(arr,k));}
    const idx=[];P.forEach((g,i)=>{for(const v of ix)idx.push(v+i*n);});geo.setIndex(idx);geo.computeBoundingSphere();
    const m=new THREE.Mesh(geo,one.material);P.forEach(g=>g.dispose());one.geometry.dispose();
    const L=new THREE.LOD();L.addLevel(m,0);L.addLevel(new THREE.Object3D(),far);L.userData.textFar=far;return L;}
  // S253 — the signpost and the town's name boards on the kit, each one vertex-coloured mesh (they were boxes): a
  // round weathered post with a cap on a little cairn, arms of plank cut to a point; the name board framed on two round
  // posts with caps and stone footings. The lettering stays the textured planes it was, on the planks' faces.
  function signpostGeo(angs,seed){const r=pRng(seed>>>0),P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.06:j});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+r()*a*2).getHex();
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2+r(),d=.22+r()*.1;add(SK.rbox(.26+r()*.12,.2+r()*.1,.24+r()*.1,.05,1),vary(0x7a746a,.12),Math.cos(a)*d,.06,Math.sin(a)*d,r()*.3,r()*3,r()*.3,.08);}
    add(SK.cyl(.1,.12,3.3,8),vary(0x5a3d1e,.06),0,1.6,0,0,0,0,.08);add(SK.cone(.14,.2,8),0x4a3018,0,3.35,0);
    const sh=new THREE.Shape();sh.moveTo(.1,-.15);sh.lineTo(1.45,-.15);sh.lineTo(1.72,0);sh.lineTo(1.45,.15);sh.lineTo(.1,.15);sh.lineTo(.1,-.15);
    angs.forEach((ang,i)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:false});g.rotateY(-Math.PI/2);g.translate(.06,0,0);const y=2.7-i*.42;
      add(g,vary(0x7a5a36,.1),0,y,0,0,ang,0,.07);add(SK.cyl(.025,.025,.2,5),0x2a2622,Math.sin(ang)*.2,y,Math.cos(ang)*.2,0,ang,Math.PI/2,.02);});
    return mergeParts(P);}
  function nameBoardGeo(seed){const r=pRng(seed>>>0),P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.06:j});
    for(const sx of [-1.25,1.25]){add(SK.cyl(.08,.1,2.45,8),new THREE.Color(0x4a3018).multiplyScalar(.92+r()*.16).getHex(),sx,1.12,0,0,0,0,.08);add(SK.cone(.11,.14,8),0x3a2412,sx,2.42,0);add(SK.rbox(.36,.2,.34,.05,1),0x7a746a,sx,.06,0,0,r()*2,0,.08);}
    add(SK.rbox(2.7,.62,.08,.02,1),0x5a3d20,0,2.0,0,0,0,0,.06);
    for(const y of [2.345,1.655])add(new THREE.BoxGeometry(2.84,.07,.11),0x3a2412,0,y,0,0,0,0,.04);for(const x of [1.385,-1.385])add(new THREE.BoxGeometry(.07,.76,.11),0x3a2412,x,2.0,0,0,0,0,.04);
    return mergeParts(P);}
  function buildSignpost(x,z,arms){ // arms: [{label, tx, tz}]
    const y=worldH(x,z);const angs=arms.map(a=>Math.atan2(a.tx-x,a.tz-z)); // yaw toward target (+z forward)
    const post=new THREE.Mesh(signpostGeo(angs,Math.round(x)*7+Math.round(z)),VC_MAT);post.position.set(x,y,z);post.castShadow=true;post.receiveShadow=true;post.userData.signpost=true;sc.add(post);
    arms.forEach((a,i)=>{
      const g=textFaces(a.label,1.3,.26,null,null,[[.068,0,.85,Math.PI/2],[-.068,0,.85,-Math.PI/2]],TEXT_FAR.arm);g.position.set(x,y+2.7-i*.42,z);g.rotation.y=angs[i];
      sc.add(g);
    });
    STATIC_SOL.push({cx:x,cz:z,rx:.25,rz:.25});
  }
  function buildSiteMarkers(){}
  function buildSiteMarkersFor(c){
    const stone=new THREE.MeshLambertMaterial({color:0x7a746a});
    c.sites.forEach(t=>{
      if(t.pad<=0)return;
      // a wooden name board on two posts beside each road in, facing the road
      const outs=ROAD_DEFS.filter(d=>d.a===t.id||d.b===t.id).map(d=>SITE[d.a===t.id?d.b:d.a]).filter(Boolean);
      if(!outs.length)return;
      outs.slice(0,3).forEach(o=>{const dx=o.x-t.x,dz=o.z-t.z,L=Math.hypot(dx,dz)||1;const ux=dx/L,uz=dz/L;const bx=t.x+ux*(t.pad+3)-uz*3.4,bz=t.z+uz*(t.pad+3)+ux*3.4;const y=worldH(bx,bz);const ang=Math.atan2(ux,uz);
        const board=new THREE.Mesh(nameBoardGeo(Math.round(bx)*7+Math.round(bz)),VC_MAT);board.position.set(bx,y,bz);board.rotation.y=ang;board.castShadow=true;board.receiveShadow=true;board.userData.nameBoard=true;sc.add(board); // S253 — framed, on round posts (it was three boxes)
        {const nb=textFaces(t.name,2.5,.5,'#f4e6c0','#3a2a16',[[0,0,.05,0],[0,0,-.05,Math.PI]],TEXT_FAR.board);nb.position.set(bx,y+2.0,bz);nb.rotation.y=ang;sc.add(nb);}
        STATIC_SOL.push({cx:bx,cz:bz,rx:1.4,rz:.3});});
      const o=outs[0];const dx=o.x-t.x,dz=o.z-t.z,L=Math.hypot(dx,dz);
      const sx=t.x+dx/L*(t.pad+4)+(-dz/L)*4,sz=t.z+dz/L*(t.pad+4)+(dx/L)*4;
      buildSignpost(sx,sz,outs.map(s=>({label:s.name,tx:s.x,tz:s.z})));
    });
  }
  // Roadside camps (Session 9): every ~260u along a road, 16u off to one side —
  // two tents, a fire, a bedroll you can rest on (and take a banked level).
  const beds=[];
  function buildCamps(){}
  const CAMP_PIECES=[[-2.6,-1.2,1.4],[2.4,-1.6,1.4],[0,1.2,.8],[-.2,3.6,.8]]; /* a road camp's two tents, its fire and its bed: x, z off its middle, and the reach of each */
  function buildCampsFor(c,k){
    let n=0;const LD=LOADED.get(k);if(!LD)return 0;
    LD.roads.forEach((rd,ri)=>{
      if(rd.def.via==='spur')return;
      let acc=120+hash01(ri,3,201)*120;
      for(let i=1;i<rd.pts.length;i++){
        const a=rd.pts[i-1],b=rd.pts[i];acc+=Math.hypot(b.x-a.x,b.z-a.z);
        if(acc<260)continue;acc=0;
        const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,side=hash01(ri,i,202)<.5?-1:1;
        /* S2934 — no tent, fire or bed on a road's bed: a tunnel's lane or a door's spur (which lay no stamp) can pass 16 m off the road the
           camp is beside (Zarassa's lane b ran through camp_9,4_11_17's second tent). A spot a road crosses takes the road's other side, or none */
        const onRd=(x,z)=>CAMP_PIECES.some(([ox,oz,r])=>{const q=roadInfo(x+ox,z+oz);return q&&q.d<ROAD_HALF+r+1;});
        let cx=b.x+(-dz/L)*side*16,cz=b.z+(dx/L)*side*16;
        if(onRd(cx,cz)){cx=b.x+(dz/L)*side*16;cz=b.z-(dx/L)*side*16;if(onRd(cx,cz))continue;}
        if(worldH(cx,cz)<1.5||slopeNormalY(cx,cz)<.75)continue;
        if(SITES.some(t=>t.pad>0&&Math.hypot(cx-t.x,cz-t.z)<t.pad+60))continue;
        if(stampAt(cx,cz)||stampsNear(cx,cz).some(o=>o.farm&&Math.hypot(cx-o.x,cz-o.z)<o.r+18))continue; /* S1455 — nor on a farm's yard or its edge */
        const cs=addStamp({id:'camp_'+k+'_'+ri+'_'+i,kind:'door',x:cx,z:cz,r:7,blend:9,cell:k});LD.stamps.push(cs);
        const y=worldH(cx,cz);
        [[-2.6,-1.2,.4],[2.4,-1.6,2.6]].forEach(([ox,oz,ry],ti)=>{const t=new THREE.Mesh(campTentGeo(ri+i+ti),VC_MAT);t.position.set(cx+ox,worldH(cx+ox,cz+oz),cz+oz);t.rotation.y=ry;t.castShadow=true;t.receiveShadow=true;t.userData.roadCamp=true;sc.add(t); // S254 — the bandit camp's ridge tent (it was an open cone on a pole)
          STATIC_SOL.push({cx:cx+ox,cz:cz+oz,rx:1.4,rz:1.4});});
        {const q=x=>new THREE.Color(x),P=[];for(let s=0;s<9;s++){const a=s/9*Math.PI*2;P.push({geo:cragGeo(.24,s+ri+3),color:q(0x5a5650).multiplyScalar(.85+(s%3)*.12),x:Math.cos(a)*.85,z:1.2+Math.sin(a)*.85,y:.1,ry:-a,jitter:.06});} // S254 — the bandit camp's fire ring and logs (seven dodecahedra), a blanket with its head rolled and a pack (two boxes)
          for(let s=0;s<3;s++){const a=s/3*Math.PI*2+.4;P.push({geo:SK.cyl(.07,.09,.9,6),color:q(0x3a2818),x:Math.cos(a)*.22,z:1.2+Math.sin(a)*.22,y:.18,rx:Math.PI/2-.35,ry:-a+Math.PI/2,jitter:.08});}
          const bx0=-.2,bz0=3.6,cr=Math.cos(.3),sr=Math.sin(.3),at=(u,w)=>[bx0+u*cr+w*sr,bz0-u*sr+w*cr];
          {const [x,z]=at(0,.1);P.push({geo:SK.rbox(.72,.06,1.4,.025,1),color:q(0x6a5a3a),x,z,y:worldH(cx+x,cz+z)-y+.04,ry:.3,jitter:.1});}
          {const [x,z]=at(0,-.72);P.push({geo:SK.cyl(.11,.11,.74,8),color:q(0x7a6a48),x,z,y:worldH(cx+x,cz+z)-y+.11,ry:.3,rz:Math.PI/2,jitter:.08});}
          {const [x,z]=at(-.62,-.5);P.push({geo:SK.rbox(.34,.4,.26,.06,1),color:q(0x5a3a1e),x,z,y:worldH(cx+x,cz+z)-y+.2,ry:.3+.4,jitter:.06});}
          const m=new THREE.Mesh(mergeParts(P),VC_MAT);m.position.set(cx,y,cz);m.castShadow=true;m.receiveShadow=true;m.userData.roadCamp=true;sc.add(m);}
        const ember=new THREE.LOD();ember.addLevel(new THREE.Mesh(new THREE.SphereGeometry(.24,6,6),new THREE.MeshBasicMaterial({color:0xff7a22})),0);ember.addLevel(new THREE.Object3D(),300);ember.position.set(cx,y+.2,cz+1.2);sc.add(ember); /* S1502 — a 0.24 m ember is under a pixel past 300 m */
        const fl=regLight(0xff8a30,1.1,9,'cell:'+k);fl.position.set(cx,y+.9,cz+1.2);STATIC_SOL.push({cx,cz:cz+1.2,rx:.8,rz:.8});
        const bx=cx-.2,bz=cz+3.6;
        beds.push({x:bx,z:bz,cell:k});n++;
      }
    });
    return n;
  }
  function homeLoaded(){
    const A=SITE.ashenmoor;if(!A)return;ASH_X=A.x;ASH_Z=A.z;
    const rd=ROADS.find(r=>r.def.a==='ashenmoor'&&r.def.b==='hearthwick');
    if(rd){let i=rd.pts.findIndex(q=>Math.hypot(q.x-ASH_X,q.z-ASH_Z)>62);if(i<1)i=1;const q=rd.pts[i],n=rd.pts[Math.min(rd.pts.length-1,i+2)];spawn.x=q.x;spawn.z=q.z;spawn.yaw=Math.atan2(-(n.x-q.x),-(n.z-q.z));}
    else{spawn.x=ASH_X;spawn.z=ASH_Z-62;}
  }
  function buildTrader(){
    // A canvas tent, a fire, and Fen the trader — the stopgap merchant until
    // the settlement generator lands in Session 3. Interact opens the
    // general-goods shop directly (see talkNPC hook).
    const x=ASH_X+18,z=ASH_Z-12,y=worldH(x,z);
    const canvas=new THREE.MeshLambertMaterial({color:0xb8a880,side:THREE.DoubleSide});
    const tent=new THREE.Mesh(new THREE.ConeGeometry(3.2,3.4,4,1,true),canvas);tent.rotation.y=Math.PI/4;tent.position.set(x,y+1.7,z);tent.castShadow=true;sc.add(tent);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,3.6,5),new THREE.MeshLambertMaterial({color:0x4a3018}));pole.position.set(x,y+1.8,z);sc.add(pole);
    STATIC_SOL.push({cx:x,cz:z,rx:2.4,rz:2.4});
    // fire
    const fx=x+4.5,fz=z+1.5,fy=worldH(fx,fz);
    const stone=new THREE.MeshLambertMaterial({color:0x5a5450});
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const m=new THREE.Mesh(new THREE.DodecahedronGeometry(.28,0),stone);m.position.set(fx+Math.cos(a)*.75,fy+.18,fz+Math.sin(a)*.75);sc.add(m);}
    const ember=new THREE.Mesh(new THREE.SphereGeometry(.28,6,6),new THREE.MeshBasicMaterial({color:0xff7a22}));ember.position.set(fx,fy+.22,fz);sc.add(ember);
    const fl=regLight(0xff8a30,1.4,12,'trader');fl.position.set(fx,fy+1,fz);
    STATIC_SOL.push({cx:fx,cz:fz,rx:.9,rz:.9});
    // Fen
    const def={name:'Fen',role:'trader',x:x+2.6,z:z+3.4,bCol:0x6a4a2a,sCol:0xd4a878,
      shop:{id:'trader_fen',name:"Fen's Wagon",keeper:'Fen',type:'misc',tagline:'"Anything you\'re carrying, I\'ll price. Anything I\'m carrying, you\'ll want."'}};
    const g=buildNPCMesh(def);g.position.set(def.x,worldH(def.x,def.z),def.z);g.rotation.y=Math.PI*.8;sc.add(g);
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.06,6,6),new THREE.MeshBasicMaterial({color:0xffdd00}));dot.position.set(def.x,worldH(def.x,def.z)+1.5,def.z);dot.visible=false;sc.add(dot);
    npcs.push({g,dot,def,wa:0,wt:0,ph:0,_static:true});
    STATIC_SOL.push({cx:def.x,cz:def.z,rx:.35,rz:.35});
  }
  const npcs=[];let _curSettle=null;
  // ═══ NPC SCHEDULES (Session 10) ══════════════════════════════════════
  // One person, one life: the street mesh and the interior mesh are the
  // same character at different hours. Keepers are behind their counter
  // 8–18, out to the inn in the evening, home at night; residents wander
  // the plaza by day, drink in the evening, sleep at night; villagers roam
  // by day; guards patrol gate ↔ plaza around the clock.
  /* S2632 — the night stays at 21: A's table puts it at 23, but the burglary's household is home and awake 21–23 (SLEEP_H, S1437) and an
     empty home until 23 would end that; asked as a decision */
  const HRS={shopOpen:8,shopClose:18,eve:18,night:21,dawn:7};
  // S2630 (Michael's B on #1971, a town's day; docs/design/a-towns-day.md, A's table) — a shop keeps its trade's hours, not the one 8–18:
  // the forge (the 'weapon' shop is the smithy) and the shipwright 7–17, the apothecary 9–17, the armourer 9–18, the goods shop 9–19, the
  // barber 10–18 (its close the page leaves where it was); the inn takes the residents from 17 (HRS.inn, was the evening's 18). Any other
  // type keeps 8–18. Read from the clock; nothing saved.
  const SHOP_HRS={weapon:[7,17],forge:[7,17],shipwright:[7,17],potion:[9,17],apothecary:[9,17],armor:[9,18],armoury:[9,18],misc:[9,19],goods:[9,19],barber:[10,18]};
  HRS.inn=17;
  function shopHours(t){return SHOP_HRS[t]||[HRS.shopOpen,HRS.shopClose];}
  // S2632 (#1971 B, A's second session) — the street by the hour. A resident's share (0–1, fixed by name and town) says which part of the
  // day's crowd they are: 7–9 everyone at a work spot (the market house, the quay, the farm's yard; the square where a town has none),
  // 9–13 the square holds 60% (a share under .6; the rest stay at work), 13–17 all of it, 17–21 a fifth (under .2) and the rest at the inn.
  // The watch's handover is seen at the gate: both men set out an hour and a quarter before (5:15 and 17:45; a game minute is a real second, and Dunmore's
  // watch ends its beat 80 m off, 70 s away), at a brisk 1.2 m/s, by the streets, and stand together at the gate until 2 game minutes past 6:30 and 19:00. The day man is
  // the constable, or in a walled town with a night watch the first gate guard.
  const SQ_SHARE={am:.6,eve:.2},HANDOVER=[6.5,19],HAND_MIN=2/60,HAND_EARLY=1.25,HAND_SPD=1.2;
  /* a resident's share is their rank in the town's list of residents by a hash of the name (so 60% is 60% of the town, not of a roll); anyone else, the hash */
  function dayShare(n){if(n._share!=null)return n._share;const d=n.def||{},S=n._settle,key=x=>pHash((x.name||'')+'|'+((S&&S.site&&S.site.id)||d._siteId||'')+'|share');
    if(S&&S.residents&&S.residents.length){if(!S._shares){S._shares=new Map();const L=S.residents.map(r=>r.def).sort((a,b)=>key(a)-key(b)||(a.name<b.name?-1:1));L.forEach((x,i)=>S._shares.set(x,(i+.5)/L.length));}
      if(S._shares.has(d))return n._share=S._shares.get(d);}
    return n._share=(key(d)%1000)/1000;}
  function workSpots(S){if(!S)return [];const k=(S.npcs||[]).length+'|'+(S.houses||[]).length;if(S._work&&S._workK===k)return S._work;const W=[];
    for(const x of S.houses||[])if(x.type==='market'&&x.exitX!=null)W.push({x:x.exitX,z:x.exitZ,kind:'market'});
    for(const m of S.npcs||[])if(m.sched&&m.sched.type==='harbour'&&m.sched.door)W.push({x:m.sched.door.x,z:m.sched.door.z,kind:'quay'});
    try{const Y=farmYard(S);if(Y&&Y.door)W.push({x:Y.door.x,z:Y.door.z,kind:'yard'});}catch(e){}
    S._work=W;S._workK=k;return W;}
  function workSpotOf(n){const W=workSpots(n._settle);if(!W.length)return null;return W[Math.floor(dayShare(n)*997)%W.length];}
  function handoverGate(S){const G=guardsOf(S),gd=G.find(m=>m.sched.type==='guard'),w=G.find(m=>m.sched.type==='watch');return gd?gd.sched.a:w?w.sched.a:null;}
  function inHandover(h,early){for(const H of HANDOVER)if(h>=H-early&&h<H+HAND_MIN)return true;return false;}
  function hourNow(){return (typeof gameHour==='function')?gameHour():12;}
  function npcInsideNow(house){
    const h=hourNow(),t=house.type;
    if(house.siteId==='ashenmoor'&&storyRuin('ashenmoor')&&ASH_SURVIVORS.includes(house.keeper))return true; // S269 — Edna can't walk; Oswin won't leave
    if(t==='inn')return h>=6||h<2;
    if(t==='church')return h>=6&&h<21;
    if(t==='castle')return h>=8&&h<20;
    if(t==='guild_f'||t==='guild_m')return true;
    if(t==='cabin'||t==='cellar'||t==='tower'||t==='chapel'||t==='byre'||t==='barn'||t==='huntcabin'||t==='market'||t==='academy')return false; /* S1963 — nor the academy's library; S1480 — and a farm's byre (S1475, and its barn): nobody keeps them; S1905, nor the room over a market house */
    if(t==='home'){if(house.shuttered)return false;if(house.ownedByPlayer||ownedHouse(house.id))return false;return h>=(house.farm&&!feastNow(house.siteId)?HRS.eve:HRS.night)||h<HRS.dawn;} /* S1471 — a farmer is in from the evening (#762 A) */
    {const H=shopHours(t);return h>=H[0]&&h<H[1];} // shops, by their trade (S2630)
  }
  function shopClosedNow(house){const t=house.type;if(t==='home'||t==='inn'||t==='church'||t==='castle'||t==='guild_f'||t==='guild_m'||t==='cabin'||t==='cellar'||t==='tower'||t==='chapel'||t==='byre'||t==='barn'||t==='huntcabin'||t==='market'||t==='academy')return false;return !npcInsideNow(house);} /* S1480 — a byre (S1475, a barn) is never locked */
  // S2647 — market day (marketOn, 60-shop.js) fills the town's square from 7 to 15 the same way (a-towns-day.md's B)
  // S2313 — and a festival fills the squares of its island’s towns that keep it (festivalHere, 60-shop.js)
  // S2205 — a feast fills every square; a town keeping a wedding today (*A Fish for the Wedding*'s fine fish brought, erWeddingAt) fills its own
  // square the same way, for that town and that day (backlog A, the fish's hook owed to the look builder)
  function feastNow(siteId){return typeof feastOn==='function'&&!!feastOn()||!!siteId&&typeof festivalHere==='function'&&!!festivalHere(siteId)||!!siteId&&!!(worldState.quests&&worldState.quests.length)&&typeof erWeddingAt==='function'&&erWeddingAt(siteId)||!!siteId&&typeof marketOn==='function'&&marketOn(siteId);} /* asked only with a journal: QJ() would make one; S2647 — and a market day, 7 to 15, fills its own town's square (#1971 B) */
  function feastR(r,f){return f?Math.min(r,18):r;}
  function scheduleFor(n,h){
    try{if(typeof QUEST_DEFS!=='undefined'&&n.def&&QUEST_DEFS.some(q=>q.giver===n.def.name&&(qState(q.id)==='available'||qState(q.id)==='active'||qState(q.id)==='reward')||qState(q.id)==='active'&&(q.objectives||[]).some(o=>o.type==='talk_to'&&o.npc===n.def.name)))return {go:(n.sched&&n.sched.door)||{x:n.def.x,z:n.def.z},idle:true};}catch(e){} // v80 — a quest giver is always findable (S236: and whoever an active quest sends you to)
    const sc_=n.sched;if(!sc_)return {idle:true};
    const eve=h>=HRS.eve&&h<HRS.night,night=h>=HRS.night||h<HRS.dawn,day=!eve&&!night,fst=feastNow(n.def&&n.def._siteId||n._settle&&n._settle.site&&n._settle.site.id); /* the person's own town first: a resident's _settle can name the town built before theirs (S2205 found Hearthwick’s on Ashenmoor) */
    switch(sc_.type){
      case 'keeper': {const H=shopHours(sc_.shop);
        if(h>=H[0]&&h<H[1])return {hide:true};
        // S273 — the sea tutorial sends you to buy a ship: until you have one, the shipwright waits at his door out of hours (S236's rule)
        if(sc_.shop==='shipwright'&&!worldState.ship&&TUT().sea&&TUT().sea.step==='ship')return {go:sc_.door,idle:true};
        if(h>=H[1]&&h<HRS.night)return sc_.inn?{go:sc_.inn,thenHide:true}:{go:sc_.door,idle:true}; /* S2630 — from their own close to the inn */
        if(night)return {hide:true};
        return {go:sc_.door,idle:true};} // dawn: at the door before opening
      case 'innkeeper': return {hide:true};
      case 'harbour': return night?{hide:true}:{go:sc_.door,idle:true}; // v80 S235 — at his post on the quay from 7 to 21
      // S554 — a feast day fills the square (DECISION #132's rule): residents and villagers keep to it, within 18 of
      // its middle (a resident's reach is the whole pad, 50–90), from morning until night, where on any other day the evening takes them home or to the inn
      case 'resident': {
        if(night)return {hide:true};
        const u=dayShare(n),sq={wander:sc_.plaza,r:feastR(sc_.padR||14,fst)};if(fst)return sq;
        if(h>=HRS.inn)return u<SQ_SHARE.eve?sq:sc_.inn?{go:sc_.inn,thenHide:true}:{go:sc_.door,idle:true}; /* S2630 — the inn from 17; S2632 — a fifth keep the square until 21 */
        if(h<9||h<13&&u>=SQ_SHARE.am){const w=workSpotOf(n);if(w)return {wander:w,r:w.kind==='market'?7:4,from:sc_.door,work:w.kind};} /* S2632 — the morning's work */
        return sq;}
      // S1471 (Michael's A on #762) — a farmer keeps the yard by day, from the yard door to the spots of it (farmYard), and goes in by
      // that door at evening; on a feast day the square, as a resident, from the front door. No yard read: a resident's day.
      case 'farmer': {const Y=sc_.yard;
        if(night)return {hide:true};
        if(fst||!Y)return {wander:sc_.plaza,r:feastR(sc_.padR||14,fst),from:sc_.door};
        if(eve)return {go:Y.door,thenHide:true,from:Y.door,yard:Y};
        return {pts:Y.pts,from:Y.door};}
      case 'villager':
        if(night||eve&&h>=20&&!fst)return {hide:true};
        if(h<9&&!fst&&!n.def._lord){const w=workSpotOf(n);if(w)return {wander:w,r:4,work:w.kind};} /* S2632 — 7–9 at the yard or the quay, then the square */
        return {wander:sc_.plaza,r:feastR(sc_.padR||14,fst)};
      case 'guard': {if(inHandover(h,HAND_EARLY)&&guardsOf(n._settle).some(m=>m.sched.type==='watch')){const G=handoverGate(n._settle);if(G===sc_.a)return {go:G,idle:true,route:true,handover:true};} /* S2632 — the gate guard meets the night man */
        const B=(h>=19||h<6.5)&&beatOf(n._settle);return B?{beat:B}:{patrol:[sc_.a,sc_.b]};} // v80 S166 — the lantern beat after dark
      case 'constable': {if(inHandover(h,HAND_EARLY)){const G=handoverGate(n._settle);if(G)return {go:G,idle:true,route:true,handover:true};} /* S2632 — out at 6:15 to the gate; at 18:45 to it */
        return (h>=19||h<6.5)?{hide:true}:{patrol:[sc_.a,sc_.b]};} // S268 — the day constable, the watchman's other half
      case 'watch': {if(inHandover(h,HAND_EARLY)){const G=handoverGate(n._settle);if(G)return {go:G,idle:true,route:true,handover:true};} /* S2632 — from 6:00 to the gate; out at 18:45 */
        if(!(h>=19+HAND_MIN||h<6.5))return {hide:true};const B=beatOf(n._settle);return B?{beat:B}:{patrol:[sc_.a,sc_.b]};}
      case 'lost': return {idle:true};
      default: return {idle:true};
    }
  }
  // The watch goes by the streets: a breadth-first search over a one-unit grid of the pad (built once per town), the
  // path pulled straight wherever the line is clear. Returns the turning points from a to b, not b itself; [] when
  // the line is clear or no way is found (he walks the direct line as before).
  /* S2670 — two grids, both read when the town stands: the town's ways meet its dressing as any later solid (S378's check below), while the
     night beat's (nd) never do, so the watch keeps its pace and its doors; a townsperson's own step goes through the dressing (solidAtNpc) */
  function townRoute(S,nd){const KR=nd?'_routeNd':'_route',KG=nd?'_routeGridNd':'_routeGrid';if(S[KR])return S[KR];const cx=S.site.x,cz=S.site.z,solidAt_=nd?solidAtNpc:solidAt;
    const R=Math.ceil((S.site.pad||40)+8),N=2*R+1,sol=new Uint8Array(N*N);
    const fill=()=>{for(let j=0;j<N;j++)for(let i=0;i<N;i++)sol[j*N+i]=solidAt_(cx-R+i,cz-R+j)?1:0;
};fill();S[KG]={R,N,sol}; /* S2023 — the directions' walk (wayWalk) reads this grid too */
    const cel=p=>[Math.max(0,Math.min(N-1,Math.round(p.x-cx+R))),Math.max(0,Math.min(N-1,Math.round(p.z-cz+R)))];
    const find=(s0,g0)=>{const prev=new Int32Array(N*N).fill(-1);prev[s0]=s0;const q=[s0],si=s0%N,sj=(s0-si)/N,E=!!sol[s0],esc=(i,j)=>E&&Math.abs(i-si)<=2&&Math.abs(j-sj)<=2; /* S2670 — the cells round where he stands may be stepped through: a man pressed into a wall's margin walks out of it; S2730 — only when his own cell is solid (from a clear one esc let every way cut the wall's margin) */
      for(let h=0;h<q.length&&prev[g0]<0;h++){const c=q[h],ci=c%N,cj=(c-ci)/N;
        for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=N||nj>=N)continue;const k=nj*N+ni;
          if(prev[k]>=0||(sol[k]&&k!==g0&&!esc(ni,nj)))continue;if(di&&dj&&!esc(ni,nj)&&(sol[cj*N+ni]||sol[nj*N+ci]))continue;prev[k]=c;q.push(k);}}
      if(prev[g0]<0)return null;const ks=[];for(let c=g0;c!==s0;c=prev[c])ks.push(c);ks.push(s0);return ks.reverse();};
    // S378 — the grid is read once, but solids go on arriving after the town is built (the chunks' trees and rocks, the
    // town's own later pieces): 3,710 solid cells at Dunmore's build, 3,928 six minutes on. A way through a cell gone solid
    // since held a guard against it for good, and asking again gave him the same way. Each way is checked against the
    // world as it is now: a cell gone solid is marked and the way found again; no way at all reads the whole grid afresh, once.
    // S513 — his own cell is the nearest by rounding, unless he stands clear and its centre is inside a solid (at its edge, in a corner:
    // CI held a guard so at 38.57 units for good); then the corner of the lattice round him nearest that he can walk to straight.
    const startCel=p=>{const c0=cel(p);if(!solidAt_(cx-R+c0[0],cz-R+c0[1])||solidAt_(p.x,p.z))return c0;const fi=Math.floor(p.x-cx+R),fj=Math.floor(p.z-cz+R);let best=null,bd=1e9;
      for(const [i,j] of [[fi,fj],[fi+1,fj],[fi,fj+1],[fi+1,fj+1]]){if(i<0||j<0||i>=N||j>=N)continue;const x=cx-R+i,z=cz-R+j;let ok=true;
        for(let t=1;t<=6&&ok;t++)if(solidAt_(p.x+(x-p.x)*t/6,p.z+(z-p.z)*t/6))ok=false;
        const d=Math.hypot(x-p.x,z-p.z);if(ok&&d<bd){bd=d;best=[i,j];}}
      return best||cel(p);};
    S[KR]=(a,b,raw)=>{const [ai,aj]=startCel(a),[bi,bj]=cel(b),s0=aj*N+ai,g0=bj*N+bi;let ks=null,fresh=false;
      for(let tries=0;tries<12;tries++){ks=find(s0,g0);
        if(!ks){if(fresh)break;fill();fresh=true;continue;}
        let stale=false;for(let i=1;i<ks.length-1;i++){const k=ks[i];if(!sol[k]&&solidAt_(cx-R+k%N,cz-R+Math.floor(k/N))){sol[k]=1;stale=true;}} /* S2730 — only a cell the grid held clear is stale: one stepped through by esc is solid already, and counting it held every way out of a wall's margin stale for all twelve tries ([]) */
        if(!stale)break;ks=null;}
      if(!ks)return [];const cells=ks.map(c=>({x:cx-R+c%N,z:cz-R+Math.floor(c/N)})); // S247 — his own cell first: from a corner the line to the first turn can cut the wall
      if(raw)return cells; // S247 — every cell of the way, for a man the pulled-straight path has already failed
      const clearL=nd?(ax,az,bx,bz)=>{const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.6));for(let i=1;i<n;i++){const t=i/n;if(solidAtNpc(ax+(bx-ax)*t,az+(bz-az)*t))return false;}return true;}:clearLine; /* the beat's way pulled straight past the dressing too */
      const out=[];let from=a;for(let i=0;i<cells.length-1;i++){if(!clearL(from.x,from.z,cells[i+1].x,cells[i+1].z)){out.push(cells[i]);from=cells[i];}}return out;};
    return S[KR];}
  // v80 S166 — the night watch's beat: a loop through the street in front of every shop door, in order round the
  // town's centre, so a lantern passes each locked shop in turn. Built once per settlement; null where there are no shops.
  function beatOf(S){if(!S||!S.site)return null;if(S._beat!==undefined)return S._beat;
    const cx=S.site.x,cz=S.site.z;const P=(S.houses||[]).filter(x=>/weapon|armor|potion|misc/.test(x.type)&&x.keeper&&x.exitX!=null).map(x=>({x:x.exitX,z:x.exitZ,house:x.id}));
    P.sort((a,b)=>Math.atan2(a.z-cz,a.x-cx)-Math.atan2(b.z-cz,b.x-cx));if(P.length===1)P.push({x:cx+4,z:cz+4});
    const route=townRoute(S,true);
    const B=[];for(let i=0;i<P.length;i++){B.push(P[i]);if(P.length>1)B.push(...route(P[i],P[(i+1)%P.length]));}
    S._beat=B.length?B:null;return S._beat;}
  // With the town's favour at −2 or worse (canon §12), the nearest guard on duty trails you while you are on its pad
  // and out of doors; one per town, kept until he goes off duty or you leave.
  function pickFollowers(h,now){const out=!((typeof isInterior==='function')&&isInterior());
    for(const S of SETTLE.values()){if(!S.site)continue;const G=guardsOf(S);let f=null;
      if(out&&favor(S.site)<=-2&&Math.hypot(px-S.site.x,pz-S.site.z)<(S.site.pad||40)){
        const ok=n=>n.g.visible&&!n._drawn&&!(n._scared&&now<n._scared)&&!scheduleFor(n,h).hide;
        if(S._follower&&G.includes(S._follower)&&ok(S._follower))f=S._follower;
        else{let bd=1e9;for(const n of G){if(!ok(n))continue;const T=targetOf(n),d=Math.hypot(T.x-n.g.position.x,T.z-n.g.position.z);if(d<bd){bd=d;f=n;}}}}
      S._follower=f;for(const n of G)n._follow=(n===f);}}
  // Guards carry a torch after dark: stick + flame + a small point light.
  function ensureTorch(n){
    if(n._torch)return n._torch;
    const t=new THREE.Group();
    const stick=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,.5,5),new THREE.MeshLambertMaterial({color:0x4a3018}));stick.position.y=.25;t.add(stick);
    const head=new THREE.Mesh(new THREE.CylinderGeometry(.05,.04,.1,6),new THREE.MeshLambertMaterial({color:0x2a2018}));head.position.y=.53;t.add(head);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.06,.16,6),new THREE.MeshBasicMaterial({color:0xffa030}));flame.position.y=.66;t.add(flame);
    const l=regLight(0xff9a40,1.1,7,'npc');l.follow=t;t.userData.light=l;
    t.scale.set(.55,.55,.55);const rig=n.g.userData.rig;
    if(rig&&rig.B.wrL){t.position.set(0,-.05,.05);t.rotation.x=-.45;rig.B.wrL.add(t);} // S153 — in the left hand
    else{t.position.set(-.26,.42,.14);t.rotation.z=.3;n.g.add(t);}
    n._torch=t;return t;
  }
  // A line over a head, for the duel's yard (87). Two townsfolk who meet stop and face each other, and say nothing
  // you can read: no bubble over a head while you walk about (Michael, 18 Oct 2026; Session 1431).
  const _bubbleTex={};
  function bubbleFor(text){
    if(_bubbleTex[text])return _bubbleTex[text];
    const cv=document.createElement('canvas');cv.width=256;cv.height=64;const ctx=cv.getContext('2d');
    ctx.fillStyle='rgba(240,228,200,.92)';ctx.strokeStyle='#4a3a26';ctx.lineWidth=3;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(4,4,248,44,10):ctx.rect(4,4,248,44);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(118,48);ctx.lineTo(128,60);ctx.lineTo(138,48);ctx.fill();
    ctx.fillStyle='#2a1c10';ctx.font='20px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,27,236);
    const tex=new THREE.CanvasTexture(cv);_bubbleTex[text]=tex;return tex;
  }
  function sayBubble(n,text){
    if(n._bubble){n.g.remove(n._bubble);}
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:bubbleFor(text),transparent:true,depthTest:false}));sp.scale.set(1.6,.4,1);sp.position.set(0,1.95,0);n.g.add(sp);n._bubble=sp;n._bubbleT=3.2;
  }
  let _chatT=0;
  function tickChatter(dt){
    for(const n of npcs){if(n._met>0)n._met-=dt;if(n._bubble){n._bubbleT-=dt;if(n._bubbleT<=0){n.g.remove(n._bubble);n._bubble=null;}}}
    _chatT-=dt;if(_chatT>0)return;_chatT=1.2;
    const near=npcs.filter(n=>n.g.visible&&!n._bubble&&Math.hypot(px-n.g.position.x,pz-n.g.position.z)<45);
    for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){
      const a=near[i],b=near[j];if(a._bubble||b._bubble||a._met>0||b._met>0)continue;
      const d=Math.hypot(a.g.position.x-b.g.position.x,a.g.position.z-b.g.position.z);
      if(d<2.4&&Math.random()<.35){
        a.g.rotation.y=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z);b.g.rotation.y=a.g.rotation.y+Math.PI;
        a.wt=Math.max(a.wt||0,4);b.wt=Math.max(b.wt||0,4);a._tgt=null;b._tgt=null;a._met=b._met=4.1;
      }
    }
  }
  // S1478 — the way to a farm's yard door over the yard's own spots (farmYard's 1 m grid, each 0.45 m clear of the solids), from the spot
  // nearest (x, z): breadth first, a spot's neighbours the eight round it, the door's step joined to the spots within 1.6 m of it
  function yardPath(Y,x,z){const P=Y.pts,D=Y.door,N=P.length;if(!N)return [];
    let s0=0,b=1e9;for(let i=0;i<N;i++){const d=Math.hypot(P[i].x-x,P[i].z-z);if(d<b){b=d;s0=i;}}
    const prev=new Int32Array(N).fill(-1);prev[s0]=s0;const q=[s0];let end=-1;
    for(let h=0;h<q.length&&end<0;h++){const i=q[h];if(Math.hypot(P[i].x-D.x,P[i].z-D.z)<=1.6){end=i;break;}
      for(let j=0;j<N;j++)if(prev[j]<0&&Math.hypot(P[j].x-P[i].x,P[j].z-P[i].z)<=1.5){prev[j]=i;q.push(j);}}
    if(end<0)return [];const out=[];for(let i=end;;i=prev[i]){out.unshift(P[i]);if(i===s0)break;}return out;}
  /* S2670 — what stops a townsperson: the world's solids less the town's dressing (its walls, carts and stacks stop you, not them). The
     guards' straight walk to the beat and the 1 m grid of their ways found pockets in it no way led out of (Dunmore's watch held for nine
     minutes in a yard); the people walk as they did before the dressing. */
  function solidAtNpc(x,z){NPC_THRU_DRESS=true;try{return solidAt(x,z);}finally{NPC_THRU_DRESS=false;}}
  function npcStep(n,tx,tz,spd,dt,near){
    const gx=n.g.position.x,gz=n.g.position.z,dx=tx-gx,dz=tz-gz,d=Math.hypot(dx,dz);
    if(d<(near||.8))return true;
    if(near&&d<spd*dt){n.g.position.x=tx;n.g.position.z=tz;return true;}
    const mx=dx/d*spd*dt,mz=dz/d*spd*dt;
    const try_=(x,z)=>!solidAtNpc(x,z),slide=spd*dt*.2; /* S1160 — a slide along one axis of under a fifth of the step is no headway: with the target dead ahead on one
       axis, a 1e-12 slide along the other "succeeded", reset the count and held Portclare's watch at a wall for ten minutes */
    /* S1166 — along a wall at an angle: the lots stand turned since S1138, and a slide on x or z alone runs into a wall at 20°
       (Portclare's watch, wedged at a house's corner one step from his beat point). The step turned 20° to 80°, the side
       that last worked first, before the slides on one axis */
    const turn=a=>{const c=Math.cos(a),s=Math.sin(a),x=mx*c-mz*s,z=mx*s+mz*c;if(!try_(gx+x,gz+z))return false;n.g.position.x+=x;n.g.position.z+=z;n._turnS=Math.sign(a);return true;};
    if(try_(gx+mx,gz+mz)){n.g.position.x+=mx;n.g.position.z+=mz;}
    else if((()=>{const sd=n._turnS||1;for(let k=1;k<=4;k++){const a=k*.35;if(turn(a*sd)||turn(-a*sd))return true;}return false;})()){}
    else if(Math.abs(mx)>slide&&try_(gx+mx,gz))n.g.position.x+=mx;
    else if(Math.abs(mz)>slide&&try_(gx,gz+mz))n.g.position.z+=mz;
    else{n._stuck=(n._stuck||0)+1;if(n._stuck>40){n._stuck=0;return true;}return false;}
    n._stuck=0;n.g.rotation.y=Math.atan2(dx,dz);
    return false;
  }
  // S357 — a guard walking you down (trailing you at favour −2, or sent after you): the pulled-straight way by the streets,
  // and when he has gained nothing on you for a second and a half (a corner the straight line misses, where npcStep gives
  // up and he stood for good), every cell of the way, as the night beat does (S247)
  function trailStep(n,spd,dt,every){const T=targetOf(n),tx=T.x,tz=T.z,gx=n.g.position.x,gz=n.g.position.z,fd=Math.hypot(tx-gx,tz-gz); /* S542 — co-op rule: whom he runs down is targetOf's */
    if(n._twBest==null||fd<n._twBest-.5){n._twBest=fd;n._twS=0;}else n._twS+=dt;
    if(n._twS>1.5){n._twS=0;n._twBest=fd;n._twRaw=townRoute(n._settle)({x:gx,z:gz},{x:tx,z:tz},true);}
    if(n._twRaw&&n._twRaw.length){const w=n._twRaw[0];npcStep(n,w.x,w.z,spd,dt,.2);if(Math.hypot(w.x-n.g.position.x,w.z-n.g.position.z)<.3)n._twRaw.shift();return;}
    n._fwT=(n._fwT||0)-dt;if(n._fwT<=0){n._fwT=every;const w=townRoute(n._settle)({x:gx,z:gz},{x:tx,z:tz});n._fw=w.length?w[0]:null;}
    const t=n._fw&&Math.hypot(n._fw.x-gx,n._fw.z-gz)>.9?n._fw:{x:tx,z:tz};npcStep(n,t.x,t.z,spd,dt);}
  // Filled in by build() from the road geometry; the fallback is the pad edge.
  const spawn={x:ASH_X,z:ASH_Z-62,yaw:0};
  function tickTownNPCs(dt,now){
    const h=hourNow();
    try{pickFollowers(h,now);}catch(e){}
    for(const n of npcs){
      const gx=n.g.position.x,gz=n.g.position.z;
      const plan=(n._settle&&n._settle.raid)?{hide:true}:scheduleFor(n,h);
      // hidden = indoors somewhere; the interior generator spawns them there
      // arrived-and-hidden holds only while the plan is still "go, then hide": the sea tutorial's "wait at your door" brings the
      // shipwright back out even when he gave up short of the inn (npcStep's no-headway rule since S1160)
      if(!plan.thenHide)n._arrivedHide=false;
      if(plan.hide||(n._arrivedHide)){if(n.g.visible){n.g.visible=false;n.dot.visible=false;}if(n._torch&&n._torch.visible){n._torch.visible=false;n._torch.userData.light.intensity=0;}n._retreated=true;if(plan.hide)n._arrivedHide=false;continue;}
      if(n._drawn)continue; // S157 — drawn against you; the enemy stands in
      if(!n.g.visible){n.g.visible=true;n._retreated=false;const H=plan.from||n.home;n.g.position.set(H.x,worldH(H.x,H.z),H.z);n._tgt=null;}
      n._retreated=false;
      if(n._scared&&now<n._scared){const a=Math.atan2(n.g.position.x-px,n.g.position.z-pz);npcStep(n,n.g.position.x+Math.sin(a)*6,n.g.position.z+Math.cos(a)*6,1.3,dt);n.g.position.y=worldH(n.g.position.x,n.g.position.z);n.dot.position.set(n.g.position.x,n.g.position.y+1.52,n.g.position.z);continue;} // S157 — struck: runs
      const spd=plan.handover?HAND_SPD:n.sched&&n.sched.type==='guard'?.95:.7; /* S2632 — brisk to the handover */
      let moving=false;
      if(n._chase){const T=targetOf(n),fd=Math.hypot(T.x-n.g.position.x,T.z-n.g.position.z); // S239 — sent after you: he runs you down by the streets
        if(fd>1.4){trailStep(n,CHASE_SPD,dt,.6);moving=true;}
        else{n._twBest=null;n._twRaw=null;n.g.rotation.y=Math.atan2(T.x-n.g.position.x,T.z-n.g.position.z);}}
      else if(n._follow){const T=targetOf(n),fd=Math.hypot(T.x-n.g.position.x,T.z-n.g.position.z); // S166 — trailing you at six to eight units
        if(fd>8){trailStep(n,Math.min(3.4,spd+(fd-8)*.6),dt,1);moving=true;}
        else{n._twBest=null;n._twRaw=null;n.g.rotation.y=Math.atan2(T.x-n.g.position.x,T.z-n.g.position.z);}}
      else if(plan.beat){const B=plan.beat;
        if(n._beatI==null||n._beatI>=B.length){const G=guardsOf(n._settle).filter(g=>g.sched.type!=='constable');const k=Math.max(0,G.indexOf(n));n._beatI=Math.floor(k*B.length/Math.max(1,G.length))%B.length;}
        if(n._beatWait>0){n._beatWait-=dt;}
        else{const t=B[n._beatI]; // S247 — a beat point he can't walk straight to (he joins the beat anywhere, or a house is in the way) is reached by the streets
          const td=Math.hypot(t.x-n.g.position.x,t.z-n.g.position.z);if(n._bwT!==t||td<n._bwBest-.5){n._bwT=t;n._bwBest=td;n._bwS=0;}else n._bwS+=dt;
          if(n._bwS>2.5&&!(n._bwp&&n._bwp.length)){n._bwS=0;n._bwp=townRoute(n._settle,true)({x:n.g.position.x,z:n.g.position.z},t);}
          const w=n._bwp&&n._bwp.length?n._bwp[0]:null;const next=()=>{n._beatI=(n._beatI+1)%B.length;n._beatWait=2+Math.random()*2;n._bwp=null;n._bwTry=null;};
          if(w){if(npcStep(n,w.x,w.z,spd,dt,.2)){if(Math.hypot(w.x-n.g.position.x,w.z-n.g.position.z)<.3)n._bwp.shift();else next();}moving=true;}
          else{let arrived=npcStep(n,t.x,t.z,spd,dt); // blocked for good (npcStep gives up) is not arriving: once more cell by cell, then on to the next point
            if(arrived&&Math.hypot(t.x-n.g.position.x,t.z-n.g.position.z)>=.8&&n._bwTry!==t){n._bwTry=t;n._bwp=townRoute(n._settle,true)({x:n.g.position.x,z:n.g.position.z},t,true);arrived=!n._bwp.length;}
            if(arrived)next();moving=!arrived;}}}
      else if(plan.go&&(n.sched.bawn||plan.route)){const t=plan.go; /* S1143 — a steward in a bawn goes by the streets, out through its gate (straight, the wall stops him and he gives up there) */
        if(n._gwT!==t||(n._gwArr===t&&Math.hypot(t.x-n.g.position.x,t.z-n.g.position.z)>2)){n._gwT=t;n._gwArr=null;n._gwp=townRoute(n._settle)({x:n.g.position.x,z:n.g.position.z},t);} /* again when he is far from a place he reached (the next day) */
        if(n._gwp&&n._gwp.length){const w=n._gwp[0];npcStep(n,w.x,w.z,spd,dt,.2);if(Math.hypot(w.x-n.g.position.x,w.z-n.g.position.z)<.3)n._gwp.shift();moving=true;}
        else{const arrived=npcStep(n,t.x,t.z,spd,dt);if(arrived){n._gwArr=t;if(plan.thenHide)n._arrivedHide=true;}moving=!arrived;}}
      else if(plan.go&&plan.yard){const t=plan.go; /* S1478 — a farmer walking in: the straight line to the yard door can meet the rick or the cart, where npcStep gives up and they went in 4 to 7 m from the door; then over the yard's spots */
        if(n._ywp&&n._ywp.length){const w=n._ywp[0];if(npcStep(n,w.x,w.z,spd,dt,.2))n._ywp.shift();moving=true;}
        else{const arrived=npcStep(n,t.x,t.z,spd,dt);
          if(arrived&&Math.hypot(t.x-n.g.position.x,t.z-n.g.position.z)>=.8&&n._ywTry!==t){n._ywTry=t;n._ywp=yardPath(plan.yard,n.g.position.x,n.g.position.z);moving=true;}
          else{if(arrived&&plan.thenHide){n._arrivedHide=true;n._ywTry=null;}moving=!arrived;}}}
      else if(plan.go){const arrived=npcStep(n,plan.go.x,plan.go.z,spd,dt);if(arrived&&plan.thenHide)n._arrivedHide=true;moving=!arrived;}
      else if(plan.pts){ /* S1471 — a farmer's yard: to one of its spots in a clear straight line, a pause, the next */
        n.wt-=dt;const P=plan.pts;n._ywp=null;n._ywTry=null; /* S1478 — yesterday's way in is not today's */
        if(!n._tgt||n.wt<=0||!P.includes(n._tgt)){let t=null;for(let k=0;k<8&&!t;k++){const q=P[Math.floor(Math.random()*P.length)];if(clearLine(n.g.position.x,n.g.position.z,q.x,q.z))t=q;}
          n._tgt=t||P[Math.floor(Math.random()*P.length)];n.wt=10+Math.random()*12;}
        const arrived=npcStep(n,n._tgt.x,n._tgt.z,spd*.75,dt);if(arrived){n._tgt=null;n.wt=3+Math.random()*6;}moving=!arrived;
      }
      else if(plan.wander){
        n.wt-=dt;
        if(!n._tgt||n.wt<=0){const a=Math.random()*Math.PI*2,r=Math.random()*plan.r;n._tgt={x:plan.wander.x+Math.cos(a)*r,z:plan.wander.z+Math.sin(a)*r};n.wt=10+Math.random()*12;}
        const arrived=npcStep(n,n._tgt.x,n._tgt.z,spd*.75,dt);if(arrived){n._tgt=null;n.wt=3+Math.random()*6;}moving=!arrived;
      }
      else if(plan.patrol){n._leg=n._leg||0;const t=plan.patrol[n._leg];const arrived=npcStep(n,t.x,t.z,spd,dt);if(arrived){n._leg=1-n._leg;}moving=!arrived;}
      if(n.sched&&(n.sched.type==='guard'||n.sched.type==='watch')){const dark=isNight()||h<6.5||h>=19;const t=ensureTorch(n);t.visible=dark;t.userData.light.intensity=dark?1.1:0;}
      const cy=worldH(n.g.position.x,n.g.position.z);
      n.g.position.y=cy; // S153 — the rig carries its own breath and stride
      n.dot.position.set(n.g.position.x,cy+1.52,n.g.position.z);
      const d=Math.hypot(px-n.g.position.x,pz-n.g.position.z);
      if(d<5&&!moving){const target=Math.atan2(px-n.g.position.x,pz-n.g.position.z);let diff=target-n.g.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));n.g.rotation.y+=diff*Math.min(1,dt*4);}
    }
  }


  // ═══ HERBS ═══════════════════════════════════════════════════════════
  // Harvestables scattered per chunk from HERB_DEF, keyed by the old zone
  // each herb was authored for: forest herbs in forest regions, ironhaven
  // herbs in the foothills/royale, overworld herbs elsewhere. Glow lights
  // are not added to the scene (a ring of 80 chunks would be ~120 point
  // lights); the mesh keeps its emissive read.
  const HERB_ZONE={coastal:'overworld',ashen:'overworld',bealach:'overworld',deepwood:'forest',foothills:'ironhaven',royale:'ironhaven',wastes:'overworld',greywood:'forest'};
  let _herbPool=null;
  function herbPool(){if(_herbPool)return _herbPool;_herbPool={};if(typeof HERB_DEF==='undefined')return _herbPool;for(const k in HERB_DEF){const z=HERB_DEF[k].zone||'overworld';(_herbPool[z]=_herbPool[z]||[]).push(k);}return _herbPool;}
  // Placement contexts: each herb prefers some ground. 'tree' = within 4u of a
  // trunk, 'water' = the shore band, 'sand' = beach, 'house' = beside a
  // building, 'rock' = steep ground, 'open' = anywhere else.
  const HERB_PLACE={
    firemoss:{ctx:['rock','open'],biomes:['wastes','wasteland','plains','moor']},silverleaf:{ctx:['tree','open'],biomes:['plains','autumn','forest']},heartroot:{ctx:['tree'],biomes:['forest','autumn','fen']},ashwort:{ctx:['rock','open'],biomes:['wastes','wasteland','dunes']},
    muirfhear:{ctx:['water','sand'],biomes:['coast','dunes','fen']},goldenrod:{ctx:['open','house'],biomes:['plains','autumn','moor','coast']},thornberry:{ctx:['tree','house'],biomes:['plains','forest','autumn']},coldmoss:{ctx:['rock','tree'],biomes:['tundra','moor','forest']},
    fearnog:{ctx:['tree'],biomes:['forest','autumn']},shadowcap:{ctx:['tree'],biomes:['forest','swamp','fen']},caorthann:{ctx:['tree','open'],biomes:['forest','autumn','plains']},deepmoss:{ctx:['tree','rock'],biomes:['forest','swamp']},briarweed:{ctx:['open','house'],biomes:['forest','plains','moor']},luibhuisce:{ctx:['water'],biomes:['forest','fen','swamp','coast']},
    ferrousweed:{ctx:['rock'],biomes:['moor','wastes','wasteland','tundra']},graywort:{ctx:['rock','open'],biomes:['moor','wastes','tundra']},caordubh:{ctx:['tree','rock'],biomes:['wastes','wasteland','swamp']},mistfern:{ctx:['water','tree'],biomes:['fen','swamp','forest']},stonecress:{ctx:['rock'],biomes:['moor','tundra','plains']},veilwort:{ctx:['house','open'],biomes:['plains','coast','autumn']},credearg:{ctx:['rock','open'],biomes:['wasteland','wastes','dunes']},duilleogghorm:{ctx:['water','sand'],biomes:['coast','dunes','fen']},
  };
  // S533 — a tree within 4 units, by the scatter's own roll in this chunk (scatterChunk's lattice and tree test), without
  // the stamps and roads it also skips: those arrive as cells load, so ch.treePts held trees on one machine that another
  // never planted, and a herb's kind went with them (herbids red on CI: 11 of 28 herbs another kind)
  function herbTreeNear(ch,x,z){const STEP=6,ox=ch.cx*CHUNK,oz=ch.cz*CHUNK,n=CHUNK/STEP;
    const i0=Math.max(0,Math.floor((x-ox-4)/STEP)-1),i1=Math.min(Math.ceil(n)-1,Math.floor((x-ox+4)/STEP)+1),j0=Math.max(0,Math.floor((z-oz-4)/STEP)-1),j1=Math.min(Math.ceil(n)-1,Math.floor((z-oz+4)/STEP)+1);
    for(let iz=j0;iz<=j1;iz++)for(let ix=i0;ix<=i1;ix++){
      const gx=ch.cx*n+ix,gz=ch.cz*n+iz,tx=ox+(ix+.15+hash01(gx,gz,1)*.7)*STEP,tz=oz+(iz+.15+hash01(gx,gz,2)*.7)*STEP;
      if(Math.abs(tx-x)>=4||Math.abs(tz-z)>=4)continue;if(tx<2||tz<2||tx>SIZE*GRID-2||tz>SIZE*GRID-2||worldH(tx,tz)<1.6)continue;
      const h=meshH(tx,tz)-.04,ny=slopeNormalY(tx,tz),p=regionScalar(tx,tz,'density')*(.5+fbm(tx,tz,60,SEED+21,2)*1.3)*sstep(.55,.8,ny)*(1-sstep(30,44,h));
      if(hash01(gx,gz,3)<p)return true;}
    return false;}
  function placeCtx(x,z,h,ch){
    if(h<-1.2)return 'sea';
    const ny=slopeNormalY(x,z);if(ny<.84)return 'rock';
    if(h<2.6){const sea=seaAt(x,z);if(sea>.02||h<1.6)return h<2.0?'sand':'water';}
    // near water: a river or lake within a short walk (bed below 0 within 6u)
    for(const [dx,dz] of [[6,0],[-6,0],[0,6],[0,-6]])if(worldH(x+dx,z+dz)<0)return 'water';
    if(herbTreeNear(ch,x,z))return 'tree';
    // S533 — near the houses is the place's own ground, read from the sites and not from the towns built so far: a herb's
    // kind must not hang on whether its town had loaded (co-op rules; herbids was red on CI when it had not)
    {const [ci,cj]=cellOf(x,z);for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const c=getCell(ci+di,cj+dj);if(!c||!c.sites)continue;
      for(const t of c.sites){if(!(t.pad>0)||Math.abs(t.x-x)>t.pad+11||Math.abs(t.z-z)>t.pad+11)continue;if(Math.hypot(t.x-x,t.z-z)<t.pad+11)return 'house';}}}
    return 'open';
  }
  // S1940 — by island too (#1202 A): a herb grows only on its own (herbIsland, 50-travel.js), and the islands' twenty carry their places in ISLAND_HERB
  function herbCandidates(biome,ctx,isle){const out=[];const add=(k,p)=>{if(!p||!HERB_DEF[k])return;if(isle&&typeof herbIsland==='function'&&herbIsland(k)!==isle)return;if(!p.biomes.includes(biome))return;const w=p.ctx.indexOf(ctx);if(w<0)return;const w0=(w===0?3:1)/(p.rare?3:1);out.push([k,w0*(typeof herbSeasonW==='function'?herbSeasonW(k):1),w0]);}; /* S3076 — the herbs' year (50-travel.js); [2] the weight before it */
    for(const k in HERB_PLACE)add(k,(typeof HERB_PLACE_OVR!=='undefined'&&HERB_PLACE_OVR[k])||HERB_PLACE[k]);if(typeof HERB_PLACE_OVR!=='undefined')for(const k in HERB_PLACE_OVR)if(!HERB_PLACE[k])add(k,HERB_PLACE_OVR[k]);if(typeof ISLAND_HERB!=='undefined')for(const k in ISLAND_HERB)add(k,ISLAND_HERB[k]);return out;}
  const HERB_GEO={};
  // S1573 (backlog L8, Michael's C on #855: lifted) — on the new look a herb stands at its true size (the kit's old unit ×1.444, SCALE.ROOM_K)
  // and 1.15 over it, its colour a little stronger (saturation ×1.18, lightness ×1.1 + 0.02, as herbs.js's bake), the grass short in a 0.35 m
  // ring about it (landGrassChunk) and a small glint at its top within 6 m (tickHerbGlints); no lights. The old look keeps its herbs as they were.
  function herbLift(){return window.OG_LOOK==='new'?1.444*1.15:1;}
  function herbLiftGeo(g){if(!g||window.OG_LOOK!=='new')return g;if(g.userData.lifted)return g;if(g.userData.liftedCopy)return g.userData.liftedCopy;
    const L=g.clone(),c=L.attributes.color,col=new THREE.Color(),hsl={};if(c){L.setAttribute('color',c.clone());const a=L.attributes.color;
      for(let i=0;i<a.count;i++){col.setRGB(a.getX(i),a.getY(i),a.getZ(i));col.getHSL(hsl);col.setHSL(hsl.h,Math.min(1,hsl.s*1.18),Math.min(.92,hsl.l*1.1+.02));a.setXYZ(i,col.r,col.g,col.b);}}
    L.userData=Object.assign({},g.userData,{lifted:true});L.computeBoundingBox();const bb=L.boundingBox;L.userData.spread=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z);
    g.userData.liftedCopy=L;return L;}
  function herbGeoFor(type,def){
    if(HERB_GEO[type])return HERB_GEO[type];
    {const pg=herbLiftGeo(plantGeo(type,false));if(pg)return (HERB_GEO[type]=pg);} // v80 S167 — the plant's own bake
    const {g,gl}=mkHerbMesh(0,0,def,sc);if(gl&&gl.parent)gl.parent.remove(gl);sc.remove(g);g.updateMatrixWorld(true);
    const list=[];g.traverse(o=>{if(!o.isMesh)return;const mat=o.material;if(!mat||mat.isMeshBasicMaterial||mat.map)return;const geo=o.geometry;if(!geo||!geo.attributes.position)return;const src=geo.index?geo.toNonIndexed():geo;list.push([src,o.matrixWorld.clone(),(mat.vertexColors?new THREE.Color(1,1,1):mat.color)||new THREE.Color(1,1,1)]);});
    HERB_GEO[type]=list.length?mergeGeos(list):null;return HERB_GEO[type];
  }
  const _hm=new THREE.Matrix4(),_hq=new THREE.Quaternion(),_hp=new THREE.Vector3(),_hs=new THREE.Vector3();
  function herbInstances(ch){
    // build one InstancedMesh per type from the chunk's herb records
    const byType={};ch.herbs.forEach(h=>{if(!h.bed){(byType[h.type]||(byType[h.type]=[])).push(h);}});
    for(const type in byType){const list=byType[type];const geo=herbGeoFor(type,HERB_DEF[type]);if(!geo)continue;
      herbIM(type,geo,list,ch.group,h=>propH(h.x,h.z));}
  }
  // one InstancedMesh per kind, and for a plant that stays when picked (a bush, a sapling) a second of its picked
  // copy: each herb shows in one of the two, the other holding it at a thousandth of its size (syncHerbInstance)
  function herbIM(type,geo,list,group,yOf){const kind=plantKindOf(type);const pg=plantGeo(type,true),K=herbLift(); /* S1573 — the picked copy at the same size, its colour left as cut */
    const mk=(g,picked)=>{const im=new THREE.InstancedMesh(g,window.OG_LOOK==='new'&&g.attributes.glow?HERB_GLOW_MAT:HERB_MAT,list.length); /* S1577 — a kind that glows by nature lights its own parts */im.castShadow=false;im.receiveShadow=true;im.userData.noBake=true;
      list.forEach((h,i)=>{if(picked)h.instP=im;else{h.inst=im;h.idx=i;}const show=picked?h.harvested:!h.harvested;_hp.set(h.x,yOf(h),h.z);_hq.setFromAxisAngle(_hy,h.ph);_hs.setScalar(show?K*(h.gm||1):.001);_hm.compose(_hp,_hq,_hs);im.setMatrixAt(i,_hm);});
      im.instanceMatrix.needsUpdate=true;group.add(im);return im;};
    const a=mk(geo,false),b=pg?mk(pg,true):null;let cx=0,cz=0;list.forEach(h=>{cx+=h.x;cz+=h.z;});cx/=list.length;cz/=list.length;
    list.forEach(h=>{h.top=(geo.userData.top||.3)*K;h.spread=(geo.userData.spread||.3)*K;});const rec={ims:b?[a,b]:[a],x:cx,z:cz,shadow:!!kind&&PLANT_SHADOW.has(kind),list,picked:list.some(h=>h.harvested)};list.forEach(h=>{h._imr=rec;});HERB_IMS.push(rec);} // S263 — the picked copy is drawn only while one is picked (every kind has one now)
  // A plant a third of a unit tall is under a pixel past about seventy units, and a chunk's herbs are one mesh per kind,
  // so each chunk's herb meshes are drawn only within HERB_LOD.far of the player, and the tall kinds cast shadows only
  // within HERB_LOD.shadow (S167: all 81 loaded chunks' herbs were 1.8M triangles, and their shadows another .9M)
  const HERB_IMS=[],HERB_LOD={far:100,shadow:45};
  function tickHerbLod(){for(let i=HERB_IMS.length-1;i>=0;i--){const r=HERB_IMS[i],im=r.ims[0];if(!im.parent||!im.parent.parent){HERB_IMS.splice(i,1);continue;}
      const d=Math.hypot(px-r.x,pz-r.z),vis=d<HERB_LOD.far,cast=r.shadow&&d<HERB_LOD.shadow;for(let k=0;k<r.ims.length;k++){const m=r.ims[k];m.visible=vis&&(k===0||r.picked);m.castShadow=cast;}}}
  function syncHerbInstance(h){if(!h.inst)return;const hidden=h.harvested||!h.g.visible;_hp.set(h.x,propH(h.x,h.z),h.z);_hq.setFromAxisAngle(_hy,h.ph);const K=herbLift()*(h.gm||1);_hs.setScalar(hidden?.001:K);_hm.compose(_hp,_hq,_hs);h.inst.setMatrixAt(h.idx,_hm);h.inst.instanceMatrix.needsUpdate=true;
    if(h.instP){_hs.setScalar(h.harvested?K:.001);_hm.compose(_hp,_hq,_hs);h.instP.setMatrixAt(h.idx,_hm);h.instP.instanceMatrix.needsUpdate=true;}
    if(h._imr){h._imr.picked=h._imr.list.some(q=>q.harvested);if(h._imr.picked&&h.instP)h.instP.visible=h.inst.visible;}} // the picked bush stands where the whole one did
  const _hy=new THREE.Vector3(0,1,0);
  let _herbSyncT=0;
  // v80 S132 — re-seat a herb when the ground under it changes (a pad stamped after it was placed). S1289 — only herbs within HERB_LOD.far
  // (a square of it about you) have their ground read: propH reads the height five times, and every loaded herb's (845 about Dunmore)
  // cost 16–56 ms each half second (systems, Session 1278), for herbs too far off to be drawn. A far herb is re-seated as you come near.
  // the glints: a pool of eight sprites over the nearest herbs standing within 6 m, read each half second with the herbs' sync
  const HERB_GLINT={n:8,r:6,pool:[],tex:null};
  function herbGlintTex(){if(HERB_GLINT.tex)return HERB_GLINT.tex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,10);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);x.globalCompositeOperation='lighter';
    for(const [w,h] of [[30,1.6],[1.6,30]]){const l=x.createLinearGradient(32-w,32-h,32+w,32+h);l.addColorStop(0,'rgba(255,255,255,0)');l.addColorStop(.5,'rgba(255,255,255,.95)');l.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=l;x.fillRect(32-w,32-h,w*2,h*2);}
    return (HERB_GLINT.tex=new THREE.CanvasTexture(c));}
  function tickHerbGlints(){const P=HERB_GLINT.pool;if(window.OG_LOOK!=='new'){return;}
    if(!P.length)for(let i=0;i<HERB_GLINT.n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:herbGlintTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}));s.scale.setScalar(.32);s.visible=false;s.name='herbGlint';P.push(s);}
    const R=HERB_GLINT.r,near=[];for(const h of ZONES.world.herbs){if(!h.inst||h.harvested||!h.g.visible||Math.abs(h.x-px)>R||Math.abs(h.z-pz)>R)continue;const d=Math.hypot(h.x-px,h.z-pz);if(d<R)near.push([d,h]);}
    near.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<P.length;i++){const s=P[i],q=near[i];if(s.parent!==sc)sc.add(s);if(!q){s.visible=false;continue;}const h=q[1],o=(h.spread||.3)*.15;
      s.position.set(h.x+Math.cos(h.ph)*o,propH(h.x,h.z)+(h.top||.3)*.85+.03,h.z-Math.sin(h.ph)*o);s.material.color.set(h.def.glowCol||0xffffff).lerp(_hw,.6);s.visible=true;}}
  const _hw=new THREE.Color(1,1,1);
  function tickHerbSync(dt){_herbSyncT-=dt;if(_herbSyncT>0)return;_herbSyncT=.5;tickHerbLod();try{tickHerbGlints();}catch(e){}const F=HERB_LOD.far;
    for(const h of ZONES.world.herbs){if(!h.inst)continue;const hidden=h.harvested||!h.g.visible;if(hidden!==h._shownHidden){h._shownHidden=hidden;h._y=propH(h.x,h.z);syncHerbInstance(h);continue;}
      if(Math.abs(h.x-px)>F||Math.abs(h.z-pz)>F)continue;const y=propH(h.x,h.z);if(Math.abs((h._y==null?-1e9:h._y)-y)>.05){h._y=y;syncHerbInstance(h);}}}
  // S1755 — a site's pad is stamped when its cell loads (81-world-cells.js), and a chunk of the next cell built before that placed its herbs
  // without it: okSpot's rule (no herb within the pad's radius less 6 m) then missed them, and a Shadowcap grew on the cairn's chamber
  // floor (the critic, 2 Nov). Stamping a pad now takes away the scatter's herbs already inside it, so what grows on a pad no longer
  // depends on what loaded first. A herb bed (h.bed) and a site's own herbs (a glade's, ids by the site) are not the scatter's and stay.
  function dropHerbsOnPad(s){
    if(!s||!(s.kind==='site'||s.butts)||!ZONES.world||!ZONES.world.herbs)return 0;const R=s.butts?s.r:s.r-6; /* S2354 — and a butts lane's clearing, all of it */if(R<=0)return 0;const L=ZONES.world.herbs;let n=0;
    for(let i=L.length-1;i>=0;i--){const h=L[i];if(h.bed||!/^-?\d+,-?\d+:(herb|verge|hot):\d+$/.test(h.id)||Math.hypot(h.x-s.x,h.z-s.z)>=R)continue;
      L.splice(i,1);h.offPad=true;h.g.visible=false;if(h.gl)h.gl.intensity=0;if(h.inst)syncHerbInstance(h);n++;}
    return n;
  }
  function spawnChunkHerbs(ch){
    if(typeof mkHerbMesh!=='function'||typeof HERB_DEF==='undefined')return;
    const cxw=ch.cx*CHUNK+CHUNK/2,czw=ch.cz*CHUNK+CHUNK/2;
    if(worldH(cxw,czw)<-2)return;
    const dom=dominantRegion(cxw,czw).r;const biome=dom.biome;const isle=typeof herbIsleAt==='function'?herbIsleAt(cxw,czw):null;
    const dens={forest:1.3,autumn:1.3,fen:1.2,swamp:1.2,plains:1.0,coast:.9,moor:.8,tundra:.6,dunes:.5,wastes:.7,wasteland:.6}[biome]||1;
    // a hotspot: one herb, many of it, clustered
    const hot=hash01(ch.cx,ch.cz,124)<.14;
    let n=Math.floor((8+hash01(ch.cx,ch.cz,120)*8)*dens); // v80 — denser: 8–16 a chunk before the biome factor
    // S514 — each herb is <chunk>:herb|verge|hot:<i>, the placing try that put it (co-op rules), so a spot refused on one machine moves no other's id
    const put=(hx,hz,type,k)=>{const def=HERB_DEF[type];if(!def)return false;const g=new THREE.Group();g.position.set(hx,worldH(hx,hz),hz);const gl={intensity:0,parent:null};const h={id:ch.cx+','+ch.cz+':'+k,x:hx,z:hz,type,def,g,gl,harvested:false,respawnT:0,ph:Math.random()*Math.PI*2};ZONES.world.herbs.push(h);ch.herbs.push(h);return true;};
    const okSpot=(hx,hz)=>{if(solidAt(hx,hz))return false;const ri=roadInfo(hx,hz);if(ri&&ri.d<ROAD_HALF+1.2)return false;const st=stampAt(hx,hz);if(st&&st.kind==='site'&&Math.hypot(hx-st.x,hz-st.z)<st.r-6)return false;if(onButtsLane(hx,hz))return false;return true;};
    let placed=0;
    for(let i=0;i<n*3&&placed<n;i++){
      const hx=ch.cx*CHUNK+3+hash01(ch.cx+i,ch.cz,121)*(CHUNK-6),hz=ch.cz*CHUNK+3+hash01(ch.cz,ch.cx+i,122)*(CHUNK-6);
      const h=worldH(hx,hz);if(h<1.0||!okSpot(hx,hz))continue;
      const ctx=placeCtx(hx,hz,h,ch);if(ctx==='sea')continue;
      const cands=herbCandidates(biome,ctx,isle);if(!cands.length)continue;
      let tw=0;cands.forEach(c=>tw+=c[1]);let pk=hash01(ch.cx,ch.cz,123+i)*tw,type=cands[0][0];for(const c of cands){pk-=c[1];if(pk<=0){type=c[0];break;}}
      if(put(hx,hz,type,'herb:'+i))placed++;
    }
    // v80 — the verge: herbs grow along the sides of roads, just off the surface
    {let vp=0;for(let i=0;i<40&&vp<6;i++){const hx=ch.cx*CHUNK+1+hash01(ch.cx+i,ch.cz+7,131)*(CHUNK-2),hz=ch.cz*CHUNK+1+hash01(ch.cz+i,ch.cx+3,132)*(CHUNK-2);const ri=roadInfo(hx,hz);if(!ri||ri.d<ROAD_HALF+1.0||ri.d>ROAD_HALF+3.2)continue;const h=worldH(hx,hz);if(h<1.0||solidAt(hx,hz))continue;const st=stampAt(hx,hz);if(st&&st.kind==='site'&&Math.hypot(hx-st.x,hz-st.z)<st.r)continue;const cands=herbCandidates(biome,'open',isle);if(!cands.length)continue;const type=cands[Math.floor(hash01(ch.cx+i,ch.cz,133)*cands.length)][0];if(put(hx,hz,type,'verge:'+i))vp++;}
    }
    if(typeof spawnGateHerbs==='function')spawnGateHerbs(ch); /* S1886 — the plants that mark a gate, and its Greenmeadow (87-world-quests.js) */
    if(hot){
      const hx0=ch.cx*CHUNK+10+hash01(ch.cx,ch.cz,125)*(CHUNK-20),hz0=ch.cz*CHUNK+10+hash01(ch.cz,ch.cx,126)*(CHUNK-20);const h0=worldH(hx0,hz0);if(h0<1)return;
      const ctx=placeCtx(hx0,hz0,h0,ch);const cands=herbCandidates(biome,ctx==='sea'?'open':ctx,isle).filter(c=>c[2]>=1); /* S3076 — by the weight before the season, so a lean herb is thinner here, never gone */if(!cands.length)return;
      const type=cands[Math.floor(hash01(ch.cx,ch.cz,127)*cands.length)][0];const m=8+Math.floor(hash01(ch.cx,ch.cz,128)*9);
      for(let i=0;i<m;i++){const a=hash01(ch.cx+i,ch.cz,129)*Math.PI*2,rr=1.5+hash01(ch.cz+i,ch.cx,130)*7;const hx=hx0+Math.cos(a)*rr,hz=hz0+Math.sin(a)*rr;if(worldH(hx,hz)<1||!okSpot(hx,hz))continue;put(hx,hz,type,'hot:'+i);}
    }
    herbInstances(ch);
  }


  // ═══ ENCOUNTERS ══════════════════════════════════════════════════════
  // Per-region spawn tables. Each chunk rolls once against the region's
  // `enc` density when it builds; a hit picks one group and spawns 2–4 of
  // it at random open points in the chunk. Night groups only roll at
  // night. Enemies are tagged with their chunk and removed when it drops;
  // a chunk whose spawns all died is "cleared" for RESPAWN_H in-game hours.
  const ENC={
    coastal:  [{name:'Wolf',w:3,n:[2,3]},{name:'Bandit',w:2,n:[1,2],road:true}],
    ashen:    [{name:'Wolf',w:4,n:[2,4]},{name:'Spider',w:2,n:[2,3]},{name:'Bandit',w:2,n:[1,2],road:true},{name:'Goblin',w:3,n:[2,4]}],
    bealach:  [{name:'Bandit',w:4,n:[2,3],road:true},{name:'Wolf',w:3,n:[2,3]},{name:'Goblin',w:2,n:[2,3]},{name:'Skeleton',w:2,n:[2,3],night:true}],
    deepwood: [{name:'Wolf',w:3,n:[3,4]},{name:'Spider',w:3,n:[2,4]},{name:'Forest Troll',w:2,n:[1,2]}],
    foothills:[{name:'Wolf',w:3,n:[2,3]},{name:'Cave Bear',w:2,n:[1,1]},{name:'Bandit',w:2,n:[2,3],road:true},{name:'Ogre',w:1,n:[1,1]}],
    royale:   [{name:'Bandit',w:3,n:[1,2],road:true},{name:'Wolf',w:2,n:[2,2]}],
    wastes:   [{name:'Ash Hound',w:4,n:[2,4]},{name:'Hollowed',w:3,n:[2,3]},{name:'Hollowed',w:4,n:[3,5],night:true}],
    greywood: [{name:'Wolf',w:3,n:[2,4]},{name:'Spider',w:3,n:[3,4]},{name:'Forest Troll',w:2,n:[1,2]},{name:'Ogre',w:1,n:[1,1]},{name:'Skeleton',w:2,n:[2,4],night:true}],
  };
  const ENC_BIOME={
    plains:  [{name:'Wolf',w:3,n:[2,3]},{name:'Boar',w:3,n:[1,2],day:true},{name:'Bandit',w:3,n:[2,3],road:true},{name:'Bandit Archer',w:2,n:[1,2],road:true},{name:'Goblin Slinger',w:1,n:[1,2]},{name:'Highwayman',w:2,n:[1,2],road:true},{name:'Kobold',w:2,n:[2,4]},{name:'Skeleton',w:2,n:[2,3],night:true},{name:'Ghoul',w:2,n:[1,2],night:true}],
    forest:  [{name:'Wolf',w:4,n:[2,4]},{name:'Spider',w:3,n:[2,4]},{name:'Boar',w:2,n:[1,2],day:true},{name:'Forest Troll',w:2,n:[1,2]},{name:'Dire Wolf',w:2,n:[1,2],night:true},{name:'Bandit',w:2,n:[2,3],road:true}],
    coast:   [{name:'Wolf',w:2,n:[2,2]},{name:'Bandit',w:3,n:[1,3],road:true},{name:'Bandit Archer',w:2,n:[1,2],road:true},{name:'Deserter',w:2,n:[1,2],road:true},{name:'Ghoul',w:2,n:[1,3],night:true}],
    wastes:  [{name:'Ash Hound',w:4,n:[2,4]},{name:'Hollowed',w:3,n:[2,3]},{name:'Hollowed',w:4,n:[3,5],night:true},{name:'Cultist',w:2,n:[2,3],night:true}],
    tundra:  [{name:'Dragon',w:.35,n:[1,1]},{name:'Snow Wolf',w:4,n:[2,4]},{name:'Frost Troll',w:2,n:[1,1]},{name:'Deserter',w:2,n:[1,2],road:true},{name:'Wraith',w:2,n:[1,2],night:true}],
    fen:     [{name:'Bog Crawler',w:4,n:[2,4]},{name:'Ghoul',w:2,n:[1,3],night:true},{name:'Marsh Hag',w:2,n:[1,1],night:true},{name:'Bandit',w:2,n:[1,2],road:true}],
    moor:    [{name:'Kobold',w:3,n:[2,4]},{name:'Wolf',w:3,n:[2,3]},{name:'Highwayman',w:3,n:[1,3],road:true},{name:'Wraith',w:2,n:[1,1],night:true},{name:'Skeleton',w:2,n:[2,3],night:true}],
    autumn:  [{name:'Boar',w:3,n:[1,3],day:true},{name:'Wolf',w:3,n:[2,3]},{name:'Dire Wolf',w:2,n:[1,2],night:true},{name:'Bandit',w:3,n:[2,3],road:true},{name:'Cultist',w:1,n:[2,2],night:true}],
    dunes:   [{name:'Sand Scorpion',w:4,n:[1,3]},{name:'Bandit',w:3,n:[2,3],road:true},{name:'Highwayman',w:2,n:[1,2],road:true},{name:'Ghoul',w:2,n:[2,3],night:true}],
    swamp:   [{name:'Bog Crawler',w:4,n:[2,4]},{name:'Marsh Hag',w:2,n:[1,2]},{name:'Ghoul',w:3,n:[2,3],night:true},{name:'Cultist',w:2,n:[2,3],night:true}],
    wasteland:[{name:'Dragon',w:.35,n:[1,1]},{name:'Ash Hound',w:3,n:[2,3]},{name:'Ash Wight',w:2,n:[1,1]},{name:'Hollowed',w:3,n:[2,4]},{name:'Cultist',w:2,n:[2,3]},{name:'Wraith',w:2,n:[1,2],night:true}],
  };
  const NIGHT_EXTRA={cold:[{name:'Wraith',w:1,n:[1,1]},{name:'Snow Wolf',w:1,n:[2,3]}],temperate:[{name:'Skeleton',w:1,n:[2,3]},{name:'Ghoul',w:1,n:[1,2]}],warm:[{name:'Ghoul',w:1,n:[2,3]},{name:'Cultist',w:1,n:[2,2]}]};
  const RESPAWN_H=48;
  const cleared=new Proxy({},{get:(_,k)=>(worldState.wcleared||{})[k],set:(_,k,v)=>{(worldState.wcleared||(worldState.wcleared={}))[k]=v;return true;},ownKeys:()=>Object.keys(worldState.wcleared||{}),getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})}); // chunkKey -> hours-at-clear, lives in worldState so it saves
  function nowHours(){return ((worldState&&(worldState.gameTimeAbsMinutes!=null?worldState.gameTimeAbsMinutes:worldState.gameTimeMinutes))||0)/60;}
  function isNight(){return (typeof _nightFactor==='function')&&_nightFactor()>.5;}
  function spawnChunkEncounters(ch){
    const key=chunkKey(ch.cx,ch.cz);
    if(cleared[key]!=null&&nowHours()-cleared[key]<RESPAWN_H)return;
    const cxw=ch.cx*CHUNK+CHUNK/2,czw=ch.cz*CHUNK+CHUNK/2;
    if(wonderFoeClear(cxw,czw))return; /* S2431 — no foe on a wonder's ground, nor a shark in the Drowned Ring's lough: a wonder is a stamp, not a site, so the pads below never held it */
    const dom=dominantRegion(cxw,czw);
    if(worldH(cxw,czw)<-3){ // open water: sharks, occasionally
      if(hash01(ch.cx,ch.cz,170)>.06)return;const ex=cxw+(hash01(ch.cx,ch.cz,171)-.5)*20,ez=czw+(hash01(ch.cz,ch.cx,172)-.5)*20;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,'Shark',null),key+':'+Math.floor(nowHours()/RESPAWN_H)+':shark');e._chunk=key;e.homeX=ex;e.homeZ=ez;ZONES.world.enemies.push(e);ch.enemies.push(e);return;}
    if(worldH(cxw,czw)<1.5)return;
    // Deterministic per chunk per "spawn epoch" so re-entering doesn't reroll every time.
    const epoch=Math.floor(nowHours()/RESPAWN_H);
    const roll=hash01(ch.cx*7+epoch,ch.cz*13-epoch,91);
    let dens=dom.r.enc*3.4*(isNight()?1.7:1); // dense; more at night
    // No spawns inside site pads. S1113 — the pads of the chunk's cell and its eight neighbours, from getCell: SITES holds only the
    // sites loaded so far, so a chunk built before its shrine's cell had pushed its sites put a Highwayman at the altar (S533's rule)
    for(const t of SITES){if(t.pad>0&&Math.hypot(cxw-t.x,czw-t.z)<t.pad+70)return;}
    const [ci,cj]=cellOf(cxw,czw);
    for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);if(!c||!c.sites)continue;for(const t of c.sites){if(t.pad>0&&Math.hypot(cxw-t.x,czw-t.z)<t.pad+70)return;}
      for(const F of loneFarms(c))if(Math.hypot(cxw-F.cx,czw-F.cz)<FARM_R+70)return;} /* S1473 — nor by a farm alone in the country */
    const nearRoad=(()=>{const ri=roadInfo(cxw,czw);return ri&&ri.d<40;})();
    const patrolled=nationKeyOf(ci,cj)==='gatelands'&&roadInfo(cxw,czw)&&roadInfo(cxw,czw).d<40; // the Crown patrols its roads
    const ambush=nearRoad&&hash01(ch.cx*3+epoch,ch.cz*5+epoch,96)<(patrolled?.12:nationKeyOf(ci,cj)==='mark'?.34:.26); // bandits work the roads; more in the Mark
    if(roll>dens&&!ambush)return;
    const night=isNight();const cl=climateOfCell(ci,cj);
    let table=(ENC[dom.r.id]||ENC_BIOME[dom.r.biome]||ENC_BIOME.plains).filter(g=>(!g.night||night)&&(!g.day||!night));
    if(night)table=table.concat(NIGHT_EXTRA[cl]||NIGHT_EXTRA.temperate);
    // marauders everywhere: a human band is always on the table
    table=table.concat([{name:'Bandit',w:2,n:[2,4]},{name:'Highwayman',w:1,n:[1,3]},{name:'Deserter',w:1,n:[2,3]}]);
    if(ambush)table=[{name:'Bandit',w:3,n:[2,4],road:true},{name:'Highwayman',w:2,n:[2,3],road:true},{name:'Deserter',w:1,n:[2,3],road:true},{name:'Bandit Archer',w:2,n:[1,2],road:true}];
    const cTier=worldTierAt(cxw,czw);table=table.filter(g=>kindAllowed(g.name,cTier));if(!table.length)return; /* S1059 — the kinds this place can hold, before the pick (enemies by place) */
    let tw=0;table.forEach(g=>tw+=g.w);
    let pick=hash01(ch.cx,ch.cz,92+epoch)*tw,grp=table[0];
    for(const g of table){pick-=g.w;if(pick<=0){grp=g;break;}}
    let count=grp.n[0]+Math.floor(hash01(ch.cx,ch.cz,93+epoch)*(grp.n[1]-grp.n[0]+1));
    /* S1059 — the pack's +1 and its Captain come at tier 2 and up, not past your levels 6 and 5 (enemies by place) */
    if(cTier>=2&&count>1&&hash01(ch.cx,ch.cz,97+epoch)<.35)count++;
    const leader=(grp.name==='Bandit'||grp.name==='Highwayman')&&cTier>=2&&count>=2&&hash01(ch.cx,ch.cz,98+epoch)<.5?'Bandit Captain':null;
    // Anchor: near the road for road groups, else anywhere open.
    let ax=cxw,az=czw;
    if(grp.road){
      let best=null,bd=1e9;
      for(let k=0;k<12;k++){const tx=ch.cx*CHUNK+hash01(k,ch.cx,94)*CHUNK,tz=ch.cz*CHUNK+hash01(k,ch.cz,95)*CHUNK;const ri=roadInfo(tx,tz);if(ri&&ri.d<bd){bd=ri.d;best={x:tx,z:tz};}}
      if(!best)return; // road groups don't spawn away from roads
      ax=best.x;az=best.z;
    } else {
      ax=ch.cx*CHUNK+8+hash01(ch.cx,ch.cz,96)*(CHUNK-16);az=ch.cz*CHUNK+8+hash01(ch.cz,ch.cx,97)*(CHUNK-16);
    }
    for(let i=0;i<count;i++){
      let ex=ax,ez=az,ok=false;const pr=seededRng('packspot',key+':'+i); // S651 — a member's place is drawn from its chunk and index; hash01(i,k,98) named no chunk, so every pack stood in one shape
      for(let k=0;k<8;k++){
        ex=ax+(pr()-.5)*14;ez=az+(pr()-.5)*14;
        if(worldH(ex,ez)>1.5&&slopeNormalY(ex,ez)>.6&&!solidAt(ex,ez)&&!(stampAt(ex,ez)&&stampAt(ex,ez).kind==='site')){ok=true;break;}
      }
      if(!ok)continue;
      const fid=key+':'+epoch+':'+i; // S477 — a chunk's foe is its chunk, its spawn epoch and its index (co-op rules)
      const variant=(typeof pickVariant==='function')?pickVariant(grp.name,tierLevel(worldTierAt(ex,ez)),'normal',seededRng('variant',fid)):null;
      const e=keyFoe(buildZoneEnemy(sc,STATIC_SOL,ex,ez,(i===0&&leader)?leader:grp.name,variant),fid);
      e._chunk=key;
      ZONES.world.enemies.push(e);ch.enemies.push(e);
    }
    if(typeof foeElitePack==='function')foeElitePack(ch.enemies.filter(o=>!o.dead&&String(o.id).startsWith(key+':'+epoch+':')),key+':'+epoch,cTier); /* S2855 — one elite in a tier 3 or 4 pack of three or more (foes and bosses B, 74-strikes.js) */
  }
  function despawnChunkEncounters(ch){
    if(!ch.enemies.length)return;
    const key=chunkKey(ch.cx,ch.cz);
    let alive=0;
    for(const e of ch.enemies){
      if(e.dead){continue;}
      alive++;
      if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);
      if(e.el&&e.el.parent)e.el.parent.remove(e.el);
      const i=ZONES.world.enemies.indexOf(e);if(i>=0)ZONES.world.enemies.splice(i,1);
    }
    if(alive===0)cleared[key]=nowHours();
    ch.enemies.length=0;
  }
  // Called each tick: mark chunks whose spawns have all died as cleared so
  // a corpse field doesn't refill the moment the player steps out and back.
  function tickCleared(){
    for(const [key,ch] of chunks){
      if(!ch.enemies.length||ch._clearedChecked)continue;
      if(ch.enemies.every(e=>e.dead)){cleared[key]=nowHours();ch._clearedChecked=true;}
    }
  }

  // ═══ SETTLEMENTS (Session 3) ═════════════════════════════════════════
  // Every site with a pad generates a settlement from (seed, region, kind):
  // streets along the roads that cross the pad, lots on both sides, a plaza
  // at the centre (well, stalls), walls with gates for towns/cities/garrisons,
  // palisades for outposts, tents for camps, broken walls for ruins. Shops
  // get interiors via ZONES.world.houses; keepers stand at their doors;
  // villagers wander the plaza by day. Dialog is pooled by role and
  // region and carries the ambient lore: what the place is, where the roads
  // go, which doors nearby swallow patrols. Settlements stream in within
  // SETTLE_IN and out beyond SETTLE_OUT so the scene holds one or two at a
  // time. Hero sites (Ashenmoor, Ironhaven) pass their authored shop rosters
  // through the same generator.
  const SETTLE_IN=480,SETTLE_OUT=580;
  const SETTLE=new Map(); // siteId -> {group, sol, houses:[], npcs:[]}
  const REGISTER={coastal:'irish',ashen:'irish',bealach:'irish',deepwood:'irish',foothills:'french',royale:'french',wastes:'anglo',greywood:'anglo'};
  const NAMES={
    irish:{m:['Cormac','Fionn','Tadhg','Niall','Donnacha','Eoin','Ruairí','Cathal','Oisín','Pádraig','Lorcan','Séamus'],
           f:['Aoife','Gráinne','Niamh','Sorcha','Bríd','Órla','Maeve','Clodagh','Róisín','Eilís','Sinéad','Caoimhe']},
    french:{m:['Étienne','Guillaume','Thibault','Renaud','Mathieu','Olivier','Aymeric','Gaspard','Bertrand','Loïc','Rémi','Amaury'],
            f:['Isabeau','Margaux','Aliénor','Ysolde','Clémence','Blanche','Héloïse','Odile','Sabine','Adèle','Mireille','Colette']},
    anglo:{m:['Wulfstan','Eadric','Godwin','Leofric','Eadwulf','Osric','Cuthbert','Hereward','Beorn','Wigmund','Wilfrid','Dunstan'],
           f:['Æthelflæd','Eadgyth','Hilda','Wynflæd','Mildrith','Godgifu','Ealhswith','Leofgifu','Cynethryth','Eanflæd','Elfrida','Osgyth']},
    aurennais:{m:['Iskander','Hanno','Cassian','Tarek','Nikasios','Faris','Severan','Menas','Zenon','Rashid','Aurelian','Hamilcar','Kosmas','Sabri','Theron','Nasir'], /* S1474 — the Aurennais Register, §1 */
           f:['Livia','Neferet','Thalassa','Yasmin','Cassia','Amira','Elissa','Aurelia','Nadira','Eirene','Damaris','Tamit','Salma','Octavia','Leila','Berenike']},
  };
  const SHOP_NOUN={
    weapon:{irish:'Forge',french:'Forge',anglo:'Smithy',aurennais:'Forge'},
    armor:{irish:'Armoury',french:'Armurerie',anglo:'Armoury',aurennais:'Armoury'},
    potion:{irish:'Apothecary',french:'Herboristerie',anglo:'Physic',aurennais:'Apothecary'},
    misc:{irish:'Goods',french:'Comptoir',anglo:'Stores',aurennais:'Emporium'},
    shipwright:{irish:'Boatyard',french:'Chantier',anglo:'Shipwright',aurennais:'Dockyard'},
    church:{irish:'Oratory',french:'Chapelle',anglo:'Chapel',aurennais:'Chapel'},
    barber:{irish:'Barber',french:'Barbier',anglo:'Barber',aurennais:'Barber'}, // S512 — the barber and dyer (Michael's B on #144)
  };
  const INN_NAMES={
    irish:['The Grey Heron','The Salt Hound','The Wandering Ram','The Broken Oar','The Rowan Cup','The Bramble Hearth'],
    french:['Auberge du Cerf','Le Coq Doré','Auberge de la Grise','La Lanterne','Le Vieux Pressoir','Auberge du Pont'],
    anglo:['The Ash and Bone','The Hollow Lamp','The Crooked Gate','The Last Ember','The Black Ram','The Wayfarer'],
    aurennais:['The Two Cypresses','The Copper Ewer','The Painted Tile','The Cistern','The Saffron Lamp','The Ninth Milestone'], /* S1474 — the Aurennais Register, §4 */
  };
  const SHOP_ROLE={weapon:'Smith',armor:'Armourer',potion:'Apothecary',misc:'Merchant',inn:'Innkeeper',church:'Priest',castle:'Steward',guild_f:'Guildmaster',guild_m:'Archmage',shipwright:'Shipwright',barber:'Barber'};
  const TAGLINES={
    weapon:['"Edges kept keen, prices kept fair."','"Steel for the road ahead."','"If it bends, I did not make it."'],
    armor:['"Padding first, then plate."','"Walk out heavier, walk back at all."','"Nothing fancy. Everything tested."'],
    potion:['"Roots, tinctures, and honest advice."','"Bitter cures for bitter roads."','"Ask before you drink."'],
    misc:['"Odds, ends, and things that fell off carts."','"Rope, salt, candles, and questions."','"I buy what you carry."'],
    inn:['"A bed, a bowl, and no questions."','"Fire\'s lit. Door\'s open."','"Travellers welcome. Trouble isn\'t."'],
    barber:['"Shorn, shaved, or dyed. Sit still."','"A sharp razor and a steady hand."','"Come in rough, go out kempt."'],
    church:['"The door is always open."','"Come in out of the dark."','"Rest a moment. It costs nothing."'],
    /* S1875 — the guilds, the castle and the shipwright have no tagline until the quest writer gives them one (critic s1254); each row is
       one entry so the street's stream draws once, as the misc fallback did, and no lot after it changes */
    guild_f:[''],guild_m:[''],castle:[''],shipwright:[''],
  };
  // Per-kind plan: building count, shop set, extras. S512: `late` shops come after the optional ones, so a new trade takes
  // the first home's lot and no shop that stood before moves (the barber and dyer, Michael's B on #144)
  const KIND_PLAN={
    village: {n:[10,14], shops:['weapon','potion','misc','inn'],   optional:['church'], rows:1, walls:false, stalls:0},
    town:    {n:[60,85], shops:['guild_f','guild_m','weapon','armor','potion','misc','misc','misc','inn','inn','inn','church'], optional:['weapon','potion','inn'], late:['barber'], rows:2, walls:true, stalls:4},
    city:    {n:[150,190],shops:['castle','guild_f','guild_m','church','church','weapon','weapon','weapon','armor','armor','potion','potion','potion','misc','misc','misc','misc','misc','inn','inn','inn','inn','inn'], optional:['inn','misc','armor'], late:['barber'], rows:2, walls:true, stalls:8},
    garrison:{n:[24,32], shops:['weapon','armor','potion','inn','inn','misc'],  optional:[], rows:1, walls:true, stalls:0},
    outpost: {n:[3,4],  shops:['misc','inn'],                     optional:[], rows:1, walls:'palisade', stalls:0},
    port:    {n:[30,45], shops:['shipwright','weapon','potion','misc','misc','inn','inn','church'], optional:['misc'], rows:2, walls:false, stalls:3},
    camp:    {n:[0,0],  shops:[],                                 optional:[], rows:0, walls:false, stalls:0, tents:3},
    ruin:    {n:[0,0],  shops:[],                                 optional:[], rows:0, walls:false, stalls:0, ruins:7},
    poi:     {n:[0,0],  shops:[],                                 optional:[], rows:0, walls:false, stalls:0, stones:6},
    glade:{n:[0,0],shops:[],optional:[],rows:0,walls:false,stalls:0},shrine:{n:[0,0],shops:[],optional:[],rows:0,walls:false,stalls:0},lair:{n:[0,0],shops:[],optional:[],rows:0,walls:false,stalls:0},tower:{n:[0,0],shops:[],optional:[],rows:0,walls:false,stalls:0},bcamp:{n:[0,0],shops:[],optional:[],rows:0,walls:false,stalls:0},
  };
  // Region build register: wall/roof colours and framing.
  // Biome builders: whole-building shapes for the wilder regions.
  function mushroomGeo(w,d,st,r){
    const c=x=>new THREE.Color(x);const R=Math.max(w,d)/2;const parts=[];
    parts.push({geo:new THREE.CylinderGeometry(R*.62,R*.75,2.6,10),color:c(0xd8cfa8),y:1.3,jitter:.04});
    parts.push({geo:new THREE.SphereGeometry(R*1.15,12,7,0,Math.PI*2,0,Math.PI/2),color:c([0x9a3a2a,0xb04a30,0x8a5a2a,0x7a3a5a][Math.floor(r()*4)]),y:2.6,jitter:.05});
    parts.push({geo:new THREE.CylinderGeometry(R*1.15,R*1.0,.4,12),color:c(0xe8dcc0),y:2.5,jitter:.03});
    for(let k=0;k<5;k++){const a=r()*Math.PI*2,rr=R*(.35+r()*.6);parts.push({geo:new THREE.SphereGeometry(.28+r()*.2,6,5),color:c(0xf0e8d8),x:Math.cos(a)*rr,z:Math.sin(a)*rr,y:2.6+Math.sqrt(Math.max(0,(R*1.15)**2-rr*rr))*.95,jitter:0});}
    parts.push({geo:new THREE.BoxGeometry(.9,1.7,.1),color:c(0x3a2a1a),x:0,y:.85,z:R*.72,jitter:0});
    [-1,1].forEach(sd=>parts.push({geo:new THREE.BoxGeometry(.5,.5,.1),color:c(0x2a2622),x:sd*R*.4,y:1.6,z:R*.68,jitter:0}));
    return mergeParts(parts);
  }
  function iceGeo(w,d,st,r){
    const c=x=>new THREE.Color(x);const R=Math.max(w,d)/2;const parts=[];
    parts.push({geo:new THREE.SphereGeometry(R,12,8,0,Math.PI*2,0,Math.PI/2),color:c(0xdce9f2),y:0,jitter:.03});
    for(let k=0;k<3;k++)parts.push({geo:new THREE.TorusGeometry(R*Math.cos((k+1)*.35),.06,5,16),color:c(0xb8cddc),y:R*Math.sin((k+1)*.35),rx:Math.PI/2,jitter:0});
    parts.push({geo:new THREE.BoxGeometry(1.4,1.2,1.6),color:c(0xcfe0ec),z:R*.85,y:.6,jitter:.03});
    parts.push({geo:new THREE.BoxGeometry(.9,1.0,.1),color:c(0x3a4a5a),x:0,y:.5,z:R*.85+.8,jitter:0});
    parts.push({geo:new THREE.CylinderGeometry(.18,.22,.6,6),color:c(0x6a7a86),y:R,jitter:0});
    return mergeParts(parts);
  }
  // Regional build styles. h = wall height, rise = roof pitch height,
  // thatch = thick rounded overhanging roof layer, twoStory = chance of
  // an upper floor with a jetty band, door = door colour.
  // S881 (F2a) — a storey 2.6 to 3.0 floor to floor (SCALE.STOREY_MIN/MAX): the Irish 2.4 and the Anglo 2.5 rose to 2.6, the
  // French, the stone town house and Aurenne's 3.1 and 3.3 came down to 3.0
  const STYLE={
    // whitewashed lime, dark stone footing, straw thatch, low and squat
    irish:{wall:0xe6e0d0,wall2:0xd4ccb8,roof:0xb8925a,roof2:0x9a7844,plinth:0x565048,frame:0x3a2a1a,framed:false,h:2.6,rise:1.5,thatch:true,twoStory:0,door:0x2f5e3a},
    // cream plaster, dark half-timbering, steep slate, tall, jettied
    french:{wall:0xdccfb0,wall2:0xc8ba98,roof:0x55596a,roof2:0x43475a,plinth:0x7a746a,frame:0x3e2c1c,framed:true,h:3.0,rise:2.3,thatch:false,twoStory:.55,door:0x5a3820},
    // grey rubble stone, dark timber, low shingle roofs, moss-dark
    anglo:{wall:0x7f7666,wall2:0x6a6256,roof:0x3a3430,roof2:0x2c2824,plinth:0x4e4840,frame:0x221a12,framed:true,h:2.6,rise:1.15,thatch:false,twoStory:.15,door:0x3a2a1a},
    // pale ashlar, terracotta tile, tall city blocks with cornice bands
    stone:{wall:0xb9b3a4,wall2:0xa59f90,roof:0x9a5a3a,roof2:0x7e482e,plinth:0x8a857a,frame:0x6a655c,framed:false,h:3.0,rise:1.5,thatch:false,twoStory:.7,door:0x3e2a16},
    // the Mark: dark timber longhouses, dark shingle, steep; nothing decorative
    mark:{wall:0x4a3826,wall2:0x3a2c1e,roof:0x26221e,roof2:0x1c1815,plinth:0x55524c,frame:0x2a1a10,framed:false,h:2.6,rise:2.3,thatch:false,twoStory:.15,door:0x1a1612},
    // Aurenne: cream plaster, terracotta tile, low pitch, painted doors
    aurenne:{wall:0xf0e4cc,wall2:0xe2d4b6,roof:0xb86a3a,roof2:0xa05a30,plinth:0x8a7a6a,frame:0x8a6a4a,framed:false,h:3.0,rise:.9,thatch:false,twoStory:.6,door:0x3a5a8a},
    // Bavarian: cream render, dark timber, very steep roofs, painted shutters
    bavarian:{wall:0xf0e6d0,wall2:0xdccfb4,roof:0x5a3a2a,roof2:0x4a2e20,plinth:0x6a665e,frame:0x3a2412,framed:true,h:3.0,rise:2.9,thatch:false,twoStory:.75,door:0x7a2a1a},
    // garrison: same ashlar, slate roofs, squat
    garrison:{wall:0x8f8b82,wall2:0x7c7870,roof:0x4a4c56,roof2:0x3a3c46,plinth:0x5a5650,frame:0x4a4a4a,framed:false,h:2.9,rise:1.2,thatch:false,twoStory:.25,door:0x2e2418},
  };
  function rngFor(a,b){let s=(a*73856093^b*19349663^SEED)>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
  function pick(r,arr){return arr[Math.floor(r()*arr.length)%arr.length];}
  // v80 S172 — the same single draw as pick(); if that one is taken in this town, the next free one along the list (so a
  // town's draws, and every name that did not collide, stay as they were). Taken by everyone: the draw stands.
  let _townNames=null,_curNM=null,_twinUsed=null,_roleNames=null; // S248 — how many hold each name, and the names held by someone with a post
  function pickFor(r,arr,post){const v=pickFree(r,arr,_townNames);if(!post||!_townNames||!_townNames.has(v)||!_roleNames||!_roleNames.has(v))return v; // S248 — a bank used up: a man with a post takes a name no other post-holder has
    const i=arr.indexOf(v);for(let k=1;k<arr.length;k++){const c=arr[(i+k)%arr.length];if(!_roleNames.has(c))return c;}return v;}
  function noteName(name,post,fixed){if(!_townNames)return 0;_townNames.add(name);if(post&&_roleNames)_roleNames.add(name);if(!_twinUsed)return 0; // S250 — a kept number, or the lowest one nobody on the town's record holds
    let u=_twinUsed.get(name);if(!u)_twinUsed.set(name,u=new Set());let t=fixed!=null&&fixed!==''&&!isNaN(+fixed)?+fixed:null;if(t==null){t=0;while(u.has(t))t++;}u.add(t);return t;}
  function twinsFromRecord(NM){const m=new Map();for(const k in NM){const p=String(NM[k]).split('|');const nm=p[0],t=k.startsWith('tw:')?p[1]:p[6];if(t==null||t===''||isNaN(+t))continue;let u=m.get(nm);if(!u)m.set(nm,u=new Set());u.add(+t);}return m;}
  function pickFree(r,arr,used){const v=pick(r,arr);if(!used||!used.has(v))return v;const i=arr.indexOf(v);for(let k=1;k<arr.length;k++){const c=arr[(i+k)%arr.length];if(!used.has(c))return c;}return v;}
  function cardinalFace(tx,tz){ // unit vector → 'N' (−z) 'S' (+z) 'E' 'W'
    if(Math.abs(tx)>Math.abs(tz))return tx>0?'E':'W';
    return tz>0?'S':'N';
  }
  // Hero rosters: authored shops for Ashenmoor and Ironhaven.
  function heroShops(site){
    if(site.id==='ashenmoor'&&typeof HOUSES!=='undefined')return HOUSES.map(h=>({name:h.name,keeper:h.keeper,type:h.type,tagline:h.tagline,bCol:h.bCol,sCol:h.sCol}));
    if(site.id==='ironhaven'&&typeof IRONHAVEN_HOUSES!=='undefined')return IRONHAVEN_HOUSES.filter(h=>h.id!=='ih7').map(h=>({name:h.name,keeper:h.keeper,type:h.type,tagline:h.tagline,bCol:h.bCol,sCol:h.sCol}));
    if(site.id==='hearthwick'&&typeof HEARTHWICK_HOUSES!=='undefined')return HEARTHWICK_HOUSES.map(h=>({name:h.name,keeper:h.keeper,type:h.type,tagline:h.tagline,bCol:h.bCol,sCol:h.sCol}));
    return null;
  }

  // ── Building geometry (merged, vertex-coloured; one mesh per building) ──
  // ── S194: the house in detail (backlog H.5; Michael's decision A on Session 179's prototype) ──
  // buildingGeo builds today's house (buildingGeoLo, on the town's own dice, exactly as before, so every town keeps
  // its layout and its people) and a detailed one beside it, which rolls its own dice from what the plain one picked.
  // The detailed house is what you see near; the plain one is its distant copy (houseLod, per baked cluster).
  // Parts: a footing ringed with rough stones; walls; half-timbering with braces and a jetty where the style frames;
  // recessed windows with sills, lintels, mullions and shutters, kept under the eaves; a framed plank door with hinges
  // and a step; a roof with thickness, eaves on rafter ends, bargeboards, and its covering in courses (slate, shingle,
  // half-round tile), or a rounded, lumpy thatch; a coursed chimney with a cap; by the house's dice a lean-to, a
  // woodpile, a water butt. Each culture draws variants from its neighbours (Michael: Nordic into the Mark, the
  // Mediterranean into Aurenne, Irish, Celtic and Western European into the Irish).
  const HOUSE_VARIANTS={
    irish:[{},{},{thatch:false,slate:true,roof:0x4a4e58,roof2:0x3a3e48,wall:0xb8b0a0,wall2:0xa49c8c,rubble:true},{wall:0xf0e8d8,door:0xa02a2a},{thatch:false,slate:true,roof:0x3e4450,roof2:0x30343e,framed:true,frame:0x2a2018,wall:0xe8e0cc,twoStoryAdd:.3}],
    anglo:[{},{shingle:true},{rubble:true}],
    french:[{shutter:0x3a5a4a},{shutter:0x6a3a2a},{shutter:0x4a5a7a,wall:0xe8dcc0}],
    bavarian:[{shutter:0x2a5a2a},{shutter:0x7a2a1a},{shutter:0x2a3a6a,wall:0xf4ecd8}],
    mark:[{long:true,shingle:true},{long:true,turf:true},{long:true,shingle:true,wall:0x5a4430},{long:true,turf:true,wall:0x3e2e20}],
    aurenne:[{tile:true,shutter:0x3a6a9a},{tile:true,shutter:0x3a7a5a,wall:0xecc89a},{tile:true,shutter:0x8a4a3a,wall:0xf2d8c8},{tile:true,shutter:0x3a6a9a,wall:0xfaf6ee}],
    stone:[{tile:true},{tile:true,shutter:0x4a5a3a}],
    garrison:[{slate:true}]};
  let _houseN=0;
  // S2032 — a town's house is seeded by its town and lot (houseSeedFor, set by genSettlement round each lot's builds), not by _houseN,
  // the count of every house built so far in the boot, which moved with the order the towns loaded in (QA's S2027 item). Null elsewhere.
  let HOUSE_SEED=null;
  function houseSeedFor(id,i){let h=2166136261;const s=String(id);for(let k=0;k<s.length;k++)h=Math.imul(h^s.charCodeAt(k),16777619);return hashSeed((h^Math.imul(i+1,0x9E3779B1))>>>0);}
  function houseSeedStep(civ,m){const n=civ?_civN++:_houseN++;return HOUSE_SEED!=null?HOUSE_SEED:n*m;}
  function houseKey(st){for(const k in STYLE)if(STYLE[k]===st)return k;return null;}
  // S881 (F2a) — a house's wall height: its storeys, and never so low that the eaves' lip (a steep thatch, turf or shingle roof drops
  // its edge well below the wall plate) comes down across the door's head. The Mark's steep roofs did, once the door was 2.05.
  function houseWallH(st,d,opts,two){const H=(opts.h||st.h||2.6)+(two?SCALE.STOREY:0);if(two)return H;
    const th_=!!(st.thatch||st.turf),ov=th_?.45:.55,rise=opts.rise||st.rise||1.6,sl=Math.atan2(rise,d/2),drop=ov*rise/(d/2)+(th_?.46:.14)/2/Math.cos(sl);
    return Math.max(H,SCALE.DOOR_H+.14+.12+drop);}
  function buildingGeoHi(w,d,st0,r,opts,lo){
    const key=houseKey(st0)||opts.styleKey||'irish';const V=HOUSE_VARIANTS[key]||[{}];
    const r0=pRng((Math.round(w*7)*131+Math.round(d*7)*977+lo.wallHex+lo.roofHex*3+houseSeedStep(0,7919))>>>0);
    const st=Object.assign({},st0,V[Math.floor(r0()*V.length)%V.length]);if(key==='french'&&st.slate==null)st.slate=true;if(key==='bavarian'||key==='garrison')st.slate=true;
    const P=[];const c=x=>new THREE.Color(x);const add=(geo,col,x,y,z,rx,ry,rz,j)=>{P.push({geo,color:c(col),x,y,z,rx,ry,rz,jitter:j==null?.06:j});};
    const two=lo.two,SU=SCALE.STOREY,H=houseWallH(st,d,opts,two),pl=.3,fr=st.frame,dark=0x1e1a18,DW=SCALE.DOOR_W,DH=SCALE.DOOR_H; /* S881 (F2a): the upper storey and the door from SCALE (2.2, and a leaf .92 by 1.85, before) */
    const wallC=st0.wall===st.wall?lo.wallHex:c(st.wall).lerp(c(st.wall2||st.wall),r0()*.4).getHex();
    const stoneC=st.plinth;
    add(new THREE.BoxGeometry(w+.2,pl,d+.2),stoneC,0,pl/2,0,0,0,0,.1);
    for(let i=0;i<Math.floor((w+d)*1.6);i++){const t=r0(),side=r0()<.5;const x=side?(t-.5)*w:(r0()<.5?-1:1)*(w/2+.08),z=side?(r0()<.5?-1:1)*(d/2+.08):(t-.5)*d;const s=.16+r0()*.14;
      const sg=SK.bumpy(SK.ball(s,6,4),.03,9,r0()*9),sc=c(stoneC).multiplyScalar(.85+r0()*.3).getHex(),sr=r0()*3;if(z>0&&Math.abs(x)<DW/2+.25+s)continue; /* S881 — none on the doorstep (the same draws, so the rest of the house is unchanged) */
      add(sg,sc,x,.12,z,0,sr,0,.05);}
    add(new THREE.BoxGeometry(w,H,d),wallC,0,pl+H/2,0,0,0,0,.05);
    // rubble-stone walls (Celtic and upland variants): stones proud of the face in rough courses
    if(st.rubble)for(const fz of [1,-1])for(let y=pl+.25;y<pl+H-.2;y+=.42)for(let x=-w/2+.3+(Math.round(y*10)%2)*.25;x<w/2-.2;x+=.55+r0()*.2){if(fz>0&&Math.abs(x)<DW/2+.25&&y<pl+DH+.25)continue;
      add(new THREE.BoxGeometry(.4+r0()*.16,.26+r0()*.08,.08),c(wallC).lerp(c(stoneC),.35).multiplyScalar(.68+r0()*.3).getHex(),x+(r0()-.5)*.08,y+(r0()-.5)*.05,fz*(d/2+.02),0,0,(r0()-.5)*.12,.06);}
    if(st.framed){for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])add(new THREE.BoxGeometry(.2,H,.2),fr,sx*w/2,pl+H/2,sz*d/2,0,0,0,.04);
      for(const fz of [1,-1]){for(const y of [pl+.08,pl+H-.08,two?pl+H-SU-.1:null])if(y!=null)add(new THREE.BoxGeometry(w+.04,.16,.08),fr,0,y,fz*(d/2+.03),0,0,0,.04);
        const n=Math.max(2,Math.round(w/1.1));for(let k=1;k<n;k++){const x=-w/2+k*w/n;if(Math.abs(x)<DW/2+.2)continue;add(new THREE.BoxGeometry(.12,H,.07),fr,x,pl+H/2,fz*(d/2+.03),0,0,0,.04);}
        for(const sx of [-1,1]){const hh=Math.min(H,2.2)*.9,L=Math.hypot(w/n,hh);add(new THREE.BoxGeometry(.1,L,.06),fr,sx*(w/2-w/n/2),pl+Math.min(H,2.2)*.5,fz*(d/2+.035),0,0,sx*fz*Math.atan2(w/n,hh),.04);}}}
    if(two&&st.framed){add(new THREE.BoxGeometry(w+.5,.24,d+.5),fr,0,pl+H-SU-.05,0);for(let k=0;k<Math.round(w/.5);k++)add(new THREE.BoxGeometry(.12,.12,.3),fr,-w/2+.25+k*.5,pl+H-SU-.22,d/2+.15);}
    // the roof's numbers first: the windows are kept under its eaves (Michael: the Irish eaves covered the window heads)
    const rise=opts.rise||st.rise||1.6,thatch=!!(st.thatch||st.turf),over=thatch?.45:.55,run=d/2+over,slope=Math.atan2(rise,d/2),len=Math.hypot(run,rise*run/(d/2)),th=thatch?.46:.14;
    const yb=pl+H,eaveLow=yb-over*rise/(d/2)-th/2/Math.cos(slope);
    const win=(x,y,z,fz,wd,ht)=>{add(new THREE.BoxGeometry(wd,ht,.08),0x2a3040,x,y,z-fz*.06,0,0,0,0);add(new THREE.BoxGeometry(wd+.24,.1,.24),stoneC,x,y-ht/2-.05,z+fz*.04);add(new THREE.BoxGeometry(wd+.2,.12,.14),st.framed?fr:stoneC,x,y+ht/2+.06,z+fz*.02);
      add(new THREE.BoxGeometry(.05,ht,.06),fr,x,y,z-fz*.02);add(new THREE.BoxGeometry(wd,.05,.06),fr,x,y+.05,z-fz*.02);for(const s of [-1,1])add(new THREE.BoxGeometry(.06,ht,.1),fr,x+s*wd/2,y,z);
      if(st.shutter)for(const s of [-1,1])add(new THREE.BoxGeometry(wd/2,ht+.04,.05),st.shutter,x+s*(wd*.75+.06),y,z+fz*.03,0,s*fz*.25,0,.06);};
    const wh=.78,wy=Math.min(pl+Math.min(H,st.h||2.6)*.58,(two?yb-SU:eaveLow)-.22-wh/2-.06),nw=st.long?3:2;
    for(let k=0;k<nw;k++){const x=(k-(nw-1)/2)*w/nw*1.05;if(Math.abs(x)<DW/2+.3)continue;win(x,wy,d/2,1,.62,wh);}
    win(0,wy,-d/2,-1,.62,wh);if(two)for(const x of [-w*.28,0,w*.28])win(x,Math.min(pl+H-SU/2,eaveLow-.22-.35-.06),d/2+(st.framed?.25:0),1,.56,.7);
    add(new THREE.BoxGeometry(DW+.28,DH+.14,.12),st.framed?fr:stoneC,0,pl+(DH+.14)/2,d/2+.01);add(new THREE.BoxGeometry(DW,DH,.04),st.door||0x3e2a16,0,pl+DH/2+.005,d/2+.07,0,0,0,.03); /* S881 — the leaf proud of its surround (it sat inside it, and the surround read as the door) */
    for(let k=-2;k<=2;k++)add(new THREE.BoxGeometry(.02,DH-.05,.02),c(st.door||0x3e2a16).multiplyScalar(.7).getHex(),k*DW/5,pl+DH/2+.005,d/2+.095,0,0,0,0);
    for(const y of [.5,DH-.45])add(new THREE.BoxGeometry(DW*.55,.05,.03),dark,-DW*.2,pl+y,d/2+.1,0,0,0,0);add(SK.ball(.04,6,4),0x8a7a4a,DW*.33,pl+DH*.5,d/2+.12);
    add(new THREE.BoxGeometry(DW+.5,.16,.55),stoneC,0,.08,d/2+.35,0,0,0,.08);
    const rc=st0.roof===st.roof?lo.roofHex:c(st.roof).lerp(c(st.roof2||st.roof),r0()*.4).getHex();
    const turfC=0x5a7a3a;
    for(const s of [1,-1]){const cz=s*(run/2),cy=yb+rise/2-(over/(d/2))*rise/2;
      if(thatch){// a rounded, lumpy slab (it read as a board) with a rolled lip along the eaves
        const g=SK.bumpy(SK.rbox(w+over*2,th,len,.16,2),.05,7,s*3+r0()*5);add(g,st.turf?turfC:rc,0,cy,cz,s*slope,0,0,.07);
        const ex=-Math.cos(slope)*len/2,lipY=cy-Math.sin(slope)*len/2*1,lipZ=cz+s*Math.cos(slope)*len/2;
        add(SK.bumpy(SK.cyl(.2,.2,w+over*2,8),.03,9,s),st.turf?turfC:c(rc).multiplyScalar(.9).getHex(),0,lipY,lipZ,0,0,Math.PI/2,.06);}
      else{add(new THREE.BoxGeometry(w+over*2,th,len),c(rc).multiplyScalar(.8).getHex(),0,cy,cz,s*slope,0,0,.04);
        const rows=Math.round(len/(st.tile?.4:.26));for(let k=0;k<rows;k++){const t=(k+.5)/rows-.5;const y=cy-Math.sin(slope)*t*len+th*.6*Math.cos(slope),z=cz+s*Math.cos(slope)*t*len+s*th*.6*Math.sin(slope);
          if(st.tile){for(let q=0;q<Math.round((w+over*2)/.3);q++){const g=SK.cyl(.12,.12,.42,4,1,true,-Math.PI/2,Math.PI);add(g,c(rc).multiplyScalar(.85+r0()*.3).getHex(),-(w/2+over)+.15+q*.3,y,z,s*(Math.PI/2+slope),0,0,.05);}}
          else add(new THREE.BoxGeometry(w+over*2,.05,len/rows*1.08),c(rc).multiplyScalar(.82+r0()*.3).getHex(),0,y,z,s*slope,0,0,.08);}
        for(let k=0;k<Math.round((w+over*2)/.6);k++)add(new THREE.BoxGeometry(.1,.12,over+.1),fr,-(w/2+over)+.3+k*.6,yb-.08-(over/2)*rise/(d/2),s*(d/2+over/2),s*slope,0,0,.04);}}
    if(thatch)add(SK.bumpy(new THREE.CylinderGeometry(.44,.44,w+over*2+.3,10,1),.05,8,2),st.turf?turfC:c(st.roof2||st.roof).getHex(),0,yb+rise+.02,0,0,0,Math.PI/2,.05);
    else add(SK.cyl(.12,.12,w+over*2+.1,6),st.roof2||st.roof,0,yb+rise+.08,0,0,0,Math.PI/2,.04);
    for(const gx of [1,-1]){const gt=new THREE.Shape();gt.moveTo(-d/2,0);gt.lineTo(d/2,0);gt.lineTo(0,rise-.02);gt.closePath();add(new THREE.ShapeGeometry(gt),wallC,gx*(w/2+.001),yb,0,0,gx*Math.PI/2,0,.04);
      if(!thatch)for(const s of [1,-1]){const L=Math.hypot(run,rise*run/(d/2));add(new THREE.BoxGeometry(.06,.26,L),fr,gx*(w/2+over+.02),yb+rise/2-(over/(d/2))*rise/2+.06,s*run/2,s*slope,0,0,.04);}
      if(st.long)for(const s of [1,-1])add(new THREE.BoxGeometry(.08,.9,.14),fr,gx*(w/2+over+.02),yb+rise+.3,s*.18,s*.5,0,0,.04);}
    let chTop=null;if(opts.chimney){const chx=w*.3*(r0()<.5?1:-1),chz=-d*.18;for(let k=0;k<6;k++)add(new THREE.BoxGeometry(.56,.24,.56),c(stoneC).multiplyScalar(.85+r0()*.25).getHex(),chx,yb+rise*.4+k*.25,chz,0,(r0()-.5)*.08,0,.06);
      add(new THREE.BoxGeometry(.7,.1,.7),stoneC,chx,yb+rise*.4+1.55,chz);chTop=[chx,yb+rise*.4+1.62,chz];}
    // a lean-to against a gable end (it was a box): two posts, a sloping roof with thickness on a plate, plank walls
    // at the back and one side, a woodpile under it
    if(!opts.noYard&&r0()<.55){const s=r0()<.5?1:-1,lw=1.5,ld=Math.min(d*.8,3.2),lz=-d*.08,hi_=Math.min(2.1,H-.2),lo_=1.45,x0=s*w/2,x1=s*(w/2+lw);
      for(const z of [lz-ld/2+.1,lz+ld/2-.1])add(new THREE.BoxGeometry(.14,lo_,.14),fr,x1-s*.07,pl+lo_/2,z,0,0,0,.05);
      add(new THREE.BoxGeometry(.14,.14,ld),fr,x1-s*.07,pl+lo_,lz,0,0,0,.04);
      const ang=Math.atan2(hi_-lo_,lw),rl=Math.hypot(lw,hi_-lo_)+.25;add(new THREE.BoxGeometry(rl,.08,ld+.3),c(rc).multiplyScalar(.85).getHex(),(x0+x1)/2+s*.08,pl+(hi_+lo_)/2+.1,lz,0,0,-s*ang,.06);
      for(let k=0;k<Math.floor(lw/.3);k++)add(new THREE.BoxGeometry(.28,1.35,.05),c(0x6a4a2a).multiplyScalar(.8+r0()*.3).getHex(),x0+s*(.17+k*.3),pl+.68,lz-ld/2+.06,0,0,0,.05);
      for(let k=0;k<12;k++)add(SK.cyl(.08,.08,.8,6),0x7a5a3a,(x0+x1)/2+s*.1+(k%4)*.17*s-s*.3,pl+.1+Math.floor(k/4)*.15,lz+ld*.1,Math.PI/2,0,0,.1);}
    if(!opts.noYard&&r0()<.5){const x=(r0()<.5?1:-1)*(w/2-.6);for(let k=0;k<9;k++)add(SK.cyl(.08,.08,.7,6),0x7a5a3a,x+(k%3)*.17-.17,.1+Math.floor(k/3)*.15,d/2+.4,0,0,Math.PI/2,.1);}
    if(!opts.noYard&&r0()<.5)add(SK.lathe([[.001,0],[.25,0],[.28,.3],[.26,.6],[.001,.6]],10),0x6a4a2a,-w/2+.5,0,d/2+.45);
    const g=mergeParts(P,HAO);g.userData.variant=key;g.userData.thatch=thatch;g.userData.winTop=wy+wh/2+.12;g.userData.eaveLow=eaveLow;g.userData.chimney=chTop;g.userData.wallH=H;g.userData.storeys=two?2:1;return g;} /* S881 — the wall's height and storeys, for the house record (scaleratio) */
  function buildingGeo(w,d,st,r,opts){opts=opts||{};const lo=buildingGeoLo(w,d,st,r,opts);if(opts.plain){if(opts.kitStep)_houseN++;return lo;} /* S1884 — a kit lot's: the detailed house's count stepped as if built */
    const hi=buildingGeoHi(w,d,st,r,opts,lo.userData.picks);hi.userData.lo=lo;return hi;}
  function buildingGeoLo(w,d,st,r,opts){
    const parts=[];const c=x=>new THREE.Color(x);
    const two=opts.twoStory!=null?opts.twoStory:(r()<(st.twoStory||0));
    const SU=SCALE.STOREY,H=houseWallH(st,d,opts,two), plinthH=.22,DW=SCALE.DOOR_W,DH=SCALE.DOOR_H; /* S881 (F2a): from SCALE */
    const wallC=c(st.wall).lerp(c(st.wall2),r()*.6);
    // stone plinth, slightly wider
    parts.push({geo:new THREE.BoxGeometry(w+.12,plinthH+.3,d+.12),color:c(st.plinth),y:plinthH/2-.15,jitter:.10});
    // body
    parts.push({geo:new THREE.BoxGeometry(w,H,d),color:wallC,y:plinthH+H/2,jitter:.05});
    // timber framing: corner posts + a mid rail
    if(st.framed||opts.framed){
      const fc=c(st.frame);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>parts.push({geo:new THREE.BoxGeometry(.16,H,.16),color:fc,x:sx*(w/2),z:sz*(d/2),y:plinthH+H/2,jitter:.04}));
      parts.push({geo:new THREE.BoxGeometry(w+.02,.12,d+.02),color:fc,y:plinthH+H*.55,jitter:.04});
    }
    // jetty band between storeys
    if(two){parts.push({geo:new THREE.BoxGeometry(w+.3,.22,d+.3),color:c(st.frame),y:plinthH+H-SU,jitter:.04});
      [-w*.28,w*.28].forEach(wx=>{parts.push({geo:new THREE.BoxGeometry(.6,.7,.08),color:c(0x2a2622),x:wx,y:plinthH+H-SU/2,z:d/2+.02,jitter:0});});}
    // gable roof: a triangular prism along x (ridge along x), with eaves
    const rise=opts.rise||st.rise||1.6, over=st.thatch?.7:.45;
    const tri=new THREE.Shape();tri.moveTo(-(d/2+over),0);tri.lineTo(d/2+over,0);tri.lineTo(0,rise);tri.closePath();
    const roofG=new THREE.ExtrudeGeometry(tri,{depth:w+over*2,bevelEnabled:false});
    // extrude is along +z; rotate so the ridge runs along x
    const roofC=c(st.roof).lerp(c(st.roof2),r()*.5);parts.push({geo:roofG,color:roofC,x:-(w/2+over),y:plinthH+H-.05,z:0,ry:Math.PI/2,jitter:.08});
    // ridge beam (thatch gets a thick rounded ridge cap instead)
    if(st.thatch)parts.push({geo:new THREE.CylinderGeometry(.34,.34,w+over*2+.2,7),color:c(st.roof2),y:plinthH+H+rise-.1,rz:Math.PI/2,jitter:.08});
    else parts.push({geo:new THREE.BoxGeometry(w+over*2+.1,.14,.22),color:c(st.roof2),y:plinthH+H+rise-.05,jitter:.05});
    // stone city blocks: cornice band under the eaves
    if(st===STYLE.stone)parts.push({geo:new THREE.BoxGeometry(w+.25,.18,d+.25),color:c(st.plinth),y:plinthH+H-.1,jitter:.04});
    // chimney
    if(opts.chimney){parts.push({geo:new THREE.BoxGeometry(.5,1.3,.5),color:c(st.plinth),x:w*.3,y:plinthH+H+rise*.5+.5,z:d*.2,jitter:.08});}
    // windows: two dark insets on the front face (+z), one on the back
    const winC=c(0x2a2622);
    [-w*.28,w*.28].forEach(wx=>{parts.push({geo:new THREE.BoxGeometry(.6,.7,.08),color:winC,x:wx,y:plinthH+H*.6,z:d/2+.02,jitter:0});});
    parts.push({geo:new THREE.BoxGeometry(.6,.7,.08),color:winC,x:0,y:plinthH+H*.6,z:-d/2-.02,jitter:0});
    // door on the front face (+z)
    parts.push({geo:new THREE.BoxGeometry(DW,DH,.1),color:c(st.door||0x3e2a16),x:0,y:plinthH+DH/2,z:d/2+.03,jitter:.04});
    parts.push({geo:new THREE.BoxGeometry(DW+.2,.14,.16),color:c(st.frame),x:0,y:plinthH+DH+.08,z:d/2+.04,jitter:0});
    const g=mergeParts(parts);g.userData.picks={wallHex:wallC.getHex(),roofHex:roofC.getHex(),two};return g;
  }
  // ── S195: churches and keeps in detail (H.5, Michael's A: buildings and structures, with a distant copy) ──
  // The old builders stay as the distant copies; neither took the town's dice, so the detailed ones roll their own.
  let _civN=0;
  function churchGeoHi(w,d,st){const r0=pRng((Math.round(w*13)+Math.round(d*29)*7+houseSeedStep(1,7919))>>>0);const P=[];const c=x=>new THREE.Color(x);
    const add=(geo,col,x,y,z,rx,ry,rz,j)=>{P.push({geo,color:c(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j});};
    const S=STYLE.stone,wallC=c(S.wall).lerp(c(S.wall2),r0()*.4).getHex(),dk=c(wallC).multiplyScalar(.82).getHex(),roofC=S.roof,H=4.2,b=.5;
    // stepped plinth
    add(new THREE.BoxGeometry(w+.6,.28,d+.6),st.plinth,0,.14,0,0,0,0,.08);add(new THREE.BoxGeometry(w+.3,.3,d+.3),st.plinth,0,.4,0,0,0,0,.08);
    add(new THREE.BoxGeometry(w,H,d),wallC,0,b+H/2,0);
    // string course and cornice; quoins up every corner
    add(new THREE.BoxGeometry(w+.14,.12,d+.14),dk,0,b+H*.42,0);add(new THREE.BoxGeometry(w+.3,.22,d+.3),dk,0,b+H-.05,0);
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])for(let k=0;k<Math.floor(H/.45);k++){const L=k%2?.5:.32;add(new THREE.BoxGeometry(k%2?L:.34,.4,k%2?.34:L),c(wallC).multiplyScalar(1.05+r0()*.1).getHex(),sx*(w/2-(k%2?L/2-.14:0)),b+.22+k*.45,sz*(d/2-(k%2?0:L/2-.14)),0,0,0,.04);}
    // buttresses along the sides, stepped back twice, and lancet windows between them
    const nb=Math.max(2,Math.round(d/2.6));for(let k=0;k<=nb;k++){const z=-d/2+k*d/nb;if(Math.abs(z)>d/2-.2&&k>0&&k<nb)continue;
      for(const sx of [-1,1]){add(new THREE.BoxGeometry(.6,H*.62,.5),dk,sx*(w/2+.3),b+H*.31,z,0,0,0,.05);add(new THREE.BoxGeometry(.4,H*.3,.46),dk,sx*(w/2+.2),b+H*.62+H*.15,z,0,0,0,.05);add(new THREE.BoxGeometry(.62,.1,.52),S.plinth,sx*(w/2+.3),b+H*.62,z,0,0,-sx*.4);}
      if(k<nb)for(const sx of [-1,1]){const zc=z+d/nb/2;add(new THREE.BoxGeometry(.08,1.7,.48),0x2a2a36,sx*(w/2+.01),b+H*.55,zc,0,0,0,0);add(SK.cone(.3,.5,4),0x2a2a36,sx*(w/2+.01),b+H*.55+1.1,zc,0,Math.PI/4,0,0);
        add(new THREE.BoxGeometry(.14,.1,.6),S.plinth,sx*(w/2+.05),b+H*.55-.9,zc);}}
    // the roof: two slabs with thickness, courses of slate, a ridge
    const rise=2.4,over=.4,run=w/2+over,slope=Math.atan2(rise,w/2),len=Math.hypot(run,rise*run/(w/2)),yb=b+H;
    for(const s of [1,-1]){const cx=s*run/2,cy=yb+rise/2-(over/(w/2))*rise/2;add(new THREE.BoxGeometry(len,.16,d+over*2),c(roofC).multiplyScalar(.8).getHex(),cx,cy,0,0,0,-s*slope,.04);
      const rows=Math.round(len/.32);for(let k=0;k<rows;k++){const t=(k+.5)/rows-.5;add(new THREE.BoxGeometry(len/rows*1.08,.05,d+over*2),c(roofC).multiplyScalar(.82+r0()*.3).getHex(),cx+s*Math.cos(slope)*t*len-s*.1*Math.sin(slope),cy-Math.sin(slope)*t*len+.1*Math.cos(slope),0,0,0,-s*slope,.06);}}
    add(SK.cyl(.13,.13,d+over*2+.1,6),S.roof2,0,yb+rise+.08,0,Math.PI/2,0,0,.04);
    for(const gz of [1,-1]){const gt=new THREE.Shape();gt.moveTo(-w/2,0);gt.lineTo(w/2,0);gt.lineTo(0,rise-.02);gt.closePath();add(new THREE.ShapeGeometry(gt),wallC,0,yb,gz*(d/2+.001),0,gz>0?0:Math.PI,0,.04);}
    // the west front: a rose window, a gabled porch with an arch over the door, and a cross on the gable
    add(new THREE.CylinderGeometry(.6,.6,.1,14),0x2a2a36,0,yb+.7,d/2+.02,Math.PI/2,0,0,0);add(SK.torus(.62,.08,6,16),S.plinth,0,yb+.7,d/2+.05,0,0,0);
    for(let k=0;k<6;k++)add(new THREE.BoxGeometry(.04,1.1,.04),S.plinth,0,yb+.7,d/2+.06,0,0,k*Math.PI/6,0);
    const pw=2.2,pd=1.3,ph=2.8;add(new THREE.BoxGeometry(pw,ph,pd),wallC,0,b+ph/2,d/2+pd/2);
    const pg=new THREE.Shape();pg.moveTo(-pw/2-.15,0);pg.lineTo(pw/2+.15,0);pg.lineTo(0,1.1);pg.closePath();add(new THREE.ExtrudeGeometry(pg,{depth:pd+.2,bevelEnabled:false}),S.roof,0,b+ph,d/2-.1,0,0,0,.05);
    add(new THREE.BoxGeometry(1.2,1.9,.1),0x3e2a16,0,b+.95,d/2+pd+.01,0,0,0,.03);add(SK.torus(.6,.1,6,12,Math.PI),S.plinth,0,b+1.9,d/2+pd+.04,0,0,0,.04);
    add(new THREE.BoxGeometry(.12,.9,.12),0x8a7a5a,0,yb+rise+.5,d/2-.1);add(new THREE.BoxGeometry(.5,.12,.12),0x8a7a5a,0,yb+rise+.68,d/2-.1);
    // the bell tower at the east end: quoined, a belfry with an opening each way, a cornice, a slated spire and a cross
    const tz=-d/2+1.1,TH=H+3.2,tw=2.4;add(new THREE.BoxGeometry(tw,TH,tw),c(wallC).multiplyScalar(.95).getHex(),0,b+TH/2,tz);
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])add(new THREE.BoxGeometry(.3,TH,.3),dk,sx*tw/2,b+TH/2,tz+sz*tw/2,0,0,0,.05);
    for(let q=0;q<4;q++){const a=q*Math.PI/2,ox=Math.sin(a)*(tw/2+.01),oz=Math.cos(a)*(tw/2+.01);add(new THREE.BoxGeometry(.7,1.2,.1),0x16141a,ox,b+TH-1,tz+oz,0,a,0,0);add(SK.cone(.35,.4,4),0x16141a,ox,b+TH-.2,tz+oz,0,a+Math.PI/4,0,0);}
    add(new THREE.BoxGeometry(tw+.4,.25,tw+.4),dk,0,b+TH+.1,tz);add(SK.cone(1.75,4.2,8),S.roof2,0,b+TH+.2+2.1,tz,0,Math.PI/8,0,.05);
    add(new THREE.BoxGeometry(.12,1.1,.12),0x8a7a5a,0,b+TH+4.8,tz);add(new THREE.BoxGeometry(.6,.12,.12),0x8a7a5a,0,b+TH+5.0,tz);
    // a few graves in the yard
    for(let k=0;k<4;k++)if(r0()<.7){const gx=(r0()<.5?-1:1)*(w/2+1.4+r0()*.8),gz=-d/2+1+r0()*(d-2);add(SK.rbox(.5,.8,.14,.08,2),0x7a7a74,gx,.4,gz,0,Math.PI/2+(r0()-.5)*.3,(r0()-.5)*.15,.08);}
    return mergeParts(P);}
  function keepGeoHi(w,d,st){const r0=pRng((Math.round(w*17)+Math.round(d*31)*5+houseSeedStep(1,104729))>>>0);const P=[];const c=x=>new THREE.Color(x);
    const add=(geo,col,x,y,z,rx,ry,rz,j)=>{P.push({geo,color:c(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j});};
    const S=STYLE.stone,wallC=S.wall,w2=S.wall2,dk=c(w2).multiplyScalar(.85).getHex(),H=6.5,b=.35;
    // a battered base (the wall's foot splays out), the wall, courses of stone proud of it
    add(new THREE.CylinderGeometry(Math.hypot(w,d)/2*.72,Math.hypot(w,d)/2*.78,1.2,4,1),dk,0,.25,0,0,Math.PI/4,0,.06);
    add(new THREE.BoxGeometry(w+.5,1,d+.5),dk,0,.2,0,0,0,0,.08);add(new THREE.BoxGeometry(w,H,d),wallC,0,b+H/2,0);
    for(let y=b+.6;y<b+H;y+=.55)add(new THREE.BoxGeometry(w+.06,.06,d+.06),dk,0,y,0,0,0,0,.03);
    // a machicolated parapet all round: corbels, the walk's overhang, merlons on every side
    const top=b+H;for(const [lx,lz,L,ax] of [[0,d/2,w,1],[0,-d/2,w,1],[w/2,0,d,0],[-w/2,0,d,0]]){const n=Math.floor(L/.8);
      for(let k=0;k<n;k++){const t=-L/2+.4+k*L/n;const x=ax?t:lx,z=ax?lz:t;add(new THREE.BoxGeometry(.3,.5,.3),dk,x+(ax?0:Math.sign(lx)*.2),top-.2,z+(ax?Math.sign(lz)*.2:0),0,0,0,.05);}
      add(new THREE.BoxGeometry(ax?L+.6:.5,.7,ax?.5:L+.6),w2,lx+(ax?0:Math.sign(lx)*.25),top+.3,lz+(ax?Math.sign(lz)*.25:0));
      for(let k=0;k<Math.floor(L/1.2);k++){const t=-L/2+.6+k*1.2;add(new THREE.BoxGeometry(ax?.7:.5,.7,ax?.5:.7),w2,ax?t:lx+Math.sign(lx)*.25,top+1,ax?lz+Math.sign(lz)*.25:t,0,0,0,.05);}}
    // corner towers: round, a battered foot, arrow slits, a corbelled ring and a conical cap with a finial
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const x=sx*w/2,z=sz*d/2,TH=H+2.2;add(new THREE.CylinderGeometry(1.4,1.75,1.4,10),dk,x,.5,z,0,0,0,.05);
      add(new THREE.CylinderGeometry(1.4,1.5,TH,12),w2,x,.8+TH/2,z,0,0,0,.05);add(new THREE.CylinderGeometry(1.7,1.45,.5,12),dk,x,.8+TH+.1,z);
      for(let q=0;q<3;q++){const a=Math.atan2(sz,sx)+(q-1)*.9;add(new THREE.BoxGeometry(.12,.8,.1),0x14121a,x+Math.cos(a)*1.46,2+q*1.6,z+Math.sin(a)*1.46,0,-a+Math.PI/2,0,0);}
      add(SK.cone(1.85,2.4,12),S.roof2,x,.8+TH+.35+1.2,z,0,0,0,.05);add(SK.ball(.14,6,4),0x8a7a4a,x,.8+TH+.35+2.45,z);}
    // arrow slits in the curtain, the gate: a round arch, a portcullis, a stone surround
    for(const fz of [1,-1])for(let k=-1;k<=1;k++){if(fz>0&&k===0)continue;add(new THREE.BoxGeometry(.12,.9,.1),0x14121a,k*w/3.2,b+H*.6,fz*(d/2+.01),0,0,0,0);}
    add(new THREE.BoxGeometry(2.4,3.3,.3),dk,0,.8+1.65,d/2+.08);add(new THREE.BoxGeometry(1.6,2.6,.2),0x1a140e,0,.8+1.3,d/2+.15);add(SK.torus(.82,.14,6,14,Math.PI),w2,0,.8+2.6,d/2+.22);
    for(let k=-3;k<=3;k++)add(new THREE.BoxGeometry(.05,2.2,.05),0x3a3a3a,k*.22,.8+1.5,d/2+.28,0,0,0,0);for(let k=0;k<5;k++)add(new THREE.BoxGeometry(1.5,.05,.05),0x3a3a3a,0,.8+.6+k*.45,d/2+.28,0,0,0,0);
    // a flag pole on the roof
    add(SK.cyl(.06,.06,3.2,5),0x4a3018,w*.2,top+1.6,-d*.2);add(new THREE.BoxGeometry(1.1,.7,.03),0x8a2a2a,w*.2+.58,top+2.8,-d*.2,0,0,0,.08);
    return mergeParts(P);}
  function churchGeo(w,d,st,r){const lo=churchGeoLo(w,d,st,r);const hi=churchGeoHi(w,d,st);hi.userData.lo=lo;return hi;}
  function churchGeoLo(w,d,st,r){
    const parts=[];const c=x=>new THREE.Color(x);
    const H=4.2;
    parts.push({geo:new THREE.BoxGeometry(w+.3,.5,d+.3),color:c(st.plinth),y:.25,jitter:.1});
    parts.push({geo:new THREE.BoxGeometry(w,H,d),color:c(STYLE.stone.wall),y:.5+H/2,jitter:.06});
    const rise=2.2,over=.4;
    const tri=new THREE.Shape();tri.moveTo(-(w/2+over),0);tri.lineTo(w/2+over,0);tri.lineTo(0,rise);tri.closePath();
    parts.push({geo:new THREE.ExtrudeGeometry(tri,{depth:d+over*2,bevelEnabled:false}),color:c(STYLE.stone.roof),x:0,y:.5+H-.05,z:-(d/2+over),jitter:.08});
    // bell tower at the back
    parts.push({geo:new THREE.BoxGeometry(2.2,H+3.2,2.2),color:c(STYLE.stone.wall2),x:0,y:.5+(H+3.2)/2,z:-d/2+1.1,jitter:.06});
    parts.push({geo:new THREE.ConeGeometry(1.7,2.2,4),color:c(STYLE.stone.roof2),x:0,y:.5+H+3.2+1.1,z:-d/2+1.1,ry:Math.PI/4,jitter:.06});
    // tall arched-ish windows
    [-w*.3,w*.3].forEach(wx=>{parts.push({geo:new THREE.BoxGeometry(.6,1.8,.08),color:c(0x3a3020),x:wx,y:.5+H*.55,z:d/2+.02,jitter:0});});
    parts.push({geo:new THREE.BoxGeometry(1.2,2.2,.12),color:c(0x3e2a16),x:0,y:.5+1.1,z:d/2+.03,jitter:.04});
    return mergeParts(parts);
  }
  function keepGeo(w,d,st,r){const lo=keepGeoLo(w,d,st,r);const hi=keepGeoHi(w,d,st);hi.userData.lo=lo;return hi;}
  function keepGeoLo(w,d,st,r){
    const parts=[];const c=x=>new THREE.Color(x);
    const H=6.5;
    parts.push({geo:new THREE.BoxGeometry(w+.3,.9,d+.3),color:c(st.plinth),y:-.1,jitter:.1}); // mostly buried
    parts.push({geo:new THREE.BoxGeometry(w,H,d),color:c(STYLE.stone.wall),y:.35+H/2,jitter:.05});
    parts.push({geo:new THREE.BoxGeometry(w+.4,.5,d+.4),color:c(STYLE.stone.wall2),y:.8+H+.25,jitter:.05});
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{
      parts.push({geo:new THREE.CylinderGeometry(1.4,1.6,H+2.2,8),color:c(STYLE.stone.wall2),x:sx*w/2,z:sz*d/2,y:.8+(H+2.2)/2,jitter:.05});
      parts.push({geo:new THREE.ConeGeometry(1.7,1.8,8),color:c(STYLE.stone.roof2),x:sx*w/2,z:sz*d/2,y:.8+H+2.2+.9,jitter:.05});
    });
    for(let i=0;i<Math.floor(w/1.6);i++){parts.push({geo:new THREE.BoxGeometry(.7,.7,.5),color:c(STYLE.stone.wall),x:-w/2+1+i*1.6,y:.8+H+.85,z:d/2,jitter:.05});}
    parts.push({geo:new THREE.BoxGeometry(1.6,2.6,.2),color:c(0x2e2016),x:0,y:.8+1.3,z:d/2+.05,jitter:.03});
    return mergeParts(parts);
  }
  function tentGeoLo(r){
    const parts=[];const c=x=>new THREE.Color(x);
    const tc=c(0xa89878).lerp(c(0x8a7a5a),r());parts.push({geo:new THREE.ConeGeometry(2.4,2.8,5,1,false),color:tc,y:1.4,jitter:.08});parts.tc=tc.getHex();
    parts.push({geo:new THREE.CylinderGeometry(.06,.06,3,5),color:c(0x4a3018),y:1.5});
    const g=mergeParts(parts);g.userData.picks={tc:parts.tc};return g;
  }
  function stallGeoLo(r){
    const parts=[];const c=x=>new THREE.Color(x);
    const cloth=pick(r,[0x9a3a2a,0x2a5a8a,0x8a7a2a,0x4a7a3a,0x7a3a6a]);const goods=[];
    [[-1.4,-.9],[1.4,-.9],[-1.4,.9],[1.4,.9]].forEach(([x,z])=>parts.push({geo:new THREE.BoxGeometry(.12,2.2,.12),color:c(0x5a3d1e),x,z,y:1.1}));
    parts.push({geo:new THREE.BoxGeometry(3.2,.08,2.2),color:c(cloth),y:2.25,jitter:.1});
    parts.push({geo:new THREE.BoxGeometry(3.0,.9,.9),color:c(0x6a4a2a),y:.45,z:.5,jitter:.06});
    for(let i=0;i<3;i++){const gc=pick(r,[0xc8a040,0x8a3a2a,0x5a8a3a,0xd8d0b0,0x6a4a8a]);goods.push(gc);parts.push({geo:new THREE.BoxGeometry(.5,.35,.4),color:c(gc),x:-1+i*1,y:1.05,z:.5,jitter:.1});}
    const g=mergeParts(parts);g.userData.picks={cloth,goods};return g;
  }
  function wellGeoLo(){
    const parts=[];const c=x=>new THREE.Color(x);
    parts.push({geo:new THREE.CylinderGeometry(1.1,1.2,1.0,10),color:c(0x7a746a),y:.5,jitter:.1});
    parts.push({geo:new THREE.CylinderGeometry(.75,.75,1.02,10),color:c(0x1a2028),y:.5});
    [[-1,0],[1,0]].forEach(([x])=>parts.push({geo:new THREE.BoxGeometry(.14,2.4,.14),color:c(0x5a3d1e),x:x*.9,y:1.2}));
    parts.push({geo:new THREE.BoxGeometry(2.2,.12,.14),color:c(0x5a3d1e),y:2.4});
    parts.push({geo:new THREE.BoxGeometry(2.6,.5,1.6),color:c(0x6b5a3a),y:2.7,jitter:.06});
    return mergeParts(parts);
  }
  function ruinGeoLo(r){
    const parts=[];const c=x=>new THREE.Color(x);
    const n=2+Math.floor(r()*3);
    const picks=[];for(let i=0;i<n;i++){const w=2+r()*4,h=.6+r()*2.4,col=c(0x6a6258).lerp(c(0x4a443c),r()),x=(r()-.5)*5,z=(r()-.5)*5,ry=r()*Math.PI;picks.push({w,h,col:col.getHex(),x,z,ry});parts.push({geo:new THREE.BoxGeometry(w,h,.6),color:col,x,z,y:.6,ry,jitter:.12});}
    const g=mergeParts(parts);g.userData.picks=picks;return g;
  }
  function standingStoneGeoLo(r){
    const w=.9+r()*.6,h=2.6+r()*1.8,ry=r()*.6,rz=(r()-.5)*.15;const g=mergeParts([{geo:new THREE.BoxGeometry(w,h,.6),color:new THREE.Color(0x5a5852),y:1.6,ry,rz,jitter:.12}]);g.userData.picks={w,h,ry,rz};return g;
  }
  // ── S203: the town's furniture and the POIs' structures in detail (H.5, Michael's A), each with its old self as the
  // distant copy. The old builders take the town's dice as before and report what they picked; the detailed ones
  // follow those picks (a ruin's walls stand where they stood) and roll the rest on their own dice.
  // ── S249: a town's walls and gate towers in detail (H.5, Michael's A), the old boxes as the distant copy. A wall
  // segment is built along local x (len long, the outer face at -z), its foot at 0 in the middle; gA and gB are the
  // ground at its two ends against the middle, so posts, logs and footings follow a slope where the box floated.
  function wallSegHi(WT,len,H,d,wallC,capC,gA,gB,rr,noButt){const P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+rr()*a*2).getHex(),gAt=x=>gA+(gB-gA)*(x/len+.5),foot=Math.min(0,gA,gB)-.5,slope=Math.atan2(gB-gA,len);
    const wc=wallC.getHex(),cc=capC.getHex();
    if(WT==='fence'){const n=Math.max(2,Math.round(len/2.4));for(let i=0;i<=n;i++){const x=-len/2+i*len/n,g=gAt(x);add(SK.cyl(.065,.085,1.6,6),vary(cc,.12),x,g+.5,0,(rr()-.5)*.06,0,(rr()-.5)*.06,.04);}
      for(let i=0;i<n;i++){const x0=-len/2+i*len/n,x1=x0+len/n,g0=gAt(x0),g1=gAt(x1),L=Math.hypot(x1-x0,g1-g0);for(const h of [.55,1.05])add(SK.cyl(.045,.05,L,5),vary(wc,.12),(x0+x1)/2,(g0+g1)/2+h-.03*rr(),(rr()-.5)*.04,0,0,Math.atan2(g1-g0,x1-x0)-Math.PI/2,.04);}
      return mergeParts(P);}
    if(WT==='logs'){for(let x=-len/2+.22;x<len/2;x+=.44){const g=gAt(x),top=H+(rr()-.5)*.45,b=g-.4,rad=.2+rr()*.04;add(SK.cyl(rad,rad*1.05,top-b,6,1,true),vary(wc,.14),x,(top+b)/2,0,0,rr()*3,0,.05);add(SK.cone(rad,.55,6,1,true),vary(wc,.1),x,top+.27,0,0,rr()*3,0,.05);}
      for(const h of [1.0,2.4])add(SK.cyl(.13,.13,len,6),vary(cc,.08),0,(gA+gB)/2+h,.36,0,0,slope-Math.PI/2,.04);
      return mergeParts(P);}
    const dressed=WT==='dressed',plinth=dressed?1.0:1.2;
    add(new THREE.BoxGeometry(len,plinth-foot,d+.5),new THREE.Color(wc).multiplyScalar(.82).getHex(),0,(plinth+foot)/2,0,0,0,0,.05);
    add(new THREE.BoxGeometry(len,.2,d+.3),new THREE.Color(wc).multiplyScalar(.9).getHex(),0,plinth+.02,0,.0,0,0,.04);
    add(new THREE.BoxGeometry(len-.02,H-plinth,d-.08),0x4e4940,0,(H+plinth)/2,0,0,0,0,.03);
    // courses of blocks laid broken-joint on the mortar core: rubble uneven and mottled, ashlar even and pale
    for(let y=plinth+.1;y<H-.05;){const ch=Math.min(H-y,dressed?.5:.5+rr()*.3);let x=-len/2;
      while(x<len/2-.05){const bl=Math.min(len/2-x,dressed?1.3+rr()*.5:1.0+rr()*1.4);const inset=dressed?0:(rr()-.5)*.08;add(new THREE.BoxGeometry(bl-.06,ch-.05,d+inset),vary(wc,dressed?.06:.16),x+bl/2,y+ch/2,0,0,0,0,.05);x+=bl;}y+=ch;}
    if(!dressed){const nb=noButt?0:Math.max(1,Math.round(len/7));for(let i=0;i<nb;i++){const x=-len/2+(i+.5)*len/nb,g=Math.min(0,gAt(x))-.4,bh=H*.72-g;add(SK.rbox(.9,bh,.8,.06,1),vary(wc,.08),x,g+bh/2,-d/2-.35,0,0,0,.05);add(new THREE.BoxGeometry(.9,.5,.6),vary(cc,.06),x,H*.72+.1,-d/2-.28,-.6,0,0,.04);}}
    else{add(SK.rbox(len,.2,d+.24,.06,1),cc,0,H-1.4,0,0,0,0,.03);for(let x=-len/2+.5;x<len/2-.2;x+=1.0)add(new THREE.BoxGeometry(.28,.4,.34),vary(cc,.05),x,H-.2,-d/2-.12,0,0,0,.03);}
    // the parapet on the outer edge, crenellated: merlons and embrasures along the whole run
    const pz=-d/2+(dressed?-.08:.2),pd=dressed?.5:.42;add(new THREE.BoxGeometry(len,.35,pd),vary(cc,.05),0,H+.17,pz,0,0,0,.04);
    for(let x=-len/2+.55;x<len/2-.4;x+=dressed?1.6:1.8)add(SK.rbox(dressed?.95:1.0,.8,pd,.06,1),vary(cc,.08),x,H+.35+.4,pz,0,0,0,.05);
    return mergeParts(P);}
  // a gate tower: a timber watchtower beside a palisade; a coursed round tower with slits, a crenellated top and a
  // slated cone beside stone. y 0 at its foot, as the old tower.
  function gateTowerHi(WT,H,capC,roofC,rr){const P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+rr()*a*2).getHex(),cc=capC.getHex(),rc=roofC.getHex();
    if(WT==='logs'){const T=H+1.2;for(const [x,z] of [[-.75,-.75],[.75,-.75],[-.75,.75],[.75,.75]])add(SK.cyl(.14,.16,T+.6,6),vary(0x5a4222,.1),x,T/2-.3,z,0,0,0,.05);
      for(const s of [-1,1]){add(SK.cyl(.06,.06,2.0,5),0x4a3418,s*.8,T*.35,0,.72*s,0,0,.04);add(SK.cyl(.06,.06,2.0,5),0x4a3418,0,T*.35,s*.8,0,0,.72*s,.04);}
      add(new THREE.BoxGeometry(2.1,.14,2.1),0x4a3418,0,T-1.6,0);for(let k=0;k<7;k++){const o=-.9+k*.3;for(const [x,z,ry] of [[o,-.98,0],[o,.98,0],[-.98,o,Math.PI/2],[.98,o,Math.PI/2]])add(new THREE.BoxGeometry(.28,1.1,.07),vary(0x6a5030,.1),x,T-1.0,z,0,ry,0,.05);}
      add(SK.cone(1.75,1.3,4),vary(rc,.06),0,T+.65,0,0,Math.PI/4,0,.05);add(SK.cyl(.05,.05,.6,4),0x3a2a1a,0,T+1.5,0);return mergeParts(P);}
    const dressed=WT==='dressed',R0=dressed?2.1:1.8,R1=dressed?2.3:2.0,T=H+2.4;
    add(new THREE.CylinderGeometry(R1+.05,R1+.4,1.6,16),new THREE.Color(cc).multiplyScalar(.85).getHex(),0,.3,0);
    add(new THREE.CylinderGeometry(R0,R1,T,16,4),cc,0,T/2,0,0,0,0,.08);
    for(let y=1.6;y<T-.8;y+=1.3){const rr2=R1-(R1-R0)*(y/T);add(SK.torus(rr2+.01,.05,3,16),new THREE.Color(cc).multiplyScalar(.8).getHex(),0,y,0,Math.PI/2,0,0,.03);}
    for(let i=0;i<3;i++){const a=i/3*Math.PI*2+rr()*.6,y=2.2+i*1.3,rr2=R1-(R1-R0)*(y/T)+.02;if(y>T-1.2)continue;add(new THREE.BoxGeometry(.16,.8,.12),0x14141a,Math.sin(a)*rr2,y,Math.cos(a)*rr2,0,a,0,0);}
    add(new THREE.CylinderGeometry(R0+.35,R0,.5,16),new THREE.Color(cc).multiplyScalar(.92).getHex(),0,T-.15,0);add(new THREE.CylinderGeometry(R0+.35,R0+.35,.3,16),cc,0,T+.25,0);
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2;add(SK.rbox(.9,.7,.4,.06,1),vary(cc,.06),Math.sin(a)*(R0+.18),T+.75,Math.cos(a)*(R0+.18),0,a,0,.05);}
    for(let k=0;k<5;k++){const r1=(R0+.1)*(1-k/5),r2=(R0+.1)*(1-(k+1)/5);add(new THREE.CylinderGeometry(Math.max(.04,r2),r1,.62,16,1,true),vary(rc,.08),0,T+.4+k*.6+.31,0,0,0,0,.05);}
    add(SK.cyl(.05,.05,.8,4),0x8a7a4a,0,T+3.6,0);add(SK.ball(.12,6,5),0xc8a850,0,T+4.0,0);
    return mergeParts(P);}
  // S275 — the town gate between the gate towers (Michael, 28 Sep: A, the Session 273 prototype). In the wall segment's frame:
  // x along the wall, +z into the town, y 0 at the road. Stone and dressed stone: an arch of seventeen voussoirs from jamb to
  // jamb, the spandrels filled, a wall-walk with merlons over it. Palisade and fence: a braced timber lintel on two posts. In
  // both, two plank leaves with iron bands and a brace stand open against the inside (nothing shuts a town's gate yet).
  // `inner` is the jambs' distance from the road's middle; the leaves come back in userData.leaves for their colliders.
  function townGateGeo(WT,inner,H,d,wallC,capC,rr){const P=[],L=[];const add=(geo,col,x,y,z,rx,ry,rz,j,sx)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.05:j,sx});
    const vary=(c,a)=>new THREE.Color(c).multiplyScalar(1-a+rr()*a*2).getHex(),wc=wallC.getHex(),cc=capC.getHex();
    const stone=WT==='stone'||WT==='dressed',timberH=Math.max(H,2.4);let lh,hz,LO;
    if(stone){const span=inner,rise=2.2,spring=H-1.4-rise*.3,crown=spring+rise,top=H+1.2;
      for(let k=0;k<=16;k++){const a=k/16*Math.PI;add(SK.rbox(.55,.8,d+.2,.06,1),new THREE.Color(wc).multiplyScalar(k%2?.92:1).getHex(),Math.cos(a)*span,spring+Math.sin(a)*rise,0,0,0,a-Math.PI/2,.05,k===8?1.3:1);}
      for(let y=spring+.3;y<crown+.1;y+=.5){const e=Math.min(1,(y-spring)/rise),xa=span*Math.sqrt(1-e*e)+.35,w=span+.3-xa;if(w>.1)for(const s of [-1,1])add(new THREE.BoxGeometry(w,.5,d),vary(wc,.12),s*(xa+w/2),y,0);}
      add(new THREE.BoxGeometry(span*2+.6,top-crown+.2,d),vary(cc,.04),0,(crown-.2+top)/2,0,0,0,0,.04);
      add(new THREE.BoxGeometry(span*2+.8,.2,d+.2),new THREE.Color(cc).multiplyScalar(.9).getHex(),0,top+.02,0,0,0,0,.03);
      for(let x=-span+.3;x<span;x+=1.8)add(SK.rbox(1.0,.8,.45,.06,1),vary(cc,.06),x,top+.5,-d/2+.2,0,0,0,.05);
      for(const s of [-1,1])add(new THREE.BoxGeometry(.6,spring+1,d+.2),new THREE.Color(wc).multiplyScalar(.95).getHex(),s*(span-.3),(spring-1)/2,0);
      lh=WT==='dressed'?3.6:3.4;hz=d/2+.15;
      LO=[{geo:new THREE.BoxGeometry(.6,spring+1,d+.2),color:new THREE.Color(wc),x:-(span-.3),y:(spring-1)/2},{geo:new THREE.BoxGeometry(.6,spring+1,d+.2),color:new THREE.Color(wc),x:span-.3,y:(spring-1)/2},{geo:new THREE.BoxGeometry(span*2+.6,top-spring,d),color:new THREE.Color(cc),y:(spring+top)/2}];}
    else{const span=inner,T=timberH;
      for(const s of [-1,1])add(SK.cyl(.2,.22,T+2.6,7),vary(0x5a4222,.08),s*span,(T+.6)/2,0);
      for(const yy of [T+.6,T+1.3])add(SK.cyl(.16,.16,span*2+.6,7),vary(0x4a3418,.06),0,yy,0,0,0,Math.PI/2);
      for(const s of [-1,1])add(SK.cyl(.09,.09,1.6,5),0x4a3418,s*(span-.6),T+.1,0,0,0,s*.7);
      lh=WT==='fence'?1.3:2.8;hz=d/2+.1;
      LO=[{geo:new THREE.BoxGeometry(.4,T+2.6,.4),color:new THREE.Color(0x5a4222),x:-span,y:(T+.6)/2},{geo:new THREE.BoxGeometry(.4,T+2.6,.4),color:new THREE.Color(0x5a4222),x:span,y:(T+.6)/2},{geo:new THREE.BoxGeometry(span*2+.6,.3,.3),color:new THREE.Color(0x4a3418),y:T+1.3}];}
    // the leaves: hinged by the jambs, planks running in from the hinge, swung open 83 degrees into the town
    const w=inner-.2,ang=1.45;
    for(const s of [-1,1]){const phi=s*ang,cs=Math.cos(phi),sn=Math.sin(phi),hx=s*(inner-.1);
      const at=(lx,lz)=>[hx+lx*cs+lz*sn,hz-lx*sn+lz*cs];
      for(let k=0;k<6;k++){const [x,z]=at(-s*(k+.5)*w/6,0);add(SK.rbox(w/6-.02,lh,.12,.02,1),new THREE.Color(0x5a3d22).multiplyScalar(k%2?1.08:.96).getHex(),x,lh/2,z,0,phi,0,.06);}
      for(const yy of (lh>2?[.5,lh-.6]:[.3,lh-.3])){const [x,z]=at(-s*w/2,.08);add(new THREE.BoxGeometry(w,.12,.04),0x2a2624,x,yy,z,0,phi,0,.03);}
      {const [x,z]=at(-s*w/2,.08),bl=lh>2?lh-1.2:lh-.6;add(new THREE.BoxGeometry(.12,Math.hypot(w,bl),.1),0x4a3018,x,lh/2,z,0,phi,s*Math.atan2(w,bl),.04);}
      const [mx,mz]=at(-s*w/2,0);L.push({x:mx,z:mz,rx:w/2,rz:.12,ry:phi});}
    const g=mergeParts(P);g.userData.lo=mergeParts(LO);g.userData.leaves=L;return g;}
  let _furnN=0;const furnRng=()=>pRng(((_furnN++)*2654435761)>>>0);
  const FPART=(P,geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.06:j});
  function wellGeoHi(){const r0=furnRng(),P=[];const stone=0x7a746a;
    for(let ring=0;ring<3;ring++)for(let k=0;k<12;k++){const a=(k+(ring%2)*.5)/12*Math.PI*2;FPART(P,SK.rbox(.62,.3,.34,.06,1),new THREE.Color(stone).multiplyScalar(.82+r0()*.3).getHex(),Math.sin(a)*1.02,.16+ring*.31,Math.cos(a)*1.02,0,a,0,.05);}
    FPART(P,new THREE.CylinderGeometry(1.14,1.14,.1,14),0x6a655c,0,1.0,0);FPART(P,new THREE.CircleGeometry(.8,14),0x16202a,0,.55,0,-Math.PI/2,0,0,0);
    for(const x of [-.95,.95]){FPART(P,SK.rbox(.16,2.4,.16,.03,1),0x5a3d1e,x,1.2,0,0,0,0,.05);}
    FPART(P,SK.cyl(.14,.14,1.7,10),0x6a4a2a,0,1.85,0,0,0,Math.PI/2);FPART(P,SK.cyl(.02,.02,.4,5),0x2a2420,1.0,1.85,.18,0,0,0);FPART(P,SK.cyl(.018,.018,.25,5),0x2a2420,1.0,1.7,.3,Math.PI/2,0,0);
    FPART(P,SK.cyl(.012,.012,1.1,4),0xb09a70,0,1.25,0);FPART(P,SK.lathe([[.001,0],[.13,0],[.15,.22],[.001,.22]],8),0x5a4028,0,.6,0);
    for(const s of [1,-1])FPART(P,SK.rbox(2.6,.08,1.0,.03,1),0x4a3a2a,0,2.72,s*.42,s*.55,0,0,.08);FPART(P,SK.cyl(.06,.06,2.7,6),0x3a2a1a,0,2.95,0,0,0,Math.PI/2);
    return mergeParts(P);}
  function stallGeoHi(pk,rr){const r0=rr||furnRng(),P=[];const cl=new THREE.Color(pk.cloth),wh=new THREE.Color(0xe8e0c8);
    for(const [x,z] of [[-1.4,-.9],[1.4,-.9],[-1.4,.9],[1.4,.9]])FPART(P,SK.rbox(.12,z<0?2.5:2.1,.12,.02,1),0x5a3d1e,x,z<0?1.25:1.05,z,0,0,0,.05);
    for(let k=0;k<8;k++)FPART(P,new THREE.BoxGeometry(.42,.04,2.5),(k%2?wh:cl).getHex(),-1.47+k*.42,2.36,0,-.16,0,0,.05);
    for(let k=0;k<8;k++)FPART(P,SK.cone(.21,.22,3),(k%2?wh:cl).getHex(),-1.47+k*.42,2.05,1.23,Math.PI,Math.PI/6,0,.05);
    FPART(P,SK.rbox(3.0,.08,1.0,.02,1),0x7a5a36,0,.92,.5,0,0,0,.06);FPART(P,SK.rbox(2.9,.84,.9,.03,1),0x6a4a2a,0,.46,.5,0,0,0,.06);for(let k=0;k<6;k++)FPART(P,new THREE.BoxGeometry(.02,.7,.02),0x4a3420,-1.25+k*.5,.46,.96,0,0,0,0);
    pk.goods.forEach((gc,i)=>{const x=-1+i;const kind=Math.floor(r0()*3);
      if(kind===0)for(let q=0;q<5;q++)FPART(P,SK.ball(.1,8,6),gc,x+(q%3-1)*.14,1.06+Math.floor(q/3)*.11,.45+(q%2)*.1,0,0,0,.1);
      else if(kind===1)FPART(P,SK.lathe([[.001,0],[.13,0],[.17,.12],[.12,.26],[.07,.3],[.001,.3]],10),gc,x,.96,.5,0,0,0,.06);
      else{FPART(P,SK.rbox(.5,.18,.38,.03,1),0x8a6a40,x,1.05,.5,0,0,0,.05);for(let q=0;q<3;q++)FPART(P,SK.ball(.08,6,5),gc,x-.14+q*.14,1.17,.5,0,0,0,.1);}});
    return mergeParts(P);}
  function tentGeoHi(pk){const P=[];const tc=pk.tc;
    FPART(P,SK.lathe([[.001,2.9],[.25,2.75],[1.4,1.4],[2.2,.55],[2.35,.35],[2.35,0],[2.2,0],[2.2,.3],[2.05,.5],[1.3,1.35],[.2,2.72],[.001,2.82]],12),tc,0,0,0,0,0,0,.06);
    FPART(P,SK.cyl(.06,.06,3.2,6),0x4a3018,0,1.6,0);FPART(P,SK.ball(.1,6,5),0x8a2a1a,0,3.25,0);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2+.3,x0=Math.sin(a)*2.2,z0=Math.cos(a)*2.2,x1=Math.sin(a)*3.4,z1=Math.cos(a)*3.4;const L=Math.hypot(x1-x0,.55,z1-z0);
      const g=SK.cyl(.012,.012,L,4);g.translate(0,L/2,0);const v=new THREE.Vector3(x1-x0,-.55,z1-z0).normalize();const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v);const e=new THREE.Euler().setFromQuaternion(q);
      FPART(P,g,0xb09a70,x0,.55,z0,e.x,e.y,e.z,0);FPART(P,SK.cyl(.03,.02,.3,4),0x5a4028,x1,.1,z1,0,0,0);}
    FPART(P,new THREE.BoxGeometry(.9,1.1,.04),new THREE.Color(tc).multiplyScalar(.6).getHex(),0,.55,2.12,-.2,0,0,0);
    return mergeParts(P);}
  function ruinGeoHi(pk){const r0=furnRng(),P=[];
    for(const w of pk.picks){const c0=Math.cos(w.ry),s0=Math.sin(w.ry);const rows=Math.max(1,Math.round(w.h/.34));
      for(let row=0;row<rows;row++){const top=row===rows-1;const n=Math.max(1,Math.round(w.w/.55));for(let k=0;k<n;k++){if(top&&r0()<.35)continue;if(row>rows*.5&&(k<n*.2||k>n*.8)&&r0()<.6)continue;
        const lx=-w.w/2+(k+.5+(row%2)*.3)*w.w/n;if(Math.abs(lx)>w.w/2)continue;const y=.17+row*.34;const x=w.x+lx*c0,z=w.z-lx*s0;
        FPART(P,SK.rbox(w.w/n*.94,.3,.58,.06,1),new THREE.Color(w.col).multiplyScalar(.85+r0()*.35).getHex(),x,y,z,0,w.ry+(r0()-.5)*.06,(r0()-.5)*.05,.06);}}
      for(let k=0;k<4;k++){const a=r0()*6.28,d=1+r0()*1.5;FPART(P,SK.rbox(.5,.28,.4,.06,1),new THREE.Color(w.col).multiplyScalar(.8+r0()*.3).getHex(),w.x+Math.sin(a)*d,.14,w.z+Math.cos(a)*d,(r0()-.5)*.4,r0()*3,(r0()-.5)*.4,.06);}
      for(let k=0;k<3;k++)FPART(P,SK.bumpy(SK.ball(.22,8,5,0,Math.PI*2,0,Math.PI/2),.04,8,k),0x4a6a30,w.x+(r0()-.5)*w.w*.8*c0,.02,w.z-(r0()-.5)*w.w*.8*s0,0,0,0,.1);}
    return mergeParts(P);}
  function standingStoneGeoHi(pk){const r0=furnRng(),P=[];const g=SK.bumpy(SK.rbox(pk.w,pk.h,.6,.18,3),.05,6,r0()*9);
    FPART(P,g,0x5a5852,0,1.6,0,0,pk.ry,pk.rz,.1);for(let k=0;k<5;k++){const y=.4+r0()*pk.h*.8;FPART(P,SK.ball(.12+r0()*.1,6,4),r0()<.5?0x8a9a5a:0xb0a878,(r0()-.5)*pk.w*.7,y,.31,0,0,0,.1);}
    /* S1761 — on the new look no moss collar: a 0.7 m half-ball of flat green read as plasticine at every ring stone (the critic, 2 Nov,
       the cairn's ring). Its feet are packing stones half sunk in the turf, and the land's grass grows to it */
    if(typeof LAND!=='undefined'&&LAND.on){for(let k=0;k<4;k++){const a=k/4*Math.PI*2+r0()*.9,d=(k&1?pk.w:.6)*.5+.12+r0()*.1,rad=.15+r0()*.11;
        FPART(P,SK.bumpy(SK.ball(rad,7,5),.035,5,r0()*9),r0()<.5?0x6a665c:0x5c584e,Math.cos(a)*d,rad*.2,Math.sin(a)*d,0,r0()*3,0,.1);}return mergeParts(P);}
    FPART(P,SK.bumpy(SK.ball(.7,10,5,0,Math.PI*2,0,Math.PI/2),.06,7,3),0x4a6a30,0,0,0,0,0,0,.1);return mergeParts(P);}
  function wellGeo(){const lo=wellGeoLo(),hi=wellGeoHi();hi.userData.lo=lo;return hi;}
  function stallGeo(r){const lo=stallGeoLo(r),hi=stallGeoHi(lo.userData.picks);hi.userData.lo=lo;return hi;}
  // S2814 (Michael's B on #2149; S2754's prototype, pieces.js's markStall and aurenneStall) — on the new look each island's market has its
  // own stall: the Mark's booth (OG-034) and Aurenne's awning (OG-044, OG-061); the Gatelands keep stallGeoHi. Each is the prototype's
  // shapes in one VC_MAT mesh (the kit's textured materials read here as their colours), its front to +z, the keeper's place behind the
  // counter, its goods from the stream it is handed (place and index). userData.lo is a far copy of a few boxes; userData.keeper is how far
  // behind the stall's middle the keeper stands inside it (marketRingStall slides the mesh so the keeper is there).
  function stallTwo(g){const a=g.index?g.toNonIndexed():g.clone(),p=a.attributes.position,n=a.attributes.normal;
    for(let i=0;i<p.count;i+=3)for(const A of [p,n]){const x=A.getX(i+1),y=A.getY(i+1),z=A.getZ(i+1);A.setXYZ(i+1,A.getX(i+2),A.getY(i+2),A.getZ(i+2));A.setXYZ(i+2,x,y,z);}
    for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));return a;}
  function stallKit(){const P=[],E=new THREE.Euler(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),O=new THREE.Vector3(),I=new THREE.Vector3(1,1,1);
    const A=(geo,col,x=0,y=0,z=0,ry=0,rx=0,rz=0,j=.06,two=false)=>{const g=geo.index?geo.toNonIndexed():geo;E.set(rx,ry,rz,'YXZ');Q.setFromEuler(E);g.applyMatrix4(M.compose(O,Q,I));
      P.push({geo:g,color:new THREE.Color(col),x,y,z,jitter:j});if(two)P.push({geo:stallTwo(g),color:new THREE.Color(col),x,y,z,jitter:j});};
    return {P,A,box:(a,b,c)=>new THREE.BoxGeometry(a,b,c),V:(a,b)=>new THREE.Vector2(a,b),lathe:(pts,n=10)=>new THREE.LatheGeometry(pts.map(([a,b])=>new THREE.Vector2(a,b)),n)};}
  const STALL_C={beam:0x6e5844,carve:0x86644a,stone:0x8e8a80,shingle:0x564a3e,iron:0x24221f,walls:[0x5a4430,0x4a3826,0x3e2e20,0x66503a],fur:[0x4a3626,0x6e5a44,0x8c8478,0xd8d2c4],hide:0xb08a60,
    fish:0xa89c84,wool:[0x8a2a22,0x2c3e68,0xcfc4a8,0x6a5a3e],coal:0xc8501c,cedar:0xa87a52,madder:0xa83c2c,cream:0xe8dcc0,indigo:0x26345e,border:0xb88a2a,spice:[0xd89a1c,0xb4401e,0xd8b028,0x7a2430,0x9a6a34],
    basket:0xa88850,terra:0xa8582f,gold:0xb8902e,rug:[0x7a2a22,0x2a3a5e],bolt:[0x7a2430,0x26345e,0xd89a1c,0x2a6a5a,0xe8dcc0]};
  function markStallGeo(r){const C=STALL_C,{P,A,box,V,lathe}=stallKit(),w=2.9,d=1.9,eave=2.05,pitch=52*Math.PI/180,tp=Math.tan(pitch),goods=['furs','fish','wool'][Math.floor(r()*3)],wallC=C.walls[Math.floor(r()*4)];
    for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){A(box(.17,eave,.17),C.beam,sx*(w/2-.09),eave/2,sz*(d/2-.09));A(box(.36,.1,.36),C.stone,sx*(w/2-.09),.05,sz*(d/2-.09),r()*.4);}
    for(const sz of [1,-1])A(box(w+.1,.16,.16),C.beam,0,eave-.02,sz*(d/2-.09));
    for(const sx of [1,-1])A(box(.14,.14,d),C.beam,sx*(w/2-.09),eave-.02,0);
    A(box(w-.2,eave-.1,.06),wallC,0,(eave-.1)/2+.05,-d/2+.1);
    for(const sx of [1,-1]){const s=new THREE.Shape([V(-d/2+.15,0),V(d/2-.2,0),V(d/2-.2,1.0),V(-d/2+.15,1.6)]);A(new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),wallC,sx*(w/2-.09)-.025,.05,0,-Math.PI/2);}
    const cz=d/2-.28,cy=.92;A(box(w-.3,cy-.05,.05),wallC,0,(cy-.05)/2,cz+.18);A(box(w-.1,.07,.6),C.beam,0,cy,cz);
    const ov=.35,slope=(d/2+ov)/Math.cos(pitch),t=.1,ry0=eave+.06-ov*tp,len=w+.5,ridgeY=ry0+(d/2+ov)*tp;
    for(const sz of [-1,1]){const g=box(len,t,slope);g.translate(0,t/2,sz*slope/2);A(g,C.shingle,0,ry0,sz*-(d/2+ov),0,-sz*pitch,0,.1);}
    A(box(len+.05,.14,.18),C.beam,0,ridgeY+.1,0);
    for(const x of [len/2+.03,-len/2-.03])for(const sz of [-1,1]){const Ev=V(sz*(d/2+ov),ry0+t),Rg=V(0,ridgeY+t),dir=Rg.clone().sub(Ev).normalize(),Pt=Rg.clone().addScaledVector(dir,.45),L=Pt.distanceTo(Ev);
      A(box(.06,.22,L),C.carve,x,(Ev.y+Pt.y)/2+.06,(Ev.x+Pt.x)/2,0,Math.atan2(-(Pt.y-Ev.y),Pt.x-Ev.x));
      if(sz>0){const hs=new THREE.Shape();hs.moveTo(0,0);hs.quadraticCurveTo(.13,.23,.03,.38);hs.quadraticCurveTo(-.06,.48,-.23,.43);hs.quadraticCurveTo(-.11,.38,-.09,.32);hs.quadraticCurveTo(-.02,.24,-.1,0);hs.lineTo(0,0);
        for(const side of [1,-1]){const hg=new THREE.ExtrudeGeometry(hs,{depth:.06,bevelEnabled:false,curveSegments:5});hg.translate(0,0,-.03);A(hg,C.carve,x,ridgeY+.12,0,Math.PI/2*side);}}}
    const drape=(x,wd,col,ry)=>{const L=1.15,top=.5,g=new THREE.PlaneGeometry(wd,L,4,10),p=g.attributes.position;
      for(let i=0;i<p.count;i++){const u=p.getX(i)/wd,tt=p.getY(i)/L+.5,leg=(tt<.12||tt>.88)?(Math.abs(u)>.3?1:.55):1,xx=p.getX(i)*leg*(.85+.15*Math.sin(tt*9+x)),along=tt*L,onTop=along<top;
        p.setXYZ(i,xx,onTop?cy+.045+.02*Math.sin(u*7+along*6):cy+.04-(along-top),onTop?cz-.3+along:cz+.31+.02*Math.sin(u*5));}g.computeVertexNormals();A(g,col,x,0,0,ry,0,0,.1,true);};
    const hide=(x,col)=>{const s=new THREE.Shape(),Q=[[0,.62],[.16,.56],[.3,.6],[.26,.36],[.2,.1],[.32,-.18],[.36,-.42],[.18,-.36],[.05,-.6],[-.05,-.6],[-.18,-.36],[-.36,-.42],[-.32,-.18],[-.2,.1],[-.26,.36],[-.3,.6],[-.16,.56]];
      s.moveTo(...Q[0]);for(const q of Q.slice(1))s.lineTo(...q);s.lineTo(...Q[0]);A(new THREE.ShapeGeometry(s),col,x,1.3,-d/2+.16,0,0,0,.1,true);
      for(const b2 of [.04,-.04])A(box(.84,.04,.04),C.beam,x,1.3+(b2>0?.68:-.68),-d/2+.15);for(const sx of [-1,1])A(box(.04,1.4,.04),C.beam,x+sx*.42,1.3,-d/2+.15);};
    /* the stockfish: S2754's flat cut-outs read as a wooden fringe from the square (the critic, 29 Nov); here each is a split, dried body,
       pale and thicker, hung in pairs by the tail, so it reads as fish at the counter */
    const fishGeo=()=>{const f=new THREE.Shape();f.moveTo(0,0);f.lineTo(.08,.05);f.lineTo(.035,-.08);f.quadraticCurveTo(.12,-.3,.08,-.5);f.lineTo(0,-.58);f.lineTo(-.08,-.5);f.quadraticCurveTo(-.12,-.3,-.035,-.08);f.lineTo(-.08,.05);f.lineTo(0,0);
      const g=new THREE.ExtrudeGeometry(f,{depth:.04,bevelEnabled:false,curveSegments:2});g.translate(0,0,-.02);return g;};
    if(goods==='furs'){for(let i=0;i<3;i++)drape(-w/2+.62+i*(w-1.24)/2,.62+r()*.12,C.fur[[0,3,1][i]],(r()-.5)*.12);hide(-.6,C.hide);hide(.6,C.fur[2]);
      A(lathe([[.001,0],[.24,0],[.27,.3],[.24,.6],[.001,.6]],9),C.beam,-w/2+.45,0,-d/2+.55);}
    else if(goods==='fish'){A(new THREE.CylinderGeometry(.035,.035,w-.1,6).rotateZ(Math.PI/2),C.beam,0,eave-.2,d/2-.02);
      for(let i=0;i<9;i++){const x=-w/2+.3+i*(w-.6)/8;for(const k of [-1,1])A(fishGeo(),new THREE.Color(C.fish).multiplyScalar(.9+r()*.2).getHex(),x+k*.06,eave-.25,d/2-.02+k*.02,k*.25,0,k*.08,.1);}
      for(let i=0;i<2;i++)A(box(.6,.26,.42),C.beam,-.5+i*1.0,cy+.17,cz,(r()-.5)*.2);
      for(let i=0;i<6;i++)A(fishGeo(),C.fish,-.7+i*.11+(i>2?.7:0),cy+.33,cz-.05,0,Math.PI/2-.3,0,.1);}
    else{for(let i=0;i<5;i++)A(new THREE.CylinderGeometry(.13,.13,.5,8).rotateZ(Math.PI/2),C.wool[i%4],-w/2+.5+i*.45,cy+.17,cz-(i%2)*.12);
      for(let i=0;i<4;i++)A(new THREE.TorusGeometry(.14,.05,5,9),C.wool[(i+1)%4],-.9+i*.6,1.45,-d/2+.16,0,0,Math.PI/2);
      A(new THREE.CylinderGeometry(.03,.03,w-.3,5).rotateZ(Math.PI/2),C.beam,0,1.68,-d/2+.18);}
    {const bx=w/2+.45,bz=d/2+.1;for(let k=0;k<3;k++){const a=k*2.094;A(new THREE.CylinderGeometry(.018,.018,.62,4),C.iron,bx+Math.sin(a)*.16,.3,bz+Math.cos(a)*.16,0,Math.cos(a)*.15,-Math.sin(a)*.15);}
      A(lathe([[.001,0],[.22,.02],[.27,.16],[.25,.17],[.001,.06]],10),C.iron,bx,.6,bz);A(lathe([[.001,.14],[.22,.1],[.001,.2]],8),C.coal,bx,.6,bz,0,0,0,.2);}
    const hi=mergeParts(P),LO=[],c=x=>new THREE.Color(x);
    for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]])LO.push({geo:new THREE.BoxGeometry(.17,eave,.17),color:c(C.beam),x:sx*(w/2-.09),y:eave/2,z:sz*(d/2-.09)});
    LO.push({geo:new THREE.BoxGeometry(w-.2,eave,.08),color:c(wallC),y:eave/2,z:-d/2+.1},{geo:new THREE.BoxGeometry(w-.1,cy,.6),color:c(wallC),y:cy/2,z:cz});
    for(const sz of [-1,1]){const g=new THREE.BoxGeometry(len,t,slope);g.translate(0,t/2,sz*slope/2);LO.push({geo:g,color:c(C.shingle),y:ry0,z:sz*-(d/2+ov),rx:-sz*pitch});}
    hi.userData.lo=mergeParts(LO);hi.userData.keeper=.25;hi.userData.goods=goods;hi.userData.island='mark';return hi;}
  function aurenneStallGeo(r){const C=STALL_C,{P,A,box,V,lathe}=stallKit(),w=3.0,d=2.0,back=2.75,front=2.2,goods=['spice','pots','cloth'][Math.floor(r()*3)];
    for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const h=sz>0?front:back;A(new THREE.CylinderGeometry(.055,.065,h,7),C.cedar,sx*(w/2-.06),h/2,sz*(d/2-.06));}
    for(const [sz,h] of [[1,front],[-1,back]])A(new THREE.CylinderGeometry(.045,.045,w+.2,6).rotateZ(Math.PI/2),C.cedar,0,h-.03,sz*(d/2-.06));
    /* the canvas in eight stripes of madder and cream (the kit's awning texture, here as vertex colour), sagging between the rails, seen from
       under too; the valance a scallop a stripe */
    const k=(back-front)/(d-.12),yAt=z=>front+(d/2-.06-z)*k+.05,z0=-d/2-.05,z1=d/2+.45,zc=(z0+z1)/2,L=(z1-z0)*Math.hypot(1,k),W2=w+.35,n=8,sw=W2/n;
    for(let q=0;q<n;q++){const g=new THREE.PlaneGeometry(sw,L,1,6),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-.06*Math.cos(p.getY(i)/L*Math.PI));g.computeVertexNormals();g.rotateX(-Math.PI/2);
      g.translate(-W2/2+(q+.5)*sw,0,0);A(g,q%2?C.cream:C.madder,0,yAt(zc),zc,0,Math.atan(k),0,.05,true);
      const s=new THREE.Shape(),x0=-W2/2+q*sw;s.moveTo(x0,0);s.lineTo(x0+sw,0);s.lineTo(x0+sw,-.12);s.quadraticCurveTo(x0+sw/2,-.38,x0,-.12);s.lineTo(x0,0);A(new THREE.ShapeGeometry(s,4),q%2?C.cream:C.madder,0,yAt(z1)+.01,z1,0,0,0,.05,true);}
    const cz=d/2-.4,cy=.86,cloth=r()<.5?C.indigo:0x7a2430;A(box(w-.3,.05,.66),C.cedar,0,cy,cz);
    A(box(w-.2,.02,.72),cloth,0,cy+.035,cz);A(box(w-.2,cy-.06,.02),cloth,0,(cy-.06)/2+.06,cz+.36);
    A(box(w-.2,.1,.025),C.border,0,cy-.12,cz+.365);A(box(w-.2,.06,.025),C.border,0,.14,cz+.365);
    for(const sx of [-1,1])A(box(.02,cy-.06,.72),cloth,sx*(w/2-.1),(cy-.06)/2+.06,cz);
    if(goods==='spice'){for(let i=0;i<5;i++){const x=-w/2+.45+i*(w-.9)/4,z=cz+(i%2?-.12:.1);A(lathe([[.001,0],[.17,0],[.2,.13],[.19,.14],[.001,.14]],10),C.basket,x,cy+.045,z);A(lathe([[.001,.13],[.17,.13],[.1,.3],[.001,.4]],10),C.spice[i],x,cy+.045,z,0,0,0,.1);}
      for(let i=0;i<3;i++){A(lathe([[.001,0],[.2,0],[.24,.18],[.22,.2],[.001,.2]],10),C.basket,-.7+i*.7,0,d/2+.25);A(lathe([[.001,.18],[.2,.18],[.12,.36],[.001,.46]],10),C.spice[(i+2)%5],-.7+i*.7,0,d/2+.25,0,0,0,.1);}}
    else if(goods==='pots'){for(let i=0;i<4;i++)A(lathe([[.001,0],[.09,0],[.15,.12],[.14,.24],[.07,.32],[.08,.36],[.001,.36]],10),C.terra,-w/2+.5+i*.66,cy+.045,cz);
      for(let i=0;i<3;i++)A(lathe([[.001,0],[.14,0],[.26,.25],[.24,.5],[.1,.62],[.11,.68],[.001,.68]],10),C.terra,-.8+i*.8,0,d/2+.3);
      /* the amphora stood on its point in S2754's (the critic, 29 Nov): it sits in a ring stand of iron, its foot 6 cm in the ring */
      A(new THREE.TorusGeometry(.13,.018,5,12).rotateX(Math.PI/2),C.iron,w/2+.3,.2,d/2-.3);for(let q=0;q<3;q++){const a=q*2.094;A(new THREE.CylinderGeometry(.015,.015,.2,4),C.iron,w/2+.3+Math.sin(a)*.13,.1,d/2-.3+Math.cos(a)*.13);}
      A(lathe([[.001,0],[.04,.05],[.2,.35],[.22,.7],[.08,.95],[.06,1.05],[.001,1.05]],10),C.terra,w/2+.3,.14,d/2-.3);}
    else{for(let i=0;i<5;i++)A(box(.42,.14,.5),C.bolt[i],-w/2+.4+i*.55,cy+.11+(i%2)*.14,cz-.05,(r()-.5)*.2);
      A(new THREE.PlaneGeometry(.6,1.5,1,4),C.bolt[Math.floor(r()*5)],-w/2+.45,back-.85,-d/2+.1,0,0,0,.06,true);A(new THREE.PlaneGeometry(.6,1.3,1,4),C.bolt[Math.floor(r()*5)],.9,back-.75,-d/2+.1,0,0,0,.06,true);}
    A(new THREE.CylinderGeometry(.24,.24,.02,14),C.gold,w/2-.5,cy+.055,cz+.1);A(new THREE.CylinderGeometry(.01,.01,.45,4),C.iron,w/2-.5,cy+.27,cz+.1);
    A(box(.4,.012,.012),C.iron,w/2-.5,cy+.48,cz+.1);for(const q of [-1,1])A(new THREE.CylinderGeometry(.07,.05,.02,10),C.gold,w/2-.5+q*.19,cy+.33,cz+.1);
    A(box(1.8,.012,1.1),C.rug[0],0,.006,d/2+.8);A(box(1.5,.014,.8),C.rug[1],0,.008,d/2+.8);
    const hi=mergeParts(P),LO=[],c=x=>new THREE.Color(x);
    for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const h=sz>0?front:back;LO.push({geo:new THREE.BoxGeometry(.1,h,.1),color:c(C.cedar),x:sx*(w/2-.06),y:h/2,z:sz*(d/2-.06)});}
    LO.push({geo:new THREE.BoxGeometry(W2,.06,L),color:c(C.madder),y:yAt(zc),z:zc,rx:Math.atan(k)},{geo:new THREE.BoxGeometry(w-.2,cy,.72),color:c(cloth),y:cy/2,z:cz});
    hi.userData.lo=mergeParts(LO);hi.userData.keeper=.5;hi.userData.goods=goods;hi.userData.island='aurenne';return hi;}
  // the island's stall at (x,z) on the new look, or null where the Gatelands' (or the old look's) stallGeoHi stands
  function islandStallGeo(x,z,r){if(window.OG_LOOK!=='new')return null;const nat=nationAt(x,z);return nat==='mark'?markStallGeo(r):nat==='aurenne'?aurenneStallGeo(r):null;}
  // S2741 — market day's stall at a ring spot (S2713's owed look; docs/design/a-towns-day.md: "until then the stalls can stand on the old
  // look's stallGeo"). marketStallSpots (87) puts the keepers past the square's own stalls on the plaza's ring with nothing to stand at;
  // tickMarketStalls now builds this with the keeper and drops it with him. The stall stands 1.1 m in front of the keeper toward the
  // square's middle, its counter to the middle, the keeper behind its back posts. Its picks come from its own stream (place and index),
  // not furnRng, so building one late never shifts the town's furniture. One mesh, VC_MAT, the detailed copy only (it stands within
  // MSTALL_NEAR); nothing of it is solid, as the bursar's table.
  function marketStallPlace(site,spot){const ry0=Math.atan2(site.x-spot.x,site.z-spot.z);
    /* slid along its own length (0, then ±0.3 to ±1.2 m, so the keeper is still behind its 3 m counter), then turned about the keeper up to
       ±0.5 rad, to the first place where none of its 3 by 2 m footprint is on a solid (a lamp post, the well, the stocks); with none clear,
       the place that touches fewest */
    const at=(da,sl)=>{const ry=ry0+da,c=Math.cos(ry),s_=Math.sin(ry);return {ry,c,s_,x:spot.x+s_*1.1+sl*c,z:spot.z+c*1.1-sl*s_};};
    const hits=P=>{let n=0;for(const lx of [-1.5,-.75,0,.75,1.5])for(const lz of [-1,0,1]){const qx=P.x+lx*P.c+lz*P.s_,qz=P.z-lx*P.s_+lz*P.c;try{if(solidAt(qx,qz))n++;}catch(e){}}return n;};
    let best=null,bn=1e9,bs=0,bd=0;
    out:for(const da of [0,.25,-.25,.5,-.5])for(const sl of [0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2]){const P=at(da,sl),n=hits(P);if(n<bn){bn=n;best=P;bs=sl;bd=da;}if(!n)break out;}
    return {x:best.x,z:best.z,ry:best.ry,slide:bs,turn:bd,hits:bn};}
  // marketStallSpots (87) keeps a ring spot only where its keeper stands clear and marketStallPlace finds its stall clear ground
  function marketRingStall(site,i,spot){const r=seededRng('marketstall',site.id+':'+i),lo=stallGeoLo(r),isl=islandStallGeo(spot.x,spot.z,r),geo=isl||stallGeoHi(lo.userData.picks,r);lo.dispose();if(isl&&isl.userData.lo){isl.userData.lo.dispose();delete isl.userData.lo;}
    const P=marketStallPlace(site,spot),kb=isl?1.1-isl.userData.keeper:0,x=P.x-Math.sin(P.ry)*kb,z=P.z-Math.cos(P.ry)*kb; /* S2814 — an island's stall stands over its keeper, who is inside it behind the counter */
    const m=new THREE.Mesh(geo,VC_MAT);m.position.set(x,worldH(x,z)-.06,z);if(isl){m.userData.island=isl.userData.island;m.userData.goods=isl.userData.goods;}m.rotation.y=P.ry;m.userData.slide=P.slide;m.userData.turn=P.turn;m.userData.hits=P.hits;m.castShadow=true;m.receiveShadow=true;m.name='market stall';m.userData.noBake=true;m.userData.mstall=site.id+':'+i;return m;}
  function tentGeo(r){const lo=tentGeoLo(r),hi=tentGeoHi(lo.userData.picks);hi.userData.lo=lo;return hi;}
  function ruinGeo(r){const lo=ruinGeoLo(r),hi=ruinGeoHi({picks:lo.userData.picks});hi.userData.lo=lo;return hi;}
  function standingStoneGeo(r){const lo=standingStoneGeoLo(r),hi=standingStoneGeoHi(lo.userData.picks);hi.userData.lo=lo;return hi;}
  // S1360 — the Ashfeld's flagstone (great-gates piece II: "where the path in the grass ends, there is a flagstone"; under it, "wrapped
  // in an oilcloth gone stiff with age", the knife; "the grass round the stone is worn to earth in the shape of two feet"). Built at
  // (x,z) in metres: the ground (bare earth hugging the terrain, fading to the land's own colour, two footprints on the path's side,
  // grass round the rim), the hollow and the oilcloth under the stone, and the slab, its own group so the lift can tip it aside.
  // Returns {group, slab, hollow}; flagstoneBuild (87-world-quests.js) adds it to the scene. About 900 triangles in four draws.
  let _flagMat=null,_flagPit=null;
  function flagstoneProp(x,z){
    const r=pRng(0x5a1fa6),y0=worldH(x,z),g=new THREE.Group();g.position.set(x,y0,z);
    if(!_flagMat){_flagMat=new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});_flagPit=new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});}
    const hAt=(lx,lz)=>worldH(x+lx,z+lz)-y0,onRd=(lx,lz)=>{const ri=roadInfo(x+lx,z+lz);return !!(ri&&ri.d<ROAD_HALF+.3);},eAt=(lx,lz)=>hAt(lx,lz)+(onRd(lx,lz)?.085:.05); /* the earth's top: over the road's ribbon (.07) where it runs */
    // the path's side: the road that ends here (its first segment out of the stone), else south
    let fx=0,fz=1;{const ri=roadInfo(x,z);if(ri&&ri.d<4){const s=ri.seg,ea=Math.hypot(s.ax-x,s.az-z),eb=Math.hypot(s.bx-x,s.bz-z),ox=ea<eb?s.bx:s.ax,oz=ea<eb?s.bz:s.az,L=Math.hypot(ox-x,oz-z);if(L>.5){fx=(ox-x)/L;fz=(oz-z)/L;}}}
    // the ground: four rings of an uneven round, earth inside, laid on the terrain (over the road's ribbon, .07, where it runs); the outer
    // ring dips under the land, so the terrain itself cuts the patch's ragged edge in its own colour
    {const N=20,R=[0,.42,.8,1.1,1.45],wob=[],pos=[],col=[],c=new THREE.Color(),earth=new THREE.Color(0x5b4631),rim=new THREE.Color(0x58542e);
      for(let k=0;k<N;k++)wob.push(.85+r()*.3);
      const vtx=(ring,k)=>{const a=k/N*Math.PI*2,rr=R[ring]*(ring?wob[k%N]:1),lx=Math.sin(a)*rr*1.12,lz=Math.cos(a)*rr*.9;
        const h=hAt(lx,lz),t=ring<2?0:ring===2?.2:ring===3?.55:.8;c.copy(earth).lerp(rim,t).multiplyScalar(1+(r()-.5)*.08);return [lx,ring<3||onRd(lx,lz)?eAt(lx,lz):h+(ring===3?.03*r()-.012:-.06),lz,c.r,c.g,c.b];};
      const V=[];for(let ring=0;ring<R.length;ring++){V.push([]);for(let k=0;k<N;k++)V[ring].push(vtx(ring,k));}
      const tri=(a,b,d)=>{for(const v of [a,b,d]){pos.push(v[0],v[1],v[2]);col.push(v[3],v[4],v[5]);}};
      for(let ring=0;ring<R.length-1;ring++)for(let k=0;k<N;k++){const a=V[ring][k],b=V[ring][(k+1)%N],c1=V[ring+1][k],d=V[ring+1][(k+1)%N];if(ring===0)tri(a,c1,d);else{tri(a,c1,d);tri(a,d,b);}}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
      const m=new THREE.Mesh(geo,_flagMat);m.receiveShadow=true;m.name='flagEarth';g.add(m);}
    const P=[],ang=Math.atan2(fx,fz);
    // two feet, toes to the stone, on the path's side: pressed darker into the earth
    for(const sd of [-1,1]){const fx0=fx*.72+fz*sd*.09,fz0=fz*.72-fx*sd*.09;const f=new THREE.CircleGeometry(.5,12);f.rotateX(-Math.PI/2);
      P.push({geo:f,color:new THREE.Color(0x3d2f21),x:fx0,y:eAt(fx0,fz0)+.008,z:fz0,ry:ang,sx:.1,sz:.27,jitter:.1});}
    // grass round the rim: tufts of three blades, the land's green
    {const gc=new THREE.Color();for(let k=0;k<16;k++){const a=k/16*Math.PI*2+r()*.3,rr=1.15+r()*.35,lx=Math.sin(a)*rr*1.12,lz=Math.cos(a)*rr*.9;if(lx*fx+lz*fz>1.0&&Math.abs(lx*fz-lz*fx)<.5)continue;
      groundColor(x+lx,z+lz,y0+hAt(lx,lz),1,gc);gc.multiplyScalar(.85);for(let b=0;b<3;b++){const h=.12+r()*.12,bl=new THREE.ConeGeometry(.018,h,3);bl.translate(0,h/2,0);
        P.push({geo:bl,color:gc.clone().offsetHSL(0,0,(r()-.5)*.06),x:lx+(r()-.5)*.08,y:hAt(lx,lz)+.06,z:lz+(r()-.5)*.08,rx:(r()-.5)*.5,ry:r()*3,rz:(r()-.5)*.5,jitter:.1});}}}
    // the hollow under the stone, and the oilcloth left in it once the knife is out
    const hollow=new THREE.Group();hollow.name='flagHollow';hollow.visible=false;g.add(hollow); /* shown when the slab is tipped */
    {const H=[];const hy=eAt(0,0)+.01;const pit=new THREE.CircleGeometry(.5,14);pit.rotateX(-Math.PI/2);H.push({geo:pit,color:new THREE.Color(0x2a2017),x:0,y:hy,z:0,sx:.8,sz:.62,jitter:.12});
      const cl=SK.bumpy(new THREE.BoxGeometry(.34,.025,.22,4,1,3),.012,9,2);H.push({geo:cl,color:new THREE.Color(0x4a4426),x:-.05,y:hy+.012,z:.03,ry:.5,jitter:.1});
      const cl2=SK.bumpy(new THREE.BoxGeometry(.18,.02,.14,3,1,2),.01,9,5);H.push({geo:cl2,color:new THREE.Color(0x3c3820),x:.1,y:hy+.022,z:-.05,rx:.12,ry:-.4,jitter:.1});
      const hm=new THREE.Mesh(mergeParts(H),_flagPit);hm.receiveShadow=true;hollow.add(hm);}
    {const gm=new THREE.Mesh(mergeParts(P),VC_MAT);gm.receiveShadow=true;gm.name='flagGround';g.add(gm);}
    // the slab: an old field stone, uneven outline, eased edges, worn paler on top, lichen at its margins, earth on its underside
    const slab=new THREE.Group();slab.name='flagSlab';
    {const sh=new THREE.Shape(),n=11;for(let k=0;k<n;k++){const a=k/n*Math.PI*2,rr=.88+r()*.18,px_=Math.cos(a)*.48*rr,pz_=Math.sin(a)*.35*rr;k?sh.lineTo(px_,pz_):sh.moveTo(px_,pz_);}sh.closePath();
      const geo=new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:true,bevelThickness:.022,bevelSize:.03,bevelSegments:2,curveSegments:2});geo.rotateX(-Math.PI/2);geo.translate(0,.022,0);
      const pa=geo.attributes.position,col=[],top=new THREE.Color(0x8d897e),side=new THREE.Color(0x6c685f),under=new THREE.Color(0x3f3427),c=new THREE.Color();
      for(let i=0;i<pa.count;i++){const yy=pa.getY(i);if(yy>.1)c.copy(top);else if(yy<.005)c.copy(under);else c.copy(side).lerp(top,Math.max(0,(yy-.03)/.07));c.multiplyScalar(1+(Math.random()-.5)*.1);col.push(c.r,c.g,c.b);}
      geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
      const sm=new THREE.Mesh(geo,VC_MAT);sm.castShadow=true;sm.receiveShadow=true;slab.add(sm);
      const L=[];for(let k=0;k<7;k++){const a=r()*Math.PI*2,rr=.28+r()*.12,d=new THREE.CircleGeometry(.025+r()*.035,6);d.rotateX(-Math.PI/2);
        L.push({geo:d,color:new THREE.Color(r()<.6?0x9c9a56:0xb4904c),x:Math.cos(a)*rr,y:.1045,z:-Math.sin(a)*rr*.7,jitter:.12});}
      const lm=new THREE.Mesh(mergeParts(L),VC_MAT);slab.add(lm);}
    // the slab sits on the highest ground under it, its top 4 cm proud of the earth
    {let hi=-1e9;for(const [lx,lz] of [[0,0],[.45,0],[-.45,0],[0,.33],[0,-.33]])hi=Math.max(hi,eAt(lx,lz));slab.position.set(0,hi+.04-.104,0);slab.userData.rest=slab.position.y;}
    g.add(slab);g.userData.path=[fx,fz];
    return {group:g,slab,hollow};}
  // the slab lifted: tipped over onto the far side of the hollow, its earthy underside up, one edge on the rim
  function flagstoneTip(slab,path,hollow){if(!slab)return;if(hollow)hollow.visible=true;const [fx,fz]=path||[0,1],y=slab.userData.rest||0;slab.position.set(-fx*.62,y+.13,-fz*.62);slab.rotation.set(0,0,0);
    slab.rotateY(Math.atan2(fx,fz));slab.rotateX(Math.PI-.42);}
  // S1360 — the Gate-Blade's stone (the Makers' trials, §5: "a blade stands in a stone to a hand's breadth below its guard. The stone
  // has grown round it, the way bark grows round a nail"; afterwards "an empty slot in a standing stone. Looked at end on, it is the
  // shape of a key"). A standing stone 1.1 m (the critic's s632: the hilt at waist to chest), a lip of stone grown up round the blade,
  // a hand's breadth of blade above the lip, then the guard, the grip and the pommel; lichen, and moss at its foot. The key-shaped
  // slot in the lip shows once the blade is out. Returns {group, hilt, slot}, built at the origin; bladeStoneBuild (87) places it.
  // S2094 — the camp you make, in the kit (PKIT.props.camp, 38-kit.js): the lean-to, and the bedroll you lay out with the tent over it if
  // you carry one. At x,z turned ry (the way you faced), on the land's own heights -> the Group, or null on the old look (60-shop.js keeps
  // its stand-in there)
  function campGearProp(what,x,z,ry,o){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.camp)return null;o=o||{};
    const y0=worldH(x,z),co=Math.cos(ry),s_=Math.sin(ry),ground=(lx,lz)=>worldH(x+lx*co+lz*s_,z-lx*s_+lz*co)-y0;
    const C=PKIT.props.camp(what,{ground,key:o.key||('camp:'+what),tent:!!o.tent});C.group.position.set(x,y0,z);C.group.rotation.y=ry;C.group.userData.camp={what,tris:C.tris,draws:C.draws};return C.group;}
  // S2114 — the fire you light, laid as its island lays it (Michael's C on #1405; PKIT.props.fire, 38-kit.js): at x,z turned ry (the way you
  // faced, so the keyhole's grill and the long fire's side are toward you), on the land's own heights. Its stage follows the fire's own clock:
  // the first quarter of its hours 'lit', the last fifth 'embers', 'burning' between (camp.js's stages); the group is rebuilt in place when it
  // changes. -> the Group (userData.fire.tick(f) each frame, f the CAMPFIRES entry), or null on the old look (50-travel.js keeps its stand-in)
  function campFireStage(f,hours){if(!f||f.until==null)return 'lit';const left=(f.until-gameMinNow())/((hours||1)*60);return left>.75?'lit':left<=.2?'embers':'burning';}
  function campFireProp(x,z,ry,o){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.fire)return null;o=o||{};
    const y0=worldH(x,z),co=Math.cos(ry),s_=Math.sin(ry),ground=(lx,lz)=>worldH(x+lx*co+lz*s_,z-lx*s_+lz*co)-y0;
    let isle='gatelands';try{isle=o.island||nationKeyOf(...cellOf(x,z));}catch(e){}
    const key=o.key||('fire:'+Math.round(x)+','+Math.round(z)),g=new THREE.Group();g.name='campfire';g.position.set(x,y0,z);g.rotation.y=ry;
    let C=null;const build=st=>{if(C&&C.light)C.light.intensity=0; /* the pool's copy of the last stage's light goes out and is dropped (tickLightPool) */
      for(const c of [...g.children]){g.remove(c);if(c.isMesh&&c.geometry)c.geometry.dispose();if(c.isSprite&&c.material)c.material.dispose();} /* the kit's materials are shared: only the geometry goes */
      C=PKIT.props.fire(isle,{ground,key,stage:st});for(const c of [...C.group.children])g.add(c);g.userData.fire.stage=st;g.userData.fire.tris=C.tris;g.userData.fire.draws=C.draws;};
    g.userData.fire={island:isle,stage:null,tris:0,draws:0,tick(f,hours){const st=campFireStage(f,hours);if(st!==this.stage)build(st);C.tick(performance.now()/1000);}};
    build(o.stage||'lit');return g;}
  // S2131 — the tanner's rack and the drying rack (Michael's B on #1420; PKIT.props.rack, 38-kit.js), on the new look: at x,z turned ry, the
  // feet on the land's own heights, the island's own frame (o.island, else the cell's), o.slots the four places' contents (the tanning rack
  // 'hide' | 'salted' | 'leather', the drying rack 'meat' | 'jerky' | 'fish' | 'fishdry', or null). userData.rack.set(slots) rebuilds it in place
  // when what hangs on it changes. -> the Group (userData.rack: kind, island, slots, tris, draws, box, at), or null on the old look
  function workRackProp(kind,x,z,ry,o){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.rack)return null;o=o||{};
    const y0=worldH(x,z),co=Math.cos(ry),s_=Math.sin(ry),ground=(lx,lz)=>worldH(x+lx*co+lz*s_,z-lx*s_+lz*co)-y0;
    let isle='gatelands';try{isle=o.island||nationKeyOf(...cellOf(x,z));}catch(e){}
    const key=o.key||('rack:'+kind+':'+Math.round(x)+','+Math.round(z)),g=new THREE.Group();g.name='rack';g.position.set(x,y0,z);g.rotation.y=ry;
    const build=sl=>{for(const c of [...g.children]){g.remove(c);if(c.geometry)c.geometry.dispose();} /* the kit's materials are shared: only the geometry goes */
      const R=PKIT.props.rack(kind,isle,{ground,key,slots:sl});for(const c of [...R.group.children])g.add(c);Object.assign(g.userData.rack,{slots:R.slots,tris:R.tris,draws:R.draws,box:R.box,at:R.at});};
    g.userData.rack={kind,island:isle,key,slots:[],tris:0,draws:0,box:null,at:[],set(sl){if(JSON.stringify(sl||[])!==JSON.stringify(this.slots))build(sl);}};
    build(o.slots||[]);return g;}
  // S2136 — the racks of S2132's rules stood where those rules keep them (Michael's B on #1420; the design's "a tanner's rack and a drying
  // rack stand in every town with a smith ... and at every fishing harbour (drying racks only)"): curesOf(house) names them (50-travel.js),
  // and each stands in its house's yard, behind the house or beside it, its long side along the wall, the posts a solid. Nothing is rolled:
  // the spots are tried in one order and the first clear one taken (half a metre clear of the town's solids, of every door and step-out by 2.5 m, of a
  // road by 3.5 m, 0.3 m off the town's walks (S2233), out of the sea, and on ground that falls under 0.8 m across it). What hangs on it is what worldState.racks holds for its
  // key, in the order hung: a hide salted until it is ready, then leather; meat or a fish raw, then jerky or stockfish (rackSlotsFor).
  // townRacksLive (from houseLod, every frame) shows a rack within RACK_SHOW and reads its slots again once a second; set() rebuilds only
  // when they differ. -> [{g, key, kind, house, x, z, t}] (S.racks); [] on the old look
  const RACK_SHOW=70;
  function rackSlotsFor(key){const L=(worldState.racks&&worldState.racks[key])||[],now=typeof gameMinNow==='function'?gameMinNow():0,M=typeof RACK_MIN!=='undefined'?RACK_MIN:360;
    return [0,1,2,3].map(i=>{const e=L[i];if(!e)return null;const ready=now-e.at>=M;
      return e.k==='hide'?(ready?'leather':'salted'):e.k==='fish'?(ready?'fishdry':'fish'):(ready?'jerky':'meat');});}
  // S2222 — every door of the town and the step before it (doorX/Z, exitX/Z), for the yard's racks and garden to keep 2.5 m from: the
  // houses passed and the town's own. A rack or a garden fitted from the house's page is laid with that house alone (homeYardRacks, 84),
  // and until now it kept clear of its own door only, so a garden was dug 2.3 m from a neighbour's (Róisín's Goods, Dunmore, s1572)
  function yardDoors(site,houses){const S=site&&typeof SETTLE!=='undefined'&&SETTLE.get(site.id),all=new Set(houses);if(S&&Array.isArray(S.houses))for(const h of S.houses)all.add(h);
    const doors=[];for(const h of all){if(!h)continue;if(h.doorX!=null)doors.push([h.doorX,h.doorZ]);if(h.exitX!=null)doors.push([h.exitX,h.exitZ]);}return doors;}
  // S2233 — the town's walks (S.paths: its streets 2.4 m wide, the ring lane 2.2, every door's footpath 1.3) as segments, for the yard's racks
  // and garden to keep a hand clear of: roadInfo knows the roads only, so a garden fitted from the page could be dug across a shop's walk
  // (the critic's s1572, Dunmore's). walks: the town's S.paths while it builds (SETTLE does not hold it yet), else SETTLE's.
  // -> {near(x,z,m)}: true when (x,z) is within m of a walk's edge
  function yardWalks(site,walks){const S=!walks&&site&&typeof SETTLE!=='undefined'&&SETTLE.get(site.id),P=walks||(S&&S.paths)||[],segs=[];
    for(const p of P){if(!p||!p.pts)continue;for(let i=0;i<p.pts.length-1;i++){const a=p.pts[i],b=p.pts[i+1],vx=b.x-a.x,vz=b.z-a.z,L2=vx*vx+vz*vz,hw=(p.w||1.3)/2;
      segs.push({ax:a.x,az:a.z,vx,vz,L2,hw,x0:Math.min(a.x,b.x)-hw,x1:Math.max(a.x,b.x)+hw,z0:Math.min(a.z,b.z)-hw,z1:Math.max(a.z,b.z)+hw});}}
    return {segs,near(x,z,m){for(const q of segs){if(x<q.x0-m||x>q.x1+m||z<q.z0-m||z>q.z1+m)continue;let u=q.L2?((x-q.ax)*q.vx+(z-q.az)*q.vz)/q.L2:0;u=u<0?0:u>1?1:u;
      if(Math.hypot(x-q.ax-q.vx*u,z-q.az-q.vz*u)<q.hw+m)return true;}return false;}};}
  function townRacks(site,houses,sol,group,walks){if(window.OG_LOOK!=='new'||typeof curesOf!=='function'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.rack)return [];
    const out=[],hit=(x,z,R)=>sol.some(s=>{if(s.dress)return false; /* S2670 — the town's dressing gives way to what you fit */const dx=x-s.cx,dz=z-s.cz;if(s.c!==undefined){const lx=dx*s.c-dz*s.s,lz=dx*s.s+dz*s.c;return Math.abs(lx)<s.rx+R&&Math.abs(lz)<s.rz+R;}return Math.abs(dx)<s.rx+R&&Math.abs(dz)<s.rz+R;});
    const doors=yardDoors(site,houses),WK=yardWalks(site,walks);
    const HW=1.7,HD=1.05; /* the larger of the two racks' halves on any island (the Mark's hjell 3.2 m long, the Gatelands' sills 1.9 deep), with a hand's room */
    const clear=(x,z,ry)=>{const c=Math.cos(ry),s_=Math.sin(ry);let lo=1e9,hi=-1e9;
      for(let u=-HW;u<=HW+1e-6;u+=HW/3)for(let v=-HD;v<=HD+1e-6;v+=HD/2){const wx=x+u*c+v*s_,wz=z-u*s_+v*c;if(hit(wx,wz,.5))return false;
        if(doors.some(([a,b])=>Math.hypot(wx-a,wz-b)<2.5))return false;if(WK.near(wx,wz,.3))return false;const y=worldH(wx,wz);if(y<SEA_Y+.3)return false;lo=Math.min(lo,y);hi=Math.max(hi,y);}
      if(hi-lo>.8)return false;try{const ri=roadInfo(x,z);if(ri&&ri.d<3.5+HD)return false;}catch(e){}return true;};
    for(const h of houses){const RS=curesOf(h),lot=h._lot;if(!RS.length||!lot)continue;
      const tx=lot.tx,tz=lot.tz,w=lot.w||6,d=lot.d||6,at=(u,v)=>[lot.x+u*tz+v*tx,lot.z-u*tx+v*tz],along=Math.atan2(tx,tz),deep=along+Math.PI/2;
      // behind first (the yard), then the sides, then a rack's depth further out each way, so two stand side by side or one behind the other
      const spots=[],SU=2*HW+.6,SV=2*HD+.8;
      // S2151 — a Mark hall's racks stand at its training yard (S1657, S2142's `_yardAt`), not behind the hall (82 m off at c2_1_s7): outside the
      // ring's earth (its ragged edge reaches r+0.73), the long side along the ring, the sides first (the staff rack is toward the hall, the
      // bench across), then the shoulders, then a rack's depth further out; the hall's own spots only if none of these is clear
      const Yd=h._yardAt;if(Yd)for(let k=0;k<3;k++)for(const da of [Math.PI/2,-Math.PI/2,Math.PI/3,-Math.PI/3,2*Math.PI/3,-2*Math.PI/3]){const a=Yd.ry+da,rr=Yd.r+.8+.5+HD+k*SV;
        spots.push({x:Yd.x+Math.sin(a)*rr,z:Yd.z+Math.cos(a)*rr,ry:a});}
      for(let k=0;k<3;k++){for(const u of [0,-SU/2,SU/2,-SU,SU])spots.push([u,-(d/2+.6+HD+k*SV),along]);
        if(k<2)for(const sd of [-1,1])for(const v of [0,-d/4,d/4,-d/2])spots.push([sd*(w/2+.6+HD+k*SV),v,deep]);}
      const wp=sp=>Array.isArray(sp)?at(sp[0],sp[1]):[sp.x,sp.z],wr=sp=>Array.isArray(sp)?sp[2]:sp.ry;
      for(const r of RS){const sp=spots.find(q=>{const [x,z]=wp(q);return clear(x,z,wr(q));});if(!sp)continue;
        const [x,z]=wp(sp),ry=wr(sp),kind=r.kind==='rack'?'tan':'dry',g=workRackProp(kind,x,z,ry,{key:r.key,slots:rackSlotsFor(r.key)});if(!g)continue;
        g.name='rack:'+r.key;group.add(g);const B=g.userData.rack.box||{w:2*HW,d:2*HD};sol.push({cx:x,cz:z,rx:B.w/2,rz:B.d/2,c:Math.cos(ry),s:Math.sin(ry),bt:'rack'});
        out.push({g,key:r.key,kind,house:h.id,h,x,z,c:Math.cos(ry),s:Math.sin(ry),rx:B.w/2,rz:B.d/2,t:performance.now()});}}
    return out;}
  // the rack you stand at in the open: within 1.2 m of its posts' box, in the world, outdoors, drawn. Its page is its house's (curesHere, 50:
  // a smith's two racks are one page, as in his room); E opens it (50's interact) and the prompt reads as the yard's staff rack's (90)
  function townRackNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;
    for(const S of SETTLE.values())for(const R of S.racks||[]){if(!R.g.visible)continue;const dx=px-R.x,dz=pz-R.z,lx=dx*R.c-dz*R.s,lz=dx*R.s+dz*R.c;
      if(Math.abs(lx)<R.rx+1.2&&Math.abs(lz)<R.rz+1.2)return R;}return null;}
  function townRackPrompt(){const R=townRackNear();return R?`Press 'E' to see the ${R.kind==='tan'?'tanner’s rack':'drying rack'}`:null;}
  function townRacksLive(S,cp){const now=performance.now();for(const R of S.racks){const v=Math.hypot(R.x-cp.x,R.z-cp.z)<RACK_SHOW;R.g.visible=v;
      if(v&&now-R.t>1000){R.t=now;try{R.g.userData.rack.set(rackSlotsFor(R.key));}catch(e){}}}}
  // S2165 — your house's garden in its yard (Michael's B on #1420; PKIT.props.garden, 38-kit.js), on the new look: four beds in two rows across
  // a cross of paths, the island's edging, each bed growing what worldState.garden holds for it (the systems builder's S2140) at its stage:
  // 'sown' for its first fifth of GARDEN_DAYS, then 'growing', then 'ready'. Stood as the racks are (S2136): behind the house, then beside it,
  // a garden's depth further out each way, each a path's width (1.6 m) off the house, the first spot clear of the town's solids (the racks of your house among them, laid first), of every
  // door by 2.5 m, of a road, of the town's walks by 0.3 m (S2233) and of the sea, on ground that falls under 0.8 m across it. Its four beds are solids (bt 'garden'), the paths
  // between them free, and its middle, where the paths cross, is the yard's spot for the rules (h._yardFits.garden, S2153's homeYardAt): every
  // bed is within reach of it. A herb sown is the plant kit's own (plantGeo, 30-plants.js), three to a bed, sized by its stage.
  // townGardensLive (from houseLod) shows a garden within RACK_SHOW and reads its beds again once a second; set() rebuilds only when they differ.
  // -> [{g, key, house, h, x, z, t}] (S.gardens); [] on the old look
  function gardenBedsOf(h){const L=(worldState.garden&&worldState.garden[h.id])||[],now=typeof gameMinNow==='function'?gameMinNow():0,D=(typeof GARDEN_DAYS!=='undefined'?GARDEN_DAYS:5)*1440;
    return [0,1,2,3].map(i=>{const e=L[i];if(!e)return null;const f=(now-e.at)/(e.d?e.d*1440:D), /* S3071 — a bed's own days by the season sown */stage=f>=1?'ready':f<.2?'sown':'growing';
      if(e.k==='second')return {crop:e.s,stage};const nm=e.item&&e.item.name;let hk=null;if(typeof HERB_DEF!=='undefined')for(const k in HERB_DEF){const d=HERB_DEF[k];if(d&&((d.item&&d.item.name===nm)||d.name===nm)){hk=k;break;}}
      return {crop:'herb',herb:hk,stage};});}
  function yardGardenProp(x,z,ry,o){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.garden)return null;o=o||{};
    const y0=worldH(x,z),co=Math.cos(ry),s_=Math.sin(ry),ground=(lx,lz)=>worldH(x+lx*co+lz*s_,z-lx*s_+lz*co)-y0;
    let isle='gatelands';try{isle=o.island||nationKeyOf(...cellOf(x,z));}catch(e){}
    const key=o.key||('garden:'+Math.round(x)+','+Math.round(z)),g=new THREE.Group();g.name='garden';g.position.set(x,y0,z);g.rotation.y=ry;
    const build=bd=>{for(const c of [...g.children]){g.remove(c);if(c.geometry&&!c.userData.shared)c.geometry.dispose();} /* the kit's materials and the herbs' geometry are shared */
      const K=PKIT.props.garden(isle,{ground,key,beds:bd});for(const c of [...K.group.children])g.add(c);let tris=K.tris,draws=K.draws,herbs=0;
      (bd||[]).forEach((b,i)=>{if(!b||b.crop!=='herb'||!b.herb||typeof plantGeo!=='function')return;const pg=plantGeo(b.herb,false);if(!pg)return;const s=b.stage==='sown'?.3:b.stage==='growing'?.65:1;
        for(const [hx,hy,hz] of K.at[i]){const m=new THREE.Mesh(pg,PLANT_MAT);m.userData.shared=true;m.position.set(hx,hy,hz);m.scale.setScalar(s);m.rotation.y=(hx*7.3+hz*3.1)%6.283;m.castShadow=true;g.add(m);herbs++;tris+=(pg.index?pg.index.count:pg.attributes.position.count)/3;draws++;}});
      Object.assign(g.userData.garden,{beds:JSON.parse(JSON.stringify(bd||[])),tris:Math.round(tris),draws,herbs,box:K.box,plots:K.plots});};
    g.userData.garden={island:isle,key,beds:null,tris:0,draws:0,herbs:0,box:null,plots:[],set(bd){if(JSON.stringify(bd||[])!==JSON.stringify(this.beds))build(bd);}};
    build(o.beds||[null,null,null,null]);return g;}
  function townGardens(site,houses,sol,group,walks){if(window.OG_LOOK!=='new'||typeof homeMine!=='function'||typeof homeFitted!=='function'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.garden)return [];
    const out=[],hit=(x,z,R)=>sol.some(s=>{if(s.dress)return false; /* S2670 — the town's dressing gives way to what you fit */const dx=x-s.cx,dz=z-s.cz;if(s.c!==undefined){const lx=dx*s.c-dz*s.s,lz=dx*s.s+dz*s.c;return Math.abs(lx)<s.rx+R&&Math.abs(lz)<s.rz+R;}return Math.abs(dx)<s.rx+R&&Math.abs(dz)<s.rz+R;});
    const doors=yardDoors(site,houses),WK=yardWalks(site,walks);
    const HW=2.15,HD=1.65; /* the largest garden's halves (Aurenne's with its jar 4.35 m long, the Mark's logs 3.4 deep), with a hand's room */
    const clear=(x,z,ry)=>{const c=Math.cos(ry),s_=Math.sin(ry);let lo=1e9,hi=-1e9;
      for(let u=-HW;u<=HW+1e-6;u+=HW/4)for(let v=-HD;v<=HD+1e-6;v+=HD/3){const wx=x+u*c+v*s_,wz=z-u*s_+v*c;if(hit(wx,wz,.4))return false;
        if(doors.some(([a,b])=>Math.hypot(wx-a,wz-b)<2.5))return false;if(WK.near(wx,wz,.3))return false;const y=worldH(wx,wz);if(y<SEA_Y+.3)return false;lo=Math.min(lo,y);hi=Math.max(hi,y);}
      if(hi-lo>.8)return false;try{const ri=roadInfo(x,z);if(ri&&ri.d<3.5+HD)return false;}catch(e){}return true;};
    for(const h of houses){if(!h||!h._lot||!homeMine(h)||!homeFitted(h,'garden'))continue;const lot=h._lot;
      const tx=lot.tx,tz=lot.tz,w=lot.w||6,d=lot.d||6,at=(u,v)=>[lot.x+u*tz+v*tx,lot.z-u*tx+v*tz],along=Math.atan2(tx,tz),deep=along+Math.PI/2;
      const spots=[],SU=2*HW+.6,SV=2*HD+.8;
      for(let k=0;k<4;k++){for(const u of [0,-SU/2,SU/2,-SU,SU])spots.push([u,-(d/2+1.6+HD+k*SV),along]); /* a path's width off the wall, past a back door's step */
        if(k<3)for(const sd of [-1,1])for(const v of [0,-d/4,d/4,-d/2])spots.push([sd*(w/2+1.6+HD+k*SV),v,deep]);}
      const sp=spots.find(q=>{const [x,z]=at(q[0],q[1]);return clear(x,z,q[2]);});if(!sp)continue;
      const [x,z]=at(sp[0],sp[1]),ry=sp[2],gkey='garden:'+h.id,g=yardGardenProp(x,z,ry,{key:gkey,beds:gardenBedsOf(h)});if(!g)continue;
      g.name='garden:'+h.id;group.add(g);const c=Math.cos(ry),s_=Math.sin(ry);
      for(const P of g.userData.garden.plots){const bx=x+P.x*c+P.z*s_,bz=z-P.x*s_+P.z*c;sol.push({cx:bx,cz:bz,rx:P.w/2+.06,rz:P.d/2+.06,c,s:s_,bt:'garden',house:h.id});}
      if(!h._yardFits)Object.defineProperty(h,'_yardFits',{value:{},writable:true,configurable:true});h._yardFits.garden={x:+x.toFixed(3),z:+z.toFixed(3)};
      out.push({g,key:gkey,house:h.id,h,x,z,t:performance.now()});}
    return out;}
  function townGardensLive(S,cp){const now=performance.now();for(const G of S.gardens){const v=Math.hypot(G.x-cp.x,G.z-cp.z)<RACK_SHOW;G.g.visible=v;
      if(v&&now-G.t>1000){G.t=now;try{G.g.userData.garden.set(gardenBedsOf(G.h));}catch(e){}}}}
  /* S2670 (towns dressed; the deep-work side session of 25 Nov 2026, P10b OG-147) — a generated town's dressing on the new look: one pass,
     townDress(S,o), run by genSettlement once every house, plot, rack, garden and stall stands, before the bake. It lays, by island and the
     town's prosperity, each house's back yard and its boundary (the Gatelands' dry-stone walls and hedges, the Mark's slanted-pole fences and
     turf-topped walls, Aurenne's limewashed walls under tile, or cane), what is in the yard (washing, a woodpile or a peat stack, beds of greens,
     a water butt, a coop, a fruit tree; jars, a lemon or an olive, a cypress), what stands against the walls (ivy, bougainvillea, a bench by the
     door, pots and flowers), each shop's trade on its front (crates and sacks, a cart, barrels and a table, a grindstone and a trough, timber),
     carts, barrels and troughs along the streets, sheds, ricks, orchards and kitchen gardens on the widest lawns, and the ground: setts on the
     streets, flags on the footpaths and the square, a worn verge dipping under the turf. Every roll is the town's own stream keyed by the site
     and the house (seededRng), drawn after every draw the town made, so nothing else in the town moves and a reload lays it the same.
     Nothing goes within 2.2 m of a door or its step-out point, on a road, a walk, a plot, a rack, a garden or another solid. The pieces are
     merged into one mesh per 120 m of the town and kind (near, far, ground); the near ones go by houseLod's rule (S.lodMeshes, 'dress:' keys),
     the walls, sheds and trees with a plain far copy, the ground always drawn. Only the walls, sheds, ricks, carts and stacks are solid. */
  let _tdrG=null;const _tdrM=new THREE.Matrix4(),_tdrQ=new THREE.Quaternion(),_tdrE=new THREE.Euler(),_tdrV=new THREE.Vector3(),_tdrS=new THREE.Vector3(),_tdrN=new THREE.Matrix3(),_tdrC=new THREE.Color();
  function tdrGeos(){if(_tdrG)return _tdrG;const ni=g=>{const n=g.index?g.toNonIndexed():g;for(const k of ['uv','uv1','uv2'])if(n.attributes[k])n.deleteAttribute(k);return n;};
    const soft=g=>{const p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.set(p.getX(i),p.getY(i),p.getZ(i)).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};
    const prism=()=>{const P=[-.5,0,.5,.5,0,.5,.5,1,0,-.5,0,.5,.5,1,0,-.5,1,0,.5,0,-.5,-.5,0,-.5,-.5,1,0,.5,0,-.5,-.5,1,0,.5,1,0,-.5,0,-.5,-.5,0,.5,-.5,1,0,.5,0,.5,.5,0,-.5,.5,1,0];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;};
    const box=ni(new THREE.BoxGeometry(1,1,1));box.translate(0,.5,0); /* every piece stands on its own base: y is where it meets the ground */
    const cyl=ni(new THREE.CylinderGeometry(1,1,1,8));cyl.translate(0,.5,0);const cyl6=ni(new THREE.CylinderGeometry(1,1,1,6));cyl6.translate(0,.5,0);
    const cone=ni(new THREE.ConeGeometry(1,1,7));cone.translate(0,.5,0);const blob=soft(ni(new THREE.IcosahedronGeometry(1,0))),ball=soft(ni(new THREE.IcosahedronGeometry(1,1)));
    const pot=ni(new THREE.CylinderGeometry(1,.72,1,8));pot.translate(0,.5,0);
    _tdrG={box,cyl,cyl6,cone,blob,ball,pot,prism:prism()};return _tdrG;}
  /* the accumulator: pieces pushed in world space into one list per 120 m cell and level ('hi' near, 'hn' near without shadow, 'lo' far, 'g' the ground) */
  function tdrAcc(){const M=new Map();const list=(lod,x,z)=>{if(lod==='ge'){const a=list('g',x,z),b=list('gc',x,z),two=f=>({push:(...v)=>{a[f].push(...v);b[f].push(...v);}});return {P:two('P'),N:two('N'),C:two('C')};} /* earth is in both grounds, fine and coarse, so it needs no mesh of its own */
      const k=Math.floor(x/120)+','+Math.floor(z/120)+','+lod;let A=M.get(k);if(!A)M.set(k,A={P:[],N:[],C:[]});return A;}; /* 120 m pieces: a town is four or so (S2670, Dunmore's calls at Low)*/
    return {M,list,ns:true,put(lod,geo,col,x,y,z,sx,sy,sz,ry,rx,rz){if(lod==='hi'&&this.ns)lod='hn';const A=list(lod,x,z);_tdrE.set(rx||0,ry||0,rz||0,'YXZ');_tdrQ.setFromEuler(_tdrE);_tdrM.compose(_tdrV.set(x,y,z),_tdrQ,_tdrS.set(sx,sy,sz));_tdrN.getNormalMatrix(_tdrM);
      const p=geo.attributes.position.array,n=geo.attributes.normal.array,e=_tdrM.elements,m=_tdrN.elements;
      for(let i=0;i<p.length;i+=3){const X=p[i],Y=p[i+1],Z=p[i+2];A.P.push(e[0]*X+e[4]*Y+e[8]*Z+e[12],e[1]*X+e[5]*Y+e[9]*Z+e[13],e[2]*X+e[6]*Y+e[10]*Z+e[14]);
        const NX=n[i],NY=n[i+1],NZ=n[i+2],a=m[0]*NX+m[3]*NY+m[6]*NZ,b=m[1]*NX+m[4]*NY+m[7]*NZ,c=m[2]*NX+m[5]*NY+m[8]*NZ,l=Math.hypot(a,b,c)||1;A.N.push(a/l,b/l,c/l);A.C.push(col.r,col.g,col.b);}}};}
  /* the dressing by the quality level (SETTINGS.quality: 0 Low, 1 Middle, 2 High): Low draws the ground's coarse copy, none of the small things, and
     the walls near within 45 m; the walls, sheds and trees cast shadows at High only (Dunmore's street at Low went over its 1.2 M with every stone drawn, S2670) */
  function tdrFine(){return !(typeof SETTINGS!=='undefined'&&SETTINGS&&(SETTINGS.quality|0)===0);}
  function tdrQuality(S){const q=typeof SETTINGS!=='undefined'&&SETTINGS?SETTINGS.quality|0:1,fine=q>0;if(S.dressGround)for(const m of S.dressGround){const v=(m.userData.dq==='g')===fine;if(m.visible!==v)m.visible=v;}
    if(S.dressLod)for(const m of S.dressLod)if(m.userData.lod==='hi'&&!String(m.userData.ckey).startsWith('dressn:'))m.castShadow=q>=2;return q;}
  function tdrFinish(D,S,group){let tris=0,meshes=0;for(const [k,A] of D.M){if(!A.P.length)continue;const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A.C,3));g.computeBoundingSphere();
      const lod0=k.slice(k.lastIndexOf(',')+1),lod=lod0==='hn'?'hi':lod0==='gc'||lod0==='ge'?'g':lod0,m=new THREE.Mesh(g,VC_MAT);m.name='town dress'+(lod==='g'?' ground':lod==='lo'?' far':'');m.userData.noBake=true;m.receiveShadow=true;m.castShadow=lod0==='hi'&&typeof SETTINGS!=='undefined'&&SETTINGS&&(SETTINGS.quality|0)>=2; /* 'hn': near, and no shadow (the small things); the rest at High (tdrQuality) */
      if(lod0==='g'||lod0==='gc'||lod0==='ge'){if(typeof snowWatch==='function')snowWatch(g);m.name='town dress ground'+(lod0==='gc'?' coarse':lod0==='ge'?' earth':'');m.castShadow=false;if(lod0!=='ge'){m.userData.dq=lod0;m.visible=(lod0==='g')===tdrFine();(S.dressGround||(S.dressGround=[])).push(m);}}else{m.userData.lod=lod;m.userData.ckey=(lod0==='hn'?'dressn:':'dress:')+k.slice(0,k.lastIndexOf(','));m.visible=lod==='lo';(S.dressLod||(S.dressLod=[])).push(m);}
      group.add(m);tris+=A.P.length/9;meshes++;}return {tris:Math.round(tris),meshes};}
  /* a colour from a hex, its lightness moved by up to ±j/2 on the stream */
  function tdrCol(hex,r,j){_tdrC.setHex(hex);const k=1+(r()-.5)*(j==null?.16:j);return new THREE.Color(_tdrC.r*k,_tdrC.g*k,_tdrC.b*k);}
  const TDR_PAL={
    gatelands:{stone:[0x8d877a,0x7b776c,0x9a9282,0x6f6a5e],hedge:[0x3c5a28,0x46682e,0x35502a],wood:0x6a4c32,dark:0x3e2c1e,wash:0xe9e3d3,thatch:0xb59a5e,roof:0x55606a,
      flower:[0xc85aa0,0xe8e2e0,0xe0b832,0xb03a3a,0x9a7ad0],leaf:0x3f6a2e,ivy:0x2c4a22,peat:0x3a2a1e,cloth:[0xe8e4d8,0xd8d0b8,0x5a6e9a,0xa84a3a,0x6a8a5a],soil:0x4a3624,fruit:0xb8402a,sett:0x5e5c56,flag:0x6e6b64,earth:0x6e6046},
    mark:{stone:[0x6e6a64,0x5e5a54,0x7a766e],hedge:[0x2f4a30,0x3a5434],wood:0x5a4030,dark:0x3a2a20,wash:0x8a6a4a,thatch:0x6a7a3a,roof:0x5a6a34,turf:[0x5a6e34,0x667a3c],
      flower:[0xd8d0c0,0xb8a0c8,0xe0c040],leaf:0x3a5a32,ivy:0x30482a,peat:0x4a3626,cloth:[0xd8d0c0,0x8a2a20,0x2a4a6a,0x9a8a6a,0x5a6a4a],soil:0x3e2e22,fruit:0xc84a2a,sett:0x6e685e,flag:0x7a7468,earth:0x6a5a44},
    aurenne:{stone:[0xd8ccb2,0xc8bca0],wash:0xece2cc,tile:0xb8603a,blue:0x2c5ca8,cane:0xc8b07a,wood:0x7a5a3a,dark:0x4a3424,roof:0xb8603a,
      flower:[0xb02a78,0xd03a3a,0xe8a030,0xe8e0e0],leaf:0x5a7a3a,ivy:0x3a5a2a,olive:0x7a8a5a,cypress:0x26402a,cloth:[0xf0e8d8,0x2c5ca8,0xd8a030,0xb8603a,0x6a9aa0],soil:0x8a5a3a,fruit:0xe8d040,sett:0xa48c66,flag:0xb09a74,earth:0x8e7456}};
  /* the ground: a strip from a to b, half-width W, laid in courses across it, each course a little longer or shorter than st.cl and its joints
     staggered from the last; each stone a low dome (its middle lifted and lit, its corners dark, so the joints read), moss in the joints and more
     toward the edges, where a stone now and then is missing and the turf shows. `occ` maps the half-metre squares to the strip (id) that laid them,
     so a crossing is laid once; one path's pieces share an id. A verge of worn earth each side dips under the turf. */
  let _tdrStripN=0;
  function tdrStrip(D,a,b,W,st,r,occ,skipFn,id){const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.05)return;const ux=dx/L,uz=dz/L,nx=-uz,nz=ux,mx0=(a.x+b.x)/2,mz0=(a.z+b.z)/2,A=D.list(st.inset?'g':'ge',mx0,mz0);
    id=id||('s'+(++_tdrStripN));const v=st.vary||0,band=Math.min(W,st.band||0),nW=Math.max(1,Math.round(2*W/st.cw)),cw=2*W/nW,mine=[];
    const P=(t,s)=>{const x=a.x+ux*t+nx*s,z=a.z+uz*t+nz*s;return [x,tdrH(x,z)+st.y,z];};
    let t0=0,row=0;while(t0<L-.01){let t1=t0+st.cl*(1+(r()-.5)*2*v);if(t1>L-st.cl*.4)t1=L;
      const off=row%2?.5:0,E=[-W];for(let j=1;j<=nW;j++){const s_=-W+(j-off)*cw+(r()-.5)*v*cw;if(s_>E[E.length-1]+cw*.35&&s_<W-cw*.35)E.push(s_);}E.push(W);
      let jl=1e9,jh=-1e9;for(let j=0;j<E.length-1;j++){const s0=E[j],s1=E[j+1],tm=(t0+t1)/2,sm=(s0+s1)/2,mx=a.x+ux*tm+nx*sm,mz=a.z+uz*tm+nz*sm,key=Math.round(mx*2)+','+Math.round(mz*2),o=occ.get(key);
        if((o&&o!==id)||(skipFn&&skipFn(mx,mz)))continue;const e=band>0?Math.max(0,(Math.abs(sm)-(W-band))/band):0;if(e>0&&r()<e*(st.gap||0))continue;if(!o)mine.push(key);
        tdrCell(A,[P(t0,s0),P(t1,s0),P(t1,s1),P(t0,s1)],st,r,e);jl=Math.min(jl,s0);jh=Math.max(jh,s1);}
      if(st.inset&&jh>jl)tdrJoint(A,[P(t0,jl),P(t1,jl),P(t1,jh),P(t0,jh)],st);t0=t1;row++;}
    for(const k of mine)occ.set(k,id);
    if(st.inset&&mine.length)tdrJoint(D.list('gc',mx0,mz0),[P(0,-W),P(L,-W),P(L,W),P(0,W)],Object.assign({},st,{lo:(st.hi+st.lo)/2/.85,moss:0})); /* Low's ground: the strip in one quad of its tone */
    if(!st.verge)return;const AV=D.list('ge',mx0,mz0),ec=st.earth,push=(q,c)=>{AV.P.push(q[0],q[1],q[2]);AV.N.push(0,1,0);AV.C.push(c.r,c.g,c.b);},dt=Math.max(.5,st.cl*1.4),nV=Math.max(1,Math.round(L/dt));
    for(const sd of [-1,1])for(let i=0;i<nV;i++){const ta=i/nV*L,tb=(i+1)/nV*L,p0=P(ta,sd*W),p1=P(tb,sd*W),o0=[p0[0]+nx*sd*st.verge,0,p0[2]+nz*sd*st.verge],o1=[p1[0]+nx*sd*st.verge,0,p1[2]+nz*sd*st.verge];
      if((skipFn&&skipFn((p0[0]+p1[0])/2,(p0[2]+p1[2])/2))||(st.vskip&&st.vskip((o0[0]+o1[0])/2,(o0[2]+o1[2])/2)))continue; /* st.vskip: the verge alone held back (a road's at a square, S2737) */
      o0[1]=tdrH(o0[0],o0[2])-.03-r()*.07;o1[1]=tdrH(o1[0],o1[2])-.03-r()*.07; /* the outer edge under the turf by 3 to 10 cm: where it comes up is ragged */
      const c0=new THREE.Color(ec.r*(.9+r()*.2),ec.g*(.9+r()*.2),ec.b*(.9+r()*.2)).lerp(TDR_MOSS,.25*r());if(st.vdark)c0.multiplyScalar(st.vdark);const q=[p0,p1,o1,o0],cr=(p1[0]-p0[0])*(o0[2]-p0[2])-(p1[2]-p0[2])*(o0[0]-p0[0]);
      const co=st.vout?c0.clone().lerp(TDR_MOSS,st.vout):c0,QC=[c0,c0,co,co]; /* st.vdark, st.vout: a darker verge whose outer edge goes to the moss (the road's, S2737) */
      const T=cr<0?[0,1,2,0,2,3]:[0,2,1,0,3,2];for(const t of T)push(q[t],QC[t]);}}
  /* one stone: four corners [x,y,z] round it, drawn as two triangles drawn in by st.inset of its size, so the joint's underlay (tdrJoint)
     shows between stones; lit across from its first corner to its third (a gradient for the old low dome: Dunmore's street at Low went
     over 1.2 M triangles with four a stone, S2670); now and then a darker, a paler or a greener one; moss toward its dark corner by
     st.moss, and more by e, how far into the strip's edge band it lies (0 to 1) */
  const TDR_MOSS=new THREE.Color(0x4a5a2c);
  function tdrCell(A,q,st,r,e){e=e||0;const tone=st.tone,u=r(),k=(1+(r()-.5)*st.jit)*(u<.07?.76:u>.93?1.13:1),mo=Math.min(1,(st.moss||0)*(.2+.5*r())+e*.4),mc=Math.min(.6,e*.35*r()+(u>.97?.25:0)),M=TDR_MOSS;
    const L=st.hi,Dk=(st.hi+st.lo)/2,c0=[tone.r*k*L*(1-mc)+M.r*mc,tone.g*k*L*(1-mc)+M.g*mc,tone.b*k*L*(1-mc)+M.b*mc],c2=[tone.r*k*Dk*(1-mo)+M.r*.8*mo,tone.g*k*Dk*(1-mo)+M.g*.8*mo,tone.b*k*Dk*(1-mo)+M.b*.8*mo],c1=[(c0[0]+c2[0])/2,(c0[1]+c2[1])/2,(c0[2]+c2[2])/2];
    const n=st.inset||0,mx=(q[0][0]+q[1][0]+q[2][0]+q[3][0])/4,mz=(q[0][2]+q[1][2]+q[2][2]+q[3][2])/4,P=q.map(v=>[v[0]+(mx-v[0])*n,v[1]+(st.dome||0)*.5,v[2]+(mz-v[2])*n]),C=[c0,c1,c2,c1];
    const push=i=>{A.P.push(P[i][0],P[i][1],P[i][2]);A.N.push(0,1,0);A.C.push(C[i][0],C[i][1],C[i][2]);};
    const cr=(P[1][0]-P[0][0])*(P[2][2]-P[0][2])-(P[1][2]-P[0][2])*(P[2][0]-P[0][0]);if(cr<0){push(0);push(1);push(2);push(0);push(2);push(3);}else{push(0);push(2);push(1);push(0);push(3);push(2);}}
  /* the joints: one dark quad under a course of stones (or a run of them), a centimetre and a half below their faces */
  function tdrJoint(A,q,st){const tone=st.tone,j=st.lo*.85,M=TDR_MOSS,m=Math.min(.5,(st.moss||0)*.8),c=[tone.r*j*(1-m)+M.r*.7*m,tone.g*j*(1-m)+M.g*.7*m,tone.b*j*(1-m)+M.b*.7*m];
    const P=q.map(v=>[v[0],v[1]-.015,v[2]]),push=i=>{A.P.push(P[i][0],P[i][1],P[i][2]);A.N.push(0,1,0);A.C.push(c[0],c[1],c[2]);};
    const cr=(P[1][0]-P[0][0])*(P[2][2]-P[0][2])-(P[1][2]-P[0][2])*(P[2][0]-P[0][0]);if(cr<0){push(0);push(1);push(2);push(0);push(2);push(3);}else{push(0);push(2);push(1);push(0);push(3);push(2);}}
  /* the ground's height while a town is dressed: worldH on a 1 m lattice, read bilinearly (exact on the flat pad), each corner asked once */
  let _tdrH=null;
  function tdrH(x,z){const M=_tdrH;if(!M)return worldH(x,z);const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,g=(a,b)=>{const k=a*32768+b;let v=M.get(k);if(v===undefined){v=worldH(a,b);M.set(k,v);}return v;};
    return (g(i,j)*(1-fx)+g(i+1,j)*fx)*(1-fz)+(g(i,j+1)*(1-fx)+g(i+1,j+1)*fx)*fz;}
  /* the ground's styles (S2670, Michael's "tone paving down first"): setts small and uneven on the square and the main streets, worn earth
     everywhere else people walk, flags at the doors */
  function tdrStyle(isle,kind){const P=TDR_PAL[isle]||TDR_PAL.gatelands,c=h=>new THREE.Color(h);
    if(kind==='street'||kind==='sett')return {cl:.34,cw:.33,inset:.1,vary:.3,y:.055,dome:0,jit:.38,hi:1.05,lo:.5,moss:.3,band:.75,gap:.5,tone:c(P.sett),earth:c(P.earth),verge:.55};
    if(kind==='earth')return {cl:1.1,cw:.9,vary:.35,y:.05,dome:0,jit:.14,hi:1,lo:.92,moss:.15,band:.6,gap:.75,tone:c(P.earth),earth:c(P.earth),verge:.6};
    if(kind==='flag')return {cl:.6,cw:.7,inset:.06,vary:.2,y:.065,dome:0,jit:.22,hi:1.04,lo:.66,moss:.2,band:0,gap:0,tone:c(P.flag),earth:c(P.earth),verge:0};
    return {cl:.34,cw:.35,inset:.1,vary:.25,y:.075,dome:0,jit:.38,hi:1.04,lo:.5,moss:.3,band:0,gap:0,tone:c(P.sett).multiplyScalar(.94),earth:c(P.earth),verge:0};}
  /* pieces: each puts its parts on D at (x,z), turned ry, on the ground at y, from the stream r; `far` lays the far copy too */
  const TDR_R={woodpile:1.3,peat:1.3,butt:.55,barrels:1.5,crates:1.4,trough:.95,grindstone:.6,table:1.3,cart:1.75,coop:.8,jars:1.3,rick:2,logs:2.4,shed:2.75}; /* a piece's reach from its middle to its footprint's far corner, kept off the doors */
  const TDR_PIECE={
    woodpile(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),L=1.4+r()*.8,H=.9+r()*.4;D.put('hi',G.box,tdrCol(P.wood,r,.2),x,y,z,L,H,.55,ry);
      for(let k=0;k<7;k++){const u=(r()-.5)*(L-.25),v=.06+r()*(H-.18);D.put('hi',G.cyl6,tdrCol(0xb89a70,r,.25),x+u*c+.29*s,y+v,z-u*s+.29*c,.09+r()*.04,.04,.09+r()*.04,ry,Math.PI/2);}
      D.put('hi',G.box,tdrCol(P.dark,r,.1),x-.1*s,y+H+.04,z-.1*c,L+.3,.06,.9,ry,-.25);return {rx:L/2+.1,rz:.45};},
    peat(D,P,r,x,y,z,ry){const G=tdrGeos(),L=1.6+r()*.6;D.put('hi',G.box,tdrCol(P.peat,r,.18),x,y,z,L,.75,.8,ry);D.put('hi',G.box,tdrCol(P.peat,r,.18),x,y+.75,z,L-.25,.4,.6,ry);D.put('hi',G.prism,tdrCol(P.thatch,r,.15),x,y+1.12,z,L-.1,.35,.75,ry);return {rx:L/2,rz:.42};},
    butt(D,P,r,x,y,z){const G=tdrGeos();D.put('hi',G.cyl,tdrCol(P.wood,r,.2),x,y,z,.34,.9,.34);D.put('hi',G.cyl,tdrCol(0x2a2620,r,.1),x,y+.68,z,.355,.06,.355);D.put('hi',G.cyl,tdrCol(0x2a2620,r,.1),x,y+.18,z,.355,.06,.355);return {rx:.36,rz:.36};},
    barrels(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),n=2+Math.floor(r()*3);for(let k=0;k<n;k++){const u=(k-(n-1)/2)*.68,bx=x+u*c,bz=z-u*s;D.put('hi',G.cyl,tdrCol(0x6a4a2c,r,.25),bx,y,bz,.3,.86,.3,r()*3);D.put('hi',G.cyl,tdrCol(0x2a2620,r,.1),bx,y+.62,bz,.31,.05,.31);D.put('hi',G.cyl,tdrCol(0x2a2620,r,.1),bx,y+.2,bz,.31,.05,.31);}
      if(n>=3&&r()<.6){D.put('hi',G.cyl,tdrCol(0x6a4a2c,r,.25),x+.34*c*(r()<.5?1:-1),y+.86,z-.34*s,.3,.86,.3);}return {rx:n*.34+.05,rz:.36};},
    crates(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),n=2+Math.floor(r()*2);for(let k=0;k<n;k++){const u=(k-(n-1)/2)*.75,w=.6+r()*.15;D.put('hi',G.box,tdrCol(0x8a6a3a,r,.25),x+u*c,y,z-u*s,w,.55,w,ry+(r()-.5)*.3);}
      D.put('hi',G.box,tdrCol(0x9a7a48,r,.2),x,y+.55,z,.55,.45,.55,ry+.3);for(let k=0;k<2;k++)D.put('hi',G.blob,tdrCol(0xc8b48a,r,.15),x+(k?-.5:.5)*s+.0,y+.3,z+(k?-.5:.5)*c,.32,.38,.3,r()*3);return {rx:n*.4+.1,rz:.5};},
    sacks(D,P,r,x,y,z,ry){const G=tdrGeos();for(let k=0;k<4;k++){const a=k*1.6+r(),d=.25+r()*.2;D.put('hi',G.blob,tdrCol(0xc0aa80,r,.18),x+Math.cos(a)*d,y+.28,z+Math.sin(a)*d,.3,.36,.28,r()*3);}return null;},
    trough(D,P,r,x,y,z,ry){const G=tdrGeos();D.put('hi',G.box,tdrCol(P.stone?P.stone[0]:0x8a8478,r,.12),x,y,z,1.6,.55,.6,ry);D.put('hi',G.box,tdrCol(0x3a4a50,r,.1),x,y+.5,z,1.4,.06,.42,ry);return {rx:.85,rz:.35};},
    grindstone(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry);for(const u of [-.3,.3])D.put('hi',G.box,tdrCol(P.wood,r,.2),x+u*c,y,z-u*s,.08,.8,.5,ry);D.put('hi',G.cyl,tdrCol(0x9a948a,r,.1),x-.06*c,y+.75,z+.06*s,.42,.14,.42,ry,0,Math.PI/2);D.put('hi',G.box,tdrCol(P.dark,r,.1),x,y+.73,z,.8,.04,.04,ry);return {rx:.45,rz:.35};},
    bench(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),L=1.3+r()*.4;D.put('hi',G.box,tdrCol(P.wood,r,.2),x,y+.42,z,L,.06,.34,ry);for(const u of [-L/2+.15,L/2-.15])D.put('hi',G.box,tdrCol(P.dark,r,.15),x+u*c,y,z-u*s,.08,.42,.3,ry);return null;},
    table(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry);D.put('hi',G.box,tdrCol(P.wood,r,.18),x,y+.72,z,1.5,.07,.75,ry);for(const [u,v] of [[-.6,-.28],[.6,-.28],[-.6,.28],[.6,.28]])D.put('hi',G.box,tdrCol(P.dark,r,.12),x+u*c+v*s,y,z-u*s+v*c,.07,.72,.07,ry);
      for(const v of [-.68,.68])TDR_PIECE.bench(D,P,r,x+v*s,y,z+v*c,ry);D.put('hi',G.cyl6,tdrCol(0x8a6a4a,r,.2),x+.3*c,y+.75,z-.3*s,.06,.16,.06);return {rx:.85,rz:.95};},
    cart(D,P,r,x,y,z,ry,load){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),W=(u,v)=>[x+u*c+v*s,z-u*s+v*c];const bed=tdrCol(P.wood,r,.2),dk=tdrCol(P.dark,r,.15);
      {const [a,b]=W(0,0);D.put('hi',G.box,bed,a,y+.62,b,1.3,.12,2,ry);}for(const u of [-.62,.62]){const [a,b]=W(u,0);D.put('hi',G.box,bed,a,y+.74,b,.06,.32,2,ry);}for(const v of [-.97,.97]){const [a,b]=W(0,v);D.put('hi',G.box,bed,a,y+.74,b,1.3,.32,.06,ry);}
      for(const u of [-.75,.75]){const [a,b]=W(u,-.1);D.put('hi',G.cyl,dk,a,y+.5,b,.5,.08,.5,ry,0,Math.PI/2);D.put('hi',G.cyl6,bed,a,y+.5,b,.1,.12,.1,ry,0,Math.PI/2);}
      const tilt=-.22;for(const u of [-.4,.4]){const [a,b]=W(u,1.85);D.put('hi',G.box,dk,a,y+.08,b,.07,.07,1.9,ry,tilt);}
      const L=load||'sacks';if(L==='hay'){const [a,b]=W(0,0);D.put('hi',G.blob,tdrCol(0xd0b060,r,.15),a,y+.82,b,.62,.42,.95,ry);}else if(L==='barrels'){for(const v of [-.5,.5]){const [a,b]=W(0,v);D.put('hi',G.cyl,tdrCol(0x6a4a2c,r,.2),a,y+.68,b,.28,.7,.28);}}
      else for(let k=0;k<4;k++){const [a,b]=W((r()-.5)*.8,(r()-.5)*1.5);D.put('hi',G.blob,tdrCol(0xc0aa80,r,.18),a,y+.86,b,.3,.24,.26,r()*3);}return {rx:.85,rz:1.5};},
    washing(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),L=2.6+r()*1.2;for(const u of [-L/2,L/2])D.put('hi',G.box,tdrCol(P.wood,r,.2),x+u*c,y,z-u*s,.07,1.85,.07,ry);D.put('hi',G.box,tdrCol(0xd8d0c0,r,.1),x,y+1.78,z,L,.015,.015,ry);
      for(let u=-L/2+.35;u<L/2-.3;u+=.42+r()*.25){const h=.4+r()*.35,w=.3+r()*.25;D.put('hi',G.box,tdrCol(P.cloth[Math.floor(r()*P.cloth.length)],r,.12),x+u*c,y+1.78-h,z-u*s,w,h,.02,ry,0,(r()-.5)*.08);u+=w*.6;}return null;},
    beds(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),n=2+Math.floor(r()*2);for(let k=0;k<n;k++){const v=(k-(n-1)/2)*.85,bx=x+v*s,bz=z+v*c;D.put('hi',G.box,tdrCol(P.soil,r,.15),bx,y,bz,1.6,.16,.55,ry);
        for(let u=-.6;u<=.61;u+=.3)D.put('hi',G.blob,tdrCol(k%2?P.leaf:0x5a7a40,r,.25),bx+u*c,y+.2,bz-u*s,.14,.13,.14,r()*3);}return null;},
    coop(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry);D.put('hi',G.box,tdrCol(P.wood,r,.2),x,y+.25,z,1.1,.6,.8,ry);D.put('hi',G.prism,tdrCol(P.thatch||P.roof,r,.15),x,y+.85,z,1.3,.4,1,ry);for(const u of [-.45,.45])D.put('hi',G.box,tdrCol(P.dark,r,.1),x+u*c,y,z-u*s,.06,.26,.06,ry);
      for(let k=0;k<2;k++){const a=r()*6.28,d=.8+r()*.5;D.put('hi',G.blob,tdrCol(r()<.5?0xe8e0d0:0x9a5a30,r,.1),x+Math.cos(a)*d,y+.12,z+Math.sin(a)*d,.12,.12,.16,r()*3);}return {rx:.6,rz:.45};},
    jars(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),n=2+Math.floor(r()*3);for(let k=0;k<n;k++){const u=(k-(n-1)/2)*.55,h=.7+r()*.35,jx=x+u*c,jz=z-u*s,col=tdrCol(P.tile||0xb8603a,r,.2);
        D.put('hi',G.ball,col,jx,y+h*.45,jz,.25,h*.45,.25);D.put('hi',G.cyl6,col,jx,y+h*.8,jz,.1,h*.18,.1);}return {rx:n*.3,rz:.3};},
    pots(D,P,r,x,y,z){const G=tdrGeos();const h=.3+r()*.15;D.put('hi',G.pot,tdrCol(0xb8603a,r,.2),x,y,z,.2,h,.2);D.put('hi',G.blob,tdrCol(P.leaf,r,.25),x,y+h+.12,z,.26,.22,.26,r()*3);
      for(let k=0;k<3;k++)D.put('hi',G.blob,tdrCol(P.flower[Math.floor(r()*P.flower.length)],r,.15),x+(r()-.5)*.3,y+h+.22+r()*.08,z+(r()-.5)*.3,.06,.06,.06);return null;},
    shrub(D,P,r,x,y,z,flowers){const G=tdrGeos(),R=.35+r()*.3;D.put('hi',G.blob,tdrCol(P.leaf,r,.3),x,y+R*.55,z,R,R*.85,R,r()*3);
      if(flowers)for(let k=0;k<4;k++){const a=r()*6.28;D.put('hi',G.blob,tdrCol(flowers,r,.15),x+Math.cos(a)*R*.7,y+R*(.6+r()*.6),z+Math.sin(a)*R*.7,.07,.12+r()*.1,.07);}return null;},
    tree(D,P,r,x,y,z,kind){const G=tdrGeos();let H,R,lc,tc=tdrCol(0x5a4632,r,.2);
      if(kind==='cypress'){H=5.5+r()*2;R=.75;lc=tdrCol(P.cypress||0x26402a,r,.15);D.put('hi',G.cyl6,tc,x,y,z,.12,1,.12);D.put('hi',G.ball,lc,x,y+H*.5,z,R,H*.5,R,r()*3);D.put('lo',G.blob,lc,x,y+H*.5,z,R,H*.5,R);return {r:.5,h:H};}
      if(kind==='olive'){H=2.8+r();R=1.5+r()*.4;lc=tdrCol(P.olive||0x7a8a5a,r,.12);tc=tdrCol(0x6a6050,r,.15);}else if(kind==='birch'){H=4.6+r()*1.6;R=1.2+r()*.3;lc=tdrCol(0x6a8a3a,r,.2);tc=tdrCol(0xd8d4c8,r,.1);}
      else if(kind==='lemon'){H=2.2+r()*.5;R=1+r()*.3;lc=tdrCol(0x4a6a2a,r,.15);}else{H=3+r()*1.2;R=1.4+r()*.5;lc=tdrCol(0x4f7a30,r,.25);}
      D.put('hi',G.cyl6,tc,x,y,z,.13,H*.55,.13,0,(r()-.5)*.12,(r()-.5)*.12);const n=kind==='birch'?2:3;for(let k=0;k<n;k++){const a=r()*6.28,d=R*.35;D.put('hi',G.ball,lc,x+Math.cos(a)*d,y+H*.62+k*R*.32,z+Math.sin(a)*d,R*(.8-k*.12),R*(.62-k*.08)*(kind==='birch'?1.5:1),R*(.8-k*.12),r()*3);}
      const fruit=kind==='lemon'?(P.fruit||0xe8d040):kind==='apple'?0xb8402a:null;if(fruit)for(let k=0;k<6;k++){const a=r()*6.28,e=r()*.9+.2;D.put('hi',G.blob,tdrCol(fruit,r,.12),x+Math.cos(a)*R*.75,y+H*.62+Math.sin(e)*R*.35,z+Math.sin(a)*R*.75,.08,.08,.08);}
      D.put('lo',G.blob,lc,x,y+H*.7,z,R,R*.75,R);D.put('lo',G.cyl6,tc,x,y,z,.13,H*.6,.13);return {r:.3,h:H};},
    rick(D,P,r,x,y,z){const G=tdrGeos(),R=1.1+r()*.3,col=tdrCol(0xc8a85a,r,.15);D.put('hi',G.cyl,col,x,y,z,R,1.6,R);D.put('hi',G.ball,tdrCol(0xb8984e,r,.12),x,y+1.55,z,R*1.1,1.05,R*1.1);D.put('lo',G.cyl6,col,x,y,z,R,1.6,R);D.put('lo',G.cone,col,x,y+1.6,z,R,1.3,R);return {rx:R,rz:R};},
    logs(D,P,r,x,y,z,ry){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),L=3+r()*1.5;for(let row=0;row<3;row++)for(let k=0;k<4-row;k++){const v=(k-(3-row)/2)*.34;D.put('hi',G.cyl6,tdrCol(row%2?0x7a5a3a:0x6a4c30,r,.2),x+v*s,y+.16+row*.29,z+v*c,.16,L,.16,ry,Math.PI/2);}return {rx:L/2,rz:.75};},
    shed(D,P,r,x,y,z,ry,isle){const G=tdrGeos(),c=Math.cos(ry),s=Math.sin(ry),W=2.6+r()*1.2,Dp=2.2+r()*.8,H=2.1+r()*.3;
      const wall=isle==='mark'?tdrCol(0x6a4a34,r,.15):isle==='aurenne'?tdrCol(P.wash,r,.06):r()<.5?tdrCol(P.wash,r,.06):tdrCol(P.stone[0],r,.1),roof=isle==='mark'?tdrCol(P.turf[0],r,.15):isle==='aurenne'?tdrCol(P.tile,r,.12):tdrCol(r()<.6?P.thatch:P.roof,r,.12);
      D.put('hi',G.box,wall,x,y-.1,z,W,H+.1,Dp,ry);D.put('hi',G.prism,roof,x,y+H,z,W+.4,1.1+(isle==='mark'?.2:0),Dp+.5,ry);D.put('hi',G.box,tdrCol(P.dark,r,.12),x+(Dp/2+.01)*s,y,z+(Dp/2+.01)*c,.95,1.7,.04,ry);D.put('hi',G.box,tdrCol(P.wood,r,.12),x+(Dp/2+.03)*s,y+1.7,z+(Dp/2+.03)*c,1.15,.12,.06,ry);{const u=W/2-.7;D.put('hi',G.box,tdrCol(0x2a2622,r,.1),x+u*c+(Dp/2+.01)*s,y+1.1,z-u*s+(Dp/2+.01)*c,.5,.45,.04,ry);}D.put('hi',G.box,tdrCol(P.stone?P.stone[0]:0x8a8478,r,.1),x,y-.1,z,W+.12,.35,Dp+.12,ry);
      D.put('lo',G.box,wall,x,y-.1,z,W,H+.1,Dp,ry);D.put('lo',G.prism,roof,x,y+H,z,W+.4,1.1,Dp+.5,ry);return {rx:(W+.4)/2,rz:(Dp+.5)/2};}};
  for(const nm of ['shed','tree','rick','logs']){const f=TDR_PIECE[nm];TDR_PIECE[nm]=function(D){const ns=D.ns;D.ns=false;try{return f.apply(null,arguments);}finally{D.ns=ns;}};} /* these cast shadows; the rest do not */
  /* a boundary from (x0,z0) to (x1,z1), of a kind and height, piece by piece; a piece whose place is not clear (ok) is left out, so the run
     breaks round what stands there. -> the runs laid, as rotated rects for the town's solids */
  /* S2758 — a Gatelands dry-stone wall, laid (the street's and the night's nearest thing, the views' foreground): a step of the run (st, about
     0.6 m) was two slabs and a cap, three boxes that read as flat dark cubes 6 m from the camera. Now: two foot stones with a joint between
     them, a narrower stone over the joint (the batter), and a coping of two stones set on edge, leaning a little along the wall (cock and hen);
     a stone in five takes lichen, a foot stone moss. 5 boxes a step, 60 triangles (was 36), all in the dressing's one merged mesh, no draw added.
     It draws the same 16 numbers from the house's stream a step as the old wall did, so nothing dressed after a wall moves. */
  function tdrDryStone(D,P,r,G,x,y,z,ux,uz,st,ry){const S=P.stone,R=[];for(let i=0;i<16;i++)R.push(r());let q=0,hs=Math.floor(R[15]*4294967296)>>>0;const n=()=>{if(q<16)return R[q++];hs=(Math.imul(hs,1664525)+1013904223)>>>0;return hs/4294967296;};
    const lich=P.lichen||0xb2aa86,moss=P.moss||0x5a6838,col=k=>{const c=tdrCol(S[Math.floor(n()*S.length)],n,.36);if(k===1)c.lerp(_tdrC.setHex(lich),.45+n()*.25);else if(k===2)c.lerp(_tdrC.setHex(moss),.45+n()*.2);return c;};
    const at=o=>[x+ux*o*st,z+uz*o*st];
    /* the foot: two stones, the joint a little off the middle, 2 cm apart, each its own height and width */
    const j=(n()-.5)*.3,lA=(.5+j)*st-.01,lB=(.5-j)*st-.01;
    {const [ax,az]=at(-.5+(.5+j)/2),[bx,bz]=at(.5-(.5-j)/2);
      D.put('hi',G.box,col(n()<.35?2:0),ax,y-.06,az,.54+n()*.04,.36+n()*.06,lA,ry+(n()-.5)*.06,(n()-.5)*.05,(n()-.5)*.06);
      D.put('hi',G.box,col(n()<.35?2:n()<.2?1:0),bx,y-.06,bz,.52+n()*.05,.34+n()*.07,lB,ry+(n()-.5)*.06,(n()-.5)*.05,(n()-.5)*.06);}
    /* the course over the joint, set in from the face */
    {const [cx,cz]=at(j*.5);D.put('hi',G.box,col(n()<.2?1:0),cx,y+.3,cz,.46+n()*.04,.3+n()*.05,st*(.86+n()*.12),ry+(n()-.5)*.08,(n()-.5)*.06,(n()-.5)*.07);}
    /* the coping: two stones on edge, a tall one and a short one, leaning along the wall */
    for(let k=0;k<2;k++){const [ex,ez]=at(k?.24:-.24),lean=(n()-.5)*.3;D.put('hi',G.box,col(n()<.3?1:0),ex,y+.6,ez,.36+n()*.06,(k?.2:.27)+n()*.06,st*(.38+n()*.06),ry,lean,(n()-.5)*.05);}}
  function tdrBound(D,P,r,kind,x0,z0,x1,z1,ok){const ns=D.ns;D.ns=false;try{return tdrBoundRun(D,P,r,kind,x0,z0,x1,z1,ok);}finally{D.ns=ns;}}
  function tdrBoundRun(D,P,r,kind,x0,z0,x1,z1,ok){const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);if(L<.6)return [];const ry=Math.atan2(dx,dz),ux=dx/L,uz=dz/L,G=tdrGeos(),runs=[];let run=null;
    const step=kind==='hedge'?.8:kind==='plaster'||kind==='cane'?1:kind==='skigard'?.3:.6,n=Math.max(1,Math.round(L/step)),st=L/n;
    const T={stone:.95,hedge:1.25,skigard:1.2,turfwall:1,plaster:1.45,cane:1.35}[kind]||1;
    /* which pieces are clear, then every gap narrower than 2.2 m widened to it (an end's too): a slit a townsperson slips through but the
       watch's grid reads as shut held a guard in a yard for good (S2670, beat) */
    const M=[];for(let i=0;i<n;i++){const t=(i+.5)*st;M.push(!!ok(x0+ux*t,z0+uz*t));}
    if(M.some(v=>v)&&M.some(v=>!v)){const need=Math.ceil(2.2/st);for(let pass=0;pass<3;pass++){let i=0;while(i<n){if(M[i]){i++;continue;}let j=i;while(j<n&&!M[j])j++;let len=j-i,lo=i,hi=j;
          while(len<need&&(lo>0||hi<n)){if(lo>0&&(hi>=n||((lo+hi)&1))){lo--;M[lo]=false;}else if(hi<n){M[hi]=false;hi++;}len=hi-lo;}i=hi;}}}
    for(let i=0;i<n;i++){const t=(i+.5)*st,x=x0+ux*t,z=z0+uz*t;if(!M[i]){run=null;continue;}const y=worldH(x,z);
      if(!run){run={t0:i*st,t1:(i+1)*st};runs.push(run);}else run.t1=(i+1)*st;
      if(kind==='stone'){tdrDryStone(D,P,r,G,x,y,z,ux,uz,st,ry);}
      else if(kind==='turfwall'){const S=P.stone;for(let k=0;k<2;k++){const h=.4+r()*.06,o=(k%2?.15:-.1)*st;D.put('hi',G.box,tdrCol(S[Math.floor(r()*S.length)],r,.22),x+ux*o,y-.05+k*.43,z+uz*o,.5-.04*k,h,st*(.92+r()*.1),ry,(r()-.5)*.06,(r()-.5)*.08);}
        if(kind==='turfwall')D.put('hi',G.box,tdrCol(P.turf[Math.floor(r()*2)],r,.18),x,y+.8,z,.52,.22,st+.02,ry);
        else D.put('hi',G.box,tdrCol(S[Math.floor(r()*S.length)],r,.2),x,y+.82,z,.42,.2+r()*.08,st*.45,ry,(r()-.5)*.25);}
      else if(kind==='hedge'){const H=P.hedge;D.put('hi',G.box,tdrCol(H[2]||H[0],r,.12),x,y,z,.78,1.02,st+.04,ry);D.put('hi',G.blob,tdrCol(H[Math.floor(r()*H.length)],r,.2),x,y+.55,z,.55,.7,st*.75,ry,r()*.5);D.put('hi',G.blob,tdrCol(H[Math.floor(r()*H.length)],r,.25),x+(r()-.5)*.15,y+1,z+(r()-.5)*.15,.42,.32,st*.55,ry+r()*.8);
        if(r()<.25)D.put('hi',G.blob,tdrCol(P.flower[Math.floor(r()*P.flower.length)],r,.15),x+(r()-.5)*.3,y+1.15,z+(r()-.5)*.3,.08,.08,.08);}
      else if(kind==='skigard'){D.put('hi',G.box,tdrCol(0x7a6650,r,.25),x,y-.05,z,.06,1.6,.07,ry,.75);if(i%5===0)for(const o of [-.07,.07])D.put('hi',G.box,tdrCol(0x5a4838,r,.15),x+uz*o,y-.05,z-ux*o,.07,T+.15,.07,ry);}
      else if(kind==='plaster'){D.put('hi',G.box,tdrCol(P.wash,r,.05),x,y-.1,z,.36,T+.1,st+.01,ry);D.put('hi',G.box,tdrCol(P.tile,r,.15),x,y+T-.02,z,.46,.1,st+.02,ry);if(r()<.18)D.put('hi',G.blob,tdrCol(r()<.6?P.flower[0]:P.leaf,r,.2),x,y+T+.1,z,.5,.4,st*.7,r());}
      else if(kind==='cane'){D.put('hi',G.box,tdrCol(P.cane,r,.12),x,y,z,.06,T,st,ry);for(const h of [.3,T-.2])D.put('hi',G.box,tdrCol(P.wood,r,.12),x,y+h,z,.1,.05,st,ry);}}
    for(const R of runs){const tm=(R.t0+R.t1)/2,x=x0+ux*tm,z=z0+uz*tm,len=R.t1-R.t0,y=worldH(x,z),col=kind==='hedge'?tdrCol(P.hedge[0],r,.1):kind==='skigard'?tdrCol(0x6a5a46,r,.1):kind==='plaster'?tdrCol(P.wash,r,.05):kind==='cane'?tdrCol(P.cane,r,.1):tdrCol(P.stone[0],r,.1);
      D.put('lo',G.box,col,x,y-.05,z,kind==='hedge'?1:.45,T,len,ry);R.x=x;R.z=z;R.len=len;R.ry=ry;R.w=kind==='hedge'?.9:kind==='skigard'?.5:.5;}
    return runs;}
  function townDress(S,o){if(window.OG_LOOK!=='new'||!S||!S.site)return null;const lat=new Map(),it=townDressRun(S,o);let r;_tdrH=lat;try{do{r=it.next();}while(!r.done);}finally{_tdrH=null;}return S.dress;}
  /* the same pass a step at a time on the world's job queue (S2670): a few houses, a row of the lawns' search, ten paths a step, so a town's
     build is not one long frame (a roll near Dunmore went nowhere while it built, the critic's hitch). done(S.dress) runs when it is laid;
     a town let go before then is left alone. */
  /* the dressing's own queue, a step or more a frame within 4 ms (tdrTickJobs, from houseLod on every world tick): kept off the world's job
     queue, which holds the people's bodies back while it is busy (a body came 25 s late in Dunmore, and the watchwoman asleep first) */
  const TDR_Q=[];
  function tdrTickJobs(budget){if(!TDR_Q.length)return 0;const t0=performance.now();let n=0;do{const j=TDR_Q[0];let more=false;try{more=j();}catch(e){console.warn('town dress',e);}n++;if(!more)TDR_Q.shift();}while(TDR_Q.length&&performance.now()-t0<(budget||4));return n;}
  function tdrDrain(){let n=0;while(TDR_Q.length&&n<100000)n+=tdrTickJobs(1e9);return n;}
  function townDressJob(S,o,done){if(window.OG_LOOK!=='new'||!S||!S.site)return null;const lat=new Map(),it=townDressRun(S,o);let cpu=0,worst=0,steps=0;
    return ()=>{if(SETTLE.get(S.site.id)!==S)return false;const t=performance.now();let r;_tdrH=lat;try{r=it.next();}catch(e){console.warn('town dress',e);return false;}finally{_tdrH=null;}
      const dt=performance.now()-t;cpu+=dt;worst=Math.max(worst,dt);steps++;if(!r.done)return true;if(S.dress){S.dress.cpu=Math.round(cpu);S.dress.worst=Math.round(worst);S.dress.steps=steps;}try{if(done)done(S.dress);}catch(e){console.warn('town dress',e);}return false;};}
  function* townDressRun(S,o){const site=S.site,cx=site.x,cz=site.z,sol=S.sol,houses=S.houses||[],group=S.group;
    const t0=performance.now(),isle=isleAt(cx,cz),P=TDR_PAL[isle]||TDR_PAL.gatelands,town=['town','city','port'].includes(site.kind),pros=o.pros==null?50:o.pros,rich=pros>=60,poor=pros<35;
    const inner=o.inner,D=tdrAcc(),WK=yardWalks(site,S.paths||[]),occ=new Map(),stats={yards:0,walls:0,items:0,street:0,infill:0,sols:0};
    const doors=[];for(const h of houses){if(h.doorX!=null)doors.push([h.doorX,h.doorZ]);if(h.exitX!=null)doors.push([h.exitX,h.exitZ]);}
    for(const n of S.npcs||[]){const d=n&&n.def;if(d&&d.x!=null&&d.z!=null)doors.push([d.x,d.z]);} /* where each stands by right, not where he is now: the pass runs a step a frame, and he walks */
    const inR=(q,x,z,R)=>{const dx=x-q.cx,dz=z-q.cz;if(q.c!==undefined){const lx=dx*q.c-dz*q.s,lz=dx*q.s+dz*q.c;return Math.abs(lx)<q.rx+R&&Math.abs(lz)<q.rz+R;}return Math.abs(dx)<q.rx+R&&Math.abs(dz)<q.rz+R;};
    const plots=(S.plots||[]).map(p=>({cx:p.x,cz:p.z,rx:p.w/2,rz:p.d/2,c:Math.cos(p.ry),s:Math.sin(p.ry),type:p.type}));
    const turfB=[]; /* S2943 — the yards, gardens and courts, kept bare of the land's grass (S.turf, below) */
    const discs=[];for(const Y of S.yards||[])discs.push([Y.x,Y.z,Y.r+1.5]);for(const K of [S.ring,S.fair,S.market])if(K&&K.x!=null)discs.push([K.x,K.z,(K.r||6)+1]);if(S.academy)discs.push([S.academy.cx,S.academy.cz,S.academy.r]);
    for(const K of [S.farmLod])if(K)discs.push([K.x,K.z,K.r]);for(const T of S.stalls||[])discs.push([T.x,T.z,1.6]);for(const T of S._stallAt||[])discs.push([T.x,T.z,2]);
    /* a grid of 4 m over the town for the clear test: every solid, claim and door filed in the squares it reaches, so a test reads its own few */
    const GS=4,grid=new Map(),gk=(i,j)=>i*65536+j;let qid=0;
    const file=(q,claim)=>{const R=Math.hypot(q.rx,q.rz);q._cl=!!claim;for(let i=Math.floor((q.cx-R)/GS);i<=Math.floor((q.cx+R)/GS);i++)for(let j=Math.floor((q.cz-R)/GS);j<=Math.floor((q.cz+R)/GS);j++){const k=gk(i,j);let L=grid.get(k);if(!L)grid.set(k,L=[]);L.push(q);}};
    const bgrid=new Map(),bfile=q=>{const R=Math.hypot(q.rx,q.rz);for(let i=Math.floor((q.cx-R)/GS);i<=Math.floor((q.cx+R)/GS);i++)for(let j=Math.floor((q.cz-R)/GS);j<=Math.floor((q.cz+R)/GS);j++){const k=gk(i,j);let L=bgrid.get(k);if(!L)bgrid.set(k,L=[]);L.push(q);}};
    for(const q of sol)if(q.bt&&!q.dress&&q.bt!=='wall')bfile(q);const inBld=(x,z,R)=>{const L=bgrid.get(gk(Math.floor(x/GS),Math.floor(z/GS)));if(L)for(const q of L)if(inR(q,x,z,R))return q;return null;};
    for(const q of sol)file(q,false);for(const d of doors)file({cx:d[0],cz:d[1],rx:0,rz:0,door:true},false);
    const claims={push(q){file(q,true);}};const why={},yardWhy={},ms={};let tally=why,tp=performance.now();const no=w=>{tally[w]=(tally[w]||0)+1;return false;};const lap=k=>{const t=performance.now();ms[k]=Math.round(t-tp);tp=t;};
    /* is (x,z) clear for a thing of radius R? soft things (flowers, ivy, pots, a bench) may stand nearer a door and over nothing solid */
    const wgrid=new Map();for(const q of WK.segs)for(let i=Math.floor(q.x0/GS);i<=Math.floor(q.x1/GS);i++)for(let j=Math.floor(q.z0/GS);j<=Math.floor(q.z1/GS);j++){const k=gk(i,j);let L=wgrid.get(k);if(!L)wgrid.set(k,L=[]);L.push(q);}
    const walkNear=(x,z,m)=>{qid++;for(let i=Math.floor((x-m)/GS);i<=Math.floor((x+m)/GS);i++)for(let j=Math.floor((z-m)/GS);j<=Math.floor((z+m)/GS);j++){const L=wgrid.get(gk(i,j));if(!L)continue;
      for(const q of L){if(q._q===qid)continue;q._q=qid;if(x<q.x0-m||x>q.x1+m||z<q.z0-m||z>q.z1+m)continue;let u=q.L2?((x-q.ax)*q.vx+(z-q.az)*q.vz)/q.L2:0;u=u<0?0:u>1?1:u;if(Math.hypot(x-q.ax-q.vx*u,z-q.az-q.vz*u)<q.hw+m)return true;}}return false;};
    const openR=(()=>{if(!town&&site.kind!=='garrison')return 9;const n3=sol.filter(q=>q.bt&&!q.dress&&q.bt!=='wall').map(q=>Math.hypot(q.cx-cx,q.cz-cz)-Math.max(q.rx,q.rz)).sort((a,b)=>a-b)[2];return n3>0?Math.max(9,Math.min(20,n3+1.5)):13;})(); /* the middle kept open: where you arrive, the well, the square */
    const ok=(x,z,R,soft,own,dR)=>{const dc=Math.hypot(x-cx,z-cz);if(dc>inner+(soft?.6:-1.2)-R)return no('ring');if(!soft&&dc<openR+R)return no('middle');const dm=(soft?1.25:2.2)+(dR!=null?Math.max(R,dR):R), /* dR: a piece's whole reach, kept off the doors */M=Math.max(R,dm);qid++;
      for(let i=Math.floor((x-M)/GS);i<=Math.floor((x+M)/GS);i++)for(let j=Math.floor((z-M)/GS);j<=Math.floor((z+M)/GS);j++){const L=grid.get(gk(i,j));if(!L)continue;
        for(const q of L){if(q._q===qid||q===own)continue;q._q=qid;if(q.door){if(Math.hypot(x-q.cx,z-q.cz)<dm)return no('door');continue;}if(inR(q,x,z,q._cl?R*.5:R))return no(q._cl?'claim':q.bt||'solid');}}
      for(const p of plots)if(inR(p,x,z,R+.3))return no('plot');for(const d of discs)if(Math.hypot(x-d[0],z-d[1])<d[2]+R)return no('disc');
      if(walkNear(x,z,R+.1))return no('walk');try{const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF+.6+R)return no('road');}catch(e){}return tdrH(x,z)>SEA_Y+.5||no('sea');};
    const solid=(x,z,rx,rz,ry,bound)=>{const q={cx:x,cz:z,rx,rz,c:Math.cos(ry),s:Math.sin(ry),dress:true,bt:'dress'};if(bound){q.bt='wall';q.bound=true;}sol.push(q);file(q,false);stats.sols++;return q;};
    const item=(name,r,x,z,ry,R,a1,a2)=>{if(!ok(x,z,R,false,undefined,TDR_R[name]))return false;const y=worldH(x,z),b=TDR_PIECE[name](D,P,r,x,y,z,ry,a1,a2);if(b&&b.rx!=null)solid(x,z,b.rx,b.rz,ry);else if(b&&b.r!=null)solid(x,z,b.r,b.r,0);else claims.push({cx:x,cz:z,rx:R*.8,rz:R*.8});stats.items++;return true;};
    const softItem=(name,r,x,z,ry,R,a1)=>{if(!ok(x,z,R,true))return false;TDR_PIECE[name](D,P,r,x,worldH(x,z),z,ry,a1);stats.items++;return true;};
    const live=!o.burned&&!o.abandoned;
    /* ── each house: its frame from its own solid (front toward its door), its yard behind, the boundary, the yard's things, the walls' greenery ── */
    let hn=0;for(const h of houses){if(++hn%6===0)yield;if(h.doorX==null)continue;const B=sol.find(q=>q.hid===h.id&&q.bt);if(!B||B.dress)continue;
      if(['church','castle','guild_f','guild_m','market','academy'].includes(h.type)||h.kit&&['guildhall','keep','coachinn','hall'].includes(h.kit.kind))continue;
      const r=seededRng(site.id,'dress:'+h.id),c=B.c==null?1:B.c,s=B.s==null?0:B.s,ldx=(h.doorX-B.cx)*c-(h.doorZ-B.cz)*s,ldz=(h.doorX-B.cx)*s+(h.doorZ-B.cz)*c;
      let fx,fz,hw,hd;if(Math.abs(ldz)/B.rz>=Math.abs(ldx)/B.rx){const g=Math.sign(ldz)||1;fx=s*g;fz=c*g;hw=B.rx-.15;hd=B.rz-.15;}else{const g=Math.sign(ldx)||1;fx=c*g;fz=-s*g;hw=B.rz-.15;hd=B.rx-.15;}
      const rx_=fz,rz_=-fx,W=(u,v)=>[B.cx+rx_*u+fx*v,B.cz+rz_*u+fz*v],ry=Math.atan2(fx,fz),ud=(h.doorX-B.cx)*rx_+(h.doorZ-B.cz)*rz_,mine=typeof homeMine==='function'&&homeMine(h),shut=!!h.shuttered||!!h._shuttered;
      /* the yard: as deep as is clear behind the house (2.2 to 5 m), as wide as the house and a little */
      const U=hw+.45;let Y=0;tally=yardWhy;for(let y=.5;y<=5.01;y+=.5){let good=true;for(let u=-U;u<=U+.01&&good;u+=.6){const [x,z]=W(u,-hd-y);if(!ok(x,z,.25,true,B))good=false;}if(!good)break;Y=y;}tally=why; /* row by row back from the wall until one is not clear */
      const kind=isle==='mark'?(rich||town&&r()<.4?'turfwall':'skigard'):isle==='aurenne'?(poor&&r()<.6?'cane':'plaster'):(site.kind==='village'||poor?(r()<.6?'hedge':'stone'):(r()<.25?'hedge':'stone'));
      const gs0=r()<.5?-1:1,gvv=-hd-Y*.55,outOk=(u,v)=>{const [x,z]=W(u,v);return ok(x,z,.45,true,B)&&!inBld(x,z,.3);},gChoice=Y>=2.2?(outOk(gs0*(hw+1.6),gvv)?gs0:outOk(-gs0*(hw+1.6),gvv)?-gs0:outOk(0,-hd-Y-1.2)?0:null):null; /* the gate where there is open ground outside it: a court whose gate met a neighbour's wall was shut */
      if(Y>=2.2&&!mine&&gChoice!==null){stats.yards++; /* your own yard is left open for what you fit in it */const yv=-hd-Y,okB=(x,z)=>ok(x,z,.3,false,B),gateSide=gChoice||1,gv=gvv;
        const segs=gChoice===0?[[-U,yv,-1,yv],[1,yv,U,yv],[U,-hd+.3,U,yv],[-U,-hd+.3,-U,yv]]:[[-U,yv,U,yv],[gateSide*U,-hd+.3,gateSide*U,gv+1],[gateSide*U,gv-1,gateSide*U,yv],[-gateSide*U,-hd+.3,-gateSide*U,yv]];{const [gx,gz]=gChoice===0?W(0,yv):W(gateSide*U,gv);discs.push([gx,gz,1.7]);} /* the gate's ground kept clear, in and out */
        for(const [u0,v0,u1,v1] of segs){const [a,b]=W(u0,v0),[c2,d2]=W(u1,v1);for(const R of tdrBound(D,P,r,kind,a,b,c2,d2,okB)){solid(R.x,R.z,R.w/2,R.len/2,R.ry,true);stats.walls++;}}
        const yc=W(0,-hd-Y/2),yard={cx:yc[0],cz:yc[1],rx:U,rz:Y/2,c:Math.cos(ry),s:Math.sin(ry),yard:true};claims.push(yard);turfB.push(yard);
        if(live&&!shut&&!mine){const pool=isle==='mark'?['woodpile','woodpile','washing','beds','butt','tree:birch','logs']:isle==='aurenne'?['jars','tree:lemon','washing','beds','tree:olive','tree:cypress','bench']:['washing','peat','woodpile','beds','butt','coop','tree:apple'];
          const n=1+(Y>=3.4?1:0)+(rich&&Y>=4.2?1:0);const tried=new Set();
          for(let k=0;k<n+2&&tried.size<n+2;k++){const pick=pool[Math.floor(r()*pool.length)];if(tried.has(pick))continue;tried.add(pick);
            const back=-hd-Y+.55,mid=-hd-Y/2;let u,v,R,iry=ry;
            if(pick==='washing'){u=0;v=mid;R=.3;iry=ry+Math.PI/2*0;}else if(pick.startsWith('tree')){u=(r()<.5?-1:1)*(U-1.1);v=-hd-Y+1.2;R=.6;}else if(pick==='beds'){u=(r()<.5?-1:1)*(U*.45);v=mid+.2;R=.4;}
            else{u=(r()-.5)*(U-.8)*2;v=back+(pick==='butt'||pick==='coop'?.2:0);R=.5;}
            const [x,z]=W(u,v),fr=TDR_R[pick]||0;if(!ok(x,z,fr?.5:.2,!fr,yard,fr||undefined))continue;const y=worldH(x,z); /* a stack against the yard's own wall: its reach less the wall's side */
            if(pick.startsWith('tree:')){if(!ok(x,z,.4,false,yard))continue;const t=TDR_PIECE.tree(D,P,r,x,y,z,pick.slice(5));solid(x,z,t.r,t.r,0);stats.items++;}
            else{const b=TDR_PIECE[pick](D,P,r,x,y,z,iry);if(b&&b.rx!=null&&pick!=='washing')solid(x,z,b.rx,b.rz,iry);stats.items++;}}}}
      /* the frontage: a wall (a gate in it where the gap is wide) from the front corner to the next house along the row, set back half a metre */
      if(!o.noLink){const A=W(hw+.3,hd-.55);let t=0;for(let k=.4;k<=9;k+=.4){if(inBld(A[0]+rx_*k,A[1]+rz_*k,0)){t=k;break;}}
        if(t>4.2){const okB=(x,z)=>ok(x,z,.3,false,B),E=(k)=>[A[0]+rx_*k,A[1]+rz_*k],parts=[[0,t/2-1],[t/2+1,t-.1]];{const [gx,gz]=E(t/2);discs.push([gx,gz,1.7]);} /* a narrower gap is left open: it is a way through (the watch's beat went by one, S2670) */
          for(const [k0,k1] of parts){const [a,b]=E(k0),[c2,d2]=E(k1);for(const R of tdrBound(D,P,r,kind,a,b,c2,d2,okB)){solid(R.x,R.z,R.w/2,R.len/2,R.ry,true);stats.walls++;stats.links=(stats.links||0)+1;}}}}
      /* the doorstep: four flags before the door, 1.5 m across and 1.05 m out */
      if(live){const fs=tdrStyle(isle,'flag'),FA=D.list('g',h.doorX,h.doorZ),Q=(u,v)=>{const [x,z]=W(u,v);return [x,tdrH(x,z)+fs.y,z];},um=ud+(r()-.5)*.2;{const QS=[Q(ud-.75,hd+.1),Q(ud+.75,hd+.1),Q(ud+.75,hd+1.15),Q(ud-.75,hd+1.15)];tdrJoint(FA,QS,fs);tdrJoint(D.list('gc',h.doorX,h.doorZ),QS,Object.assign({},fs,{lo:(fs.hi+fs.lo)/2/.85,moss:0}));}for(const [u0,u1] of [[ud-.75,um],[um,ud+.75]])for(const [v0,v1] of [[hd+.1,hd+.62],[hd+.62,hd+1.15]])tdrCell(FA,[Q(u0,v0),Q(u1,v0),Q(u1,v1),Q(u0,v1)],fs,r,0);}
      if(!live)continue;
      /* against the walls: greenery up a side wall or a front corner; flowers along the front, clear of the door by 1.4 m; a bench by it */
      const flw=P.flower[Math.floor(r()*P.flower.length)];
      for(const sd of [-1,1]){if(r()<(isle==='mark'?.2:.55)){const v=(r()-.3)*hd,[x,z]=W(sd*(hw+.32),v);if(ok(x,z,.15,true,B)){const y=worldH(x,z),H=1.6+r()*1.6,col=isle==='aurenne'&&r()<.6?P.flower[0]:P.ivy;
          for(let k=0;k<5;k++){const [a,b]=W(sd*(hw+.22),v+(r()-.5)*1.4);D.put('hi',tdrGeos().blob,tdrCol(k%2&&col!==P.ivy?P.leaf:col,r,.25),a,y+.3+k/5*H,b,.2,.5+r()*.3,.55+r()*.3,ry);}}}}
      if(!shut){for(const sd of [-1,1]){const ua=ud+sd*1.45,ub=sd*(hw-.3);if(sd*(ub-ua)<.5)continue;for(let u=ua;sd*(ub-u)>0;u+=sd*(.7+r()*.4)){const [x,z]=W(u,hd+.35);if(!ok(x,z,.1,true,B))continue;
          if(isle==='aurenne'&&r()<.6)TDR_PIECE.pots(D,P,r,x,worldH(x,z),z);else if(r()<.75)TDR_PIECE.shrub(D,P,r,x,worldH(x,z),z,r()<(isle==='mark'?.3:.7)?flw:null);}}
        if(h.type==='home'&&r()<.45){const sd=r()<.5?-1:1,[x,z]=W(ud+sd*2.1,hd+.35);if(ok(x,z,.2,true,B)){TDR_PIECE.bench(D,P,r,x,worldH(x,z),z,ry);stats.items++;}}
        r();r();} /* (the water butt at the front corner pocketed a guard against the frontage wall; the yard keeps its own) */
      /* the trade on the shop's front, a metre or two to the door's side */
      if(h.type!=='home'&&!shut){const T={misc:['crates','cart','sacks'],inn:['barrels','table','cart'],weapon:['grindstone','trough','barrels'],forge:['grindstone','trough'],armor:['crates','grindstone'],potion:['pots','beds','crates'],shipwright:['logs','barrels','crates'],barber:['bench','pots']}[h.type]||['crates','barrels'];
        let k=0;for(const sd of [1,-1])for(const off of [3.3,4.6]){if(k>=T.length)break;const nm=T[k],[x,z]=W(ud+sd*off,hd+(nm==='cart'?1.6:nm==='table'?1.3:.6));const iry=nm==='cart'?ry+Math.PI/2:ry;
          if(nm==='pots'||nm==='bench'||nm==='sacks'){if(softItem(nm,r,x,z,iry,.4))k++;}else if(item(nm,r,x,z,iry,nm==='cart'?1.2:.7,nm==='cart'?(h.type==='inn'?'barrels':'sacks'):undefined))k++;}}}
    lap('houses');yield;
    /* ── the streets' clutter: a cart, barrels, a trough, hay, by prosperity, on the verge of the streets (S.paths 2 m wide and over) ── */
    if(live){const r=seededRng(site.id,'dress:streets'),odds=.14+.22*pros/100;let i=0;
      for(const p of S.paths||[]){if(!p||(p.w||0)<2)continue;for(let k=0;k<p.pts.length-1;k++){const a=p.pts[k],b=p.pts[k+1],L=Math.hypot(b.x-a.x,b.z-a.z);if(L<4)continue;const ux=(b.x-a.x)/L,uz=(b.z-a.z)/L;
          for(let t=2+r()*5;t<L-2;t+=6+r()*6){i++;if(r()>odds)continue;const sd=r()<.5?-1:1,off=p.w/2+1.25,x=a.x+ux*t-uz*sd*off,z=a.z+uz*t+ux*sd*off,ry=Math.atan2(ux,uz);
            const pool=isle==='aurenne'?['cart','jars','barrels','crates','bench']:isle==='mark'?['cart','logs','barrels','trough','crates']:['cart','barrels','trough','crates','bench','cart'];const nm=pool[Math.floor(r()*pool.length)];
            const R=nm==='cart'||nm==='logs'?1.3:.75;if(nm==='bench'){if(softItem('bench',r,x,z,ry,.5))stats.street++;}else if(item(nm,r,x,z,ry,R,nm==='cart'?(isle==='gatelands'&&r()<.5?'hay':r()<.5?'barrels':'sacks'):undefined))stats.street++;}}}}
    lap('streets');
    /* ── the lawns: walled plots tiled into the free ground behind and between the houses, squared to the streets: a kitchen garden, an orchard,
       a work yard with a shed, a paddock with a rick; each walled as the island walls, its gate toward the town's middle ── */
    if(live){const r=seededRng(site.id,'dress:infill');let ta=0,best=0;for(const p of S.paths||[])if(p&&(p.w||0)>=2&&p.pts&&p.pts.length>1){const a=p.pts[0],b=p.pts[p.pts.length-1],L=Math.hypot(b.x-a.x,b.z-a.z);if(L>best){best=L;ta=Math.atan2(b.x-a.x,b.z-a.z);}}
      const cand=[],gd=2.5,c0=Math.cos(ta),s0=Math.sin(ta),r0=town?16:10;
      for(let gu=-inner;gu<=inner;gu+=gd){if(gu>-inner&&Math.round((gu+inner)/gd)%8===0)yield;for(let gv=-inner;gv<=inner;gv+=gd){const x=cx+gu*c0+gv*s0,z=cz-gu*s0+gv*c0,dc=Math.hypot(x-cx,z-cz);if(dc>inner-3||dc<r0)continue;if(ok(x,z,.5,true))cand.push([x,z,r()]);}}
      cand.sort((a,b)=>a[2]-b[2]);const cap=Math.max(4,Math.round(houses.length*(town?.7:.5)));
      const pool=isle==='mark'?['yard','yard','garden','grove','paddock']:isle==='aurenne'?['court','court','orchard','garden','cypress']:['garden','garden','orchard','yard','paddock'];
      const wk=isle==='mark'?'skigard':isle==='aurenne'?'plaster':null;
      let cn=0;for(const [x,z] of cand){if(stats.infill>=cap)break;if(++cn%30===0)yield;let fit=null;
        for(const [w,d] of [[8.5,6.5],[6.5,5],[5,4]]){for(const turn of [0,1]){const ry=ta+turn*Math.PI/2,c2=Math.cos(ry),s2=Math.sin(ry),hw=(turn?d:w)/2,hd=(turn?w:d)/2;let good=true;
            const pts=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd],[0,0]];for(let u=-hw;u<=hw+.01;u+=Math.max(.8,hw/4))for(let v=-hd;v<=hd+.01;v+=Math.max(.8,hd/3))pts.push([u,v]);
            for(const [u,v] of pts){const edge=Math.abs(u)>hw-.1||Math.abs(v)>hd-.1;if(!ok(x+u*c2+v*s2,z-u*s2+v*c2,edge?.4:.25,!edge)){good=false;break;}}
            if(good){fit={ry,c2,s2,hw,hd};break;}}if(fit)break;}
        if(!fit)continue;const {ry,c2,s2,hw,hd}=fit,Wp=(u,v)=>[x+u*c2+v*s2,z-u*s2+v*c2],claim={cx:x,cz:z,rx:hw+.3,rz:hd+.3,c:c2,s:s2};
        const type=pool[Math.floor(r()*pool.length)],kind=wk||(type==='paddock'||type==='orchard'||r()<.45?'hedge':'stone'),okB=(px_,pz_)=>ok(px_,pz_,.3,false,claim);
        /* the gate: on the side facing the middle */
        const lx=(cx-x)*c2-(cz-z)*s2,lz=(cx-x)*s2+(cz-z)*c2;let gz=Math.abs(lz)/hd>Math.abs(lx)/hw,gs=gz?Math.sign(lz)||1:Math.sign(lx)||1;
        {const outside=(gzz,gss)=>{const [ox,oz]=gzz?Wp(0,gss*(hd+1.4)):Wp(gss*(hw+1.4),0);return ok(ox,oz,.45,true)&&!inBld(ox,oz,.3);};const tries=[[gz,gs],[gz,-gs],[!gz,1],[!gz,-1]];let got=null;for(const [a1,b1] of tries)if(outside(a1,b1)){got=[a1,b1];break;}if(!got)continue;gz=got[0];gs=got[1];} /* the gate where open ground is outside it, else no plot */
        const sides=[[-hw,-hd,hw,-hd,'z',-1],[hw,-hd,hw,hd,'x',1],[hw,hd,-hw,hd,'z',1],[-hw,hd,-hw,-hd,'x',-1]];
        for(const [u0,v0,u1,v1,ax,sg] of sides){const gate=(ax==='z')===gz&&sg===gs;if(gate){const [gx_,gz_]=Wp((u0+u1)/2,(v0+v1)/2);discs.push([gx_,gz_,1.8]);}const segs=gate?[[u0,v0,(u0+u1)/2-(u1>u0?1:-1),(v0+v1)/2-(v1>v0?1:-1)],[(u0+u1)/2+(u1>u0?1:-1),(v0+v1)/2+(v1>v0?1:-1),u1,v1]]:[[u0,v0,u1,v1]];
          for(const [a0,b0,a1,b1] of segs){const [p0,q0]=Wp(a0,b0),[p1,q1]=Wp(a1,b1);for(const R of tdrBound(D,P,r,kind,p0,q0,p1,q1,okB)){solid(R.x,R.z,R.w/2,R.len/2,R.ry,true);stats.walls++;}}}
        claims.push(claim);if(type==='garden'||type==='yard'||type==='court')turfB.push(claim);const y=worldH(x,z),tryAt=(u,v,R)=>{const [px_,pz_]=Wp(u,v);return ok(px_,pz_,R,true,claim)?[px_,pz_]:null;};
        const put=(name,u,v,R,iry,a1)=>{const solidP=!!TDR_R[name],at=solidP?(()=>{const [px_,pz_]=Wp(u,v);return ok(px_,pz_,R,false,claim,TDR_R[name])?[px_,pz_]:null;})():tryAt(u,v,R);if(!at)return;const b=TDR_PIECE[name](D,P,r,at[0],worldH(at[0],at[1]),at[1],iry==null?ry:iry,a1);if(b&&b.rx!=null)solid(at[0],at[1],b.rx,b.rz,iry==null?ry:iry);stats.items++;};
        const tree=(u,v,k)=>{const at=tryAt(u,v,.5);if(!at)return;const t=TDR_PIECE.tree(D,P,r,at[0],worldH(at[0],at[1]),at[1],k);solid(at[0],at[1],t.r,t.r,0);stats.items++;};
        if(type==='garden'){for(let v=-hd+1.1;v<hd-.9;v+=2.6)put('beds',-hw*.2,v,.3);if(hw>3)put(isle==='aurenne'?'jars':'butt',hw-.7,-hd+.7,.3);if(r()<.5)put('washing',0,hd-1.2,.3);}
        else if(type==='orchard'||type==='grove'||type==='cypress'){const k=type==='grove'?'birch':type==='cypress'?'cypress':isle==='aurenne'?'lemon':'apple';for(let u=-hw+1.4;u<hw-1;u+=2.8)for(let v=-hd+1.4;v<hd-1;v+=2.8)tree(u+(r()-.5)*.6,v+(r()-.5)*.6,k);}
        else if(type==='yard'){put('shed',-hw+2,-hd+1.7,1.2);put(isle==='mark'?'logs':'woodpile',hw-1.6,-hd+.8,.6);if(r()<.6)put('cart',hw-1.4,hd-1.8,.9,ry+Math.PI/2,r()<.5?'hay':'sacks');}
        else if(type==='court'){tree(0,0,r()<.5?'olive':'lemon');put('jars',-hw+.9,-hd+.6,.3);put('bench',hw-1,0,.3,ry+Math.PI/2);for(const [u,v] of [[-hw+.5,hd-.5],[hw-.5,hd-.5],[hw-.5,-hd+.5]])put('pots',u,v,.15);}
        else{put('rick',-hw*.4,0,1.4);put('trough',hw-1.2,-hd+.7,.5);}
        stats.infill++;}}
    lap('infill');yield;
    /* ── the ground (S2670, Michael's "tone paving down first"): the square laid in rings round the well, small setts on the main streets (those
       through the town's middle; the roads through it are laid so in buildRoadRibbons), worn earth on the side streets, the ring lane and the
       footpaths, and flags at every door (laid with the house, above). A village's square is earth. ── */
    {const r=seededRng(site.id,'dress:ground'),pv=town||site.kind==='garrison',sq0=pv?(site.kind==='city'?15:site.kind==='port'?11:13):7,near3=sol.filter(q=>q.bt&&!q.dress&&q.bt!=='wall').map(q=>Math.hypot(q.cx-cx,q.cz-cz)-Math.max(q.rx,q.rz)).sort((a,b)=>a-b)[2],sq=pv&&near3>0?Math.max(9,Math.min(20,near3+1.5)):sq0; /* the square out to its third-nearest building's frontage */
      const onSol=(x,z)=>!!inBld(x,z,-.1),inPlot=(x,z)=>plots.some(p=>p.type!=='market'&&inR(p,x,z,0));
      const wob=a=>sq*(1+.1*Math.sin(a*3+site.x*.01)+.07*Math.sin(a*7+site.z*.01));
      S.square={x:cx,z:cz,r:sq,paved:!!pv}; /* S2735 — the square's reach kept for the ground underfoot (groundKind, 50-travel.js): wob's own radius */
      /* the square in rings round the well; its edge wanders (wob), goes ragged and mossy over its last 1.6 m, and stops at a building, a plot or a road */
      {const st=pv?tdrStyle(isle,'square'):Object.assign(tdrStyle(isle,'earth'),{y:.075,cl:.9,cw:.9}),A=D.list(pv?'g':'ge',cx,cz),AC=D.list('gc',cx,cz),stC=Object.assign({},st,{lo:(st.hi+st.lo)/2/.85,moss:0}),y0=st.y;
        const skipQ=(x,z,a)=>{if(Math.hypot(x-cx,z-cz)>wob(a))return true;if(onSol(x,z)||inPlot(x,z))return true;const ri=roadInfo(x,z);return !!ri&&ri.d<ROAD_HALF*.85-.05;};
        const H=(x,z)=>[x,tdrH(x,z)+y0,z];
        for(let rr=.9;rr<sq*1.25;){const dr=st.cl*(1+(r()-.5)*.3),n=Math.max(8,Math.round(2*Math.PI*(rr+dr/2)/st.cw)),ph=r()*Math.PI*2;let k0=-1,k1=-1;
          const flushJ=()=>{if(k0<0)return;const b0=ph+k0/n*Math.PI*2,b1=ph+(k1+1)/n*Math.PI*2,Q=[H(cx+Math.cos(b0)*rr,cz+Math.sin(b0)*rr),H(cx+Math.cos(b0)*(rr+dr),cz+Math.sin(b0)*(rr+dr)),H(cx+Math.cos(b1)*(rr+dr),cz+Math.sin(b1)*(rr+dr)),H(cx+Math.cos(b1)*rr,cz+Math.sin(b1)*rr)];if(st.inset){tdrJoint(A,Q,st);tdrJoint(AC,Q,stC);}k0=-1;};
          for(let k=0;k<n;k++){const a0=ph+k/n*Math.PI*2,a1=ph+(k+1)/n*Math.PI*2,am=(a0+a1)/2,rm=rr+dr/2,mx=cx+Math.cos(am)*rm,mz=cz+Math.sin(am)*rm;if(skipQ(mx,mz,am)){flushJ();continue;}
            const e=Math.max(0,Math.min(1,(rm-(wob(am)-1.6))/1.6));if(e>0&&r()<e*.55){flushJ();continue;}if(k0<0)k0=k;k1=k;if(k1-k0>=5)flushJ();
            tdrCell(A,[H(cx+Math.cos(a0)*rr,cz+Math.sin(a0)*rr),H(cx+Math.cos(a0)*(rr+dr),cz+Math.sin(a0)*(rr+dr)),H(cx+Math.cos(a1)*(rr+dr),cz+Math.sin(a1)*(rr+dr)),H(cx+Math.cos(a1)*rr,cz+Math.sin(a1)*rr)],st,r,e);}
          flushJ();rr+=dr;}}
      yield;
      const skipS=(x,z)=>{if(onSol(x,z))return true;if(Math.hypot(x-cx,z-cz)<wob(Math.atan2(z-cz,x-cx))-.2)return true; /* the square is laid over it */const ri=roadInfo(x,z);return !!ri&&ri.d<ROAD_HALF*.85+.1;};
      const mainLine=p=>{if(!pv||(p.w||0)<2.3)return false;const a=p.pts[0],b=p.pts[p.pts.length-1],L=Math.hypot(b.x-a.x,b.z-a.z)||1;return Math.abs((cx-a.x)*(b.z-a.z)-(cz-a.z)*(b.x-a.x))/L<7;};
      const sett=tdrStyle(isle,'sett'),earth=tdrStyle(isle,'earth');stats.mainStreets=0;
      const turf={q:[cx,cz,sq,site.x*.01,site.z*.01],qp:plots.filter(q=>q.type!=='market').map(q=>[q.cx,q.cz,q.rx-.5,q.rz-.5,q.c,q.s]),c:[],s:[],b:turfB.map(q=>[q.cx,q.cz,q.rx+.3,q.rz+.3,q.c,q.s]).concat(plots.filter(q=>q.type==='market').map(q=>[q.cx,q.cz,q.rx+.3,q.rz+.3,q.c,q.s]))};for(const d of doors)turf.c.push([d[0],d[1],1.9]);for(const d of discs)turf.c.push([d[0],d[1],d[2]]);
      const PS=S.paths||[];for(let pi=0;pi<PS.length;pi++){const p=PS[pi];if(pi%10===9)yield;if(!p||!p.pts||p.pts.length<2)continue;const main=mainLine(p),street=(p.w||0)>=2,st=main?sett:earth,Wd=main?2.15:street?p.w/2+.15:(p.w||1.3)/2-.05;if(main)stats.mainStreets++;{const m=Wd+(st.verge||0)+.4;for(let k=0;k<p.pts.length-1;k++)turf.s.push([p.pts[k].x,p.pts[k].z,p.pts[k+1].x,p.pts[k+1].z,m]);}
        for(let k=0;k<p.pts.length-1;k++){const a=p.pts[k],b=p.pts[k+1],L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(L/3));for(let j=0;j<n;j++){const A={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n},Bq={x:a.x+(b.x-a.x)*(j+1)/n,z:a.z+(b.z-a.z)*(j+1)/n};tdrStrip(D,A,Bq,Wd,st,r,occ,skipS,'p'+pi);}}}
      S.turf=turf;} /* S2943 — the dressed town's bare ground (the square out to its wandering edge, less the plots it stops at; the paths and their verges, the doorsteps, the discs, the yards, gardens, courts and the market): the land's grass grows on the rest of its pad (landTurfOk, 89-world-land.js) */
    lap('ground');const F=tdrFinish(D,S,group);try{stats.relaid=tdrRelayRoads(site);}catch(e){}try{stats.regrass=landTurfRelay(site);}catch(e){}lap('finish');S.dress={...stats,...F,ms:Math.round(performance.now()-t0),isle,phase:ms,why,yardWhy};return S.dress;}
  /* a road through a paved town is laid as its streets are (buildRoadRibbons): the town whose inner ring holds (x,z), or null */
  function tdrTownsNear(ox,oz){if(window.OG_LOOK!=='new')return '';const out=[];for(const t of SITES){if(!['town','city','port','garrison'].includes(t.kind)||!(t.pad>0))continue;const dx=Math.max(ox-t.x,0,t.x-(ox+CHUNK)),dz=Math.max(oz-t.z,0,t.z-(oz+CHUNK));if(Math.hypot(dx,dz)<t.pad)out.push(t.id);}return out.join('|');}
  /* a chunk's road laid before its town was known (a far jump streams the chunks first) is laid again once the town is dressed */
  function tdrRelayRoads(site){if(typeof chunks==='undefined'||!['town','city','port','garrison'].includes(site.kind))return 0;let n=0;
    for(const ch of chunks.values()){const ox=ch.cx*CHUNK,oz=ch.cz*CHUNK,dx=Math.max(ox-site.x,0,site.x-(ox+CHUNK)),dz=Math.max(oz-site.z,0,site.z-(oz+CHUNK));if(Math.hypot(dx,dz)>=site.pad)continue;
      const rb=ch.group.children.filter(o=>o.userData.ribbon);if(!rb.length||rb.every(o=>String(o.userData.towns||'').split('|').includes(site.id)))continue;
      for(const o of rb){ch.group.remove(o);if(typeof _ribbons!=='undefined'){const k=_ribbons.indexOf(o.geometry);if(k>=0)_ribbons.splice(k,1);}o.geometry.dispose();}buildRoadRibbons(ch.cx,ch.cz,ch.group);n++;}return n;}
  function tdrTownAt(x,z){if(window.OG_LOOK!=='new')return null;for(const t of SITES){if(!['town','city','port','garrison'].includes(t.kind)||!(t.pad>0))continue;const dx=x-t.x,dz=z-t.z,R=t.pad-6;if(dx*dx+dz*dz<R*R)return t;}return null;}
  // S2128 — the stump a felled tree leaves, the kit's (PKIT.props.stump, 38-kit.js), on the new look: its bark by the tree's species (the pines,
  // the spruces and the snowpine a pine's; a birch a birch's; the rest an oak's), its girth the old stand-in's (the trunk's collider × .55,
  // 0.14 to 0.5 m), the roots and the chips laid on the land. The notch faces the way the tree fell: t.fall where you felled it this visit, else
  // a direction by its id (the trunk is gone by then). -> the Group, named 'stump' as the stand-in, or null on the old look
  function stumpKind(sp){sp=String(sp||'');return /pine|conifer|spruce|fir|larch/.test(sp)?'pine':/birch|aspen/.test(sp)?'birch':'oak';}
  function stumpProp(t){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.stump||!t)return null;
    const R=Math.max(.14,Math.min(.5,(t.r||.3)*.55)),y0=worldH(t.x,t.z),fy=t.fall!=null?t.fall:(()=>{let h=2166136261;for(const c of String(t.id))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296*Math.PI*2;})();
    const ry=fy+Math.PI/2,co=Math.cos(ry),s_=Math.sin(ry),ground=(lx,lz)=>worldH(t.x+lx*co+lz*s_,t.z-lx*s_+lz*co)-y0;
    const K=PKIT.props.stump(stumpKind(t.sp),{r:R,seed:t.id,ground});K.group.position.set(t.x,y0,t.z);K.group.rotation.y=ry;
    K.group.name='stump';K.group.userData.tree=t.id;K.group.userData.kit={kind:stumpKind(t.sp),tris:K.tris,draws:K.draws,r:R,h:K.h};return K.group;}
  // S2519 — rare materials' props on the new look (Michael's A on #1864, as drawn in Session 2500; PKIT.props.crater, .skypine, .sigilstone,
  // 38-kit.js), in place of the systems builder's stand-ins (50-travel.js's starMesh and skyMesh, 68-dungeon-misc.js's gateSigilLay):
  // -> a Group, or null on the old look, where the stand-ins stay.
  function rareKitOn(){return window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&!!(PKIT.props&&PKIT.props.crater);}
  // The fallen star: the crater's ground draped on the terrain's own triangles (meshH, so its edge neither floats nor sinks), lifted 2 cm,
  // the bearing it came from by its id; `left` the lobes of star iron still in it (the vein's count), 0 the torn pit. The land under the
  // bowl is cut away by LAND_HOLES (89-world-land.js) while it is shown. The glint's light is the clock's (starKitGlint).
  function starKitMesh(v,left){if(!rareKitOn()||!v||!v.star)return null;const s=v.star,y0=meshH(s.x,s.z),from=seededRng('starfrom',s.id)()*Math.PI*2,c=new THREE.Color();
    let gr=0,gg=0,gb=0;for(let k=0;k<8;k++){const a=k/8*Math.PI*2,x=s.x+Math.sin(a)*6.6,z=s.z+Math.cos(a)*6.6,h=worldH(x,z);groundColor(x,z,h,slopeNormalY(x,z),c);gr+=c.r/8;gg+=c.g/8;gb+=c.b/8;} /* the land's own colour round its edge */
    const K=PKIT.props.crater({key:s.id,from,left,grass:c.setRGB(gr,gg,gb).getHex(),ground:(x,z)=>meshH(s.x+x,s.z+z)-y0+.02});
    const g=K.group;g.name='fallenStar';g.position.set(s.x,y0,s.z);g.userData.kit={left,tris:K.tris,draws:K.draws,R:K.R,from:K.from,lobes:K.lobes,lump:K.lump};g.userData.glint=K.glint;g.userData.mesh=g;return g;}
  // the crater rebuilt when a lobe is struck out (three times at most): its children swapped, the Group kept, so the vein's record holds it
  function starKitShow(v){const g=v.g,left=Math.max(0,Math.min(3,veinLeft(v)));if(!g||!g.userData.kit||g.userData.kit.left===left)return;
    const n=starKitMesh(v,left);if(!n)return;for(const c of [...g.children]){g.remove(c);c.geometry&&c.geometry.dispose();}for(const c of [...n.children])g.add(c);g.userData.kit=n.userData.kit;g.userData.glint=n.userData.glint;}
  // S2619 — the deep pearl oysters' bed on the new look (Michael's A on #1952, as drawn in Session 2586; PKIT.props.oysters, 38-kit.js), in
  // place of 50-travel.js's five grey stand-ins: the bank draped on the terrain's own triangles (meshH) 2 cm up, the oysters where the game
  // lays them (bed.oy), an oyster opened left open (the bed's record, pearlRec), the bank fading to the sea floor's colour 4 m out as the
  // land's shader shows it under the water.
  // -> a Group, or null on the old look. Rebuilt by pearlKitShow when an oyster is opened or the bed comes back.
  function pearlKitMesh(bed,taken){if(!rareKitOn()||!PKIT.props.oysters||!bed)return null;const y0=meshH(bed.x,bed.z),c=new THREE.Color();
    let gr=0,gg=0,gb=0;for(let k=0;k<8;k++){const a=k/8*Math.PI*2,x=bed.x+Math.sin(a)*4,z=bed.z+Math.cos(a)*4,h=worldH(x,z);groundColor(x,z,h,slopeNormalY(x,z),c);gr+=c.r/8;gg+=c.g/8;gb+=c.b/8;}
    c.setRGB(gr,gg,gb).lerp(new THREE.Color(.16,.34,.36),.7).multiplyScalar(.5); /* as the land's shader shows a bed under 5 m of water: into teal, and its albedo cut (89-world-land.js, landCol) */
    const K=PKIT.props.oysters({key:bed.id,taken:taken|0,sand:c.getHex(),oy:bed.oy.map(o=>({x:o.x-bed.x,z:o.z-bed.z,ry:o.ry})),ground:(x,z)=>meshH(bed.x+x,bed.z+z)-y0+.02});
    const g=K.group;g.name='pearlBed';g.position.set(bed.x,y0,bed.z);g.userData.kit={taken:taken|0,open:K.open,tris:K.tris,draws:K.draws,R:K.R,oysters:K.oysters};return g;}
  function pearlKitShow(bed,taken){const g=bed&&bed.g;if(!g||!g.userData.kit||g.userData.kit.taken===(taken|0))return;
    const n=pearlKitMesh(bed,taken);if(!n)return;for(const c of [...g.children]){g.remove(c);c.geometry&&c.geometry.dispose();}for(const c of [...n.children])g.add(c);g.userData.kit=n.userData.kit;}
  // the land's holes: one a crater shown in a chunk that is in the scene, its rim's radius
  function starKitHoles(){if(typeof LAND_HOLES==='undefined'||typeof STARS_SHOWN==='undefined')return;let i=0;
    for(const v of STARS_SHOWN.values()){if(i>=6)break;const g=v.g;if(!g||!g.userData.kit||!veinLive(v))continue;LAND_HOLES.value[i++].set(v.x,v.z,g.userData.kit.R,1);}
    for(;i<6;i++)LAND_HOLES.value[i].w=0;}
  // S2530 — the blast (the critic's note of 22 Nov: in woodland the crater stood in an unbroken wood, the trees 4.5 m from its middle).
  // Past the trees the crater takes (STAR.r + 1.5, 50-travel.js's starClearTrees), the wood is blown down outward from the star: every
  // tree to STAR_BLAST.all, and past it one in fewer to STAR_BLAST.r, most of them downrange (the side the star was going). Each is
  // snapped, its stump the kit's (falling outward), its trunk the kit's laid on the ground from it, away from the star, the tree's own
  // height × 0.85 as layTrunk's. No record and no deck: the blast is the star's while it lies, and the chunk rebuilds the wood once it is
  // gone. -> the count blown down here.
  const STAR_BLAST={all:9,r:14,scorch:24};
  function starKitBlast(ch,s){if(!rareKitOn()||!ch||!ch.trees||!s)return 0;const from=seededRng('starfrom',s.id)()*Math.PI*2,fx=Math.sin(from),fz=Math.cos(from),r0=(typeof STAR!=='undefined'?STAR.r:3)+1.5;let n=0;
    for(const t of ch.trees){if(t.out)continue;const dx=t.x-s.x,dz=t.z-s.z,d=Math.hypot(dx,dz);if(d<=r0||d>STAR_BLAST.r)continue;
      const ox=dx/d,oz=dz/d,down=Math.max(0,-(ox*fx+oz*fz)),keep=d<=STAR_BLAST.all?1:(1-(d-STAR_BLAST.all)/(STAR_BLAST.r-STAR_BLAST.all))*(.45+.55*down);
      if(seededRng('starblast',s.id+'|'+t.id)()>keep)continue;
      try{const yw=Math.atan2(-ox,-oz);t.fall=yw;treeTakeOut(ch,t);const o=t.out,H=treeHeight(t);
        const k=STUMPS.findIndex(q=>q.t===t);if(k>=0)STUMPS.splice(k,1); /* the stump treeTakeOut laid (the kit's, falling by t.fall) stays; out of STUMPS, as no felling's */
        const g=new THREE.Group();g.name='starBlast';
        const L=Math.max(4,Math.min(18,H*.85)),R=Math.max(.25,.9*Math.max(.14,Math.min(.5,t.r*.55))),x0=t.x+ox*.3,z0=t.z+oz*.3,h0=worldH(x0,z0),h1=worldH(x0+ox*L,z0+oz*L);
        const K=PKIT.props.trunk(L,R,t.id);K.group.position.set(x0,h0+R*.8,z0);K.group.rotation.set(-Math.atan2(h1-h0,L),Math.atan2(ox,oz),0,'YXZ');g.add(K.group);
        ch.group.add(g);o.blast=g;o.star=1;n++;}catch(e){}}
    starKitScorch(ch,s,fx,fz);
    return n;}
  // S2599 — the ring left standing (the critic's 23 Nov: past 9 m the wood stood whole, upright and green, so the bowl read as a glade with
  // logs in it). Every tree still up out to STAR_BLAST.scorch leans away from the star and its crown is scorched toward the burn's brown:
  // at 9 m up to 16° and 0.92 of the way to SCORCH_C, both falling in a line to nothing at 24 m, by 0.8 uprange and 1.1 downrange (the
  // blow-down's own bearing), each tree ±20 % by its id. Its own instance's matrix and colour, once (t.scorch holds the star's id); the
  // chunk built again after the star is gone stands as before.
  const SCORCH_C=new THREE.Color(.6,.3,.15); /* a multiplier on the leaf card's green: a crown killed by heat goes rust-brown, as a burnt conifer's needles do */
  function starKitScorch(ch,s,fx,fz){const m=new THREE.Matrix4(),L=new THREE.Matrix4(),p=new THREE.Vector3(),ax=new THREE.Vector3(),c=new THREE.Color(),R0=STAR_BLAST.all,R1=STAR_BLAST.scorch;let n=0;
    const near=new Map();for(const t of ch.trees)if(!t.out&&t.scorch!==s.id&&Math.hypot(t.x-s.x,t.z-s.z)<=R1)near.set(t.id,t);if(!near.size)return 0;
    for(const o of ch.group.children){const T=o.isInstancedMesh&&o.userData.tids;if(!T)continue;let dirty=0;
      for(let j=0;j<o.count;j++){const t=near.get(T[j]);if(!t||t.scorch===s.id)continue;const dx=t.x-s.x,dz=t.z-s.z,d=Math.hypot(dx,dz);if(d<1)continue;
        const ox=dx/d,oz=dz/d,down=Math.max(0,-(ox*fx+oz*fz)),f=Math.min(1,(R1-Math.max(R0,d))/(R1-R0)*(.8+.3*down)),jit=.8+.4*seededRng('starscorch',s.id+'|'+t.id)();
        o.getMatrixAt(j,m);p.setFromMatrixPosition(m);L.makeRotationAxis(ax.set(oz,0,-ox),.28*f*jit);m.setPosition(0,0,0).premultiply(L).setPosition(p);o.setMatrixAt(j,m);
        if(o.instanceColor){o.getColorAt(j,c);c.lerp(SCORCH_C,Math.min(.92,.95*f*jit));o.setColorAt(j,c);}
        t.scorch=s.id;dirty=1;n++;}
      if(dirty){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}}
    return n;}
  // the flecks of bright metal catch the dark: lit from dusk to dawn (19h to 7h, full from 21h to 5h), within 40 m (faded from 30), read from the clock
  function starKitGlint(){if(typeof STARS_SHOWN==='undefined')return;const h=typeof gameHour==='function'?gameHour():12,night=h>=21||h<5?1:h>=19?(h-19)/2:h<7?(7-h)/2:0;
    const seen=new Set();
    for(const v of STARS_SHOWN.values()){const m=v.g&&v.g.userData.glint;if(!m)continue;const d=Math.hypot(px-v.x,pz-v.z),near=Math.max(0,Math.min(1,(40-d)/10));m.emissiveIntensity=.05+2.55*night*near;
      const k=v.g.userData.kit;if(!k||!k.left||!k.lump||!veinLive(v))continue;const id=v.star?v.star.id:v.id;seen.add(id);
      let L=STAR_GLOW.get(id);if(!L){L=regLight(STAR_GLOW_C,0,STAR_GLOW_R,'starglow');STAR_GLOW.set(id,L);}
      L.position.set(v.g.position.x+k.lump[0],v.g.position.y+k.lump[1]+STAR_GLOW_Y,v.g.position.z+k.lump[2]);L.intensity=STAR_GLOW_I*night*near*k.left/3;}
    for(const [id,L] of STAR_GLOW)if(!seen.has(id)){unregLight(L);STAR_GLOW.delete(id);}}
  // S2601 — the star iron's cold light at night, the prototype's (rare.js's &night: a pale blue point over the lump, "seen from the 40 m it
  // reaches"), which Michael's A on #1864 brought in "as drawn" and the game left out (the critic, s1889: nothing marks it at 21:30). One
  // source in the world's light pool (regLight) a crater shown with iron still in it, faded in by the glint's own night and 40 m, a third
  // dimmer for each lobe struck out. The prototype's 0.9 m and 5 m lit only the bowl, which the rim and the grass hide past 8 m; at 1.4 m
  // and 9 m it reaches the rim and the blow-down's fallen trunks, which can be seen from outside the bowl.
  const STAR_GLOW=new Map(),STAR_GLOW_C=0x9ab8ff,STAR_GLOW_R=9,STAR_GLOW_I=1.6,STAR_GLOW_Y=1.4;
  // The skywood pine: leaning and flagged to the east, as the westerlies leave a summit tree (±23° by its peak); felled, the prototype's stump
  // on the same crown of rock. Its root at the tree record's ground (t.h).
  function skyKitMesh(t,felled){if(!rareKitOn()||!t)return null;const wind=Math.PI/2+(seededRng('skywind',t.id)()-.5)*.8,K=PKIT.props.skypine({key:t.id,wind,felled:!!felled});
    const g=K.group;g.name=felled?'stump':'skywood';g.position.set(t.x,t.h!=null?t.h:worldH(t.x,t.z),t.z);g.userData.tree=t.id;g.userData.kit={tris:K.tris,draws:K.draws,H:K.H,wind:K.wind,pads:K.pads,felled:!!felled};return g;}
  // S2177 — the bank's cut where clay was dug (resources and crafting B's last look piece; Michael's B on #1420): PKIT.props.claycut, 38-kit.js,
  // drawn from the rules' clayCuts() (S2171: the first dig's stand, x and z, and n the clay taken). The cut faces the water: its open side
  // toward the mean of the fresh water found within 3 m of the stand (clayFresh, the rules' own test), else down the slope; its middle
  // 0.4 m from the stand that way while the ground there is dry. Its age is the days since the last dig over the bank's seven (CLAY_DAYS),
  // in five steps, so a cut is rebuilt only when it is dug again or a step passes. Shown within CLAY_CUT_SHOW, checked once a second from
  // the world's tick; the grass blades of its chunk inside it are laid flat. New look only; nothing is solid. CLAY_CUTS: key -> entry.
  const CLAY_CUT_SHOW=90,CLAY_CUTS=new Map();let _clayCutT=0;
  function clayCutFace(x,z){let sx=0,sz=0,k=0;
    for(let r=.5;r<=3;r+=.5)for(let a=0;a<16;a++){const c=Math.cos(a*Math.PI/8),s_=Math.sin(a*Math.PI/8);if(typeof clayFresh==='function'&&clayFresh(x+c*r,z+s_*r)){sx+=c/r;sz+=s_/r;k++;}}
    if(!k||Math.hypot(sx,sz)<1e-6){const e=.6;sx=worldH(x-e,z)-worldH(x+e,z);sz=worldH(x,z-e)-worldH(x,z+e);if(Math.hypot(sx,sz)<1e-6){sx=0;sz=1;}}
    const l=Math.hypot(sx,sz);return {dx:sx/l,dz:sz/l,water:k>0};}
  function clayCutPlace(c){const f=clayCutFace(c.x,c.z);let x=c.x,z=c.z;
    for(const s of [.4,.2])if(worldH(c.x+f.dx*s,c.z+f.dz*s)>=SEA_Y-WATER_DEEP){x=c.x+f.dx*s;z=c.z+f.dz*s;break;}
    return {x,z,ry:Math.atan2(f.dx,f.dz),water:f.water};}
  function clayCutProp(c,age){if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.props||!PKIT.props.claycut)return null;
    const P=clayCutPlace(c),y0=meshH(P.x,P.z),co=Math.cos(P.ry),s_=Math.sin(P.ry),ground=(lx,lz)=>meshH(P.x+lx*co+lz*s_,P.z-lx*s_+lz*co)-y0;
    let island='gatelands';try{const ce=cellOf(P.x,P.z);island=nationKeyOf(ce[0],ce[1]);}catch(e){}
    let turf=0x56703a;try{const t=new THREE.Color();groundColor(P.x,P.z,y0,1,t);turf=t.getHex();}catch(e){}
    const K=PKIT.props.claycut({n:c.n,age,island,turf,key:c.key,ground});K.group.position.set(P.x,y0,P.z);K.group.rotation.y=P.ry;K.group.name='claycut';
    K.group.userData.clay={key:c.key,n:c.n,age,x:P.x,z:P.z,ry:P.ry,island,water:P.water,tris:K.tris,draws:K.draws,w:K.w,l:K.l,d:K.d};return K.group;}
  // the chunk's grass blades whose foot is inside the cut's ellipse (with a hand's room) scaled to nothing; done once per grass mesh
  function clayCutGrass(E){const U=E.g.userData.clay,R=Math.max(U.w,U.l*2)/2+.6,m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
    for(const ch of chunks.values()){const G=ch.landGrass;if(!G||!G.grass)continue;const ox=ch.cx*CHUNK,oz=ch.cz*CHUNK;if(U.x<ox-R||U.x>ox+CHUNK+R||U.z<oz-R||U.z>oz+CHUNK+R)continue;
      if(!G._clayCut)G._clayCut=new Set();if(G._clayCut.has(E.sig))continue;G._clayCut.add(E.sig);let hit=0;
      for(let i=0;i<G.grass.count;i++){G.grass.getMatrixAt(i,m);m.decompose(p,q,s);if(Math.hypot(p.x+ox-U.x,p.z+oz-U.z)<R){s.set(0,0,0);m.compose(p,q,s);G.grass.setMatrixAt(i,m);hit++;}}
      if(hit)G.grass.instanceMatrix.needsUpdate=true;}}
  function clayCutDrop(E){if(E.g.parent)E.g.parent.remove(E.g);E.g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}
  function tickClayCuts(force){if(window.OG_LOOK!=='new'||typeof clayCuts!=='function'||!sc)return;const now=performance.now();if(!force&&now-_clayCutT<1000)return;_clayCutT=now;
    const day=gameMinNow()/1440,W=worldState.clay||{},seen=new Set();
    for(const c of clayCuts()){if(Math.hypot(c.x-px,c.z-pz)>CLAY_CUT_SHOW)continue;const r=W[c.key]||{},age=Math.max(0,Math.min(1,(day-(r.d||0))/CLAY_DAYS));
      const sig=c.n+':'+Math.round(age*4)+':'+c.x+':'+c.z;seen.add(c.key);let E=CLAY_CUTS.get(c.key);
      if(!E||E.sig!==sig){if(E)clayCutDrop(E);let g=null;try{g=clayCutProp(c,Math.round(age*4)/4);}catch(e){console.warn('claycut',e);}
        if(!g){CLAY_CUTS.delete(c.key);continue;}sc.add(g);E={g,sig};CLAY_CUTS.set(c.key,E);}
      clayCutGrass(E);}
    for(const [k,E] of CLAY_CUTS)if(!seen.has(k)){clayCutDrop(E);CLAY_CUTS.delete(k);}}
  function bladeStoneProp(){const r=pRng(0xb1ade5),g=new THREE.Group(),P=[];
    {const s=SK.bumpy(SK.rbox(.95,1.1,.62,.16,3),.045,6,4.2),pa=s.attributes.position;for(let i=0;i<pa.count;i++){const t=(pa.getY(i)+.55)/1.1;pa.setX(i,pa.getX(i)*(1-.16*t));pa.setZ(i,pa.getZ(i)*(1-.12*t));}s.computeVertexNormals();
      P.push({geo:s,color:new THREE.Color(0x77746b),x:0,y:.5,z:0,rz:.04,jitter:.1});}
    for(let k=0;k<9;k++){const a=r()*Math.PI*2,y=.2+r()*.75,d=SK.ball(.05+r()*.06,6,4);P.push({geo:d,color:new THREE.Color(r()<.6?0x9c9a56:0xb4904c),x:Math.sin(a)*.4*(1-.14*y),y,z:Math.cos(a)*.29*(1-.1*y),sx:1,sy:1,sz:.25,ry:a,jitter:.12});}
    P.push({geo:SK.bumpy(SK.ball(.56,10,5,0,Math.PI*2,0,Math.PI/2),.06,7,3),color:new THREE.Color(0x3a5226),x:0,y:-.04,z:0,sy:.24,jitter:.12});
    // the lip: the stone grown up round the blade, a lumpy collar from the top to 9 cm up the blade
    {const c=SK.bumpy(SK.ball(.19,12,7,0,Math.PI*2,0,Math.PI/2),.035,11,7);P.push({geo:c,color:new THREE.Color(0x716e65),x:.02,y:1.0,z:0,sx:1.1,sy:.6,sz:.6,jitter:.1});
      const c2=SK.bumpy(SK.cyl(.03,.075,.12,8),.012,13,2);P.push({geo:c2,color:new THREE.Color(0x6d6a61),x:.02,y:1.1,z:0,sx:1.6,sz:.55,jitter:.1});}
    const sm=new THREE.Mesh(mergeParts(P),VC_MAT);sm.castShadow=true;sm.receiveShadow=true;sm.name='bladeStone';g.add(sm);
    // the slot, end on: the blade's slit with a key's bow at one end and its bit's notch at the other, dark in the lip's top
    const slot=new THREE.Group();slot.name='bladeSlot';slot.visible=false;
    {const sh=new THREE.Shape();sh.moveTo(-.045,-.008);sh.lineTo(.03,-.008);sh.lineTo(.03,-.018);sh.lineTo(.045,-.018);sh.lineTo(.045,.008);sh.lineTo(-.045,.008);sh.lineTo(-.045,-.008);
      const sg=new THREE.ShapeGeometry(sh);sg.rotateX(-Math.PI/2);const ring=new THREE.CircleGeometry(.02,10);ring.rotateX(-Math.PI/2);
      const m=new THREE.MeshBasicMaterial({color:0x0e0b08});const a=new THREE.Mesh(sg,m),b=new THREE.Mesh(ring,m);a.position.set(.02,1.161,0);b.position.set(-.025,1.161,0);slot.add(a,b);}
    g.add(slot);
    // the hilt: iron and leather, as the trial's placeholder had them, its blade running on down into the stone
    const hilt=new THREE.Group();hilt.name='bladeHilt';{const iron=new THREE.MeshLambertMaterial({color:0x6c7078,emissive:0x101216}),leather=new THREE.MeshLambertMaterial({color:0x3a2616});
      const add=(geo,mat,y)=>{const m=new THREE.Mesh(geo,mat);m.position.y=y;m.castShadow=true;hilt.add(m);return m;};
      add(new THREE.BoxGeometry(.055,.24,.012),iron,.12);add(SK.rbox(.3,.035,.05,.012,1),iron,.255);add(SK.cyl(.021,.023,.22,7),leather,.38);add(SK.ball(.038,8,6),iron,.51);}
    hilt.position.set(.02,1.02,0);g.add(hilt);
    return {group:g,hilt,slot};}
  // S1372 — the Noon Ring's cairn (the Makers' trials, §4: "a cairn at the top of the world, and on its top stone a ring of gold in a
  // hollow worn to fit it. A line is cut across the stone, and the cairn's shadow lies on it"). Dry-laid field stones in five courses
  // narrowing upward, the foot course bedded on the ground at (x,z), loose stones fallen at the foot, lichen on the weather side; the
  // top stone a flat slab 1.26 m up (chest high, in reach), with the line cut across it north to south and the hollow worn into it.
  // The ring lies in the hollow, its own mesh so the take can hide it. Built at the origin with the drawn ground (meshH) read round
  // (x,z); returns {group, ring}; ringCairnBuild (87) places it at meshH(x,z). About 2,500 triangles in 4 draws.
  function ringCairnProp(x,z){const r=pRng(0xca1f1e),g=new THREE.Group(),P=[],y0=meshH(x,z),hAt=(lx,lz)=>meshH(x+lx,z+lz)-y0; /* the drawn ground: on a summit the 4 m mesh lies up to a metre under worldH */
    const grey=()=>new THREE.Color().setHSL(.1+r()*.04,.04+r()*.04,.42+r()*.12),stone=(sz,k)=>SK.bumpy(sz<.12?SK.ball(sz,5,3):SK.ball(sz,7,4),sz*.16,5+r()*3,k);
    // the courses: radius, height of the stones' middle, count, size; each a ring of flattish stones, turned by half a stone from the last
    const C=[[.74,.1,9,.3],[.55,.36,8,.26],[.38,.6,6,.22],[.22,.83,5,.18],[.09,1.03,3,.15]];
    C.forEach(([rad,y,n,s],ci)=>{for(let k=0;k<n;k++){const a=(k+(ci%2)*.5)/n*Math.PI*2+(r()-.5)*.3,rr=rad*(.92+r()*.16),lx=Math.sin(a)*rr,lz=Math.cos(a)*rr;
      const yy=ci?y:Math.min(y,hAt(lx,lz)+.06),c=grey();if(ci===0&&r()<.5)c.lerp(new THREE.Color(0x4a5232),.35); /* the foot course damp and greened where it meets the ground */
      P.push({geo:stone(s,k*7+ci),color:c,x:lx,y:yy,z:lz,sx:1.1+r()*.3,sy:.5+r()*.15,sz:.85+r()*.2,ry:a+(r()-.5)*.6,rx:(r()-.5)*.25,rz:(ci?-1:0)*.12*Math.cos(a),jitter:.08});}});
    // chinking: small stones wedged between the courses' faces
    for(let k=0;k<10;k++){const ci=Math.floor(r()*3),a=r()*Math.PI*2,rr=C[ci][0]+.05;P.push({geo:stone(.07+r()*.04,40+k),color:grey().multiplyScalar(.9),x:Math.sin(a)*rr,y:C[ci][1]+.12,z:Math.cos(a)*rr,sy:.6,ry:r()*3,jitter:.1});}
    // fallen at the foot
    for(let k=0;k<7;k++){const a=r()*Math.PI*2,rr=1.0+r()*.55,lx=Math.sin(a)*rr,lz=Math.cos(a)*rr,s=.1+r()*.12;P.push({geo:stone(s,60+k),color:grey(),x:lx,y:hAt(lx,lz)+s*.15,z:lz,sx:1.2,sy:.55,ry:r()*3,rz:(r()-.5)*.4,jitter:.1});}
    // lichen on the weather side (west), pale and ochre
    for(let k=0;k<14;k++){const ci=Math.floor(r()*4),a=-Math.PI/2+(r()-.5)*2.2,rr=C[ci][0]+C[ci][3]*.95,d=SK.ball(.03+r()*.04,5,3);
      P.push({geo:d,color:new THREE.Color(r()<.6?0xa4a25e:0xb8944e),x:Math.sin(a)*rr,y:C[ci][1]+(r()-.3)*.08,z:Math.cos(a)*rr,sx:1,sy:.7,sz:.25,ry:a,jitter:.12});}
    // the top stone: a flat slab, paler than the courses, its top dressed level at 1.26
    {const s=SK.bumpy(SK.rbox(.56,.14,.46,.04,2),.012,7,3),pa=s.attributes.position;for(let i=0;i<pa.count;i++)if(pa.getY(i)>.06)pa.setY(i,.07);s.computeVertexNormals();
      P.push({geo:s,color:new THREE.Color(0x908d84),x:0,y:1.19,z:0,ry:.15,jitter:.06});}
    const sm=new THREE.Mesh(mergeParts(P),VC_MAT);sm.castShadow=true;sm.receiveShadow=true;sm.name='ringCairn';g.add(sm);
    // the line cut across the top stone, north to south, and the hollow worn to the ring's shape where it crosses the middle
    {const m=new THREE.MeshLambertMaterial({color:0x2c2a26,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),cut=new THREE.Group();cut.name='ringCut';
      const ln=new THREE.PlaneGeometry(.012,.42);ln.rotateX(-Math.PI/2);const a=new THREE.Mesh(ln,m);a.position.y=1.262;
      const ho=new THREE.RingGeometry(.03,.078,20);ho.rotateX(-Math.PI/2);const b=new THREE.Mesh(ho,m);b.position.y=1.263;cut.add(a,b);g.add(cut);}
    // the ring, gold, lying in its hollow
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.054,.012,6,20),new THREE.MeshLambertMaterial({color:0xe8c050,emissive:0x3a2a08}));ring.rotation.x=Math.PI/2;ring.position.y=1.268;ring.name='ringBand';g.add(ring);
    return {group:g,ring};}
  // S1598 — the Waylamp (the Makers' trials, the Hearth's row: "An inn lamp of old brass with a horn window. It burns without oil and no
  // weather puts it out"), hung beside its inn's door; until now the sight line spoke of a lamp no one could see. waylampProp(lit): an iron
  // wall bracket, its arm 0.6 m out with a brace under it and a scroll, and from its end on a hook and ring the lantern: a six-sided body of
  // old brass posts round horn panes, a cap and a band above, a base and a drop finial below, 0.7 m from the arm to the finial. The panes
  // are lit horn, unlit by the scene's light, so it burns by day as by night, and a soft halo hangs round it, stronger after dark. Built at
  // the origin, +z out from the wall and y 0 the arm; lit false is the bracket alone, empty, where the lamp was taken down. About 600
  // triangles in 2 draws (3 with the halo).
  let _wlPane=null,_wlHalo=null;
  function waylampProp(lit){const g=new THREE.Group(),P=[],iron=new THREE.Color(0x2c2a27),brass=new THREE.Color(0x8c6c34),dark=new THREE.Color(0x5e4823),ox=.6,lz=ox-.04;
    g.name='waylamp';
    P.push({geo:new THREE.BoxGeometry(.07,.36,.025),color:iron,x:0,y:-.12,z:.0125});
    P.push({geo:new THREE.BoxGeometry(.028,.028,ox),color:iron,x:0,y:0,z:ox/2});
    {const L=Math.hypot(.28,.4);P.push({geo:new THREE.BoxGeometry(.02,.02,L),color:iron,x:0,y:-.14,z:.22,rx:-Math.atan2(.28,.4)});}
    P.push({geo:new THREE.TorusGeometry(.055,.009,5,12,Math.PI*1.5),color:iron,x:0,y:-.06,z:.4,ry:Math.PI/2});
    P.push({geo:new THREE.SphereGeometry(.022,6,4),color:iron,x:0,y:0,z:ox});
    let halo=null;
    if(lit){
      P.push({geo:new THREE.CylinderGeometry(.006,.006,.1,5),color:iron,x:0,y:-.05,z:lz});
      P.push({geo:new THREE.TorusGeometry(.028,.006,5,10),color:dark,x:0,y:-.125,z:lz});
      P.push({geo:new THREE.ConeGeometry(.15,.13,6),color:brass,x:0,y:-.215,z:lz});
      P.push({geo:new THREE.CylinderGeometry(.16,.16,.025,6),color:dark,x:0,y:-.29,z:lz});
      for(let k=0;k<6;k++){const a=k/6*Math.PI*2;P.push({geo:new THREE.CylinderGeometry(.009,.009,.3,4),color:brass,x:Math.sin(a)*.148,y:-.455,z:lz+Math.cos(a)*.148});}
      P.push({geo:new THREE.CylinderGeometry(.16,.15,.035,6),color:dark,x:0,y:-.62,z:lz});
      P.push({geo:new THREE.ConeGeometry(.05,.08,6),color:brass,x:0,y:-.675,z:lz,rx:Math.PI});
      if(!_wlPane)_wlPane=new THREE.MeshBasicMaterial({color:0xffcf78,side:THREE.DoubleSide});
      const pane=new THREE.Mesh(new THREE.CylinderGeometry(.142,.142,.29,6,1,true),_wlPane);pane.position.set(0,-.455,lz);pane.name='waylampHorn';g.add(pane);
      if(!_wlHalo){const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
        gr.addColorStop(0,'rgba(255,214,140,1)');gr.addColorStop(.35,'rgba(255,190,100,.35)');gr.addColorStop(1,'rgba(255,170,80,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
        _wlHalo=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.15});}
      halo=new THREE.Sprite(_wlHalo);halo.scale.set(1.1,1.1,1);halo.position.set(0,-.455,lz);halo.raycast=()=>{};halo.name='waylampHalo';g.add(halo);}
    const m=new THREE.Mesh(mergeParts(P),VC_MAT);m.castShadow=true;m.name='waylampIron';g.add(m);
    return {group:g,halo};}
  // where the bracket goes: beside the inn's street door, where the wall is flat over the plate's height (no window, no string course
  // behind the plate) and nothing stands out 0.3 m under the arm, nor crosses the lantern's room 0.8 m wide (a porch, a sign on its own
  // bracket), found by rays from the street and along the wall at the house as drawn; null until the house is built
  function waylampSpot(h){if(!sc)return null;const nx=-Math.sin(h.exitYaw),nz=-Math.cos(h.exitYaw),tx=nz,tz=-nx,y0=worldH(h.doorX,h.doorZ);
    const objs=[],c=new THREE.Vector3();sc.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.visible||(o.parent&&o.parent.name==='waylamp'))return;const bs=o.geometry&&o.geometry.boundingSphere;
      if(bs){c.copy(bs.center).applyMatrix4(o.matrixWorld);if(Math.hypot(c.x-h.doorX,c.z-h.doorZ)>bs.radius*o.matrixWorld.getMaxScaleOnAxis()+6)return;}objs.push(o);}); /* only what stands near the door */
    const rc=new THREE.Raycaster(),dir=new THREE.Vector3(-nx,0,-nz),o=new THREE.Vector3();rc.far=4.5;
    const hit=(lat,hh)=>{o.set(h.doorX+nx*3+tx*lat,y0+hh,h.doorZ+nz*3+tz*lat);rc.set(o,dir);const H=rc.intersectObjects(objs,false)[0];return H?H.distance-3:null;};
    const flat=[],clear=[-.45,-.7];for(let y=-.32;y<=.081;y+=.08)flat.push(y);
    const along=new THREE.Vector3(tx,0,tz),side=(lat,a,H)=>{for(const out of [.25,.56,.85])for(const y of [-.05,-.3,-.55,-.75]){o.set(h.doorX+nx*(a+out)+tx*(lat-.4),y0+H+y,h.doorZ+nz*(a+out)+tz*(lat-.4));rc.set(o,along);rc.far=.8;if(rc.intersectObjects(objs,false).length){rc.far=4.5;return false;}}rc.far=4.5;return true;};
    for(const H of [3.2,3.05,3.35,2.9,3.5])for(const lat of [1.05,-1.05,1.3,-1.3,.85,-.85,1.6,-1.6]){const a=hit(lat,H);if(a==null||Math.abs(a)>.6)continue;
      if(flat.every(y=>{const b=hit(lat,H+y);return b!=null&&Math.abs(b-a)<.03;})&&clear.every(y=>{const b=hit(lat,H+y);return b==null||b>a-.3;})&&side(lat,a,H))return {x:h.doorX+nx*a+tx*lat,y:y0+H,z:h.doorZ+nz*a+tz*lat,ry:Math.atan2(nx,nz),lat,h:H};}
    return null;}
  // the lamp on the wall (waylampPropTick, from tickWaylamp each second): while it hangs, at lampHome's inn; while it is carried, the
  // bracket stays empty at the first inn of its town; dropped as you leave the town
  let WAYLAMP_PROP=null,_wlTry=0,_wlKey='';
  function waylampPropDrop(){const W=WAYLAMP_PROP;WAYLAMP_PROP=null;if(!W)return;if(W.group.parent)W.group.parent.remove(W.group);W.group.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
  function waylampPropTick(){if(typeof lampHome!=='function'||typeof artifactPlaces!=='function')return;
    let want=null;{const H=lampHome(),P=artifactPlaces().waylamp;if(H&&H.inn)want={site:H.site,inn:H.inn,lit:true};else if(P){const f=lampFirstInn(P.site);if(f)want={site:P.site,inn:f.id,lit:false};}}
    const st=want&&SETTLE.get(want.site),h=st&&st.houses&&st.houses.find(x=>x.id===want.inn);
    if(!h||activeZoneId!=='world'||Math.hypot(px-h.doorX,pz-h.doorZ)>220){waylampPropDrop();return;}
    const key=want.site+'|'+want.inn+'|'+want.lit;
    if(!WAYLAMP_PROP||WAYLAMP_PROP.key!==key||WAYLAMP_PROP.group.parent!==sc){waylampPropDrop();const t=performance.now();if(t<_wlTry&&key===_wlKey)return;const sp=waylampSpot(h);if(!sp){_wlTry=t+5000;_wlKey=key;return;} /* no spot yet: the house not drawn, or no clear wall; try again in 5 s */
      const W=waylampProp(want.lit);W.group.position.set(sp.x,sp.y,sp.z);W.group.rotation.y=sp.ry;sc.add(W.group);WAYLAMP_PROP=Object.assign(W,{key,house:h.id,spot:sp});}
    if(WAYLAMP_PROP.halo)WAYLAMP_PROP.halo.material.opacity=typeof isNight==='function'&&isNight()?.6:.15;}
  // S1600 — magic B's laid things dressed (the systems builder's S1590 left them plain cylinders and a slab). laidDress(L) builds the
  // thing at the origin, y 0 its base, and laidMesh (64-spells.js) places it: the walkable top, its reach and its solid are the rule's
  // and untouched (the pillar's top is L.top, the floe's and the bridge's tops flat at L.top). Each is what the sheet's words say:
  // Cloch's pillar is gate stone, three rough drums of eight sides with a lichened foot and rubble thrown up round it, a cut sigil on
  // the top drum lit amber (a gate's ring and its point, never a cross: the Weaver's sign is not the church's); Sioc's floe a broken ice plate, eleven sides within 0.96–1.06 of its round, a white top cracked, deep blue
  // sides and shards beside it; the frozen wave a deck of blue-green ice with its crest standing frozen along both edges, foam-white,
  // and icicles under it; Séideán's updraft three helical ribbons of wind turning up a 3 m column, a ring of stirred air on the ground
  // and motes carried up (cosmetic, by performance.now(), so a dropped frame changes nothing). One VC_MAT draw each, plus the sigil's
  // or the wind's own; the updraft never answers a ray.
  let _ldSigil=null,_ldWind=null,_ldMote=null;
  function laidDress(L){if(typeof THREE==='undefined'||typeof mergeParts!=='function')return null;
    const g=new THREE.Group(),P=[],C=h=>new THREE.Color(h);let seed=Math.abs(Math.round(L.x*7.3+L.z*3.1))%997+1;const rn=()=>(seed=(seed*16807)%2147483647)/2147483647;
    g.name='laid-'+L.kind;
    if(L.kind==='pillar'){const h=L.top-L.base,r=L.r,dh=h/3;
      for(let k=0;k<3;k++){const rb=r*(1-k*.04),rt=r*(.97-k*.04);
        P.push({geo:new THREE.CylinderGeometry(rt,rb,dh-.012,8),color:C(k===1?0x625c53:0x6d665b),y:k*dh+dh/2-.006+(k===2?.012:0),ry:k*.31+rn()*.2,rx:(rn()-.5)*.04,rz:(rn()-.5)*.04});
        if(k<2)P.push({geo:new THREE.CylinderGeometry(rt*.94,rt*.94,.024,8),color:C(0x3e3a35),y:(k+1)*dh,ry:k*.31});}
      P.push({geo:new THREE.CylinderGeometry(r*1.04,r*1.08,.14,8),color:C(0x4f5a3c),y:.07,ry:.2});
      for(let k=0;k<7;k++){const a=k/7*Math.PI*2+rn()*.5,d=r+.12+rn()*.18,s=.07+rn()*.08;
        P.push({geo:new THREE.DodecahedronGeometry(s,0),color:C(k%2?0x4e4a43:0x5c574e),x:Math.cos(a)*d,y:s*.35,z:Math.sin(a)*d,rx:rn()*3,ry:rn()*3,sy:.7});}
      const m=new THREE.Mesh(mergeParts(P),VC_MAT);m.castShadow=m.receiveShadow=true;g.add(m);
      if(!_ldSigil)_ldSigil=new THREE.MeshBasicMaterial({color:0xffb040});
      const S=[],rr=r*.89+.006,yy=2.5*dh;
      for(let k=0;k<4;k++){const a=k/4*Math.PI*2+.62+Math.PI/8;
        S.push({geo:new THREE.TorusGeometry(.075,.011,4,14),x:Math.sin(a)*rr,y:yy,z:Math.cos(a)*rr,ry:a});
        S.push({geo:new THREE.CircleGeometry(.022,6),x:Math.sin(a)*(rr+.004),y:yy,z:Math.cos(a)*(rr+.004),ry:a});}
      S.forEach(s=>s.color=C(0xffffff));const sg=new THREE.Mesh(mergeParts(S),_ldSigil);sg.name='laid-sigil';g.add(sg);}
    else if(L.kind==='floe'){const h=L.top-L.base,r=L.r,sh=new THREE.Shape(),N=11;
      for(let k=0;k<N;k++){const a=k/N*Math.PI*2+rn()*.25,d=r*(.96+rn()*.1);k?sh.lineTo(Math.cos(a)*d,Math.sin(a)*d):sh.moveTo(Math.cos(a)*d,Math.sin(a)*d);}
      const side=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false});side.rotateX(-Math.PI/2);
      const top=new THREE.ShapeGeometry(sh);top.rotateX(-Math.PI/2);
      P.push({geo:side,color:C(0x4f86a0)},{geo:top,color:C(0xb4cfdb),y:h+.003});
      for(let k=0;k<4;k++){const a=rn()*Math.PI*2,l=r*(.5+rn()*.4);P.push({geo:new THREE.BoxGeometry(l,.004,.025),color:C(0x6f9cb0),x:Math.cos(a)*l*.45,y:h+.006,z:-Math.sin(a)*l*.45,ry:a});}
      for(let k=0;k<4;k++){const a=rn()*Math.PI*2,d=r+.2+rn()*.5,s=.1+rn()*.12;P.push({geo:new THREE.DodecahedronGeometry(s,0),color:C(0x9fc0ce),x:Math.cos(a)*d,y:h-.12,z:Math.sin(a)*d,sy:.45,ry:rn()*3});}
      const m=new THREE.Mesh(mergeParts(P),VC_MAT);m.receiveShadow=true;g.add(m);}
    else if(L.kind==='bridge'){const h=L.top-L.base,w=L.hw*2,l=L.hl*2,n=Math.max(4,Math.round(l/.5));
      P.push({geo:new THREE.BoxGeometry(w,h,l),color:C(0x4a8aa2),y:h/2});
      P.push({geo:new THREE.BoxGeometry(w-.06,.006,l-.06),color:C(0x9cc6d4),y:h+.003});
      for(const sd of [-1,1])for(let k=0;k<n;k++){const zz=-l/2+(k+.3+rn()*.4)*l/n,cr=.08+rn()*.3,wd=.12+rn()*.1;
        P.push({geo:new THREE.CylinderGeometry(wd*.4,wd,cr+.12,5),color:C(0x6aa6bc),x:sd*(L.hw+.04),y:h+cr/2-.06,z:zz,rz:-sd*(.35+rn()*.4),ry:rn()*3,sz:1.6+rn()});
        P.push({geo:new THREE.DodecahedronGeometry(.05+cr*.25,0),color:C(0xc6dde6),x:sd*(L.hw+.08+cr*.35),y:h+cr*.9,z:zz,sy:.6,ry:rn()*3});
        if(rn()<.7)P.push({geo:new THREE.ConeGeometry(.035+rn()*.03,.18+rn()*.3,5),color:C(0x86b8ca),x:sd*(L.hw-.1-rn()*.5),y:-.12,z:zz+rn()*.3,rx:Math.PI});}
      const m=new THREE.Mesh(mergeParts(P),VC_MAT);m.castShadow=m.receiveShadow=true;g.add(m);}
    else if(L.kind==='updraft'){const r=L.r,H=3,seg=40;
      if(!_ldWind)_ldWind=new THREE.MeshBasicMaterial({color:0xd8f0f6,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
      const pos=[],idx=[];let b=0;
      for(let s=0;s<3;s++){for(let i=0;i<=seg;i++){const t=i/seg,a=s/3*Math.PI*2+t*Math.PI*3,rad=r*(.92-.32*t),y=t*H,hw=.05+.05*Math.sin(t*Math.PI);
          pos.push(Math.cos(a)*rad,y-hw,Math.sin(a)*rad,Math.cos(a)*rad,y+hw,Math.sin(a)*rad);
          if(i<seg)idx.push(b+i*2,b+i*2+1,b+i*2+2,b+i*2+1,b+i*2+3,b+i*2+2);}b+=(seg+1)*2;}
      const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setIndex(idx);
      const rib=new THREE.Mesh(rg,_ldWind);rib.name='laid-wind';
      const ring=new THREE.Mesh(new THREE.RingGeometry(r*.55,r,24,1),_ldWind);ring.rotation.x=-Math.PI/2;ring.position.y=.03;
      if(!_ldMote)_ldMote=new THREE.PointsMaterial({color:0xeef8fa,size:.05,transparent:true,opacity:.7,depthWrite:false});
      const M=24,mp=new Float32Array(M*3),ph=[];for(let i=0;i<M;i++)ph.push([rn()*Math.PI*2,rn(),.3+rn()*.6]);
      const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));const pts=new THREE.Points(mg,_ldMote);pts.frustumCulled=false;
      rib.onBeforeRender=()=>{const t=performance.now()/1000;rib.rotation.y=-t*1.6;ring.rotation.z=t*.9;
        for(let i=0;i<M;i++){const p=ph[i],u=(p[1]+t*.45)%1,a=p[0]+t*2.2+u*4;mp[i*3]=Math.cos(a)*r*p[2];mp[i*3+1]=u*H;mp[i*3+2]=Math.sin(a)*r*p[2];}
        mg.attributes.position.needsUpdate=true;};
      [rib,ring,pts].forEach(o=>{o.raycast=()=>{};g.add(o);});}
    else return null;
    return g;}
  // S1609 — magic B's held cone dressed (the systems builder's S1601 drew it as one open cone at 0.16, the word's glow colour).
  // heldDress(H,R,rad) builds it with its point at the origin and its mouth R along −z, rad across, and heldMesh (64-spells.js)
  // carries it at your chest each frame; the reach, the 60° and every tick are the rule's and untouched. What pours is the word's
  // own: Caor a stream of flame, gold at the hand going to red and out at the mouth; Sioc a breath of frost, pale blue, slower, with
  // flakes turning in it; Séideán a gale, near-white streaks running out along the cone. Each is two shells (an outer sheath and a
  // narrower core) under additive blending, faded by vertex colour (dark at the point and at the mouth, so the cone has no rim) and streaked round its circle into tongues (five for flame, three for frost, seven for the gale), by
  // its face's turn from the eye (so the shells' edges, where the layers stack, do not burn white) and by its distance from the eye
  // under 2.2 m (the point sits 0.55 m under your eye, and first person would be washed out); plus 48 motes (embers, flakes, grit) carried out along it. All cosmetic, by performance.now(),
  // so a dropped frame changes nothing. Three draws; it never answers a ray and casts no shadow.
  const HELD_LOOK={
    caor:{near:[1,.82,.38],mid:[1,.46,.1],far:[.55,.08,.02],core:[1,.95,.7],mote:[1,.7,.25],spin:2.4,flow:1.25,flick:.18,motes:'ember',tongues:5},
    sioc:{near:[.75,.9,1],mid:[.45,.68,.9],far:[.16,.26,.4],core:[.92,.97,1],mote:[.95,.98,1],spin:.7,flow:.55,flick:.06,motes:'flake',tongues:3},
    sideen:{near:[.85,.92,.9],mid:[.6,.7,.7],far:[.2,.24,.24],core:[.95,1,.98],mote:[.85,.9,.85],spin:4,flow:1.9,flick:.1,motes:'grit',tongues:7}};
  let _hdMat=null,_hdPts=null;
  function heldShell(R,rad,tw,ang,look,core){const seg=core?10:14,ring=18,pos=[],col=[],idx=[];
    for(let i=0;i<=ring;i++){const t=i/ring,z=-t*R;
      const ramp=Math.min(1,t/.16)*Math.pow(1-t,.7)*(core?1.15:1),c=core?look.core:(t<.45?look.near.map((v,k)=>v+(look.mid[k]-v)*t/.45):look.mid.map((v,k)=>v+(look.far[k]-v)*(t-.45)/.55));
      for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2+t*tw,w=1+Math.sin(a*3+t*7)*.06,r=t*rad*w*(core?.45:1);
        pos.push(Math.cos(a)*r,Math.sin(a)*r,z);const st=Math.max(0,Math.sin(a*look.tongues+t*9)*.6+Math.sin(a*(look.tongues+3)-t*5)*.4),k=ramp*(core?.38:.55)*(.25+.75*st);col.push(c[0]*k,c[1]*k,c[2]*k);
        if(i<ring&&j<seg){const p=i*(seg+1)+j;idx.push(p,p+seg+1,p+1,p+1,p+seg+1,p+seg+2);}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.rotateZ(ang);return g;}
  function heldDress(H,R,rad){if(typeof THREE==='undefined')return null;
    const look=HELD_LOOK[H.word]||HELD_LOOK.sideen,g=new THREE.Group();g.name='held-'+H.word;
    if(!_hdMat)_hdMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,
      vertexShader:'attribute vec3 color;varying vec3 vC;varying vec3 vN;varying vec3 vP;void main(){vC=color;vN=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.);vP=mv.xyz;gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying vec3 vC;varying vec3 vN;varying vec3 vP;void main(){float d=length(vP),k=abs(dot(normalize(vN),vP/d));k=smoothstep(0.,.55,k)*smoothstep(.7,2.2,d);gl_FragColor=vec4(vC*k,1.);}'});
    if(!_hdPts){const cv=document.createElement('canvas');cv.width=cv.height=32;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(16,16,0,16,16,16);
      gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gr;cx.fillRect(0,0,32,32);
      _hdPts=new THREE.PointsMaterial({vertexColors:true,size:.07,map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});}
    const sheath=new THREE.Mesh(heldShell(R,rad,look.spin*.9,0,look,false),_hdMat),core=new THREE.Mesh(heldShell(R*.7,rad,-look.spin*1.3,1,look,true),_hdMat);
    sheath.name='held-sheath';core.name='held-core';sheath.frustumCulled=false;
    const M=48,mp=new Float32Array(M*3),mc=new Float32Array(M*3),ph=[];let seed=7;const rn=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let i=0;i<M;i++)ph.push([rn()*Math.PI*2,rn(),.25+rn()*.75,.7+rn()*.6]);
    const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));mg.setAttribute('color',new THREE.BufferAttribute(mc,3));
    const pts=new THREE.Points(mg,_hdPts);pts.name='held-motes';pts.frustumCulled=false;
    const t0=performance.now()/1000;
    sheath.onBeforeRender=()=>{const t=performance.now()/1000-t0,on=Math.min(1,t/.2);
      sheath.rotation.z=t*look.spin;core.rotation.z=-t*look.spin*1.4;
      const f=1+Math.sin(t*23)*look.flick*.5+Math.sin(t*37)*look.flick*.3;sheath.scale.set(f*on,f*on,on);core.scale.set(on/f,on/f,on);
      for(let i=0;i<M;i++){const p=ph[i],u=(p[1]+t*look.flow*p[3]/R*3)%1,a=p[0]+t*look.spin*(look.motes==='flake'?.4:1)+u*2,r=u*rad*p[2]*.9*on,
          k=Math.min(1,u/.12)*(1-u)*(look.motes==='ember'&&u>.6?(1-u)*2.5:1);
        mp[i*3]=Math.cos(a)*r;mp[i*3+1]=Math.sin(a)*r+(look.motes==='ember'?u*u*.5:look.motes==='flake'?-u*u*.3:0);mp[i*3+2]=-u*R*on;
        mc[i*3]=look.mote[0]*k;mc[i*3+1]=look.mote[1]*k;mc[i*3+2]=look.mote[2]*k;}
      mg.attributes.position.needsUpdate=true;mg.attributes.color.needsUpdate=true;};
    [sheath,core,pts].forEach(o=>{o.raycast=()=>{};o.castShadow=false;g.add(o);});
    return g;}
  // ═══ WONDERS (Session 1614; backlog L5, "Strange places", OG-106; Michael's C on #898: quiet by day, awake 20h to 5h) ═══
  // The Mark's wonder, the Skyfall Fields (the kit's PKIT.wonders.skyfall, from the concept artist's wonders.js), on the new look only.
  // Its place is one snow valley in the Mark, the same for every load of a seed: on a 100 m grid over the Mark's land cells (getCell,
  // all of them, never what is loaded), a point 22 m over the snow line (where the snow lies whole) and one of four headings, whose field (300 m along it, 130 across)
  // falls no more than 30 m from its highest point to its lowest, kept 260 m clear of every site's pad, 250 m of every door and 180 m of
  // every road's line, with no river or lake in it. The flattest wins, with a little credit for sides that rise 160 m out (the Mark has
  // no flat-floored dale that size: on seed 1 the flattest one with walls falls 46 m, so the field may lie on a high shelf).
  // Stones are cosmetic; the place is the seed's.
  // When it stands (within 1.6 km, in the open world) every stone has a stamp that only clears the scatter under it (noFlat: the
  // ground is not flattened), the walls' standing courses are solids, and from 20h to 5h the stones drift and the seams burn.
  const WONDERS={skyfall:{site:undefined,W:null,stamps:null,sol:[]},orrery:{site:undefined,W:null,stamps:null,sol:[],plats:[]},lough:{site:undefined,W:null,stamps:null,sol:[],plats:[]},ring:{site:undefined,W:null,stamps:null,sol:[],plats:[]},northlight:{site:undefined,W:null,stamps:null,sol:[],plats:[]},spires:{site:undefined,W:null,stamps:null,sol:[],plats:[]},scarred:{site:undefined,W:null,stamps:null,sol:[],plats:[]},isles:{site:undefined,W:null,sol:[],plats:[]},aqueducts:{site:undefined,W:null,stamp:null,stamps:null,sol:[],plats:[]},frostborn:{site:undefined,W:null,stamp:null,stamps:null,land:null,sol:[],plats:[]},stormwatch:{site:undefined,W:null,stamp:null,stamps:null,sol:[],plats:[]},ridge:{site:undefined,W:null,stamps:null,sol:[]},fens:{site:undefined,W:null,stamps:null,stamp:null,land:null,sol:[],plats:[]},veilwood:{site:undefined,W:null,stamps:null,stamp:null,land:null,sol:[],light:null},near:1600,_t:0};
  // S2574 — Michael's A on #1892: the Frostborn Vault takes the Fields' fell and the Fields move. skyfallFell() is the search as it was
  // (the fell the Fields would take alone, cached): the Northlight Altar keeps 1.2 km off it as before, so the Altar stands where it stood.
  // The vault's search leaves the Fields out; then the Fields' own search (wonderSkyfallSite) keeps the field's middle 450 m clear of the
  // vault's ground (its box, as the vault keeps the others 300 m clear, plus half the field) and 1.2 km off the Altar, as the Altar was of them.
  function skyfallFell(){const S=WONDERS.skyfall;if(S.fell===undefined)S.fell=skyfallSearch(null);return S.fell;}
  function wonderSkyfallSite(){const S=WONDERS.skyfall;if(S.site!==undefined)return S.site;S.site=null;
    const fb=typeof wonderFrostSite==='function'?wonderFrostSite():null,nl=typeof wonderNorthSite==='function'?wonderNorthSite():null;
    let fbIn=null;if(fb&&typeof PKIT!=="undefined"&&PKIT.wonders&&PKIT.wonders.frostbornLand){const L0=PKIT.wonders.frostbornLand(),XL=L0.consts.XL,z0=L0.box.z0,cc=Math.cos(fb.ry),ss=Math.sin(fb.ry);
      fbIn=(X,Z,mg)=>{const dx=X-fb.x,dz=Z-fb.z,lx=dx*cc-dz*ss,lz=dx*ss+dz*cc;return lx>-XL-mg&&lx<XL+mg&&lz>z0-mg&&lz<fb.dl+110+mg;};}
    const avoid=(x,z)=>(fbIn&&fbIn(x,z,450))||(nl&&Math.hypot(nl.x-x,nl.z-z)<1200);
    let st=null;for(let mf=30;mf<=70&&!st;mf+=5)st=skyfallSearch(avoid,mf); /* the 30 m field's fall first; on seed 1 only the vault's fell meets it, so the next best falls more (the stones hang over it, nothing is levelled). S2871: to 70 m, since S2850's crags left no Mark field under 65 m that keeps 1.2 km off the Altar (seed 1: 62 m) */
    return (S.site=st);}
  function skyfallSearch(avoid,maxFall=30){
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],mark=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='mark');if(!mark.length)return null;
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=mark.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    // the heights as they are with every cell loaded: landH reads the live REGIONS and PEAKS (and rawH the INLETS), the loaded cells'
    // only, so for the search they hold the Mark's cells and their neighbours', and are given back after
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],mk=new Set(mark.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(mk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const wet=(x,z)=>rawH(x,z)<landH(x,z)-1.5||rawH(x,z)<SEA_Y+2;let best=null;
    try{
    for(const c of mark)for(let a=50;a<SIZE;a+=100)for(let b=50;b<SIZE;b+=100){const x=c.i*SIZE+a,z=c.j*SIZE+b,h=rawH(x,z);if(h<snowLineAt(x,z)+22||wet(x,z))continue; /* the snow lies whole 20 m over the line (groundColor) */
      if(avoid&&avoid(x,z))continue;
      if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<260+(s.pad||0))||doors.some(d=>Math.hypot(d.x-x,d.z-z)<250)||roads.some(([p,q])=>segD(p,q,x,z)<180))continue;
      for(let k=0;k<4;k++){const t=k*Math.PI/4,ux=Math.sin(t),uz=Math.cos(t),vx=uz,vz=-ux;let lo=1e9,hi=-1e9,ok=true;
        for(let s_=-150;s_<=150&&ok;s_+=50)for(const q of [-65,0,65]){const X=x+ux*s_+vx*q,Z=z+uz*s_+vz*q;if(wet(X,Z)){ok=false;break;}const y=rawH(X,Z);lo=Math.min(lo,y);hi=Math.max(hi,y);}
        if(!ok||hi-lo>maxFall)continue;
        let side=1e9;for(const sd of [-1,1])for(let s_=-100;s_<=100;s_+=50)side=Math.min(side,rawH(x+ux*s_+vx*160*sd,z+uz*s_+vz*160*sd)-rawH(x+ux*s_,z+uz*s_));
        const score=-(hi-lo)+.3*Math.max(-20,Math.min(30,side));if(!best||score>best.score)best={x,z,ry:t,h:+h.toFixed(1),fall:+(hi-lo).toFixed(1),side:+side.toFixed(1),score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return best;}
  // which of the nine cells round the site stand loaded: the ground under the field is the loaded cells' (regions, peaks), so the
  // stones are hung again whenever this changes
  function wonderCellSig(st){const [ci,cj]=cellOf(st.x,st.z);let sg='';for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const L=LOADED.get(cellKey(i,j));sg+=L&&!L.pending?'1':'0';}return sg;}
  // the wonder's frame to the world's: x across the valley, z along it (rotation.y = ry)
  function wonderToWorld(st,lx,lz){const c=Math.cos(st.ry),s=Math.sin(st.ry);return [st.x+lx*c+lz*s,st.z-lx*s+lz*c];}
  function wonderAwake(){const h=hourNow();return h>=20||h<5;}
  function wonderSkyfallBuild(){const S=WONDERS.skyfall,st=wonderSkyfallSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders)return null;
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.skyfall(hAt,{awake:wonderAwake()});
    W.sig=wonderCellSig(st);    W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    if(!S.stamps){S.stamps=[];W.stones.forEach((t,k)=>{const [x,z]=wonderToWorld(st,t.x,t.z);S.stamps.push(addStamp({id:'wonder_skyfall_'+k,kind:'wonder',noFlat:true,x,z,r:t.rad*1.05+.5,blend:1,y:0}));});
      W.walls.forEach((w,k)=>{const [x,z]=wonderToWorld(st,w.x,w.z);S.stamps.push(addStamp({id:'wonder_skyfall_w'+k,kind:'wonder',noFlat:true,x,z,r:w.len/2+3,blend:1,y:0}));});
      try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    // the walls' standing courses: a box a 2.8 m length of wall, along its line (the solids are boxes on the world's axes)
    S.sol=[];W.walls.forEach(w=>{const n=Math.ceil(w.len/2.8),a=w.ry+st.ry,ux=Math.cos(a),uz=-Math.sin(a);for(let k=0;k<n;k++){const u=-w.len/2+(k+.5)*w.len/n,[x,z]=wonderToWorld(st,w.x,w.z);
      const s={cx:x+ux*u,cz:z+uz*u,rx:(Math.abs(ux)*w.len/n+Math.abs(uz)*w.d)/2,rz:(Math.abs(uz)*w.len/n+Math.abs(ux)*w.d)/2,cell:'wonder:skyfall',h:w.standH,wonder:true};STATIC_SOL.push(s);S.sol.push(s);}});
    return W;}
  function wonderSkyfallDrop(){const S=WONDERS.skyfall;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:skyfall')STATIC_SOL.splice(i,1);S.sol=[];}
  // Aurenne's wonder, the Broken Orrery (Session 1634; the kit's PKIT.wonders.orrery, from wonders.js), on the new look only. Its place
  // is one headland of Aurenne's coast, the same for every load of a seed: on a 50 m grid over Aurenne's land cells (getCell, all of
  // them), a point at least 8 m over the sea and dry, kept 200 m clear of every site's pad and every door and 120 m of every road's line,
  // whose ground 27 m round falls no more than 10 m, with the sea within 160 m. Its score is its height (counted to 40 m, the prototype's
  // cliff) and the sea round it (of sixteen headings, how many reach the sea within 160 m: a headland, not a bay's shore), less its fall
  // and its distance to the water. Most of Aurenne's shore is low and its high shores steep, so few points pass; on seed 1 the winner
  // is a brow 41.9 m up, 115 m from the water. The rings face the sea: the wonder's -z is the heading to the nearest water.
  // Its platform stands on a stamp that levels the ground 30 m round (one stamp, unlike the Fields' clearing ones); its steps are three
  // round platforms you walk up, its sixteen columns and the pier are solids.
  // Session 1643 (the critic, 31 Oct): S1634's brow stood 6–8 m under the land behind it, cut into the seaward slope, and the nearest
  // town 250 m inland could not see it. The score now loses WONDER_ABOVE_K for each metre of ground within 100 m that stands over it.
  const WONDER_ABOVE_K=1.5;
  // Session 2410: the herbs a chunk laid before a wonder's stamp moved its ground (a load or a jump beside the wonder: walked in, the stamp
  // is laid at 1.6 km, before the chunks) stood on the old ground: 7 m over the Drowned Ring's lough, 2.2 m over the Orrery's platform, one
  // inside a jamb of the Weavers' ring (S2409's probe). Each herb within reach is set on the ground as it is now, or taken away (as
  // dropHerbsOnPad takes a pad's) where a solid now stands or the dry ground it stood on has gone under the water; a sea-floor herb (`bed`,
  // spawnSeaHerbs) is set on the bed as it is now (the lough's is sunk 9 m), or taken away where the bed is no longer under the water. Run at the build and once a second while the wonder stands (S.herbR), so a chunk streamed in mid-build is caught too.
  // Idempotent: a herb already on the ground is only set where it is.
  function wonderSeatHerbs(x,z,reach){const HL=(ZONES.world&&ZONES.world.herbs)||[];let n=0;
    for(let i=HL.length-1;i>=0;i--){const h=HL[i];if(Math.hypot(h.x-x,h.z-z)>=reach)continue;const y=worldH(h.x,h.z);
      if(h.bed?y>-1.2:solidAt(h.x,h.z)||y<SEA_Y+.2&&h.g.position.y>=SEA_Y+.2){HL.splice(i,1);h.offPad=true;h.g.visible=false;if(h.gl)h.gl.intensity=0;n++;}else h.g.position.y=y;if(h.inst)syncHerbInstance(h);}
    return n+wonderSeatVeins(x,z,reach);}
  // Session 2450 (the critic, 20 Nov, s1778): the veins, as S2410 did the herbs. A chunk lays its veins at worldH before a wonder's stamp
  // moves the ground, and nothing set them again: a silver vein lay 2.4 m under the first Drowned Spire's sill, its prompt still offered,
  // and an iron one hung 2 m over the spit. Each vein within reach is set on the ground as it is now (veinMesh's 0.12 m into it), or taken
  // away where a solid stands, where a deck or a passage's floor stands over it (the ground you walk there is not its ground), or where its
  // dry ground has gone under the water. Taken away is out of the chunk's group, so veinLive is false and veinNear lets it go.
  // Idempotent, run with the herbs' seat at the build and once a second.
  function wonderSeatVeins(x,z,reach){if(typeof VEINS==='undefined')return 0;let n=0;
    for(let i=VEINS.length-1;i>=0;i--){const v=VEINS[i];if(!v.g||Math.hypot(v.x-x,v.z-z)>=reach)continue;const y=worldH(v.x,v.z);
      if(solidAt(v.x,v.z)||activeTerrainH(v.x,v.z)>y+.5||y<SEA_Y+.2){if(v.g.parent)v.g.parent.remove(v.g);VEINS.splice(i,1);v.offPad=true;n++;}else v.g.position.y=y-.12;}
    return n;}
  function wonderOrrerySite(){const S=WONDERS.orrery;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],au=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='aurenne');if(!au.length)return null;
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],ak=new Set(au.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(ak.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const sea=(x,z)=>rawH(x,z)<SEA_Y-.5;let best=null;
    try{
    for(const c of au){const x0=c.i*SIZE-300,x1=(c.i+1)*SIZE+300,z0=c.j*SIZE-300,z1=(c.j+1)*SIZE+300,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1; /* only what is near this cell */
      const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
    for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b,r0=rawH(x,z),h=r0-SEA_Y;if(h<8||r0<landH(x,z)-1.5)continue;
      if(cs.some(s=>Math.hypot(s.x-x,s.z-z)<200+(s.pad||0))||cd.some(d=>Math.hypot(d.x-x,d.z-z)<200)||cr.some(([p,q])=>segD(p,q,x,z)<120))continue;
      let near=false;for(let k=0;k<8&&!near;k++)for(const d of [80,160])if(sea(x+Math.sin(k*Math.PI/4)*d,z+Math.cos(k*Math.PI/4)*d)){near=true;break;} /* a coarse look for the sea first: most of the land is far from it */
      if(!near)continue;
      let lo=1e9,hi=-1e9;for(let k=0;k<12&&hi-lo<=10;k++)for(const rr of [14,27]){const y=rawH(x+Math.sin(k*Math.PI/6)*rr,z+Math.cos(k*Math.PI/6)*rr);lo=Math.min(lo,y);hi=Math.max(hi,y);}
      if(hi-lo>10)continue;
      let seaN=0,dmin=1e9,hd=0;for(let k=0;k<16;k++){const t=k*Math.PI/8;for(let d=40;d<=160;d+=40)if(sea(x+Math.sin(t)*d,z+Math.cos(t)*d)){seaN++;if(d<dmin){dmin=d;hd=t;}break;}}
      if(!seaN)continue;
      let above=0;for(let k=0;k<16;k++){const t=k*Math.PI/8;for(const d of [45,70,100])above=Math.max(above,rawH(x+Math.sin(t)*d,z+Math.cos(t)*d)-r0);} /* the land behind it (Session 1643): a brow under a hill is not a headland */
      const score=Math.min(h,40)+seaN*1.5-(hi-lo)-dmin/15-above*WONDER_ABOVE_K;if(best&&score<=best.score)continue;
      best={x,z,hd,h:+h.toFixed(1),fall:+(hi-lo).toFixed(1),seaN,dmin,above:+above.toFixed(1),score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}
    if(best){let dm=1e9;for(let k=0;k<64;k++){const t=k*Math.PI/32;for(let d=20;d<=200;d+=5)if(sea(best.x+Math.sin(t)*d,best.z+Math.cos(t)*d)){if(d<dm){dm=d;best.hd=t;}break;}} /* the heading to the water, finer */
      best.dmin=dm;best.ry=best.hd+Math.PI;best.y=+rawH(best.x,best.z).toFixed(2);delete best.hd;}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  function wonderOrreryBuild(){const S=WONDERS.orrery,st=wonderOrrerySite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.orrery)return null;
    if(!S.stamps){S.stamps=[addStamp({id:'wonder_orrery',kind:'wonder',x:st.x,z:st.z,r:30,blend:14,y:st.y})];try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.orrery(hAt,{awake:wonderAwake()});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    S.plats=W.plats.map(p=>({x0:st.x-p.r,x1:st.x+p.r,z0:st.z-p.r,z1:st.z+p.r,y:p.y,wonder:'orrery',inside:(wx,wz)=>Math.hypot(wx-st.x,wz-st.z)<p.r}));S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=[];W.cols.forEach(c=>{const [x,z]=wonderToWorld(st,c.x,c.z);S.sol.push({cx:x,cz:z,rx:.7,rz:.7,cell:'wonder:orrery',h:c.h,wonder:true});});
    S.sol.push({cx:st.x,cz:st.z,rx:2.7,rz:2.7,cell:'wonder:orrery',h:3,wonder:true});S.sol.forEach(q=>STATIC_SOL.push(q));
    S.herbR=44;wonderSeatHerbs(st.x,st.z,S.herbR);
    return W;}
  function wonderOrreryDrop(){const S=WONDERS.orrery;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:orrery')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='orrery')P.splice(i,1);S.plats=[];}
  // The Gatelands' wonder, the Drowned Ring (Session 1666; the kit's PKIT.wonders.lough, from wonders.js), on the new look only. Its lough is
  // one of the routed lakes of the Gatelands (RV.lakes, the same for every load of a seed; the water is the world's at SEA_Y, the bed
  // the lake's −4), and its place is the lake whose heart is open water 70 m round (no shore within reach of the stamp), clear of every
  // site's pad by 150 m past the lake's own reach, of every door by 120 m and of every road's line by 60 m past it; of those, the fen's:
  // the land round the shore lowest (counted to 6 m), and a lough near the prototype's 150 m (a 600 m basin is a sea, not a lough).
  // At the heart one stamp sinks the bed to 9 m under the water (r 34, blend 24) for the piers, whose standing seven are solids; the
  // boardwalk from the nearest shore heading is a walkable deck of the world's platforms, as a quay is.
  function wonderLoughSite(){const S=WONDERS.lough;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);if(!RV.ready)routeWorld();
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],gk=new Set(gl.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(gk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    let best=null;
    try{
    for(const lk of RV.lakes){const [i,j]=cellOf(lk.x,lk.z);if(!gk.has(i+','+j)||lk.r<100||lk.r>460)continue;const x=lk.x,z=lk.z;
      let open=true;for(let k=0;k<16&&open;k++)for(const d of [0,35,70])if(rawH(x+Math.sin(k*Math.PI/8)*d,z+Math.cos(k*Math.PI/8)*d)>SEA_Y-3){open=false;break;}
      if(!open)continue;
      const reach=lk.r+(lk.blend||60);
      if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<reach+150+(s.pad||0))||doors.some(d=>Math.hypot(d.x-x,d.z-z)<reach+120)||roads.some(([p,q])=>segD(p,q,x,z)<reach+60))continue;
      // the shore: on 32 headings, the first dry ground; the boardwalk's heading the nearest; the fen the land 30 m past each shore
      let dmin=1e9,hd=0,fen=0;for(let k=0;k<32;k++){const t=k*Math.PI/16;let d0=null;for(let d=40;d<=lk.r*2+200;d+=4)if(rawH(x+Math.sin(t)*d,z+Math.cos(t)*d)>SEA_Y+.15){d0=d;break;}
        if(d0==null){d0=lk.r*2+200;}if(d0<dmin){dmin=d0;hd=t;}fen+=Math.min(6,Math.max(0,rawH(x+Math.sin(t)*(d0+30),z+Math.cos(t)*(d0+30))-SEA_Y));}
      fen/=32;if(dmin>320)continue; /* a boardwalk longer than 300 m is a causeway */
      const score=-fen*2-Math.abs(lk.r-150)/60-dmin/80;if(best&&score<=best.score)continue;
      best={x:+x.toFixed(1),z:+z.toFixed(1),ry:+hd.toFixed(4),lake:lk.id,name:lk.name,r:Math.round(lk.r),shore:dmin,fen:+fen.toFixed(2),score:+score.toFixed(2),cell:cellKey(i,j)};}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  const LOUGH_BED=-9;
  function wonderLoughBuild(){const S=WONDERS.lough,st=wonderLoughSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.lough)return null;
    if(!S.stamps){S.stamps=[addStamp({id:'wonder_lough',kind:'wonder',x:st.x,z:st.z,r:34,blend:24,y:SEA_Y+LOUGH_BED})];try{clearScatterUnder(S.stamps);refreshChunksNearWater(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.lough(hAt,{awake:wonderAwake(),water:SEA_Y});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    // the boardwalk's deck: a strip along the wonder's +z, its box on the world's axes and its inside the strip itself
    const wk=W.walk,[ax,az]=wonderToWorld(st,0,wk.z0),[bx,bz]=wonderToWorld(st,0,wk.z1),hw=wk.w/2,c=Math.cos(st.ry),s_=Math.sin(st.ry);
    S.plats=[{x0:Math.min(ax,bx)-hw,x1:Math.max(ax,bx)+hw,z0:Math.min(az,bz)-hw,z1:Math.max(az,bz)+hw,y:wk.y,wonder:'lough',inside:(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z,lx=dx*c-dz*s_,lz=dx*s_+dz*c;return Math.abs(lx)<=hw&&lz>=wk.z0&&lz<=wk.z1&&meshH(wx,wz)<wk.y;}}];
    S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=[];W.piers.forEach(p=>{if(p.fallen)return;const [x,z]=wonderToWorld(st,p.x,p.z),a=p.a+st.ry,e=3.1*(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)));S.sol.push({cx:x,cz:z,rx:e,rz:e,cell:'wonder:lough',h:p.h,wonder:true});});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    {const q=S.stamps&&S.stamps[0];S.herbR=q?q.r+q.blend:60;wonderSeatHerbs(st.x,st.z,S.herbR);}
    return W;}
  function wonderLoughDrop(){const S=WONDERS.lough;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:lough')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='lough')P.splice(i,1);S.plats=[];}
  // The Weavers' ring of broken arches (Session 2385; the kit's PKIT.wonders.ring, from ruins.js; OG-104's Weaver's Ring, Gatelands; Michael's
  // B on #429), on the new look only. Its place is one headland of the Gatelands, the same for every load of a seed: on a 50 m grid over the
  // Gatelands' land cells (getCell, all of them), a point at least 12 m over the sea, kept 330 m clear of every site's pad and every door and
  // 200 m of every road's line, dry and over the sea everywhere 130 m round it, whose ground out to 105 m falls no more than RING_FALL; the sea
  // within 260 m. Scored as the Orrery's: its height (to 40 m), the sea round it, less its fall, its distance to the water and the ground
  // within 220 m standing over it. Its -z, the gone bay, faces the nearest water.
  // One stamp levels the crown 104 m round (blend 24) at the heart's height; the jambs that stand (two an arch, and the gone bay's footings)
  // are solids; the dais's three steps are platforms you walk up, as the Orrery's.
  const RING_FALL=14;
  function wonderRingSite(){const S=WONDERS.ring;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],gk=new Set(gl.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(gk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const sea=(x,z)=>rawH(x,z)<SEA_Y-.5;let best=null;
    try{
    for(const c of gl){const x0=c.i*SIZE-500,x1=(c.i+1)*SIZE+500,z0=c.j*SIZE-500,z1=(c.j+1)*SIZE+500,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
      const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
    for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b,r0=rawH(x,z),h=r0-SEA_Y;if(h<12||r0<landH(x,z)-1.5)continue;
      let near=false;for(let k=0;k<8&&!near;k++)for(const d of [160,240])if(sea(x+Math.sin(k*Math.PI/4)*d,z+Math.cos(k*Math.PI/4)*d)){near=true;break;} /* a coarse look for the sea first */
      if(!near)continue;
      if(cs.some(s=>Math.hypot(s.x-x,s.z-z)<330+(s.pad||0))||cd.some(d=>Math.hypot(d.x-x,d.z-z)<330)||cr.some(([p,q])=>segD(p,q,x,z)<200))continue;
      let lo=1e9,hi=-1e9,ok=true;for(let k=0;k<16&&ok&&hi-lo<=RING_FALL;k++){const t=k*Math.PI/8;for(const rr of [35,70,105,130]){const X=x+Math.sin(t)*rr,Z=z+Math.cos(t)*rr,y=rawH(X,Z);
        if(y<SEA_Y+1||y<landH(X,Z)-1.5){ok=false;break;}if(rr<=105){lo=Math.min(lo,y);hi=Math.max(hi,y);}}}
      if(!ok||hi-lo>RING_FALL)continue;
      let seaN=0,dmin=1e9;for(let k=0;k<16;k++){const t=k*Math.PI/8;for(let d=140;d<=260;d+=40)if(sea(x+Math.sin(t)*d,z+Math.cos(t)*d)){seaN++;dmin=Math.min(dmin,d);break;}}
      if(!seaN)continue;
      let above=0;for(let k=0;k<16;k++){const t=k*Math.PI/8;for(const d of [150,185,220])above=Math.max(above,rawH(x+Math.sin(t)*d,z+Math.cos(t)*d)-r0);}
      const score=Math.min(h,40)+seaN*1.5-(hi-lo)-dmin/15-above*WONDER_ABOVE_K;if(best&&score<=best.score)continue;
      best={x,z,h:+h.toFixed(1),fall:+(hi-lo).toFixed(1),seaN,dmin,above:+above.toFixed(1),score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}
    if(best){let dm=1e9,hd=0;for(let k=0;k<64;k++){const t=k*Math.PI/32;for(let d=100;d<=300;d+=5)if(sea(best.x+Math.sin(t)*d,best.z+Math.cos(t)*d)){if(d<dm){dm=d;hd=t;}break;}}
      best.dmin=dm;best.ry=+(hd+Math.PI).toFixed(4);best.y=+rawH(best.x,best.z).toFixed(2);}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  function wonderRingBuild(){const S=WONDERS.ring,st=wonderRingSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.ring)return null;
    if(!S.stamps){S.stamps=[addStamp({id:'wonder_ring',kind:'wonder',x:st.x,z:st.z,r:104,blend:24,y:st.y})];try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.ring(hAt,{sea:SEA_Y});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    S.plats=W.dais.steps.map(p=>({x0:st.x-p.r,x1:st.x+p.r,z0:st.z-p.r,z1:st.z+p.r,y:p.y,wonder:'ring',inside:(wx,wz)=>Math.hypot(wx-st.x,wz-st.z)<p.r}));S.plats.forEach(p=>ZONES.world.platforms.push(p));
    // a jamb is 6.6 m across the ring and 7.2 m through it, turned with its bay: four boxes on the world's axes, each a quarter of it
    S.sol=[];const J=W.jamb,box=(lx,lz,a,h)=>{const c=Math.cos(a+st.ry),s_=Math.sin(a+st.ry);for(const u of [-.25,.25])for(const v of [-.25,.25]){const ox=u*J.w,oz=v*J.d,[x,z]=wonderToWorld(st,lx+ox*Math.cos(a)+oz*Math.sin(a),lz-ox*Math.sin(a)+oz*Math.cos(a));
        S.sol.push({cx:x,cz:z,rx:(Math.abs(c)*J.w+Math.abs(s_)*J.d)/4,rz:(Math.abs(s_)*J.w+Math.abs(c)*J.d)/4,cell:'wonder:ring',h,wonder:true});}};
    W.bays.forEach(b=>b.jambs.forEach(j=>box(j.x,j.z,b.a,J.h)));W.gone.forEach(g=>box(g.x,g.z,Math.PI,g.h));S.sol.forEach(q=>STATIC_SOL.push(q));
    S.herbR=128;wonderSeatHerbs(st.x,st.z,S.herbR);
    return W;}
  function wonderRingDrop(){const S=WONDERS.ring;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:ring')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='ring')P.splice(i,1);S.plats=[];}
  // The Northlight Altar (Session 2409; the kit's PKIT.wonders.northlight, from ruins.js; OG-104's Northlight Altar, the Mark; Michael's A
  // on #1746, dead as built), on the new look only. Its place is one high fell of the Mark, the same for every load of a seed: on a 50 m
  // grid over the Mark's land cells (getCell, all of them), a point 22 m over the snow line (the snow whole, as the Fields'), dry, kept
  // 330 m clear of every site's pad and every door, 200 m of every road's line and 1.2 km of the Fields, whose ground under the stones (out to 66 m)
  // falls no more than NL_FALL and is dry out to 110 m (the Mark's high ground is steep: on seed 1 none above the line falls less than 15 m). The ring's gap is its -z, toward the aurora: the north, or turned up to 45° off it
  // where the fell lies more open (a cost of 5 m a 22.5° step). The score is the fell's height (to 40 m over the line) and how far the
  // land beyond the gap falls away (150 to 450 m out, within 15° of its line), less its fall and the ground within 220 m that stands over it.
  // One stamp levels the crown 72 m round (blend 24) halfway between its lowest and highest ground, cutting a terrace into the fell; every stone that stands, the stump, the two fallen and the
  // snapped top are solids (turned boxes); the dais's two steps are platforms you walk up, the altar a solid on them.
  const NL_FALL=24;
  function wonderNorthSite(){const S=WONDERS.northlight;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],mark=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='mark');if(!mark.length)return null;
    const fields=skyfallFell(); /* S2574: the fell the Fields would take alone (the vault's now), so the Altar stands where it stood */
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],mk=new Set(mark.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(mk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const wet=(x,z)=>{const y=rawH(x,z);return y<landH(x,z)-1.5||y<SEA_Y+2;};let best=null;
    try{
    for(const c of mark){const x0=c.i*SIZE-500,x1=(c.i+1)*SIZE+500,z0=c.j*SIZE-500,z1=(c.j+1)*SIZE+500,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
      const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
    for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b,r0=rawH(x,z),over=r0-snowLineAt(x,z);if(over<22||wet(x,z))continue;
      if(fields&&Math.hypot(fields.x-x,fields.z-z)<1200)continue;
      if(cs.some(s=>Math.hypot(s.x-x,s.z-z)<330+(s.pad||0))||cd.some(d=>Math.hypot(d.x-x,d.z-z)<330)||cr.some(([p,q])=>segD(p,q,x,z)<200))continue;
      let lo=1e9,hi=-1e9,ok=true;for(let k=0;k<16&&ok&&hi-lo<=NL_FALL;k++){const t=k*Math.PI/8;for(const rr of [30,50,66,110]){const X=x+Math.sin(t)*rr,Z=z+Math.cos(t)*rr;
        if(wet(X,Z)){ok=false;break;}if(rr<=66){const y=rawH(X,Z);lo=Math.min(lo,y);hi=Math.max(hi,y);}}}
      if(!ok||hi-lo>NL_FALL)continue;
      let north=-1e9,dl=0;for(let q=-2;q<=2;q++){const dq=q*Math.PI/8;let m=1e9;for(let k=-1;k<=1&&m>north;k++){const t=Math.PI+dq+k*Math.PI/12;for(const d of [150,250,350,450])m=Math.min(m,r0-rawH(x+Math.sin(t)*d,z+Math.cos(t)*d));} /* the least the land beyond the gap falls, its gap turned up to 45° off the north (5 a step of 22.5°) */
        m-=5*Math.abs(q);if(m>north){north=m;dl=dq;}}
      let above=0;for(let k=0;k<16;k++){const t=k*Math.PI/8;for(const d of [130,175,220])above=Math.max(above,rawH(x+Math.sin(t)*d,z+Math.cos(t)*d)-r0);}
      const score=Math.min(over,40)*.5+Math.max(-30,Math.min(40,north))-(hi-lo)-above*WONDER_ABOVE_K;if(best&&score<=best.score)continue;
      best={x,z,ry:+dl.toFixed(4),mid:(lo+hi)/2,h:+r0.toFixed(1),over:+over.toFixed(1),fall:+(hi-lo).toFixed(1),north:+north.toFixed(1),above:+above.toFixed(1),score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}
    if(best){best.y=+best.mid.toFixed(2);delete best.mid;}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  function wonderNorthBuild(){const S=WONDERS.northlight,st=wonderNorthSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.northlight)return null;
    if(!S.stamps){S.stamps=[addStamp({id:'wonder_northlight',kind:'wonder',x:st.x,z:st.z,r:72,blend:24,y:st.y})];try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.northlight(hAt,{night:wonderAwake()});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    const c=Math.cos(st.ry),s_=Math.sin(st.ry);
    S.plats=W.dais.steps.map(p=>({x0:st.x-p.s/2*(Math.abs(c)+Math.abs(s_)),x1:st.x+p.s/2*(Math.abs(c)+Math.abs(s_)),z0:st.z-p.s/2*(Math.abs(c)+Math.abs(s_)),z1:st.z+p.s/2*(Math.abs(c)+Math.abs(s_)),y:p.y,wonder:'northlight',
      inside:(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z;return Math.abs(dx*c-dz*s_)<p.s/2&&Math.abs(dx*s_+dz*c)<p.s/2;}}));S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z);return {cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:b.h,cell:'wonder:northlight',wonder:true};});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.herbR=96;wonderSeatHerbs(st.x,st.z,S.herbR);
    return W;}
  function wonderNorthDrop(){const S=WONDERS.northlight;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:northlight')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='northlight')P.splice(i,1);S.plats=[];}
  // The Scarred Gate (Session 2468; the kit's PKIT.wonders.scarred, from ruins.js; OG-104's Scarred Gate, Aurenne; Michael's A on #1754,
  // spent as built), on the new look only. Its place is one stretch of Aurenne's dry country, the same for every load of a seed: on a 100 m
  // grid (the ring is 80 m across; 50 m took 1.4 s) over Aurenne's land cells (getCell, all of them), a point whose ground is the dunes, the wastes or the burned waste (dominantRegion,
  // read with REGIONS holding Aurenne's cells and their neighbours, so a point's biome does not hang on what is loaded), 6 m or more over
  // the sea and dry out to 240 m, kept 330 m clear of every site's pad and every door, 200 m of every road's line and 1.2 km of the Orrery,
  // whose ground under the plinth and the ring (out to 48 m) falls no more than SG_FALL. Of eight headings the gate faces (+z) the one along
  // which the scar's run (the crater and 220 m to its south-east, in the ring's frame) is dry and most even with the gate's foot. The score
  // asks for even ground, an even scar and no ground within 220 m standing far over it. One stamp levels the plinth's ground 46 m round
  // (blend 30), a second sinks the crater 4 m (r 7, blend 17), and a line of stamps that only clear (noFlat) keeps the scar's run bare of
  // the scatter and the grass; the ring's foot either side of its opening and every thrown stone over 0.9 m are solids; the plinth's two
  // steps (not over the crater) and the ring's sill are platforms.
  const SG_FALL=6;
  function wonderScarredSite(){const S=WONDERS.scarred;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],au=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='aurenne');if(!au.length)return null;
    const orr=wonderOrrerySite();
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],ak=new Set(au.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(ak.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const wet=(x,z)=>{const y=rawH(x,z);return y<landH(x,z)-1.5||y<SEA_Y+2;},DRY={dunes:1,wastes:1,wasteland:1};let best=null;
    try{
    for(const c of au){const x0=c.i*SIZE-500,x1=(c.i+1)*SIZE+500,z0=c.j*SIZE-500,z1=(c.j+1)*SIZE+500,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
      const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
    for(let a=50;a<SIZE;a+=100)for(let b=50;b<SIZE;b+=100){const x=c.i*SIZE+a,z=c.j*SIZE+b,r0=rawH(x,z);if(r0<SEA_Y+6||wet(x,z))continue;
      if(orr&&Math.hypot(orr.x-x,orr.z-z)<1200)continue;
      if(cs.some(s=>Math.hypot(s.x-x,s.z-z)<330+(s.pad||0))||cd.some(d=>Math.hypot(d.x-x,d.z-z)<330)||cr.some(([p,q])=>segD(p,q,x,z)<200))continue;
      const dr=dominantRegion(x,z);if(!dr||!dr.r||!DRY[dr.r.biome])continue;
      let lo=1e9,hi=-1e9,ok=true;for(let k=0;k<16&&ok&&hi-lo<=SG_FALL;k++){const t=k*Math.PI/8;for(const rr of [20,34,48,120,240]){const X=x+Math.sin(t)*rr,Z=z+Math.cos(t)*rr;
        if(wet(X,Z)){ok=false;break;}if(rr<=48){const y=rawH(X,Z);lo=Math.min(lo,y);hi=Math.max(hi,y);}}}
      if(!ok||hi-lo>SG_FALL||best&&-(hi-lo)*2<=best.score)continue;const mid=(lo+hi)/2; /* the score can only fall from here */
      // the scar's run for each of eight headings: the crater at (22, 24) and its line out 220 m along (cos 0.7, sin 0.7) in the ring's frame
      let even=1e9,ry=0;for(let q=0;q<8;q++){const a0=q*Math.PI/4,cc=Math.cos(a0),ss=Math.sin(a0),W=(lx,lz)=>[x+lx*cc+lz*ss,z-lx*ss+lz*cc];let dev=0,dry=true;
        for(let s=0;s<=220&&dry;s+=27.5){const [X,Z]=W(22+s*Math.cos(.7),24+s*Math.sin(.7));if(wet(X,Z)){dry=false;break;}dev=Math.max(dev,Math.abs(rawH(X,Z)-mid));}
        if(dry&&dev<even){even=dev;ry=a0;}}
      if(even>=1e9||best&&-(hi-lo)*2-even<=best.score)continue;
      let above=0;for(let k=0;k<16;k++){const t=k*Math.PI/8;for(const d of [130,175,220])above=Math.max(above,rawH(x+Math.sin(t)*d,z+Math.cos(t)*d)-r0);}
      const score=-(hi-lo)*2-even-Math.max(0,above-6)*WONDER_ABOVE_K;if(best&&score<=best.score)continue;
      best={x,z,ry:+ry.toFixed(4),y:+mid.toFixed(2),h:+r0.toFixed(1),biome:dr.r.biome,fall:+(hi-lo).toFixed(1),even:+even.toFixed(1),above:+above.toFixed(1),score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  function wonderScarredBuild(){const S=WONDERS.scarred,st=wonderScarredSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.scarred)return null;
    if(!S.stamps){const [cx,cz]=wonderToWorld(st,22,24);S.stamps=[addStamp({id:'wonder_scarred',kind:'wonder',x:st.x,z:st.z,r:46,blend:30,y:st.y}),addStamp({id:'wonder_scarred_crater',kind:'wonder',x:cx,z:cz,r:7,blend:17,y:st.y-4})];
      for(let s=14,k=0;s<=220;s+=10,k++){const w=12*(1-.7*s/220),[x,z]=wonderToWorld(st,22+s*Math.cos(.7),24+s*Math.sin(.7));S.stamps.push(addStamp({id:'wonder_scarred_s'+k,kind:'wonder',noFlat:true,x,z,r:w*1.9,blend:1,y:0}));} /* the glass's whole band, to where it fades (1.8 of its half-width) */
      try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.scarred(hAt);
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    const c=Math.cos(st.ry),s_=Math.sin(st.ry);
    S.plats=W.plats.map(p=>{const R=Math.hypot(p.w,p.d)/2;return {x0:st.x-R,x1:st.x+R,z0:st.z-R,z1:st.z+R,y:p.y,wonder:'scarred',step:p.step,
      inside:(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z,lx=dx*c-dz*s_,lz=dx*s_+dz*c;return Math.abs(lx)<p.w/2&&Math.abs(lz)<p.d/2&&(p.step===2||W.level(lx,lz));}};});S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z);return {cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:b.h,cell:'wonder:scarred',wonder:true};});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.herbR=220;wonderSeatHerbs(st.x,st.z,S.herbR);
    return W;}
  function wonderScarredDrop(){const S=WONDERS.scarred;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:scarred')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='scarred')P.splice(i,1);S.plats=[];}
  // The Drowned Spires (Session 2419; the kit's PKIT.wonders.spires, from ruins.js; OG-104's Drowned Spires, the Gatelands; Michael's B on
  // #1737, always walked), on the new look only. Its place is one strand of the Gatelands, the same for every load of a seed: on a 50 m grid
  // over the Gatelands' land cells (getCell, all of them; a beach of 1 in 14 holds the band 84 m wide), a point at the water's edge (SEA_Y -3 to +2) for the first tower, kept 330 m
  // clear of every site's pad and every door, 200 m of every road's line and 1.2 km of the Weavers' ring and the Drowned Ring; then of 32
  // headings, the one the chain (the prototype's line: six towers 50 m apart, bending 14°) runs out along into water, every tower after the
  // first standing in 1 to 21 m of it (its foot is 23.6 m down) and every span's middle under the sea, 60 m to either side of the outer
  // three under it too, with open sea ahead (300 to 900 m on); and behind the first tower, the strand rising dry to the decks' height
  // (4.5 m) within 150 m, which the spit's stamps follow. The score asks the last tower's water to be near the prototype's 14 m, the sea
  // ahead to be open and the spit short. The chain's -z is the heading out (ry = heading + π, as the ring's).
  // A line of stamps 7 m round (blend 10) every 8 m heaps the spit at the decks' height from the first tower's landward face to where the
  // strand meets it, and one more (noFlat) clears the scatter from 50 m up the strand out to the first span's far end. Each tower's passage sides are solids and the stone under its floor a solid walked over at the deck; each span's deck
  // still in place is a solid walked over at the deck with its two parapets solid; the decks and the passages' floors are platforms.
  function wonderSpiresSite(){const S=WONDERS.spires;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite()].filter(Boolean);
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],gk=new Set(gl.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(gk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const DECK=SEA_Y+4.5,line=[];{let x=0,z=0,h=0;for(let i=0;i<6;i++){line.push([x,z,h]);const hn=h+(14/5)*Math.PI/180;x+=Math.sin(hn)*50;z-=Math.cos(hn)*50;h=hn;}}
    let best=null;
    SEA_BED.flat++; /* S3050 — as the Isles: the search reads the old flat bed, so the Spires keep their strand (on the new bed it moved to cell 2,8) */
    try{
    for(const c of gl){const x0=c.i*SIZE-500,x1=(c.i+1)*SIZE+500,z0=c.j*SIZE-500,z1=(c.j+1)*SIZE+500,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
      const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
    for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b,r0=rawH(x,z);if(r0<SEA_Y-3||r0>SEA_Y+2||r0<landH(x,z)-1.5)continue;
      if(others.some(o=>Math.hypot(o.x-x,o.z-z)<1200))continue;
      if(cs.some(s=>Math.hypot(s.x-x,s.z-z)<330+(s.pad||0))||cd.some(d=>Math.hypot(d.x-x,d.z-z)<330)||cr.some(([p,q])=>segD(p,q,x,z)<200))continue;
      for(let k=0;k<32;k++){const t=k*Math.PI/16,st={x,z,ry:t+Math.PI},W=(lx,lz)=>{const [X,Z]=wonderToWorld(st,lx,lz);return rawH(X,Z);};let ok=true,last=0;
        for(let i=1;i<6&&ok;i++){const [lx,lz]=line[i],y=W(lx,lz);if(y>SEA_Y-1||y<SEA_Y-21)ok=false;last=y;const [ax,az]=line[i-1];if(W((ax+lx)/2,(az+lz)/2)>SEA_Y)ok=false;
          if(i>=3)for(const sd of [-60,60])if(W(lx+Math.cos(line[i][2])*sd,lz+Math.sin(line[i][2])*sd)>SEA_Y-.5)ok=false;}
        if(!ok)continue;
        const [ex,ez,eh]=line[5];let open=0;for(let d=300;d<=900;d+=100)if(W(ex+Math.sin(eh)*d,ez-Math.cos(eh)*d)<SEA_Y-3)open++;if(open<5)continue;
        let spit=0;for(let d=5;d<=150;d+=5){const [X,Z]=wonderToWorld(st,0,d),y=rawH(X,Z);if(y<landH(X,Z)-1.5){spit=0;break;}if(y>=DECK-.3){spit=d;break;}}
        if(!spit)continue;
        const score=-Math.abs(last-(SEA_Y-14))+open*2-spit/15;if(best&&score<=best.score)continue;
        best={x,z,ry:+(t+Math.PI).toFixed(4),y:+r0.toFixed(2),last:+last.toFixed(1),open,spit,score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}}
    }finally{SEA_BED.flat--;REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  function wonderSpiresBuild(){const S=WONDERS.spires,st=wonderSpiresSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.spires)return null;
    if(!S.stamps){S.stamps=[];for(let d=4.7,k=0;d<=st.spit+4;d+=8,k++){const [x,z]=wonderToWorld(st,0,d);S.stamps.push(addStamp({id:'wonder_spires_'+k,kind:'wonder',x,z,r:7,blend:10,y:SEA_Y+4.5}));}
      {const [x,z]=wonderToWorld(st,0,(st.spit+5)/2);S.stamps.push(addStamp({id:'wonder_spires_way',kind:'wonder',noFlat:true,x,z,r:(st.spit+95)/2+10,blend:1,y:0}));} /* the way up the strand to the spit and the first span's shore, clear of the scatter */
      try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.spires(hAt,{sea:SEA_Y});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    S.plats=W.plats.map(p=>{const [x,z]=wonderToWorld(st,p.x,p.z),c=Math.cos(st.ry+p.ry),s_=Math.sin(st.ry+p.ry),ex=(Math.abs(c)*p.w+Math.abs(s_)*p.d)/2,ez=(Math.abs(s_)*p.w+Math.abs(c)*p.d)/2;
      return {x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez,y:p.y,wonder:'spires',inside:(wx,wz)=>{const dx=wx-x,dz=wz-z;return Math.abs(dx*c-dz*s_)<p.w/2&&Math.abs(dx*s_+dz*c)<p.d/2;}};});S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z),q={cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:b.top!=null?b.top-SEA_Y:40,cell:'wonder:spires',wonder:true};if(b.top!=null)q.top=b.top;return q;});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.herbR=st.spit+30;wonderSeatHerbs(st.x,st.z,S.herbR);
    return W;}
  function wonderSpiresDrop(){const S=WONDERS.spires;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:spires')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='spires')P.splice(i,1);S.plats=[];}
  // S2487 — the Gate Isles (OG-104; Michael's A on #1791: reached by boat): the prototype's line of five rock isles, each with a Weavers'
  // ring on its crown, laid off a Gatelands shore. The search reads rawH on a 50 m grid over the Gatelands and the cells round them (the
  // Spires' swap of REGIONS, so the sea's bed is the one the land would draw), and a distance from the nearest land by two chamfer passes.
  // The first isle stands 250 to 600 m from a Gatelands shore in 8 to 30 m of water; the line runs out from it on one of 32 headings with
  // every isle in 6 to 40 m of water and open sea for 60 m past its rock, and nothing on the line nearer land than 50 m. It is scored on a
  // far coast seen through the rings (land 5 m up, 400 to 2,700 m past the last isle; the prototype's 770), the first isle's water near
  // the prototype's 14 m and its shore near 350 m. Clear of every site's pad by 400 m and of the other Gatelands wonders by 1.2 km.
  // The site is the line's middle (so all five isles are built within the 1.6 km); `ox`, `oz` is the first isle, the kit's origin.
  function wonderIslesSite(){const S=WONDERS.isles;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function')return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite(),wonderSpiresSite()].filter(Boolean),sites=all.flatMap(c=>c.sites);
    const gk=new Set(gl.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(gk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()];
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const G=50,ZS=[0,-270,-580,-930,-1330],RS=[40,48,36,52,44];let best=null;
    SEA_BED.flat++; /* S3050 — the search reads the old flat bed (−8 past the shelf), so the Isles keep the line they had: on the new bed their chain stands in 8 to 27 m */
    try{
      const i0=Math.min(...ring.map(c=>c.i)),i1=Math.max(...ring.map(c=>c.i))+1,j0=Math.min(...ring.map(c=>c.j)),j1=Math.max(...ring.map(c=>c.j))+1;
      const X0=i0*SIZE,Z0=j0*SIZE,NX=Math.round((i1-i0)*SIZE/G),NZ=Math.round((j1-j0)*SIZE/G),rk=new Set(ring.map(c=>c.i+','+c.j));
      const H=new Float32Array(NX*NZ),DI=new Float32Array(NX*NZ);
      for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){const x=X0+(a+.5)*G,z=Z0+(b+.5)*G,ci=Math.floor(x/SIZE),cj=Math.floor(z/SIZE),n=b*NX+a;
        H[n]=rk.has(ci+','+cj)?rawH(x,z):SEA_Y-50;DI[n]=H[n]>SEA_Y-1?0:1e9;}
      const R2=Math.SQRT2;
      for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){const n=b*NX+a;let d=DI[n];if(a>0)d=Math.min(d,DI[n-1]+1);if(b>0){d=Math.min(d,DI[n-NX]+1);if(a>0)d=Math.min(d,DI[n-NX-1]+R2);if(a<NX-1)d=Math.min(d,DI[n-NX+1]+R2);}DI[n]=d;}
      for(let b=NZ-1;b>=0;b--)for(let a=NX-1;a>=0;a--){const n=b*NX+a;let d=DI[n];if(a<NX-1)d=Math.min(d,DI[n+1]+1);if(b<NZ-1){d=Math.min(d,DI[n+NX]+1);if(a<NX-1)d=Math.min(d,DI[n+NX+1]+R2);if(a>0)d=Math.min(d,DI[n+NX-1]+R2);}DI[n]=d;}
      const idx=(x,z)=>{const a=Math.floor((x-X0)/G),b=Math.floor((z-Z0)/G);return a<0||b<0||a>=NX||b>=NZ?-1:b*NX+a;},hAt=(x,z)=>{const n=idx(x,z);return n<0?null:H[n];},dAt=(x,z)=>{const n=idx(x,z);return n<0?-1:DI[n]*G;};
      for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){const n=b*NX+a,d0=DI[n]*G,y0=H[n];if(d0<250||d0>600||y0>SEA_Y-8||y0<SEA_Y-30)continue;
        const x=X0+(a+.5)*G,z=Z0+(b+.5)*G;
        /* the nearest shore is the Gatelands' */ let shore=null;for(let r=d0-G;r<=d0+2*G&&!shore;r+=G/2)for(let k=0;k<32;k++){const t=k*Math.PI/16,sx=x+Math.sin(t)*r,sz=z+Math.cos(t)*r,h=hAt(sx,sz);if(h!=null&&h>SEA_Y-1){shore=[sx,sz];break;}}
        if(!shore||!gk.has(cellOf(...shore).join(',')))continue;
        for(let k=0;k<32;k++){const ry=k*Math.PI/16,ux=-Math.sin(ry),uz=-Math.cos(ry);let ok=true;
          for(let i=1;i<5&&ok;i++){const cx=x+ux*-ZS[i],cz=z+uz*-ZS[i],h=hAt(cx,cz),d=dAt(cx,cz);if(h==null||h>SEA_Y-6||h<SEA_Y-40||d<RS[i]+60)ok=false;}
          for(let s=50;s<1330&&ok;s+=50)if(dAt(x+ux*s,z+uz*s)<50)ok=false;
          if(!ok)continue;
          let far=0;for(let s=1730;s<=4030;s+=50){const h=hAt(x+ux*s,z+uz*s);if(h==null)break;if(h>SEA_Y+5){far=s-1330;break;}}
          const score=(far?40-Math.abs(far-800)/40:0)-Math.abs(y0-(SEA_Y-14))-Math.abs(d0-350)/40;if(best&&score<=best.score)continue;
          const pts=ZS.map(l=>[x+ux*-l,z+uz*-l]); /* the pads and the other wonders only for a line that would win (all of them, for every heading, was 15 s) */
          if(pts.some(([px_,pz_])=>others.some(w=>Math.hypot(w.x-px_,w.z-pz_)<1200)||sites.some(s=>Math.hypot(s.x-px_,s.z-pz_)<400+(s.pad||0))))continue;
          const [mx,mz]=[x+ux*665,z+uz*665];
          best={x:+mx.toFixed(2),z:+mz.toFixed(2),ry:+ry.toFixed(4),ox:+x.toFixed(2),oz:+z.toFixed(2),y:+y0.toFixed(1),shore:Math.round(d0),far,score:+score.toFixed(1),cell:cellKey(...cellOf(x,z))};}}
    }finally{SEA_BED.flat--;REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  function wonderIslesFrame(st){return {x:st.ox,z:st.oz,ry:st.ry};}
  function wonderIslesBuild(){const S=WONDERS.isles,st=wonderIslesSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.isles)return null;
    const O=wonderIslesFrame(st),w2=(lx,lz)=>wonderToWorld(O,lx,lz),c=Math.cos(st.ry),s_=Math.sin(st.ry);
    const W=PKIT.wonders.isles({bed:-45,hAt:(lx,lz)=>meshH(...w2(lx,lz))-SEA_Y});
    W.sig=wonderCellSig(st);W.group.position.set(st.ox,SEA_Y,st.oz);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;W.tick=()=>{};
    const toL=(wx,wz)=>{const dx=wx-st.ox,dz=wz-st.oz;return [dx*c-dz*s_,dx*s_+dz*c];};
    S.plats=W.plats.map(p=>{const cs=[[p.x0,p.z0],[p.x1,p.z0],[p.x0,p.z1],[p.x1,p.z1]].map(([a,b])=>w2(a,b)),xs=cs.map(q=>q[0]),zs=cs.map(q=>q[1]);
      return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y:SEA_Y+p.y,wonder:'isles',isle:p.isle,inside:(wx,wz)=>{const [lx,lz]=toL(wx,wz);return lx>=p.x0&&lx<=p.x1&&lz>=p.z0&&lz<=p.z1&&(!p.inside||p.inside(lx,lz));}};});
    S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=w2(b.x,b.z);return {cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:60,cell:'wonder:isles',wonder:true};});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.reseat=()=>wonderIslesHerbs(st,W);S.reseat();
    return W;}
  // S2487 — a herb laid by a chunk where an isle's rock now stands goes, as a herb in the Spires' stone does: a sea-bed herb stood on the
  // first crown at 13.7 m (the chunk read the crown's platform as its ground). Anything within the rock's skirt (36 m past the cliff's
  // head) is taken away; run at the build and once a second, as the chunks stream in under the line.
  function wonderIslesHerbs(st,W){const HL=(ZONES.world&&ZONES.world.herbs)||[],c=Math.cos(st.ry),s_=Math.sin(st.ry);let n=0;
    for(let i=HL.length-1;i>=0;i--){const h=HL[i];if(Math.hypot(h.x-st.x,h.z-st.z)>800)continue;const dx=h.x-st.ox,dz=h.z-st.oz,lx=dx*c-dz*s_,lz=dx*s_+dz*c;
      if(!W.isles.some(I=>{const d=Math.hypot(lx,lz-I.z);return d<W.head(I.i,Math.atan2(lz-I.z,lx))+36;}))continue;
      HL.splice(i,1);h.offPad=true;h.g.visible=false;if(h.gl)h.gl.intensity=0;if(h.inst)syncHerbInstance(h);n++;}
    return n;}
  function wonderIslesDrop(){const S=WONDERS.isles;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:isles')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='isles')P.splice(i,1);S.plats=[];S.reseat=null;}
  // S2491 — the Forgotten Aqueducts (OG-104's Gatelands panel; Michael's A on #1808: a gate's halls, sealed at both chokes): the kit's
  // PKIT.wonders.aqueducts, from ruins.js, cut into a Gatelands hill. Its place, the same for every load of a seed: on a 50 m grid over the
  // Gatelands' land (the Spires' swap of REGIONS), a point and one of eight headings for the halls where the lip (16 bearings at 50 m) is
  // 76 m or more over the sea at its lowest (the datum: the water 64 m down stays 12 m over the sea, the slabs 6), rising no more than 24 m
  // round, and the ground over the halls (to 140 m along, 40 m across, past the hole) no lower than the datum less 6 (their vault's crown
  // is 10 down); no river within 170 m; 330 m clear of every pad and door, 220 m of every road's line and 1.2 km of the other Gatelands
  // wonders. It is scored on an even lip, a low head for the stair (50° round from +z in the frame) and deep ground over the halls.
  // No Gatelands ground over 74 m is flat across 120 m on seed 1 (the high country is all hillside, 16 m or more of fall), so the lip
  // follows the hill: the kit reads the ground as it was (aqGroundGrid) and the stair takes as many treads as its head's height needs.
  // One stamp of the kit's shape (inside: the hole to 6 m past its wall, the halls 8 m round) sinks the terrain 75 m under the datum, and the
  // far sheet's points round the hole with it (farR); the kit lays its own land over the sunk ground in the terrain's material and colours.
  // The walk is one platform over the kit's land (its yAt: the land as it was, the flight, the scree and the shelf, the water waded) and
  // its turned solids.
  function wonderAqueductsSite(){const S=WONDERS.aqueducts;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function'||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.aqueductsPlan)return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite(),wonderSpiresSite(),wonderIslesSite()].filter(Boolean);
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const PL=PKIT.wonders.aqueductsPlan(),SA=50*Math.PI/180;
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],gk=new Set(gl.map(c=>c.i+','+c.j)),ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(gk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    const wet=(x,z)=>{const y=rawH(x,z);return y<landH(x,z)-1.5||y<SEA_Y+2;};let best=null;
    try{for(const c of gl)for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b;if(rawH(x,z)<70)continue;
        const lipH=[];for(let k=0;k<16;k++){const t=k*Math.PI/8;lipH.push(rawH(x+Math.sin(t)*50,z+Math.cos(t)*50));}
        const lo=Math.min(...lipH),hi=Math.max(...lipH);if(lo<SEA_Y+76||hi-lo>24)continue;
        if(best&&-(hi-lo)<=best.score-8)continue; /* the hall's cover adds at most 4 and the stair takes off */
        let dry=true;for(let k=0;k<16&&dry;k++){const t=k*Math.PI/8;for(const rr of [0,60,110,170])if(wet(x+Math.sin(t)*rr,z+Math.cos(t)*rr)){dry=false;break;}}if(!dry)continue;
        for(let q=0;q<8;q++){const ry=q*Math.PI/8,cc=Math.cos(ry),ss=Math.sin(ry),W=(lx,lz)=>[x+lx*cc+lz*ss,z-lx*ss+lz*cc];
          let cover=1e9;for(let lx=-140;lx<=140;lx+=10)for(const lz of [-40,-20,0,20,40]){if(Math.hypot(lx,lz)<60)continue;cover=Math.min(cover,rawH(...W(lx,lz))-lo);if(cover<-6)break;}
          if(cover<-6)continue;const head=rawH(...W(Math.sin(SA)*50,Math.cos(SA)*50))-lo;
          const score=-(hi-lo)-head*.5+Math.min(cover,8)*.5;if(best&&score<=best.score)continue;
          if(others.some(w=>Math.hypot(w.x-x,w.z-z)<1200)||sites.some(s=>Math.hypot(s.x-x,s.z-z)<330+(s.pad||0))||doors.some(d=>Math.hypot(d.x-x,d.z-z)<330)||roads.some(([p,r])=>segD(p,r,x,z)<220))continue;
          best={x,z,ry:+ry.toFixed(4),y:+lo.toFixed(2),fall:+(hi-lo).toFixed(1),head:+head.toFixed(1),cover:+cover.toFixed(1),score:+score.toFixed(2),cell:cellKey(c.i,c.j)};}}
    }finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}
    return (S.site=best);}
  // the drawn ground as it was before the hole (the stamp switched off), on a 2 m grid in the frame over the kit's box, from the datum
  function aqGroundGrid(st,box){const G=2,NX=Math.ceil(box.x*2/G)+3,NZ=Math.ceil(box.z*2/G)+3,X0=-box.x-G,Z0=-box.z-G,H=new Float32Array(NX*NZ),S=WONDERS.aqueducts;
    if(S.stamp)S.stamp.off=true;try{for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const [x,z]=wonderToWorld(st,X0+i*G,Z0+j*G);H[j*NX+i]=meshH(x,z)-st.y;}}finally{if(S.stamp)S.stamp.off=false;}
    return (lx,lz)=>{const u=Math.max(0,Math.min(NX-1.001,(lx-X0)/G)),v=Math.max(0,Math.min(NZ-1.001,(lz-Z0)/G)),i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j,q=j*NX+i;
      return H[q]*(1-fu)*(1-fv)+H[q+1]*fu*(1-fv)+H[q+NX]*(1-fu)*fv+H[q+NX+1]*fu*fv;};}
  // the kit's land in the world's terrain material: groundColor at each point (its own slope), the rock of the lip as the prototype tints
  // it, and the new look's mask (woods and fields, no pad)
  function aqLandPaint(mesh,st){const g=mesh.geometry,P=g.attributes.position,C=g.attributes.color,N=g.attributes.normal,rock=g.userData.rock||[],c=new THREE.Color(),R=new THREE.Color(.6,.59,.56);
    const mask=new Float32Array(P.count*3);
    for(let i=0;i<P.count;i++){const [x,z]=wonderToWorld(st,P.getX(i),P.getZ(i)),h=P.getY(i)+st.y;groundColor(x,z,h,N.getY(i),c);c.lerp(R,(rock[i]||0)*.85);C.setXYZ(i,c.r,c.g,c.b);
      if(typeof LAND!=='undefined'&&LAND.on){let field=0,wood=0;for(const e of regionWeights(x,z)){if(e.w<=0)continue;field+=e.w*(LAND_FIELD_BIOMES[e.r.biome]||0);wood+=e.w*(e.r.density||0)*(e.r.trees&&e.r.trees!=='dead'?1:.3);}
        mask[i*3+1]=Math.min(1,wood*1.2)*(1-(rock[i]||0));mask[i*3+2]=Math.min(1,field)*(1-(rock[i]||0));}}
    C.needsUpdate=true;g.setAttribute('aMask',new THREE.BufferAttribute(mask,3));mesh.material=terrainMat;mesh.receiveShadow=true;}
  function wonderAqueductsBuild(){const S=WONDERS.aqueducts,st=wonderAqueductsSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.aqueducts)return null;
    const PL=PKIT.wonders.aqueductsPlan(),c=Math.cos(st.ry),s_=Math.sin(st.ry),toL=(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z;return [dx*c-dz*s_,dx*s_+dz*c];};
    const hAt=aqGroundGrid(st,PL.box);
    if(!S.stamp){S.stamp=addStamp({id:'wonder_aqueducts',kind:'wonder',x:st.x,z:st.z,r:Math.hypot(PL.X1+9,PL.OUT+9),blend:.5,y:st.y-75,farR:true,inside:(x,z)=>PL.sunk(...toL(x,z))});S.stamps=[S.stamp];
      try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}farSinkUnder();}
    const W=PKIT.wonders.aqueducts({hAt});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,st.y,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);
    const land=W.group.getObjectByName('land');if(land)aqLandPaint(land,st);
    sc.add(W.group);S.W=W;W.tick=()=>{};
    const R=Math.hypot(PL.box.x,PL.box.z);
    S.plats=[{x0:st.x-R,x1:st.x+R,z0:st.z-R,z1:st.z+R,y:st.y,wonder:'aqueducts',yAt:(wx,wz)=>{const y=W.yAt(...toL(wx,wz));return y==null?null:y+st.y;}}];S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z),q={cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:200,cell:'wonder:aqueducts',wonder:true};if(b.top!=null)q.top=b.top+st.y;return q;});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.reseat=()=>wonderAqHerbs(st);S.reseat();
    return W;}
  // a herb or a vein a chunk laid on the sunk ground (under the kit's land, or in the hole) goes: where the ground walked is not the drawn
  function wonderAqHerbs(st){const HL=(ZONES.world&&ZONES.world.herbs)||[];let n=0;
    for(let i=HL.length-1;i>=0;i--){const h=HL[i];if(Math.hypot(h.x-st.x,h.z-st.z)>190)continue;if(activeTerrainH(h.x,h.z)<=worldH(h.x,h.z)+.5)continue;
      HL.splice(i,1);h.offPad=true;h.g.visible=false;if(h.gl)h.gl.intensity=0;if(h.inst)syncHerbInstance(h);n++;}
    return n+wonderSeatVeins(st.x,st.z,190);}
  function wonderAqueductsDrop(){const S=WONDERS.aqueducts;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:aqueducts')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='aqueducts')P.splice(i,1);S.plats=[];S.reseat=null;}
  // S2524 — the Frostborn Vault (OG-104's Mark panel; Michael's A on #1823, a landmark as built, and his B on #1858, "cut it into the fell
  // there is"): the kit's PKIT.wonders.frostborn, from ruins.js, cut into a Mark fell. Its place, the same for every load of a seed: on a
  // 50 m grid over the Mark's land, 16 headings for the gorge (+z in the frame, down the fell), where the four halls' and the two abutments'
  // pads (x 112 and 145 either side, at both viaducts) lie within FB_SPREAD of each other (the datum their mean, 95 m or more over the sea,
  // so the floor 85 m down is dry), the rims beside the head stand 30 under to 45 over it, the fell 170 m behind the head no more than 30
  // under it, and the fell's own ground down the gorge's line comes down to the floor within 1.3 km (dl: there the cut runs out; frostMeasure);
  // dry at the head, the pads and the rims; and nothing of the world's in its ground (the kit's box, 800 m across and from 240 m behind the
  // head to dl + 110): no site within 120 m past its pad, no door within 60 m, no road within 50 m, no other Mark wonder within 300 m. It
  // is scored on even pads, the fell behind rising near the cliff's own 40 m, and a short run out. On seed 1 no placing passes: the two
  // fells that hold it hold the Skyfall Fields and the Northlight Altar, and every other is a town's or a road's (DECISION, Session 2524);
  // wonderFrostAt(x, z, q) measures one placing without those tests. Its ground is one stamp of a height (baseH's fn; the kit's
  // frostbornLand from the fell's own ground there), so the gorge, its walls, the pads and the ground behind the cliff are the terrain's
  // own; the stamp is natural (no pad's trodden ground in the land's mask); the far sheet goes under it (farSinkHoles' farFn). The walk:
  // the decks are platforms held only by a walker already at the deck (aqWalk's rule), the glacier and its tongue one platform over the
  // ice; the face, the cliff's foot, the piers, abutments, parapets, the broken viaduct's mullions over the ice, the halls' walls and the
  // towers are turned solids.
  const FB_SPREAD=44,FB_PADS=[[112,-40],[145,-40],[-112,-40],[-145,-40],[112,-180],[145,-180],[-112,-180],[-145,-180]];
  // the Mark's cells and their neighbours' regions in REGIONS while fn runs (the search's rule: a point's ground does not hang on what is loaded)
  function withMarkRegions(fn){const all=[...CELLS.values()],mk=new Set(all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='mark').map(c=>c.i+','+c.j));
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(mk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    try{return fn();}finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}}
  // a placing's ground: the pads' spread and their mean (the datum), the fell behind the head, the rims beside it, where the cut runs out (null: none)
  function frostMeasure(x,z,q,F,GW){const ry=q*Math.PI/8,cc=Math.cos(ry),ss=Math.sin(ry),H=(lx,lz)=>rawH(x+lx*cc+lz*ss,z-lx*ss+lz*cc);
    let lo=1e9,hi=-1e9,sum=0;for(const [a,b] of FB_PADS){const y=H(a,b);lo=Math.min(lo,y);hi=Math.max(hi,y);sum+=y;if(hi-lo>FB_SPREAD)return null;}
    const y0=sum/FB_PADS.length;if(y0<SEA_Y+95)return null;
    let behind=1e9;for(const lx of [-60,0,60])behind=Math.min(behind,H(lx,-475)-y0);if(behind<-30)return null;
    for(const lx of [-(GW+15),GW+15])for(const lz of [-280,-110,40]){const d=H(lx,lz)-y0;if(d<-30||d>45)return null;}
    for(let lz=250;lz<=1300;lz+=25){const f=F(lz);if(H(0,lz)-y0<=f+2&&H(-60,lz)-y0<=f+30&&H(60,lz)-y0<=f+30)return {x,z,ry:+ry.toFixed(4),y:+y0.toFixed(2),spread:+(hi-lo).toFixed(1),behind:+behind.toFixed(1),dl:lz};}
    return null;}
  // the fell along the cliff's line, every 2 m (the kit's base), each the mean of the 40 m round it
  function frostBase(st){const L=PKIT.wonders.frostbornLand({dl:st.dl}),XL=L.consts.XL,cc=Math.cos(st.ry),ss=Math.sin(st.ry);
    const raw=Array.from({length:XL+1},(_,i)=>{const lx=-XL+i*2,lz=L.zh(lx);return rawH(st.x+lx*cc+lz*ss,st.z-lx*ss+lz*cc)-st.y;});
    st.base=raw.map((_,i)=>{let a=0,n=0;for(let k=Math.max(0,i-10);k<=Math.min(raw.length-1,i+10);k++){a+=raw[k];n++;}return +(a/n).toFixed(2);});return st;} /* its mean over 40 m: the cliff's top an even line, not the fell's every swell */
  // a placing as the search would measure it, without its tests of what else stands there (the suite's and a picture's)
  function wonderFrostAt(x,z,q){landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);const L0=PKIT.wonders.frostbornLand();
    return withMarkRegions(()=>{const m=frostMeasure(x,z,q,L0.F,L0.consts.GW);return m?frostBase(m):null;});}
  function wonderFrostSite(){const S=WONDERS.frostborn;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function'||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.frostbornLand)return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],mark=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='mark');if(!mark.length)return null;
    const others=[wonderNorthSite()].filter(Boolean); /* S2574: not the Fields (#1892 A: the vault takes their fell; they keep clear of it) */
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const L0=PKIT.wonders.frostbornLand(),C=L0.consts,F=L0.F;
    const wet=(x,z)=>{const y=rawH(x,z);return y<landH(x,z)-1.5||y<SEA_Y+2;};let best=null;
    withMarkRegions(()=>{for(const c of mark){const x0=c.i*SIZE-1500,x1=(c.i+1)*SIZE+1500,z0=c.j*SIZE-1500,z1=(c.j+1)*SIZE+1500,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
        const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
      for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b;if(rawH(x,z)<SEA_Y+80)continue;
        for(let q=0;q<16;q++){const m=frostMeasure(x,z,q,F,C.GW);if(!m)continue;const {ry,dl}=m,cc=Math.cos(ry),ss=Math.sin(ry),W=(lx,lz)=>[x+lx*cc+lz*ss,z-lx*ss+lz*cc];
          const score=-m.spread-Math.abs(Math.min(m.behind,70)-42)*.5-dl*.01;if(best&&score<=best.score)continue;
          const toL=(X,Z)=>{const dx=X-x,dz=Z-z;return [dx*cc-dz*ss,dx*ss+dz*cc];},inBox=(X,Z,mg)=>{const [lx,lz]=toL(X,Z);return lx>-C.XL-mg&&lx<C.XL+mg&&lz>L0.box.z0-mg&&lz<dl+110+mg;};
          if(others.some(w=>inBox(w.x,w.z,300)))continue; /* the other wonders' ground 300 m clear of the vault's */
          let dry=true;for(const [lx,lz] of [...FB_PADS,[0,-300],[-90,-300],[90,-300],[0,-150],[0,0],[-90,100],[90,100],[0,-420]])if(wet(...W(lx,lz))){dry=false;break;}if(!dry)continue;
          /* nothing of the world's in the vault's ground (S2574: the ground it changes, its shape, not its box; on seed 1 the box's margins held a
             village and an outpost past its corners and a fort's door 140 m off the gorge, whose ground it leaves to the millimetre): no site's pad
             within 40 m of the shape, no door within 40 m, and no road where the cut moves the ground 2 m (a road may cross the gorge's tail where
             it runs out), nor in the cliff's ground at all */
          const near=cs.filter(t=>t.kind!=='portal'&&inBox(t.x,t.z,40+(t.pad||0))),nd=cd.filter(d=>inBox(d.x,d.z,40)),nr=cr.filter(([p,r])=>{const n=Math.ceil(Math.hypot(r.x-p.x,r.z-p.z)/20);for(let k=0;k<=n;k++)if(inBox(p.x+(r.x-p.x)*k/n,p.z+(r.z-p.z)*k/n,0))return true;return false;});
          if(near.length||nd.length||nr.length){const Lc=PKIT.wonders.frostbornLand({dl}),inS=(X,Z,mg)=>{const [lx,lz]=toL(X,Z);if(Lc.inside(lx,lz))return true;if(!mg)return false;
              for(let k=0;k<8;k++){const a=k*Math.PI/4;if(Lc.inside(lx+Math.sin(a)*mg,lz+Math.cos(a)*mg))return true;}return false;};
            if(near.some(t=>inS(t.x,t.z,40+(t.pad||0)))||nd.some(d=>inS(d.x,d.z,40)))continue;
            /* a road over the cut: the least lz where it moves the road's ground 2 m (-1: in the cliff's ground), or null */
            const cut=La=>{let lo=null;for(const [p,r] of nr){const n=Math.ceil(Math.hypot(r.x-p.x,r.z-p.z)/20);for(let k=0;k<=n;k++){const X=p.x+(r.x-p.x)*k/n,Z=p.z+(r.z-p.z)*k/n,[lx,lz]=toL(X,Z);if(!La.inside(lx,lz))continue;
                if(lz<=La.zh(lx)+12)return -1;const h0=rawH(X,Z)-m.y;if(Math.abs(La.ground(lx,lz,h0)-h0)>2)lo=lo==null?lz:Math.min(lo,lz);}}return lo;};
            /* where a road crosses the gorge's tail (seed 1: the Fields' fell, 430 m down), the cut runs out short of it: its 100 m blend back to the
               fell ends 10 m before the road, so the floor climbs to the road (a way down into the gorge) and does not cut a trench through it */
            const c0=cut(Lc);if(c0!=null){if(c0<0)continue;const d2=Math.floor((c0-110)/25)*25;if(d2<250||d2>=dl||cut(PKIT.wonders.frostbornLand({dl:d2}))!=null)continue;m.dl=d2;m.road=true;}}
          best={...m,score:+score.toFixed(2),cell:cellKey(c.i,c.j)};}}}
      if(best)frostBase(best);});
    return (S.site=best);}
  function wonderFrostLand(st){const S=WONDERS.frostborn;if(S.land&&S.land.st===st)return S.land;const L=PKIT.wonders.frostbornLand({dl:st.dl,base:st.base}),c=Math.cos(st.ry),s_=Math.sin(st.ry);
    L.st=st;L.toL=(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z;return [dx*c-dz*s_,dx*s_+dz*c];};return (S.land=L);}
  function wonderFrostStamp(st){const S=WONDERS.frostborn;if(S.stamp)return S.stamp;const L=wonderFrostLand(st),B=L.box,[x,z]=wonderToWorld(st,0,(B.z0+B.z1)/2),r=Math.hypot(B.x1,(B.z1-B.z0)/2)+4;
    S.stamp=addStamp({id:'wonder_frostborn',kind:'wonder',natural:true,x,z,r,blend:0,y:st.y,farFn:true,inside:(wx,wz)=>L.inside(...L.toL(wx,wz)),fn:(wx,wz,h)=>{const [lx,lz]=L.toL(wx,wz);return st.y+L.ground(lx,lz,h-st.y);}});S.stamps=[S.stamp];
    try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}try{refreshChunksNearWater(S.stamps);}catch(e){console.warn('wonder ground',e);}farSinkUnder();
    return S.stamp;}
  function wonderFrostBuild(){const S=WONDERS.frostborn,st=wonderFrostSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.frostborn)return null;
    const L=wonderFrostLand(st);wonderFrostStamp(st);
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);S.stamp.off=true;try{return worldH(x,z)-st.y;}finally{S.stamp.off=false;}};
    const W=PKIT.wonders.frostborn({land:L,hAt});
    W.sig=wonderCellSig(st);W.group.position.set(st.x,st.y,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);
    sc.add(W.group);S.W=W;W.tick=()=>{};
    const c=Math.cos(st.ry),s_=Math.sin(st.ry),box=(lx0,lx1,lz0,lz1)=>{const xs=[],zs=[];for(const lx of [lx0,lx1])for(const lz of [lz0,lz1]){const [x,z]=wonderToWorld(st,lx,lz);xs.push(x);zs.push(z);}return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};};
    // the decks: held where the walker's feet are at the deck already, or the ground comes up to it (the abutments' pads)
    S.plats=W.decks.map((d,i)=>{const y=st.y+d.y,hw=d.w/2+.6;return {...box(d.x0,d.x1,d.z-hw,d.z+hw),y,wonder:'frostborn',deck:i,
      inside:(wx,wz)=>{const [lx,lz]=L.toL(wx,wz);if(lx<d.x0||lx>d.x1||Math.abs(lz-d.z)>hw)return false;if(wx===px&&wz===pz&&jumpY>=y-1)return true;return meshH(wx,wz)>=y-1;}};});
    // the glacier and its tongue: the ice where it stands over the ground
    S.plats.push({...box(-C_FB.GW-5,C_FB.GW+5,C_FB.HEAD-5,165),y:st.y,wonder:'frostborn',ice:true,yAt:(wx,wz)=>{const [lx,lz]=L.toL(wx,wz);if(Math.abs(lx)>C_FB.GW+5||lz<C_FB.HEAD-5||lz>165)return null;
      const g=meshH(wx,wz)-st.y,y=W.surf(lx,lz);return y>g+.05?y+st.y:null;}});
    S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z),q={cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:400,cell:'wonder:frostborn',wonder:true,part:b.part};if(b.top!=null)q.top=b.top+st.y;return q;});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.reseat=()=>wonderFrostHerbs(st,L);S.reseat();
    return W;}
  const C_FB={GW:75,HEAD:-305}; /* the kit's frame, for the platforms' bounds */
  // a herb or a vein a chunk laid before the gorge was cut goes onto the ground as it is now, or away where the ice, a deck or a solid is over it
  function wonderFrostHerbs(st,L){const HL=(ZONES.world&&ZONES.world.herbs)||[];let n=0;
    for(let i=HL.length-1;i>=0;i--){const h=HL[i];const [lx,lz]=L.toL(h.x,h.z);if(!L.inside(lx,lz))continue;const y=worldH(h.x,h.z);
      if(activeTerrainH(h.x,h.z)>y+.5||solidAt(h.x,h.z)){HL.splice(i,1);h.offPad=true;h.g.visible=false;if(h.gl)h.gl.intensity=0;n++;}else h.g.position.y=y;if(h.inst)syncHerbInstance(h);}
    const [cx,cz]=wonderToWorld(st,0,(L.box.z0+L.box.z1)/2);return n+wonderSeatVeins(cx,cz,Math.hypot(L.box.x1,(L.box.z1-L.box.z0)/2));}
  function wonderFrostDrop(){const S=WONDERS.frostborn;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:frostborn')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='frostborn')P.splice(i,1);S.plats=[];S.reseat=null;}
  // Stormwatch (Sessions 2480 and 2526; the kit's PKIT.wonders.stormwatch, from ruins.js; OG-104's Stormwatch Ruins, the Gatelands; Michael's
  // A on #1815, empty, as built: a landmark walked for the view; his A on #1843, "raise a headland for it"), on the new look only. No Gatelands
  // shore has a flat top over a sheer cliff (Session 2480: on seed 1 none in any nation), so the fort brings its headland: one stamp of a height
  // (the kit's stormwatchLand, from the shore's own ground) raises a low shore to the prototype's land, 40 m over the sea at the brink, and
  // sinks the ground inside the kit's cliff. Its place is the same for every load of a seed: on a 50 m grid over the Gatelands' land cells
  // (getCell, all of them, the Gatelands' regions in REGIONS while it looks), a brink point on a low shore (0 to 8 m under the sea to 14 m over
  // it along 300 m of the brink line) facing open sea (under it 35 m out along that line and deeper at 70 m, and still at 150, 300, 500 and 800 m: not a channel) on one of sixteen headings
  // (the fort's -z), its land behind dry, under 37 m and over the sea's 8 m down for 110 m in, and joined to the land (dry ground 130 m and
  // 220 m in); nothing of the world's in the raised ground (the land's box, 660 m along the brink, 60 m out to 330 m in): no site within 120 m
  // past its pad, no door within 80 m, no road within 60 m, no other Gatelands wonder within 1.2 km. It is scored on the shore's own height
  // (less raised), even ground under the walls and a low brink. The walk: the kit's walls and terraces (oriented boxes) and its rim, which is
  // one platform at the rim's height over the brink's first 15 m (capAt); past the rim's front you fall to the sea.
  const SW_Y=40;
  function withGatelandsRegions(fn){const all=[...CELLS.values()],gk=new Set(all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands').map(c=>c.i+','+c.j));
    const keep=[REGIONS.slice(),PEAKS.slice(),INLETS.slice()],ring=all.filter(c=>{for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(gk.has((c.i+di)+','+(c.j+dj)))return true;return false;});
    REGIONS.length=0;PEAKS.length=0;INLETS.length=0;ring.forEach(c=>{c.regions.forEach(q=>REGIONS.push(q));c.peaks.forEach(q=>PEAKS.push(q));(c.inlets||[]).forEach(q=>INLETS.push(q));});
    try{return fn();}finally{REGIONS.length=0;PEAKS.length=0;INLETS.length=0;keep[0].forEach(q=>REGIONS.push(q));keep[1].forEach(q=>PEAKS.push(q));keep[2].forEach(q=>INLETS.push(q));}}
  // a placing's shore as the search reads it (null: it fails one of the ground's tests)
  function stormMeasure(x,z,q,lat){const ry=q*Math.PI/8+Math.PI,c=Math.cos(ry),s_=Math.sin(ry),H=(lx,lz)=>rawH(x+lx*c+lz*s_,z-lx*s_+lz*c),HF=lat?(lx,lz)=>lat(x+lx*c+lz*s_,z-lx*s_+lz*c):H,Y=SEA_Y+SW_Y;
    if(H(0,-35)>=SEA_Y-.5)return null;
    for(const [lx,lz] of [[-150,-150],[0,-150],[150,-150],[-200,-300],[0,-300],[200,-300],[-300,-500],[0,-500],[300,-500],[0,-800]])if(HF(lx,lz)>=SEA_Y-1)return null; /* open sea before it, not a channel (on the search's 50 m lattice when it has one) */
    for(const lx of [-150,-100,-50,0,50,100,150]){if(H(lx,-35)>=SEA_Y-.5||H(lx,-70)>=SEA_Y-1)return null;const b=H(lx,0);if(b<SEA_Y-8||b>SEA_Y+14)return null;}
    for(const lx of [-250,-200,200,250])if(H(lx,-35)>=SEA_Y+3)return null;
    for(const [lx,lz] of [[-100,130],[0,130],[100,130],[0,220]]){const X=x+lx*c+lz*s_,Z=z-lx*s_+lz*c,y=rawH(X,Z);if(y<SEA_Y+1||y<landH(X,Z)-1.5)return null;}
    let lo=1e9,hi=-1e9,sum=0,n=0,blo=1e9,bhi=-1e9;
    for(let lx=-150;lx<=150;lx+=50){blo=Math.min(blo,H(lx,0));bhi=Math.max(bhi,H(lx,0));for(let lz=20;lz<=110;lz+=45){const X=x+lx*c+lz*s_,Z=z-lx*s_+lz*c,y=rawH(X,Z);
      if(y>Y-3||y<SEA_Y-8||(y>=SEA_Y&&y<landH(X,Z)-1.5))return null;lo=Math.min(lo,y);hi=Math.max(hi,y);sum+=y;n++;}}
    const mean=sum/n;return {x,z,ry:+ry.toFixed(4),q,y:Y,mean:+mean.toFixed(1),spread:+(hi-lo).toFixed(1),brink:[+blo.toFixed(1),+bhi.toFixed(1)],score:+(mean*.5-(hi-lo)*.3-Math.abs((blo+bhi)/2-SEA_Y)*.3).toFixed(2)};}
  // a placing as the search would measure it, without its tests of what else stands there (the suite's and a picture's)
  function wonderStormAt(x,z,q){landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);return withGatelandsRegions(()=>stormMeasure(x,z,q));}
  function wonderStormSite(){const S=WONDERS.stormwatch;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function'||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.stormwatchLand)return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite(),wonderSpiresSite(),wonderIslesSite(),wonderAqueductsSite()].filter(Boolean);
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const B=PKIT.wonders.stormwatchLand().box;let best=null;
    /* the shore's heights on the search's own 50 m lattice, read once each: the open sea 150, 300 and 500 m out along a heading is read there first (the nearest point), and only a heading that passes is measured (3.8 M height reads and 22 s on software GL before) */
    const LAT=new Map(),lat=(x,z)=>{const i=Math.round((x-25)/50),j=Math.round((z-25)/50),k=i*100003+j;let v=LAT.get(k);if(v===undefined){v=rawH(i*50+25,j*50+25);LAT.set(k,v);}return v;};
    withGatelandsRegions(()=>{for(const c of gl){const x0=c.i*SIZE-900,x1=(c.i+1)*SIZE+900,z0=c.j*SIZE-900,z1=(c.j+1)*SIZE+900,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
        const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cr=[];roads.forEach(([p,q])=>{if(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1)return;const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/20);for(let k=0;k<=n;k++)cr.push([p.x+(q.x-p.x)*k/n,p.z+(q.z-p.z)*k/n]);}); /* the roads read every 20 m, once a cell */
      for(let a=25;a<SIZE;a+=50)for(let b=25;b<SIZE;b+=50){const x=c.i*SIZE+a,z=c.j*SIZE+b,r0=lat(x,z);if(r0<SEA_Y-8||r0>SEA_Y+14)continue;
        if(others.some(o=>Math.hypot(o.x-x,o.z-z)<1200))continue;
        for(let q=0;q<16;q++){const ry=q*Math.PI/8+Math.PI,sx=Math.sin(ry),cz=Math.cos(ry);if(lat(x-150*sx,z-150*cz)>=SEA_Y-1||lat(x-300*sx,z-300*cz)>=SEA_Y-1||lat(x-500*sx,z-500*cz)>=SEA_Y-1||lat(x+130*sx,z+130*cz)<SEA_Y+1)continue;
          {let bad=false;for(const lx of [-150,150]){const y=lat(x+lx*cz,z-lx*sx);if(y<SEA_Y-14||y>SEA_Y+20){bad=true;break;}}if(bad)continue;} /* the brink's two ends, loosely, on the lattice */
          const m=stormMeasure(x,z,q,lat);if(!m||best&&m.score<=best.score)continue;
          const cc=Math.cos(m.ry),ss=Math.sin(m.ry),inBox=(X,Z,mg)=>{const dx=X-x,dz=Z-z,lx=dx*cc-dz*ss,lz=dx*ss+dz*cc;return lx>B.x0-mg&&lx<B.x1+mg&&lz>B.z0-mg&&lz<B.z1+mg;};
          if(cs.some(t=>Math.abs(t.x-x)<700+(t.pad||0)&&Math.abs(t.z-z)<700+(t.pad||0)&&inBox(t.x,t.z,120+(t.pad||0)))||cd.some(d=>inBox(d.x,d.z,80))||cr.some(([X,Z])=>Math.abs(X-x)<520&&Math.abs(Z-z)<520&&inBox(X,Z,60)))continue;
          best={...m,cell:cellKey(c.i,c.j)};}}}});
    return (S.site=best);}
  function wonderStormLand(st){const S=WONDERS.stormwatch;if(S.land&&S.land.st===st)return S.land;const L=PKIT.wonders.stormwatchLand({sea:SEA_Y-st.y}),c=Math.cos(st.ry),s_=Math.sin(st.ry);
    L.st=st;L.toL=(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z;return [dx*c-dz*s_,dx*s_+dz*c];};return (S.land=L);}
  function wonderStormStamp(st){const S=WONDERS.stormwatch;if(S.stamp)return S.stamp;const L=wonderStormLand(st),B=L.box,[x,z]=wonderToWorld(st,0,(B.z0+B.z1)/2),r=Math.hypot(B.x1,(B.z1-B.z0)/2)+4;
    S.stamp=addStamp({id:'wonder_stormwatch',kind:'wonder',natural:true,x,z,r,blend:0,y:st.y,farFn:true,inside:(wx,wz)=>L.inside(...L.toL(wx,wz)),fn:(wx,wz,h)=>{const [lx,lz]=L.toL(wx,wz);return st.y+L.ground(lx,lz,h-st.y);}});S.stamps=[S.stamp];
    try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}try{refreshChunksNearWater(S.stamps);}catch(e){console.warn('wonder ground',e);}farSinkUnder();
    return S.stamp;}
  function wonderStormBuild(){const S=WONDERS.stormwatch,st=wonderStormSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.stormwatch)return null;
    const L=wonderStormLand(st);wonderStormStamp(st);
    const h0At=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);S.stamp.off=true;try{return worldH(x,z)-st.y;}finally{S.stamp.off=false;}};
    const W=PKIT.wonders.stormwatch((lx,lz)=>L.top(lx,lz,h0At(lx,lz)),{land:L,h0At});S.edge=L.edge;
    W.sig=wonderCellSig(st);W.group.position.set(st.x,st.y,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    S.plats=W.plats.map(p=>{const [x,z]=wonderToWorld(st,p.x,p.z),c=Math.cos(st.ry+p.ry),s_=Math.sin(st.ry+p.ry),ex=(Math.abs(c)*p.w+Math.abs(s_)*p.d)/2,ez=(Math.abs(s_)*p.w+Math.abs(c)*p.d)/2;
      return {x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez,y:p.y+st.y,wonder:'stormwatch',inside:(wx,wz)=>{const dx=wx-x,dz=wz-z;return Math.abs(dx*c-dz*s_)<p.w/2&&Math.abs(dx*s_+dz*c)<p.d/2;}};});
    /* the rim: the land's height over the brink's first 15 m, where the ground under it is sunk */
    {const xs=[],zs=[],K=L.consts;for(const lx of [-K.XL,K.XL])for(const lz of [L.box.z0,K.CAPW+20]){const [x,z]=wonderToWorld(st,lx,lz);xs.push(x);zs.push(z);}
      S.plats.push({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y:st.y,wonder:'stormwatch',rim:true,yAt:(wx,wz)=>{const y=W.capAt(...L.toL(wx,wz));return y==null?null:y+st.y;}});}
    S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z),q={cx:x,cz:z,rx:b.w/2,rz:b.d/2,c:Math.cos(st.ry+b.ry),s:Math.sin(st.ry+b.ry),h:b.h,cell:'wonder:stormwatch',wonder:true};if(b.top!=null)q.top=b.top+st.y;return q;});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    S.reseat=()=>wonderStormHerbs(st,L);S.reseat();
    return W;}
  // a herb or a vein a chunk laid before the headland was raised goes onto the ground as it is now, or away where the rim, a wall or the sunk rock is
  function wonderStormHerbs(st,L){const HL=(ZONES.world&&ZONES.world.herbs)||[];let n=0;
    for(let i=HL.length-1;i>=0;i--){const h=HL[i];const [lx,lz]=L.toL(h.x,h.z);if(!L.inside(lx,lz))continue;const y=worldH(h.x,h.z);
      if(lz<L.edge(lx)+L.consts.CAPW+1||activeTerrainH(h.x,h.z)>y+.5||solidAt(h.x,h.z)){HL.splice(i,1);h.offPad=true;h.g.visible=false;if(h.gl)h.gl.intensity=0;n++;}else h.g.position.y=y;if(h.inst)syncHerbInstance(h);}
    const [cx,cz]=wonderToWorld(st,0,(L.box.z0+L.box.z1)/2);return n+wonderSeatVeins(cx,cz,Math.hypot(L.box.x1,(L.box.z1-L.box.z0)/2));}
  function wonderStormDrop(){const S=WONDERS.stormwatch;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:stormwatch')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='stormwatch')P.splice(i,1);S.plats=[];S.reseat=null;}
  // from WORLD.tick, every frame in the open world: each wonder built within 1.6 km (checked once a second), animated while it stands.
  // A wonder's site is searched only once you stand on its island's land (the Fields' takes 0.6 s on software GL)
  // S2993 — the Shattered Ridge (Michael's C on #2356; OG-099's eighth panel; the kit's PKIT.wonders.ridge, from ridge.js), on the new look
  // only. Its place is one ridge of the Gatelands, the same for every load of a seed: on a 100 m grid over the Gatelands' land cells (getCell,
  // all of them), a point 15 m or more over the sea and one of eight bearings for the crest. The crest is the line through it along that
  // bearing: 125 and 250 m along it either way the land stands within 25 m under to 60 m over the point; 150 m off it on both sides (three
  // marks a side) the land lies 12 m or more under it, and 18 m on the two sides' mean; 40 m off it, within 25 m of it. The whole field
  // (700 by 300 m, as the prototype's) stands dry, every mark of it 3 m over the sea, kept 40 m clear of every pad, 25 m of every road's line
  // and every lake, river and door; the point 1.2 km from every other Gatelands wonder. The score asks for the prototype's ridge (45 m over
  // its sides), a crest that runs level, and the field's ground not too steep. The way up is the frame's +z, its lower side.
  // When it stands (within 1.6 km) each stack's ground has a stamp that only clears the scatter under it (noFlat: no tree grows through a
  // spire), and each column's body is a solid (two crossed boxes, an octagon about it; the stone over a man's head is not walked on).
  function wonderRidgeSite(){const S=WONDERS.ridge;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function'||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.ridge)return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite(),wonderSpiresSite(),wonderIslesSite(),wonderAqueductsSite(),wonderStormSite()].filter(Boolean);
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null),lakes=all.flatMap(c=>c.lakes||[]);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const FIELD=[];for(let lx=-350;lx<=350;lx+=50)for(let lz=-150;lz<=150;lz+=50)FIELD.push([lx,lz]);
    let best=null;
    for(const c of gl)withPlace(c.i*SIZE+SIZE/2,c.j*SIZE+SIZE/2,()=>{
      const x0=c.i*SIZE-900,x1=(c.i+1)*SIZE+900,z0=c.j*SIZE-900,z1=(c.j+1)*SIZE+900,inB=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
      const cs=sites.filter(s=>inB(s.x,s.z)||(s.pad||0)>100),cd=doors.filter(d=>inB(d.x,d.z)),cl=lakes.filter(l=>inB(l.x,l.z)),cr=roads.filter(([p,q])=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.z,q.z)<z0||Math.min(p.z,q.z)>z1));
      for(let a=50;a<SIZE;a+=100)for(let b=50;b<SIZE;b+=100){const x=c.i*SIZE+a,z=c.j*SIZE+b,h0=rawH(x,z);if(h0<SEA_Y+15)continue;
        if(others.some(o=>Math.hypot(o.x-x,o.z-z)<1200))continue;
        if(cs.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+420))continue;
        for(let k=0;k<8;k++){const ry=k*Math.PI/8,st={x,z,ry},W=(lx,lz)=>{const [X,Z]=wonderToWorld(st,lx,lz);return rawH(X,Z);};
          let ok=true,dev=0;for(const lx of [-250,-125,125,250]){const d=W(lx,0)-h0;if(d<-25||d>60){ok=false;break;}dev+=Math.abs(d);}if(!ok)continue;
          let sp=0,sn=0;for(const lx of [-150,0,150]){const p=W(lx,150),n=W(lx,-150);if(p>h0-12||n>h0-12){ok=false;break;}sp+=p;sn+=n;}if(!ok)continue;
          const prom=h0-(sp+sn)/6;if(prom<18)continue;if(Math.abs(W(0,40)-h0)>25||Math.abs(W(0,-40)-h0)>25)continue;
          let lo=1e9,steep=0;for(const [lx,lz] of FIELD){const y=W(lx,lz);if(y<SEA_Y+3){ok=false;break;}lo=Math.min(lo,y);}if(!ok)continue;
          for(const [lx,lz] of FIELD){if(Math.abs(lz)>100)continue;const g=Math.abs(W(lx+10,lz)-W(lx-10,lz))/20+Math.abs(W(lx,lz+10)-W(lx,lz-10))/20;steep+=g;}
          for(const [lx,lz] of FIELD){const [X,Z]=wonderToWorld(st,lx,lz);
            if(cs.some(s=>Math.hypot(s.x-X,s.z-Z)<(s.pad||0)+40)||cd.some(d=>Math.hypot(d.x-X,d.z-Z)<40)||cl.some(l=>Math.hypot(l.x-X,l.z-Z)<(l.r||60)+25)||cr.some(([p,q])=>segD(p,q,X,Z)<25)){ok=false;break;}
            if(typeof wildRiverNear==='function'&&(wildRiverNear(X,Z,25)||wildLakeNear(X,Z))){ok=false;break;}}
          if(!ok)continue;
          const side=sp<sn?1:-1; /* the way up from the lower side: the frame's +z */
          const score=-Math.abs(prom-45)-dev/16-steep*2;if(best&&score<=best.score)continue;
          best={x,z,ry:+(side>0?ry:ry+Math.PI).toFixed(4),y:+h0.toFixed(2),prom:+prom.toFixed(1),dev:+(dev/4).toFixed(1),score:+score.toFixed(1),cell:cellKey(c.i,c.j)};}}});
    return (S.site=best);}
  function wonderRidgeBuild(){const S=WONDERS.ridge,st=wonderRidgeSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.ridge)return null;
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.ridge(hAt);
    if(!S.stamps){S.stamps=W.stacks.map((s,i)=>{const [x,z]=wonderToWorld(st,s.x,s.z);return addStamp({id:'wonder_ridge_'+i,kind:'wonder',noFlat:true,x,z,r:s.key.startsWith('span')?16:12,blend:1,y:0});});
      try{clearScatterUnder(S.stamps);}catch(e){console.warn('wonder scatter',e);}}
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    S.sol=[];for(const b of W.sol){const [x,z]=wonderToWorld(st,b.x,b.z);for(const q of [0,Math.PI/4])S.sol.push({cx:x,cz:z,rx:b.r,rz:b.r,c:Math.cos(st.ry+q),s:Math.sin(st.ry+q),cell:'wonder:ridge',wonder:true});}
    S.sol.forEach(q=>STATIC_SOL.push(q));
    return W;}
  function wonderRidgeDrop(){const S=WONDERS.ridge;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:ridge')STATIC_SOL.splice(i,1);S.sol=[];}
  // S3005 — the Wildbloom Fens (Michael's B on #2393: a boardwalk over the water, flowers in drifts; OG-099's fourth panel; the kit's
  // PKIT.wonders.fens, from fens.js), on the new look only. Its place is one low, level stretch of the Gatelands, the same for every load of
  // a seed: on a 100 m grid over the Gatelands' land cells (getCell, all of them, the Gatelands' regions in REGIONS while it looks), a point
  // whose ground 300 m either way along x and 280 m along z (a 50 m lattice) all lies 0.3 to 10 m over the sea, so the fen sits in the land
  // and never opens to the sea; 1.2 km from every other Gatelands wonder; 420 m past every site's pad, 80 m from every door, 40 m from every
  // road's line and every lake, wild river and wild lake within the fen's box (680 by 640 m). The score asks for the lowest and most level
  // ground. The way comes in from the frame's +z. Within 1.6 km it stands: one stamp of a height lays the fen's ground (the kit's fensLand:
  // its islets and channels in the core, easing into the land over 110 m), and the water is the world's own plane at SEA_Y. The stamp is
  // calm (no surf, no shore rocks in it) and wild (no stamp to stampAt: the world's grass grows on its green islets over 0.35 m, and its trees
  // on the easing's dry ground over 1.6 m, as anywhere; nothing of the scatter stands under 1.6 m); chunks built before it are built again over it. The walk: the boardwalk is one platform whose height is the deck's within 0.8 m of the way's
  // line (deckAt), the resting platform another; the trees' trunks are solids.
  function wonderFensSite(){const S=WONDERS.fens;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function'||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.fensLand)return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);if(!RV.ready)routeWorld();
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite(),wonderSpiresSite(),wonderIslesSite(),wonderAqueductsSite(),wonderStormSite(),wonderRidgeSite()].filter(Boolean);
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null),lakes=all.flatMap(c=>c.lakes||[]);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const B=PKIT.wonders.fensLand().box,F=[];for(let lx=-300;lx<=300;lx+=50)for(let lz=-280;lz<=280;lz+=50)F.push([lx,lz]);
    const inBox=(x0,z0,X,Z,mg)=>X>x0+B.x0-mg&&X<x0+B.x1+mg&&Z>z0+B.z0-mg&&Z<z0+B.z1+mg;
    /* every point it reads is on one 50 m lattice (the grid's points and the field's marks), so each height is read once (S3005: 978 ms before) */
    const LAT=new Map(),lat=(x,z)=>{const k=Math.round(x/50)*100003+Math.round(z/50);let v=LAT.get(k);if(v===undefined){v=rawH(x,z);LAT.set(k,v);}return v;};
    let best=null;
    withGatelandsRegions(()=>{for(const c of gl){for(let a=50;a<SIZE;a+=100)for(let b=50;b<SIZE;b+=100){const x=c.i*SIZE+a,z=c.j*SIZE+b,h0=lat(x,z);if(h0<SEA_Y+.3||h0>SEA_Y+10)continue;
      if(others.some(o=>Math.hypot(o.x-x,o.z-z)<1200))continue;
      if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+420))continue;
      let ok=true,lo=1e9,hi=-1e9,sum=0;for(const [lx,lz] of F){const y=lat(x+lx,z+lz);if(y<SEA_Y+.3||y>SEA_Y+10){ok=false;break;}lo=Math.min(lo,y);hi=Math.max(hi,y);sum+=y;}
      if(!ok)continue;const mean=sum/F.length,score=-mean-(hi-lo)*1.5;if(best&&score<=best.score)continue;
      if(doors.some(d=>inBox(x,z,d.x,d.z,80))||lakes.some(l=>inBox(x,z,l.x,l.z,(l.r||60)+40))||roads.some(([p,q])=>{for(const [lx,lz] of F)if(segD(p,q,x+lx,z+lz)<40+36)return true;return false;}))continue;
      for(const [lx,lz] of F){if(typeof wildRiverNear==='function'&&(wildRiverNear(x+lx,z+lz,40)||wildLakeNear(x+lx,z+lz))){ok=false;break;}}if(!ok)continue;
      best={x,z,ry:0,y:+h0.toFixed(2),mean:+mean.toFixed(1),spread:+(hi-lo).toFixed(1),score:+score.toFixed(2),cell:cellKey(c.i,c.j)};}}});
    return (S.site=best);}
  function wonderFensLand(st){const S=WONDERS.fens;if(S.land&&S.land.st===st)return S.land;const L=PKIT.wonders.fensLand(),c=Math.cos(st.ry),s_=Math.sin(st.ry);
    L.st=st;L.toL=(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z;return [dx*c-dz*s_,dx*s_+dz*c];};return (S.land=L);}
  function wonderFensStamp(st){const S=WONDERS.fens;if(S.stamp)return S.stamp;const L=wonderFensLand(st),B=L.box,r=Math.hypot(Math.max(-B.x0,B.x1),Math.max(-B.z0,B.z1))+4;
    S.stamp=addStamp({id:'wonder_fens',kind:'wonder',natural:true,calm:true,x:st.x,z:st.z,r,blend:0,y:SEA_Y,farFn:true,
      inside:(wx,wz)=>L.weight(...L.toL(wx,wz))>0,wild:()=>true,
      fn:(wx,wz,h)=>{const [lx,lz]=L.toL(wx,wz),w=L.weight(lx,lz);return w>=1?SEA_Y+L.ground(lx,lz):h*(1-w)+(SEA_Y+L.ground(lx,lz))*w;}});S.stamps=[S.stamp];
    /* the chunks built over the land as it was go, and the stream builds them again over the fen (their scatter, grass, herbs and surf with them) */
    let n=0;for(const [key,ch] of [...chunks.entries()]){const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK;if(x0+CHUNK<st.x-r||x0>st.x+r||z0+CHUNK<st.z-r||z0>st.z+r)continue;dropChunk(key);n++;}
    if(n){lastCX=null;lastCZ=null;}
    try{farSinkUnder();}catch(e){console.warn('wonder far',e);}
    return S.stamp;}
  function wonderFensBuild(){const S=WONDERS.fens,st=wonderFensSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.fens)return null;
    const L=wonderFensLand(st);wonderFensStamp(st);
    const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z)-SEA_Y;};const W=PKIT.wonders.fens(hAt);
    // the alders and willows at the kit's points, from the world's own trees (the new look's leaf cards), one draw a kind
    /* S3086 — the alders and willows read apart (the critic, 5 Dec: "the trees are one round broadleaf shape … alder and willow do not read
       apart"): the willow kit's crown was the broadleaf's. An alder now takes the birch's template, a narrow crown high on a long trunk, in the
       green leaves and the plain brown bark (an alder's oval), and a shade darker; a willow keeps the low round crown, a silvery grey-green */
    if(typeof landTreeGeo==='function'&&typeof PROTO!=='undefined'){const SP={alder:'birch',willow:'willow'},m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),s3=new THREE.Vector3(),col=new THREE.Color();
      for(const k of ['alder','willow']){const sp=SP[k],list=W.trees.filter(t=>t.kind===k);if(!list.length||!PROTO[sp])continue;const T=landTreeMat('green'),im=new THREE.InstancedMesh(landTreeGeo(sp,false),T.mat,list.length);
        list.forEach((t,i)=>{const s=t.s*(k==='alder'?1.5:1.25);q.setFromAxisAngle(up,t.r);v.set(t.x,hAt(t.x,t.z)-.04,t.z);s3.set(s,s,s);m4.compose(v,q,s3);im.setMatrixAt(i,m4);
          if(k==='alder')col.setRGB(t.tint[0]*1.3,t.tint[1]*1.3,t.tint[2]*1.25);else col.setRGB(t.tint[0]*1.6+.14,t.tint[1]*1.5+.1,t.tint[2]*1.6+.2);im.setColorAt(i,col);});
        im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.customDepthMaterial=T.depth;im.castShadow=true;im.userData.key='trees:'+k;im.computeBoundingSphere();W.group.add(im);W.draws++;
        const g=im.geometry,tn=(g.index?g.index.count:g.attributes.position.count)/3;W.tris+=Math.round(tn*list.length);}}
    W.sig=wonderCellSig(st);W.group.position.set(st.x,SEA_Y,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    const c=Math.cos(st.ry),s_=Math.sin(st.ry),xs=[],zs=[];for(const [lx,lz] of L.way){const [x,z]=wonderToWorld(st,lx,lz);xs.push(x);zs.push(z);}
    S.plats=[{x0:Math.min(...xs)-1,x1:Math.max(...xs)+1,z0:Math.min(...zs)-1,z1:Math.max(...zs)+1,y:SEA_Y,wonder:'fens',yAt:(wx,wz)=>{const y=L.deckAt(...L.toL(wx,wz));return y==null?null:SEA_Y+y;}}];
    {const P=L.plat,[x,z]=wonderToWorld(st,P.x,P.z),ex=(Math.abs(c)*P.w+Math.abs(s_)*P.d)/2,ez=(Math.abs(s_)*P.w+Math.abs(c)*P.d)/2;
      S.plats.push({x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez,y:SEA_Y+P.y,wonder:'fens',inside:(wx,wz)=>{const [lx,lz]=L.toL(wx,wz);return Math.abs(lx-P.x)<P.w/2&&Math.abs(lz-P.z)<P.d/2;}});}
    S.plats.forEach(p=>ZONES.world.platforms.push(p));
    S.sol=W.trees.map(t=>{const [x,z]=wonderToWorld(st,t.x,t.z),r=.3*t.s*1.5;return {cx:x,cz:z,rx:r,rz:r,cell:'wonder:fens',wonder:true};});
    S.sol.forEach(q=>STATIC_SOL.push(q));
    return W;}
  function wonderFensDrop(){const S=WONDERS.fens;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W.group.traverse(m=>{if(m.isInstancedMesh&&!m.userData.key.startsWith('trees:'))m.geometry.dispose();else if(m.isMesh&&!m.isInstancedMesh)m.geometry.dispose();});S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:fens')STATIC_SOL.splice(i,1);S.sol=[];
    const P=ZONES.world.platforms;for(let i=P.length-1;i>=0;i--)if(P[i].wonder==='fens')P.splice(i,1);S.plats=[];}
  // the fen's ground colour over what groundColor laid (fens.js's: dark peat under the water, sphagnum's rust and lime at the margins, sedge
  // green on the islets, heather on the dry tops), by the stamp's weight; nothing outside it
  const FEN_PEAT=new THREE.Color(.10,.09,.06),FEN_C=new THREE.Color();
  function wonderFenTint(x,z,h,out){const S=typeof WONDERS!=='undefined'&&WONDERS.fens;if(!S||!S.stamp||S.stamp.off)return;const st=S.site,L=S.land;
    if(Math.abs(x-st.x)>S.stamp.r||Math.abs(z-st.z)>S.stamp.r)return;const [lx,lz]=L.toL(x,z),w=L.weight(lx,lz);if(w<=0)return;
    const y=h-SEA_Y,t=Math.min(1,Math.max(0,_smoothNoise(x,z,SEED+81,11)*1.6-.3)),sph=Math.max(0,_smoothNoise(x,z,SEED+82,6)-.4)*2;
    if(y<-.05)FEN_C.copy(FEN_PEAT);else if(y<.25)FEN_C.setRGB(.30+.08*sph,.30+.05*t,.11);else FEN_C.setRGB(.24+.08*t,.30+.08*t,.12+.03*t);
    if(y>.25&&_smoothNoise(x,z,SEED+83,21)>.7)FEN_C.setRGB(.40,.30,.34);
    out.lerp(FEN_C,w);}
  // S3120 — the Veilwood (Michael's C on #2481: OG-099's tenth panel as drawn, at dusk; the kit's PKIT.wonders.veilwood, from veilwood.js),
  // on the new look only. Its place is one wood of the Gatelands, the same for every load of a seed: on a 100 m grid over the Gatelands' land
  // cells (getCell, all of them; the Gatelands' regions in REGIONS while it looks), a point 6 to 40 m over the sea whose ground 250 m round it
  // (a 50 m lattice) stands dry, 3 m or more over the sea, with no more than 22 m between its lowest and highest mark; 1.2 km from every other
  // Gatelands wonder; 420 m past every site's pad, 80 m from every door, 40 m from every road's line and every lake, wild river and wild lake
  // within 260 m. The score asks for the thickest wood (the regions' tree density over the lattice, read where the wood is thickest) and then
  // the least relief. The track comes in from the frame's +z. Within 1.6 km it stands: one stamp of a height lays the dell (4 m deep at the
  // chapel, its pad level within 13 m, easing to nothing at the ring's 34 m) and keeps the scatter and the grass off the ring, the track and
  // the line from the track's view point to the chapel;
  // the chunks built before it are built again over it. In them one tree in five within 230 m stands dead (veilDeadAt, 80's scatter). The
  // chapel's walls, the arch's piers, the cross and the altar are solids; the east window's cold light is one light from the pool, lit with
  // the wisps from 18h30 to 5h30 (the wood's dusk to its dawn).
  const VEIL_DEAD_R=230;
  function wonderVeilSite(){const S=WONDERS.veilwood;if(S.site!==undefined)return S.site;S.site=null;
    if(typeof nationKeyOf!=='function'||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.veilwoodLand)return null;landmassOf(0,0);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)getCell(i,j);if(!RV.ready)routeWorld();
    const all=[...CELLS.values()],gl=all.filter(c=>c.type!=='sea'&&nationKeyOf(c.i,c.j)==='gatelands');if(!gl.length)return null;
    const others=[wonderRingSite(),wonderLoughSite(),wonderSpiresSite(),wonderIslesSite(),wonderAqueductsSite(),wonderStormSite(),wonderRidgeSite(),wonderFensSite()].filter(Boolean);
    const sites=all.flatMap(c=>c.sites),byId={};sites.forEach(t=>{byId[t.id]=t;});const doors=all.flatMap(c=>c.doors||[]).filter(d=>d.x!=null),lakes=all.flatMap(c=>c.lakes||[]);
    const roads=all.flatMap(c=>c.roadDefs||[]).map(d=>[byId[d.a],byId[d.b]]).filter(([a,b])=>a&&b);
    const segD=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/L));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);};
    const F=[];for(let lx=-250;lx<=250;lx+=50)for(let lz=-250;lz<=250;lz+=50)if(Math.hypot(lx,lz)<=260)F.push([lx,lz]);
    const LAT=new Map(),lat=(x,z)=>{const k=Math.round(x/50)*100003+Math.round(z/50);let v=LAT.get(k);if(v===undefined){v=rawH(x,z);LAT.set(k,v);}return v;};
    const DEN=new Map(),den=(x,z)=>{const k=Math.round(x/50)*100003+Math.round(z/50);let v=DEN.get(k);if(v===undefined){v=regionScalar(x,z,'density')*(dominantRegion(x,z).r.trees==='dead'?.3:1);DEN.set(k,v);}return v;};
    let best=null;
    withGatelandsRegions(()=>{for(const c of gl){for(let a=50;a<SIZE;a+=100)for(let b=50;b<SIZE;b+=100){const x=c.i*SIZE+a,z=c.j*SIZE+b,h0=lat(x,z);if(h0<SEA_Y+6||h0>SEA_Y+40)continue;
      if(others.some(o=>Math.hypot(o.x-x,o.z-z)<1200))continue;
      if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||0)+420))continue;
      let ok=true,lo=1e9,hi=-1e9;for(const [lx,lz] of F){const y=lat(x+lx,z+lz);if(y<SEA_Y+3){ok=false;break;}lo=Math.min(lo,y);hi=Math.max(hi,y);}
      if(!ok||hi-lo>22)continue;let d=0;for(const [lx,lz] of F)d+=den(x+lx,z+lz);d/=F.length;const score=d*10-(hi-lo)*.05;if(best&&score<=best.score)continue;
      if(doors.some(q=>Math.hypot(q.x-x,q.z-z)<260+80)||lakes.some(l=>Math.hypot(l.x-x,l.z-z)<260+(l.r||60)+40)||roads.some(([p,q])=>segD(p,q,x,z)<260+40))continue;
      for(const [lx,lz] of F){if(typeof wildRiverNear==='function'&&(wildRiverNear(x+lx,z+lz,40)||wildLakeNear(x+lx,z+lz))){ok=false;break;}}if(!ok)continue;
      best={x,z,ry:0,y:+h0.toFixed(2),dens:+d.toFixed(3),relief:+(hi-lo).toFixed(1),score:+score.toFixed(3),cell:cellKey(c.i,c.j)};}}});
    return (S.site=best);}
  function wonderVeilLand(st){const S=WONDERS.veilwood;if(S.land&&S.land.st===st)return S.land;const L=PKIT.wonders.veilwoodLand(),c=Math.cos(st.ry),s_=Math.sin(st.ry);
    L.st=st;L.toL=(wx,wz)=>{const dx=wx-st.x,dz=wz-st.z;return [dx*c-dz*s_,dx*s_+dz*c];};return (S.land=L);}
  function wonderVeilStamp(st){const S=WONDERS.veilwood;if(S.stamp)return S.stamp;const L=wonderVeilLand(st),R=L.ring,P=L.pad,r=L.box.r;
    /* the pad's level: the bare land at the middle, less the dell's depth (the land is read once, so the pad is the same for every load) */
    const padY=withPlace(st.x,st.z,()=>rawH(st.x,st.z))-L.dip(0,0);S.padY=padY;
    S.stamp=addStamp({id:'wonder_veilwood',kind:'wonder',natural:true,x:st.x,z:st.z,r,blend:0,y:padY,
      inside:(wx,wz)=>{const [lx,lz]=L.toL(wx,wz);return Math.hypot(lx,lz)<R||L.trackD(lx,lz,4)<3.2||L.inSight(lx,lz);}, /* the ring, the track and the line from the track's view point to the chapel (the prototype keeps its trees off both) */
      fn:(wx,wz,h)=>{const [lx,lz]=L.toL(wx,wz),d=Math.hypot(lx,lz);if(d>=R)return h;const y=h-L.dip(lx,lz);if(d<=P)return padY;if(d>=P+8)return y;const t=(d-P)/8,e=t*t*(3-2*t);return padY+(y-padY)*e;}});
    S.stamps=[S.stamp];
    let n=0;for(const [key,ch] of [...chunks.entries()]){const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK,RR=Math.max(r,VEIL_DEAD_R)+4;if(x0+CHUNK<st.x-RR||x0>st.x+RR||z0+CHUNK<st.z-RR||z0>st.z+RR)continue;dropChunk(key);n++;}
    if(n){lastCX=null;lastCZ=null;}
    return S.stamp;}
  /* 80's scatter: one tree in five within VEIL_DEAD_R of the chapel stands dead (C's "dead and twisted trees all through it"), by its own die */
  function veilDeadAt(x,z,gx,gz){const S=typeof WONDERS!=='undefined'&&WONDERS.veilwood;if(!S||!S.stamp)return false;const st=S.site;
    if(Math.abs(x-st.x)>VEIL_DEAD_R||Math.abs(z-st.z)>VEIL_DEAD_R||Math.hypot(x-st.x,z-st.z)>VEIL_DEAD_R)return false;return hash01(gx,gz,17)<.22;}
  function wonderVeilBuild(){const S=WONDERS.veilwood,st=wonderVeilSite();if(!st||typeof PKIT==='undefined'||!PKIT.wonders||!PKIT.wonders.veilwood)return null;
    wonderVeilStamp(st);const hAt=(lx,lz)=>{const [x,z]=wonderToWorld(st,lx,lz);return meshH(x,z);};const W=PKIT.wonders.veilwood(hAt);
    W.sig=wonderCellSig(st);W.group.position.set(st.x,0,st.z);W.group.rotation.y=st.ry;W.group.userData.noBake=true;W.group.updateMatrixWorld(true);sc.add(W.group);S.W=W;
    S.sol=W.sol.map(b=>{const [x,z]=wonderToWorld(st,b.x,b.z),ry=st.ry+b.ry;return {cx:x,cz:z,rx:b.hx,rz:b.hz,c:Math.cos(ry),s:Math.sin(ry),cell:'wonder:veilwood',wonder:true};});S.sol.forEach(q=>STATIC_SOL.push(q));
    {const [x,z]=wonderToWorld(st,W.light.x,W.light.z);S.light=regLight(0x8cf2e6,0,16,'wonder:veilwood');S.light.position.set(x,W.light.y,z);}
    S._night=null;const tick=W.tick;W.tick=(t,awake)=>{const h=hourNow(),on=h>=18.5||h<5.5;if(on!==S._night){S._night=on;W.night(on);if(S.light)S.light.intensity=on?2.4:0;}tick(t,awake);};W.tick(0,false);
    return W;}
  function wonderVeilDrop(){const S=WONDERS.veilwood;if(S.W){if(S.W.group.parent)S.W.group.parent.remove(S.W.group);S.W.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});S.W=null;}
    for(let i=STATIC_SOL.length-1;i>=0;i--)if(STATIC_SOL[i].cell==='wonder:veilwood')STATIC_SOL.splice(i,1);S.sol=[];
    unregLights('wonder:veilwood');S.light=null;S._night=null;}
  /* the wood's own air (C: "the wood at dusk in a cold blue-green haze"): within 170 m of the chapel the fog is tinted cold (less red, a
     little less green) and held to at least 0.009 (the prototype's dusk 0.014 read as night by day here), easing out to nothing at 300 m.
     From 80's atmosphere, after the weather has had its say; nothing while the wood is not built. -> the share, 0 to 1 */
  function veilHaze(fog){const S=typeof WONDERS!=='undefined'&&WONDERS.veilwood;if(!S||!S.W||typeof LAND==='undefined'||!LAND.on)return 0;const st=S.site,d=Math.hypot(px-st.x,pz-st.z);if(d>=300)return 0;
    const w=1-sstep(170,300,d);fog.r*=1-.28*w;fog.g*=1-.06*w;WX.fogFloor=Math.max(WX.fogFloor,.009*w);return w;}
  // the wood's floor over what groundColor laid (veilwood.js's): the track worn to earth, the ring's floor old litter with no moss
  const VEIL_EARTH=new THREE.Color(.57,.49,.42),VEIL_C=new THREE.Color();
  function wonderVeilTint(x,z,h,out){const S=typeof WONDERS!=='undefined'&&WONDERS.veilwood;if(!S||!S.stamp)return;const st=S.site,L=S.land;
    if(Math.abs(x-st.x)>S.stamp.r||Math.abs(z-st.z)>S.stamp.r)return;const [lx,lz]=L.toL(x,z),d=Math.hypot(lx,lz);
    if(d<L.ring+4){const w=Math.min(1,(L.ring+4-d)/8),m=_smoothNoise(x,z,SEED+91,9);VEIL_C.setRGB(.42+.06*m,.38+.05*m,.33+.03*m);out.lerp(VEIL_C,w*.8);}
    const t=L.trackD(lx,lz,3);if(t<1.6)out.copy(VEIL_EARTH);else if(t<2.6)out.lerp(VEIL_EARTH,.4);}
  const WONDER_KINDS=[{k:'skyfall',nation:'mark',site:wonderSkyfallSite,build:wonderSkyfallBuild,drop:wonderSkyfallDrop},{k:'orrery',nation:'aurenne',site:wonderOrrerySite,build:wonderOrreryBuild,drop:wonderOrreryDrop},{k:'lough',nation:'gatelands',site:wonderLoughSite,build:wonderLoughBuild,drop:wonderLoughDrop},{k:'ring',nation:'gatelands',site:wonderRingSite,build:wonderRingBuild,drop:wonderRingDrop},{k:'northlight',nation:'mark',site:wonderNorthSite,build:wonderNorthBuild,drop:wonderNorthDrop},{k:'spires',nation:'gatelands',site:wonderSpiresSite,build:wonderSpiresBuild,drop:wonderSpiresDrop},{k:'scarred',nation:'aurenne',site:wonderScarredSite,build:wonderScarredBuild,drop:wonderScarredDrop},{k:'isles',nation:'gatelands',site:wonderIslesSite,build:wonderIslesBuild,drop:wonderIslesDrop},{k:'aqueducts',nation:'gatelands',site:wonderAqueductsSite,build:wonderAqueductsBuild,drop:wonderAqueductsDrop},{k:'frostborn',nation:'mark',site:wonderFrostSite,build:wonderFrostBuild,drop:wonderFrostDrop},{k:'stormwatch',nation:'gatelands',site:wonderStormSite,build:wonderStormBuild,drop:wonderStormDrop},{k:'ridge',nation:'gatelands',site:wonderRidgeSite,build:wonderRidgeBuild,drop:wonderRidgeDrop},{k:'fens',nation:'gatelands',site:wonderFensSite,build:wonderFensBuild,drop:wonderFensDrop},{k:'veilwood',nation:'gatelands',site:wonderVeilSite,build:wonderVeilBuild,drop:wonderVeilDrop}];
  function tickWonders(){if(typeof LAND==='undefined'||!LAND.on)return;const t=performance.now(),due=t-WONDERS._t>1000||WONDERS._t===0&&WONDER_KINDS.some(K=>!WONDERS[K.k].W);if(due)WONDERS._t=t;
    let nk=null;for(const K of WONDER_KINDS){const S=WONDERS[K.k];
      if(S.W&&S.W.group.parent!==sc)K.drop(); /* the world's scene was built again */
      if(due){if(S.site===undefined){if(nk===null)nk=nationKeyOf(...cellOf(px,pz));if(nk!==K.nation)continue;}
        const st=K.site();if(!st)continue;const near=Math.hypot(px-st.x,pz-st.z)<WONDERS.near;
        if(near&&S.W&&S.W.sig!==wonderCellSig(st))K.drop(); /* a cell under it came or went: build it over the ground as it is now */
        if(near&&!S.W)K.build();else if(!near&&S.W)K.drop();}
      if(due&&S.W&&S.herbR&&S.site)wonderSeatHerbs(S.site.x,S.site.z,S.herbR); /* S2410 — a chunk streamed in under it since */
      if(due&&S.W&&S.reseat)S.reseat(); /* S2487 — the isles' own: what a chunk laid under their rock */
      if(S.W)S.W.tick(t/1000,wonderAwake());}}
  // S2431 — no chunk foe on a wonder's ground (S2409's needs-eyes: foes stood inside the Northlight Altar's ring). A wonder is a stamp,
  // not a site in its cell, so spawnChunkEncounters' pad test never saw one. Each wonder's ground is a circle (its flattening stamp and its
  // blend; the Fields' 300 m field; the Spires' way up the strand), and a chunk whose centre is within it + 70 m spawns no foes, as a pad.
  // A wonder whose place is not yet searched is searched here when the chunk is on its island, as tickWonders would within the second.
  // The wild animals (tickWildSpawn) are not foes and still graze there. Only on the new look, where the wonders stand.
  function wonderFoeGround(k,st){
    if(k==='skyfall')return {x:st.x,z:st.z,r:150};
    if(k==='orrery')return {x:st.x,z:st.z,r:44};
    if(k==='lough')return {x:st.x,z:st.z,r:58};
    if(k==='ring')return {x:st.x,z:st.z,r:128};
    if(k==='northlight')return {x:st.x,z:st.z,r:96};
    if(k==='scarred'){const [x,z]=wonderToWorld(st,60,60);return {x,z,r:170};}
    if(k==='isles')return {x:st.x,z:st.z,r:200};
    if(k==='frostborn'){const L=wonderFrostLand(st),[x,z]=wonderToWorld(st,0,(L.box.z0+L.box.z1)/2);return {x,z,r:Math.hypot(L.box.x1*.8,(L.box.z1-L.box.z0)/2)};} /* S2524 — the gorge, the halls, the towers and the land behind the cliff */
    if(k==='aqueducts')return {x:st.x,z:st.z,r:170}; /* S2491 — the kit's land, the halls' length and the hole */ /* S2487 — the third isle's water at the line's middle (720 m, the whole line, reached the shore's chunks) */
    if(k==='stormwatch'){const [x,z]=wonderToWorld(st,0,130);return {x,z,r:360};} /* S2526 — the raised land, the brink to 320 m in */
    if(k==='spires'){const [x,z]=wonderToWorld(st,0,(st.spit+5)/2);return {x,z,r:(st.spit+95)/2+11};}
    if(k==='ridge')return {x:st.x,z:st.z,r:200}; /* S2993 — the crest and the spires' flanks */
    if(k==='fens')return {x:st.x,z:st.z,r:300}; /* S3005 — the fen's core */
    if(k==='veilwood')return {x:st.x,z:st.z,r:120}; /* S3120 — the chapel, its ring and the track's last stretch */
    return null;}
  function wonderFoeClear(x,z){if(typeof LAND==='undefined'||!LAND.on)return false;let nk=null;
    for(const K of WONDER_KINDS){const S=WONDERS[K.k];
      if(S.site===undefined){if(nk===null)nk=nationKeyOf(...cellOf(x,z));if(nk!==K.nation)continue;}
      const st=K.site();if(!st)continue;const G=wonderFoeGround(K.k,st);if(G&&Math.hypot(x-G.x,z-G.z)<G.r+70)return true;}
    return false;}
  const SETTLE_MAT=VC_MAT;
