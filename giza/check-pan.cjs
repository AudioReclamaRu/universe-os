const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1700,height:1000},hasTouch:true});
 await p.goto('file://'+process.argv[2]);
 await p.getByText('SPATIAL 3D SKELETON',{exact:false}).click();
 const can=p.locator('#spatial-canvas'),read=()=>can.evaluate(c=>({...c.dataset}));
 assert.equal(await p.getByRole('button',{name:'Вращение',exact:true}).getAttribute('aria-pressed'),'true');
 const r=await can.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 const drag=async(dx,dy)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:4});await p.mouse.up()};
 const start=await read();await drag(50,20);const d=await read();
 assert.notEqual(d.yaw,start.yaw);assert.equal(d.panX,start.panX);
 await p.keyboard.down('Shift');await drag(87,39);await p.keyboard.up('Shift');const s=await read();
 assert.equal(Number(s.panX)-Number(d.panX),87);assert.equal(Number(s.panY)-Number(d.panY),39);assert.equal(s.yaw,d.yaw);
 await p.mouse.move(x,y);await p.mouse.down();await p.keyboard.down('Shift');await p.mouse.move(x+20,y+10);await p.keyboard.up('Shift');await p.mouse.move(x+45,y+25);await p.mouse.up();const mid=await read();
 assert.equal(Number(mid.panX)-Number(s.panX),20);assert.notEqual(mid.yaw,s.yaw);
 await p.getByRole('button',{name:'Перемещение',exact:true}).click();
 const touch=await p.context().newCDPSession(p);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-63,y:y+27}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const t=await read();assert.equal(Number(t.panX)-Number(mid.panX),-63);assert.equal(t.yaw,mid.yaw);
 await p.getByRole('button',{name:'Вся модель',exact:true}).click();const fit=await read();assert.equal(fit.inViewport,'12010');assert.equal(fit.yaw,t.yaw);
 console.log('PASS default rotate, Shift pan, live modifier, touch mode, fit retained');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
