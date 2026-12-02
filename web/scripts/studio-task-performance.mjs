/** Compare exact historical/current task-list sources with synthetic immutable requests. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import path from 'node:path';
const arg=name=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3);
const sourceWeb=fileURLToPath(new URL('../',import.meta.url)),repo=path.dirname(sourceWeb),web=path.resolve(arg('web')||sourceWeb),output=path.resolve(arg('output')||path.join(repo,'.local/studio-task-performance'));
const baseline=arg('baseline-ref')||'af2a933284002d68c0fd9c02124763b7833caf2d',require=createRequire(path.join(web,'package.json'));
await mkdir(output,{recursive:true});
const sha=value=>createHash('sha256').update(value).digest('hex'),sources={};
for(const version of ['before','after']){
    const imports=[];
    for(const [name,file] of [['refresh','studio-task-refresh.ts'],['library','studio-library.ts']]){
        const text=version==='before'?execFileSync('git',['show',baseline+':web/src/lib/'+file],{cwd:repo,encoding:'utf8'}):await readFile(path.join(sourceWeb,'src/lib',file),'utf8');
        const target=path.join(output,version+'-'+file);await writeFile(target,text);(sources[version]||={})[name]=sha(text);
        imports.push(`export * from ${JSON.stringify(target)};`);
    }
    await require('esbuild').build({stdin:{contents:imports.join('\n'),resolveDir:sourceWeb},bundle:true,platform:'node',format:'esm',tsconfig:path.join(sourceWeb,'tsconfig.json'),define:{'import.meta.env':'{}'},outfile:path.join(output,version+'.mjs'),logLevel:'warning'});
}
const implementations=Object.fromEntries(await Promise.all(['before','after'].map(async version=>[version,await import(pathToFileURL(path.join(output,version+'.mjs')))])));
const results=[];
for(const count of [500,2000,5000]){
    const observations={};
    for(const version of ['before','after']){
        const lib=implementations[version],rows=new Map(Array.from({length:count},(_,i)=>{const id='task-'+i;return[id,{id,createdAt:100000+i,body:JSON.stringify({model:'synthetic-model',task_type:'text_to_image',input:{prompt:'Synthetic immutable prompt '+i+' '+ 'description '.repeat(35)},parameters:{n:1}})}];}));
        let parseCalls=0,reads=0,last=[];const parse=JSON.parse;
        JSON.parse=(...args)=>{parseCalls++;return parse(...args);};
        const started=performance.now();
        const refresh=lib.taskListRefresh(async ids=>{reads++;return ids?ids.map(id=>rows.get(id)):[...rows.values()];},values=>{last=values;for(const row of values){if(version==='before'){lib.taskDescription(row.body);lib.taskModel(row);}else{lib.taskView(row).description;lib.taskModel(row);}}},error=>{throw error;});
        try{await refresh.request();for(let i=0;i<100;i++){const id='task-'+i%count;rows.set(id,{...rows.get(id),updatedAt:i});await refresh.request({version:1,intents:[id]});}}
        finally{JSON.parse=parse;refresh.close();}
        assert.equal(last.length,count);assert.equal(last[0].createdAt,100000+count-1);
        observations[version]={elapsed_ms:performance.now()-started,json_parses:parseCalls,local_reads:reads,single_record_updates:100};
    }
    assert(observations.after.json_parses<observations.before.json_parses);
    results.push({synthetic_records:count,...observations});
}
const report={passed:true,baseline_revision:baseline,source_sha256:sources,results,scope:'Native Node comparison of exact committed/current source. Synthetic request bodies; initial publication plus 100 metadata-only changes. Measures CPU-side sorting and task summaries, not network, GPU capacity or an absolute device guarantee. Native 5000-record browser reading is recorded separately. Initial database snapshot remains unchanged.',virtualization_used:false};
await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
