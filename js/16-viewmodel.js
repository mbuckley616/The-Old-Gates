let vmSword=null,vmGlow=null,vmEnchantLight=null;
// ── Casting animation state ─────────────────────────────────────
// The equipped weapon animates in place during a cast — thrust forward for projectiles,
// raise overhead for self-buffs. A glowing orb appears at the weapon's tip, charging up
// then fading as the projectile releases. See startCastAnim() + the vmSword animation tick.
let castT=0;               // seconds remaining in cast animation
/* S1583: the Cast row's two figures (WEAPON_ATTACKS.Cast in 74-strikes.js, a 0.35 s wind-up and 0.30 s after it; S1575): the hand's
   animation runs the row's 0.65 s, and the blade's thrust and the orb's release peak at the row's release, 0.35 s in (was 60% of 0.55 s) */
const CAST_ANIM_DURATION=0.65;
const CAST_RELEASE_P=0.35/CAST_ANIM_DURATION;
let castAnimType='projectile';
let castSpellSchoolCol=0xffffff;
function isCasting(){return castT>0;}
// ── v70 — First-person hands ──────────────────────────────────────────────
// A reusable low-poly fist+forearm clamped to a weapon/shield grip anchor.
// Because it's parented into the same viewmodel Group as the weapon, it inherits
// every swing/block/cast tween for free — no new animation code. Colour comes
// from the equipped Gauntlets item (EQ.hands); bare hands use a skin tone.
//
// "Same mesh, different colours" per the design: the geometry is identical for
// bare/leather/steel; only palmCol (main) and cuffCol (accent) change.
const HAND_SKIN = { palm: 0xc8a07a, cuff: 0xb08860 };   // bare-hand default tone
function _gauntletHandColors(){
  const g = EQ.hands;
  if(!g) return { palm: HAND_SKIN.palm, cuff: HAND_SKIN.cuff, metal:false };
  // Gauntlets carry matCol/matGuard like all makeItem armor. matCol = main
  // plate/glove colour, matGuard = strap/knuckle accent. Legacy items without
  // them fall back to a leather brown so old saves still render something sane.
  const palm = g.matCol || 0x6a4a2a;
  const cuff = g.matGuard || g.matCol || 0x4a3018;
  return { palm, cuff, metal:true };
}
// v70.1 — Arm colour from the equipped chestplate (sleeve / pauldron material).
// Same model as gauntlets but reads EQ.chest. Default tunic (no matCol) → a
// cloth tone so the bare-starter arm reads as a sleeve, not skin.
const ARM_CLOTH = { sleeve: 0x6a5a44, accent: 0x4a3e30 };  // default tunic
function _chestArmColors(){
  const c = EQ.chest;
  // S394 — nothing on the chest is the linen shirt cut at the shoulder: a bare arm (Michael's B on #83)
  if(!c) return { sleeve: HAND_SKIN.palm, accent: HAND_SKIN.cuff };
  if(!c.matCol) return { sleeve: ARM_CLOTH.sleeve, accent: ARM_CLOTH.accent };
  return { sleeve: c.matCol, accent: c.matGuard || c.matCol };
}
// S536 — the hand on every held weapon, shield and torch is the fists' own (Michael, the inspector: "the fist/hand mesh is very
// dated and ugly ... at least in sync with the 'fists' weapon mesh"; it was a box with a knuckle bar, a thumb and a cuff). It
// is buildFistMesh closed round the haft: the haft runs along y through the curl of the fingers, the index finger uppermost,
// the back of the hand outward (+x for the right hand), and a short forearm (GRIP_FOREARM) back towards you and a little down
// and out to that side, where the arm bridge takes it to the shoulder. The anchor sits on the haft; userData.elbow is the
// forearm's end. isLeft mirrors it; scale sizes the whole unit.
const GRIP_FOREARM=.2;
function buildHandMesh(isLeft, scale){
  const h=new THREE.Group(),sd=isLeft?-1:1;
  const tilt=new THREE.Group();tilt.rotation.order='YXZ';tilt.rotation.set(.32,sd*.5,0);h.add(tilt);
  const turn=new THREE.Group();turn.rotation.z=-sd*Math.PI/2;tilt.add(turn);
  // the fist's curl (where the fingers close on the palm) is about (0,−.02,−.022) in its own frame: put that on the haft
  const f=buildFistMesh(!!isLeft,GRIP_FOREARM);if(f.userData.curl)f.position.copy(f.userData.curl).negate();else f.position.set(0,.02,.022);turn.add(f);
  h.userData.isHandAnchor=true;h.userData.elbow=f.userData.elbow;h.userData.fist=f;
  h.scale.setScalar(scale||1);
  return h;
}
// ── v70.2 — Dynamic arm bridges (two-anchor) ──────────────────────────────
// An arm is a single stretchy limb that spans from a FIXED shoulder anchor
// (notional torso, never moves) to the WRIST (the hand, which follows the
// swinging weapon). Rebuilt geometry on equip (for colour); repositioned/
// stretched every frame in _updateArmBridge so it always connects the two
// points regardless of how the weapon swings.
//
// Shoulder anchors in VM-space. Right shoulder for the weapon arm (lower-right,
// below+right of the weapon grip rest); left shoulder for the offhand arm.
const SHOULDER_R = new THREE.Vector3( 0.40, -0.66, -0.52);
const SHOULDER_L = new THREE.Vector3(-0.40, -0.66, -0.52);
let vmArmR = null;   // weapon-hand arm bridge
let vmArmL = null;   // offhand (shield/torch) arm bridge
// Build the arm bridge mesh: a unit-length sleeve cylinder oriented along +Y,
// so _updateArmBridge can scale Y to the shoulder→wrist distance and rotate it
// into place. Coloured by the chestplate (sleeve) like the old static arm.
function buildArmBridge(){
  const a = _chestArmColors();
  const g = new THREE.Group();
  // v70.3 — Single tapered sleeve, unit height (1.0), origin at the SHOULDER
  // end (y=0) reaching to the WRIST end (y=1) so _updateArmBridge just scales
  // Y to the shoulder→wrist distance. One piece — the earlier 2-cylinder +
  // elbow-band version read as separate chunks at viewmodel scale.
  const sleeveMat = new THREE.MeshLambertMaterial({ color: a.sleeve });
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.044,.058,1.0,8), sleeveMat);
  sleeve.position.y = 0.5;     // centre the unit-height cylinder so y spans 0→1
  g.add(sleeve);
  g.userData.unitLen = 1.0;
  return g;
}
// Per-frame: orient + stretch the arm bridge to span shoulder→wrist.
// Reusable temporaries to avoid per-frame allocation.
const _armWrist = new THREE.Vector3();
const _armDir   = new THREE.Vector3();
const _armUp    = new THREE.Vector3(0,1,0);
const _armQuat  = new THREE.Quaternion();
function _updateArmBridge(bridge){
  if(!bridge) return;
  const hand = bridge.userData.wristHand;
  const shoulder = bridge.userData.shoulder;
  if(!hand || !shoulder){ bridge.visible=false; return; }
  bridge.visible = true;
  // Wrist position in VM-space. The hand is parented to the swinging weapon
  // group, so its world matrix already reflects the current swing pose.
  hand.getWorldPosition(_armWrist);
  // Direction shoulder→wrist, and the distance to stretch across.
  _armDir.subVectors(_armWrist, shoulder);
  const len = _armDir.length();
  if(len < 1e-4){ bridge.visible=false; return; }
  _armDir.normalize();
  // Anchor the bridge AT the shoulder; rotate its local +Y to point at wrist;
  // scale Y so the unit-length geometry (0→1) reaches exactly to the wrist.
  bridge.position.copy(shoulder);
  _armQuat.setFromUnitVectors(_armUp, _armDir);
  bridge.quaternion.copy(_armQuat);
  bridge.scale.set(1, len / (bridge.userData.unitLen||1), 1);
}
// S396 — fists on screen (Michael's A on #80: both fists up, the right jabs and turns palm-down as it lands, the power
// attack the same punch harder, block brings both to the face, the left keeps its guard; a shield or torch takes the left).
// Each fist is one vertex-coloured mesh on the people's shape kit: the back of the hand over the palm, four fingers folded
// in two joints (the front face of the fist is their first segments, their second turned in under it), the knuckles,
// the thumb laid across the first two fingers, a tapered wrist, and the forearm to the elbow in one piece with the hand,
// so the wrist cannot come away from the arm. The fist faces −z with the back of the hand up; the forearm runs +z to the
// elbow, where the arm bridge takes it to the shoulder. left mirrors it.
const FIST_ELBOW=.34;
function _fpMerge(parts){
  const gs=parts.map(([geo,col,m])=>{const q=geo.index?geo.toNonIndexed():geo;q.applyMatrix4(m);const n=q.attributes.position.count,c=new Float32Array(n*3),cc=new THREE.Color(col);
    for(let i=0;i<n;i++){c[i*3]=cc.r;c[i*3+1]=cc.g;c[i*3+2]=cc.b;}q.setAttribute('color',new THREE.BufferAttribute(c,3));return q;});
  let N=0;gs.forEach(q=>N+=q.attributes.position.count);const P=new Float32Array(N*3),Nm=new Float32Array(N*3),Cl=new Float32Array(N*3);let o=0;
  gs.forEach(q=>{P.set(q.attributes.position.array,o*3);Nm.set(q.attributes.normal.array,o*3);Cl.set(q.attributes.color.array,o*3);o+=q.attributes.position.count;q.dispose();});
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(Nm,3));out.setAttribute('color',new THREE.BufferAttribute(Cl,3));return out;}
// F10, part two — on the new look the hand is the player's own: the forearm and hand of the builder's body that third person wears
// (TP.rig, from the same dressed genome; tpEnsure builds it when first person asks first), its fingers in the folded fist (Michael's D
// on #99, hbCloseFist), cut from its middle level by bone weight and laid in the fist's frame: the knuckles −z, the back of the hand
// up (+y), the index finger on the thumb's side, the forearm +z, cut off at el. One unit is a metre in both scenes (SCALE), so the hand
// is the genome's own size, and the sleeve on the forearm is the one third person shows. A pair of gauntlets tints the hand.
// Each cut is kept until the body changes (FP_HB.geo). The fallback, when there is no builder's body, is the kit's fist below.
const FP_HB={rig:null,geo:new Map(),ms:0,n:0};
const FP_HB_DIM=.64;
function fpHBFist(left,el){
  if(!started||typeof hbOn!=='function'||!hbOn()||typeof tpEnsure!=='function')return null;
  // S1256 — in third person the view model is not seen: it keeps the kit's fist, and fpHBCheck cuts the builder's at the first
  // first-person frame, so a change of what is worn in third person does not bake the body's middle level for hands no one sees
  if(thirdPerson)return null;
  let R=TP.rig;if(!R||TP.armSig!==tpArmSig())try{R=tpEnsure();}catch(e){console.warn('F10: no body for the hands',e);return null;}
  const H=R&&R.rig&&R.rig.hb;if(!H||!hbMid(R.rig))return null;
  if(FP_HB.rig!==H){for(const v of FP_HB.geo.values())v.geo.dispose();FP_HB.geo.clear();FP_HB.rig=H;}
  const gl=EQ.hands,gk=gl?(gl.matCol!=null?String(gl.matCol):'g'):'-',sd=(HBODY.swap?!left:left)?'L':'R',key=sd+'|'+el+'|'+gk;
  let C=FP_HB.geo.get(key);if(!C){const t0=performance.now();C=fpHBBake(H,sd,el,!!left);if(!C)return null;FP_HB.ms+=performance.now()-t0;FP_HB.n++;FP_HB.geo.set(key,C);}
  const mesh=new THREE.Mesh(C.geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));mesh.name='hbHand';
  const g=new THREE.Group();g.add(mesh);g.rotation.order='YXZ';
  const elbow=new THREE.Object3D();elbow.position.copy(C.elbow);g.add(elbow);
  g.userData.elbow=elbow;g.userData.fist=true;g.userData.armCol=C.armCol;g.userData.curl=C.curl.clone();g.userData.wrist=C.wrist.clone();g.userData.hb=true;
  return g;}
