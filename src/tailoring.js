import {fitFoot} from './footwear.js';
import * as T from 'three';
const {sin,cos,PI}=Math;
const V=(...args)=>new T.Vector3(...args);
// Tailor the silhouette to the three actual rest landmarks. Both surfaces share
// the licensed armature and blend through the knee rather than pivoting a cuff.
export function hose({root,bone,side,s,partner,lining,mat,weave}){
 const bones=['Leg','UpLeg'].map(n=>bone(side+n));
 const [ankle,knee,hip]=['Foot','Leg','UpLeg'].map(n=>bone(side+n).getWorldPosition(V()));
 const profile=[[0,.046,.05,0],[.22,.047,.05,-.004],[.5,.062,.071,-.009],[.67,.066,.076,-.01],[.84,.063,.072,-.004],[.94,.065,.071,.002],[1,.067,.075,.006],[1.08,.069,.073,.002],[1.21,.076,.085,-.001],[1.43,.088,.105,-.008],[1.62,.098,.115,-.011],[1.83,.104,.122,-.018],[2,.105,.12,-.016],[2.18,.108,.129,-.014]];
 const N=64,M=99,g=new T.PlaneGeometry(1,1,N,M),P=g.attributes.position;
 const ids=[],weights=[];
 for(let j=0;j<=M;j++){
   const u=.452+(1-j/M)*1.463,t=T.MathUtils.smoothstep(u,.81,1.2);
   let k=1;while(k<profile.length-1&&profile[k][0]<u)k++;
   const a=profile[k-1],b=profile[k],q=(u-a[0])/(b[0]-a[0]);
   const [,w,d,off]=a.map((v,i)=>v+(b[i]-v)*q);
   const C=u<1?ankle.clone().lerp(knee,u):knee.clone().lerp(hip,u-1);
   for(let i=0;i<=N;i++){
     let phi=i*2*PI/N;
     const fold=Math.exp(-(((u-1.075)/.153)**2));
     const f=.0022*(.42-.58*cos(phi))*sin(68*u+3.6*sin(phi+s*u)+1.8*cos(3*phi))*fold
       +.0013*cos(19*u+3*phi)*Math.exp(-(((u-1.51)/.21)**2));
     const mass=Math.exp(-(((u-1.405)/.245)**2));
     const calf=Math.exp(-(((u-.665)/.166)**2));
     const quad=.005*Math.exp(-(((u-1.48)/.28)**2))*cos(phi*2+s*.5);
     // Cloth disappears into the turned boot top and waistband.
     const fit=(partner?.817:.891)*(.869+.131*T.MathUtils.smoothstep(u,.595,.768))*
        (1-.85*T.MathUtils.smoothstep(u,partner?1.59:1.49,1.91));
     P.setXYZ(j*(N+1)+i,C.x+sin(phi)*(w+f)*fit+s*.003*sin(PI*u)+mass*(.004*sin(phi)-s*.003)-s*.026*T.MathUtils.smoothstep(u,1.43,1.85),C.y,C.z+off+cos(phi)*(d+quad+f+.006*mass)*fit-.002*calf);
     ids.push(0,1,0,0);weights.push(1-t,t,0,0)
   }
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.computeVertexNormals();
 const m=mat(partner?0x302924:0x494839,0,.94,weave);m.roughnessMap=null;
 const o=new T.SkinnedMesh(g,m);o.name=side+' bias cut hose';root.add(o);o.bind(new T.Skeleton(bones));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
}
export function boots(ctx){
 const {root,side,s,partner,at,join,group,sheet,edge,stud,hide,lining,steel,dark,gold}=ctx;
 hose(ctx);
 const suede=hide.clone();suede.color.set(partner?0x392a21:0x754225);suede.roughness=.85;
 const lin=hide.clone();lin.color.set(0x392117);


 // Seamless wrinkled leather height and roughness fields, linear data.
 const n=256,data=new Uint8Array(n*n*4);
 let seq=415;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=2*PI*i/n,b=2*PI*j/n;
   const t=150+((seq=seq*16807%2147483647)/2147483647)*70+15*sin(12*a+3*sin(7*b))+14*sin(b*4+2*cos(3*a));
   data.set([t,t,t,255],4*(i+n*j));
 }
 const grain=new T.DataTexture(data,n,n);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,2);
 grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
 suede.bumpMap=grain;suede.bumpScale=.0028;suede.roughnessMap=grain;suede.normalMap=null;
 const leather=grain.clone();leather.colorSpace=T.SRGBColorSpace;
 leather.repeat.set(1,1);suede.map=leather;suede.color.set(0x885333);
 suede.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuse,.62);');
 };
 fitFoot(ctx,suede);
 const knee=group(root,...at('Leg').toArray());
 const kneePlate=dark.clone();kneePlate.color.set(0x54564d);kneePlate.roughness=.72;
 const guard=sheet(knee,partner?steel:kneePlate,[[-.084,.067,.081],[-.076,.071,.085],[-.054,.076,.09],[-.014,.08,.099],[.014,.081,.102],[.046,.077,.096],[.061,.074,.089],[.065,.072,.087]],-1.95,1.95,(v,a,j)=>{
   const end=cos(a), cap=sin(j*PI/7);
   if(!partner){v.y*=.795;v.z*=.87;v.x*=.865;}
   v.y+=(partner?.016:-.011)*end**2*(j/7-.5)+.01*sin(a)**2*(1-j/3.5);
   v.z+=.005*cap*end**10;v.x*=.971+.043*cap;
 });
 for(const j of [0,7])edge(knee,steel,.0021,guard.lines[j]);
 for(const i of [6,90])stud(knee,guard.lines[3][i],.004,gold);
 if(partner){const strap=sheet(knee,lin,[[-.021,.07,.078,.001],[.004,.071,.078,.001]],1.55,4.73,(v,a)=>v.y+=.013*cos(a));
 for(const j of [0,1])edge(knee,lin,.0014,strap.lines[j]);}
 if(partner){
   const lip=sheet(knee,steel,[[-.117,.072,.085],[-.096,.077,.089],[-.067,.077,.091]],-1.8,1.8,(v,a)=>v.y-=.007*cos(a));
   edge(knee,dark,.0018,lip.lines[0]);
 }
 if(partner)knee.scale.set(.95,1,.945);
 join(side+'Leg',knee);
 if(partner){
   const thigh=group(root,...at('UpLeg').toArray());
   const back=sheet(thigh,dark,[[-.345,.084,.096,.009],[-.298,.09,.105,.007],[-.217,.102,.111],[-.12,.105,.121,-.004],[-.075,.105,.122,-.006],[-.044,.102,.121,-.006],[-.024,.095,.118,-.007],[.026,.081,.101,-.008]],1.36,4.923);
   // Padded arming layer spans the openings under the plates.
   sheet(thigh,lin,[[-.4,.062,.07],[-.326,.074,.078],[-.231,.083,.088],[-.144,.086,.097],[-.082,.086,.101],[-.026,.073,.09],[.036,.065,.086]]);
   for(const j of [0,4])edge(thigh,dark,.0025,back.lines[j]);
   for(const y of [-.32,-.185]){
     const r=y<-.22?.096:.113;
     const strap=sheet(thigh,lin,[[y,r,r+.016],[y+.019,r+.003,r+.02]],1.72,4.563);
     for(const i of [9,87])stud(thigh,strap.lines[1][i],.004,gold);
   }
   const cuisse=sheet(thigh,steel,[[-.404,.081,.095,.017],[-.385,.087,.099,.015],[-.34,.092,.105,.011],[-.218,.103,.111,.008],[-.127,.111,.125],[-.06,.115,.124],[-.033,.093,.113],[.015,.069,.089]],-2.1,2.1,(v,a,j)=>{v.y+=.024*cos(a)*(1-j/7);v.z+=.009*cos(a)**10});
   for(const j of [0,1,5])edge(thigh,dark,.0023,cuisse.lines[j]);
   for(const i of [9,48,87])edge(thigh,steel,.002,cuisse.lines.map(l=>l[i]));
   thigh.scale.set(.919,1,.924);
   join(side+'UpLeg',thigh);
 }
}
