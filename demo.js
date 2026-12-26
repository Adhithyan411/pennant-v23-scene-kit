import * as T from 'three';
import {buildWorld} from './world.js';
import {optics} from './src/optics.js';
const {world,wind}=buildWorld();
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
const camera=new T.PerspectiveCamera(43,1,.1,180);
let render;
function resize(){
  const w=innerWidth,h=innerHeight;
  renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  render=optics(renderer,w,h);
}
resize(); addEventListener('resize',resize);
renderer.setAnimationLoop(ms=>{
  const t=ms/1000;
  wind(t);
  camera.position.set(7*Math.sin(t*.18),3.9,8+1.8*Math.cos(t*.18));
  camera.lookAt(0,4.5,20.8);
  render(world,camera,camera.position.distanceTo(new T.Vector3(0,4.5,20.8)),5);
});