// each first-person frame: hands built before the game began (the title's boot) or before the body could be built are the kit's;
// built again once for each new kit, from the builder's body (tpUpdate calls it)
function fpHBCheck(){const u=vmSword&&vmSword.userData,hm=u&&u.handMain&&u.handMain.userData.fist;if(!started||!vmSword||u.hb||(hm&&hm.userData.hb)||typeof hbOn!=='function'||!hbOn())return;
  const sig=tpArmSig()+'|'+(EQ.weapon?EQ.weapon.name:'-')+'|'+(EQ.offhand?EQ.offhand.name:'-');if(FP_HB.miss===sig)return;FP_HB.miss=sig;
  buildViewmodel();if(typeof buildShieldViewmodel==='function')buildShieldViewmodel();}
function fpHBBake(H,sd,el,left){
  const P=H.P,by=P.byName,sk=P.skeleton,bones=sk.bones,G=H.mid.geometry,la=by['lowerarm01.'+sd];if(!la||!by['wrist.'+sd]||!by['finger3-1.'+sd])return null;
  const re=new RegExp('^(lowerarm0[12]|wrist|metacarpal\\d|finger\\d-\\d)\\.'+sd+'$'),hand=new RegExp('^(metacarpal\\d|finger\\d-\\d)\\.'+sd+'$');
  // the forearm's twist and the wrist at rest (the builder's bones rest unturned), the arm's own pose left out; put back after
  const kept=['lowerarm02.','wrist.'].map(n=>by[n+sd]).filter(Boolean).map(b=>[b,b.quaternion.clone()]);
  kept.forEach(([b])=>b.quaternion.identity());P.root.updateMatrixWorld(true);
  try{
    const Li=new THREE.Matrix4().copy(la.matrixWorld).invert(),at=n=>new THREE.Vector3().setFromMatrixPosition(by[n].matrixWorld).applyMatrix4(Li);
    // the fist's frame in the forearm's: z from the knuckles to the wrist, x across the knuckles towards the index finger's side
    // (+x on the left hand, −x on the right, as the kit's fist), y = z × x the back of the hand; its origin the hand's middle
    const k2=at('finger2-1.'+sd),k5=at('finger5-1.'+sd),wr=at('wrist.'+sd),kc=k2.clone().add(k5).multiplyScalar(.5);
    const z=wr.clone().sub(kc).normalize(),x=k2.clone().sub(k5).multiplyScalar(left?1:-1);x.addScaledVector(z,-x.dot(z)).normalize();const y=new THREE.Vector3().crossVectors(z,x);
    const F=new THREE.Matrix4().makeBasis(x,y,z).setPosition(kc.clone().add(wr).multiplyScalar(.5)),Fi=F.clone().invert(),M0=Fi.clone().multiply(Li);
    const Ms=bones.map((b,i)=>re.test(b.name)?new THREE.Matrix4().multiplyMatrices(M0,b.matrixWorld).multiply(sk.boneInverses[i]):null),isHand=bones.map(b=>hand.test(b.name));
    const pa=G.attributes.position,na=G.attributes.normal,ca=G.attributes.color,si=G.attributes.skinIndex,sw=G.attributes.skinWeight,N=pa.count;
    const out=new Float32Array(N*3),nout=new Float32Array(N*3),ok=new Uint8Array(N),hw=new Float32Array(N),v=new THREE.Vector3(),n=new THREE.Vector3(),a=new THREE.Vector3(),an=new THREE.Vector3(),N3=new THREE.Matrix3();
    for(let i=0;i<N;i++){let wsum=0,hs=0;a.set(0,0,0);an.set(0,0,0);
      for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;const b=si.getComponent(i,k),m=Ms[b];if(!m)continue;wsum+=w;if(isHand[b])hs+=w;
        a.addScaledVector(v.fromBufferAttribute(pa,i).applyMatrix4(m),w);an.addScaledVector(n.fromBufferAttribute(na,i).applyMatrix3(N3.setFromMatrix4(m)),w);}
      if(wsum<.5)continue;a.divideScalar(wsum);if(a.z>el)continue;ok[i]=1;hw[i]=hs/wsum;out[i*3]=a.x;out[i*3+1]=a.y;out[i*3+2]=a.z;an.normalize();nout[i*3]=an.x;nout[i*3+1]=an.y;nout[i*3+2]=an.z;}
    // the triangles wholly kept, their vertices renumbered
    // S2827 — from the full index the middle level keeps (ix0), not its thinned one (S2739): the hands are seen at arm's length
    const ix=G.userData.ix0||G.index.array,map=new Int32Array(N).fill(-1),idx=[],pos=[],nor=[],col=[];let m=0;
    const gc=EQ.hands?new THREE.Color(EQ.hands.matCol!=null?EQ.hands.matCol:0x6a4a2a):null,c=new THREE.Color();let ar=0,ag=0,ab=0,an2=0;
    for(let t=0;t<ix.length;t+=3){const A=ix[t],B=ix[t+1],Cc=ix[t+2];if(!ok[A]||!ok[B]||!ok[Cc])continue;
      for(const q of [A,B,Cc]){if(map[q]<0){map[q]=m++;pos.push(out[q*3],out[q*3+1],out[q*3+2]);nor.push(nout[q*3],nout[q*3+1],nout[q*3+2]);
          c.setRGB(ca.getX(q),ca.getY(q),ca.getZ(q));if(gc&&hw[q]>.5){const l=(c.r+c.g+c.b)/3;c.copy(gc).multiplyScalar(.75+.5*Math.min(1,l));}c.multiplyScalar(FP_HB_DIM);col.push(c.r,c.g,c.b);
          if(out[q*3+2]>el-.05){ar+=c.r;ag+=c.g;ab+=c.b;an2++;}}
        idx.push(map[q]);}}
    if(!idx.length)return null;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeBoundingSphere();
    // the curl, where a haft goes: the middle of the four fingers' joints; the elbow: on the forearm's line (wrist to elbow) at el
    const curl=new THREE.Vector3();let k=0;for(let f=2;f<=5;f++)for(let j=1;j<=3;j++){const nm=`finger${f}-${j}.${sd}`;if(by[nm]){curl.add(at(nm).applyMatrix4(Fi));k++;}}curl.divideScalar(k||1);
    const w0=wr.clone().applyMatrix4(Fi),e0=new THREE.Vector3().applyMatrix4(Fi),t=(el-w0.z)/((e0.z-w0.z)||1),elbow=w0.clone().lerp(e0,t);
    return {geo,curl,elbow,wrist:w0,armCol:an2?new THREE.Color(ar/an2,ag/an2,ab/an2).getHex():0x8a7060,tris:idx.length/3};}
  finally{kept.forEach(([b,q])=>b.quaternion.copy(q));P.root.updateMatrixWorld(true);}}
function buildFistMesh(left,el){
  el=el||FIST_ELBOW;{const f=fpHBFist(left,el);if(f)return f;}const sx=left?1:-1,hc=_gauntletHandColors(),ac=_chestArmColors(),parts=[];
  // the view scene's light is bright and warm: the skin is taken down to read as skin there (as the prototype's)
  const dim=(h,k)=>new THREE.Color(h).multiplyScalar(k).getHex();
  const metal=!!hc.metal,skin=dim(hc.palm,metal?.9:.64),shade=dim(hc.palm,metal?.72:.54),cuff=dim(hc.cuff,metal?.85:.6);
  const bare=ac.sleeve===HAND_SKIN.palm,sleeve=bare?skin:dim(ac.sleeve,.85);
  const M=(x,y,z,rx,ry,rz,s)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),s?new THREE.Vector3(s[0],s[1],s[2]):new THREE.Vector3(1,1,1));
  // the back of the hand, domed a little, and the palm under it
  parts.push([SK.rbox(.08,.032,.066,.013,2),skin,M(0,.016,.008,.06,0,0)]);
  parts.push([SK.rbox(.074,.034,.054,.014,2),shade,M(0,-.012,.014)]);
  // the fingers, index (thumb side) to little: their width, length and set-back
  const F=[[.0195,1,0],[.0195,1.04,-.002],[.0185,.97,.002],[.0165,.86,.008]];
  F.forEach(([w,L,dz],i)=>{const x=sx*(.029-i*.0195);
    parts.push([SK.ball(.0115,8,6),skin,M(x,.024,-.03+dz,0,0,0,[1,.8,1])]);
    parts.push([SK.rbox(w,.05*L,.022,.009,2),skin,M(x,-.004,-.04+dz,-.1,0,0)]);
    parts.push([SK.rbox(w*.95,.02,.032*L,.0085,2),shade,M(x,-.034,-.026+dz,.1,0,0)]);});
  // the thumb: its root in the ball of the hand, its last joint across the second segments of the first two fingers
  parts.push([SK.ball(.022,9,7),shade,M(sx*.034,-.018,.014,0,0,0,[.8,.75,1.1])]);
  parts.push([SK.rbox(.02,.02,.036,.009,2),skin,M(sx*.036,-.03,-.014,0,sx*-.35,0)]);
  parts.push([SK.rbox(.036,.019,.02,.009,2),skin,M(sx*.014,-.04,-.05,0,0,sx*.05)]);
  // the wrist, narrower than the hand, and the forearm to the elbow
  parts.push([SK.cyl(.03,.027,.05,12),metal?cuff:skin,M(0,.0,.06,Math.PI/2,0,0,[1.2,1,.85])]);
  parts.push([SK.cyl(.041,.03,el-.085,12),bare?skin:sleeve,M(0,.0,.085+(el-.085)/2,Math.PI/2,0,0,[1.12,1,.9])]);
  if(!bare)parts.push([SK.torus(.031,.005,5,14),dim(ac.accent,.85),M(0,.0,.088,0,0,0,[1.12,.9,1])]);
  parts.push([SK.ball(.043,10,8),bare?skin:sleeve,M(0,.0,el,0,0,0,[1.1,.95,1])]);
  const geo=_fpMerge(parts),mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
  const g=new THREE.Group();g.add(mesh);g.rotation.order='YXZ';
  const elbow=new THREE.Object3D();elbow.position.set(0,0,el);g.add(elbow);g.userData.elbow=elbow;g.userData.fist=true;g.userData.armCol=bare?skin:sleeve;
  return g;}
// the arm from the shoulder to the fist's elbow, in the forearm's own colour
const FIST_SHOULDER_R=new THREE.Vector3(.3,-.78,-.12),FIST_SHOULDER_L=new THREE.Vector3(-.3,-.78,-.12);
function _fistBridge(shoulder,fist){const b=buildArmBridge();b.userData.shoulder=shoulder;b.userData.wristHand=fist.userData.elbow;
  b.traverse(o=>{if(o.isMesh)o.material.color.setHex(fist.userData.armCol);});return b;}
// the right fist's poses, [x,y,z, pitch,yaw,roll] (YXZ): pitch raises the forearm under the fist, roll turns the palm in.
// The left mirrors them. rest: low in the corners, thumbs up; jab: out at the middle of the view, palm down; guard: both
// fists before the face; cock: the power punch's draw, back by the shoulder.
const FIST_POSE={rest:[.18,-.215,-.48,.85,.2,-.45],jab:[.035,-.13,-.74,.1,.02,0],guard:[.09,-.075,-.4,1.3,.18,-.4],cock:[.24,-.19,-.36,1,.3,-.55],
  press:[.15,-.24,-.62,.05,.05,-.1], /* S1401 — the mantle's: low before you, palm down on the ledge (vmMantle) */
  rein:[.085,-.2,-.52,.6,.12,-.25]}; /* S3006 — in the saddle: both fists low before you and close together, knuckles forward, at the reins */
function vmFistPose(gb,pb,sway,bob){
  const u=vmSword.userData,fL=u.fistL,SP=ANIM_PARAMS.swing,R=FIST_POSE;
  const ease=t=>(1-Math.cos(Math.max(0,Math.min(1,t))*Math.PI))/2,mix=(A,B,t)=>A.map((v,i)=>v+(B[i]-v)*t);
  // the jab: a short draw, out to full reach as the strike lands (impactPoint), held a beat, and back
  const p=u.swingMax>0?1-swingT/u.swingMax:0,ip=Math.max(.2,Math.min(.8,SP.impactPoint||.5)),a=ip*.35;let e=0;
  if(p>0)e=p<a?-.25*ease(p/a):p<ip?-.25+1.25*ease((p-a)/(ip-a)):p<ip+.1?1:1-ease((p-ip-.1)/(.9-ip));
  const rn=fpReinK();let r=mix(mix(mix(R.rest,R.rein,rn),R.guard,gb),R.cock,pb);
  r=e>=0?mix(r,R.jab,e):mix(r,R.cock,-e);
  if(u.swingIsPower&&e>0){r[1]+=.02*e;r[2]-=.07*e;}
  vmSword.position.set(r[0]+sway,r[1]+bob,r[2]);vmSword.rotation.set(r[3],r[4],r[5]);
  if(fL){const l=mix(mix(R.rest,R.rein,rn),R.guard,gb);fL.position.set(-l[0]+sway,l[1]+bob,l[2]);fL.rotation.set(l[3],-l[4],-l[5]);}}
