import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { Camera } from '@babylonjs/core/Cameras/camera.js';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import '@babylonjs/core/Meshes/instancedMesh.js';

export const height = z => Math.min(3.2, Math.max(0, (4-z)*.32));
export function world(canvas) {
  const engine = new Engine(canvas,true,{stencil:false,powerPreference:'low-power'});
  engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio,1.5));
  const scene = new Scene(engine);
  scene.clearColor = new Color4(.066,.123,.179,1);
  const camera = new FreeCamera('Ansicht',new Vector3(11,14,-17),scene);
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
  const light = new HemisphericLight('Tageslicht',new Vector3(-.5,1,-.65),scene);
  light.intensity=1.04; light.groundColor=new Color3(.36,.43,.48);
  const colors = {};
  function paint(mesh,hex) {
    if (!colors[hex]) {
      const mat = new StandardMaterial(hex,scene);
      mat.diffuseColor=Color3.FromHexString(hex); mat.specularColor=Color3.Black(); colors[hex]=mat;
    }
    mesh.material=colors[hex]; return mesh;
  }
  const staticMeshes=[];
  function box(x,y,z,w,h,d,color,angle=0) {
    const m=paint(CreateBox('Bahn',{width:w,height:h,depth:d},scene),color);
    m.position.set(x,y,z); m.rotation.x=angle; staticMeshes.push(m); return m;
  }
  // The tile faces and collision surface use the same height profile.
  for(let z=-10;z<10;z+=2) for(let x=(z>=4?-16:-4);x<4;x+=2) {
    const cz=z+1,cx=x+1,angle=Math.atan((height(z)-height(z+2))/2);
    const finish=x<=-14;
    box(cx,height(cz)-.71,cz,2,1.35,2/Math.cos(angle),'#39676d',angle);
    const color=(x+z)%4===0?'#99d6bd':'#86cbb0';
    box(cx,height(cz)-.055,cz,1.984,.11,1.986/Math.cos(angle),color,angle);
    if(finish) for(const dx of [-.5,.5]) for(const dz of [-.5,.5])
      box(cx+dx,.012,cz+dz,.99,.025,.99,dx===dz?'#263f4c':'#fff0c4');
  }
  for(let i=-5;i<2;i++) {
    box(i*2+1,1.0,10.22,1.98,2,.48,'#d59d68');
    box(i*2+1,2.06,10.22,2,.13,.61,'#ffdb98');
  }
  // Painted route chevrons point downhill and then around the bend.
  function arrow(x,z,yaw) {
    for(const dir of [-1,1]) {
      const off=.23*dir;
      const m=box(x+off*Math.cos(yaw),height(z)+.055,z-off*Math.sin(yaw),.16,.045,.78,'#f9efc6');
      m.rotation.y=yaw-dir*.68; m.rotation.x=(z>-6 && z<4)?.31:0;
    }
  }
  arrow(0,-7,0);arrow(0,-2,0);arrow(-4,7,-Math.PI/2);arrow(-10,7,-Math.PI/2);
  // Distant suspended blocks give the drop depth without textures.
  for(let i=0;i<36;i++) {
    const x=Math.sin(i*81.3)*29,z=Math.cos(i*57.1)*34;
    box(x,-7-(i%5),z,1+i%3,.9+i%4,1+i%3,i%2?'#203948':'#263e4d');
  }
  for(const mat of Object.values(colors)){
    const group=staticMeshes.filter(m=>m.material===mat);
    if(group.length) Mesh.MergeMeshes(group,true,true).freezeWorldMatrix();
  }
  function oval(name,parent,x,y,z,w,h,d,color) {
    const m=paint(CreateSphere(name,{diameter:1,segments:12},scene),color);
    m.parent=parent;m.position.set(x,y,z);m.scaling.set(w,h,d);return m;
  }
  const ball=new TransformNode('Murmel',scene);
  oval('Koralle',ball,0,0,0,.92,.92,.92,'#ff765c');
  for(const y of [-.12,.12]){
    const band=paint(CreateTorus('Streifen',{diameter:.877,thickness:.035,tessellation:30},scene),'#fff2c6');
    band.parent=ball;band.position.y=y;
  }
  const shadow=oval('Kontakt',null,0,0,0,1.04,.016,.79,'#477b73');
  const bird=new TransformNode('Eisvogel',scene);
  oval('Bauch',bird,0,0,0,.92,.9,1.42,'#edaa40');
  oval('Kopf',bird,0,.35,.47,.86,.84,.9,'#ffbe51');
  for(const side of [-1,1]){
    oval('Auge',bird,side*.34,.47,.67,.2,.24,.21,'#fff6d9');
    oval('Pupille',bird,side*.417,.49,.70,.09,.13,.11,'#172d40');
  }
  const beak=paint(CreateCylinder('Schnabel',{height:.92,diameterBottom:.40,diameterTop:0,tessellation:5},scene),'#f5754f');
  beak.parent=bird;beak.position.set(0,.29,1.16);beak.rotation.x=Math.PI/2;
  const wings=[-1,1].map(s=>oval('Flügel',bird,s*.55,.08,-.13,.77,.23,1.05,'#317a83'));
  const feet=[-1,1].map(s=>oval('Fuß',bird,s*.22,-.39,-.22,.13,.19,.4,'#f07750'));
  function draw(s,t,preview){
    ball.position.set(s.x,s.y+.46,s.z); ball.rotation.set(s.spinX,0,s.spinZ);
    shadow.position.set(s.x,height(s.z)+.018,s.z); shadow.setEnabled(!s.falling);
    bird.position.set(s.bx,s.by+Math.sin(t*7)*.07,s.bz);bird.rotation.y=s.yaw;
    wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*Math.sin(t*(s.bird==='aim'?26:12))*.65);
    feet.forEach((f,i)=>f.rotation.x=s.bird==='stuck'?Math.sin(t*16+i*3):0);
    const aspect=engine.getRenderWidth()/engine.getRenderHeight();
    const halfW=preview?Math.max(14,12*aspect):Math.max(7,6*aspect);
    const halfH=halfW/aspect;
    camera.orthoLeft=-halfW;camera.orthoRight=halfW;camera.orthoTop=halfH;camera.orthoBottom=-halfH;
    // Shift the composition upward to clear the trackpad and start card.
    const target=new Vector3(preview?-4:s.x, (preview?1:height(s.z))-halfH*.23,preview?1:s.z);
    camera.position.copyFrom(target).addInPlace(new Vector3(11,16,-17));
    camera.setTarget(target);scene.render();
  }
  window.addEventListener('resize',()=>engine.resize());
  return {engine,draw};
}
