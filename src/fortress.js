// V17 fit study. All architecture stays in arena space across the reverse move.
import * as T from 'three';
export function fortress({world,group,mesh,stone,box,mat}){
 const {cos,sin,PI}=Math, tau=2*PI;
 const ward=group(world,.81,0,20.8);
 const slate=mat(0x414d5b,0,.92), shade=mat(0x242c34,0,1);
 const ash=stone.clone();ash.color.set(0xb2b2a8);
 const trim=stone.clone();trim.color.set(0xfff5e1);
 const mortar=stone.clone();mortar.color.set(0x787771);
 let seed=1071;const unit=()=>((seed=seed*16807%2147483647)/2147483647);
 // Staining follows world elevation and narrow runoff paths under coping.
 stone=stone.clone();
 stone.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec3 blockP;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
   vec4 q=vec4(position,1.);
   #ifdef USE_INSTANCING
   q=instanceMatrix*q;
   #endif
   blockP=(modelMatrix*q).xyz;`);
   shader.fragmentShader="varying vec3 blockP;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
   float x=blockP.x+.43*blockP.z,y=blockP.y;
   float run=sin(16.*x+.18*y)+sin(41.*x+.6*y)+sin(8.*x-1.6*y);
   float patina=.55+.22*sin(x*2.+y)+.1*sin(11.*y+x*3.)+.12*run;
   diffuseColor.rgb*=mix(vec3(.57,.59,.54),vec3(1.17,1.15,1.11),clamp(patina,0.,1.));
   diffuseColor.rgb*=1.-.29*smoothstep(1.5,2.8,run);
   float soot=smoothstep(.62,.96,sin(3.7*x+.12*sin(y*8.)));
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.31*soot),vec3(.56,.63,.75),.165);
   `);
 };
 const stones=[];
 function block(x,y,z,w,h,d,angle=0,stain=1){
   const ob=new T.Object3D();ob.position.set(x,y,z);ob.rotation.y=angle;ob.scale.set(w,h,d);ob.updateMatrix();
   stones.push([ob.matrix,new T.Color(0xfffaed).multiplyScalar((.65+.62*unit())*stain)]);
 }
 function course(x,z,width,base,top,rad=0){
  for(let j=0,y=base;y<top;j++){
   const h=Math.min(.064+unit()*.047,top-y),span=rad?tau*rad:width;
   let s=0;
   while(s<span){
    const w=Math.min(span-s,.121+unit()*.134),a=rad?(s+w/2)/rad+j*.554:0;
    const r=rad+.028+.019*unit();
    const stain=(.86+.14*sin(21*a+x+s*.91))*(top-y<.24?.77:1);
    block(x+(rad?r*sin(a):s+w*.5-span*.5),y+h/2,z-(rad?r*cos(a):.03*unit()),Math.max(.002,w-.0035),Math.max(.002,h-.004),.087,-a,stain);
    s+=w;
   }
   y+=h;
  }
 }
 function lancet(parent,x,y,z,scale){
  const g=group(parent,x,y,z);g.scale.setScalar(scale);
  box(g,shade,0,.115,.027,.135,.23,.048);
  mesh(g,new T.CylinderGeometry(.061,.061,.05,16),shade,0,.23,.014).rotation.x=PI/2;
  for(const s of [-1,1])box(g,ash,.084*s,.115,0,.043,.235,.198);
  for(let i=0;i<7;i++){
   const a=PI*(i+.5)/7;
   box(g,trim,.084*cos(a),.23+.084*sin(a),0,.049,.04,.189).rotation.z=a;
  }
  box(g,trim,0,-.014,-.012,.256,.037,.147);
 }
 function drum(x,z,r,H,roof){
  const p=group(ward,x,0,z);
  const ring=(R,S,h,y,m)=>mesh(p,new T.CylinderGeometry(R,S,h,48),m,0,y,0);
  ring(r,r*1.085,H-1.47,(H-1.47)/2,mortar);
  ring(r,r,1.47,H-.735,mortar);
  course(x,z,0,2.05,H-.46,r);
  ring(r+.114,r+.086,.072,H-2.08,trim);
  ring(r+.081,r+.122,.052,H-2.142,ash);
  for(const y of [H-1.61,H-.61,H-.52])ring(r+.133,r+.105,.063,y,trim);
  ring(r+.14,r+.071,.18,H-.43,ash);
  ring(r+.157,r+.16,.121,H-.308,trim);
  ring(r+.104,r+.072,.078,H-.704,shade);
  ring(r+.155,r+.142,.03,H-.39,mortar);
  const N=r<.51?16:r>.81?28:20;
  for(let j=0;j<N;j++){
   const a=j*tau/N,b=group(p,0,0,0);b.rotation.y=a;
   box(b,ash,0,H-.603,-r-.116,.087,.218,.164);
   box(b,trim,0,H-.536,-r-.144,.109,.085,.185);
   if(j%2===0){
     box(b,mortar,0,H-.677,-r-.082,.134,.058,.121);
     const w=(r+.078)*tau/N*1.08;
     box(b,stone,0,H-.128,-r-.077,w,.257,.188);
     box(b,trim,0,H-.006,-r-.077,w+.021,.035,.21);
   }
   if(j%4===0)lancet(b,0,H-1.125,-r-.119,.98);
   if(j%3===1)lancet(b,0,H-.46,-r-.166,.52);
  }
  if(roof){
   ring(.036,r+.038,roof,H-.25+roof/2,slate);
   for(let i=0;i<7;i++)ring((r+.038)*(1-i/7)+.017,(r+.038)*(1-i/7)+.031,.025,H-.25+roof*i/7,slate);
   ring(.021,.042,.32,H+roof-.065,shade);
  }
 }
 function wall(x,z,w,h,d){
   box(ward,mortar,x,h/2,z,w,h,d);
   const front=z-d/2;
   for(let sign of [-1,1]){
     box(ward,ash,x+sign*w*.34,h-1.19,front-.085,.15,1.93,.174);
     box(ward,trim,x+sign*w*.34,h-.31,front-.136,.184,.094,.18);
   }
   if(w>3)for(let i=-2;i<=2;i++)lancet(ward,x+i*w*.185,h-1.78,front-.123,.82);
   course(x,front-.016,w,Math.max(2.38,h-3.75),h);
   for(const side of [-1,1]){
     box(ward,ash,x+side*(w/2-.1),h/2,front-.124,.284,h,.34);
     for(let i=0;i<10;i++)box(ward,trim,x+side*(w/2-.1),h-.15-i*.232,front-.228,.31,.124,.19);
   }
   for(let y of [h-.22,h-.069])box(ward,trim,x,y,z,w+.135,.089,d+.273);
   for(let i=0;i<w/.48;i++)box(ward,stone,x-w/2+.121+.47*i,h+.111,front,.231,.234,.258);
   for(let i=-1;i<=1;i++)lancet(ward,x+i*w*.262,h-.97,front-.114,1.15);
 }
 // Outer terrace at the foot of the eastern tower.
 wall(2.55,.62,2.34,5.68,.98);
 drum(3.71,.54,.48,6.13,.61);
 // Return wall ties the tower into the high keep, with stepped rock footings.
 for(let i=0;i<6;i++){
   const h=5.98+.124*i;
   box(ward,stone,2.62-.27*i,h/2,1.85,.39,h,1.22);
   box(ward,trim,2.62-.27*i,h,1.85,.41,.095,1.36);
 }
 for(let i=0;i<16;i++){
   const spur=mesh(ward,new T.DodecahedronGeometry(1,1),ash,-4.9+i*.638,1.23,-1.71+.31*cos(3*i));
   spur.scale.set(1.07,1.71+.64*sin(i*3.81),.95);spur.rotation.z=.22*sin(i);
 }
 wall(-.77,2.07,4.15,7.21,2.47);
 wall(-3.72,1.21,2.45,6.92,1.96);
 wall(-1.43,-.19,6.47,5.71,.66);
 drum(1.68,-.56,.61,6.45,0);
 drum(-.67,-.96,.67,6.36,.89);
 drum(-3.92,-.84,.934,7.42,0);
 drum(-2.16,1.68,.367,7.49,.82);
 for(let i=0;i<23;i++){
  const c=mesh(ward,new T.DodecahedronGeometry(1,1),ash,-5+i*.326,1.73,-1.29+.19*cos(i));
  c.rotation.set(.22,i,.17*sin(i*5));c.scale.set(.92,1.84+.44*unit(),.861);
 }
 const facing=new T.InstancedMesh(new T.BoxGeometry(),stone,stones.length);
 stones.forEach(([m,c],i)=>{facing.setMatrixAt(i,m);facing.setColorAt(i,c)});
 facing.receiveShadow=true;ward.add(facing);
}
