/** Native regressions for the five approved 167.1 review items. */
import assert from 'node:assert/strict';
import { closeStudioDrawers } from './studio-browser-interactions.mjs';

export async function verifyWorkspace168({page,goto,shot,report,check,browserApiOrigin,choose,observe,api}) {
    const initial=report.submissions.length;
    report.review_168={physical_phone:'unavailable',real_text_provider:'not_configured',real_gpu_posts:0};
    await page.setViewportSize({width:1280,height:900});await goto('config');
    const name=page.getByPlaceholder('例如：我的 ComfyUI 服务'),key=page.getByPlaceholder('输入管理员提供的 API Key');
    const fill=async(label,secret)=>{await page.getByPlaceholder('https://gen.sub2share.xyz').fill(browserApiOrigin);await name.fill(label);await key.fill(secret);await page.getByRole('checkbox').check();};
    const connect=async(label,secret)=>{await fill(label,secret);await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await page.getByRole('button',{name:'刷新目录',exact:true}).waitFor();};
    const profiles=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const request=indexedDB.open('comfy-aggregator-studio');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('profiles'),read=tx.objectStore('profiles').get('connections');read.onsuccess=()=>resolve(read.result.profiles.map(({name,savedKey})=>({name,remembered:Boolean(savedKey)})));tx.oncomplete=()=>db.close();};}));
    if(await page.locator('.ant-select-clear').count())await page.locator('.ant-select-clear').click();
    await connect('168 connected A','synthetic-158-a');await page.locator('.ant-select-clear').click();await connect('168 connected B','synthetic-158-b');await choose('已保存的连接','168 connected A');await connect('168 connected A','synthetic-158-a');
    await page.evaluate(()=>{const put=IDBObjectStore.prototype.put;window.__restoreProfilePut168=()=>{IDBObjectStore.prototype.put=put;};window.__profileAbort168=0;IDBObjectStore.prototype.put=function(...args){const result=put.apply(this,args);if(this.transaction.db.name==='comfy-aggregator-studio'&&this.name==='profiles'&&args[1]==='connections'){window.__profileAbort168++;this.transaction.abort();}return result;};});
    try {
        await page.getByRole('button',{name:'退出连接',exact:true}).click();await page.getByText('当前会话已断开，但保存的 Key 尚未移除',{exact:true}).waitFor();
        assert((await profiles()).find(item=>item.name==='168 connected A').remembered);assert.equal(await page.getByRole('button',{name:'退出连接',exact:true}).count(),0);
        await page.getByRole('button',{name:/重试移除保存的 Key$/}).click();await page.getByText('当前会话已断开，但保存的 Key 尚未移除',{exact:true}).waitFor();
        assert((await profiles()).find(item=>item.name==='168 connected A').remembered);await shot('key-removal-failure-retry');
    } finally {await page.evaluate(()=>window.__restoreProfilePut168());}
    await choose('已保存的连接','168 connected B');await connect('168 connected B','synthetic-158-b');
    await page.getByRole('button',{name:/重试移除保存的 Key$/}).click();await observe(async()=>await page.getByRole('button',{name:/重试移除保存的 Key$/}).count()===0);
    const saved=await profiles();assert(!saved.find(item=>item.name==='168 connected A').remembered);assert(saved.find(item=>item.name==='168 connected B').remembered);
    assert((await page.locator('[aria-label="当前正在使用的连接"]').innerText()).includes('168 connected B'));
    report.review_168.key_removal={failure_visible:true,repeat_failure_retains_warning:true,only_original_identity_retried:true,new_connection_remains_active:true,other_saved_key_retained:true};
    check('168/01: an aborted native profile transaction exposes retained Key and retry; retry forgets only original A while connected B stays active');

    let release,seen=false;const gate=new Promise(resolve=>{release=resolve;});
    const hold=async route=>{if((await route.request().allHeaders()).authorization!=='Bearer synthetic-158-a')return route.fallback();seen=true;await gate;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:api.state.models})}).catch(()=>{});};
    await page.route(browserApiOrigin+'/v1/models',hold);
    try {
        await choose('已保存的连接','168 connected A');await fill('168 connected A','synthetic-158-a');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await observe(async()=>seen);
        await choose('已保存的连接','168 connected B');assert.equal(await name.inputValue(),'168 connected B');release();await observe(async()=>!(await name.isDisabled()));
        assert.equal(await name.inputValue(),'168 connected B');assert((await page.locator('[aria-label="当前正在使用的连接"]').innerText()).includes('168 connected A'));await shot('connection-selection-retained');
        report.review_168.selection={new_editing_selection_preserved:true,actual_connected_a_shown_separately:true};
    } finally {release();await page.unroute(browserApiOrigin+'/v1/models',hold);}
    check('168/03: A completing its connection preserves the newer editing choice of B and shows actual A separately');

    const originals={models:structuredClone(api.state.models),capabilities:structuredClone(api.state.capabilities)};
    const refresh=async()=>{await goto('config');await page.getByRole('button',{name:'刷新目录',exact:true}).click();await observe(async()=>!(await name.isDisabled()));};
    try {
        const broken=api.state.models[0].id;delete api.state.models[0].usage;await refresh();assert(await name.isVisible());
        await goto('models');if(await page.getByRole('button',{name:'重置筛选',exact:true}).count())await page.getByRole('button',{name:'重置筛选',exact:true}).click();
        const card=page.locator('.studio-model-card').filter({hasText:broken});await card.waitFor();assert((await card.innerText()).includes('缺少受支持的模型用法说明'));
        await card.locator('.studio-card-open').click();const drawer=page.locator('.ant-drawer-open .studio-model-drawer');await drawer.getByText('缺少受支持的模型用法说明',{exact:true}).waitFor();assert.equal(await drawer.getByRole('button',{name:'用此模型新建画布',exact:true}).count(),0);await shot('unavailable-model-isolated');await closeStudioDrawers(page);
        await goto('library');await page.locator('[data-example-id="product-photo"] .studio-example-availability b').waitFor();
        await page.locator('[data-example-id="product-photo"] button').click();await page.waitForURL(/\/canvas\//);await page.locator('.studio-composer').getByRole('combobox',{name:'生成模型',exact:true}).waitFor();await closeStudioDrawers(page);
        report.review_168.catalog={bad_model_reason_visible:true,settings_retained:true,unavailable_detail_cannot_generate:true,complete_models_and_examples_usable:true};
    } finally {api.state.models=structuredClone(originals.models);api.state.capabilities=structuredClone(originals.capabilities);await refresh();}
    check('168/02: one model without usage remains an explicit unavailable entry while settings, model details and valid case forms work');
    try {
        const model=api.state.models.find(item=>item.usage.task_type==='text_to_image'),valid=structuredClone(model.usage.presets[0]);model.usage.presets=[{...valid,size:'0x0'},valid];api.state.changeRelease(model.id);await refresh();await goto('library');
        const card=page.locator('[data-example-id="product-photo"]');await card.waitFor();await observe(async()=>await card.locator('.studio-example-availability[aria-busy=true]').count()===0);assert((await card.locator('.studio-example-availability').innerText()).includes(valid.size));
        await card.getByRole('button').click();await page.waitForURL(/\/canvas\//);const drawer=page.locator('.studio-composer');await drawer.getByRole('combobox',{name:'生成模型',exact:true}).waitFor();
        assert((await drawer.locator('.ant-select').first().innerText()).includes(model.usage.display_name));assert((await drawer.locator('.ant-select').nth(1).innerText()).includes(valid.size));await shot('legal-preset-fallback');await closeStudioDrawers(page);
        report.review_168.presets={same_model_later_valid_preset_selected:true,original_invalid_specification_not_rewritten:true,form_and_card_agree:true};
    } finally {api.state.models=structuredClone(originals.models);api.state.capabilities=structuredClone(originals.capabilities);await refresh();}
    check('168/04: a schema-invalid first preset is skipped in favor of the same model valid authorized preset without changing published or historical inputs');

    const inject=async(pathname)=>page.evaluate(pathname=>{const post=Worker.prototype.postMessage;window.__restoreCaseValidator168=()=>{Worker.prototype.postMessage=post;};Worker.prototype.postMessage=function(message,...rest){if(location.pathname.includes(pathname)&&message?.schema&&message?.request){queueMicrotask(()=>this.onmessage({data:{id:message.id,error:'Synthetic 168 validation fault'}}));return;}return post.call(this,message,...rest);};},pathname);
    const catalogReads=()=>api.state.requests.filter(item=>['/v1/access-policy','/v1/models','/v1/capabilities'].includes(item.path)).length;
    await goto('library');await page.locator('.studio-workflow-gallery > summary').click();await page.locator('.studio-workflow-gallery figure').first().waitFor();await observe(async()=>await page.locator('.studio-workflow-gallery .studio-example-availability[aria-busy=true]').count()===0);
    await inject('/canvas/');
    try {
        await page.locator('.studio-workflow-gallery figure').first().getByRole('button',{name:'用此案例创建画布',exact:true}).click();await page.waitForURL(/\/canvas\//);await page.locator('.studio-composer .ant-alert').filter({hasText:'Synthetic 168 validation fault'}).getByRole('button',{name:'重试案例校验',exact:true}).waitFor();await shot('case-form-validation-retry');
    } finally {await page.evaluate(()=>window.__restoreCaseValidator168());}
    const reads=catalogReads();await page.locator('.studio-composer').getByRole('button',{name:'重试案例校验',exact:true}).click();await page.locator('.studio-composer').getByRole('combobox',{name:'生成模型',exact:true}).waitFor();assert.equal(catalogReads(),reads);assert((await page.locator('.studio-composer textarea').first().inputValue()).includes('ivory ceramic'));await closeStudioDrawers(page);
    await inject('/library');
    try {await goto('library');await page.locator('.studio-workflow-gallery > summary').click();await page.locator('.studio-workflow-gallery figure').first().getByRole('button',{name:'重试案例校验',exact:true}).waitFor();await shot('case-card-validation-retry');}
    finally {await page.evaluate(()=>window.__restoreCaseValidator168());}
    const beforeCard=catalogReads(),first=page.locator('.studio-workflow-gallery figure').first();await first.getByRole('button',{name:'重试案例校验',exact:true}).click();await first.getByText('当前匹配模型：',{exact:false}).waitFor();assert.equal(catalogReads(),beforeCard);
    report.review_168.retry={form_retry_visible:true,card_retry_visible:true,recovery_without_catalog_request:true,original_description_retained:true};
    assert.equal(report.submissions.length,initial);report.review_168.additional_generation_submissions=0;
    check('168/05: failed form and card checks retry in place using the same current catalog and retained description, without generation or uploads');await goto('desk');
}
