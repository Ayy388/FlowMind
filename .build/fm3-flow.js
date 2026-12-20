const E=escapeHTML, money=n=>'¥'+Number(n).toFixed(2), fmtDate=t=>t.slice(5,10).replace('-',' 月 ')+' 日 '+t.slice(11,16);
function submitDemoShipment(d){
 const id='FM'+String(orders.length+1).padStart(3,'0');
 orders.unshift({id,from:d.from,to:d.to,h:0,state:'待审核',note:'',mine:true,d:{...d},quotes:[]});
 page='mine';selected=id;render()
}
function myOrders(){
 let data=own();return `<section class="page intro"><div class="spread title"><h1>我的订单</h1>${btn('go:ship','我要发货','Plus','primary')}</div>
 ${data.length?list(data):`<div class="empty">${I('PackageOpen',46)}<h2>暂时没有订单</h2><p>提交发货需求后，在这里查看正式报价和运输进度。</p>${btn('go:ship','体验发货','Send','primary')}</div>`}</section>`
}
function info(pairs){return pairs.map(([k,v])=>`<div class="kv"><span class="sub">${E(k)}</span>${k==='运输状态'?mark(v,'detailState'):`<span>${E(v)}</span>`}</div>`).join('')}
function detail(){
 const o=selectedOrder(),c=customer();
 const due=o.h?'12 月 '+(o.h>12?'19':'20')+' 日 '+String((36-o.h)%24).padStart(2,'0')+':00':'12 月 19 日 08:00';
 
 const back=btn('back','返回'+(page==='chat'?'查询结果':titles[page]),'ArrowLeft','back flex');
 const label=o.mine?mark(o.state):o.h?overdue(o):mark('准时签收');
 let inner=`<div class="spread"><h2 class="flex">${I('Package',21)} ${o.id}</h2>${label}</div>
 <section class="routebox"><div><small>发货地</small><h2>${E(o.from)}</h2></div><span class="journey" data-tone="${states[o.state][0]}">${I('Truck',21)}</span><div><small>收货地</small><h2>${E(o.to)}</h2></div></section>`;
 if(o.mine){
 let d=o.d,q=o.quote;
 const next={'待审核':c?'已提交发货需求，请等待企业审核。':'请核对货物与线路，向客户发出正式报价。','待确认报价':c?'请核对正式运费与约定送达时间。':'等待客户确认。发出新版后旧报价自动失效。','待派单':c?'报价已确认，等待企业委托承运商。':'客户已确认报价，可以派单。','待揽收':'运输委托已生效，等待承运商揽收。'}[o.state];
 const validRoute=d.from.replace(/市$/,'')==='广州'&&d.to.replace(/市$/,'')==='北京';
 const switcher=btn('swap',c?'切换至企业端查看':'切换至客户端查看','ArrowLeftRight','switchLink flex');
 inner+=`<div class="nextBox"><h3>${o.state==='待审核'&&c?'订单已提交':'当前进度'}</h3><p>${next}</p>
 ${c&&o.state==='待确认报价'?`<div class="mQuote"><b>${money(q.amount)}</b><p>报价 V${q.v} · 约定 ${fmtDate(q.date)} 送达</p>${d.expect!==q.date?'<p data-tone="amber">与期望送达时间不同</p>':''}<p>报价说明　${E(q.reason)}</p></div><div class="flex wrap">${btn('accept','接受报价','Check','primary')+btn('decline','拒绝报价','','ghost')}</div>`:''}
 ${!c&&['待审核','待确认报价'].includes(o.state)?(validRoute?btn('quote',q?'发布新版报价':'审核并报价','FilePenLine','primary'):'<p data-tone="amber">当前样例仅配置广州至北京的承运商，其他线路待补充运力。</p>'):''}
 ${!c&&o.state==='待派单'?btn('dispatch','安排派单','Truck','primary'):''}
 ${switcher}</div>
 <h3 class="groupTitle">委托信息</h3>${info([['货物',d.goods+' · '+d.count+' 件'],['重量与体积',d.weight+' kg / '+d.volume+' m³'],['期望送达',fmtDate(d.expect)],['参考运费',d.estimate==null?'需人工报价':money(d.estimate)],['发货人',d.sender+' · '+d.phone1],['发货地址',d.address1],['收货人',d.receiver+' · '+d.phone2],['收货地址',d.address2]])}`;
 if(o.dispatched){inner+=`<h3 class="groupTitle">承运信息</h3>${info([['承运商',o.dispatched.carrier],['运输状态','待揽收'],...(!c?[['预计承运成本',money(o.dispatched.cost)],['接单凭据',o.dispatched.proof]]:[])])}`}
 if(o.quotes.length)inner+=`<h3 class="groupTitle">报价历史</h3>${[...o.quotes].reverse().map(v=>`<div class="qt"><div class="spread"><b>V${v.v} · ${money(v.amount)}</b>${mark(v.result)}</div><p>约定 ${fmtDate(v.date)} 送达 · ${E(v.reason)}</p>${v.why?'<p>拒绝原因　'+E(v.why)+'</p>':''}</div>`).join('')}`;
 }else{
 inner+=`${info([['运输状态',o.state],['约定送达',due]])}${o.h?`<section class="nextBox"><div class="spread"><h3 class="flex" data-tone="red">${I('ClockAlert',18)} 逾期未签收</h3>${mark(o.note?'处理中':'待处理')}</div><p>已超过约定送达时间 ${o.h} 小时，尚未登记签收。</p>${o.note?'<p class="notetxt">跟进记录 · '+E(o.note)+'</p>':''}${btn('follow',o.note?'更新跟进':'开始跟进','ClipboardPenLine','primary')}</section>`:''}
 <h3 class="groupTitle">运输轨迹</h3><div class="track" data-tone="${states[o.state][0]}">${[[o.place+' · '+o.state,o.at],[o.from+'分拨中心 · 已发车','12 月 18 日 11:40'],[o.from+'仓 · 已揽收','12 月 18 日 09:15']].map(s=>`<div class="step"><div><b>${s[0]}</b><p class="sub">${s[1]}</p></div></div>`).join('')}</div>`
 }
 return `<article class="det intro">${back}${inner}</article>`
}
function formModal(title,fields,submit){
 modal(title,`<form id="commit"><div class="notice">${E(selected)} · ${E(selectedOrder().from)} → ${E(selectedOrder().to)} · 模拟操作</div>${fields}<div class="spread confirmBtns">${btn('close','返回','','ghost')}<button class="primary">${submit}</button></div></form>`);
}
function openAction(kind){
 const o=selectedOrder(),q=o.quote,d=o.d;
 const input=(name,label,def,type='text',params='')=>`<label class="fLabel">${label}<input class="field" name="${name}" required value="${E(def)}" type="${type}" ${params}></label>`;
 if(kind==='quote')formModal('正式报价 · V'+(o.quotes.length+1),input('amount','正式运费（元）',q?q.amount:d.estimate==null?650:d.estimate,'number','min="0.01" step="0.01"')+input('date','约定送达时间',q?q.date:d.expect,'datetime-local','min="2026-12-20T12:01"')+input('reason','对客报价说明','已核实线路与承运能力')+'<p class="sub">发出后需客户确认。此订单的旧报价将失效。</p>','确认发出报价');
 if(kind==='accept')formModal('确认接受 V'+q.v,info([['正式运费',money(q.amount)],['约定送达',fmtDate(q.date)]])+'<p class="sub">确认后将锁定本次运费及送达约定。</p>','确认接受');
 if(kind==='decline')formModal('拒绝报价',input('why','请说明拒绝原因','希望调整送达时间'),'确认拒绝');
 if(kind==='dispatch')formModal('委托承运商','<label class="fLabel">承运商<select class="field" name="carrier"><option>安驰物流（模拟）</option><option>远达快运（模拟）</option></select></label>'+input('cost','预计承运成本（元）',470,'number','min="0" step="0.01"')+input('proof','接单凭据','模拟电话确认 · 12:00 · '+o.id)+'<p class="sub">派单后开始运输跟踪，客户看到待揽收状态。</p>','确认派单');
 if(kind==='follow')formModal('登记跟进',`<label class="fLabel">内部跟进记录<textarea required class="field" name="note" rows="3" maxlength="160">${E(o.note||'已联系承运商核实进度，等待回复。')}</textarea></label><p class="sub">登记后转为处理中，逾期提醒仍保留。</p>`,'确认记录');
 $('commit').dataset.kind=kind;
}
function commit(form){
 let o=selectedOrder(),data=Object.fromEntries(new FormData(form)),k=form.dataset.kind;
 for(let el of form.elements)if(el.name&&!el.value.trim()){el.setCustomValidity('请补充有效信息');el.oninput=()=>el.setCustomValidity('');el.reportValidity();return}
 if(k==='quote'&&!customer()&&['待审核','待确认报价'].includes(o.state)){if(o.quote)o.quote.result='已失效';o.quote={...data,v:o.quotes.length+1,result:'待确认'};o.quotes.push(o.quote);o.state='待确认报价'}
 if(k==='accept'&&customer()&&o.state==='待确认报价'){o.quote.result='已接受';o.state='待派单'}
 if(k==='decline'&&customer()&&o.state==='待确认报价'){o.quote.why=data.why;o.quote.result='已拒绝';o.quote=null;o.state='待审核'}
 if(k==='dispatch'&&!customer()&&o.state==='待派单'){o.dispatched=data;o.state='待揽收'}
 if(k==='follow'&&!customer()&&o.h)o.note=data.note.trim();
 dlg.close();render()
}
