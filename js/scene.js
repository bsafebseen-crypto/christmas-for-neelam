// Winter Reverie, adapted from allrightCyou/Christmas-Star-Tree, f9ba9eb.
// Three.js r160. See THIRD_PARTY_NOTICES.md for credits.
import { world as options } from './world.js';
import { createMemories } from './memories.js';
import * as THREE from '../assets/vendor/three.module.js';
import { config as CONFIG } from './config.js';
import { createOrnaments } from './ornaments.js';
const {EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoomEnvironment, mergeGeometries} = THREE;

let scene, camera, renderer, composer, mainGroup, snowData=[], snowDummy=new THREE.Object3D();
const STATE={mode:'TREE',rotation:{x:0,y:0}};
const valleyPresets={
  dawn:{day:.68,dusk:.42,dawn:1,sunX:.82,sunY:.22},
  noon:{day:1,dusk:0,dawn:0,sunX:.66,sunY:.78},
  dusk:{day:.72,dusk:1,dawn:0,sunX:.84,sunY:.18},
  night:{day:0,dusk:0,dawn:0,sunX:.5,sunY:.3}
};
const openingShot={endPosition:new THREE.Vector3(),endTarget:new THREE.Vector3()};
const holidayFlight={state:'idle',age:0,duration:14.0,curve:null,cameraRig:null,lookRig:null,resolve:null,hasPlayed:false,cameraStartPosition:new THREE.Vector3(),cameraStartTarget:new THREE.Vector3(),cameraReturnStartPosition:new THREE.Vector3(),cameraReturnStartTarget:new THREE.Vector3(),worldPosition:new THREE.Vector3(),cameraPosition:new THREE.Vector3(),cameraTarget:new THREE.Vector3(),cameraLocalOffset:new THREE.Vector3(),cameraLocalTarget:new THREE.Vector3(),returnPosition:new THREE.Vector3(),returnTarget:new THREE.Vector3(),pathTangent:new THREE.Vector3(),yawQuaternion:new THREE.Quaternion(),finalCameraPosition:new THREE.Vector3(),finalCameraTarget:new THREE.Vector3(),returnFov:42,cameraReturnStartFov:42,finalFov:42,exposureBase:1.2};
let particleTreePoints=null,particleTreeProgress=0,particleTreeVisibility=0,particleTreeEnabled=false;
const particleGather={age:0,amount:0};
const treeOffset=0;
const batches = [];
const batchDummy = new THREE.Object3D();
const tempV = new THREE.Vector3(), tempV2 = new THREE.Vector3();
let dustPoints, dustHome, dustScatter, starGlow, floorMesh;
let treeBlend = 1, elapsed = 0, batchesAtRest=false;
let galaxyPoints, spiralLights, spiralRibbon, skyBackdrop, groundHalo;
let starParticles, ribbonStream, ribbonArc, fireworkPoints, fireworkStarts=[], spiralHalo, haloLevel=0;
const ribbonBaseColor=new THREE.Color(0xffbb32).multiplyScalar(1.35);
const buildDefaults=Object.freeze({duration:8.4,glow:1.6,swirl:1.2,starTurns:1.5,ribbon:1,halo:1.15,haloAlways:true,fireworks:6});
const buildSettings={...buildDefaults};
const fireworks={clock:99,flash:0,fired:false};
const dreamSettings={brightness:1.8,aurora:1.5};
// Multipliers preserve the accepted 3D field at their default value of one.
const galaxyDefaults=Object.freeze({range:1,randomness:1,tilt:.62,roll:.22,thickness:1,depth:1});
const galaxySettings={...galaxyDefaults};
function syncGalaxyUniforms(){
  if(!galaxyPoints)return;
  const u=galaxyPoints.material.uniforms;
  u.uRandomness.value=galaxySettings.randomness;u.uTilt.value=galaxySettings.tilt;u.uRoll.value=galaxySettings.roll;
  u.uThickness.value=galaxySettings.thickness;u.uDepthScale.value=galaxySettings.depth;
}
const valleyState={period:'night',weather:'snow',day:0,dusk:0,snow:1,wind:.32,immersive:false,view:'tree',pointerX:0,pointerY:0,parallax:true,autoRotate:true};
const shotTarget=new THREE.Vector3(0,1,0),shotPosition=new THREE.Vector3(0,3,52);
const valleyDay={value:0},valleyDusk={value:0},valleyDawn={value:0};
const valleySunPosition={value:new THREE.Vector2(.5,.3)},valleySunStrength={value:0},valleySunDirection=new THREE.Vector3(0,.35,.94);
const valleyNightFog=new THREE.Color(0x09172d),valleyDayFog=new THREE.Color(0x94b9d1),valleyDuskFog=new THREE.Color(0xc98978),valleyDawnFog=new THREE.Color(0xd8a991),valleyFogColor=new THREE.Color();
let valleyRoot,valleySmoke,valleyMist,valleyHemi,valleyAmbient,valleySun,valleyWarmPool;
function updateValley(dt) {
  const preset=valleyPresets[options.weather==='sun'?'noon':options.period];
  const storm=options.weather==='blizzard';
  const wet=options.weather==='rain';
  const heavy=storm||options.weather==='heavy';
  valleyState.wind=storm?options.wind+1.45:options.wind;
  const count=Math.round(CONFIG.snow.count*options.amount*(heavy?1:.57));
  snowPoints.geometry.setDrawRange(0,count);
  snowPoints.material.uniforms.uSize.value=options.size;
  CONFIG.snow.speed=4.5*options.speed*(storm?1.8:heavy?1.25:1);
  skyBackdrop.material.uniforms.uRain.value=rain.material.opacity/.56;
  rain.material.opacity=THREE.MathUtils.damp(rain.material.opacity,wet?.56:0,2,dt);
  rain.visible=rain.material.opacity>.004;
  rain.material.uniforms.uRainTime.value=elapsed;
  rain.material.uniforms.uAlpha.value=rain.material.opacity;
  rain.material.uniforms.uWind.value=options.wind;
  windows.color.set(0xffbc58).multiplyScalar((2.3+Math.sin(elapsed*6)*.11+.1*Math.sin(elapsed*15))*(1-valleyState.day*.8)+cabinFlash*2);
  fireLight.intensity=12*(1-valleyState.day*.87)*(1+.13*Math.sin(elapsed*9))+cabinFlash*55;
  cabinFlash=Math.max(0,cabinFlash-dt*.42);
  if(renderer.shadowMap.enabled&&Math.abs(valleyDay.value-preset.day)>.01)renderer.shadowMap.needsUpdate=true;
  valleyState.day=THREE.MathUtils.damp(valleyState.day,preset.day,2,dt);valleyState.dusk=THREE.MathUtils.damp(valleyState.dusk,preset.dusk,2,dt);
  valleyDay.value=valleyState.day;valleyDusk.value=valleyState.dusk;valleyDawn.value=THREE.MathUtils.damp(valleyDawn.value,preset.dawn||0,1.8,dt);
  valleySunPosition.value.x=THREE.MathUtils.damp(valleySunPosition.value.x,preset.sunX,1.7,dt);
  valleySunPosition.value.y=THREE.MathUtils.damp(valleySunPosition.value.y,preset.sunY,1.7,dt);
  const sunVisibility=THREE.MathUtils.smoothstep(valleyState.day,.04,.5);
  valleySunStrength.value=THREE.MathUtils.damp(valleySunStrength.value,sunVisibility,2.2,dt);
  valleySunDirection.set((valleySunPosition.value.x-.5)*1.5,Math.max(.22,valleySunPosition.value.y*1.25),.72).normalize();
  const target=wet||options.weather==='clear'||options.weather==='sun'?0:1;
  valleyState.snow=THREE.MathUtils.damp(valleyState.snow,target,2.5,dt);
  valleyHemi.intensity=.16+valleyState.day*.4;valleyAmbient.intensity=.06+valleyState.day*.09;
  valleySun.intensity=.04+valleySunStrength.value*(.62+valleySunPosition.value.y*.58);
  const warmSun=Math.max(valleyState.dusk,valleyDawn.value*.78);
  valleySun.color.setRGB(1,THREE.MathUtils.lerp(.94,.68,warmSun),THREE.MathUtils.lerp(.84,.43,warmSun));
  valleySun.position.copy(valleySunDirection).multiplyScalar(110);
  if(valleyWarmPool)valleyWarmPool.intensity=10*(1-valleyState.day*.82);
  valleyFogColor.copy(valleyNightFog).lerp(valleyDayFog,valleyState.day).lerp(valleyDawnFog,valleyDawn.value*.24).lerp(valleyDuskFog,valleyState.dusk*.42);
  scene.fog.color.copy(valleyFogColor);
  const fogTarget=.0013+valleyState.day*.0003+valleyState.dusk*.00025+(storm?.009:wet?.004:.0002);
  scene.fog.density=THREE.MathUtils.damp(scene.fog.density,fogTarget,2,dt);
  if(valleySmoke){valleySmoke.material.uniforms.uTime.value=elapsed;valleySmoke.material.uniforms.uWind.value=valleyState.wind;}
  const drift=valleyRoot?.getObjectByName('ridge-spindrift');if(drift){drift.material.uniforms.uTime.value=elapsed;drift.material.uniforms.uWind.value=valleyState.wind;}
  if(valleyMist){
    const uniforms=valleyMist.material.uniforms;
    uniforms.uTime.value=elapsed;uniforms.uWind.value=valleyState.wind;
    uniforms.uBrightness.value=.18+valleyState.day*.82+valleyDawn.value*.12+valleyState.dusk*.08;
  }
  if(snowPoints){snowPoints.material.uniforms.uWeather.value=valleyState.snow*(heavy?1.4:1);snowPoints.visible=valleyState.snow>.005;}
}
const fixedBatchNames=new Set(['trunk','layered-fir','fir-needles','faceted-five-point-star','burgundy-gifts','ivory-gifts','gift-ribbons','gift-bows']);
let dreamOrbitTime=0;
const dreamMotion={active:false,returning:false,age:0,from:0,leafFrom:1,burstAge:10,speed:1,starAngle:0,starSpeed:0,starYaw:0,starSway:0,starFrom:0,starTo:0,autoTurn:.09};
let treeSpotlight;
let restingScene;
const restState={awake:0,age:10,target:0};
const foliageUniform={value:1};
// Opening build progress: 0 = scattered stardust, 1 = complete tree. Fuses from the star downward.
const buildUniform={value:1},buildGlowUniform={value:buildDefaults.glow},starRevealUniform={value:1};
let buildSettled=true;
const buildLanding=y=>.08+.62*(1-THREE.MathUtils.clamp((y+12.3)/28,0,1));
const returnUniform={value:0},returnFlag={value:0},returnLeafStart={value:0};
const foliageNames=new Set(['trunk','layered-fir','fir-needles']);
function dissolveFoliage(material) {
  // Opaque stochastic dissolve preserves depth ordering without sorting thousands of needles.
  material.onBeforeCompile=shader=>{
    shader.uniforms.uFoliage=foliageUniform;
    shader.uniforms.uReturn=returnUniform;shader.uniforms.uReturning=returnFlag;shader.uniforms.uLeafStart=returnLeafStart;shader.uniforms.uBuild=buildUniform;shader.uniforms.uBuildGlow=buildGlowUniform;
    shader.vertexShader='varying float vLeafHeight;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 leafPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        leafPoint=instanceMatrix*leafPoint;
      #endif
      vLeafHeight=leafPoint.y;`);
    shader.fragmentShader='uniform float uFoliage;uniform float uReturn;uniform float uReturning;uniform float uLeafStart;uniform float uBuild;uniform float uBuildGlow; varying float vLeafHeight;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      float wave=clamp(uFoliage*1.3-(vLeafHeight+12.3)/28.*.3,0.,1.);
      float arrival=.76+.18*clamp((vLeafHeight+12.3)/28.,0.,1.);
      if(uReturning>.5)wave=max(uLeafStart,smoothstep(arrival,arrival+.045,uReturn));
      // Opening build: the top fuses first and the front travels down to the trunk.
      float buildStart=.08+.62*(1.-clamp((vLeafHeight+12.3)/28.,0.,1.));
      float buildWave=smoothstep(buildStart,buildStart+.14,uBuild);
      float buildGlow=buildWave*(1.-buildWave)*4.;
      wave=min(wave,buildWave);
      float noise=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      if(wave<.999 && noise>=wave)discard;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(1.,.72,.32)*buildGlow*uBuildGlow;`);
  };
  material.customProgramCacheKey=()=> 'foliage-arrival-v4';
  return material;
}
const groundY = -12.3;
const canopyLayers = Array.from({length: 10}, (_, i) => ({
  y: -10.8 + i * 2.28, radius: 8 * (1 - i / 10.1), height: 4.3 - i * .15
}));
const pointer = { active: false, id: null, x: 0, y: 0, startX: 0, startY: 0, distance: 0 };
let snowPoints, snowPositions, snowSizes, snowSeeds, snowTexture, patchTexture, needleTexture, glowTexture;
let treeSnow, groundSnow, snowCursor = 0;
const inverseTree = new THREE.Matrix4();
const landingStats = { tree: 0, ground: 0, shed: 0 };
let frameTimeSum=0,frameTimeCount=0,resolutionChanges=0;
function adaptRenderResolution(frameTime) {
  // Lower fill-rate only after sustained slow frames, not a single tab switch or a click.
  if(document.hidden||elapsed<4)return;
  frameTimeSum+=Math.min(frameTime,.5);frameTimeCount++;
  if(frameTimeCount<30)return;
  const average=frameTimeSum/frameTimeCount;frameTimeSum=0;frameTimeCount=0;
  if(average>(CONFIG.light?.038:.025)&&renderer.getPixelRatio()>.65) {
    const ratio=Math.max(.65,renderer.getPixelRatio()-.15);
    renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);
    snowPoints.material.uniforms.uPixelRatio.value=ratio;resolutionChanges++;
  }
}
const yieldToBrowser=()=>new Promise(resolve=>setTimeout(resolve,0));
function fireFireworks() {
  if(!fireworkPoints||buildSettings.fireworks<1)return;
  // Burst columns sit between the tree and the final frame edges, fixed for the whole show.
  const end=openingShot.endPosition,halfW=Math.abs(end.z)*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect;
  const left=THREE.MathUtils.clamp((treeOffset-8+end.x-halfW)/2,end.x-halfW+2,treeOffset-7);
  const right=THREE.MathUtils.clamp((treeOffset+8+end.x+halfW)/2,treeOffset+7,end.x+halfW-2);
  fireworkPoints.material.uniforms.uSides.value.set(left,right);fireworks.clock=0;
}
function initThree() { const c=document.getElementById('canvas-container'); scene=new THREE.Scene(); scene.background=new THREE.Color(CONFIG.colors.bg); scene.fog=new THREE.FogExp2(0x102b40,0.005); camera=new THREE.PerspectiveCamera(42,window.innerWidth/window.innerHeight,0.1,420); camera.position.set(0,3,52); camera.lookAt(0,1,0); renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"}); renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.light ? 1.45 : 1.6)); renderer.setSize(window.innerWidth,window.innerHeight); renderer.shadowMap.enabled=!CONFIG.light;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.2; c.appendChild(renderer.domElement); mainGroup=new THREE.Group();mainGroup.position.x=treeOffset; scene.add(mainGroup); }
function setupEnvironment() { const p=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment(); scene.environment=p.fromScene(room,0.04).texture; room.dispose(); p.dispose(); }
  function setupLights() {
    valleyHemi=new THREE.HemisphereLight(0xa4cfe5,0x50667e,.36);scene.add(valleyHemi);
    valleyAmbient=new THREE.AmbientLight(0xc6dcf0,.14);scene.add(valleyAmbient);
    const i=new THREE.PointLight(0xffaa00,2,20);i.position.set(0,5,0);mainGroup.add(i);
    // The tree itself lights the snow; ambient blue remains visible beyond the warm pool.
    for(const [y,power] of [[-6,35],[1,23],[8,12]]) {
      const glow=new THREE.PointLight(0xffc34d,power,52,2);
      glow.name='tree-warm-spill';glow.userData.power=power;glow.position.set(0,y,3);mainGroup.add(glow);
    }
    // Overhead cone widens down the canopy; its soft penumbra fades naturally across the snow.
    treeSpotlight=new THREE.SpotLight(0xffd15c,520,92,.46,.94,1.45);
    treeSpotlight.name='tree-top-spotlight';treeSpotlight.position.set(0,24,7);
    treeSpotlight.target.position.set(0,-10,0);mainGroup.add(treeSpotlight,treeSpotlight.target);
    const rim=new THREE.SpotLight(0x6688ff,190);rim.position.set(-18,20,-24);rim.angle=.38;rim.penumbra=.9;scene.add(rim);
    valleySun=new THREE.DirectionalLight(0xffd98a,.22);valleySun.position.set(-45,65,-30);valleySun.castShadow=true;valleySun.shadow.mapSize.set(1024,1024);valleySun.shadow.camera.left=-210;valleySun.shadow.camera.right=210;valleySun.shadow.camera.top=145;valleySun.shadow.camera.bottom=-145;valleySun.shadow.camera.near=.5;valleySun.shadow.camera.far=420;valleySun.shadow.camera.updateProjectionMatrix();valleySun.shadow.bias=-.00018;valleySun.shadow.normalBias=.035;valleySun.shadow.radius=4;scene.add(valleySun);
  }
function setupPostProcessing() { const r=new RenderPass(scene,camera); const b=new UnrealBloomPass(new THREE.Vector2(window.innerWidth,window.innerHeight),.46,.48,1.17); composer=new EffectComposer(renderer); composer.addPass(r); composer.addPass(b); composer.addPass(new OutputPass()); }
function canvasTexture(draw, size=128) {
  const c=document.createElement('canvas'); c.width=c.height=size; draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
function createNatureTextures() {
  if (needleTexture) return;
  needleTexture=canvasTexture((x,s)=>{
    x.translate(s/2,s*.95); x.strokeStyle='#688563'; x.lineWidth=3;
    x.beginPath(); x.moveTo(0,0); x.lineTo(0,-s*.9); x.stroke();
    for(let i=0;i<38;i++) {
      const y=-i*2.7, length=(1-i/43)*42;
      x.strokeStyle=i%3?'#8eb183':'#c3d6a5'; x.lineWidth=1.5;
      x.beginPath(); x.moveTo(0,y); x.lineTo(-length,y-19); x.moveTo(0,y); x.lineTo(length,y-19); x.stroke();
    }
  });
  glowTexture=canvasTexture((x,s)=>{
    const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
    g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.12,'rgba(255,239,178,.9)');
    g.addColorStop(.35,'rgba(255,196,86,.18)'); g.addColorStop(1,'rgba(255,170,50,0)');
    x.fillStyle=g; x.fillRect(0,0,s,s);
  });
  snowTexture=canvasTexture((x,s)=>{
    x.translate(s/2,s/2); x.strokeStyle='#fff'; x.lineCap='round'; x.lineWidth=4;
    for(let j=0;j<6;j++) {
      x.rotate(Math.PI/3); x.beginPath(); x.moveTo(0,0); x.lineTo(0,-48);
      for(const y of [20,33]) { x.moveTo(0,-y); x.lineTo(-10,-y-10); x.moveTo(0,-y); x.lineTo(10,-y-10); }
      x.stroke();
    }
  });
  patchTexture=canvasTexture((x,s)=>{
    const g=x.createRadialGradient(s/2,s/2,4,s/2,s/2,s/2);
    g.addColorStop(0,'rgba(255,255,255,.92)'); g.addColorStop(.35,'rgba(255,255,255,.72)'); g.addColorStop(.75,'rgba(255,255,255,.14)'); g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g; x.fillRect(0,0,s,s);
  });
}
function createGround() {
  createNatureTextures();
  const groundTexture=canvasTexture((x,s)=>{
    const pixels=x.createImageData(s,s);
    for(let y=0;y<s;y++)for(let xx=0;xx<s;xx++) {
      const grain=Math.random()*12;
      const ripple=Math.sin(xx/s*Math.PI*8+Math.sin(y/s*Math.PI*4)*1.7)*5;
      const v=230+ripple+grain,j=(y*s+xx)*4;
      pixels.data[j]=v-4;pixels.data[j+1]=v;pixels.data[j+2]=Math.min(255,v+4);pixels.data[j+3]=255;
    }
    x.putImageData(pixels,0,0);
  },256);groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;groundTexture.repeat.set(28,28);
  const snowMaterial=new THREE.MeshStandardMaterial({map:groundTexture,bumpMap:groundTexture,bumpScale:.18,color:0xd5e5ef,roughness:.86,metalness:0,envMapIntensity:.45});
  snowMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uValleyDay=valleyDay;shader.uniforms.uValleyDusk=valleyDusk;shader.uniforms.uValleyDawn=valleyDawn;shader.uniforms.uValleySunDirection={value:valleySunDirection};
    shader.vertexShader='varying vec3 vSnowWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvSnowWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform float uValleyDay;uniform float uValleyDusk;uniform float uValleyDawn;uniform vec3 uValleySunDirection;varying vec3 vSnowWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float distanceFromTree=length(vSnowWorld.xz-vec2(${treeOffset.toFixed(1)},0.));
      float warmPool=exp(-distanceFromTree*distanceFromTree/155.);
      diffuseColor.rgb*=mix(mix(vec3(.042,.098,.18),vec3(.85,.92,1.),uValleyDay),vec3(.28,.21,.17),warmPool*(1.-uValleyDay*.75));
      float snowRidge=sin(vSnowWorld.x*.17+sin(vSnowWorld.z*.12)*2.);
      vec3 snowNormal=normalize(vec3(-.12*cos(vSnowWorld.x*.17+sin(vSnowWorld.z*.12)*2.),1.,-.24*cos(vSnowWorld.z*.12)*cos(vSnowWorld.x*.17+sin(vSnowWorld.z*.12)*2.)));
      float sunGlint=max(0.,dot(snowNormal,normalize(uValleySunDirection)))*uValleyDay;
      float warmSun=clamp(uValleyDusk*.75+uValleyDawn*.48,0.,1.);
      diffuseColor.rgb*=1.+sunGlint*(.025+max(snowRidge,0.)*.045);
      diffuseColor.rgb+=vec3(.095,.043,.012)*sunGlint*warmSun*(.018+max(snowRidge,0.)*.025);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float drift=.5+.5*sin(vSnowWorld.x*.5+sin(vSnowWorld.z*.22)*2.);
      totalEmissiveRadiance+=mix(vec3(.013,.026,.041),vec3(.065,.042,.012),warmPool)*(.86+drift*.14);
    `);
  };
  snowMaterial.customProgramCacheKey=()=> 'snowfield-warm-spill-v1';
  floorMesh=new THREE.Mesh(new THREE.CircleGeometry(320,160),snowMaterial);floorMesh.name='continuous-snowfield';floorMesh.receiveShadow=true;
  floorMesh.rotation.x=-Math.PI/2; floorMesh.position.y=groundY; scene.add(floorMesh);
  // Broad, shallow snow banks bridge the flat interaction area to the mountain foothills.
  const banks=[];
  for(let i=0;i<4;i++) {
    const g=new THREE.PlaneGeometry(90,25,36,12);g.rotateX(-Math.PI/2);
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++){const x=p.getX(j),z=p.getZ(j);p.setY(j,-.1+Math.pow(Math.cos(z/25*Math.PI),2)*(.67+.3*Math.sin(x*.12+i))*Math.min(1,(45-Math.abs(x))/8));}
    g.computeVertexNormals();g.translate((i%2?1:-1)*35,groundY,-43-Math.floor(i/2)*22);banks.push(g);
  }
  const banksGeometry=mergeGeometries(banks);banks.forEach(g=>g.dispose());
  const snowBanks=new THREE.Mesh(banksGeometry,snowMaterial);snowBanks.name='snowy-foothills';snowBanks.receiveShadow=true;scene.add(snowBanks);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(22,22),new THREE.MeshBasicMaterial({map:patchTexture,color:0x283342,transparent:true,opacity:.2,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2; shadow.position.y=groundY+.012; scene.add(shadow);
  shadow.position.x=treeOffset;
  groundHalo=new THREE.Mesh(new THREE.PlaneGeometry(72,72),new THREE.MeshBasicMaterial({map:patchTexture,color:0xffdb9b,transparent:true,opacity:.045,blending:THREE.AdditiveBlending,depthWrite:false}));
  groundHalo.rotation.x=-Math.PI/2;groundHalo.position.y=groundY+.025;scene.add(groundHalo);
  groundHalo.position.x=treeOffset;
  valleyWarmPool=new THREE.PointLight(0xffc95c,10,76,2);valleyWarmPool.position.set(treeOffset,-8,3);scene.add(valleyWarmPool);
}
function createRestingScene() {
  // Small merged meshes per animated part keep the vignette inexpensive and independent of tree rotation.
  const root=new THREE.Group();root.name='santa-resting-vignette';
  root.position.set(-16,groundY,-18);root.scale.setScalar(1.9);scene.add(root);
  const flightGroup=new THREE.Group();flightGroup.name='holiday-sleigh-flight-group';root.add(flightGroup);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.06,envMapIntensity:.65});
  const palette={red:0x9f2036,white:0xf7ead4,skin:0xefb392,cheek:0xdb7f79,dark:0x302c35,gold:0xdab576,wood:0x5a2932,green:0x307864,fur:0x997046,cream:0xd9bd92,bag:0x94734c};
  function builder(parent,name) {
    const parts=[];
    function add(g,color){if(g.index){const source=g;g=g.toNonIndexed();source.dispose();}const c=new THREE.Color(color),a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(c.r,c.g,c.b);g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));parts.push(g);}
    function ball(c,x,y,z,sx,sy=sx,sz=sx,rz=0){add(new THREE.SphereGeometry(1,16,10).scale(sx,sy,sz).rotateZ(rz).translate(x,y,z),c);}
    function box(c,x,y,z,sx,sy,sz,rz=0){add(new THREE.BoxGeometry(sx,sy,sz).rotateZ(rz).translate(x,y,z),c);}
    function tube(c,points,r=.04){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));add(new THREE.TubeGeometry(curve,Math.max(8,points.length*4),r,5,false),c);}
    function cone(c,x,y,z,r,h,rz=0){add(new THREE.ConeGeometry(r,h,12).rotateZ(rz).translate(x,y,z),c);}
    function finish(){const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());const m=new THREE.Mesh(g,material);m.name=name;parent.add(m);return m;}
    function shape(c,outline,depth,z){const s=new THREE.Shape();s.moveTo(...outline[0]);for(let i=1;i<outline.length;i++)s.lineTo(...outline[i]);s.closePath();add(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:2,steps:1}).translate(0,0,z),c);}
    return {ball,box,tube,cone,shape,finish};
  }
  const sled=new THREE.Group();sled.position.set(-2.2,0,-1.8);sled.rotation.y=-.12;flightGroup.add(sled);
  let b=builder(sled,'gift-laden-sleigh');
  b.box(palette.wood,0,.85,0,4.6,.36,2.1);
  b.box(palette.red,-2.05,1.65,0,.32,1.5,2.2,-.16);
  for(const z of [-1.12,1.12]) {
    b.shape(palette.red,[[-2.25,.8],[-2.38,2.15],[-2.22,2.4],[-1.96,2.35],[-1.5,1.62],[-.6,1.37],[.55,1.44],[1.62,1.83],[2.2,2.28],[2.56,2.16],[2.33,1.8],[1.94,.8]],.13,z-.06);
    b.tube(palette.gold,[[-2.5,.22,z],[0,.18,z],[2.6,.2,z],[3.2,.55,z],[3.3,1.1,z],[2.9,1.28,z]],.075);
    b.tube(palette.gold,[[-2.2,1.7,z],[-.5,1.6,z],[1.6,1.5,z],[2.5,1.9,z]],.055);
    b.tube(palette.gold,[[-2.34,2.17,z+.1],[-2.15,2.39,z+.1],[-1.48,1.65,z+.1],[-.5,1.44,z+.1],[.6,1.5,z+.1],[1.67,1.91,z+.1],[2.27,2.31,z+.1],[2.52,2.16,z+.1]],.055);
    b.tube(palette.gold,[[-1.6,1.09,z+.12],[-1.36,1.3,z+.12],[-1.12,1.08,z+.12],[-.8,1.23,z+.12],[-.52,1.12,z+.12]],.024);
    for(const x of [-.75,.35,1.25]) {
      for(let j=0;j<3;j++){const a=j*Math.PI/3,dx=Math.cos(a)*.15,dy=Math.sin(a)*.15;b.tube(palette.gold,[[x-dx,1.05-dy,z+.12],[x+dx,1.05+dy,z+.12]],.018);}
    }
    for(const x of [-1.6,1.5])b.tube(palette.gold,[[x,.2,z],[x-.3,.65,z],[x,.9,z]],.05);
  }
  // Keep the whole gift pile inside the cargo bed: three compact columns behind Santa, with the upper row seated on the lower boxes.
  const giftBaseHeights=[.66,.74,.82],giftTopHeights=[.54,.60,.66];
  for(let i=0;i<9;i++) {
    const col=i%3,layer=i>=6?1:0,row=layer?0:Math.floor(i/3)%2;
    const x=-1.64+col*.67,z=layer?.40:(row?-.42:.42),w=.62,d=layer?.70:.76;
    const lowerTop=1.05+giftBaseHeights[col],h=layer?giftTopHeights[col]:giftBaseHeights[col],y=(layer?lowerTop:1.05)+h/2;
    b.box(col===0?palette.red:col===1?palette.green:palette.white,x,y,z,w,h,d);
    b.box(palette.gold,x,y,z,.10,h+.04,d+.04);b.box(palette.gold,x,y,z,w+.04,h+.04,.10);
    b.tube(palette.gold,[[x,y+h/2,z],[x-.20,y+h/2+.20,z],[x-.28,y+h/2+.07,z],[x,y+h/2,z],[x+.20,y+h/2+.20,z],[x+.28,y+h/2+.07,z],[x,y+h/2,z]],.026);
  }
  b.ball(palette.bag,-1.18,2.03,-.35,.62,.88,.56);
  b.ball(palette.bag,-1.15,2.8,-.35,.24,.2,.25);
  b.tube(palette.red,[[-1.4,2.63,-.05],[-1.15,2.71,.02],[-.91,2.63,-.06]],.06);
  b.finish();
  const santa=new THREE.Group();santa.position.set(-1,.1,-1.8);flightGroup.add(santa);
  b=builder(santa,'santa-embroidered-coat');
  b.ball(palette.red,0,1.05,0,1.0,1.25,.72,-.12);
  b.ball(palette.white,0,.32,0,1.03,.16,.76);
  b.box(palette.dark,0,.85,.65,1.6,.21,.12);b.box(palette.gold,0,.85,.74,.33,.27,.08);
  b.box(palette.white,0,1.47,.71,.16,1.2,.09);
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;b.ball(palette.white,Math.cos(a),.3,Math.sin(a)*.72,.13,.15,.12);}
  for(const x of [-.63,-.31,.31,.63]) {
    for(let j=0;j<3;j++){const a=j*Math.PI/3,dx=Math.cos(a)*.09,dy=Math.sin(a)*.09;b.tube(palette.gold,[[x-dx,.5-dy,.7],[x+dx,.5+dy,.7]],.014);}
  }
  b.finish();
  const santaLegs=[];
  for(const side of [-1,1]) {
    const leg=new THREE.Group();leg.position.set(side*.47,.37,0);santa.add(leg);
    b=builder(leg,'santa-boot-'+side);b.ball(palette.red,0,-.36,0,.32,.51,.33);
    b.ball(palette.dark,0,-.83,.14,.33,.27,.48);b.box(palette.dark,0,-1,.19,.65,.12,.9);b.finish();santaLegs.push(leg);
  }
  const santaArms=[];
  for(const side of [-1,1]) {
    const arm=new THREE.Group();arm.position.set(side*.74,1.78,.05);santa.add(arm);
    b=builder(arm,'santa-clasped-arm-'+side);
    b.ball(palette.red,side*.07,-.28,.2,.3,.51,.31,side*.18);
    b.ball(palette.red,-side*.22,-.19,.55,.3,.48,.29,-side*.9);
    b.ball(palette.white,-side*.48,.08,.77,.22,.17,.22);
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2;b.ball(palette.white,-side*.48+Math.cos(a)*.19,.08+Math.sin(a)*.11,.77,.09);}
    b.ball(palette.skin,-side*.58,.23,.85,.14,.23,.13,-side*.15);
    for(let i=0;i<4;i++)b.ball(palette.skin,-side*.65+i*side*.04,.32,.94,.032,.12,.035);
    b.finish();santaArms.push(arm);
  }
  const sack=new THREE.Group();flightGroup.add(sack);
  b=builder(sack,'santa-dropped-cloth-sack');
  b.ball(palette.bag,0,.63,0,.62,.63,.46);
  b.ball(palette.bag,0,1.22,0,.24,.2,.22);
  b.tube(palette.gold,[[-.2,1.16,.15],[0,1.2,.25],[.2,1.16,.15]],.035);
  for(let i=0;i<9;i++){const x=(i-4)*.1;b.tube(0x806442,[[x,.16,.33],[x*1.1,.55,.45],[x*.8,.9,.34],[x*.35,1.18,.2]],.008);}
  b.ball(0xa3845b,-.18,.36,.32,.27,.22,.13);
  b.finish();
  const santaHead=new THREE.Group();santaHead.position.set(0,2.05,.12);santa.add(santaHead);
  b=builder(santaHead,'santa-beard-hat-face');
  b.ball(palette.skin,0,.22,0,.67,.7,.57);
  b.ball(palette.white,0,-.25,.31,.71,.57,.39);
  for(let i=0;i<7;i++)b.ball(palette.white,(i-3)*.16,-.32-Math.sin(i/6*Math.PI)*.18,.55,.19,.29,.14);
  for(const x of [-.34,.34]){b.ball(palette.cheek,x,.1,.51,.17,.13,.06);b.ball(palette.white,x*.55,-.02,.62,.29,.12,.09,x>0?.16:-.16);}
  b.ball(palette.skin,0,.13,.65,.16,.15,.17);
  for(const side of [-1,1]) {
    const ring=[];for(let j=0;j<=18;j++){const a=j/18*Math.PI*2;ring.push([side*.25+Math.cos(a)*.195,.32+Math.sin(a)*.19,.625]);}b.tube(palette.gold,ring,.018);
    b.tube(palette.gold,[[side*.43,.33,.61],[side*.62,.35,.36]],.017);
  }
  b.tube(palette.gold,[[-.065,.34,.65],[0,.38,.69],[.065,.34,.65]],.017);
  for(let i=0;i<10;i++){const x=(i-4.5)*.11;b.tube(0xe1d5bc,[[x,-.13,.64],[x*.9,-.35,.7],[x*.65,-.57,.6]],.017);}
  b.ball(palette.white,0,.69,0,.73,.15,.6);
  b.cone(palette.red,.07,1.08,0,.64,.82,-.16);
  b.ball(palette.red,.34,1.39,0,.35,.2,.3,-.4);b.ball(palette.white,.63,1.38,.02,.18);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;b.ball(palette.white,Math.cos(a)*.69,.69,Math.sin(a)*.55,.11,.12,.1);}
  b.finish();
  function face(parent,name,eyeX,eyeY,eyeZ) {
    const eyes=new THREE.Group();eyes.position.set(0,eyeY,eyeZ);parent.add(eyes);
    let f=builder(eyes,name+'-bright-eyes');
    for(const x of [-eyeX,eyeX]){f.ball(palette.white,x,0,0,.16,.2,.055);f.ball(name==='santa'?0x527780:0x6c4530,x+.025,.015,.054,.09,.12,.03);f.ball(palette.dark,x+.03,.02,.079,.052,.08,.018);f.ball(0xffffff,x+.055,.073,.095,.028);}
    f.finish();
    const closed=new THREE.Group();closed.position.copy(eyes.position);parent.add(closed);
    f=builder(closed,name+'-sleeping-eyelids');
    for(const x of [-eyeX,eyeX])f.tube(palette.dark,[[x-.1,.02,.015],[x,-.035,.045],[x+.1,.02,.015]],.024);f.finish();
    const brows=new THREE.Group();brows.position.set(0,eyeY+.17,eyeZ);parent.add(brows);
    f=builder(brows,name+'-eyebrows');for(const x of [-eyeX,eyeX])f.tube(name==='santa'?palette.white:palette.dark,[[x-.13,0,0],[x,.055,.02],[x+.12,0,0]],.035);f.finish();
    const mouth=new THREE.Group();mouth.position.set(0,eyeY-(name==='santa'?.38:.42),eyeZ+(name==='santa'?.16:.3));parent.add(mouth);
    f=builder(mouth,name+'-wonder-smile');f.ball(palette.dark,0,0,0,.13,.09,.025);f.ball(palette.cheek,0,-.04,.027,.075,.028,.018);f.finish();
    return {eyes,closed,brows,mouth};
  }
  const santaFace=face(santaHead,'santa',.24,.32,.54);
  const deer=new THREE.Group();deer.position.set(2.7,.1,1.2);deer.rotation.y=-.15;flightGroup.add(deer);
  b=builder(deer,'reindeer-shaped-shoulders-and-harness');
  b.ball(palette.fur,0,.55,0,1.32,.59,.51);b.ball(palette.cream,.72,.65,.08,.38,.57,.42);
  b.ball(palette.fur,-.82,.6,0,.52,.64,.5);b.ball(palette.fur,.76,.73,0,.42,.65,.46);
  b.ball(0xb48754,0,.86,.18,1.01,.27,.38);
  const harness=[];for(let i=0;i<=20;i++){const a=i/20*Math.PI*2;harness.push([.15,.55+Math.cos(a)*.61,Math.sin(a)*.53]);}b.tube(palette.red,harness,.065);
  for(const z of [-.52,.52])b.tube(palette.red,[[-.8,.77,z],[0,.92,z],[.8,.8,z]],.04);
  for(const x of [-.55,.12,.72])b.ball(palette.gold,x,.62,.55,.07);
  b.ball(palette.cream,-1.35,.7,0,.4,.14,.25,-.4);b.finish();
  // One continuous four-leg rig: hips, knees and hooves remain connected in every pose.
  const deerLegs=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,10),new THREE.MeshStandardMaterial({color:palette.fur,roughness:.9}),8);
  const deerHooves=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:palette.dark,roughness:.8}),4);
  deerLegs.name='continuous-reindeer-leg-rig';deerHooves.name='grounded-reindeer-hooves';
  deerLegs.frustumCulled=deerHooves.frustumCulled=false;
  deerLegs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);deerHooves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  deer.add(deerLegs,deerHooves);
  const deerHead=new THREE.Group();deerHead.position.set(.95,1.1,.15);deer.add(deerHead);
  b=builder(deerHead,'reindeer-antlers-and-face');
  b.ball(palette.fur,0,.08,-.03,.32,.72,.34,-.12);
  b.ball(palette.fur,0,.65,.17,.48,.46,.42);
  b.ball(palette.cream,0,.43,.55,.28,.23,.37);b.ball(palette.dark,0,.51,.87,.13,.1,.095);
  for(const side of [-1,1]) {
    b.ball(palette.fur,side*.55,.92,.05,.36,.12,.18,side*.35);
    b.ball(palette.cream,side*.57,.95,.17,.23,.06,.06,side*.35);
    b.tube(palette.gold,[[side*.22,.92,0],[side*.34,1.4,-.08],[side*.52,1.85,-.12],[side*.6,2.22,-.15]],.055);
    for(let j=0;j<3;j++)b.tube(palette.gold,[[side*(.32+j*.09),1.37+j*.24,-.09],[side*(.65+j*.17),1.54+j*.26,-.03]],.035);
  }
  b.ball(palette.red,0,-.02,0,.43,.12,.43);b.box(palette.red,.25,-.37,.26,.22,.65,.09,.15);b.ball(palette.gold,0,-.12,.46,.1);b.finish();
  const deerFace=face(deerHead,'reindeer',.23,.7,.52);
  const reins=builder(flightGroup,'sleigh-team-reins');
  reins.tube(palette.gold,[[.65,1.08,-2.55],[1.18,1.28,-2.55],[1.9,1.42,-2.46],[2.65,1.48,-2.32]],.035);
  reins.tube(palette.gold,[[.65,1.08,-1.05],[1.18,1.28,-1.05],[1.9,1.42,-1.14],[2.65,1.48,-1.28]],.035);
  reins.finish();
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(15,9),new THREE.MeshBasicMaterial({map:patchTexture,color:0x253e50,transparent:true,opacity:.28,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=.02;root.add(contact);
  const figures=[...flightGroup.children,contact];
  const lantern=new THREE.PointLight(0xffd7a5,35,19,2);lantern.position.set(-1,3,4);root.add(lantern);
  const trailLight=new THREE.PointLight(0xffd2a0,0,38,2);trailLight.position.set(4,6,9);flightGroup.add(trailLight);
  const flightDustPositions=[],flightDustSeeds=[];
  for(let i=0;i<96;i++){flightDustPositions.push(2.4-Math.random()*11.2,.3+Math.random()*4.4,(Math.random()-.5)*4.2);flightDustSeeds.push(Math.random());}
  const flightDustGeometry=new THREE.BufferGeometry();
  flightDustGeometry.setAttribute('position',new THREE.Float32BufferAttribute(flightDustPositions,3));
  flightDustGeometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(flightDustSeeds,1));
  const flightDust=new THREE.Points(flightDustGeometry,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    uniforms:{uTime:{value:0},uStrength:{value:0},uPixelRatio:{value:renderer.getPixelRatio()}},
    vertexShader:`attribute float aSeed;uniform float uTime;uniform float uStrength;uniform float uPixelRatio;varying float vAlpha;varying float vTint;
      void main(){float life=fract(aSeed+uTime*(.13+aSeed*.07));vec3 p=position;
        p.x-=life*(3.6+aSeed*2.4);p.y+=life*(1.2+aSeed*1.8)+sin(uTime*2.3+aSeed*37.)*.18;p.z+=sin(uTime*1.2+aSeed*29.)*.32;
        vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
        float twinkle=.42+.58*pow(.5+.5*sin(uTime*(2.1+aSeed*2.4)+aSeed*43.),2.);
        float requested=(4.2+aSeed*8.5)*uPixelRatio*76./max(1.,-view.z);gl_PointSize=clamp(requested,2.,13.);
        vAlpha=sin(life*3.14159)*twinkle*uStrength;vTint=aSeed;}`,
    fragmentShader:`varying float vAlpha;varying float vTint;
      void main(){vec2 p=gl_PointCoord-.5;float r2=dot(p,p);float halo=exp(-r2*21.);float core=exp(-r2*70.);float a=(halo*.55+core)*vAlpha;if(a<.006)discard;
        vec3 warm=mix(vec3(1.,.65,.26),vec3(1.,.94,.7),vTint);gl_FragColor=vec4(warm*(.8+core*1.5),a);}`
  }));
  flightDust.name='holiday-flight-stardust';flightDust.frustumCulled=false;flightGroup.add(flightDust);
  const flightPoints=[[-15,31,-84],[-13,32,-72],[-7,31,-58],[2,28,-44],[8,24,-30],[6,20,-18],[-2,16,-10],[-8,12,-5],[-9,9,-1],[-7,6,1],[-4,3,.5],[-2,0,0],[0,0,0]].map(point=>new THREE.Vector3(...point));
  holidayFlight.curve=new THREE.CatmullRomCurve3(flightPoints,false,'centripetal');
  // World-space crane rails: high reveal, low three-quarter hero, close side tracking, then a pull-back into the wide finale.
  holidayFlight.cameraRig=new THREE.CatmullRomCurve3([
    new THREE.Vector3(34,24,60),new THREE.Vector3(28,18,48),new THREE.Vector3(22,12,36),
    new THREE.Vector3(-10,8.5,31),new THREE.Vector3(-24,7.5,34),new THREE.Vector3(-18,10.5,38),new THREE.Vector3(-8,15,46)
  ],false,'centripetal');
  holidayFlight.lookRig=new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.2,2,-1.8),new THREE.Vector3(1.3,2,-1.8),new THREE.Vector3(1.1,2.1,-1.8),
    new THREE.Vector3(.8,2.15,-1.8),new THREE.Vector3(.4,2.1,-1.8),new THREE.Vector3(.2,2,-1.8),new THREE.Vector3(0,2.1,-1.8)
  ],false,'centripetal');
  restingScene={root,flightGroup,figures,lantern,contact,trailLight,flightDust,santa,santaHead,santaFace,santaArms,santaLegs,sack,deer,deerHead,deerFace,deerLegs,deerHooves,reins,drop:0,rise:0,deliveryPose:0,bagReleased:false,bagOrigin:new THREE.Vector3(),bagFall:0};
  updateRestingScene(0);
}
function updateRestingScene(dt) {
  if(!restingScene)return;
  // Stay spellbound while the tree is reforming; only settle down after its leaves return.
  const target=active>=0||STATE.mode==='SCATTER'?1:0;
  if(target!==restState.target){restState.target=target;restState.age=0;}
  restState.age+=dt;
  restState.awake=THREE.MathUtils.damp(restState.awake,target,target?12:1.7,dt);
  if(Math.abs(restState.awake-target)<.001)restState.awake=target;
  const a=restState.awake,surprise=target?Math.exp(-restState.age*1.5)*a:0;
  const breath=Math.sin(elapsed*1.65)*.022*(1-a);
  const r=restingScene;
  const deliveryTarget=holidayFlight.state==='flying'||holidayFlight.state==='letter'?1:0;
  r.deliveryPose=THREE.MathUtils.damp(r.deliveryPose,deliveryTarget,deliveryTarget?8:4,dt);
  r.rise=THREE.MathUtils.damp(r.rise,target,target?7:1.7,dt);
  if(Math.abs(r.rise-target)<.001)r.rise=target;
  const rise=r.rise;
  const deliveryPose=r.deliveryPose,poseRise=Math.max(rise,deliveryPose),expressionAwake=Math.max(a,deliveryPose);
  const galloping=holidayFlight.state==='flying',gallopPhase=elapsed*15.5;
  const flightHead=THREE.MathUtils.smoothstep(r.deliveryPose,.35,.95),gallopWeight=flightHead*(galloping?1:0);
  r.santa.rotation.z=.035*deliveryPose+Math.sin(gallopPhase+.35)*.023*gallopWeight;
  r.santa.rotation.x=THREE.MathUtils.lerp(THREE.MathUtils.lerp(-.12,0,rise),-.06,deliveryPose)+Math.sin(gallopPhase+1.05)*.014*gallopWeight;
  r.santa.rotation.y=.18*rise+Math.PI*.48*deliveryPose+Math.sin(gallopPhase*.5)*.018*gallopWeight;
  r.santa.position.set(THREE.MathUtils.lerp(-3,-1,deliveryPose)+Math.sin(gallopPhase+.2)*.018*gallopWeight,THREE.MathUtils.lerp(THREE.MathUtils.lerp(.12,.75,rise),.48,deliveryPose)+Math.sin(gallopPhase+1.15)*.042*gallopWeight,THREE.MathUtils.lerp(.45,-1.8,deliveryPose)+Math.cos(gallopPhase+.45)*.012*gallopWeight);
  r.santa.scale.y=1+breath;
  r.santaLegs.forEach((leg,i)=>{leg.rotation.x=THREE.MathUtils.lerp(THREE.MathUtils.lerp(-1.35,0,rise),-1.05,deliveryPose)+Math.sin(gallopPhase+.4+(i?1.15:0))*.045*gallopWeight;});
  r.santaArms.forEach((arm,i)=>{const side=i===0?-1:1,tug=i?-.04:.04;arm.rotation.z=-side*.12*(1-rise);arm.rotation.x=THREE.MathUtils.lerp(.7*(1-rise),.12,deliveryPose)+Math.sin(gallopPhase+tug)*.045*gallopWeight;});
  // Capture the held bag once; falling changes only height, never its horizontal position.
  r.santa.updateMatrix();
  tempV.set(0,.47,.9).applyMatrix4(r.santa.matrix);
  if(target&&(holidayFlight.state==='flying'||holidayFlight.state==='letter'||holidayFlight.state==='returning')) {
    r.bagReleased=false;r.bagFall=0;r.drop=0;r.sack.position.copy(tempV);
  } else if(target) {
    if(!r.bagReleased){r.bagOrigin.copy(r.sack.position);r.bagReleased=true;r.bagFall=0;}
    r.bagFall+=dt;
    const fall=Math.min(Math.max(0,r.bagOrigin.y-.025),7*r.bagFall*r.bagFall);
    r.sack.position.copy(r.bagOrigin);r.sack.position.y=Math.max(.025,r.bagOrigin.y-fall);
    r.drop=r.bagOrigin.y>.025?fall/(r.bagOrigin.y-.025):1;
  } else {
    r.bagReleased=false;r.bagFall=0;r.drop=THREE.MathUtils.damp(r.drop,0,3,dt);
    r.sack.position.lerp(tempV,1-Math.exp(-5*dt));
    if(r.drop<.001){r.drop=0;r.sack.position.copy(tempV);}
  }
  r.sack.rotation.set(Math.sin(gallopPhase+.2)*.025*gallopWeight,0,Math.sin(gallopPhase+.7)*.055*gallopWeight);r.sack.scale.set(1+.04*r.drop,1-.04*r.drop,1+.04*r.drop);
  r.santaHead.rotation.z=THREE.MathUtils.lerp(-.38,.06,expressionAwake)-surprise*.09+Math.sin(gallopPhase+.9)*.028*gallopWeight;
  r.santaHead.rotation.y=.32*expressionAwake+Math.sin(elapsed*1.05+.4)*.10*gallopWeight;
  r.santaHead.position.y=2.05+expressionAwake*.16+surprise*.1+Math.sin(gallopPhase+1.3)*.035*gallopWeight;
  // The resting head faces sideways; flight turns it forward while preserving a level eye line and a lively stride bob.
  r.deerHead.rotation.z=THREE.MathUtils.lerp(THREE.MathUtils.lerp(-.62,.08,expressionAwake),0,flightHead);
  r.deerHead.rotation.y=THREE.MathUtils.lerp(.38*expressionAwake,Math.PI*.5-.06,flightHead)+Math.sin(elapsed*2.1)*.035*gallopWeight;
  r.deerHead.position.y=THREE.MathUtils.lerp(.78,1.32,expressionAwake)+surprise*.14+Math.sin(gallopPhase+.55)*.055*gallopWeight;
  r.deer.position.set(THREE.MathUtils.lerp(2.7,3.2,deliveryPose)+Math.sin(gallopPhase)*.04*gallopWeight,THREE.MathUtils.lerp(.1,1.05,poseRise)+Math.sin(gallopPhase+.8)*.065*gallopWeight,THREE.MathUtils.lerp(1.2,-1.8,deliveryPose));
  r.deer.rotation.x=Math.sin(gallopPhase+.85)*.018*gallopWeight;r.deer.rotation.z=Math.sin(gallopPhase+.25)*.045*gallopWeight;r.deer.scale.y=1+Math.sin(gallopPhase+.35)*.022*gallopWeight;
  if(r.reins)r.reins.visible=deliveryPose>.98;
  if(r.flightDust){const strength=r.deliveryPose*(galloping?1:.22);r.flightDust.visible=strength>.005;if(r.flightDust.visible){const u=r.flightDust.material.uniforms;u.uTime.value=elapsed;u.uStrength.value=strength;u.uPixelRatio.value=renderer.getPixelRatio();}}
  const axis=new THREE.Vector3(0,1,0),hip=new THREE.Vector3(),knee=new THREE.Vector3(),foot=new THREE.Vector3();
  let legIndex=0;
  for(const front of [false,true])for(const z of [-.4,.4]) {
    const x=front?.77:-.83,sign=front?-1:1;
    const stridePhase=gallopPhase+(front?0:Math.PI)+(z>0?Math.PI*.42:0);
    const stride=galloping?Math.sin(stridePhase):0,hoofLift=galloping?Math.max(0,Math.cos(stridePhase))*.42:0;
    hip.set(x,.59,z);foot.set(x+(galloping?stride*.46:sign*.42*(1-rise)),galloping?-.78+hoofLift:.14-r.deer.position.y,z);
    const dx=foot.x-hip.x,dy=foot.y-hip.y,d=Math.hypot(dx,dy);
    const bend=Math.sqrt(Math.max(0,.78*.78-d*d*.25));
    knee.set((hip.x+foot.x)/2+sign*(-dy/d)*bend,(hip.y+foot.y)/2+sign*(dx/d)*bend,z);
    for(const [start,end,radius] of [[hip,knee,.105],[knee,foot,.067]]) {
      batchDummy.position.copy(start).add(end).multiplyScalar(.5);
      tempV2.copy(end).sub(start);batchDummy.quaternion.setFromUnitVectors(axis,tempV2.clone().normalize());
      batchDummy.scale.set(radius,tempV2.length(),radius);batchDummy.updateMatrix();r.deerLegs.setMatrixAt(legIndex*2+(start===hip?0:1),batchDummy.matrix);
    }
    batchDummy.position.copy(foot);batchDummy.quaternion.identity();batchDummy.scale.set(.13,.13,.19);batchDummy.updateMatrix();r.deerHooves.setMatrixAt(legIndex++,batchDummy.matrix);
  }
  r.deerLegs.instanceMatrix.needsUpdate=r.deerHooves.instanceMatrix.needsUpdate=true;
  for(const f of [r.santaFace,r.deerFace]) {
    f.eyes.visible=expressionAwake>.03;f.eyes.scale.set(1+.08*expressionAwake,Math.max(.02,expressionAwake)*(1.18+surprise*.4),1);
    f.closed.visible=expressionAwake<.95;f.closed.scale.y=Math.max(.02,1-expressionAwake);
    f.brows.position.y=(f===r.santaFace?.49:.87)+expressionAwake*.07+surprise*.09;
    f.mouth.scale.set(1+.12*expressionAwake,expressionAwake*(1.3+surprise*.9)+.1,1);f.mouth.visible=expressionAwake>.06;
  }
  r.root.userData.expression=expressionAwake<.05?'sleeping':surprise>.25?'surprised':'hopeful';
}
function fitSkyBackdrop(){
  if(!skyBackdrop||!camera)return;
  const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)),margin=1.06;
  skyBackdrop.scale.set(180*tangent*camera.aspect*margin,180*tangent*margin,1);
  skyBackdrop.material.uniforms.uAspect.value=camera.aspect;
  skyBackdrop.updateMatrixWorld(true);
}
function createWinterBackdrop() {
  // One inexpensive sky pass: layered aurora curtains, haze and distant stars, no ray marching.
  const skyMaterial=new THREE.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{uTime:{value:0},uAurora:{value:dreamSettings.aurora},uRain:{value:0},uWish:{value:0},uAspect:{value:window.innerWidth/window.innerHeight},uDream:{value:0},uOrbit:{value:0},uDay:valleyDay,uDusk:valleyDusk,uDawn:valleyDawn,uSunPosition:valleySunPosition,uSunStrength:valleySunStrength},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float uTime;uniform float uAurora;uniform float uRain;uniform float uWish;uniform float uAspect;uniform float uDream;uniform float uOrbit;uniform float uDay;uniform float uDusk;uniform float uDawn;uniform vec2 uSunPosition;uniform float uSunStrength;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){vec2 uv=vUv;float t=uTime*.025;
      vec3 col=mix(vec3(.002,.004,.02),vec3(.011,.039,.079),1.-uv.y);
      vec3 daylight=mix(vec3(.12,.3,.49),vec3(.48,.72,.87),pow(1.-uv.y,.82));
      vec3 dawnSky=mix(vec3(.29,.38,.55),vec3(.96,.61,.42),pow(1.-uv.y,1.25));
      vec3 duskSky=mix(vec3(.2,.25,.43),vec3(1.,.51,.3),pow(1.-uv.y,1.15));
      daylight=mix(daylight,dawnSky,uDawn*.72);
      daylight=mix(daylight,duskSky,uDusk*.72);
      col=mix(col,daylight,uDay);
      float horizonHaze=exp(-pow((uv.y-.18)*5.2,2.));
      vec3 horizonColor=mix(vec3(.75,.56,.42),vec3(1.,.43,.25),uDusk);
      col+=mix(horizonColor,vec3(.95,.66,.48),uDawn*.55)*horizonHaze*uDay*.22;
      vec2 sunDelta=(uv-uSunPosition)*vec2(uAspect,1.);
      float sunR=length(sunDelta),sunDisk=1.-smoothstep(.009,.014,sunR);
      float sunCorona=exp(-sunR*sunR*170.);
      float sunHalo=exp(-sunR*sunR*23.);
      vec3 sunColor=mix(vec3(1.,.96,.82),vec3(1.,.53,.32),max(uDusk*.82,uDawn*.68));
      col+=sunColor*(sunDisk*(.78+uSunStrength*.55)+sunCorona*.55+sunHalo*.2)*uSunStrength;
      float rayAngle=atan(sunDelta.y,sunDelta.x),rays=pow(.5+.5*cos(rayAngle*18.),16.);
      col+=sunColor*rays*sunHalo*uSunStrength*.07;
      float clouds=sin(uv.x*8.+uv.y*12.+t)*sin(uv.x*17.-uv.y*7.-t*.7)*.5+.5;
      float cloudBand=smoothstep(.36,.72,clouds)*smoothstep(.1,.35,uv.y)*(1.-smoothstep(.68,.92,uv.y));
      vec3 cloudColor=mix(vec3(.38,.51,.63),vec3(1.,.71,.51),max(uDusk*.78,uDawn*.55));
      col=mix(col,cloudColor,cloudBand*uDay*.16);
      float cloud=sin(uv.x*7.+uv.y*9.+t)*sin(uv.x*13.-uv.y*5.-t)*.5+.5;
      col+=vec3(.014,.017,.045)*cloud*smoothstep(.1,.8,uv.y)*(1.-uDay);
      vec2 p=(uv-.5)*2.;float radius=length(p),angle=atan(p.y,p.x);
      float arm=sin(angle*4.-radius*27.2-uOrbit*.3);
      float nebula=exp(-arm*arm*24.)*exp(-radius*1.7)*smoothstep(.13,.35,radius)*(1.-smoothstep(.9,1.3,radius));
      col+=mix(vec3(.035,.028,.09),vec3(.018,.075,.08),.5+.5*sin(angle+radius*3.))*nebula*uDream;
      for(int i=0;i<3;i++){float fi=float(i);float x=uv.x*3.4+fi*.79;
        float base=.7+fi*.07+sin(x*2.1+t+fi)*.07+sin(x*4.4-t*.6)*.025;
        float h=uv.y-base;float ribbon=exp(-h*h/(.00032+fi*.00013));
        float curtains=exp(-max(h,0.)*(15.+fi*3.))*smoothstep(-.018,.012,h);
        float ribs=.28+.72*pow(.5+.5*sin(uv.x*240.+sin(uv.x*19.+t)*5.+t*9.+fi),3.);
        vec3 c=mix(vec3(.015,.45,.28),vec3(.02,.16,.5),clamp(h*4.+fi*.1,0.,1.));
        col+=c*(ribbon*.21+curtains*ribs*.23)*uAurora*(1.-uDay)*(.5+.5*sin(uv.x*5.+fi+1.));
      }
      vec2 grid=vec2(uv.x*uAspect,uv.y)*270.;vec2 cell=floor(grid),f=fract(grid)-.5;
      float star=step(.978,hash(cell))*exp(-dot(f,f)*32.)*(.65+.35*sin(uTime*.45+hash(cell+3.)*25.));
      col+=vec3(.53,.69,.9)*star*(1.-uDay+uWish*4.);
      vec3 overcast=mix(vec3(.018,.029,.055),vec3(.14,.17,.22),clamp(clouds*.4+cloud*.32+uDay*.3,0.,1.));
      col=mix(col,overcast,uRain*.84);
      col*=.78+.22*pow(16.*uv.x*(1.-uv.x)*uv.y*(1.-uv.y),.3);
      // No background darkening: only a subtle warm haze emitted around the tree.
      vec2 halo=(uv-vec2(.5,.48))*vec2(uAspect,1.);
      float vicinity=exp(-dot(halo,halo)*5.5);
      col+=vec3(.012,.008,.003)*vicinity;
      gl_FragColor=vec4(col,1.);}`});
  skyBackdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),skyMaterial);skyBackdrop.position.z=-180;skyBackdrop.renderOrder=-100;skyBackdrop.frustumCulled=false;
  camera.add(skyBackdrop);scene.add(camera);
  createSnowValley();
}
function valleyHeight(x,z) {
  const depth=THREE.MathUtils.smoothstep(-z,28,88),bend=8*Math.sin(z*.018);
  const side=Math.abs(x-bend),wall=THREE.MathUtils.smoothstep(side,18,82)*(1-THREE.MathUtils.smoothstep(side,138,190));
  const spine=1-Math.abs(valleyNoise(x*.028,z*.028)*2-1);
  const crags=(1-Math.abs(valleyNoise(x*.08+19,z*.08)*2-1))*8+valleyNoise(x*.2,z*.2)*2;
  const massif=(valleyNoise(x*.018-7,z*.022+5)-.5)*18;
  const sharpRidge=(1-Math.abs(valleyNoise(x*.035+13,z*.047-9)*2-1))*15;
  const brokenFace=(valleyNoise(x*.1+31,z*.13-17)-.5)*13+(valleyNoise(x*.24-9,z*.27+23)-.5)*6+(valleyNoise(x*.4+7,z*.37-4)-.5)*2;
  const fracturedSurface=(valleyNoise(x*.42+53,z*.46-21)-.5)*3.2+(valleyNoise(x*.66-8,z*.7+17)-.5)*1.2;
  const peaks=34+spine*42+crags+massif+sharpRidge+(brokenFace+fracturedSurface)*wall;
  const gorge=Math.pow(Math.max(0,Math.sin(z*.16+x*.08)),12)*wall*5;
  const headNoise=valleyNoise(x*.055,7);
  const headwall=54*Math.exp(-Math.pow((z+205)/27,2))*(.35+.65*(1-Math.abs(headNoise*2-1)))*(1+(valleyNoise(x*.19,z*.13)-.5)*.18);
  return groundY+depth*(Math.max(0,wall*peaks-gorge)*.245+headwall*.45)+.08;
}
function valleyNoise(x,z) {
  const hash=(a,b)=>{const h=Math.sin(a*127.1+b*311.7+81.3)*43758.5453;return h-Math.floor(h);};
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,s=fx*fx*(3-2*fx),t=fz*fz*(3-2*fz);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix,iz),hash(ix+1,iz),s),THREE.MathUtils.lerp(hash(ix,iz+1),hash(ix+1,iz+1),s),t);
}
function createSnowValley() {
  valleyRoot=new THREE.Group();valleyRoot.name='immersive-snow-valley';scene.add(valleyRoot);
  const terrain=new THREE.PlaneGeometry(380,410,300,300);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,-142);
  const a=terrain.attributes.position;
  const terraces=[[-32,-48],[39,-72],[-55,-114],[62,-145]].map(([x,z])=>({x,z,height:valleyHeight(x,z)}));
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i);let h=valleyHeight(x,z)-.38*(1-THREE.MathUtils.smoothstep(-z,34,58));
    for(const {x:cx,z:cz,height} of terraces){
      if(Math.abs(x-cx)>=8||Math.abs(z-cz)>=8)continue;
      const terrace=1-THREE.MathUtils.smoothstep(Math.hypot(x-cx,z-cz),3.5,8);
      h=THREE.MathUtils.lerp(h,height,terrace);
    }
    a.setY(i,h);
  }
  terrain.computeVertexNormals();
  const terrainBump=canvasTexture((ctx,size)=>{
    const image=ctx.createImageData(size,size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size,v=y/size;
      const broad=Math.sin(u*Math.PI*14+Math.sin(v*Math.PI*8)*1.6)*Math.sin(v*Math.PI*12+Math.sin(u*Math.PI*6)*1.2);
      const fine=Math.sin(u*Math.PI*78+v*Math.PI*64)*.18+Math.sin(u*Math.PI*143-v*Math.PI*119)*.1;
      const value=Math.round(128+broad*22+fine*25),index=(y*size+x)*4;
      image.data[index]=image.data[index+1]=image.data[index+2]=value;image.data[index+3]=255;
    }
    ctx.putImageData(image,0,0);
  },256);
  terrainBump.colorSpace=THREE.NoColorSpace;terrainBump.wrapS=terrainBump.wrapT=THREE.RepeatWrapping;terrainBump.repeat.set(3,3);
  const snow=new THREE.MeshStandardMaterial({color:0xd1e0ed,roughness:.97,envMapIntensity:.28,bumpMap:terrainBump,bumpScale:.14});
  snow.onBeforeCompile=shader=>{
    shader.uniforms.uValleyDay=valleyDay;
    shader.uniforms.uValleyDusk=valleyDusk;
    shader.uniforms.uValleyDawn=valleyDawn;
    shader.uniforms.uValleySunDirection={value:valleySunDirection};
    shader.vertexShader='varying vec3 vTerrain;varying vec3 vSlope;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTerrain=position;vSlope=normal;');
    shader.fragmentShader=`uniform float uValleyDay;uniform float uValleyDusk;uniform float uValleyDawn;uniform vec3 uValleySunDirection;varying vec3 vTerrain;varying vec3 vSlope;
      float terrainHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float terrainNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(terrainHash(i),terrainHash(i+vec2(1,0)),f.x),mix(terrainHash(i+vec2(0,1)),terrainHash(i+1.),f.x),f.y);}
      float terrainFbm(vec2 p){return terrainNoise(p)*.55+terrainNoise(p*2.03)*.28+terrainNoise(p*4.11)*.12+terrainNoise(p*8.07)*.05;}
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grain=fract(sin(dot(floor(vTerrain.xz*7.),vec2(127.1,311.7)))*43758.5453)*.035;
      float slope=1.-normalize(vSlope).y;
      float strata=terrainFbm(vTerrain.xz*.16+vec2(vTerrain.y*.045,0.));
      float striation=terrainFbm(vTerrain.xz*.12+vec2(vTerrain.y*.035,0.));
      float rockExposure=smoothstep(.08,.38,slope+(strata-.5)*.5);
      float elevationSnow=smoothstep(12.+strata*13.,48.+strata*11.,vTerrain.y);
      float windCarve=terrainFbm(vTerrain.xz*.075+vec2(vTerrain.y*.025,0.));
      float ledgeSnow=pow(max(0.,terrainNoise(vTerrain.xz*.09+vec2(vTerrain.y*.035,0.))-.42),3.)*rockExposure;
      float snowCover=clamp(elevationSnow*(1.-rockExposure*.84)+ledgeSnow*.42+(windCarve-.5)*.08,0.,1.);
      float gully=pow(terrainNoise(vTerrain.xz*.21+vec2(vTerrain.y*.08,0.)),3.);
      vec3 ice=mix(vec3(.11,.18,.28),vec3(.43,.57,.71),uValleyDay);
      vec3 rock=mix(vec3(.025,.035,.055),vec3(.13,.16,.2),uValleyDay)*(.5+striation*.78);
      vec3 weatheredSnow=ice*(.84+windCarve*.2)-vec3(gully*.045);
      diffuseColor.rgb*=mix(rock,weatheredSnow,snowCover)+grain;
      diffuseColor.rgb*=.76+strata*.34-gully*rockExposure*.24;
      float sunFacing=max(0.,dot(normalize(vSlope),normalize(uValleySunDirection)));
      float sunlitSnow=elevationSnow*pow(sunFacing,.7)*uValleyDay*snowCover;
      float warmAlpenglow=clamp(uValleyDusk*.82+uValleyDawn*.62,0.,1.);
      vec3 warmSnow=mix(vec3(1.,.9,.68),vec3(1.,.61,.34),warmAlpenglow);
      diffuseColor.rgb=mix(diffuseColor.rgb,warmSnow,sunlitSnow*(.1+uValleyDawn*.2+uValleyDusk*.24));
      float coolCrevice=pow(1.-sunFacing,2.)*rockExposure;
      diffuseColor.rgb*=1.-coolCrevice*(.18+.2*uValleyDay);
      diffuseColor.rgb*=mix(.76,.98,sunFacing)*mix(1.,.92,uValleyDay);
      float foothillBlend=smoothstep(58.,110.,-vTerrain.z);
      vec3 foothillSnow=mix(vec3(.042,.098,.18),vec3(.85,.92,1.),uValleyDay);
      diffuseColor.rgb=mix(foothillSnow,diffuseColor.rgb,foothillBlend);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(.003,.008,.02)*(1.-uValleyDay);
      vec3 sunDirection=normalize(uValleySunDirection);
      float facing=max(0.,dot(normalize(vSlope),sunDirection));
      float summitLight=smoothstep(20.,67.,vTerrain.y)*pow(facing,.7)*uValleyDay;
      float warmSun=clamp(uValleyDusk*.82+uValleyDawn*.55,0.,1.);
      vec3 sunlight=mix(vec3(.055,.067,.085),vec3(.48,.2,.055),warmSun);
      float snowCap=(1.-smoothstep(.2,.48,slope))*smoothstep(8.,32.,vTerrain.y);
      totalEmissiveRadiance+=sunlight*summitLight*(.42+snowCap*.58);
      float cabinPool=exp(-dot(vTerrain.xz-vec2(-32.,-48.),vTerrain.xz-vec2(-32.,-48.))/70.)+exp(-dot(vTerrain.xz-vec2(39.,-72.),vTerrain.xz-vec2(39.,-72.))/85.);
      totalEmissiveRadiance+=vec3(.28,.12,.028)*cabinPool*(1.-uValleyDay*.65);
    `);
  };
  const mountain=new THREE.Mesh(terrain,snow);mountain.name='sculpted-snow-mountains';mountain.castShadow=true;mountain.receiveShadow=true;valleyRoot.add(mountain);
  // Instancing gives a dense mountain forest in two draws, with static matrices.
  // Radial branch fans create broken pine silhouettes, rather than stacked cones.
  const pineVertices=[];
  for(let tier=0;tier<10;tier++)for(let arm=0;arm<8;arm++){
    const y=.04+tier*.095,r=Math.pow(1-tier/10,1.15)*(.9+.16*Math.sin(arm*7+tier)),angle=arm*Math.PI*2/8+tier*.51;
    const tip=[Math.cos(angle)*r,y-.03,Math.sin(angle)*r];
    const left=[Math.cos(angle-.25)*r*.65,y+.045,Math.sin(angle-.25)*r*.65],right=[Math.cos(angle+.25)*r*.65,y+.045,Math.sin(angle+.25)*r*.65];
    pineVertices.push(0,y+.17,0,...left,...tip,0,y+.17,0,...tip,...right);
  }
  const foliage=new THREE.BufferGeometry();foliage.setAttribute('position',new THREE.Float32BufferAttribute(pineVertices,3));foliage.computeVertexNormals();
  const forest=new THREE.InstancedMesh(foliage,new THREE.MeshStandardMaterial({color:0x173a39,roughness:1,envMapIntensity:.1,side:THREE.DoubleSide}),1350);
  const caps=new THREE.InstancedMesh(foliage,new THREE.MeshStandardMaterial({color:0xb5cbdc,roughness:1,envMapIntensity:.1,side:THREE.DoubleSide}),1350);
  forest.castShadow=true;caps.castShadow=true;
  caps.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vPineLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPineLocal=position;');
    shader.fragmentShader='varying vec3 vPineLocal;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      float snowPatch=fract(sin(dot(floor(vPineLocal.xz*24.+vPineLocal.y*7.),vec2(127.1,311.7)))*43758.5453);
      if(snowPatch<.28||length(vPineLocal.xz)<.055)discard;
    `);
  };
  forest.name='valley-pine-forest';caps.name='snow-laden-pine-crowns';
  const dummy=new THREE.Object3D(),pineColor=new THREE.Color(),capColor=new THREE.Color();let n=0;
  for(let i=0;i<(CONFIG.light?620:1350);i++){
    const x=(Math.random()-.5)*265,z=-30-Math.random()*185;
    if(Math.abs(x)<12&&z> -165||Math.hypot(x+32,z+48)<8||Math.hypot(x-39,z+72)<9)continue;
    const y=valleyHeight(x,z);if(y>groundY+46)continue;const height=1.6+Math.random()*4.4;
    for(let tier=0;tier<1;tier++){
      const variation=valleyNoise(x*.37+i*.013,z*.41-i*.019);
      dummy.position.set(x,y+height*tier*.34,z);dummy.rotation.set(0,i*2.399,0);dummy.scale.set(height*(.28-tier*.06),height*.75,height*(.28-tier*.06));dummy.updateMatrix();forest.setMatrixAt(n,dummy.matrix);
      pineColor.setHSL(.34+variation*.035,.3+variation*.14,.19+variation*.12);forest.setColorAt(n,pineColor);
      dummy.position.y+=height*.035;dummy.scale.x*=.9;dummy.scale.z*=.9;dummy.scale.y*=.94;dummy.updateMatrix();caps.setMatrixAt(n,dummy.matrix);
      capColor.setHSL(.57+variation*.018,.14+variation*.1,.78+variation*.08);caps.setColorAt(n,capColor);n++;
    }
  }
  forest.count=caps.count=n;forest.instanceMatrix.needsUpdate=true;caps.instanceMatrix.needsUpdate=true;forest.instanceColor.needsUpdate=true;caps.instanceColor.needsUpdate=true;valleyRoot.add(forest,caps);
  createValleyCabins();
  const drift=[],driftSeeds=[];
  for(let i=0;i<240;i++){const x=(i%2?1:-1)*(48+Math.random()*35),z=-65-Math.random()*140;drift.push(x,valleyHeight(x,z)+1.5,z);driftSeeds.push(Math.random());}
  const driftG=new THREE.BufferGeometry();driftG.setAttribute('position',new THREE.Float32BufferAttribute(drift,3));driftG.setAttribute('aSeed',new THREE.Float32BufferAttribute(driftSeeds,1));
  const haze=new THREE.Points(driftG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uWind:{value:.35}},vertexShader:`attribute float aSeed;uniform float uTime;uniform float uWind;varying float vFade;void main(){float age=fract(aSeed+uTime*.028);vec3 p=position+vec3(age*(4.+uWind*8.),sin(age*3.14)*2.,age*2.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((16.+age*26.)*110./max(1.,-v.z),3.,48.);vFade=sin(age*3.14159)*.07;}`,fragmentShader:`varying float vFade;void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(.65,.77,.89,exp(-dot(p,p)*15.)*vFade);}`}));haze.name='ridge-spindrift';haze.frustumCulled=false;valleyRoot.add(haze);
  const mistPositions=[],mistSeeds=[],mistSizes=[];
  for(let i=0;i<520;i++){
    const x=(Math.random()-.5)*48,z=-112-Math.random()*80;
    mistPositions.push(x,valleyHeight(x,z)+2+Math.random()*5,z);
    mistSeeds.push(Math.random());mistSizes.push(130+Math.random()*90);
  }
  const mistGeometry=new THREE.BufferGeometry();
  mistGeometry.setAttribute('position',new THREE.Float32BufferAttribute(mistPositions,3));
  mistGeometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(mistSeeds,1));
  mistGeometry.setAttribute('aSize',new THREE.Float32BufferAttribute(mistSizes,1));
  valleyMist=new THREE.Points(mistGeometry,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{uTime:{value:0},uWind:{value:.35},uBrightness:{value:.18}},
    vertexShader:`attribute float aSeed;attribute float aSize;uniform float uTime;uniform float uWind;uniform float uBrightness;varying float vFade;varying float vBrightness;
      void main(){float phase=fract(aSeed+uTime*.012);vec3 p=position;
        p.x+=sin(uTime*.055+aSeed*17.)*(4.+uWind*4.)+uTime*(.16+uWind*.42);
        p.y+=sin(uTime*.12+aSeed*21.)*.45;p.z+=cos(uTime*.045+aSeed*11.)*2.;
        vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(aSize*85./max(1.,-view.z),12.,110.);
        vFade=(.012+uBrightness*.045)*(.42+.58*sin(phase*3.14159))*exp(-max(0.,-view.z-80.)*.0015);
        vBrightness=uBrightness;}`,
    fragmentShader:`varying float vFade;varying float vBrightness;
      void main(){vec2 p=(gl_PointCoord-.5)*vec2(.9,1.35);float radius=length(p);
        float cloud=exp(-dot(p,p)*4.)*(1.-smoothstep(.36,.5,radius));
        vec3 tint=mix(vec3(.3,.43,.59),vec3(.88,.94,1.),clamp(vBrightness,0.,1.));
        gl_FragColor=vec4(tint,cloud*vFade);}`
  }));
  valleyMist.name='layered-valley-mist';valleyMist.frustumCulled=false;valleyRoot.add(valleyMist);
}
function createValleyCabins() {
  const parts=[],windowParts=[],roofParts=[];
  const add=(g,color)=>{if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}const c=new THREE.Color(color),colors=[];for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b);g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));parts.push(g);};
  const chimneys=[];
  for(const [x,z,scale] of [[-32,-48,1.1],[39,-72,1.2],[-55,-114,.85],[62,-145,.8]]){
    const y=valleyHeight(x,z),w=4.8*scale,h=3*scale,d=3.8*scale;
    add(new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),0x473125);
    for(let row=0;row<9;row++)add(new THREE.BoxGeometry(w+.12,.055,d+.12).translate(x,y+row*h/9,z),0x765344);
    const shape=new THREE.Shape();shape.moveTo(-w*.65,0);shape.lineTo(0,h*.65);shape.lineTo(w*.65,0);shape.closePath();
    const roof=new THREE.ExtrudeGeometry(shape,{depth:d+.7*scale,bevelEnabled:false}).translate(x,y+h,z-d/2-.35*scale);roofParts.push(roof);
    for(const side of [-1,1]){
      const wx=x+side*w*.27,wy=y+h*.56,wz=z+d/2+.03;
      windowParts.push(new THREE.PlaneGeometry(.8*scale,1.1*scale).translate(wx,wy,wz));
      add(new THREE.BoxGeometry(.08*scale,1.2*scale,.08).translate(wx,wy,wz+.02),0x342820);
      add(new THREE.BoxGeometry(.9*scale,.07*scale,.08).translate(wx,wy,wz+.02),0x342820);
    }
    add(new THREE.BoxGeometry(.85*scale,1.8*scale,.1).translate(x,y+.9*scale,z+d/2+.04),0x291f19);
    const cx=x+w*.27,cy=y+h*1.65;
    add(new THREE.BoxGeometry(.65*scale,1.8*scale,.65*scale).translate(cx,cy-.5*scale,z),0x6c6865);chimneys.push([cx,cy+.4*scale,z]);
    // Warm light is baked into a soft snow pool, avoiding extra per-pixel lights.
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(12*scale,10*scale),new THREE.MeshBasicMaterial({map:patchTexture,color:0xffb45b,transparent:true,opacity:.23,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.position.set(x,y+.12,z+d*.9);valleyRoot.add(pool);
  }
  const merge=(list,material,name)=>{const g=mergeGeometries(list);list.forEach(p=>p.dispose());const mesh=new THREE.Mesh(g,material);mesh.name=name;valleyRoot.add(mesh);};
  merge(parts,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.2}),'mountainside-timber-cabins');
  merge(roofParts,new THREE.MeshStandardMaterial({color:0xe1e8f1,roughness:.95}),'thick-snow-cabin-roofs');
  merge(windowParts,new THREE.MeshBasicMaterial({color:new THREE.Color(0xffbc58).multiplyScalar(2.2),toneMapped:false,side:THREE.DoubleSide}),'warm-cabin-windows');
  const smoke=[],seeds=[];for(const chimney of chimneys)for(let i=0;i<14;i++){smoke.push(...chimney);seeds.push(i/14);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(smoke,3));g.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));
  valleySmoke=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uWind:{value:.35}},vertexShader:`attribute float aSeed;uniform float uTime;uniform float uWind;varying float vFade;void main(){float age=fract(aSeed+uTime*.055);vec3 p=position+vec3(age*age*(2.+uWind*5.),age*6.,sin(age*5.+aSeed)*.3);vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;gl_PointSize=clamp((5.+age*14.)*80./max(1.,-view.z),2.,52.);vFade=(1.-age)*smoothstep(0.,.1,age);}`,fragmentShader:`varying float vFade;void main(){vec2 p=gl_PointCoord-.5;float a=exp(-dot(p,p)*12.)*vFade*.23;gl_FragColor=vec4(.68,.75,.83,a);}`}));valleySmoke.frustumCulled=false;valleySmoke.name='drifting-chimney-smoke';valleyRoot.add(valleySmoke);
}
function scatterPosition(radius=20) {
  const y=Math.random()*2-1, a=Math.random()*Math.PI*2, r=radius*(.6+Math.random()*.5), k=Math.sqrt(1-y*y);
  return new THREE.Vector3(Math.cos(a)*r*k,y*r,Math.sin(a)*r*k);
}
function ornament(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0) {
  return {p:new THREE.Vector3(x,y,z),s:new THREE.Vector3(sx,sy,sz),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),away:scatterPosition()};
}
function addBatch(geometry,material,items,name) {
  if(!items.length){geometry.dispose();return;}
  const mesh=new THREE.InstancedMesh(geometry,material,items.length); mesh.name=name;
  batchesAtRest=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled=false;
  for(let i=0;i<items.length;i++) if(items[i].color) mesh.setColorAt(i,items[i].color);
  mainGroup.add(mesh); batches.push({mesh,items}); return mesh;
}
function spinProgress(age,start,peak,brake,end) {
  const rise=peak-start,fall=end-brake,total=rise*.5+(brake-peak)+fall*.5;
  const primitive=t=>t*t*t-.5*t*t*t*t;
  if(age<=start)return 0;
  if(age<peak)return rise*primitive((age-start)/rise)/total;
  if(age<brake)return (rise*.5+age-peak)/total;
  if(age<end){const t=(age-brake)/fall;return (rise*.5+brake-peak+fall*(t-primitive(t)))/total;}
  return 1;
}
function setMode(mode) {
    const wasTree=STATE.mode==='TREE',willBeTree=mode==='TREE';
    if(wasTree!==willBeTree) {
      Object.assign(dreamMotion,{active:true,returning:willBeTree,age:0,from:1-treeBlend,leafFrom:foliageUniform.value});
      dreamMotion.starFrom=dreamMotion.starYaw;
      const turn=Math.PI*2;
      dreamMotion.starTo=willBeTree?(Math.ceil(dreamMotion.starYaw/turn)-1)*turn:(Math.floor(dreamMotion.starYaw/turn)+1)*turn;
      returnFlag.value=willBeTree?1:0;returnUniform.value=0;returnLeafStart.value=foliageUniform.value;
      if(!willBeTree)dreamMotion.burstAge=0;
    }
    STATE.mode = mode;
}
function updateBatches(dt) {
  updateValley(dt);
    const motion=dreamMotion;
  if(motion.active) {
    motion.age+=dt;
    if(motion.returning) {
      // Rotation and inward travel start together, forming one continuous spiral contraction.
      const t=THREE.MathUtils.clamp(motion.age/2.6,0,1);
      // One radial easing only: avoid a second ease that bunches arrival into mid-flight.
      const pull=t*t*(3-2*t);returnUniform.value=pull;
      treeBlend=1-motion.from*(1-pull);
      const reveal=THREE.MathUtils.smoothstep(pull,.76,.985);
      foliageUniform.value=motion.leafFrom+(1-motion.leafFrom)*reveal;
      if(motion.age>=2.6){treeBlend=1;foliageUniform.value=1;returnUniform.value=1;motion.active=false;}
    } else {
      const t=Math.min(1,motion.age/.65),expand=1-Math.pow(1-t,3);
      treeBlend=(1-motion.from)*(1-expand);
      foliageUniform.value=motion.leafFrom*(1-THREE.MathUtils.smoothstep(motion.age,0,.2));
      if(t===1){treeBlend=0;foliageUniform.value=0;motion.active=false;}
    }
  }
  const dream=1-treeBlend;
  particleTreeEnabled=options.particle&&buildUniform.value===1;
  if(particleTreeEnabled&&!particleTreePoints)createParticleTree();
  if(particleTreePoints) {
    particleTreeVisibility=THREE.MathUtils.damp(particleTreeVisibility,particleTreeEnabled?1:0,4.2,dt);
    const u=particleTreePoints.material.uniforms;
    u.uVisibility.value=particleTreeVisibility;
    u.uTime.value=elapsed;u.uPixelRatio.value=renderer.getPixelRatio();u.uBuild.value=buildUniform.value;
    particleTreePoints.visible=particleTreeVisibility>.003;
  }
  if(particleTreePoints) {
    // Scatter peels off over ~1.7 s. Gather is a choreographed fusion (~3.6 s):
    //  1 wind-up - the ground galaxy and orbit shell accelerate into a vortex;
    //  2 ascent  - particles rise in a tightening spiral funnel around the skeleton that stayed behind;
    //  3 fusion  - a warm light front climbs from the base to the star, igniting every particle it reaches;
    //  4 finale  - the front bursts through the star and fades into the resting glow.
    const target=1-THREE.MathUtils.smoothstep(treeBlend,0,1),u=particleTreePoints.material.uniforms;
    if(target<particleTreeProgress) {
      particleGather.age+=dt;particleGather.amount=1;
      particleTreeProgress=Math.max(target,particleTreeProgress-dt/3.1*THREE.MathUtils.smoothstep(particleGather.age,0,.75));
    } else {
      particleGather.age=0;
      // Reversing mid-gather eases the funnel out instead of snapping in-flight paths.
      if(target>particleTreeProgress)particleGather.amount=Math.max(0,particleGather.amount-dt/.45);
      particleTreeProgress=Math.min(target,particleTreeProgress+dt/1.7);
    }
    // After landing, the fusion glow lingers briefly, then settles.
    if(particleTreeProgress<=target&&target<.001)particleGather.amount=Math.max(0,particleGather.amount-dt/1.1);
    u.uProgress.value=particleTreeProgress;
    const windUp=particleGather.amount*THREE.MathUtils.smoothstep(particleGather.age,0,.8)*particleTreeProgress;
    // The orbit keeps turning (faster while winding up). uOrbitBase snapshots it whenever nothing is in flight,
    // so the wrapped orbit angle is continuous through every transition.
    u.uOrbit.value+=dt*(1+6*windUp);
    if(particleTreeProgress>.999||particleTreeProgress<.001)u.uOrbitBase.value=u.uOrbit.value;
    u.uGather.value=particleGather.amount;
    u.uFront.value=-12.8+28.5*(1-THREE.MathUtils.clamp(particleTreeProgress/.36,0,1))+3*(1-particleGather.amount);
  }
const build=buildUniform.value,building=build<1;
if(building)buildSettled=false;
const rebuild=!buildSettled;
const starIn=building?THREE.MathUtils.smoothstep(build,.07,.16):1;
// Swirling stardust condenses into the star outline, then the solid star dissolves in while still spinning.
const starForm=building?THREE.MathUtils.smoothstep(build,0,.1):1;
const starSpinExtra=building?(1-THREE.MathUtils.smoothstep(build,0,.2))*buildSettings.starTurns*Math.PI*2:0;
starRevealUniform.value=starIn;buildGlowUniform.value=buildSettings.glow;
if(treeSnow)treeSnow.mesh.visible=foliageUniform.value>.06&&build>.9;
if(rebuild) {
  // The golden ribbon leads the fusion front from the star down to the base.
  const h=1-(build-.115)/.65,from=building?THREE.MathUtils.clamp((h*28-1.5)/24.2,0,1):0;
  const arc=ribbonArc?ribbonArc[Math.round(from*512)]:from;
  spiralRibbon?.geometry.setDrawRange(Math.floor(arc*600)*24,Infinity);
  spiralHalo?.geometry.setDrawRange(Math.floor(arc*600)*36,Infinity);
  spiralLights?.geometry.setDrawRange(Math.floor(from*1099),Infinity);
  if(ribbonStream){
    ribbonStream.visible=building&&buildSettings.ribbon>0;
    const u=ribbonStream.material.uniforms;u.uHead.value=from;u.uAmount.value=buildSettings.ribbon;u.uTime.value=elapsed;u.uPixelRatio.value=renderer.getPixelRatio();
  }
  if(dustPoints)dustPoints.visible=build>.55;
}
if(fireworkPoints) {

  const live=fireworks.clock<7&&buildSettings.fireworks>0;fireworkPoints.visible=live;fireworks.flash=0;
  if(live){
    const u=fireworkPoints.material.uniforms;u.uClock.value=fireworks.clock;u.uCount.value=buildSettings.fireworks;u.uTime.value=elapsed;u.uPixelRatio.value=renderer.getPixelRatio();
    for(let b=0;b<buildSettings.fireworks;b++){const s=fireworks.clock-fireworkStarts[b]-.8;if(s>0)fireworks.flash+=Math.exp(-s*5);}
  }
}
  motion.burstAge+=dt;
  // Spin already accelerates during expansion, peaking before the field fully opens.
  const kick=THREE.MathUtils.smoothstep(motion.burstAge,.06,.38)*(1-THREE.MathUtils.smoothstep(motion.burstAge,.55,1.65));
  const returnKick=THREE.MathUtils.smoothstep(motion.age,0,.16)*(1-THREE.MathUtils.smoothstep(motion.age,.45,2.6));
  const desiredSpeed=STATE.mode==='TREE'?(motion.active?-.12-25*returnKick:-.12):1+32*kick;
  // Return unwinds the burst in reverse; expansion sweeps faster, then brakes to the same idle speed.
  motion.speed=THREE.MathUtils.damp(motion.speed,desiredSpeed,18,dt);
  dreamOrbitTime+=dt*(motion.returning?Math.sqrt(dream):dream)*motion.speed;
  const starAnimating=motion.returning?motion.active:STATE.mode!=='TREE'&&motion.burstAge<1.65;
  const spin=motion.returning?spinProgress(motion.age,0,.16,.45,2.6):spinProgress(motion.burstAge,.06,.38,.55,1.65);
  const previousYaw=motion.starYaw;
  motion.starYaw=THREE.MathUtils.lerp(motion.starFrom,motion.starTo,spin);
  motion.starSpeed=starAnimating?(motion.starYaw-previousYaw)/Math.max(dt,.000001):0;
  motion.starAngle=motion.starYaw;motion.starSway=0;
  if(starGlow){starGlow.material.opacity=(.66+.09*Math.sin(elapsed*1.2))*starIn;}
if(spiralHalo){
  // Warm skeleton glow while the tree builds and while the dream field is open; fades when the tree settles.
  const particleHalo=1;
  haloLevel=reducedMotion?1:THREE.MathUtils.damp(haloLevel,(buildSettings.haloAlways||building?particleHalo:dream*particleHalo)*buildSettings.halo,4,dt);
  spiralHalo.visible=haloLevel>.003;spiralHalo.material.uniforms.uGlow.value=haloLevel*options.fairy;spiralHalo.material.uniforms.uTime.value=elapsed;
  spiralRibbon?.material.color.copy(ribbonBaseColor).multiplyScalar(options.fairy*(1+.45*Math.min(haloLevel,1.5)));
}
if(starParticles){
    starParticles.visible=building&&build<.22;
    if(starParticles.visible){const u=starParticles.material.uniforms;u.uForm.value=starForm;u.uYaw.value=motion.starYaw+starSpinExtra;u.uFade.value=1-THREE.MathUtils.smoothstep(build,.12,.22);u.uTime.value=elapsed;u.uPixelRatio.value=renderer.getPixelRatio();}
  }
  spiralLights.material.uniforms.uLight.value=options.fairy;
  for(const points of [spiralLights,dustPoints])if(points){points.material.uniforms.uTime.value=twinkleTime;points.material.uniforms.uPixelRatio.value=renderer.getPixelRatio();}
  if(galaxyPoints) {
    const u=galaxyPoints.material.uniforms;
    const depth=valleyState.view==='tree'?camera.position.z:camera.position.distanceTo(new THREE.Vector3(treeOffset,1,0));
    const halfH=depth*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
    // A world-space volume, never an aspect-stretched camera-facing sheet.
    // Keep enough depth on phones without filling the entire viewport with glints.
    u.uRadius.value=THREE.MathUtils.clamp(halfH*Math.min(camera.aspect,1.35)*1.1,21.25,36.25)*galaxySettings.range;
    syncGalaxyUniforms();
    u.uDream.value=dream;u.uTime.value=elapsed;u.uOrbit.value=dreamOrbitTime;
    u.uLeaf.value=foliageUniform.value;u.uBurst.value=motion.returning?0:1;
    u.uReturn.value=returnUniform.value;u.uReturning.value=returnFlag.value;
    u.uReturnFrom.value=motion.from;u.uLeafStart.value=returnLeafStart.value;
    u.uBrightness.value=options.galaxy;u.uPixelRatio.value=renderer.getPixelRatio();u.uBuildSwirl.value=buildSettings.swirl;
    galaxyPoints.visible=building||treeBlend<1||motion.active;
  }
  if(skyBackdrop){const u=skyBackdrop.material.uniforms;u.uTime.value=elapsed;u.uAurora.value=options.aurora+wishGlow*2.8;u.uDream.value=.45+dream*.55;u.uOrbit.value=elapsed*.06+dreamOrbitTime;u.uWish.value=wishGlow;}
  if(groundHalo)groundHalo.material.opacity=(.045*(1-valleyDay.value*.72))+.008*dream+.002*Math.sin(elapsed);

  for(const {mesh,items} of batches) {

    if(mesh.name==='faceted-five-point-star') {

      const d=items[0];batchDummy.position.copy(d.p);batchDummy.scale.copy(d.s);batchDummy.quaternion.copy(d.q);
      // Keep the geometry's bottom pivot fixed while the star swivels and gently rocks.
      const bottom=mesh.geometry.boundingBox.min.y;
      tempV.set(0,bottom,0).multiply(d.s).applyQuaternion(d.q).add(d.p);
      batchDummy.rotateY(motion.starYaw+starSpinExtra);batchDummy.rotateZ(motion.starSway);
      tempV2.set(0,bottom,0).multiply(d.s).applyQuaternion(batchDummy.quaternion);
      batchDummy.position.copy(tempV).sub(tempV2);batchDummy.updateMatrix();mesh.setMatrixAt(0,batchDummy.matrix);
      if(starGlow)starGlow.position.copy(batchDummy.position);
      mesh.instanceMatrix.needsUpdate=true;mesh.userData.ready=true;continue;
    }
    if(foliageNames.has(mesh.name))mesh.visible=foliageUniform.value>.001;
    const fixed=fixedBatchNames.has(mesh.name)||mesh.name.startsWith('reindeer-');
    if(mesh.userData.ready&&(foliageNames.has(mesh.name)||(!rebuild&&(fixed||(treeBlend===1&&batchesAtRest)))))continue;
    for(let i=0;i<items.length;i++) {
      const d=items[i],anchored=fixed||(!mesh.name.startsWith('dream-')&&i%4===0);
      batchDummy.position.copy(d.p);batchDummy.scale.copy(d.s);batchDummy.quaternion.copy(d.q);
      if(!anchored) {
        // A real spherical shell: every orbit has front and back, independent of camera aspect.
        const radius=THREE.MathUtils.clamp(d.away.length(),12,29);
        const latitude=THREE.MathUtils.clamp(d.away.y/Math.max(d.away.length(),.01),-.88,.88);
        const ringRadius=radius*Math.sqrt(1-latitude*latitude);
        const a=Math.atan2(d.away.z,d.away.x)+dreamOrbitTime*.11/(.5+radius/30);
        const tilt=.12*Math.sin(radius*1.7);
        const x=Math.cos(a)*ringRadius,z=Math.sin(a)*ringRadius,y=latitude*radius*.82;
        tempV.set(x,2+y*Math.cos(tilt)-z*Math.sin(tilt),z*Math.cos(tilt)+y*Math.sin(tilt));
        batchDummy.position.lerp(tempV,dream);
        if(motion.returning){
          // Rotate the shrinking home radius too, so the final approach remains a spiral.
          const turn=dream*Math.PI*2,c=Math.cos(turn),s=Math.sin(turn);
          const hx=d.p.x*c-d.p.z*s,hz=d.p.x*s+d.p.z*c;
          batchDummy.position.x+=(hx-d.p.x)*(1-dream);
          batchDummy.position.z+=(hz-d.p.z)*(1-dream);
        }
        batchDummy.rotateY(dreamOrbitTime*.2*dream);batchDummy.rotateZ(Math.sin(i)*dreamOrbitTime*.08*dream);
        if(mesh.name.startsWith('dream-'))batchDummy.scale.multiplyScalar(dream);
      }
      if(building&&!foliageNames.has(mesh.name)) {
        // Decorations settle just behind the needle front, top first.
        const land=buildLanding(d.p.y),grow=THREE.MathUtils.smoothstep(build,land+.05,land+.2);
        batchDummy.scale.multiplyScalar(Math.max(grow,.0001));batchDummy.position.y+=(1-grow)*1.4;
      }
      batchDummy.updateMatrix();mesh.setMatrixAt(i,batchDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;mesh.userData.ready=true;
  }
  if(particleTreePoints){
    const pure=particleTreeEnabled&&particleTreeVisibility>.65;
    const u=particleTreePoints.material.uniforms;
    u.uProjection.value=innerHeight*.5/fov;
    u.uTime.value=twinkleTime;
    u.uColor.value.copy(ribbonBaseColor);
    for(const {mesh} of batches){
      if(foliageNames.has(mesh.name))mesh.visible=!pure&&foliageUniform.value>.001;
      else if(!mesh.name.startsWith('reindeer-'))mesh.visible=!pure;
    }
    spiralRibbon.visible=spiralLights.visible=starGlow.visible=!pure;
    dustPoints.visible=!pure&&build>.55;
    if(pure){spiralHalo.visible=false;treeSnow.mesh.visible=false;}
  }
  batchesAtRest=treeBlend===1;
  if(!building)buildSettled=true;
  updateRestingScene(dt);
}
function releaseObject(root) {
  const gs=new Set(), ms=new Set();
  root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m));});
  gs.forEach(g=>g.dispose()); ms.forEach(m=>m.dispose()); root.removeFromParent();
}
function snowPool(count,parent) {
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:patchTexture,color:0xe4eff7,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}),count);
  const fades=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage);
  mesh.geometry.setAttribute('aMelt',fades);
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.uCanopyFade=parent===mainGroup?foliageUniform:{value:1};
    shader.vertexShader='attribute float aMelt; varying float vMelt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMelt=aMelt;');
    shader.fragmentShader='uniform float uCanopyFade; varying float vMelt;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vMelt*uCanopyFade;');
  };
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled=false; mesh.renderOrder=2;
  snowDummy.scale.setScalar(0); snowDummy.updateMatrix();
  for(let i=0;i<count;i++)mesh.setMatrixAt(i,snowDummy.matrix);
  parent.add(mesh); return {mesh,fades,slots:Array.from({length:count},()=>({active:false,p:new THREE.Vector3(),q:new THREE.Quaternion(),age:0,life:1,size:0})),next:0};
}
function createSnow() {
  if(snowPoints)releaseObject(snowPoints);
  if(treeSnow)releaseObject(treeSnow.mesh);
  if(groundSnow)releaseObject(groundSnow.mesh);
  treeSnow=snowPool(380,mainGroup); groundSnow=snowPool(520,scene);
  camera.updateMatrixWorld(true);
  const n=CONFIG.snow.count*2; snowData=[];
  snowPositions=new Float32Array(n*3); snowSizes=new Float32Array(n); snowSeeds=new Float32Array(n);
  for(let i=0;i<n;i++) {
    const scale=.45+Math.pow(Math.random(),2)*2.8;
    snowData.push({speed:.4+scale*.35,phase:Math.random()*Math.PI*2,sway:.2+Math.random()*.5});
    resetFlake(i,true); snowSizes[i]=CONFIG.snow.sizeBase*scale; snowSeeds[i]=Math.random()*6.28;
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(snowPositions,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize',new THREE.BufferAttribute(snowSizes,1));g.setAttribute('aSeed',new THREE.BufferAttribute(snowSeeds,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uMap:{value:snowTexture},uSize:{value:1},uTime:{value:0},uWeather:{value:valleyState.snow},uPixelRatio:{value:renderer.getPixelRatio()},uProjection:{value:window.innerHeight*.5/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))}},
    vertexShader:`attribute float aSize; attribute float aSeed; uniform float uSize; uniform float uPixelRatio; uniform float uProjection; varying float vSeed; varying float vFade; varying float vDetail;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;float size=aSize*uSize*uProjection*uPixelRatio/max(1.,-p.z);gl_PointSize=clamp(size,1.,16.);vDetail=smoothstep(3.,9.,size);vSeed=aSeed;vFade=exp(-max(0.,-p.z-18.)*.017)*smoothstep(1.,4.,-p.z);}`,
    fragmentShader:`uniform sampler2D uMap; uniform float uTime;uniform float uWeather; varying float vSeed; varying float vFade; varying float vDetail;
      void main(){vec2 p=gl_PointCoord-.5;float a=vSeed+sin(uTime*.35+vSeed)*.7+uTime*.12;vec2 uv=mat2(cos(a),-sin(a),sin(a),cos(a))*p+.5;float soft=exp(-dot(p,p)*22.)*(1.-smoothstep(.3,.5,length(p)));float crystal=texture2D(uMap,uv).a;float alpha=mix(soft,crystal,vDetail*.75)*vFade*(.34+.16*sin(vSeed))*uWeather;if(alpha<.015)discard;gl_FragColor=vec4(.9,.95,1.,alpha);}`});
  snowPoints=new THREE.Points(g,m);snowPoints.frustumCulled=false;scene.add(snowPoints);
}
function resetFlake(i,initial=false) {
  // Sample the current viewing volume, but store world positions: flakes
  // fall naturally rather than moving with the camera or Christmas tree.
  const j=i*3,depth=14+Math.random()*CONFIG.snow.range*1.15;
  const halfHeight=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*depth;
  tempV.set((Math.random()-.5)*2.3*halfHeight*camera.aspect,(Math.random()-.5)*2.3*halfHeight,-depth).applyMatrix4(camera.matrixWorld);
  if(!initial)tempV.y+=20+Math.random()*20;
  const surface=snowSurfaceHeight(tempV.x,tempV.z);
  tempV.y=Math.max(tempV.y,surface+2+Math.random()*12);
  snowPositions[j]=tempV.x;snowPositions[j+1]=tempV.y;snowPositions[j+2]=tempV.z;
  snowData[i].surface=surface;
}
function snowSurfaceHeight(x,z) {
  return Math.abs(x)<=190&&z>=-237&&z<=-27?valleyHeight(x,z):groundY;
}
function depositSnow(pool,position,size) {
  const s=pool.slots[pool.next];pool.next=(pool.next+1)%pool.slots.length;
  s.active=true;s.p.copy(position);s.age=0;s.life=14+Math.random()*18;s.size=size;
  s.q.setFromEuler(new THREE.Euler(-Math.PI/2,0,Math.random()*6.28));
}
function updateSnowPool(pool,dt) {
  for(let i=0;i<pool.slots.length;i++) {
    const s=pool.slots[i]; if(!s.active)continue;
    s.age+=dt;const remaining=Math.max(0,1-s.age/s.life);
    snowDummy.position.copy(s.p);snowDummy.quaternion.copy(s.q);
    pool.fades.setX(i,Math.min(1,s.age*2+.2)*remaining);
    snowDummy.scale.set(s.size*Math.sqrt(remaining),s.size*Math.sqrt(remaining)*.75,1);
    snowDummy.updateMatrix();pool.mesh.setMatrixAt(i,snowDummy.matrix);
    if(!remaining)s.active=false;
  }
  pool.mesh.instanceMatrix.needsUpdate=true;
  pool.fades.needsUpdate=true;
}
function shedTreeSnow() {
  if(!treeSnow || !snowPoints)return;
  mainGroup.updateMatrixWorld(true);
  for(const s of treeSnow.slots)if(s.active) {
    if(snowData.length) {
      tempV.copy(s.p).applyMatrix4(mainGroup.matrixWorld);const j=(snowCursor++%snowData.length)*3;
      snowPositions[j]=tempV.x;snowPositions[j+1]=tempV.y;snowPositions[j+2]=tempV.z;landingStats.shed++;
    }
    s.active=false;
  }
  snowDummy.scale.setScalar(0);snowDummy.updateMatrix();
  for(let i=0;i<treeSnow.slots.length;i++)treeSnow.mesh.setMatrixAt(i,snowDummy.matrix);
  treeSnow.mesh.instanceMatrix.needsUpdate=true;
}
function updateSnow(dt) {
  if(!snowPoints)return;
  if(valleyState.snow<.005){updateSnowPool(treeSnow,dt);updateSnowPool(groundSnow,dt);return;}
  inverseTree.copy(mainGroup.matrixWorld).invert();
  const onTree=true;
  for(let i=0;i<snowPoints.geometry.drawRange.count;i++) {
    const j=i*3,d=snowData[i];
    // Recycle particles outside the new view during camera travel.
    // This keeps every preset snowy without rebuilding the GPU buffers.
    tempV.set(snowPositions[j],snowPositions[j+1],snowPositions[j+2]);
    const outsideRange=tempV.distanceToSquared(camera.position)>Math.pow(CONFIG.snow.range*1.65,2);
    tempV.applyMatrix4(camera.matrixWorldInverse);
    const halfHeight=Math.max(2,-tempV.z)*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
    if(outsideRange||tempV.z>-2||Math.abs(tempV.x)>halfHeight*camera.aspect*1.6||tempV.y < -halfHeight*1.6) {resetFlake(i,true);continue;}
    tempV.set(snowPositions[j],snowPositions[j+1],snowPositions[j+2]).applyMatrix4(inverseTree);
    const previousY=tempV.y;
    snowPositions[j]+=dt*(.18+valleyState.wind*3+Math.sin(elapsed*.6+d.phase)*d.sway);
    snowPositions[j+1]-=dt*CONFIG.snow.speed*d.speed*(valleyState.weather==='blizzard'?1.7:1);
    snowPositions[j+2]+=dt*Math.cos(elapsed*.4+d.phase)*d.sway*.6;
    let caught=false;
    if(onTree) {
      tempV.set(snowPositions[j],snowPositions[j+1],snowPositions[j+2]).applyMatrix4(inverseTree);
      const radius=Math.hypot(tempV.x,tempV.z);
      if(radius<8.5)for(let k=canopyLayers.length-1;k>=0;k--) {
        const l=canopyLayers[k];if(radius>l.radius)continue;
        const surface=l.y+l.height*(1-radius/l.radius)+.14;
        if(previousY>=surface&&tempV.y<=surface) {
          tempV.y=surface+.025;depositSnow(treeSnow,tempV,.2+Math.random()*.45);
          tempV2.set(tempV.x/Math.max(radius,.01)*l.height/l.radius,1,tempV.z/Math.max(radius,.01)*l.height/l.radius).normalize();
          const slot=treeSnow.slots[(treeSnow.next+treeSnow.slots.length-1)%treeSnow.slots.length];
          slot.q.setFromUnitVectors(new THREE.Vector3(0,0,1),tempV2);landingStats.tree++;caught=true;break;
        }
      }
    }
    if(snowPositions[j+1]<d.surface+3)d.surface=snowSurfaceHeight(snowPositions[j],snowPositions[j+2]);
    if(!caught&&snowPositions[j+1]<=d.surface+.035) {
      tempV.set(snowPositions[j],d.surface+.035+Math.random()*.012,snowPositions[j+2]);
      depositSnow(groundSnow,tempV,.25+Math.random()*.5);landingStats.ground++;caught=true;
    }
    if(caught)resetFlake(i);
  }
  updateSnowPool(treeSnow,dt);updateSnowPool(groundSnow,dt);
  snowPoints.geometry.attributes.position.needsUpdate=true;snowPoints.material.uniforms.uTime.value=elapsed;
}
function createParticles() {
    createNatureTextures();
    const green=dissolveFoliage(new THREE.MeshStandardMaterial({color:CONFIG.colors.deepGreen,roughness:1,envMapIntensity:.35}));
    const needles=dissolveFoliage(new THREE.MeshStandardMaterial({color:0x0d452e,roughness:.92,side:THREE.DoubleSide,envMapIntensity:.65}));
    const gold=new THREE.MeshStandardMaterial({color:0xe6b653,metalness:.8,roughness:.24,envMapIntensity:1.3});
    const red=new THREE.MeshStandardMaterial({color:CONFIG.colors.accentRed,metalness:.45,roughness:.24,envMapIntensity:1.2});
    const ivory=new THREE.MeshStandardMaterial({color:0xe9d9b2,metalness:.25,roughness:.46});
    const velvet=new THREE.MeshStandardMaterial({color:0x721226,roughness:.8,side:THREE.DoubleSide});
    addBatch(new THREE.CylinderGeometry(.7,.9,1,10),dissolveFoliage(new THREE.MeshStandardMaterial({color:0x382519,roughness:1})),[ornament(0,-1,0,1,22,1)],'trunk');
    const core=canopyLayers.map(l=>ornament(0,l.y,0,l.radius*.78,l.height,l.radius*.78));
    addBatch(new THREE.ConeGeometry(1,1,20,1,true).translate(0,.5,0),green,core,'layered-fir');
    const leaves=[];
    const leafCount=Math.round(CONFIG.particles.count*2);
    for(let i=0;i<leafCount;i++) {
      const l=canopyLayers[i%10],t=Math.random()*.91,a=Math.random()*Math.PI*2;
      const r=l.radius*(1-t)*(.93+Math.random()*.14),s=(1.15+Math.random()*.8)*(1-(i%10)*.035);
        const d=ornament(Math.cos(a)*r,l.y+t*l.height,Math.sin(a)*r,s,s*1.4,s*.8);
        const direction=new THREE.Vector3(Math.cos(a),-.14-Math.random()*.18,Math.sin(a)).normalize();
        d.q.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
        d.color=new THREE.Color().setHSL(.34+Math.random()*.035,.2+Math.random()*.16,.62+Math.random()*.2);leaves.push(d);
    }
      addBatch(firSprigGeometry(),needles,leaves,'fir-needles');
    const reds=[],golds=[],pearls=[],caps=[],bells=[],rims=[],clappers=[],bows=[];
    for(let i=0;i<96;i++) {
      const p=treeSpot(i),s=.27+Math.random()*.24;
      const o=ornament(p.x,p.y-.25,p.z,s,s*1.12,s);
        (i%7<3?reds:i%7<5?golds:pearls).push(o);
      caps.push(ornament(p.x,p.y+s*.86,p.z,.12,.14,.12));
    }
    for(let i=0;i<22;i++) {
      const p=treeSpot(i+117),s=.65+Math.random()*.25;
      bells.push(ornament(p.x,p.y,p.z,s));
      rims.push(ornament(p.x,p.y-.41*s,p.z,s,s,s,Math.PI/2));
      clappers.push(ornament(p.x,p.y-.42*s,p.z,.11));
    }
    for(let i=0;i<14;i++) { const p=treeSpot(i+251);bows.push(ornament(p.x,p.y,p.z,.95,.95,.95,0,Math.atan2(p.x,p.z),.08*Math.sin(i))); }
    addBatch(new THREE.SphereGeometry(1,14,10),red,reds,'ruby-baubles');
    addBatch(new THREE.SphereGeometry(1,14,10),gold,golds,'gold-baubles');
    addBatch(new THREE.SphereGeometry(1,12,8),ivory,pearls,'pearl-baubles');
    addBatch(new THREE.CylinderGeometry(1,1,1,8),gold,caps,'bauble-caps');
    const profile=[[.07,.42],[.17,.36],[.21,.19],[.24,-.05],[.32,-.28],[.43,-.4]].reverse().map(([r,y])=>new THREE.Vector2(r,y));
    addBatch(new THREE.LatheGeometry(profile,14),gold,bells,'gold-bells');
    addBatch(new THREE.TorusGeometry(.42,.035,5,14),gold,rims,'bell-rims');
    addBatch(new THREE.SphereGeometry(1,8,6),gold,clappers,'bell-clappers');
    const bow=new THREE.Shape();bow.moveTo(0,0);bow.bezierCurveTo(-1.6,1.3,-1.7,-.6,0,0);bow.bezierCurveTo(1.7,-.6,1.6,1.3,0,0);
    const bowGeo=new THREE.ExtrudeGeometry(bow,{depth:.13,bevelEnabled:false,curveSegments:6});
    const tail=new THREE.Shape();tail.moveTo(-.12,-.05);tail.lineTo(-.18,-1.3);tail.lineTo(-.55,-1.05);tail.lineTo(-.8,-1.3);tail.lineTo(-.5,-.05);tail.closePath();
    const tailA=new THREE.ExtrudeGeometry(tail,{depth:.06,bevelEnabled:false}),tailB=tailA.clone().scale(-1,1,1);
    const ribbon=mergeGeometries([bowGeo,tailA,tailB]);bowGeo.dispose();tailA.dispose();tailB.dispose();
    addBatch(ribbon,velvet,bows,'velvet-bows');
    createGifts(gold,red,ivory);
    createReindeer(gold,red);
    const starMaterial=new THREE.MeshStandardMaterial({color:0xffcb45,emissive:0xffad18,emissiveIntensity:1.15,metalness:.6,roughness:.23,side:THREE.DoubleSide});
    starMaterial.onBeforeCompile=shader=>{
      shader.uniforms.uStarReveal=starRevealUniform;
      shader.fragmentShader='uniform float uStarReveal;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        float starNoise=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(uStarReveal<.999&&starNoise>=uStarReveal)discard;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.82,.45)*uStarReveal*(1.-uStarReveal)*6.;`);
    };
    starMaterial.customProgramCacheKey=()=>'star-reveal-v1';
    addBatch(starGeometry(),starMaterial,[ornament(0,14.05,0,1.8)],'faceted-five-point-star');
    starGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:0xffb52c,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));
    starGlow.position.set(0,14.05,0);starGlow.scale.set(7,7,1);mainGroup.add(starGlow);
}
  function treeSpot(i) {
      const fraction=Math.sin((i+1)*127.1)*43758.5453;
      const l=canopyLayers[i%9],y=l.y+.25+(fraction-Math.floor(fraction))*1.4,r=l.radius*(1-(y-l.y)/l.height)+.6,a=i*2.39996323;
    return new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
  }
    function firSprigGeometry() {
      // Three-dimensional lateral sprays on a curved stem, rather than upright grass cards.
      const v=[];
      v.push(-.025,-.65,0,.025,-.65,0,0,.72,.12);
      v.push(0,-.65,-.025,0,-.65,.025,0,.72,.12);
      for(let i=0;i<11;i++) {
        const y=-.55+i*.112,length=.32*(1-i/14),bend=.09*Math.pow((y+.65)/1.4,2);
        for(let j=0;j<4;j++) {
          const a=j*Math.PI/2+i*.27,dx=Math.cos(a),dz=Math.sin(a);
          const tx=-dz*.032,tz=dx*.032;
          v.push(tx,y,bend+tz,dx*length,y+.12,dz*length+bend,-tx,y+.04,bend-tz);
        }
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;
    }
  function starGeometry() {
    const points=Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.43:1;return [Math.cos(a)*r,Math.sin(a)*r,0];});
    const vertices=[];
    for(const side of [-1,1])for(let i=0;i<10;i++) {
      const a=points[i],b=points[(i+1)%10];vertices.push(0,0,.32*side,...(side===1?a:b),...(side===1?b:a));
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.computeBoundingBox();return g;
  }
  function createParticleTree() {
  // Pure-particle tree in two layers that share one uniform set:
  //  glow  - additive foliage plus a skeleton (double light garland, scalloped tier rims, ribs, spine, trunk, star);
  //  beads - depth-writing solid dots for baubles, bells, bows, candy canes and gifts, so their colours stay readable.
  // Skeleton and gifts never leave. Foliage and ornaments spiral out (top first) into a ground galaxy and an orbit
  // shell, then flow back along the same vortex (bottom first), climbing the skeleton that stayed behind.
  const TAU=Math.PI*2,rand=Math.random;
  const tiers=[{b:-9.8,t:-1.2,R:7.4},{b:-4.8,t:3.9,R:5.95},{b:.3,t:8.4,R:4.45},{b:5,t:12.2,R:2.9}];
  // Plump, slightly bulging tiers with a 9-lobe scalloped skirt: a soft, cute silhouette.
  const tierRadius=(tier,y,a)=>{const u=(y-tier.b)/(tier.t-tier.b);if(u<0||u>1)return 0;return tier.R*Math.pow(1-u,.9)*(1+.12*Math.sin(Math.PI*Math.min(1,u*1.5)))*(1+.045*Math.cos(a*9)*(1-u)*(1-u));};
  const envelope=(y,a)=>tiers.reduce((r,tier)=>Math.max(r,tierRadius(tier,y,a)),0);
  const droop=(depth,u)=>.38*Math.pow(depth,6)*Math.pow(1-u,4);
  const layer=()=>({pos:[],scatter:[],color:[],meta:[],seed:[],size:[],landing:[]});
  const glow=layer(),beads=layer();
  // role: 0 normal, 1 skeleton (brightens when scattered), 2 rib/spine (revealed when scattered), -1 anchor (dims when scattered)
  function add(L,x,y,z,o) {
    const move=o.move??1,delayY=o.delayY??y;
    L.pos.push(x,y,z);L.landing.push(buildLanding(y));L.seed.push(o.seed??rand()*6.28);L.size.push(o.size);L.color.push(o.color[0],o.color[1],o.color[2]);
    const h=THREE.MathUtils.clamp((delayY+12.3)/26,0,1);
    const delay=THREE.MathUtils.clamp(.3*(1-h)+(o.jitter??.08)*rand()+(o.bias??0),0,.4);
    let sr=Math.hypot(x,z),sy=y,da=0,sw=0;
    if(move) {
      const angle=Math.atan2(z,x);
      if(rand()<.58) {
        // Ground galaxy: three logarithmic arms that keep their shape while turning rigidly.
        const arm=Math.floor(rand()*3);sr=8.5+Math.pow(rand(),.75)*22;
        da=arm*TAU/3+Math.log(sr/5)*2.4+(rand()-.5)*(.35+sr*.012)-angle;
        sy=groundY+.2+(rand()-.5)*(.2+sr*.02);sw=.14;
      } else {
        sr=10+rand()*15;sy=-7+Math.pow(rand(),.8)*25;da=rand()*TAU;sw=.07+rand()*.09;
      }
      // Every particle turns the same way by at least 3/4 of a turn: one coherent vortex, never a straight jump.
      da=((da%TAU)+TAU)%TAU+TAU*.75;
    }
    L.scatter.push(sr,sy,da,sw);L.meta.push(delay,move?1:0,o.role??0,o.theme??0);
  }
  // Foliage: surface-weighted needles in the theme colour, frosted tips, a few warm glints and fixed anchors.
  const areas=tiers.map(t=>t.R*Math.hypot(t.R,t.t-t.b)),areaSum=areas.reduce((a,b)=>a+b,0);
  tiers.forEach((tier,k)=>{
    const n=Math.round(30000*areas[k]/areaSum);
    for(let i=0;i<n;i++) {
      const u=1-Math.sqrt(rand()),a=rand()*TAU,y=tier.b+u*(tier.t-tier.b);
      const depth=rand()<.82?.86+rand()*.17:.35+rand()*.5,r=tierRadius(tier,y,a)*depth;
      const snow=depth>.92&&rand()<.11,warm=!snow&&rand()<.06,anchor=rand()<.06;
      add(glow,Math.cos(a)*r,y-droop(depth,u),Math.sin(a)*r,{
        size:snow?.1+rand()*.08:.06+Math.pow(rand(),3)*.13,
        color:snow?[1,1,1]:warm?[1,.82,.55]:depth<.8?[.55,.55,.6]:[1,1,1],theme:snow?.25:warm?.3:.92,
        move:anchor?0:1,role:anchor?-1:0});
    }
    for(let i=0;i<Math.round(110*tier.R);i++) {
      const a=rand()*TAU,r=tier.R*(.35+.62*Math.sqrt(rand()));
      add(glow,Math.cos(a)*r,tier.b-.1-.25*Math.pow(r/tier.R,6),Math.sin(a)*r,{size:.045+rand()*.05,color:[.6,.6,.65],theme:.9});
    }
  });
  // Skeleton: scalloped rims, meridian ribs, spine, cocoa trunk and a snowy ground ring.
  tiers.forEach((tier,k)=>{
    const n=Math.round(150*tier.R);
    for(let i=0;i<n;i++) {
      const a=i/n*TAU,lobe=.5+.5*Math.cos(a*9),r=tier.R*(1+.045*Math.cos(a*9))*1.02;
      add(glow,Math.cos(a)*r,tier.b-.38-.12*lobe,Math.sin(a)*r,{size:.09+rand()*.05,color:[1,1,1],theme:.5,move:0,role:1});
      if(i%2===0)add(glow,Math.cos(a)*r*.93,tier.b-.12,Math.sin(a)*r*.93,{size:.05,color:[1,.9,.75],theme:.4,move:0,role:1});
    }
    for(let m=0;m<8;m++) {
      const a=m*TAU/8+k*.4;
      for(let s=0;s<44;s++) {
        const u=s/43*.96,y=tier.b+u*(tier.t-tier.b),r=tierRadius(tier,y,a);
        add(glow,Math.cos(a)*r,y-droop(1,u),Math.sin(a)*r,{size:.045,color:[1,1,1],theme:.7,move:0,role:2});
      }
    }
  });
  for(let i=0;i<240;i++)add(glow,(rand()-.5)*.06,-9.4+i/239*21.8,(rand()-.5)*.06,{size:.05,color:[1,.92,.75],theme:.3,move:0,role:2});
  for(let i=0;i<700;i++){const a=rand()*TAU,r=.5+rand()*.25;add(glow,Math.cos(a)*r,groundY+.1+rand()*2.9,Math.sin(a)*r,{size:.06+rand()*.05,color:[.95,.6,.36],move:0,role:1});}
  for(let i=0;i<520;i++){const a=rand()*TAU,r=1.1+Math.sqrt(rand())*2.4;add(glow,Math.cos(a)*r,groundY+.12,Math.sin(a)*r,{size:.05+rand()*.06,color:[.86,.93,1],theme:.1,move:0,role:1});}
  // Double light garland (ice-white + gold) on the same path as the opening ribbon, with coloured bulbs.
  const bulbColors=[[1,.95,.78],[1,.42,.5],[.5,.84,1],[1,.78,.32]];
  for(const [count,color,theme,phase,scale] of [[3300,[.88,.94,1],.18,0,1],[2600,[1,.76,.34],0,Math.PI,.965]]) {
    const spacing=Math.round(count/95);
    for(let i=0;i<count;i++) {
      const t=i/(count-1),a=t*TAU*8.4+phase,y=-10.8+t*24.2,r=(8.5*Math.pow(1-t,.92)+.18)*scale,bulb=i%spacing===0,j=bulb?0:.06;
      add(glow,Math.cos(a)*r+(rand()-.5)*j,y+(rand()-.5)*j,Math.sin(a)*r+(rand()-.5)*j,{
        size:bulb?.3:.08+rand()*.07,color:bulb?bulbColors[(i/spacing)%4]:color,theme:bulb?0:theme,move:0,role:1});
    }
  }
  // Faceted five-point star with a bright outline and a soft core halo.
  const starY=13.35,tips=Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.45:1.08;return [Math.cos(a)*r,Math.sin(a)*r];});
  for(let i=0;i<1500;i++) {
    const k=Math.floor(rand()*10),A=tips[k],B=tips[(k+1)%10],side=rand()<.5?-1:1;let s=rand(),t=rand();if(s+t>1){s=1-s;t=1-t;}
    add(glow,A[0]*s+B[0]*t,starY+A[1]*s+B[1]*t,side*.3*(1-s-t),{size:.07+rand()*.07,color:[1,.84,.42],move:0,role:1});
  }
  for(let i=0;i<520;i++) {
    const k=i%10,A=tips[k],B=tips[(k+1)%10],s=rand();
    add(glow,A[0]+(B[0]-A[0])*s,starY+A[1]+(B[1]-A[1])*s,(rand()-.5)*.05,{size:.1+rand()*.08,color:[1,.95,.72],move:0,role:1});
  }
  for(const size of [2.2,1.1,.7])add(glow,.001,starY,0,{size,color:[1,.78,.38],move:0,role:1,seed:.5});
  // Ornament beads, placed in a local frame (tangent, up, outward normal) on the tree surface.
  const frame=(y,a,r)=>{const c=Math.cos(a),s=Math.sin(a);return {x:c*r,y,z:s*r,c,s};};
  const bead=(f,lx,ly,lz,size,color)=>add(beads,f.x-f.s*lx+f.c*lz,f.y+ly,f.z+f.c*lx+f.s*lz,{size,color,delayY:f.y,jitter:.03,bias:-.06});
  const baubleColors=[[1,.16,.24],[1,.74,.2],[.4,.74,1],[.95,.96,1],[.25,.85,.5],[1,.45,.7]];
  for(let i=0;i<36;i++) {
    const y=-8.4+(i+.5)/36*18.2+(rand()-.5)*.6,a=i*2.39996+.4,rb=.32+.13*(1-(y+9)/20)*rand();
    const f=frame(y,a,envelope(y,a)+rb*.6),color=baubleColors[i%6],n=Math.round(780*rb*rb);
    for(let j=0;j<n;j++){const v=1-2*(j+.5)/n,ring=Math.sqrt(1-v*v),ph=j*2.39996;bead(f,Math.cos(ph)*ring*rb,v*rb,Math.sin(ph)*ring*rb,.115,color);}
    for(let j=0;j<6;j++)bead(f,(rand()-.5)*.08,rb+.03+j*.012,(rand()-.5)*.08,.075,[1,.82,.4]);
  }
  const bell=f=>{
    for(let j=0;j<120;j++){const v=Math.pow(rand(),.75),ph=rand()*TAU,r=.1+.3*Math.pow(v,1.5)+.07*THREE.MathUtils.smoothstep(v,.82,1);bead(f,Math.cos(ph)*r,-.2-v*.7,Math.sin(ph)*r,.095,[1,.78,.26]);}
    for(let j=0;j<24;j++){const ph=j/24*TAU;bead(f,Math.cos(ph)*.48,-.9,Math.sin(ph)*.48,.09,[1,.92,.6]);}
    for(let j=0;j<5;j++)bead(f,(rand()-.5)*.06,-.98-j*.02,(rand()-.5)*.06,.1,[.95,.25,.28]);
    for(let j=0;j<10;j++){const ph=j/10*TAU;bead(f,Math.cos(ph)*.07,-.1+Math.sin(ph)*.08,0,.06,[1,.9,.55]);}
  };
  const bow=(f,color,knot)=>{
    for(const side of [-1,1]) {
      const c=Math.cos(side*.3),s=Math.sin(side*.3);
      for(let j=0;j<56;j++){const rr=Math.sqrt(.25+.75*rand()),ph=rand()*TAU,ex=.28*rr*Math.cos(ph),ey=.17*rr*Math.sin(ph);bead(f,side*.27+ex*c-ey*s,.05+ex*s+ey*c,.05+.05*(1-rr),.085,color);}
      for(let j=0;j<26;j++){const t=rand();bead(f,side*(.05+.2*t)+(rand()-.5)*.1,-.06-.45*t,.03,.08,color);}
    }
    for(let j=0;j<14;j++){const ph=rand()*TAU,r=Math.sqrt(rand())*.09;bead(f,Math.cos(ph)*r,Math.sin(ph)*r,.11,.09,knot);}
  };
  const cane=f=>{
    // Hook over the rim, then a straight shaft; candy stripes spiral around the tube.
    const path=[];
    for(let i=0;i<=10;i++){const ang=i/10*Math.PI;path.push([.13+Math.cos(ang)*.13,Math.sin(ang)*.13,Math.cos(ang),Math.sin(ang)]);}
    for(let i=1;i<=18;i++)path.push([0,-i/18*.8,-1,0]);
    path.forEach(([px,py,nx,ny],i)=>{for(let k=0;k<6;k++){const ph=k/6*TAU,red=((i/path.length)*6+k/6)%1<.5;bead(f,px+nx*Math.cos(ph)*.05,py+ny*Math.cos(ph)*.05,Math.sin(ph)*.05,.075,red?[.95,.12,.2]:[1,1,1]);}});
  };
  // Rim decorations sit on scallop peaks: a red bow with a hanging gold bell, alternating with candy canes.
  tiers.forEach((tier,k)=>{
    const count=[6,5,4,3][k],rim=tier.R*1.045*1.02,y=tier.b-.5;
    for(let j=0;j<count;j++) {
      const a=Math.round((j/count*TAU+k*.55)/(TAU/9))*(TAU/9);
      if(j%2===0){bow(frame(y,a,rim+.3),[.95,.14,.3],[.75,.08,.2]);bell(frame(y-.15,a,rim+.38));}
      else cane(frame(y+.05,a,rim+.32));
    }
  });
  // Wrapped gifts with cross ribbons and little top bows; they stay under the skeleton while the tree scatters.
  const gifts=[[.35,6.2,1.9,1.5,1.7,[.95,.2,.3],[1,.84,.4]],[1.5,7.4,1.4,1.1,1.4,[.98,.94,.84],[.95,.2,.32]],[2.5,5.6,1.7,1.7,1.6,[.45,.72,1],[1,1,1]],
    [3.5,7.6,1.3,.95,1.3,[1,.55,.75],[1,.95,.75]],[4.5,6.1,2,1.2,1.8,[.35,.82,.55],[1,.84,.4]],[5.5,7.9,1.2,1.3,1.2,[1,.76,.3],[.95,.2,.32]]];
  for(const [angle,dist,w,h,d,boxColor,ribbonColor] of gifts) {
    const cx=Math.cos(angle)*dist,cz=Math.sin(angle)*dist,cy=groundY+h/2,yaw=angle+.4,c=Math.cos(yaw),s=Math.sin(yaw),bw=.13;
    const put=(lx,ly,lz,size,color)=>add(beads,cx+lx*c+lz*s,cy+ly,cz-lx*s+lz*c,{size,color,move:0});
    const total=2*d*h+2*w*h+w*d,n=Math.round(total*42);
    for(let i=0;i<n;i++) {
      let pick=rand()*total,lx=(rand()-.5)*w,ly=(rand()-.5)*h,lz=(rand()-.5)*d,ribbon;
      if((pick-=2*d*h)<0){lx=(pick<-d*h?-.5:.5)*w;ribbon=Math.abs(lz)<bw;}
      else if((pick-=2*w*h)<0){lz=(pick<-w*h?-.5:.5)*d;ribbon=Math.abs(lx)<bw;}
      else{ly=h/2;ribbon=Math.abs(lx)<bw||Math.abs(lz)<bw;}
      put(lx,ly,lz,.12,ribbon?ribbonColor:boxColor);
    }
    for(const side of [-1,1])for(let j=0;j<34;j++){const ph=j/34*TAU;put(side*(.2+.18*Math.cos(ph)),h/2+.15+.13*Math.sin(ph),.06*Math.sin(ph*2),.1,ribbonColor);}
    for(let j=0;j<8;j++)put((rand()-.5)*.12,h/2+.06,(rand()-.5)*.12,.11,ribbonColor);
  }
  const uniforms={uTime:{value:0},uProgress:{value:0},uVisibility:{value:0},uBuild:{value:buildUniform.value},uOrbit:{value:0},uOrbitBase:{value:0},uGather:{value:0},uFront:{value:-20},uColor:{value:ribbonBaseColor.clone()},
    uProjection:{value:window.innerHeight*.5/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))},uPixelRatio:{value:renderer.getPixelRatio()}};
  // Per-particle staggered progress; cylindrical interpolation turns every path into a rising/landing spiral.
  const vertexShader=`attribute vec4 aScatter;attribute vec3 aColor;attribute vec4 aMeta;attribute float aSeed;attribute float aSize;attribute float aLanding;
    uniform float uTime;uniform float uProgress;uniform float uVisibility;uniform float uBuild;uniform float uOrbit;uniform float uOrbitBase;uniform float uGather;uniform float uFront;uniform float uProjection;uniform float uPixelRatio;uniform vec3 uColor;
    varying vec3 vColor;varying float vAlpha;varying float vSeed;
    void main(){
      float grow=smoothstep(aLanding,aLanding+.14,uBuild);
      float e=aMeta.y*smoothstep(aMeta.x,aMeta.x+.6,uProgress);
      float k=e*e*(3.-2.*e),arc=sin(3.14159265*e);
      vec3 h=position;float rh=length(h.xz);float ah=rh>1e-4?atan(h.z,h.x):0.;
      float orbit=mod(uOrbitBase*aScatter.w,6.2831853)+(uOrbit-uOrbitBase)*aScatter.w;
      // While gathering, paths swirl an extra half turn and pinch inward: a rising funnel instead of a straight pull.
      float a=ah+(aScatter.z+orbit)*k+uGather*arc*(1.4+fract(aSeed*2.3)*1.6);
      float r=mix(rh,aScatter.x,k)+arc*mix(.6+fract(aSeed*1.7)*1.8,-.28*mix(rh,aScatter.x,k),uGather);
      vec3 p=vec3(cos(a)*r,mix(h.y,aScatter.y,k)+arc*(1.+fract(aSeed*3.7)*2.4)*(1.+uGather*.8),sin(a)*r);
      p+=vec3(sin(aSeed*5.+uTime*1.1),cos(aSeed*7.+uTime*.9),sin(aSeed*3.+uTime*1.3))*(.012+.07*k);
      p.y+=(1.-grow)*1.4;
    vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
    float twinkle=.55+.45*pow(.5+.5*sin(uTime*(1.5+fract(aSeed*7.3)*1.6)+aSeed*11.),5.);
    float g=aMeta.z;
    float emphasis=g>1.5?.25+1.5*uProgress:(g>.5?1.+1.3*uProgress:(g<-.5?1.-.5*uProgress:1.));
    #ifdef SOLID
    twinkle=1.;
    #endif
    // Fusion front: a band of warm light climbing the tree, leaving a fading afterglow on what has landed.
    float d=h.y-uFront,band=uGather*exp(-d*d*.7),trail=uGather*(1.-step(0.,d))*exp(d*.45)*.45;
    float flight=uGather*arc*.6;
    gl_PointSize=clamp(aSize*uProjection*uPixelRatio/max(1.,-view.z)*(.8+twinkle*.3)*(1.+.4*arc)*(1.+.45*uProgress*step(.5,g))*(1.+band*.9),1.,MAX_SIZE);
    float lum=dot(aColor,vec3(.299,.587,.114));
    vColor=mix(mix(aColor,uColor*(.45+.75*lum),aMeta.w),vec3(1.,.93,.78),clamp(band*.65,0.,.65));
    // Resting tree is lifted brighter; the open galaxy stays at its former level.
    float rest=g<.5?mix(1.4,1.,uProgress):1.;
    #ifdef SOLID
    vColor*=1.+band*.6;band*=.25;trail=0.;
    #endif
        vAlpha=uVisibility*grow*twinkle*emphasis*rest*(1.+band*2.4+trail+flight);vSeed=aSeed;}`;
    const glowFragment=`varying vec3 vColor;varying float vAlpha;varying float vSeed;
      void main(){vec2 q=gl_PointCoord-.5;float r2=dot(q,q);if(r2>.25)discard;
        float core=exp(-r2*58.),halo=exp(-r2*13.)*.32;
        float flare=exp(-min(abs(q.x),abs(q.y))*70.)*exp(-sqrt(r2)*5.)*step(.93,fract(vSeed*17.17));
        float alpha=(core+halo+flare*.4)*(1.-smoothstep(.17,.25,r2))*vAlpha;
        if(alpha<.008)discard;
        gl_FragColor=vec4(vColor*(.72+core*1.25),min(alpha*.85,1.));}`;
    const beadFragment=`varying vec3 vColor;varying float vAlpha;varying float vSeed;
      void main(){vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.48||vAlpha<.02)discard;
        vec2 l=q-vec2(-.14,-.16);float spec=exp(-dot(l,l)*70.);
        float shade=.62+.38*(1.-smoothstep(0.,.55,length(q-vec2(-.08,-.1))));
        gl_FragColor=vec4(vColor*(shade*1.2+.12)*(1.-smoothstep(.36,.48,r)*.3)+spec*.6,min(vAlpha,1.));}`;
    function points(L,solid) {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(L.pos,3));
      g.setAttribute('aScatter',new THREE.Float32BufferAttribute(L.scatter,4));
      g.setAttribute('aColor',new THREE.Float32BufferAttribute(L.color,3));
      g.setAttribute('aMeta',new THREE.Float32BufferAttribute(L.meta,4));
      g.setAttribute('aSeed',new THREE.Float32BufferAttribute(L.seed,1));
      g.setAttribute('aSize',new THREE.Float32BufferAttribute(L.size,1));
      g.setAttribute('aLanding',new THREE.Float32BufferAttribute(L.landing,1));
      const p=new THREE.Points(g,new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader:solid?beadFragment:glowFragment,
        defines:solid?{SOLID:'',MAX_SIZE:'16.'}:{MAX_SIZE:'28.'},transparent:true,depthWrite:solid,toneMapped:false,
        ...(solid?{}:{blending:THREE.AdditiveBlending})}));
      p.frustumCulled=false;return p;
    }
    particleTreePoints=points(glow,false);particleTreePoints.name='pure-particle-christmas-tree';particleTreePoints.renderOrder=3;
    // Beads draw first and write depth, so glow behind an ornament is hidden while glow in front still adds light.
    const ornamentBeads=points(beads,true);ornamentBeads.name='pure-particle-ornaments';ornamentBeads.renderOrder=2;
    particleTreePoints.add(ornamentBeads);mainGroup.add(particleTreePoints);
  }
