let fmShipState;
function mountShip(){
  const root=document.getElementById('shipping');
  const example='广州发 10 箱衣服到北京，重 200 公斤';
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const base={from:'广州',to:'北京',goods:'衣服',count:10,weight:200,volume:'',sender:'林女士',receiver:'陈先生',phone1:'020-00000000',phone2:'010-00000000',address1:'海珠区 · 示例仓 A 座',address2:'朝阳区 · 示例仓 B 座',expect:'2026-12-25T18:00'};
  fmShipState??={d:{...base},mode:'ai',step:0,description:example};
  const state=fmShipState;
  let {d,mode,step}=state;
  const estimate=()=>city(d.from)==='广州'&&city(d.to)==='北京'&&+d.volume>0&&+d.weight>0?Math.round(Math.max(+d.weight*2,+d.volume*400,100)*100)/100:null;
  root.innerHTML=`<style>
  #shipping{height:100%;min-height:0;overflow:auto;background:#fff;font-size:14px;line-height:1.55;color:#17181a;container-type:inline-size}
  #shipping *{box-sizing:border-box}
  #shipping .ship-wrap{max-width:1070px;margin:auto;padding:34px clamp(18px,4cqw,44px) 65px;font-size:14px;line-height:1.6}
  #shipping .ship-line{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}
  #shipping .ship-grid{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(272px,1fr);gap:28px;align-items:start;margin-top:26px}
  #shipping h1,#shipping h2,#shipping p{margin:0;color:inherit}
  #shipping h1{font-size:26px;letter-spacing:-.6px;font-weight:650}
  #shipping h2{font-size:15px;display:flex;align-items:center;gap:9px;font-weight:600}
  #shipping small,#shipping label{font-size:13px;color:#686a72;display:block}
  #shipping small{margin-top:5px}
  #shipping .ship-panel{padding:22px;border:1px solid #e6e8eb;border-radius:12px}
  #shipping button{font:inherit;display:inline-flex;justify-content:center;align-items:center;gap:7px;padding:8px 14px;min-height:38px;font-size:13px;border:1px solid #e5e5e8;background:#fff;border-radius:9px;cursor:pointer;color:#191a1c;transition:transform .15s,opacity .15s}
  #shipping button:active{transform:scale(.97)}
  #shipping button:hover{opacity:.77}
  #shipping button.ink{background:#17181a;color:white;border-color:#17181a}
  #shipping input{font:inherit;color:#191a1c;display:block;border-radius:8px;background:#fff;border:1px solid #dedee2;padding:8px 11px;font-size:14px;min-width:0;width:100%;margin-top:5px;min-height:40px}
  #shipping :focus-visible{outline:2px solid #494a4d;outline-offset:2px}
  #shipping .ship-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px 13px;margin-top:15px}
  #shipping .ship-wide{grid-column:1/-1}
  #shipping hr{border:0;border-top:1px solid #ededf0;margin:23px 0}
  #shipping .ship-tabs{display:flex;border-radius:11px;background:#f4f4f6;padding:3px}
  #shipping .ship-tabs button{min-height:32px;background:transparent;border-color:transparent;color:#62636b;padding:5px 13px}
  #shipping .ship-tabs button[aria-pressed=true]{color:#18181a;background:white;box-shadow:0 1px 4px #0001}
  #shipping .ship-prompt{display:block;width:100%;border:1px solid #e6e8eb;background:#fafbfc;color:#17181a;resize:vertical;min-height:110px;border-radius:10px;margin:17px 0 12px;padding:15px;font:inherit;font-size:15px;line-height:1.8}
  #shipping .ship-progress{display:flex;align-items:center;gap:8px;margin-top:26px;font-size:13px}
  #shipping .ship-progress>i{display:block;flex:1;height:1px;background:#e6e8eb}
  #shipping .ship-progress>span{display:flex;align-items:center;gap:7px}
  #shipping .ship-progress em{font-style:normal;font-size:12px;width:22px;height:22px;display:grid;place-items:center;border-radius:50%;background:var(--tint)}
  #shipping .ship-progress [aria-current]{font-weight:600}
  #shipping .ship-progress [aria-current] em{background:#17181a;color:white}
  #shipping .ship-preview{background:#f7f8f9;padding:17px;margin:17px 0;line-height:1.8;border-radius:10px;overflow-wrap:anywhere}
  #shipping .ship-muted{background:#fafbfc;border-radius:10px;padding:13px;margin-top:17px;color:#696d76;font-size:13px;line-height:1.9}
  #shipping .ship-grid button:not(.ink){background:white}
  #shipping .ship-grid .ink{color:white;background:#17181a;border-color:#17181a}
  #shipping .ship-panel{background:#fff}
  #shipping .ship-warn{color:var(--tone);font-size:13px;margin:8px 0}
  #shipping .ship-route{display:flex;gap:12px;align-items:center;margin-top:10px}
  #shipping .ship-route svg{flex:none}
  #shipping .ship-fees{overflow-wrap:anywhere}
  #shipping .ship-amount{font-size:29px;font-weight:630;letter-spacing:-.7px;font-variant-numeric:tabular-nums;margin:8px 0 0}
  #shipping .ship-fees{display:grid;gap:11px;color:#666870;font-size:13px}
  #shipping .ship-fees b{color:#222328;font-weight:550;font-variant-numeric:tabular-nums}
  #shipping .ship-submit{width:100%;min-height:44px;margin-top:20px}
  #shipping .ship-rail{position:sticky;top:16px}
  #shipping .ship-grid{animation:fmshipin .22s both}
  @keyframes fmshipin{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
  @container(max-width:780px){#shipping .ship-grid{grid-template-columns:minmax(0,1fr);gap:16px;margin-top:16px}#shipping .ship-rail{position:static}#shipping .ship-wrap{padding-top:20px}#shipping .ship-panel{padding:17px}}
  @container(max-width:820px){#shipping input,#shipping .ship-prompt{font-size:16px}#shipping button,#shipping input,#shipping .ship-tabs button{min-height:44px}}
  @container(max-width:580px){#shipping .ship-fields:has(.ship-phone){grid-template-columns:1fr}#shipping .ship-progress{gap:4px;font-size:12px}#shipping .ship-progress span{gap:4px}#shipping button,#shipping .ship-tabs button,#shipping input{min-height:44px}#shipping input{font-size:16px}#shipping .ship-tabs{width:100%}#shipping .ship-tabs button{flex:1}#shipping .ship-fields{gap:12px 8px}#shipping .ship-phone{grid-column:1/-1}#shipping h1{font-size:23px}}
  @media(prefers-reduced-motion:reduce){#shipping *{animation:none!important;transition:none!important}}
  </style><div class="ship-wrap"></div>`;
  const box=root.querySelector('.ship-wrap');
  const field=(key,label,opt='',c='')=>`<label class="${c}">${label}<input name="${key}" value="${esc(d[key])}" required ${opt}></label>`;
  const money=n=>'¥'+n.toFixed(2);
  const city=s=>s.trim().replace(/市$/,'');
  function update(){
    const rail=box.querySelector('[data-fees]');
    if(step===0){
      rail.innerHTML=`<h2>${icon('Receipt',18)} 模拟运价</h2>
        <div class="ship-route"><strong>广州</strong>${icon('ArrowRight',17)}<strong>北京</strong></div>
        <small>揽收后预计 3–5 天送达</small>
        <hr><div class="ship-fees"><div class="ship-line">按重量<b>¥2 / kg</b></div><div class="ship-line">按体积<b>¥400 / m³</b></div><div class="ship-line">最低运费<b>¥100.00</b></div></div>
        <div class="ship-muted">三项取最高值。其他线路提交后，由业务员人工报价。</div>`;return;
    }
    const yes=city(d.from)==='广州'&&city(d.to)==='北京';
    const a=Number(d.weight)*2,b=Number(d.volume)*400;
    const ready=estimate()!==null;
    const missing=!city(d.from)||!city(d.to);
    const manualQuote=!missing&&!yes;
    const line=(key,val)=>`<div class="ship-line"><span>${key}</span><b>${val}</b></div>`;
    box.querySelector('[data-fees]').innerHTML=`<h2>${icon('Receipt',18)} 运费估算</h2>
    <div class="ship-amount" ${manualQuote?'data-tone="amber"':''}>${ready?money(estimate()):manualQuote?'需人工报价':'待估算'}</div>
    <small>${ready?'参考运费 · 预计揽收后 3–5 天送达':missing?'请先填写起止城市':yes?'补齐重量与体积后自动计算':'这条线路暂无模拟运价，仍可提交'}</small>
    <hr>
    <div class="ship-line" style="gap:6px;justify-content:flex-start;font-size:16px;font-weight:600;overflow-wrap:anywhere">${esc(d.from)} ${icon('ArrowRight',17)} ${esc(d.to)}</div>
    <div class="ship-fees" style="margin-top:19px">
      ${yes?line('重量价 · ¥2/kg',a>0?money(a):'待填写')+line('体积价 · ¥400/m³',b>0?money(b):'待填写')+line('最低运费','¥100.00'):''}
    </div><hr><small>${yes?'三项取最高值。':''}审核后请确认正式运费及约定送达时间。</small>`;
  }
  const pair=(k,i)=>`<h2>${icon('MapPin',17)}${i===1?'发货信息':'收货信息'}</h2><div class="ship-fields">${field(k,'模拟联系人','pattern=".*\\S.*"')}${field('phone'+i,'模拟电话','inputmode="tel" pattern="[0-9\\-]{7,16}"','ship-phone')}${field('address'+i,'模拟地址','','ship-wide')}</div>`;
  function draw(){
    root.scrollTop=0;
    Object.assign(state,{d,mode,step});
    box.innerHTML=`<div class="ship-line"><div><h1>我要发货</h1><small>模拟演示，请勿填写真实个人信息</small></div>
    <div class="ship-tabs"><button data-act="ai" aria-pressed="${mode==='ai'}">${icon('Sparkles',15)} 智能录单</button><button data-act="manual" aria-pressed="${mode==='manual'}">手动填写</button></div></div>
    <div class="ship-progress">${['描述货物','补齐信息','核对提交'].map((name,i)=>`<span ${i===step?'aria-current="step"':i<step?'data-tone="green"':'data-tone="slate"'}><em>${i<step?icon('Check',13):i+1}</em>${name}</span>`).join('<i></i>')}</div>
    <form autocomplete="off" class="ship-grid"><div class="ship-panel">
      ${step<2?`<h2>${icon('Sparkles',17)} ${step===0?'一句话描述发货需求':'核对识别结果'}</h2>
      ${step===0?`<textarea class="ship-prompt" maxlength="160" aria-label="模拟发货描述" required>${esc(state.description)}</textarea>
      <div class="ship-line"><button type="button" data-act="restore">${icon('RotateCcw',14)} 恢复示例</button><button class="ink" data-act="sample">${state.description===example?'使用示例':'识别发货信息'} ${icon('ArrowRight',16)}</button></div>
      <div class="ship-warn" data-tone="red" role="alert" hidden></div>
      <div class="ship-muted">可修改示例中的城市、件数、货物名称和重量，也可以补上体积，如“1.5 方”。本地仅模拟识别该句式。</div>`:
      `<div class="ship-preview">${esc(d.from)} ${icon('ArrowRight',15)} ${esc(d.to)}<br>${esc(d.goods)} · ${d.count} 件 · ${d.weight} 千克</div><p>请确认这批货物的总体积</p><div class="ship-fields">${field('volume','总体积（立方米）','type="number" step="any" min="0.001" placeholder="例如 1.5"','ship-wide')}</div><div class="ship-line" style="margin-top:14px"><button type="button" data-act="fill">填入 1.5 方</button><button class="ink">核对发货信息 ${icon('ArrowRight',16)}</button></div>`}`:
      `<h2>${icon('Package',18)} 货物与线路</h2>
      <small>核对模拟资料，时间以北京时间 2026 年 12 月 20 日 12 时为准</small>
      <div class="ship-fields">${field('from','发货城市')}${field('to','收货城市')}${field('goods','货物名称')}${field('count','件数','type="number" min="1"')}${field('weight','总重量（千克）','type="number" step="any" min="0.001"')}${field('volume','总体积（立方米）','type="number" step="any" min="0.001"')}${field('expect','期望送达时间','type="datetime-local" min="2026-12-20T12:01"','ship-wide')}</div><hr>
      ${pair('sender',1)}<hr>${pair('receiver',2)}`}
    </div><div class="ship-panel ship-rail"><div data-fees aria-live="polite"></div>
    ${step===2?`<button class="ink ship-submit">确认提交模拟订单 ${icon('ArrowRight',16)}</button>`:''}</div></form>`;
    update();
  }
  root.onclick=e=>{
    const btn=e.target.closest('[data-act]'); if(!btn)return;
    const act=btn.dataset.act;
    if(act==='fill'){
      d.volume='1.5';box.querySelector('[name=volume]').value='1.5';update();return;
    }
    if(act==='sample')return;
    if(act==='restore'){state.description=example;draw();return}
    if(act==='manual'){mode='manual';step=2;}
    else if(act==='ai'){mode='ai';step=0;}
    else return;
    draw();
  };
  root.oninput=e=>{
    const el=e.target;
    if(el.classList.contains('ship-prompt')){
      state.description=el.value;
      box.querySelector('[data-act=sample]').innerHTML=(state.description===example?'使用示例':'识别发货信息')+' '+icon('ArrowRight',16);
      box.querySelector('.ship-warn').hidden=true;
      return;
    }
    if(!el.name)return;
    d[el.name]=el.value;
    el.setCustomValidity(el.value&&!el.value.trim()?'请输入有效内容':'');
    update();
  };
  root.onsubmit=e=>{
    e.preventDefault();
    if(step===0){
      const parts=state.description.replace(/\s/g,'').match(/^([\u4e00-\u9fff]{2,8})发(\d+)(?:箱|件)([\u4e00-\u9fff]{1,14})到([\u4e00-\u9fff]{2,8})[，,]?重(\d+(?:\.\d+)?)(公斤|千克|kg|吨)(?:[，,]?(?:体积)?(\d+(?:\.\d+)?)(?:方|立方米|m³))?[。.]?$/i);
      if(!parts||!(+parts[2]>0&&+parts[5]>0)||parts[7]&&!(+parts[7]>0)){
        const hint=box.querySelector('.ship-warn');hint.textContent='未能识别，请按示例句式填写或切换手动填写。';hint.hidden=false;return;
      }
      Object.assign(d,{from:parts[1],count:+parts[2],goods:parts[3],to:parts[4],weight:+parts[5]*(parts[6]==='吨'?1000:1),volume:parts[7]===undefined?'':+parts[7]});
      step=1;draw();return;
    }
    if(step===1){step=2;draw();return;}
    if(step===2){
      const record={...d,from:city(d.from),to:city(d.to),weight:+d.weight,volume:+d.volume,count:+d.count,estimate:estimate()};
      e.target.querySelector('.ship-submit').disabled=true;
      fmShipState=undefined;
      submitDemoShipment(record);
    }
  };
  draw();
}
