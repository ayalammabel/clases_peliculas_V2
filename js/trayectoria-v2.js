// Sección autónoma: no modifica las variables ni eventos de cartografía.
(async function () {
  const root = document.getElementById('trayectoria-v2');
  if (!root) return;
  const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct = x => Number(x).toLocaleString('es-CO',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
  let data, moment, dim, sub, page=0;
  try {
    const response=await fetch('data/docentes-trayectoria-v2.json');
    if (!response.ok) throw Error(response.status);
    data=await response.json();
  } catch(e) {root.textContent='No fue posible cargar el mapa de trayectoria.';return;}
  moment=data.componentes[0];
  function bars(rows, key, label, value, selected, color) {
    return rows.map(r=>{
      const p=Math.round(r[value]*10)/10, q=Math.round((100-p)*10)/10;
      return '<button type="button" class="tv2-bar-row '+(selected===r[key]?'active':'')+'" data-code="'+esc(r[key])+'" aria-pressed="'+(selected===r[key])+'"><span>'+esc(r[label])+'</span><span class="tv2-track"><span style="width:'+p+'%;background:'+color+'">'+(p>=18?pct(p):'')+'</span><span style="width:'+q+'%;background:#e3dfe7;color:#423b4b">'+(q>=18?pct(q):'')+'</span></span><small>'+pct(p)+' / '+pct(q)+'</small></button>';
    }).join('');
  }
  function render() {
    const aportes=data.aportes.filter(x=>x.componente===moment);
    const ds=data.resultados_dimensiones.filter(x=>x.componente===moment&&x.frecuencia>0).sort((a,b)=>b.frecuencia-a.frecuencia);
    if(!ds.some(x=>x.id_dimension===dim)){dim=ds[0]?.id_dimension;sub=null;page=0;}
    const ss=data.resultados_subdimensiones.filter(x=>x.componente===moment&&x.id_dimension===dim&&x.frecuencia>0).sort((a,b)=>b.frecuencia-a.frecuencia);
    const quotes=aportes.filter(x=>x.dimensiones.includes(dim)&&(!sub||x.subdimensiones.includes(sub)));
    const title=data.dimensiones.find(x=>x.id===dim)?.nombre||'';
    const subtitle=data.subdimensiones.find(x=>x.id===sub)?.nombre;
    const cards=[[new Set(aportes.flatMap(x=>x.docentes)).size,'Docentes participantes'],[new Set(aportes.map(x=>x.grupo)).size,'Grupos'],[aportes.length,'Aportes colectivos'],[data.dimensiones.length,'Dimensiones'],[data.subdimensiones.length,'Subdimensiones']];
    root.innerHTML='<h2>Mapa de trayectoria</h2><p>Experiencias y propuestas colectivas de docentes.</p><div class="tv2-nav" aria-label="Componentes">'+data.componentes.map(m=>'<button type="button" aria-pressed="'+(m===moment)+'" class="'+(m===moment?'active':'')+'" data-moment="'+esc(m)+'">'+esc(m)+'</button>').join('')+'</div><div class="tv2-kpis">'+cards.map(([n,l])=>'<div><strong>'+n+'</strong><span>'+l+'</span></div>').join('')+'</div><h3>'+esc(moment)+'</h3><div class="tv2-grid"><section><h3>Dimensiones</h3><p class="tv2-legend">● Identificada · <span>No identificada</span></p><div id="tv2-dims">'+bars(ds,'id_dimension','dimension','porcentaje',dim,'#765297')+'</div><p class="tv2-note">Aportes asociados a cada dimensión ÷ total de aportes del componente.</p></section><section><h3>Subdimensiones</h3><p><strong>'+esc(title)+'</strong></p><p class="tv2-legend">● Identificada · <span>No identificada</span></p><div id="tv2-subs">'+bars(ss,'id_subdimension','subdimension','porcentaje_dentro_dimension',sub,'#edca56')+'</div><p class="tv2-note">Aportes asociados a cada subdimensión ÷ total de aportes de la dimensión.</p></section></div><section class="tv2-test"><h3>Testimonios de docentes</h3><p>'+esc(title+(subtitle?' · '+subtitle:''))+'</p>'+(sub?'<button id="tv2-reset">Ver toda la dimensión</button>':'')+'<div class="tv2-quotes">'+quotes.slice(page*3,page*3+3).map(q=>'<blockquote><b>“</b><p>'+esc(q.texto)+'</p></blockquote>').join('')+'</div>'+(quotes.length?'<div class="tv2-pager"><button id="tv2-prev" '+(page===0?'disabled':'')+'>←</button> '+(page*3+1)+'–'+Math.min(page*3+3,quotes.length)+' de '+quotes.length+' <button id="tv2-next" '+((page+1)*3>=quotes.length?'disabled':'')+'>→</button></div>':'<p>No hay testimonios asociados.</p>')+'</section>';
    root.querySelectorAll('[data-moment]').forEach(b=>b.onclick=()=>{moment=b.dataset.moment;dim=null;sub=null;page=0;render();});
    root.querySelectorAll('#tv2-dims button').forEach(b=>b.onclick=()=>{dim=b.dataset.code;sub=null;page=0;render();});
    root.querySelectorAll('#tv2-subs button').forEach(b=>b.onclick=()=>{sub=b.dataset.code;page=0;render();});
    root.querySelector('#tv2-reset')?.addEventListener('click',()=>{sub=null;page=0;render();});
    root.querySelector('#tv2-prev')?.addEventListener('click',()=>{page--;render();});
    root.querySelector('#tv2-next')?.addEventListener('click',()=>{page++;render();});
  }
  render();
})();