/* S3006 — in the saddle the first-person hand is empty, as third person's is (S2994's tpRideSlung): the weapon goes down to where it is
   worn by S2466's sheathe, the fists come up to the reins (FIST_POSE.rein), and on the ground the weapon comes up again by the draw. A look
   only: 74-strikes.js's SHEATHED is not touched. fpRideTick (called by tpUpdate each frame) rebuilds the view when the saddle's state turns;
   buildViewmodel builds the empty hand while it holds. FP_RIDE.k eases the fists to the reins over the 0.6 s up */
const FP_RIDE={s:false,in:false,k:0,t:null};
function fpRideSlung(){return typeof tpRideSlung==='function'&&tpRideSlung()&&!(typeof SHEATHED!=='undefined'&&SHEATHED);}
function fpRideTick(){const s=fpRideSlung();if(s===FP_RIDE.s)return;FP_RIDE.s=s;if(typeof sheathView==='function')sheathView();else buildViewmodel();}
function fpReinK(){const on=typeof mountRiding==='function'&&mountRiding(),now=performance.now()/1000,dt=FP_RIDE.t==null?0:Math.min(.1,Math.max(0,now-FP_RIDE.t));FP_RIDE.t=now;
  FP_RIDE.k=on?Math.min(1,FP_RIDE.k+dt/.6):Math.max(0,FP_RIDE.k-dt/.4);return FP_RIDE.k*FP_RIDE.k*(3-2*FP_RIDE.k);}
// S1401 — the mantle's pull in first person (S1385): empty-handed, both fists come down onto the ledge before you, palms flat
// (FIST_POSE.press), and sink below the view as the pull lifts you past them; a held weapon's hand goes to the ledge with it, so
// the weapon drops out of the view's lower edge, lying flat. Both come back as you stand. Laid over the pose the loop set this
// frame; read from MANTLE and the loop's clock, as the pull is (and the third person's, tpMantle).
/* S2719 — with a weapon drawn and nothing in the off hand, the free left hand plants on the ledge too, as the fists' left does and as the
   third person's both wrists do (S2712): a left fist of the body's own (buildFistMesh), up from under the view's edge to the press and
   sunk with the pull, kept in VM_MANTLE_L for the hand it was built beside. A two-hander's lower hand lets go of the haft meanwhile
   (hidden, and the left arm's bridge carried to the planted fist), and takes it again as the pull lets go. */
const VM_MANTLE_L={fl:null,arm:null,sw:null,low:null,wrist:null};
function vmMantleL(on,w,sink){const M=VM_MANTLE_L;
  if(!on||M.sw!==vmSword){if(M.low){M.low.visible=true;if(vmArmL&&M.wrist&&M.fl&&vmArmL.userData.wristHand===M.fl.userData.elbow)vmArmL.userData.wristHand=M.wrist;}M.low=null;M.wrist=null;
    if(M.fl&&(M.sw!==vmSword||!on)){M.fl.visible=false;if(M.arm)M.arm.visible=false;}
    if(M.sw!==vmSword){if(M.fl)VM_SCENE.remove(M.fl);if(M.arm)VM_SCENE.remove(M.arm);M.fl=M.arm=null;M.sw=vmSword;}
    if(!on)return;}
  if(!M.fl){M.fl=buildFistMesh(true);VM_SCENE.add(M.fl);M.arm=_fistBridge(FIST_SHOULDER_L,M.fl);VM_SCENE.add(M.arm);}
  const P=FIST_POSE.press,fl=M.fl,mix=(o,v)=>o+(v-o)*w;fl.visible=true;
  fl.position.set(mix(-.22,-P[0]),mix(-.62,P[1]-sink),mix(-.5,P[2]));fl.rotation.set(mix(1,P[3]),mix(-.2,-P[4]),mix(.45,-P[5]));
  fl.updateMatrixWorld(true);
  const low=vmSword.userData.handLow;
  if(low&&vmArmL){if(!M.low){M.low=low;M.wrist=vmArmL.userData.wristHand;}low.visible=false;vmArmL.userData.wristHand=fl.userData.elbow;M.arm.visible=false;}
  else _updateArmBridge(M.arm);}
function vmMantle(){const off=()=>{if(VM_MANTLE_L.fl||VM_MANTLE_L.low)vmMantleL(false);};
  if(!vmSword||typeof MANTLE==='undefined'||MANTLE.t0==null)return off();
  const p=Math.max(0,Math.min(1,(FALL.clock-MANTLE.t0)/MANTLE_DUR)),sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const w=sm(p/.15)*(1-sm((p-.8)/.2));if(w<=0)return off();
  const u=vmSword.userData;
  if(!u.fists&&!EQ.offhand)vmMantleL(true,w,.3*sm((p-.25)/.45));else off();
  if(u.fists){const P=FIST_POSE.press,sink=.3*sm((p-.25)/.45),fL=u.fistL,mix=(o,v)=>o+(v-o)*w;
    vmSword.position.set(mix(vmSword.position.x,P[0]),mix(vmSword.position.y,P[1]-sink),mix(vmSword.position.z,P[2]));
    vmSword.rotation.set(mix(vmSword.rotation.x,P[3]),mix(vmSword.rotation.y,P[4]),mix(vmSword.rotation.z,P[5]));
    if(fL){fL.position.set(mix(fL.position.x,-P[0]),mix(fL.position.y,P[1]-sink),mix(fL.position.z,P[2]));
      fL.rotation.set(mix(fL.rotation.x,P[3]),mix(fL.rotation.y,-P[4]),mix(fL.rotation.z,-P[5]));}
    return;}
  vmSword.position.x+=-.06*w;vmSword.position.y+=-.42*w;vmSword.position.z+=-.1*w;vmSword.rotation.x+=-1.1*w;vmSword.rotation.z+=.35*w;}
// S1594 — the double jump's tuck and the air dash's lean (double-jump-and-dash-build.md, "Bodies"), read off AIRSTEP and AIRDASH
// (10-player.js) and the clock; a look only, both views. The step is seen as AIRSTEP.used coming on (set the frame it fires, cleared on
// landing): the tuck comes up in 0.1 s, holds to 0.3 and lets go by 0.6, near the step's top. The dash leans while AIRDASH.t0 is set,
// in over 0.06 s and out over AIR_POSE.out after it. f and s are the dash's line along your facing and to your right, read each frame,
// since you may turn while it carries you. Both are 0 on the ground.
const AIR_POSE={seen:false,stepAt:-9,t0:null,endAt:-9,dx:0,dz:0,out:.18};
function airPose(t){const A=AIR_POSE,sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  if(typeof AIRSTEP==='undefined'||typeof AIRDASH==='undefined')return {tuck:0,lean:0,f:0,s:0};
  if(AIRSTEP.used&&!A.seen)A.stepAt=t;A.seen=AIRSTEP.used;
  if(AIRDASH.t0!=null){if(A.t0!==AIRDASH.t0){A.t0=AIRDASH.t0;A.dx=AIRDASH.dx;A.dz=AIRDASH.dz;}}else if(A.t0!=null){A.t0=null;A.endAt=t;}
  if(onGround)return {tuck:0,lean:0,f:0,s:0};
  const d=t-A.stepAt,tuck=sm(d/.1)*(1-sm((d-.3)/.3)),lean=A.t0!=null?sm((t-A.t0)/.06):1-sm((t-A.endAt)/A.out);
  return {tuck,lean,f:A.dx*fwdX+A.dz*fwdZ,s:A.dx*rgtX+A.dz*rgtZ};}
// first person: the hands dip with the tuck, and through the dash drop a little, come back toward you and roll against its line
const FP_AIR={dip:.07,drop:.04,back:.05,roll:.25};
function vmAirDip(){if(!vmSword)return;const P=airPose(performance.now()/1000),ln=P.lean,tk=P.tuck*(1-ln);if(tk<=0&&ln<=0)return;
  const dy=-FP_AIR.dip*tk-FP_AIR.drop*ln,dz=FP_AIR.back*ln,fL=vmSword.userData.fistL;
  vmSword.position.y+=dy;vmSword.position.z+=dz;vmSword.rotation.z+=FP_AIR.roll*P.s*ln;if(fL){fL.position.y+=dy;fL.position.z+=dz;}}
// S2466 — the draw and the sheathe in first person (the bodies' owed note since S2451: the view swapped in one frame). A look only: the
// swing, the draw cut and the sheath's state are 74-strikes.js's and do not wait for it. When SHEATHED turns, buildViewmodel keeps what it
// was showing (the weapon and its arm, or the fists) as a ghost, which goes down to where the weapon is worn over FP_DRAW.out; the new view
// comes up from there over FP_DRAW.in, starting halfway through the ghost's going. Where it is worn is third person's own rule
// (tpSheathAt): a blade or a wand from the left hip, crossing the body; an axe or a mace from the belt, head up; anything longer from over
// the right shoulder, coming down. The fists come up from under the view. A swing begun in the draw ends it at once (the draw cut is the
// swing). Offsets are [x, y, z, rx, ry, rz] from the pose the loop sets, at the far end of the way; read off the page's clock (FP_DRAW.now,
// when a check sets it, in seconds).
const FP_DRAW={out:.2,in:.36,now:null,t0:null,sh:null,from:null,to:null,ghost:null,gArm:null,gL:null,gP:null,gR:null,gLP:null};
const FP_DRAW_AT={hip:[-.46,-.5,.12,-1.25,.5,.95],belt:[-.4,-.52,.1,-.7,.3,.6],back:[.12,.62,.38,1.15,-.2,-.55],fists:[0,-.5,.12,.6,0,0]};
function fpDrawAt(){const k=vmSword&&vmSword.userData.kit,u=vmSword&&vmSword.userData;if(!vmSword||u.fists)return FP_DRAW_AT.fists;
  let a='hip';try{if(k&&typeof tpSheathAt==='function')a=tpSheathAt(k,EQ.weapon);}catch(e){}return FP_DRAW_AT[a]||FP_DRAW_AT.hip;}
function fpDrawNow(){return FP_DRAW.now?FP_DRAW.now():performance.now()/1000;}
function fpDrawDrop(){const D=FP_DRAW;for(const o of [D.ghost,D.gArm,D.gL])if(o&&o.parent)o.parent.remove(o);D.ghost=D.gArm=D.gL=null;}
function fpDrawSeen(){const D=FP_DRAW,sh=typeof SHEATHED!=='undefined'&&!!SHEATHED||FP_RIDE.in,was=D.sh;D.sh=sh; /* S3006 — the saddle's slung weapon goes and comes as a sheathe and a draw */
  if(was===null||was===sh||!started||!vmSword||typeof thirdPerson!=='undefined'&&thirdPerson){return;}
  fpDrawDrop();D.to=fpDrawAt();D.ghost=vmSword;D.gL=vmSword.userData.fistL||null;D.gArm=vmArmR;D.gP=vmSword.position.clone();D.gR=vmSword.rotation.clone();
  D.gLP=D.gL?D.gL.position.clone():null;vmSword=null;vmArmR=null;D.t0=fpDrawNow();D.from=null;}
function vmDraw(){const D=FP_DRAW;if(D.t0==null)return;
  if(typeof SWING!=='undefined'&&SWING||typeof thirdPerson!=='undefined'&&thirdPerson){fpDrawDrop();D.t0=null;return;}
  const t=fpDrawNow()-D.t0,sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},ez=x=>{x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3);};
  if(D.ghost){const p=t/D.out;if(p>=1)fpDrawDrop();else{const w=sm(p),A=D.to,G=D.ghost;
    G.position.set(D.gP.x+A[0]*w,D.gP.y+A[1]*w,D.gP.z+A[2]*w);G.rotation.set(D.gR.x+A[3]*w,D.gR.y+A[4]*w,D.gR.z+A[5]*w);
    if(D.gL&&D.gLP)D.gL.position.set(D.gLP.x,D.gLP.y+A[1]*w,D.gLP.z+A[2]*w);G.updateMatrixWorld(true);_updateArmBridge(D.gArm);}}
  if(!vmSword)return;if(!D.from)D.from=fpDrawAt();
  const q=(t-D.out*.5)/D.in;if(q>=1&&!D.ghost){D.t0=null;return;}
  const w=1-ez(q),A=D.from,fL=vmSword.userData.fistL;
  vmSword.position.x+=A[0]*w;vmSword.position.y+=A[1]*w;vmSword.position.z+=A[2]*w;
  vmSword.rotation.x+=A[3]*w;vmSword.rotation.y+=A[4]*w;vmSword.rotation.z+=A[5]*w;
  if(fL){fL.position.y+=A[1]*w;fL.position.z+=A[2]*w;}}
