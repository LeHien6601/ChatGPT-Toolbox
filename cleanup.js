/* Local DOM-only cleanup tools, adapted from the two user-provided bookmarklets.
   No mutation occurs until explicit user confirmation. */
(()=>{
'use strict';
if(globalThis.ChatGPTToolboxCleanup)return;
const norm=s=>String(s||'').replace(/\s+/g,' ').trim(),txt=e=>norm(e?.innerText),name=e=>norm(e?.getAttribute('aria-label')||e?.title||txt(e));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),fail=m=>{throw Error(m)};
function visible(e){if(!e?.isConnected||!e.getClientRects().length||e.closest('[hidden]'))return false;let c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'}
const all=(scope,sel)=>[...scope.querySelectorAll(sel)].filter(visible);
const buttons=p=>all(p,'button,[role=button]');
const enabled=e=>e&&!e.disabled&&e.getAttribute('aria-disabled')!=='true';
const dialogs=()=>all(document,'dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]').filter(e=>e.getAttribute('data-state')!=='closed');
const deepest=items=>items.filter(e=>!items.some(c=>c!==e&&e.contains(c)));
function element(tag,t='',p){const e=document.createElement(tag);e.textContent=t;p.append(e);return e}
function mount(title){
 const old=document.getElementById('chatgpt-tools-cleanup');if(old)old.remove();
 const sp=document.getElementById('skill-patch-updater-v1');if(sp)sp.style.display='none';
 const host=document.createElement('div');host.id='chatgpt-tools-cleanup';host.style.cssText='position:fixed;top:16px;right:16px;z-index:2147483647;width:min(365px,calc(100vw - 32px));pointer-events:auto';document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 element('style',`:host{all:initial;font:14px/1.45 system-ui;pointer-events:auto;color:#f8fafc}.box{box-sizing:border-box;background:#111827;padding:16px;border:1px solid #475569;border-radius:14px;box-shadow:0 14px 50px #0008;max-height:calc(100vh - 32px);overflow:auto}h2{font-size:18px;margin:0 0 10px}p{margin:8px 0;color:#cbd5e1;white-space:pre-wrap;overflow-wrap:anywhere}button{cursor:pointer;background:#34445a;color:#f8fafc;border:0;border-radius:8px;padding:9px 11px;margin:5px 5px 0 0}button:disabled{opacity:.45;cursor:not-allowed}.danger{background:#b52c42}.list{max-height:min(44vh,320px);overflow:auto;margin:8px 0;background:#0b1220;border-radius:8px;padding:0 8px}label{display:flex;align-items:flex-start;gap:8px;padding:8px 0;border-bottom:1px solid #334155;overflow-wrap:anywhere}input{accent-color:#299bd5;margin-top:4px}label span{flex:1}.warning{font-size:12px;color:#ffd1b9}.status{display:block;white-space:pre-wrap;overflow-wrap:anywhere;background:#050c16;color:#a5d9fa;border-radius:8px;padding:10px;margin:10px 0;font:12px/1.5 ui-monospace,monospace;min-height:36px}.rowdone{opacity:.65;text-decoration:line-through}`,root);
 const box=element('section','',root);box.className='box';
 const heading=element('h2',title,box);
 const info=element('p','',box),actions=element('div','',box);
 const status=element('div','Sẵn sàng.',box);status.className='status';status.setAttribute('aria-live','polite');
 const close=element('button','Đóng',actions);
 return {host,root,box,heading,info,actions,status,close};
}
function operation(ui,mode,initialUrl){
 let busy=false,stopped=false;
 const key=e=>{if(e.key==='Escape'&&busy){stopped=true;ui.status.textContent='Đang dừng. Lệnh đã gửi có thể hoàn tất.'}};
 ui.close.onclick=()=>{if(busy){stopped=true;ui.status.textContent='Đang dừng. Không gửi lệnh xóa tiếp.'}else ui.host.remove()};
 return {
  get busy(){return busy},
  begin(message,controls=[]){
   if(busy||globalThis.ChatGPTToolboxActive)return false;
   if(!confirm(message))return false;
   busy=true;stopped=false;globalThis.ChatGPTToolboxActive=mode;ui.close.textContent='Dừng (Esc)';
   controls.forEach(c=>c.disabled=true);window.addEventListener('keydown',key,true);return true;
  },
  guard(){if(stopped||location.href!==initialUrl||!ui.host.isConnected)fail('Đã dừng hoặc trang đã thay đổi')},
  async wait(fn,msg,tries=100,ms=180){for(let i=0;i<tries;i++){this.guard();const x=fn();if(x)return x;await sleep(ms)}fail(msg)},
  end(){busy=false;if(globalThis.ChatGPTToolboxActive===mode)delete globalThis.ChatGPTToolboxActive;window.removeEventListener('keydown',key,true);ui.close.textContent='Đóng'}
 };
}
function images(){
 const ui=mount('Dọn ảnh Space'),op=operation(ui,'images',location.href);
 function page(){
  const u=new URL(location.href);if(!/^\/space\/?$/.test(u.pathname))return false;
  return u.searchParams.get('category')==='images'||all(document,'[role=tab][aria-selected=true],button[aria-pressed=true][aria-haspopup=menu]').some(e=>name(e)==='Images'||txt(e)==='Images');
 }
 const items=()=>[...document.querySelectorAll('[data-library-item][data-library-selection-id]')];
 const id=r=>r.dataset.librarySelectionId;
 const checkbox=r=>r.querySelector('[data-library-column=selection] [role=checkbox]');
 const title=r=>r.querySelector('[role=row]')?.getAttribute('aria-label')||'(ảnh)';
 const ownedImage=r=>id(r)&&visible(r)&&r.querySelector('[role=row][aria-label]')&&checkbox(r)&&r.querySelector('[data-first-name="You"]')&&[...r.querySelectorAll('[data-library-item-metadata] span')].some(e=>norm(e.textContent)==='Image');
 const rows=()=>items().filter(ownedImage);
 const selected=()=>items().filter(r=>r.querySelector('[role=row][aria-selected=true],[role=checkbox][aria-checked=true],[role=checkbox][aria-checked=mixed]'));
 const count=()=>{const m=document.body.innerText.match(/\b(\d+)\s+(?:(?:items?|images?|files?)\s+)?selected\b/i);return m?+m[1]:0};
 const deletes=p=>buttons(p).filter(b=>/^(delete|delete selected(?: items)?|delete images?)$/i.test(name(b))||txt(b)==='Delete');
 const actionDeletes=()=>all(document,'[role=toolbar][aria-label="Selected item actions"]').flatMap(deletes);
 const clean=()=>!selected().length&&!count()&&!actionDeletes().length&&!dialogs().length;
 const singleSelected=r=>{const s=selected();if(count()>1||s.length>1||s.some(e=>e!==r))fail('Có mục khác được chọn');return s.length===1&&checkbox(r)?.getAttribute('aria-checked')==='true'};
 if(!page()){ui.info.textContent='Mở Space → Images, chọn giao diện danh sách tiếng Anh, rồi mở công cụ lại.';ui.status.textContent='Không thao tác trên trang này.';return}
 const found=rows();ui.info.textContent=found.length+' ảnh thuộc You đang hiển thị. '+(found[0]?'Ảnh đầu: '+title(found[0]):'Không nhận diện được dòng ảnh.');
 if(!found.length||!clean()){ui.status.textContent=!found.length?'Không có dòng ảnh phù hợp. Cuộn hoặc đổi giao diện danh sách.':'Bỏ chọn các mục và đóng hộp thoại trước khi chạy.';return}
 const one=element('button','Thử 1 ảnh',ui.actions),many=element('button','Xóa tất cả ảnh You',ui.actions);one.className=many.className='danger';
 ui.status.textContent='Chỉ xóa ảnh chính chủ (You). Xóa là vĩnh viễn.';
 async function run(single){
  if(!page()||!clean()||!rows().length){ui.status.textContent='Trang/lựa chọn đã thay đổi. Mở lại công cụ.';return}
  const first=rows()[0];
  if(!op.begin(single?'Xóa vĩnh viễn ảnh đầu tiên: '+title(first)+'?':'Xóa vĩnh viễn TẤT CẢ ảnh có chủ sở hữu You trong danh sách Images hiện tại, kể cả ảnh tải thêm?', [one,many]))return;
  let done=0;
  try{
   while(true){
    op.guard();if(!page()||!clean())fail('Kiểm tra trang và bỏ chọn các mục còn lại');
    let list=rows();for(let i=0;i<5&&!list.length;i++){await sleep(900);op.guard();list=rows()}
    if(!list.length){ui.status.textContent='Đã xóa '+done+' ảnh. Không còn ảnh phù hợp đang hiển thị.';break}
    const row=list[0],keyId=id(row),label=title(row);ui.status.textContent='Đang chọn · '+label;
    row.scrollIntoView({block:'center'});await sleep(300);op.guard();
    const b=checkbox(row);if(!clean()||!ownedImage(row)||!page()||!enabled(b)||b.getAttribute('aria-checked')!=='false')fail('Không thể chọn an toàn');b.click();
    const del=await op.wait(()=>{if(!singleSelected(row))return;const ds=actionDeletes();if(dialogs().length||ds.length>1)fail('Không xác định được nút Delete duy nhất');return ds.length===1&&enabled(ds[0])&&!row.contains(ds[0])&&ds[0]},'Không thấy nút Delete sau khi tick');
    await sleep(180);op.guard();if(!singleSelected(row)||!ownedImage(row)||id(row)!==keyId||!page()||actionDeletes().length!==1||!del.isConnected||dialogs().length)fail('Lựa chọn thay đổi');
    ui.status.textContent='Đang chờ xác nhận · '+label;del.click();
    const ok=await op.wait(()=>{const ds=deepest(dialogs());if(ds.length!==1)return;const t=txt(ds[0]);if(/delete (?:this |the |your )?(?:chat|conversation|project|workspace|account|folder|space)s?\b/i.test(t)||/\b(?:[2-9]|\d{2,}) (?:items|files|images)\b/i.test(t))fail('Hộp thoại không khớp với một ảnh');const bs=deletes(ds[0]).filter(e=>txt(e)==='Delete'&&enabled(e));return bs.length===1&&bs[0]},'Không nhận diện được nút Delete trong xác nhận');
    op.guard();if(!singleSelected(row)||id(row)!==keyId||!ownedImage(row))fail('Lựa chọn thay đổi');ok.click();
    ui.status.textContent='Đang chờ ảnh biến mất…';await op.wait(()=>!dialogs().length&&page()&&clean()&&!items().some(r=>id(r)===keyId),'Chưa xác minh được ảnh đã xóa');
    await sleep(650);op.guard();if(!page()||!clean()||items().some(r=>id(r)===keyId))fail('Danh sách chưa ổn định');
    done++;ui.heading.textContent='Đã xóa '+done+' ảnh';
    if(single){ui.status.textContent='Đã thử xong 1 ảnh. Mở lại công cụ nếu muốn dọn tiếp.';break}
   }
  }catch(e){ui.status.textContent=e.message+'. Đã xác minh '+done+' ảnh. Kiểm tra trước khi chạy lại.'}
  finally{op.end()}
 }
 one.onclick=()=>run(true);many.onclick=()=>run(false);
}
function archives(){
 const ui=mount('Dọn chat lưu trữ'),op=operation(ui,'archives',location.href);
 const input=()=>[...document.querySelectorAll('input')].find(e=>/search archived chats/i.test((e.placeholder||'')+' '+(e.getAttribute('aria-label')||'')));
 const scope=()=>input()?.closest('[role=dialog],[role=alertdialog],dialog')||document;
 const page=()=>!!input()?.isConnected;
 function scan(){
  if(!page())return [];
  const out=[],root=scope();
  for(const b of buttons(root).filter(e=>txt(e)==='Delete')){
   for(let p=b.parentElement;p&&p!==document.body&&p!==root;p=p.parentElement){
    const bs=buttons(p);if(bs.filter(e=>txt(e)==='Delete').length!==1)break;
    if(bs.filter(e=>txt(e)==='Unarchive').length!==1)continue;
    const label=norm(p.innerText.replace(/Unarchive\s*Delete\s*$/,''));
    if(!label||label===txt(p))continue;
    out.push({b,label});break;
   }
  }
  return out;
 }
 if(!page()){ui.info.textContent='Mở ChatGPT → Settings → Archived chats (giao diện tiếng Anh), rồi mở công cụ lại.';ui.status.textContent='Không thao tác trên trang này.';return}
 const initial=new Set(dialogs()),rows=scan();ui.info.textContent=rows.length+' chat lưu trữ đang hiển thị. Chọn riêng từng chat hoặc chọn tất cả.';
 if(!rows.length){ui.status.textContent='Không thấy dòng có cả Unarchive và Delete.';return}
 const fresh=()=>deepest(dialogs().filter(d=>!initial.has(d)));
 const list=element('div','',ui.box);list.className='list';ui.box.insertBefore(list,ui.actions);
 function check(p,t){const l=element('label','',p),c=element('input','',l);c.type='checkbox';element('span',t,l);return c}
 const master=check(list,'Chọn tất cả chat đang hiển thị');
 for(const r of rows)r.c=check(list,r.label);
 const run=element('button','Xóa 0 chat',ui.actions);run.className='danger';
 const selected=()=>rows.filter(r=>r.c.checked);
 function update(){const n=selected().length;master.checked=n===rows.length;master.indeterminate=n>0&&n!==rows.length;run.disabled=n===0;run.textContent='Xóa '+n+' chat'}
 master.onchange=()=>{rows.forEach(r=>r.c.checked=master.checked);update()};rows.forEach(r=>r.c.onchange=update);update();
 ui.status.textContent='Chỉ xóa những chat đã tick. Không thể hoàn tác.';
 run.onclick=async()=>{
  const todo=selected(),counts=new Map();for(const r of rows)counts.set(r.label,(counts.get(r.label)||0)+1);
  if(!todo.length||!page()||fresh().length)return;
  if(!op.begin('Xóa vĩnh viễn '+todo.length+' chat đã chọn? Không thể hoàn tác.',[run,master,...rows.map(r=>r.c)]))return;
  let done=0;
  try{
   for(const r of todo){
    op.guard();const matches=scan().filter(x=>x.label===r.label);
    // Preserve identity; only recover a rerender when the label was and remains unique.
    const item=matches.find(x=>x.b===r.b)||(counts.get(r.label)===1&&matches.length===1?matches[0]:null);
    if(!page()||fresh().length||!item||!enabled(item.b))fail('Danh sách đã thay đổi. Mở lại công cụ.');
    ui.status.textContent='Đang chờ xác nhận · '+r.label;item.b.click();
    const ok=await op.wait(()=>{const ds=fresh();if(ds.length!==1)return;const bs=buttons(ds[0]).filter(e=>/^Delete chat$/i.test(txt(e))&&enabled(e));return bs.length===1&&bs[0]},'Không nhận diện được hộp Delete chat');
    op.guard();if(!page()||fresh().length!==1)fail('Ngữ cảnh đã thay đổi');ok.click();
    ui.status.textContent='Đang chờ chat biến mất…';await op.wait(()=>!fresh().length&&page()&&scan().filter(x=>x.label===r.label).length===matches.length-1,'Chưa xác minh được chat đã xóa');
    await sleep(600);op.guard();if(!page()||fresh().length||scan().filter(x=>x.label===r.label).length!==matches.length-1)fail('Danh sách chưa ổn định');
    done++;r.c.parentElement.classList.add('rowdone');
   }
   ui.status.textContent='Đã xóa và xác minh '+done+'/'+todo.length+' chat.';
  }catch(e){ui.status.textContent=e.message+' · Đã xác minh '+done+'/'+todo.length+' chat.'}
  finally{op.end()}
 };
}
globalThis.ChatGPTToolboxCleanup={open(mode){
 if(location.origin!=='https://chatgpt.com')return alert('Mở chatgpt.com trước khi dùng.');
 if(globalThis.ChatGPTToolboxActive)return alert('Một công cụ đang chạy. Dừng hoặc chờ hoàn tất.');
 if(mode==='images')images();else if(mode==='archives')archives();
}};
})();
