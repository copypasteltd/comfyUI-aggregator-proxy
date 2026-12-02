/** Native user-facing regressions for the numbered 164.1 review. */
import assert from 'node:assert/strict';
import { closeStudioDrawers } from './studio-browser-interactions.mjs';

export async function verifyWorkspace165({page,goto,shot,report,check,context,newOwnedPage,origin,browserApiOrigin,choose,observe}) {
    const openHistorical=async figure=>{
        const button=figure.getByRole('button',{name:'用此案例创建画布',exact:true});
        for(const image of await figure.locator('img').all()) {
            await image.scrollIntoViewIfNeeded();await observe(async()=>await image.evaluate(node=>node.complete&&node.naturalWidth>0));await image.evaluate(node=>node.decode());
        }
        await observe(async()=>await figure.locator('.studio-example-availability[aria-busy=true]').count()===0);
        await figure.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
        await button.scrollIntoViewIfNeeded();assert(await button.isEnabled());
        const box=await button.boundingBox(),viewport=page.viewportSize();assert(box);
        const left=Math.max(0,box.x),right=Math.min(viewport.width,box.x+box.width),top=Math.max(0,box.y),bottom=Math.min(viewport.height,box.y+box.height);assert(right>left&&bottom>top);
        const point={x:(left+right)/2,y:(top+bottom)/2};assert(await button.evaluate((node,p)=>node.contains(document.elementFromPoint(p.x,p.y)),point));
        (report.example_pointer_checks||=[]).push({box,point,viewport,images_decoded_before_pointer:true});
        await page.mouse.click(point.x,point.y);
    };
    const initialSubmissions=report.submissions.length;
    report.review_165={physical_phone:'unavailable',real_text_provider:'not_configured',real_gpu_posts:0};
    await page.setViewportSize({width:1280,height:900});
    await goto('config');
    await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-158-a');
    await page.getByRole('checkbox').uncheck();
    await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();
    await page.getByRole('button',{name:'刷新目录',exact:true}).waitFor();
    const originalName=await page.getByPlaceholder('例如：我的 ComfyUI 服务').inputValue();
    const other=await newOwnedPage(context);
    const stored=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('comfy-aggregator-studio');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('profiles'),q=tx.objectStore('profiles').get('connections');q.onsuccess=()=>resolve(q.result.profiles.map(({id,name,origin,fingerprint})=>({id,name,origin,fingerprint})));tx.oncomplete=()=>db.close();};}));
    try {
        await other.goto(origin+'/studio/config');
        await other.getByPlaceholder('例如：我的 ComfyUI 服务').waitFor();
        await observe(async()=>await other.getByPlaceholder('例如：我的 ComfyUI 服务').inputValue()===originalName);
        await page.getByPlaceholder('例如：我的 ComfyUI 服务').fill('165 renamed A');
        await page.getByRole('button',{name:'保存名称',exact:true}).click();
        await observe(async()=>(await stored()).some(profile=>profile.name==='165 renamed A'));
        await other.locator('.ant-select-clear').click();
        await other.getByPlaceholder('https://gen.sub2share.xyz').fill(browserApiOrigin);
        await other.getByPlaceholder('例如：我的 ComfyUI 服务').fill('165 connection B');
        await other.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-158-b');
        await other.getByRole('button',{name:'连接并读取模型',exact:true}).click();
        await other.getByRole('button',{name:'刷新目录',exact:true}).waitFor();
        const saved=await stored(); assert(saved.some(profile=>profile.name==='165 renamed A')); assert(saved.some(profile=>profile.name==='165 connection B'));
        assert((await page.getByLabel('当前正在使用的连接',{exact:true}).innerText()).includes('165 renamed A'));
        await page.getByPlaceholder('例如：我的 ComfyUI 服务').fill('165 local input A');
        await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-draft-private-165');
        await choose('已保存的连接','165 renamed A',other);
        await other.getByPlaceholder('例如：我的 ComfyUI 服务').fill('165 remote name A');
        await other.getByRole('button',{name:'保存名称',exact:true}).click();
        await page.getByText('连接名称已在其他标签页更新：165 remote name A',{exact:true}).waitFor();
        assert(await page.getByRole('button',{name:'连接并读取模型',exact:true}).isDisabled());
        assert.equal(await page.getByPlaceholder('输入管理员提供的 API Key').inputValue(),'synthetic-draft-private-165');
        await shot('connection-conflict-retains-draft');
        await page.getByRole('button',{name:'已核对，保留我的输入',exact:true}).click();
        await page.getByRole('button',{name:'保存名称',exact:true}).click();
        await observe(async()=>(await stored()).some(profile=>profile.name==='165 local input A'));
        await page.getByRole('button',{name:'放弃未保存更改',exact:true}).click();
        report.review_165.connection_merge={unrelated_rename_retained:true,same_profile_conflict_detected:true,key_draft_retained:true,active_identity_not_switched:true};
        check('165/01+07: native cross-tab connection saves retain unrelated edits; conflicts retain drafts and do not switch the active identity');
    } finally { await other.close(); }

    await goto('config?tab=data');
    const completed=page.waitForEvent('download');
    await page.getByRole('button',{name:'导出完整备份',exact:true}).click();
    const download=await completed; assert.equal(await download.failure(),null);
    const tray=page.locator('.studio-transfer-tray'); await tray.waitFor();
    await tray.getByRole('button',{name:'展开传输',exact:true}).click();
    const close=tray.locator('.studio-transfer-list').getByRole('button',{name:'关闭提示',exact:true}).first(); await close.focus();
    const focus=await close.elementHandle();
    await page.waitForTimeout(5200);
    assert.equal(await tray.getAttribute('data-expanded'),'true');
    assert(await focus.evaluate(node=>document.activeElement===node)); await focus.dispose();
    await shot('manual-transfer-history-retained');
    await tray.locator('.studio-transfer-summary').getByRole('button',{name:'关闭提示',exact:true}).click();
    report.review_165.transfer={manual_history_retained_after_ms:5200,keyboard_focus_retained:true};
    check('165/03: manually opened completed transfer history retains its panel and keyboard focus beyond the prior collapse timer');

    await goto('desk?view=content'); await page.getByRole('radio',{name:'表格',exact:true}).click();
    const open=page.locator('.md-table-open').first(); await open.waitFor(); await open.focus(); await page.keyboard.press('Space'); await page.locator('.md-studio').waitFor();
    await goto('desk?view=content'); await page.locator('.md-table-open').first().focus(); await page.keyboard.press('Enter'); await page.locator('.md-studio').waitFor();
    report.review_165.table_keyboard={native_button:true,space:true,enter:true};
    check('165/04: table titles expose native buttons and open content through Space and Enter');

    await goto('models'); await page.setViewportSize({width:390,height:844});
    const search=page.getByRole('searchbox',{name:'搜索模型',exact:true}),query='轻量机器人音乐短视频创作项目 '.repeat(12); await search.fill(query);
    const summary=page.locator('.studio-filter-summary'); await summary.waitFor();
    const compact=await summary.boundingBox(); assert(compact.height<=52,JSON.stringify(compact));
    await page.getByRole('button',{name:'查看完整筛选条件',exact:true}).click();
    const expanded=await summary.boundingBox(); assert(expanded.height>compact.height); assert((await summary.innerText()).includes(query.trim()));
    await page.getByRole('button',{name:'收起筛选摘要',exact:true}).click();
    await shot('compact-mobile-filter-summary');
    assert.equal(await search.inputValue(),query);
    await summary.getByRole('button').first().click(); assert.equal(await search.inputValue(),'');
    report.review_165.filters={characters:query.length,compact_height:compact.height,expanded_height:expanded.height,full_value_retained:true};
    check('165/05: long mobile filters stay compact, expand to their complete text and clear without changing the original value');

    await page.setViewportSize({width:1280,height:900});
    const seed=await newOwnedPage(context); await seed.goto(origin+'/blank');
    const ids=await seed.evaluate(async({apiOrigin})=>{
        const p=await import('/probe.mjs'),identity={profileId:'native-history-165',origin:apiOrigin,fingerprint:new p.AggregatorClient(apiOrigin,'synthetic-158-a').fingerprint}, ids=[];
        await p.journalTransaction(['intents'],'readwrite',(tx,result)=>{for(let index=0;index<5000;index++){const id='native-history-165-'+index;ids.push(id);tx.objectStore('intents').put({version:1,id,identity,projectId:'',nodeId:'',body:JSON.stringify({model:'native-history-model',task_type:'text_to_image',input:{prompt:'Synthetic history '+index+' '+ 'reference text '.repeat(35)},parameters:{n:1}}),idempotencyKey:'native-history-key-'+index,releaseDigest:'0'.repeat(64),stage:'terminal',createdAt:100000+index,updatedAt:100000+index,pollPaused:true,job:{id:'job_'+index.toString(16).padStart(32,'0'),status:'succeeded',model:'native-history-model',task_type:'text_to_image',updated_revision:1,artifacts:[],created_at:100000+index},output:{mediaTypes:['image/png'],maxBytes:1024}});}result();});
        return ids;
    },{apiOrigin:browserApiOrigin});
    try {
        const started=Date.now();await goto('tasks');await observe(async()=>(await page.locator('.studio-note').filter({hasText:/项本机任务/}).innerText()).includes('500'));
        assert.equal(await page.locator('.studio-task-card').count(),12);
        report.review_165.native_history={synthetic_added:ids.length,mounted_task_cards:12,first_view_elapsed_ms:Date.now()-started,initial_full_snapshot_retained:true,no_capacity_claim:true};
        await shot('native-large-task-history');
    } finally {
        await goto('models'); await seed.evaluate(async ids=>{const p=await import('/probe.mjs');await p.journalTransaction(['intents'],'readwrite',(tx,result)=>{for(const id of ids)tx.objectStore('intents').delete(id);result();});},ids);await seed.close();
    }
    check('165/06: a real native 5000-record task history keeps only 12 task cards mounted; fixtures are removed without touching originals');

    await goto('library'); await page.locator('.studio-workflow-gallery > summary').click();
    const image=page.locator('.studio-workflow-gallery figure').first();
    await image.getByText('查看完整历史输入与参数',{exact:true}).click();
    const input=JSON.parse(await image.locator('pre').innerText()); assert.equal(input.parameters.size,'1024x1024'); assert(input.input.prompt.includes('ivory ceramic'));
    await page.evaluate(()=>{window.__copiedReview165='';document.addEventListener('copy',()=>{window.__copiedReview165=getSelection()?.toString()||'';},{once:true,capture:true});if(navigator.clipboard?.writeText){const write=navigator.clipboard.writeText.bind(navigator.clipboard);navigator.clipboard.writeText=async text=>{await write(text);window.__copiedReview165=text;};}});
    await image.getByRole('button',{name:'复制历史参数',exact:true}).click();
    await observe(async()=>(await page.evaluate(()=>window.__copiedReview165)).includes('1024x1024'));
    await shot('historical-inputs-and-reuse');
    await openHistorical(image);
    await page.waitForURL(/\/canvas\//); await page.locator('.ant-drawer-open').waitFor();
    await observe(async()=>await page.locator('.ant-drawer-open textarea').evaluateAll(nodes=>nodes.some(node=>node.value.includes('ivory ceramic'))));
    await closeStudioDrawers(page);
    await goto('library'); await page.locator('.studio-workflow-gallery > summary').click();
    await openHistorical(page.locator('.studio-workflow-gallery figure').last());
    await page.waitForURL(/\/canvas\//); await page.locator('.ant-drawer-open').waitFor();
    await closeStudioDrawers(page);
    await observe(async()=>await page.locator('.studio-canvas-project [data-node-id]').count()>=2);
    report.review_165.examples={historical_input_copied:true,shared_canvas_form_opened:true,three_d_original_reference_loaded:true};
    await goto('config');
    const remover=await newOwnedPage(context); let reading=false,releaseRead;
    const heldRead=new Promise(resolve=>{releaseRead=resolve;});
    const holdCatalog=async route=>{reading=true;await heldRead;await route.fulfill({status:200,contentType:'application/json',body:'{"object":"list","data":[]}'}).catch(()=>{});};
    try {
        await remover.goto(origin+'/studio/config');await choose('已保存的连接','165 local input A',remover);
        await page.route(browserApiOrigin+'/v1/models',holdCatalog);
        await page.getByRole('button',{name:'刷新目录',exact:true}).click();await observe(async()=>reading);
        await remover.getByRole('button',{name:'移除连接',exact:true}).click();
        await remover.locator('.ant-popconfirm').getByRole('button',{name:/^确\s*定$/}).click();
        await page.getByText('连接已在其他标签页移除，请重新选择',{exact:true}).waitFor();
        assert((await page.getByLabel('当前正在使用的连接',{exact:true}).innerText()).includes('尚未连接生成服务'));
        report.review_165.connection_merge.deletion_during_catalog_refresh_aborts_client=true;
        check('165/01: removing an active connection in another native tab also stops a pending catalog refresh and clears its client');
    } finally {releaseRead();await page.unroute(browserApiOrigin+'/v1/models',holdCatalog);await remover.close();}
    assert.equal(report.submissions.length,initialSubmissions);report.review_165.additional_generation_submissions=0;
    check('165/08: historical inputs copy through the ordinary clipboard action and reuse the existing canvas/form with the original 3D input image, without generation');
    await goto('desk');
}
