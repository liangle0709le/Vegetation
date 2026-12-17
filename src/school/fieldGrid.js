const letters='ABCD';
export const fieldGrid='<div class="beds">'+[...letters].map(k=>'<button type="button"><canvas></canvas><span>'+k+' 田</span></button>').join('')+'</div>';