function createGifts(gold,red,ivory) {
    const boxes=[[],[]],strips=[],loops=[];
    for(let i=0;i<13;i++) {
      const a=i*2.399, r=5.5+(i%3)*1.3,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const w=1.1+(i%3)*.65,h=.9+(i%4)*.43,d=1.2+(i%2)*.55,y=groundY+h/2;
      boxes[i%2].push(ornament(x,y,z,w,h,d));
      strips.push(ornament(x,y,z,w+.035,h+.035,.17),ornament(x,y,z,.17,h+.045,d+.035));
      loops.push(ornament(x-.23,y+h/2+.18,z,.32,.15,.23,Math.PI/2,0,.35),ornament(x+.23,y+h/2+.18,z,.32,.15,.23,Math.PI/2,0,-.35));
    }
    addBatch(new THREE.BoxGeometry(1,1,1),red,boxes[0],'burgundy-gifts');
    addBatch(new THREE.BoxGeometry(1,1,1),ivory,boxes[1],'ivory-gifts');
    addBatch(new THREE.BoxGeometry(1,1,1),gold,strips,'gift-ribbons');
    addBatch(new THREE.TorusGeometry(1,.13,5,16),gold,loops,'gift-bows');
  }
  function createReindeer(gold,red) {
    const fur=[],cream=[],antlers=[],dark=[],scarves=[];
    let parts=fur;
    function ellipsoid(x,y,z,sx,sy,sz,rz=0) { parts.push(new THREE.SphereGeometry(1,14,10).scale(sx,sy,sz).rotateZ(rz).translate(x,y,z)); }
    function limb(a,b,r,end=r*.65) {
      const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),dir=bv.clone().sub(av);
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
      parts.push(new THREE.CylinderGeometry(end,r,dir.length(),8).applyQuaternion(q).translate(...av.add(bv).multiplyScalar(.5).toArray()));
    }
    // Shoulder, hindquarters and bent hocks, rather than a metallic stick silhouette.
    ellipsoid(-.05,1.68,0,1.13,.59,.48);
    ellipsoid(.66,1.72,0,.43,.65,.44);ellipsoid(-.79,1.7,0,.44,.61,.43);
    ellipsoid(.86,2.23,0,.38,.78,.34,-.27);ellipsoid(1.18,2.86,0,.43,.32,.3,.12);
    ellipsoid(1.49,2.73,0,.38,.22,.23,-.14);
    for(const z of [-.3,.3]) {
      ellipsoid(.92,3.07,z,.31,.09,.15,z>0?-.3:.3);
      limb([.65,1.68,z],[.74,.89,z],.15,.08);limb([.74,.89,z],[.7,.14,z],.075,.06);
      limb([-.73,1.68,z],[-.51,.97,z],.22,.1);limb([-.51,.97,z],[-.91,.58,z],.085,.065);limb([-.91,.58,z],[-.83,.14,z],.062,.055);
      ellipsoid(.73,.91,z,.095,.12,.09);ellipsoid(-.88,.6,z,.075,.1,.08);
    }
    ellipsoid(-1.13,1.98,0,.28,.14,.18,-.3);
    parts=cream;
    ellipsoid(.88,2.14,.015,.32,.55,.355,-.3);ellipsoid(.18,1.27,0,.65,.16,.37);
    ellipsoid(-1.17,1.98,0,.2,.09,.185,-.3);
    for(const z of [-.3,.3])ellipsoid(.94,3.085,z,.23,.05,.105);
    parts=dark;
    for(const z of [-.3,.3]) {
      ellipsoid(1.29,2.94,z*.94,.06,.065,.035);
      for(const x of [.7,-.83]) {
        ellipsoid(x+.03,.095,z,.135,.095,.11);
        // Split hoof cleft.
        parts.push(new THREE.BoxGeometry(.015,.12,.23).translate(x+.06,.08,z));
      }
    }
    ellipsoid(1.81,2.7,0,.09,.12,.18);
    parts=antlers;
    for(const z of [-.2,.2]) {
      const a=[.98,3.08,z],b=[.74,3.52,z*1.8],c=[.42,3.9,z*2.9],d=[.32,4.12,z*3.4];
      limb(a,b,.09,.068);limb(b,c,.068,.043);limb(c,d,.043,.016);
      limb([.86,3.35,z*1.4],[1.2,3.61,z*2],.042,.013);
      limb(b,[.95,3.89,z*2.8],.043,.012);
      limb(c,[.1,4.02,z*2.5],.032,.01);
      limb([.55,3.75,z*2.5],[.56,4.13,z*3.6],.032,.01);
    }
    parts=scarves;
    parts.push(new THREE.TorusGeometry(.36,.085,6,16).rotateX(Math.PI/2).rotateZ(-.27).translate(.99,2.48,0));
    parts.push(new THREE.BoxGeometry(.16,.59,.065).rotateZ(-.2).translate(1.08,2.19,.35));
    const placements=[ornament(-10.1,groundY,2,1.35,1.35,1.35,0,-.35),ornament(9.7,groundY,-.4,1.1,1.1,1.1,0,2.65)];
    if(!createReindeer.furTexture)createReindeer.furTexture=canvasTexture((x,s)=>{
      x.fillStyle='#b09c82';x.fillRect(0,0,s,s);
      for(let i=0;i<1500;i++){x.strokeStyle=i%2?'#8e7965':'#c6b59c';x.lineWidth=.7;const a=Math.random()*s,b=Math.random()*s;x.beginPath();x.moveTo(a,b);x.lineTo(a+1,b+3);x.stroke();}
    });
    // The shared fur map is reused across scene resets.
    const materials=[new THREE.MeshStandardMaterial({map:createReindeer.furTexture,color:0x856343,roughness:1}),
      new THREE.MeshStandardMaterial({color:0xc5bda7,roughness:1}),new THREE.MeshStandardMaterial({color:0xa28a63,roughness:.87}),
      new THREE.MeshStandardMaterial({color:0x171310,roughness:.55}),red];
    [fur,cream,antlers,dark,scarves].forEach((list,i)=>{
      const g=mergeGeometries(list);list.forEach(p=>p.dispose());
      const items=placements.map(p=>({...p,p:p.p.clone(),s:p.s.clone(),q:p.q.clone(),away:p.away.clone()}));
      addBatch(g,materials[i],items,['reindeer-fur','reindeer-cream','reindeer-antlers','reindeer-eyes-hooves','reindeer-scarves'][i]);
    });
  }
  function createDreamGifts() {
  const box=new THREE.BoxGeometry(1,1,1),ribbonA=new THREE.BoxGeometry(1.025,1.025,.14),ribbonB=new THREE.BoxGeometry(.14,1.04,1.025);
  const pieces=[box,ribbonA,ribbonB];
  pieces.forEach((g,i)=>{const c=new THREE.Color(i===0?0xab1834:0xffdf90),a=[];for(let j=0;j<g.attributes.position.count;j++)a.push(c.r,c.g,c.b);g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));});
  const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());
  const items=Array.from({length:28},(_,i)=>{
    const a=i*2.399,r=12+Math.sqrt(i/28)*14;
    const d=ornament(Math.cos(a)*5,groundY+1,Math.sin(a)*5,.4+(i%4)*.16);
    d.away.set(Math.cos(a)*r,Math.sin(a)*r,Math.sin(i)*10);return d;
  });
  addBatch(g,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.3,roughness:.35,emissive:0x321511,emissiveIntensity:.3}),items,'dream-gifts');
}
function createDust() {
    createDreamGifts();
    const count=CONFIG.particles.dustCount;
    const homes=[],seeds=[],sizes=[],colors=[];
    for(let i=0;i<count;i++) {
      const p=treeSpot(i+330);p.y+=Math.sin(i*7.13)*.18;
      homes.push(p.x,p.y,p.z);seeds.push(Math.random()*6.28);sizes.push(.025+Math.pow(Math.random(),4)*.14);
      colors.push(...(i%6===0?[1.,.82,.32]:[1.,.66,.12]));
    }
    // Sparse glints share the existing point draw calls; no extra sprites or CPU animation.
    const twinkleShader=`float sparkleHash(float seed){return fract(sin(seed*127.1+31.7)*43758.5453);}
      float sparkleWave(float time,float seed){float h=sparkleHash(seed);return .5+.5*sin(time*(1.1+h*2.1)+seed*11.+sin(time*.37+seed*3.)*.65);}`;
    const sparkleFragment=`varying vec3 vColor; varying float vAlpha; varying float vSeed; varying float vGlint;
      void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float core=exp(-dot(p,p)*65.);float halo=exp(-dot(p,p)*14.)*.22;
      float accent=step(.91,fract(vSeed*17.17));
      float rays=exp(-min(abs(p.x),abs(p.y))*85.)*exp(-r*5.5)*accent;
      float diagonal=exp(-min(abs(p.x-p.y),abs(p.x+p.y))*110.)*exp(-r*7.)*step(.975,fract(vSeed*17.17));
      float a=(core+halo+rays*(.24+vGlint*.85)+diagonal*vGlint*.28)*(1.-smoothstep(.38,.5,r))*vAlpha;
      if(a<.008)discard;vec3 tint=mix(vColor,vec3(1.,.94,.8),accent*vGlint*.3);
      gl_FragColor=vec4(tint*(1.3+core*(1.7+vGlint*.7)),a);}`;
    function geometry(positions,seeds,sizes,colors) {
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));
      g.setAttribute('aSize',new THREE.Float32BufferAttribute(sizes,1));g.setAttribute('aColor',new THREE.Float32BufferAttribute(colors,3));return g;
    }
    const vertex=`attribute float aSeed;attribute float aSize;attribute vec3 aColor;uniform float uTime;uniform float uProjection;uniform float uPixelRatio;
      varying vec3 vColor;varying float vAlpha;varying float vSeed;varying float vGlint;
      ${twinkleShader}
      void main(){float wave=sparkleWave(uTime,aSeed);vGlint=pow(wave,8.);float accent=step(.91,fract(aSeed*17.17));
      vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(aSize*uProjection*uPixelRatio/max(1.,-p.z)*(1.+accent*vGlint*.35),1.5,18.);
      vColor=aColor;vSeed=aSeed;vAlpha=uLight*(.32+.68*pow(wave,3.)+accent*vGlint*.3);}`;
    const uniforms=()=>({uTime:{value:0},uProjection:{value:window.innerHeight*.5/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))},uPixelRatio:{value:renderer.getPixelRatio()}});
    const material=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...uniforms(),uLight:{value:1}},vertexShader:"uniform float uLight;"+vertex,fragmentShader:sparkleFragment});
    dustPoints=new THREE.Points(geometry(homes,seeds,sizes,colors),material());dustPoints.name='tree-fireflies';dustPoints.frustumCulled=false;mainGroup.add(dustPoints);
    // The persistent light ribbon is independent of the expanding dream field.
    const path=[],lampPositions=[],lampSeeds=[],lampSizes=[],lampColors=[];
    for(let i=0;i<=300;i++) {
      const t=i/300,a=t*Math.PI*2*8.4,y=-10.8+t*24.2,r=8.5*Math.pow(1-t,.92)+.18;
      path.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));
    }
    spiralRibbon=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),600,.044,4,false),new THREE.MeshBasicMaterial({color:ribbonBaseColor.clone(),toneMapped:false}));
    spiralRibbon.name='everlasting-light-ribbon';mainGroup.add(spiralRibbon);
    const curve=new THREE.CatmullRomCurve3(path);
    // Warm halo around the gold skeleton: soft additive shell, brightest at its core, with light pulses travelling along it.
    spiralHalo=new THREE.Mesh(new THREE.TubeGeometry(curve,600,.24,6,false),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{uGlow:{value:0},uTime:{value:0},uColor:{value:skeletonGlowBaseColor.clone()}},
      vertexShader:`varying vec3 vN;varying vec3 vV;varying float vU;
        void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vU=uv.x;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uGlow;uniform float uTime;uniform vec3 uColor;varying vec3 vN;varying vec3 vV;varying float vU;
        void main(){float core=pow(abs(dot(normalize(vN),normalize(vV))),2.2);
        float pulse=.72+.28*sin(vU*150.-uTime*4.5)+.35*pow(.5+.5*sin(vU*23.-uTime*1.7),12.);
        float a=uGlow*core*pulse*.5;if(a<.003)discard;
        gl_FragColor=vec4(uColor*(1.1+core*.9),a);}`}));
    spiralHalo.name='skeleton-warm-halo';spiralHalo.frustumCulled=false;spiralHalo.visible=false;spiralHalo.renderOrder=2;mainGroup.add(spiralHalo);
    for(let i=0;i<1100;i++) {
      const p=curve.getPoint(i/1099);lampPositions.push(p.x,p.y,p.z);lampSeeds.push(i*.173);lampSizes.push(i%19===0?.34:i%7===0?.26:.14);lampColors.push(...(i%19===0?[1,.82,.38]:[1,.64,.1]));
    }
    spiralLights=new THREE.Points(geometry(lampPositions,lampSeeds,lampSizes,lampColors),material());spiralLights.frustumCulled=false;mainGroup.add(spiralLights);
    // Opening skeleton: golden stardust spirals in and settles onto the ribbon just as its front arrives.
    const ribbonLengths=curve.getLengths(512);ribbonArc=ribbonLengths.map(l=>l/ribbonLengths[512]);
    const rp=[],ra=[],rf=[],rs=[],rz=[],rc=[];
    for(let i=0;i<2000;i++){
      const t=Math.random(),p=curve.getPoint(t);
      rp.push(p.x+(Math.random()-.5)*.25,p.y+(Math.random()-.5)*.25,p.z+(Math.random()-.5)*.25);ra.push(t);
      rf.push(Math.random(),Math.random(),Math.random()*2,Math.random());rs.push(Math.random()*6.28);
      rz.push(.06+Math.pow(Math.random(),3)*.22);rc.push(...(i%5?[1,.7,.2]:[1,.92,.7]));
    }
    const rg=geometry(rp,rs,rz,rc);rg.setAttribute('aArc',new THREE.Float32BufferAttribute(ra,1));rg.setAttribute('aFly',new THREE.Float32BufferAttribute(rf,4));
    ribbonStream=new THREE.Points(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{...uniforms(),uHead:{value:1},uAmount:{value:1}},fragmentShader:sparkleFragment,
      vertexShader:`attribute float aSeed;attribute float aSize;attribute vec3 aColor;attribute float aArc;attribute vec4 aFly;
        uniform float uTime;uniform float uProjection;uniform float uPixelRatio;uniform float uHead;uniform float uAmount;
        varying vec3 vColor;varying float vAlpha;varying float vSeed;varying float vGlint;
        ${twinkleShader}
        void main(){float lead=.08+aFly.w*.14;float local=clamp(1.-(uHead-aArc)/lead,0.,1.);
        float travel=1.-local*local*(3.-2.*local);float landed=aArc-uHead;
        vec3 q=position;float r=length(q.xz)+travel*(3.+aFly.x*8.);float a=atan(q.z,q.x)-travel*(2.2+aFly.z);
        q=vec3(cos(a)*r,q.y+travel*(aFly.y*7.-1.5),sin(a)*r);
        vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;
        float wave=sparkleWave(uTime,aSeed);vGlint=pow(wave,8.);
        float near=smoothstep(.6,1.,local)*(1.-smoothstep(0.,.05,landed));
        gl_PointSize=clamp(aSize*uProjection*uPixelRatio/max(1.,-p.z)*(1.+near*1.6),1.,20.);
        vColor=aColor;vSeed=aSeed;vAlpha=uAmount*smoothstep(0.,.3,local)*(1.-smoothstep(0.,.07,landed))*(.5+.5*wave)*(1.+near);}`}));
    ribbonStream.name='opening-ribbon-stream';ribbonStream.frustumCulled=false;ribbonStream.visible=false;mainGroup.add(ribbonStream);
    // Opening star: stardust swirls around the crown and condenses into the five-point outline.
    const starBatch=batches.find(b=>b.mesh.name==='faceted-five-point-star'),starVerts=starBatch.mesh.geometry.attributes.position;
    const outline=Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.43:1;return [Math.cos(a)*r,Math.sin(a)*r];});
    const sp=[],sf=[],sseed=[],ssize=[],scol=[];
    for(let i=0;i<760;i++){
      const edge=i%5<3;
      if(edge){const k=i%10,a=outline[k],b=outline[(k+1)%10],s=Math.random();sp.push(a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s,(Math.random()-.5)*.08);}
      else{
        const v=Math.floor(Math.random()*starVerts.count/3)*3;let s=Math.random(),t=Math.random();if(s+t>1){s=1-s;t=1-t;}
        const p=new THREE.Vector3().fromBufferAttribute(starVerts,v).multiplyScalar(1-s-t).add(new THREE.Vector3().fromBufferAttribute(starVerts,v+1).multiplyScalar(s)).add(new THREE.Vector3().fromBufferAttribute(starVerts,v+2).multiplyScalar(t));
        sp.push(p.x,p.y,p.z);
      }
      sf.push(3+Math.random()*7,Math.random()*6.28,(Math.random()-.5)*7,Math.random());sseed.push(Math.random()*6.28);
      ssize.push(edge?.1+Math.random()*.08:.06+Math.random()*.06);scol.push(...(i%4?[1,.8,.4]:[1,.95,.8]));
    }
    const sg=geometry(sp,sseed,ssize,scol);sg.setAttribute('aFly',new THREE.Float32BufferAttribute(sf,4));
    const starItem=starBatch.items[0];
    starParticles=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{...uniforms(),uForm:{value:0},uYaw:{value:0},uFade:{value:1},uScale:{value:starItem.s.x},uCenter:{value:starItem.p.clone()}},fragmentShader:sparkleFragment,
      vertexShader:`attribute float aSeed;attribute float aSize;attribute vec3 aColor;attribute vec4 aFly;
        uniform float uTime;uniform float uProjection;uniform float uPixelRatio;uniform float uForm;uniform float uYaw;uniform float uFade;uniform float uScale;uniform vec3 uCenter;
        varying vec3 vColor;varying float vAlpha;varying float vSeed;varying float vGlint;
        ${twinkleShader}
        void main(){float delay=aFly.w*.35;float local=clamp((uForm-delay)/(1.-delay),0.,1.);float e=local*local*(3.-2.*local);
        float c=cos(uYaw),s=sin(uYaw);vec3 t=position*uScale;t=vec3(t.x*c+t.z*s,t.y,-t.x*s+t.z*c);
        float ang=aFly.y+uTime*1.4+(1.-e)*9.42;vec3 swirl=vec3(cos(ang)*aFly.x,aFly.z,sin(ang)*aFly.x);
        vec4 p=modelViewMatrix*vec4(uCenter+mix(swirl,t,e),1.);gl_Position=projectionMatrix*p;
        float wave=sparkleWave(uTime,aSeed);vGlint=pow(wave,8.);
        gl_PointSize=clamp(aSize*uProjection*uPixelRatio/max(1.,-p.z)*(1.+(1.-e)*.6),1.,18.);
        vColor=aColor;vSeed=aSeed;vAlpha=uFade*(.4+.6*wave)*(.45+.55*e)*1.4;}`}));
    starParticles.name='opening-star-dust';starParticles.frustumCulled=false;starParticles.visible=false;mainGroup.add(starParticles);
    // Fireworks beside the tree near the end of the build. Fully GPU-driven from one clock uniform.
    fireworkStarts=[0,.35,1,1.3,1.9,2.2,2.7,3.05];
    const palette=[[1,.78,.36],[1,.36,.42],[.6,.85,1],[1,.95,.8],[.85,.6,1],[.55,1,.7],[1,.6,.25],[.7,.95,1]];
    const fp=[],fb=[],fs=[],fm=[],fseed=[],fsize=[],fcol=[];
    for(let b=0;b<8;b++){
      const side=b%2?1:-1,y=6+Math.random()*8,z=-3+Math.random()*4,jitter=Math.random()*2-1,radius=5.5+Math.random()*2.5;
      for(let i=0;i<250;i++){
        const rocket=i<26,u=Math.random()*2-1,th=Math.random()*Math.PI*2,k=Math.sqrt(1-u*u),speed=rocket?0:radius*(.8+Math.random()*.25);
        fp.push(0,0,0);fb.push(side,y,z,fireworkStarts[b]);fs.push(Math.cos(th)*k*speed,u*speed,Math.sin(th)*k*speed,jitter);fm.push(b,rocket?0:1);
        fseed.push(rocket?i/26:Math.random()*6.28);fsize.push(rocket?.26*(1-i/30):.13+Math.random()*.17);fcol.push(...(rocket?[1,.85,.55]:i%3?palette[b]:palette[(b+3)%8]));
      }
    }
    const fg=geometry(fp,fseed,fsize,fcol);fg.setAttribute('aBurst',new THREE.Float32BufferAttribute(fb,4));fg.setAttribute('aSpark',new THREE.Float32BufferAttribute(fs,4));fg.setAttribute('aMeta',new THREE.Float32BufferAttribute(fm,2));
    fireworkPoints=new THREE.Points(fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{...uniforms(),uClock:{value:99},uCount:{value:buildDefaults.fireworks},uGround:{value:groundY},uSides:{value:new THREE.Vector2(-8,17)}},fragmentShader:sparkleFragment,
      vertexShader:`attribute float aSeed;attribute float aSize;attribute vec3 aColor;attribute vec4 aBurst;attribute vec4 aSpark;attribute vec2 aMeta;
        uniform float uTime;uniform float uProjection;uniform float uPixelRatio;uniform float uClock;uniform float uCount;uniform float uGround;uniform vec2 uSides;
        varying vec3 vColor;varying float vAlpha;varying float vSeed;varying float vGlint;
        ${twinkleShader}
        void main(){float age=uClock-aBurst.w;float rise=.8;
        vec3 top=vec3((aBurst.x<0.?uSides.x:uSides.y)+aSpark.w*2.2,aBurst.y,aBurst.z);
        vec3 base=vec3(top.x-aBurst.x*1.5,uGround,aBurst.z);
        vec3 pos=top;float alpha=0.;float grow=1.;
        if(aMeta.y<.5){float lag=aSeed*.18;float k=clamp((age-lag)/rise,0.,1.);pos=mix(base,top,1.-pow(1.-k,2.2));pos.x+=sin(age*13.+aSeed*6.)*.05;
          alpha=(1.-aSeed*.8)*step(lag,age)*(1.-step(1.,k));}
        else{float s=age-rise;if(s>0.){pos=top+aSpark.xyz*(1.-exp(-2.2*s))/2.2*1.9;pos.y-=.75*s*s;
          float f=clamp(s/(1.8+fract(aSeed*7.13)*.8),0.,1.);float flicker=f>.55?.55+.45*sin(s*24.+aSeed*40.):1.;
          alpha=pow(1.-f,1.4)*flicker;grow=1.+2.2*exp(-s*7.);}}
        alpha*=step(aMeta.x+.5,uCount);
        vec4 p=modelViewMatrix*vec4(pos,1.);gl_Position=projectionMatrix*p;
        float wave=sparkleWave(uTime,aSeed);vGlint=pow(wave,8.);
        gl_PointSize=clamp(aSize*grow*uProjection*uPixelRatio/max(1.,-p.z),1.,24.);
        vColor=aColor;vSeed=aSeed;vAlpha=alpha*2.2;}`}));
    fireworkPoints.name='opening-fireworks';fireworkPoints.frustumCulled=false;fireworkPoints.visible=false;scene.add(fireworkPoints);
    const n=Math.min(18000,Math.max(7000,count*4)),orbit=[],positions=[],ss=[],sz=[],cc=[];
    const branches=batches.find(b=>b.mesh.name==='fir-needles');
    const vertices=branches.mesh.geometry.attributes.position;
    for(let i=0;i<n;i++) {
      // The galaxy is made from the actual branch geometry, not an unrelated cone of points.
      const branch=branches.items[i%branches.items.length];
      const vertex=Math.floor(Math.random()*vertices.count/3)*3;
      const a0=new THREE.Vector3().fromBufferAttribute(vertices,vertex);
      const b0=new THREE.Vector3().fromBufferAttribute(vertices,vertex+1);
      const c0=new THREE.Vector3().fromBufferAttribute(vertices,vertex+2);
      let s=Math.random(),t=Math.random();if(s+t>1){s=1-s;t=1-t;}
      const p=a0.multiplyScalar(1-s-t).add(b0.multiplyScalar(s)).add(c0.multiplyScalar(t));
      p.multiply(branch.s).applyQuaternion(branch.q).add(branch.p);positions.push(p.x,p.y,p.z);
      const r=.08+Math.sqrt(Math.random())*.96;
      const a=(i%4)*Math.PI*.5+r*6.8,offset=Math.random()*2-1;
      orbit.push(r,a,Math.random()*2-1,offset);ss.push(Math.random()*6.28);
      const sparkleSeed=ss[ss.length-1]*17.17,accent=sparkleSeed-Math.floor(sparkleSeed);
      sz.push(accent>.91?.19+Math.random()*.17:.045+Math.pow(Math.random(),5)*.26);
      cc.push(...(i%11<6?[1,.83,.55]:i%11<9?[.59,.84,1.]:[.91,.63,1.]));
    }
    const g=geometry(positions,ss,sz,cc);g.setAttribute('aOrbit',new THREE.Float32BufferAttribute(orbit,4));
    const u={...uniforms(),uBuild:buildUniform,uBuildSwirl:{value:buildDefaults.swirl},uDream:{value:0},uLeaf:{value:1},uReturn:returnUniform,uReturning:returnFlag,uLeafStart:returnLeafStart,uReturnFrom:{value:1},uBurst:{value:0},uOrbit:{value:0},uRadius:{value:22},uBrightness:{value:1},uRandomness:{value:galaxySettings.randomness},uTilt:{value:galaxySettings.tilt},uRoll:{value:galaxySettings.roll},uThickness:{value:galaxySettings.thickness},uDepthScale:{value:galaxySettings.depth}};
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,fragmentShader:sparkleFragment,
      vertexShader:`attribute float aSeed;attribute float aSize;attribute vec3 aColor;attribute vec4 aOrbit;
        uniform float uTime;uniform float uDream;uniform float uLeaf;uniform float uBurst;uniform float uOrbit;uniform float uProjection;uniform float uPixelRatio;uniform float uRadius;uniform float uBrightness;
        uniform float uRandomness;uniform float uTilt;uniform float uRoll;uniform float uThickness;uniform float uDepthScale;
        uniform float uReturn;uniform float uReturning;uniform float uReturnFrom;uniform float uLeafStart;uniform float uBuild;uniform float uBuildSwirl;
        varying vec3 vColor;varying float vAlpha;varying float vSeed;varying float vGlint;
        ${twinkleShader}
        void main(){float a=aOrbit.y+aOrbit.w*.325*uRandomness+uOrbit*(.095/(.35+aOrbit.x));float r=aOrbit.x;
        if(uBuild<.999)a+=uTime*.08/(.35+r);
        vec4 home=modelViewMatrix*vec4(position,1.);
        // Four spiral arms revolve through X/Z around the tree, with a thick,
        // warped vertical cross-section. Fixed tilt reveals depth even head-on.
        float thickness=uRadius*(.16+.22*r)*uThickness;
        vec3 orbitPosition=vec3(cos(a)*r*uRadius,
          aOrbit.z*thickness+sin(a*2.+r*4.)*uRadius*.09*uThickness,
          sin(a)*r*uRadius);
        float cy=cos(uTilt),sy=sin(uTilt);
        orbitPosition.yz=mat2(cy,sy,-sy,cy)*orbitPosition.yz;
        float cz=cos(uRoll),sz=sin(uRoll);
        orbitPosition.xy=mat2(cz,sz,-sz,cz)*orbitPosition.xy;
        orbitPosition.z*=uDepthScale;
        orbitPosition.y+=1.+sin(uTime*.15+aSeed)*.3;
        vec4 away=modelViewMatrix*vec4(orbitPosition,1.);
        float travel=uDream;
        float arrival=.76+.18*clamp((position.y+12.3)/28.,0.,1.);
        float leaf=uLeaf;
        if(uReturning>.5){float local=clamp(uReturn/arrival,0.,1.);
          // Linear local travel with a short zero-velocity landing, not another full easing.
          travel=uReturnFrom*(1.-local)*(1.-smoothstep(.9,1.,local));
          float turn=travel*6.2831853;float c=cos(turn),s=sin(turn);
          vec3 spinningHome=vec3(position.x*c-position.z*s,position.y,position.x*s+position.z*c);
          home=modelViewMatrix*vec4(spinningHome,1.);
          leaf=max(uLeafStart,smoothstep(arrival,arrival+.045,uReturn));}
        if(uBuild<.999){
          // Opening build: stardust spirals in and lands top-down, fading as needles fuse.
          float land=.1+.62*(1.-clamp((position.y+12.3)/28.,0.,1.));
          float depart=max(0.,land-.34);
          float local=clamp((uBuild-depart)/(land-depart),0.,1.);
          travel=1.-local*local*(3.-2.*local);
          float turn=travel*6.2831853*uBuildSwirl;float c=cos(turn),s=sin(turn);
          home=modelViewMatrix*vec4(position.x*c-position.z*s,position.y,position.x*s+position.z*c,1.);
          leaf=smoothstep(land-.02,land+.14,uBuild);}
        vec4 p=mix(home,away,travel);
        // Radial impulse overshoots briefly, then settles into the original four-arm galaxy.
        float impulse=sin(travel*3.14159265)*(1.-travel)*.38*uBurst;
        p.xyz+=(away.xyz-home.xyz)*impulse;
      gl_Position=projectionMatrix*p;
      float wave=sparkleWave(uTime,aSeed);vGlint=pow(wave,8.);float accent=step(.91,fract(aSeed*17.17));
      gl_PointSize=clamp(aSize*uProjection*uPixelRatio/max(1.,-p.z)*(1.+uDream*.3)*(1.+accent*vGlint*.35),1.,20.);
      vColor=aColor;vSeed=aSeed;vAlpha=(1.-leaf)*uBrightness*(.3+.7*pow(wave,2.)+accent*vGlint*.38)*(1.+impulse*.8);}`});
  galaxyPoints=new THREE.Points(g,m);galaxyPoints.name='dream-galaxy';galaxyPoints.frustumCulled=false;mainGroup.add(galaxyPoints);
}

