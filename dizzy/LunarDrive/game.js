'use strict';
const $=id=>document.getElementById(id), T=THREE, V=T.Vector3;
const {sin,cos,atan2,hypot,abs,min,max,PI}=Math, tau=2*PI;
const clamp=(n,a,b)=>max(a,min(n,b)), blend=(a,b,k)=>a+(b-a)*k;
let seed=7789;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const params={}, controls=[
 ['gravity','重力加速度',.1,15,.01,1.62,'m/s²',2],
 ['mass','车身质量',150,1200,10,420,'kg',0],
 ['power','驱动力',100,3000,10,850,'N',0],
 ['grip','轮胎抓地系数',.1,3,.01,1.45,'',2],
 ['spring','悬挂刚度',2,24,.5,8,'kN/m',1],
 ['damper','悬挂阻尼',100,2200,10,680,'N·s/m',0]
];
for(const [key,name,lo,hi,step,value,unit,digits] of controls){
 const row=document.createElement('div');row.className='row';
 row.innerHTML='<div class="readout"><label for="'+key+'"><svg><use href="#'+key+'"/></svg>'+name+'</label><output></output></div><input id="p-'+key+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+value+'">';
 $('parameters').append(row);
 const input=$('p-'+key);row.querySelector('label').htmlFor=input.id;
 input.oninput=()=>{
  let v=params[key]=+input.value;
  row.querySelector('output').innerHTML=v.toFixed(digits)+' <span>'+unit+'</span>';
  input.style.setProperty('--pct',100*(v-lo)/(hi-lo)+'%');
  if(key==='gravity')for(const b of $('presets').children)b.classList.toggle('active',+b.dataset.g===v);
 };input.oninput();
}
function setValue(key,v){const el=$('p-'+key);el.value=v;el.oninput()}
for(const b of $('presets').children)b.onclick=()=>setValue('gravity',b.dataset.g);
$('defaults').onclick=()=>controls.forEach(c=>setValue(c[0],c[5]));
let panel=innerWidth>930 && innerHeight>530;
function showPanel(){document.body.classList.toggle('open',panel);$('settings').setAttribute('aria-expanded',panel)}
$('settings').onclick=()=>{panel=!panel;showPanel()};showPanel();
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,1,.065,850);
scene.background=new T.Color(0x03050a);
function resize(){camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?65:52;camera.updateProjectionMatrix();renderer.setPixelRatio(min(1.65,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false)}
window.addEventListener('resize',resize);resize();
const sun=new T.DirectionalLight(0xfff8eb,3.8);
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.2,far:74});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-.00018;sun.shadow.normalBias=.022;
scene.add(sun,sun.target,new T.HemisphereLight(0xdce5ff,0xb6b2b0,1.01));
const loader=new T.TextureLoader();
function texture(url){const t=loader.load(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=4;return t}
const earthTex=loader.load(moonAssets.earth);earthTex.colorSpace=T.SRGBColorSpace;
const earth=new T.Sprite(new T.SpriteMaterial({map:earthTex,depthWrite:false}));earth.scale.setScalar(85);scene.add(earth);
const earthVector=new V(-.63,.172,-.777).normalize().multiplyScalar(570);
const stars=new T.Group();scene.add(stars);
for(let n=0;n<3;n++){
 const points=[];for(let i=0;i<[8900,2100,280][n];i++){
  const a=random()*tau,y=random()*1.18-.18,r=Math.sqrt(1-y*y);points.push(r*sin(a)*630,y*630,r*cos(a)*630)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 stars.add(new T.Points(geo,new T.PointsMaterial({sizeAttenuation:false,size:[.85,1,1.5][n],color:[0x505562,0x9399a5,0xe9efff][n]})));
}
const bytes=Uint8Array.from(atob(moonAssets.height),c=>c.charCodeAt(0));
const heights=new Int16Array(bytes.buffer);
function sample(i,j){return heights[(i&1023)+((j&1023)<<10)]*.002}
function ground(x,z){
 const u=x/.75+512,v=z/.75+512,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
 return blend(blend(sample(i,j),sample(i+1,j),a),blend(sample(i,j+1),sample(i+1,j+1),a),b)
}
const landMat=new T.MeshLambertMaterial({map:texture(moonAssets.surface)});
const fine=texture(moonAssets.dust);
landMat.onBeforeCompile=s=>{
 s.uniforms.grains={value:fine};
 s.fragmentShader='uniform sampler2D grains;\n'+s.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <opaque_fragment>',
  `float grit = texture2D(grains, vMapUv*60.).r - .5;
   float dust = texture2D(grains, vMapUv*17.4).r - .5;
   vec3 lunar = vec3(diffuseColor.r * (1.0+grit*1.53+dust*.67));
   outgoingLight = pow(max(vec3(.005),lunar),vec3(2.2)) * mix(vec3(.078,.095,.132),vec3(.90,.94,1.02),getShadowMask());
   #include <opaque_fragment>`);
};
function terrainTile(x,z){
 const step=(abs(x+64)<=192 && abs(z+64)<=192)?1:2, res=128/step;
 const g=new T.PlaneGeometry(96,96,res,res);g.rotateX(-PI/2);
 const p=g.attributes.position,uv=g.attributes.uv;
 for(let j=0,k=0;j<=res;j++)for(let i=0;i<=res;i++,k++){
  let u=x+i*step,v=z+j*step,y=sample(u+512,v+512);
  if(abs(u)===256 && v%2)y=.5*(sample(u+512,v+511)+sample(u+512,v+513));
  if(abs(v)===256 && u%2)y=.5*(sample(u+511,v+512)+sample(u+513,v+512));
  p.setXYZ(k,u*.75,y,v*.75);uv.setXY(k,(u+512.5)/1024,(v+512.5)/1024)
 }
 g.computeVertexNormals();const tile=new T.Mesh(g,landMat);tile.receiveShadow=true;scene.add(tile)
}
for(let i=-512;i<512;i+=128)for(let j=-512;j<512;j+=128)terrainTile(i,j);

// Basalt fragments with individual silhouettes and contact shadows.
const dummy=new T.Object3D(), tint=new T.Color();
function stamp(batch,i,x,y,z,w,h,d,yaw=0,tilt=0){
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(tilt,yaw,0);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)
}
const rockMat=new T.MeshLambertMaterial({color:0x9b9a99,flatShading:true});
for(let type=0;type<5;type++){
 const g=new T.DodecahedronGeometry(1,0), p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=.97+.21*sin(17*x+9*y+z*31+type*7);p.setXYZ(i,x*r+.16*y,y*r,z*r)
 }
 g.computeVertexNormals();
 const rocks=new T.InstancedMesh(g,rockMat,1800);rocks.castShadow=rocks.receiveShadow=true;
 for(let i=0;i<rocks.count;i++){
  let a=random()*tau,r=3+random()**1.5*198,x=cos(a)*r,z=sin(a)*r;
  let s=(.04+random()**4*.98)*min(1,r/29);if(abs(x)<2.6 && abs(z)<27)s*=.19;
  stamp(rocks,i,x,ground(x,z)-s*.14,z,s,s*(.42+random()*.65),s*(.6+random()*.7),random()*tau,random()-.5);
  rocks.setColorAt(i,tint.setScalar(.28+random()*.62));
 }scene.add(rocks)
}
// Six-wheel exploration rover. Local -Z points forward.
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
const mat=(color,metalness=.18,roughness=.59)=>new T.MeshStandardMaterial({color,metalness,roughness});
const white=mat(0xf4f4ed),silver=mat(0xabb0b5,.56),graphite=mat(0x343940),black=mat(0x13171d),orange=mat(0xff7216),gold=mat(0xd69a40,.48),rubber=mat(0x212328,0), tread=mat(0x404249,.1),lens=mat(0x1a3047,.41,.13);
const red=new T.MeshBasicMaterial({color:0xff4814}), led=new T.MeshBasicMaterial({color:0xfffdef});
const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24);
function part(parent,g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
function box(parent,m,w,h,d,x,y,z){const o=part(parent,cube,m,x,y,z);o.scale.set(w,h,d);return o}
function tube(parent,m,r,l,x,y,z,axis='y'){
 const o=part(parent,cyl,m,x,y,z);o.scale.set(r,l,r);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o
}
const up=new V(0,1,0),axis=new V();
function beam(o,a,b){axis.subVectors(b,a);o.position.copy(a).addScaledVector(axis,.5);o.scale.y=axis.length();o.quaternion.setFromUnitVectors(up,axis.normalize())}
const rover=group(scene),body=group(rover);
box(body,graphite,1.45,.42,3.05,0,.02,0);
box(body,silver,1.65,.09,3.2,0,.25,0);
box(body,white,1.61,.42,2.89,0,.48,0);
box(body,graphite,1.67,.075,3.06,0,.70,0);
box(body,white,1.65,.045,3.05,0,.75,0);
for(const side of [-1,1]){
 const s=side;
 for(const z of [-1.26,-.32,.75,1.29])box(body,graphite,.055,.49,.055,s*.804,.48,z);
 box(body,orange,.036,.39,.28,s*.811,.49,-.86);
 for(let j=0;j<6;j++)box(body,black,.03,.22,.045,s*.817,.48,j*.11-.17);
 tube(body,silver,.037,3.33,s*.825,.23,0,'z');
 box(body,black,.32,.26,.14,s*.59,.48,1.48);
 box(body,red,.24,.058,.03,s*.59,.52,1.557);
 box(body,orange,.24,.05,.03,s*.59,.42,1.557);
 box(body,black,.46,.23,.23,s*.54,.5,-1.5);
 box(body,led,.38,.076,.03,s*.54,.51,-1.622);
 box(body,orange,.22,.12,.41,s*.59,.81,1.18);
 tube(body,silver,.023,1.29,.74*s,.91,.65,'z');
 for(let z of [.04,1.26])tube(body,silver,.023,.16,.74*s,.84,z);
}
box(body,black,1.41,.12,.9,0,.826,-.81);
for(let j=-3;j<=3;j++)for(let i=0;i<4;i++)box(body,lens,.184,.022,.2,j*.193,.897,-1.13+i*.214);
box(body,graphite,.82,.37,.65,0,.97,.77);
box(body,white,.86,.08,.68,0,1.18,.77);
for(let j=0;j<7;j++)box(body,silver,.73,.018,.03,0,.834+.044*j,1.105);
for(let s of [-1,1])box(body,gold,.12,.38,.67,s*.326,.994,.77);
box(body,orange,.26,.04,.65,0,1.229,.77);
// aft identification plate
const sign=document.createElement('canvas');sign.width=512;sign.height=140;
const pen=sign.getContext('2d');pen.fillStyle='#ebece9';pen.fillRect(0,0,512,140);pen.fillStyle='#191b20';pen.font='bold 87px Arial';pen.textAlign='center';pen.fillText('L R - 0 1',256,101);
const decal=new T.CanvasTexture(sign);decal.colorSpace=T.SRGBColorSpace;
part(body,new T.PlaneGeometry(.8,.219),new T.MeshLambertMaterial({map:decal}),0,.48,1.452);
tube(body,graphite,.065,1.27,.49,1.35,-.29);tube(body,white,.085,.69,.49,1.37,-.29);
tube(body,orange,.095,.12,.49,1.71,-.29);tube(body,black,.14,.16,.49,1.92,-.29);
const head=group(body,.49,2.1,-.29);box(head,white,.69,.29,.32,0,0,0);box(head,black,.61,.23,.05,0,0,-.172);
for(const s of [-1,1]){tube(head,silver,.103,.1,s*.177,0,-.21,'z');tube(head,lens,.082,.04,s*.177,0,-.27,'z');box(head,graphite,.052,.26,.33,s*.244,0,0)}
box(head,orange,.22,.048,.02,0,.02,.164);
tube(body,silver,.018,1.7,-.72,1.60,1.24);tube(body,orange,.031,.24,-.72,2.36,1.24);tube(body,led,.025,.065,-.72,2.51,1.24);
tube(body,graphite,.085,.52,-.48,1,-.13);
const dish=group(body,-.48,1.37,-.13);dish.rotation.x=.88;dish.rotation.z=.48;
const bowl=new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.19,.025),new T.Vector2(.38,.132),new T.Vector2(.38,.155),new T.Vector2(.19,.053),new T.Vector2(0,.031)],32);
part(dish,bowl,white,0,0,0);tube(dish,graphite,.025,.32,0,.18,0);tube(dish,gold,.055,.12,0,.34,0);
const wheels=[];
for(let s of [-1,1])for(let z of [-1.21,0,1.21]){
 const x=s*1.107, seat=group(rover,x,-.35,z),spin=group(seat);
 tube(spin,rubber,.446,.42,0,0,0,'x');
 for(let [m,r,len,off] of [[tread,.383,.04,.21],[silver,.287,.064,.227],[graphite,.244,.07,.24],[orange,.17,.055,.261],[silver,.106,.085,.28],[black,.063,.06,.30]])tube(spin,m,r,len,off*s,0,0,'x');
 const lugs=new T.InstancedMesh(cube,tread,48);lugs.castShadow=lugs.receiveShadow=true;spin.add(lugs);
 for(let i=0;i<24;i++)for(let j of [-1,1]){
  const a=i*tau/24;stamp(lugs,2*i+(j+1)/2,.111*j,.45*cos(a),.45*sin(a),.244,.056,.061,.3*j,a)
 }
 const bolts=new T.InstancedMesh(cyl,silver,8);spin.add(bolts);
 for(let j=0;j<8;j++){dummy.scale.set(.023,.03,.023);dummy.position.set(.28*s,.205*cos(j*PI/4),.205*sin(j*PI/4));dummy.rotation.set(0,0,PI/2);dummy.updateMatrix();bolts.setMatrixAt(j,dummy.matrix)}
 const arms=[-1,1].map(dir=>({o:tube(rover,silver,.046,1,0,0,0),a:new V(.58*s,.015,z+dir*.36)}));
 arms.push({o:tube(rover,orange,.064,1,0,0,0),a:new V(.76*s,.31,z)});
 wheels.push({x,z,seat,spin,arms,h:0,load:0,offset:-.35});
}

