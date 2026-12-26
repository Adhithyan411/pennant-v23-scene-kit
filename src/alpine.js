import * as T from "three";
export function alpine(world) {
  let state = 932;
  const R = () => (state = (state * 16807) % 2147483647) / 2147483647,
    { sin, cos, abs, pow } = Math;
  let table = Float32Array.from({ length: 65536 }, R);
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      at = (a, b) => table[(a & 255) + ((b & 255) << 8)];
    let u = x - i,
      v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
  }
  // Full rings of folded rock. Radial ridges split downhill into gullies.
  for (let layer = 0; layer < 3; layer++) {
    const N = 3460,
      M = 80,
      g = new T.PlaneGeometry(1, 1, N, M),
      p = g.attributes.position;
    let colors = [],
      rock = new T.Color(0x526180),
      snow = new T.Color(0xfffbfa),
      mist = new T.Color(0x9eb8d9);
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        let a = (2 * Math.PI * i) / N,
          q = j / M,
          x = a * 13 + layer * 26,
          v = q * 6,
          warp = x + 0.48 * noise(x * 2, v) + 0.3 * v;
        // Folded strata, scree fans and a broken snowline on three separate ranges.
        const axis=x+.176*noise(x*1.3,layer)+q*(.7+cos(x)),
          chimney=abs(2*noise(axis*4.4,v*.51)-1),
          ledge=noise(axis*14,v*4.2),
          rib=.72*chimney+.36*ledge,
          ridge=.174+.082*noise(x*.69,layer)+.039*noise(axis*1.75,layer)
            +.013*noise(axis*6,layer)+.006*noise(axis*18,v)
            +.083*Math.exp(-(((a-.42)/.106)**2))+.046*Math.exp(-(((a-2.785)/.093)**2))
            -.026*layer,
          radius=45-8*layer-6*q-.87*rib-.7*noise(x*2,v),
          h=radius*(ridge+.039*Math.max(0,cos(a))**4)*(1-q)+rib*.44+.047*noise(x*17,v*7)-q*2+.16*noise(x*31,v*10);
        p.setXYZ(j * (N + 1) + i, radius * sin(a), h, -radius * cos(a));
        const snowline=.26+.039*chimney-.058*ledge+.032*noise(x*5,v);
        let frost=T.MathUtils.smoothstep(h/radius,snowline-.015,snowline+.05)
                    *(1-.68*chimney);
        let col = rock
          .clone()
          .lerp(snow, frost)
          .multiplyScalar(
            0.48 +
              0.37 * rib +
              0.19 * R() +
              0.21 * noise(x * 21 + 3 * v, v * 17),
          )
          .lerp(mist, 0.408 - 0.083 * layer + 0.21 * q);
        colors.push(...col.toArray());
      }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const stone=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    // Downhill seams and inclined beds are fixed to rock space across both cameras.
    stone.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 rangeP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nrangeP=position;");
      shader.fragmentShader=`varying vec3 rangeP;
        float randRock(vec2 p){return fract(sin(dot(mod(p,211.),vec2(12.932,78.233)))*43758.54);}
        float stoneN(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(randRock(i),randRock(i+vec2(1.,0.)),u.x),mix(randRock(i+vec2(0.,1.)),randRock(i+1.),u.x),u.y);}
        `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          vec2 s=vec2(atan(rangeP.x,-rangeP.z)*38.,rangeP.y);
          s.x+=.22*s.y+.34*stoneN(s*1.4);
          float vein=stoneN(s*vec2(4.,1.3))*.55+.27*stoneN(s*9.)+.18*stoneN(s*21.);
          float bank=stoneN(vec2(s.x*1.6,(s.y+.4*s.x)*11.));
          float frost=smoothstep(.535,.795,vein+.13*(bank-.5));
          diffuseColor.rgb*=.49+.39*vein+.3*bank;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.865,.91),.71*frost);
        `);
    };
    world.add(new T.Mesh(g,stone));
  }
  // Three-dimensional crowns. Branch forks carry separate leaf sprays.
  const spray = new T.BufferGeometry(),
    leaf = [],
    normals = [];
  for (let i = 0; i < 48; i++) {
    let dir = new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
      p = dir.clone().multiplyScalar(0.4 + R() * 0.65);
    let a = new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5)
      .normalize()
      .multiplyScalar(0.22);
    let b = a.clone().cross(dir).multiplyScalar(0.68);
    for (let v of [
      p.clone().sub(a),p.clone().sub(b),p.clone().add(a).addScaledVector(dir,.22),
      p.clone().sub(a),
      p.clone().add(a).addScaledVector(dir, 0.22),
      p.clone().add(b),
    ]) {
      leaf.push(...v.toArray());
      normals.push(...dir.toArray());
    }
  }
  spray.setAttribute("position", new T.Float32BufferAttribute(leaf, 3));
  spray.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  let foliage = new T.InstancedMesh(
    spray,
    new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x151e0e }),
    49000,
  );
  let wood = new T.InstancedMesh(
    new T.CylinderGeometry(0.45, 1, 1, 6),
    new T.MeshLambertMaterial({ color: 0x483923 }),
    8192,
  );
  let o = new T.Object3D(),
    n = 0,
    m = 0;
  function branch(x, y, z, s, l) {
    let d = new T.Vector3(s.x, s.y, s.z);
    o.position.set(x + d.x / 2, y + d.y / 2, z + d.z / 2);
    o.scale.set(l, d.length(), l);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    o.updateMatrix();
    wood.setMatrixAt(m++, o.matrix);
  }
  // Small groups at the flanks of the opening, clear of the ridge saddle.
  const saplings=[[.248,12.7,4.96],[.323,13.3,4.31],[.699,12.9,4.89],[.802,13.91,5.63],[.389,14.18,4.52]];
  for (let i = 0; i < 114+saplings.length; i++) {
    const planted=saplings[i-114];
    let a = planted?planted[0]:i * 0.05515 + R() * 0.052,
      r = planted?planted[1]:14.6 + R() * 7.6,
      X = r * sin(a),
      Z = -r * cos(a),
      h = planted?planted[2]:Math.max(1.72,
        1.88 + 1.51*(.5+.5*cos(12*a+sin(22*a)))
        -2.01*Math.exp(-(((a-3.03)/.089)**2))
        -1.05*Math.exp(-(((a-.436)/.134)**2)) +
        R() * 2.07 +
        (a < 0.49 ? .58 + 0.69 * cos(a * 53) : 0.28) +
        0.52 * sin(a * 17)),
      pine = !planted && R() < 0.32,
      width = h * (pine ? 0.15 : 0.29+.046*cos(17*a)),
      hue = 0.213 + 0.112 * R();
    branch(X, 0, Z, { x: 0, y: h * 0.87, z: 0 }, h * 0.022);
    for (let j = 0; j < 21; j++) {
      let b = j * 2.397 + R(),
        u = (j + R()) / 21,
        reach =
          width *
          (pine
            ? (1 - u) ** 0.78
            : Math.sqrt(1 - u * u) * (0.85 + 0.24 * cos(3 * b + a))) *
          (0.38 + 0.73 * R()),
        dx = reach * cos(b),
        dz = reach * sin(b),
        y = h * (0.48 + 0.53 * u);
      branch(X, y - h * 0.168, Z, { x: dx, y: h * 0.168, z: dz }, h * 0.009);
      for (let sign of [-1,1])branch(X+dx*.7,y-h*.052,Z+dz*.7,
        {x:dx*.31+sign*.068*h*sin(b),y:h*.087,z:dz*.31-sign*.068*h*cos(b)},h*.004);
      for (let k = 0; k < 18; k++) {
        let size = h * (0.018 + 0.039 * R()) * (pine ? 0.73 : 1),
          t = R() * 6.28,
          spread = width * 0.43 * R();
        o.position.set(
          X + dx + spread * sin(t),
          y + (R() - 0.45) * h * 0.147,
          Z + dz + spread * cos(t),
        );
        o.rotation.set(R() * 2, R() * 5, R());
        o.scale.set(size * (1.33+.28*sin(6*a)), size*(1+.36*cos(11*a)), size * 1.33);
        o.updateMatrix();
        foliage.setMatrixAt(n, o.matrix);
        foliage.setColorAt(
          n++,
          new T.Color().setHSL(
            hue - 0.024 * u,
            0.35 + R() * 0.32,
            (0.034 + 0.116 * u + 0.054 * R()) * (pine ? 0.7 : 1),
          ),
        );
      }
    }
  }
  foliage.count = n;
  wood.count = m;
  const breeze={value:0};
  foliage.material.onBeforeCompile=shader=>{
    shader.uniforms.festivalTime=breeze;
    shader.vertexShader='uniform float festivalTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     vec3 baseP=instanceMatrix[3].xyz;
     float wind=sin(1.64*festivalTime+baseP.x*.83+baseP.z)+.37*cos(3.4*festivalTime+baseP.y*6.);
     transformed+=mat3(transpose(instanceMatrix))*vec3(.074,.012,.028)*wind;
     #include <project_vertex>`);
  };
  world.add(foliage, wood);
  return t=>{breeze.value=t};
}
