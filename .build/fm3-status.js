refs.unshift(
 ['Radix Colors','浅色标签背景与深色文字','https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale'],
 ['IBM Carbon','状态图标、颜色与文字的组合','https://www.carbondesignsystem.com/building-blocks/core/patterns/status-indicators'],
 ['Atlassian Design','用颜色区分提醒、成功与错误','https://atlassian.design/foundations/color/']
);

// 运输阶段、跟进进度与时效分别呈现，同一业务状态在各页面复用。
const states={
 '待审核':['amber','FileClock'], '待确认报价':['amber','FileClock'],
 '待派单':['amber','ClipboardList'], '待揽收':['amber','PackageOpen'],
 '待报价':['amber','Clock3'], '待确认':['amber','Clock3'], '待处理':['amber','Hourglass'],
 '运输中':['blue','Truck'], '派送中':['violet','Route'], '处理中':['violet','MessageSquareText'],
 '已签收':['green','PackageCheck'], '准时签收':['green','CircleCheck'], '已接受':['green','CircleCheck'],
 '逾期':['red','ClockAlert'], '已拒绝':['red','CircleX'], '已失效':['slate','CircleMinus']
};
function mark(state,cls='tag',text=state){
 const [tone,glyph]=states[state];
 return `<span class="signal ${cls}" data-tone="${tone}">${I(glyph,15)}${escapeHTML(text)}</span>`
}
function overdue(o,cls='tag'){
 return mark('逾期',cls,(page==='home'?'':'逾期 ')+o.h+' 小时')
}
function outcome(o,alerts){
 if(alerts)return `<span class="caseProgress">${mark(o.note?'处理中':'待处理','progress')}${overdue(o,'lateNote')}</span>`;
 if(o.h)return overdue(o,'timing');
 if(!o.mine)return mark('准时签收','timing','准时');
 if(!o.quote)return mark('待报价','timing');
 return `<span class="fare">¥${escapeHTML(o.quote.amount)}</span>`
}
function statusKey(){
 return `<div class="statusKey">${['待审核','运输中','派送中','已签收','逾期','已失效'].map(v=>mark(v)).join('')}</div>`
}
