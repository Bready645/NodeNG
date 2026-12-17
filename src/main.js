const $ = s => document.querySelector(s);
const canvas = $('#world'), ctx = canvas.getContext('2d', { alpha:false });
const keys = new Set();
const TAU = Math.PI * 2;
let W=innerWidth,H=innerHeight,DPR=1, cameraX=0,cameraY=0,zoom=1, last=0,acc=0,fpsT=0,fpsN=0;
const STEP=1/120, G=1550;
let slow=false,damageEnabled=true,toastTimer=0,vehicleType='coupe',paint='#d84f3d',wheelScale=1,suspScale=1;
const world={length:14000,ground:590};
const terrain=[
 {x:0,y:590},{x:700,y:590},{x:900,y:550},{x:1080,y:590},{x:1800,y:590},
 {x:2050,y:500},{x:2240,y:500},{x:2460,y:590},{x:3400,y:590},{x:3600,y:560},
 {x:3900,y:590},{x:4700,y:590},{x:4950,y:460},{x:5200,y:590},{x:6500,y:590},
 {x:6850,y:545},{x:7200,y:590},{x:8200,y:590},{x:8500,y:480},{x:8770,y:590},
 {x:9800,y:590},{x:10100,y:535},{x:10400,y:590},{x:14000,y:590}
];
const obstacles=[
 {x:1250,y:530,w:48,h:60,type:'barrel'},{x:1320,y:530,w:48,h:60,type:'barrel'},
 {x:2750,y:550,w:140,h:40,type:'barrier'},{x:4300,y:550,w:180,h:40,type:'barrier'},
 {x:5700,y:550,w:60,h:40,type:'crate'},{x:5800,y:550,w:60,h:40,type:'crate'},
 {x:5900,y:550,w:60,h:40,type:'crate'},{x:9300,y:540,w:90,h:50,type:'barrier'}
];
const structures=[
 {x:100,y:520,w:12,h:70},{x:3100,y:475,w:18,h:115},{x:6100,y:480,w:18,h:110},
 {x:7900,y:475,w:18,h:115},{x:11200,y:475,w:18,h:115}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function terrainY(x){if(x<=terrain[0].x)return terrain[0].y;for(let i=1;i<terrain.length;i++){if(x<=terrain[i].x){const a=terrain[i-1],b=terrain[i],t=(x-a.x)/(b.x-a.x);return lerp(a.y,b.y,t)}}return world.ground}
function terrainSlope(x){return (terrainY(x+3)-terrainY(x-3))/6}
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1600)}
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();
function makeVehicle(type='coupe'){
 vehicleType=type;const specs={coupe:{mass:1.0,length:174,width:55,wheel:24,power:1,top:230,color:'#d84f3d'},pickup:{mass:1.35,length:205,width:64,wheel:27,power:.82,top:185,color:'#c7a66b'},rally:{mass:.86,length:166,width:52,wheel:25,power:1.18,top:255,color:'#568c72'}};
 const s=specs[type]||specs.coupe, x=cameraX+W*.32, gy=terrainY(x);
 const v={...s,x,y:gy-s.wheel*wheelScale,vx:0,vy:0,angle:0,av:0,damage:0,engine:900,gear:1,spin:0,steer:0,parts:[],nodes:[],beams:[],wheelRadius:s.wheel*wheelScale,broken:false};
 const L=s.length*.43, roofY=-s.width*.9, floorY=-s.width*.12;
 const pts=[[-L,floorY],[L*.82,floorY],[-L*.8,roofY],[L*.42,roofY]];
 v.nodes=pts.map(([dx,dy])=>({x:x+dx,y:v.y+dy,px:x+dx,py:v.y+dy}));
 const links=[[0,1],[0,2],[2,3],[3,1],[0,3],[1,2]];
 v.beams=links.map(([a,b])=>({a,b,len:Math.hypot(pts[a][0]-pts[b][0],pts[a][1]-pts[b][1]),strength:1,broken:false}));
 v.wheels=[{x:x-L*.55,y:gy-10,px:x-L*.55,py:gy-10,front:false,spin:0},{x:x+L*.57,y:gy-10,px:x+L*.57,py:gy-10,front:true,spin:0}];
 v.suspension=[{x:x-L*.55,y:gy-45,px:x-L*.55,py:gy-45,rest:35*suspScale},{x:x+L*.57,y:gy-45,px:x+L*.57,py:gy-45,rest:35*suspScale}];
 v.parts=[{name:'front bumper',x:L*.98,y:floorY-4,w:18,h:12,threshold:35,detached:false},{name:'rear bumper',x:-L*.99,y:floorY-4,w:18,h:12,threshold:42,detached:false},{name:'hood',x:L*.56,y:floorY-7,w:70,h:10,threshold:55,detached:false}];
 v.color=paint||s.color;vehicle=v;cameraX=Math.max(0,x-W*.32);toast('Vehicle spawned');updateHUD()
}
let vehicle;
function reset(){makeVehicle(vehicleType);toast('Vehicle reset')}
function flip(){vehicle.angle=0;vehicle.av=0;vehicle.y=terrainY(vehicle.x)-90;vehicle.vy=0;toast('Vehicle flipped upright')}
function worldPoint(x,y){return {x:x-cameraX,y:y-cameraY}}
function getSpeed(){return vehicle.vx}
function applyBeamSolve(){const v=vehicle;for(let n=0;n<7;n++){for(const b of v.beams){if(b.broken)continue;const a=v.nodes[b.a],c=v.nodes[b.b],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy)||1,stretch=d-b.len;if(Math.abs(stretch)>b.len*.6&&damageEnabled){b.broken=true;v.damage+=Math.abs(stretch)*.12;continue}const fix=stretch/d*.46*b.strength,ox=dx*fix,oy=dy*fix;a.x+=ox;a.y+=oy;c.x-=ox;c.y-=oy}}}
function rotatePoint(v,dx,dy){const c=Math.cos(v.angle),s=Math.sin(v.angle);return {x:v.x+dx*c-dy*s,y:v.y+dx*s+dy*c}}
function physics(dt){
 const v=vehicle, throttle=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0), brake=keys.has('KeyS')||keys.has('ArrowDown'), hand=keys.has('Space');
 const speed=Math.abs(v.vx), targetSteer=throttle*(1-Math.min(speed/250,.7));v.steer=lerp(v.steer,targetSteer,Math.min(1,dt*5));
 const ratio=[0,3.1,2.05,1.42,1,.78][v.gear];v.engine=clamp(900+speed*ratio*13,850,6800);
 if(v.engine>6200&&v.gear<5)v.gear++;if(v.engine<1800&&v.gear>1)v.gear--;
 const drive=(throttle>0?1:throttle<0?-.55:0)*v.power*980/Math.max(1,v.mass);
 v.vx+=drive*dt;
 if(brake||hand){v.vx*=Math.max(0,1-dt*(hand?5.8:4.2));}
 v.vx*=Math.pow(.999,dt*60);v.vx=clamp(v.vx,-85,v.top/3.6);
 const front=rotatePoint(v,v.length*.35,8),rear=rotatePoint(v,-v.length*.35,8);
 const slope=terrainSlope(v.x),targetAngle=Math.atan(slope)+v.steer*clamp(speed/140,0,.38)*.55;
 v.av+=(targetAngle-v.angle)*dt*4.5;v.av*=Math.pow(.94,dt*60);v.angle+=v.av*dt;
 v.x+=v.vx*dt;
 const ground=terrainY(v.x),lowest= Math.max(terrainY(v.x-v.length*.4),terrainY(v.x+v.length*.4));
 v.vy+=G*dt;v.y+=v.vy*dt;
 const wheelR=v.wheelRadius;
 for(let i=0;i<2;i++){const w=v.wheels[i],dx=(i===0?-.29:.3)*v.length;const p=rotatePoint(v,dx,6);w.x=p.x;w.y=p.y+wheelR;const gy=terrainY(w.x)-wheelR;if(w.y>gy){w.y=gy;if(v.vy>0)v.vy*=-.12;v.y-=Math.max(0,p.y+wheelR-gy)*.45;w.spin+=v.vx*dt/wheelR}}
 const bodyBottom= v.y+v.width*.18;if(bodyBottom>lowest-4){const impact=v.vy;v.y=lowest-v.width*.18;v.vy=Math.min(0,-Math.max(0,impact)*.16);if(Math.abs(impact)>270&&damageEnabled){v.damage+=Math.abs(impact)*.045;v.angle+=clamp(v.av,-1,1)*.06;}}
 const groundAngle=Math.atan(slope);if(Math.abs(v.angle-groundAngle)>1.1&&speed>20&&damageEnabled){v.damage+=dt*3}
 const bodyVel=Math.hypot(v.vx,v.vy);if(damageEnabled){for(const o of obstacles){const cx=v.x+Math.cos(v.angle)*o.x*0;const dx=Math.abs(v.x-o.x);if(dx<(v.length*.42+o.w*.5)&&bodyBottom>o.y&&v.y-v.width<o.y+o.h&&speed>18){v.damage+=bodyVel*dt*.35;v.vx*=-.32;v.angle+=Math.sign(v.x-o.x)*.12;}}}
 const local=[[-v.length*.43,-v.width*.12],[v.length*.82,-v.width*.12],[-v.length*.8,-v.width*.9],[v.length*.42,-v.width*.9]];
 v.nodes.forEach((n,i)=>{const p=rotatePoint(v,local[i][0],local[i][1]);n.x=lerp(n.x,p.x,.25);n.y=lerp(n.y,p.y,.25)});
 applyBeamSolve();v.damage=clamp(v.damage,0,100);updateHUD()
}
function updateHUD(){if(!vehicle)return;$('#speed').textContent=String(Math.round(Math.abs(vehicle.vx)*.72)).padStart(3,'0');$('#gear').textContent=vehicle.vx<-.5?'R':vehicle.gear;$('#rpm').textContent=String(Math.round(vehicle.engine)).padStart(4,'0');$('#rpm-bar').style.width=clamp((vehicle.engine-800)/6000*100,5,100)+'%'}
function drawSky(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#819ba6');g.addColorStop(.58,'#c0c9c4');g.addColorStop(1,'#e0d8c7');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(239,239,221,.36)';for(let i=0;i<7;i++){const x=((i*410-cameraX*.12)%(W+500)+W+500)%(W+500)-120;ctx.beginPath();ctx.ellipse(x,130+(i%3)*55,130,24,0,0,TAU);ctx.fill()}}
function drawTerrain(){ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W+8;x+=8){const wx=x+cameraX;ctx.lineTo(x,terrainY(wx)-cameraY)}ctx.lineTo(W,H);ctx.closePath();const g=ctx.createLinearGradient(0,H*.65,0,H);g.addColorStop(0,'#65745e');g.addColorStop(1,'#35473e');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#d2c8ae';ctx.lineWidth=4;ctx.beginPath();for(let x=0;x<=W+8;x+=8){const y=terrainY(x+cameraX)-cameraY;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();ctx.strokeStyle='rgba(40,51,43,.45)';ctx.lineWidth=1;for(let x=0;x<W;x+=45){const y=terrainY(x+cameraX)-cameraY;ctx.beginPath();ctx.moveTo(x,y+15);ctx.lineTo(x+18,y+8);ctx.stroke()}}
function drawFacility(){for(let x=0;x<world.length;x+=500){const sx=x-cameraX*.7;if(sx<-150||sx>W+150)continue;ctx.fillStyle='#7e8886';ctx.fillRect(sx,terrainY(x)-cameraY-150,14,150);ctx.fillStyle='#d8ded8';ctx.fillRect(sx-14,terrainY(x)-cameraY-156,42,8);ctx.fillStyle='rgba(34,45,48,.22)';ctx.fillRect(sx+14,terrainY(x)-cameraY-145,5,140)}}
function drawObstacles(){for(const o of obstacles){const x=o.x-cameraX,y=o.y-cameraY;if(x<-200||x>W+200)continue;ctx.save();if(o.type==='barrel'){ctx.fillStyle='#b75a3e';ctx.fillRect(x-o.w/2,y,o.w,o.h);ctx.fillStyle='#e0a07a';ctx.fillRect(x-o.w/2,y+9,o.w,5);ctx.fillRect(x-o.w/2,y+o.h-14,o.w,5)}else{ctx.fillStyle=o.type==='crate'?'#8a7557':'#626d72';ctx.fillRect(x-o.w/2,y,o.w,o.h);ctx.strokeStyle='#b4b9b2';ctx.lineWidth=3;ctx.strokeRect(x-o.w/2,y,o.w,o.h);if(o.type==='barrier'){ctx.strokeStyle='#d5c9a5';ctx.lineWidth=8;for(let p=-o.w/2;p<o.w/2;p+=35){ctx.beginPath();ctx.moveTo(x+p,y+o.h);ctx.lineTo(x+p+25,y);ctx.stroke()}}}ctx.restore()}}
function drawCar(){const v=vehicle;ctx.save();ctx.translate(v.x-cameraX,v.y-cameraY);ctx.rotate(v.angle);
 const deform=clamp(v.damage/100,0,.5),L=v.length/2,top=-v.width*.95,floor=-v.width*.12;
 const roofShift=deform*20;
 // Suspension links remain visible between the body and independently rotating wheels.
 for(const dx of [-v.length*.29,v.length*.3]){ctx.strokeStyle='#30383d';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(dx,-v.width*.1);ctx.lineTo(dx*1.03,v.width*.02);ctx.stroke();ctx.strokeStyle='#d1d4d1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(dx,-v.width*.1);ctx.lineTo(dx*1.03,v.width*.02);ctx.stroke()}
 // Chassis outline is split into editable soft-body sections; strain bends the nose and roof.
 ctx.beginPath();ctx.moveTo(-L+deform*10,floor);ctx.lineTo(L*.78-deform*25,floor+deform*12);ctx.lineTo(L+deform*30,floor+deform*18);ctx.lineTo(L*.76,-v.width*.55);ctx.lineTo(L*.38,-v.width*.9-roofShift);ctx.lineTo(-L*.25,-v.width*.9+roofShift*.25);ctx.lineTo(-L*.55,-v.width*.45);ctx.closePath();
 ctx.fillStyle=v.color;ctx.fill();ctx.strokeStyle='#572d2b';ctx.lineWidth=3;ctx.stroke();
 ctx.fillStyle='#253b47';ctx.beginPath();ctx.moveTo(-L*.19,-v.width*.84+roofShift*.2);ctx.lineTo(L*.32,-v.width*.83-roofShift);ctx.lineTo(L*.62,-v.width*.57);ctx.lineTo(-L*.42,-v.width*.57);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(211,228,230,.65)';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(-L*.4,-v.width*.91, L*.6,3);
 // Headlights and tail lights
 ctx.fillStyle='#f5e7c5';ctx.fillRect(L*.88,-v.width*.28,12,8);ctx.fillStyle='#e55b4c';ctx.fillRect(-L*.98,-v.width*.3,9,9);
 ctx.fillStyle='#252b2f';ctx.fillRect(-L*.4,floor-3,L*.9,7);
 // Wheels, hubs and tread
 for(let i=0;i<2;i++){const w=v.wheels[i],dx=(i===0?-.29:.3)*v.length;ctx.save();ctx.translate(dx,v.width*.03);ctx.rotate(w.spin);const r=v.wheelRadius;ctx.fillStyle='#14191c';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.strokeStyle='#515b60';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#9aa4a6';ctx.beginPath();ctx.arc(0,0,r*.43,0,TAU);ctx.fill();ctx.fillStyle='#30383d';ctx.beginPath();ctx.arc(0,0,r*.16,0,TAU);ctx.fill();ctx.strokeStyle='#c2c9c8';ctx.lineWidth=2;for(let a=0;a<5;a++){ctx.rotate(TAU/5);ctx.beginPath();ctx.moveTo(r*.18,0);ctx.lineTo(r*.36,0);ctx.stroke()}ctx.restore()}
 if(v.damage>10){ctx.strokeStyle='rgba(25,28,30,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(L*.4,-v.width*.5);ctx.lineTo(L*.26,-v.width*.25);ctx.lineTo(L*.48,-v.width*.16);ctx.stroke()}
 ctx.restore();
 if(v.damage>1){ctx.fillStyle='rgba(10,15,18,.7)';ctx.fillRect(W-150,86,118,5);ctx.fillStyle=v.damage>60?'#d84f3d':'#e6a45d';ctx.fillRect(W-150,86,118*v.damage/100,5)}
}
function draw(){ctx.save();ctx.scale(zoom,zoom);ctx.translate(0,0);drawSky();drawFacility();drawTerrain();drawObstacles();drawCar();ctx.restore()}
function frame(t){requestAnimationFrame(frame);const dt=Math.min((t-last)/1000||0,.05);last=t;const rate=slow?.25:1;acc=Math.min(acc+dt*rate,.12);while(acc>=STEP){physics(STEP);acc-=STEP}const targetX=Math.max(0,vehicle.x-W*.32);cameraX=lerp(cameraX,targetX,Math.min(1,dt*4));const targetY=terrainY(vehicle.x)-H*.63;cameraY=lerp(cameraY,targetY,Math.min(1,dt*3));draw();fpsT+=dt;fpsN++;if(fpsT>.5){$('#fps').textContent=Math.round(fpsN/fpsT)+' FPS';fpsT=0;fpsN=0}}
function start(){makeVehicle('coupe');requestAnimationFrame(frame)}
$('#play').addEventListener('click',()=>{$('#home').classList.add('hidden');$('#panel').classList.remove('closed');toast('Sandbox loaded')});
$('#spawn').addEventListener('click',()=>makeVehicle($('#vehicle-select').value));
$('#reset-car').addEventListener('click',reset);
$('#paint').addEventListener('input',e=>{paint=e.target.value;$('#paint-value').textContent=paint.toUpperCase();vehicle.color=paint});
$('#wheel-size').addEventListener('input',e=>{wheelScale=Number(e.target.value);vehicle.wheelRadius=vehicle.wheel*wheelScale;$('#wheel-value').value=wheelScale.toFixed(2)+'×'});
$('#suspension').addEventListener('input',e=>{suspScale=Number(e.target.value);vehicle.suspension.forEach(s=>s.rest=35*suspScale);$('#susp-value').value=suspScale.toFixed(2)+'×'});
$('#damage-toggle').addEventListener('click',()=>{damageEnabled=!damageEnabled;$('#damage-toggle').textContent='▣ Damage: '+(damageEnabled?'ON':'OFF');toast('Damage '+(damageEnabled?'enabled':'disabled'))});
$('#slowmo').addEventListener('click',()=>{slow=!slow;$('#slowmo').textContent='◷ Slow motion: '+(slow?'ON':'OFF')});
$('#menu-toggle').addEventListener('click',()=>$('#panel').classList.toggle('closed'));
$('#close-panel').addEventListener('click',()=>$('#panel').classList.add('closed'));
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowDown','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='Escape'){if(!$('#garage').classList.contains('hidden'))closeGarage();else closeRadial();return}if(e.code==='KeyQ'){if($('#radial-menu').classList.contains('hidden'))openRadial();else closeRadial();return}if(e.code==='KeyG'){openGarage();return}if(e.code==='KeyR')reset();if(e.code==='KeyF')flip();if(e.code==='KeyH'){$('#panel').classList.toggle('closed');$('.topbar').style.display=$('.topbar').style.display==='none'?'flex':'none'}if(e.code==='Equal'||e.code==='NumpadAdd')zoom=clamp(zoom+.08,.7,1.5);if(e.code==='Minus'||e.code==='NumpadSubtract')zoom=clamp(zoom-.08,.7,1.5)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());

let garageSelection='coupe';
const garageData={
 coupe:{name:'NG COUPE',type:'SPORT / REAR WHEEL DRIVE',drive:'RWD',engine:'2.0L TURBO',power:'280 HP',weight:'1,240 KG',top:'230 KM/H',paint:'REDLINE'},
 pickup:{name:'NG UTILITY',type:'UTILITY / ALL WHEEL DRIVE',drive:'AWD',engine:'3.2L DIESEL',power:'210 HP',weight:'1,860 KG',top:'185 KM/H',paint:'SANDSTONE'},
 rally:{name:'NG RALLY',type:'RALLY / ALL WHEEL DRIVE',drive:'AWD',engine:'2.0L TURBO',power:'340 HP',weight:'1,120 KG',top:'255 KM/H',paint:'RALLY GREEN'}
};
function openGarage(){garageSelection=vehicleType;syncGarage();$('#garage').classList.remove('hidden');$('#radial-menu').classList.add('hidden');$('#panel').classList.add('closed');}
function closeGarage(){$('#garage').classList.add('hidden')}
function openRadial(){closeGarage();$('#radial-menu').classList.remove('hidden');$('#panel').classList.add('closed')}
function closeRadial(){$('#radial-menu').classList.add('hidden')}
function syncGarage(){
 const d=garageData[garageSelection];if(!d)return;
 document.querySelectorAll('.garage-car-choice').forEach(b=>b.classList.toggle('selected',b.dataset.vehicle===garageSelection));
 $('#garage-vehicle-name').textContent=d.name;$('#garage-vehicle-type').textContent=d.type;
 $('#garage-drive').textContent=d.drive;$('#garage-engine').textContent=d.engine;$('#garage-power').textContent=d.power;$('#garage-weight').textContent=d.weight;$('#garage-top').textContent=d.top;
 $('#garage-car-art').className='garage-car-art '+(garageSelection==='pickup'?'pickup':'');
 const color=$('#garage-paint').value;$('#garage-car-art').querySelector('svg path').setAttribute('fill',color);
 $('#garage-paint-value').textContent=color.toUpperCase();
}
function repairVehicle(){vehicle.damage=0;vehicle.vx*=.3;vehicle.vy=0;vehicle.beams.forEach(b=>b.broken=false);vehicle.parts.forEach(p=>p.detached=false);toast('Vehicle repaired')}
document.querySelectorAll('.garage-car-choice').forEach(b=>b.addEventListener('click',()=>{garageSelection=b.dataset.vehicle;$('#garage-paint').value=garageSelection==='pickup'?'#c7a66b':garageSelection==='rally'?'#568c72':'#d84f3d';syncGarage()}));
$('#garage-paint').addEventListener('input',e=>{paint=e.target.value;$('#garage-paint-value').textContent=paint.toUpperCase();$('#garage-car-art').querySelector('svg path').setAttribute('fill',paint)});
document.querySelectorAll('.paint-swatches button').forEach(b=>b.addEventListener('click',()=>{$('#garage-paint').value=b.dataset.color;$('#garage-paint').dispatchEvent(new Event('input'))}));
$('#garage-wheel').addEventListener('input',e=>{wheelScale=Number(e.target.value);$('#garage-wheel-value').textContent=wheelScale.toFixed(2)+'×';$('#wheel-size').value=wheelScale;$('#wheel-value').value=wheelScale.toFixed(2)+'×'});
$('#garage-suspension').addEventListener('input',e=>{suspScale=Number(e.target.value);$('#garage-susp-value').textContent=suspScale.toFixed(2)+'×';$('#suspension').value=suspScale;$('#susp-value').value=suspScale.toFixed(2)+'×'});
$('#garage-open').addEventListener('click',openGarage);$('#garage-close').addEventListener('click',closeGarage);
$('#garage-spawn').addEventListener('click',()=>{paint=$('#garage-paint').value;$('#paint').value=paint;$('#paint-value').value=paint.toUpperCase();makeVehicle(garageSelection);closeGarage();$('#home').classList.add('hidden');toast('Vehicle delivered from garage')});
$('#radial-open').addEventListener('click',openRadial);$('#radial-close').addEventListener('click',closeRadial);
document.querySelectorAll('.radial-item').forEach(b=>b.addEventListener('click',()=>{
 const action=b.dataset.action;closeRadial();
 if(action==='garage')openGarage();if(action==='reset')reset();if(action==='repair')repairVehicle();
 if(action==='slow'){$('#slowmo').click()}if(action==='damage')$('#damage-toggle').click();if(action==='flip')flip();
}));
\nstart();