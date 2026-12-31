/* 늦었다! 티오프 - 탈것 여섯 가지. 코덱스가 만들었다(코덱스_작업실/티오프_부품/vehicles.js 그대로) */
import * as T from '../../vendor/three-lite.js'

const { PI, cos, sin } = Math, sides = [-1,1], V = T.Vector3
const black=0x151c24, rubber=0x242831, iron=0x465361, steel=0xaab6be, edge=0xe2ebed,
  red=0xe43121, amber=0xff9920, lamp=0xeeffff, tan=0xc59a69, teal=0x04c5a0

/* Bake positions and paint once. Separate only glass and rotating assemblies. */
function batch(){
  const p=[], c=[]
  function add(geo,color,x,y,z,rx=0,ry=0,rz=0){
    const tint=new T.Color(color), pos=geo.attributes.position, v=new V()
    const q=rx instanceof T.Quaternion ? rx : new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz))
    for(let i=0;i<(geo.index?.count??pos.count);i++){
      v.fromBufferAttribute(pos,geo.index?geo.index.getX(i):i).applyQuaternion(q)
      p.push(x+v.x,y+v.y,z+v.z)
      c.push(tint.r,tint.g,tint.b)
    }
  }
  function raw(a){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
    return geo
  }
  function box(color,x,y,z,w,h,d,...rot){add(new T.BoxGeometry(w,h,d),color,x,y,z,...rot)}
  /* Convex section in the yz plane, extruded across the vehicle. */
  function panel(color,x,width,section){
    const a=[], l=x-width/2,r=x+width/2
    section.forEach((b,i)=>{
      const e=section[(i+1)%section.length]
      a.push(l,...b,r,...b,r,...e,l,...b,r,...e,l,...e)
      if(i>0&&i<section.length-1)a.push(l,...section[0],l,...e,l,...b,r,...section[0],r,...b,r,...e)
    })
    add(raw(a),color,0,0,0)
  }
  function bevel(color,x,y,z,w,h,d,b=.012){
    b=Math.min(b,h*.32,d*.32,w*.32)
    const a=[],u=w/2,v=h/2,f=d/2
    const ring=(X,Y,Z)=>[[X,Y-b,Z],[X,Y,Z-b],[X,Y,-Z+b],[X,Y-b,-Z],
      [X,-Y+b,-Z],[X,-Y,-Z+b],[X,-Y,Z-b],[X,-Y+b,Z]]
    const rings=[ring(-u,v-b,f-b),ring(-u+b,v,f),ring(u-b,v,f),ring(u,v-b,f-b)]
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      for(let k=0;k<3;k++){
        const A=rings[k],B=rings[k+1]
        a.push(...A[i],...B[i],...B[j],...A[i],...B[j],...A[j])
      }
      if(i>0&&i<7)for(const k of [0,3]){
        const A=rings[k]
        a.push(...A[0],...A[k?i:j],...A[k?j:i])
      }
    }
    add(raw(a),color,x,y,z)
  }
  function rod(color,r,a,b,n=8){
    const v=new V(...b).sub(new V(...a)), mid=new V(...a).addScaledVector(v,.5)
    add(new T.CylinderGeometry(r,r,v.length(),n),color,mid.x,mid.y,mid.z,
      new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()))
  }
  function tor(color,x,y,z,r,t,rx=0,ry=0,n=20){
    add(new T.TorusGeometry(r,t,5,n),color,x,y,z,rx,ry)
  }
  function mesh(glass=false){
    const geo=raw(p)
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.computeVertexNormals()
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
      roughness:glass?.13:.52,metalness:glass?.05:.22,transparent:glass,opacity:glass?.32:1,depthWrite:!glass}))
    m.castShadow=!glass
    m.receiveShadow=true
    return m
  }
  return {box,bevel,panel,rod,tor,mesh,add,p}
}

