function modal(title,body){
 dlg.innerHTML=`<div class="spread"><h2 id="modalTitle">${title}</h2>${tool('close','X','关闭')}</div>${body}`;
 dlg.setAttribute('aria-labelledby','modalTitle');if(!dlg.open)dlg.showModal()
}
function render(){
 shell();
 main.innerHTML=page==='chat'?chat():selected?detail():page==='home'?home():page==='metrics'?'<div class="intro" id="metrics"></div>':page==='ship'?'<div class="intro" id="shipping"></div>':page==='mine'?myOrders():management();
 main.scrollTop=0;
 if(page==='ship')mountShip();
 if(page==='metrics')mountMetrics();
 if($('log'))$('log').scrollTop=$('log').scrollHeight;
}
function menu(open){$('side').classList.toggle('open',open);$('shade').classList.toggle('open',open);$('work').inert=open}
function go(v){page=v;tableUp=false;selected='';listFilter=reset();if(page==='alerts')listFilter.limit=0;render()}
function changeRole(c){if(c===customer())return;if(selected&&selectedOrder().mine){page=c?'mine':'orders';listFilter=reset();render()}else go(c?'ship':'home')}
function update(f){if(page==='chat'){filter=f;thread.push({bot:true,txt:`已应用筛选，当前共 ${rows(f).length} 笔。`,filters:condition(f)});tableUp=true}else listFilter=f;render()}
function handleClick(e){
 if(e.target===$('shade'))menu(false);
 const el=e.target.closest('[data-do]');if(!el||el.closest('#shipping,#metrics'))return;
 const [act,v]=el.dataset.do.split(':');menu(false);
 if(act==='go'){if(page==='ship'&&v==='ship')return;go(v)}
 if(act==='menu'){menu(true);$('side').querySelector('button').focus()}
 if(act==='side')$('app').classList.toggle('shut');
 if(act==='reset')modal('重置本次演示？','<p class="notice">页面中的模拟订单、草稿、跟进记录与会话将清空。</p>'+btn('reload','确认重置','','primary'));
 if(act==='reload')location.reload();
 if(act==='close')dlg.close();
 if(act==='new'){thread=[];filter=reset();go('home')}
 if(act==='ask')ask(v);
 if(act==='swap')changeRole(!customer());
 if(act==='customer')changeRole(true);
 if(act==='enterprise')changeRole(false);
 if(act==='ref')modal('设计参考',`${statusKey()}<p class="sub">状态同时保留图标和文字。以下参考在新标签页打开。</p><div class="refgrid">${refs.map(([n,t,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer"><span><b>${n}</b><small>${t}</small></span>${I('ArrowUpRight',17)}</a>`).join('')}</div>`);
 if(act==='guide')modal('试用 FlowMind · V0.3',`<div class="guide"><p>浏览器内模拟，不调用真实模型。仅使用虚构资料，刷新页面会重置演示。</p><b>01　查单和跟进</b><p>选择“上海逾期订单”，再问“只看超过一天的”。可以切换到北京，打开详情登记跟进。</p><b>02　从发货到派单</b><p>切到客户端，使用示例并补充体积。提交后按页面提示切换视角，先由企业报价，再由客户接受，最后企业派单。</p><b>03　复核月报</b><p>经营分析页可比较线路的晚到量和晚到率，查看生成月报时采用的订单样本。</p></div>${btn('ref','查看设计参考','BookOpen','ghost')}`);
 if(act==='show'||act==='hide'){tableUp=act==='show';render()}
 if(act==='full'){page='orders';listFilter={...filter};render()}
 if(act==='clear')update({...reset(),limit:page==='alerts'?0:-1});
 if(act==='noid')update({...active(),id:''});
 if(act==='detail'){selected=v;tableUp=true;render()}
 if(act==='back'){selected='';render()}
 if(['follow','quote','accept','decline','dispatch'].includes(act))openAction(act)
}
function move(action){
 if(!document.startViewTransition||matchMedia('(prefers-reduced-motion:reduce)').matches)return action();
 if(document.documentElement.dataset.moving)return action();
 document.documentElement.dataset.moving='yes';const transition=document.startViewTransition(action);transition.finished.finally(()=>delete document.documentElement.dataset.moving)
}
document.addEventListener('click',e=>{
 let act=e.target.closest('[data-do]')?.dataset.do?.split(':')[0];
 if(['detail','go','customer','enterprise','swap','back','ask','side','show','hide','new','full'].includes(act))move(()=>handleClick(e));else handleClick(e)
});
document.addEventListener('change',e=>{let key=e.target.dataset.filter;if(!key||e.target.closest('#shipping,#metrics'))return;update({...active(),[key]:key==='limit'?Number(e.target.value):e.target.value})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('side').classList.contains('open')){menu(false);$('top').querySelector('button').focus()}if(e.target.id==='prompt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(e.target.value)}});
document.addEventListener('submit',e=>{if(e.target.id==='ask'){e.preventDefault();ask($('prompt').value)}if(e.target.id==='search'){e.preventDefault();update({...active(),id:$('q').value.trim()})}if(e.target.id==='commit'){e.preventDefault();commit(e.target)}});
window.addEventListener('resize',()=>{if(innerWidth>1020)menu(false)});
render();
