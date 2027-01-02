const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport:{width:1080,height:1400} });
 await p.goto('file://'+__dirname+'/profil.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
 await p.screenshot({path:__dirname+'/profil-instagram.png',fullPage:true}); await b.close(); })();
