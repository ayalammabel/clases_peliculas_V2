(async function(){
 const root=document.getElementById('trayectoria-v2');
 if(!root)return;
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pct=x=>Number(x).toLocaleString('es-CO',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
 let data, moment, dim, sub, page=0, charts=[], pending=[];
 try{const r=await fetch('data/docentes-trayectoria-v2.json');if(!r.ok)throw Error(r.status);data=await r.json();}
 catch(e){root.textContent='No fue posible cargar el mapa de trayectoria.';return;}
 moment=data.componentes[0];
 function nav(){return '<div class="tv2-nav">'+[['Trayectoria de la experiencia',data.componentes.slice(0,6),0],['Proyecciones de la experiencia',data.componentes.slice(6),6]].map(([title,items,offset])=>'<div class="tv2-nav-group"><p>'+title+'</p><div class="tv2-steps" style="--steps:'+items.length+'">'+items.map((m,i)=>'<button type="button" class="tv2-step '+(m===moment?'active':'')+'" aria-pressed="'+(m===moment)+'" data-moment="'+esc(m)+'"><i></i><small>'+String(offset+i+1).padStart(2,'0')+'</small><span>'+esc(m)+'</span></button>').join('')+'</div></div>').join('')+'</div>';}
 function legend(color){return '<div class="tv2-legend"><span><i style="background:'+color+'"></i>Identificada</span><span><i style="background:#e3dfe7"></i>No identificada</span></div>';}
 function chart(id,rows,key,label,value,selected,color,select){
   const el=root.querySelector('#'+id);
   if(!rows.length){el.textContent='No hay categorías identificadas.';return;}
   
   el.style.height=Math.max(175,rows.length*72+55)+'px';
   const names=rows.map(r=>r[label]), vals=rows.map(r=>Math.round(r[value]*10)/10);
   let ch;
   try {
   ch=echarts.init(el);
   const short=v=>v<18;
   ch.setOption({animation:false,grid:{left:'41%',right:'9%',top:12,bottom:38},
     tooltip:{trigger:'axis',axisPointer:{type:'shadow'},confine:true,formatter:ps=>{const i=ps?.[0]?.dataIndex;if(!rows[i])return '';return '<strong>'+esc(names[i])+'</strong><br>Identificada: '+pct(vals[i])+' ('+rows[i].frecuencia+' aportes)<br>No identificada: '+pct(100-vals[i]);}},
     xAxis:{type:'value',min:0,max:100,interval:25,axisLabel:{formatter:'{value}%',color:'#777'},splitLine:{lineStyle:{type:'dashed',color:'#dedbe3'}}},
     yAxis:{type:'category',inverse:true,data:names,axisTick:{show:false},axisLine:{show:false},triggerEvent:true,axisLabel:{interval:0,width:Math.max(75,el.clientWidth*.36),overflow:'break',fontSize:12,color:'#514959',formatter:n=>rows[names.indexOf(n)]?.[key]===selected?'{sel|'+n+'}':n,rich:{sel:{color:'#503477',fontWeight:'bold',backgroundColor:'#eee8f5',padding:4,width:Math.max(65,el.clientWidth*.34),overflow:'break'}}}},
     series:[
       {name:'Identificada',type:'bar',stack:'total',barMaxWidth:32,data:vals.map((v,i)=>({value:v,itemStyle:{color:rows[i][key]===selected?(color==='#edca56'?'#d5aa31':'#503477'):color},label:{position:short(v)?'right':'inside',color:short(v)?'#503477':color==='#edca56'?'#463700':'#fff'}})),label:{show:true,formatter:p=>pct(p.value),fontSize:12,fontWeight:'bold'}},
       {name:'No identificada',type:'bar',stack:'total',barMaxWidth:32,itemStyle:{color:'#e3dfe7'},data:vals.map(v=>({value:Math.round((100-v)*10)/10,label:{position:short(100-v)?'right':'inside'}})),label:{show:true,formatter:p=>pct(p.value),fontSize:12,color:'#423b4b'}}
     ]});
   ch.on('click',p=>{const i=p.componentType==='yAxis'?names.indexOf(p.value):p.dataIndex;if(rows[i])select(rows[i][key]);});
   charts.push(ch);
   } catch(error) {
     console.warn('ECharts trayectoria:',error);
     try { ch?.dispose(); } catch (_) {}
     el.innerHTML='';
     el.style.height='auto';
     const w=620, left=245, plot=340, h=rows.length*72+42;
     const svg='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="Gráfico de porcentajes" style="display:block">'+[0,25,50,75,100].map(v=>'<line x1="'+(left+plot*v/100)+'" y1="4" x2="'+(left+plot*v/100)+'" y2="'+(h-30)+'" stroke="#dedbe3" stroke-dasharray="4 3"/><text x="'+(left+plot*v/100)+'" y="'+(h-9)+'" text-anchor="middle" font-size="12" fill="#777">'+v+'%</text>').join('')+rows.map((r,i)=>{
       const v=vals[i], y=i*72+12, active=r[key]===selected;
       const lines=[];let line='';
       for(const word of names[i].split(' ')){if(line && (line+' '+word).length>34){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);
       return '<g tabindex="0" role="button" aria-label="'+esc(names[i]+' '+pct(v))+'" data-chart-index="'+i+'" style="cursor:pointer">'+(active?'<rect x="0" y="'+(y-4)+'" width="236" height="62" rx="5" fill="#eee8f5"/>':'')+'<text x="230" y="'+(y+16-(lines.length-1)*7)+'" text-anchor="end" font-size="12" fill="#503477" font-weight="'+(active?'bold':'normal')+'">'+lines.map((l,j)=>'<tspan x="230" dy="'+(j?15:0)+'">'+esc(l)+'</tspan>').join('')+'</text><rect x="'+left+'" y="'+y+'" width="'+plot+'" height="30" fill="#e3dfe7"/><rect x="'+left+'" y="'+y+'" width="'+(plot*v/100)+'" height="30" fill="'+(active?(color==='#edca56'?'#d5aa31':'#503477'):color)+'"/><text x="'+(left+plot*(v<18?v/100+.015:v/200))+'" y="'+(y+20)+'" text-anchor="'+(v<18?'start':'middle')+'" font-size="12" font-weight="bold" fill="'+(v<18||color==='#edca56'?'#503477':'white')+'">'+pct(v)+'</text><text x="'+(v>82?left+plot:left+plot*(100+v)/200)+'" y="'+(v>82?y+46:y+20)+'" text-anchor="'+(v>82?'end':'middle')+'" font-s
     }).join('')+'</svg>';
     el.innerHTML=svg;
     el.querySelectorAll('[data-chart-index]').forEach(g=>{const activate=()=>select(rows[Number(g.dataset.chartIndex)][key]);g.addEventListener('click',activate);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}});});
   }
 }
 function showCharts(){if(!root.clientWidth)return; if(pending.length){const work=pending;pending=[];work.forEach(fn=>{try{fn();}catch(e){console.error('Gráfico trayectoria:',e);}});}else charts.forEach(c=>c.resize());}
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(showCharts);observer.observe(root);}
 window.addEventListener('resize',showCharts);
 function render(){
   charts.forEach(c=>c.dispose());charts=[];pending=[];
   const a=data.aportes.filter(x=>x.componente===moment);
   const ds=data.resultados_dimensiones.filter(x=>x.componente===moment&&x.frecuencia>0).sort((a,b)=>b.frecuencia-a.frecuencia);
   if(!ds.some(x=>x.id_dimension===dim)){dim=ds[0]?.id_dimension;sub=null;page=0;}
   const ss=data.resultados_subdimensiones.filter(x=>x.componente===moment&&x.id_dimension===dim&&x.frecuencia>0).sort((a,b)=>b.frecuencia-a.frecuencia);
   const quotes=a.filter(x=>x.dimensiones.includes(dim)&&(!sub||x.subdimensiones.includes(sub)));
   const title=data.dimensiones.find(x=>x.id===dim)?.nombre||'', subtitle=data.subdimensiones.find(x=>x.id===sub)?.nombre;
   const cards=[[new Set(a.flatMap(x=>x.docentes)).size,'Docentes participantes'],[new Set(a.map(x=>x.grupo)).size,'Grupos'],[a.length,'Aportes colectivos'],[data.dimensiones.length,'Dimensiones'],[data.subdimensiones.length,'Subdimensiones']];
   root.innerHTML=nav()+'<div class="tv2-kpis">'+cards.map(([n,l])=>'<div><strong>'+n+'</strong><span>'+l+'</span></div>').join('')+'</div><h3>'+esc(moment)+'</h3><h2 class="tv2-results">Resultados por componente</h2><p class="tv2-note">Selecciona una dimensión o subdimensión para explorar los testimonios asociados.</p><div class="tv2-grid"><section><h3>Dimensiones</h3>'+legend('#765297')+'<div id="tv2-dims" class="tv2-chart"></div><p class="tv2-note">Aportes asociados a cada dimensión ÷ total de aportes del componente.</p></section><section><h3>Subdimensiones</h3><p><strong>'+esc(title)+'</strong></p>'+legend('#edca56')+'<div id="tv2-subs" class="tv2-chart"></div><p class="tv2-note">Aportes asociados a cada subdimensión ÷ total de aportes de la dimensión.</p></section></div><section class="tv2-test"><h3>Testimonios de docentes</h3><p>'+esc(title+(subtitle?' · '+subtitle:''))+'</p>'+(sub?'<button id="tv2-reset">Ver toda la dimensión</button>':'')+'<div class="tv2-quotes">'+quotes.slice
   root.querySelectorAll('[data-moment]').forEach(b=>b.onclick=()=>{moment=b.dataset.moment;dim=null;sub=null;page=0;render();});
   pending=[()=>chart('tv2-dims',ds,'id_dimension','dimension','porcentaje',dim,'#765297',code=>{dim=code;sub=null;page=0;render();}),()=>chart('tv2-subs',ss,'id_subdimension','subdimension','porcentaje_dentro_dimension',sub,'#edca56',code=>{sub=code;page=0;render();})];
   root.querySelector('#tv2-reset')?.addEventListener('click',()=>{sub=null;page=0;render();});
   root.querySelector('#tv2-prev')?.addEventListener('click',()=>{page--;render();});
   root.querySelector('#tv2-next')?.addEventListener('click',()=>{page++;render();});
   showCharts();
 }
 render();
})();
