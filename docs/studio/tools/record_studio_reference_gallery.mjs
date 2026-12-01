/** Clean actual-page captures after explicit UI dismissal; resumes only our closed synthetic profile. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readdir,readFile,writeFile,mkdir,stat } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const root=process.cwd(), output=path.join(root,'.local/studio161/clean-gallery-v3'),owned=path.join(root,'.local/studio161/final6-chromium');
const receipt=JSON.parse(await readFile(path.join(owned,'report.json'),'utf8'));assert(receipt.passed&&Object.values(receipt.cleanup).every(Boolean));
const web=path.join(root,'.local/studio-isolated-builds/2026-12-01T15-36-37-790Z/repository/web'),dist=path.join(web,'dist');
const {createStudioBrowser}=await import(pathToFileURL(path.join(web,'scripts/studio-browser.mjs')));
const profiles=await Promise.all((await readdir(owned)).filter(name=>name.startsWith('profile-')).map(async name=>({file:path.join(owned,name),created:(await stat(path.join(owned,name))).birthtimeMs})));profiles.sort((a,b)=>a.created-b.created);assert(profiles.length);
await mkdir(output,{recursive:true});const report={passed:false,source_sha256:receipt.source_sha256,scope:'Actual local UI with the existing synthetic test data. Explicitly dismissed notices; no provider API, physical mobile or real generation.',screenshots:[],cleanup:{}};const sha=b=>createHash('sha256').update(b).digest('hex');
let browser,context,page,server;
try{
 for(const [name,hash]of Object.entries(receipt.static_artifact_sha256))assert.equal(sha(await readFile(path.join(dist,name))),hash);
 server=createServer(async(req,res)=>{try{const url=decodeURIComponent(new URL(req.url,'http://owned.invalid').pathname);let file=path.resolve(dist,'.'+url.replace(/^\/studio(?=\/|$)/,''));assert(file.startsWith(dist+path.sep)||file===dist);if(!path.extname(url)||!(await stat(file).catch(()=>null))?.isFile())file=path.join(dist,'index.html');res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.png':'image/png'})[path.extname(file)]||'application/octet-stream'});res.end(await readFile(file));}catch{res.writeHead(404);res.end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 // Keep the original browser origin so the owned IndexedDB content remains visible.
 browser=await createStudioBrowser({web,temporary:owned,existingProfile:profiles[0].file,report,engine:'chromium'});context=await browser.newContext({viewport:{width:1280,height:900}});
 // The acceptance report deliberately omits its ephemeral static port. Find it
 // in the owned Chrome history and route that page origin to our static bytes.
 const sqliteHistory=path.join(profiles[0].file,'Default/History');assert((await stat(sqliteHistory)).isFile());
 const {execFileSync}=await import('node:child_process');
 const python='E:/dev/sandbox/生图生视API封装/app/.venv/Scripts/python.exe';
 const addresses=JSON.parse(execFileSync(python,['-X','utf8','-B','-c',"import sqlite3,json,sys; c=sqlite3.connect('file:'+sys.argv[1]+'?mode=ro',uri=True); print(json.dumps([r[0] for r in c.execute(\"select url from urls where url like 'http://127.0.0.1:%/studio/%' order by last_visit_time desc\")]))",sqliteHistory],{encoding:'utf8',windowsHide:true}));assert(addresses.length);const oldOrigin=new URL(addresses[0]).origin;
 await context.route('**/*',async route=>{const url=new URL(route.request().url());if(['http:','https:'].includes(url.protocol)){if(url.origin!==oldOrigin)return route.abort();const response=await fetch(origin+url.pathname+url.search);return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});}return route.continue();});
 page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
 for(const [view,name]of [['home','home'],['styles','styles'],['content','content'],['schedule','schedule'],['insights','insights']]){
  await page.goto(oldOrigin+'/studio/desk?view='+view);await page.locator('.md-root').waitFor();await page.locator('.md-nav button').first().waitFor();await page.locator('.md-loading').waitFor({state:'hidden'});assert.equal(await page.getByText('模型调用失败',{exact:true}).count(),0,'Missing memory-only Key must not be reported as a failed call');
  for(const control of [page.locator('.md-toast button[aria-label]'),page.locator('.studio-transfer-summary button').last()])if(await control.count())await control.click();
  await page.evaluate(async()=>{await new Promise(requestAnimationFrame);await Promise.all([...document.images].map(image=>image.decode().catch(()=>{})));});
  const file=path.join(output,'clean-'+name+'-light.png');await page.screenshot({path:file,animations:'disabled'});report.screenshots.push({file:path.relative(root,file).replaceAll('\\','/'),sha256:sha(await readFile(file))});
 }
 assert.deepEqual(errors,[]);report.passed=true;
}catch(error){report.failure=String(error.stack||error);}finally{await page?.close();await context?.close();await browser?.close();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}report.cleanup={page_closed:!page||page.isClosed(),browser_closed:!browser?.isConnected(),server_closed:!server?.listening};}
await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:report.passed,cleanup:report.cleanup,failure:report.failure}));if(!report.passed)process.exitCode=1;