const FP_LEVEL={spear:1.15,crossbow:1.5,rod:.96}; /* S2224 — the rod held out at 35° over the water (54-thirdperson.js's rodTick turns it through the cast) */
// S1476 — the crossbow's 2.0 s span drawn (XBOW, #745 2 A): the prod tipped up toward you and the bow drawn in (0–0.35 s), so the
// string is in view as it is hauled back to the nut (0.35–1.45), the bolt laid in the groove (1.55), the bow let back down level
// (1.6–2.0). Spanned: the string on the nut and the bolt in place until the shot lets the string fly home (spanT back to 0). d is
// the tip (FP_SPAN.dip, negative: up), f how far the string is back
function xbowSpanPose(){const t=typeof XBOW!=='undefined'&&EQ.weapon&&XBOW.w===EQ.weapon?XBOW.spanT:0;
  if(t>=XBOW_SPAN_S)return {d:0,f:1,bolt:true};const e=x=>(1-Math.cos(Math.max(0,Math.min(1,x))*Math.PI))/2;
  return {d:t<.35?e(t/.35):t<1.6?1:1-e((t-1.6)/.4),f:e((t-.35)/1.1),bolt:t>=1.55};}
const FP_SPAN={dip:-.35,drop:.03,back:.06};
function vmXbowSpan(){const pv=vmSword&&vmSword.userData.level,k=vmSword&&vmSword.userData.kit;if(!pv||!k||!k.userData.xbow)return;
  const S=xbowSpanPose();pv.rotation.x=-FP_LEVEL.crossbow-FP_SPAN.dip*S.d;vmSword.position.y-=FP_SPAN.drop*S.d;vmSword.position.z+=FP_SPAN.back*S.d;
  xbowRigSet(k.userData.xbow,S.f,S.bolt);}
// S1465 — your spear's blow is a thrust (#745 1 A: 2.4 m in a 40° line), not the blade's slash it played: the swing's own phases
// (ANIM_PARAMS.swing's antEnd, sweepEnd, holdEnd), drawn back along the shaft in the anticipation, driven out along it in the sweep,
// held, and eased home, with no roll and no pitch, so the head keeps its line. Returned as the offset the loop adds to the view model
const FP_THRUST={back:.14,out:.42,pow:1.35};
function fpThrust(p,pow,S){const e=t=>(1-Math.cos(t*Math.PI))/2,out=FP_THRUST.out*(pow?FP_THRUST.pow:1),bk=-FP_THRUST.back;
  const a=p<S.antEnd?bk*e(p/S.antEnd):p<S.sweepEnd?bk+(out-bk)*e((p-S.antEnd)/(S.sweepEnd-S.antEnd)):p<S.holdEnd?out:out*(1-e((p-S.holdEnd)/(1-S.holdEnd)));
  const L=FP_LEVEL.spear,d=new THREE.Vector3(0,Math.cos(L),-Math.sin(L)).applyEuler(vmSword.rotation);return d.multiplyScalar(a);}
// S2118 — a sword by its make (the builder's, drawn in true metres) is shown in first person at the old sword's length, the length the
// view model's hands, swing and camera were laid out for: a 0.92 m blade there ran off the top of the frame
let _fpSwordH=0;
function fpSwordFit(k){const w=k.children[0];if(!w)return;const h=o=>{const b=new THREE.Box3().setFromObject(o);return b.max.y-b.min.y;};
  if(!_fpSwordH)_fpSwordH=h(buildWeapon('sword'));const s=_fpSwordH/Math.max(.1,h(w));w.scale.multiplyScalar(s);}
