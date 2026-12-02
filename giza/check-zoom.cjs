const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
const browser = await chromium.launch({executablePath:process.env.CHROME, args:['--no-sandbox']});
try {
 const page = await browser.newPage({viewport:{width:1700,height:1000}});
 await page.addInitScript(()=>{
  const p=CanvasRenderingContext2D.prototype,clear=p.clearRect,arc=p.arc;
  p.clearRect=function(...args){if(this.canvas.id==='spatial-canvas')this.canvas.__arcs=[];return clear.apply(this,args)};
  p.arc=function(x,y,...args){if(this.canvas.id==='spatial-canvas')(this.canvas.__arcs ||= []).push([x,y]);return arc.call(this,x,y,...args)};
 });
 const errors=[];
 page.on('pageerror', e => errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
 await page.goto('file://'+process.argv[2]);
 await page.locator('.ltab[data-layer="spatial"]').click();
 const cam = page.locator('#spatial-canvas');
 const canvasZoom=(which)=>page.locator(which).evaluate(e=>Number(e.dataset.zoom||1));
 const scale=(which)=>page.locator(which).evaluate(e=>Number(e.dataset.pixelsPerUnit||0));
 const baseline=await scale('#spatial-canvas');
 const q=await cam.boundingBox();
 const sample=await cam.evaluate(e=>e.toDataURL());
 await cam.evaluate((el,p)=>{for(let i=0;i<36;i++)el.dispatchEvent(new WheelEvent('wheel',{clientX:p.x,clientY:p.y,deltaY:-120,bubbles:true,cancelable:true}));},{x:q.x+q.width/2,y:q.y+q.height/2});
 assert.equal(await canvasZoom('#spatial-canvas'),64,'wheel must reach the ×64 cap in the 3D canvas');
 assert.ok(await scale('#spatial-canvas')>=32*baseline,'rendered 3D scale must rise with zoom');
 assert.notEqual(await cam.evaluate(e=>e.toDataURL()),sample,'wheel must actually repaint canvas');
 await page.locator('[data-act="reset"]').click();
 assert.equal(await canvasZoom('#spatial-canvas'),1, 'reset 3D restores ×1');
 assert.equal(await cam.evaluate(e=>e.toDataURL()),sample,'reset restores actual overview pixels');
 const anchored=await cam.evaluate(el=>{
  const r=el.getBoundingClientRect(),i=el.__arcs.findIndex(([x,y])=>x>20&&x<r.width-20&&y>20&&y<r.height-20&&Math.abs(x-r.width/2)>30);
  if(i<0)throw Error('No visible off-centre 3D point for anchor verification');
  const [x,y]=el.__arcs[i];
  el.dispatchEvent(new WheelEvent('wheel',{clientX:Math.round(r.left+x),clientY:Math.round(r.top+y),deltaY:-120,bubbles:true,cancelable:true}));
  const [x1,y1]=el.__arcs[i];
  return Math.hypot(x1-x,y1-y);
 });
 assert.ok(anchored<.3,'wheel must keep the actual point under the cursor');
 await page.locator('[data-act="reset"]').click();
 const zoomIn=page.locator('[data-act="zoom-in"]'); await zoomIn.focus();await page.keyboard.press('Enter');
 assert.ok(await canvasZoom('#spatial-canvas')>1,'keyboard zoom in works');
 await page.locator('[data-act="zoom-out"]').click();
 assert.ok(Math.abs((await canvasZoom('#spatial-canvas'))-1)<1e-8,'3D buttons reverse each other');
 await page.locator('#giza-interior-focus').click();
 assert.ok(await canvasZoom('#spatial-canvas')>=16,'focus Khufu uses close view');
 const campaignTab=page.locator('.ltab[data-layer="campaign"]'); await campaignTab.click();
 const map=page.locator('#campaign-canvas');
 const qc=await map.boundingBox();
 await map.evaluate((el,p)=>{for(let i=0;i<36;i++)el.dispatchEvent(new WheelEvent('wheel',{clientX:p.x,clientY:p.y,deltaY:-120,bubbles:true,cancelable:true}));},{x:qc.x+qc.width/2,y:qc.y+qc.height/2});
 assert.equal(await canvasZoom('#campaign-canvas'),64,'wheel must reach the ×64 cap in campaign view');
 await page.locator('#camp-source button').filter({hasText:'RESET VIEW'}).click();
 assert.equal(await canvasZoom('#campaign-canvas'),1,'campaign reset restores ×1');
 assert.equal(errors.length,0,errors.join('; '));
 console.log('Zoom accepts 3D/campaign wheel to ×64, cursor anchoring, accessible 3D buttons, reset and close Khufu focus.');
} finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1)});
