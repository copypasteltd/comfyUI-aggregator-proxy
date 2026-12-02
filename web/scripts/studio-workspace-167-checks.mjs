/** Native regressions for the five approved 166.1 review items. */
import assert from 'node:assert/strict';
import { closeStudioDrawers } from './studio-browser-interactions.mjs';

export async function verifyWorkspace167({page,goto,shot,report,check,context,newOwnedPage,origin,browserApiOrigin,choose,observe,api}) {
    const initial=report.submissions.length;
    report.review_167={physical_phone:'unavailable',real_text_provider:'not_configured',real_gpu_posts:0};
    await page.setViewportSize({width:1280,height:900});await goto('config');
    const name=page.getByPlaceholder('例如：我的 ComfyUI 服务'),key=page.getByPlaceholder('输入管理员提供的 API Key');
    const fill=async(label,secret)=>{await page.getByPlaceholder('https://gen.sub2share.xyz').fill(browserApiOrigin);await name.fill(label);await key.fill(secret);await page.getByRole('checkbox').check();};
    const connect=async(label,secret)=>{await fill(label,secret);await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await page.getByRole('button',{name:'刷新目录',exact:true}).waitFor();};
    const profiles=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('comfy-aggregator-studio');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('profiles'),q=tx.objectStore('profiles').get('connections');q.onsuccess=()=>resolve(q.result.profiles.map(({id,name,savedKey})=>({id,name,remembered:Boolean(savedKey)})));tx.oncomplete=()=>db.close();};}));
    if(await page.locator('.ant-select-clear').count())await page.locator('.ant-select-clear').click();
    await connect('167 connected A','synthetic-158-a');await page.locator('.ant-select-clear').click();await connect('167 local B','synthetic-158-b');
    await choose('已保存的连接','167 connected A');await connect('167 connected A','synthetic-158-a');
    let mode='normal',release,held,seen=false;const requests=[];
    const routeB=async route=>{
        if((await route.request().allHeaders()).authorization!=='Bearer synthetic-158-b')return route.fallback();
        const pathname=new URL(route.request().url()).pathname;requests.push(pathname);
        if(mode==='fail')return route.fulfill({status:503,contentType:'application/json',body:'{"error":{"message":"Synthetic unavailable catalog","code":"fixture_unavailable"}}'});
        if(mode==='hold'&&pathname==='/v1/models'){seen=true;await held;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:api.state.models})}).catch(()=>{});}
        return route.fallback();
    };
    await page.route(browserApiOrigin+'/v1/**',routeB);
    try {
        mode='fail';await choose('已保存的连接','167 local B');await fill('167 local B','synthetic-158-b');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();
        await page.getByText('本机原件已可读取',{exact:true}).waitFor();await observe(async()=>!(await name.isDisabled()));
        await page.getByRole('button',{name:'退出连接',exact:true}).click();
        await observe(async()=>!(await profiles()).find(p=>p.name==='167 local B').remembered);
        const after=await profiles();assert(after.find(p=>p.name==='167 connected A').remembered);assert(!after.find(p=>p.name==='167 local B').remembered);
        report.review_167.key_scope={exited_readonly_b_only:true,a_key_preserved:true,b_key_removed:true};await shot('identity-exit-scoped-key');
        check('167/01: exiting read-only B removes only its exact native saved identity key and retains A');
        mode='normal';await connect('167 local B','synthetic-158-b');await choose('已保存的连接','167 connected A');await connect('167 connected A','synthetic-158-a');
        mode='hold';seen=false;held=new Promise(resolve=>{release=resolve;});
        await choose('已保存的连接','167 local B');await fill('167 local B','synthetic-158-b');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await observe(async()=>seen);
        const before=requests.length;await page.getByRole('button',{name:'退出连接',exact:true}).click();await observe(async()=>!(await name.isDisabled()));
        assert.equal(await page.getByText('正在保存；此后输入的更改仍会保留。',{exact:true}).count(),0);assert.equal(await key.inputValue(),'synthetic-158-b');
        await shot('connection-abort-unlocked');await choose('已保存的连接','167 connected A');await connect('167 connected A','synthetic-158-a');
        mode='normal';release();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        assert(!requests.slice(before).includes('/v1/capabilities'));
        report.review_167.cancellation={unlocked_before_network_response:true,input_retained:true,new_connection_succeeds_before_old_response:true,no_late_capability_request:true};
        mode='hold';seen=false;held=new Promise(resolve=>{release=resolve;});
        await choose('已保存的连接','167 local B');await fill('167 local B','synthetic-158-b');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await observe(async()=>seen);
        const other=await newOwnedPage(context);
        try {await other.goto(origin+'/studio/config');await other.getByRole('button',{name:'刷新目录',exact:true}).waitFor();await choose('已保存的连接','167 local B',other);await other.getByRole('button',{name:'移除连接',exact:true}).click();await other.locator('.ant-popconfirm').getByRole('button',{name:/^确\s*定$/}).click();
            await page.getByText('连接已在其他标签页移除，请重新选择',{exact:true}).waitFor();await observe(async()=>!(await name.isDisabled()));
        } finally {await other.close();mode='normal';release();}
        report.review_167.cancellation.cross_tab_removal_unlocked=true;
        await choose('已保存的连接','167 connected A');await connect('167 connected A','synthetic-158-a');
        await page.evaluate(()=>{const original=Worker.prototype.postMessage,held=[];window.__schema167Held=0;window.__releaseSchema167=()=>{Worker.prototype.postMessage=original;for(const [worker,args]of held.splice(0))original.apply(worker,args);};Worker.prototype.postMessage=function(...args){if(args[0]?.schema&&args[0]?.request){held.push([this,args]);window.__schema167Held++;}else original.apply(this,args);};});
        try {await fill('167 connected A','synthetic-158-a');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await observe(async()=>await page.evaluate(()=>window.__schema167Held)>0);
            await page.getByRole('button',{name:'退出连接',exact:true}).click();await observe(async()=>!(await name.isDisabled()));report.review_167.cancellation.local_schema_wait_unlocked=true;
        } finally {await page.evaluate(()=>window.__releaseSchema167());}
        await connect('167 connected A','synthetic-158-a');
        check('167/02: aborting network/schema waits or deleting the active pending identity frees the form and suppresses late connection results');
    } finally {release?.();mode='normal';await page.unroute(browserApiOrigin+'/v1/**',routeB);}

    const localized=[];
    for(const [locale,prefix,lyric,fieldLabels]of[
        ['en-US','Warm acoustic','Soft light',['ABC score','Lyrics','Music style']],
        ['ru-RU','Тёплая','Свет',['Ноты ABC','Слова песни','Музыкальный стиль']],
    ]){
        await page.locator('.dsh-rail-language').selectOption(locale);await goto('library');
        const card=page.locator('[data-example-id="music-lyrics"]');await card.getByRole('button').click();await page.waitForURL(/\/canvas\//);
        const drawer=page.locator('.studio-composer'),style=drawer.locator('[data-studio-text="style"]'),lyrics=drawer.locator('[data-studio-text="lyrics"]');await style.waitFor();
        assert((await style.inputValue()).startsWith(prefix));assert((await lyrics.inputValue()).includes(lyric));
        const labels=await drawer.locator('[data-studio-text]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));assert.deepEqual(labels,fieldLabels);
        const project=new URL(page.url()).pathname.split('/').at(-1),frozen=await page.evaluate(async id=>{const p=await import('/probe.mjs'),row=await p.journalGet('documents','infinite-canvas:canvas_store');return JSON.parse(row.value).state.projects.find(project=>project.id===id).nodes.find(node=>node.metadata?.studioExampleTexts)?.metadata.studioExampleTexts;},project);
        assert(frozen.style.startsWith(prefix));assert(frozen.lyrics.includes(lyric));await shot('localized-case-'+locale);
        const custom=locale+' user-authored lyrics';await lyrics.fill(custom);await closeStudioDrawers(page);await page.locator('.studio-restore-draft').waitFor();
        await page.locator('.dsh-rail-language').selectOption(locale==='en-US'?'ru-RU':'en-US');await page.locator('.studio-restore-draft').click();await style.waitFor();assert.equal(await lyrics.inputValue(),custom);assert((await style.inputValue()).startsWith(prefix));
        await closeStudioDrawers(page);localized.push({locale,field_labels_translated:true,case_text_localized:true,creation_text_saved_in_project:true,custom_text_retained_after_locale_and_restore:true});
    }
    report.review_167.localization=localized;check('167/03: English/Russian named inputs and presets are localized, frozen in each case, and user edits survive language changes and draft restore');
    await page.locator('.dsh-rail-language').selectOption('zh-CN');await goto('config');
    const originalModels=structuredClone(api.state.models),originalCapabilities=structuredClone(api.state.capabilities),historical='comfy-3080-image-lustify-krea2';
    const restrict=model=>{model.usage.request_schema.properties.input.properties.prompt.maxLength=20;model.usage.example_request.input.prompt='Short valid prompt';api.state.changeRelease(model.id);};
    const refresh=async()=>{await goto('config');await page.getByRole('button',{name:'刷新目录',exact:true}).click();await observe(async()=>!(await name.isDisabled()));await goto('library');await page.locator('.studio-workflow-gallery > summary').click();await page.locator('.studio-workflow-gallery figure').first().waitFor();await observe(async()=>await page.locator('.studio-workflow-gallery .studio-example-availability[aria-busy=true]').count()===0);};
    try {
        await refresh();const imageCase=page.locator('.studio-workflow-gallery figure').first(),summary=imageCase.locator('.studio-example-availability');
        assert((await summary.innerText()).includes('历史请求参数与当前规格一致'));assert((await summary.innerText()).includes('1024x1024'));
        await imageCase.getByRole('button',{name:'用此案例创建画布',exact:true}).click();await page.waitForURL(/\/canvas\//);await page.locator('.studio-composer .studio-form label').first().waitFor();
        assert((await page.locator('.studio-composer .ant-select').first().innerText()).includes(originalModels.find(model=>model.id===historical).usage.display_name));await closeStudioDrawers(page);
        for(const model of api.state.models.filter(model=>model.usage.task_type==='text_to_image'))if(model.id===historical||model.id===originalModels.find(item=>item.usage.task_type==='text_to_image').id)restrict(model);
        await refresh();const next=await summary.innerText();assert(!next.includes(originalModels.find(model=>model.id===historical).usage.display_name));assert(!next.includes(originalModels.find(model=>model.usage.task_type==='text_to_image').usage.display_name));await shot('case-input-candidate-fallback');
        for(const model of api.state.models.filter(model=>model.usage.task_type==='text_to_image'))restrict(model);
        await refresh();await imageCase.getByText('案例输入不符合当前模型约束，请查看模型说明',{exact:true}).waitFor();assert((await summary.innerText()).includes('20'));
        await imageCase.getByRole('button',{name:'用此案例创建画布',exact:true}).click();await page.waitForURL(/\/canvas\//);await page.locator('.studio-composer').getByText('请选择可用模型',{exact:true}).waitFor();assert(await page.locator('.studio-composer .ant-drawer-footer').getByRole('button',{name:/提交.*项生成任务/}).isDisabled());await shot('case-input-requirements-explained');await closeStudioDrawers(page);
        report.review_167.matching={historical_exact_model_preferred:true,incompatible_history_and_first_candidate_skipped:true,all_rejected_reason_visible:true,invalid_case_submit_disabled:true};
    } finally {api.state.models=originalModels;api.state.capabilities=originalCapabilities;await goto('config');await page.getByRole('button',{name:'刷新目录',exact:true}).click();await observe(async()=>!(await name.isDisabled()));}
    check('167/04+05: actual input schemas filter case candidates, exact authorized historical presets take priority, and rejected cases remain editable without submission');
    assert.equal(report.submissions.length,initial);report.review_167.additional_generation_submissions=0;await goto('desk');
}
