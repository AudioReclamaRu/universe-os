const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1700,height:1000},hasTouch:true});
 await p.addInitScript(()=>{const q=CanvasRenderingContext2D.prototype,c=q.clearRect,a=q.arc;q.clearRect=function(...x){if(this.canvas.id==='spatial-canvas')this.canvas.arcs=[];return c.apply(this,x)};q.arc=function(x,y,...z){if(this.canvas.id==='spatial-canvas')(this.canvas.arcs||=[]).push([x,y]);return a.call(this,x,y,...z)}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+process.argv[2]);
 await p.getByText('SPATIAL 3D SKELETON',{exact:false}).click();
 const can=p.locator('#spatial-canvas'),read=()=>can.evaluate(c=>({z:c.dataset.zoom,x:Number(c.dataset.panX),y:Number(c.dataset.panY),yaw:c.dataset.yaw,pitch:c.dataset.pitch,a:c.arcs?.[0]}));
 const pan=p.getByRole('button',{name:'Перемещение',exact:true}); assert.equal(await pan.count(),1,'visible movement mode must exist');
 assert.equal(await pan.getAttribute('aria-pressed'),'true');
 await p.getByRole('button',{name:'Увеличить 3D'}).click();
 const q=await can.boundingBox(),x=q.x+q.width/2,y=q.y+q.height/2;
 const before=await read();
 const drag=async(dx,dy)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:4});await p.mouse.up()};
 await drag(87,39);const after=await read();
 assert.equal(after.x-before.x,87); assert.equal(after.y-before.y,39);assert.equal(after.yaw,before.yaw);assert.equal(after.pitch,before.pitch);assert.equal(after.z,before.z);
 assert.ok(Math.abs((after.a[0]-before.a[0])-87)<.001);assert.ok(Math.abs((after.a[1]-before.a[1])-39)<.001);
 await can.press('ArrowLeft');const key=await read();assert.equal(key.x,after.x-48);
 const rotate=p.getByRole('button',{name:'Вращение',exact:true});await rotate.click();await drag(50,20);
 const rotated=await read();assert.equal(rotated.x,key.x);assert.notEqual(rotated.yaw,key.yaw);
 await pan.click();
 const client=await p.context().newCDPSession(p);
 const touch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const t0=await read();await touch('touchStart',[{x,y}]);await touch('touchMove',[{x:x-63,y:y+27}]);await touch('touchEnd',[]);
 const t1=await read();assert.equal(t1.x,t0.x-63);assert.equal(t1.y,t0.y+27);assert.equal(t1.yaw,t0.yaw);
 await p.getByRole('button',{name:'RESET VIEW'}).click();let reset=await read();assert.equal(reset.x,0);assert.equal(reset.y,0);assert.equal(reset.z,'1');
 assert.deepEqual(errors,[]);console.log('PASS: 3D mouse, actual plotted geometry, keyboard, rotate, touch, reset.'); 
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