const skeletonGlowBaseColor=new THREE.Color(1,.76,.3);
let reducedMotion=false;
let models, sunlight, active=-1, turn=0, tilt=0, returnDelay=0, facing=0;
const smooth=THREE.MathUtils.smoothstep;
const startPosition=new THREE.Vector3(0,14,26), startTarget=new THREE.Vector3(0,12,0);
const anchors=[new THREE.Vector3(5.7,-10.9,9.6),new THREE.Vector3(-2.3,4.45,4.4),new THREE.Vector3(4,-2.3,5.75)];
const sizes=[3.8,2.65,3.05];
const focus=new THREE.Vector3(), world=new THREE.Vector3();
const hits=anchors.map(()=>({x:0,y:0,width:0,visible:false}));
const fov=Math.tan(21*Math.PI/180);

function resize(){
  firstFrame=true;
  camera.aspect=innerWidth/innerHeight;
  const tall=camera.aspect<1.06;
  const view=tall?Math.max(innerHeight<635?61:57,23/camera.aspect):innerHeight<490?47:43;
  const x=tall?0:-view*camera.aspect*.145;
  const y=tall?1.95:innerHeight<490?-1.5:.25;
  openingShot.endPosition.set(x,y+2,view/(2*fov));
  openingShot.endTarget.set(x,y,0);
  restingScene.root.position.set(tall?-10.8:-17.2,groundY,tall?-22:-8);
  restingScene.root.scale.setScalar(tall?.82:1.26);
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  composer.setSize(innerWidth,innerHeight);
  fitSkyBackdrop();
  for(const p of [snowPoints,dustPoints,spiralLights,galaxyPoints,ribbonStream,starParticles,fireworkPoints])
    p.material.uniforms.uProjection.value=innerHeight*.5/fov;
  fireFireworks();
}

