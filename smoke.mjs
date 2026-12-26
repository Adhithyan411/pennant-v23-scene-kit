import assert from 'node:assert/strict';
import { buildWorld } from './world.js';
const {world,wind}=buildWorld();
let meshes=0,instances=0;
world.traverse(obj=>{if(obj.isMesh)meshes++;if(obj.isInstancedMesh) instances+=obj.count;});
assert.ok(meshes>10);
assert.ok(instances>100);
assert.equal(typeof wind,'function');wind(1);
console.log('World construction passed:',{meshes,instances});