function chassis(){
  const g=new T.Group(), b=batch(), glass=batch(), spins=[]
  const {box,rod,bevel}=b
  function rotate(part,x,y,z,r){
    const m=part.mesh()
    m.position.set(x,y,z)
    g.add(m)
    spins.push([m,r])
  }
  function axle(z,r,track,w,accent,tractor=false){
    if(track)rod(iron,r*.16,[-track,r,z],[track,r,z])
    for(const s of track?sides:[1]){
      const a=batch(), x=s*track, n=track?20:32
      const disc=(color,radius,offset,length,steps=n)=>a.rod(color,radius,
        [s*(offset-length/2),0,0],[s*(offset+length/2),0,0],steps)
      disc(black,r*.94,0,w*.95)
      disc(rubber,r*(tractor?.935:.976),0,w*.78)
      disc(iron,r*.64,0,w)
      disc(steel,r*.57,.5*w,.024*w)
      disc(black,r*.51,.52*w,.024*w)
      disc(iron,r*.4,.54*w,.02*w)
      disc(accent,r*.18,.59*w,.15*w,10)
      for(let i=0;i<n;i++){
        const t=i*2*PI/n
        const radial=(color,X,R,W,H,D,skew=0)=>a.box(color,s*X,R*cos(t),R*sin(t),W,H,D,t,skew)
        radial(tractor?0x323130:0x2b3036,0,r*(tractor?.935:.984),w*.86,r*(tractor?.13:.032),r*(tractor?.13:.106),track?(i%2?.19:-.19):0)
        if(i%4===0){
          radial(steel,w*.56,r*.34,w*.08,r*.39,r*.105,.12)
          radial(edge,w*.66,r*.12,w*.04,r*.052,r*.052)
        }
      }
      if(!track){
        disc(steel,r*.53,-.5*w,.05*w)
        a.tor(accent,-w*.54,0,0,r*.44,r*.027,0,PI/2)
      }
      rotate(a,x,r,z,r)
      box(red,x+s*w*.56,r*1.07,z-r*.35,w*.13,r*.29,r*.14)
      if(track){
        const X=s*(track-w*.62)
        rod(steel,.021,[X,r,z],[X,1.52*r,z+.06])
        rod(black,.039,[X,1.27*r,z+.03],[X,1.56*r,z+.065])
      }
    }
  }
  function lens(x,y,z,w,h){
    bevel(black,x,y,z,w+.024,h+.024,.054)
    box(lamp,x,y,z+.029,w,h,.008)
    glass.box(0x88d5ed,x,y,z+.038,w+.01,h+.008,.012)
    for(const s of sides)box(steel,x+s*w*.35,y,z+.035,.004,h,.005)
  }
  function grip(s,y,z){
    const x=s*.26
    rod(black,.021,[x-.068,y,z],[x+.068,y,z],12)
    for(let j=-3;j<=3;j++)rod(iron,.022,[x+j*.017,y,z],[x+j*.017+.003,y,z])
    rod(steel,.006,[s*.19,y,z],[s*.31,y-.027,z+.047])
  }
  function driver([x,y,z],width){
    bevel(black,x,y+.37,z,width,.09,.44)
    bevel(tan,x,y+.435,z,width,.07,.45)
    bevel(tan,x,y+.69,z-.22,width,.4,.085)
    rod(iron,.034,[x,y+.44,z+.65],[x,y+1,z+.46])
    b.tor(black,x,y+1,z+.46,.17,.016,-.42)
    for(const s of sides)rod(black,.018,[x+s*.168,y+.041,z+.442],[x+s*.168,y-.041,z+.478])
    rod(iron,.018,[x-.16,y+1,z+.46],[x+.16,y+1,z+.46])
    rod(black,.044,[x,y+1,z+.43],[x,y+1,z+.49])
  }
  function wear(x,y,z,d){
    for(let i=0;i<12;i++){
      const u=(i*.618%1)-.5
      box(i%3?iron:edge,x,y+.013*sin(i*7),z+d*u,.002,.003+i%3*.002,.014+i%5*.009,.09*sin(i))
    }
  }
  function finish(data){
    g.add(b.mesh())
    if(glass.p.length)g.add(glass.mesh(true))
    return {...data,g,live(t,k,travel=0){
      for(const [m,r] of spins)m.rotation.x=travel/r%(2*PI)
    }}
  }
  return {b,glass,axle,rotate,lens,grip,driver,wear,finish}
}
function kick(){
  const {b,axle,grip,lens,wear,finish}=chassis(),{rod,box,bevel}=b
  for(const s of sides){
    axle(s*.48,.128,0,.081,teal)
    for(const h of sides){
      const x=.062*h
      rod(iron,.019,[x,.128,s*.48],[x,s>0?.32:.135,s>0?.45:-.29])
      rod(steel,.012,[x,.128,s*.48],[h*.086,.128,s*.48],6)
      if(s>0)rod(black,.024,[x,.22,.466],[x,.314,.45])
    }
    b.add(new T.TorusGeometry(.15,.016,5,16,2.18),black,0,.135,s*.48,.48,PI/2)
    box(teal,.096*s,.124,0,.012,.039,.58)
    wear(.103*s,.106,0,.59)
    grip(s,1.23,.4)
    rod(black,.004,[s*.18,1.23,.41],[s*.086,1.08,.45])
    rod(black,.004,[s*.086,1.08,.45],[0,.79,.46])
  }
  bevel(iron,0,.128,0,.19,.076,.69)
  box(black,0,.168,0,.178,.004,.66)
  for(let i=-12;i<=12;i++)box(rubber,0,.171,i*.025,.159,.002,.006)
  rod(iron,.045,[0,.13,.28],[0,.31,.45])
  rod(teal,.033,[0,.29,.45],[0,1.23,.4],16)
  for(const y of [.31,.36,.42,1.14,1.21])rod(black,.038,[0,y,.466-y*.054],[0,y+.024,.465-y*.054])
  rod(iron,.019,[-.27,1.23,.4],[.27,1.23,.4])
  bevel(black,0,1.24,.398,.107,.071,.115)
  box(steel,0,1.277,.392,.075,.004,.072)
  lens(0,1.226,.468,.076,.035)
  box(red,0,.227,-.599,.072,.028,.025)
  return finish({seat:[0,.17,0],own:'kick',seats:[],bag:[0,.85,-.29,0,.4],jet:[[0],.15,-.63],rear:null})
}

