'use strict';
(()=>{
  const form=document.getElementById('demo-form'), button=document.getElementById('demo-submit');
  const status=document.getElementById('demo-status'), charts=document.getElementById('demo-charts');
  const result=document.getElementById('demo-result'), slider=document.getElementById('demo-time');
  const keys=['p0','v0','a0','pf','vf','af','vmax','amax','jmax'];
  const presets={rest:[0,0,0,10,0,0,3,2,4],moving:[0,-2.2,2.5,-2,-.5,0,5,3,3],reverse:[5,0,0,-3,0,0,4,2,5]};
  let worker,ready=false,busy=false,request=0,timer,latest,submitted,dirty=false,download;
  function say(message,error=false){status.textContent=message;status.classList.toggle('error',error);}
  function controls(){button.disabled=!ready||busy;button.textContent=busy?'正在生成…':ready?'生成单轴轨迹':'加载规划引擎…';}
  function boot(){
    ready=false;busy=false;controls();
    if(worker)worker.terminate();
    if(!window.Worker||!window.WebAssembly){say('当前浏览器不支持在线规划，请使用新版 Chrome、Edge、Firefox 或 Safari。',true);return;}
    worker=new Worker('assets/demo/ospva-worker.js');
    const loadTimer=setTimeout(()=>{if(!ready){say('引擎加载较慢，请检查网络后刷新页面。',true);}},20000);
    worker.onerror=()=>{clearTimeout(loadTimer);clearTimeout(timer);ready=false;busy=false;controls();say('规划引擎加载失败，请刷新页面重试。',true);};
    worker.onmessage=event=>{
      const msg=event.data;
      if(msg.type==='ready'){clearTimeout(loadTimer);ready=true;controls();say('引擎已就绪，输入条件后点击生成。');if(!latest&&!dirty)solve();return;}
      if(msg.type==='load-error'){clearTimeout(loadTimer);say(msg.message,true);return;}
      if(msg.id!==request)return;
      clearTimeout(timer);busy=false;controls();
      if(msg.type==='error'){say(msg.message,true);result.hidden=true;latest=null;return;}
      if(msg.type!=='result')return;
      latest={duration:msg.data[0],errors:Array.from(msg.data.slice(1,4)),rows:[],values:submitted.slice()};
      for(let n=0;n<msg.count;n++)latest.rows.push(Array.from(msg.data.slice(4+n*5,9+n*5)));
      result.hidden=false;dirty=keys.some((key,i)=>form.elements[key].valueAsNumber!==submitted[i]);result.classList.toggle('stale',dirty);
      document.getElementById('demo-duration').textContent=fmt(latest.duration)+' s';
      document.getElementById('demo-endpoint').textContent=Math.max(...latest.errors).toExponential(2);
      document.getElementById('demo-summary').textContent=`p: ${fmt(submitted[0])} → ${fmt(submitted[3])} · v: ${fmt(submitted[1])} → ${fmt(submitted[4])} · a: ${fmt(submitted[2])} → ${fmt(submitted[5])}`;
      slider.max=latest.rows.length-1;slider.value=0;draw();sample();
      say(dirty?'输入已更改，下方显示本次提交的结果；点击生成可更新。':latest.duration===0?'起终状态一致，返回零时长轨迹。':'轨迹已生成，终点与连续运动约束校验通过。');
      if(download)URL.revokeObjectURL(download);
      const csv='t,p,v,a,j\n'+latest.rows.map(r=>r.join(',')).join('\n')+'\n';
      download=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
      document.getElementById('demo-csv').href=download;
    };
  }
  function fmt(n){return Number(n.toPrecision(7)).toString();}
  function read(){
    if(!form.reportValidity())return null;
    const values=keys.map(key=>form.elements[key].valueAsNumber);
    if(!values.every(Number.isFinite)){say('请填写完整的有限数值。',true);return null;}
    for(const k of [1,4])if(Math.abs(values[k])>values[6]){say('起始与终止速度的绝对值不能超过最大速度。',true);return null;}
    for(const k of [2,5])if(Math.abs(values[k])>values[7]){say('起始与终止加速度的绝对值不能超过最大加速度。',true);return null;}
    return values;
  }
  function solve(){
    if(!ready||busy)return;
    const values=read();if(!values)return;
    submitted=values;busy=true;controls();say('正在计算单轴轨迹…');
    const id=++request;worker.postMessage({id,values});
    timer=setTimeout(()=>{request++;worker.terminate();latest=null;result.hidden=true;dirty=true;boot();say('本次规划超时，请调整输入后重试。',true);},8000);
  }
  function draw(){
    if(!latest||result.hidden)return;
    const W=Math.max(280,charts.clientWidth),H=205,L=54,R=22,U=30,B=34;
    const x=t=>L+t/(latest.duration||1)*(W-L-R),limit=[null,latest.values[6],latest.values[7]];
    charts.innerHTML=['位置 p','速度 v','加速度 a'].map((label,k)=>{
      const vals=latest.rows.map(r=>r[k+1]);
      if(limit[k]!==null)vals.push(-limit[k],limit[k]);
      let lo=Math.min(...vals),hi=Math.max(...vals);const pad=(hi-lo||Math.max(1,Math.abs(hi)))*.13;lo-=pad;hi+=pad;
      const y=v=>U+(hi-v)/(hi-lo)*(H-U-B);
      let grid='';
      for(let i=0;i<=4;i++){const val=lo+(hi-lo)*i/4,Y=y(val);grid+=`<path d="M${L} ${Y}H${W-R}" stroke="#2b3b47"/><text x="${L-8}" y="${Y+5}" text-anchor="end" fill="#a8bac5" font-size="14">${Math.abs(val)>=10000?val.toExponential(0):Number(val.toPrecision(3))}</text>`;}
      for(let i=0;i<=4;i++){const t=latest.duration*i/4;grid+=`<text x="${latest.duration===0?L+i*(W-L-R)/4:x(t)}" y="${H-8}" text-anchor="middle" fill="#a8bac5" font-size="14">${Number(t.toPrecision(3))}</text>`;}
      const bounds=limit[k]===null?'':[-limit[k],limit[k]].map(v=>`<path d="M${L} ${y(v)}H${W-R}" stroke="#7396b0" stroke-dasharray="5 5"/>`).join('');
      const d=latest.rows.map((r,i)=>`${i?'L':'M'}${x(r[0]).toFixed(3)} ${y(r[k+1]).toFixed(3)}`).join(' ');
      const color=['#c4f36a','#68cbb0','#86a5d6'][k];
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="实时生成的单轴${label}曲线，横轴时间单位为秒"><text x="${L}" y="19" fill="#f0f5f5" font-size="16">${label}</text><text x="${W-R}" y="19" text-anchor="end" fill="#a8bac5" font-size="14">时间 / s</text>${grid}${bounds}<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5"/><circle cx="${x(latest.duration)}" cy="${y(latest.rows.at(-1)[k+1])}" r="3" fill="${color}"/><line class="demo-cursor" y1="${U}" y2="${H-B}" stroke="#f0f5f5" stroke-dasharray="3 4"/></svg>`;
    }).join('');sample();
  }
  function sample(){
    if(!latest)return;
    const row=latest.rows[Number(slider.value)];
    document.getElementById('demo-time-label').textContent=`t = ${fmt(row[0])} s`;
    ['p','v','a'].forEach((key,k)=>document.getElementById('demo-value-'+key).textContent=fmt(row[k+1]));
    const W=Math.max(280,charts.clientWidth),X=54+row[0]/(latest.duration||1)*(W-54-22);
    charts.querySelectorAll('.demo-cursor').forEach(line=>{line.setAttribute('x1',X);line.setAttribute('x2',X);});
  }
  form.addEventListener('submit',e=>{e.preventDefault();solve();});
  form.addEventListener('input',()=>{dirty=true;if(latest){result.classList.add('stale');say('输入已更改，下方保留上次结果；点击生成可更新。');}});
  document.querySelectorAll('[data-demo-preset]').forEach(b=>b.addEventListener('click',()=>{
    if(busy)return;
    presets[b.dataset.demoPreset].forEach((v,i)=>form.elements[keys[i]].value=v);
    dirty=true;if(ready)solve();
  }));
  slider.addEventListener('input',sample);
  let width=0;new ResizeObserver(()=>{if(charts.clientWidth!==width){width=charts.clientWidth;draw();}}).observe(charts);
  boot();
})();
