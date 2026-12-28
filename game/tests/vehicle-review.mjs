import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const out=process.argv[2]||'../../.tools/vehicle-review';
mkdirSync(out,{recursive:true});
try{
 const page=await browser.newPage();
 page.on('pageerror',console.error);
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))});
 await page.route('**/inspection',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
 await page.goto('http://127.0.0.1:5173/inspection');
 const result=await page.evaluate(async()=>{
  const mod=await (await fetch('/src/carMesh.ts')).text();
  const T=await import(mod.match(/from "([^"]*\/three\.js[^"]*)"/)[1]);
  const {motor}=await import('/src/motorpool.ts'),{createStockCarMesh,PLAYER_LIVERY}=await import('/src/carMesh.ts');
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,2,.1,100);
  const models=[createStockCarMesh(PLAYER_LIVERY),...Array.from({length:6},(_,i)=>motor(i))];
  const shots=[],stats=[];
  scene.background=new T.Color(0x191b21);
  scene.add(new T.HemisphereLight(0xfffaff,0x847674,1.65));
  const floor=new T.Mesh(new T.PlaneGeometry(55,55),new T.MeshPhongMaterial({color:0x26272c}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.012;scene.add(floor);
  for(const x of [-1,1]){
    const light=new T.DirectionalLight(x<0?0xfff7ed:0xb2cbff,2.1);
    light.position.set(x*4,5,x*3);scene.add(light);
  }
  const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
  sheet.width=1600;sheet.height=7*202;
  renderer.setSize(800,400);
  for(const [i,model] of models.entries()){
    const root=model.root;scene.add(root);
    model.lights?.(false,i===6?1:0);
    let triangles=0,meshes=0;
    root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
    stats.push([root.name||'Original #42',triangles,meshes]);
    for(const [j,a] of [0,Math.PI/2,Math.PI,.79,-2.32].entries()){
      root.rotation.y=a;cam.position.set(0,j===1?1.12:1.72,j===0||j===2?-7.1:-7.4);
      cam.lookAt(0,.74,0);renderer.render(scene,cam);
      if(j<4)ctx.drawImage(renderer.domElement,j*400,i*202,400,200);
      shots.push([i+'-'+j,renderer.domElement.toDataURL('image/jpeg',.95)]);
    }
    scene.remove(root);
  }
  shots.push(['overview',sheet.toDataURL('image/jpeg',.94)]);
  return {shots,stats};
 });
 console.log(result.stats);
 for(const [n,s] of result.shots)writeFileSync(out+'/'+n+'.jpg',Buffer.from(s.split(',')[1],'base64'));
}finally{await browser.close()}