function buildViewmodel(){
  if(EQ.weapon&&fpRideSlung()){const w=EQ.weapon;EQ.weapon=null;FP_RIDE.in=true;try{return buildViewmodel();}finally{EQ.weapon=w;FP_RIDE.in=false;}} /* S3006 — the hands at the reins in the saddle */
  if(typeof workShown==='function'){const t=workShown();if(t&&EQ.weapon!==(t.bare?null:t))return workWield(buildViewmodel);} /* S2225 — the net's bare hands: the hand empty is already its own */ /* S1520 — the pick or the hatchet while you work (54-thirdperson.js) */
  fpDrawSeen(); /* S2466 — a draw or a sheathe keeps the hand it leaves as the ghost that goes (vmDraw) */
  if(vmSword){if(vmSword.userData.fistL)VM_SCENE.remove(vmSword.userData.fistL);VM_SCENE.remove(vmSword);vmSword=null;}
  vmGlow=null;vmEnchantLight=null;
  // v70.2 — clear the weapon arm bridge; rebuilt at the end with the new hand.
  if(vmArmR){ VM_SCENE.remove(vmArmR); vmArmR=null; }
  const w=EQ.weapon;
  // S396 — an empty hand is the fists: the right is the view model the swing drives, the left buildShieldViewmodel's
  if(!w){ if(vmArmL){VM_SCENE.remove(vmArmL);vmArmL=null;}
    const f=buildFistMesh(false);f.userData.fists=true;vmSword=f;VM_SCENE.add(f);
    vmArmR=_fistBridge(FIST_SHOULDER_R,f);VM_SCENE.add(vmArmR);vmFistPose(0,0,0,0);
    if(typeof buildShieldViewmodel==='function') buildShieldViewmodel();
    return; }

  // Resolve material colours — from new item system or legacy name matching
  let bladeCol=0x8a7060,guardCol=0x6a5040,matGlow=null;
  if(w.matCol){bladeCol=w.matCol;guardCol=w.matGuard||w.matCol;matGlow=w.matGlow;}
  else{
    // Legacy fallback for old named items
    const legacyMap={Rusty:[0x8a7060,0x6a5040],Iron:[0xa8b0b8,0x787880],
      Short:[0xc0c8d0,0x909098],Battle:[0xb0a890,0x807060],Steel:[0xdde8ec,0xa0b0b8],
      Enchant:[0x88aaff,0x5566cc],Mystic:[0xcc88ff,0x8844cc],Legendary:[0xffdd44,0xcc8800]};
    for(const[k,v] of Object.entries(legacyMap)){if(w.name.includes(k)){bladeCol=v[0];guardCol=v[1];break;}}
  }

  // Enchantment glow overrides material glow
  const enchCol=w.enchant?w.enchant.col:null;
  const glowCol=enchCol||matGlow;

  const bladeMat=new THREE.MeshLambertMaterial({color:bladeCol});
  const guardMat=new THREE.MeshLambertMaterial({color:guardCol});
  const handleMat=new THREE.MeshLambertMaterial({color:0x4a2808});
  const g=new THREE.Group();
  const shape=w.weaponShape||'sword';

  // v61ad: bespoke viewmodel for The Forge-Man's Hammer — Bram's last work.
  // Smith's-hammer silhouette (not war-mace): rectangular iron head + back
  // wedge + dark-wood haft + brass band/pommel + leather-wrapped grip + subtle
  // ember emissive on the striking face + stamped forge-man's mark. Gated by
  // name so shop maces render unchanged. All positions local to the group (g)
  // which is repositioned/rotated at the end like any other viewmodel.
  if(w.name==="The Forge-Man's Hammer"){
    const ironMat     = new THREE.MeshLambertMaterial({color:0x3a3a3c});        // Darkened iron head
    const darkWoodMat = new THREE.MeshLambertMaterial({color:0x2a1a0c});        // Polished dark wood haft
    const brassMat    = new THREE.MeshLambertMaterial({color:0x8a6a28});        // Brass band + pommel cap
    const leatherMat  = new THREE.MeshLambertMaterial({color:0x2a1810});        // Dark leather grip wrap
    const rivetMat    = new THREE.MeshLambertMaterial({color:0x5a5048});        // Iron rivet
    // Ember glow on striking face — MeshLambertMaterial supports emissive; keep
    // intensity low so it reads as "residual forge warmth" not "magic weapon".
    const strikeMat   = new THREE.MeshLambertMaterial({
      color:0x3a3a3c, emissive:0x3a1a08, emissiveIntensity:0.30,
    });
    const markMat     = new THREE.MeshLambertMaterial({color:0x1a1a1c});        // Stamped mark (recessed)

    // ── Haft ──────────────────────────────────────────────────────────────
    // A touch longer and thicker than a shop mace — reads as smith's tool.
    const haft=new THREE.Mesh(new THREE.BoxGeometry(.028,.34,.028),darkWoodMat);
    haft.position.y=.04;
    g.add(haft);

    // ── Leather grip wrap ─────────────────────────────────────────────────
    // Four stacked bands at the bottom third of the haft — the player's hand.
    // Slight z-offset to raise above the haft surface (anti-z-fighting).
    for(let bi=0; bi<4; bi++){
      const band=new THREE.Mesh(new THREE.BoxGeometry(.033,.018,.033),leatherMat);
      band.position.y = -.11 + bi*0.025;
      g.add(band);
    }
    // Rivet where the wrap terminates (bottom of wrap)
    const rivet=new THREE.Mesh(new THREE.SphereGeometry(.006,5,4),rivetMat);
    rivet.position.set(.017,-.115,0);
    g.add(rivet);

    // ── Brass band at head-to-haft joint ──────────────────────────────────
    const bandHead=new THREE.Mesh(new THREE.BoxGeometry(.040,.018,.040),brassMat);
    bandHead.position.y=.22;
    g.add(bandHead);

    // ── Hammer head — rectangular iron block (smith's profile) ───────────
    // v61ae: head orientation swapped from +X/-X to +Z/-Z.
    // v61al: wrapped in a subgroup + rotated 90° Y — didn't land; the rotation
    //   put strike face along g-local +X, which is to the player's right, not
    //   forward toward enemies.
    // v61am: correct orientation. g-local -Z maps to world -Z (mostly) which
    //   is "forward into the scene" from the camera's POV. Strike face at
    //   z=-0.051 has its wide-face normal along -Z, so it faces forward
    //   toward enemies — what the player expects when swinging. Wedge/pein
    //   at +Z faces the player. No subgroup needed; just correct Z signs on
    //   the head pieces.
    const headBody=new THREE.Mesh(new THREE.BoxGeometry(.085,.11,.085),ironMat);
    headBody.position.y=.28;
    g.add(headBody);
    // Striking face — thin front layer with the emissive, faces FORWARD
    // (local -Z = world -Z ≈ toward the scene / away from the player).
    const strikeFace=new THREE.Mesh(new THREE.BoxGeometry(.080,.10,.018),strikeMat);
    strikeFace.position.set(0, .28, -.051);
    g.add(strikeFace);
    // Back wedge — pein, the narrow back-of-hammer. Points +Z (toward the
    // player from the viewmodel position). Tilted for silhouette, not a face.
    const wedge=new THREE.Mesh(new THREE.BoxGeometry(.028,.065,.038),ironMat);
    wedge.position.set(0, .28, .060);
    wedge.rotation.x = Math.PI/6;
    g.add(wedge);
    // Tapered second wedge segment — a real point rather than a box end
    const wedgeTip=new THREE.Mesh(new THREE.BoxGeometry(.018,.045,.018),ironMat);
    wedgeTip.position.set(0, .28, .085);
    g.add(wedgeTip);

    // ── Stamped forge-man's mark — side of the head ─────────────────────
    // v61an: stamped on BOTH lateral faces (+X and -X). The camera only
    // sees one side of the head at a time depending on yaw/walk angle, and
    // with the v61am orientation the strike face points forward (into
    // scene) and the wedge toward the player — so the camera is looking
    // mostly at the +X or -X lateral face depending on which way the
    // viewmodel is tilted. Mirroring the mark makes it visible from either
    // side without having to guess which face the camera will favor.
    const markBorder=new THREE.Mesh(new THREE.BoxGeometry(.005,.020,.020),markMat);
    markBorder.position.set(.044, .295, 0);
    g.add(markBorder);
    const markDot=new THREE.Mesh(new THREE.BoxGeometry(.007,.006,.006),brassMat);
    markDot.position.set(.046, .295, 0);
    g.add(markDot);
    // Mirror on -X side
    const markBorderL=new THREE.Mesh(new THREE.BoxGeometry(.005,.020,.020),markMat);
    markBorderL.position.set(-.044, .295, 0);
    g.add(markBorderL);
    const markDotL=new THREE.Mesh(new THREE.BoxGeometry(.007,.006,.006),brassMat);
    markDotL.position.set(-.046, .295, 0);
    g.add(markDotL);

    // ── Brass pommel cap at the butt of the haft ──────────────────────────
    const pommel=new THREE.Mesh(new THREE.BoxGeometry(.036,.022,.036),brassMat);
    pommel.position.y=-.145;
    g.add(pommel);

    // ── Subtle ember point light near the striking face ──────────────────
    // Forward of the head center (-Z local) so it glows in front of the
    // hammer, matching the strike face direction.
    const emberLight=new THREE.PointLight(0xcc6622, 0.35, 0.6);
    emberLight.position.set(0, .28, -.055);
    g.add(emberLight);
  } else if(shape==='dagger'){
    const blade=new THREE.Mesh(new THREE.BoxGeometry(.025,.28,.018),bladeMat);blade.position.y=.14;g.add(blade);
    const guard=new THREE.Mesh(new THREE.BoxGeometry(.10,.025,.022),guardMat);g.add(guard);
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.022,.14,.018),handleMat);handle.position.y=-.08;g.add(handle);
    const pommel=new THREE.Mesh(new THREE.SphereGeometry(.025,6,5),guardMat);pommel.position.y=-.16;g.add(pommel);
  } else if(shape==='longsword'){
    const blade=new THREE.Mesh(new THREE.BoxGeometry(.028,.56,.014),bladeMat);blade.position.y=.28;g.add(blade);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.014,.08,4),bladeMat);tip.position.y=.6;g.add(tip);
    const guard=new THREE.Mesh(new THREE.BoxGeometry(.16,.03,.022),guardMat);g.add(guard);
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.022,.22,.018),handleMat);handle.position.y=-.13;g.add(handle);
    const pommel=new THREE.Mesh(new THREE.BoxGeometry(.04,.04,.03),guardMat);pommel.position.y=-.25;g.add(pommel);
  } else if(shape==='scimitar'){
    // Curved blade approximated with offset segments
    const bladeMesh=new THREE.Mesh(new THREE.BoxGeometry(.032,.36,.016),bladeMat);bladeMesh.position.set(.025,.18,0);bladeMesh.rotation.z=-.18;g.add(bladeMesh);
    const blade2=new THREE.Mesh(new THREE.BoxGeometry(.028,.2,.014),bladeMat);blade2.position.set(.055,.42,0);blade2.rotation.z=-.32;g.add(blade2);
    const guard=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,.02),guardMat);guard.rotation.z=.15;g.add(guard);
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.022,.16,.018),handleMat);handle.position.y=-.10;g.add(handle);
    const pommel=new THREE.Mesh(new THREE.SphereGeometry(.028,6,5),guardMat);pommel.position.y=-.20;g.add(pommel);
  } else if(shape==='mace'){
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.03,.30,.03),handleMat);handle.position.y=.05;g.add(handle);
    const head=new THREE.Mesh(new THREE.CylinderGeometry(.06,.05,.14,8),bladeMat);head.position.y=.28;g.add(head);
    // Flanges
    for(let f=0;f<6;f++){const ang=f/6*Math.PI*2;const fl=new THREE.Mesh(new THREE.BoxGeometry(.035,.12,.012),guardMat);fl.position.set(Math.cos(ang)*.055,.28,Math.sin(ang)*.055);fl.rotation.y=ang;g.add(fl);}
    const pommel=new THREE.Mesh(new THREE.SphereGeometry(.025,6,5),guardMat);pommel.position.y=-.12;g.add(pommel);
  } else if(shape==='flail'){
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.028,.24,.028),handleMat);handle.position.y=.02;g.add(handle);
    // Chain links
    for(let c=0;c<4;c++){const link=new THREE.Mesh(new THREE.TorusGeometry(.02,.006,4,8),guardMat);link.position.y=.22+c*.045;link.rotation.x=c%2===0?0:Math.PI/2;g.add(link);}
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.055,8,7),bladeMat);ball.position.y=.42;g.add(ball);
    // Spikes on ball
    for(let s=0;s<6;s++){const ang=s/6*Math.PI*2;const sp=new THREE.Mesh(new THREE.ConeGeometry(.010,.045,4),guardMat);sp.position.set(Math.cos(ang)*.055,.42,Math.sin(ang)*.055);sp.rotation.z=ang+Math.PI/2;g.add(sp);}
    const pommel=new THREE.Mesh(new THREE.SphereGeometry(.022,6,5),guardMat);pommel.position.y=-.12;g.add(pommel);
  } else if(shape==='staff'){
    // v61ea: staff shape — long handle topped with a small orb at the head.
    // The orb provides a "channeling" silhouette appropriate for spell-coded
    // weapons (Wooden Staff carries spellPower:1.05). A bound copper band sits
    // just under the orb as a visual termination of the haft. Pommel at the
    // butt is small — staffs are top-weighted, not balanced like swords.
    // Total length is greater than other 1H weapons (longsword-class), so the
    // tip Y entry below is bumped accordingly.
    const haft=new THREE.Mesh(new THREE.BoxGeometry(.024,.62,.024),handleMat);haft.position.y=.10;g.add(haft);
    // Copper band at the head — wraps the haft just under the orb
    const band=new THREE.Mesh(new THREE.BoxGeometry(.030,.020,.030),guardMat);band.position.y=.38;g.add(band);
    // Orb head — the channeling stone. Slightly emissive so it reads as
    // active even without an enchantment glow on top.
    const orbMat=new THREE.MeshLambertMaterial({color:bladeCol,emissive:bladeCol,emissiveIntensity:0.18});
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.038,10,8),orbMat);orb.position.y=.43;g.add(orb);
    // Small pommel at the butt
    const pommel=new THREE.Mesh(new THREE.SphereGeometry(.020,5,4),guardMat);pommel.position.y=-.22;g.add(pommel);
  } else if(shape==='bow'){
    // v64 — Bow viewmodel. Rendered as a vertical bow gripped in the right
    // hand, slightly angled toward the player's left so it's visible past
    // the camera-edge offset. Two curved limbs (top + bottom), a riser at
    // grip height, and a bowstring drawn between the tips. The string is a
    // separate group element (limbs.bowString) so the draw-anim tick can
    // pull it back along Z over time. The arrow nock will sit at the
    // string's draw position when _bowDrawing is true (built dynamically).
    //
    // Materials: bladeCol = limb wood/horn color (tier-driven), guardCol =
    // riser color (darker accent), handleMat = grip wrap.
    const limbMat = new THREE.MeshLambertMaterial({color:bladeCol});
    const riserMat = new THREE.MeshLambertMaterial({color:guardCol});
    const stringMat = new THREE.MeshBasicMaterial({color:0xeeeeee});
    // ── Upper limb ──
    const upperLimb = new THREE.Mesh(new THREE.BoxGeometry(.022, .32, .020), limbMat);
    upperLimb.position.set(0, .22, 0);
    upperLimb.rotation.z = -.08;  // very slight curve cue
    g.add(upperLimb);
    // ── Upper tip wedge ──
    const upperTip = new THREE.Mesh(new THREE.ConeGeometry(.010, .04, 4), limbMat);
    upperTip.position.set(.012, .40, 0);
    g.add(upperTip);
    // ── Lower limb ──
    const lowerLimb = new THREE.Mesh(new THREE.BoxGeometry(.022, .32, .020), limbMat);
    lowerLimb.position.set(0, -.22, 0);
    lowerLimb.rotation.z = .08;
    g.add(lowerLimb);
    // ── Lower tip wedge ──
    const lowerTip = new THREE.Mesh(new THREE.ConeGeometry(.010, .04, 4), limbMat);
    lowerTip.position.set(.012, -.40, 0);
    lowerTip.rotation.z = Math.PI;
    g.add(lowerTip);
    // ── Riser (grip section, where the hand wraps) ──
    const riser = new THREE.Mesh(new THREE.BoxGeometry(.030, .14, .026), riserMat);
    riser.position.set(0, 0, 0);
    g.add(riser);
    // ── Leather grip wrap (subtle band on the riser) ──
    const grip = new THREE.Mesh(new THREE.BoxGeometry(.033, .08, .029), handleMat);
    g.add(grip);
    // ── Bowstring (v64.1) ──
    // The string is two diagonal segments anchored at the bow tips that meet
    // at a shared "nock point". At rest the nock point sits in the bow plane
    // and the two segments line up flush, reading as one straight string.
    // When drawn, the nock point translates back along -Z and each segment
    // pivots around its tip end to track the new nock position.
    //
    // Implementation: each segment is a Group whose origin sits at the tip.
    // The actual string box is a child of that group, positioned so its
    // "near end" coincides with the group origin and its length extends
    // toward y=0 (the rest nock position). Rotating the group around X
    // swings the string's far end forward/back in Z exactly as a real string
    // pivots around its tip. Length is recomputed each frame (the draw
    // distance is small in viewmodel space so a stretchy approximation reads
    // fine; if it ever doesn't, swap the box for a per-frame BufferGeometry).
    //
    // The pre-v64.1 implementation used two PARALLEL vertical bars that
    // translated straight back as the string drew. That made the string
    // visually separate from the bow when drawn (the bars slid back as
    // pillars, no connecting horizontal at the nock). Playtest screenshot
    // confirmed: "the bowstring separates completely from the bow." This
    // rebuild is the model fix — string segments now anchor at the tips.
    const stringHalfLen = 0.42;  // rest length of each segment (tip → midline)
    // Upper string segment — group anchored at upper tip (0.012, 0.40, 0)
    const stringTopGroup = new THREE.Group();
    stringTopGroup.position.set(.012, .40, 0);
    const stringTopBox = new THREE.Mesh(
      new THREE.BoxGeometry(.005, stringHalfLen, .005),
      stringMat
    );
    // Position the box so its TOP end is at the group origin (the tip) and
    // extends DOWN toward the midline. That way, rotating the group around
    // X pivots the bottom end (the nock) forward/back in Z without sliding
    // the box's top off the tip.
    stringTopBox.position.y = -stringHalfLen/2;
    stringTopGroup.add(stringTopBox);
    g.add(stringTopGroup);
    // Lower string segment — mirrored geometry
    const stringBotGroup = new THREE.Group();
    stringBotGroup.position.set(.012, -.40, 0);
    const stringBotBox = new THREE.Mesh(
      new THREE.BoxGeometry(.005, stringHalfLen, .005),
      stringMat
    );
    stringBotBox.position.y = stringHalfLen/2;
    stringBotGroup.add(stringBotBox);
    g.add(stringBotGroup);
    // Store refs for the draw-anim tick. The tick rotates these groups on X
    // each frame based on _bowDrawT, computing the angle from the tip to the
    // nock-point Z offset. Stored constants let the tick avoid hardcoding
    // the tip Y and half-length.
    g.userData.bowStringTopGroup = stringTopGroup;
    g.userData.bowStringBotGroup = stringBotGroup;
    g.userData.bowStringHalfLen = stringHalfLen;
    g.userData.bowTipY = .40; // distance from bow center to tip (both sides)
    // ── Arrow nock indicator (visible only while drawing; opacity 0 by default) ──
    // Small horizontal arrow shape pulled back with the string. Tick the
    // opacity in the draw-anim block in render() — invisible at rest.
    const nockArrow = new THREE.Mesh(
      new THREE.BoxGeometry(.006, .006, .26),
      new THREE.MeshBasicMaterial({color:0x886040,transparent:true,opacity:0})
    );
    nockArrow.position.set(.012, 0, 0);
    g.add(nockArrow);
    g.userData.bowNockArrow = nockArrow;
  } else if(shape==='claymore'){
    // v65 — Claymore viewmodel. The signature 2H sword: very long blade,
    // wide cruciform crossguard, ricasso (thicker section above the guard —
    // a real claymore feature where the half-sword grip lands), long two-
    // hand grip, and a wheel pommel. Reads visibly LONGER than longsword.
    const blade=new THREE.Mesh(new THREE.BoxGeometry(.032,.78,.016),bladeMat);blade.position.y=.46;g.add(blade);
    // Tip — tapered cone at the top of the blade
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.016,.10,4),bladeMat);tip.position.y=.90;g.add(tip);
    // Ricasso — wider thicker section just above the crossguard (half-sword grip lands here)
    const ricasso=new THREE.Mesh(new THREE.BoxGeometry(.042,.07,.020),bladeMat);ricasso.position.y=.08;g.add(ricasso);
    // Wide cruciform crossguard — wider than longsword (.16) to match scale
    const guard=new THREE.Mesh(new THREE.BoxGeometry(.22,.034,.024),guardMat);g.add(guard);
    // Subtle guard finials — small wedges at each guard tip
    const guardL=new THREE.Mesh(new THREE.ConeGeometry(.014,.025,4),guardMat);guardL.position.set(-.115,0,0);guardL.rotation.z=Math.PI/2;g.add(guardL);
    const guardR=new THREE.Mesh(new THREE.ConeGeometry(.014,.025,4),guardMat);guardR.position.set( .115,0,0);guardR.rotation.z=-Math.PI/2;g.add(guardR);
    // Long two-hand grip (longer than longsword's .22 → .30)
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.024,.30,.020),handleMat);handle.position.y=-.17;g.add(handle);
    // Mid-grip band — visual divider between the two hands' grip zones
    const gripBand=new THREE.Mesh(new THREE.BoxGeometry(.028,.014,.024),guardMat);gripBand.position.y=-.17;g.add(gripBand);
    // Wheel pommel — flat disc, classic claymore termination
    const pommel=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.022,10),guardMat);pommel.position.y=-.34;pommel.rotation.x=Math.PI/2;g.add(pommel);
  } else if(shape==='greataxe'){
    // v65 — Great Axe viewmodel. Straight haft topped with a chunky single-bit
    // head; reinforcing iron langets running down the haft from the head;
    // tail spike for the back-end. Reads as HEAVY (asymmetric head silhouette).
    const haft=new THREE.Mesh(new THREE.BoxGeometry(.028,.72,.028),handleMat);haft.position.y=.10;g.add(haft);
    // Iron langets — two thin reinforcing strips running down from the head along the haft
    const langetL=new THREE.Mesh(new THREE.BoxGeometry(.006,.18,.030),guardMat);langetL.position.set(-.014,.36,0);g.add(langetL);
    const langetR=new THREE.Mesh(new THREE.BoxGeometry(.006,.18,.030),guardMat);langetR.position.set( .014,.36,0);g.add(langetR);
    // Head — large chunky block, asymmetric to one side (the bit)
    const headBlock=new THREE.Mesh(new THREE.BoxGeometry(.045,.16,.045),bladeMat);headBlock.position.set(0,.46,0);g.add(headBlock);
    // Axe bit — wider than the head block, the cutting edge
    const bit=new THREE.Mesh(new THREE.BoxGeometry(.10,.18,.020),bladeMat);bit.position.set(.054,.46,0);g.add(bit);
    // Bit edge — thin emissive-tinted leading edge for "honed" feel
    const bitEdge=new THREE.Mesh(new THREE.BoxGeometry(.012,.18,.018),bladeMat);bitEdge.position.set(.108,.46,0);g.add(bitEdge);
    // Top spike — small spike at the top of the head, common on poleaxes
    const topSpike=new THREE.Mesh(new THREE.ConeGeometry(.014,.045,4),bladeMat);topSpike.position.set(0,.565,0);g.add(topSpike);
    // Butt spike — tail-end termination
    const buttSpike=new THREE.Mesh(new THREE.ConeGeometry(.014,.045,4),bladeMat);buttSpike.position.y=-.30;buttSpike.rotation.z=Math.PI;g.add(buttSpike);
    // Leather grip wrap at the bottom third (where the lower hand rests)
    for(let bi=0;bi<3;bi++){
      const band=new THREE.Mesh(new THREE.BoxGeometry(.032,.020,.032),handleMat);
      band.position.y=-.18+bi*0.030;g.add(band);
    }
  } else if(shape==='warhammer'){
    // v65 — War Hammer viewmodel. Straight haft, square head with back-pein,
    // langets like the great axe (steel weapon, real reinforcement). Reads
    // BLUNT (rectangular head, no cutting edges). Shorter than the great axe.
    const haft=new THREE.Mesh(new THREE.BoxGeometry(.030,.66,.030),handleMat);haft.position.y=.04;g.add(haft);
    // Iron langets
    const langetL=new THREE.Mesh(new THREE.BoxGeometry(.006,.18,.034),guardMat);langetL.position.set(-.016,.32,0);g.add(langetL);
    const langetR=new THREE.Mesh(new THREE.BoxGeometry(.006,.18,.034),guardMat);langetR.position.set( .016,.32,0);g.add(langetR);
    // Hammer head — rectangular iron block, larger than mace's flanged head
    const headBody=new THREE.Mesh(new THREE.BoxGeometry(.10,.13,.10),bladeMat);headBody.position.y=.40;g.add(headBody);
    // Striking face — slightly proud on the +X side for silhouette
    const strikeFace=new THREE.Mesh(new THREE.BoxGeometry(.022,.115,.090),bladeMat);strikeFace.position.set(.055,.40,0);g.add(strikeFace);
    // Back pein — narrower wedge on the -X side, classic war hammer
    const pein=new THREE.Mesh(new THREE.BoxGeometry(.030,.072,.044),bladeMat);pein.position.set(-.060,.40,0);g.add(pein);
    const peinTip=new THREE.Mesh(new THREE.ConeGeometry(.018,.030,4),bladeMat);peinTip.position.set(-.085,.40,0);peinTip.rotation.z=Math.PI/2;g.add(peinTip);
    // Brass band at the head-to-haft joint
    const bandHead=new THREE.Mesh(new THREE.BoxGeometry(.044,.020,.044),guardMat);bandHead.position.y=.32;g.add(bandHead);
    // Leather grip wrap
    for(let bi=0;bi<3;bi++){
      const band=new THREE.Mesh(new THREE.BoxGeometry(.034,.020,.034),handleMat);
      band.position.y=-.16+bi*0.030;g.add(band);
    }
    // Butt cap
    const butt=new THREE.Mesh(new THREE.BoxGeometry(.036,.020,.036),guardMat);butt.position.y=-.28;g.add(butt);
  } else if(shape==='greatclub'){
    // v65 — Wooden Great Club viewmodel. Visibly WOODEN, not "wooden version
    // of a metal weapon." Thick haft swelling toward the head, rope wraps
    // banding the haft, a few iron studs at the head for emphasis. No metal
    // blade, no shaped head — this is a heavy stick made deadlier with rope
    // and studs. Lore-coherent rural smith's improvisation.
    //
    // The bladeCol from the material tier still affects the wood color
    // (wooden tier → light brown), which is correct.
    const woodLight = new THREE.MeshLambertMaterial({color:bladeCol});
    const woodDark  = new THREE.MeshLambertMaterial({color:guardCol});
    const ropeMat   = new THREE.MeshLambertMaterial({color:0x6a5028});
    const studMat   = new THREE.MeshLambertMaterial({color:0x383028});
    // Lower haft — thinner, where the hand grips
    const lowerHaft=new THREE.Mesh(new THREE.BoxGeometry(.034,.34,.034),woodLight);lowerHaft.position.y=-.08;g.add(lowerHaft);
    // Upper haft — swells toward the head (cylinder, tapered)
    const upperHaft=new THREE.Mesh(new THREE.CylinderGeometry(.050,.034,.30,8),woodLight);upperHaft.position.y=.20;g.add(upperHaft);
    // Head crown — the swollen striking end
    const head=new THREE.Mesh(new THREE.CylinderGeometry(.055,.050,.10,8),woodLight);head.position.y=.40;g.add(head);
    // Rope wraps — three bands around the head zone, anti-split reinforcement
    for(let r=0;r<3;r++){
      const wrap=new THREE.Mesh(new THREE.TorusGeometry(.054,.005,4,10),ropeMat);
      wrap.position.y=.32+r*.045;wrap.rotation.x=Math.PI/2;g.add(wrap);
    }
    // Iron studs — six small studs around the head, hammered in for emphasis
    for(let s=0;s<6;s++){
      const ang=s/6*Math.PI*2;
      const stud=new THREE.Mesh(new THREE.SphereGeometry(.008,4,4),studMat);
      stud.position.set(Math.cos(ang)*.054,.40,Math.sin(ang)*.054);
      g.add(stud);
    }
    // Leather grip wrap at the bottom
    for(let bi=0;bi<3;bi++){
      const band=new THREE.Mesh(new THREE.BoxGeometry(.038,.018,.038),woodDark);
      band.position.y=-.16+bi*0.024;g.add(band);
    }
  } else {
    // Default sword
    const blade=new THREE.Mesh(new THREE.BoxGeometry(.03,.42,.015),bladeMat);blade.position.y=.21;g.add(blade);
    const guard=new THREE.Mesh(new THREE.BoxGeometry(.12,.03,.022),guardMat);g.add(guard);
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.025,.18,.02),handleMat);handle.position.y=-.11;g.add(handle);
    const pommel=new THREE.Mesh(new THREE.BoxGeometry(.04,.04,.03),guardMat);pommel.position.y=-.21;g.add(pommel);
  }

  // Enchantment visual — glow light + emissive particle ring
  if(glowCol){
    vmEnchantLight=new THREE.PointLight(glowCol,.9,1.2);vmEnchantLight.position.set(0,.2,0);g.add(vmEnchantLight);
    // Small orbiting spark meshes for weapon enchants
    if(enchCol){
      for(let p=0;p<3;p++){
        const spark=new THREE.Mesh(new THREE.SphereGeometry(.018,4,4),new THREE.MeshBasicMaterial({color:glowCol}));
        spark.position.set(0,.15+p*.12,0);spark.userData.orbitPhase=p*(Math.PI*2/3);
        g.add(spark);
      }
    }
  } else if(matGlow){
    // Material inherent glow — subtler
    vmEnchantLight=new THREE.PointLight(matGlow,.5,.9);vmEnchantLight.position.set(0,.2,0);g.add(vmEnchantLight);
  }

  // ── Cast orb at weapon tip ──────────────────────────────────────
  // Persists on the weapon; hidden by default (opacity 0). Driven by the castT animation tick.
  // Tip Y is per-shape so the orb sits at the business-end of the weapon.
  const tipY = {sword:0.42, dagger:0.26, longsword:0.62, scimitar:0.48, mace:0.32, flail:0.44, staff:0.46, torch:0.38, bow:0.40, claymore:0.90, greataxe:0.57, warhammer:0.46, greatclub:0.45}[shape] || 0.42;
  const castOrb = new THREE.Mesh(
    new THREE.SphereGeometry(.06,10,10),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0})
  );
  castOrb.position.y = tipY;
  g.add(castOrb);
  const castOrbHalo = new THREE.Mesh(
    new THREE.SphereGeometry(.10,8,8),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:THREE.DoubleSide})
  );
  castOrbHalo.position.y = tipY;
  g.add(castOrbHalo);
  const castOrbLight = new THREE.PointLight(0xffffff, 0, 1.4);
  castOrbLight.position.y = tipY;
  g.add(castOrbLight);
  g.userData.castOrb = castOrb;
  g.userData.castOrbHalo = castOrbHalo;
  g.userData.castOrbLight = castOrbLight;

  // ── v70 — Grip hand(s) ──────────────────────────────────────────────────
  // Per-shape grip Y (where the primary hand clamps the weapon). Parallels the
  // tipY table above. 2H weapons also get a SECOND hand lower on the haft to
  // sell the two-handed identity. Bow's hands sit on the central grip.
  // Per-shape grip Y — the HANDLE centre (well below the guard at y=0 and the
  // blade above it). v70.1: corrected downward; v70 values sat at the guard/
  // blade and read as "holding the blade." Values match each weapon's handle
  // mesh centre from buildViewmodel above.
  const gripY = {sword:-0.11, dagger:-0.08, longsword:-0.13, scimitar:-0.10,
    mace:-0.06, flail:-0.06, staff:-0.10, torch:-0.05, bow:0.0,
    claymore:-0.15, greataxe:-0.13, warhammer:-0.06, greatclub:-0.08}[shape];
  const _gripY = (gripY===undefined) ? -0.11 : gripY;
  const _is2H = !!(w.twoHand);
  const _isBow = shape==='bow';
  // Primary hand. For a bow it grips the riser; for melee it wraps the grip.
  const handMain = buildHandMesh(false, 1.0);
  handMain.position.set(0, _gripY, 0.018);   // slight +Z so the fist sits on the player-facing side of the haft
  g.add(handMain);
  g.userData.handMain = handMain;
  if(_is2H){
    // Second hand: bow → drawing hand near the string (offset toward player and
    // up); other 2H → lower on the haft (off-hand grip below the primary).
    const handLow = buildHandMesh(true, 0.96);
    if(_isBow){
      handLow.position.set(-0.02, _gripY - 0.02, 0.16);  // pulled back toward the string/cheek
    } else {
      handLow.position.set(0, _gripY - 0.16, 0.018);     // lower haft grip
    }
    g.add(handLow);
    g.userData.handLow = handLow;
  }
  // S266 — the weapon kit in first person too (Michael's A on Session 232): every weapon but the Forge-Man's Hammer (its own
  // model) is the kit's, tinted by the item, in the fist at the grip; the box weapon's meshes are hidden, the hands, the
  // enchantment's light and sparks kept. The view scene has nothing for metal to reflect, so the kit's metal is duller here.
  // The bow is not turned as it is in third person (which put the string towards the camera there and away from it here,
  // Michael's "facing backwards"): its belly faces out, and it is the kit's bow without its string, scaled to the view
  // model's (tips at ±.40), so the view model's own string still draws back with the nocked arrow.
  if(w.name!=="The Forge-Man's Hammer"&&typeof buildWeapon==='function'){
    const keep=new Set();[handMain,g.userData.handLow,g.userData.bowStringTopGroup,g.userData.bowStringBotGroup,g.userData.bowNockArrow].forEach(o=>o&&o.traverse(c=>keep.add(c)));
    g.children.forEach(c=>{if(keep.has(c)||c.isLight||c.userData.orbitPhase!==undefined)return;c.traverse(o=>{if(o.isMesh&&!keep.has(o))o.visible=false;});});
    let k;if(_isBow){k=new THREE.Group();const bl=bowLenOf(w),b=buildWeapon((bl>1?w.bowKind:'bow')+'bare',{tint:{wood:tpHex(w.matCol,0x6a4428)}});const S=.40/.34;b.scale.setScalar(S);b.position.set(.012,0,-.025*S);k.add(b);k.userData.kit='bow';
      // S1550 — a longbow's or a war bow's tips are further out (BOW_LEN): the view model's string is hung from them
      if(bl>1){const T=.40*bl,U=g.userData;U.bowTipY=T;for(const [G,sd] of [[U.bowStringTopGroup,1],[U.bowStringBotGroup,-1]])if(G){G.position.y=sd*T;const m=G.children[0];if(m){m.scale.y=bl;m.position.y=-sd*.21*bl;}}}}
    else{k=tpWeapon(w);k.position.y=handMain.position.y;if(/^sword:/.test(k.userData.kit||''))fpSwordFit(k);}
    k.traverse(o=>{if(o.isMesh&&o.material.metalness>.3){o.material=o.material.clone();o.material.metalness=.25;o.material.roughness=.4;}});
    k.userData.fpKit=true;g.add(k);g.userData.kit=k;
  }
  // S1458 — a spear or a crossbow is held pointing ahead, not up as a blade is: the fist, the kit's piece and the crossbow's left hand
  // turn together about the grip (FP_LEVEL, toward −z), so the spear's head and the crossbow's prod stand out before you. The
  // crossbow's left hand is under its fore-stock, a hand's breadth ahead of the right, not lower on a haft
  if(FP_LEVEL[shape]!=null&&g.userData.kit){const pv=new THREE.Group();pv.position.set(0,_gripY,0);pv.rotation.x=-FP_LEVEL[shape];g.add(pv);
    if(shape==='crossbow'&&g.userData.handLow)g.userData.handLow.position.set(0,_gripY+.15,-.004);
    if(shape==='crossbow'){const k=g.userData.kit;k.rotation.y=-Math.PI/2;if(k.children[0])k.children[0].rotation.x=0;}
    for(const o of [handMain,g.userData.handLow,g.userData.kit])if(o){o.position.y-=_gripY;pv.add(o);}
    g.userData.level=pv;}

  // ── v70.2 — Arm bridges ────────────────────────────────────────────────
  // Weapon arm: right shoulder → primary hand. Recreated here (fresh chest
  // colour). The LEFT arm bridge is owned by buildShieldViewmodel (it knows
  // whether the offhand holds a shield/torch, or whether a 2H weapon's second
  // hand needs it). We call it at the end so the left arm reconciles after any
  // weapon change.
  if(vmArmR){ VM_SCENE.remove(vmArmR); vmArmR=null; }
  vmArmR = buildArmBridge();
  vmArmR.userData.shoulder = SHOULDER_R;
  vmArmR.userData.wristHand = handMain.userData.elbow||handMain;     // tracked each frame (S536: the grip's forearm end)
  VM_SCENE.add(vmArmR);
  // v70.1 — Raise 1H melee weapons slightly (feedback: they sat low). 2H and
  // bow keep the original height (they're longer / already framed well).
  const _restY = (_is2H || _isBow) ? -0.28 : -0.22;
  g.position.set(.28, _restY, -.55);
  g.rotation.set(.1,-.15,-.08);
  VM_SCENE.add(g);
  vmSword=g;
  // v70.2 — reconcile the left arm bridge (2H second hand vs offhand) now that
  // vmSword + its handLow exist. Guarded against recursion: buildShieldViewmodel
  // never calls back into buildViewmodel.
  if(typeof buildShieldViewmodel==='function') buildShieldViewmodel();
}

