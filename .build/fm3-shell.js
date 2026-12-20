const reset=()=>({city:'',limit:-1,id:'',status:''});
const titles={home:'AI 工作台',chat:'智能查单',orders:'订单管理',alerts:'异常跟进',metrics:'经营分析',ship:'我要发货',mine:'我的订单'};
let page='home',filter=reset(),listFilter=reset(),thread=[],tableUp=false,selected='',viewingClient=false;
const customer=()=>page==='ship'||page==='mine', own=()=>orders.filter(o=>o.mine), active=()=>page==='chat'?filter:listFilter;
const rows=f=>orders.filter(o=>(!f.city||o.to===f.city)&&(!f.status||f.status===o.state||(f.status==='待处理'&&o.h&&!o.note)||(f.status==='处理中'&&o.h&&o.note))&&o.h>f.limit&&o.id.includes(f.id.toUpperCase()));
const selectedOrder=()=>orders.find(o=>o.id===selected);
function shell(){
 const c=customer(),n=orders.filter(x=>x.h&&!x.note).length;
 const nav=(v,i,count=0)=>btn('go:'+v,titles[v]+(count?'<span class="counter" data-tone="'+(v==='alerts'?'red':'amber')+'">'+count+'</span>':''),i,'navbtn '+(v===page?'on':''));
 const company=nav('home','Sparkles')+nav('orders','Package',own().filter(x=>x.state==='待审核').length)+nav('alerts','BellRing',n)+nav('metrics','ChartNoAxesCombined');
 $('side').innerHTML=`<div class="logo"><i>${I('Layers',21)}</i>FlowMind <small>智流</small></div>
 <div class="navlabel">${c?'客户服务':'企业工作区'}</div>
 ${c?nav('ship','Send')+nav('mine','Package',own().filter(x=>x.state==='待确认报价').length):company}
 ${!c&&thread.length?'<div class="navlabel">最近对话</div>'+btn('go:chat','<span class="ellipsis">'+escapeHTML(thread[0].txt)+'</span>','MessageSquareText','navbtn '+(page==='chat'?'on':'')):''}
 <div class="foot">${btn('ref','设计参考','PanelsTopLeft','navbtn')+btn('reset','重置演示','RotateCcw','navbtn')}<div class="identity"><div class="av">${c?'林':'陈'}</div><div><b>${c?'林女士':'陈一帆'}</b><div class="sml">${c?'客户':'业务经理'}</div></div>${tool('guide','CircleHelp','演示指南')}</div></div>`;
 $('top').innerHTML=`<div class="flex"><span class="mob">${tool('menu','Menu','导航')}</span><span class="desk">${tool('side','PanelLeft','切换侧栏')}</span><span class="sub mobilehide">${c?'客户服务':'企业工作区'}</span><span class="mobilehide sub">${I('ChevronRight',14)}</span><b>${titles[page]}</b></div><div class="flex"><span class="demoLabel">原型演示</span><div class="tabs role">${btn('enterprise','企业端','',c?'':'on')+btn('customer','客户端','',c?'on':'')}</div>${tool('guide','CircleHelp','演示指南')}</div>`
}
function compose(home){
 return `<form class="composer" id="ask"><textarea id="prompt" aria-label="输入订单查询" maxlength="200" placeholder="${home?'查一下发往上海、逾期未签收的订单':'继续追问或更改条件'}"></textarea><div class="spread"><div class="flex inputTools">${I('Database',15)}订单数据 <span>·</span> ${orders.length} 笔模拟订单</div><div class="flex"><small class="hotkey">${I('CornerDownLeft',13)} 发送</small><button class="send" aria-label="发送查询" title="发送查询">${I('ArrowUp',20)}</button></div></div></form>`
}
function list(items,lastLabel='时效 / 运费'){
 if(!items.length)return `<div class="empty">${I('PackageSearch',30)}<p>没有符合条件的订单</p>${btn('clear','清除筛选','RotateCcw','chip')}</div>`;
 let alerts=page==='alerts';
 return `<div class="table">
 <div class="th"><span>订单号</span><span>运输线路</span><span class="status">当前状态</span><span>${alerts?'跟进状态':lastLabel}</span><span></span></div>
 ${items.map(o=>`<button data-do="detail:${o.id}" class="tr">
  <b>${o.id}</b>
  <span class="route">${escapeHTML(o.from)}${I('ArrowRight',14)}${escapeHTML(o.to)}</span>
  ${mark(o.state,'status tag')}
  ${outcome(o,alerts)}
  <span class="chev">${I('ChevronRight',15)}</span>
 </button>`).join('')}</div>`
}
function home(){
const todo=orders.filter(o=>o.h&&!o.note).sort((a,b)=>b.h-a.h),pending=own().filter(o=>['待派单','待审核'].includes(o.state));
return `<section class="home intro"><div class="hero"><div class="kicker date">${I('CalendarDays',15)} 12 月 20 日　星期日</div><h1>中午好，陈一帆</h1><p>${todo.length?'有 <b>'+todo.length+'</b> 笔逾期订单待跟进<span class="longest">，最长逾期 <b data-tone="red">'+todo[0].h+'</b> 小时</span>':'逾期订单均已跟进，可在异常页查看进展'}</p>${scene()}</div>${compose(true)}<div class="suggest">${suggest('查发往上海的逾期订单','上海逾期订单','MapPin')+suggest('查逾期超过一天的订单','逾期超过一天','Clock3')+btn('go:metrics','查看线路时效','ChartSpline','chip')}</div>
 ${pending.length?`<div class="tasks"><div class="spread"><h2 class="flex">新业务待办 <span class="counter" data-tone="amber">${pending.length}</span></h2>${btn('go:orders','订单管理','ArrowUpRight','action')}</div>${list(pending,'运费')}</div>`:''}
 <section class="tasks"><div class="spread"><h2 class="flex">待我跟进<span class="counter" data-tone="${todo.length?'red':'slate'}">${todo.length}</span></h2>${btn('go:alerts','全部异常 '+I('ArrowUpRight',15),'','action')}</div>${todo.length?list(todo,'逾期时长'):'<p class="notice">当前没有待跟进的订单。</p>'}</section></section>`}
