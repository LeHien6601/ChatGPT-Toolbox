/* Strict text Git unified-diff + ZIP engine. Runs locally; no requests. */
(function(root){
'use strict';
const enc = new TextEncoder(), dec = new TextDecoder('utf-8',{fatal:true});
const fail = m=>{throw new Error(m)};
const clean = s=> {
 if (!s || s.startsWith('/') || s.includes('\\') || s.includes('\0') || s.split('/').some(x=>!x||x==='.'||x==='..') || /[\x00-\x1f]/.test(s)) fail('Unsafe path: '+s);
 return s;
};
const split = s=>{const a=s.split('\n'); if(a.at(-1)==='')a.pop();return a};
const hash = async (algo,buf)=>Array.from(new Uint8Array(await crypto.subtle.digest(algo,buf)),x=>x.toString(16).padStart(2,'0')).join('');
const gitHash = async bytes=>{const h=enc.encode('blob '+bytes.length+'\0'),b=new Uint8Array(h.length+bytes.length);b.set(h);b.set(bytes,h.length);return hash('SHA-1',b)};
function parsePatch(src){
 const lines=split(src), files=[]; let i=0;
 while(i<lines.length){
  if(!lines[i].startsWith('diff --git ')){if(!lines[i].trim()||lines[i].startsWith('From ')||lines[i].startsWith('Subject: ')||lines[i].startsWith('Date: ')){i++;continue}fail('Expected git diff at line '+(i+1));}
  i++;let old=null, next=null, pre=null,post=null,hunks=[],modeOnly=false;
  while(i<lines.length&&!lines[i].startsWith('diff --git ')){
   const line=lines[i];
   if(line.startsWith('GIT binary patch')||line.startsWith('Binary files')||/^(rename|copy) (from|to) /.test(line)||/^(old mode|new mode) /.test(line))fail('Binary, rename, copy, and mode-only patches are not supported');
   if(line.startsWith('index ')){let m=line.match(/^index ([a-f0-9]+)\.\.([a-f0-9]+)/);if(!m)fail('Bad index');[,pre,post]=m;i++;continue}
   if(line.startsWith('--- ')){old=line.slice(4).split('\t')[0].replace(/\r$/,'');i++;continue}
   if(line.startsWith('+++ ')){next=line.slice(4).split('\t')[0].replace(/\r$/,'');i++;continue}
   if(line.startsWith('@@ ')){
    const m=line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if(!m)fail('Invalid hunk header at '+(i+1));
    const h={a:+m[1],an:m[2]===undefined?1:+m[2],b:+m[3],bn:m[4]===undefined?1:+m[4],rows:[]};i++;let a=0,b=0;
    while(i<lines.length){
     const l=lines[i];
     if(l.startsWith('\\ No newline at end of file')){if(!h.rows.length)fail('Unexpected no-newline marker');h.rows.at(-1).nl=false;i++;continue}
     if(a===h.an&&b===h.bn)break;
     if(![' ','+','-'].includes(l[0]))fail('Invalid hunk line '+(i+1));
     const k=l[0];h.rows.push({k,t:l.slice(1),nl:true});a+=k!=='+';b+=k!=='-';if(a>h.an||b>h.bn)fail('Hunk count overflow');i++;
    }
    if(a!==h.an||b!==h.bn)fail('Incomplete hunk');hunks.push(h);continue
   }
   if(/^new file mode |^deleted file mode |^similarity index /.test(line)||!line.trim()){i++;continue}
   fail('Unsupported patch header: '+line);
  }
  if(old===null||next===null||!hunks.length)fail('Missing textual file diff');
  const path=x=>x==='/dev/null'?null:clean(x.replace(/^[ab]\//,''));
  const from=path(old),to=path(next);
  if(!from&&!to||from&&to&&from!==to)fail('Unsupported rename');
  files.push({from,to,pre,post,hunks});
 }
 if(!files.length)fail('Patch is empty');
 const names=files.map(f=>f.from||f.to);if(new Set(names).size!==names.length)fail('Repeated path in patch');
 return files;
}
function applyText(bytes,f){
 let text=bytes.length?dec.decode(bytes):'',rows=split(text).map((t,n,a)=>({t,nl:n<a.length-1||text.endsWith('\n')}));
 let out=[],p=0;
 for(const h of f.hunks){
  const pos=h.an===0?h.a:h.a-1;
  if(pos<p||pos>rows.length)fail('Invalid hunk position in '+(f.from||f.to));
  out.push(...rows.slice(p,pos));p=pos;
  if(out.length!==(h.bn===0?h.b:h.b-1))fail('New hunk position mismatch in '+(f.from||f.to));
  for(const r of h.rows){
   if(r.k!=='+' ){
    const o=rows[p++];if(!o||o.t!==r.t||o.nl!==r.nl)fail('Exact context mismatch: '+(f.from||f.to)+':'+p);
   }
   if(r.k!=='-')out.push({t:r.t,nl:r.nl});
  }
 }
 out.push(...rows.slice(p));return enc.encode(out.map((o,n)=>{if(!o.nl&&n!==out.length-1)fail('Nonfinal missing newline');return o.t+(o.nl?'\n':'')}).join(''));
}
function identity(text){
 const m=text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
 const name=m?.[1].match(/^name:\s*['"]?([a-zA-Z0-9_-]+)['"]?\s*$/m)?.[1];
 if(!name)fail('SKILL.md frontmatter name missing');
 const version=text.match(/^#.*?\bv(\d+\.\d+(?:\.\d+)?)(?:\b|\s)/m)?.[1]||null;
 return {name,version};
}
async function patchZip(input,patch,options={}){
 const progress=options.progress||(()=>{});
 const files=parsePatch(patch);progress('Checking ZIP and skill identity…');
 const zip=await root.JSZip.loadAsync(input,{createFolders:false});
 const keys=Object.keys(zip.files);for(const p of keys){const e=zip.files[p];if(e.unsafeOriginalName&&e.unsafeOriginalName!==p)fail('ZIP contains unsafe path');clean(p.replace(/\/$/,''));if(((e.unixPermissions||0)&0xf000)===0xa000)fail('Symlinks are not supported');}
 const candidates=keys.filter(k=>!zip.files[k].dir&&(k==='SKILL.md'||/^[^/]+\/SKILL\.md$/.test(k)));
 if(candidates.length!==1)fail('Expected exactly one skill root');
 const rootPath=candidates[0].slice(0,-'SKILL.md'.length);
 const oldSkill=identity(await zip.file(candidates[0]).async('string'));
 if(options.expectedName&&oldSkill.name!==options.expectedName)fail('Wrong skill: '+oldSkill.name);
 if(options.expectedDisplayName){
  const normalize=x=>x.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
  const meta=zip.file(rootPath+'agents/openai.yaml');
  const display=meta?(await meta.async('string')).match(/^\s*display_name:\s*(?:"([^"]+)"|'([^']+)'|([^\r\n]+))/m):null;
  const candidate=display?.slice(1).find(Boolean)?.trim();
  if(![oldSkill.name,candidate].filter(Boolean).some(x=>normalize(x)===normalize(options.expectedDisplayName)))fail('Downloaded ZIP identity does not match selected skill: '+oldSkill.name);
 }
 const ignoreRoot=files.every(f=>(f.from||f.to).startsWith(rootPath))&&!!rootPath;
 const fixPath=p=>p?rootPath+clean(ignoreRoot?p.slice(rootPath.length):p):null;
 const updates=[];
 for(let n=0;n<files.length;n++){
  const f=files[n],from=fixPath(f.from),to=fixPath(f.to);
  progress('Checking '+(n+1)+'/'+files.length+': '+(f.from||f.to));
  if(from&&!zip.file(from))fail('Missing file '+from);
  if(!from&&zip.file(to))fail('New file already exists '+to);
  const old=from?await zip.file(from).async('uint8array'):new Uint8Array();
  if(from&&f.pre&&!/^0+$/.test(f.pre)&&!(await gitHash(old)).startsWith(f.pre))fail('Git preimage hash mismatch: '+from);
  const result=applyText(old,f);
  if(!to&&result.length)fail('Delete patch leaves content');
  if(to&&f.post&&!/^0+$/.test(f.post)&&!(await gitHash(result)).startsWith(f.post))fail('Git result hash mismatch: '+to);
  updates.push({from,to,result});
 }
 for(const u of updates){if(!u.to)zip.remove(u.from);else {const e=u.from?zip.file(u.from):null;zip.file(u.to,u.result,{date:e?.date||new Date(),unixPermissions:e?.unixPermissions||0o100644,createFolders:false})}}
 if(!zip.file(candidates[0]))fail('Cannot delete SKILL.md');
 const newSkill=identity(await zip.file(candidates[0]).async('string'));
 if(oldSkill.name!==newSkill.name)fail('Skill name changed; refusing replace');
 const manifest=zip.file(rootPath+'RESOURCE_MANIFEST.json');
 if(manifest){
  progress('Validating changed manifest entries…');
  const m=JSON.parse(await manifest.async('string'));
  if(m.skill_version&&newSkill.version&&m.skill_version!==newSkill.version)fail('Manifest version disagrees with SKILL.md');
  const changed=new Set(updates.map(u=>(u.to||u.from).slice(rootPath.length)));
  for(const entry of m.resources||[]){if(!entry.source||!entry.sha256||!changed.has(entry.source))continue;const f=zip.file(rootPath+clean(entry.source));if(!f)fail('Manifest references removed resource '+entry.source);const b=await f.async('uint8array');if(b.length!==entry.bytes||await hash('SHA-256',b)!==entry.sha256)fail('Manifest hash mismatch: '+entry.source)}
 }
 progress('Packing complete ZIP…');
 const bytes=await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:6},platform:'UNIX'},p=>progress('Packing '+Math.round(p.percent)+'%'));
 const name=newSkill.name+'.zip';
 return {bytes,name,oldSkill,newSkill,files:updates.map(u=>u.to||u.from),originalCount:keys.filter(k=>!k.endsWith('/')).length,newCount:Object.keys(zip.files).filter(k=>!zip.files[k].dir).length};
}
async function verifyPublished(input,expected){
 const a=await root.JSZip.loadAsync(input), b=await root.JSZip.loadAsync(expected.bytes);
 const locate=z=>{const paths=Object.keys(z.files).filter(k=>!z.files[k].dir&&(k==='SKILL.md'||/^[^/]+\/SKILL\.md$/.test(k)));if(paths.length!==1)fail('Expected exactly one skill root in verification ZIP');return paths[0].slice(0,-'SKILL.md'.length)};
 const p=locate(a), q=locate(b);
 const id=identity(await a.file(p+'SKILL.md').async('string'));
 if(id.name!==expected.newSkill.name||id.version!==expected.newSkill.version)fail('Published version still '+(id.version||'(unknown)'));
 for(const entry of expected.files){
  if(!entry.startsWith(q))fail('Unexpected changed path');
  const rel=entry.slice(q.length),f=a.file(p+rel),g=b.file(q+rel);
  if(!f&&!g)continue;
  if(!f||!g)fail('Published path mismatch: '+rel);
  const x=await f.async('uint8array'),y=await g.async('uint8array');
  if(x.length!==y.length||await hash('SHA-256',x)!==await hash('SHA-256',y))fail('Published bytes mismatch: '+rel);
 }
 return id;
}
root.SkillPatchCore={parsePatch,applyText,patchZip,verifyPublished,identity,gitHash};
if(typeof module!=='undefined')module.exports=root.SkillPatchCore;
})(typeof globalThis!=='undefined'?globalThis:this);