const route=[[0,-47],[54,-88],[115,-28],[83,70],[-42,62],[-83,-36]];
let next=0;
const beacon=group(scene);
const glow=new T.MeshBasicMaterial({color:0xff9b42});
for(const x of [-4,4]){
 const pole=group(beacon,x,0,0);tube(pole,silver,.068,3.45,0,1.63,0);tube(pole,glow,.103,1.02,0,2.84,0);
 box(pole,orange,1.29,.7,.04,Math.sign(x)*.63,2.9,0);
 box(pole,white,.13,.7,.048,Math.sign(x)*1.08,2.9,0);
 tube(pole,graphite,.28,.58,0,.17,0)
}
function locate(){
 $('count').textContent=next+' / '+route.length;
 beacon.visible=next<route.length;$('marker').hidden=!beacon.visible;
 if(!beacon.visible)return;
 const [x,z]=route[next], [px,pz]=route[next-1]||[0,0];
 const a=atan2(x-px,pz-z);beacon.position.set(x,0,z);beacon.rotation.y=-a;
 for(let o of beacon.children)o.position.y=ground(x+o.position.x*cos(a),z+o.position.x*sin(a));
 $('destination').textContent=String(next+1).padStart(2,'0');
}
let toastTime;
function notify(text){$('toast').textContent=text;clearTimeout(toastTime);toastTime=setTimeout(()=>$('toast').textContent='',2400)}
const keys=new Set();let paused=false,mode=0,dragging=false,orbit=-.32,elevation=0;
function togglePause(){
 paused=!paused;$('paused').hidden=!paused;$('freeze').querySelector('use').setAttribute('href',paused?'#play':'#pause');
 $('freeze').setAttribute('aria-label',paused?'继续':'暂停');keys.clear();
}
function changeView(){mode=(mode+1)%3;orbit=0;elevation=0;notify(['跟随视角','高位视角','车头视角'][mode])}
$('freeze').onclick=$('resume').onclick=togglePause;$('view').onclick=changeView;
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);
 if(e.code==='KeyP'||e.code==='Escape')togglePause();
 if(e.code==='KeyC')changeView();
 if(e.code==='KeyR'){reset();notify('已返回起点')}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();dragging=false});
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.classList.add('pressed');keys.add(b.dataset.key)};
 b.onlostpointercapture=()=>{keys.delete(b.dataset.key);b.classList.remove('pressed')};
}
const canvas=$('world');let mx,my;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);mx=e.clientX;my=e.clientY;dragging=true};
canvas.onlostpointercapture=()=>dragging=false;
canvas.onpointermove=e=>{
 if(!dragging||mode===2)return;
 orbit-=(e.clientX-mx)*.005;elevation=clamp(elevation+(e.clientY-my)*.014,-1.4,4);mx=e.clientX;my=e.clientY;
};
// Spring and damper loads at six independent contact patches.
const car={},R=.478,rest=.424;
function reset(){
 Object.assign(car,{x:0,z:0,y:R+rest-params.mass*params.gravity/(6000*params.spring),vx:0,vz:0,vy:0,
 yaw:0,yawRate:0,pitch:0,roll:0,dp:0,dr:0,steer:0,speed:0,forward:0,spin:0,trip:0,contact:6,alt:0});
 for(const w of wheels){w.h=ground(w.x,w.z);w.offset=w.h+R-car.y}
 mode=0;orbit=-.32;elevation=0;camYaw=orbit;camY=car.y;next=0;locate();trackCount=0;tracks.count=0;lastTrack.set(0,0,0);dust.forEach(p=>p.life=0);
}
function input(a,b){return Number(keys.has(a)||keys.has(b))}
function step(dt){
 const {mass,gravity:g,grip,spring,damper,power}=params,c=car;
 const throttle=input('KeyW','ArrowUp')-input('KeyS','ArrowDown'),turn=input('KeyD','ArrowRight')-input('KeyA','ArrowLeft'),brake=keys.has('Space');
 const s=sin(c.yaw),t=cos(c.yaw);
 let force=0,pitchTorque=0,rollTorque=0,fx=0,fz=0,contacts=0,air=Infinity;
 for(const w of wheels){
  const x=c.x+w.x*t-w.z*s,z=c.z+w.z*t+w.x*s,h=ground(x,z);
  const local=-w.z*c.pitch+w.x*c.roll;
  const length=c.y+local-h-R,compression=rest-length;
  const rate=clamp((h-w.h)/dt,-7,7)-c.vy+w.z*c.dp-w.x*c.dr;
  w.h=h;w.offset=local-clamp(length,.072,rest);
  air=min(air,-compression);
  w.load=0;
  if(compression<0)continue;
  contacts++;
  const bottom=max(0,compression-.28);
  const load=clamp(spring*1000*compression+damper*rate+bottom*mass*200,0,28*mass);
  w.load=load;force+=load;pitchTorque-=w.z*load;rollTorque+=w.x*load;
  fx-=load*(ground(x+.32,z)-ground(x-.32,z))/.64;
  fz-=load*(ground(x,z+.32)-ground(x,z-.32))/.64;
 }
 c.contact=contacts;c.alt=max(air,0);
 c.steer=blend(c.steer,turn,1-Math.exp(-dt*6.5));
 let forward=c.vx*s-c.vz*t,lateral=c.vx*t+c.vz*s;
 const limit=force*grip;
 const slopeF=fx*s-fz*t,slopeL=fx*t+fz*s;
 const lateralForce=clamp(-lateral*mass*6-slopeL,-limit*.92,limit*.92);
 const available=Math.sqrt(max(0,limit*limit-lateralForce*lateralForce));
 let drive=power*throttle*max(0,1-max(0,forward*throttle)/(throttle>0?19:8));
 const rolling=force*.022;
 if(brake)drive=-forward*mass/dt-slopeF;
 else if(!throttle)drive=clamp(-forward*mass/dt-slopeF,-rolling,rolling);
 else drive-=clamp(forward*mass/dt,-rolling,rolling);
 drive=clamp(drive,-available,available);
 const targetYaw=c.steer*clamp(forward*.26,-1.03,1.03)*min(1,Math.sqrt(grip/1.2));
 c.yawRate=blend(c.yawRate,targetYaw,1-Math.exp(-dt*(contacts?5.3:.09)));
 c.yaw+=c.yawRate*dt;
 c.vx+=(fx+drive*s+lateralForce*t)/mass*dt;c.vz+=(fz-drive*t+lateralForce*s)/mass*dt;
 c.vy+=(force/mass-g)*dt;
 c.dp+=(pitchTorque+drive*.34)/(mass*1.49)*dt;c.dr+=(rollTorque+lateralForce*.34)/(mass*1.28)*dt;
 c.dp*=Math.exp(-dt*.92);c.dr*=Math.exp(-dt*.92);
 c.pitch=clamp(c.pitch+c.dp*dt,-.69,.69);c.roll=clamp(c.roll+c.dr*dt,-.63,.63);
 c.x+=c.vx*dt;c.z+=c.vz*dt;c.y+=c.vy*dt;
 c.speed=hypot(c.vx,c.vz);c.forward=forward;c.trip+=c.speed*dt;
 if(!brake)c.spin-=forward*dt/R;
 if(hypot(c.x,c.z)>282){reset();notify('已驶出探测区，返回起点');return}
 if(next<route.length&&hypot(c.x-route[next][0],c.z-route[next][1])<5.5&&c.alt<3){next++;locate();notify(next===route.length?'全部探测完成 · 可继续自由驾驶':'已到达探测点 '+next+' / '+route.length)}
}

