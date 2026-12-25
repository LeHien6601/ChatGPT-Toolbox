importScripts('launcher.js');
chrome.commands.onCommand.addListener(async name=>{
 const mode={'open-skills':'skills','open-images':'images','open-archives':'archives'}[name];
 if(!mode)return;
 try{await globalThis.ChatGPTToolboxLaunch(mode)}
 catch(e){console.warn('ChatGPT Toolbox:',e.message||String(e))}
});