function wheel(){
  const {b,axle,lens,wear,finish}=chassis(),{box,rod,bevel}=b
  axle(0,.254,0,.112,amber)
  bevel(black,0,.48,0,.158,.173,.392,.036)
  for(const s of sides){
    const x=s*.078
    b.panel(iron,x,.03,[[.19,.067],[.366,.185],[.53,.11],[.53,-.11],[.366,-.185],[.19,-.067]])
    bevel(rubber,s*.098,.396,0,.025,.174,.234)
    rod(steel,.024,[x,.23,-.069],[x,.51,-.09])
    rod(amber,.016,[x,.24,.064],[x,.502,.099])
    rod(steel,.017,[x,.25,0],[s*.108,.25,0],6)
    box(iron,x,.199,0,.038,.125,.078)
    bevel(black,s*.17,.137,0,.161,.026,.309)
    for(let i=-6;i<=6;i++)box(steel,s*.17,.151,i*.021,.131,.002,.004)
    wear(s*.251,.138,0,.245)
    rod(iron,.016,[0,.544,s*.094],[0,.619,s*.094])
    for(let j=0;j<6;j++)box(amber,s*.095,.48,.13-j*.012,.006,.022,.006,-.3)
  }
  rod(black,.019,[0,.618,-.11],[0,.618,.11])
  lens(0,.449,.197,.098,.056)
  box(red,0,.455,-.199,.11,.052,.014)
  return finish({seat:[0,.15,0],own:'wheel',seats:[],bag:[0,.85,-.29,0,.4],jet:[[0],.26,-.29],rear:null})
}

