import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const out=process.argv[2]||'../../.tools/driver-review';
mkdirSync(out,{recursive:true});
try{
 const page=await browser.newPage();
 page.on('pageerror',console.error);
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))});
 await page.route('**/inspection',r=>r.fulfill({contentType:'text/html',body:'<body><div id="app"></div><div class="pit-menu"><header><span></span></header></div></body>'}));
 await page.goto('http://127.0.0.1:5173/inspection');
 const result=await page.evaluate(async()=>{
  const mod=await (await fetch('/src/carMesh.ts')).text();
  const T=await import(mod.match(/from "([^"]*\/three\.js[^"]*)"/)[1]);

  const {Studio}=await import('/src/garage.ts');
  const {RoadSession}=await import('/src/roadSession.ts');
  const {PlayerCarPhysics}=await import('/src/physics.ts');
  const {fleet,motor}=await import('/src/motorpool.ts');
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(1280,640);document.body.append(renderer.domElement);
  const studio=new Studio(),sheet=document.createElement('canvas');
  sheet.width=1760;sheet.height=4*224;
  const ctx=sheet.getContext('2d'),shots=[],stats=[];
  const audio=new Proxy({},{get:()=>()=>{}});
  const render=renderer.render.bind(renderer);
  for(const [row,i] of [0,1,3,4].entries()){
    const player=new PlayerCarPhysics(),world=new RoadSession(false,i,player,'AT',audio);
    const root=world.visual.root;
    if(!root.getObjectByName('Driver vinyl')?.visible||motor(i,0xff0000).root.getObjectByName('Driver vinyl').visible)throw Error('Assignment');
    // Test-only side camera. Preserve the production scene, lighting and motion.
    for(let col=0;col<4;col++){
      const sign=col%2?1:-1;
      renderer.render=(scene,cam)=>{
        const target=col<2?new T.Vector3():root.position.clone();
        target.y+=.68;
        const offset=new T.Vector3(0,.38,-6);
        if(col>=2)offset.set(6*sign,.38,0).applyQuaternion(root.quaternion);
        cam.clearViewOffset();cam.position.copy(target).add(offset);cam.fov=24;cam.updateProjectionMatrix();cam.lookAt(target);
        render(scene,cam);
      };
      if(col<2){
        studio.angle=sign*Math.PI/2;
        studio.draw(renderer,0,0,{angle:studio.angle,zoom:1,elevation:.16,section:2,revision:0},i);
      }else{
        for(let j=0;j<80;j++)world.tick(1/120,{throttle:true,brake:false,left:false,right:false});
        world.render(renderer,0,false,.016);
        if(!(player.speed>0))throw Error('Stationary vehicle');
      }
      ctx.drawImage(renderer.domElement,100,45,1080,550,col*440,row*224,440,224);
      shots.push([i+'-'+col,renderer.domElement.toDataURL('image/jpeg',.95)]);
    }
    stats.push([fleet[i].name,player.speed]);world.dispose();
  }
  shots.push(['overview',sheet.toDataURL('image/jpeg',.97)]);
  return {shots,stats};
 });
 console.log(result.stats);
 for(const [n,s] of result.shots)writeFileSync(out+'/'+n+'.jpg',Buffer.from(s.split(',')[1],'base64'));
}finally{await browser.close()}