function buildShieldViewmodel(){
  if(vmShield){VM_SCENE.remove(vmShield);vmShield=null;}
  // v61gj-a4 — Clear any pending shield-impact state when the viewmodel is rebuilt.
  // This is the canonical "fresh base pose" moment — fires on load, equip change,
  // unequip, and initial spawn. Pre-a4, a save taken mid-impact (or one carrying
  // accumulated drift from the a2 bug) would resume with non-zero impact deltas
  // still active, undoing the rebuild on the next render frame. Belt-and-suspenders
  // with the position.z/rotation.z lerp — together they guarantee a clean reset
  // path even for problem saves from earlier builds.
  shieldImpactX = shieldImpactZ = shieldImpactRot = 0;
  shieldImpactT = shieldImpactMax = 0;
  // Remove any existing player torch light from all scenes
  if(window._playerTorchLight){
    [owScene,forestScene,ironhavenScene,dScene].forEach(sc=>{if(sc)try{sc.remove(window._playerTorchLight);}catch(e){}});
    window._playerTorchLight=null;
  }
  const sh=EQ.offhand;
  // v70.2 — buildShieldViewmodel owns the LEFT arm bridge. Clear it, then:
  //   - offhand present → bridge to the shield/torch hand (built below)
  //   - no offhand but a 2H weapon equipped → bridge to the weapon's 2nd hand
  //   - otherwise (1H, empty offhand) → no left arm (nothing in that hand)
  if(vmArmL){ VM_SCENE.remove(vmArmL); vmArmL=null; }
  if(vmSword&&vmSword.userData.fistL){VM_SCENE.remove(vmSword.userData.fistL);vmSword.userData.fistL=null;}
  if(!sh){
    /* S3017 — the weapon the view shows, not the one equipped: in the saddle (S3006) or a sheathe the right hand is the fists while EQ.weapon
       still holds the slung blade, and a call made alone (fpHBCheck, a glove or an off hand changed) took the left fist away for good */
    const _w = vmSword&&vmSword.userData.fists ? null : EQ.weapon;
    // S396 — the empty off hand beside the fists is the left fist, in its guard
    if(!_w&&vmSword&&vmSword.userData.fists){const fl=buildFistMesh(true);VM_SCENE.add(fl);vmSword.userData.fistL=fl;
      vmArmL=_fistBridge(FIST_SHOULDER_L,fl);VM_SCENE.add(vmArmL);vmFistPose(0,0,0,0);return;}
    if(_w && _w.twoHand && vmSword && vmSword.userData.handLow){
      vmArmL = buildArmBridge();
      vmArmL.userData.shoulder = SHOULDER_L;
      vmArmL.userData.wristHand = vmSword.userData.handLow.userData.elbow||vmSword.userData.handLow;
      VM_SCENE.add(vmArmL);
    }
    return;
  }

  if(sh.torchType==='torch'){
    // ── Torch viewmodel ───────────────────────────────────────
    const g=new THREE.Group();
    const stickMat=new THREE.MeshLambertMaterial({color:0x6a3e12});
    const emberMat=new THREE.MeshBasicMaterial({color:0xff9922});
    const ironMat=new THREE.MeshLambertMaterial({color:0x383028});
    // Handle: long wooden cylinder
    const handle=new THREE.Mesh(new THREE.CylinderGeometry(.028,.034,.55,6),stickMat);
    handle.position.set(0,0,0);
    g.add(handle);
    // Wrap bands
    [-.18,-.06,.06].forEach(oy=>{
      const band=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.03,6),ironMat);
      band.position.y=oy;g.add(band);
    });
    // Ember head at top
    const ember=new THREE.Mesh(new THREE.SphereGeometry(.055,6,5),emberMat);
    ember.position.y=.30;g.add(ember);
    // Glow cone above ember (widening upward — flame shape)
    const flameMat=new THREE.MeshBasicMaterial({color:0xff6600,transparent:true,opacity:.55});
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.04,.14,5),flameMat);
    flame.position.y=.40;g.add(flame);
    // Small glow light on viewmodel (cosmetic only)
    const vmGl=new THREE.PointLight(0xff8833,.8,.8);vmGl.position.y=.35;g.add(vmGl);
    // v70 — left hand gripping the torch handle (low on the shaft).
    const torchHand=buildHandMesh(true,1.0);
    torchHand.position.set(0,-.04,.02);
    g.add(torchHand);
    g.userData.handMain=torchHand;
    vmArmL=buildArmBridge();vmArmL.userData.shoulder=SHOULDER_L;vmArmL.userData.wristHand=torchHand.userData.elbow;VM_SCENE.add(vmArmL); /* S536 */
    // Position: held in left hand, angled slightly upward
    g.position.set(-.28,-.26,-.50);
    g.rotation.set(-.25,-.15,.08);
    VM_SCENE.add(g);vmShield=g;

    // ── World torch light: follows player position each frame ─
    const tl=new THREE.PointLight(0xff9944,2.8,11);
    window._playerTorchLight=tl;
    // Will be added to the active scene in the game loop

  } else if(sh.shieldType==='shield'){
    // Use item material colour if available, otherwise legacy name match
    const col=sh.matCol||(sh.name.includes('Tower')?0x6070a0:sh.name.includes('Steel')?0x8090a8:0x8a6030);
    const rimCol=sh.matGuard||(sh.name.includes('Tower')?0x4a5878:sh.name.includes('Steel')?0x606878:0x6a4a18);
    const g=new THREE.Group();
    // S528 — the kit's shield, as your body carries it in third person (S227/S231): round for a buckler or round shield, the tower,
    // or the kite, the face the item's material and the rim and boss its guard (Michael, the inspector: "This looks like the legacy
    // shield still / does not match with the 3 shield types we have"). The kit is drawn at a person's scale facing +x: turned to
    // face away from you, sized to the old face's height (a buckler smaller, a tower taller) and centred where the box was.
    const nm=sh.name||'',big=/tower|kite/i.test(nm),round=/buckler|round/i.test(nm),kk=round?'round':big&&!/kite/i.test(nm)?'tower':'kite';
    const fc=typeof tpHex==='function'?tpHex(sh.matCol,col):col,rc=typeof tpHex==='function'?tpHex(sh.matGuard,0x4a3418):rimCol; /* the third person's own colour reading */
    const k=buildWeapon(kk,{tint:{face:fc,guard:rc,metal:rc}});k.rotation.y=Math.PI/2;k.updateMatrixWorld(true);
    {const bb=new THREE.Box3().setFromObject(k),hgt=(bb.max.y-bb.min.y)||1;k.scale.setScalar((round&&/buckler/i.test(nm)?.4:kk==='tower'?.62:.5)/hgt);
      k.updateMatrixWorld(true);bb.setFromObject(k);const ctr=bb.getCenter(new THREE.Vector3());k.position.sub(ctr);}
    g.add(k);g.userData.kit=kk;
    if(sh.matGlow||sh.enchant){
      const gc=sh.enchant?sh.enchant.col:sh.matGlow;
      if(gc){const gl=new THREE.PointLight(gc,.7,1.0);gl.position.set(0,0,.08);g.add(gl);}
    }
    // v70 — left hand gripping the shield from behind (player side). v70.1:
    // dropped the full Math.PI flip (it sent the arm pointing up/forward);
    // instead the hand sits behind the face with the arm trailing down to the
    // body via buildHandMesh's own arm bend. Pushed below centre where a
    // forearm strap sits.
    const shieldHand=buildHandMesh(true,1.0);
    shieldHand.position.set(.05,-.08,.05); /* S536 — the fists' hand on the strap, behind the face */
    g.add(shieldHand);
    g.userData.handMain=shieldHand;
    vmArmL=buildArmBridge();vmArmL.userData.shoulder=SHOULDER_L;vmArmL.userData.wristHand=shieldHand.userData.elbow;VM_SCENE.add(vmArmL); /* S536 */
    g.position.set(-.28,-.32,-.55);g.rotation.set(.1,-.5,.08);
    VM_SCENE.add(g);vmShield=g;
  } else if(typeof implementOf==='function'&&(implementOf(sh)==='orb'||implementOf(sh)==='tome')){
    // S1862 — the orb and the tome in the left hand (#1111 B, the hold), the kit's piece in its island's make (implKind) at its true size:
    // the orb gripped below the glass, the tome held upright by its spine, its emblemed cover inward. The piece and the hand sit in a pose
    // group (userData.pose) that vmImplPose turns each frame: the orb raised, keeping a word, or let go; the tome lifted to be read
    const tome=implementOf(sh)==='tome',g=new THREE.Group(),p=new THREE.Group();g.add(p);
    const k=buildWeapon(implKind(sh));if(!tome)implGlowOwn(k);
    k.traverse(o=>{if(o.isMesh&&o.material.metalness>.3){o.material=o.material.clone();o.material.metalness=.25;o.material.roughness=.4;}});
    if(tome)k.rotation.y=Math.PI;p.add(k);
    const hand=buildHandMesh(true,1.0);hand.position.set(0,tome?-.05:-.01,tome?.085:0);p.add(hand);
    Object.assign(g.userData,{handMain:hand,impl:tome?'tome':'orb',pose:p,kitImpl:k});
    vmArmL=buildArmBridge();vmArmL.userData.shoulder=SHOULDER_L;vmArmL.userData.wristHand=hand.userData.elbow;VM_SCENE.add(vmArmL);
    g.position.set(-.28,-.32,-.55);g.rotation.set(.1,-.5,.08);
    VM_SCENE.add(g);vmShield=g;
  }
}
// S1862 — the off hand's implement in first person, each frame after the hands are placed (90-main.js): the pose group eases to the orb's
// rest, raised (the guard held, orbRaised), kept (a word in it, ORB_KEPT: drawn down and back, cocked as OG-045's) or cast (pushed out
// ahead as the word goes in or leaves), or to the tome's rest and read (lifted, its cover turned to you, through the cast); the orb's
// light as in third person (implGlowSet). Each pose is [x, y, z, rx, ry, rz] in the off hand's frame
const FP_IMPL={orb:{rest:[0,0,0,0,0,0],raised:[.13,.15,-.06,.15,.35,0],kept:[-.03,-.06,.04,.3,0,.2],cast:[.16,.12,-.2,-.25,.3,0]},
  tome:{rest:[0,0,0,0,0,0],read:[.12,.12,.02,-.3,-1.1,0]}};