function golf(){
  const {b,glass,axle,driver,lens,wear,finish}=chassis(),{box,bevel,rod}=b
  const green=0x126354, seat=[-.29,.36,.18]
  bevel(black,0,.298,0,1.17,.124,2.88)
  for(const z of [-1.02,1.04])axle(z,.232,.496,.195,green)
  for(const z of [.18,-.72]){
    bevel(green,0,.525,z,1.15,.33,.48)
    if(z>0)driver(seat,1.14)
    else {
      bevel(tan,0,.77,z,1.14,.12,.46)
      bevel(tan,0,1,z-.22,1.14,.36,.088)
    }
    for(const s of sides){
      const x=s*.584
      rod(black,.02,[x,.68,z-.17],[x,1,z-.17])
      rod(black,.02,[x,1,z-.17],[x,.89,z+.18])
      rod(black,.02,[x,.89,z+.18],[x,.7,z+.16])
    }
  }
  bevel(green,0,.576,1.16,1.21,.32,.58,.04)
  bevel(iron,0,.79,1.12,1.19,.13,.6)
  bevel(black,0,.317,1.47,1.29,.105,.127)
  bevel(green,0,.56,-1.191,1.22,.29,.55)
  for(const s of sides){
    const x=.558*s
    rod(iron,.023,[x,.78,1.22],[x,1.96,.96])
    rod(iron,.024,[x,.59,-1.06],[x,1.96,-1.13])
    box(steel,x,.39,0,.06,.05,1.62)
    lens(.395*s,.632,1.46,.245,.09)
    box(red,.492*s,.558,-1.474,.166,.085,.025)
    wear(.607*s,.5,1.16,.48)
    for(const y of [.49,.66])rod(steel,.013,[x,y,1.45],[x,y,1.47],6)
  }
  glass.box(0x82bed6,0,1.39,1.088,1.1,1.11,.012,-.217)
  box(black,0,1.38,1.09,1.134,.03,.023)
  bevel(0xf1dfbc,0,1.98,-.07,1.363,.093,2.66,.03)
  for(let i=-2;i<=2;i++)box(0xe1cba6,i*.24,2.031,-.07,.052,.013,2.48)
  for(const y of [.697,1.077])box(black,0,y,-1.31,1.23,.04,.45)
  rod(0x7d3722,.157,[-.54,.87,-1.31],[.352,.87,-1.31],16)
  for(const x of [-.51,-.32,.22,.34])rod(black,.166,[x,.87,-1.31],[x+.034,.87,-1.31],16)
  for(let i=-2;i<=2;i++){
    rod(steel,.008,[.35,.87+i*.044,-1.31],[.676,.87+i*.05,-1.31])
    box(i%2?steel:black,.668,.87+i*.05,-1.31,.048,.043,.112,.4)
  }
  for(const s of sides){
    box(black,s*.585,.326,-.379,.082,.062,1.982)
    for(const z of [-1.02,1.04]){
      box(black,s*.57,.476,z,.086,.056,.555)
      for(const j of sides)box(black,s*.57,.423,z+j*.285,.086,.051,.153,j*.71)
    }
    box(iron,s*.559,.887,-1.492,.047,.424,.037)
    box(black,s*.559,1.333,1.099,.128,.174,.043,-.21)
    box(steel,s*.559,1.332,1.073,.111,.151,.012,-.21)
    rod(iron,.016,[s*.56,1.825,-1.118],[s*.56,1.93,-.71])
    box(amber,s*.561,.63,1.455,.052,.089,.038)
  }
  for(let i=-4;i<=4;i++)box(black,i*.047,.556,1.456,.026,.131,.017)
  return finish({seat,bag:[-.06,1.096,-1.31,0,.48],rear:[.52,-1.492],jet:[[-.43,.43],.31,-1.54],
    seats:[[.29,.36,.18],[-.29,.36,-.72],[.29,.36,-.72],[0,2.04,-.2]]})
}

