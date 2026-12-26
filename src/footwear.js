import * as T from 'three';
const {sin,cos,PI,exp}=Math;
const smooth=T.MathUtils.smoothstep;
// One indexed skin, no cuff, supplementary shoe or calf shell. Profile is
// measured from ankle centre. The sole uses the bottom bands of this mesh.
export function fitFoot({root,bone,side,s,partner,steel},leather){
 const rows=[
 [-.102,0,0,.052],[-.102,.051,.132,.056],[-.099,.055,.137,.056],
 [-.092,.056,.138,.056],[-.089,.056,.138,.056],[-.079,.056,.138,.056],
 [-.066,.055,.136,.055],[-.058,.054,.126,.05],[-.044,.053,.105,.034],
 [-.031,.052,.088,.019],[-.013,.051,.074,.009],[.006,.05,.067,.005],
 [.024,.049,.061,.002],[.043,.048,.06,0],[.066,.048,.059,-.003],
 [.097,.049,.06,-.005],[.134,.053,.063,-.007],[.166,.058,.07,-.009],
 [.196,.062,.075,-.011],[.219,.064,.078,-.011],
 ...(partner?[[.25,.068,.082,-.01],[.29,.066,.08,-.006],[.338,.066,.081,0],[.36,.065,.08,.002]]:[[.227,.064,.078,-.011],[.23,.064,.078,-.011],[.23,.06,.074,-.011],[.218,.058,.071,-.011]])];
 // Keep the sole and foot last unchanged. Taper above the ankle.
 for(const row of rows){
   const taper=smooth(row[0],-.015,.105);
   row[1]*=1-.062*taper; row[2]*=1-.053*taper;
 }
 const foot=bone(side+'Foot'), calf=bone(side+'Leg'), origin=foot.getWorldPosition(new T.Vector3());
 const axis=calf.getWorldPosition(new T.Vector3()).sub(origin);
 const N=144,M=(rows.length-1)*(partner?14:6),geo=new T.PlaneGeometry(1,1,N,M);
 const pos=geo.attributes.position,ids=[],weights=[],colors=[];
 const curve=new T.CatmullRomCurve3(rows.map(([y,w,d])=>new T.Vector3(y,w,d)),false,'catmullrom',.32);
 const offsets=new T.CatmullRomCurve3(rows.map((r,i)=>new T.Vector3(r[3],i,0)),false,'catmullrom',.4);
 for(let j=0;j<=M;j++){
   const u=1-j/M, k=u*(rows.length-1), {x:y,y:w,z:d}=curve.getPoint(u),off=offsets.getPoint(u).x;
   for(let i=0;i<=N;i++){
     const a=2*PI*i/N,b=cos(a),c=sin(a),tip=Math.max(0,b),v=off+d*b;
     const step=smooth(k,0,2)*(1-smooth(k,8,12)),rise=smooth(k,10,19);
     const arch=exp(-(((v-.034)/.042)**2)),fold=exp(-(((y-.039)/.041)**2));
     const rib=partner?0:.00109*fold*sin(191*y+1.8*sin(2*a)+.7*cos(3*a));
     const lateral=(w+rib)*c*(1+step*(.155*tip-.173*arch+.07)) - s*.009*step*tip**3;
     const ribbing=partner?smooth(v,.054,.073)*(1-smooth(v,.177,.191))*smooth(k,4,7)*Math.pow(.5+.5*cos(205*v+2*c*c),4):0;
     const y1=-.0041*ribbing+Math.max(-.102,y)+step*(.005*tip**7+.005*arch)+.0045*rise*b;
     const z=v+rib*b+(partner?.008*tip**13*rise:0);
     pos.setXYZ(j*(N+1)+i,origin.x+lateral+axis.x*rise*y/axis.y,origin.y+y1+.00117,origin.z+z+axis.z*rise*y/axis.y);
     const t=smooth(y,.007,.148);ids.push(0,1,0,0);weights.push(1-t,t,0,0);
     const shade=(.97+.024*sin(4*a+k*.24)+.037*rise)*(1-.51*(1-smooth(k,3.5,4.2)));
     const leatherWear=1+.018*sin(23*a+2*cos(4*k))+.024*sin(13*k+4*sin(3*a))+.019*cos(9*a+4*k)+.062*cos(k*.66+sin(3*a))-.085*smooth(k,18,22);
     const l=shade*(1-.59*ribbing)*(partner?1:leatherWear);colors.push(l,l,l);
   }
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const material=(partner?steel:leather).clone();material.vertexColors=true;
 if(!partner){
   material.color.setHex(0x855638);material.roughness=.78;material.bumpScale=.00069;
   // Stitched back seam, compressed vamp and edge burnish on the original UVs.
   const cv=document.createElement('canvas');cv.width=512;cv.height=768;
   const ctx=cv.getContext('2d'), pixels=ctx.createImageData(512,768);
   let seed=2019;
   for(let j=0;j<768;j++)for(let i=0;i<512;i++){
     const a=2*PI*i/512,v=j/768, seam=Math.abs(i-256-2*sin(6*v));
     const grain=(seed=seed*16807%2147483647)/2147483647;
     const crease=exp(-(((v-.44)/.16)**2))*Math.max(0,cos(a));
     let g=211+17*sin(a*3+v*4)+9*cos(29*v+2*sin(a*5))+27*(grain-.5)
       +crease*(19*sin(161*v+3*cos(a*2))-18)-38*exp(-(((v-.07)/.009)**2));
     if(v<.68 && seam<5) g+=seam<2?-76:((j%10)<6?38:-18);
     pixels.data.set([g,g,g,255],4*(512*j+i));
   }
   ctx.putImageData(pixels,0,0);
   material.map=new T.CanvasTexture(cv);material.map.colorSpace=T.SRGBColorSpace;
   material.roughnessMap=material.map.clone();material.roughnessMap.colorSpace=T.NoColorSpace;
   material.bumpMap=material.bumpMap.clone();
   material.bumpMap.repeat.set(5,5);
 }else{material.roughness=.56;material.roughnessMap=null; material.color.setHex(0x828b8b);}
 const mesh=new T.SkinnedMesh(geo,material);mesh.name=side+' fitted footwear';
 root.add(mesh);mesh.bind(new T.Skeleton([foot,calf]));mesh.frustumCulled=false;
 mesh.castShadow=mesh.receiveShadow=true;
}
