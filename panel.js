(()=>{
 const CHANNEL='skill-patch-updater-v1',origin=location.origin;
 const existing=document.getElementById('skill-patch-updater-v1');
 if(globalThis.ChatGPTToolboxActive){alert('Một công cụ đang chạy. Dừng hoặc chờ hoàn tất.');return}
 document.getElementById('chatgpt-tools-cleanup')?.remove();
 if(existing){existing.style.display='block';return}
 const host=document.createElement('div');host.id='skill-patch-updater-v1';document.body.append(host);
 const shadow=host.attachShadow({mode:'open'});
 const style=document.createElement('style');style.textContent=':host{all:initial;pointer-events:auto} .box{font:14px system-ui;background:#111827;color:#f8fafc;position:fixed;z-index:2147483647;right:18px;top:18px;width:340px;max-width:calc(100vw - 36px);border:1px solid #475569;border-radius:14px;padding:16px;box-shadow:0 14px 50px #0008;box-sizing:border-box}h2{font-size:18px;margin:0 0 8px}p{line-height:1.45;color:#cbd5e1}label{display:block;margin:10px 0 4px}input[type=file]{color:#eee;width:100%}select{width:100%;padding:8px;background:#1e293b;color:white;border:1px solid #475569;border-radius:7px;box-sizing:border-box}button{background:#334155;color:#fff;border:0;border-radius:8px;padding:9px 11px;margin:5px 2px;cursor:pointer}button.primary{background:#0284c7}button:disabled{opacity:.4;cursor:not-allowed} .close{float:right;margin:0;padding:5px 9px}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:170px;overflow:auto;background:#020617;padding:9px;border-radius:8px;color:#bae6fd;font:12px/1.5 ui-monospace,monospace}.target{color:#6ee7b7;font-weight:bold}.muted{font-size:12px}';
 const box=document.createElement('section');box.className='box';box.innerHTML='<button class="close" id="close">✕</button><h2>Skill Patch Updater</h2><label>Skill to update</label><select id="skills"><option value="">Loading skill list…</option></select><button id="refresh">Refresh skill list</button><div class="target" id="target">Select a skill from the list.</div><p>Select a skill and Git patch. No detail dialog is needed.</p><label>Patch (.patch / .diff)</label><input type="file" id="patch" accept=".patch,.diff,text/plain"><label>Optional: manually downloaded skill ZIP</label><input type="file" id="base" accept=".zip,application/zip"><p class="muted">If automatic ZIP capture or replacement is unavailable, save the validated ZIP and upload it normally.</p><button id="prepare">Prepare ZIP only</button><button class="primary" id="go">Apply &amp; replace</button><button id="save" disabled>Save updated ZIP</button><pre id="status" aria-live="polite">Ready.</pre>';
 shadow.append(style,box);
 const el=id=>shadow.getElementById(id);
 const status=(s)=>{el('status').textContent=s};
 const visible=(e,allowOpacity=false)=>{
  allowOpacity=allowOpacity===true;
  if(!e||!e.isConnected||e.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
  const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;
  if(typeof e.checkVisibility==='function'&&!e.checkVisibility({checkOpacity:!allowOpacity,checkVisibilityCSS:true}))return false;
  for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.display==='none'||c.visibility==='hidden'||(!allowOpacity&&Number(c.opacity)===0))return false}
  return true;
 };
 const label=e=>(e.getAttribute('aria-label')||e.innerText||e.textContent||'').trim();
 function find(scope,query,re){return [...scope.querySelectorAll(query)].filter(e=>visible(e)&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&re.test(label(e)))}
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 function front(e){
  const r=e.getBoundingClientRect();const x=Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),y=Math.max(0,Math.min(innerHeight-1,r.top+r.height/2));
  const hit=document.elementFromPoint(x,y);return hit===e||e.contains(hit);
 }
 function pick(scope,query,re,desc){
  let a=find(scope,query,re);
  if(!a.length)throw new Error(desc+' not found (exact visible label: '+re+')');
  const direct=a.filter(e=>e.tagName==='BUTTON'||e.getAttribute('role')==='menuitem');if(direct.length)a=direct;
  const aria=a.filter(e=>e.hasAttribute('aria-label')&&re.test(e.getAttribute('aria-label')));if(aria.length)a=aria;
  const menu=a.filter(e=>e.getAttribute('aria-haspopup')==='menu');if(menu.length)a=menu;
  const active=a.filter(front);if(active.length)a=active;
  if(a.length>1&&new Set(a.map(label)).size!==1)throw new Error(desc+' ambiguous: '+a.map(label).join(' | '));
  // Equal exact labels inside the same verified dialog are responsive copies of the same action.
  return a[0];
 }
 const wait=async(fn,ms=12000)=>{const t=Date.now();while(Date.now()-t<ms){const x=fn();if(x)return x;await new Promise(r=>setTimeout(r,120))}throw new Error('Timed out waiting for a known Skills control');};
 function menuItem(re){
  const open=[...document.querySelectorAll('[role=menu][data-state=open],[role=menu]')].filter(visible);
  for(const m of open.reverse()){
   const a=find(m,'[role=menuitem],button',re);if(a.length)return a[0];
  }
  return find(document,'[role=menuitem]',re)[0]||find(document,'button',re)[0]||null;
 }
 async function openMenu(trigger,re){
  const found=()=>menuItem(re);
  if(found()){if(trigger.getAttribute('aria-expanded')==='true')return found();throw new Error('Close the other open menu before continuing.')}
  // Radix DropdownMenu opens on pointerdown/keydown, not a synthetic click.
  if(trigger.getAttribute('aria-haspopup')==='menu'){
   const opt={bubbles:true,cancelable:true,composed:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:1};
   trigger.dispatchEvent(new PointerEvent('pointerdown',opt));
   trigger.dispatchEvent(new PointerEvent('pointerup',{...opt,buttons:0}));
   try{return await wait(found,800)}catch{}
   if(trigger.getAttribute('aria-expanded')==='true')return await wait(found,5000);
   trigger.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true,composed:true}));
   try{return await wait(found,800)}catch{}
   if(trigger.getAttribute('aria-expanded')==='true')return await wait(found,5000);
  }
  trigger.click();return await wait(found,8000);
 }
 let busy=false,result=null;
 const main=()=>document.querySelector('main,[role=main]')||document;
 function groupOf(e){
  const hs=[...main().querySelectorAll('h2,[role=heading][aria-level="2"]')].filter(h=>!h.closest('[role=dialog]'));
  const before=hs.filter(h=>h.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING);
  return before.at(-1)?.innerText.trim()||'';
 }
 function skillButtons(){
  return [...main().querySelectorAll('button[aria-label^="More actions for "],[role=button][aria-label^="More actions for "]')]
   .filter(e=>!e.closest('[role=dialog],dialog')&&visible(e,true)&&!e.disabled)
   .map(e=>({node:e,title:e.getAttribute('aria-label').slice('More actions for '.length).trim(),group:groupOf(e)}))
   .filter(x=>x.title);
 }
 function getTarget(title){
  const matches=skillButtons().filter(x=>x.title===title);
  if(!matches.length)return null;
  // A skill appears in both Installed and Created by me. Prefer the owner's own listing.
  const owned=matches.filter(x=>/created by me|yours/i.test(x.group));
  const pool=owned.length?owned:matches;
  const onScreen=pool.filter(x=>visible(x.node)&&front(x.node));
  return (onScreen.length?onScreen:pool)[0];
 }
 function refreshSkills(){
  if(busy)return;
  const select=el('skills'),prev=select.value;
  const names=[...new Set(skillButtons().map(x=>x.title))].sort((a,b)=>a.localeCompare(b));
  const signature=names.join('\n');
  if(select.dataset.signature!==signature){
   select.dataset.signature=signature;select.replaceChildren();
   const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=names.length?'Choose a skill…':'No skill cards found — open Skills list';select.append(placeholder);
   for(const name of names){const o=document.createElement('option');o.value=name;o.textContent=name;select.append(o)}
   if(names.includes(prev))select.value=prev;else if(names.length===1)select.value=names[0];
  }
  el('target').textContent=select.value?'Target: '+select.value:names.length+' skill(s) detected';
 }
 const mo=new MutationObserver(()=>{if(!busy)refreshSkills()});
 mo.observe(document.body,{subtree:true,childList:true});
 el('skills').onchange=refreshSkills;
 el('refresh').onclick=refreshSkills;
 const send=(id,kind,data={})=>window.postMessage({channel:CHANNEL,id,kind,...data},origin);
 function bridge(id,kind,data,final,ms){
  return new Promise((resolve,reject)=>{let timer;
   const stop=()=>{clearTimeout(timer);window.removeEventListener('message',receive)};
   const receive=e=>{if(e.source!==window||e.origin!==origin||e.data?.channel!==CHANNEL||e.data.id!==id)return;
    if(e.data.kind===final){stop();resolve(e.data)}else if(/timeout$/.test(e.data.kind)){stop();reject(new Error(e.data.kind))}
   };
   window.addEventListener('message',receive);timer=setTimeout(()=>{stop();reject(new Error('Browser bridge timed out'))},ms||100000);send(id,kind,data)
  })
 }
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 async function getZip(title,{verify=false}={}){
  if(!verify&&el('base').files[0])return el('base').files[0];
  if(!title)throw new Error('Select the skill from the list');
  const target=getTarget(title);if(!target)throw new Error('Target skill card not found: '+title);
  if(!target.node.isConnected)throw new Error('Skill card changed before download');
  status((verify?'Verifying published ZIP':'Downloading current ZIP')+' via card: '+title+'…');
  const id=crypto.randomUUID();
  const promise=bridge(id,'arm-download',{memoryOnly:verify},'downloaded',245000);promise.catch(()=>{});
  await pause(80);
  target.node.scrollIntoView({block:'center',inline:'nearest'});
  const menu=await openMenu(target.node,/^Download(?: skill)?$/i);
  menu.click();return (await promise).blob;
 }
 function save(){if(!result)return;const blob=new Blob([result.bytes],{type:'application/zip'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=result.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 function siteToast(){
  return [...document.querySelectorAll('[role=alert],[data-sonner-toast],[role=status]')].filter(visible).map(e=>e.innerText).filter(Boolean).join('\n');
 }
 function visibleDialogs(){
  const all=[...document.querySelectorAll('[role=dialog],[role=alertdialog],[aria-modal="true"],dialog[open]')].filter(e=>visible(e)&&e.getAttribute('data-state')!=='closed');
  return all.filter(e=>!all.some(child=>child!==e&&e.contains(child))).reverse();
 }
 const replaceLabel=/^(?:Replace(?:\s+(?:the |this |existing |current )?(?:skill|version))?|Replace and (?:upload|update)|Yes,? replace|Replace existing)$/i;
 function replacementControl(d,title,skillName){
  const text=(d.innerText||'').trim(),head=[...d.querySelectorAll('h1,h2,h3,[role=heading]')].map(e=>e.innerText||e.textContent).join(' ');
  const named=text.toLowerCase().includes(skillName.toLowerCase())||text.toLowerCase().includes(title.toLowerCase());
  const conflict=/already exists|same name|replace (?:the |an )?existing skill|overwrite (?:the )?existing skill|skill with (?:this|the same) name/i.test(text);
  if(!/replace|overwrite/i.test(text)||(!named&&!conflict))return null;
  let buttons=find(d,'button,[role=button]',replaceLabel);
  if(!buttons.length&&/replace|overwrite/i.test(head)&&(named||conflict))buttons=find(d,'button,[role=button]',/^(Confirm|Continue|Yes|OK)$/i);
  return buttons.length===1?buttons[0]:null;
 }
 async function returnToList(title,r){
  // The app may automatically show the updated detail after upload; only close it.
  const d=visibleDialogs().find(x=>{
   const h=x.querySelector('h1,h2,[role=heading]');
   return h&&label(h).trim()===title&&find(x,'button,[role=button]',/^Close dialog$/i).length;
  });
  if(d)pick(d,'button,[role=button]',/^Close dialog$/i,'Close updated detail').click();
  return await wait(()=>!visibleDialogs().length&&getTarget(title),240000);
 }
 async function replace(title,r){
  if(!title||!getTarget(title))throw new Error('Selected skill card is no longer available');
  status('ZIP valid. Opening Add skill → Upload from your computer…');
  const add=await wait(()=>find(main(),'button,[role=button]',/^Add skill$/i)[0]);
  const option=await openMenu(add,/^Upload from your computer$/i);
  const file=new File([r.bytes],r.name,{type:'application/zip'}),id=crypto.randomUUID();
  const supplied=bridge(id,'arm-upload',{file},'file-supplied',18000);supplied.catch(()=>{});
  await pause(80);option.click();await supplied;
  status('ZIP supplied. Waiting for the official replacement dialog…');
  const started=Date.now();
  const outcome=await wait(()=>{
    for(const d of visibleDialogs()){
      const button=replacementControl(d,title,r.newSkill.name);
      if(button)return {kind:'replace',button};
    }
    const toast=siteToast();
    if(/error|failed|could not|too large/i.test(toast))throw new Error('Site reported: '+toast.slice(0,350));
    if(/skill (uploaded|updated|replaced)|successfully (uploaded|updated|replaced)/i.test(toast))return {kind:'uploaded'};
    // Some site variants return directly to the list, without a durable toast.
    if(Date.now()-started>45000&&!visibleDialogs().length&&getTarget(title)&&!document.querySelector('[aria-busy="true"]'))return {kind:'verify-only'};
    return null;
  },240000);
  if(outcome.kind==='replace'){
   status('Confirming Replace for '+title+'…');
   outcome.button.click();
   await wait(()=>{
    const toast=siteToast();if(/error|failed|could not|too large/i.test(toast))throw new Error('Site reported: '+toast.slice(0,350));
    return !visibleDialogs().some(d=>replacementControl(d,title,r.newSkill.name));
   },240000);
   await pause(1000);
  }
  await returnToList(title,r);
  // Download again from the exact list card to verify changed bytes. Never open detail to download.
  let verified;
  for(let i=0;i<2;i++){
   const published=await getZip(title,{verify:true});
   try{verified=await SkillPatchCore.verifyPublished(await published.arrayBuffer(),r);break}catch(err){if(i||!/^Published version still /.test(err.message))throw err; status('Upload may still be syncing. Waiting to verify again…');await pause(8000)}
  }
  status('SUCCESS: '+verified.name+' '+(verified.version?'v'+verified.version:'')+' — published ZIP verified ('+r.files.length+' changed files).');
 }
 async function run(auto){
  if(busy)return;if(globalThis.ChatGPTToolboxActive){status('Một công cụ khác đang chạy.');return}const patch=el('patch').files[0];if(!patch){status('Select a .patch first.');return}
  const title=el('skills').value;if(!title&&(auto||!el('base').files[0])){status('Select a skill from the dropdown first.');return}
  busy=true;globalThis.ChatGPTToolboxActive='skills';result=null;el('save').disabled=true;el('go').disabled=el('prepare').disabled=el('skills').disabled=el('refresh').disabled=true;
  try{
   const z=await getZip(title);
   result=await SkillPatchCore.patchZip(await z.arrayBuffer(),await patch.text(),{expectedDisplayName:title||undefined,progress:status});
   el('save').disabled=false;
   status('Validated '+result.oldSkill.name+' '+(result.oldSkill.version||'')+' → '+(result.newSkill.version||'')+'\n'+result.files.length+' file(s) changed. '+Math.round(result.bytes.byteLength/1048576)+' MiB.\n'+(auto?'Uploading…':'Click Save updated ZIP.'));
   if(auto)await replace(title,result);
  }catch(e){status('STOP: '+e.message+(result?'\nValidated ZIP can be saved manually. If upload already started, inspect installed version before retry.':'\nNo skill was changed. Select a downloaded ZIP if capture did not work.'))}
  finally{send(crypto.randomUUID(),'cancel');busy=false;if(globalThis.ChatGPTToolboxActive==='skills')delete globalThis.ChatGPTToolboxActive;el('go').disabled=el('prepare').disabled=el('skills').disabled=el('refresh').disabled=false;refreshSkills()}
 }
 el('save').onclick=save;el('prepare').onclick=()=>run(false);el('go').onclick=()=>run(true);
 el('close').onclick=()=>{if(busy){status('An operation is running. Wait for its result before closing.');return}host.style.display='none'};
 refreshSkills();
})();