// Track impressions and ballistic grains.
const tracks=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0x25252a,transparent:true,opacity:.36,depthWrite:false}),1600);
tracks.frustumCulled=false;scene.add(tracks);
let trackCount=0;const lastTrack=new V();
const dust=Array.from({length:440},()=>({life:0,v:new V(),p:new V()}));
const grains=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial({color:0xaba59c}),dust.length);grains.frustumCulled=false;scene.add(grains);
let particle=0;
function effects(dt){
 const c=car,s=sin(c.yaw),t=cos(c.yaw);
 if(hypot(c.x-lastTrack.x,c.z-lastTrack.z)>.145){
  lastTrack.set(c.x,0,c.z);
  for(const w of wheels){
   if(w.z!==1.21||!w.load)continue;
   const x=c.x+w.x*t-w.z*s,z=c.z+w.z*t+w.x*s,h=ground(x,z);
   const roll=(ground(x+.2*t,z+.2*s)-ground(x-.2*t,z-.2*s))/.4;
   const pitch=(ground(x+.2*s,z-.2*t)-ground(x-.2*s,z+.2*t))/.4;
   dummy.rotation.set(pitch,-c.yaw,roll,'YXZ');dummy.scale.set(.401,.009,.096);dummy.position.set(x,h+.024,z);dummy.updateMatrix();
   tracks.setMatrixAt(trackCount++%1600,dummy.matrix);tracks.count=min(trackCount,1600);tracks.instanceMatrix.needsUpdate=true;
   if(c.speed>1.2)for(let j=0;j<3;j++){
    let p=dust[particle++%dust.length],v=min(3,c.speed*.4)*random(),dir=c.forward<0?-1:1;
    p.p.set(x-dir*s*.27,h+.08,z+dir*t*.27);p.life=2;p.r=.008+random()*.025;
    p.v.set(-s*dir*v+random()-.5,.29+random()*v*.67,t*dir*v+random()-.5)
   }
  }
 }
 grains.count=0;
 for(const p of dust){if(p.life<=0)continue;p.life-=dt;p.v.y-=params.gravity*dt;p.p.addScaledVector(p.v,dt);
  const {x,y,z}=p.p;if(y<ground(x,z)){p.life=0;continue}
  stamp(grains,grains.count++,x,y,z,p.r,p.r,p.r)
 }grains.instanceMatrix.needsUpdate=true;
}
let camYaw,camY,frameShift=panel?.082:0;
const mount=new V(),target=new V(),sunOffset=new V(-27,14,-11.34);
function updateScene(dt){
 const c=car;
 rover.position.set(c.x,c.y,c.z);rover.rotation.y=-c.yaw;
 body.rotation.set(c.pitch,0,c.roll,'YXZ');
 for(const w of wheels){
  w.seat.position.y=w.offset;w.seat.rotation.y=w.z<0?-c.steer*.47:w.z>0?c.steer*.19:0;
  w.spin.rotation.x=c.spin;
  mount.set(w.x*.86,w.offset,w.z);
  for(const arm of w.arms)beam(arm.o,target.copy(arm.a).applyQuaternion(body.quaternion),mount)
 }
 sun.position.copy(rover.position).add(sunOffset);sun.target.position.copy(rover.position);
 if(!dragging&&c.speed>.3){orbit*=Math.exp(-dt*1.95);elevation*=Math.exp(-dt*2)}
 camYaw+=atan2(sin(c.yaw+orbit-camYaw),cos(c.yaw+orbit-camYaw))*(1-Math.exp(-dt*7));
 camY=blend(camY,c.y,1-Math.exp(-dt*7));
 frameShift=blend(frameShift,panel&&innerWidth>930?.082:0,1-Math.exp(-dt*12));
 camera.setViewOffset(innerWidth,innerHeight,innerWidth*frameShift,0,innerWidth,innerHeight);
 const high=mode===1,dist=(high?11.4:8.15)+min(c.speed*.105,1.7)+(camera.aspect<1?1.7:0);
 if(mode===2){
  camera.position.set(c.x+sin(c.yaw)*1.33,camY+1.18+c.pitch,c.z-cos(c.yaw)*1.33);
  camera.rotation.set(-.12+.63*c.pitch,-c.yaw,.46*c.roll,'YXZ');
 }else{
  const x=c.x-sin(camYaw)*dist,z=c.z+cos(camYaw)*dist;
  const y=max(camY+(high?8.7:2.99)+elevation,ground(x,z)+1.02);
  camera.position.set(x,y,z);
  camera.lookAt(c.x,camY+(high?1.65:2.06),c.z);
 }
 camera.updateMatrixWorld();stars.position.copy(camera.position);earth.position.copy(camera.position).add(earthVector);
}
const dial=$('dial').getContext('2d');dial.scale(2,2);dial.textAlign='center';
function display(){
 const c=car,kmh=Math.round(c.speed*3.6);
 $('speed').textContent=kmh;$('gear').textContent=c.forward>.05?'D':c.forward<-.05?'R':'N';
 $('bar').style.setProperty('--s',clamp(kmh/72*100,2,100)+'%');
 $('alt').textContent=c.alt.toFixed(1);$('trip').textContent=Math.floor(c.trip);
 $('contact').textContent=c.contact===0?'腾空中':keys.has('Space')?'制动中':'地面行驶';
 const angle=(360+c.yaw*180/PI%360)%360;
 $('degrees').textContent=String(Math.round(angle)%360).padStart(3,'0')+'°';
 dial.clearRect(0,0,330,46);
 for(let i=Math.floor(angle/5)-10;i<=Math.floor(angle/5)+10;i++){
  const x=165+(i*5-angle)*3.5,deg=(i*5+360)%360;
  dial.fillStyle=i%3?'#92959a':'#e0e1e4';dial.fillRect(x,26,1,i%3?5:9);
  if(i%3===0){dial.font=deg%45?'11px Bahnschrift':'bold 13px Arial';dial.fillText(deg%45?deg:['N','NE','E','SE','S','SW','W','NW'][deg/45],x,17)}
 }
 if(!beacon.visible)return;
 const [x,z]=route[next],m=$('marker');
 target.set(x,ground(x,z)+4.3,z).project(camera);
 const right=panel?$('panel').getBoundingClientRect().left-55:innerWidth-56;
 const px=(target.x+1)*innerWidth/2,py=(1-target.y)*innerHeight/2;
 const behind=target.z>1||target.z< -1;
 const dir=behind?(target.x>0?-1:1):px<56?-1:px>right?1:0;
 m.className=dir===1?'right':dir===-1?'left':'';
 m.style.left=(dir<0?56:dir?right:px)+'px';m.style.top=(dir?innerHeight*.42:clamp(py,134,innerHeight-120))+'px';
 $('range').textContent=Math.ceil(hypot(x-c.x,z-c.z))+' m';
}
let last=performance.now(),acc=0;const timestep=1/120;
function animate(now){
 const dt=min(.1,(now-last)/1000);last=now;
 if(!paused){acc+=dt;while(acc>=timestep){step(timestep);acc-=timestep}effects(dt)}
 updateScene(dt);display();renderer.render(scene,camera);requestAnimationFrame(animate)
}
reset();requestAnimationFrame(animate);

