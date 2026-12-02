import * as T from 'three';
import {createRescueBoatMesh, createTinHouseMesh, createCorrugatedTinTexture, createPlasterWallTexture, createBambooWeaveTexture, createContactShadowTexture, createTropicalVegetationGroup, createSchoolShelterMesh, createCanalBridgeMesh} from './graphics/proceduralAssets';
import {createHuman, poseHuman} from './graphics/humanFigure';
import {FloodWaterSurface,sampleWaterHeight} from './graphics/waterAndEffects';
import {VesselFoam} from './graphics/vesselFoam';
import {landingSign} from './graphics/charLife';
import {expeditionSound} from './expeditionSound';
import {RadioVoice} from './audio/radioVoice';
import type {TreePlacement} from './world/mapData';

const chapters=['গ্রামের শুরু','পানিবন্দি গ্রাম','অজানা রহস্য','হারিয়ে যাওয়া মানুষ','শেষ সত্য'];
const stops=[
 {c:0,x:0,z:32,title:'ঘাটের রেডিও',task:'ঘাটে ভিড়ে রেডিওর ডাক শুনুন।',action:'রেডিও ধরুন',result:'শিউলি আর তার মা নিখোঁজ। ঘাটে রাখা খাতার মলাটে শাপলা স্কুলের সিল।',voice:'ভাই, মা আর আমি বারান্দায় দাঁড়িয়ে আছি। শেষ সিঁড়িটাও ডুবে গেল। সবুজ দরজাটা দেখছেন?'},
 {c:1,x:-5,z:7,title:'ডুবে যাওয়া শ্রেণিকক্ষ',task:'ভাঙা সাঁকোর বাঁ পাশ দিয়ে স্কুলের বেঞ্চের কাছে যান।',action:'ভেজা খাতা খুলুন',result:'হাজিরা খাতায় শিউলির নামের পাশে আঁকা তিনটি চায়ের কাপ। বাজারের দোকানটা খুঁজে দেখুন।',voice:''},
 {c:1,x:6,z:-9,title:'জলমগ্ন বাজার',task:'বাজারে খাতার চিহ্নের সঙ্গে দোকানটি মেলান।',action:'দোকান শনাক্ত করুন',result:'চায়ের কৌটার নিচে একটি চিরকুট। “পুরোনো ঘরের আলো জ্বললে পশ্চিমের জানালা দেখো।”',voice:''},
 {c:2,x:-6,z:-29,title:'পুরোনো ঘরের আলো',task:'পরিত্যক্ত বাড়ির ঘাটে গিয়ে চিরকুটের নির্দেশ অনুসরণ করুন।',action:'ঘরটি খুঁজে দেখুন',result:'পশ্চিমের জানালায় কুপির সামনে ঘুরছে টিনের পাখা। তাই আলো জ্বলে-নেভে। জানালার তলায় সবুজ দরজার নকশা।',voice:''},
 {c:3,x:6,z:-51,title:'সবুজ দরজার বারান্দা',task:'কলাবাগানের পাশে সবুজ দরজায় নৌকা ভেড়ান। শিউলি আর তার মাকে তুলুন।',action:'দড়ি বেঁধে তুলুন',result:'শিউলি বলল, “আলোটা আমিই রেখেছিলাম। পানি বাড়লে যেন কেউ আমাদের খুঁজে পায়।”',voice:'সবুজ দরজাটা দেখতে পাচ্ছেন? মা সাঁতার জানেন না। নৌকাটা বারান্দার পাশে একটু ধরে রাখবেন?'},
 {c:4,x:-5,z:-72,title:'উঁচু স্কুলঘাট',task:'দুজনকে নিয়ে উঁচু স্কুলঘাটে যান। গতি কমিয়ে আশ্রয়কেন্দ্রে নামান।',action:'আশ্রয়ে নামান',result:'শিউলি আর তার মা নিরাপদে। স্কুলের খাতায় দুজনের নাম উঠল। সেই রাতের আলো ছিল সাহায্যের সংকেত।',voice:'শাপলা স্কুল থেকে বলছি। ওঁরা দুজনেই নিরাপদে পৌঁছেছেন। আমাদের লোকজন সঙ্গে আছেন, ভেতরে নিয়ে যাচ্ছেন।'}
];
const key='floodguard.villageStory.1';
export function startVillageStory(host:HTMLElement){
 host.innerHTML='<div class="view"></div><header><small>বাংলাদেশ ফ্লাডগার্ড</small><b></b><span></span></header><aside aria-live="polite"></aside><section class="film"><small></small><h1></h1><p></p><div></div></section><footer><div class="pad"><button data-key="w">▲</button><button data-key="a">◀</button><button data-key="s">▼</button><button data-key="d">▶</button></div><button class="act"></button><button class="pause">বিরতি</button></footer>';
 const el=<E extends HTMLElement>(s:string)=>host.querySelector<E>(s)!;
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));el('.view').append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.15,430);
 scene.background=new T.Color(0xc0d9d9);scene.fog=new T.FogExp2(0xc0d9d9,.008);
 scene.add(new T.HemisphereLight(0xffedd1,0x546b53,2.15));const sun=new T.DirectionalLight(0xffdc9c,2.3);sun.position.set(-32,44,18);scene.add(sun);
 const water=new FloodWaterSurface('Low'),wake=new VesselFoam(),boat=createRescueBoatMesh();scene.add(water.mesh,wake.mesh,boat.root);
 const tin=createCorrugatedTinTexture(),weave=createBambooWeaveTexture(),plaster=createPlasterWallTexture(),shadow=createContactShadowTexture();
 const shapes:Record<string,T.Matrix4[]>={},unit=new T.BoxGeometry(),dummy=new T.Object3D();
 function box(x:number,y:number,z:number,w:number,h:number,d:number,col:string,tilt=0){dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,tilt);dummy.updateMatrix();(shapes[col]??=[]).push(dummy.matrix.clone());}
 function house(x:number,z:number,w:number,d:number,color:number,rot=0){scene.add(createTinHouseMesh({id:'village',name:'',banglaName:'',x,z,width:w,depth:d,roofColor:color,rotationY:rot,wallStyle:'bamboo'},tin,weave,plaster,shadow));}
 const trees:TreePlacement[]=[];
 for(let i=0;i<36;i++)for(const side of [-1,1]){
  const z=53-i*4.2,bank=side*(25+Math.sin(i*.65)*3);
  box(bank,-.25,z,20,1.25,4.5,'#76694a');box(bank+side*2,.42,z,2,.12,4.55,'#a48259');
  if(i%3===0)house(bank+side*6,z,5,4,[0x827a73,0x99735d,0x648885][i/3%3],side*.16);
  trees.push({x:bank+side*(i%4===0?13:4),z:z+1,scale:1+i%3*.17,rotationY:i,kind:(['bamboo','banana','mango','coconut'] as const)[i%4]});
  if(i%2===0)for(let n=0;n<8;n++)box(bank-side*(10+n%3),.18,z+n*.38,.09,.8,.09,'#82944f',.18);
 }
 scene.add(createTropicalVegetationGroup(trees));
 const school=createSchoolShelterMesh(2,tin,shadow).root;school.position.set(-19,-1,5);school.rotation.y=Math.PI/2;scene.add(school);
 for(let n=0;n<4;n++){box(-9-n*.5,.53,4+n*1.4,2.3,.22,.7,'#79513b');box(-9-n*.5,.67,4+n*1.4,.58,.06,.43,'#b7b296');}
 const refuge=school.clone();refuge.position.set(-21,.75,-73);scene.add(refuge);
 for(let i=0;i<3;i++){let z=-4-i*6;house(15,z,4,4,0x97755a,Math.PI/2);landingSign(scene,12,z,['চায়ের দোকান','মুদি দোকান','দোকান বন্ধ'][i]);box(11,.68,z,2,.24,3,'#715037');}
 for(let n=0;n<10;n++){if(n===4||n===5)continue;box(n-2,.85,19,1.05,.2,1.1,'#b99a5d',n===3?-.45:0);}
 const bridge=createCanalBridgeMesh().root;bridge.position.set(30,0,18);bridge.scale.setScalar(.72);scene.add(bridge);
 house(-14,-30,7,7,0x545853,Math.PI/2);house(14,-51,6,6,0x74877a,-Math.PI/2);
 box(10.8,1.65,-51,.21,2.7,1.5,'#22674e');
 for(const s of stops){box(s.x+Math.sign(s.x||1)*4,.48,s.z,3.8,.35,3,'#886849');}
 landingSign(scene,-9,9,'শাপলা বিদ্যালয়');landingSign(scene,-10,-27,'পশ্চিমের ঘর');landingSign(scene,-9,-70,'আশ্রয়কেন্দ্র');
 // Shallow rice terraces and muddy levees run behind the riparian houses.
 for(const side of [-1,1])for(let r=0;r<5;r++){
  const x=side*(45+r*3);box(x,.09,-8,.45,.35,69,'#84704e');
  for(let j=0;j<75;j++)box(x+side,.16,24-j*.87,.1,.72,.13,'#87964d',Math.sin(j)*.18);
 }
 box(-10,1.95,4,.16,1.45,3.3,'#30473e');box(-9.88,2,4,.09,.05,1.7,'#cfceb0');
 // Open tea counter with a kettle, cups and a raised grocery shelf.
 box(10.9,1.03,-4,1,.74,2.5,'#825c3d');box(10.8,1.58,-4,.45,.42,.45,'#a7aaa0');
 for(let j=0;j<4;j++){box(10.6,1.48,-4.9+j*.29,.16,.18,.16,'#d1b492');box(11,1.2,-10+j*.6,.6,.6,.48,'#b79b69');}
 for(let j=0;j<9;j++)box(12.8,.98+j*.22,-16,.13,.17,2.8,'#586569');
 for(const [x,z] of [[-11,26],[10,-20],[-11,-61]]){box(x,.16,z,1.2,.5,4,'#473c2e');for(const side of [-1,1])box(x+side*.7,.47,z,.16,.65,4.2,'#74513b',side*.21);box(x,.5,z,1.35,.14,.45,'#a0845c');}
 for(const [color,matrices] of Object.entries(shapes)){const inst=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color}),matrices.length);matrices.forEach((m,i)=>inst.setMatrixAt(i,m));scene.add(inst);}
 const lamp=new T.Mesh(new T.SphereGeometry(.38),new T.MeshBasicMaterial({color:0xffc157}));lamp.position.set(-10,2.1,-29);scene.add(lamp);
 const fish=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshStandardMaterial({color:0x526b63}),18);scene.add(fish);
 const people=[createHuman({outfit:'salwar',primary:0xdf9258,secondary:0x266351,age:'child',height:1.32}),createHuman({outfit:'saree',primary:0x897697,secondary:0xba977a})];
 const marker=new T.Mesh(new T.TorusGeometry(1.35,.065,8,48),new T.MeshBasicMaterial({color:0xffdc75}));marker.rotation.x=Math.PI/2;scene.add(marker);
 let ambience:ReturnType<typeof expeditionSound>|undefined;
 const radio=new RadioVoice(.9),keys=new Set<string>();let step=0,speed=0,heading=0,time=0,modal=true,intro=true,slide=0,said=-1;
 try{const saved=Number(localStorage.getItem(key));if(Number.isInteger(saved)&&saved>=0&&saved<=stops.length)step=saved;}catch{}
 function save(){try{localStorage.setItem(key,String(step));}catch{}}
 function passengers(){people.forEach((p,i)=>{const riding=step===5;poseHuman(p,riding,riding);(riding?boat.root:scene).add(p);p.position.set(riding?(i-.5)*.75:step===6?-8:9,riding?.65:.7,riding?.4:step===6?-72+i:-51+i);});}
 function launchFromCheckpoint(){const prev=stops[Math.max(0,step-1)];boat.root.position.set(step?prev.x:0,0,step?prev.z:43);passengers();}
 const film=el('.film'),buttons=el('.film div'),caption=el('aside'),act=el<HTMLButtonElement>('.act');
 function panel(label:string,title:string,body:string,actions:[string,()=>void][]){modal=true;speed=0;keys.clear();ambience?.active(false);film.hidden=false;el('.film small').textContent=label;el('.film h1').textContent=title;el('.film p').textContent=body;buttons.replaceChildren();for(const [name,fn] of actions){const b=document.createElement('button');b.textContent=name;b.onclick=fn;buttons.append(b);}buttons.querySelector('button')?.focus();}
 function play(){ambience??=expeditionSound(.35);ambience.active(true);ambience.resume();intro=false;modal=false;film.hidden=true;caption.textContent='';}
 function opening(){const shots=[['ঘাটের শেষ ডাক','আপনি ভোলার এক গ্রামের উদ্ধার নৌকার মাঝি। পানি উঠছে। রেডিওতে শিউলির ডাক এল, তারপর যোগাযোগ থেমে গেল।'],['ভাঙা সাঁকোর ওপারে','স্কুল আর বাজার ডুবে গেছে। বাঁশের সাঁকো এড়িয়ে খাল ধরুন। ভেজা খাতা আর দোকানের চিহ্ন আপনাকে পরের ঘাট দেখাবে। নৌকা চালাতে তীরচিহ্ন বা WASD, ঘাটে কাজ করতে E চাপুন।'],['পশ্চিমের আলো','নির্জন বাড়ির আলোটা কে জ্বালায়? সূত্র ধরে শিউলি আর তার মাকে খুঁজে উঁচু ঘাটে ফিরিয়ে আনুন।']];panel('বাংলাদেশ ফ্লাডগার্ড',...shots[slide] as [string,string],[[slide===2?'হাল ধরুন':'পরের দৃশ্য',()=>{if(++slide===3)play();else opening();}],['সরাসরি শুরু',play]]);}
 function finish(){intro=false;panel('গল্পের সমাপ্তি','শেষ সত্য',stops[5].result,[['আবার গল্প শুরু',()=>{step=0;save();slide=0;intro=true;said=-1;launchFromCheckpoint();opening();}]]);}
 function resolve(){const item=stops[step];if(!item)return;const sound=step===4?'দড়ি ধরছি! একজন একজন করে উঠুন।':step===5?item.voice:said===step?'':item.voice;step++;save();passengers();if(sound){radio.say(sound);caption.textContent=sound;}if(step===6){finish();return;}panel(chapters[item.c],item.title,item.result,[['এগিয়ে যান',play]]);}
 function choice(){if(modal||step>=6)return;const s=stops[step];if(Math.hypot(boat.root.position.x-s.x,boat.root.position.z-s.z)>5||Math.abs(speed)>2.5)return;
 if(step===2||step===3){const market=step===2;const opts=market?['মুদি দোকান','চায়ের দোকান','বন্ধ দোকান']:['উত্তরের দরজা','পশ্চিমের জানালা','দক্ষিণের উঠান'];panel(chapters[s.c],s.title,market?'খাতায় তিনটি কাপ আঁকা ছিল। কোন দোকানে খুঁজবেন?':'চিরকুটে কোন জায়গার কথা ছিল?',opts.map((label,i)=>[label,()=>{if(i===1)resolve();else el('.film p').textContent=market?'এখানে কৌটা নেই। কাপের চিহ্নটা মনে করুন।':'এখানে আলো পৌঁছায় না। পশ্চিম পাশটা দেখুন।';}]));}else resolve();}
 act.onclick=choice;el('.pause').onclick=()=>{if(!modal)panel('বিরতি',chapters[stops[step].c],stops[step].task,[['খেলায় ফিরুন',play]]);};
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k.startsWith('arrow'))e.preventDefault();if(!modal){keys.add(k);if(k==='e'&&!e.repeat)choice();}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();speed=0;});
 document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key!);};b.onlostpointercapture=()=>keys.delete(b.dataset.key!);});
 launchFromCheckpoint();if(!step)opening();else if(step===6)finish();else panel('গল্প চালিয়ে যান',chapters[stops[step].c],stops[step].task,[['হাল ধরুন',play]]);
 const look=new T.Vector3();let last=performance.now(),previousPad=false,previousNav=false;
 function frame(now:number){requestAnimationFrame(frame);const dt=Math.min(.06,(now-last)/1000);last=now;time+=dt;const pos=boat.root.position,s=stops[Math.min(5,step)];
 const pad=navigator.getGamepads?.()[0];const pressed=!!pad?.buttons[0]?.pressed;const nav=pad?.buttons[15]?.pressed?1:pad?.buttons[14]?.pressed?-1:0;
 if(modal&&nav&&!previousNav){const opts=Array.from(buttons.querySelectorAll('button'));opts[(opts.indexOf(document.activeElement as HTMLButtonElement)+nav+opts.length)%opts.length]?.focus();}previousNav=!!nav;
 if(pressed&&!previousPad){if(modal)(buttons.contains(document.activeElement)?document.activeElement as HTMLButtonElement:buttons.querySelector('button'))?.click();else choice();}previousPad=pressed;
 if(!modal){const throttle=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))-(pad?.axes[1]||0);const turn=Number(keys.has('a')||keys.has('arrowleft'))-Number(keys.has('d')||keys.has('arrowright'))-(pad?.axes[0]||0);
 speed=T.MathUtils.damp(speed,Math.abs(throttle)>.16?throttle*8:0,2,dt);heading+=Math.abs(turn)>.14?turn*dt*1.45:0;const x=T.MathUtils.clamp(pos.x-Math.sin(heading)*speed*dt,-8,8),z=T.MathUtils.clamp(pos.z-Math.cos(heading)*speed*dt,-78,48);
 if(x>-3.6&&Math.abs(z-19)<2.1){speed=0;}else{pos.x=x;pos.z=z;}
 const distance=Math.hypot(pos.x-s.x,pos.z-s.z);marker.position.set(s.x,.36,s.z);act.disabled=distance>5||Math.abs(speed)>2.5;act.textContent=distance>5?s.title+' · '+Math.ceil(distance)+' মি':Math.abs(speed)>2.5?'গতি কমান':s.action+' · E';
 el('header b').textContent=chapters[s.c];el('header span').textContent=s.task;if(s.voice&&distance<10&&said!==step){said=step;const call=step===5?'স্কুলঘাট থেকে বলছি। নৌকায় যাঁরা আছেন, তাঁদের এখানে নামান। আমরা নাম লিখে সবাইকে ভেতরে নিয়ে যাব।':s.voice;radio.say(call);caption.textContent=call;}
 }
 boat.root.rotation.y=heading;boat.root.position.y=sampleWaterHeight(pos.x,pos.z,time)+.1;boat.root.rotation.z=.025*Math.sin(time*1.6);boat.propeller.rotation.z+=speed*dt*4;
 ambience?.update(4,Math.abs(speed),Math.abs(speed)/8,Math.max(0,1-Math.abs(pos.z+9)/18),0,0,0,.15,.4,0,!radio.player.paused);
 water.update(dt,false);wake.trail(pos.x,pos.z,heading,speed,time,5,1.7);wake.update(time);lamp.scale.setScalar(.8+.3*Math.sin(time*4));for(let i=0;i<18;i++){dummy.position.set(7*Math.sin(time*.22+i),.08,-62+i*5+Math.cos(time+i));dummy.scale.set(.09,.06,.34);dummy.rotation.set(0,time*.12+i,0);dummy.updateMatrix();fish.setMatrixAt(i,dummy.matrix);}fish.instanceMatrix.needsUpdate=true;
 const dusk=step===3||intro&&slide===2;sun.intensity=T.MathUtils.damp(sun.intensity,dusk?.65:2.3,2,dt);(scene.background as T.Color).lerp(new T.Color(dusk?0x8b919c:0xc0d9d9),Math.min(1,dt*2));(scene.fog as T.FogExp2).color.copy(scene.background as T.Color);
 const inspecting=modal&&!intro&&(step===2||step===3)&&buttons.children.length===3;
 const center=inspecting?new T.Vector3(step===2?13:-12,1.4,step===2?-9:-29):intro?new T.Vector3([0,-9,-12][slide]??0,1,[32,6,-29][slide]??32):pos;
 const target=inspecting?new T.Vector3(step===2?4:-3,3,center.z+5):intro?new T.Vector3(center.x+10*Math.cos(time*.12),6,center.z+11):new T.Vector3(pos.x+Math.sin(heading)*8,5,pos.z+Math.cos(heading)*8);
 camera.position.lerp(target,1-Math.exp(-dt*5));look.copy(center);look.y+=1;camera.lookAt(look);renderer.render(scene,camera);}
 const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};addEventListener('resize',resize);resize();camera.position.set(8,7,44);requestAnimationFrame(frame);
}
