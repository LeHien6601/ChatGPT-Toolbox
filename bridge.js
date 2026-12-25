/* Page bridge: only captures a user-requested ZIP download or supplies a File to the visible upload control. */
(()=>{
 if(window.__skillPatchBridgeV1)return;window.__skillPatchBridgeV1=true;
 const CHANNEL='skill-patch-updater-v1',origin=location.origin;
 let download=null,upload=null;const blobs=new Map();
 const send=(id,kind,data={})=>window.postMessage({channel:CHANNEL,id,kind,...data},origin);
 const isZip=async blob=>{try{const v=new Uint8Array(await blob.slice(0,4).arrayBuffer());return v[0]===80&&v[1]===75&&v[2]===3&&v[3]===4}catch{return false}};
 async function capture(blob){
   const d=download;if(!d||d.busy||!(blob instanceof Blob))return;
   d.busy=true;
   try{if(!await isZip(blob)){d.busy=false;return}if(download!==d)return;for(const v of blobs.values())if(v.blob===blob)v.valid=true;download=null;clearTimeout(d.timer);send(d.id,'downloaded',{blob});}
   catch(e){d.busy=false;}
 }
 const create=URL.createObjectURL, revoke=URL.revokeObjectURL, click=HTMLAnchorElement.prototype.click, inputClick=HTMLInputElement.prototype.click, showPicker=HTMLInputElement.prototype.showPicker;
 URL.createObjectURL=function(value){
   const u=create.call(this,value);
   if(download&&value instanceof Blob){blobs.set(u,{blob:value,memoryOnly:download.memoryOnly});capture(value)}
   return u;
 };
 URL.revokeObjectURL=function(u){blobs.delete(u);return revoke.call(this,u)};
 function captureAnchor(a){
   const known=blobs.get(a.href);
   if(known){
    if(download)capture(known.blob);
    // Block disk saving only for the explicitly armed verification ZIP.
    return known.memoryOnly&&(/\.zip$/i.test(a.download||'')||/zip/i.test(known.blob.type)||known.valid===true);
   }
   if(download&&a.href.startsWith('blob:')){
    const d=download;
    fetch(a.href).then(r=>r.blob()).then(b=>{if(download===d)capture(b)}).catch(()=>{});
    return d.memoryOnly&&/\.zip$/i.test(a.download||'');
   }
   return false;
 }
 HTMLAnchorElement.prototype.click=function(){if(captureAnchor(this))return;return click.apply(this,arguments)};
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[download]');if(a&&captureAnchor(a)){e.preventDefault();e.stopImmediatePropagation()}},true);
 function supply(input){
   if(upload&&input.type==='file'&&(!input.accept||/zip|application\/octet-stream|\*/i.test(input.accept))){
    const u=upload;upload=null;clearTimeout(u.timer);
    const dt=new DataTransfer();dt.items.add(u.file);input.files=dt.files;
    queueMicrotask(()=>{input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));send(u.id,'file-supplied')});return true;
   }
   return false;
 }
 HTMLInputElement.prototype.click=function(){if(supply(this))return;return inputClick.apply(this,arguments)};
 if(showPicker)HTMLInputElement.prototype.showPicker=function(){if(supply(this))return;return showPicker.apply(this,arguments)};
 const observer=new MutationObserver(()=>{
  if(!upload)return;const fresh=[...document.querySelectorAll('input[type=file]')].filter(x=>!upload.existing.has(x)&&/zip/i.test(x.accept||''));
  if(fresh.length===1){const input=fresh[0];queueMicrotask(()=>{if(upload)input.click()})}
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
 window.addEventListener('message',e=>{
   if(e.source!==window||e.origin!==origin)return;const m=e.data;if(m?.channel!==CHANNEL||typeof m.id!=='string')return;
   if(m.kind==='arm-download'){if(download)clearTimeout(download.timer);download={id:m.id,busy:false,memoryOnly:m.memoryOnly===true,timer:setTimeout(()=>{download=null;send(m.id,'download-timeout')},240000)};send(m.id,'ready')}
   if(m.kind==='arm-upload'&&m.file instanceof File&&m.file.name.endsWith('.zip')){if(upload)clearTimeout(upload.timer);upload={id:m.id,file:m.file,existing:new Set(document.querySelectorAll('input[type=file]')),timer:setTimeout(()=>{upload=null;send(m.id,'upload-timeout')},12000)};send(m.id,'ready')}
   if(m.kind==='cancel'){if(download)clearTimeout(download.timer);if(upload)clearTimeout(upload.timer);download=upload=null;blobs.clear()}
 });
})();
