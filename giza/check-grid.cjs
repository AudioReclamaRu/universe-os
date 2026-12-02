const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
 for(const width of [1363,1700]){
 const p=await b.newPage({viewport:{width,height:936}});
 p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+process.argv[2]);
 await p.getByText('SPATIAL 3D SKELETON',{exact:false}).click();
 const can=p.locator('#spatial-canvas'),read=()=>can.evaluate(c=>({...c.dataset}));
 const fit=p.getByRole('button',{name:'Вся модель',exact:true});assert.equal(await fit.count(),1,'need visible fit and grid controls');
 await fit.click();const a=await read();assert.equal(a.inViewport,a.rendered);assert.equal(Number(a.rendered),12010);
 assert.ok(Number(a.gridStep)>0);assert.ok(Number(a.gridLines)>0);assert.ok(Number(a.gridLabels)>0);
 const zoom=p.getByRole('button',{name:'Увеличить 3D'});for(let i=0;i<15;i++)await zoom.click();
 const z=await read();assert.equal(Number(z.zoom),64);assert.ok(Number(z.gridStep)<Number(a.gridStep));assert.ok(Number(z.gridLines)<120);assert.ok(Number(z.inViewport)<Number(z.rendered));
 await p.getByRole('button',{name:'Перемещение',exact:true}).click();
 await can.press('ArrowRight');const moved=await read();assert.notEqual(moved.panX,z.panX);assert.equal(moved.yaw,z.yaw);
 await can.press('Home');const home=await read();assert.equal(home.inViewport,home.rendered);assert.equal(home.yaw,z.yaw);
 await p.locator('#giza-observer-mode').selectOption('PLAN');
 await fit.click();const plan=await read();assert.equal(plan.inViewport,'12078');assert.equal(plan.rendered,'12078');
 await p.locator('#giza-frame').selectOption('KKT_S182_SOURCE_FRAME');
 await fit.click();const local=await read();assert.equal(local.inViewport,'2');assert.equal(local.gpmpFrame,'KKT_S182_SOURCE_FRAME');
 assert.match(await p.locator('#giza-grid-readout').innerText(),/KKT_S182_SOURCE_FRAME/);
 assert.deepEqual(errors,[]);await p.close();
 console.log(width,'PASS: 64×, adaptive grid, pan, fit, PLAN and separate local frame');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
