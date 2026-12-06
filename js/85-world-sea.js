  // ── Ships on the shape kit (backlog H.5b, Session 168) ──
  // A hull is lofted, not boxed: stations along the length, each a round-bilged section from the keel to the gunwale,
  // fining to a stem at the bow and a transom or sternpost aft, the gunwale rising to both ends; each row of faces is a
  // strake with its own shade, tarred below the waterline. Deck, rails, wale, keel and stem, rudder, bowsprit, rigging
  // and sails are baked with it into one vertex-coloured geometry: one draw call a ship, as before. The frame is the
  // game's: the mesh sits at SEA_Y, +z is the prow, the deck is flat at 1.0 (DECK_Y), the wheel at -L/2+2.8, the hatch at
  // L/2-3.2. The deck you can stand on follows the hull's breadth (mesh.userData.deckAt), not the old box's rectangle.
  // Prototype: docs/prototypes/boats (Michael, 27 Sep: the rigs per class, the pirate and merchant looks; the sails
  // filled, ratlines, the spritsail brought in).
  const SHIP_MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,side:THREE.DoubleSide});
  const SHIP_DECK=1.0;
  function ShipBake(){this.parts=[];}
  {const _e=new THREE.Euler(0,0,0,'YXZ'),_q=new THREE.Quaternion();
    ShipBake.prototype.add=function(geo,p,r,s,col){_e.set(r?r[0]:0,r?r[1]:0,r?r[2]:0,'YXZ');_q.setFromEuler(_e);
      const m=new THREE.Matrix4().compose(new THREE.Vector3(p?p[0]:0,p?p[1]:0,p?p[2]:0),_q,new THREE.Vector3(s?s[0]:1,s?s[1]:1,s?s[2]:1));
      this.parts.push([geo,m,col==null?null:new THREE.Color(col)]);return this;};}
  // a part between two points (spars, stays, shrouds, ratlines)
  ShipBake.prototype.rod=function(a,b,r0,r1,col,seg){const A=new THREE.Vector3(a[0],a[1],a[2]),B=new THREE.Vector3(b[0],b[1],b[2]),d=B.clone().sub(A),L=d.length();
    const g=new THREE.CylinderGeometry(r1==null?r0:r1,r0,L,seg||5,1,true);g.translate(0,L/2,0);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    this.parts.push([g,new THREE.Matrix4().compose(A,q,new THREE.Vector3(1,1,1)),new THREE.Color(col)]);return this;};
  ShipBake.prototype.bake=function(){
    let n=0;const flat=this.parts.map(([g,m,c])=>{const gg=g.index?g.toNonIndexed():g.clone();g.dispose();gg.applyMatrix4(m);if(!gg.attributes.normal)gg.computeVertexNormals();n+=gg.attributes.position.count;return [gg,c];});
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
    flat.forEach(([g,c])=>{const p=g.attributes.position,nn=g.attributes.normal,vc=g.attributes.color;
      for(let i=0;i<p.count;i++,o++){pos[o*3]=p.getX(i);pos[o*3+1]=p.getY(i);pos[o*3+2]=p.getZ(i);nor[o*3]=nn.getX(i);nor[o*3+1]=nn.getY(i);nor[o*3+2]=nn.getZ(i);
        if(c){col[o*3]=c.r;col[o*3+1]=c.g;col[o*3+2]=c.b;}else{col[o*3]=vc.getX(i);col[o*3+1]=vc.getY(i);col[o*3+2]=vc.getZ(i);}}g.dispose();});
    const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('color',new THREE.BufferAttribute(col,3));
    out.computeBoundingBox();out.computeBoundingSphere();return out;};
  const shC=x=>new THREE.Color(x);
  // the hull: o {L,W,draft,sheer,bowRise,sternRise,stem,transom,full,strakes,bottom,wale,band,rows,stations}
  // returns the geometry, a transom, at(z) -> {b half-breadth at the gunwale, g gunwale height, k keel}, and the keel and gunwale lines
  function shipHull(o){
    const D=SHIP_DECK,L=o.L,W=o.W,NS=o.stations||28,NR=o.rows||12,zs=-L/2-(o.transom?.15:.6),zb=L/2+(o.stem||2.2);
    const rows=[],kpts=[],gpts=[];const U=u=>zs+(zb-zs)*u;
    const breadth=u=>{const z=U(u);let k=1;
      if(z>L/2-2.4){const t=(z-(L/2-2.4))/(zb-(L/2-2.4));k=Math.max(.015,1-Math.pow(t,o.full||1.7));}
      if(z<-L/2+2.2){const t=(-L/2+2.2-z)/(-L/2+2.2-zs);k=Math.min(k,1-Math.pow(t,2.2)*(1-(o.transom||.12)));}
      return W/2*k;};
    const gun=u=>{const z=U(u),t=z/(L/2);return D+(o.sheer||.45)+(t>0?(o.bowRise||.5)*Math.pow(Math.max(0,t),2.2):(o.sternRise||.35)*Math.pow(-t,2.4));};
    const keel=u=>{const z=U(u);let y=-(o.draft||1.1);
      if(z>L/2-3.5){const t=(z-(L/2-3.5))/(zb-(L/2-3.5));y+=(gun(u)-.05-y)*Math.pow(t,2.1);}
      if(z<-L/2+1.5){const t=(-L/2+1.5-z)/(-L/2+1.5-zs);y+=(o.transom?(.55+.3*t):1.2)*t*t;}
      return y;};
    for(let s=0;s<=NS;s++){const u=s/NS,z=U(u),b=breadth(u),g=gun(u),k=keel(u);kpts.push(new THREE.Vector3(0,k,z));gpts.push(new THREE.Vector3(b,g,z));
      const ring=[];for(let j=0;j<=NR;j++){const th=j/NR*Math.PI/2;const sx=Math.pow(Math.sin(th),.45),cy=Math.pow(Math.cos(th),.55);
        const flare=1+.05*Math.max(0,(1-cy)-.6);ring.push([b*sx*flare,g-(g-k)*cy,z]);}
      rows.push(ring);}
    const pos=[],colr=[];const push=(a,c)=>{pos.push(a[0],a[1],a[2]);colr.push(c.r,c.g,c.b);};
    const strake=(j,y,s)=>{if(y<.08)return shC(o.bottom||0x2e2620);if(o.wale&&y>D-.28&&y<D-.02)return shC(o.wale);
      if(o.band&&y>D+.02)return shC(o.band);const base=shC(o.strakes[j%o.strakes.length]);return base.multiplyScalar(.94+.06*((s*7)%3)/2);};
    for(let s=0;s<NS;s++)for(let j=0;j<NR;j++)for(const side of [1,-1]){
      const a=rows[s][j],b=rows[s+1][j],c=rows[s+1][j+1],d=rows[s][j+1];const f=q=>[q[0]*side,q[1],q[2]];
      const col=strake(NR-1-j,(a[1]+c[1])/2,Math.floor(s/4));
      const tri=side>0?[a,b,c,a,c,d]:[a,c,b,a,d,c];for(const q of tri)push(f(q),col);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));
    geo.computeVertexNormals();shipSmoothNormals(geo);
    let tgeo=null;if(o.transom){const r=rows[0],cz=r[0][2],tp=[],tc=[];const col=shC(o.transomCol||o.strakes[0]).multiplyScalar(.85);
      for(let j=0;j<NR;j++)for(const side of [1,-1]){const a=r[j],d=r[j+1];const f=q=>[q[0]*side,q[1],cz];
        const quad=[a,d,[0,d[1],cz],[0,a[1],cz]];const ix=side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const i of ix){const q=f(quad[i]);tp.push(q[0],q[1],q[2]);tc.push(col.r,col.g,col.b);}}
      tgeo=new THREE.BufferGeometry();tgeo.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tgeo.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));tgeo.computeVertexNormals();}
    const at=z=>{const u=Math.min(1,Math.max(0,(z-zs)/(zb-zs)));return {b:breadth(u),g:gun(u),k:keel(u)};};
    return {geo,tgeo,at,kpts,gpts,zs,zb};
  }
  // smooth normals across faces that share a point: the strakes are coloured flat, the hull shades round
  function shipSmoothNormals(g){const p=g.attributes.position,n=g.attributes.normal,m=new Map();const key=i=>`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for(let i=0;i<p.count;i++){const k=key(i);let v=m.get(k);if(!v)m.set(k,v=new THREE.Vector3());v.x+=n.getX(i);v.y+=n.getY(i);v.z+=n.getZ(i);}
    for(let i=0;i<p.count;i++){const v=m.get(key(i)).clone().normalize();n.setXYZ(i,v.x,v.y,v.z);}}
  // the deck: planks fore and aft, clipped to the hull's breadth. deckAt(z) is the half-breadth you can stand on there
  function shipDeck(B,H,L,cols){const y=SHIP_DECK,NZ=24,NP=9;const pos=[],col=[];const z0=-L/2-.05,z1=H.zb-.5;
    for(let s=0;s<NZ;s++){const za=z0+(z1-z0)*s/NZ,zb=z0+(z1-z0)*(s+1)/NZ;const ba=H.at(za).b*.97,bb=H.at(zb).b*.97;
      for(let p=0;p<NP;p++){const fa=-1+2*p/NP,fb=-1+2*(p+1)/NP;const c=shC(cols[(p+(s>>3))%cols.length]);
        const q=[[ba*fa,y,za],[ba*fb,y,za],[bb*fb,y,zb],[bb*fa,y,zb]];for(const i of [0,2,1,0,3,2]){pos.push(q[i][0],q[i][1],q[i][2]);col.push(c.r,c.g,c.b);}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();B.add(g);
    return {z0,z1,at:z=>z<z0||z>z1?0:H.at(z).b*.97};}
  function shipRail(B,H,r,col,dy){for(const side of [1,-1]){const pts=H.gpts.filter((q,i)=>i%2===0||i===H.gpts.length-1).map(q=>new THREE.Vector3(q.x*side,q.y+(dy||0),q.z));
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),28,r,5,false),null,null,null,col);}}
  function shipWale(B,H,y,r,col){for(const side of [1,-1]){const pts=[];for(let z=H.zs+.2;z<H.zb-.6;z+=.6){const b=H.at(z).b;pts.push(new THREE.Vector3(b*side*1.01,y,z));}
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,r,4,false),null,null,null,col);}}
  function shipKeel(B,H,r,col,top){const pts=H.kpts.filter((q,i)=>i%2===0).map(q=>q.clone());const last=H.kpts[H.kpts.length-1];pts.push(new THREE.Vector3(0,last.y+(top||.35),last.z+.12));
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,r,5,false),null,null,null,col);}
  // a square sail, filled: it bellies forward most in the middle and low down, the foot curving up at the clews, the
  // leeches drawn in a little, the way a sail full of wind hangs from its yard
  function shipSail(B,w0,w1,h,belly,col,seam,at){const nx=8,ny=8,pos=[],cl=[];const c0=shC(col),c1=shC(seam||col);
    const P=(i,j)=>{const t=j/ny,u=i/nx,w=w1+(w0-w1)*t,s=Math.sin(Math.PI*u);const x=(u-.5)*w*(1-.06*Math.sin(Math.PI*t));
      const y=-h*t+h*.1*t*t*(1-s);const bz=belly*s*Math.pow(Math.sin(Math.PI*(.12+.8*t)),.8)*(.75+.25*t);return [x,y,bz];};
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];const c=(i%2?c1:c0);for(const k of [0,1,2,0,2,3])pos.push(q[k][0],q[k][1],q[k][2]),cl.push(c.r,c.g,c.b);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeVertexNormals();
    B.add(g,at);}
  // the wheel is its own small mesh on the hull, so it can turn with the helm
  function shipWheelMesh(){const B=new ShipBake(),W=0x5a3a1c;B.add(SK.torus(.4,.045,6,14),[0,0,0],0,null,W);
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2;B.rod([Math.cos(a)*.1,Math.sin(a)*.1,0],[Math.cos(a)*.56,Math.sin(a)*.56,0],.022,.018,W,4);}
    B.add(SK.cyl(.08,.1,.1,8),[0,0,0],[Math.PI/2,0,0],null,0x3a2410);const m=new THREE.Mesh(B.bake(),SHIP_MAT);m.castShadow=true;return m;}
  function shipHatch(B,z){const D=SHIP_DECK;B.add(new THREE.BoxGeometry(1.3,.14,1.3),[0,D+.07,z],0,null,0x4a3018);
    for(let k=-2;k<=2;k++)B.add(new THREE.BoxGeometry(1.1,.04,.12),[0,D+.15,z+k*.22],0,null,0x2e1e10);
    B.add(SK.torus(.1,.022,5,10),[.34,D+.16,z],[Math.PI/2,0,0],null,0x2a2622);}
  function shipBarrel(B,x,z,col){const y=SHIP_DECK;if(B.props)B.props.push({x,z,r:.26});B.add(SK.lathe([[.001,0],[.2,0],[.24,.12],[.26,.25],[.24,.38],[.2,.5],[.001,.5]],10),[x,y,z],0,null,col||0x7a5228);
    for(const h of [.06,.44])B.add(SK.torus(.235,.018,5,10),[x,y+h,z],[Math.PI/2,0,0],null,0x3a3530);}
  function shipCrate(B,x,z,s,ry){const y=SHIP_DECK;if(B.props)B.props.push({x,z,hx:s/2,hz:s/2,ry:ry||0});B.add(new THREE.BoxGeometry(s,s*.8,s),[x,y+s*.4,z],[0,ry||0,0],null,0x8a6a38);B.add(new THREE.BoxGeometry(s*1.02,s*.12,s*1.02),[x,y+s*.4,z],[0,ry||0,0],null,0x5a4020);}
  function shipLantern(B,x,y,z){B.rod([x,y-.5,z],[x,y,z],.03,.03,0x2a2622,4);B.add(SK.cyl(.08,.1,.22,6),[x,y+.11,z],0,null,0xffc860);B.add(SK.cone(.12,.1,6),[x,y+.27,z],0,null,0x2a2622);}
  // shrouds from the chains at the gunwale to the masthead, and ratlines across them every .42 up to climb by
  function shipShrouds(B,H,z,top,n,dz,rc){for(const s of [1,-1]){const ends=[];for(let k=0;k<n;k++){const zz=z-dz*(n-1)/2+k*dz;const a=H.at(zz);const lo=[a.b*s*1.02,a.g-.1,zz],hi=[.13*s,top,z];B.rod(lo,hi,.02,.02,rc,3);ends.push([lo,hi]);}
    if(n<2)continue;const lo0=ends[0][0][1],steps=Math.floor((top-lo0)*.62/.42);
    for(let q=1;q<=steps;q++){const pts=ends.map(([lo,hi])=>{const t=q*.42/(top-lo[1]);return [lo[0]+(hi[0]-lo[0])*t,lo[1]+(hi[1]-lo[1])*t,lo[2]+(hi[2]-lo[2])*t];});
      for(let k=0;k<pts.length-1;k++)B.rod(pts[k],pts[k+1],.011,.011,rc,3);}}}
  // a gaff sail aft of a mast: boom at bY, gaff peaking up from gY, the sail between them filled to leeward
  function shipGaff(B0,mz0,bY,gY,boomL,gaffL,lk,rigs){const B=rigs?new ShipBake():B0,mz=rigs?0:mz0;B.rod([0,bY,mz-.1],[0,bY+.25,mz-boomL],.07,.05,0x5a3c1e,6);B.rod([0,gY,mz-.1],[0,gY+gaffL*.3,mz-gaffL],.06,.045,0x5a3c1e,6);
    const nx=8,ny=8,pos=[],cl=[];const c0=shC(lk.sail),c1=shC(lk.seam);
    const Pm=(i,j)=>{const t=i/nx,v=j/ny;const zf=mz-.15-t*(v*(gaffL-.2)+(1-v)*(boomL-.3));const yb=bY+.1+.25*t,yt=gY-.05+gaffL*.3*t;const y=yb+(yt-yb)*v;
      return [1.05*Math.pow(Math.sin(Math.PI*t),.85)*Math.sin(Math.PI*(.12+.8*v))*(1-.35*v),y,zf];};
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[Pm(i,j),Pm(i+1,j),Pm(i+1,j+1),Pm(i,j+1)];const c=j%2?c1:c0;for(const k of [0,1,2,0,2,3])pos.push(q[k][0],q[k][1],q[k][2]),cl.push(c.r,c.g,c.b);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeVertexNormals();B.add(g);
    if(rigs)rigs.push({geo:B.bake(),z:mz0,type:'gaff'});}
  // a mast with a top, its shrouds and ratlines, the yard and a square sail (and a topsail over it)
  function shipSquareMast(B,H,z,h,yardW,sailH,o){const D=SHIP_DECK,mc=o.mast||0x5a3c1e,rc=o.rope||0x2e2820;const foot=D-.8;if(B.props)B.props.push({x:0,z,r:.17*o.k});
    B.add(SK.cyl(.1*o.k,.17*o.k,h+.8,8),[0,foot+(h+.8)/2,z],0,null,mc);
    if(o.top)B.add(SK.cyl(.42*o.k,.3*o.k,.14,10),[0,D+h*.72,z],0,null,mc);
    shipShrouds(B,H,z,D+h*.72,3,.55,rc);
    // S330 — the yards and sails a rig of their own (o.rigs), braced round the mast by shipTrim
    const R=o.rigs?new ShipBake():B,zr=o.rigs?0:z;
    const yy=D+h*.66;R.rod([-yardW/2,yy,zr+.18],[yardW/2,yy,zr+.18],.06*o.k,.06*o.k,mc,6);
    shipSail(R,yardW*.94,yardW*1.02,sailH,yardW*.11,o.sail,o.seam,[0,yy-.05,zr+.22]);
    if(o.topsail){const y2=D+h*.95;R.rod([-yardW*.35,y2,zr+.14],[yardW*.35,y2,zr+.14],.045,.045,mc,6);shipSail(R,yardW*.66,yardW*.84,h*.2,yardW*.07,o.sail,o.seam,[0,y2-.04,zr+.18]);}
    if(o.rigs)o.rigs.push({geo:R.bake(),z,type:'square'});
    return yy;}
  // a three-cornered sail, filled: head, tack and clew, bellied to leeward (+x) most in its middle (the sloop's jib, the cutter's headsails)
  function shipTriSail(B,jh,jt,jc,col,belly){const jp=[],jcl=[];const N=7;const c=shC(col),bl=belly==null?12:belly*8;
    const pt=(a,b)=>{const w=1-a-b;return [jh[0]*w+jt[0]*a+jc[0]*b+bl*a*b*w,jh[1]*w+jt[1]*a+jc[1]*b,jh[2]*w+jt[2]*a+jc[2]*b];};
    for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){const A=pt(i/N,j/N),Bq=pt((i+1)/N,j/N),Cq=pt(i/N,(j+1)/N);jp.push(...A,...Bq,...Cq);jcl.push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b);
      if(j<N-i-1){const Dq=pt((i+1)/N,(j+1)/N);jp.push(...Bq,...Dq,...Cq);jcl.push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b);}}
    const jg=new THREE.BufferGeometry();jg.setAttribute('position',new THREE.Float32BufferAttribute(jp,3));jg.setAttribute('color',new THREE.Float32BufferAttribute(jcl,3));jg.computeVertexNormals();B.add(jg);}
  // a lateen in the mast's own frame: a long yard slung at ym across the mast, low forward and high aft, the sail hung
  // under it to a clew aft near the deck, bellied to leeward; seams run down from the yard
  function shipLateen(B,ym,yl,drop,lk){const D=SHIP_DECK,f=[0,ym-drop*.42,yl*.42],a=[0,ym+drop*.62,-yl*.58];
    B.rod(f,a,.06,.04,0x5a3c1e,6);const cl=[0,D+1.15,-yl*.42];const tk=[0,f[1]-.05,f[2]-.1],hd=[0,a[1]-.08,a[2]+.1];
    const nx=8,ny=7,pos=[],col=[];const c0=shC(lk.sail),c1=shC(lk.seam);
    const P=(i,j)=>{const u=i/nx,v=j/ny;const top=[tk[0]+(hd[0]-tk[0])*u,tk[1]+(hd[1]-tk[1])*u,tk[2]+(hd[2]-tk[2])*u];
      const bot=[tk[0]+(cl[0]-tk[0])*u,tk[1]+(cl[1]-tk[1])*u,tk[2]+(cl[2]-tk[2])*u];
      const x=1.3*Math.sin(Math.PI*u)*Math.sin(Math.PI*(.15+.75*v))*(1-.3*v)*Math.min(1,u*4);return [x,top[1]+(bot[1]-top[1])*v,top[2]+(bot[2]-top[2])*v];};
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];const c=i%2?c1:c0;for(const k of [0,1,2,0,2,3])pos.push(q[k][0],q[k][1],q[k][2]),col.push(c.r,c.g,c.b);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();B.add(g);}
  const SHIP_LOOKS={
    player:{strakes:[0x6a4424,0x5c3a1e,0x714a28],wale:0x3a2410,band:null,bottom:0x2e2620,sail:0xece2c8,seam:0xdccfac,trim:0x3a2410,deck:[0xa8865a,0x9c7c52,0xb08e62]},
    pirate:{strakes:[0x2e2824,0x26201c,0x322a24],wale:0x6a1a14,band:0x1a1614,bottom:0x1e1a16,sail:0x2a2624,seam:0x1e1a18,trim:0x6a1a14,deck:[0x6a5a44,0x5e503c,0x72604a]},
    merchant:{strakes:[0x7a5a34,0x6e5030,0x84623a],wale:0x2a4a3a,band:0x3a6a52,bottom:0x3a2e24,sail:0xeee2c6,seam:0xa84a30,trim:0x2a4a3a,deck:[0xb09264,0xa48658,0xb89a6c]}
  };
  const SHIP_GEO=new Map();
  // kind 'sloop' | 'cog' | 'galleon' | 'cutter' | 'caravel'; look 'player' | 'pirate' | 'merchant'. One bake per kind and look, shared.
  // S2126 (card F11, L6) — a merchantman on the new look is the kit's cog too, in the dress of the island whose waters she sails (spawnOtherShip
  // passes it); a kit bake is keyed by its kind and dress alone, so she shares your cog's geometry and materials.
  // S2162 (Michael's A on #1454) — a black sail too: the kit's hull of her waters on the same shared bake, her black dress laid on in buildShipMesh.
  function shipBake(kind,look,dress){const kit=(kind==='sloop'||kind==='cutter'||kind==='caravel'||kind==='cog'||kind==='galleon')&&(look==='player'||look==='pirate'||(look==='merchant'&&kind==='cog'))&&window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.ships;
    if(kit)dress=kind==='cutter'?(look==='pirate'&&dress?shipDress(dress):'mark'):kind==='caravel'?'aurenne':shipDress(dress);if(kit)look='player'; /* S2163 — a black cutter is of her waters (#1454 A); S1539 — the cutter is sold only at the Mark's yards; S1544 — the caravel only at Aurenne's */
    const key=kind+'|'+look+(kit?'|'+dress:'');let r=SHIP_GEO.get(key);if(r)return r;
    if(kit){r=shipBakeKit(kind,dress);SHIP_GEO.set(key,r);return r;}
    const D=SHIP_DECK,lk=SHIP_LOOKS[look]||SHIP_LOOKS.player;const B=new ShipBake();B.props=[]; /* S616 — what stands on her deck, kept for shipPropSolid */
    const cls={sloop:{L:13,W:4.4},cog:{L:17,W:5.6},galleon:{L:22,W:7.0},cutter:{L:14,W:4.0},caravel:{L:17.5,W:5.0}}[kind];const L=cls.L,W=cls.W;
    const hopt={sloop:{draft:1.05,sheer:.42,bowRise:.45,sternRise:.3,stem:2.4,transom:.34,full:1.8},
      cog:{draft:1.25,sheer:.55,bowRise:.85,sternRise:.9,stem:1.4,transom:0,full:1.3},
      galleon:{draft:1.5,sheer:.5,bowRise:.7,sternRise:1.25,stem:3.0,transom:.62,full:2.0},
      cutter:{draft:1.45,sheer:.3,bowRise:.28,sternRise:.18,stem:1.3,transom:.28,full:1.45},
      caravel:{draft:1.3,sheer:.48,bowRise:.5,sternRise:1.15,stem:1.9,transom:.6,full:1.6}}[kind];
    /* the Mark's cutter goes tarred black above a gilt line, Aurenne's caravel takes the blue band of its yards */
    const nat=kind==='cutter'&&look==='player'?{band:0x1e1c1c,wale:0xb08a3a}:kind==='caravel'&&look==='player'?{band:0x1e3a7a,wale:0xc8a850}:{};
    const H=shipHull(Object.assign({L,W,strakes:lk.strakes,wale:nat.wale||lk.wale,band:nat.band||lk.band,bottom:lk.bottom,transomCol:lk.strakes[1],stations:kind==='galleon'?34:28},hopt));
    B.add(H.geo);if(H.tgeo)B.add(H.tgeo);const deckAt=shipDeck(B,H,L,lk.deck);
    shipRail(B,H,.06,lk.trim,.02);shipWale(B,H,D-.15,.07,lk.wale);shipKeel(B,H,.09,lk.trim,kind==='cog'?.2:.45);
    const st=H.at(H.zs+.01);B.rod([0,st.k-.1,H.zs-.05],[0,st.g+.1,H.zs-.12],.08,.08,lk.trim,5);
    const rud=new THREE.BoxGeometry(.12,1,1);rud.translate(0,-.5,-.5);B.add(rud,[0,D-.15,H.zs-.1],null,[1,1.1+hopt.draft*.7,.8],lk.trim);
    const bow=H.at(H.zb-.3);const sp=kind==='cog'?1.8:kind==='galleon'?6:kind==='cutter'?6.2:kind==='caravel'?2.6:4.4;const bz=H.zb-.6,by=bow.g-.05;
    const spA=[0,by-.15,bz-1.2],spB=[0,by+sp*.35,bz+sp];B.rod(spA,spB,.13,.06,lk.trim,6);
    B.props.push({x:0,z:-L/2+2.92,r:.13});B.add(SK.cyl(.1,.13,.95,6),[0,D+.475,-L/2+2.92],0,null,0x4a3018); // the wheel's post; the wheel itself turns (shipWheelMesh)
    shipHatch(B,L/2-3.2);
    shipLantern(B,0,H.at(-L/2).g+.55,H.zs+.15);
    shipBarrel(B,W/2-.7,-1.6);shipBarrel(B,W/2-.75,-2.25,0x6a4a22);shipCrate(B,-W/2+.8,-1.9,.7,.3);shipCrate(B,-W/2+.75,-2.6,.55,-.2);
    const rigs=[];const mopt={k:kind==='galleon'?1.25:kind==='cog'?1.1:1,sail:lk.sail,seam:lk.seam,rope:0x2e2820,mast:0x5a3c1e,rigs};
    let mastTop=D+8.6,mastZ=.6;
    if(kind==='sloop'){
      // one mast, a gaff mainsail aft of it and a jib to the bowsprit
      const mz=.6,mh=8.6;B.props.push({x:0,z:mz,r:.17});B.add(SK.cyl(.11,.17,mh+.8,8),[0,D-.8+(mh+.8)/2,mz],0,null,0x5a3c1e);
      shipShrouds(B,H,mz,D+mh*.85,2,.5,0x2e2820);
      B.rod([0,D+mh*.85,mz],[0,by+sp*.33,bz+sp-.2],.022,.022,0x2e2820,3);B.rod([0,D+mh,mz],[0,H.at(-L/2).g,-L/2+.3],.02,.02,0x2e2820,3);
      shipGaff(B,mz,D+1.6,D+mh*.82,7.2,5.2,lk,rigs);
      // the jib, filled: a triangle from the masthead to the bowsprit and the deck at the bow, bellied to leeward
      const jh=[0,D+mh*.82,mz+.25],jt=[0,by+sp*.3,bz+sp-.5],jc=[.3,D+.6,L/2-.8];const jp=[],jcl=[];const N=7;const c=shC(lk.sail);
      const pt=(a,b)=>{const w=1-a-b;return [jh[0]*w+jt[0]*a+jc[0]*b+12*a*b*w,jh[1]*w+jt[1]*a+jc[1]*b,jh[2]*w+jt[2]*a+jc[2]*b];};
      for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){const A=pt(i/N,j/N),Bq=pt((i+1)/N,j/N),Cq=pt(i/N,(j+1)/N);jp.push(...A,...Bq,...Cq);jcl.push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b);
        if(j<N-i-1){const Dq=pt((i+1)/N,(j+1)/N);jp.push(...Bq,...Dq,...Cq);jcl.push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b);}}
      const jg=new THREE.BufferGeometry();jg.setAttribute('position',new THREE.Float32BufferAttribute(jp,3));jg.setAttribute('color',new THREE.Float32BufferAttribute(jcl,3));jg.computeVertexNormals();const JB=new ShipBake();JB.add(jg);rigs.push({geo:JB.bake(),z:0,type:'jib'});
    }
    if(kind==='cog'){
      // one tall mast, one great square sail; castle rails on posts over the raised ends (the deck stays flat to walk on)
      shipSquareMast(B,H,.4,10.5,8.2,6.6,Object.assign({top:true},mopt));mastTop=D+10.5;mastZ=.4;
      B.rod([0,D+10.5*.72,.4],[0,by+sp*.3,bz+sp-.1],.025,.025,0x2e2820,3);
      for(const [z0,z1] of [[-L/2+.2,-L/2+3.2],[L/2-1.8,L/2+.8]])for(const s of [1,-1]){for(let z=z0;z<=z1+.01;z+=.75){const a=H.at(z);B.rod([a.b*s*.96,a.g,z],[a.b*s*.96,a.g+.55,z],.045,.045,lk.trim,4);}
        const pts=[];for(let z=z0;z<=z1+.01;z+=.5){const a=H.at(z);pts.push(new THREE.Vector3(a.b*s*.96,a.g+.55,z));}B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),10,.05,4,false),null,null,null,lk.trim);}
      if(look!=='pirate'){const sh=H.at(0);for(const s of [1,-1])for(let k=0;k<4;k++){const z=-2.4+k*1.5;B.add(SK.cyl(.36,.36,.06,10),[sh.b*s*1.03,sh.g-.28,z],[0,0,Math.PI/2],null,[0xa83a2a,0xd8c49a,0x2a4a7a,0xd8c49a][k]);}}
    }
    if(kind==='galleon'){
      // fore and main square-rigged with topsails, a gaff mizzen; the spritsail hangs from a yard under the bowsprit,
      // a third of the way out (the prototype's hung far ahead of the bow)
      shipSquareMast(B,H,5.2,10.5,7.4,5.8,Object.assign({top:true,topsail:true},mopt));
      shipSquareMast(B,H,-.4,13,9.4,7.2,Object.assign({top:true,topsail:true},mopt));mastTop=D+13;mastZ=-.4;
      const mz=-6.6,mh=9;B.props.push({x:0,z:mz,r:.19});B.add(SK.cyl(.12,.19,mh+.8,8),[0,D-.8+(mh+.8)/2,mz],0,null,0x5a3c1e);
      shipShrouds(B,H,mz,D+mh*.8,2,.5,0x2e2820);
      shipGaff(B,mz,D+1.9,D+mh*.78,4.6,3.6,lk,rigs);
      const t=.36,sy=spA[1]+(spB[1]-spA[1])*t-.18,sz=spA[2]+(spB[2]-spA[2])*t;
      B.rod([-2.1,sy,sz],[2.1,sy,sz],.045,.045,0x5a3c1e,5);shipSail(B,4.0,4.3,1.7,.4,lk.sail,lk.seam,[0,sy-.05,sz+.05]);
      for(const [a,b] of [[[0,D+13*.72,-.4],[0,D+10.5*.72,5.2]],[[0,D+10.5*.72,5.2],[0,by+sp*.3,bz+sp-.2]],[[0,D+9*.8,mz],[0,D+13*.72,-.4]]])B.rod(a,b,.025,.025,0x2e2820,3);
      const tz=H.zs-.02;for(let k=-2;k<=2;k++){B.add(new THREE.BoxGeometry(.5,.55,.06),[k*.72,D+.55,tz],0,null,0x1a1a22);B.add(new THREE.BoxGeometry(.62,.08,.1),[k*.72,D+.87,tz],0,null,0xc8a040);}
      B.add(new THREE.BoxGeometry(4.2,.12,.14),[0,D+.2,tz],0,null,0xc8a040);
      const gp=look==='merchant'?0:6;for(const s of [1,-1])for(let k=0;k<gp;k++){const z=-5+k*2.1;const a=H.at(z);B.add(new THREE.BoxGeometry(.06,.42,.5),[a.b*s*1.005,D-.45,z],0,null,0x1a1614);}
      shipLantern(B,-1.6,H.at(-L/2).g+.5,H.zs+.2);shipLantern(B,1.6,H.at(-L/2).g+.5,H.zs+.2);
    }
    if(kind==='cutter'){
      // S665 (Michael's A on #202) — the Mark's cutter: a deep, narrow, low hull with a plumb stem, one tall mast stepped
      // well forward, a gaff main with a topsail over it, a staysail to the stem and a jib out on a long bowsprit
      const mz=1.6,mh=10.8;if(B.props)B.props.push({x:0,z:mz,r:.17});B.add(SK.cyl(.1,.17,mh+.8,8),[0,D-.8+(mh+.8)/2,mz],0,null,0x5a3c1e);
      B.add(SK.cyl(.06,.08,2.2,6),[0,D+mh+1.0,mz],0,null,0x5a3c1e);
      shipShrouds(B,H,mz,D+mh*.86,3,.5,0x2e2820);
      B.rod([0,D+mh*.86,mz],[0,by+sp*.33,bz+sp-.2],.022,.022,0x2e2820,3);B.rod([0,D+mh*.78,mz],[0,H.at(H.zb-.4).g+.1,H.zb-.4],.02,.02,0x2e2820,3);
      B.rod([0,D+mh,mz],[0,H.at(-L/2).g,-L/2+.3],.02,.02,0x2e2820,3);
      shipGaff(B,mz,D+1.35,D+mh*.8,8.6,6.0,lk,rigs);
      // the gaff topsail: from the topmast head down to the gaff's peak and its throat, set on the gaff's own rig so it swings with it
      {const G=rigs[rigs.length-1],TB=new ShipBake(),y0=D+mh*.8;shipTriSail(TB,[0,D+mh+2,-.12],[0,y0+6*.3-.05,-5.9],[0,y0+.1,-.2],lk.sail,.5);
        G.extra=TB.bake();}
      const sh=(a,b,c,bl)=>{const JB=new ShipBake();shipTriSail(JB,a,b,c,lk.sail,bl);rigs.push({geo:JB.bake(),z:0,type:'jib'});};
      sh([0,D+mh*.84,mz+.25],[0,by+sp*.3,bz+sp-.5],[0,D+.7,L/2+1.6],1.4);
      sh([0,D+mh*.76,mz+.22],[0,H.at(H.zb-.4).g+.25,H.zb-.5],[0,D+.6,mz+1.0],1.0);
    }
    if(kind==='caravel'){
      // S665 (Michael's A on #202) — Aurenne's caravel: three lateen masts raked forward, the main tallest; a square
      // stern under a high sterncastle of rails and painted boards (the deck you walk stays flat); no forecastle
      const ms=[[4.6,8.2,9.4],[.4,10.4,12.2],[-4.4,7.0,7.6]];
      for(const [z,h,y] of ms){if(B.props)B.props.push({x:0,z,r:.16});const mh=h*.82+1.2;B.add(SK.cyl(.09,.16,mh,8),[0,D-.8+mh/2,z],[.06,0,0],null,0x5a3c1e);
        shipShrouds(B,H,z,D+h*.78,2,.6,0x2e2820);
        const LB=new ShipBake();shipLateen(LB,D+h*.82,y,h*.82-1.1,lk);rigs.push({geo:LB.bake(),z,type:'lateen'});}
      B.rod([0,D+10.4*.86,.4],[0,by+sp*.3,bz+sp-.1],.022,.022,0x2e2820,3);
      // the sterncastle: three rails rising aft on posts, painted boards between the lowest two, a stern lantern pair
      const pc=lk===SHIP_LOOKS.player?0x1e3a7a:lk.wale,gc=lk===SHIP_LOOKS.player?0xc8a850:lk.trim;
      for(const s of [1,-1]){const z0=-L/2-.05,z1=-L/2+5.2;for(let z=z0;z<=z1+.01;z+=.65){const a=H.at(z);B.rod([a.b*s*.95,a.g,z],[a.b*s*.95,a.g+1.25,z],.045,.045,lk.trim,4);}
        for(const [dy,r,c] of [[.45,.04,gc],[.85,.045,lk.trim],[1.25,.055,lk.trim]]){const pts=[];for(let z=z0;z<=z1+.01;z+=.5){const a=H.at(z);pts.push(new THREE.Vector3(a.b*s*.95,a.g+dy,z));}
          B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,r,4,false),null,null,null,c);}
        for(let z=z0+.32;z<z1-.2;z+=.65){const a=H.at(z);B.add(new THREE.BoxGeometry(.04,.36,.58),[a.b*s*.955,a.g+.23,z],0,null,(Math.round((z-z0)/.65)%2)?pc:gc);}}
      {const a=H.at(-L/2-.05);for(let x=-a.b*.9;x<=a.b*.9+.01;x+=a.b*.3)B.rod([x,a.g,H.zs-.04],[x,a.g+1.25,H.zs-.04],.04,.04,lk.trim,4);
        B.rod([-a.b*.95,a.g+1.25,H.zs-.04],[a.b*.95,a.g+1.25,H.zs-.04],.05,.05,lk.trim,4);B.add(new THREE.BoxGeometry(a.b*1.8,.36,.05),[0,a.g+.23,H.zs-.03],0,null,pc);}
      shipLantern(B,-1.1,H.at(-L/2).g+1.75,H.zs+.1);shipLantern(B,1.1,H.at(-L/2).g+1.75,H.zs+.1);
    }
    if(look==='pirate'){const fl=new THREE.PlaneGeometry(1.4,.9,3,1);const p=fl.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*3)*.08);fl.computeVertexNormals();
      const FB=new ShipBake();FB.add(fl,[0,mastTop+.9,-.8],[0,Math.PI/2,0],null,0x111111);FB.add(SK.ball(.14,8,6),[.03,mastTop+.95,-.8],0,[1,1,.6],0xd8d0c0);rigs.push({geo:FB.bake(),z:mastZ,type:'flag'});/* S332 — the black flag streams downwind */B.rod([0,mastTop,mastZ],[0,mastTop+1.4,mastZ],.03,.03,0x2a2622,4);}
    r={geo:B.bake(),deck:deckAt,L,W,zs:H.zs,zb:H.zb,rigs,props:B.props,at:H.at};SHIP_GEO.set(key,r);return r;}
  // S1531 (card F11, backlog L6) — on the new look your sloop is the kit's Gatelands sloop (PKIT.ships.sloop, ships.js's gatelandsSloop,
  // Michael's A on #306): one geometry a group a material, the square yard and sail a rig of their own about the mast, and a tiller
  // for the wheel. The game's contracts are kept: the deck's outline (at, inside the stanchions), what stands on her deck as props, the
  // hull's section for the nets, and the hatch forward at L/2-3.2 where the cabin's door is (cabinUpdate).
  // S1555 — the sloop's hatch is the prototype's again, aft of the mast at z -2.0, where her hold's ladder comes up (PKIT.ships.sloopBase).
  // S1538 (Michael's A on #839) — she wears the dress of the island whose yard sold or last refitted her, kept on the ship
  // (worldState.ship.dress, 'gatelands' | 'mark' | 'aurenne'; a ship from before it is the Gatelands', as she was built)
  function shipDress(d){if(d==null)d=worldState.ship&&worldState.ship.dress;return d==='mark'||d==='aurenne'?d:'gatelands';}
  // S1539 — and the Mark's cutter (PKIT.ships.cutter, ships.js's markCutter): the same contracts, the hatch at her own L/2-3.2 as the old cutter's
  // S1558 — the cutter's hatch is the prototype's, aft of the mast at z -1.05, where her hold's ladder comes up (PKIT.ships.cutterBase).
  // S1544 — and Aurenne's caravel (PKIT.ships.caravel, ships.js's aurenneCaravel): her sterncastle is a second deck 2.15 m up (castle,
  // walked by shipCastlePlat), her wheel stands on it (helm), and her hatch is her own, between the main and the fore (hatchZ), since the
  // fore mast stands where L/2-3.2 would put it. A prop with lv 'lo' stands on the main deck only (the bulkhead either side of the
  // cabin's doorway) and one with 'hi' on the castle only (its forward rail, the wheel's post); the masts stand through both. Behind
  // each ladder the bulkhead is 'deck', there only at the deck's own height, so a climber goes up past it and nobody walks in under the ladder.
  // S1551 — and the cog (PKIT.ships.cog, ships.js's gatelandsCog, markCog and aurenneCog) in the yard's dress: her aftcastle as the caravel's,
  // and a forecastle (fore) over her first 3 m, open beneath on two posts (lo) with its ladder up the middle running aft from its edge; the
  // forecastle's rail and its forward end are 'hi' (as the aftcastle's after end now is), and under the ladder's upper half a 'deck' box, so nobody at the deck's height walks in under its treads. Her
  // hatch is her own, aft of the mast, since L/2-3.2 falls at the forecastle's ladder; her lashed cargo stands on deck as props.
  function shipBakeKit(kind,dress){const S=kind==='cutter'?PKIT.ships.cutter({hatchZ:-1.05,dress}):kind==='caravel'?PKIT.ships.caravel({cabin:true}):kind==='cog'?PKIT.ships.cog({dress,cabin:true}):kind==='galleon'?PKIT.ships.galleon({dress,cabin:true,lidsApart:true}):PKIT.ships.sloop({dress}),P=[];
    const zz=[];for(let z=S.zs;z<=S.zb;z+=.05)if(S.deckAt(z)>.45)zz.push(z);const z0=zz[0],z1=zz[zz.length-1];
    if(S.masts)for(const [x,z] of S.masts)P.push({x,z,r:.19});else P.push({x:0,z:S.mast[1],r:.17});P.push({x:-.45,z:S.mast[1]-.7,r:.17});const h=S.hatch;for(const q of S.hatches||[h])P.push({x:0,z:(q.z0+q.z1)/2,hx:(q.x1-q.x0)/2,hz:(q.z1-q.z0)/2,ry:0}); /* S1552 — the galleon's two */
    const C=S.castle;if(C){const w=Math.min(C.cw(C.z1),S.deckAt(C.z1)+.05),a=C.cw(C.z1)-.04,g=C.ladders.map(lx=>[lx-.36,lx+.36]),seg=(x0,x1,lv)=>{if(x1>x0)P.push({x:(x0+x1)/2,z:C.z1,hx:(x1-x0)/2,hz:.05,ry:0,lv});};
      for(const e of [1,-1]){const [g0,g1]=e>0?g[1]:[-g[0][1],-g[0][0]];seg(e>0?C.door.x1:-g0,e>0?g0:-C.door.x1,'lo');seg(e>0?g1:-w,e>0?w:-g1,'lo');seg(e>0?g0:-g1,e>0?g1:-g0,'deck');}for(const [x0,x1] of [[-a,g[0][0]],[g[0][1],g[1][0]],[g[1][1],a]])P.push({x:(x0+x1)/2,z:C.z1-.05,hx:(x1-x0)/2,hz:.05,ry:0,lv:'hi'});
      P.push({x:0,z:S.helm.wheelZ-.3,hx:.09,hz:.09,ry:0,lv:'hi'});P.push({x:0,z:C.z0+.1,hx:C.cw(C.z0+.4)+.1,hz:.1,ry:0,lv:'hi'}); /* S1551 — and its after end, so nobody walks off the stern up there */}
    const F=S.fore;if(F){for(const x of F.posts)P.push({x,z:F.z0+.1,hx:.08,hz:.08,ry:0,lv:'lo'});const a=F.cw(F.z0)-.04,lx=F.ladders[0];
      for(const [x0,x1] of [[-a,lx-.36],[lx+.36,a]])P.push({x:(x0+x1)/2,z:F.z0+.05,hx:(x1-x0)/2,hz:.05,ry:0,lv:'hi'});P.push({x:lx,z:F.z0-.25,hx:.28,hz:.2,ry:0,lv:'deck'});P.push({x:0,z:F.z1-.1,hx:F.cw(F.z1-.4)+.1,hz:.1,ry:0,lv:'hi'});}
    for(const K of [C,F])if(K)for(let z=K.z0+.2;z<K.z1;z+=.35){const w=K.cw(z);if(w>.4)for(const e of [1,-1])P.push({x:e*(w-.04),z,hx:.05,hz:.2,ry:0,lv:'hi'});} /* S1551 — a castle's side rails, solid up there (her ends draw in) */
    if(S.cargo)for(const [x,z,r] of S.cargo)P.push({x,z,r});
    for(const q of S.cabinItems||[])if(q.name!=='shelf'){const b=q.box;P.push({x:(b[0]+b[3])/2,z:(b[2]+b[5])/2,hx:(b[3]-b[0])/2,hz:(b[5]-b[2])/2,ry:0,lv:'lo'});} /* S1565 — the caravel's cabin, on the main deck */
    const bk=(S.cabinItems||[]).find(q=>q.name==='bunk'),berth=bk?{x:bk.box[3]+.35,z:(bk.box[2]+bk.box[5])/2,hz:(bk.box[5]-bk.box[2])/2}:null;
    const ct=(S.cabinItems||[]).find(q=>q.name==='chart table'),chart=ct?{x:(ct.box[0]+ct.box[3])/2,z:(ct.box[2]+ct.box[5])/2,hx:(ct.box[3]-ct.box[0])/2,hz:(ct.box[5]-ct.box[2])/2}:null; /* S1880 — the cabin's chart table, E at it (chartDeckNear) */
    return {geo:S.hull.geo,mats:S.hull.mats,deck:{z0,z1,at:z=>z<z0||z>z1?0:S.deckAt(z)-.06},L:S.L,W:S.W,zs:S.zs,zb:S.zb,
      rigs:S.rigs.map(q=>({geo:q.geo,mats:q.mats,z:q.z,type:q.type})),props:P,at:S.at,tiller:S.tiller,wheel:S.wheel,lids:S.lids||null,guns:S.guns||null,castle:C||null,fore:F||null,helm:S.helm||null,hatchZ:(h.z0+h.z1)/2,hatchOut:Math.max(1.2,(h.z1-h.z0)/2+.7),kit:S,dress,berth,chart};}
  // a harbour boat: an open clinker boat with thwarts, oars shipped, a stubby mast with the sail furled; four paints
  function boatBake(v){const key='boat|'+v;let r=SHIP_GEO.get(key);if(r)return r;
    const R=(()=>{let s=(v*2654435761+12345)>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();const B=new ShipBake();const paint=[0x5a6a4a,0x6a3a2a,0x3a4a6a,0x7a6a4a][v%4];
    const L=6,W=2.2,G=.55;const H=shipHull({L,W,draft:.55,sheer:G-SHIP_DECK,bowRise:.35,sternRise:.25,stem:1.0,transom:.4,full:1.5,rows:9,stations:20,strakes:[0x7a5634,0x6a4a2c,0x84603a],band:null,wale:null,bottom:0x3a3028});
    B.add(H.geo);if(H.tgeo)B.add(H.tgeo);const at=z=>H.at(z);
    for(const side of [1,-1]){const pts=H.gpts.filter((q,i)=>i%2===0).map(q=>new THREE.Vector3(q.x*side,q.y+.02,q.z));B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,.05,4,false),null,null,null,paint);}
    const pts=H.kpts.filter((q,i)=>i%2===0).map(q=>new THREE.Vector3(0,q.y,q.z));B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,.06,4,false),null,null,null,paint);
    B.add(new THREE.BoxGeometry(W*.5,.04,L*.72),[0,at(0).k+.22,-.1],0,null,0x9a7a4a);
    for(const z of [-1.7,-.2,1.2]){const a=at(z);B.add(new THREE.BoxGeometry(a.b*1.9,.07,.3),[0,a.g-.2,z],0,null,0xa0804e);}
    const st=at(-L/2);B.add(new THREE.BoxGeometry(st.b*1.8,.07,.9),[0,st.g-.22,-L/2+.3],0,null,0xa0804e);
    for(const s of [.3,-.3]){B.rod([s,at(0).g-.1,-2.2],[s*.8,at(0).g-.08,2.1],.03,.03,0xb09060,4);B.add(new THREE.BoxGeometry(.14,.02,.55),[s*.8,at(0).g-.08,2.3],0,null,0xb09060);}
    const mz=1.2,mh=3.6;B.add(SK.cyl(.05,.08,mh,6),[0,at(mz).k+mh/2+.1,mz],0,null,0x5a3c1e);
    const yy=at(mz).k+mh-.2;B.rod([0,yy,mz+.1],[0,yy-.9,mz-2.2],.035,.03,0x5a3c1e,5);B.rod([0,yy-.12,mz-.05],[0,yy-.95,mz-2.1],.1,.07,0xd8ccae,8);
    B.add(SK.torus(.16,.04,5,12),[.35,at(-1).k+.3,-1],[Math.PI/2,0,0],null,0x8a7a58);
    B.add(SK.bumpy(SK.ball(.28,10,6,0,Math.PI*2,0,1.8),.05,11,R()*9),[-.2,at(.5).k+.28,.5],0,[1,.5,1.3],0x8a8060);
    B.add(SK.lathe([[.001,0],[.16,0],[.2,.22],[.19,.24],[.001,.24]],9),[.3,at(-2.4).k+.24,-2.4],0,null,0x9a7a40);
    r={geo:B.bake()};SHIP_GEO.set(key,r);return r;}
  // a point in world space against a ship's deck: in the mesh's frame (turned by rotation.y), within the deck's breadth there
  function onShipDeck(mesh,wx,wz){const d=mesh.userData.deck;if(!d)return true;const ry=mesh.rotation.y,c=Math.cos(ry),s=Math.sin(ry);
    const dx=wx-mesh.position.x,dz=wz-mesh.position.z;const lx=dx*c-dz*s,lz=dx*s+dz*c;return Math.abs(lx)<d.at(lz)-.1;}
  // S616 (Michael's sailing playtest, 6 Oct: "barrels and other meshes on the pirate ships ... are for show and can be walked
  // through") — what stands on a deck is solid: its barrels, crates, masts and the wheel's post, each a circle or a turned
  // box in the deck's own frame (recorded by the bake), widened by the walker's radius. Any ship within reach: yours, a
  // black sail's, a merchantman's. A chest set on a deck since (boardOther) is a box like the crates.
  function shipPropHit(mesh,x,z,R){const P=mesh.userData.props;if(!P||!P.length)return false;const ry=mesh.rotation.y,c=Math.cos(ry),s=Math.sin(ry);
    const dx=x-mesh.position.x,dz=z-mesh.position.z;const lx=dx*c-dz*s,lz=dx*s+dz*c;const h=typeof jumpY==='number'?jumpY-DECK_Y:0; /* S1544 — the castle's level */
    for(const p of P){if(p.lv&&(p.lv==='hi'?h<=1.6:p.lv==='lo'?h>1.6:h>=.5))continue;if(p.r!=null){if(Math.hypot(lx-p.x,lz-p.z)<p.r+R)return true;continue;}
      const cr=Math.cos(p.ry),sr=Math.sin(p.ry),ux=lx-p.x,uz=lz-p.z,bx=ux*cr-uz*sr,bz=ux*sr+uz*cr;if(Math.abs(bx)<p.hx+R&&Math.abs(bz)<p.hz+R)return true;}
    return false;}
  // S2421 — a hull meets a ruin's stone standing in the sea (the Drowned Spires' towers and the stone under their decks): the wonders'
  // solids (STATIC_SOL, wonder:true) read at the bow and at both shoulders, a quarter of her length forward of the middle, on the side she
  // moves to (dir 1 ahead, -1 astern). The bow's probe is the shallows' own (L/2+2 out); a shoulder's 0.5 m off her side.
  function hullStoneAt(x,z,R){for(let i=0;i<STATIC_SOL.length;i++){const s=STATIC_SOL[i];if(s.wonder&&solBoxHit(s,x,z,R))return true;}if(worldH(x,z)<SEA_Y&&reefRockAt(x,z,R))return 'reef'; /* S2637 — a reef rock is a hull stone (86-world-crime.js) */return false;}
  function hullStoneAhead(x,z,yaw,dir,L,W){const fx=-Math.sin(yaw)*dir,fz=-Math.cos(yaw)*dir,rx=-fz,rz=fx,b=L/2+2,q=L/4,w=W/2+.5;
    return hullStoneAt(x+fx*b,z+fz*b,.5)||hullStoneAt(x+fx*q+rx*w,z+fz*q+rz*w,.5)||hullStoneAt(x+fx*q-rx*w,z+fz*q-rz*w,.5);}
  function shipPropSolid(x,z,R){R=R==null?.3:R;
    if(SHIP.mesh&&Math.hypot(x-SHIP.x,z-SHIP.z)<SHIP.L&&shipPropHit(SHIP.mesh,x,z,R))return true;
    for(const o of OTHER){if(Math.hypot(x-o.x,z-o.z)>(o.L||13))continue;if(shipPropHit(o.mesh,x,z,R))return true;
      if(o.chest&&o.chest.g&&Math.abs(x-o.chest.x)<.45+R&&Math.abs(z-o.chest.z)<.3+R)return true;}
    return false;}
  // S723 — the boarding nets (the ship-in-hand page, item 2: "a net of rope over the rail, about 300 triangles a side"). Each side's
  // net is laid on the hull's own section amidships (`at`, the loft's half-breadth, gunwale and keel), 2.6 long like S638's box,
  // from over the rail to .6 below the waterline: a diamond mesh of tarred rope, each strand a flat ribbon 4 cm wide lying on
  // the planking a few centimetres off it, a darker selvedge down the sides and along the foot, a head rope lying on the rail
  // and lashed inboard. One bake a hull, on SHIP_MAT (two-sided), cached on the bake; the climb and the crosshair's box (86) unchanged.
  function shipNetsGeo(at){const pos=[],nor=[],col=[];const H=1.3,N=10,h=2*H/N,BOT=-.6;
    const sec=z=>{const a=at(z),P=[];let s=0,q=null;for(let k=0;k<=60;k++){const th=Math.PI/2*(1-k/60),sx=Math.pow(Math.sin(th),.45),cy=Math.pow(Math.cos(th),.55),fl=1+.05*Math.max(0,(1-cy)-.6);
      const ks=a.sect&&a.sect(1-k/60),x=ks?ks[0]+.045:a.b*sx*fl,y=ks?ks[1]:a.g-(a.g-a.k)*cy; /* S1531 — the kit's hull gives its own section, the net laid outside its laps, 4.5 cm */if(q)s+=Math.hypot(x-q[0],y-q[1]);P.push([x,y,s]);q=[x,y];if(y<BOT-.1)break;}return {P,a};};
    const S=new Map(),secAt=z=>{const k=Math.round(z*100);let o=S.get(k);if(!o){o=sec(k/100);S.set(k,o);}return o;};
    const vBot=z=>{const {P}=secAt(z);for(let i=1;i<P.length;i++)if(P[i][1]<=BOT){const t=(P[i-1][1]-BOT)/(P[i-1][1]-P[i][1]);return P[i-1][2]+(P[i][2]-P[i-1][2])*t;}return P[P.length-1][2];};
    const VM=vBot(0),M=Math.max(4,Math.round(VM/h)),hv=VM/M;
    // a point on the net: u along her (z), v down the planking from the gunwale; off, how far it stands off the hull
    const pt=(u,v,off)=>{const {P}=secAt(u);let i=1;while(i<P.length-1&&P[i][2]<v)i++;const A=P[i-1],B=P[i],t=Math.max(0,Math.min(1,(v-A[2])/((B[2]-A[2])||1)));
      let tx=B[0]-A[0],ty=B[1]-A[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;const nx=-ty,ny=tx;return [A[0]+(B[0]-A[0])*t+nx*off,A[1]+(B[1]-A[1])*t+ny*off,u,nx,ny];};
    const hash=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x);};
    const node=(i,j)=>pt(-H+i*h,j*hv,.035+.025*hash(i,j)*(j/M));
    // a flat strand from p to q, w wide, lying across the hull's normal
    const strand=(p,q,w,c)=>{const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];const nx=(p[3]+q[3])/2,ny=(p[4]+q[4])/2;
      let wx=dy*0-dz*ny,wy=dz*nx-dx*0,wz=dx*ny-dy*nx;const l=Math.hypot(wx,wy,wz)||1;wx*=w/2/l;wy*=w/2/l;wz*=w/2/l;
      const v=[[p[0]-wx,p[1]-wy,p[2]-wz],[p[0]+wx,p[1]+wy,p[2]+wz],[q[0]+wx,q[1]+wy,q[2]+wz],[q[0]-wx,q[1]-wy,q[2]-wz]];
      for(const k of [0,1,2,0,2,3]){pos.push(...v[k]);nor.push(nx,ny,0);col.push(c.r,c.g,c.b);}};
    // a round rope (three sides) along a polyline, for the head rope on the rail
    const rope=(pts,r,c)=>{for(let k=0;k+1<pts.length;k++){const p=pts[k],q=pts[k+1];for(let f=0;f<3;f++){const a0=f/3*Math.PI*2,a1=(f+1)/3*Math.PI*2;
      const o=(P,a)=>[P[0]+Math.cos(a)*r,P[1]+Math.sin(a)*r,P[2]];const quad=[o(p,a0),o(p,a1),o(q,a1),o(q,a0)];const nx=Math.cos((a0+a1)/2),ny=Math.sin((a0+a1)/2);
      for(const k2 of [0,1,2,0,2,3]){pos.push(...quad[k2]);nor.push(nx,ny,0);col.push(c.r,c.g,c.b);}}}};
    const tar=shC(0x5e4c32),old=shC(0x6e5a3c),edge=shC(0x3a2e20);
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){if((i+j)%2)continue;const c=hash(i,j)<.5?tar:old;
      strand(node(i,j),node(i+1,j+1),.04,c);strand(node(i+1,j),node(i,j+1),.04,c);}
    for(const i of [0,N])for(let j=0;j<M;j++)strand(node(i,j),node(i,j+1),.065,edge);
    for(let i=0;i<N;i+=2)strand(node(i,M),node(i+2,M),.065,edge);
    const head=[];for(let i=0;i<=N;i+=2){const a=at(-H+i*h);head.push([a.b,a.g+.12,-H+i*h]);}rope(head,.035,edge);
    for(let i=0;i<=N;i+=2){const a=at(-H+i*h),top=node(i,0),z=-H+i*h;strand(top,[a.b,a.g+.12,z,1,0],.05,edge);
      if(i%4===0){strand([a.b,a.g+.12,z,0,1],[a.b-.16,a.g+.04,z,0,1],.045,edge);strand([a.b-.16,a.g+.04,z,-1,0],[a.b-.16,a.g-.14,z,-1,0],.045,edge);}}
    const one=pos.length;for(let k=0;k<one;k+=3){pos.push(-pos[k],pos[k+1],pos[k+2]);nor.push(-nor[k],nor[k+1],nor[k+2]);col.push(col[k],col[k+1],col[k+2]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeBoundingSphere();g.userData.perSide=one/9;return g;}
  function shipNetsMesh(r){if(!r.nets)r.nets=shipNetsGeo(r.at);const m=new THREE.Mesh(r.nets,SHIP_MAT);m.name='nets';m.castShadow=false;m.receiveShadow=true;return m;}
  // S724 — the hold seen on deck (the ship-in-hand page, item 4: "stowed in her waist under a lashing net, one box, sack or barrel per
  // crate in its good's shape ... merged into one mesh, about 12 triangles a crate"). The waist's slots are worked out once a bake:
  // a strip down her middle from 4.2 forward of her stern to 4.2 short of her bow (the hatch and the wheel kept clear), each slot
  // .56 square and clear of every mast, barrel and crate the bake records, and narrow enough to leave the rail's walk free where the
  // nets set you down (`netRail`, W/2−.8). Slots fill nearest the middle first, each stacked to the top (three high, two on the
  // cutter, whose boom is low) before the next, so a small cargo is one pile by the mast. The pile is solid by rows; a row that
  // would close over you waits until you are clear of it. What does not fit on deck is below and not drawn (a sloop's waist holds
  // 66 of her 90 at the third tier). Your own ship only; it follows `worldState.ship.hold` each tick, rebuilt when it changes.
  const STOW_U=.56,STOW_LAYER=.5;
  const STOW_FORM={grain:'sack',salt:'sack',wool:'bale',furs:'bale',hides:'bale',beef:'cask',fish:'cask',iron:'crate',silver:'chest',dyes:'crate',glass:'crate',timber:'timber'};
  const STOW_COL={grain:0xb39a66,salt:0xd2c9b4,wool:0xd6c9aa,furs:0x6a4a30,hides:0x986a44,beef:0x7a5228,fish:0x5e4424,iron:0x6e5638,silver:0x4a3222,dyes:0x8a6a40,glass:0xa8865a,timber:0xa27a4a};
  function shipStowSlots(key){const r=SHIP_GEO.get(key);if(!r||!r.deck)return null;if(r.stow)return r.stow;
    const L=r.L,W=r.W,P=r.props||[],kind=key.split('|')[0],lim=W/2-.8-.35-.27;const n=Math.max(1,Math.floor(2*Math.max(0,lim)/STOW_U)+1);
    const zA=Math.max(-L/2+4.2,r.castle?r.castle.z1+.3:-1e9),zB=L/2-((kind==='sloop'||kind==='cutter')&&r.kit?3.2:4.2),zM=(zA+zB)/2,slots=[]; /* S1544 — not under a castle */ /* S1555 — the kit sloop's hatch is aft of her mast now: the deck forward of it, where it stood, is stowage (S1558: and the kit cutter's) */
    for(let z=zA+STOW_U/2;z<=zB-STOW_U/2+1e-6;z+=STOW_U)for(let i=0;i<n;i++){const x=(i-(n-1)/2)*STOW_U;
      if(Math.abs(x)+.28>r.deck.at(z)-.9)continue;
      if([r.castle,r.fore].some(C=>C&&C.ladders.some(lx=>Math.abs(x-lx)<.34+.28&&(C===r.fore?z>C.z0-C.lad-.28&&z<C.z0:z>C.z1&&z<C.z1+C.lad+.28))))continue; /* S1551 — nor under a ladder */
      if(P.some(p=>p.r!=null?Math.hypot(x-p.x,z-p.z)<p.r+.34:Math.abs(x-p.x)<p.hx+.32&&Math.abs(z-p.z)<p.hz+.32))continue;
      slots.push({x,z});}
    slots.sort((a,b)=>Math.hypot(a.x*1.5,a.z-zM)-Math.hypot(b.x*1.5,b.z-zM));
    r.stow={slots,layers:kind==='cutter'?2:3};return r.stow;}
  function shipStowGeo(stow,hold,seed){const pos=[],nor=[],col=[];const D=SHIP_DECK;
    const quad=(a,b,c_,d,n,cl)=>{for(const q of [a,b,c_,a,c_,d]){pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);col.push(cl.r,cl.g,cl.b);}};
    // a box turned by ry, its top shrunk by k (a sack's neck): 12 triangles
    const box=(cx,y0,cz,hx,h,hz,ry,k,cl)=>{const c=Math.cos(ry),s_=Math.sin(ry),v=(x,y,z)=>[cx+x*c+z*s_,y0+y,cz-x*s_+z*c],rn=(x,z)=>[x*c+z*s_,0,-x*s_+z*c];
      const b=[v(-hx,0,-hz),v(hx,0,-hz),v(hx,0,hz),v(-hx,0,hz)],t=[v(-hx*k,h,-hz*k),v(hx*k,h,-hz*k),v(hx*k,h,hz*k),v(-hx*k,h,hz*k)];
      const dk=cl.clone().multiplyScalar(.8);quad(t[0],t[3],t[2],t[1],[0,1,0],cl);quad(b[0],b[1],b[2],b[3],[0,-1,0],dk);
      quad(b[0],t[0],t[1],b[1],rn(0,-1),dk);quad(b[1],t[1],t[2],b[2],rn(1,0),cl);quad(b[2],t[2],t[3],b[3],rn(0,1),dk);quad(b[3],t[3],t[0],b[0],rn(-1,0),cl);};
    // a cask standing: six staves and its head, 16 triangles
    const cask=(cx,y0,cz,rad,h,a0,cl)=>{const ring=(y,rr)=>{const o=[];for(let k=0;k<6;k++){const a=a0+k/6*Math.PI*2;o.push([cx+Math.cos(a)*rr,y0+y,cz+Math.sin(a)*rr]);}return o;};
      const lo=ring(0,rad*.86),hi=ring(h,rad*.86),dk=cl.clone().multiplyScalar(.75);
      for(let k=0;k<6;k++){const k2=(k+1)%6,a=a0+(k+.5)/6*Math.PI*2;quad(lo[k],hi[k],hi[k2],lo[k2],[Math.cos(a),0,Math.sin(a)],k%2?cl:dk);}
      for(let k=1;k<5;k++)for(const q of [hi[0],hi[k+1],hi[k]]){pos.push(q[0],q[1],q[2]);nor.push(0,1,0);col.push(dk.r,dk.g,dk.b);}};
    const keys=Object.keys(hold).filter(k=>STOW_FORM[k]&&hold[k]>0).sort((a,b)=>(CARGO_GOODS[b].w||0)-(CARGO_GOODS[a].w||0)||(a<b?-1:1));
    const list=[];for(const k of keys)for(let i=0;i<hold[k];i++)list.push(k);
    const n=Math.min(list.length,stow.slots.length*stow.layers),top=new Map();
    for(let i=0;i<n;i++){const k=list[i],sl=stow.slots[Math.floor(i/stow.layers)],ly=i%stow.layers,y=D+ly*STOW_LAYER,f=STOW_FORM[k];
      const h1=Math.sin((i+1)*12.9898+seed)*43758.5453,j=h1-Math.floor(h1),cl=new THREE.Color(STOW_COL[k]).multiplyScalar(.9+.18*j),ry=(j-.5)*.16;
      if(f==='cask')cask(sl.x,y,sl.z,.27,.48,j,cl);
      else if(f==='sack')box(sl.x,y,sl.z,.25,.42,.24,ry,.62,cl);
      else if(f==='bale')box(sl.x,y,sl.z,.26,.4,.25,ry,.9,cl);
      else if(f==='timber')box(sl.x,y,sl.z,.2,.44,.27,ry*.5,1,cl);
      else box(sl.x,y,sl.z,.25,f==='chest'?.38:.46,.25,ry,1,cl);
      top.set(sl,y+(f==='chest'?.38:f==='bale'?.4:f==='sack'?.42:.47));}
    // the lashing net: a rope over every other row of the pile, athwartships, from the deck up over the tops and down again,
    // and one fore and aft along every other file; flat ribbons 5 cm wide
    const rope=new THREE.Color(0x4a3a26),rib=(a,b,up,ax)=>{const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,w=.025;
      const ox=up?-dz/l*w:ax==='z'?w:0,oz=up?dx/l*w:ax==='x'?w:0,n=up?[0,1,0]:ax==='x'?[1,0,0]:[0,0,1];
      quad([a[0]-ox,a[1],a[2]-oz],[a[0]+ox,a[1],a[2]+oz],[b[0]+ox,b[1],b[2]+oz],[b[0]-ox,b[1],b[2]-oz],n,rope);};
    const rows=new Map(),files=new Map();for(const [sl,t] of top){const zr=Math.round(sl.z*100),xf=Math.round(sl.x*100);
      if(!rows.has(zr))rows.set(zr,[]);rows.get(zr).push([sl,t]);if(!files.has(xf))files.set(xf,[]);files.get(xf).push([sl,t]);}
    const lash=(L,ax)=>{L.sort((a,b)=>a[0][ax]-b[0][ax]);const runs=[];let cur=[];for(const e of L){if(cur.length&&e[0][ax]-cur[cur.length-1][0][ax]>STOW_U*1.5){runs.push(cur);cur=[];}cur.push(e);}if(cur.length)runs.push(cur);
      for(const R of runs){const P=[];const at=(sl,d)=>ax==='x'?[sl.x+d,0,sl.z]:[sl.x,0,sl.z+d];
        const f0=at(R[0][0],-.29);P.push([f0[0],D+.02,f0[2]],[f0[0],R[0][1]+.02,f0[2]]);
        for(const [sl,t] of R){const a=at(sl,-.27),b=at(sl,.27);P.push([a[0],t+.02,a[2]],[b[0],t+.02,b[2]]);}
        const l=R[R.length-1],f1=at(l[0],.29);P.push([f1[0],l[1]+.02,f1[2]],[f1[0],D+.02,f1[2]]);
        for(let k=0;k+1<P.length;k++){const a=P[k],b=P[k+1];if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-3)continue;rib(a,b,Math.abs(a[1]-b[1])<1e-3,ax);}}};
    [...rows.keys()].sort((a,b)=>a-b).forEach((zr,i)=>{if(i%2===0)lash(rows.get(zr),'x');});
    [...files.keys()].sort((a,b)=>a-b).forEach((xf,i)=>{if(i%2===0)lash(files.get(xf),'z');});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeBoundingSphere();g.userData.shown=n;
    // the pile solid by rows (one box a run of slots at one z)
    const boxes=[];for(const [zr,R] of rows){const xs=R.map(e=>e[0].x);boxes.push({x:(Math.min(...xs)+Math.max(...xs))/2,z:zr/100,hx:(Math.max(...xs)-Math.min(...xs))/2+.28,hz:.28,ry:0});}
    return {geo:g,boxes,shown:n};}
  // put a hold's pile on a ship's mesh (a dev and test entry as well as the tick's): replaces any pile there
  function shipStowOn(mesh,hold){const key=mesh&&mesh.userData.bakeKey;const stow=key&&shipStowSlots(key);const ud=mesh.userData;
    const old=mesh.getObjectByName('stow');if(old){mesh.remove(old);old.geometry.dispose();}ud.stowBoxes=[];ud.props=(SHIP_GEO.get(key)||{}).props||ud.props;
    if(!stow||!hold)return 0;const out=shipStowGeo(stow,hold,7);if(!out.shown){out.geo.dispose();return 0;}
    const m=new THREE.Mesh(out.geo,SHIP_MAT);m.name='stow';m.castShadow=true;m.receiveShadow=true;mesh.add(m);ud.stowBoxes=out.boxes.map(b=>Object.assign(b,{off:true}));shipStowSolid(mesh);return out.shown;}
  // a row of the pile turns solid once you are not standing in it
  function shipStowSolid(mesh){const ud=mesh.userData,B=ud.stowBoxes;if(!B||!B.some(b=>b.off))return;const ry=mesh.rotation.y,c=Math.cos(ry),s_=Math.sin(ry);
    const dx=px-mesh.position.x,dz=pz-mesh.position.z,lx=dx*c-dz*s_,lz=dx*s_+dz*c;let ch=false;
    for(const b of B)if(b.off&&!(Math.abs(lx-b.x)<b.hx+.35&&Math.abs(lz-b.z)<b.hz+.35)){b.off=false;ch=true;}
    if(ch)ud.props=((SHIP_GEO.get(ud.bakeKey)||{}).props||[]).concat(B.filter(b=>!b.off));}
  function shipStowSync(){const m=SHIP.mesh;if(!m)return;const st=worldState.ship,h=st&&!st.sunk&&st.hold||null;
    const sig=h?Object.keys(h).sort().map(k=>k+':'+h[k]).join(','):'';if(m.userData.stowSig!==sig){m.userData.stowSig=sig;shipStowOn(m,h);}else shipStowSolid(m);}
  // the ship's mesh: the class by its length (or `hull`), the look by who sails her; the wheel a child that turns with the helm
  // S665 — `hull` names the bake outright; without it your own ship (no look given) takes her class's hull when it has one of its own
  function buildShipMesh(SHIP_L,SHIP_W,look,hull,dress){
    const own=!look&&!hull&&worldState.ship&&worldState.ship.cls;if(own==='cutter'||own==='caravel')hull=own;
    const kind=hull||((SHIP_L||13)>=20?'galleon':(SHIP_L||13)>=15?'cog':'sloop');const r=shipBake(kind,look||'player',dress);const bk=kind+'|'+(r.kit?'player':look||'player')+(r.dress?'|'+r.dress:'');
    const mesh=new THREE.Mesh(r.geo,r.mats||SHIP_MAT);mesh.castShadow=true;mesh.receiveShadow=true;
    const wheel=r.tiller?r.tiller.clone():r.wheel?r.wheel.clone():shipWheelMesh();if(!r.tiller&&!r.wheel)wheel.position.set(0,SHIP_DECK+.95,-r.L/2+2.8);mesh.add(wheel);mesh.userData.tiller=!!r.tiller; /* S1531 — the kit's sloop steers by a tiller */
    mesh.add(r.at?shipNetsMesh(r):shipNetMesh(SHIP_W||r.W||4.4)); /* S723 — the boarding nets laid on the hull (S638's stand-in where a bake has no section) */
    mesh.userData.wheel=wheel;mesh.userData.deck=r.deck;mesh.userData.kind=kind;mesh.userData.props=r.props||[];mesh.userData.bakeKey=bk;mesh.userData.castle=r.castle||null;mesh.userData.fore=r.fore||null;mesh.userData.helm=r.helm||null;mesh.userData.hatchZ=r.hatchZ;mesh.userData.hatchOut=r.hatchOut;mesh.userData.berth=r.berth||null;mesh.userData.chart=r.chart||null;mesh.userData.kit=r.kit?r.kit.dress||'gatelands':null; /* S1555 — a kit hull, and her dress (the base below deck) */
    mesh.userData.rigs=(r.rigs||[]).map(q=>{const m=new THREE.Mesh(q.geo,q.mats||SHIP_MAT);m.castShadow=true;m.position.z=q.z;mesh.add(m);if(q.extra){const e=new THREE.Mesh(q.extra,SHIP_MAT);e.castShadow=true;m.add(e);}return {m,type:q.type,a:0};});
    mesh.userData.trimSnap=true;
    if(!look&&r.kit){shipSwatchOn(mesh);shipBannerOn(mesh);} /* S1843 — your own ship in the yard's colours; S1919 — and her banner */
    if(look==='merchant'&&r.kit)shipBannerOn(mesh,r.dress); /* S2126 — a merchantman flies her own nation's banner, the dress as built */
    if(r.lids)shipGunDeck(mesh,r);if(look==='pirate'&&r.kit)shipBlackOn(mesh); /* S2162 — #1454 A: a black sail, the hull of her waters, no colours */
    if(r.kit&&(!look&&typeof shipFitted==='function'&&shipFitted('ballista')||look==='pirate'&&kind==='cutter'))shipBallistaOn(mesh,true); /* S2250 — #1580 A: her ballista, fitted or a black cutter's */
    return mesh;
  }
  // S2162 (card F11, L6; Michael's A on #1454, the prototype S2127's blackSail) — a black sail's dress on a kit hull: her bake's materials
  // swapped for PKIT.ships.black's (black cloth with the mark struck to a ghost, the red wale, tarred timber), hull and rigs; no banner.
  // -> {dress, swapped: the count of materials changed}, or null on a hull that is not the kit's.
  function shipBlackOn(mesh){const ud=mesh&&mesh.userData,r=ud&&SHIP_GEO.get(ud.bakeKey);if(!r||!r.kit||!PKIT.ships.black)return null;const d=r.dress||'gatelands';
    mesh.material=PKIT.ships.black(r.mats,d);let n=mesh.material.filter((x,i)=>x!==r.mats[i]).length;
    (ud.rigs||[]).forEach((q,i)=>{const R=r.rigs[i];if(R&&R.mats){q.m.material=PKIT.ships.black(R.mats,d);n+=[].concat(q.m.material).filter((x,j)=>x!==[].concat(R.mats)[j]).length;}});
    ud.black={dress:d,swapped:n};shipGunMats(mesh);return ud.black;}
  // S1843 (#1133, Michael: as drawn) — the yard's colours: her paint and cloth (worldState.ship.paint, .cloth, indices into her dress's
  // PKIT.ships.SWATCHES; 0 or none the dress as built) laid on a kit hull's materials in place. The bake is shared and untouched; only the
  // mesh's material arrays change, so the yard (the systems builder's paintShip) repaints her by calling this again. sw overrides the
  // ship's own (a stage's preview). -> {dress, paint, cloth} as worn, or null on a hull that is not the kit's.
  function shipSwatchOn(mesh,sw){const ud=mesh&&mesh.userData,r=ud&&SHIP_GEO.get(ud.bakeKey);if(!r||!r.kit||!PKIT.ships.swatch)return null;
    const st=worldState.ship||{},o=sw||{paint:st.paint|0,cloth:st.cloth|0},d=r.dress||'gatelands';
    mesh.material=PKIT.ships.swatch(r.mats,d,o);(ud.rigs||[]).forEach((q,i)=>{const R=r.rigs[i];if(R&&R.mats)q.m.material=PKIT.ships.swatch(R.mats,d,o);});
    const W=PKIT.ships.SWATCHES[d],pi=Math.max(0,Math.min(W.paints.length-1,o.paint|0)),ci=Math.max(0,Math.min(W.cloths.length-1,o.cloth|0));
    ud.swatch={dress:d,paint:pi,cloth:ci,names:[W.paints[pi].name,W.cloths[ci].name]};shipGunMats(mesh);return ud.swatch;}
  // S1919 (card F11; Michael's A on #1150, the ship sheet's session 5) — her banner: the Crown's, the Mark's or the Compact's
  // (worldState.ship.banner 'gatelands' | 'mark' | 'aurenne'; none, or anything else, flies nothing), PKIT.ships.banner's staff at her
  // stern or the gaff's masthead, the flag a rig of type 'flag' about the staff, so shipTrim streams it down the wind as the black sail's
  // flag does. The yard (the systems builder's) sets the key and calls this again; nation overrides the ship's own (a stage's preview).
  // -> the kit's record ({nation, at, foot, hoist, fly, tris, draws}), or null when she flies none or is not a kit hull. Two draws.
  function shipBannerOn(mesh,nation){const ud=mesh&&mesh.userData,r=ud&&SHIP_GEO.get(ud.bakeKey);if(!ud)return null;
    if(ud.banner){if(ud.banner.pivot.parent)ud.banner.pivot.parent.remove(ud.banner.pivot);ud.rigs=(ud.rigs||[]).filter(q=>!q.banner);ud.banner=null;}
    if(!r||!r.kit||!PKIT.ships.banner)return null;if(nation==null)nation=worldState.ship&&worldState.ship.banner;
    const B=PKIT.ships.banner(r.kit,nation);if(!B)return null;
    const pivot=new THREE.Group();pivot.name='banner';pivot.position.set(...B.foot);pivot.rotation.x=-B.rake;
    const staff=new THREE.Mesh(B.staff.geo,B.staff.mat);staff.castShadow=true;pivot.add(staff);
    const flag=new THREE.Mesh(B.flag.geo,B.flag.mat);flag.position.y=B.flag.y;flag.castShadow=true;pivot.add(flag);mesh.add(pivot);
    (ud.rigs||(ud.rigs=[])).push({m:flag,type:'flag',a:0,banner:true});ud.trimSnap=true;
    ud.banner={nation:B.nation,at:B.at,foot:B.foot,hoist:B.hoist,fly:B.fly,head:B.head,tris:B.tris,draws:B.draws,pivot,flag};return ud.banner;}
  // S2250 (card F11; Michael's A on #1580, the prototype S2243's ships-arms.js) — a ship's ballista on a kit hull: PKIT.ships.ballista
  // stood where PKIT.ships.fitBallista finds room at her bow (0.8 m to starboard so the bolt flies past the stem, the bowsprit and the stays;
  // on the forecastle where she has one), its pedestal a solid of the deck (a prop of 0.6 m). on: your own ship while shipFitted('ballista'),
  // a black-sail cutter always (herBallista). The fit is kept on the shared bake; the engine is new meshes on PKIT's shared bake.
  // -> ud.ballista ({group, turn, fit, yaw, tris, draws}) or null. shipBallistaAim turns its head onto a point in the world, ±30° of her bow.
  function shipBallistaOn(mesh,on){const ud=mesh&&mesh.userData;if(!ud)return null;const r=SHIP_GEO.get(ud.bakeKey);
    if(ud.ballista){if(ud.ballista.group.parent)ud.ballista.group.parent.remove(ud.ballista.group);ud.ballista=null;ud.props=(ud.props||[]).filter(p=>!p.bal);}
    if(!on||!r||!r.kit||typeof PKIT==='undefined'||!PKIT.ships.ballista)return null;if(r.balFit===undefined)r.balFit=PKIT.ships.fitBallista(r.kit);const f=r.balFit;if(!f)return null;
    const B=PKIT.ships.ballista({dress:r.dress});B.group.position.set(f.x,f.y,f.z);mesh.add(B.group);
    const pr={x:f.x,z:f.z,r:.6,bal:true};if(f.lv)pr.lv=f.lv;ud.props=(ud.props||[]).concat([pr]); /* a new list: the bake's is shared by every hull of her kind */
    ud.ballista={group:B.group,turn:B.turn,fit:f,yaw:0,t:performance.now(),tris:B.tris,draws:B.draws};return ud.ballista;}
  function shipBallistaAim(mesh,tx,tz){const b=mesh&&mesh.userData.ballista;if(!b)return;const now=performance.now(),dt=Math.min(.1,(now-b.t)/1000);b.t=now;let want=0;
    if(tx!=null){const ry=mesh.rotation.y,c=Math.cos(ry),s=Math.sin(ry),dx=tx-mesh.position.x,dz=tz-mesh.position.z,lx=dx*c-dz*s-b.fit.x,lz=dx*s+dz*c-b.fit.z;want=Math.max(-Math.PI/6,Math.min(Math.PI/6,Math.atan2(lx,lz)));}
    const d=want-b.yaw,st=1.2*dt;b.yaw+=Math.abs(d)<st?d:Math.sign(d)*st;b.turn.rotation.y=b.yaw;}
  // S2256 (card F11; Michael's A on #1580, the prototype S2243's ships-arms.js runOutGuns) — the galleon's gun deck: her twelve lids out of
  // the hull's bake (PKIT.ships.galleon's lidsApart) as two meshes of her own, the lids shut (r.lids) and the guns run out (r.guns: the lid
  // swung up 110°, a saker 2.4 m, its muzzle 0.55 m outside, the dark of the port), each on its own geometry over the bake's shared buffers
  // so a side shows in one and not the other (PKIT.ships.sideGroups). A side runs out while it bears (gunsBear for yours while you sail,
  // herGunsSide for a black galleon) and stays out SHIP_GUNS_HOLD s after; in harbour, at anchor or with nothing bearing her lids are shut.
  // The lids' and straps' materials follow her hull's (the yard's colours, a black sail's dress: shipGunMats). Shut: 2 draws; one side
  // or both run out: 4 more. -> ud.gunDeck ({lids, guns, port, stbd, seen}). shipGunsOut(mesh, port, stbd) sets the sides.
  const SHIP_GUNS_HOLD=30;
  function shipGunDeck(mesh,r){const ud=mesh.userData,wrap=b=>{const g=new THREE.BufferGeometry();for(const k in b.geo.attributes)g.setAttribute(k,b.geo.attributes[k]);g.boundingSphere=b.geo.boundingSphere;g.boundingBox=b.geo.boundingBox;
      const m=new THREE.Mesh(g,b.mats.slice());m.castShadow=true;m.receiveShadow=true;m.userData.base=b;mesh.add(m);return m;};
    const lids=wrap(r.lids),guns=wrap(r.guns);lids.name='gunlids';guns.name='guns';ud.gunDeck={lids,guns,port:null,stbd:null,seen:{port:-1e9,stbd:-1e9}};shipGunMats(mesh);shipGunsOut(mesh,false,false);return ud.gunDeck;}
  function shipGunsOut(mesh,port,stbd){const G=mesh&&mesh.userData.gunDeck;if(!G)return null;port=!!port;stbd=!!stbd;if(G.port===port&&G.stbd===stbd)return G;G.port=port;G.stbd=stbd;
    const sg=PKIT.ships.sideGroups;G.lids.visible=sg(G.lids.geometry,G.lids.userData.base.ranges,!port,!stbd)>0;G.guns.visible=sg(G.guns.geometry,G.guns.userData.base.ranges,port,stbd)>0;return G;}
  // the lids and straps wear what her hull wears now: each base material found in the bake's list is swapped for the mesh's at that index
  function shipGunMats(mesh){const ud=mesh&&mesh.userData,G=ud&&ud.gunDeck,r=G&&SHIP_GEO.get(ud.bakeKey);if(!r)return;const now=[].concat(mesh.material);
    for(const m of [G.lids,G.guns])m.material=m.userData.base.mats.map(x=>{const i=r.mats.indexOf(x);return i>=0&&now[i]?now[i]:x;});}
  function shipGunsTick(){const m=SHIP.mesh,G=m&&m.userData.gunDeck;if(!G)return;const now=performance.now()/1000,B=SHIP.sailing&&typeof gunsBear==='function'?gunsBear():null;
    for(const sd of ['port','stbd'])if(B&&B[sd])G.seen[sd]=now;if(!SHIP.sailing)G.seen={port:-1e9,stbd:-1e9};shipGunsOut(m,now-G.seen.port<SHIP_GUNS_HOLD,now-G.seen.stbd<SHIP_GUNS_HOLD);}
  function herGunsTick(o){const G=o.mesh&&o.mesh.userData.gunDeck;if(!G)return;const now=performance.now()/1000;
    const sd=!o.dead&&!o.struck&&o.founder==null&&typeof herGuns==='function'&&herGuns(o)&&typeof herGunsSide==='function'?herGunsSide(o):null;if(sd)G.seen[sd]=now;
    shipGunsOut(o.mesh,now-G.seen.port<SHIP_GUNS_HOLD,now-G.seen.stbd<SHIP_GUNS_HOLD);}
  // S2259 (card F11; Michael's A on #1582, the prototype S2244's ships-fx.js: smoke, shot, splash, splinters) — a broadside seen. The rules
  // fly the balls unseen (GUNS.fly for yours, HER_BALLS for a black galleon's; 86-world-crime.js); this reads both lists each frame and
  // draws, for each ball: its gun's flash (0.12 s) and 40 puffs of smoke blown out of her port (6–14 m/s, a drag of 1.1/s, swelling to
  // about 3 m, rising and drifting on the wind, thinning over 6 s); the ball in flight (a 9 cm iron ball; chain two half-balls 0.5 m
  // apart, turning; grape nine 3.5 cm balls spreading; a shell's fuse alight); and where it lands, oak splinters out of her side (a hit)
  // or a column of spray 3.7 m high (grape short of her deck, or a ship gone). Every point is one of two pooled clouds (SEA_FX: the
  // smoke, shot, spray and splinters mixed, the flashes and fuses added): 2 draws in a fight, none out of one. Cosmetic: Math.random.
  // The clouds sit at a local origin near the camera and their points are written relative to it (the world's float32 gotcha).
  const SEA_FX={mix:null,add:null,P:[],live:new Map(),vol:{},cap:{mix:2400,add:1400}}; /* S2261 — the added cloud 240 → 1,400: a rig's flames (three tongues on up to 120 points of cloth a ship) */
  function seaFxMat(add){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uScale:{value:600}},
    vertexShader:'attribute float aSize;attribute vec4 aCol;uniform float uScale;varying vec4 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vC=aCol;gl_PointSize=aSize*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec4 vC;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;if(r>1.)discard;float a=vC.a*(1.-smoothstep(.2,1.,r));float lit=1.08-.3*gl_PointCoord.y;gl_FragColor=vec4(vC.rgb*lit,a);}'});}
  function seaFxCloud(n,add){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aSize',new THREE.BufferAttribute(new Float32Array(n),1));
    g.setAttribute('aCol',new THREE.BufferAttribute(new Float32Array(n*4),4));g.setDrawRange(0,0);const p=new THREE.Points(g,seaFxMat(add));p.frustumCulled=false;p.renderOrder=3;p.visible=false;p.name=add?'seafx-add':'seafx-mix';
    p.onBeforeRender=(r,s,cam)=>{if(!cam.isPerspectiveCamera)return;const v=new THREE.Vector2();r.getDrawingBufferSize(v);p.material.uniforms.uScale.value=v.y/(2*Math.tan(cam.fov*Math.PI/360));};return p;}
  // one particle: q = {x,y,z, vx,vy,vz, drag, g (gravity, m/s², down), rise (m/s up, added), s0, s1, k (swell rate), c:[r,g,b], a, fade (s; 0: linear over life), life, add, wind}
  function seaFxPush(q){q.t=0;SEA_FX.P.push(q);if(SEA_FX.P.length>SEA_FX.cap.mix+SEA_FX.cap.add)SEA_FX.P.shift();return q;}
  // a gun's flash and smoke at its muzzle m (world), blown out along e (a unit vector, her side's outward normal on the water)
  function seaFxGun(m,e){const R=Math.random,ex=e[0],ez=e[1];
    for(let k=0;k<6;k++)seaFxPush({x:m.x+ex*k*.25,y:m.y+(R()-.5)*.1,z:m.z+ez*k*.25,vx:ex*1.5*k,vy:0,vz:ez*1.5*k,drag:0,g:0,s0:(.9-k*.12)*1.4,s1:(.9-k*.12)*.8,c:[1,.62+k*.05,.25],a:.95,life:.12,add:true});
    for(let k=0;k<40;k++){const v0=6+R()*8,ang=(R()-.5)*.9,el=(R()-.3)*.5,c=Math.cos(ang),s=Math.sin(ang),dx=ex*c-ez*s,dz=ez*c+ex*s,gr=.8+R()*.14;
      seaFxPush({x:m.x,y:m.y,z:m.z,vx:dx*v0*Math.cos(el),vy:v0*Math.sin(el),vz:dz*v0*Math.cos(el),drag:1.1,g:0,rise:.35,acc:.1,s0:.3,s1:2.5*(.5+R()*.9),k:1.6,c:[gr,gr,gr*.98],a:.35+R()*.5,fade:6,life:6,wind:true});}}
  // splinters out of a ship's side at p, thrown along e (her side's outward normal)
  function seaFxSplinters(p,e,n){const R=Math.random;
    for(let k=0;k<n;k++){const v=3+R()*6,ang=(R()-.5)*1.6,el=R()*.9,c=Math.cos(ang),s=Math.sin(ang),dx=e[0]*c-e[1]*s,dz=e[1]*c+e[0]*s;
      seaFxPush({x:p.x,y:p.y,z:p.z,vx:dx*v*Math.cos(el),vy:v*Math.sin(el),vz:dz*v*Math.cos(el),drag:0,g:9.8,s0:.06+R()*.08,s1:null,c:[.62,.46,.3],a:1,life:1.2});}
    for(let k=0;k<8;k++)seaFxPush({x:p.x+e[0]*.3,y:p.y+(R()-.3)*.4,z:p.z+e[1]*.3+(R()-.5)*.5,vx:e[0],vy:0,vz:e[1],drag:0,g:0,s0:.4,s1:1.8,k:.9,c:[.55,.5,.44],a:.5,life:1.2});}
  // a column of spray where a ball falls in the sea at (x, z): 70 drops thrown 4–8.5 m/s up, and a ring spreading on the water
  function seaFxSplash(x,z){const R=Math.random,y=SEA_Y;
    for(let k=0;k<70;k++){const v=4+R()*4.5,a=R()*Math.PI*2,sp=R()*.9*1.2;seaFxPush({x,y,z,vx:Math.cos(a)*sp,vy:v,vz:Math.sin(a)*sp,drag:0,g:9.8,floor:y,s0:.25+R()*.35,s1:.9+R()*.35,k:.6,c:[.92,.96,1],a:.85,life:1.6});}
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2;seaFxPush({x:x+Math.cos(a)*.4,y:y+.05,z:z+Math.sin(a)*.4,vx:Math.cos(a)*1.6,vy:0,vz:Math.sin(a)*1.6,drag:0,g:0,s0:.6,s1:null,c:[.95,.97,1],a:.6,life:1.6});}}
  // her muzzle for the i-th of a broadside's six balls on the side facing (tx, tz): the kit's i-th port on that side, aft to fore as the rules
  // count them, 0.6 m outside her deck's edge; a hull with no ports, her rail at the rules' place. -> {x,y,z,e:[ex,ez]}
  const _sfV=new THREE.Vector3();
  function seaFxMuzzle(mesh,L,i,n,tx,tz){const r=SHIP_GEO.get(mesh.userData.bakeKey),K=r&&r.kit,along=(i/Math.max(1,n-1)-.5)*L*.6;mesh.updateMatrixWorld();
    const side=e=>{_sfV.set(e,0,0).transformDirection(mesh.matrixWorld);return [_sfV.x,_sfV.z];},sp=side(1),dx=tx-mesh.position.x,dz=tz-mesh.position.z,e=sp[0]*dx+sp[1]*dz>=0?1:-1,out=[sp[0]*e,sp[1]*e];
    const Q=K&&K.ports?K.ports.filter(p=>p[0]===e).sort((a,b)=>a[1]-b[1]):[],best=Q.length?Q[Math.round(i/Math.max(1,n-1)*(Q.length-1))]:null; /* her +z is the prow, as the rules' along */
    const lx=best?e*(K.deckAt(best[1])+.6):e*((r&&r.W||4)/2),ly=best?best[2]:1.0,lz=best?best[1]:along;
    _sfV.set(lx,ly,lz).applyMatrix4(mesh.matrixWorld);return {x:_sfV.x,y:_sfV.y,z:_sfV.z,e:out};}
  // where a ball meets a ship: her side toward (fx, fz), 1.2 m over the sea (chain: in her rig, 5 m up)
  function seaFxAim(mesh,W,fx,fz,k){const dx=fx-mesh.position.x,dz=fz-mesh.position.z,d=Math.hypot(dx,dz)||1;return {x:mesh.position.x+dx/d*W/2,y:SEA_Y+(k==='chain'?5:1.2),z:mesh.position.z+dz/d*W/2,e:[dx/d,dz/d]};}
  function seaFxBall(f,from,to,k){const L=SEA_FX.live;L.set(f,{f,k,from,to,t0:f.t0,dur:Math.max(.05,f.dur),fired:false,spin:Math.random()*6,grape:k==='grape'?Array.from({length:9},()=>[(Math.random()-.5),(Math.random()-.5),(Math.random()-.5)]):null});}
  // once a frame (tickShip): new balls are taken up, their guns fire on the rules' clock, the balls fly, and those the rules have landed strike
  function seaFxTick(dt){if(!(typeof LAND!=='undefined'&&LAND.on))return;const now=typeof hookClock==='function'?hookClock():performance.now()/1000,L=SEA_FX.live,cur=new Set();
    const take=(list,mine)=>{if(!list)return;for(const f of list){cur.add(f);if(L.has(f))continue;const sh=mine?SHIP:f.o,tg=mine?f.o:SHIP;if(!sh||!sh.mesh||!tg||!tg.mesh)continue;
      const key=(mine?'g':'h')+':'+f.vol,i=SEA_FX.vol[key]=(SEA_FX.vol[key]??-1)+1,m=seaFxMuzzle(sh.mesh,sh.L||(sh===SHIP?SHIP.L:20),i,BROADSIDE.guns,tg.x,tg.z);
      const k=mine?f.k:'round',W=tg.W||(tg===SHIP?SHIP.W:6),to=seaFxAim(tg.mesh,W,m.x,m.z,k);
      if(k==='grape'){const d=Math.max(0,Math.hypot(tg.x-m.x,tg.z-m.z)-W/2);if(d>BROADSIDE.grapeR){const u=BROADSIDE.grapeR/Math.max(1,Math.hypot(to.x-m.x,to.z-m.z));to.x=m.x+(to.x-m.x)*u;to.z=m.z+(to.z-m.z)*u;to.y=SEA_Y;to.short=true;}}
      to.tg=tg;seaFxBall(f,m,to,k);}};
    take(typeof GUNS!=='undefined'?GUNS.fly:null,true);take(typeof HER_BALLS!=='undefined'?HER_BALLS:null,false);
    for(const [f,b] of L){if(!b.fired&&now>=b.t0){b.fired=true;seaFxGun(b.from,b.from.e);}
      if(!cur.has(f)){L.delete(f);if(!b.fired){b.fired=true;seaFxGun(b.from,b.from.e);}const T=b.to,gone=!T.tg.mesh||T.tg.dead||T.tg.founder!=null&&T.tg!==SHIP;
        if(T.short||gone)seaFxSplash(T.x,T.z);else seaFxSplinters(T,T.e,b.k==='grape'?6:b.k==='chain'?10:24);}}
    if(!L.size)SEA_FX.vol={};
    seaFxDraw(dt,now,seaFireTick(dt,now));}
  function seaFxDraw(dt,now,FL){const P=SEA_FX.P,L=SEA_FX.live;FL=FL||[];if(!P.length&&!L.size&&!FL.length){if(SEA_FX.mix)SEA_FX.mix.visible=SEA_FX.add.visible=false;return;}
    if(!SEA_FX.mix){SEA_FX.mix=seaFxCloud(SEA_FX.cap.mix,false);SEA_FX.add=seaFxCloud(SEA_FX.cap.add,true);}
    for(const p of [SEA_FX.mix,SEA_FX.add])if(p.parent!==sc){if(p.parent)p.parent.remove(p);sc.add(p);}
    const o=CAM.position,ox=Math.round(o.x),oy=Math.round(o.y),oz=Math.round(o.z),w=typeof windDir==='function'?windDir():0,wx=Math.sin(w)*1.5,wz=Math.cos(w)*1.5;
    const M={n:0,P:SEA_FX.mix.geometry.attributes.position.array,S:SEA_FX.mix.geometry.attributes.aSize.array,C:SEA_FX.mix.geometry.attributes.aCol.array,cap:SEA_FX.cap.mix},
      A={n:0,P:SEA_FX.add.geometry.attributes.position.array,S:SEA_FX.add.geometry.attributes.aSize.array,C:SEA_FX.add.geometry.attributes.aCol.array,cap:SEA_FX.cap.add};
    const put=(B,x,y,z,s,r,g,b,a)=>{if(B.n>=B.cap||a<.01)return;const i=B.n++;B.P[i*3]=x-ox;B.P[i*3+1]=y-oy;B.P[i*3+2]=z-oz;B.S[i]=s;B.C[i*4]=r;B.C[i*4+1]=g;B.C[i*4+2]=b;B.C[i*4+3]=a;};
    for(let j=P.length-1;j>=0;j--){const q=P[j];q.t+=dt;if(q.t>=q.life){P.splice(j,1);continue;}
      if(q.drag){const f=Math.exp(-q.drag*dt);q.vx*=f;q.vy*=f;q.vz*=f;}q.vy-=(q.g||0)*dt;q.x+=(q.vx+(q.wind?wx:0))*dt;q.y+=(q.vy+(q.rise||0)+(q.acc||0)*q.t)*dt;q.z+=(q.vz+(q.wind?wz:0))*dt;
      if(q.floor!=null&&q.y<q.floor){q.y=q.floor;q.vx=q.vz=q.vy=0;}
      const u=q.t/q.life,s=q.s1==null?q.s0:q.k?q.s0+(q.s1-q.s0)*(1-Math.exp(-q.k*q.t)):q.s0+(q.s1-q.s0)*u,a=q.fade?q.a*Math.exp(-q.t/q.fade)*Math.min(1,q.t*12+.2)*(1-u*u):q.a*(q.add?1:1-u);
      put(q.add?A:M,q.x,q.y,q.z,s,q.c[0],q.c[1],q.c[2],a);}
    // the balls in flight: a flat arc from the muzzle to where the rules land them
    for(const b of L.values()){if(!b.fired)continue;const u=Math.min(1,(now-b.t0)/b.dur),F=b.from,T=b.to,x=F.x+(T.x-F.x)*u,z=F.z+(T.z-F.z)*u,y=F.y+(T.y-F.y)*u+4.9*b.dur*b.dur*u*(1-u),I=[.12,.11,.1];
      if(b.k==='chain'){const a=b.spin+u*b.dur*14,cx=Math.cos(a)*.25,cy=Math.sin(a)*.25,nx=-(T.z-F.z),nz=T.x-F.x,nl=Math.hypot(nx,nz)||1;
        put(M,x+nx/nl*cx,y+cy,z+nz/nl*cx,.09,...I,1);put(M,x-nx/nl*cx,y-cy,z-nz/nl*cx,.09,...I,1);put(M,x,y,z,.03,...I,1);}
      else if(b.k==='grape'){const sp=.5+u*b.dur*6;for(const g of b.grape)put(M,x+g[0]*sp,y+g[1]*sp,z+g[2]*sp,.035,...I,1);}
      else{put(M,x,y,z,.09,...I,1);if(b.k==='shell'){put(A,x,y+.075,z,.09,1,.7,.3,1);put(A,x,y+.09,z,.06,1,.45,.15,.8);}}}
    for(const q of FL)put(q[8]?M:A,q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7]); /* S2261 — a rig's flames; S2264 — a founder's broken water, in the mixed */
    for(const [p,B] of [[SEA_FX.mix,M],[SEA_FX.add,A]]){p.position.set(ox,oy,oz);p.geometry.setDrawRange(0,B.n);p.visible=B.n>0;
      p.geometry.attributes.position.needsUpdate=p.geometry.attributes.aSize.needsUpdate=p.geometry.attributes.aCol.needsUpdate=true;}
    SEA_FX.n={mix:M.n,add:A.n};}
  // S2261 (card F11; Michael's A on #1582, "the char kept until refitted"; the prototype S2244's rigFire) — a rig alight, seen. The rules
  // light a black sail's rig (lightRig: o.burn seconds, 86-world-crime.js) and burn it out or let her hands douse it; nothing showed. A fire
  // seats at the foot of her main course (her lowest cloth within 1.5 m of the main mast) and runs up and out over her sails at 0.55 m/s
  // while o.burn lasts (a vertex's distance from the seat, less a quarter of its height above it: fire climbs). Three tongues of flame stand
  // on every third point of cloth in the front's last metre (up to 120 points a ship, in the added cloud), smoke rises off them on the wind (40 puffs a second,
  // 4.3 s, in the mixed), and the cloth behind the front is scorched to a brown-black. The char is a colour per vertex on her own copy of
  // each sailed geometry and her own copies of the cloth's materials, so the shared bake stays clean and the char stays after the flames
  // stop, for as long as she sails. No draw is added. It only reads the rules' o.burn. Its rolls are cosmetic (a stream a tenth of a second).
  const SEA_FIRE=new Map(),SEA_FIRE_RATE=.55,SEA_FIRE_MAX=120,_sfA=new THREE.Vector3(),_sfMI=new THREE.Matrix4();
  function seaClothMat(m){const u=m&&m.userData;return !!u&&(u.swatch==='cloth'||!!u.jib||u.black==='cloth');}
  // her sails once, when she first catches: each of her meshes (the hull's bake and each rig) that holds cloth gets its own geometry with a
  // colour attribute and its own cloth materials that read it; the seat is found in her own space and carried into each mesh's space
  function seaFireLight(o){const m=o.mesh;if(!m)return null;m.updateMatrixWorld(true);_sfMI.copy(m.matrixWorld).invert();const parts=[];
    for(const me of [m,...(m.userData.rigs||[]).map(q=>q.m)]){const G=me.geometry,arr=Array.isArray(me.material),mats=[].concat(me.material);if(!G||!G.attributes.position)continue;
      const cl=new Set();mats.forEach((x,i)=>{if(seaClothMat(x))cl.add(i);});if(!cl.size)continue;
      const I=G.index,Pa=G.attributes.position,N=Pa.count,vs=new Set();
      if(!arr||!G.groups.length){for(let k=0;k<N;k++)vs.add(k);}
      else for(const g of G.groups){if(!cl.has(g.materialIndex|0))continue;const e=Math.min(g.start+g.count,I?I.count:N);for(let k=g.start;k<e;k++)vs.add(I?I.getX(k):k);}
      if(!vs.size)continue;
      const had=G.attributes.color,one=!mats.some((x,i)=>cl.has(i)&&x.vertexColors),C=new Float32Array(N*3);
      if(had)for(let k=0;k<N;k++){C[k*3]=had.getX(k);C[k*3+1]=had.getY(k);C[k*3+2]=had.getZ(k);}else C.fill(1);
      const idx=Int32Array.from(vs),pos=new Float32Array(idx.length*3),base=new Float32Array(idx.length*3);
      idx.forEach((v,j)=>{pos[j*3]=Pa.getX(v);pos[j*3+1]=Pa.getY(v);pos[j*3+2]=Pa.getZ(v);for(let c=0;c<3;c++){if(one)C[v*3+c]=1;base[j*3+c]=C[v*3+c];}});
      const g2=G.clone();g2.setAttribute('color',new THREE.BufferAttribute(C,3));
      const own=mats.map((x,i)=>{if(!cl.has(i))return x;const c=x.clone();c.vertexColors=true;c.needsUpdate=true;return c;});
      me.geometry=g2;me.material=arr?own:own[0];me.updateMatrixWorld(true);
      parts.push({me,g2,idx,pos,base,own:own.filter((x,i)=>cl.has(i)),toShip:new THREE.Matrix4().multiplyMatrices(_sfMI,me.matrixWorld),F:null,d:new Float32Array(idx.length)});}
    if(!parts.length)return null;
    const sq=(m.userData.rigs||[]).find(q=>q.type==='square'),mz=sq?sq.m.position.z:0;let best=null,lo=1e9,any=null,alo=1e9;
    for(const p of parts)for(let j=0;j<p.idx.length;j++){_sfA.set(p.pos[j*3],p.pos[j*3+1],p.pos[j*3+2]).applyMatrix4(p.toShip);
      if(_sfA.y<alo){alo=_sfA.y;any=_sfA.clone();}if(Math.abs(_sfA.x)<1.5&&Math.abs(_sfA.z-mz)<1.5&&_sfA.y<lo){lo=_sfA.y;best=_sfA.clone();}}
    const seat=best||any;for(const p of parts){p.F=seat.clone().applyMatrix4(new THREE.Matrix4().copy(p.toShip).invert());
      for(let j=0;j<p.idx.length;j++){const x=p.pos[j*3]-p.F.x,y=p.pos[j*3+1]-p.F.y,z=p.pos[j*3+2]-p.F.z;p.d[j]=Math.hypot(x,y,z)-y*.25;}}
    return {mesh:m,parts,seat:[+seat.x.toFixed(2),+seat.y.toFixed(2),+seat.z.toFixed(2)],front:.3,charred:0,flames:0};}
  function seaFireDrop(f){for(const p of f.parts){p.g2.dispose();p.own.forEach(x=>x.dispose());}}
  // the cloth behind the front, scorched: white where it is whole, to a brown-black (0.105, 0.09, 0.08 of its own colour) where it is gone
  function seaFireChar(f){let n=0;for(const p of f.parts){const C=p.g2.attributes.color;
      for(let j=0;j<p.idx.length;j++){const b=Math.max(0,Math.min(1,(f.front-p.d[j]-.2)/.8)),k=1-.9*b,v=p.idx[j];if(b>.5)n++;
        C.array[v*3]=p.base[j*3]*k*(1+.05*b);C.array[v*3+1]=p.base[j*3+1]*k*(1-.1*b);C.array[v*3+2]=p.base[j*3+2]*k*(1-.2*b);}
      C.needsUpdate=true;}f.charred=n;}
  // once a frame (seaFxTick): a ship that catches is taken up, a live fire's front runs on, chars, flames and smokes; a fire whose ship is
  // gone is let go. -> the flames' points, [x, y, z, size, r, g, b, a] in the world, for seaFxDraw's added cloud
  function seaFireTick(dt,now){const FL=[];if(typeof OTHER==='undefined')return FL;
    for(const o of OTHER)if(o.burn>0&&o.mesh&&!o.dead&&o.founder==null&&!SEA_FIRE.has(o)){const f=seaFireLight(o);if(f)SEA_FIRE.set(o,f);}
    let s=(Math.floor(now*10)*16807+4242)%2147483647||1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
    for(const [o,f] of SEA_FIRE){if(!OTHER.includes(o)||o.mesh!==f.mesh){seaFireDrop(f);SEA_FIRE.delete(o);continue;}
      const live=o.burn>0&&!o.dead&&o.founder==null;f.flames=0;if(!live)continue;f.front+=dt*SEA_FIRE_RATE;seaFireChar(f);
      const band=[];for(const p of f.parts)for(let j=0;j<p.idx.length;j++){const d=p.d[j];if(d<=f.front&&d>=f.front-1)band.push(p,j);}
      const nb=band.length/2,st=Math.max(3,Math.ceil(nb/SEA_FIRE_MAX));
      for(let b=0;b<nb;b+=st){const p=band[b*2],j=band[b*2+1];_sfA.set(p.pos[j*3],p.pos[j*3+1],p.pos[j*3+2]).applyMatrix4(p.me.matrixWorld);
        const h=.5+R()*.9,J=()=>(R()-.5)*.35,x=_sfA.x,y=_sfA.y,z=_sfA.z;
        FL.push([x+J(),y+h*.25,z+J(),1+R()*.6,1,.62+R()*.25,.22,.45],[x+J(),y+h*.7,z+J(),.75+R()*.4,1,.4,.1,.38],[x+J(),y+h*1.2,z+J(),.45+R()*.3,.9,.22,.05,.3]);f.flames+=3;}
      let k=dt*40;while(nb&&k>0){if(k<1&&Math.random()>k)break;k--;const q=Math.floor(Math.random()*nb),p=band[q*2],j=band[q*2+1];_sfA.set(p.pos[j*3],p.pos[j*3+1],p.pos[j*3+2]).applyMatrix4(p.me.matrixWorld);
        seaFxPush({x:_sfA.x,y:_sfA.y+1,z:_sfA.z,vx:0,vy:0,vz:0,drag:0,g:0,rise:1.8,s0:.8,s1:5.5,c:[.16,.14,.13],a:.5,life:4.3,wind:true,fire:true});}}
    seaFounderTick(now,FL);return FL;}
  // S2264 (card F11; Michael's A on #1582, the prototype S2244's founder) — a ship foundering, seen. The rules settle her 3 m and list her
  // 0.35 rad over 8 s (otherDown, 86-world-crime.js); she goes down by the head too, 0.12 rad at the end on an ease (her own pitch: the
  // mesh's Euler order YXZ, so the yaw is first and the bow dips along her own length; the same pose while it is 0), and the sea breaks round
  // her where her sides meet it: 260 points of white water (0.25 to 0.6 m) on her outline 1.05 to 1.4 times out from her sides, 0.12 m
  // over the sea (the prototype's 0.03 sank under the drawn swell), strongest halfway down (sin πu), in the mixed cloud. It reads only o.founder. Cosmetic: a stream keyed by her id and the tenth of a second (the water churns).
  const SEA_HEAD=.12;
  function seaFounderTick(now,FL){for(const o of OTHER){if(o.founder==null||!o.mesh){if(o.mesh&&o._water)o._water=0;continue;}
      const m=o.mesh,u=Math.max(0,Math.min(1,1-o.founder/(typeof SHIP_FOUNDER_S!=='undefined'?SHIP_FOUNDER_S:8))),e=u*u*(3-2*u),k=Math.sin(Math.PI*u);
      if(m.rotation.order!=='YXZ')m.rotation.order='YXZ';m.rotation.x=SEA_HEAD*e;o._water=0;if(k<=.02)continue;
      let s=(String(o.id||'ship').split('').reduce((h,c)=>(h*31+c.charCodeAt(0))%2147483647,7)+Math.floor(now*10)*7919)%2147483647||1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
      const L=o.L||20,W=o.W||6,c=Math.cos(m.rotation.y),sn=Math.sin(m.rotation.y);
      for(let i=0;i<260;i++){const z=-L/2+R()*L,x=(R()<.5?-1:1)*(W/2)*Math.sqrt(Math.max(0,1-(2*z/L)**2))*(1.05+R()*.4);
        FL.push([o.x+x*c+z*sn,SEA_Y+.12+R()*.06,o.z-x*sn+z*c,.25+R()*.35,.95,.97,1,.7*k,1]);o._water++;}}}
  // your own: on while she has one fitted, and laid on whatever ballistaBears() finds while you sail
  function shipBallistaTick(){const m=SHIP.mesh;if(!m||!m.userData.kit)return;const want=typeof shipFitted==='function'&&shipFitted('ballista');
    if(want!==!!m.userData.ballista)shipBallistaOn(m,want);if(!m.userData.ballista)return;const o=SHIP.sailing&&typeof ballistaBears==='function'?ballistaBears():null;shipBallistaAim(m,o?o.x:null,o?o.z:null);}
  // S330 (Michael's 1, #57) — trim a ship's sails to the wind. th is the way the wind blows, against the bow in the hull's frame (0 dead astern,
  // +/-PI/2 on the beam, towards +x or -x). Square yards brace round to bisect the wind and the bow, at most 35 degrees; a gaff's
  // boom swings to leeward, out to 72 degrees running and in to 15 close-hauled; the gaff sails and the jib belly to leeward
  function shipTrim(mesh,th,dt){const R=mesh&&mesh.userData.rigs;if(!R)return;th=Math.atan2(Math.sin(th),Math.cos(th));const side=Math.sin(th)>=0?1:-1;
    for(const q of R){let t=0;if(q.type==='square')t=Math.max(-.61,Math.min(.61,th/2));else if(q.type==='gaff')t=-side*Math.max(.26,Math.min(1.25,(Math.PI-Math.abs(th))/2));else if(q.type==='lateen')t=-side*Math.max(.12,Math.min(.75,(Math.PI-Math.abs(th))/3));
      // S332 — a flag has no bound: it points the way the wind goes (its cloth runs aft at 0) and turns the short way round, quicker than a sail
      if(q.type==='flag'){t=th+Math.PI;const d=Math.atan2(Math.sin(t-q.a),Math.cos(t-q.a));q.a=dt==null?t:q.a+d*Math.min(1,dt*3);q.m.rotation.y=q.a;continue;}
      q.a=dt==null?t:q.a+(t-q.a)*Math.min(1,dt*1.2);q.m.rotation.y=q.a;if(q.type!=='square')q.m.scale.x=side;}}
  // every ship afloat trims to the world's wind; a ship just built sets its sails at once, then eases round through a turn
  function tickSailTrim(dt){const w=windDir();const one=m=>{if(!m||!m.userData.rigs)return;const snap=m.userData.trimSnap;m.userData.trimSnap=false;shipTrim(m,w-m.rotation.y,snap?null:dt);};
    shipStowSync();one(SHIP.mesh);for(const o of OTHER)one(o.mesh);}
  // the deck platform's box: the hull turned by yaw (the bow's deck reaches past L/2 now); the deck's own outline is plat.inside
  function shipPlatBox(plat,mesh,x,z,yaw,L,W){const d=mesh&&mesh.userData.deck;const hl=d?Math.max(-d.z0,d.z1):L/2;
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));const hw=W/2*c+hl*s,hd=W/2*s+hl*c;
    plat.x0=x-hw;plat.x1=x+hw;plat.z0=z-hd;plat.z1=z+hd;if(mesh&&!plat.inside)plat.inside=(wx,wz)=>onShipDeck(mesh,wx,wz);}
  // S1544 — a castle's deck, a second platform over her main one: the castle when you are up there (over 1.6 m above the main deck,
  // so under it is the cabin), and either companion ladder as a ramp from the main deck to the castle's edge when you are on it (within
  // 0.9 m of its height there, so it is not stepped onto from the side halfway up). Its height is worked out by inside() and read as
  // y straight after (activeTerrainH). One platform, kept for your own ship; it answers only while she is the one it was made for.
  function shipLocal(mesh,wx,wz){const ry=mesh.rotation.y,c=Math.cos(ry),s=Math.sin(ry),dx=wx-mesh.position.x,dz=wz-mesh.position.z;return [dx*c-dz*s,dx*s+dz*c];}
  function shipUpper(mesh){const C=mesh&&mesh.userData.castle;return !!C&&typeof jumpY==='number'&&jumpY-DECK_Y>1.6;}
  // S1551 — and a forecastle (fore) the same way about its after edge, its ladder running aft from z0
  function shipCastleAt(mesh,wx,wz){const C=mesh.userData.castle;if(!C)return null;const [lx,lz]=shipLocal(mesh,wx,wz),rise=C.y-SHIP_DECK;
    if(lz>C.z0+.1&&lz<=C.z1&&Math.abs(lx)<C.cw(lz)-.15)return jumpY-DECK_Y>1.6?DECK_Y+rise:null;
    for(const x of C.ladders)if(Math.abs(lx-x)<.34&&lz>C.z1&&lz<C.z1+C.lad){const y=DECK_Y+rise*(1-(lz-C.z1)/C.lad);if(jumpY>=y-.9)return y;}
    const F=mesh.userData.fore;if(!F)return null;const fr=F.y-SHIP_DECK;
    if(lz>=F.z0&&lz<F.z1-.1&&Math.abs(lx)<F.cw(lz)-.15)return jumpY-DECK_Y>1.6?DECK_Y+fr:null;
    for(const x of F.ladders)if(Math.abs(lx-x)<.34&&lz<F.z0&&lz>F.z0-F.lad){const y=DECK_Y+fr*(1-(F.z0-lz)/F.lad);if(jumpY>=y-.9)return y;}
    return null;}
  function shipCastlePlat(m){if(!m.userData.castle)return;let p=SHIP.castle;
    if(!p){p=SHIP.castle={x0:0,x1:0,z0:0,z1:0,y:DECK_Y,ship:true,inside(wx,wz){if(SHIP.mesh!==this.mesh)return false;const y=shipCastleAt(this.mesh,wx,wz);if(y==null)return false;this.y=y;return true;}};ZONES.world.platforms.push(p);}
    p.mesh=m;p.x0=SHIP.plat.x0;p.x1=SHIP.plat.x1;p.z0=SHIP.plat.z0;p.z1=SHIP.plat.z1;}
  function shipUpdatePlacement(){
    const m=SHIP.mesh;if(!m)return;
    m.position.set(SHIP.x,SEA_Y+Math.sin(performance.now()*.0012)*.05,SHIP.z);m.rotation.y=SHIP.yaw+Math.PI; // mesh +z is the prow; movement forward is (-sin,-cos)
    m.rotation.z=Math.sin(performance.now()*.0017)*.02;
    // deck platform: the box around the turned hull, and within it the deck's own outline (S168)
    if(!SHIP.plat){SHIP.plat={x0:0,x1:0,z0:0,z1:0,y:DECK_Y,ship:true};ZONES.world.platforms.push(SHIP.plat);}
    if(SHIP.plat.mesh!==m){SHIP.plat.mesh=m;SHIP.plat.inside=null;}m.updateMatrix();
    shipPlatBox(SHIP.plat,m,SHIP.x,SHIP.z,SHIP.yaw,SHIP.L,SHIP.W);shipCastlePlat(m);
    // the wheel in world space (S1544 — a kit hull's own, on her castle)
    const H=m.userData.helm,wl=H?H.wheelZ:-SHIP.L/2+2.8,hl=H?H.z:-SHIP.L/2+1.7;
    SHIP.wheel.x=SHIP.x-Math.sin(SHIP.yaw)*wl;SHIP.wheel.z=SHIP.z-Math.cos(SHIP.yaw)*wl;
    // the helmsman stands a pace aft of the wheel, looking forward over it
    SHIP.helm={x:SHIP.x-Math.sin(SHIP.yaw)*hl,z:SHIP.z-Math.cos(SHIP.yaw)*hl,y:DECK_Y+(m.userData.castle?m.userData.castle.y-SHIP_DECK:0)};
    if(m.userData.wheel){const t=(SHIP.sailing?SHIP.turn||0:0);if(m.userData.tiller)m.userData.wheel.rotation.y=-t*.45;else m.userData.wheel.rotation.z=t*.6;} /* S1531 — a tiller is put over against the turn */
  }
  function spawnShip(x,z,yaw){
    const cc=shipClass();SHIP.L=cc.L;SHIP.W=cc.W;
    if(!SHIP.mesh){SHIP.mesh=buildShipMesh(SHIP.L,SHIP.W);sc.add(SHIP.mesh);}
    SHIP.x=x;SHIP.z=z;SHIP.yaw=yaw||0;SHIP.speed=0;SHIP.sailing=false;
    SHIP.name=(worldState.ship&&worldState.ship.name)||SHIP_NAMES[Math.floor(Math.random()*SHIP_NAMES.length)];
    Object.assign(worldState.ship||(worldState.ship={}),{x,z,yaw:SHIP.yaw,name:SHIP.name});shipUpdatePlacement();
  }
  function restoreShip(){if(worldState.ship&&!worldState.ship.sunk&&!SHIP.mesh)spawnShip(worldState.ship.x,worldState.ship.z,worldState.ship.yaw);}
  // buy at a shipwright: the ship appears off the seaward end of the quay
  // S473 — a ship moored at a quay lies with her bow to the sea: her forward is (−sin yaw, −cos yaw), so the yaw that points
  // her along the shore direction sd is atan2(−sd.dx, −sd.dz). Buying and the Compact's grant used atan2(sd.dx, sd.dz), the
  // bow at the quay (the critic, 4 Oct: the first W cost Hull −22); fetching and raising faced the land on a north or south shore.
  function seawardYaw(sd){return Math.atan2(-sd.dx,-sd.dz);}
  // S756 — she lies alongside the quay's last stretch, her near side .6 off its edge and her nets 0.2 to 2.8 short of its
  // end: from the quay's end you look down at the net and press E. She lay 4 beyond the end and 2 out to the side, her net
  // 4.5 from the stone at its nearest, and of 1,472 spots on Portclare's quay 6 reached it (the critic, s585).
  function quayBerth(plat,sd){const ex=sd.dx?(sd.dx>0?plat.x1:plat.x0):(plat.x0+plat.x1)/2,ez=sd.dz?(sd.dz>0?plat.z1:plat.z0):(plat.z0+plat.z1)/2;
    const half=sd.dx?(plat.z1-plat.z0)/2:(plat.x1-plat.x0)/2,off=half+SHIP.W/2+.6,back=1.5;
    return {x:ex-sd.dx*back-sd.dz*off,z:ez-sd.dz*back+sd.dx*off};}
  function buyShip(site){
    if(worldState.ship)return 'You have a ship already. She\u2019s wherever you left her.';
    const price=shipPriceNow();
    if(gold<price)return `A hull is ${price} gold. Come back when your purse is heavier.`;
    const plat=ZONES.world.platforms.find(p=>p.site===site.id);const sd=shoreDir(site);
    if(!plat||!sd)return 'No berth here to launch from.';
    const {x:bx,z:bz}=quayBerth(plat,sd);
    gold-=price;updateHUD();worldState.ship={dress:nationAt(site.x,site.z)};spawnShip(bx,bz,seawardYaw(sd)); /* S1538 — #839 A */if(price<SHIP_PRICE&&typeof addLog==='function')addLog('📜',"The shipwright read Corwin's note and took a quarter off.");
    if(typeof addLog==='function')addLog('⛵',`Bought a ship at ${site.name}.`);
    return `She\u2019s the ${SHIP.name}, and she\u2019s yours — moored off the seaward end of the quay, ${compassWord(bx-site.x,bz-site.z)} of here. Walk to the end of the quay, look at the net down her side and press E to climb aboard; E again for the wheel.`;
  }
  // S457 — the Compact's claim is *a house and a ship* (Session 99), and its line says "The ship is at the quay under your
  // name.", but it deeded the house alone. With no ship of your own, a sloop is moored where buyShip would launch one, at
  // the seat's harbour or (Fortargent is inland) the nearest of the Compact's own; the quay's box from the ground (quayLine)
  // when that harbour is not loaded.
  // S467 — a Prior who already owns a ship is given a refit instead (Michael's B on #128): she is mended and raised one class
  // free (sloop → cog → galleon; a galleon is only mended), where she lies. A sunk ship is raised free by the shipwright
  // nearest her wreck (three days, as a paid raise) a class up; one already being raised comes up a class up.
  function compactRefit(){
    const st=shipCfg();const cls=st.cls||'sloop';const next=nextHullUp(cls);if(next)st.cls=next; /* S636 — the next hull up by worth */
    const nm=st.name||SHIP.name;
    if(st.sunk){if(!st.raise){const port=allPorts().filter(p=>shoreDir(p)).sort((a,b)=>Math.hypot(a.x-st.sunk.x,a.z-st.sunk.z)-Math.hypot(b.x-st.sunk.x,b.z-st.sunk.z))[0];
        if(port)st.raise={site:port.id,due:(worldState.gameTimeAbsMinutes||0)+3*1440};}
      if(typeof addLog==='function')addLog('⛵',next?`The Compact is raising the ${nm} and refitting her as a ${next}.`:`The Compact is raising the ${nm}.`);return st.raise||null;}
    st.hull=shipClass().hull;st.rig=100;if(next)applyShipClass();shipBarsUI();
    if(typeof addLog==='function')addLog('⛵',next?`The Compact mended the ${nm} and refitted her as a ${next}.`:`The Compact mended the ${nm}.`);
    return {cls:st.cls||'sloop',up:!!next};
  }
  function grantShip(seat){
    if(worldState.ship)return compactRefit();
    const nk=FACTIONS.compact.nation;const ports=allPorts().filter(p=>nationKeyOf(...cellOf(p.x,p.z))===nk&&shoreDir(p)).sort((a,b)=>Math.hypot(a.x-seat.x,a.z-seat.z)-Math.hypot(b.x-seat.x,b.z-seat.z));
    const port=(seat.kind==='port'&&shoreDir(seat))?seat:ports[0];if(!port)return null;const sd=shoreDir(port);
    let plat=ZONES.world.platforms.find(p=>p.site===port.id&&!p.river&&!p.shallow);
    if(!plat){const L=quayLine(port,sd,1.1),hw=Math.abs(sd.dx)?L.len/2:4,hd=Math.abs(sd.dz)?L.len/2:4;plat={x0:L.mx-hw,x1:L.mx+hw,z0:L.mz-hd,z1:L.mz+hd};}
    const {x:bx,z:bz}=quayBerth(plat,sd);
    worldState.ship={dress:nationAt(port.x,port.z)};spawnShip(bx,bz,seawardYaw(sd));if(typeof addLog==='function')addLog('⛵',`The Compact deeded you a ship at ${port.name}.`);
    return port;
  }
  // E near the wheel takes / leaves the helm
  function onDeck(){const p=SHIP.plat;if(!p||!(px>p.x0&&px<p.x1&&pz>p.z0&&pz<p.z1))return false;if((!p.inside||p.inside(px,pz))&&Math.abs(jumpY-DECK_Y)<1)return true;
    const c=SHIP.castle;return !!(c&&c.inside(px,pz)&&Math.abs(jumpY-c.y)<1);} /* S1544 — or her castle, or a ladder up to it */
  function hullDist(){const p=SHIP.plat;if(!p)return 1e9;const dx=Math.max(p.x0-px,0,px-p.x1),dz=Math.max(p.z0-pz,0,pz-p.z1);return Math.hypot(dx,dz);}
  function nearShip(){return !!SHIP.mesh&&!onDeck()&&jumpY<4&&!climbing()&&!!shipNetSide(SHIP.mesh,SHIP.W);} /* S638 — her net under the crosshair, or swum against */
  // S614 (Michael's sailing playtest, 6 Oct: "targeting to pilot the ship / go below deck is area-based, not mesh-based") — the
  // wheel and the hatch answer to the crosshair: within reach, and the eye's ray meets the wheel's own box (the mesh's
  // bounds and a hand's width round them) or the hatch's square on the deck. Standing near them looking elsewhere does nothing.
  const _eyeR=new THREE.Ray(),_eyeD=new THREE.Vector3(),_eyeP=new THREE.Vector3(),_eyeB=new THREE.Box3();
  function eyeOnBox(box,reach){if(typeof CAM==='undefined'||!CAM)return false;CAM.updateMatrixWorld();CAM.getWorldDirection(_eyeD);_eyeR.set(CAM.position,_eyeD);
    const tpb=(typeof thirdPerson!=='undefined'&&thirdPerson&&typeof TP!=='undefined')?TP.dist:0;return !!_eyeR.intersectBox(box,_eyeP)&&CAM.position.distanceTo(_eyeP)<=reach+tpb;}
  function wheelAimed(){const w=SHIP.mesh&&SHIP.mesh.userData.wheel;if(!w)return false;w.updateMatrixWorld(true);_eyeB.setFromObject(w).expandByScalar(.15);return eyeOnBox(_eyeB,3.2);}
  function nearWheel(){return onDeck()&&Math.hypot(px-SHIP.wheel.x,pz-SHIP.wheel.z)<TOUCH&&(!SHIP.mesh.userData.castle||shipUpper(SHIP.mesh))&&wheelAimed();} /* S1544 — a castle's wheel from the castle, not the cabin under it */
  // S1565 (L6, #418 A) — the caravel's berth in the cabin under her castle (PKIT.ships.caravel's o.cabin): E beside it rests and saves, as a
  // bed indoors does; at the main deck's height, in the cabin, and only while she is not under sail (the old cabin's rule for going below)
  // S1566 — the sloop and the cutter steer by a tiller (S1531): the prompts name it
  function helmWord(){return SHIP.mesh&&SHIP.mesh.userData.tiller?'tiller':'wheel';}
  function berthNear(){const b=SHIP.mesh&&SHIP.mesh.userData.berth;if(!b||SHIP.sailing||!onDeck()||shipUpper(SHIP.mesh))return false;const [lx,lz]=shipLocal(SHIP.mesh,px,pz);
    return Math.abs(lx-b.x)<.45&&Math.abs(lz-b.z)<b.hz;}
  function shipInteract(){
    if(climbing())return true;
    if(roofInteract())return true;
    if(coachInteract())return true;
    if(shrineInteract())return true;
    if(fenceInteract())return true; /* S2257 — the cove's fence (86) */
    if(catchFish())return true;
    if(otherInteract())return true;
    if(overSide())return true; /* S1588 — over the side at a net (#882 A) */
    if(!SHIP.mesh)return false;
    if(!SHIP.sailing&&cabinPrompt()){goToInterior(CABIN.house);return true;}
    if(berthNear()){openSleepUI();return true;} /* S1565 */
    if(chartDeckNear()){chartRead();return true;} /* S1880 */
    if(SHIP.sailing){SHIP.sailing=false;SHIP.speed=0;Object.assign(worldState.ship,{x:SHIP.x,z:SHIP.z,yaw:SHIP.yaw,name:SHIP.name});showMsg(`You let go of the ${helmWord()}.`,'#c8b880');return true;}
    if(nearWheel()){px=SHIP.helm.x;pz=SHIP.helm.z;jumpY=SHIP.helm.y;yaw=SHIP.yaw;SHIP.sailing=true;const _mh=typeof mountShipSail==='function'?mountShipSail():'';showMsg(`You take the ${helmWord()} of the ${SHIP.name}. W/S sail, A/D turn, E to let go.${_mh?' '+_mh:''}`,'#c8b880');return true;} /* S3004 — your beast into her hold, or the port's stable (10-player.js) */
    if(nearShip())return startClimb(SHIP.mesh,SHIP.W,shipNetSide(SHIP.mesh,SHIP.W),null);
    return false;
  }
  function nearNpcName(){let best=null,bd=3.2;for(const n of npcs){if(n._retreated||!n.g.visible)continue;const d=Math.hypot(n.g.position.x-px,n.g.position.z-pz);if(d<bd){bd=d;best=n;}}return best?`${best.def.name}${best.def.role&&best.def.role!=='Villager'?' — '+best.def.role:''}`:null;}
  function roofPrompt(){for(const S of SETTLE.values()){if(!S.roof)continue;if(Math.abs(jumpY-S.roof.y)<1.2&&Math.hypot(px-S.roof.hatch.x,pz-S.roof.hatch.z)<TOUCH)return "Press 'E' to climb back down";}return null;}
  function roofInteract(){for(const S of SETTLE.values()){if(!S.roof)continue;if(Math.abs(jumpY-S.roof.y)<1.2&&Math.hypot(px-S.roof.hatch.x,pz-S.roof.hatch.z)<TOUCH){const hs=ZONES.world.houses.find(x=>x.type==='tower'&&x.siteId===S.site.id);if(!hs)return false;window._pendingPos={x:4.5,z:4.5-2.2+1.0,yaw:0,jumpY:30};goToInterior(hs);return true;}}return false;}
  function shipPrompt(){const rp=roofPrompt();if(rp)return rp;const cop=coachPrompt();if(cop)return cop;const sp=shrinePrompt();if(sp)return sp;const fe=fencePrompt();if(fe)return fe; /* S2257 */const fp=fishPrompt();if(fp)return fp;const op=otherPrompt();if(op)return op;const osp=overSidePrompt();if(osp)return osp;if(!SHIP.mesh)return null;if(SHIP.sailing)return `Press 'E' to let go of the ${helmWord()}`;const cp=cabinPrompt();if(cp)return cp;if(berthNear())return "Your berth \u2014 press 'E' to rest";if(chartDeckNear())return CHART_PROMPT;if(nearWheel())return `Press 'E' to pilot the ${SHIP.name}`;if(nearShip())return `Press 'E' to climb aboard the ${SHIP.name}`;return null;}
  // ── sea sounds (use the engine's AX / sfxGain) ──
  const SND={wind:null,windG:null,creakT:0,splashT:0,wasSwim:false};
  function ensureWind(){if(SND.wind||typeof AX==='undefined'||!AX)return;const buf=AX.createBuffer(1,AX.sampleRate*2,AX.sampleRate);const d=buf.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*4;}const src=AX.createBufferSource();src.buffer=buf;src.loop=true;const f=AX.createBiquadFilter();f.type='lowpass';f.frequency.value=380;const g=AX.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(sfxGain);src.start();SND.wind=src;SND.windG=g;}
  function creak(){if(typeof sfxNoise==='function'){sfxNoise(.35,0,0,.09,220);sfxTone(90,60,.3,.05,'triangle');}}
  function splash(big){if(typeof sfxNoise==='function'){sfxNoise(big?.5:.25,0,0,big?.22:.09,big?1400:2600);}}
  function tickSeaSounds(dt){
    const swim=isSwimming();if(swim&&!SND.wasSwim)splash(true);SND.wasSwim=swim;
    if(swim){SND.splashT-=dt;if(SND.splashT<=0){SND.splashT=.9+Math.random()*.9;if(HELD_KEYS.KeyW||HELD_KEYS.KeyA||HELD_KEYS.KeyS||HELD_KEYS.KeyD)splash(false);}}
    if(!SHIP.mesh)return;
    ensureWind();
    if(SND.windG){const target=SHIP.sailing?Math.min(.35,Math.abs(SHIP.speed)/7.5*.35):0;SND.windG.gain.value+=(target-SND.windG.gain.value)*Math.min(1,dt*2);}
    if(SHIP.sailing&&Math.abs(SHIP.speed)>1){SND.splashT-=dt;if(SND.splashT<=0){SND.splashT=1.2+Math.random()*1.6;splash(false);}}
    if(SHIP.sailing&&SHIP.turn){SND.creakT-=dt;if(SND.creakT<=0){SND.creakT=.9+Math.random()*1.2;creak();}}else SND.creakT=0;
  }
  function tickShip(dt){
    tickSeaSounds(dt);
    tickNetClimb(dt);
    SHIP._raiseT=(SHIP._raiseT||0)-dt;if(SHIP._raiseT<=0){SHIP._raiseT=1;tickShipRaise();}
    tickShipCrew(dt); /* S1737 — her crew at their stations (86-world-crime.js) */
    seaFxTick(dt); /* S2259 — a broadside's flash, smoke, shot and where it lands (#1582 A) */
    if(!SHIP.mesh)return;
    shipBallistaTick(); /* S2250 — her ballista, fitted or taken out at the yard, and laid on what bears */shipGunsTick(); /* S2256 — her guns run out on a side that bears */
    if(typeof serpentTick==='function')serpentTick(dt); /* S2651 — the sea serpent (86-world-crime.js) */
    if(worldState.ship&&(SHIP.sailing||onDeck())){SHIP._seaT=(SHIP._seaT||0)-dt;if(SHIP._seaT<=0){SHIP._seaT=1;SHIP.sea=seaState();}}else SHIP._seaT=0;
    if(SHIP.sailing){
      if(reefHeld(dt)||(typeof serpentHolds==='function'&&serpentHolds())){tickSeaWear(dt,0);px=SHIP.helm.x;pz=SHIP.helm.z;jumpY=SHIP.helm.y;onGround=true;velY=0;shipUpdatePlacement();return;} /* S2637 — held fast on a reef */
      const fwd=(HELD_KEYS.KeyW?1:0)-(HELD_KEYS.KeyS?.5:0),turn=(HELD_KEYS.KeyA?1:0)-(HELD_KEYS.KeyD?1:0);SHIP.turn=turn;
      const target=fwd*shipSpeedNow();SHIP.speed+=(target-SHIP.speed)*Math.min(1,dt*.8);
      SHIP.yaw+=turn*dt*.55*Math.min(1,Math.abs(SHIP.speed)/3+.3);
      const fx=-Math.sin(SHIP.yaw),fz=-Math.cos(SHIP.yaw);
      // keep the bow in water
      const probe=Math.sign(SHIP.speed)||1;const bx=SHIP.x+fx*probe*(SHIP.L/2+2),bz=SHIP.z+fz*probe*(SHIP.L/2+2);
      const WMAX=SIZE*GRID;
      const stone=hullStoneAhead(SHIP.x,SHIP.z,SHIP.yaw,probe,SHIP.L,SHIP.W);
      if(worldH(bx,bz)>SEA_Y-1.4||bx<20||bz<20||bx>WMAX-20||bz>WMAX-20||stone){const v=Math.abs(SHIP.speed);if(stone==='reef'&&probe>0&&!SHIP.reefFast)SHIP.reefFast={t:0}; /* S2637 — held fast */const w=v>2&&shipBars().hull>0?shipWear((v-2)*4,0):null;if(w&&w.hull)showMsg(`Aground — she strikes the shallows. Hull −${w.hull}.`,'#ff8060');else if(v>.5)showMsg('Aground — shallows ahead.','#c8b880');SHIP.speed=0;}
      SHIP.x+=fx*SHIP.speed*dt;SHIP.z+=fz*SHIP.speed*dt;
      raceDriftShip(dt); /* S2636 — a tidal race's set, added to her drift, never to her speed (86-world-crime.js) */
      tickSeaWear(dt,fwd);
      // the player stands at the wheel
      px=SHIP.helm.x;pz=SHIP.helm.z;jumpY=SHIP.helm.y;onGround=true;velY=0;
      Object.assign(worldState.ship,{x:SHIP.x,z:SHIP.z,yaw:SHIP.yaw,name:SHIP.name});
    }
    shipUpdatePlacement();
  }
  // Swimming: the water surface is the ground wherever the bed is deep.
  // S1084 (F2b, the water) — in metres for a 1.8 m body: you swim where the water is over 1.40 deep (chest-deep), and the
  // swimmer's feet hang 1.45 under the surface, so the eye (SCALE.EYE_SWIM 1.65) rides 0.20 over it. They were 0.40 and 0.35,
  // knee-deep. Water walking still holds you up wherever the water is over 0.35 deep (WALK_WATER), as it did.
  const SWIM_DEPTH=1.40,SWIM_Y=SEA_Y-1.45,WALK_WATER=SEA_Y-.35;
  function groundY(x,z){if(OFFROAD_PATCHES.length){const o=offroadGroundAt(x,z);if(o!==null)return o;} /* S2044 — a place off the road that brings its own ground (the peat camp) */const h=worldH(x,z);if(h<WALK_WATER&&typeof fxOn==='function'&&fxOn('waterwalk'))return SEA_Y+.06;if(h<SWIM_Y+.3){const rk=reefRockAt(x,z,0);if(rk)return rk.head;} /* S2637 — a reef rock's head is footing */return h<SWIM_Y?SWIM_Y:h;}
  // S1808 — never in a room: indoors activeZoneId stays 'world' and px, pz are the room's, so worldH there read the sea off the map's corner
  // and a room's floor under −1.15 m (the mine's sump, 16 m down) counted as swimming. A room's own water is roomSwimming (88).
  function isSwimming(){if(typeof fxOn==='function'&&fxOn('waterwalk'))return false;return activeZoneId==='world'&&!isInterior()&&!SHIP.sailing&&worldH(px,pz)<SEA_Y-SWIM_DEPTH&&jumpY<SWIM_Y+.3&&!onAnyPlatform()&&!reefRockAt(px,pz,0);}
  function onAnyPlatform(){for(const p of ZONES.world.platforms){if(px>p.x0&&px<p.x1&&pz>p.z0&&pz<p.z1&&(!p.inside||p.inside(px,pz))&&Math.abs(jumpY-p.y)<1.2)return true;}return false;}

  // ═══ UNDER THE WATER (Session D) ═════════════════════════════════════
  // Diving: while swimming, look down and hold W to dive, look up (or Space)
  // to rise; let go and you drift up slowly. Breath lasts ~40 s underwater,
  // then you take damage. The camera below the surface gets blue fog.
  const DIVE={depth:null,breath:1,under:false,ui:null,hurtT:0,let:false};
  const BREATH_S=40;
  function diveTick(dt,surfaceY){
    // called from the engine's terrain follow with the ground/surface y; returns the y to hold, or null
    const bed=worldH(px,pz);
    // standing on something above the water (quay, deck, another ship): not swimming
    if(surfaceY>SWIM_Y+.2){DIVE.depth=null;DIVE.under=false;DIVE.breath=Math.min(1,DIVE.breath+dt/6);breathUI();return null;}
    if(!(bed<SWIM_Y-.3)||SHIP.sailing){DIVE.depth=null;if(DIVE.under){DIVE.under=false;}DIVE.breath=Math.min(1,DIVE.breath+dt/6);breathUI();return null;}
    if(DIVE.depth==null)DIVE.depth=SWIM_Y;
    const fwd=HELD_KEYS.KeyW,down=pitch<-.35,up=pitch>.35||HELD_KEYS.Space;
    let vy=0;
    /* S3044 — under the sea B, the diver's stone (docs/design/under-the-sea-build.md, The dive): with one in the bag you go down at 3.5,
       hold your depth with no drift and climb with W at 1.2. Space under water lets one go (the bag −1, a puff of silt) and you rise at
       2.4 as an unweighted swimmer until you are back at the swimmer's line, when the next dive takes a stone again. */
    const under0=DIVE.depth<SWIM_Y-.15;if(DIVE.depth>=SWIM_Y-.001)DIVE.let=false;
    if(under0&&HELD_KEYS.Space&&!DIVE.let&&diveStone()){bagTake(b=>b&&b.tool==='stone',1);DIVE.let=true;if(typeof sfxNoise==='function')sfxNoise(.2,0,0,.14,500);}
    if(!DIVE.let&&diveStone()){if(fwd&&down)vy=-3.5;else if(fwd&&up)vy=1.2;}
    else if(fwd&&down)vy=-2.2;else if((fwd&&up)||HELD_KEYS.Space)vy=2.4;else if(!fwd)vy=.6; // buoyancy
    const d0=DIVE.depth;DIVE.depth=Math.min(SWIM_Y,Math.max(bed+.9,DIVE.depth+vy*dt)); /* S1084 (F2b) — a body lying in the water clears the bed by 0.90 (0.55), and never rises over the swimmer's line */
    {const sp=seaSolSpan(px,pz,d0);if(sp){if(DIVE.depth<sp.lo)DIVE.depth=Math.min(Math.max(d0,sp.lo),SWIM_Y);if(DIVE.depth>sp.hi)DIVE.depth=Math.max(Math.min(d0,sp.hi),bed+.9);}} /* S2220 — a drowned place's stone under you is a floor, over you a roof */
    const under=DIVE.depth<SWIM_Y-.15;
    if(under!==DIVE.under){DIVE.under=under;if(under)splash(false);}
    if(under){if(!(typeof fxOn==='function'&&fxOn('waterbreath'))&&!(typeof gateGift==='function'&&gateGift('uisce')))DIVE.breath=Math.max(0,DIVE.breath-dt/breathSecs()); /* S976 — Long breath (Athletics 50) */if(DIVE.breath<=0){DIVE.hurtT-=dt;if(DIVE.hurtT<=0){DIVE.hurtT=1;PHP=Math.max(0,PHP-6);updateHUD();if(PHP<=0&&typeof playerDead==='function')playerDead();}}}
    else DIVE.breath=Math.min(1,DIVE.breath+dt/4);
    breathUI();return DIVE.depth;
  }
  function diveStone(){return BAG.some(b=>b&&b.tool==='stone');}
  function breathUI(){
    if(typeof document==='undefined'||!document.body)return;
    let el=DIVE.ui;if(!el){el=document.createElement('div');if(!el.style)return;el.id='breath';el.style.cssText='position:fixed;left:50%;bottom:120px;transform:translateX(-50%);width:220px;height:10px;background:rgba(10,20,40,.7);border:1px solid #8ab;border-radius:5px;display:none;z-index:50';el.innerHTML='<div id="breath-fill" style="height:100%;width:100%;background:#7ac8ff;border-radius:4px"></div>';document.body.appendChild(el);DIVE.ui=el;}
    const show=DIVE.under||DIVE.breath<1;el.style.display=show?'block':'none';const f=el.firstChild;f.style.width=(DIVE.breath*100)+'%';f.style.background=DIVE.breath<.25?'#ff6060':'#7ac8ff';
  }
  function cameraUnderwater(){return activeZoneId==='world'&&(jumpY+(typeof _eyeHeightCur==='number'?_eyeHeightCur:SCALE.EYE_SWIM))<SEA_Y+.05&&worldH(px,pz)<SWIM_Y;}

  // ── sea-floor herbs ──
  function ensureSeaHerbs(){
    if(typeof HERB_DEF==='undefined'||HERB_DEF.kelp)return;
    const base=HERB_DEF.firemoss||Object.values(HERB_DEF)[0];if(!base)return;
    const mk=(k,name,col,stem,shape,desc,known,item)=>{HERB_DEF[k]=Object.assign({},base,{name,ico:'🌿',zone:'sea',col,glowCol:col,glowInt:.35,glowRad:1.6,stemCol:stem,shape,respawn:240,desc,knownDesc:known,item:Object.assign({},base.item||{},item)});};
    mk('kelp','Kelp',0x2a6a4a,0x1e4a34,'clump','Long green fronds that lean with the current.','Restores 20 stamina',{name:'Kelp',type:'herb',effect:{stam:20},weight:.3,sellMult:.3,buyPrice:6});
    mk('sealily','Sea Lily',0xd8d0f0,0x6a6a8a,'single','A pale flower that opens on the sea bed.','Restores 15 mana',{name:'Sea Lily',type:'herb',effect:{mana:15},weight:.2,sellMult:.5,buyPrice:14});
    mk('pearlweed','Pearlweed',0xc0e0e8,0x4a6a6a,'clump','Beaded weed that shines faintly in the dark.','Restores 25 HP',{name:'Pearlweed',type:'herb',effect:{heal:25},weight:.2,sellMult:.6,buyPrice:18});
  }
  // S1589 (backlog L8, OG-039; Michael's C on #855) — on the new look a sea-bed herb is its own kind (kelp, sealily, pearl in PLANT_BUILD)
  // lifted as the land's are (herbLift, herbLiftGeo), Pearlweed's beads lit from their own colour (HERB_GLOW_MAT); a plant taller than its
  // water less 0.25 m is drawn smaller so it stays under the surface (kelp's 1.9 m in the 1.2 m shallows). The picked copy keeps its colour.
  function seaHerbLift(g,bed){if(window.OG_LOOK!=='new')return;const u=g.userData,m=u&&u.whole;if(!m)return;
    m.geometry=herbLiftGeo(m.geometry);if(m.geometry.attributes.glow)m.material=HERB_GLOW_MAT;
    const top=(m.geometry.userData.top||.3),room=Math.max(.3,SEA_Y-bed-.25);g.scale.setScalar(Math.min(herbLift(),room/top));}
  function spawnSeaHerbs(ch){
    if(typeof mkHerbMesh!=='function')return;ensureSeaHerbs();if(!HERB_DEF.kelp)return;
    const n=Math.floor(hash01(ch.cx,ch.cz,140)*3.2);
    for(let i=0;i<n;i++){
      const hx=ch.cx*CHUNK+4+hash01(ch.cx+i,ch.cz,141)*(CHUNK-8),hz=ch.cz*CHUNK+4+hash01(ch.cz,ch.cx+i,142)*(CHUNK-8);
      const bed=worldH(hx,hz);if(bed>-1.2||bed<-9)continue; // shallows and reefs, not the abyss
      const type=['kelp','kelp','sealily','pearlweed'][Math.floor(hash01(ch.cx,ch.cz,143+i)*4)];const def=HERB_DEF[type];
      const {g,gl}=mkHerbMesh(hx,hz,def,sc);if(gl&&gl.parent)gl.parent.remove(gl);g.position.y=bed;
      seaHerbLift(g,bed);
      const h={id:ch.cx+','+ch.cz+':seabed:'+i,x:hx,z:hz,type,def,g,gl,harvested:false,respawnT:0,ph:Math.random()*Math.PI*2,bed:true}; // S514 — its id
      ZONES.world.herbs.push(h);ch.herbs.push(h);
    }
  }
  // ── wrecks: a broken hull on the bed with a chest ──
  // S259 — a wreck on the sea floor: a hull broken in two, each half an open run of bent ribs on a keel with its planking
  // rotted through in places, half sunk in the sand and heeled over, a stem post, the snapped mast across it and loose
  // planks; weed darkening the wood towards the sand. y 0 at the sea floor, the hull along z, about the old 4 by 12.
  function wreckGeo(rr){const P=[];const add=(geo,col,x,y,z,rx,ry,rz,j)=>P.push({geo,color:new THREE.Color(col),x,y,z,rx,ry,rz,jitter:j==null?.08:j});
    const wood=0x3a2a18,weed=0x2a3a24,L=11,DEP=1.7,wOf=t=>2.05*Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,t)))),.55)+.05;
    const tone=y=>new THREE.Color(wood).lerp(new THREE.Color(weed),Math.max(0,Math.min(1,.7-y*.35))).multiplyScalar(.85+rr()*.3).getHex();
    const _m=new THREE.Matrix4(),_up=new THREE.Vector3(0,1,0);
    const board=(a,b,wd,th,col,M)=>{const d=new THREE.Vector3().subVectors(b,a),len=d.length();if(len<.05)return;const g=new THREE.BoxGeometry(wd,th,len);
      _m.lookAt(new THREE.Vector3(),d,_up);g.applyMatrix4(new THREE.Matrix4().extractRotation(_m));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);if(M)g.applyMatrix4(M);add(g,col,0,0,0,0,0,0,.08);};
    const half=(t0,t1,M,brokenSide,rot)=>{const n=Math.max(3,Math.round((t1-t0)*L/.95));
      const at=(t,th)=>{const w=wOf(t);return new THREE.Vector3(Math.cos(th)*w,DEP-Math.sin(th)*DEP,(t-.5)*L);};
      for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n,w=wOf(t);if(w<.2)continue;const full=rr()<.78,g=SK.torus(w,.08,4,10,full?Math.PI:Math.PI*(.45+rr()*.3));g.rotateZ(Math.PI+(full||rr()<.5?0:Math.PI*.5));g.scale(1,DEP/w,1);g.translate(0,DEP,(t-.5)*L);g.applyMatrix4(M);add(g,tone(.3),0,0,0,0,0,0,.1);}
      board(new THREE.Vector3(0,-.12,(t0-.5)*L),new THREE.Vector3(0,-.12,(t1-.5)*L),.26,.3,0x2a2014,M);
      const K=7;for(let k=0;k<K;k++)for(const s of [1,-1]){const th=(k+.5)/K*Math.PI/2,c=Math.cos(th),hi=1-Math.sin(th);if(s===brokenSide&&hi>.45)continue;
        for(let i=0;i<n;i++){if(rr()<rot+hi*.2)continue;const a=at(t0+(t1-t0)*i/n,th),b=at(t0+(t1-t0)*(i+1)/n,th);a.x*=s;b.x*=s;board(a,b,.36,.06,tone(a.y),M);}}};
    const Mh=(x,y,z,rx,rz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,0,rz)),new THREE.Vector3(1,1,1));
    const Ms=Mh(0,-.2,-.4,.04,.32),Mb=Mh(.35,-.15,1.1,.14,-.42);
    half(.02,.54,Ms,1,.08);half(.6,.98,Mb,-1,.15);
    {const g=SK.torus(1.1,.12,4,8,Math.PI*.5);g.rotateY(Math.PI/2);g.translate(0,DEP-1.1+.2,(.99-.5)*L-1.1);g.applyMatrix4(Mb);add(g,0x2a2014,0,0,0,0,0,0,.08);}
    add(SK.cyl(.13,.17,7.2,7),0x2e2214,.4,1.0,.6,1.25,0,.28,.08);add(SK.cyl(.1,.13,1.4,6),0x2e2214,-.9,.25,-3.2,.2,.5,1.4,.08);
    for(let k=0;k<5;k++){const a=rr()*Math.PI*2,d=2.4+rr()*1.2;add(new THREE.BoxGeometry(.32,.06,1.2+rr()*1.4),tone(.1),Math.cos(a)*d,.04,Math.sin(a)*d*1.3,rr()*.2,rr()*3,rr()*.2,.1);}
    return mergeParts(P);}
  // S1766 — where a chunk's wreck lies, if it has one: the first of nine hashed spots whose bed is 2.5 to 8 m under the sea. The bed is
  // read by placeH (the land keyed by place, S1758), never worldH, so the choice no longer hangs on what had loaded (S1752: 18 chunks of
  // the sea chose another spot between two boots). One function for the wreck laid and for seaWrecks' walk (86-world-crime.js), so the
  // maiden's three and the navigator's pointer name the wrecks that are laid. {x,z,bed} or null.
  function wreckSpot(cx,cz){
    { /* S2637 — a reef's chunk holds a wreck one time in three, on the bed beside its rocks (the tell a diver learns) */
      const R=hash01(cx,cz,210)<REEF_ODDS?reefOfChunk(cx,cz):null;
      if(R&&hash01(cx,cz,218)<1/3)for(let k=0;k<9;k++){const a=hash01(cx+k,cz,219)*Math.PI*2,d=14+hash01(cz,cx+k,219)*22,tx=R.x+Math.cos(a)*d,tz=R.z+Math.sin(a)*d,b=placeH(tx,tz);if(b<-2.5&&b>-8)return {x:tx,z:tz,bed:b,reef:R.key};}}
    if(hash01(cx,cz,150)>.06)return null; // ~1 in 16 candidate chunks
    for(let k=0;k<9;k++){const tx=cx*CHUNK+8+hash01(cx+k,cz,151)*(CHUNK-16),tz=cz*CHUNK+8+hash01(cz,cx+k,152)*(CHUNK-16),b=placeH(tx,tz);if(b<-2.5&&b>-8)return {x:tx,z:tz,bed:b};}
    return null;}
  // S2170 — the whale fall on the sea bed (OG-125, card F11; undersea.js's whaleFall as PKIT.places.whale): about one chunk in 800 of the
  // open bed, its spot the first of six hashed ones whose bed (placeH, the land keyed by place, as wreckSpot reads it) is 7 to 10 m under
  // the sea at her middle and at her two ends and two sides, and never a chunk that lays a wreck. She lies on the drawn ground (meshH) in
  // her own frame, turned by the chunk's hash. Built when her chunk loads; the last four built are kept whole, so a chunk left and
  // entered again does not build her twice, and an older one is let go only once her chunk has dropped. New look only. {x,z,ry,bed} or null.
  const WHALE_FALL_ODDS=1/800,WHALE_FALLS=new Map();
  function whaleFallSpot(cx,cz){
    if(hash01(cx,cz,170)>WHALE_FALL_ODDS||seaDistAt(cx*CHUNK+CHUNK/2,cz*CHUNK+CHUNK/2)<=SEA_BED.FOOT||wreckSpot(cx,cz))return null; /* S3050 — back at depth: past the slope's foot, on the deep's floor */
    const ry=hash01(cx,cz,171)*Math.PI*2,co=Math.cos(ry),s_=Math.sin(ry);
    for(let k=0;k<6;k++){const tx=cx*CHUNK+16+hash01(cx+k,cz,172)*(CHUNK-32),tz=cz*CHUNK+16+hash01(cz,cx+k,173)*(CHUNK-32);let ok=true,bed=0;
      for(const [u,v] of [[0,0],[-14,0],[11,0],[0,-6],[0,6]]){const b=placeH(tx+u*co+v*s_,tz-u*s_+v*co);if(!(b<-25&&b>-40)){ok=false;break;}if(!u&&!v)bed=b;}
      if(ok)return {x:tx,z:tz,ry,bed};}
    return null;}
  function spawnWhaleFall(ch){
    if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.whale)return;
    const key=chunkKey(ch.cx,ch.cz);let W=WHALE_FALLS.get(key);
    if(!W){const D=whaleFallSpot(ch.cx,ch.cz);if(!D)return;const co=Math.cos(D.ry),s_=Math.sin(D.ry),y0=meshH(D.x,D.z);
      let M=null;try{M=PKIT.places.whale({key:'whale:'+key,land:(lx,lz)=>meshH(D.x+lx*co+lz*s_,D.z-lx*s_+lz*co)-y0});}catch(e){console.warn('whale fall',key,e);return;}
      M.group.position.set(D.x,y0,D.z);M.group.rotation.y=D.ry;M.group.name='whaleFall';
      W={...D,y:y0,key,group:M.group,tris:M.tris,draws:M.draws,M};WHALE_FALLS.set(key,W);
      for(const [k,o] of WHALE_FALLS){if(WHALE_FALLS.size<=4)break;if(chunks.has(k))continue;if(o.group.parent)o.group.parent.remove(o.group);o.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});WHALE_FALLS.delete(k);SEA_SOLS.delete('whale:'+k);}}
    else{WHALE_FALLS.delete(key);WHALE_FALLS.set(key,W);}
    ch.group.add(W.group);ch.whale=W;seaSolAdd('whale:'+key,W.group);}
  // S2203 — the sunken village on the Gatelands' bed (OG-125, card F11; undersea.js's sunkenVillage as PKIT.places.village): a few chunks
  // of the Gatelands' sea (VILLAGE_ODDS, never a wreck's or a whale's chunk) hold a drowned lane of seven roofless cottages. Its spot is
  // the first of six hashed ones in the chunk, each tried at four headings, where the lane runs down the bed: its head 2 to 6.5 m under
  // the sea, every point of the lane and of both rows of cottages (9 m either side) 4.8 to 10 m down, and its far end at least 1.5 m
  // deeper than its head. The bed is read by placeH (the land keyed by place), as the wreck's and the whale's spots are. {x,z,ry,head,end}
  // or null: x,z the lane's middle (inside the chunk), ry its heading (the lane runs along -z of its frame from its head at +26).
  const VILLAGE_ODDS=1/40,VILLAGES=new Map();
  function sunkenVillageSpot(cx,cz){
    if(hash01(cx,cz,180)>VILLAGE_ODDS||wreckSpot(cx,cz)||whaleFallSpot(cx,cz))return null;
    let nk='gatelands';try{nk=nationKeyOf(...cellOf(cx*CHUNK+CHUNK/2,cz*CHUNK+CHUNK/2));}catch(e){}if(nk!=='gatelands')return null;
    for(let k=0;k<6;k++){const tx=cx*CHUNK+12+hash01(cx+k,cz,181)*(CHUNK-24),tz=cz*CHUNK+12+hash01(cz,cx+k,182)*(CHUNK-24),r0=hash01(cx,cz+k,183)*Math.PI*2;
      if(placeH(tx,tz)>-4.8)continue;
      for(let q=0;q<4;q++){const ry=r0+q*Math.PI/2,co=Math.cos(ry),s_=Math.sin(ry),B=(u,v)=>placeH(tx+u*co+(v+26)*s_,tz-u*s_+(v+26)*co);
        const head=B(0,-4);if(!(head<-2&&head>-6.5))continue;const end=B(0,-46);if(!(end<head-1.5))continue;let ok=true;
        for(let v=-8;v>=-48&&ok;v-=5)for(const u of [-9,-4,0,4,9]){const b=B(u,v);if(!(b<-4.8&&b>-10)||!seaShelfAt(tx+u*co+(v+26)*s_,tz-u*s_+(v+26)*co)){ok=false;break;}} /* S3050 — and on the shelf, within 300 m of land, so a lane never runs down the slope */
        if(ok)return {x:tx,z:tz,ry,head:+head.toFixed(2),end:+end.toFixed(2)};}}
    return null;}
  // built when its chunk loads (new look only), on the drawn ground (meshH) in its own frame; the last three built are kept whole, as the whale falls are
  function spawnSunkenVillage(ch){
    if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.village)return;
    const key=chunkKey(ch.cx,ch.cz);let V=VILLAGES.get(key);
    if(!V){const D=sunkenVillageSpot(ch.cx,ch.cz);if(!D)return;const co=Math.cos(D.ry),s_=Math.sin(D.ry),hx=D.x+26*s_,hz=D.z+26*co;
      let M=null;try{M=PKIT.places.village({key:'village:'+key,land:(lx,lz)=>meshH(hx+lx*co+lz*s_,hz-lx*s_+lz*co)-SEA_Y});}catch(e){console.warn('sunken village',key,e);return;}
      M.group.position.set(hx,SEA_Y,hz);M.group.rotation.y=D.ry;M.group.name='sunkenVillage';
      V={...D,hx,hz,key,group:M.group,tris:M.tris,draws:M.draws,M};VILLAGES.set(key,V);
      for(const [k,o] of VILLAGES){if(VILLAGES.size<=3)break;if(chunks.has(k))continue;if(o.group.parent)o.group.parent.remove(o.group);o.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});VILLAGES.delete(k);SEA_SOLS.delete('village:'+k);}}
    else{VILLAGES.delete(key);VILLAGES.set(key,V);}
    ch.group.add(V.group);ch.village=V;seaSolAdd('village:'+key,V.group);}
  // S2208 — the drowned quarter on Aurenne's bed (OG-125, card F11; undersea.js's sunkenQuarter as PKIT.places.quarter): a few chunks of
  // Aurenne's sea (QUARTER_ODDS, never a wreck's or a whale's chunk) hold a town's bridge and theatre. Its spot is the first of six hashed
  // ones in the chunk, each tried at four headings, where the theatre's orchestra is 6.5 to 10 m down, eight points round its cavea and
  // its stage wall 4 to 11 m down, the bridge's ends and pier faces 7.2 to 10 m down and its ramps' feet deeper than 3 m, and the shore
  // behind it: the ground 60 to 90 m behind the orchestra rises above 3 m deep, so the quarter lies off a coast, not in the open sea. The
  // bed is read by placeH (the land keyed by place). {x,z,ry,bed} or null: x,z the orchestra's middle (in the chunk), ry its heading.
  const QUARTER_ODDS=1/90,QUARTERS=new Map();
  function sunkenQuarterSpot(cx,cz){
    if(hash01(cx,cz,190)>QUARTER_ODDS||wreckSpot(cx,cz)||whaleFallSpot(cx,cz))return null;
    let nk='';try{nk=nationKeyOf(...cellOf(cx*CHUNK+CHUNK/2,cz*CHUNK+CHUNK/2));}catch(e){}if(nk!=='aurenne')return null;
    for(let k=0;k<6;k++){const tx=cx*CHUNK+12+hash01(cx+k,cz,191)*(CHUNK-24),tz=cz*CHUNK+12+hash01(cz,cx+k,192)*(CHUNK-24),r0=hash01(cx,cz+k,193)*Math.PI*2;
      const bed=placeH(tx,tz);if(!(bed<-6.5&&bed>-10))continue;
      for(let q=0;q<4;q++){const ry=r0+q*Math.PI/2,co=Math.cos(ry),s_=Math.sin(ry),B=(u,v)=>seaShelfAt(tx+(u-12)*co+v*s_,tz-(u-12)*s_+v*co)?placeH(tx+(u-12)*co+v*s_,tz-(u-12)*s_+v*co):-99;let ok=true; /* S3050 — a point off the shelf (past 300 m) reads as out of every band, so the quarter lies on the shelf */
        for(const [u,v] of [[-3,15],[27,15],[12,15],[-3,0],[27,0],[12,-9],[0,-9],[24,-9]]){const b=B(u,v);if(!(b<-4&&b>-11)){ok=false;break;}}
        for(const u of [-38,-27.6,-16.4,-6]){if(!ok)break;for(const v of [-16.3,-11.7]){const b=B(u,v);if(!(b<-7.2&&b>-10)){ok=false;break;}}}
        if(!ok||!(B(-48,-14)<-3&&B(4,-14)<-3))continue;
        let shore=false;for(let v=60;v<=90&&!shore;v+=10)for(const u of [-20,12,40])if(B(u,v)>-3){shore=true;break;}
        if(shore)return {x:tx,z:tz,ry,bed:+bed.toFixed(2)};}}
    return null;}
  // built when its chunk loads (new look only), on the drawn ground (meshH) in its own frame; the last three built are kept whole
  function spawnSunkenQuarter(ch){
    if(window.OG_LOOK!=='new'||typeof PKIT==='undefined'||!PKIT.places||!PKIT.places.quarter)return;
    const key=chunkKey(ch.cx,ch.cz);let Q=QUARTERS.get(key);
    if(!Q){const D=sunkenQuarterSpot(ch.cx,ch.cz);if(!D)return;const co=Math.cos(D.ry),s_=Math.sin(D.ry),ox=D.x-12*co,oz=D.z+12*s_;
      let M=null;try{M=PKIT.places.quarter({key:'quarter:'+key,land:(lx,lz)=>meshH(ox+lx*co+lz*s_,oz-lx*s_+lz*co)-SEA_Y});}catch(e){console.warn('sunken quarter',key,e);return;}
      M.group.position.set(ox,SEA_Y,oz);M.group.rotation.y=D.ry;M.group.name='sunkenQuarter';
      Q={...D,ox,oz,key,group:M.group,tris:M.tris,draws:M.draws,M};QUARTERS.set(key,Q);
      for(const [k,o] of QUARTERS){if(QUARTERS.size<=3)break;if(chunks.has(k))continue;if(o.group.parent)o.group.parent.remove(o.group);o.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});QUARTERS.delete(k);SEA_SOLS.delete('quarter:'+k);}}
    else{QUARTERS.delete(key);QUARTERS.set(key,Q);}
    ch.group.add(Q.group);ch.quarter=Q;seaSolAdd('quarter:'+key,Q.group);}
  // S2220 — the drowned places are stone to a swimmer (the whale fall, the drowned arches, the sunken village, the drowned quarter: until
  // now you swam through every wall). Each place's solids are read off its own drawn meshes the first time you swim within its reach, in
  // its own frame, on a grid of 0.5 m columns: every triangle but the kelp is sampled every 0.25 m, and a column's stone is the spans
  // between a face looking down and the face looking up above it (a span with no floor under it runs down into the bed, as the courses
  // and the piers are sunk), with the walls' upright faces as thin bands. Spans closer than the body's height are one. So a door, a gap
  // in a broken wall and the opening under an arch stay open, a wall broken low is swum over, and a deck is a roof. Only the swimmer's own
  // step feels them (solidAt with the feet's height): a ship's hull, the foes, arrows and the camera pass over, as the arches were built
  // for a hull to. The body is the feet's height y (jumpY: SWIM_Y at the surface, DIVE.depth under it) from 0.2 under to 0.9 over, 0.3 round.
  const SEA_SOLS=new Map(),SEA_CELL=.5,SEA_LO=.2,SEA_HI=.9,SEA_R=.3,SEA_V=new THREE.Vector3();
  function seaSolAdd(key,group){const P=SEA_SOLS.get(key);if(P&&P.group===group)return;SEA_SOLS.set(key,{key,group,grid:null,inv:null,r:null});}
  function seaSolLive(P){let o=P.group;for(let k=0;k<8&&o;k++){if(o===sc)return true;o=o.parent;}return false;}
  function seaSolBuild(P){
    const g=P.group,G=new Map(),inv=new THREE.Matrix4(),M=new THREE.Matrix4(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
    g.updateMatrixWorld(true);inv.copy(g.matrixWorld).invert();let r=0;
    const ev=(x,y,z,t)=>{const k=Math.floor(x/SEA_CELL)+','+Math.floor(z/SEA_CELL);let L=G.get(k);if(!L)G.set(k,L=[]);L.push(y,t);r=Math.max(r,Math.hypot(x,z));};
    g.traverse(m=>{if(!m.isMesh||/kelp/.test(m.name||''))return;M.multiplyMatrices(inv,m.matrixWorld);const Pa=m.geometry.attributes.position,I=m.geometry.index,nt=(I?I.count:Pa.count)/3;
      for(let t=0;t<nt;t++){const i0=I?I.getX(3*t):3*t,i1=I?I.getX(3*t+1):3*t+1,i2=I?I.getX(3*t+2):3*t+2;
        a.fromBufferAttribute(Pa,i0).applyMatrix4(M);b.fromBufferAttribute(Pa,i1).applyMatrix4(M);c.fromBufferAttribute(Pa,i2).applyMatrix4(M);
        e1.subVectors(b,a);e2.subVectors(c,a);const ny=e1.cross(e2).normalize().y,ty=ny>.3?1:ny<-.3?-1:0;
        const N=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.25));
        for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){const u=i/N,v=j/N,w=1-u-v;ev(a.x*w+b.x*u+c.x*v,a.y*w+b.y*u+c.y*v,a.z*w+b.z*u+c.z*v,ty);}}});
    for(const [k,L] of G){const E=[];for(let i=0;i<L.length;i+=2)E.push([L[i],L[i+1]]);E.sort((p,q)=>p[0]-q[0]);
      const S=[];let inside=false,st=0,last=-1e9;
      for(const [y,t] of E){if(t<0){if(!inside){inside=true;st=y;}}else if(t>0){S.push([inside?st:last,y]);inside=false;last=y;}else S.push([y-.13,y+.13]);}
      if(inside)S.push([st,st+.25]);S.sort((p,q)=>p[0]-q[0]);
      const out=[];for(const sp of S){const o=out[out.length-1];if(o&&sp[0]<=o[1]+SEA_LO+SEA_HI)o[1]=Math.max(o[1],sp[1]);else out.push([sp[0],sp[1]]);}
      G.set(k,out);}
    P.grid=G;P.inv=inv;P.r=r+1;return P;}
  // the place's spans under a swimmer's body at x,z (four corners of the body's square): [[y0,y1],…] in its frame, and the feet there
  function seaSolAt(x,z,y,fn){
    for(const P of SEA_SOLS.values()){if(!seaSolLive(P))continue;const gp=P.group.matrixWorld.elements,d=Math.hypot(x-gp[12],z-gp[14]);if(P.r!=null&&d>P.r+SEA_R)continue;if(P.r==null&&d>90)continue;
      if(!P.grid)seaSolBuild(P);if(d>P.r+SEA_R)continue;SEA_V.set(x,y,z).applyMatrix4(P.inv);const lx=SEA_V.x,ly=SEA_V.y,lz=SEA_V.z;
      for(const [ox,oz] of [[-SEA_R,-SEA_R],[SEA_R,-SEA_R],[-SEA_R,SEA_R],[SEA_R,SEA_R]]){const L=P.grid.get(Math.floor((lx+ox)/SEA_CELL)+','+Math.floor((lz+oz)/SEA_CELL));if(L&&fn(L,ly,y-ly))return true;}}
    return false;}
  // true when the body at x,z with its feet at y stands in a drowned place's stone (solidAt's hook, only for the swimmer's own step)
  function seaSolHit(x,z,y){if(!SEA_SOLS.size||y==null)return false;return seaSolAt(x,z,y,(L,ly)=>L.some(s=>s[1]>ly-SEA_LO&&s[0]<ly+SEA_HI));}
  // the feet's room at x,z from y: {lo,hi} in world y (no lower than the stone under you, no higher than under the stone over you)
  function seaSolSpan(x,z,y){let lo=-1e9,hi=1e9;if(!SEA_SOLS.size)return null;
    seaSolAt(x,z,y,(L,ly,off)=>{for(const s of L){if(s[1]<=ly-SEA_LO+.05)lo=Math.max(lo,s[1]+SEA_LO+off);else if(s[0]>=ly+SEA_HI-.05)hi=Math.min(hi,s[0]-SEA_HI+off);}return false;});
    return lo>-1e9||hi<1e9?{lo,hi}:null;}
  function spawnWreck(ch){
    const w=wreckSpot(ch.cx,ch.cz);if(!w)return;
    const x=w.x,z=w.z,y=worldH(x,z),ry=hash01(ch.cx,ch.cz,153)*Math.PI*2;
    const c=k=>new THREE.Color(k);
    const m=new THREE.Mesh(wreckGeo(pRng(pHash('wreck|'+ch.cx+'|'+ch.cz))),VC_MAT);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;ch.group.add(m); // S259 — a broken hull on the kit
    // S259 — the sea chest on the kit (S198's chest, the old box's size), its lid on the hinge
    const chest=new THREE.Group();chest.position.set(x+Math.cos(ry)*2.2,worldH(x+Math.cos(ry)*2.2,z+Math.sin(ry)*2.2),z+Math.sin(ry)*2.2);chest.rotation.set(.08,ry+2.2,-.06);const {lid}=buildChestShell(chest,1.8,0x5a3a1c);ch.group.add(chest);
    let items=(typeof rollContainerLoot==='function'?rollContainerLoot('chest',1.4,null,1,'wreck:'+chunkKey(ch.cx,ch.cz)+':'+lootDay(),worldTierAt(x,z)):[])||[];
    if(!items.length)items.push({name:'Sea-worn Coins',ico:'🪙',type:'misc',weight:.4,sellMult:1,buyPrice:60});
    if(typeof maidenWreckHere==='function'&&maidenWreckHere(ch.cx,ch.cz))items.push(headItem('maiden')); /* S1736 — the wreck's maiden, a figurehead, in each island's deepest wreck (86-world-crime.js) */
    items.forEach(it=>{if(it.qty==null)it.qty=1;});
    const cobj={id:'wreck:'+chunkKey(ch.cx,ch.cz),x:chest.position.x,z:chest.position.z,y:chest.position.y+.3,name:'Sea Chest',displayName:'Sea Chest',items,zone:'world',kind:'chest',g:chest,lid,opened:false,_chunk:chunkKey(ch.cx,ch.cz)};
    if(typeof ZONE_CORPSES!=='undefined')ZONE_CORPSES.push(cobj);ch.loot=ch.loot||[];ch.loot.push(cobj);
    ch.sol.push({cx:x,cz:z,rx:2.2,rz:3.6});
  }

  // ═══ THE LIVING SEA (Session D part 2) ═══════════════════════════════
  // Cabin: a door entry that follows the ship; interior type 'cabin'.
  const CABIN={house:{id:'g_ship_cabin',type:'cabin',byAim:true,name:'',keeper:'',doorX:0,doorZ:0,doorFace:'S',exitX:0,exitZ:0,exitYaw:0,w:6,d:7,two:false,reg:'irish',style:'irish',dlg:null,tagline:''}};
  function cabinUpdate(){
    if(!SHIP.mesh)return;const h=CABIN.house;h.name=`The ${SHIP.name} — cabin`;
    const fwd=[-Math.sin(SHIP.yaw),-Math.cos(SHIP.yaw)];
    const hz=SHIP.mesh.userData.hatchZ!=null?SHIP.mesh.userData.hatchZ:SHIP.L/2-3.2; /* S1544 — a kit hull's own hatch */
    h.doorX=SHIP.x+fwd[0]*hz;h.doorZ=SHIP.z+fwd[1]*hz; // forward hatch, clear of the wheel
    const ho=SHIP.mesh.userData.hatchOut||1.2; /* S1551 — clear of the cog's longer coaming */
    h.exitX=SHIP.x+fwd[0]*(hz-ho);h.exitZ=SHIP.z+fwd[1]*(hz-ho);h.exitYaw=SHIP.yaw+Math.PI;
    if(!ZONES.world.houses.includes(h))ZONES.world.houses.push(h);
  }
  function hatchAimed(){const h=CABIN.house;_eyeB.min.set(h.doorX-.6,DECK_Y-.1,h.doorZ-.6);_eyeB.max.set(h.doorX+.6,DECK_Y+.25,h.doorZ+.6);return eyeOnBox(_eyeB,3.2);}
  function cabinPrompt(){if(!SHIP.mesh||SHIP.sailing)return null;const h=CABIN.house;return (Math.hypot(px-h.doorX,pz-h.doorZ)<2.2&&Math.abs(jumpY-DECK_Y)<1&&hatchAimed())?"Press 'E' to go below":null;}
  // S1555 (backlog L6, OG-027, OG-072; Michael's A on #418: the base in the hull's own lines) — on the new look, going below on your own
  // kit sloop is her hold (PKIT.ships.sloopBase, shipbase.js's Session 1129), not the old 7 by 8 m cabin: the hull seen from inside, the
  // ladder up through the open hatch, the berth (rest and save), the sea chest (the stash), a cask, a lantern. Drawn in metres in the ship's
  // frame and turned so the ladder's foot is the room's door (x = the keel, z = D, the bow towards z = 0, the floor at 0); nothing is scaled.
  // The planking's inside is a run of solids a quarter metre long at shin height. Headroom is a sloop's: 1.58 m under the beams, so the
  // eye stoops (house._eyeMax). The other classes keep the old cabin until their bases come in.
  // S1558 — and the cutter's (PKIT.ships.cutterBase, shipbase.js's Session 1148): 4.0 by 7.8 m, 0.4 m deeper, so she stands you up between
  // the beams; the chart table, its stool, the barrel and the workbench are solids too, and the workbench is the cabin's bench (house._bench, E at it).
  // S1564 — and the caravel's hold (PKIT.ships.caravelBase, shipbase.js's Session 1149): 5.0 by 9.8 m, under the main deck from the cabin's
  // bulkhead to the stem's, the main and fore masts through it; the workbench (house._bench) and the alchemist's table aft, two chests (the
  // stash the starboard one by the ladder's foot), four barrels forward. No berth: hers is in the cabin under the castle, on the main deck.
  // S1578 — and the cog's hold (PKIT.ships.cogBase, shipbase.js's shipBase, Session 1099) in her yard's dress: 5.6 by 11 m, from under the
  // aftcastle's bulkhead to under the forecastle's edge, the mast through it; barrels to port aft and the alchemist's table across, the
  // workbench (house._bench) to port forward and crates and sacks across, two chests by the fore bulkhead (the stash the starboard one).
  // Her berth will be in the cabin under the aftcastle, as the caravel's; until it is, she has none aboard.
  // S1584 — and the galleon's hold (PKIT.ships.galleonBase, shipbase.js's Session 1150) in her yard's dress: 7.0 by 11.7 m, from under the
  // quarterdeck's bulkhead to aft of the forecastle, the main and fore masts through it, both hatches open; the workbench (house._bench) and
  // the alchemist's table aft, two chests against the sides (the stash the starboard one), four barrels amidships, four hammocks and the arms
  // rack forward. Her berth is in the great cabin under the quarterdeck (S1581).
  function shipBaseOk(house){return !!(house&&house.type==='cabin'&&window.OG_LOOK==='new'&&SHIP.mesh&&SHIP.mesh.userData.kit&&['sloop','cutter','caravel','cog','galleon'].includes(SHIP.mesh.userData.kind)&&typeof PKIT!=='undefined'&&PKIT.ships&&PKIT.ships.caravelBase);}
  function buildShipBase(house){
    const kd=SHIP.mesh.userData.kind,B=kd==='galleon'?PKIT.ships.galleonBase({dress:SHIP.mesh.userData.kit}):kd==='cog'?PKIT.ships.cogBase({dress:SHIP.mesh.userData.kit}):kd==='caravel'?PKIT.ships.caravelBase():kd==='cutter'?PKIT.ships.cutterBase():PKIT.ships.sloopBase({dress:SHIP.mesh.userData.kit,chart:shipFitted('chart')}),F0=B.floor,z0=B.hold.z0,z1=B.hold.z1,X=kd==='galleon'?3.5:kd==='cog'?2.8:kd==='caravel'?2.5:kd==='cutter'?2.0:2.2,W=2*X,D=z1-z0;
    const rx=x=>X-x,rz=z=>z1-z,ry=y=>y-F0,fr=b=>({x0:rx(b[3]),x1:rx(b[0]),z0:rz(b[5]),z1:rz(b[2]),y0:Math.max(0,ry(b[1])),y1:ry(b[4])});
    house._counterFront=null;house._bench=null;house._chart=null;house.intW=W;house.intD=D;house._roomH=+(B.deckUnder-F0).toFixed(3);house._eyeMax=+(B.beamBottom-F0-.2).toFixed(3);
    const fz=+rz(B.ladder.foot[2]).toFixed(3),aft=D-fz>1;house._exitD=aft?.3:.8;house._exitZ=aft?fz:null;house._exitW=.5;house._exitX=X;house._exitText="Press 'E' to go on deck";house._arriveX=X;house._arriveZ=aft?+(fz-.1).toFixed(3):+(D-.35).toFixed(3); /* S1558 — the cutter's ladder foot is mid-hold, the berth aft of it */house._arriveYaw=0;house._base=B;
    const sc_=new THREE.Scene();interiorScene=sc_;landRoomPost(sc_);sc_.background=new THREE.Color(0x0c0806);sc_.fog=new THREE.Fog(0x0c0806,6,14);
    intNPCMesh=null;intNPCPos={x:-99,z:-99};intBedPos=null;intStashPos=null;
    const SOL=[];INT_SOL=SOL;FOOTHOLDS=[];INT_BEDS=[];INT_DOORS=[];INT_DOORS.house=house.id;INT_CHAIR=null;INT_NPCS=[];HATCH.active=false;HATCH.roof=false;INT_LOOT=null;INT_BOX=null;INT_SHELF=null;
    B.group.rotation.y=Math.PI;B.group.position.set(X,-F0,z1);B.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});sc_.add(B.group);
    // the planking's inside, at 0.25 m over the floor, a slice a quarter metre long (the narrower of its two ends) on either side
    for(let z=z0;z<z1-1e-6;z+=.25){const h=Math.min(B.hb(z,F0+.25),B.hb(Math.min(z1,z+.25),F0+.25));
      SOL.push({x0:0,x1:X-h,z0:rz(z+.25),z1:rz(z),y0:-.5,y1:3},{x0:X+h,x1:W,z0:rz(z+.25),z1:rz(z),y0:-.5,y1:3});}
    // the berth and its board front one solid from the floor; the chest, the cask and the mast; the ladder is climbed, not walked into
    const it=n=>B.items.find(q=>q.name===n),all=n=>B.items.filter(q=>q.name===n);
    if(it('bunk')){const a=it('bunk').box,f=it('bunk front').box;SOL.push(fr([a[0],F0,a[2],Math.max(a[3],f[3]),a[4],a[5]]));
      INT_BEDS.push({x:+rx((a[0]+a[3])/2).toFixed(3),z:+rz((a[2]+a[5])/2).toFixed(3),y:+ry(a[1]).toFixed(3),owner:'free',room:null,cz:+rz((a[2]+a[5])/2).toFixed(3)});intBedPos={x:INT_BEDS[0].x,z:INT_BEDS[0].z};}
    for(const n of ['sea chest','chest','water cask','mast','barrel','stool','crate','sack','arms rack'])for(const q of all(n))SOL.push(fr(q.box)); /* S1564 — the caravel's two masts, two chests and four barrels; S1578 the cog's crates and sacks; S1584 the galleon's arms rack */
    for(const n of ['chart table','workbench','alchemy table','hammock'])for(const q of all(n)){const a=q.box;SOL.push(fr([a[0],F0,a[2],a[3],a[4],a[5]]));} /* S1584 — the galleon's hammocks, slung at head height, are walked round, not under */
    if(it('workbench')){const a=it('workbench').box;house._bench={x:+rx((a[0]+a[3])/2).toFixed(3),z:+rz((a[2]+a[5])/2).toFixed(3)};} /* S1558 — E at it (benchNear) */
    if(it('chart table')){const a=it('chart table').box;house._chart={x:+rx((a[0]+a[3])/2).toFixed(3),z:+rz((a[2]+a[5])/2).toFixed(3)};} /* S1880 — the cutter's chart table, E at it (chartHoldNear); S1884 the sloop's when fitted */
    {const c=it('sea chest').box;intStashPos={x:+rx((c[0]+c[3])/2).toFixed(3),z:+rz((c[2]+c[5])/2).toFixed(3)};}
    // the sky over the open hatch, by the hour, and the day down through it; the lantern under the beam and the hold's air
    const hr=typeof gameHour==='function'?gameHour():12,dayK=hr>=7&&hr<18?1:hr>=5&&hr<20?.4:0;
    for(const hc of B.hatches||[B.hatch]){const hx=rx((hc.x0+hc.x1)/2),hz=rz((hc.z0+hc.z1)/2),hy=ry(1.4); /* S1584 — the galleon's two hatches, both open */
    {const m=new THREE.Mesh(new THREE.PlaneGeometry(hc.x1-hc.x0+.2,hc.z1-hc.z0+.2),new THREE.MeshBasicMaterial({color:dayK>=1?0xc4d0dc:dayK>0?0x8a7a7a:0x0e1420}));m.rotation.x=Math.PI/2;m.position.set(hx,hy,hz);m.userData.daylight=true;sc_.add(m);}
    if(dayK){const s=new THREE.SpotLight(0xd4dcea,Math.min(6,2*dayK*(hc.x1-hc.x0)*(hc.z1-hc.z0)),6,1.0,1,1);s.position.set(hx,hy-.2,hz);s.target.position.set(hx,0,hz-.6);s.userData.daylight=true;sc_.add(s,s.target);}}
    const KA=kitRoomAir(sc_,.35);
    for(const p of B.lights){const l=new THREE.PointLight(0xffaa44,1.1*KA.lamp,6);l.position.set(rx(p.x),ry(p.y),rz(p.z));sc_.add(l);}
    if(typeof crewHoldBodies==='function')crewHoldBodies(sc_,house); /* S1779 — her crew at their stations (32-people.js) */
    return sc_;
  }

  // ── whitecaps: foam by crest height + streak noise (used by the water material) ──
  function waterShader(sh){
    sh.uniforms.uTime={value:0};
    sh.vertexShader='uniform float uTime;\nvarying float vFoam;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 wpw=modelMatrix*vec4(position,1.0);\n float w1=sin(wpw.x*0.11+uTime*1.1), w2=sin(wpw.z*0.08-uTime*0.8), w3=sin((wpw.x+wpw.z)*0.05+uTime*0.5), w4=sin(wpw.x*0.31-wpw.z*0.23+uTime*1.9);\n float hgt=w1*0.13+w2*0.11+w3*0.08+w4*0.04;\n transformed.z+=hgt;\n float streak=sin(wpw.x*0.9+wpw.z*0.4+uTime*0.6)*sin(wpw.z*0.7-uTime*0.35);\n vFoam=smoothstep(0.16,0.30,hgt+streak*0.05)*0.85;');
    sh.fragmentShader='varying float vFoam;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.96,1.0),vFoam);\n diffuseColor.a=mix(diffuseColor.a,1.0,vFoam*0.6);');
  }

  // ── wildlife ──
  const LIFE={fish:[],gulls:[],dolphins:[],sharksT:0};
  function spawnFishSchool(ch){
    // find shallow water somewhere in the chunk (the shore band is narrower than a chunk)
    let cxw=null,czw=null,bed=0;for(let k=0;k<9&&cxw===null;k++){const x=ch.cx*CHUNK+8+hash01(ch.cx+k,ch.cz,167)*(CHUNK-16),z=ch.cz*CHUNK+8+hash01(ch.cz,ch.cx+k,168)*(CHUNK-16);const b=worldH(x,z);if(b<-1.2&&b>-7){cxw=x;czw=z;bed=b;}}
    if(cxw===null||hash01(ch.cx,ch.cz,160)>.45)return;
    const n=10+Math.floor(hash01(ch.cx,ch.cz,161)*8);
    const geo=new THREE.ConeGeometry(.08,.42,4);geo.rotateX(Math.PI/2);
    const im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:0x9ab8c0}),n);
    const school={im,cx:cxw,cz:czw,y:bed+1.2+hash01(ch.cx,ch.cz,164)*1.5,r:3+hash01(ch.cx,ch.cz,165)*3,ph:hash01(ch.cx,ch.cz,166)*Math.PI*2,n,chunk:chunkKey(ch.cx,ch.cz)};
    ch.group.add(im);LIFE.fish.push(school);ch.fish=school;
  }
  const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s1=new THREE.Vector3(1,1,1);
  function tickFish(dt,now){
    for(const s of LIFE.fish){const t=now*.0006+s.ph;for(let i=0;i<s.n;i++){const a=t+i*(Math.PI*2/s.n)*1.3,r=s.r*(.7+.3*Math.sin(i*1.7+t*2));_v.set(s.cx+Math.cos(a)*r,s.y+Math.sin(t*3+i)*.25,s.cz+Math.sin(a)*r);_e.set(0,-a+Math.PI/2,0);_q.setFromEuler(_e);_m4.compose(_v,_q,_s1);s.im.setMatrixAt(i,_m4);}s.im.instanceMatrix.needsUpdate=true;}
  }
  function spawnGulls(S,site){
    const q=site.quayStart||{x:site.x,z:site.z};const n=4;const g=new THREE.Group();
    for(let i=0;i<n;i++){const b=mergeParts([{geo:new THREE.ConeGeometry(.08,.5,4),color:new THREE.Color(0xf0f0f0),rx:Math.PI/2},{geo:new THREE.BoxGeometry(1.1,.02,.18),color:new THREE.Color(0xf0f0f0),y:.02}]);const m=new THREE.Mesh(b,VC_MAT);g.add(m);}
    g.position.set(q.x,0,q.z);S.group.add(g);S.gulls={g,ph:Math.random()*10};LIFE.gulls.push(S.gulls);
  }
  function tickGulls(dt,now){
    for(let i=LIFE.gulls.length-1;i>=0;i--){const gl=LIFE.gulls[i];if(!gl.g.parent){LIFE.gulls.splice(i,1);continue;}
      gl.g.children.forEach((m,k)=>{const t=now*.0004+gl.ph+k*1.6;const r=8+k*3;m.position.set(Math.cos(t)*r,11+Math.sin(t*2.3+k)*1.5,Math.sin(t)*r);m.rotation.y=-t+Math.PI;m.rotation.z=Math.sin(t*3)*.2;});}
  }
  function tickDolphins(dt,now){
    if(!SHIP.mesh||!SHIP.sailing||Math.abs(SHIP.speed)<3){LIFE.dolphins.forEach(d=>{d.m.visible=false;});return;}
    if(!LIFE.dolphins.length){for(let k=0;k<2;k++){const m=new THREE.Mesh(mergeParts([{geo:new THREE.CylinderGeometry(.16,.06,1.5,6),color:new THREE.Color(0x6a7a8a),rx:Math.PI/2,jitter:.05},{geo:new THREE.ConeGeometry(.12,.35,3),color:new THREE.Color(0x5a6a7a),y:.18,z:.1,rx:-.6}]),VC_MAT);sc.add(m);LIFE.dolphins.push({m,ph:k*2.1,side:k?1:-1});}}
    const fwd=[-Math.sin(SHIP.yaw),-Math.cos(SHIP.yaw)];
    LIFE.dolphins.forEach(d=>{const t=now*.0015+d.ph;const along=3+Math.sin(t*.7)*2,out=SHIP.W/2+2.5;const x=SHIP.x+fwd[0]*along+(-fwd[1])*d.side*out,z=SHIP.z+fwd[1]*along+fwd[0]*d.side*out;const leap=Math.max(-.6,Math.sin(t*2)*1.4);d.m.visible=true;d.m.position.set(x,SEA_Y+leap,z);d.m.rotation.y=SHIP.yaw+Math.PI;d.m.rotation.x=-Math.cos(t*2)*.8;});
  }
  // sharks: sea encounters; kept to the water; only interested in swimmers
  // ═══ ENEMY BEHAVIOUR (Session W) ═════════════════════════════════════
  // Layered over the engine's chase-and-hit: archers kite and shoot, cowards
  // run to fetch friends, packs circle to the flanks, bosses have a second
  // phase with a telegraphed heavy. World zone only. The engine has no
  // 'locked' — kiters and cowards are taken out of its alert state and driven here.
  const RANGED=new Set(['Bandit Archer','Goblin Slinger','Cultist']);const COWARD=new Set(['Kobold','Goblin']);const PACK=new Set(['Wolf','Dire Wolf','Snow Wolf','Ash Hound']);
  function _setPos(e,x,z){e.x=x;e.z=z;if(e.mesh){e.mesh.position.x=x;e.mesh.position.z=z;}}
  let _bhT=0;
  function tickBehaviours(dt){
    if(dt==null){const t=performance.now();dt=Math.min(.1,(t-_bhT)/1000||.016);_bhT=t;}
    const inWorld=activeZoneId==='world';const now=performance.now();const E=inWorld?ZONES.world.enemies:(typeof ENEMIES!=='undefined'?ENEMIES:[]);
    const SC=inWorld?sc:(typeof scene!=='undefined'?scene:sc);const groundAt=(x,z)=>inWorld?worldH(x,z):(typeof activeTerrainH==='function'?activeTerrainH(x,z):0);const blocked=(x,z)=>inWorld?(solidAt(x,z)||worldH(x,z)<=0):(typeof dSolid==='function'?dSolid(x,z):false);
    /* S2367 — a foe on a bridge stands on its deck (foeY, S2361): its arrows leave from there, not from the bed or causeway under it, and the water under a deck does not stop its step */
    const footAt=e=>inWorld&&typeof foeY==='function'?foeY(e):groundAt(e.x,e.z);const blockedE=(e,x,z)=>{if(!blocked(x,z))return false;if(!inWorld||e._deck==null||typeof foeDeckTop!=='function'||solidAt(x,z))return true;return foeDeckTop(e._deck,x,z)==null;};
    const packs=[];for(const e of E){if(e.dead||!e.alert)continue;if(PACK.has(e.name))packs.push(e);}
    if(!inWorld)tickArrows(dt);
    for(const e of E){if(e.dead)continue;const d=Math.hypot(e.x-px,e.z-pz);
      if(RANGED.has(e.name)&&(e.alert||e._agg)&&!(e._knife&&d<=ARCHER_COVER.knifeOff)){if(e._knife)e._knife=false;if(e.alert){e._agg=true;e.alert=false;}if(d>40){e._agg=false;continue;}
        /* S2845 — foes and bosses B: it shoots from 8–20 m out of cover, steps out for a 0.7 s draw, and within 6 m backs off, then draws a knife (archerStep, 74-strikes.js) */
        const T=targetOf(e);const lineSolid=(x,z)=>inWorld?solidAt(x,z):(typeof dSolid==='function'&&dSolid(x,z));
        const r=archerStep(e,T,dt,{solid:lineSolid,step:(sx,sz)=>{const nx=e.x+sx,nz=e.z+sz;if(!blockedE(e,nx,nz))_setPos(e,nx,nz);},spd:(e.spd||1.2)*2.2,list:E});
        if(r==='knife'){e.alert=true;e._agg=false;}
        else{if(e.mesh)e.mesh.rotation.y=Math.atan2(T.x-e.x,T.z-e.z);
        if(r==='loose'){e._shotT=2.4+foeRand(e)*.8;foeLoosed(e);const m=new THREE.Mesh(new THREE.BoxGeometry(.04,.04,.9),new THREE.MeshLambertMaterial({color:0x3a2a18}));const fy=footAt(e)+1.2;m.position.set(e.x,fy,e.z);SC.add(m);ARROWS.push({m,scene:SC,sx:e.x,sz:e.z,sy:fy,tx:T.x+(Math.random()-.5)*1.6,tz:T.z+(Math.random()-.5)*1.6,ty:jumpY+.6,t:0,dur:Math.max(.35,d/40),k:.4});if(typeof sfxNoise==='function')sfxNoise(.12,0,0,.06,1600);}
        continue;}}
      if(COWARD.has(e.name)&&(e.alert||e._flee)&&!e._fetched&&e.hp<e.maxHp*.4){let f=null,fd=1e9;for(const o of E){if(o===e||o.dead||o.alert)continue;const dd=Math.hypot(o.x-e.x,o.z-e.z);if(dd<70&&dd<fd){fd=dd;f=o;}}
        if(f){if(e.alert){e._flee=true;e.alert=false;}const ux=(f.x-e.x)/(fd||1),uz=(f.z-e.z)/(fd||1);const nx=e.x+ux*(e.spd||1.4)*3*dt,nz=e.z+uz*(e.spd||1.4)*3*dt;if(!blockedE(e,nx,nz))_setPos(e,nx,nz);if(!e._cried){e._cried=true;showMsg(`The ${e.name.toLowerCase()} runs for help.`,'#c8b880');}
          if(fd<4){for(const o of E){if(!o.dead&&Math.hypot(o.x-e.x,o.z-e.z)<12)o.alert=true;}e._fetched=true;e._flee=false;e.alert=true;}continue;}}
      if(PACK.has(e.name)&&e.alert&&packs.length>=2&&d>2.4&&d<14&&!(e._askAt!=null&&typeof playClockS==='number'&&playClockS-e._askAt<.25)&&!(typeof foeTurnHeld==='function'&&foeTurnHeld(e))){ /* S2851 — nor one holding a turn: orbited as it closed, it came round behind you mid-tell */ /* S2843 — a foe in the turns (74-strikes.js) circles on their ring, not this one */const i=packs.indexOf(e);const ang=(i/packs.length)*Math.PI*2+now*.0004;const tx=px+Math.cos(ang)*3.2,tz=pz+Math.sin(ang)*3.2;const dx=tx-e.x,dz=tz-e.z;const L=Math.hypot(dx,dz)||1;const nx=e.x+dx/L*(e.spd||1.6)*1.6*dt,nz=e.z+dz/L*(e.spd||1.6)*1.6*dt;if(!blockedE(e,nx,nz))_setPos(e,nx,nz);}
      // every strike lunges the body toward you and swings the first limb
      if(e._lunge!=null&&e.mesh){e._lunge-=dt;const k=Math.max(0,e._lunge)/.3;const s=Math.sin(k*Math.PI);const ux=(px-e.x)/(d||1),uz=(pz-e.z)/(d||1);e.mesh.position.x=e.x+ux*s*.5;e.mesh.position.z=e.z+uz*s*.5;if(e._lunge<=0){e._lunge=null;e.mesh.position.x=e.x;e.mesh.position.z=e.z;}}
      else if(e._wind>0&&e.mesh){const ux=(px-e.x)/(d||1),uz=(pz-e.z)/(d||1);e.mesh.position.x=e.x-ux*e._wind*.2;e.mesh.position.z=e.z-uz*e._wind*.2;e._pulled=true;}
      else if(e._pulled&&e.mesh){e._pulled=false;e.mesh.position.x=e.x;e.mesh.position.z=e.z;}
      if(e.mesh&&(e._wind>0||e._lunge!=null||e._posed)){try{attackPose(e,false);}catch(err){}e._posed=(e._wind>0||e._lunge!=null);}
      // a dazed beast: the charge met a wall
      if(e._stun>0){e._stun-=dt;if(e.mesh)e.mesh.rotation.z=Math.sin(e._stun*14)*.12;if(e._stun<=0&&e.mesh)e.mesh.rotation.z=0;continue;}
      // a lair's beast charges: every 7 s from 5–16u it comes at you at four times its speed; contact hits for double and throws you
      if(e.lair&&e.alert&&!e.dead){e._chT=(e._chT==null?4:e._chT)-dt;if(e._chT<=0&&d>5&&d<16&&e._charge==null){e._chT=7;e._charge=1.1;e._cAng=Math.atan2(px-e.x,pz-e.z);showMsg(`${e.name} charges!`,'#ff8060');if(typeof sfxNoise==='function')sfxNoise(.4,0,0,.25,300);}
        if(e._charge!=null){e._charge-=dt;const sp=(e.spd||1.4)*4*dt;const nx=e.x+Math.sin(e._cAng)*sp,nz=e.z+Math.cos(e._cAng)*sp;if(!blockedE(e,nx,nz))_setPos(e,nx,nz);else{e._charge=0;e._stun=2.4;showMsg(`${e.name} slams into the ground, dazed — now!`,'#e8d8a0');}if(e.mesh)e.mesh.rotation.y=e._cAng;
          if(Math.hypot(e.x-px,e.z-pz)<2.3&&!rollUntouchable(performance.now()/1000)){const dmg=_warded(Math.round(foeBlow(e,(e.dmg||10)*2)*(blocking?.5:1)),e); /* S940 — armour as a share */PHP=Math.max(0,PHP-dmg);lvAct.damageTaken+=dmg;updateHUD();const kx=(px-e.x)/(d||1),kz=(pz-e.z)/(d||1),kn=Math.round(3*(typeof knockMult==='function'?knockMult():1)/.5); /* S2942 — ×1.5 on ice, in 0.5 m steps */for(let k=1;k<=kn;k++){if(blocked(px+kx*.5,pz+kz*.5))break;px+=kx*.5;pz+=kz*.5;}showMsg(`${e.name} bowls you over: ${dmg}.`,'#ff6060');if(typeof sfxNoise==='function')sfxNoise(.5,0,0,.3,250);e._charge=null;if(PHP<=0&&typeof playerDead==='function')playerDead();}
          if(e._charge!=null&&e._charge<=0)e._charge=null;}}
      if((e.boss||/Captain|Troll|Ogre|Wight|Hag|Bear/.test(e.name))&&e.alert){if(!e._phase2&&e.hp<e.maxHp*.5){e._phase2=true;e.spd=(e.spd||1)*1.3;showMsg(`${e.name} roars.`,'#ff8060');if(typeof sfxNoise==='function')sfxNoise(.8,0,0,.3,200);}
        if(e._phase2){e._heavyT=(e._heavyT||3)-dt;if(e._heavyT<=0&&d<7){e._heavyT=6;e._windup=1.0;showMsg(`${e.name} winds up.`,'#ffb060');}
          if(e._windup!=null){e._windup-=dt;if(e.mesh){const k=1+Math.sin(Math.max(0,e._windup)*Math.PI)*.18;if(e._baseScale==null)e._baseScale=e.mesh.scale.x;e.mesh.scale.setScalar(e._baseScale*k);}
            if(e._windup<=0){e._windup=null;if(e.mesh)e.mesh.scale.setScalar(e._baseScale||1);if(Math.hypot(e.x-px,e.z-pz)<3.2&&!rollUntouchable(performance.now()/1000)){const dmg=_warded(Math.round(foeBlow(e,(e.dmg||10)*2.2)*(blocking?.35:1))); /* S940 — armour as a share */PHP=Math.max(0,PHP-dmg);lvAct.damageTaken+=dmg;updateHUD();showMsg(`${e.name}'s heavy blow: ${dmg}.`,'#ff6060');if(typeof sfxNoise==='function')sfxNoise(.5,0,0,.18,300);if(PHP<=0&&typeof playerDead==='function')playerDead();}else showMsg('You step clear.','#c8e88a');}}}}
    }
  }
  function tickSharks(){
    for(const e of ZONES.world.enemies){if(e.dead||e.name!=='Shark')continue;
      if(e.mesh&&e.mesh._sharkTail){const t=performance.now()*.001;e.mesh._sharkTail.rotation.y=Math.sin(t*(e.alert?7:3.4)+(e.homeX||0))*(e.alert?.34:.22);} // S260 — the tail sweeps, faster when it hunts
      if(worldH(e.x,e.z)>-1.6){const dx=e.x-(e.homeX||e.x),dz=e.z-(e.homeZ||e.z),L=Math.hypot(dx,dz)||1;e.x-=dx/L*1.5;e.z-=dz/L*1.5;}
      if(!isSwimming())e.alert=false;
    }
  }

  // ── other ships: pirates and merchants ──
  const OTHER=[]; // {kind,mesh,x,z,yaw,speed,plat,crew:[],chest,boarded,volleyT,dead}
  // S508 — a ship met at sea is keyed (co-op rules): her id is where and when she came up, `sea:<chunk>:<minute>:<kind>`
  // (Oswy's Kestrel is `story:oswy`), and her heading, crew, volleys and chest roll on streams of that id.
  function spawnOtherShip(kind,x,z,id,ck){
    // S168 — the black sail and the merchantman are looks of their own, not tints; S285 — the merchantman on the cog, broad and slow (Michael's A, #50)
    // S1839 — a black sail's hull by the water's tier (ck, blackSailCls in 86-world-crime.js; Michael's A on #1115): the sloop unless told
    const cls=kind==='pirate'?SHIP_CLASSES[ck&&SHIP_CLASSES[ck]?ck:'sloop']:SHIP_CLASSES.cog;
    const dress=typeof nationAt==='function'?nationAt(x,z):undefined; /* S2126 — a merchantman is of the island whose waters she sails; S2162 — a black sail too (#1454 A) */
    const m=buildShipMesh(cls.L,cls.W,kind==='pirate'?'pirate':'merchant',cls.name==='cutter'?'cutter':undefined,dress);
    sc.add(m);
    if(id==null)id=`sea:${chunkKey(Math.floor(x/CHUNK),Math.floor(z/CHUNK))}:${Math.floor(worldState.gameTimeAbsMinutes||0)}:${kind}`;
    const rng=seededRng('ship',id);
    const o={id,rng,kind,cls:cls.name,top:kind==='pirate'?(cls.name==='sloop'?PIRATE_RAM.top:cls.speed):4.5,mesh:m,x,z,yaw:rng()*Math.PI*2,speed:0,L:cls.L,W:cls.W,hull:cls.hull,hullMax:cls.hull,rig:100, /* S1813 — her bars (naval combat) */ plat:{x0:0,x1:0,z0:0,z1:0,y:DECK_Y},crew:[],chest:null,boarded:false,volleyT:2,dead:false,wp:null,name:kind==='pirate'?'a black-sailed ship':'a merchantman',dress:m.userData.kit||dress||null};
    ZONES.world.platforms.push(o.plat);OTHER.push(o);placeOther(o);
    if(kind==='pirate')crewUp(o,false);
    return o;
  }
  function despawnOtherShip(o){sc.remove(o.mesh);const i=ZONES.world.platforms.indexOf(o.plat);if(i>=0)ZONES.world.platforms.splice(i,1);o.crew.forEach(e=>{if(!e.dead){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const k=ZONES.world.enemies.indexOf(e);if(k>=0)ZONES.world.enemies.splice(k,1);}else if(!e._afloat)purgeBody(e);});if(o.chest&&typeof ZONE_CORPSES!=='undefined'){const k=ZONE_CORPSES.indexOf(o.chest);if(k>=0)ZONE_CORPSES.splice(k,1);}const j=OTHER.indexOf(o);if(j>=0)OTHER.splice(j,1);}
  function placeOther(o){
    o.mesh.position.set(o.x,SEA_Y+Math.sin(performance.now()*.0011+o.x)*.05,o.z);o.mesh.rotation.y=o.yaw+Math.PI;
    if(o.mesh.userData.ballista)shipBallistaAim(o.mesh,...(typeof herBallistaBears==='function'&&herBallistaBears(o)&&!o.dead&&!o.struck?[SHIP.x,SHIP.z]:[null,null])); /* S2250 — a black cutter's engine laid on you */
    herGunsTick(o); /* S2256 — a black galleon runs out the side that bears on you */
    shipPlatBox(o.plat,o.mesh,o.x,o.z,o.yaw,o.L,o.W);
  }
  function atSea(){return activeZoneId==='world'&&(SHIP.sailing||isSwimming()||onDeck())&&worldH(px,pz)<-3;}
  let _seaT=0;
  const PIRATE_RAM={range:30,top:6.5,wait:30,run:12};
  function tickOtherShips(dt,now){
    _seaT-=dt;
    if(_seaT<=0){_seaT=2;
      // keep one pirate and one merchant near a player at sea; drop them when far
      for(let i=OTHER.length-1;i>=0;i--){const o=OTHER[i];if(Math.hypot(o.x-px,o.z-pz)>700)despawnOtherShip(o);}
      if(atSea()){
        const pk=chunkKey(Math.floor(px/CHUNK),Math.floor(pz/CHUNK)),mn=Math.floor(worldState.gameTimeAbsMinutes||0);
        for(const kind of ['pirate','merchant']){if(OTHER.some(o=>o.kind===kind))continue;const sr=seededRng('sea',`${pk}:${mn}:${kind}`); /* S508 — the sea's roll is keyed by where you are and the minute */ if(sr()>(kind==='pirate'?((tutWantsPirate()||factionWantsPirate())?1:.5):.6))continue;
          for(let k=0;k<12;k++){const a=sr()*Math.PI*2,d=260+sr()*200;const x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;if(worldH(x,z)<-4&&!SITES.some(t=>Math.hypot(t.x-x,t.z-z)<t.pad+80)){spawnOtherShip(kind,x,z,undefined,kind==='pirate'&&typeof blackSailCls==='function'?blackSailCls(x,z,sr):undefined);if(kind==='pirate')showMsg('Black sails on the horizon.','#ffb060');break;}}}
      }
    }
    for(const o of OTHER){
      if(otherDown(o,dt)){if(o.boarded)pirateFled(o);continue;} /* S1813 — lying to or foundering */
      if(o.boarded){placeOther(o);pirateFled(o);continue;}
      const T=targetOf(o),dP=Math.hypot(T.x-o.x,T.z-o.z); /* S542 — co-op rule: whom a black sail hunts is targetOf's */
      let tx,tz;
      if(o.kind==='pirate'&&!o.sated&&atSea()&&dP<(typeof bellAboard==='function'&&bellAboard()?600:300)&&!(typeof headHold==='function'&&headHold(o,dP,dt))){ /* S1734 — the maiden: she holds off 10 s */ // close to ~28u, then hold off and shoot; S778 — from 600 with the Drowned Bell aboard
        if(typeof bellBlackSail==='function')bellBlackSail(o); /* S794 — the bell rings, the first time one turns for you */
        // S418 — her ram (Michael's B on #100): within 30 units, faster than you and with her ram ready, she steers at your
        // hull; the first touch spends it (tickHullCollisions) and she goes back to her circle; 30 s before the next, 12 s to land it
        o.ramWait=(o.ramWait||0)-dt;const aboard=!!SHIP.mesh&&(SHIP.sailing||onDeck());
        if(o.ramming){o.ramming-=dt;if(o.ramming<=0||!aboard){o.ramming=0;o.ramWait=PIRATE_RAM.wait;}}
        else if(aboard&&dP<=PIRATE_RAM.range&&o.ramWait<=0&&(SHIP.speed||0)<(o.top||PIRATE_RAM.top)*otherSpeedMul(o))o.ramming=PIRATE_RAM.run;
        const dx=T.x-o.x,dz=T.z-o.z;if(o.ramming){tx=SHIP.x;tz=SHIP.z;}else if(dP>30){tx=T.x;tz=T.z;}else{tx=o.x-dz*.5;tz=o.z+dx*.5;}
        o.volleyT-=dt;if(dP<70&&o.volleyT<=0){o.volleyT=2.2+(o.rng?o.rng():Math.random());volley(o);}
      } else if(o.sated||(typeof merchantFlees==='function'&&merchantFlees(o))){tx=o.x+(o.x-T.x);tz=o.z+(o.z-T.z); /* S1824 — and a merchantman holed to heavy runs (86) */
      } else {
        if(!o.wp||Math.hypot(o.wp.x-o.x,o.wp.z-o.z)<20){for(let k=0;k<10;k++){const a=Math.random()*Math.PI*2,d=150+Math.random()*250;const x=o.x+Math.cos(a)*d,z=o.z+Math.sin(a)*d;if(worldH(x,z)<-4){o.wp={x,z};break;}}}
        if(o.wp){tx=o.wp.x;tz=o.wp.z;}
        if(o.tithe&&typeof titheSteer==='function'){const ts=titheSteer(o);if(ts){tx=ts.x;tz=ts.z;o.wp=null;}} /* S2252 — a tithe-ship steers for your ship until she has hailed (86) */
        if(o.kind!=='pirate'&&typeof headGiveWay==='function'){const gw=headGiveWay(o);if(gw){tx=gw.x;tz=gw.z;o.wp=null;}} /* S1734 — the skull: merchantmen give way */
      }
      if(tx!=null){const want=Math.atan2(-(tx-o.x),-(tz-o.z));let d=want-o.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));o.yaw+=Math.max(-.5*dt,Math.min(.5*dt,d));o.speed+=((o.top||(o.kind==='pirate'?6.5:4.5))*otherSpeedMul(o)-o.speed)*Math.min(1,dt*.6);}
      const fx=-Math.sin(o.yaw),fz=-Math.cos(o.yaw);const bx=o.x+fx*(o.L/2+3),bz=o.z+fz*(o.L/2+3);
      if(worldH(bx,bz)>-1.8||hullStoneAhead(o.x,o.z,o.yaw,1,o.L,o.W||o.L/3)){o.speed=0;o.wp=null;} /* S2421 — and a ruin's stone standing in the sea */
      o.x+=fx*o.speed*dt;o.z+=fz*o.speed*dt;placeOther(o);
    }
    tickArrows(dt);
  }
  // volleys: arrows that fly to where you are; a hit if you're still near when they land
  // S612 (Michael's sailing playtest, 6 Oct) — a ship looses nothing herself: each arrow is a living hand of her crew standing
  // on her deck, loosed from where he stands, and a hand within 8 units of whom she hunts has his blade out instead. No
  // archer, no volley: her crew killed, sent over your rail or all at close quarters, she is silent.
  const ARCHER_CLOSE=8;
  function shipArchers(o,T){const p=o.plat;return o.crew.filter(e=>!e.dead&&e._ship===o&&e.x>p.x0-.5&&e.x<p.x1+.5&&e.z>p.z0-.5&&e.z<p.z1+.5&&Math.hypot(T.x-e.x,T.z-e.z)>=ARCHER_CLOSE);}
  const ARROWS=[];
  function volley(o){
    const R=o.rng||Math.random,T=targetOf(o);const n=2+Math.floor(R()*2);const v={hit:false};
    const bows=shipArchers(o,T);if(!bows.length)return 0;const shots=Math.min(n,bows.length);
    for(let k=0;k<shots;k++){const e=bows[k];const m=new THREE.Mesh(new THREE.BoxGeometry(.04,.04,.9),new THREE.MeshLambertMaterial({color:0x3a2a18}));const sx=e.x,sz=e.z;m.position.set(sx,DECK_Y+1.2,sz);sc.add(m);
      const tx=T.x+(R()-.5)*4,tz=T.z+(R()-.5)*4,dist=Math.hypot(tx-sx,tz-sz);ARROWS.push({m,sx,sz,sy:DECK_Y+1.2,tx,tz,ty:T.y+.6,t:0,dur:Math.max(.6,dist/45),k:.3+Math.random()*.4,v,from:e});
      if(e.mesh)e.mesh.rotation.y=Math.atan2(T.x-e.x,T.z-e.z);}
    if(typeof sfxNoise==='function')sfxNoise(.18,0,0,.08,1800);showMsg(shots>1?'Arrows!':'An arrow!','#ff8060');
    return shots;
  }
  // S411 — a volley whose first arrow comes down on your own deck costs her 2 hull and 3 rig (once a volley)
  function volleyOnDeck(x,z,y){const p=SHIP.plat;return !!(SHIP.mesh&&worldState.ship&&p&&x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1&&(!p.inside||p.inside(x,z))&&Math.abs(y-.6-p.y)<1.5);}
  function tickArrows(dt){
    for(let i=ARROWS.length-1;i>=0;i--){const a=ARROWS[i];a.t+=dt;const u=Math.min(1,a.t/a.dur);const arc=Math.sin(u*Math.PI)*a.dur*4;
      const x=a.sx+(a.tx-a.sx)*u,z=a.sz+(a.tz-a.sz)*u,y=a.sy+(a.ty-a.sy)*u+arc;a.m.position.set(x,y,z);a.m.lookAt(a.tx,a.ty,a.tz);
      if(u>=1){(a.scene||sc).remove(a.m);ARROWS.splice(i,1);if(a.v&&!a.v.hit&&volleyOnDeck(a.tx,a.tz,a.ty)){a.v.hit=true;shipWear(2,3);}if(Math.hypot(px-a.tx,pz-a.tz)<1.6&&Math.abs(jumpY+.6-a.ty)<1.5&&!rollUntouchable(performance.now()/1000)){if(deflectsArrows()){try{sndBlock();}catch(err){}showMsg('🛡 The arrow glances off your shield.','#ffd700');}else{const dmg=_warded(Math.round((6+tierLevel(worldTierAt(a.tx,a.tz))*.8)*(blocking?.4:1))); /* S1036 — the volley grows with the water's tier's level, not yours (#373 A) */PHP=Math.max(0,PHP-dmg);lvAct.damageTaken+=dmg;updateHUD();showMsg(`An arrow strikes you for ${dmg}.`,'#ff6060');if(typeof sfxNoise==='function')sfxNoise(.12,0,0,.14,900);if(PHP<=0&&typeof playerDead==='function')playerDead();}}}}
  }
  // boarding: E beside another ship (hulls close, or swimming up to her)
  // S638 — her net under the crosshair, or swum against (shipNetSide, 86-world-crime.js); off her deck
  function nearOther(){if(climbing()||jumpY>=4)return null;let best=null,bd=1e9;for(const o of OTHER){if(o.boarded||o.dead)continue;const p=o.plat;const d=Math.hypot(Math.max(p.x0-px,0,px-p.x1),Math.max(p.z0-pz,0,pz-p.z1));const on=d===0&&Math.abs(jumpY-DECK_Y)<1&&(!p.inside||p.inside(px,pz));if(!on&&d<bd&&d<8&&shipNetSide(o.mesh,o.W)){bd=d;best=o;}}return best;}
  function crewUp(o,alert){
    if(o.crew.length)return;
    for(let k=0;k<3;k++){const fwd=[-Math.sin(o.yaw),-Math.cos(o.yaw)];const ex=o.x+fwd[0]*(-3+k*3)+(-fwd[1])*(k%2?1:-1)*1.2,ez=o.z+fwd[1]*(-3+k*3)+fwd[0]*(k%2?1:-1)*1.2;const fid=o.id?`${o.id}:crew:${k}`:null;const e=buildZoneEnemy(sc,STATIC_SOL,ex,ez,'Pirate',typeof pickVariant==='function'?pickVariant('Pirate',tierLevel(worldTierAt(ex,ez)),'normal',fid?seededRng('variant',fid):undefined):null);if(fid)keyFoe(e,fid);e.alert=!!alert;e.homeX=o.x;e.homeZ=o.z;e._ship=o;ZONES.world.enemies.push(e);o.crew.push(e);}
  }
  function boardOther(o,at){
    o.boarded=true;o.speed=0;o._fled=false;
    if(at){px=at.x;pz=at.z;}else{px=o.x;pz=o.z;}jumpY=DECK_Y;onGround=true;velY=0; /* S638 — at the rail she was climbed or landed on */
    if(o.kind==='pirate'){crewUp(o,true);o.crew.forEach(e=>{if(!e.dead)e.alert=true;});showMsg('You board her. The crew turns.','#ff8060');} else if(o.kind==='merchant'){showMsg('A merchantman. Her crew keep their heads down.','#c8b880');}
    if(!o.chest){const fwd=[-Math.sin(o.yaw),-Math.cos(o.yaw)];const cx=o.x+fwd[0]*(-o.L/2+3.2),cz=o.z+fwd[1]*(-o.L/2+3.2);const g=new THREE.Mesh(new THREE.BoxGeometry(.9,.6,.6),new THREE.MeshLambertMaterial({color:0x4a3018}));g.position.set(cx,DECK_Y+.3,cz);sc.add(g);const lid=new THREE.Mesh(new THREE.BoxGeometry(.92,.12,.62),new THREE.MeshLambertMaterial({color:0x7a5a2a}));lid.position.set(cx,DECK_Y+.65,cz);sc.add(lid);
      let items=(typeof rollContainerLoot==='function'?rollContainerLoot('chest',o.kind==='pirate'?1.8:1.2,null,1,o.id?`${o.id}:chest`:undefined,worldTierAt(o.x,o.z)):[])||[];if(!items.length)items.push({name:'Pirate Gold',ico:'🪙',type:'misc',weight:.5,sellMult:1,buyPrice:120});
      if(o.kind==='pirate'){const cr=o.id?seededRng('loot',`${o.id}:cargo`):Math.random;const ks=Object.keys(CARGO_GOODS).filter(k=>!CARGO_GOODS[k].hold);items.push({...cargoItem(ks[Math.floor(cr()*ks.length)]),qty:1+(cr()<.5?1:0)});}
      if(o.loot){items.push(...o.loot);o.loot=null;}
      items.forEach(it=>{if(it.qty==null)it.qty=1;});
      o.chest={id:o.id?`${o.id}:chest`:null,x:cx,z:cz,y:DECK_Y+.3,name:o.kind==='pirate'?"Captain's Chest":'Cargo Chest',displayName:o.kind==='pirate'?"Captain's Chest":'Cargo Chest',items,zone:'world',kind:'chest',g,top:lid,opened:false};if(typeof ZONE_CORPSES!=='undefined')ZONE_CORPSES.push(o.chest);}
  }
  // S399 (Michael's B on #91, with C's chest) — a pirate's chest above carries one or two crates of one good taken off another
  // ship. Flee a deck while her crew still holds it, and they take half the crates in your hold (rounded up), the dearest
  // first: leave her deck with any of her crew standing and your ship within 140 units (they cross behind you), or leave
  // your own deck while her boarders stand on it (pirateBoardersHold, below). What they take goes into her chest (a horse
  // they keep in her hold, not the chest) and she sails off. Falling to them is a death and a reload, so fleeing is the
  // one way a boarding is lost.
  const PIRATE_REACH=140;
  function deckOff(p){return Math.hypot(Math.max(p.x0-px,0,px-p.x1),Math.max(p.z0-pz,0,pz-p.z1));}
  function pirateTake(){const h=holdOf();
    const crates=[];for(const k of Object.keys(h).filter(k=>CARGO_GOODS[k]&&h[k]>0).sort((a,b)=>CARGO_GOODS[b].v-CARGO_GOODS[a].v))for(let i=0;i<h[k];i++)crates.push(k);
    const took=crates.slice(0,Math.ceil(crates.length/2));for(const k of took){h[k]--;if(h[k]<=0)delete h[k];}return took;}
  function pirateStow(o,took){const n={};for(const k of took)n[k]=(n[k]||0)+1;
    for(const k in n){if(CARGO_GOODS[k].hold)continue;const dest=o.chest?o.chest.items:(o.loot||(o.loot=[]));const ex=dest.find(it=>it.type==='cargo'&&it.cargo===k);if(ex)ex.qty=(ex.qty||1)+n[k];else dest.push({...cargoItem(k),qty:n[k]});}
    o.boarded=false;o.sated=true;o.wp=null;
    const list=Object.keys(n).map(k=>n[k]>1?`${n[k]} × ${CARGO_GOODS[k].n.toLowerCase()}`:`a ${CARGO_GOODS[k].n.toLowerCase()}`);
    return list.length>1?list.slice(0,-1).join(', ')+' and '+list[list.length-1]:list[0];}
  function pirateFled(o){if(o.kind!=='pirate'||o._fled||PHP<=0||!o.crew.some(e=>!e.dead))return;if(deckOff(o.plat)<1.5&&!onDeck())return;
    o._fled=true;if(!worldState.ship||!SHIP.mesh||Math.hypot(SHIP.x-o.x,SHIP.z-o.z)>PIRATE_REACH)return;const took=pirateTake();if(!took.length)return;
    showMsg(`They come over your rail behind you and take ${pirateStow(o,took)} from the hold.`,'#ff8060');}
  function otherPrompt(){const o=nearOther();return o&&!o.boarded?`Press 'E' to climb aboard ${o.name}`:hookPrompt();} /* S1814 — a net under the crosshair first, then the hooks */
  function otherInteract(){const o=nearOther();if(o&&!o.boarded)return startClimb(o.mesh,o.W,shipNetSide(o.mesh,o.W),o);return hookInteract();} /* S1814 */
  // S613 (Michael's sailing playtest, 6 Oct) — the dead ride where they fell. A hand killed on her deck (or a boarder on
  // yours) is carried with the ship, turned with her as she turns, ragdoll, body, search and glow alike; the sea is a floor
  // to a falling body, so one that goes over the side comes to rest on the water and floats where it fell. A body on a
  // black sail goes when she does; one in the water, or on your deck, when you are 700 units from it.
  const BODY_FAR=700,FLOATING=[];
  function bodyRig(e){if(!e.mesh||typeof RAGDOLLS==='undefined')return null;for(const R of RAGDOLLS)if(R.top===e.mesh)return R;return null;}
  function bodyCorpse(e){if(!e._corpse&&typeof ZONE_CORPSES!=='undefined')e._corpse=ZONE_CORPSES.find(c=>c.body&&c.body===e.mesh)||null;return e._corpse;}
  function moveBody(e,x,z,dr){const dx=x-e.x,dz=z-e.z;e.x=x;e.z=z;
    if(e.mesh){e.mesh.position.x+=dx;e.mesh.position.z+=dz;}
    const R=bodyRig(e);if(R){R.O.x+=dx;R.O.z+=dz;}else if(dr&&e.mesh)e.mesh.rotation.y+=dr;
    const c=bodyCorpse(e);if(c){c.x+=dx;c.z+=dz;for(const m of [c.gl,c.spark])if(m){m.position.x+=dx;m.position.z+=dz;}}}
  function bodyOnDeck(p,x,z){return x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1&&(!p.inside||p.inside(x,z));}
  // S2542 — a hand killed on a deck falls inside her rail (shipdead): the death's push (1.8 to 2.6 m/s) slid the ragdoll across a sloop's
  // 4.4 m beam and over her side, where its hips fell to the sea (-0.13) while the body was still carried as one aboard. The deck she
  // stands on (yours or a black sail's) bounds the fall: a point the step would take off it meets a wall, as at a solid, and goes back
  // to where it began. Only for a ship's crew and boarders (e._ship); a body put over the side by a blow lies on the water as before.
  function deckSolid(e){if(!e||!e._ship||activeZoneId!=='world')return null;let p=null;
    for(const q of [SHIP.plat,...OTHER.map(o=>o.plat)])if(q&&q.inside&&bodyOnDeck(q,e.x,e.z)){p=q;break;}
    return p?(x,z)=>solidAt(x,z)||!bodyOnDeck(p,x,z):null;}
  function seaFloor(R){if(R&&!R._sea){const g=R.ground;R.ground=(x,z)=>Math.max(g(x,z),SEA_Y-.25);R._sea=true;}}
  // the dead in `list` ride a deck whose pose went from (lx,lz,lyaw) to (x,z,yaw); one off the deck once still goes to the water
  function carryDead(list,plat,x,z,yaw,lx,lz,lyaw){const dr=yaw-lyaw,c=Math.cos(dr),s=Math.sin(dr);
    for(let i=list.length-1;i>=0;i--){const e=list[i];if(!e.dead||e._afloat)continue;const R=bodyRig(e);seaFloor(R);
      if(!R&&!bodyOnDeck(plat,e.x,e.z)){e._afloat=true;floatBody(e);continue;}
      const rx=e.x-lx,rz=e.z-lz;moveBody(e,x+rx*c+rz*s,z-rx*s+rz*c,dr);}}
  function floatBody(e){if(!FLOATING.includes(e))FLOATING.push(e);if(!e.mesh)return;
    const h=e.limbs&&e.limbs.person&&e.limbs.person.B&&e.limbs.person.B.hips;let dy=SEA_Y-.1-e.mesh.position.y;
    if(h){const y=h.getWorldPosition(new THREE.Vector3()).y;dy=Math.abs(y-SEA_Y)>.3?SEA_Y-.1-y:0;}
    e.mesh.position.y+=dy;const c=bodyCorpse(e);if(c)for(const m of [c.gl,c.spark])if(m)m.position.y=SEA_Y+.55;}
  function purgeBody(e){if(e.mesh&&e.mesh.parent)e.mesh.parent.remove(e.mesh);const c=bodyCorpse(e);
    if(c){for(const m of [c.gl,c.spark])if(m&&m.parent)m.parent.remove(m);if(typeof ZONE_CORPSES!=='undefined'){const k=ZONE_CORPSES.indexOf(c);if(k>=0)ZONE_CORPSES.splice(k,1);}}
    const k=ZONES.world.enemies.indexOf(e);if(k>=0)ZONES.world.enemies.splice(k,1);const f=FLOATING.indexOf(e);if(f>=0)FLOATING.splice(f,1);}
  function tickFloating(){for(let i=FLOATING.length-1;i>=0;i--){const e=FLOATING[i];if(Math.hypot(e.x-px,e.z-pz)>BODY_FAR)purgeBody(e);}}
  // keep crew on their deck
  function tickCrew(){for(const o of OTHER){if(o._lx!=null&&!o.boarded){const dx=o.x-o._lx,dz=o.z-o._lz;for(const e of o.crew){if(!e.dead){e.x+=dx;e.z+=dz;e.homeX=o.x;e.homeZ=o.z;}}}
      if(o._lx!=null)carryDead(o.crew,o.plat,o.x,o.z,o.yaw,o._lx,o._lz,o._lyaw);o._lx=o.x;o._lz=o.z;o._lyaw=o.yaw;}
    if(typeof tickDeckDead==='function')tickDeckDead();tickFloating();for(const o of OTHER)for(const e of o.crew){if(e.dead)continue;const p=o.plat;if(e.x<p.x0+.5||e.x>p.x1-.5||e.z<p.z0+.5||e.z>p.z1-.5){e.x=Math.max(p.x0+.6,Math.min(p.x1-.6,e.x));e.z=Math.max(p.z0+.6,Math.min(p.z1-.6,e.z));}}}

  // ═══ WEATHER (Session F) ═════════════════════════════════════════════
  // Visual and sound. A weather state per stay: clear, overcast, fog,
  // rain, storm, snow — picked by the climate and biome under the player,
  // held for a few real minutes, then blended to the next. Rain and snow
  // are Points around the camera; storms flash and thunder; rain/snow/fog
  // thicken the fog (visibility), overcast dims the sun. Particles and the
  // loop stop indoors and in dungeons.
  // S1433 — a blizzard and heavy rain are snow and rain with WX.heavy (#723). Setting the next weather by hand (devWeather, the
  // tests' spin, the Noon Ring) clears its heavy mark, and setting the weather itself snaps WX.heavy to it, so no heavy roll lingers.
  const WX={_type:'clear',_next:'clear',get type(){return this._type;},set type(v){this._type=v;this.heavy=this.nextHeavy&&this.nextHeavy===v?1:0;},
    get next(){return this._next;},set next(v){this._next=v;this.nextHeavy=null;},k:0,intensity:0,timer:0,rain:null,snow:null,flashT:0,rainG:null,rainSrc:null,windT:0,cover:0,coverPainted:0,coverQ:null,sRain:1,sSnow:1,sFog:1,cold:.4,heavy:0,nextHeavy:null};
  // S2983 — on the new look a storm's air is indigo, not slate (P10b's Storm, OG-147: the whole frame is blue under the lid)
  const WX_COL={overcast:0x8a8f96,fog:0xb8bcc0,rain:0x6a717a,storm:window.OG_LOOK==='new'?0x3a4468:0x464a5c,snow:0xb8c0c8};
  function weatherWeights(){
    const [i,j]=cellOf(px,pz);const cl=climateOfCell(i,j);const b=dominantRegion(px,pz).r.biome;
    let w={clear:.5,overcast:.2,fog:.08,rain:.15,storm:.05,snow:0};
    if(cl==='cold'){w={clear:.35,overcast:.22,fog:.08,rain:.05,storm:.02,snow:.28};}
    else if(cl==='warm'){w={clear:.6,overcast:.14,fog:.03,rain:.1,storm:.1,snow:0};}
    if(typeof seasonWx==='function')seasonWx(w,cl);
    if(b==='fen'||b==='swamp'){w.fog+=.2;w.rain+=.1;w.clear*=.5;}
    if(b==='coast'||b==='dunes'){w.overcast+=.08;w.storm+=.04;}
    if(b==='tundra'){w.snow+=.15;w.clear*=.7;}
    if(b==='wasteland'){w.overcast+=.2;w.clear*=.6;w.snow=0;}
    if(typeof gateWeather==='function')gateWeather(w); /* S1369 — the great gates' faces and tolls on the weights */
    if(typeof heavyWx==='function')heavyWx(w,cl); /* S1433 — a fifth of the snow and the rain is the heavy kind (#723) */
    return w;
  }
  function pickWeather(){const w=weatherWeights();let s=0;for(const k in w)s+=w[k];let r=Math.random()*s;for(const k in w){r-=w[k];if(r<=0)return k;}return 'clear';}
  let _softTex=null;
  function softTex(){if(_softTex)return _softTex;const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');const gr=c.createRadialGradient&&c.createRadialGradient(32,32,0,32,32,32);if(gr&&gr.addColorStop){gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;}else c.fillStyle='#fff';c.fillRect(0,0,64,64);_softTex=new THREE.CanvasTexture(cv);return _softTex;}
  function mkPoints(n,size,col,op){
    const g=new THREE.BufferGeometry();const p=new Float32Array(n*3),v=new Float32Array(n);
    for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*44;p[i*3+1]=Math.random()*24;p[i*3+2]=(Math.random()-.5)*44;v[i]=.6+Math.random()*.8;}
    g.setAttribute('position',new THREE.BufferAttribute(p,3));
    const m=new THREE.PointsMaterial({color:col,size,transparent:true,opacity:op,depthWrite:false,sizeAttenuation:true,fog:false,map:softTex(),alphaTest:.05});
    const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.userData.v=v;pts.visible=false;sc.add(pts);return pts;
  }
  function ensureWx(){if(!WX.rain){WX.rain=mkPoints(3200,.12,0xcfd9e6,.55);WX.snow=mkPoints(2600,.34,0xffffff,.85);}}
  // v80 S146 — the same storm is not the same everywhere. Each biome carries how hard rain and snow
  // fall on it, how it fogs, and how well it keeps snow on the ground; the value is blended across
  // the regions you stand between, so it changes as you walk rather than at a border.
  const WX_BIO={
    tundra:   {rain:.35,snow:1.75,fog:1.15,cold:1.00},
    moor:     {rain:1.05,snow:1.20,fog:1.40,cold:.62},
    forest:   {rain:1.35,snow:1.00,fog:1.25,cold:.50},
    autumn:   {rain:1.20,snow:.90,fog:1.30,cold:.48},
    fen:      {rain:1.20,snow:.75,fog:1.75,cold:.42},
    swamp:    {rain:1.35,snow:.45,fog:1.85,cold:.28},
    coast:    {rain:1.15,snow:.75,fog:1.35,cold:.38},
    plains:   {rain:1.00,snow:1.00,fog:1.00,cold:.42},
    dunes:    {rain:.30,snow:.05,fog:.45,cold:.04},
    wasteland:{rain:.55,snow:.45,fog:.80,cold:.26},
    wastes:   {rain:.55,snow:.45,fog:.80,cold:.26},
  };
  function wxLocal(k){
    const ws=regionWeights(px,pz);let v=0,w=0;
    for(const e of ws){if(e.w<=0)continue;const t=WX_BIO[e.r.biome]||WX_BIO.plains;v+=(t[k]!=null?t[k]:1)*e.w;w+=e.w;}
    let out=w>0?v/w:1;
    if(k!=='cold'&&worldH(px,pz)<SEA_Y+1.0)out*=1.25; // out on the water there is nothing to break it
    return out;
  }
  function rainLoop(on){
    if(typeof AX==='undefined'||!AX||!sfxGain)return;
    if(on&&!WX.rainSrc){const buf=AX.createBuffer(1,AX.sampleRate*2,AX.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1);const src=AX.createBufferSource();src.buffer=buf;src.loop=true;const f=AX.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.5;const g=AX.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(sfxGain);src.start();WX.rainSrc=src;WX.rainG=g;WX.rainF=f;}
  }
  function thunder(delay){setTimeout(()=>{if(typeof sfxNoise==='function'){sfxNoise(1.6,0,0,.28,180);sfxNoise(.9,0,0,.16,90);}},delay*1000);}
  // v80 S146 — repainting the ground for snow: the chunk colour pass already exists for rivers; this
  // queues every loaded chunk and works through a handful a frame so a snowfall doesn't hitch.
  function snowRepaint(){WX.coverPainted=WX.cover;WX.coverQ=[...chunks.values()];snowPaintRibbons();}
  // v80 S147 — roads and footpaths are their own ribbons on a shared material, so they can't be tinted
  // by the material; each keeps a copy of its own colours and is lerped toward snow instead.
  const SNOW_RIBBON=new THREE.Color(0xdfe4e8);const _ribbons=[];
  function snowWatch(geo){if(!geo||!geo.attributes.color)return;geo.userData.baseCol=geo.attributes.color.array.slice();_ribbons.push(geo);if(WX.cover>0)snowPaintRibbon(geo);}
  function snowPaintRibbon(geo){
    const base=geo.userData.baseCol,col=geo.attributes.color;if(!base)return;
    const a=Math.min(.62,WX.cover*.55); // trodden: never as white as the fields
    for(let i=0;i<base.length;i+=3){
      col.array[i]=base[i]+(SNOW_RIBBON.r-base[i])*a;
      col.array[i+1]=base[i+1]+(SNOW_RIBBON.g-base[i+1])*a;
      col.array[i+2]=base[i+2]+(SNOW_RIBBON.b-base[i+2])*a;}
    col.needsUpdate=true;
  }
  function snowPaintRibbons(){for(let i=_ribbons.length-1;i>=0;i--){const g=_ribbons[i];if(!g.attributes||!g.attributes.color){_ribbons.splice(i,1);continue;}snowPaintRibbon(g);}}
  // S2405 — the Lamps on the Water on the ebb (Michael's B on #1699: "a soft glow on the water under each lamp"; the prototype is
  // docs/prototypes/levelup/lamps.js, S2352; *Festivals on the Calendar, III* §4; the lampseller and the ledger are the systems builder's,
  // S2347, 87-world-quests.js). In a port keeping the Lamps, from the ledger at dusk (LAMPW_DUSK) to the seller's close (LAMPW_CLOSE), a lamp
  // goes onto the water every LAMPL.every game minutes beside the quay, on the side away from the breakwater, and the ebb takes it out toward
  // the harbour mouth (36 m past the quay's end, or the first land on the way), slowing as it goes so the line never passes the mouth: one for
  // each hull at sea (seededRng('lampline', site and year), 10 to 16), then yours if you set one this year, then the hulls the ledger strikes
  // (lampsStruck), which go last. Each lamp is the prototype's: a pine board a hand across, Aurenne's clay lamp and its flame, a glow on the
  // water 1.4 m across under it and its reflection, a streak toward the eye that lengthens with the distance
  // (×1 to ×4 long from 12 m to 48 m, as a glitter path does at a grazing angle; the game's moonlit water is brighter than the prototype's). Four instanced meshes for the whole line (body, flame, glow,
  // streak), no lights. Placed by the clock, never the frame count; it floats on the sea shader's own waves (seaSurfAt), the board 2.5 cm
  // proud and the glow 6 cm over the surface so the water's depth never cuts it. Cosmetic only.
  const LAMPL={every:3,ebb:.8,wander:.6,pool:1.4,streak:2.6,side:11,out:36,max:24,near:320};
  let LAMPLINE=null; /* {key, site, n, order, g, body, flame, pool, streak, ox, oz, dx, dz, L, lamps:[{w0,rot,ph}]} */
  // the sea's height at (x,z) as the water mesh draws it: the vertex shader's four sines at the grid's corners, read on its own triangles
  function seaSurfAt(x,z){if(typeof water==='undefined'||!water)return SEA_Y;const sh=water.material&&water.material.userData.shader,t=sh?sh.uniforms.uTime.value:0;
    const P=water.geometry.parameters,sw=P.width/P.widthSegments,sd=P.height/P.heightSegments,u=(x-water.position.x+P.width/2)/sw,v=(z-water.position.z+P.height/2)/sd;
    const ix=Math.floor(u),iy=Math.floor(v),fu=u-ix,fv=v-iy,X=i=>water.position.x-P.width/2+i*sw,Z=j=>water.position.z-P.height/2+j*sd;
    const H=(i,j)=>{const a=X(i),b=Z(j);return Math.sin(a*.11+t*1.1)*.13+Math.sin(b*.08-t*.8)*.11+Math.sin((a+b)*.05+t*.5)*.08+Math.sin(a*.31-b*.23+t*1.9)*.04;};
    const ha=H(ix,iy),hb=H(ix,iy+1),hc=H(ix+1,iy+1),hd=H(ix+1,iy);
    return water.position.y+(fu+fv<=1?ha+fu*(hd-ha)+fv*(hb-ha):hc+(1-fu)*(hb-hc)+(1-fv)*(hd-hc));}
  // where the line runs: from the first water 0.6 m deep beside the quay's start out toward the mouth, stopped by land
  function lampLinePath(s){const sd=typeof shoreDir==='function'&&shoreDir(s);if(!sd)return null;const q=quayLine(s,sd,1.1),qx=sd.dz,qz=-sd.dx;
    let x=q.startX+qx*LAMPL.side,z=q.startZ+qz*LAMPL.side,n=0;while(worldH(x,z)>SEA_Y-.6&&n<60){x+=sd.dx*2;z+=sd.dz*2;n++;}if(n>=60)return null;
    const want=(q.endX-x)*sd.dx+(q.endZ-z)*sd.dz+LAMPL.out;let L=0;while(L<want&&worldH(x+sd.dx*(L+2),z+sd.dz*(L+2))<SEA_Y-.4)L+=2;
    return L<20?null:{ox:x,oz:z,dx:sd.dx,dz:sd.dz,L};}
  // who the lamps are for, in the order they go in: the hulls at sea, yours, then the struck
  function lampLineOrder(s,year){const r=seededRng('lampline',s.id+':'+year),sea=10+Math.floor(r()*7),mine=typeof festActDone==='function'&&festActDone('lamps',s,year)?1:0,
    struck=typeof lampsStruck==='function'?lampsStruck(s,year).length:0,o=[];for(let i=0;i<sea;i++)o.push('sea');if(mine)o.push('mine');for(let i=0;i<struck;i++)o.push('struck');
    return o.slice(0,LAMPL.max);}
  let _lampGlowTex=null;
  function lampGlowTex(){if(_lampGlowTex)return _lampGlowTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.12,'rgba(255,255,255,.55)');gr.addColorStop(.4,'rgba(255,255,255,.14)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
    return _lampGlowTex=new THREE.CanvasTexture(c);}
  function lampLineBuild(s,year,path){const g=new THREE.Group();g.position.set(path.ox,0,path.oz);g.userData.lampLine=true;
    const bowl=new THREE.LatheGeometry([[.001,0],[.03,0],[.045,.008],[.05,.022],[.046,.036],[.03,.042],[.012,.044],[.01,.038],[.001,.036]].map(([a,b])=>new THREE.Vector2(a,b)),14);
    const noz=new THREE.CylinderGeometry(.012,.016,.055,8);noz.rotateZ(Math.PI/2);
    const bodyGeo=mergeParts([{geo:new THREE.BoxGeometry(.24,.03,.17),color:new THREE.Color(0x8c6b47),y:.005},{geo:bowl,color:new THREE.Color(0x995233),x:-.02,y:.02},{geo:noz,color:new THREE.Color(0x995233),x:.045,y:.042}]);
    const fl=new THREE.ConeGeometry(.009,.035,8);fl.translate(0,.0175,0);
    const flameGeo=mergeParts([{geo:fl,color:new THREE.Color(0xffc76b),x:.074,y:.05},{geo:new THREE.SphereGeometry(.006,6,4),color:new THREE.Color(0xfff2cc),x:.074,y:.056}]);
    const poolGeo=new THREE.PlaneGeometry(LAMPL.pool,LAMPL.pool);poolGeo.rotateX(-Math.PI/2);
    const stGeo=new THREE.PlaneGeometry(.28,LAMPL.streak);stGeo.rotateX(-Math.PI/2);
    const glow=(c,o)=>new THREE.MeshBasicMaterial({map:lampGlowTex(),color:c,transparent:true,opacity:o,depthWrite:false,fog:false}); /* plain blending, not the prototype's additive: on the game's moonlit cyan water an added orange washes out white */
    const mk=(geo,mat,ro)=>{const m=new THREE.InstancedMesh(geo,mat,LAMPL.max);m.count=0;m.frustumCulled=false;m.renderOrder=ro;m.castShadow=false;m.receiveShadow=false;g.add(m);return m;};
    const order=lampLineOrder(s,year),r=seededRng('lampline:w',s.id+':'+year);
    const L={key:s.id+':'+year,site:s,year,order,n:order.length,g,...path,
      body:mk(bodyGeo,new THREE.MeshLambertMaterial({vertexColors:true}),0),flame:mk(flameGeo,new THREE.MeshBasicMaterial({vertexColors:true}),0),
      pool:mk(poolGeo,glow(0xffa24a,.7),2),streak:mk(stGeo,glow(0xffb45a,.55),3),lamps:order.map(()=>({w0:(r()-.5)*.2,rot:r()*6.28,ph:r()*6.28}))};
    sc.add(g);return L;}
  function lampLineOut(){const L=LAMPLINE;if(!L)return;sc.remove(L.g);L.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});LAMPLINE=null;}
  // where lamp i is at m game minutes past dusk: its distance out (s), its drift to the side (w); null before it goes in
  function lampLineAt(L,i,m){const gone=(m-i*LAMPL.every)*LAMPL.ebb;if(gone<0)return null;const s=L.L*(1-Math.exp(-gone/L.L));
    return {s,w:Math.sin(s*.35+i*1.7)*LAMPL.wander*Math.min(1,s/4)+L.lamps[i].w0};}
  const _llM=new THREE.Matrix4(),_llQ=new THREE.Quaternion(),_llE=new THREE.Euler(),_llP=new THREE.Vector3(),_llS=new THREE.Vector3(1,1,1),_llS2=new THREE.Vector3();
  function lampLineNear(){if(typeof SETTLE==='undefined')return null;let best=null,bd=LAMPL.near;for(const S of SETTLE.values()){const s=S.site;if(!s||s.kind!=='port')continue;
    const d=Math.hypot(px-s.x,pz-s.z);if(d<bd){bd=d;best=s;}}return best;}
  /* Session 2809 (the look sheets' town at night: "no window reads amber"; backlog F3's hours, OG-137: "violet twilight with the first lit
     windows, a blue moonlit night with every window amber") — the Gatelands kit's panes by the hour, on its two shared materials, so no
     draw is added: the lamplit panes (one in seven, glMats().lit) from a faint 0.25 by day to 2.4 at night, and every other pane
     (glMats().glass) from dark by day to an amber 0.75. Both follow the dusk's and the dawn's smoothstep (_nightFactor). Indoors the panes
     are the room's own material, so this is the street's only. Session 3039: both a deeper amber (the lamplit (1,.66,.32) → (1,.5,.2), the rest
     (1,.6,.26) → (1,.48,.16)) and the rest at 1.2 by night, not 0.75: P10b's Night is orange windows against blue, and the old hue read peach. */
  let _kitWinF=-1;
  function kitWindowsTick(){if(!(typeof LAND!=='undefined'&&LAND.on)||typeof PKIT==='undefined'||!PKIT.gl||typeof _nightFactor!=='function')return;
    const f=Math.round(_nightFactor()*100)/100;if(f===_kitWinF)return;_kitWinF=f;const M=PKIT.gl.mats();
    if(M.lit){if(!M.lit.userData.amber){M.lit.userData.amber=1;M.lit.emissive.setRGB(1,.5,.2);}M.lit.emissiveIntensity=.25+2.15*f;}
    if(M.glass){if(!M.glass.userData.amber){M.glass.userData.amber=1;M.glass.emissive.setRGB(1,.48,.16);}M.glass.emissiveIntensity=1.2*f;}
    /* Session 3045 — an Aurennais house's lamplit rooms (aurMats().lit, one window in two): the gloom by day, amber by night */
    if(PKIT.au&&PKIT.au.mats){const A=PKIT.au.mats();if(A.lit)A.lit.emissiveIntensity=3*f;}
    /* Session 3068 — a Markish house's lamplit windows (markMats().glow, two in five): a fixed 0.5 at every hour before, so a faint amber by day and
       a dim one by night; now 0.15 by day to 2.4 at night, the Gatelands' lamplit panes' amber, near and in the far copy */
    if(PKIT.mk&&PKIT.mk.mats){const G=PKIT.mk.mats().glow;if(G){if(!G.userData.amber){G.userData.amber=1;G.emissive.setRGB(1,.5,.2);}G.emissiveIntensity=.15+2.25*f;}}}
  function tickLampLine(){try{kitWindowsTick();}catch(e){}
    const on=activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())&&typeof lampsOn==='function';
    const s=on?lampLineNear():null,mins=worldState.gameTimeMinutes;
    const h=s&&isleAt(s.x,s.z)==='aurenne'&&lampsPort(s)&&mins>=LAMPW_DUSK*60?lampsOn(s):null;
    if(!h){lampLineOut();return;}
    const year=calDay(absMin()).year;
    if(LAMPLINE&&(LAMPLINE.key!==s.id+':'+year||LAMPLINE.n!==lampLineOrder(s,year).length))lampLineOut();
    if(!LAMPLINE){const path=lampLinePath(s);if(!path)return;LAMPLINE=lampLineBuild(s,year,path);}
    const L=LAMPLINE,m=mins-LAMPW_DUSK*60,sx=L.dz,sz=-L.dx,ex=CAM.position.x,ez=CAM.position.z,t=performance.now()*.001;let k=0;
    for(let i=0;i<L.n;i++){const a=lampLineAt(L,i,m);if(!a)break;const lx=L.dx*a.s+sx*a.w,lz=L.dz*a.s+sz*a.w,wx=L.ox+lx,wz=L.oz+lz,y=seaSurfAt(wx,wz),lp=L.lamps[i];
      _llE.set(Math.sin(t*.9+lp.ph)*.04,lp.rot,Math.sin(t*.7+lp.ph*1.3)*.04);_llQ.setFromEuler(_llE);_llP.set(lx,y+.025,lz);_llM.compose(_llP,_llQ,_llS);
      L.body.setMatrixAt(k,_llM);L.flame.setMatrixAt(k,_llM);
      _llQ.identity();_llP.set(lx+Math.cos(lp.rot)*.07,y+.06,lz-Math.sin(lp.rot)*.07);_llM.compose(_llP,_llQ,_llS);L.pool.setMatrixAt(k,_llM);
      let ddx=ex-wx,ddz=ez-wz;const dl=Math.hypot(ddx,ddz)||1;ddx/=dl;ddz/=dl;_llE.set(0,Math.atan2(ddx,ddz),0);_llQ.setFromEuler(_llE);
      const sl=Math.min(4,Math.max(1,dl/12)),sw=Math.min(2.5,Math.max(1,dl/25));_llS2.set(sw,1,sl);
      _llP.set(lx+ddx*LAMPL.streak*.45*sl,y+.065,lz+ddz*LAMPL.streak*.45*sl);_llM.compose(_llP,_llQ,_llS2);L.streak.setMatrixAt(k,_llM);k++;}
    for(const M of [L.body,L.flame,L.pool,L.streak]){M.count=k;M.instanceMatrix.needsUpdate=true;}}
