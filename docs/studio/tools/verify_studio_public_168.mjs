/** Recheck the frozen 168.1 public bytes with explicit lazy-gallery readiness.
 * The application, installed dependencies and frozen build directory stay read-only.
 * The original four-item assertion and existing observation timeout are retained.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd(),argument=name=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3);
const web=path.resolve(argument('web'));
assert(web.startsWith(path.join(root,'.local')+path.sep));
const output=path.resolve(argument('output'));
assert(output.startsWith(path.join(root,'.local/studio168')+path.sep));
await mkdir(output,{recursive:true});
const target=path.join(output,'verification-runner');
await mkdir(target);
for(const entry of await readdir(path.join(web,'scripts'),{withFileTypes:true}))if(entry.isFile()&&entry.name.endsWith('.mjs'))await writeFile(path.join(target,entry.name),await readFile(path.join(web,'scripts',entry.name)),{flag:'wx'});
const file=path.join(target,'studio-workspace-166-checks.mjs'),before=await readFile(file,'utf8');
const needle="    assert.equal(await page.locator('.studio-workflow-gallery').getByText('连接服务后，自动匹配已授权模型与合法规格。',{exact:true}).count(),4);";
assert.equal(before.split(needle).length,2);
const wait="    await page.locator('.studio-workflow-gallery').getByText('连接服务后，自动匹配已授权模型与合法规格。',{exact:true}).first().waitFor();\n";
const matching="const gallery=page.locator('.studio-workflow-gallery');await observe";
const reserved="        await observe(async()=>await page.locator('.studio-workflow-gallery .studio-example-availability[aria-busy=true]').count()===0);";
assert.equal(before.split(matching).length,2);assert.equal(before.split(reserved).length,2);
const after=before.replace(needle,wait+needle).replace(matching,"const gallery=page.locator('.studio-workflow-gallery');await gallery.locator('figure').first().waitFor();await observe").replace(reserved,'        await figure.waitFor();\n'+reserved),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
await writeFile(file,after);
const adjustment={file:'studio-workspace-166-checks.mjs',original_sha256:sha(Buffer.from(before)),executed_sha256:sha(Buffer.from(after)),added_waits:[wait.trim(),"await gallery.locator('figure').first().waitFor();","await figure.waitFor();"],original_assertion_unchanged:true,product_or_frozen_build_modified:false,scope:'Wait for lazy gallery content before busy-state observation and the original exact four-item assertions. No timeout or product change.'};
const runner=path.join(target,'studio-reference-smoke.mjs'),source=await readFile(runner,'utf8'),marker="const check = (name, detail = true) =>";
assert.equal(source.split(marker).length,2);
await writeFile(runner,source.replace(marker,'report.verification_support_adjustments = '+JSON.stringify([adjustment])+';\n'+marker));
const child=spawn(process.execPath,[runner,...process.argv.slice(2)],{stdio:'inherit',cwd:root});
process.exitCode=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',code=>resolve(code??1));});
