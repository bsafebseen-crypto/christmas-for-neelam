// Frame mouldings, hanging loop, snowflakes and bow adapted from Winter Reverie.
export function createMemories(THREE,scene,camera,host,api) {
  const {mergeGeometries}=THREE;
  const rack=new THREE.Group();
  // This dimmer sits behind the frames, preserving the photograph's colours.
  const dimmer=new THREE.Mesh(new THREE.PlaneGeometry(200,200),
    new THREE.MeshBasicMaterial({color:0x031225,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false}));
  dimmer.layers.set(1);
  dimmer.position.z=-12;
  dimmer.renderOrder=-1;
  rack.add(dimmer);
  const key=new THREE.DirectionalLight(0xffebc7,1.4);
  key.position.set(-2,6,5);
  const fill=new THREE.HemisphereLight(0xfff7e5,0xffdfce,1.16);
  key.layers.set(1);
  fill.layers.set(1);
  camera.add(rack,key,fill);
  const ray=new THREE.Raycaster(), pointer=new THREE.Vector2();
  ray.layers.set(1);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=null, travel=0, shown=0, mode='TREE', page=0;
  const originals=[], personal=[];
  const album=()=>personal.length?personal:originals;
  host.innerHTML=`
    <p>Open a frame here or tap one amongst the stars.</p>
    <div class="memory-album"></div>
    <button type="button" data-show>See the frames in the stars</button>
    <input type="file" hidden multiple accept="image/*">
    <button type="button" data-add>Add Your Own Christmas Photo</button>
    <p>Your photos stay in this tab. They’re never uploaded and disappear when you refresh or leave.</p>
    <button type="button" hidden data-restore>Restore original frames</button>
    <p role="status"></p>`;
  const list=host.querySelector('.memory-album'), picker=host.querySelector('input');
  const status=host.querySelector('[role=status]');
  const restore=host.querySelector('[data-restore]');
  const view=document.createElement('section');
  view.className='memory-view';
  view.hidden=true;
  view.setAttribute('role','dialog');
  view.setAttribute('aria-modal','true');
  view.setAttribute('aria-label','Christmas Memories');
  view.innerHTML=`
    <div class="memory-caption" aria-live="polite"></div>
    <nav>
      <button aria-label="Previous photo">‹</button>
      <button>Back to the stars</button>
      <button aria-label="Next photo">›</button>
    </nav>`;
  document.body.append(view);
  const [prev,back,next]=view.querySelectorAll('button');

  function addPhoto(imgObj, title, collection) {
    const t=new THREE.Texture(imgObj);
    t.colorSpace=THREE.SRGBColorSpace;
    t.needsUpdate=true;
    const aspect=imgObj.width/imgObj.height;let w=1.2,h=1.2;if(aspect>1)h=w/aspect;else w=h*aspect;
    const trim=.075,outerW=w+trim*2,outerH=h+trim*2,frameDepth=.055,decorZ=frameDepth*.5+.013;
    const group=new THREE.Group(),backing=new THREE.Mesh(new THREE.BoxGeometry(outerW,outerH,.028),new THREE.MeshStandardMaterial({color:0x103326,metalness:.28,roughness:.48}));
    backing.position.z=-.018;backing.userData.photoSurface=true;group.add(backing);
    const frameMaterial=new THREE.MeshStandardMaterial({color:0xc5a15e,metalness:.55,roughness:.51,envMapIntensity:.4,emissive:0x261707,emissiveIntensity:.2});
    const trimMaterial=new THREE.MeshStandardMaterial({color:0xf0d89a,metalness:.72,roughness:.36,envMapIntensity:.6});
    const mergeBars=bars=>{
      const geometries=bars.map(([width,height,x,y,z,depth])=>{const geometry=new THREE.BoxGeometry(width,height,depth);geometry.translate(x,y,z);return geometry;});
      const merged=mergeGeometries(geometries,false);geometries.forEach(geometry=>geometry.dispose());return merged;
    };
    const frameGeometry=mergeBars([
      [outerW,trim,0,h*.5+trim*.5,.006,frameDepth],
      [outerW,trim,0,-h*.5-trim*.5,.006,frameDepth],
      [trim,h,-w*.5-trim*.5,0,.006,frameDepth],
      [trim,h,w*.5+trim*.5,0,.006,frameDepth]
    ]);
    const frameMesh=new THREE.Mesh(frameGeometry,frameMaterial);frameMesh.userData.photoSurface=true;group.add(frameMesh);
    const innerTrim=.011;
    const trimGeometry=mergeBars([
      [w,innerTrim,0,h*.5+innerTrim*.5],
      [w,innerTrim,0,-h*.5-innerTrim*.5],
      [innerTrim,h,-w*.5-innerTrim*.5,0],
      [innerTrim,h,w*.5+innerTrim*.5,0]
    ].map(([width,height,x,y])=>[width,height,x,y,decorZ,.008]));
    group.add(new THREE.Mesh(trimGeometry,trimMaterial));
    const snowflakeMaterial=new THREE.LineBasicMaterial({color:0x794819,transparent:true,opacity:.81,depthWrite:false});
    const snowflakeRadius=trim*.31,snowflakePattern=[];
    for(let axis=0;axis<3;axis++){
      const angle=axis*Math.PI/3,dx=Math.cos(angle),dy=Math.sin(angle);
      snowflakePattern.push(-dx*snowflakeRadius,-dy*snowflakeRadius,0,dx*snowflakeRadius,dy*snowflakeRadius,0);
      for(const direction of [-1,1]){
        const ex=dx*snowflakeRadius*direction,ey=dy*snowflakeRadius*direction,branch=snowflakeRadius*.32;
        for(const side of [-1,1]){
          const branchAngle=angle+Math.PI+side*.78;
          snowflakePattern.push(ex,ey,0,ex+Math.cos(branchAngle)*branch,ey+Math.sin(branchAngle)*branch,0);
        }
      }
    }
    const vertices=[];
    for(const sx of [-1,1])for(const sy of [-1,1]){
      for(let i=0;i<snowflakePattern.length;i+=3)vertices.push(snowflakePattern[i]+sx*(w*.5+trim*.5),snowflakePattern[i+1]+sy*(h*.5+trim*.5),snowflakePattern[i+2]);
    }
    const snowflakeGeometry=new THREE.BufferGeometry();snowflakeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    const snowflakes=new THREE.LineSegments(snowflakeGeometry,snowflakeMaterial);snowflakes.position.z=decorZ+.003;group.add(snowflakes);
    const hangerY=outerH*.5+.085;
    const hangerMaterial=frameMaterial.clone();
    const hanger=new THREE.Mesh(new THREE.TorusGeometry(.047,.009,8,24),hangerMaterial);
    hanger.position.set(0,hangerY,.002);group.add(hanger);
    const connector=new THREE.Mesh(new THREE.BoxGeometry(.014,.055,.014),hangerMaterial);
    connector.position.set(0,outerH*.5+.027,0);group.add(connector);
    const ribbonMaterial=new THREE.MeshStandardMaterial({color:0x940a1a,metalness:.13,roughness:.62,envMapIntensity:.4,emissive:0x24060b,emissiveIntensity:.18,side:THREE.DoubleSide});
    for(const side of [-1,1]){
      const loop=new THREE.Shape();loop.moveTo(0,0);loop.bezierCurveTo(-.006,.052,-.073,.068,-.078,.03);loop.bezierCurveTo(-.083,.004,-.043,-.004,0,0);
      const bowLoop=new THREE.Mesh(new THREE.ShapeGeometry(loop),ribbonMaterial);bowLoop.position.set(side*.022,outerH*.5+.013,decorZ+.008);bowLoop.scale.x=side;group.add(bowLoop);
      const tailShape=new THREE.Shape();tailShape.moveTo(-.012,0);tailShape.lineTo(.012,0);tailShape.lineTo(.018,-.064);tailShape.lineTo(0,-.05);tailShape.lineTo(-.018,-.064);tailShape.closePath();
      const tail=new THREE.Mesh(new THREE.ShapeGeometry(tailShape),ribbonMaterial);tail.position.set(side*.018,outerH*.5+.003,decorZ+.006);tail.rotation.z=side*.16;group.add(tail);
    }
    const knot=new THREE.Mesh(new THREE.SphereGeometry(.023,12,8),new THREE.MeshStandardMaterial({color:0xa92828,metalness:.12,roughness:.36}));
    knot.position.set(0,outerH*.5+.02,decorZ+.014);knot.scale.set(1,.72,.7);group.add(knot);
    const image=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false,fog:false}));
    image.position.z=.038;image.userData.photoSurface=true;group.add(image);
    const entry={model:group,texture:t,title,w:outerW,h:outerH,zoom:0};
    group.traverse(o=>{o.layers.set(1);if(o.material)o.material.fog=false});
    group.visible=false;
    collection.push(entry);
    rack.add(group);
  }

  function refresh(append=false) {
    if(!append)list.replaceChildren();
    const entries=album();
    if(selected)next.hidden=prev.hidden=entries.length<2;
    restore.hidden=!personal.length;
    page=Math.min(page,Math.max(0,Math.floor((entries.length-1)/3)));
    for(const entry of entries.slice(list.childElementCount)) {
      const row=document.createElement('div'), thumb=document.createElement('button');
      const image=document.createElement('canvas');
      const source=entry.texture.image;
      image.width=124; image.height=96;
      const scale=Math.max(image.width/source.width,image.height/source.height);
      image.getContext('2d').drawImage(source,(124-source.width*scale)/2,(96-source.height*scale)/2,source.width*scale,source.height*scale);
      thumb.append(image,entry.title);
      thumb.onclick=()=>{
        api.scatter();
        api.closePanel();
        focus(entry);
      };
      row.append(thumb);
      if(personal.length){
        const remove=document.createElement('button');
        remove.textContent='×';
        remove.setAttribute('aria-label','Delete '+entry.title);
        remove.onclick=()=>{discard(entry);refresh()};
        row.append(remove);
      }
      list.append(row);
    }
  }
  function discard(entry) {
    if(selected===entry) close();
    personal.splice(personal.indexOf(entry),1);
    rack.remove(entry.model);
    entry.model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
    entry.texture.dispose();
  }
  restore.onclick=()=>{
    for(const entry of [...personal]) discard(entry);
    refresh();
  };
  const show=host.querySelector('[data-show]');
  show.onclick=()=>{api.scatter();api.closePanel()};
  const add=host.querySelector('[data-add]');
  add.onclick=()=>picker.click();
  let serial=0;
  picker.onchange=async()=>{
    const files=Array.from(picker.files);
    picker.value='';
    add.disabled=restore.disabled=true;
    let failed=0;
    for(const file of files) {
      const url=URL.createObjectURL(file);
      try {
        status.textContent='Preparing your photo…';
        const img=new Image();
        img.src=url;
        await img.decode();
        const c=document.createElement('canvas');
        const s=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight));
        c.width=Math.max(1,Math.round(img.naturalWidth*s));
        c.height=Math.max(1,Math.round(img.naturalHeight*s));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        addPhoto(c,'Christmas photo '+(++serial),personal);
        page=Math.floor((personal.length-1)/3);
      } catch { failed++ }
      finally { URL.revokeObjectURL(url) }
    }
    refresh();
    status.textContent=failed?'A photo could not be opened. Try a JPEG or PNG.':'';
    add.disabled=restore.disabled=false;
  };

  const names=['A Cuppa and Chocolate','Sunshine from Ningbo','Our Little Pink Strap'];
  (async()=>{
    for(const [i,title] of names.entries()){
      const img=new Image();
      img.fetchPriority="low";
      img.src=new URL('../assets/images/memory-'+(i+1)+'.jpg',import.meta.url);
      try {
        await img.decode();
        addPhoto(img,title,originals);
        if(!personal.length)refresh(true);
      }
      catch {status.textContent='A frame could not load. Please refresh to try again.'}
    }
  })();

  function focus(entry) {
    if(!entry)return;
    selected=entry;
    page=Math.floor(album().indexOf(entry)/3);
    view.hidden=false;
    document.body.classList.add('inspecting-memory');
    view.firstElementChild.textContent=entry.title;
    next.hidden=prev.hidden=album().length<2;
    back.focus({preventScroll:true});
  }
  function close() {
    selected=null;
    view.hidden=true;
    document.body.classList.remove('inspecting-memory');
  }
  function step(by){
    const entries=album();
    focus(entries[(entries.indexOf(selected)+by+entries.length)%entries.length]);
  }
  back.onclick=close;
  prev.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  document.addEventListener('keydown',e=>{
    if(!selected)return;
    if(e.key==='Escape')close();
    if(e.key==='ArrowRight')step(1);
    if(e.key==='ArrowLeft')step(-1);
    if(e.key==='Tab'){
      e.preventDefault();
      const buttons=prev.hidden?[back]:[prev,back,next];
      buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
    }
    e.stopPropagation();
  },true);
  let start;
  view.onpointerdown=e=>{
    if(!e.isPrimary||e.target.closest('button'))return;
    start=e.clientX;
    view.setPointerCapture(e.pointerId);
  };
  view.onpointercancel=()=>{start=null};
  view.onpointerup=e=>{
    if(start==null||!e.isPrimary)return;
    const dx=e.clientX-start;
    start=null;
    if(Math.abs(dx)>38)step(dx<0?1:-1);
    else pinch(e.clientX,e.clientY);
  };
  function pinch(x,y){
    if(!selected&&(mode!=='SCATTER'||shown<.25))return false;
    pointer.set(x/innerWidth*2-1,1-y/innerHeight*2);
    ray.setFromCamera(pointer,camera);
    for(const entry of selected?[selected]:album()) {
      if(!entry.model.visible)continue;
      if(ray.intersectObject(entry.model,true).some(hit=>hit.object.userData.photoSurface)){
        if(selected)step(1);else focus(entry);
        return true;
      }
    }
    if(selected){close();return true}
    return false;
  }
  function tick(dt,state,blend,rotation) {
    mode=state;
    if(state!=='SCATTER'&&selected)close();
    shown=1-blend;
    rack.visible=shown>.001;
    if(!rack.visible)return;
    const target=selected ? .51 : 0;
    dimmer.material.opacity+=(target-dimmer.material.opacity)*(reduced.matches?1:1-Math.exp(-dt*9));
    dimmer.visible=dimmer.material.opacity>.005;
    const tall=innerWidth<innerHeight, entries=album();
    if(!reduced.matches)travel+=dt;
    const shift=reduced.matches?0:rotation;
    const factor=1-Math.exp(-dt*9);
    const coords=tall?[[.255,.34],[.745,.435],[.43,.665]]:[[.22,.38],[.78,.31],[.55,.69]];
    for(const entry of originals)if(personal.length)entry.model.visible=false;
    entries.forEach((entry,index)=>{
      const slot=index-3*page;
      const model=entry.model;
      const active=selected===entry;
      model.visible=slot>=0&&slot<3&&(!selected||active);
      if(!model.visible){entry.zoom=0;return}
      entry.zoom+=((active?1:0)-entry.zoom)*(reduced.matches?1:factor);
      const z=entry.zoom;
      const phase=slot*2.1+travel*.36+shift;
      const depth=6+.4*Math.sin(phase)-z*2;
      const span=depth*2*Math.tan(camera.fov*Math.PI/360);
      const size=Math.min(innerWidth*(tall ? .36 : .187),innerHeight*.26);
      const fit=Math.min(innerWidth*.87/entry.w,Math.max(44,innerHeight-154)/(entry.h+.22),innerHeight*.77);
      const pixels=(size/Math.max(entry.w,entry.h)*(1-z)+fit*z)*shown;
      const x=(coords[slot][0]-.5+.024*Math.sin(phase))*(1-z);
      const y=(.5-coords[slot][1]+.022*Math.cos(phase))*(1-z);
      const spin=(1-shown)*3.4;
      model.position.set(span*shown*(x*camera.aspect*Math.cos(spin)-y*Math.sin(spin)),
                         span*shown*(x*camera.aspect*Math.sin(spin)+y*Math.cos(spin)),-depth);
      model.rotation.set(.08*Math.sin(phase)*(1-z),.28*Math.cos(phase)*(1-z),spin+Math.cos(phase)*.115*(1-z));
      model.scale.setScalar(pixels*span/innerHeight);
    });
  }
  return {tick,pinch,close,reset:close,get focused(){return !!selected}};
}