function filters(f){
 const choice=(key,label,data)=>`<select aria-label="${label}" data-filter="${key}">${data.map(([v,t])=>`<option value="${escapeHTML(v)}" ${v===f[key]?'selected':''}>${escapeHTML(t)}</option>`).join('')}</select>`;
 const opts=Array.from(new Set(orders.map(x=>x.to))).map(x=>[x,'发往'+x]);
 return `<div class="filter">${choice('city','目的地',[['','全部目的地'],...opts])}${choice('limit','逾期条件',page==='alerts'?[[0,'全部逾期'],[24,'逾期 > 24 小时']]:[[-1,'全部时效'],[0,'逾期未签收'],[24,'逾期 > 24 小时']])}${choice('status','订单状态',[['','全部状态'],...(page==='alerts'?['待处理','处理中']:Array.from(new Set(orders.map(o=>o.state)))).map(x=>[x,x])])}${f.id?btn('noid',escapeHTML(f.id)+' ×','','chip'):''}${btn('clear','重置','','action')}</div>`}
function result(){
 const d=rows(filter);
 return `<div class="spread"><span class="mob">${btn('hide','对话','ArrowLeft','action')}</span><h2>订单结果 <span class="count">${d.length} 笔</span></h2>${tool('full','Maximize2','进入订单管理')}</div>
 <p class="sub">12 月 20 日 12:00 · 模拟数据</p>${filters(filter)}${list(d)}
 <div class="footnote">${I('ListFilter',15)} 调整筛选后，追问将沿用新条件</div>`}