function moveOrnaments(t,age,reduced,dt){
  const tall=camera.aspect<1.06;
  const depth=18, span=depth*2*fov;
  const u=active<0?0:reduced?1:smooth(age,0,.65);
  const sunshine=active===1&&!reduced?smooth(age,1,2)*(1-smooth(age,3.4,4.5)):0;
  sunlight.intensity=sunshine*120;
  models.update(elapsed,active,Math.max(0,age-.35),reduced);
  for(let i=0;i<3;i++){
    const obj=models.objects[i], h=hits[i];
    const k=i===active?u:0;
    world.copy(anchors[i]);
    if(i)world.applyMatrix4(mainGroup.matrixWorld);
    const scale=sizes[i]*(tall?1.14:1);
    if(!i)world.y=groundY+.37*scale;
    const show=smooth(t,CONFIG.time.lit-(i===0?1.35:i===1?5:3.5),CONFIG.time.lit);
    obj.visible=show>0&&treeBlend>.05;
    if(!k)obj.visible=obj.visible&&holidayFlight.state==='idle'&&options.view==='tree';
    obj.position.copy(world);
    if(k){
      focus.set(tall?0:-span*camera.aspect*.268,span*(tall?.255:.235),-depth).applyMatrix4(camera.matrixWorld);
      obj.position.lerp(focus,k);
    }
    const focusSize=span*Math.min(tall?.212:.218,camera.aspect*.42);
    const length=THREE.MathUtils.lerp(scale*show,focusSize,k);
    obj.scale.setScalar(length*treeBlend);
    obj.quaternion.copy(camera.quaternion);
    tempV.copy(obj.position).applyMatrix4(camera.matrixWorldInverse);
    h.width=length*innerHeight/(-tempV.z*2*fov);
    tempV.applyMatrix4(camera.projectionMatrix);
    h.x=(tempV.x+1)*.5*innerWidth;
    h.y=(1-tempV.y)*.5*innerHeight;
    h.visible=treeBlend>.93&&(!i||world.z>1.5);
  }
}

