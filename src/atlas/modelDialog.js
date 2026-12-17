export function modelDialog(view,stage,expand,place){
  // Only the expanded viewer is interactive. Preserve any existing inert regions.
  const background=[];
  expand.setAttribute('aria-expanded','false');
  function isolate(big){
    if(big){
      view.setAttribute('role','dialog');
      view.setAttribute('aria-modal','true');
      view.setAttribute('aria-label','观察三维模型');
      for(let node=view;node!==document.body;node=node.parentElement){
        for(const sibling of node.parentElement.children){
          if(sibling!==node&&!sibling.inert&&sibling instanceof HTMLElement){
            sibling.inert=true;background.push(sibling);
          }
        }
      }
    }else{
      for(const node of background.splice(0))node.inert=false;
      for(const attr of ['role','aria-modal','aria-label'])view.removeAttribute(attr);
    }
  }
  function toggleSize(){
    const big = document.body.classList.toggle('expanded');
    if(!big)isolate(false);
    place(big);
    expand.title = big ? '收起模型' : '展开模型';
    expand.setAttribute('aria-label',expand.title);
    expand.setAttribute('aria-expanded',String(big));
    if(big)isolate(true);
    expand.focus({preventScroll:true});
    if(!big)stage.scrollIntoView({block:'nearest'});
  }
  expand.onclick = toggleSize;
  window.addEventListener('keydown', e=>{
    if(!document.body.classList.contains('expanded'))return;
    if(e.key==='Escape'){e.preventDefault();toggleSize();return}
    if(e.key!=='Tab')return;
    const items=[...view.querySelectorAll('button:enabled,a[href],input:enabled,summary,[tabindex="0"]')]
      .filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!el.closest('[inert]'));
    const first=items[0],last=items.at(-1),focused=document.activeElement;
    if(!view.contains(focused)||focused===(e.shiftKey?first:last)){
      e.preventDefault();
      (e.shiftKey?last:first)?.focus();
    }
  });
}