function condition(f){
 return [f.city?'发往'+f.city:'',f.limit===24?'逾期超过 24 小时':f.limit===0?'逾期未签收':'',f.id,f.status].filter(Boolean).join(' · ')||'全部订单'
}
function chat(){
 return `<div class="split ${tableUp?'tableUp':''}"><section class="talk"><div class="spread"><h3 class="flex">${I('Sparkles',17)} 智流助手</h3>${btn('new','新对话','SquarePen','action')}</div><div class="messages" id="log" aria-live="polite">${thread.map(m=>`<div class="msg ${m.bot?'bot':'me'}">${m.bot?'<span class="spark">'+I('Layers',16)+'</span>':''}<span>${escapeHTML(m.txt)}${m.filters?'<span class="cond">'+escapeHTML(m.filters)+'</span>':''}</span></div>`).join('')}</div><div class="mob">${btn('show','查看结果 · '+rows(filter).length+' 笔','ListFilter','ghost')}</div><div class="suggest" style="margin:10px 0 0">${filter.limit===24?suggest('只看逾期的','全部逾期','Clock3'):filter.limit===0?suggest('只看超过一天的','只看超过一天的','Clock3'):suggest('逾期超过一天','逾期超过一天','Clock3')}${filter.city==='北京'?suggest('改看上海','改看上海','MapPin'):suggest('改看北京','改看北京','MapPin')}</div>${compose(false)}</section><section class="res">${selected?detail():result()}</section></div>`
}
function ask(txt){
 if(!txt.trim()&&page==='chat')return $('prompt').focus();txt=txt.trim()||'查发往上海的逾期订单';
 if(page!=='chat'){filter=reset();thread=[]}
 let f={...filter},reply='',valid=true;
 if(/取消|签收这|删除|派单给|提交|修改订单/.test(txt)){valid=false;reply='演示助手只支持查单。请在订单详情核对并确认业务操作。'}
 else if(/清空|清除|全部订单|重置/.test(txt))f=reset();
 else if(/^FM\d{3}$/i.test(txt)||/单号.*FM\d{3}/i.test(txt))f={...reset(),id:txt.match(/FM\d{3}/i)[0].toUpperCase()};
 else {
 const cities=[...new Set(orders.map(o=>o.to))].filter(c=>txt.includes(c));
 const status=orders.map(o=>o.state).find(s=>txt.includes(s));
 const limit=/超过一天|超过\s*1天|超过\s*24\s*小时/.test(txt)?24:/逾期/.test(txt)?0:null;
 if(cities.length>1||/不是|不要|以内|小于|未逾期|昨天|上个月|早于|晚于|不超过|[0-9]+\s*天前|[2-9]天/.test(txt)||(/超过/.test(txt)&&limit!==24)||(!cities.length&&(limit===null&&!status||/发往|到达/.test(txt)))){
 valid=false;reply='这条指令暂时无法识别。试试“查上海逾期订单”“改看北京”或直接输入单号。筛选未更新。'}
 else if(/在途|运输时长/.test(txt)){
 valid=false;reply='当前原型只支持按逾期时长筛选，本轮未更新。'}
 else if(limit===24&&f.limit<0&&!txt.includes('逾期')){
 valid=false;reply='你想查在途超过一天，还是逾期超过一天？当前原型支持查询逾期时长。'}
 else{if(cities.length)f.city=cities[0];if(status)f.status=status;if(limit!==null)f.limit=limit}
 }
 if(valid){filter=f;let d=rows(f);reply=`找到 ${d.length} 笔订单。`+(d.length===1?`${d[0].id} 当前${d[0].h?'逾期 '+d[0].h+' 小时':d[0].state}。`:d.length?'选择一笔订单即可查看详情。':'可以调整筛选条件。')}
 thread.push({txt},{bot:true,txt:reply,filters:valid?condition(f):''});page='chat';tableUp=valid;selected='';render()
}
function management(){
 const f=listFilter;return `<section class="page intro"><div class="title"><h1>${titles[page]}</h1><p class="sub">12 月 20 日 12:00 · ${page==='orders'?'按单号、线路、时效与状态筛选':'已登记跟进的订单仍保留逾期记录'}</p></div><div class="spread wrap"><form id="search" class="flex"><input class="field" id="q" placeholder="输入单号，如 FM001" aria-label="查询单号" value="${escapeHTML(f.id)}"><button class="primary">查询</button></form><span class="sub">共 ${rows(f).length} 笔</span></div>${filters(f)}${list(rows(f))}</section>`}
