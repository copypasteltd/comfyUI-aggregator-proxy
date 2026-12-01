/** Render the pinned, unmodified upstream views in an owned synthetic host for visual comparison. */
import assert from 'node:assert/strict';
import { readFile,readdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
export async function buildReferenceFixture({ require, reference, web, temporary }) {
    const client = path.join(reference,'client'), source = await readFile(path.join(client,'index.jsx'),'utf8');
    assert.equal(createHash('sha256').update(await readFile(path.join(client,'styles.css'))).digest('hex'),'9f615ea00cfe45a2c33c4459575fd52977f420f2dd100c844cda6a694f5c769d');
    const names = new Set();
    for (const name of await readdir(client)) if (/\.jsx?$/.test(name)) { const text=await readFile(path.join(client,name),'utf8'); for (const match of text.matchAll(/import\s*\{([^}]+)\}\s*from ['"]\.\/desk\.js['"]/g)) for(const item of match[1].split(',')) names.add(item.trim()); }
    const base = ['getDesk','setDesk','useDesk','loadDesk','fetchInsights'];
    const stub = `import React from 'react'; let state=window.__referenceState; const listeners=new Set(); export const getDesk=()=>state; export function setDesk(patch){state={...state,...(typeof patch==='function'?patch(state):patch)};listeners.forEach(f=>f())} export const useDesk=selector=>React.useSyncExternalStore(f=>{listeners.add(f);return()=>listeners.delete(f)},()=>selector(state));export const loadDesk=async()=>{}; export const fetchInsights=async()=>window.__referenceInsights; ${[...names].filter(name=>!base.includes(name)).map(name=>`export const ${name}=()=>{};`).join(' ')}`;
    await require('esbuild').build({ stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import Desk from ${JSON.stringify(path.join(client,'index.jsx'))};createRoot(document.getElementById('reference')).render(<Desk/>);`,resolveDir:web,loader:'jsx'},bundle:true,platform:'browser',format:'esm',jsx:'automatic',outfile:path.join(temporary,'reference.mjs'),nodePaths:[path.join(web,'node_modules')],logLevel:'warning',plugins:[{name:'pinned-source-renderer',setup(build){
        build.onLoad({filter:/[\\/]client[\\/]index\.jsx$/},()=>({contents:source.slice(0,source.indexOf('function PanelIcon(')).replace('function Desk()','export default function Desk()'),loader:'jsx',resolveDir:client}));
        build.onLoad({filter:/[\\/]client[\\/]desk\.js$/},()=>({contents:stub,loader:'jsx',resolveDir:web}));
        build.onLoad({filter:/[\\/]client[\\/]version\.js$/},()=>({contents:'export const updateUrl=()=>null;export const useVersionInfo=()=>null;',loader:'js'}));
        build.onLoad({filter:/[\\/]client[\\/]styles\.css$/},async args=>({contents:await readFile(args.path,'utf8'),loader:'text'}));
    }}]});
    const css=await readFile(path.join(web,'src/pages/studio/desk/dsh/host-theme.css'),'utf8');
    await writeFile(path.join(temporary,'reference.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Pinned upstream visual fixture</title><style>html,body,#reference{margin:0;width:100%;height:100%;overflow:hidden}*{box-sizing:border-box}${css}</style><body><div id="reference" class="dsh-host" data-platform="darwin"></div><script type="module" src="/reference.mjs"></script></body></html>`);
}