function yogurt(){
  const {b,axle,lens,grip,wear,finish}=chassis(),{box,bevel,rod}=b
  const cream=0xffefd4, orange=0xe45824
  for(const z of [-.455,.635])axle(z,.169,.332,.114,orange)
  bevel(black,0,.207,-.16,.822,.126,2.038)
  bevel(orange,0,.39,.184,.821,.23,1.345)
  bevel(cream,0,.83,.22,.834,.723,1.27,.032)
  bevel(iron,0,1.19,.22,.848,.04,1.29)
  for(const z of [-.1,.54])bevel(cream,0,1.241,z,.854,.072,.629)
  for(const s of sides){
    const x=s*.42
    lens(s*.276,.415,.869,.147,.064)
    box(red,s*.32,.213,-1.183,.106,.047,.026)
    box(orange,x,.838,.22,.015,.139,1.25)
    for(let i=0;i<11;i++)box(black,x,.567,.18+i*.049,.012,.11,.019,-.13)
    for(const z of [-.329,.72]){
      box(steel,x,1.172,z,.026,.124,.063)
      rod(iron,.009,[x,1.145,z],[x*1.045,1.145,z],6)
      rod(iron,.015,[x,.44,z],[x,2.13,z])
      rod(steel,.011,[x,1.78,z],[x,2.13,z-.32])
      box(black,x,1.797,z,.058,.055,.047)
    }
    wear(s*.412,.345,.2,1.22)
    grip(s,1.33,-.49)
    rod(iron,.017,[s*.18,1.33,-.49],[s*.18,1.22,-.391])
    rod(black,.006,[s*.19,1.33,-.49],[s*.27,1.05,-.45])
    rod(black,.006,[s*.27,1.05,-.45],[s*.22,.76,-.41])
    box(orange,s*.52,2.08,-.05,.019,.12,2.04)
  }
  rod(iron,.017,[-.26,1.33,-.49],[.26,1.33,-.49])
  for(let i=0;i<14;i++)box(iron,0,.271,-.507-i*.049,.72,.002,.013)
  for(let i=-4;i<=4;i++){
    const col=i%2?cream:orange
    for(const s of sides)box(col,i*.115,2.19,s*.51-.05,.115,.023,1.027,s*.1)
    box(col,i*.115,2.077,-1.073,.115,.123,.017)
  }
  for(const s of sides){
    rod(iron,.014,[s*.42,2.12,-1.061],[s*.42,2.12,.96])
    rod(iron,.014,[-.52,2.13,s*.99-.05],[.52,2.13,s*.99-.05])
    rod(steel,.012,[s*.42,1.94,-.33],[s*.42,2.12,.13])
    box(iron,s*.364,.244,-.852,.04,.081,.627)
    box(steel,s*.431,.986,-.015,.008,.104,.503)
    for(let j=0;j<5;j++)box(cream,s*.438,.986,-.18+j*.082,.013,.082,.053)
  }
  return finish({seat:[0,.27,-.89],bag:[0,1.284,.49,0,.48],jet:[[-.29,.29],.19,-1.2],rear:[.21,-1.19],
    seats:[[-.56,.29,-.15],[.56,.29,-.15],[-.56,.29,.64],[.56,.29,.64]]})
}
function tiller(){
  const {b,axle,lens,wear,rotate,finish}=chassis(),{box,rod,bevel}=b
  const paint=0xbc321b, bed=0x406c70, seat=[0,.39,-.5]
  axle(-1.62,.313,.661,.185,paint)
  axle(1.08,.421,.418,.246,paint,true)
  bevel(iron,0,.31,-1.068,.65,.16,1.96)
  rod(iron,.095,[0,.31,-.12],[0,.48,.95])
  rod(steel,.092,[0,.365,.014],[0,.53,.014])
  for(const s of sides){
    box(iron,s*.211,.369,-.24,.268,.042,.645)
    box(iron,s*.306,.384,-1.64,.06,.093,1.762)
    box(bed,s*.768,.738,-1.624,.051,.494,1.747)
    for(const y of [.55,.72,.894,.983])box(0x63878a,s*.801,y,-1.624,.032,.037,1.745)
    for(const z of [-2.43,-1.61,-.855]){
      box(iron,s*.822,.746,z,.032,.488,.063)
      for(const y of [.554,.94])rod(steel,.014,[s*.83,y,z],[s*.85,y,z],6)
      wear(s*.819,.556,z,.26)
    }
    box(red,s*.6,.446,-2.526,.21,.082,.039)
    box(amber,s*.735,.446,-2.526,.062,.082,.039)
    const x=.17*s
    rod(paint,.024,[s*.126,.59,.76],[x,1.39,.027])
    rod(black,.022,[x,1.39,-.119],[x,1.39,.035])
    rod(steel,.008,[x,1.36,-.111],[x,1.346,.077])
    rod(black,.007,[x,1.35,.02],[s*.24,.77,.536])
    rod(black,.007,[s*.24,.77,.536],[s*.14,.528,.953])
    box(paint,s*.426,.871,1.08,.289,.041,.789)
    box(iron,s*.31,.698,1.084,.047,.36,.137)
  }
  box(bed,0,.485,-1.625,1.55,.073,1.777)
  for(const z of [-2.486,-.772])box(bed,0,.737,z,1.56,.478,.053)
  for(let i=-3;i<=3;i++)box(iron,i*.202,.738,-2.519,.046,.431,.021)
  box(black,0,.599,-.5,.326,.413,.27)
  bevel(rubber,0,.81,-.5,.506,.1,.42)
  bevel(black,0,1,-.709,.5,.294,.054)
  bevel(iron,0,.546,1.16,.459,.394,1.136)
  bevel(paint,0,.896,1.302,.532,.351,.949,.039)
  box(black,0,.852,1.783,.44,.183,.025)
  for(let i=-5;i<=5;i++)box(steel,i*.039,.85,1.8,.012,.168,.015)
  lens(0,1.012,1.782,.266,.081)
  rod(black,.056,[0,1.068,1.34],[0,1.11,1.34])
  rod(iron,.041,[.195,1,1.556],[.195,1.639,1.556])
  rod(black,.065,[.195,1.178,1.556],[.195,1.504,1.556])
  rod(iron,.042,[.195,1.63,1.556],[.195,1.69,1.483])
  for(let i=0;i<9;i++)box(black,.27,.91,1.144+i*.056,.012,.196,.023,-.2)
  for(const z of [.75,1.405]){
    const a=batch()
    a.rod(black,.131,[-.047,0,0],[.047,0,0],20)
    a.rod(steel,.115,[-.056,0,0],[.056,0,0],20)
    for(let j=0;j<3;j++)a.box(iron,-.058,0,0,.012,.203,.026,j*PI/3)
    a.rod(paint,.042,[-.078,0,0],[0,0,0])
    rotate(a,-.306,.722,z,.115)
    rod(iron,.035,[-.31,.722,z],[0,.722,z])
  }
  for(const s of sides)box(black,-.306,.722+s*.129,1.078,.068,.019,.668)
  for(const s of sides){
    rod(steel,.019,[s*.24,.36,-.011],[s*.14,.291,-.58])
    box(iron,s*.658,.672,-1.62,.309,.038,.835)
    for(let i=0;i<5;i++)box(black,s*.401,.5-i*.016,-1.62,.061,.012,.967-i*.115)
    for(const z of [-2.16,-1.08])rod(steel,.02,[s*.401,.526,z],[s*.401,.341,z])
    box(iron,s*.536,.628,-2.535,.19,.043,.042)
    box(black,s*.431,.419,-2.449,.292,.039,.168)
  }
  rod(iron,.012,[.252,.383,-.375],[.29,.872,-.171])
  rod(black,.027,[.29,.872,-.171],[.29,.931,-.146])
  return finish({seat,bag:[0,.525,-1.63,0,.65],jet:[[-.566,.566],.447,-2.57],rear:[.703,-2.541],
    seats:[[-.523,.521,-1.13],[.523,.521,-1.13],[-.523,.521,-2.106],[.523,.521,-2.106]]})
}

