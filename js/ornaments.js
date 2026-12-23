// Centred one-unit keepsakes. The scene owns their anchors and hit areas.
export function createOrnaments(T) {
  const objects = [new T.Group(), new T.Group(), new T.Group()];
  const [tea, weather, bow] = objects;
  const {sin, cos, PI} = Math;
  const smooth = (a,b,x) => T.MathUtils.smoothstep(x,a,b);
  const pulse = (x,a,b,c,d) => smooth(a,b,x) * (1-smooth(c,d,x));
  function put(parent, child, x=0, y=0, z=0) {
    child.position.set(x,y,z);
    parent.add(child);
    return child;
  }
  const mesh = (parent,geometry,material,...p) => put(parent,new T.Mesh(geometry,material),...p);
  const enamel = (color, shine=0x170c02, metalness=.15) =>
    new T.MeshStandardMaterial({color,emissive:shine,roughness:.22,metalness});
  const gold = enamel(0xffce64,0x8a4c0c,.55);
  const cream = enamel(0xfff5dd,0x403425);
  function paint(w,h,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    draw(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  const flare = paint(128,128,c=>{
    const halo=c.createRadialGradient(64,64,0,64,64,64);
    halo.addColorStop(0,'#fff'); halo.addColorStop(.25,'#ffcd6f88'); halo.addColorStop(1,'#ffbf3e00');
    c.fillStyle=halo; c.fillRect(0,0,128,128);
  });
  const glint = paint(128,128,c=>{
    c.drawImage(flare.image,0,0);
    c.fillStyle='#fff9cd'; c.translate(64,64);
    for(let i=0;i<4;i++) {
      c.lineTo(64,0); c.quadraticCurveTo(2,2,0,64); c.rotate(PI/2);
    }
    c.fill();
  });
  function light(parent,map,...p) {
    return put(parent,new T.Sprite(new T.SpriteMaterial({
      map,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
    })),...p);
  }
  const hints = [light(tea,glint,-.28,.09,.29),light(weather,glint,.26,.19,.19),light(bow,glint,-.3,.23,.19)];

  // A porcelain tea service, gilded rim and individual wrapped squares.
  const tray=put(tea,new T.Group(),-.08,-.025);
  tray.rotation.x=.23;
  const cup=put(tray,new T.Group());
  function turned(parent,profile,material) {
    return mesh(parent,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),40),material);
  }
  function band(parent,r,y,thickness=.008) {
    mesh(parent,new T.TorusGeometry(r,thickness,6,40),gold,0,y).rotation.x=PI/2;
  }
  turned(tray,[[0,-.317],[.18,-.317],[.36,-.272],[.397,-.237],[.397,-.219],[.3,-.259],[.14,-.278],[0,-.278]],cream);
  band(tray,.397,-.22);
  turned(cup,[[.114,-.273],[.12,-.243],[.18,-.21],[.236,-.15],[.272,-.071],[.292,.02],[.298,.1]],enamel(0xea0b24,0x580005));
  band(cup,.122,-.263);
  band(cup,.299,.1,.012);
  band(cup,.296,.065,.005);
  turned(cup,[[.29,.1],[.275,.015],[0,.015]],cream);
  turned(cup,[[.281,.066],[.27,.054],[0,.054]],enamel(0x8b350b,0x441000));
  const handle=new T.CatmullRomCurve3([[.28,.04],[.394,.06],[.432,-.013],[.385,-.103],[.214,-.164]].map(([x,y])=>new T.Vector3(x,y,0)));
  mesh(cup,new T.TubeGeometry(handle,22,.026,8),gold);
  const motif=paint(256,256,c=>{
    c.translate(128,128); c.strokeStyle='#fff1bc'; c.lineWidth=10;
    for(let i=0;i<6;i++) {
      c.moveTo(0,0); c.lineTo(0,-113);
      c.moveTo(-30,-89); c.lineTo(0,-58); c.lineTo(30,-89);
      c.rotate(PI/3);
    }
    c.stroke();
  });
  mesh(cup,new T.PlaneGeometry(.195,.195),new T.MeshBasicMaterial({map:motif,transparent:true,depthWrite:false}),0,-.047,.293).rotation.x=.31;
  const steam=mesh(cup,new T.PlaneGeometry(.51,.46),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{phase:{value:0}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st; uniform float phase;
      void main(){
        float p=phase-st.y*7.;
        float x=st.x+sin(p+st.x*4.)*(.03+st.y*.05);
        float w=(.038+.06*st.y);
        vec3 d=(x-vec3(.23,.5,.77))/w;
        float vapour=dot(exp(-d*d),vec3(.48,.76,.42))*(1.-smoothstep(.2,1.,st.y));
        gl_FragColor=vec4(1.,.96,.89,vapour*smoothstep(0.,.09,st.y));
      }`
  }),0,.287,.04);
  const cocoa=enamel(0x7d3920,0x350e04);
  const slab = new T.Shape();
  slab.moveTo(-.075,-.065); slab.lineTo(.075,-.065); slab.lineTo(.075,.065); slab.lineTo(-.075,.065); slab.closePath();
  const square=new T.ExtrudeGeometry(slab,{depth:.03,bevelThickness:.015,bevelSize:.015,bevelSegments:2});
  const chocolates=[0,1,2].map(i=>{
    const piece=put(tray,new T.Group(),[.26,.444,.367][i],0,.355);
    mesh(piece,square,cocoa).rotation.x=-PI/2;
    mesh(piece,new T.BoxGeometry(.128,.012,.11),i===2 ? gold : cocoa,0,.044);
    piece.rotation.y=[-.12,.24,-.48][i];
    return piece;
  });
  const sparks=Array.from({length:12},()=>light(tea,glint));

  // Gilt hanging loop and a bevelled, powder-blue glass cloud.
  const pendant=put(weather,new T.Group(),0,.4);
  const bail=put(pendant,new T.Group());
  mesh(bail,new T.TorusGeometry(.057,.012,6,20),gold);
  mesh(bail,new T.CylinderGeometry(.059,.074,.072,12),gold,0,-.088);
  const cloud=put(pendant,new T.Group(),0,-.373);
  const outline=new T.Shape();
  outline.moveTo(-.272,-.162);
  outline.bezierCurveTo(-.523,-.161,-.487,.158,-.276,.133);
  outline.bezierCurveTo(-.235,.332,.072,.349,.128,.17);
  outline.bezierCurveTo(.202,.222,.314,.179,.326,.102);
  outline.bezierCurveTo(.519,.071,.46,-.167,.297,-.162);
  outline.closePath();
  const glass=enamel(0xccedff,0x465e8a,.1);
  glass.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 sky;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsky=position.xy;');
    shader.fragmentShader='varying vec2 sky;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 highlight=(sky-vec2(-.158,.242))*vec2(8.,16.);
      highlight.y+=highlight.x*(highlight.x-.65);
      outgoingLight*=mix(vec3(.34,.49,.92),vec3(1.32),smoothstep(-.17,.19,sky.y));
      outgoingLight+=vec3(.72,.9,1.)*(pow(1.-abs(normal.z),3.)+1.7*exp(-dot(highlight,highlight)*2.4));
      #include <opaque_fragment>`);
  };
  const puff=mesh(cloud,new T.ExtrudeGeometry(outline,{
    depth:.04,bevelSize:.043,bevelThickness:.075,bevelSegments:6,curveSegments:12
  }),glass,0,0,-.02);
  const sapphire=enamel(0x5cc9ff,0x006abb,.28);
  const drops=[-.25,0,.25].map(x=>{
    const drop=turned(cloud,[[0,-.073],[.033,-.06],[.042,-.022],[.036,.005],[0,.082]],sapphire);
    drop.position.x=x;
    return drop;
  });
  const sun=put(weather,new T.Group(),0,0,-.12);
  const rays=new T.Shape();
  for(let i=0;i<24;i++) {
    const r=i%2?.23:.354, a=i*PI/12;
    if(i===0) rays.moveTo(r,0);
    else rays.lineTo(r*cos(a),r*sin(a));
  }
  mesh(sun,new T.ShapeGeometry(rays),new T.MeshBasicMaterial({color:0xffb619,toneMapped:false}));
  mesh(sun,new T.SphereGeometry(.202,24,16),enamel(0xffdb42,0xff9500),0,0,.05);
  light(sun,flare,0,0,-.03).scale.setScalar(1.8);

  // Loft each strip along a folded path. The fourth coordinate is the
  // half-width and the fifth twists the fabric towards / away from the eye.
  const pink=enamel(0xff1286,0x6a0035,.27);
  pink.side=T.DoubleSide;
  const scan={value:-2};
  pink.onBeforeCompile=shader=>{
    shader.uniforms.scan=scan;
    shader.vertexShader='varying vec2 cloth; varying float stripe;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncloth=uv; stripe=position.x-position.y*.22;');
    shader.fragmentShader='varying vec2 cloth; varying float stripe; uniform float scan;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=abs(cloth.y-.5);
      outgoingLight+=vec3(.74,.24,.16)*smoothstep(.418,.45,edge);
      outgoingLight+=vec3(.18,.055,.085)*(1.-smoothstep(.02,.15,edge));
      float d=(stripe-scan)*14.;
      outgoingLight+=vec3(3.5,3.,3.1)*exp(-d*d);
      #include <opaque_fragment>`);
  };
  function strip(nodes,side=1,shape='knot') {
    const path=new T.CatmullRomCurve3(nodes.map(([x,y,z])=>new T.Vector3(side*x,y,z)));
    const vertices=[],uv=[],indices=[];
    const horizontal=new T.Vector3(), across=new T.Vector3(), normal=new T.Vector3();
    const n=shape==='loop'?60:32, m=10;
    for(let i=0;i<=n;i++) {
      const u=i/n, p=path.getPoint(u), f=path.getTangent(u);
      const j=Math.min(nodes.length-2,Math.floor(u*(nodes.length-1)));
      const interp=k=>T.MathUtils.lerp(nodes[j][k],nodes[j+1][k],u*(nodes.length-1)-j);
      if(shape==='loop') {
        const turn=PI*smooth(.2,.75,u);
        horizontal.set(0,cos(turn),-sin(turn));
        horizontal.addScaledVector(f,-horizontal.dot(f)).normalize();
      } else horizontal.set(-side*f.y,side*f.x,0).normalize();
      across.copy(horizontal).applyAxisAngle(f,side*interp(4));
      normal.crossVectors(f,across).multiplyScalar(side);
      for(let a=0;a<=m;a++) {
        const v=2*a/m-1;
        const point=p.clone().addScaledVector(across,interp(3)*v).addScaledVector(normal,.022*(1-v*v));
        if(shape==='tail') point.addScaledVector(f,-.059*(1-Math.abs(v))*smooth(.82,1,u));
        vertices.push(point.x,point.y,point.z); uv.push(u,a/m);
        const index=i*(m+1)+a;
        if(i&&a) indices.push(index-m-2,index-1,index,index-m-2,index,index-m-1);
      }
    }
    // Connect the two faces around the selvedges and the cut ends.
    const count=vertices.length/3;
    for(let i=0;i<count;i++) {
      const index=i*3;
      vertices.push(vertices[index],vertices[index+1],vertices[index+2]-.011);
      uv.push(uv[2*i],uv[2*i+1]);
    }
    const front=indices.length;
    for(let i=front-1;i>=0;i--) indices.push(indices[i]+count);
    function hem(a,b) {
      indices.push(a,b,a+count,b,b+count,a+count);
    }
    for(let i=0;i<n;i++) {
      const row=i*(m+1);
      hem(row,row+m+1); hem(row+2*m+1,row+m);
    }
    for(let i=0;i<m;i++) {
      hem(i+1,i); hem(count-m-1+i,count-m+i);
    }
    const geometry=new T.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    mesh(bow,geometry,pink);
  }
  for(const side of [-1,1]) {
    strip([[0,.087,-.056,.06,0],[.293,.076,-.08,.09,.17],[.409,.157,-.016,.119,.42],
      [.37,.255,.102,.124,.16],[.228,.19,.117,.105,.24],[0,.101,.069,.051,.07]],side,'loop');
    strip([[0,.072,-.047,.064,0],[.125,-.073,-.031,.085,.12],[.16,-.217,.065,.084,.57],
      [.246,-.32,.085,.083,-.26],[.32,-.408,.015,.078,-.54]],side,'tail');
  }
  strip([[0,.209,.028,.063,0],[0,.171,.128,.085,.06],[0,.093,.15,.077,0],
    [0,.016,.126,.085,-.06],[0,-.016,.03,.063,0]]);
  const waves=[-1,1].map(sign=>{
    const geometry=new T.PlaneGeometry(1,1,100,1);
    const material=new T.MeshBasicMaterial({color:sign>0?0xffdd66:0xffae32,toneMapped:false,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide});
    const wave=mesh(bow,geometry,material,0,0,.22);
    wave.frustumCulled=false;
    return wave;
  });
  const glitter=Array.from({length:20},()=>light(bow,glint));
  function update(t,active,elapsed,reduced) {
    if(reduced) t=0;
    hints.forEach((sprite,i)=>{
      const x=(t+2.7*i)%8;
      sprite.visible=!reduced && x<1.5 && active<0;
      if(sprite.visible) sprite.scale.setScalar(.33*sin(PI*x/1.5)**2);
    });
    const a=active===0 ? (reduced ? .77 : elapsed) : 0;
    const sip=pulse(a,0,.63,1.15,2.15);
    cup.position.y=.118*sip;
    cup.rotation.z=-.115*sip;
    steam.material.uniforms.phase.value=t*1.9+2*sin(PI*.45*a)*pulse(a,0,.2,1.6,2.3);
    steam.scale.y=1+.4*sip;
    chocolates.forEach((piece,i)=>{
      piece.position.y=(i===2?-.173:-.24)+(i===2?.187:.12)*pulse(a,.21,.62,.68,1.1);
    });
    sparks.forEach((spark,i)=>{
      const x=(a-i*.09)/1.8;
      spark.visible=x>0 && x<1;
      if(!spark.visible) return;
      spark.position.set(.53*cos(i*2.4),-.12+.33*sin(i*2.4)+x*.43,.46);
      spark.scale.setScalar(.142*sin(PI*x));
    });
    const b=active===1 ? (reduced ? 2.4 : elapsed) : 0;
    const sunny=pulse(b,1,2,3.4,4.5);
    pendant.rotation.z=reduced ? 0 : .21*sin(b*8)*Math.exp(-1.16*b)*(1-smooth(2,4.5,b));
    bail.position.set(-.25*sunny,-.31*sunny,0);
    bail.scale.setScalar(1-.46*sunny);
    puff.scale.setScalar(1-.42*sunny);
    puff.position.x=-.25*sunny;
    puff.position.y=-.14*sunny;
    drops.forEach((drop,i)=>{
      const rain=reduced?0:pulse(b,.12,.28,.96,1.4);
      drop.position.y=(i===1?-.39:-.319)-rain*((b*1.36+.3*i)%1)*.35;
      drop.scale.setScalar(1-sunny);
      drop.visible=sunny<.99;
    });
    sun.visible=sunny>0;
    sun.scale.setScalar(sunny);
    sun.position.set(.14*sunny,.159*sunny,-.12);
    sun.rotation.z=reduced?0:.62*sunny;
    const c=active===2 ? (reduced ? 1.07 : elapsed) : 0;
    scan.value=c>0 && c<1.75 ? -.76+1.53*smooth(0,1.75,c) : -2;
    const sync=smooth(.85,2.52,c), glow=pulse(c,.55,1.12,2.78,3.35);
    function oscillation(u,k) {
      return .083+.123*sin(u*13.8-c*6+(1-sync)*k*(u*7+2))+.07*k*(1-sync);
    }
    waves.forEach((wave,i)=>{
      wave.visible=glow>0;
      if(!wave.visible) return;
      const p=wave.geometry.attributes.position;
      wave.material.opacity=.94*glow;
      for(let j=0;j<101;j++) {
        const u=j/100-.5, h=.014*(1-4*u*u), y=oscillation(u,i*2-1);
        p.setXYZ(j,1.49*u,y+h,0); p.setXYZ(j+101,1.49*u,y-h,0);
      }
      p.needsUpdate=true;
    });
    glitter.forEach((spark,i)=>{
      const x=(c-2.84-.18*sin(i*6.9))/1.33;
      spark.visible=x>0 && x<1;
      if(!spark.visible) return;
      const u=i/19-.5;
      spark.position.set(1.49*u+.17*x*sin(i),oscillation(u,0)+x*(.33+.33*cos(i*2.4)),.29);
      spark.scale.setScalar((.077+.034*cos(i*7))*sin(PI*x));
    });
  }
  update(0,-1,0,false);
  return {objects,update};
}
