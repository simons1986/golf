import * as T from '../../vendor/three-lite.js'

const dark=0x18202a, iron=0x465462, zinc=0x93a5af, silver=0xd6e2e7,
  red=0xe22a22, gold=0xffbe17, white=0xfffbe4, sides=[-1,1]
const {sin,cos,PI}=Math

/* All static surfaces share one non-indexed buffer. */
function batch(){
  const pos=[],rgb=[]
  function tri(c,a,b,d){
    const tint=new T.Color(c)
    pos.push(...a,...b,...d)
    for(let i=0;i<3;i++)rgb.push(tint.r,tint.g,tint.b)
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
  function solid(c,geo,center,q){
    const {index,attributes:{position:p}}=geo
    function point(i){
      const v=new T.Vector3().fromBufferAttribute(p,index.getX(i))
      if(q)v.applyQuaternion(q)
      return v.add(center).toArray()
    }
    for(let i=0;i<index.count;i+=3)tri(c,point(i),point(i+1),point(i+2))
  }
  function box(c,x,y,z,w,h,d,angle=0){
    solid(c,new T.BoxGeometry(w,h,d),new T.Vector3(x,y,z),
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle))
  }
  function rod(c,r,a,b,n=5,open=false){
    const start=new T.Vector3(...a),dir=new T.Vector3(...b).sub(start)
    const geo=new T.CylinderGeometry(r,r,dir.length(),n,1,open)
    solid(c,geo,start.addScaledVector(dir,.5),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
  }
  function mesh(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.computeVertexNormals()
    const m=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    m.castShadow=m.receiveShadow=true
    return m
  }
  return {box,rod,quad,tri,mesh}
}

function bag(){
  const {box,rod,quad,tri,mesh}=batch(),navy=0x12284d,blue=0x203f70,h=.196
  /* Turned leather panels, raised welts and recessed throat. */
  function sleeve(y,z,profile,n=16){
    function pt([x,r],i){return [x,y+r*cos(i*2*PI/n),z+r*sin(i*2*PI/n)]}
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j]
      for(let i=0;i<n;i++){
        const color=typeof b[2]==='function'?b[2](i):b[2]
        if(b[1]===0)tri(color,pt(a,i),pt(a,i+1),pt(b,i))
        else quad(color,pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i))
      }
    }
  }
  sleeve(h,0,[[-.625,.13],[-.61,.146,dark],[-.55,.146,iron],[-.54,.14,white],
    [.38,.137,i=>[2,5,10,13].includes(i)?white:i%8===0?blue:navy],
    [.42,.144,red],[.55,.15,navy],[.57,.15,white],[.616,.15,dark],
    [.625,.131,navy],[.625,.12,white],[.595,.12,dark],[.595,0,0x070d19]])
  rod(dark,.13,[-.625,h,0],[-.62,h,0],16)
  for(const s of sides){
    box(iron,.61,h+s*.041,0,.026,.009,.224)
    box(blue,.61,h,s*.041,.024,.231,.009)
    const x=s*.405
    box(dark,x,.023,0,.074,.046,.393)
    box(zinc,x,.032,0,.076,.013,.396)
    sleeve(h,0,[[x-.022,.148],[x+.022,.148,0x302f38]])
    for(const t of sides){
      rod(dark,.016,[x,.04,t*.17],[x,h,t*.143],4)
      box(silver,x,.144,t*.157,.052,.036,.018)
      box(red,x,.144,t*.168,.03,.015,.005)
    }
    /* Gusseted pockets with piping, zip track and pull tab. */
    box(blue,0,h,s*.137,.626,.164,.052)
    box(navy,0,h,s*.165,.57,.133,.012)
    box(white,0,h-.06,s*.173,.55,.008,.005)
    box(silver,0,h+.042,s*.173,.535,.006,.005)
    box(red,.22,h+.023,s*.18,.014,.047,.009,-.38)
    box(red,-.18,h-.008,s*.174,.125,.018,.005,.19)
  }
  for(const s of sides){
    rod(iron,.014,[s*.147,.33,0],[s*.103,.391,0])
    rod(navy,.019,[s*.47,.316,.052],[s*.225,.422,.054])
  }
  rod(dark,.022,[-.106,.39,0],[.106,.39,0],8)
  box(blue,0,.421,.054,.46,.032,.064)
  box(white,0,.439,.054,.4,.005,.042)
  /* Five forged blades with a tapered toe and a bright sole. */
  const clubs=[[1,0],[0,-1],[-1,0],[0,1],[0,0],[1,-1],[1,1],[-1,1]]
  clubs.forEach(([u,v],i)=>{
    const y=h+u*.101,z=v*.105,x=[.987,.957,.918,.997,.885,1.006,.966,.942][i]
    rod(silver,.007,[.593,h+u*.071,v*.071],[x,y,z],6)
    if(i<5){
      const sign=u<0?-1:1
      rod(iron,.011,[x-.036,y,z],[x+.004,y,z])
      const outline=[[-.013,0],[.012,-.007],[.031,.068],[.023,.084],[-.016,.078]]
      const pt=(j,s)=>[x+outline[j][0],y+sign*outline[j][1],z+s*.011+outline[j][1]*(i%2?.32:-.26)]
      for(let j=0;j<5;j++){
        const k=(j+1)%5
        quad(j===1?white:zinc,pt(j,-1),pt(k,-1),pt(k,1),pt(j,1))
      }
      for(const s of sides){
        for(let j=1;j<4;j++)tri(s>0?silver:0xb4c4d2,pt(0,s),pt(j,s),pt(j+1,s))
        box(iron,x+.003,y+sign*.049,z+s*.012+(i%2?.016:-.013),.018,.007,.006)
      }
    }else if(i<7){
      const base=i===5?0x0c1017:navy,r=i===5?.062:.051
      sleeve(y,z,[[x-.152,.02],[x-.115,.024,base],[x-.1,.025,white],
        [x-.063,.032,base],[x-.025,r,base],[x+.012,r,red],[x+.045,r*.88,base],
        [x+.065,r*.55,base],[x+.069,0,white]],10)
    }else{
      box(iron,x,y,z,.037,.025,.112)
      box(silver,x+.019,y,z,.006,.027,.114)
      box(white,x,y+.014,z,.031,.003,.005)
    }
  })
  return mesh()
}

