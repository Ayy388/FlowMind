function mountMetrics(){
  const root=document.getElementById('metrics');
  const routes=[{id:'A',from:'深圳',to:'上海',n:300,k:12},{id:'B',from:'广州',to:'北京',n:100,k:8}];
  const pct=r=>(100*r.k/r.n).toFixed(2)+'%';
  const pad=n=>String(n).padStart(2,'0');
  let rate=true;
  root.innerHTML=`<style>
#metrics{height:100%;overflow:auto;container-type:inline-size;background:white;color:#17181a}
#metrics article{max-width:1070px;margin:auto;padding:38px clamp(16px,4cqw,44px) 60px;font-size:14px;line-height:1.65;font-variant-numeric:tabular-nums}
#metrics h1,#metrics h2,#metrics p{margin:0}
#metrics h1{font-size:26px;letter-spacing:-.6px}
#metrics h2{font-size:16px}
#metrics p{font-size:14px;line-height:1.8;margin:8px 0}
#metrics small{font-size:13px;color:#686e76;display:block;line-height:1.6}
#metrics button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;background:transparent;cursor:pointer;color:inherit;border-radius:8px;min-height:44px;padding:0 12px;font:inherit;font-size:13px;transition:opacity .14s,transform .14s}
#metrics button:active{transform:scale(.98)}
#metrics button:hover{opacity:.75}
#metrics button:focus-visible{outline:2px solid #333;outline-offset:2px}
#metrics .m-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
#metrics .m-dark{color:white;background:#17181a;padding:0 16px}
#metrics .m-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:24px 0 16px}
#metrics .m-box{border:1px solid #e6e8eb;border-radius:12px;background:white;padding:22px}
#metrics strong{display:block;font-size:30px;line-height:1.5;letter-spacing:-.7px;margin:9px 0 6px;font-weight:600}
#metrics .m-grid [data-tone]{color:var(--tone)}
#metrics .m-grid strong{color:inherit}
#metrics .m-grid .m-head svg{color:inherit}
#metrics .m-grid small.m-head{color:inherit;display:flex}
#metrics .m-grid .m-box:first-child strong{color:var(--ink)}
#metrics .m-route:hover{opacity:1}
#metrics .m-toggle{border-radius:10px;background:#f5f6f7;display:flex;padding:3px}
#metrics .m-toggle button{color:#666b72;min-height:34px}
#metrics .m-toggle button[aria-pressed=true]{background:#fff;color:#17181a;box-shadow:0 1px 4px #0001}
#metrics .m-route{display:block;width:100%;text-align:left;padding:16px 4px;margin-top:10px;font-size:15px}
#metrics .m-route:hover{background:#fafafa}
#metrics .m-track{display:block;margin:12px 0 8px;background:repeating-linear-gradient(to right,#f1f2f4 0, #f1f2f4 calc(20% - 1px),#fff calc(20% - 1px),#fff 20%);border-radius:4px;height:12px}
#metrics .m-track i{display:block;height:100%;background:var(--bar-late);border-radius:4px;transform-origin:left;animation:fm2bar .28s ease-out}
#metrics .m-row{display:grid;grid-template-columns:1.1fr 1fr 1fr .85fr;align-items:center;padding:12px 2px;border-bottom:1px solid #e6e8eb;font-size:13px}
#metrics .m-row span:last-child{text-align:right}
#metrics dialog{width:min(590px,94vw);max-height:85dvh;overflow:auto;padding:22px;border:1px solid #e6e8eb;border-radius:14px;color:inherit;background:#fff}
#metrics dialog::backdrop{background:#14151a52}
#metrics dialog[open],#metrics article{animation:fm2in .2s ease-out}
#metrics .m-rule{border-top:1px solid #e6e8eb;padding-top:15px;margin-top:12px}
#metrics .m-link{padding:0;font-weight:500}
@keyframes fm2in{from{opacity:0;transform:translateY(5px)}}
@keyframes fm2bar{from{transform:scaleX(.05)}}
@container(max-width:740px){
#metrics article{padding-top:22px}
#metrics .m-box{padding:16px}
#metrics .m-grid{gap:5px;margin-top:18px}
#metrics .m-grid .m-box{padding:12px 7px}
#metrics .m-grid svg{display:none}
#metrics strong{font-size:clamp(16px,5cqw,24px)}
#metrics .m-grid small{font-size:11px}
#metrics .m-toggle button{min-height:44px}
#metrics dialog{padding:14px}
#metrics .m-row{font-size:12px}
#metrics .m-row time{max-width:48px}
}
@media(prefers-reduced-motion:reduce){#metrics *{animation:none!important;transition:none!important}}
</style>
<article>
<div class="m-head"><div><h1>经营分析</h1><small>2026 年 11 月 · 按签收时间 · 模拟数据</small></div><button class="m-dark" data-m="draft">${icon('FileText',16)} 月报草稿</button></div>
<div class="m-grid">${[['签收量','400','2 条线路',icon('PackageCheck',17)],['晚到量','20','晚到率 5.00%',icon('Clock3',17)],['准时签收率','95.00%','380 笔准时',icon('CircleCheck',17)]].map(([name,n,sub,ic],i)=>`<div class="m-box" data-tone="${['slate','red','green'][i]}"><small class="m-head">${name}${ic}</small><strong>${n}</strong><small>${sub}</small></div>`).join('')}</div>
<section class="m-box">
<div class="m-head"><h2>线路时效对比</h2><div class="m-toggle"><button data-m="rate">晚到率</button><button data-m="count">晚到量</button></div></div>
<div id="fm2bars" aria-live="polite"></div>
<small class="m-rule">点选线路核对晚到订单。全量晚到率 = 20 ÷ 400 = 5.00%。</small></section>
<section class="m-box" style="margin-top:16px"><h2>${icon('Sparkles',16)}　时效摘要</h2><p>深圳至上海晚到量较多，共 12 笔。广州至北京晚到率较高，为 8.00%，是前者的 2 倍。</p><button class="m-link" data-m="B">核对广州至北京的 8 笔订单 ${icon('ArrowRight',15)}</button></section>
<dialog aria-label="月报与数据复核"></dialog>
</article>`;
  const dlg=root.querySelector('dialog');
  const label=r=>r.from+' '+icon('ArrowRight',14)+' '+r.to;
  function draw(){
    root.querySelector('[data-m=rate]').setAttribute('aria-pressed',rate);
    root.querySelector('[data-m=count]').setAttribute('aria-pressed',!rate);
    const val=r=>rate?r.k/r.n*100:r.k;
    root.querySelector('#fm2bars').innerHTML=[...routes].sort((a,b)=>val(b)-val(a)).map(r=>`<button class="m-route" data-m="${r.id}"><span class="m-head"><b>${label(r)}</b><b data-tone="red">${rate?pct(r):r.k+' 笔'} ${icon('ChevronRight',15)}</b></span><span class="m-track"><i style="width:${val(r)/(rate?10:15)*100}%"></i></span><span class="m-head" style="color:#686e76;font-size:12px"><span>签收 ${r.n} 笔 · 晚到 ${r.k} 笔</span><span>${rate?'0 – 10%':'0 – 15 笔'}</span></span></button>`).join('');
  }
  function show(k,back){
    const r=routes.find(r=>r.id===k);
    dlg.innerHTML=`<div class="m-head"><h2>${r?label(r)+' · 晚到明细':'11 月运输时效月报 · 草稿'}</h2><button data-m="close" aria-label="关闭">${icon('X',18)}</button></div>
<small>2026 年 11 月 · 北京时间 · 模拟数据</small>`+(r?`<p>晚到率　${r.k} ÷ ${r.n} = <b data-tone="red">${pct(r)}</b></p>
<div class="m-row"><span>订单号</span><span>约定送达</span><span>实际签收</span><span>晚到</span></div>
${Array.from({length:r.k},(_,i)=>{
const h=1+i*7%12,d='11/'+pad(2*i+1);
return `<div class="m-row"><span>FM11${k}${pad(i+1)}</span><time>${d} 09:00</time><time>${d} ${pad(9+h)}:00</time><span data-tone="red">${h} 小时</span></div>`
}).join('')}${back?'<button data-m="draft">返回月报草稿</button>':''}`:`<h2 class="m-rule">签收概况</h2><p>两条线路签收 400 笔。其中 380 笔按时送达，准时签收率为 95.00%。其余 20 笔实际签收时间晚于约定，晚到率为 5.00%。</p>
<h2 class="m-rule">线路复核</h2>
${routes.map(r=>`<button class="m-route" data-m="${r.id}"><span class="m-head"><b>${label(r)}</b><span data-tone="red">${r.k} / ${r.n} · ${pct(r)} ${icon('ChevronRight',15)}</span></span></button>`).join('')}
<h2 class="m-rule">跟进建议</h2><p>优先核对广州至北京 8 笔晚到记录的揽收与中转时间。仅凭签收时间无法确定延误责任。</p>`);
    if(!dlg.open)dlg.showModal();
    dlg.scrollTop=0;
    dlg.querySelector('button').focus();
  }
  root.onclick=e=>{
    const key=e.target.closest('[data-m]')?.dataset.m;
    if(!key)return;
    if(key==='close')dlg.close();
    else if(key==='rate'||key==='count'){rate=key==='rate';draw()}
    else show(key,dlg.open);
  };
  draw();
}