let memories, rain, fireLight, windows, cabinFlash=0, burstAge=99, twinkleTime=0, wishGlow=0, collected=0;
const wishStars=[];
const shots={
  valley:[[8,18,77],[-4,2,-20]],
  ridge:[[-62,28,7],[10,2,-78]],
  cabin:[[-25,-6,-31],[-32,valleyHeight(-32,-48)+2,-48]],
  summit:[[18,24,-40],[-18,27,-156]]
};

function project(object){
  object.getWorldPosition(tempV).project(camera);
  return {x:(tempV.x+1)*innerWidth*.5,y:(1-tempV.y)*innerHeight*.5};
}

function updateHolidayCinematic(dt){

  const r=restingScene;

  {
    holidayFlight.age+=dt;
    const progress=THREE.MathUtils.clamp(holidayFlight.age/holidayFlight.duration,0,1);
    const eased=THREE.MathUtils.smoothstep(progress,0,1);
    holidayFlight.curve.getPointAt(eased,r.flightGroup.position);
    holidayFlight.curve.getTangentAt(eased,holidayFlight.pathTangent);
    const gallopPhase=elapsed*15.5;
    r.flightGroup.position.y+=Math.sin(elapsed*8)*.16*(1-progress);
    r.flightGroup.rotation.y=Math.atan2(-holidayFlight.pathTangent.z,holidayFlight.pathTangent.x);
    r.flightGroup.rotation.x=-Math.atan2(holidayFlight.pathTangent.y,Math.hypot(holidayFlight.pathTangent.x,holidayFlight.pathTangent.z))*.38+Math.sin(gallopPhase+.55)*.026*Math.sin(Math.PI*progress);
    r.flightGroup.rotation.z=Math.sin(progress*Math.PI*2)*.105*(1-progress)+Math.sin(gallopPhase)*.016;
    r.contact.material.opacity=.28*(1-THREE.MathUtils.smoothstep(progress,0,.16));
    r.trailLight.intensity=27+7*Math.sin(elapsed*7);
    r.flightGroup.updateMatrixWorld(true);
    r.flightGroup.getWorldPosition(holidayFlight.worldPosition);
    // One continuous orbit: a high reveal gives way to a low hero shot, then opens into the tree-and-sleigh finale.
    const rigT=THREE.MathUtils.smoothstep(progress,.025,.9);
    holidayFlight.cameraRig.getPoint(rigT,holidayFlight.cameraLocalOffset);
    holidayFlight.lookRig.getPoint(rigT,holidayFlight.cameraLocalTarget);
    holidayFlight.cameraLocalOffset.multiplyScalar(THREE.MathUtils.clamp(1.32/camera.aspect,1,1.9));
    holidayFlight.yawQuaternion.setFromAxisAngle(r.flightGroup.up,r.flightGroup.rotation.y);
    holidayFlight.cameraPosition.copy(holidayFlight.cameraLocalOffset).add(holidayFlight.worldPosition);
    holidayFlight.cameraTarget.copy(holidayFlight.cameraLocalTarget).multiplyScalar(r.root.scale.x).applyQuaternion(holidayFlight.yawQuaternion).add(holidayFlight.worldPosition);
    const hero=Math.sin(Math.PI*THREE.MathUtils.smoothstep(progress,.19,.79));
    holidayFlight.cameraPosition.y+=(Math.sin(elapsed*2.1)*.075+Math.sin(elapsed*3.7)*.028)*(1-hero*.35);
    holidayFlight.cameraTarget.x+=Math.sin(elapsed*1.35)*.07;
    holidayFlight.cameraTarget.y+=Math.sin(elapsed*1.8+.7)*.05;
    const finalBlend=THREE.MathUtils.smoothstep(progress,.74,.985);
    holidayFlight.cameraPosition.lerp(holidayFlight.finalCameraPosition,finalBlend);
    holidayFlight.cameraTarget.lerp(holidayFlight.finalCameraTarget,finalBlend);
    const openingBlend=THREE.MathUtils.smoothstep(progress,.015,.14);
    camera.position.lerpVectors(holidayFlight.cameraStartPosition,holidayFlight.cameraPosition,openingBlend);
    shotTarget.lerpVectors(holidayFlight.cameraStartTarget,holidayFlight.cameraTarget,openingBlend);
    camera.lookAt(shotTarget);
    const roll=Math.sin(progress*Math.PI*2+.35)*.018*hero*(1-finalBlend);
    if(Math.abs(roll)>.0001)camera.rotateZ(roll);
    camera.updateMatrixWorld(true);
    const flightFov=THREE.MathUtils.lerp(THREE.MathUtils.lerp(40.5,34,hero),holidayFlight.finalFov,finalBlend);
    const nextFov=THREE.MathUtils.lerp(holidayFlight.cameraStartFov,flightFov,openingBlend);
    if(Math.abs(camera.fov-nextFov)>.001){camera.fov=nextFov;camera.updateProjectionMatrix();fitSkyBackdrop();}
    renderer.toneMappingExposure=holidayFlight.exposureBase*(1+.032*hero+.085*Math.exp(-progress*16));
    if(progress>=1)finishDelivery();
  }
}
function deliver(done){
  holidayFlight.resolve=done;
  holidayFlight.state='flying';
  holidayFlight.age=0;
  holidayFlight.duration=10;
  holidayFlight.cameraStartPosition.copy(camera.position);
  holidayFlight.cameraStartTarget.copy(shotTarget);
  holidayFlight.cameraStartFov=camera.fov;
  holidayFlight.finalCameraPosition.copy(openingShot.endPosition);
  holidayFlight.finalCameraTarget.copy(openingShot.endTarget);
}
function finishDelivery(){
  const r=restingScene;
  r.flightGroup.position.set(0,0,0);
  r.flightGroup.rotation.set(0,0,0);
  r.contact.material.opacity=.28;
  r.trailLight.intensity=0;
  camera.fov=42;
  camera.updateProjectionMatrix();
  fitSkyBackdrop();
  holidayFlight.state='idle';
  holidayFlight.resolve?.();
  holidayFlight.resolve=null;
}

