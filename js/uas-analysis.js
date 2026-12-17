/* Mini analisis spasial berbasis GeoJSON asli. Semua perhitungan dilakukan lokal. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const classes=['SANGAT RENDAH','RENDAH','SEDANG','TINGGI'];
const palette=['#66a545','#c5b52c','#e98a31','#d74940','#94a3b8'];
const fmt=n=>Math.round(n).toLocaleString('id-ID')+' m';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ringContains(p,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i],dx=b[0]-a[0],dy=b[1]-a[1],px=p[0]-a[0],py=p[1]-a[1];
    if(dx*dx+dy*dy>0 && Math.abs(dx*py-dy*px)<1e-12 && px*dx+py*dy>=-1e-14 && px*dx+py*dy<=dx*dx+dy*dy+1e-14)return 2;
    if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside?1:0;
}
function inPolygon(p,poly){const r=ringContains(p,poly[0]);if(!r)return false;if(r===2)return true;for(let i=1;i<poly.length;i++){const h=ringContains(p,poly[i]);if(h===2)return true;if(h===1)return false;}return true;}
const floodPolys=[];
for(const f of json_PetaRawanBanjir_1.features){
  if(!f.geometry)continue;
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const rings of polys){
    if(!rings.length||!rings[0].length)continue;
    let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;
    for(const [x,y] of rings[0]){minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);}
    floodPolys.push({rings,minx,miny,maxx,maxy,risk:String(f.properties.KELAS_FIX||'').trim().toUpperCase()});
  }
}
function riskAt(p){let risk=-1,matched=0;for(const f of floodPolys){
  if(p[0]<f.minx||p[0]>f.maxx||p[1]<f.miny||p[1]>f.maxy)continue;
  if(inPolygon(p,f.rings)){matched++;risk=Math.max(risk,classes.indexOf(f.risk));}
}return {risk:risk<0?'unknown':classes[risk],matched};}
const routes=json_SDEJALUR_TRANSJAKARTA_2.features;
function nearestTo(p){
  const R=6371008.8,k=Math.PI/180*R,kx=k*Math.cos(p[1]*Math.PI/180);
  let best={distance:Infinity,near:null,koridor:'',jurusan:''};
  for(const f of routes){if(!f.geometry)continue;const lines=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const line of lines)for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],ax=(a[0]-p[0])*kx,ay=(a[1]-p[1])*k,bx=(b[0]-p[0])*kx,by=(b[1]-p[1])*k,dx=bx-ax,dy=by-ay,d=dx*dx+dy*dy;
      const t=d?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/d)):0, x=ax+t*dx,y=ay+t*dy,dist=Math.hypot(x,y);
      if(dist<best.distance)best={distance:dist,near:[p[1]+y/k,p[0]+x/kx],koridor:f.properties.KORIDOR,jurusan:f.properties.JURUSAN};
    }
  }return best;
}
const records=json_PetaSebaranLokasiPerpustakaanDKIJakarta_4.features.map((f,i)=>{
  const p=f.geometry.coordinates;return {id:String(i),name:f.properties.nama_perpustakaan,area:f.properties.wilayah,address:f.properties.alamat,latlng:[p[1],p[0]],...riskAt(p),...nearestTo(p)};
});
const byId=new Map(records.map(r=>[r.id,r]));
window.uasAnalysisRecords=records; // audit data hasil perhitungan, dapat dibaca melalui console
const markers=new Map();
const libraryLayer=layer_PetaSebaranLokasiPerpustakaanDKIJakarta_4;
libraryLayer.eachLayer(m=>{
  const r=records.find(r=>r.name===m.feature.properties.nama_perpustakaan);
  if(!r)return;markers.set(r.id,m);
  m.bindTooltip(r.name,{direction:'top',className:'analysis-tooltip'});
  const popup=m.getPopup();
  if(popup){const original=popup.getContent();popup.setContent(original+'<hr><b>Analisis spasial</b><br>Kelas banjir: '+esc(r.risk==='unknown'?'Tidak diketahui':r.risk)+'<br>Jarak jalur: '+fmt(r.distance)+' (Koridor '+esc(r.koridor)+')');}
  m.on('click',()=>{if(!$('librarySelect').querySelector('option[value="'+r.id+'"]')) return;select(r.id,false);});
});
$('countLib').textContent=records.length;
$('countRoute').textContent=new Set(routes.map(f=>f.properties.KORIDOR)).size;
const distribution=$('distribution');
for(let i=0;i<=classes.length;i++){
 const cls=classes[i]||'unknown',n=records.filter(r=>r.risk===cls).length;
 const row=document.createElement('div');row.className='bar-row';row.innerHTML='<span>'+esc(cls==='unknown'?'Tidak diketahui':cls.charAt(0)+cls.slice(1).toLowerCase())+'</span><div class="bar-track"><div class="bar-fill" style="width:'+(n/records.length*100)+'%;background:'+palette[i]+'"></div></div><b>'+n+'</b>';distribution.append(row);
}
const analysisLayer=L.layerGroup().addTo(map);map.createPane('analysisPane');map.getPane('analysisPane').style.zIndex=450;map.getPane('analysisPane').style.pointerEvents='none';
let selected='',shown=records.slice();
function radius(){return Number($('radiusRange').value);}
function riskClass(r){return r==='TINGGI'?'risk-high':r==='SEDANG'?'risk-medium':r==='unknown'?'risk-unknown':'risk-low';}
function select(id,zoom){if(id&&!map.hasLayer(libraryLayer))map.addLayer(libraryLayer);selected=id;$('librarySelect').value=id;renderSelected();renderList();if(zoom)focus();}
function focus(){
 const r=byId.get(selected);if(!r)return;
 const pts=[r.latlng];if(r.near&&$('showNearest').checked)pts.push(r.near);
 if($('showBuffer').checked){const delta=radius()/111195;pts.push([r.latlng[0]+delta,r.latlng[1]+delta/Math.cos(r.latlng[0]*Math.PI/180)],[r.latlng[0]-delta,r.latlng[1]-delta/Math.cos(r.latlng[0]*Math.PI/180)]);}
 map.fitBounds(L.latLngBounds(pts),{padding:[65,65],maxZoom:16});
}
function renderSelected(){
 analysisLayer.clearLayers();const r=byId.get(selected);$('zoomSelection').disabled=!r;
 if(!r){$('selectedResult').textContent='Pilih lokasi dari daftar atau klik marker di peta.';return;}
 const hit=r.distance<=radius();
 $('selectedResult').innerHTML='<strong>'+esc(r.name)+'</strong><div class="metrics"><div class="metric"><small>Kerawanan banjir</small><b class="risk '+riskClass(r.risk)+'">'+esc(r.risk==='unknown'?'Tidak diketahui':r.risk)+'</b></div><div class="metric"><small>Jarak ke jalur</small><b>'+fmt(r.distance)+'</b></div></div><div style="font-size:12px"><b>Koridor '+esc(r.koridor)+'</b> · '+esc(r.jurusan)+'</div><div style="font-size:11px;margin-top:6px;color:'+(hit?'#087d76':'#a45c12')+'">'+(hit?'Jalur berada dalam':'Jalur berada di luar')+' radius '+fmt(radius())+'.</div>';
 if($('showBuffer').checked)L.circle(r.latlng,{radius:radius(),pane:'analysisPane',color:'#087d76',weight:3,fillColor:'#0dbca8',fillOpacity:.17,interactive:false}).addTo(analysisLayer);
 if($('showNearest').checked&&r.near){L.polyline([r.latlng,r.near],{pane:'analysisPane',color:'#132d49',dashArray:'7 5',weight:4,interactive:false}).addTo(analysisLayer);L.circleMarker(r.near,{pane:'analysisPane',radius:6,color:'#fff',weight:2,fillColor:'#132d49',fillOpacity:1,interactive:false}).addTo(analysisLayer);}
 L.circleMarker(r.latlng,{pane:'analysisPane',radius:14,color:'#087d76',weight:3,fillOpacity:0,interactive:false}).addTo(analysisLayer);
}
function renderList(){
 $('resultsCount').textContent=shown.length+' dari '+records.length+' lokasi • '+shown.filter(r=>r.distance<=radius()).length+' dalam ambang jarak';
 $('listResults').replaceChildren();
 if(!shown.length){$('listResults').textContent='Tidak ada lokasi yang sesuai filter.';return;}
 for(const r of shown){
   const btn=document.createElement('button');btn.className='library-item'+(selected===r.id?' active':'');btn.type='button';
   btn.innerHTML='<i class="fas fa-map-marker-alt pin"></i><span class="item-text"><b>'+esc(r.name)+'</b><small>'+esc(r.area)+' · <span class="'+riskClass(r.risk)+'">'+esc(r.risk==='unknown'?'Tidak diketahui':r.risk)+'</span></small></span><span class="dist">'+fmt(r.distance)+'</span>';btn.onclick=()=>select(r.id,true);$('listResults').append(btn);
 }
}
function updateFilter(){
 const f=$('riskFilter').value,d=$('distanceFilter').checked,s=$('sortSelect').value;
 shown=records.filter(r=>(f==='all'||r.risk===f)&&(!d||r.distance<=radius()));
 shown.sort((a,b)=>s==='name'?a.name.localeCompare(b.name):s==='risk'?(classes.indexOf(b.risk)-classes.indexOf(a.risk)||a.distance-b.distance):a.distance-b.distance);
 const valid=new Set(shown.map(r=>r.id));
 for(const [id,m] of markers){if(valid.has(id)){if(!libraryLayer.hasLayer(m))libraryLayer.addLayer(m);}else if(libraryLayer.hasLayer(m))libraryLayer.removeLayer(m);}
 $('librarySelect').replaceChildren(new Option('Pilih perpustakaan',''));
 for(const r of shown)$('librarySelect').add(new Option(r.name,r.id));
 if(!valid.has(selected))selected='';
 $('librarySelect').value=selected;
 renderList();renderSelected();
}
$('librarySelect').onchange=e=>select(e.target.value,!!e.target.value);
$('radiusRange').oninput=()=>{$('radiusValue').textContent=fmt(radius());updateFilter();};
for(const id of ['riskFilter','distanceFilter','sortSelect'])$(id).onchange=updateFilter;
for(const id of ['showBuffer','showNearest'])$(id).onchange=renderSelected;
$('zoomSelection').onclick=focus;
$('resetAnalysis').onclick=()=>{selected='';$('radiusRange').value=500;$('radiusValue').textContent='500 m';$('riskFilter').value='all';$('distanceFilter').checked=false;$('sortSelect').value='distance';$('showBuffer').checked=true;$('showNearest').checked=true;if(!map.hasLayer(libraryLayer))map.addLayer(libraryLayer);updateFilter();map.fitBounds(initialBounds);};
$('exportCsv').onclick=()=>{
 const rows=[['Nama perpustakaan','Wilayah','Lintang','Bujur','Kelas kerawanan','Jarak lurus ke jalur (m)','Koridor','Jurusan','Radius (m)','Dalam radius'],...shown.map(r=>[r.name,r.area,r.latlng[0],r.latlng[1],r.risk==='unknown'?'Tidak diketahui':r.risk,Math.round(r.distance),r.koridor,r.jurusan,radius(),r.distance<=radius()?'Ya':'Tidak'])];
 const csv='\uFEFF'+rows.map(row=>row.map(val=>'"'+String(val??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='analisis_perpustakaan_jakarta.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('panelToggle').onclick=()=>{const hidden=document.body.classList.toggle('panel-hidden');$('panelToggle').setAttribute('aria-expanded',!hidden);setTimeout(()=>map.invalidateSize(),50);};
function about(open){$('aboutDialog').classList.toggle('open',open);if(open)$('aboutClose').focus();}
$('aboutOpen').onclick=$('aboutOpen2').onclick=()=>about(true);$('aboutClose').onclick=()=>about(false);
$('aboutDialog').onclick=e=>{if(e.target===$('aboutDialog'))about(false);};document.addEventListener('keydown',e=>{if(e.key==='Escape')about(false);});
// Search stays independent from filters: reset attribute filter to ensure all points can be found.
const oldSearch=window.searchLibrary;
function runSearch(){if($('searchLibrary').value.trim()){const q=$('searchLibrary').value.trim().toLowerCase(),r=records.find(r=>r.name.toLowerCase().includes(q));if(r){$('riskFilter').value='all';$('distanceFilter').checked=false;updateFilter();select(r.id,false);}}oldSearch();}
$('searchButton').removeEventListener('click',oldSearch);$('searchButton').addEventListener('click',runSearch);
$('searchLibrary').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();runSearch();}},true);
updateFilter();
})();
