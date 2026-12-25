(()=>{'use strict';
const buttons=[...document.querySelectorAll('[data-tool]')],hint=document.getElementById('hint');
async function launch(tool){
 buttons.forEach(b=>b.disabled=true);
 try{const tip=await globalThis.ChatGPTToolboxLaunch(tool);if(tip)hint.textContent=tip;else window.close()}
 catch(e){hint.textContent=e.message||String(e)}
 finally{buttons.forEach(b=>b.disabled=false)}
}
buttons.forEach(b=>b.addEventListener('click',()=>launch(b.dataset.tool)));
})();
