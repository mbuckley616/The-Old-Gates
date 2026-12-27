// Who of a city's crowd stands in something (Session 3797). Every quarter of an hour of a day, everybody of the Gilded Coast's or of
// Ironhaven's crowd is looked at where they are: against what is solid, and against every triangle drawn there but the crowd itself and
// what is see-through, by lines drawn through the trunk of the body.
//   node tools/inside.mjs coast-people        node tools/inside.mjs ironhaven-people
// A line of what it prints: how many of the 96 looks, who, from where to where, what they do, the place, how deep in something solid, and
// the meshes that go through them. What is met on the way in or out at a house's own door is no fault: the door is open then. A
// mesh whose name ends in `:far` is the plain one shown from a distance, and `terrain` the coarse land that is not drawn near by.
// Forty seconds a city.
import { open } from '../tests/lib/kit.mjs';
const jump = process.argv[2] || 'coast-people', game = await open({ width: 640, height: 360 }), page = game.page; page.setDefaultTimeout(400000);
const look = async () => {
const W=await import('./src/world/ironhaven-folk-ways.js');const T=G.coastfolk||G.ironfolk,Z=T.zone,out=[];const samp=new Map();
 const q0={};for(const c of T.people){if(c.lead||c.stay)continue;for(const g of c.legs){const r=T.way(c,g);if(r.eased)continue;let n=0;const y0=T.stand(r.way[0][0],r.way[0][1],T.at[g.from]);while(!r.eased&&n++<4000){W.along(r,r.easing?r.easing.m:0,q0);T.lend(q0.x,q0.z,()=>W.ease(r,Z,n===1?y0:0,0.3,40));}}}
 G.setQuality(2);T.on=true;for(let h=0;h<24;h+=0.25){G.sky.hour=h;G.step(1e-3);for(const c of T.people){if(c.hide)continue;const k=c.i+':'+Math.round(c.pos.x*2)+','+Math.round(c.pos.z*2);let s=samp.get(k);if(!s)samp.set(k,s={c,name:c.name,x:c.pos.x,y:c.pos.y,z:c.pos.z,h:[],seat:T.seat(c)||0,does:c.leg&&c.leg.does,at:c.leg&&(c.m>0.05&&c.left>0.05?'walk':'')+c.leg.from+'>'+c.leg.to});if(!s.seat)s.seat=T.seat(c)||0; /* (seated a moment after they arrive) */ s.h.push(h);}}
 const S=[...samp.values()];for(const s of S){const g=T.lend(s.x,s.z,()=>Z.groundAt(s.x,s.z,s.y+0.25));s.gy=g;if(s.y<-50||!isFinite(s.y))s.y=g;}
 /* solid */
 for(const s of S){const v={x:s.x,z:s.z};Z.resolve(v,0.12,s.y+(s.seat>0.1?s.seat:0),1.5);s.solid=Math.hypot(v.x-s.x,v.z-s.z);}
 /* drawn: probe segments through the trunk against every triangle near */
 const cell=1,grid=new Map();for(const s of S){const b=s.y+s.seat;s.P=[];for(const [dx,dz] of [[0,0],[.09,0],[-.09,0],[0,.09],[0,-.09]])s.P.push([[s.x+dx,b+0.42,s.z+dz],[s.x+dx,b+1.3,s.z+dz]]);for(const y of [.6,.9,1.2])s.P.push([[s.x-.13,b+y,s.z],[s.x+.13,b+y,s.z]],[[s.x,b+y,s.z-.13],[s.x,b+y,s.z+.13]]);for(let a=-1;a<=1;a+=2)for(let e=-1;e<=1;e+=2){const k=Math.floor(s.x+a*.13)+','+Math.floor(s.z+e*.13);if(!grid.has(k))grid.set(k,new Set());grid.get(k).add(s);}s.hit=new Map();}
 const skip=new Set();T.root.traverse(o=>skip.add(o));const M=[];G.scene.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!skip.has(o)&&!(o.material&&o.material.transparent)&&o.geometry.attributes.position)M.push(o);});let tris=0;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),mat=new THREE.Matrix4(),im=new THREE.Matrix4();
 const seg=(p,q)=>{const e1x=b.x-a.x,e1y=b.y-a.y,e1z=b.z-a.z,e2x=c.x-a.x,e2y=c.y-a.y,e2z=c.z-a.z,dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;if(Math.abs(det)<1e-12)return false;const f=1/det,sx=p[0]-a.x,sy=p[1]-a.y,sz=p[2]-a.z,u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)return false;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dy*qy+dz*qz);if(v<0||u+v>1)return false;const t=f*(e2x*qx+e2y*qy+e2z*qz);return t>=0&&t<=1;};
 const run=(o,m)=>{const g=o.geometry,P=g.attributes.position,I=g.index,n=I?I.count:P.count;if(!g.boundingSphere)g.computeBoundingSphere();const bs=g.boundingSphere.clone().applyMatrix4(m);let any=false;if(bs.radius<40){for(const s of S)if((s.x-bs.center.x)**2+(s.z-bs.center.z)**2<(bs.radius+.3)**2){any=true;break;}if(!any)return;}
  for(let i=0;i<n;i+=3){const i0=I?I.getX(i):i,i1=I?I.getX(i+1):i+1,i2=I?I.getX(i+2):i+2;a.fromBufferAttribute(P,i0).applyMatrix4(m);b.fromBufferAttribute(P,i1).applyMatrix4(m);c.fromBufferAttribute(P,i2).applyMatrix4(m);tris++;const x0=Math.floor(Math.min(a.x,b.x,c.x)),x1=Math.floor(Math.max(a.x,b.x,c.x)),z0=Math.floor(Math.min(a.z,b.z,c.z)),z1=Math.floor(Math.max(a.z,b.z,c.z));if((x1-x0)*(z1-z0)>4000)continue;const y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y);
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const L=grid.get(x+','+z);if(L)for(const s of L){const h=s.y+s.seat;if(y1<h+.4||y0>h+1.32)continue;for(const [p,q] of s.P)if(seg(p,q)){const nm=o.name||(o.parent&&o.parent.name)||'?';s.hit.set(nm,(s.hit.get(nm)||0)+1);break;}}}}};
 for(const o of M){o.updateWorldMatrix(true,false);if(o.isInstancedMesh){if(o.count*(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)>6e6&&/grass/i.test(o.name))continue;for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);mat.multiplyMatrices(o.matrixWorld,im);run(o,mat);}}else run(o,o.matrixWorld);}
 const who=new Set(),bad=S.filter(s=>s.solid>0.03||s.hit.size);for(const s of bad)who.add(s.c.i);
 bad.sort((p,q)=>q.h.length-p.h.length);return 'stuck '+JSON.stringify(T.stuck())+'\npeople '+T.people.length+' seen '+new Set(S.map(s=>s.c.i)).size+' spots '+S.length+' tris '+(tris/1e6).toFixed(1)+'M bad spots '+bad.length+' people '+who.size+' solid '+bad.filter(s=>s.solid>.03).length+' drawn '+bad.filter(s=>s.hit.size).length+' errs '+JSON.stringify(G.errs).slice(0,300)+'\n'+bad.map(s=>s.h.length+'x '+s.c.i+' '+s.name+' '+s.at+' '+s.does+' '+s.x.toFixed(1)+','+s.y.toFixed(2)+','+s.z.toFixed(1)+' h'+s.h[0]+' seat'+s.seat+' solid '+s.solid.toFixed(2)+' '+[...s.hit].map(q=>q.join(':'))).join('\n');
};
try {
  await page.goto(game.url + '?jump=' + jump); await page.waitForFunction(() => window.G && G.step && G.started && (G.coastfolk || G.ironfolk), null, { timeout: 80000 });
  await page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; G.hud.drawMini = () => {}; }); console.log(await page.evaluate(look));
} finally { await game.close(); }
