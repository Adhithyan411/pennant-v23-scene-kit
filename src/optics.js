import * as T from "three";
// Depth in metres. Sample opposing pairs to cancel occlusion on sloping surfaces.
// Reject nearer colour samples behind sharp silhouettes to keep the edges clean.
export function optics(gl, w, h) {
  const film = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(w, h),
  });
  const plane = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniforms = {
    source: { value: film.texture },
    depth: { value: film.depthTexture },
    pixel: { value: new T.Vector2(1 / w, 1 / h) },
    focus: { value: 2 },
    aperture: { value: 10 },
    range: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
 varying vec2 coord;
 void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
 `,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D source,depth;
 uniform vec2 pixel,range;
 uniform float focus,aperture;
 float distanceAt(vec2 p){
  return range.x*range.y/(range.y-texture2D(depth,p).x*(range.y-range.x));
 }
 float block(float delta,float threshold){
   return smoothstep(threshold,threshold*3.,delta)*(1.-smoothstep(.026,.13,delta));
 }
 void main(){
   float z=distanceAt(coord);
   vec3 center=texture2D(source,coord).rgb;
   float blur=clamp(aperture*abs(1.-focus/z)-1.9,0.,32.);
   float occ=0.;
   vec2 d=vec2(.87758,.47943);
   const mat2 spiral=mat2(-.737368,.67549,-.67549,-.737368);
   if(z<11.){
    for(int i=0;i<10;i++){
      float r=2.+float(i)*1.66;
      vec2 o=d*r*pixel;
      float a=z-distanceAt(coord+o),b=z-distanceAt(coord-o);
      float bias=.0006+.00021*r*z;
      occ+=max(0.,block(a,bias)+block(b,bias)-.88*smoothstep(bias,3.*bias,abs(a-b)));
      d=spiral*d;
    }
   }
   vec3 col=center;
   float sum=1.;
   if(blur>.55){
    for(int i=0;i<44;i++){
      vec2 p=coord+d*pixel*blur*sqrt((float(i)+.5)/44.);
      float q=distanceAt(p);
      float weight=smoothstep(-.28,-.04,q-z)+step(focus+1.,q);
      col+=texture2D(source,p).rgb*weight;sum+=weight;
      d=spiral*d;
    }
   }
   col/=sum;
   col*=1.-.35*clamp(occ*.1,0.,1.)*exp(-blur*.23);
   col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.015);
   col+=vec3(.009,.007,.005)*(1.-smoothstep(.07,.45,max(col.r,max(col.g,col.b))));
   gl_FragColor=vec4(max(col,vec3(0.)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  });
  plane.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return (scene, camera, focus, aperture) => {
    uniforms.focus.value = focus;
    uniforms.aperture.value = aperture;
    uniforms.range.value.set(camera.near, camera.far);
    gl.setRenderTarget(film);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(plane, lens);
  };
}
