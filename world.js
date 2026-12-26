import * as T from 'three';
import { alpine } from './src/alpine.js';
import { fortress } from './src/fortress.js';

export function buildWorld() {
  const world = new T.Scene();
  world.background = new T.Color(0x9dbaca);
  world.fog = new T.FogExp2(0x9dbaca, .012);
  const mat = (color, metalness=0, roughness=.9) => new T.MeshStandardMaterial({color, metalness, roughness});
  const group = (parent,x=0,y=0,z=0) => {
    const g = new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
  };
  const mesh = (parent,geometry,material,x=0,y=0,z=0) => {
    const m = new T.Mesh(geometry, material); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
  };
  const box = (parent,material,x,y,z,w,h,d) => mesh(parent,new T.BoxGeometry(w,h,d),material,x,y,z);
  const ground = mesh(world,new T.PlaneGeometry(130,130),mat(0x637d43));
  ground.rotation.x = -Math.PI/2; ground.castShadow=false;
  const wind = alpine(world);
  fortress({world,group,mesh,stone:mat(0xaaa89a),box,mat});
  world.add(new T.HemisphereLight(0xcbe1ff,0x5d5848,2.0));
  const sun = new T.DirectionalLight(0xffe4b9,3.1);
  sun.position.set(-14,22,6); sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:90});
  sun.shadow.mapSize.set(2048,2048); world.add(sun);
  return {world,wind};
}