function ramp(){
  const {box,rod,quad,tri,mesh}=batch(),N=64
  const height=z=>5.2*(z/8.5)**1.7
  const pt=(x,i)=>[x,height(8.5*i/N),8.5*i/N]
  const timber=[0xc28c52,0xd8ab72,0xc8965d,0xe0b980,0xd3a36a]
  for(let i=0;i<N;i++){
    for(let j=0;j<3;j++){
      const x=(j-1.5)*2.48,b=x+2.48
      const c=i%8===7?0xa57849:timber[(Math.floor(i/8)*3+j*2)%5]
      quad(c,pt(x,i),pt(x,i+1),pt(b,i+1),pt(b,i))
    }
    for(const s of sides){
      /* Offset stripe boundaries by two samples without lifting the paint. */
      const outer=k=>pt(s*4.2,k),inner=k=>pt(s*3.72,k)
      const paint=k=>k%6<3?gold:dark
      tri(paint(i),outer(i),outer(i+1),inner(Math.min(N,i+2)))
      tri(paint(i-2+6),inner(i),inner(i+1),outer(Math.max(0,i-1)))
      const low=k=>[s*4.2,Math.max(0,outer(k)[1]-.19),outer(k)[2]]
      if(i)quad(iron,outer(i),outer(i+1),low(i+1),low(i))
      else tri(iron,outer(0),outer(1),low(1))
    }
    quad(dark,pt(-4.2,i).map((v,k)=>k===1?Math.max(0,v-.19):v),
      pt(4.2,i).map((v,k)=>k===1?Math.max(0,v-.19):v),
      [4.2,Math.max(0,height(8.5*(i+1)/N)-.19),8.5*(i+1)/N],
      [-4.2,Math.max(0,height(8.5*(i+1)/N)-.19),8.5*(i+1)/N])
  }
  quad(iron,pt(-4.2,N),pt(4.2,N),[4.2,5.01,8.5],[-4.2,5.01,8.5])
  for(const s of sides){
    const x=4.05*s
    for(let j=1;j<=5;j++){
      const z=1.65*j,y=height(z)-.09
      rod(zinc,.072,[x,0,z],[x,y,z],6,true)
      box(iron,x,.035,z,.26,.07,.26)
      rod(iron,.067,[x,y-.08,z],[-x*.01,y-.08,z],5,true)
      if(j>1){
        const prev=z-1.65
        rod(zinc,.047,[x,.08,prev],[x,y-.1,z],5,true)
        rod(iron,.047,[x,height(prev)-.13,prev],[x,.08,z],5,true)
      }
    }
    rod(iron,.065,[x,.07,1.65],[x,.07,8.36],6)
    rod(dark,.144,[x,5.19,8.28],[x,5.34,8.28],8)
    rod(0xff490c,.13,[x,5.34,8.28],[x,5.56,8.28],8)
    rod(0xffdc52,.136,[x,5.4,8.28],[x,5.48,8.28],8)
  }
  return mesh()
}