function vmImplPose(dt){const g=vmShield,u=g&&g.userData,p=u&&u.pose;if(!p)return;
  const cast=typeof castT!=='undefined'&&castT>0,k=Math.min(1,(dt||1/60)*12);let T;
  if(u.impl==='orb'){const kept=typeof ORB_KEPT!=='undefined'&&!!ORB_KEPT,raised=typeof orbRaised==='function'&&orbRaised();
    T=FP_IMPL.orb[cast?'cast':raised?'raised':kept?'kept':'rest'];implGlowSet(u.kitImpl,kept?1.6+.25*Math.sin(performance.now()/1000*5):raised||cast?1.25:1);}
  else T=FP_IMPL.tome[cast?'read':'rest'];
  p.position.x+=(T[0]-p.position.x)*k;p.position.y+=(T[1]-p.position.y)*k;p.position.z+=(T[2]-p.position.z)*k;
  p.rotation.x+=(T[3]-p.rotation.x)*k;p.rotation.y+=(T[4]-p.rotation.y)*k;p.rotation.z+=(T[5]-p.rotation.z)*k;}
// S1306 — the hands are lit by the place they are in (backlog I, the critic's s827: VM_SCENE's fixed ambient 0.8 and warm sun 1.2 lit
// them at 179–188 of 255 in a gate's black ring as at noon). Before the view model is drawn its lights take the lights of the scene
// drawn under it, as they fall at the eye: the ambient lights summed, the hemisphere lights summed with the world's up turned into the
// camera's frame (which is the view model's), the directional lights as one sun from their weighted direction, and the pool's point
// lights by the legacy falloff (05-compat.js), (1 − d/distance)^decay, as one more directional light from theirs. Eased over about a
// tenth of a second, so a pool light handed to another source does not blink; a new scene is taken at once. The view model's own
// glows (the torch's, an enchantment's) are its children, not these, and stay.
const VM_AMB=VM_SCENE.children.find(o=>o.isAmbientLight);
const VM_HEMI=new THREE.HemisphereLight(0,0,1),VM_PT=new THREE.DirectionalLight(0,1);VM_SCENE.add(VM_HEMI);VM_SCENE.add(VM_PT);
const VM_LIT={sc:null,amb:new THREE.Color(),sky:new THREE.Color(),gnd:new THREE.Color(),sun:new THREE.Color(),pt:new THREE.Color(),
  up:new THREE.Vector3(0,1,0),sd:new THREE.Vector3(1,2,1).normalize(),pd:new THREE.Vector3(0,1,0)};