function frameCamera(dt,reduced){
  const {view,parallax}=options;
  if(view==='tree'){
    shotPosition.copy(openingShot.endPosition);
    tempV.copy(openingShot.endTarget);
  }else{
    shotPosition.fromArray(shots[view][0]);
    tempV.fromArray(shots[view][1]);
    if(camera.aspect<1)shotPosition.z+=view==='cabin'?6:14;
  }
  if(parallax&&!reduced&&active<0){
    shotPosition.x+=valleyState.pointerX*1.1;
    shotPosition.y-=valleyState.pointerY*.85;
  }
  const k=firstFrame||reduced?1:1-Math.exp(-dt*2.35);
  firstFrame=false;
  camera.position.lerp(shotPosition,k);
  shotTarget.lerp(tempV,k);
}
let firstFrame=true;

function decorate({ball,star,ribbon,twinkle}){
  options.twinkle=twinkle;
  const top=batches.find(b=>b.mesh.name==='faceted-five-point-star').mesh.material;
  top.color.set(star);
  top.emissive.set(star==='#ffcb45'?0xffad18:star);
  starGlow.material.color.copy(top.emissive);
  batches.find(b=>b.mesh.name==='ruby-baubles').mesh.material.color.set(ball);
  ribbonBaseColor.set(ribbon).multiplyScalar(1.35);
  spiralHalo.material.uniforms.uColor.value.set(ribbon);
  const bulbs=spiralLights.geometry.attributes.aColor;
  for(let i=0;i<bulbs.count;i++)bulbs.setXYZ(i,ribbonBaseColor.r,ribbonBaseColor.g,ribbonBaseColor.b);
  bulbs.needsUpdate=true;
}

