/** Native regressions for the six approved 165.1 review items. */
import assert from 'node:assert/strict';
import { closeStudioDrawers } from './studio-browser-interactions.mjs';

export async function verifyWorkspace166({page,goto,shot,report,check,context,newOwnedPage,origin,browserApiOrigin,choose,observe}) {
    const initial=report.submissions.length;
    report.review_166={physical_phone:'unavailable',real_text_provider:'not_configured',real_gpu_posts:0};
    const name=page.getByPlaceholder('例如：我的 ComfyUI 服务'),key=page.getByPlaceholder('输入管理员提供的 API Key');
    const connect=async(label,secret)=>{await page.getByPlaceholder('https://gen.sub2share.xyz').fill(browserApiOrigin);await name.fill(label);await key.fill(secret);await page.getByRole('checkbox').uncheck();await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await page.getByRole('button',{name:'刷新目录',exact:true}).waitFor();};
    await page.setViewportSize({width:1280,height:900});await goto('config');
    if(await page.locator('.ant-select-clear').count())await page.locator('.ant-select-clear').click();
    await connect('166 connected A','synthetic-158-a');await page.locator('.ant-select-clear').click();await connect('166 local B','synthetic-158-b');
    await choose('已保存的连接','166 connected A');await key.fill('synthetic-158-a');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await page.getByRole('button',{name:'刷新目录',exact:true}).waitFor();
    const other=await newOwnedPage(context);
    const failB=async route=>(await route.request().allHeaders()).authorization==='Bearer synthetic-158-b'?route.fulfill({status:503,contentType:'application/json',body:'{"error":{"message":"Synthetic unavailable catalog","code":"fixture_unavailable"}}'}):route.fallback();
    try {
        await other.goto(origin+'/studio/config');await observe(async()=>await other.getByPlaceholder('例如：我的 ComfyUI 服务').inputValue()==='166 connected A');
        await page.route(browserApiOrigin+'/v1/access-policy',failB);
        await choose('已保存的连接','166 local B');await key.fill('synthetic-158-b');await page.getByRole('button',{name:'连接并读取模型',exact:true}).click();await page.getByText('本机原件已可读取',{exact:true}).waitFor();
        await other.getByPlaceholder('例如：我的 ComfyUI 服务').fill('166 A renamed elsewhere');await other.getByRole('button',{name:'保存名称',exact:true}).click();
        await observe(async()=>(await page.locator('.ant-select').innerText()).includes('166 local B'));
        await page.getByText('本机原件已可读取',{exact:true}).waitFor();
        await shot('readonly-identity-retained');
        await choose('已保存的连接','166 local B',other);await other.getByRole('button',{name:'移除连接',exact:true}).click();await other.locator('.ant-popconfirm').getByRole('button',{name:/^确\s*定$/}).click();
        await page.getByText('连接已在其他标签页移除，请重新选择',{exact:true}).waitFor();assert.equal(await page.getByText('本机原件已可读取',{exact:true}).count(),0);
        report.review_166.readonly_identity={unrelated_rename_retained:true,actual_identity_removal_exits:true};
        check('166/01: read-only B survives an unrelated native-tab rename and exits only when B itself is removed');
    } finally {await page.unroute(browserApiOrigin+'/v1/access-policy',failB);await other.close();}

    const imageUrl=origin+'/studio/workflow-examples/image.png',imageResponse=await fetch(imageUrl),imageBytes=Buffer.from(await imageResponse.arrayBuffer());assert.equal(imageResponse.status,200);
    let releaseImage,seen=false;const gate=new Promise(resolve=>{releaseImage=resolve;});
    const heldImage=async route=>{seen=true;await gate;await route.fulfill({status:200,contentType:'image/png',body:imageBytes}).catch(()=>{});};
    await page.route(imageUrl,heldImage);
    try {
        await page.goto(origin+'/studio/library');await page.locator('.studio-examples-grid').waitFor();await page.locator('.studio-workflow-gallery > summary').click();
        const figure=page.locator('.studio-workflow-gallery figure').first(),button=figure.getByRole('button',{name:'用此案例创建画布',exact:true}),image=figure.locator('img');
        await figure.waitFor();
        await observe(async()=>await page.locator('.studio-workflow-gallery .studio-example-availability[aria-busy=true]').count()===0);
        await button.scrollIntoViewIfNeeded();await observe(async()=>seen);
        const before=await image.evaluate(node=>({height:node.getBoundingClientRect().height,natural:node.naturalWidth,button:node.closest('figure').querySelector('.studio-actions button:last-child').getBoundingClientRect().top}));
        releaseImage();await image.evaluate(node=>node.decode());await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const after=await image.evaluate(node=>({height:node.getBoundingClientRect().height,button:node.closest('figure').querySelector('.studio-actions button:last-child').getBoundingClientRect().top}));
        assert(before.height>0);assert.equal(before.natural,0);assert(Math.abs(after.button-before.button)<=1,JSON.stringify({before,after}));
        report.review_166.media_layout={reserved_height:before.height,button_movement_px:after.button-before.button};await shot('stable-historical-gallery');
        check('166/04: a held original PNG reserves its display area and does not move the case action after decoding');
    } finally {releaseImage();await page.unroute(imageUrl,heldImage);}
    const projectIds=()=>page.evaluate(async()=>{const p=await import('/probe.mjs'),row=await p.journalGet('documents','infinite-canvas:canvas_store');return row?.value?JSON.parse(row.value).state.projects.map(project=>project.id):[];});
    const beforeProjects=await projectIds();
    for(const action of ['navigate','stop']){
        if(!page.url().endsWith('/studio/library'))await goto('library');
        const summary=page.locator('.studio-workflow-gallery > summary');if(!(await summary.evaluate(node=>node.parentElement.open)))await summary.click();
        const figure=page.locator('.studio-workflow-gallery figure').last(),button=figure.locator('.studio-actions button').last(),reference=figure.locator('img');
        await reference.scrollIntoViewIfNeeded();await observe(async()=>await reference.evaluate(node=>node.complete&&node.naturalWidth>0));await reference.evaluate(node=>node.decode());await button.scrollIntoViewIfNeeded();
        let release,requested=false;const pending=new Promise(resolve=>{release=resolve;});
        const hold=async route=>{requested=true;await pending;await route.fulfill({status:200,contentType:'image/png',body:imageBytes}).catch(()=>{});};
        await page.route(imageUrl,hold);
        try {
            await button.click();await observe(async()=>requested);assert(await button.isDisabled());assert(await button.evaluate(node=>node.classList.contains('ant-btn-loading')));
            (report.preparation_diagnostics||=[]).push({action,url:page.url(),panel:await page.locator('.studio-example-preparing').innerText(),buttons:await page.locator('.studio-example-preparing button').allTextContents(),stop_named_count:await page.getByRole('button',{name:'停止案例准备',exact:true}).count()});
            await page.locator('.studio-example-preparing button').waitFor();
            if(action==='navigate'){await shot('preparing-example-with-stop');await page.getByRole('link',{name:'模型',exact:true}).click();await page.waitForURL('**/studio/models');}
            else {await page.locator('.studio-example-preparing button').click();await page.getByText('案例准备已停止，已保存内容保留；未发起生成。',{exact:true}).waitFor();}
            release();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            if(action==='navigate')await page.getByRole('heading',{name:'找到这次创作的模型',exact:true}).waitFor();
            assert(new URL(page.url()).pathname.endsWith(action==='navigate'?'/models':'/library'));assert.deepEqual(await projectIds(),beforeProjects);
        } finally {release();await page.unroute(imageUrl,hold);}
    }
    report.review_166.preparation={leaving_prevents_redirect:true,stop_prevents_creation:true,existing_projects_retained:true,loading_visible:true};
    check('166/02: both leaving and explicitly stopping a held sample preparation retain the selected route and original native project list');

    await page.setViewportSize({width:390,height:844});
    const copy=page.locator('.studio-workflow-gallery figure').first().getByRole('button',{name:'复制描述',exact:true});await copy.evaluate(node=>node.scrollIntoView({block:'center'}));
    const targets=await page.locator('.studio-workflow-gallery .studio-actions button').evaluateAll(nodes=>nodes.map(node=>({visual:node.getBoundingClientRect().height,touch:parseFloat(getComputedStyle(node,'::after').height)})));assert(targets.every(row=>row.touch>=44));
    await page.evaluate(()=>{window.__copy166='';document.addEventListener('copy',()=>{window.__copy166=getSelection()?.toString()||'';},{once:true,capture:true});if(navigator.clipboard?.writeText){const write=navigator.clipboard.writeText.bind(navigator.clipboard);navigator.clipboard.writeText=async text=>{await write(text);window.__copy166=text;};}});
    const box=await copy.boundingBox(),point={x:box.x+box.width/2,y:box.y-3};assert(await copy.evaluate((node,p)=>node.contains(document.elementFromPoint(p.x,p.y)),point));await page.mouse.click(point.x,point.y);await observe(async()=>(await page.evaluate(()=>window.__copy166)).includes('ivory ceramic'));
    report.review_166.touch={targets:targets.length,minimum_touch_height:Math.min(...targets.map(row=>row.touch)),native_copy_outside_visual_button:true};await shot('mobile-case-touch-controls');
    check('166/05: mobile case actions retain their visual style, expose 44px touch height and copy through a real pointer outside the visible button edge');

    await page.setViewportSize({width:1280,height:900});await goto('config');if(await page.locator('.ant-select-clear').count())await page.locator('.ant-select-clear').click();await connect('166 matching A','synthetic-158-a');await goto('library');await page.locator('.studio-workflow-gallery > summary').click();
    const gallery=page.locator('.studio-workflow-gallery');await gallery.locator('figure').first().waitFor();await observe(async()=>await gallery.locator('.studio-example-availability[aria-busy=true]').count()===0);assert.equal(await gallery.getByText('当前匹配模型：',{exact:false}).count(),4);
    await shot('current-case-matching');
    await page.evaluate(()=>{
        const original=Worker.prototype.postMessage,held=[];
        window.__releaseSchema166=()=>{Worker.prototype.postMessage=original;for(const [worker,args] of held.splice(0))original.apply(worker,args);};
        Worker.prototype.postMessage=function(...args){if(args[0]?.schema&&args[0]?.request)held.push([this,args]);else original.apply(this,args);};
    });
    try {
        await gallery.locator('figure').nth(2).getByRole('button',{name:'用此案例创建画布',exact:true}).click();await page.waitForURL(/\/canvas\//);await page.locator('.ant-drawer-open').waitFor();
        await page.locator('.ant-drawer-open').getByText('正在核对当前案例参数…',{exact:true}).waitFor();
        assert.equal(await page.locator('.ant-drawer-open input,.ant-drawer-open textarea').count(),0);
        assert(await page.locator('.ant-drawer-open .ant-drawer-footer').getByRole('button',{name:/提交.*项生成任务/}).isDisabled());
        await closeStudioDrawers(page);
    } finally {await page.evaluate(()=>window.__releaseSchema166());}
    assert.equal(await page.locator('.ant-drawer-open').count(),0);
    await goto('library');
    await page.getByRole('link',{name:'设置',exact:true}).click();await page.getByRole('button',{name:'退出连接',exact:true}).click();await goto('library');await page.locator('.studio-workflow-gallery > summary').click();
    await page.locator('.studio-workflow-gallery').getByText('连接服务后，自动匹配已授权模型与合法规格。',{exact:true}).first().waitFor();
    assert.equal(await page.locator('.studio-workflow-gallery').getByText('连接服务后，自动匹配已授权模型与合法规格。',{exact:true}).count(),4);
    report.review_166.matching={current_models_visible:4,disconnected_explanation:true,shared_parameter_check:true,initialization_blocks_edit_and_submit:true,closed_form_stays_closed_after_result:true};
    assert.equal(report.submissions.length,initial);report.review_166.additional_generation_submissions=0;
    check('166/03+06: the existing schema-backed parameter adapter feeds current model/specification summaries and disconnected explanations without generation');
    await goto('desk');
}