function gate(){
  const {box,rod,tri,mesh}=batch()
  for(const s of sides){
    const x=5.34*s
    box(iron,x,.105,0,.88,.21,.88)
    for(const t of sides){
      for(const u of sides)box(zinc,x+t*.36,6.3,u*.36,.16,12.6,.16)
      for(let i=0;i<6;i++){
        const d=i%2?-.36:.36,y=.06+i*2.08
        rod(iron,.066,[x+d,y,t*.36],[x-d,y+2.08,t*.36],4,true)
        rod(iron,.066,[x+t*.36,y,d],[x+t*.36,y+2.08,-d],4,true)
      }
    }
    for(const y of [1,10.32,12.5])box(y===1?gold:iron,x,y,0,.88,.14,.88)
  }
  /* The sign faces -Z. Keep its full rectangle clear at z=0. */
  for(const y of [10.28,12.5])box(iron,0,y,.34,10,.2,.18)
  for(let i=0;i<10;i++){
    const y=i%2?12.5:10.28
    rod(zinc,.064,[i-5,y,.34],[i-4,22.78-y,.34],4,true)
  }
  function bulb(x,y){
    const z=-.12,r=.074
    const ring=[[x+r,y,z],[x,y+r,z],[x-r,y,z],[x,y-r,z]]
    for(let i=0;i<4;i++)tri(i===0?white:0xffdb66,ring[i],ring[(i+1)%4],[x,y,z-r])
  }
  for(const s of sides){
    const y=11.6+s*1.32
    box(dark,0,y,-.055,9.8,.14,.13)
    box(dark,s*4.89,11.6,-.055,.14,2.64,.13)
    for(let i=-8;i<=8;i++)bulb(i*.60,y)
    for(let i=-1;i<=1;i++)bulb(s*4.89,11.6+i*.66)
  }
  return mesh()
}



/* Three nested exhaust shells, sharing one animated additive pass. */
function flame(){
  const p=[],uv=[],colors=[]
  for(let layer=0;layer<3;layer++){
    const tint=new T.Color([0xff4a09,0xffd434,0xc1f5ff][layer])
    function point(i,j){
      const a=i*PI/6,u=j*.25
      const r=.24*[1,.76,.48][layer]*[1,1.04,.78,.47,.06][j]
      p.push(r*cos(a),r*sin(a),-1.7*u*[1,.78,.53][layer])
      uv.push(u,layer)
      colors.push(tint.r,tint.g,tint.b)
    }
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      point(i,j);point(i,j+1);point(i+1,j)
      point(i+1,j);point(i,j+1);point(i+1,j+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const uniforms={time:{value:0},power:{value:1}}
  const mat=new T.ShaderMaterial({
    uniforms,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,power;
      varying vec3 tint;
      varying vec3 flow;
      void main(){
        float u=uv.x, a=atan(position.y,position.x);
        float phase=19.0*u-21.0*time+uv.y;
        float fork=cos(3.0*a+sin(time*5.0)+u);
        vec3 v=position;
        v.xy*=1.0+u*(.12*sin(phase+2.0*a)+.16*fork);
        v.xy+=u*u*(.11*vec2(cos(a),sin(a))+.055*vec2(sin(phase),cos(phase*.72)));
        v.z*=power*(1.0+u*(.15*fork+.04*sin(phase)));
        tint=color;
        flow=vec3(u,uv.y,fork);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.0);
      }`,
    fragmentShader:`
      uniform float time,power;
      varying vec3 tint;
      varying vec3 flow;
      void main(){
        float u=flow.x;
        float fade=1.0-smoothstep(.38+.18*flow.z,1.0,u);
        float flicker=.92+.08*sin(29.0*u-time*27.0);
        vec3 hue=mix(tint,vec3(1.0,.022,.002),smoothstep(.25,.9,u)*(1.0-step(.5,flow.y)));
        gl_FragColor=vec4(hue,fade*flicker*min(power,1.0)*(.36+.13*flow.y));
        #include <colorspace_fragment>
      }`
  })
  mat.forceSinglePass=true
  const g=new T.Mesh(geo,mat)
  g.frustumCulled=false
  return {g,live(t,k){
    uniforms.time.value=t
    uniforms.power.value=Math.min(1.6,Math.max(0,k))
    g.visible=uniforms.power.value>0
  }}
}

export const PARTS={bag,flame,ramp,gate}