// Each line has one airborne streak and two short splashes at its landing point.
function createRain(){
  const vertices=[],params=[];
  for(let i=0;i<(CONFIG.light?680:1350);i++){
    const x=(Math.random()-.5)*70,z=Math.random()*64,phase=Math.random();
    for(let k=0;k<6;k++){
      vertices.push(x,0,z);
      params.push(phase,k);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('params',new THREE.Float32BufferAttribute(params,2));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uRainTime:{value:0},uAlpha:{value:0},uWind:{value:0}},
    vertexShader:`attribute vec2 params; uniform float uRainTime,uWind;
      varying float vAlpha;
      void main(){
        float t=fract(params.x+uRainTime*(.65+.16*params.x));
        float tip=mod(params.y,2.);
        vec3 p=position;
        p.x+=cameraPosition.x+(t-.5)*uWind*11.;
        p.z+=cameraPosition.z-66.;
        float floorY=max(-12.24,cameraPosition.y-16.);
        p.y=floorY+max(0.,1.-t/.88)*46.+tip*.85;
        vAlpha=(.2+tip*.7)*(1.-step(.88,t));
        if(params.y>1.5){
          float s=clamp((t-.88)/.12,0.,1.);
          p.y=floorY+s*(1.-s)*(.42+tip*.35);
          p.x+=(params.y<4.?-1.:1.)*(s+tip*.25)*.2;
          vAlpha=step(.88,t)*(1.-s);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float vAlpha;uniform float uAlpha;void main(){gl_FragColor=vec4(.55,.76,1.,uAlpha*vAlpha);}`
  });
  m.opacity=0;
  rain=new THREE.LineSegments(g,m);
  rain.frustumCulled=false;
  scene.add(rain);
}

