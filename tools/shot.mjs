// node tools/shot.mjs page out w h [js]  - opens a page, runs js, saves a picture
import {createRequire} from 'module';const {chromium}=createRequire(process.env.PLAYWRIGHT_FROM||import.meta.url)('playwright');
const [,,url,out,w,h,js]=process.argv;const b=await chromium.launch({args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));p.on('console',m=>console.log(m.text().slice(0,600)));await p.goto(url);await p.waitForTimeout(300);if(js)console.log(await p.evaluate(js));await p.screenshot({path:out,timeout:120000});await b.close();
