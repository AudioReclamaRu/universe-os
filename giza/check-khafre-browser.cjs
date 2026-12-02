const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1700,height:1000}});
 const errors=[];p.on('pageerror', e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
 await p.goto('file://'+process.argv[2]);
 await p.locator('.ltab[data-layer="spatial"]').click();
 const det=p.locator('#giza-khafre-local');
 await det.locator('summary').click();
 assert.equal(await det.locator('svg rect').count(),3);
 assert.match(await det.locator('#giza-khafre-cuts').innerText(),/14\.164 × 4\.975 × 5\.243/);
 assert.match(await det.locator('#giza-khafre-cuts').innerText(),/10\.453 × 3\.133 м, высота неизвестна/);
 const links=det.locator('#giza-khafre-links button');assert.equal(await links.count(),4);
 await links.filter({hasText:'Нижний проход'}).first().click();
 await p.waitForFunction(()=>document.querySelector('#giza-khafre-evidence a')?.hash==='#page=147');
 assert.match(await det.locator('#giza-khafre-evidence').innerText(),/заблокирован|blocked/);
 assert.equal(await p.evaluate(()=>window.GIZA_LIVE_REGISTRY.revision),'20261202-khafre-local-01');
 assert.deepEqual(errors,[]);
 console.log('Khafre browser: scaled plan/section, unknown height, evidence control, source fragment, registry gate.');
 } finally {await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
