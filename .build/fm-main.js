const $=s=>document.getElementById(s),main=$('content'),dlg=$('modal'),I=icon;
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const refs=[
['Linear · 筛选器','自然语言转成可见、可修改的筛选条件','https://linear.app/docs/filters'],
['assistant-ui · Artifacts','对话与独立工作区的分工','https://www.assistant-ui.com/examples/artifacts'],
['assistant-ui · 表单助手','先预填，再由用户核对','https://www.assistant-ui.com/examples/form-demo'],
['德邦 · 移动运费试算','寄收城市、总重量与总体积的层级','https://www.deppon.com/depponmobile/query/price1'],
['shadcn/ui · 任务列表','紧凑表格、筛选与状态','https://ui.shadcn.com/examples/tasks'],
['shadcn/ui · 数据看板','指标、趋势与数据明细','https://ui.shadcn.com/examples/dashboard'],
['Beautiful UI','AI 工作台的输入与导航细节','https://www.beautifului.dev/'],
['Transitions.dev','观察面板进入和退出时的衔接','https://transitions.dev/']];
const orders=[['广州','上海',26,'运输中','昆山中转场','12 月 19 日 08:20'],['深圳','上海',24,'派送中','浦东配送中心','12 月 20 日 08:35'],['厦门','上海',3,'运输中','嘉兴分拨站','12 月 20 日 06:18'],['杭州','北京',30,'运输中','廊坊中转场','12 月 19 日 16:40'],['宁波','上海',0,'已签收','上海收货点','12 月 19 日 07:55']].map(([from,to,h,state,place,at],n)=>({id:'FM00'+(n+1),from,to,h,state,place,at,note:''}));
const reset=()=>({city:'',limit:-1,id:''}),titles={home:'AI 工作台',chat:'AI 工作台',orders:'订单管理',alerts:'异常跟进',metrics:'经营分析',ship:'客户发货'};
let page='home',filter=reset(),listFilter=reset(),thread=[],tableUp=false,selected='',mode='rate';
const active=()=>page==='chat'?filter:listFilter;
const rows=f=>orders.filter(o=>(!f.city||o.to===f.city)&&o.h>f.limit&&o.id.includes(f.id.toUpperCase()));
function btn(a,label,ic='',cls='ghost'){return `<button type="button" data-do="${a}" class="${cls}">${ic?I(ic,16):''}${label}</button>`}
const tool=(a,ic,title)=>`<button type="button" data-do="${a}" title="${title}" aria-label="${title}" class="ico">${I(ic,18)}</button>`;
function shell(){
const nav=(v,n)=>btn('go:'+v,titles[v]+(v==='alerts'?'<span class="counter">4</span>':''),n,'navbtn '+(v===page||v==='home'&&page==='chat'?'on':''));
$('side').innerHTML=`<div class="logo"><i>${I('Layers',20)}</i>FlowMind <small>智流</small></div>${nav('home','Sparkles')}${thread.length?btn('go:chat','当前会话','MessagesSquare','navbtn'):''}<div class="navlabel">业务管理</div>${nav('orders','Package')+nav('alerts','BellRing')+nav('metrics','ChartNoAxesCombined')}<div class="navlabel">客户视角</div>${nav('ship','Send')}<div class="foot">${btn('ref','设计参考','PanelsTopLeft','navbtn')+btn('reset','重置演示','RotateCcw','navbtn')}<div class="identity"><div class="av">${page==='ship'?'林':'陈'}</div><div><b>${page==='ship'?'林女士':'陈一帆'}</b><div class="sml">${page==='ship'?'客户 · 发货预览':'业务经理 · 企业端'}</div></div></div></div>`;
$('top').innerHTML=`<div class="flex"><span class="mob">${tool('menu','Menu','导航')}</span><span class="sub mobilehide">FlowMind</span><span class="sub mobilehide">${I('ChevronRight',14)}</span><b>${titles[page]}</b></div><div class="flex"><span class="sml">模拟演示</span>${tool('ref','BookOpen','参考网站')}</div>`;
}
function scene(){
let buildings=[[66,24,23],[87,36,17],[105,49,15],[121,31,19],[141,51,12],[155,69,22],[182,43,21],[205,24,20],[229,34,11],[241,49,17],[260,30,19],[281,19,14]];
return `<div class="scene" aria-hidden="true"><svg viewBox="0 0 324 132" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g stroke="#cdd2d8"><path d="M8 116H318M27 110h102M234 110h76"/>${buildings.map(([x,h,w])=>`<path fill="#fff" d="M${x} 109v-${h}h${w}v${h}"/>${Array.from({length:Math.floor(h/7)-1},(_,i)=>`<path d="M${x+4} ${109-h+5+i*7}h${w-8}"/>`).join('')}`).join('')}<path d="m167 40 0-9M210 105l6-59 4-25 4 25 6 59" fill="white"/><circle cx="220" cy="49" r="5" fill="white"/><circle cx="220" cy="79" r="11" fill="white"/><path d="M220 22V7M60 64h18M74 58h14M249 18h17M245 22h8"/></g><path stroke="#666c74" stroke-dasharray="3 5" d="M29 90Q45 20 133 24T289 68"/><g transform="translate(277,39)">${I('MapPin',24)}</g><g transform="translate(7,67)">${I('Package',24)}</g><g transform="translate(116 71) scale(3.05 2.15)" fill="white"><rect x="2" y="5" width="13" height="14" fill="white" stroke="white"/><path d="M15 10h5l2 4v5h-7Z" fill="white" stroke="white"/>${I('Truck',24).replace('stroke-width="1.7"','stroke-width="0.65"')}</g><g transform="translate(134 87)">${I('Layers',15)}</g></svg></div>`}
function compose(isHome){
return `<form class="composer" id="ask"><textarea id="prompt" aria-label="输入订单查询" maxlength="200" placeholder="${isHome?'查一下发往上海、逾期未签收的订单':'继续提问，或输入新的条件'}"></textarea><div class="spread"><div class="kicker">${I('Database',15)} 订单数据 · 5 笔样例</div><button class="send" aria-label="发送查询" title="发送查询">${I('ArrowUp',20)}</button></div></form>`}
function suggest(a,l,ic){return btn('ask:'+a,l,ic,'chip')}
function list(data){
if(!data.length)return `<div class="empty">${I('PackageSearch',28)}<p>没有符合条件的订单</p>${btn('clear','清除筛选','RotateCcw','chip')}</div>`;
return `<div class="table"><div class="th"><span>订单号</span><span>运输线路</span><span class="status">运输状态</span><span>${page==='alerts'?'跟进状态':'逾期时长'}</span></div>${data.map(o=>`<button data-do="detail:${o.id}" class="tr"><b>${o.id}</b><span class="route">${o.from}${I('ArrowRight',14)}${o.to}</span><span class="status">${o.state}</span><span class="tag ${o.h&&!o.note?'alert':''}">${page==='alerts'?(o.note?'处理中':'待处理'):o.h?o.h+' 小时':'准时签收'}</span><span class="chev">${I('ChevronRight',15)}</span></button>`).join('')}</div>`}
function home(){
return `<section class="home intro"><div class="hero"><h1>中午好，陈一帆</h1><p>今天有 ${orders.filter(o=>o.h&&!o.note).length} 笔逾期订单待跟进</p>${scene()}</div>${compose(true)}<div class="suggest">${suggest('查发往上海的逾期订单','上海逾期订单','MapPin')+suggest('查逾期超过一天的订单','逾期超过一天','Clock3')+btn('go:metrics','查看线路时效','ChartSpline','chip')}</div><section class="tasks"><div class="spread"><h2>待我跟进<span class="count">${orders.filter(o=>o.h&&!o.note).length}</span></h2>${btn('go:alerts','全部异常 '+I('ArrowUpRight',14),'','action')}</div>${orders.some(o=>o.h&&!o.note)?list(orders.filter(o=>o.h&&!o.note).sort((a,b)=>b.h-a.h)):'<p class="notice">待办都已跟进，可在异常页查看记录。</p>'}</section></section>`}
function filters(f){
const choice=(key,data)=>`<select aria-label="${key==='city'?'目的地':'逾期条件'}" data-filter="${key}">${data.map(([v,t])=>`<option value="${v}" ${v===f[key]?'selected':''}>${t}</option>`).join('')}</select>`;
return `<div class="filter">${choice('city',[['','全部目的地'],['上海','发往上海'],['北京','发往北京']])}${choice('limit',page==='alerts'?[[0,'全部逾期'],[24,'逾期 > 24 小时']]:[[-1,'全部订单'],[0,'逾期未签收'],[24,'逾期 > 24 小时']])}${f.id?btn('noid',escapeHTML(f.id)+' ×','','chip'):''}${btn('clear','重置','','action')}</div>`}
function result(){
const d=rows(filter);return `<div class="spread"><span class="mob">${btn('hide','返回对话','ArrowLeft','action')}</span><h2>订单结果 <span class="count">${d.length} 笔</span></h2>${tool('full','Maximize2','进入订单管理')}</div><p class="sub">模拟查询时间 · 12 月 20 日 12:00</p>${filters(filter)}${list(d)}<p class="sub" style="margin-top:18px">修改条件后，下一轮提问会沿用当前筛选。</p>`}
function chat(){
return `<div class="split ${tableUp?'tableUp':''}"><section class="talk"><div class="spread"><h3>订单查询</h3>${btn('new','新对话','SquarePen','action')}</div><div class="messages" id="log" aria-live="polite">${thread.map(m=>`<div class="msg ${m.bot?'bot':'me'}">${m.bot?'<span class="spark">'+I('Layers',16)+'</span>':''}<span>${escapeHTML(m.txt)}</span></div>`).join('')}</div><div class="mob">${btn('show','查看当前结果 · '+rows(filter).length+' 笔','ListFilter','ghost')}</div><div class="suggest" style="margin:10px 0 0">${filter.limit===24?suggest('只看逾期的','全部逾期','Clock3'):suggest('只看超过一天的','只看超过一天的','Clock3')}${filter.city==='北京'?suggest('改看上海','改看上海','MapPin'):suggest('改看北京','改看北京','MapPin')}</div>${compose(false)}</section><section class="res">${result()}</section></div>`}
function ask(txt){
if(!txt.trim()&&page==='chat')return $('prompt').focus();txt=txt.trim()||'查发往上海的逾期订单';
if(page!=='chat'){filter=reset();thread=[]}
let f={...filter},reply='',valid=true;
if(/取消|签收这|删除|派单|提交|修改订单/.test(txt)){valid=false;reply='此原型仅支持查询和跟进预览，不会直接改变订单。'}
else if(/清空|清除|全部订单|重置/.test(txt))f=reset();
else if(/上海.*北京|北京.*上海|不是|不要|以内|小于|未逾期|昨天|上个月|早于|晚于|不超过|广州|深圳|厦门|杭州|宁波|[0-9]+天/.test(txt)||(!/上海|北京|逾期|一天|24|FM00/i.test(txt))){valid=false;reply='这个示例只演示目的地、逾期条件和单号。试试“查上海逾期订单”或“改看北京”。本轮未更新筛选。'}
else{if(/上海|北京/.test(txt))f.city=txt.match(/上海|北京/)[0];if(/一天|24/.test(txt))f.limit=24;else if(/逾期/.test(txt))f.limit=0;if(/FM00\d/i.test(txt))f={...reset(),id:txt.match(/FM00\d/i)[0].toUpperCase()}}
if(valid){filter=f;let d=rows(f);reply=`${f.city?'发往'+f.city+'，':''}${f.limit===24?'逾期严格超过 24 小时，':f.limit===0?'逾期未签收，':''}共找到 ${d.length} 笔订单。`+(d.length===1?`${d[0].id} 当前${d[0].h?'逾期 '+d[0].h+' 小时':'已签收'}。`:d.length?'选择订单可查看运输轨迹。':'可以更改筛选条件。')}
thread.push({txt},{bot:true,txt:reply});page='chat';tableUp=valid;selected='';render()
}
function management(){
const f=listFilter;return `<section class="page intro"><div class="title"><h1>${titles[page]}</h1><p class="sub">12 月 20 日 12:00 · 选择订单查看轨迹与跟进记录</p></div><div class="spread wrap"><form id="search" class="flex"><input class="field" id="q" placeholder="输入单号，如 FM001" aria-label="查询单号" value="${escapeHTML(f.id)}"><button class="primary">查询</button></form><span class="sub">共 ${rows(f).length} 笔</span></div>${filters(f)}${list(rows(f))}</section>`}
function detail(){
const o=orders.find(x=>x.id===selected);
return `<section class="page intro" style="max-width:790px">${btn('back','返回'+(page==='chat'?'查询结果':titles[page]),'ArrowLeft','back flex')}<div class="spread"><h1>${o.id}</h1><span class="tag ${o.h?'alert':''}">${o.h?'逾期 '+o.h+' 小时':'准时签收'}</span></div><section class="box"><div class="spread"><h2 class="route">${o.from}${I('ArrowRight',20)}${o.to}</h2><span>${o.state}</span></div><div class="spread"><span class="sub">约定送达</span><span>${o.h?'12 月 '+(o.h>12?'19':'20')+' 日 '+String((36-o.h)%24).padStart(2,'0')+':00':'12 月 19 日 08:00'}</span></div><div class="spread"><span class="sub">数据时点</span>12 月 20 日 12:00</div></section><h2>运输轨迹</h2><div class="track">${[[o.place+' · '+o.state,o.at],[o.from+'分拨中心 · 已发车','12 月 18 日 11:40'],[o.from+'仓 · 已揽收','12 月 18 日 09:15']].map(s=>`<div class="step"><div><b>${s[0]}</b><p class="sub">${s[1]}</p></div></div>`).join('')}</div>${o.h?`<div class="box"><div class="spread"><h3>逾期未签收</h3><span class="tag">${o.note?'处理中':'待处理'}</span></div><p class="sub">超过约定时间仍未登记签收，需向承运商核实进度。</p>${o.note?'<p>跟进记录 · '+escapeHTML(o.note)+'</p>':''}${btn('follow',o.note?'更新跟进':'开始跟进','ClipboardPenLine','primary')}</div>`:''}</section>`}
function metrics(){
let rate=mode==='rate',routes=[['深圳 → 上海',300,12],['广州 → 北京',100,8]].sort((a,b)=>rate?b[2]/b[1]-a[2]/a[1]:b[2]-a[2]);
return `<section class="page intro"><div class="title"><h1>线路时效</h1><p class="sub">11 月月报 · 按签收时间统计 · 独立模拟样本</p></div><div class="metrics">${[['签收订单','400 笔'],['晚到订单','20 笔'],['准时签收率','95.00%']].map(z=>`<div><span class="sub">${z[0]}</span><strong>${z[1]}</strong></div>`).join('')}</div><div class="box"><div class="spread"><h2>线路比较</h2><div class="tabs">${btn('mode:rate','晚到率','',rate?'on':'')+btn('mode:count','晚到量','',rate?'':'on')}</div></div>${routes.map(([name,n,v])=>`<button class="barrow" data-do="source:${v}"><div class="spread"><b>${name}</b><span>${rate?v/n*100+'%':v+' 笔'} ${I('ChevronRight',15)}</span></div><div class="bar"><div style="width:${rate?v/n*1000:v/15*100}%"></div></div><div class="sub" style="margin-top:7px">签收 ${n} 笔 · 晚到 ${v} 笔</div></button>`).join('')}<p class="sub">选择一条线路，查看晚到订单依据。全量晚到率 20 ÷ 400 = 5.00%。</p></div><div class="box"><div class="flex">${I('Sparkles',18)}<h3>月报摘要 · 示例</h3></div><p>深圳至上海晚到量更多，共 12 笔。广州至北京晚到率更高，为 8%，是前者的两倍。</p><p class="sub">建议核对广州至北京的 8 笔晚到记录。现有数据不足以判断延误原因。</p></div></section>`}
function modal(title,body){dlg.innerHTML=`<div class="spread"><h2>${title}</h2>${tool('close','X','关闭')}</div>${body}`;if(!dlg.open)dlg.showModal()}
function render(){
shell();main.innerHTML=selected?detail():page==='home'?home():page==='chat'?chat():page==='metrics'?metrics():page==='ship'?'<div class="intro" id="shipping"></div>':management();main.scrollTop=0;if(page==='ship')mountShip();if($('log'))$('log').scrollTop=$('log').scrollHeight;
}
function menu(open){$('side').classList.toggle('open',open);$('shade').classList.toggle('open',open);$('work').inert=open}
function go(v){page=v;tableUp=false;selected='';listFilter=reset();if(page==='alerts')listFilter.limit=0;render()}
function update(f){if(page==='chat'){filter=f;thread.push({bot:true,txt:`已应用筛选 · ${f.city||'全部目的地'}，${f.limit===24?'逾期超过 24 小时':f.limit===0?'逾期未签收':'全部订单'}，共 ${rows(f).length} 笔。`});tableUp=true}else listFilter=f;render()}
document.addEventListener('click',e=>{
if(e.target===$('shade'))menu(false);
const el=e.target.closest('[data-do]');if(!el||el.closest('#shipping'))return;
const [act,v]=el.dataset.do.split(':');menu(false);
if(act==='go'){if(page==='ship'&&v==='ship')return;go(v)}
if(act==='menu'){menu(true);$('side').querySelector('button').focus()}
if(act==='reset')modal('重置本次演示？','<p class="notice">当前问答、跟进和发货草稿会清空。</p>'+btn('reload','确认重置','','primary'));if(act==='reload')location.reload();
if(act==='close')dlg.close();
if(act==='new'){thread=[];filter=reset();go('home')}
if(act==='ask')ask(v);
if(act==='ref')modal('设计参考',`<p class="sub">打开外部参考页 · 仅供交互与布局对照</p><div class="refgrid">${refs.map(([name,desc,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer"><span><b>${name}</b><small>${desc}</small></span>${I('ArrowUpRight',17)}</a>`).join('')}</div>`);
if(act==='show'||act==='hide'){tableUp=act==='show';render()}
if(act==='full'){page='orders';listFilter={...filter};render()}
if(act==='clear')update({...reset(),limit:page==='alerts'?0:-1});
if(act==='noid')update({...active(),id:''});
if(act==='detail'){selected=v;render()}
if(act==='back'){selected='';render()}
if(act==='mode'){mode=v;render()}
if(act==='source'){let n=Number(v);modal(n===8?'广州 → 北京':'深圳 → 上海',`<p class="sub">11 月晚到明细 · ${v} 笔模拟记录</p><div class="notice">晚到率 = ${v} ÷ ${n===8?100:300} = ${n===8?8:4}%</div>${Array.from({length:n},(_,i)=>`<div class="spread" style="padding:10px 0;border-bottom:1px solid #eee"><b>FM11${n===8?'B':'A'}${String(i+1).padStart(2,'0')}</b><span class="sub">11 月 ${i*2+1} 日 · 晚到 ${(i*7%16)+1} 小时</span></div>`).join('')}`)}
if(act==='follow'){let o=orders.find(x=>x.id===selected);modal('登记跟进 · '+o.id,`<p class="sub" style="margin:10px 0">仅修改本次演示的异常状态，不改变运输状态。</p><label>内部跟进记录<textarea class="field" id="memo" maxlength="100" rows="3">${escapeHTML(o.note||'已联系承运商核实进度，等待回复。')}</textarea></label>${btn('save','确认记录','','primary')}`)}
if(act==='save'){let val=$('memo').value.trim();if(!val)return $('memo').focus();orders.find(x=>x.id===selected).note=val;dlg.close();render()}
});
document.addEventListener('change',e=>{let key=e.target.dataset.filter;if(!key||e.target.closest('#shipping'))return;update({...active(),[key]:key==='limit'?Number(e.target.value):e.target.value})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('side').classList.contains('open')){menu(false);$('top').querySelector('button').focus()}if(e.target.id==='prompt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(e.target.value)}});
document.addEventListener('submit',e=>{if(e.target.id==='ask'){e.preventDefault();ask($('prompt').value)}if(e.target.id==='search'){e.preventDefault();update({...active(),id:$('q').value.trim()})}});
render();