const _vlQ=new THREE.Quaternion(),_vlP=new THREE.Vector3(),_vlT=new THREE.Vector3(),_vlE=new THREE.Vector3(),_vlS=new THREE.Vector3(),_vlD=new THREE.Vector3();
const _vlA=new THREE.Color(),_vlK=new THREE.Color(),_vlG=new THREE.Color(),_vlU=new THREE.Color(),_vlC=new THREE.Color(),_vlL=new THREE.Vector3();
// S2684 — the hands take the tone curve of the place they are drawn over. The world's frame is tone-mapped (landPost: ACES at
// LAND.exposure, P10b's grade in the same chunk) and a room's too (landRoomPost: Neutral), but the view model was drawn after them
// linear, under the same lights, so skin clipped to white in every daylit frame (the critic's street at 10h, s1927). vmLight names
// the scene; its own before/after hooks are run around the view model's draw, so the hands get exactly the frame's curve and grade.
const VM_POST={src:null};
VM_SCENE.onBeforeRender=function(r,s,c,g,m,gr){const o=VM_POST.src;if(o&&o.userData.landPost&&o.onBeforeRender)o.onBeforeRender(r,s,c,g,m,gr);};
VM_SCENE.onAfterRender=function(r,s,c,g,m,gr){const o=VM_POST.src;if(o&&o.userData.landPost&&o.onAfterRender)o.onAfterRender(r,s,c,g,m,gr);};
// S1872 — a spotlight reaches the eye only inside its cone, by three's own fall-off (smoothstep from the cone's edge to the penumbra's
// inner edge): a kit room's day spots (kitDaylight, up to 6 each) were summed as if they shone every way, and burned the hands white
// at the door, where the spot stands behind you (backlog I, the critic's s1254). c is the cosine between the spot's axis and the eye.
const VM_PT_MAX=1.5;
function vmSpotCone(o,c){const a=Math.cos(o.angle),b=Math.cos(o.angle*(1-(o.penumbra||0)));if(c<=a)return 0;if(c>=b||b<=a)return 1;const t=(c-a)/(b-a);return t*t*(3-2*t);}
function vmLight(sc,dt){
  if(!sc||!VM_AMB)return;VM_POST.src=sc;
  _vlA.setRGB(0,0,0);_vlK.setRGB(0,0,0);_vlG.setRGB(0,0,0);_vlU.setRGB(0,0,0);_vlC.setRGB(0,0,0);_vlS.set(0,0,0);_vlD.set(0,0,0);
  CAM.getWorldPosition(_vlE);CAM.getWorldQuaternion(_vlQ).invert();
  for(const o of sc.children){if(!o.isLight||!o.visible||!(o.intensity>0))continue;const i=o.intensity;
    if(o.isAmbientLight)_vlA.r+=o.color.r*i,_vlA.g+=o.color.g*i,_vlA.b+=o.color.b*i;
    else if(o.isHemisphereLight){_vlK.r+=o.color.r*i;_vlK.g+=o.color.g*i;_vlK.b+=o.color.b*i;_vlG.r+=o.groundColor.r*i;_vlG.g+=o.groundColor.g*i;_vlG.b+=o.groundColor.b*i;}
    else if(o.isDirectionalLight){o.getWorldPosition(_vlP);if(o.target)o.target.getWorldPosition(_vlT);else _vlT.set(0,0,0);_vlP.sub(_vlT);const l=_vlP.length();if(l<1e-6)continue;
      _vlU.r+=o.color.r*i;_vlU.g+=o.color.g*i;_vlU.b+=o.color.b*i;_vlS.addScaledVector(_vlP,i/l);}
    else if(o.isPointLight||o.isSpotLight){o.getWorldPosition(_vlP);_vlP.sub(_vlE);const d=_vlP.length();
      let f=o.distance>0&&o.decay>0?Math.pow(Math.max(0,1-d/o.distance),o.decay):1;
      if(o.isSpotLight&&f>0){o.target.getWorldPosition(_vlT);_vlT.sub(o.getWorldPosition(_vlL));const tl=_vlT.length();
        f*=tl>1e-6&&d>1e-4?vmSpotCone(o,-_vlT.dot(_vlP)/(tl*d)):0;}
      if(!(f>0))continue;const w=i*f;
      _vlC.r+=o.color.r*w;_vlC.g+=o.color.g*w;_vlC.b+=o.color.b*w;if(d>1e-4)_vlD.addScaledVector(_vlP,w/d);else _vlD.y+=w;}}
  /* S1872 — the pool's light at the hands is held to VM_PT_MAX in its brightest channel: the pool falls on them as one light square to them, where the room's
     own surfaces take it aslant (a kit room's door spot stands 0.7 m behind you at 5) */
  {const m=Math.max(_vlC.r,_vlC.g,_vlC.b);if(m>VM_PT_MAX)_vlC.multiplyScalar(VM_PT_MAX/m);}
  const L=VM_LIT,k=L.sc!==sc?1:1-Math.exp(-(dt||0)*12);L.sc=sc;
  L.amb.lerp(_vlA,k);L.sky.lerp(_vlK,k);L.gnd.lerp(_vlG,k);L.sun.lerp(_vlU,k);L.pt.lerp(_vlC,k);
  _vlP.set(0,1,0).applyQuaternion(_vlQ);L.up.lerp(_vlP,k).normalize();
  if(_vlS.lengthSq()>1e-8){_vlS.normalize().applyQuaternion(_vlQ);L.sd.lerp(_vlS,k).normalize();}
  if(_vlD.lengthSq()>1e-8){_vlD.normalize().applyQuaternion(_vlQ);L.pd.lerp(_vlD,k).normalize();}
  VM_AMB.color.copy(L.amb);VM_AMB.intensity=1;
  VM_HEMI.color.copy(L.sky);VM_HEMI.groundColor.copy(L.gnd);VM_HEMI.intensity=1;VM_HEMI.position.copy(L.up);
  VM_SUN.color.copy(L.sun);VM_SUN.intensity=1;VM_SUN.position.copy(L.sd);
  VM_PT.color.copy(L.pt);VM_PT.intensity=1;VM_PT.position.copy(L.pd);
}
