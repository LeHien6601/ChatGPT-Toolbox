/* One activation path for the popup and keyboard shortcuts. */
globalThis.ChatGPTToolboxLaunch=async tool=>{
 if(!['skills','images','archives'].includes(tool))throw Error('Unknown tool');
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 if(!tab?.id)throw Error('Không tìm thấy tab hiện tại.');
 const url=new URL(tab.url||'about:blank');
 if(url.origin!=='https://chatgpt.com'){
  const dest=tool==='skills'?'https://chatgpt.com/skills':tool==='images'?'https://chatgpt.com/space?category=images':'https://chatgpt.com/';
  await chrome.tabs.create({url:dest});return 'Đã mở ChatGPT. Bấm công cụ lần nữa trên trang mới.';
 }
 const check=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>globalThis.ChatGPTToolboxActive||null});
 if(check[0]?.result)throw Error('Một công cụ đang chạy. Dừng hoặc chờ hoàn tất trước.');
 if(tool==='skills'){
  if(!/^\/skills\/?$/.test(url.pathname)){
   await chrome.tabs.create({url:'https://chatgpt.com/skills'});return 'Đã mở danh sách Skills. Bấm Update Skill lần nữa.';
  }
  await chrome.scripting.executeScript({target:{tabId:tab.id},world:'MAIN',files:['bridge.js']});
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['vendor/jszip.min.js','core.js','panel.js']});
 }else{
  if(tool==='images'&&!/^\/space(?:\/|$)/.test(url.pathname)){
   await chrome.tabs.create({url:'https://chatgpt.com/space?category=images'});return 'Đã mở Space Images. Bấm Dọn ảnh lần nữa.';
  }
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['cleanup.js']});
  await chrome.scripting.executeScript({target:{tabId:tab.id},func:mode=>globalThis.ChatGPTToolboxCleanup.open(mode),args:[tool]});
 }
 return '';
};