function truck(){
  const {b,glass,driver,axle,wear,finish}=chassis(),{box,bevel,rod,panel}=b
  const seat=[-.433,.493,.01], inox=0xb8c1c5
  for(const z of [-1.57,1.57])axle(z,.396,.922,.282,iron)
  bevel(black,0,.405,0,1.5,.176,4.916)
  driver(seat,.584)
  bevel(tan,.433,.903,.01,.585,.12,.45)
  bevel(tan,.433,1.181,-.21,.585,.457,.113)
  bevel(black,0,1.036,.849,1.892,.227,.37)
  bevel(iron,0,.679,1.737,1.495,.437,1.428)
  panel(inox,0,2.008,[[.841,2.46],[1.072,2.46],[1.195,1.026],[.841,1.026]])
  bevel(iron,0,.718,-1.554,1.51,.345,1.776)
  for(let i=-5;i<=5;i++)box(black,i*.139,.901,-1.572,.038,.026,1.674)
  bevel(inox,0,.885,-2.426,2.006,.816,.136)
  bevel(black,0,1.897,.106,1.963,.088,1.647)
  bevel(inox,0,1.948,.106,1.948,.022,1.611)
  glass.box(0x689bb6,0,1.524,1.017,1.817,.817,.022,-.42)
  glass.box(0x689bb6,0,1.503,-.64,1.807,.736,.021)
  box(iron,0,.799,-.635,1.855,.687,.1)
  for(const s of sides){
    const x=s*.965
    box(black,x,.812,.016,.097,.81,2.099)
    panel(inox,x,.114,[[.466,.9],[1.183,.9],[1.211,-.483],[.466,-.483]])
    box(steel,x,.815,-.759,.114,.731,.519)
    box(iron,x,.454,0,.179,.105,2.091)
    box(black,s*1.025,1.087,-.294,.022,.038,.217)
    glass.panel(0x6e9db5,s*.931,.014,[[1.195,1.122],[1.852,.842],[1.852,-.566],[1.195,-.566]])
    rod(iron,.052,[s*.929,1.139,1.183],[s*.929,1.865,.856])
    box(inox,s*.922,1.524,-.621,.115,.751,.123)
    box(black,s*.934,1.521,-.452,.045,.694,.046)
    bevel(iron,s*1.075,1.282,.82,.279,.113,.154)
    box(edge,s*1.128,1.288,.74,.154,.069,.014)
    box(inox,s*.889,1.061,-1.562,.241,.47,1.746)
    box(black,s*.892,1.307,-1.562,.25,.031,1.763)
    for(const z of [-1.57,1.57]){
      box(steel,x,.631,z+Math.sign(z)*.716,.114,.445,.334)
      const arch=[[-.547,.439],[-.49,.704],[-.301,.856],[.301,.856],[.49,.704],[.547,.439]]
      for(let i=1;i<arch.length;i++){
        const [a,h]=arch[i-1],[d,y]=arch[i]
        box(black,s*1.027,(h+y)/2,z+(a+d)/2,.131,.093,Math.hypot(d-a,y-h)+.025,-Math.atan2(y-h,d-a))
      }
    }
    wear(s*1.055,.461,0,1.873)
    box(amber,s*.975,1.009,2.461,.052,.097,.034)
    box(red,s*.912,.954,-2.507,.084,.269,.026)
    for(const j of sides)rod(steel,.016,[s*.798,.423,j*2.48],[s*.798,.423,j*2.55],6)
  }
  for(const s of sides)bevel(iron,0,.435,s*2.442,2.039,.207,.176)
  box(black,0,.845,2.461,1.934,.372,.044)
  box(lamp,0,1.002,2.49,1.877,.05,.022)
  glass.box(0x91c6ec,0,1.006,2.505,1.902,.083,.013)
  for(let i=-7;i<=7;i++)box(iron,i*.113,.703,2.49,.062,.081,.012)
  box(red,0,1.082,-2.506,1.891,.056,.023)
  box(black,0,1.208,-2.502,.349,.059,.023)
  for(const s of sides){
    box(inox,s*.977,1.02,1.019,.107,.352,.217)
    box(iron,s*.976,.664,.945,.106,.365,.082)
    box(black,s*.929,1.215,.313,.055,.037,1.657)
    box(iron,s*.935,1.475,.896,.035,.621,.026)
    box(iron,s*.976,.771,.22,.105,.024,1.347)
    for(const z of [-1.57,1.57]){
      box(black,s*.864,.839,z,.357,.038,.784)
      for(const j of sides)box(iron,s*.947,.606,z+.482*j,.182,.412,.057)
    }
    box(iron,s*.889,1.194,-2.493,.08,.08,.048)
    for(let i=0;i<5;i++)box(black,s*.821,.851-i*.04,2.492,.18,.021,.015)
  }
  return finish({seat,bag:[0,.92,-1.588,0,.65],rear:[.801,-2.51],jet:[[-.691,.691],.416,-2.552],
    seats:[[.433,.493,.01],[-.445,.914,-1.065],[.445,.914,-1.065],[0,.914,-2.136]]})
}

export const VEHICLES={kick,wheel,golf,yogurt,tiller,truck}




