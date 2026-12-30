// Spec 014 integration, real Next navigation; never submit/read contacts.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
const { values } = parseArgs({options:{
  url:{type:'string',default:'http://127.0.0.1:3000'},
  out:{type:'string',default:'qa/route-transition'},
  widths:{type:'string',default:'360,390,430,1920,1440,1280,1024,768,375'},
}});
await mkdir(values.out,{recursive:true});
const browser=await chromium.launch({ channel: "chrome" });
const report={matrix:[],checks:[],limitations:['Headless Chromium, no physical phone or field INP']};
const heights={360:780,390:844,430:932,375:812,768:1024,1024:768,1280:800,1440:900,1920:1080};
const errors=[];
const idle=page=>page.waitForFunction(()=>document.querySelector('[data-route-transition]')?.dataset.state==='idle',{},{timeout:3000});
async function prepare(width=390,reduced=false,setup) {
  const context=await browser.newContext({viewport:{width,height:heights[width]},isMobile:width<768,hasTouch:width<768,reducedMotion:reduced?'reduce':'no-preference'});
  await context.route('**/api/kontakty',r=>r.abort());
  if(setup)await setup(context);
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.goto(`${values.url}/o-projektu`);
  await page.waitForFunction(wanted=>document.documentElement.dataset.reducedMotion===String(wanted),reduced);
  await page.evaluate(()=>document.fonts.ready);
  return {page,context};
}
// The footer lists no pages since spec 024: what it does not hold is in the menu.
async function link(page,path) {
  let target=page.locator(`footer a[href="${path}"]`).last();
  if(!await target.count()){await page.locator('[aria-controls=chapter-menu]').click();target=page.locator(`#chapter-menu a[href="${path}"]`).first();}
  await target.focus();await page.keyboard.press('Enter');
}
const check=async(name,fn)=>{
  try{report.checks.push({name,pass:true,evidence:await fn()});}
  catch(error){report.checks.push({name,pass:false,error:String(error)});}
};
try {
  for(const width of values.widths.split(',').map(Number))for(const reduced of [false,true]) {
    const startErrors=errors.length;
    const {page,context}=await prepare(width,reduced);
    const row={width,reduced,pass:true};
    try{
      assert.equal(await page.locator('[data-route-transition]').getAttribute('data-state'),'idle','no initial intro');
      await link(page,'/zapojte-se');
      await page.waitForURL('**/zapojte-se');
      row.stateAtRouteChange=await page.locator('[data-route-transition]').getAttribute('data-state');
      // Spec 024: the cover carries the name of the page it opens.
      row.name=await page.locator('[data-route-type]').textContent();
      if(!reduced)assert.equal(row.name,'Sdílet svůj příběh','the cover names the destination');
      if(!reduced){
        await page.waitForFunction(()=>document.querySelector('[data-route-transition]').dataset.state==='full');
        if([390,1440].includes(width)){
          await page.locator('[data-route-transition]').evaluate(root=>root.getAnimations({subtree:true}).forEach(animation=>{const {delay,iterations}=animation.effect.getTiming();animation.pause();animation.currentTime=500+(iterations===Infinity?0:delay);}));
          // From the menu the road starts later (spec 045): its colour is already over the screen.
          // Spec 036: half way the road has opened over the whole page and one thing stands on it.
          row.road=await page.evaluate(()=>{const box=e=>e.getBoundingClientRect(),halves=[...document.querySelectorAll('[data-route-half]')].map(box),thing=box(document.querySelector('[data-route-thing]'));return{left:Math.min(...halves.map(r=>r.left)),right:innerWidth-Math.max(...halves.map(r=>r.right)),top:Math.max(...halves.map(r=>r.top)),bottom:innerHeight-Math.min(...halves.map(r=>r.bottom)),thing:thing.width,on:thing.right>0&&thing.left<innerWidth&&thing.bottom>0&&thing.top<innerHeight};});
          assert.ok(['left','right','top','bottom'].every(side=>row.road[side]<=0.5)&&row.road.thing>60&&row.road.on,`the road covers the page: ${JSON.stringify(row.road)}`);
          await page.screenshot({path:`${values.out}/${width}-transition-50.png`});
          await page.locator('[data-route-transition]').evaluate(root=>root.getAnimations({subtree:true}).forEach(animation=>animation.play()));
        }
      }
      await idle(page);
      assert.ok(await page.getByRole('heading',{level:1}).isVisible());
      assert.equal(await page.locator('[data-route-transition]').getAttribute('data-active'),null);
      row.overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
      assert.equal(row.overflow,0,'route overflow');
      await page.goBack();await page.waitForURL('**/o-projektu');await idle(page);
      await page.goForward();await page.waitForURL('**/zapojte-se');await idle(page);
      if([390,1440].includes(width))await page.screenshot({path:`${values.out}/${width}-${reduced?'reduced':'settled'}.png`});
      assert.equal(errors.length,startErrors,'no browser errors');
    }catch(error){row.pass=false;row.error=String(error);}
    report.matrix.push(row);await context.close();
  }
  await check('Window → story hands the film over, without the panel',async()=>{
    const {page,context}=await prepare();await link(page,'/pribehy');await page.waitForURL('**/pribehy');await idle(page);
    await page.evaluate(()=>{window.__blueFrames=[];window.__watch=setInterval(()=>{if(document.querySelector('[data-route-transition]').hasAttribute('data-active'))window.__blueFrames.push(performance.now());},10);});
    const card=page.locator('main a[href="/pribehy/anne"]').first();await card.focus();await page.keyboard.press('Enter');
    await page.waitForURL('**/pribehy/anne');await page.waitForTimeout(600);
    assert.ok(await page.locator('[data-story-film]').isVisible());
    const fullFrames=await page.evaluate(()=>{clearInterval(window.__watch);return window.__blueFrames.length;});
    assert.equal(fullFrames,0);await context.close();return {fullFrames};
  });
  await check('Rapid real Next requests keep the last choice and clear the veil',async()=>{
    const {page,context}=await prepare();
    await page.evaluate(()=>{for(const href of ['/pribehy','/o-projektu','/zapojte-se'])document.querySelector(`#chapter-menu a[href="${href}"]`).click();});
    await page.waitForURL('**/zapojte-se');await idle(page);
    assert.ok(await page.getByRole('heading',{level:1}).isVisible());await context.close();return 'last Next destination wins';
  });
  await check('Menu preference cancels SVG immediately, subsequent navigation is quiet',async()=>{
    const {page,context}=await prepare();await link(page,'/zapojte-se');
    await page.waitForFunction(()=>document.querySelector('[data-route-transition]').dataset.state==='full');
    await page.evaluate(()=>{localStorage.setItem('era40-reduce-motion','1');dispatchEvent(new Event('era40-motion-change'));});
    await page.waitForFunction(()=>document.documentElement.dataset.reducedMotion==='true');
    assert.equal(await page.locator('[data-route-transition]').getAttribute('data-active'),null);
    await page.waitForURL('**/zapojte-se');await link(page,'/o-projektu');await page.waitForURL('**/o-projektu');await idle(page);
    assert.equal(await page.locator('[data-route-transition]').getAttribute('data-active'),null);
    await context.close();return 'menu preference respected during and after animation';
  });
  await check('Menu navigation closes its dialog',async()=>{
    const {page,context}=await prepare();await page.locator('[aria-controls=chapter-menu]').click();
    const dialog=page.locator('#chapter-menu');await dialog.getByRole('link',{name:'Sdílet svůj příběh'}).click();
    await page.waitForURL('**/zapojte-se');await idle(page);assert.equal(await dialog.getAttribute('open'),null);
    await context.close();return 'dialog closed, page accessible';
  });
  await check('Native ViewTransition API absent, same real navigation still works',async()=>{
    const {page,context}=await prepare(390,false,ctx=>ctx.addInitScript(()=>{document.startViewTransition=undefined;}));
    await link(page,'/zapojte-se');await page.waitForURL('**/zapojte-se');await idle(page);
    assert.ok(await page.getByRole('heading',{level:1}).isVisible());
    await link(page,'/pribehy');await page.waitForURL('**/pribehy');await idle(page);
    await page.locator('main a[href="/pribehy/anne"]').first().focus();await page.keyboard.press('Enter');
    await page.waitForURL('**/pribehy/anne');await page.getByRole('heading',{level:1}).waitFor();await idle(page);
    assert.equal(await page.locator('[data-route-transition]').getAttribute('data-active'),null);
    assert.ok(await page.getByRole('heading',{level:1}).isVisible());
    await context.close();return 'panel fallback and film handover on actual Next routes';
  });
  await check('Without JavaScript, SSR content is visible and the overlay stays hidden',async()=>{
    const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await context.route('**/api/kontakty',r=>r.abort());
    const page=await context.newPage();await page.goto(`${values.url}/o-projektu`);
    assert.ok(await page.getByRole('heading',{level:1}).isVisible());
    assert.equal(await page.locator('[data-route-transition]').evaluate(root=>getComputedStyle(root).visibility),'hidden');
    await context.close();return 'real SSR heading accessible, no JavaScript veil';
  });
  await check('Mobile height changes preserve motion; width changes safely cancel it',async()=>{
    const {page,context}=await prepare();await link(page,'/zapojte-se');
    await page.waitForFunction(()=>document.querySelector('[data-route-transition]').dataset.state==='full');
    await page.setViewportSize({width:390,height:900});
    assert.equal(await page.locator('[data-route-transition]').getAttribute('data-state'),'full');
    await page.setViewportSize({width:430,height:900});await idle(page);
    assert.equal(await page.locator('[data-route-transition]').getAttribute('data-active'),null);
    await context.close();return 'address bar height does not cancel; rotation/width clears the veil';
  });
  // Spec 036: the pages change under the closed road. Every frame from the click on says what stands on the screen.
  const film=page=>page.evaluate(()=>{const under=document.querySelector('[data-route-under]'),frames=window.__film=[];const look=()=>{const main=[...document.querySelectorAll('main')].find(e=>e.getClientRects().length>0);frames.push({at:performance.now(),name:main?.querySelector('h1')?.textContent.trim().slice(0,40)??'',time:under.getAnimations()[0]?.currentTime??null,state:document.querySelector('[data-route-transition]').dataset.state});requestAnimationFrame(look);};look();});
  const click=(page,path)=>page.evaluate(href=>{window.__clicked=performance.now();document.querySelector(`#chapter-menu a[href="${href}"], header a[href="${href}"]`).click();},path);
  const seen=page=>page.evaluate(()=>window.__film.filter(f=>f.at>=window.__clicked).map(f=>({...f,at:Math.round(f.at-window.__clicked)})));
  for(const [width,to] of [[1440,'/'],[1440,'/pribehy'],[390,'/'],[390,'/40-let']])await check(`${width} → ${to}: the new page is never seen before the road closes`,async()=>{
    const {page,context}=await prepare(width);await film(page);await click(page,to);await page.waitForURL(url=>url.pathname===to);await idle(page);
    const frames=await seen(page),old=frames[0].name,first=frames.find(f=>f.name!==old),end=frames.findLast(f=>f.state==='full');
    await context.close();
    assert.ok(first&&first.time>=310&&first.time<=560,`changed at ${JSON.stringify(first)}`);
    assert.ok(end.at<1900,`the veil lasted ${end.at} ms`);
    return {changedAt:first.at,lasted:end.at,frames:frames.length};
  });
  const slow=ms=>ctx=>ctx.route(/_rsc=/,async route=>{await new Promise(r=>setTimeout(r,ms));await route.continue().catch(()=>{});});
  for(const width of [1440,390])await check(`${width}: the closed road waits for a slow page`,async()=>{
    const {page,context}=await prepare(width,false,slow(1500));await film(page);await click(page,'/zapojte-se');await page.waitForTimeout(1000);
    const wait=await page.evaluate(()=>{const root=document.querySelector('[data-route-transition]'),at=(x,y)=>document.elementFromPoint(x,y);return{waiting:root.hasAttribute('data-wait'),covered:[[20,120],[innerWidth/2,innerHeight/2],[innerWidth-20,innerHeight-20]].every(([x,y])=>root.contains(at(x,y))),rocks:document.querySelector('[data-route-thing]').getAnimations().length};});
    assert.deepEqual(wait,{waiting:true,covered:true,rocks:2});
    await page.waitForURL('**/zapojte-se');await idle(page);
    const frames=await seen(page),old=frames[0].name,first=frames.find(f=>f.name!==old),end=frames.findLast(f=>f.state==='full');await context.close();
    assert.ok(first.at>1400&&first.time>=390&&first.time<=560,`changed at ${JSON.stringify(first)}`);
    return {changedAt:first.at,lasted:end.at};
  });
  await check('A page that does not come never keeps the veil, a late one does not jump in',async()=>{
    const {page,context}=await prepare(390,false,slow(6500));
    await film(page);await click(page,'/zapojte-se');await page.waitForTimeout(5600);
    const frames=await seen(page),end=frames.findLast(f=>f.state==='full');
    assert.ok(end&&end.at<5400&&frames.at(-1).state==='idle',`the veil lasted ${end?.at} ms`);
    await page.waitForURL('**/zapojte-se',{timeout:12000});await idle(page);assert.ok(await page.getByRole('heading',{level:1}).isVisible());
    const late=(await seen(page)).some(f=>f.state==='fade');await context.close();assert.ok(late,'the late page fades in');return {lasted:end.at};
  });
  await check('On a phone the main pages load before the menu opens',async()=>{
    const {page,context}=await prepare(390);await page.waitForTimeout(2500);
    const loaded=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('_rsc=')).map(r=>new URL(r.name).pathname));await context.close();
    for(const href of ['/','/pribehy','/40-let','/tvoje-era','/zapojte-se'])assert.ok(loaded.includes(href),`${href} not loaded: ${loaded}`);
    return [...new Set(loaded)];
  });
  await check('A second click changes nothing, another link goes straight to its own page',async()=>{
    const {page,context}=await prepare();await film(page);await click(page,'/zapojte-se');await page.waitForTimeout(150);
    await page.evaluate(()=>document.querySelector('#chapter-menu a[href="/zapojte-se"]').click());await page.waitForTimeout(60);
    const time=(await seen(page)).at(-1).time;assert.ok(time>150,`started again: ${time}`);
    await click(page,'/40-let');await page.waitForURL('**/40-let');await idle(page);
    const names=[...new Set((await seen(page)).map(f=>f.name))];await context.close();
    assert.equal(names.length,2,`on the way: ${names}`);return {names};
  });
  report.errors=errors;
  report.pass=report.matrix.every(row=>row.pass)&&report.checks.every(row=>row.pass)&&!errors.length;
}finally{await browser.close();}
await writeFile(`${values.out}/report.json`,JSON.stringify(report,null,2));
console.log(JSON.stringify({pass:report.pass,matrix:report.matrix.length,checks:report.checks,failures:report.matrix.filter(row=>!row.pass),errors:report.errors},null,2));
process.exitCode=report.pass?0:1;