function draw(t,frameDelta,chosen,age,reduced,skipped,rewardAge){
  const dt=Math.min(.12,frameDelta);
  elapsed+=reduced?0:dt;
  twinkleTime+=reduced?0:dt*options.twinkle;
  wishGlow=Math.max(0,wishGlow-dt*.16);
  setMode(options.mode);
  for(const key of Object.keys(galaxySettings))galaxySettings[key]=options[key];
  buildSettings.fireworks=options.fireworks;
  dustPoints.geometry.setDrawRange(0,Math.round(options.dust*CONFIG.particles.dustCount));
  active=chosen;reducedMotion=reduced;
  if(!reduced&&frameDelta<.28)adaptRenderResolution(frameDelta);
  const {handoff,star,lit,finale}=CONFIG.time;
  const pull=smooth(t,star-.75,lit+.65);
  const lift=Math.sin(Math.PI*smooth(t,lit-4.3,lit+.65));
  if(t<=lit+1){
    camera.position.lerpVectors(startPosition,openingShot.endPosition,pull);
    camera.position.y+=lift*.95;
    camera.position.z+=lift*2;
    shotTarget.lerpVectors(startTarget,openingShot.endTarget,pull);
    shotTarget.y+=lift;
  }else frameCamera(dt,reduced);
  camera.lookAt(shotTarget);
  camera.updateMatrixWorld(true);
  if(holidayFlight.state==='flying')updateHolidayCinematic(dt);
  const light=smooth(t,handoff,star+3.4);
  const pulse=Math.exp(-Math.pow((t-star)/.44,2));
  buildUniform.value=t<star?.16*Math.max(0,(t-handoff)/(star-handoff)):
    Math.min(1,.16+.84*(t-star)/(lit-star));
  const fireAge=t>=finale-.8?t-finale+.8:t-lit+.8;
  burstAge+=dt;
  fireworks.clock=reduced?99:burstAge<6?burstAge:rewardAge>=0?rewardAge+.45:skipped||fireAge<0?99:fireAge;
  treeSpotlight.intensity=300*light*options.tree;
  mainGroup.children.forEach(o=>{if(o.name==='tree-warm-spill')o.intensity=o.userData.power*options.tree;});
  starGlow.scale.setScalar(7+pulse*8);
  if(t<lit){turn=0;tilt=0;}
  if(facing>0){
    facing-=dt;
    turn=reduced?0:THREE.MathUtils.damp(turn,0,5,dt);
    tilt=reduced?0:THREE.MathUtils.damp(tilt,0,5,dt);
  }else if(!reduced&&options.rotation&&t>=CONFIG.time.end&&active<0&&returnDelay<=0)turn+=dt*.11;
  else if(returnDelay<=0&&active<0&&!options.rotation){
    turn=THREE.MathUtils.damp(turn,0,1.7,dt);
    tilt=THREE.MathUtils.damp(tilt,0,3,dt);
  } else returnDelay-=dt;
  mainGroup.rotation.set(tilt,turn,0);
  mainGroup.updateMatrixWorld(true);
  updateBatches(dt);
  // Keep the light count stable so Santa's arrival doesn't recompile every lit material.
  const arrived=t>lit-1.7;
  if(restingScene.contact.visible!==arrived){
    for(const figure of restingScene.figures)figure.visible=arrived;
    restingScene.lantern.intensity=arrived?35:0;
  }
  restingScene.flightGroup.scale.setScalar(smooth(t,lit-1.7,lit));
  renderer.toneMappingExposure=.55+.65*light+pulse*.18+fireworks.flash*.065;
  moveOrnaments(t,age,reduced,dt);
  if(!reduced)updateSnow(dt);
  if(memories)memories.tick(dt,STATE.mode,treeBlend,turn);
  composer.render();
  if(memories&&treeBlend<.999){
    const bg=scene.background,auto=renderer.autoClear;
    renderer.autoClear=false;scene.background=null;camera.layers.set(1);
    renderer.clearDepth();renderer.render(scene,camera);
    camera.layers.set(0);renderer.autoClear=auto;scene.background=bg;
  }
  for(let i=0;i<wishStars.length;i++)wishStars[i].visible=i<collected&&treeBlend>.9;
  return hits;
}

export async function createScene(onLoss,api,signal){
  initThree();
  renderer.domElement.addEventListener('webglcontextlost', onLoss, {once:true});
  signal?.addEventListener('abort',()=>{
    renderer.domElement.removeEventListener('webglcontextlost',onLoss);
    composer?.dispose();
    renderer.dispose();
    if(!renderer.getContext().isContextLost())renderer.forceContextLoss();
  },{once:true});
  setupLights();
  for(const part of [setupEnvironment,createGround,createWinterBackdrop,createParticles,
      createRestingScene,createDust,createSnow,setupPostProcessing]){
    await yieldToBrowser();
    if(signal?.aborted)return;
    part();
  }
  sunlight=new THREE.PointLight(0xffce65,0,22,2);
  sunlight.position.set(-4,-9,6);
  models=createOrnaments(THREE);
  scene.add(sunlight,...models.objects);
  windows=valleyRoot.getObjectByName('warm-cabin-windows').material;
  fireLight=new THREE.PointLight(0xffb142,12,16,2);
  fireLight.position.set(-32,valleyHeight(-32,-48)+2,-45);
  scene.add(fireLight);
  createRain();
  for(let i=0;i<5;i++){
    const little=new THREE.Mesh(starGeometry(),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.65,.12).multiplyScalar(3),side:THREE.DoubleSide}));
    little.position.set((i%2?1:-1)*(1+i*.47),8-i*3.65,3+i*1.25);
    little.scale.setScalar(.65);
    mainGroup.add(little);wishStars.push(little);
  }
  if(api)memories=createMemories(THREE,scene,camera,document.querySelector('#memory-controls'),api);
  resize();
  buildUniform.value=0;
  updateBatches(0);
  if(renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile')){
    // Precompile for the actual linear render target used by the bloom pipeline.
    renderer.setRenderTarget(composer.readBuffer);
    await Promise.race([renderer.compileAsync(scene,camera),new Promise(done=>setTimeout(done,3500))]);
    if(signal?.aborted)return;
    renderer.setRenderTarget(null);
  }
  draw(CONFIG.time.end,0,-1,0,false,true,-1);
  draw(CONFIG.time.handoff,0,-1,0,false,false,-1);
  firstFrame=true;
  return {draw,resize,memories,decorate,deliver,finishDelivery,star:()=>project(starGlow),cabin:()=>project(fireLight),santa:()=>project(restingScene.santaHead),
    collected:n=>collected=n,wish:()=>wishGlow=1,celebrate:()=>burstAge=0,fire:()=>cabinFlash=1,
    parallax(x,y){valleyState.pointerX=x;valleyState.pointerY=y;},
    orientation:()=>[turn,tilt],restore:([y,x])=>{turn=y;tilt=x;returnDelay=3;},
    faceFront(){
      turn=Math.atan2(Math.sin(turn),Math.cos(turn));
      facing=5.5;returnDelay=0;
      valleyState.pointerX=valleyState.pointerY=0;
    },
    rotate(dx,dy){
    facing=0;
    turn+=dx*5/Math.min(innerWidth,innerHeight);
    tilt=THREE.MathUtils.clamp(tilt+dy/innerHeight,-.13,.13);
    returnDelay=3;
  },reset(){turn=tilt=returnDelay=facing=0;valleyState.pointerX=valleyState.pointerY=0;}};
}
