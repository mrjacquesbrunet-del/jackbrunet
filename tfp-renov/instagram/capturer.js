const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport:{width:1080,height:1350} });
 await p.goto('file://'+__dirname+'/carrousels.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
 for (const e of await p.$$('.s')) { const id = await e.getAttribute('id'); const [ , d, n] = id.match(/^(.*)-(\d+)$/);
  fs.mkdirSync(__dirname+'/'+d,{recursive:true}); await e.screenshot({path:`${__dirname}/${d}/${n}.png`}); }
 await b.close(); })();
