const K=[['e','Unit Responding'],['f','Charge List'],['g','Narrative'],['h','Processed Suspect'],['cr','Criminals'],['j','Evidence/Photo']];
const $=id=>document.getElementById(id),PAGE=100;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let SES=(()=>{try{const s=JSON.parse(localStorage.getItem('mdtT')||'null');return s&&s.exp>Date.now()?s:null}catch(e){return null}})();const G=!SES,CK=G?'mdtG':'mdtC';
function logout(expired){['mdtT','mdtC'].forEach(k=>localStorage.removeItem(k));sessionStorage.removeItem('mdtGuest');location.href='login.html'+(expired?'?e=1':'')}
document.body.classList.toggle('guest',G);
let rows=[],byId=new Map(),agg=[],lim=PAGE,editRow=null,ver=0,rev=0,shown=0,pending=0,chain=Promise.resolve(),ds=['tot',-1],sel=new Set(),fk='',fl=[],ck='',ns='',raf=0;
const stamp=r=>{r._k=dk(r.d);r._n=(r.n||'').toLowerCase()};
const prep=L=>{byId=new Map();L.forEach(r=>{stamp(r);byId.set(r.id,r)});return L};
const refresh=()=>{raf||(raf=requestAnimationFrame(()=>{raf=0;refreshNow()}))};
$('fm').innerHTML='<option value="">Semua kelengkapan</option>'+K.map(([k,l])=>`<option value="${k}">Belum: ${l}</option>`).join('');
$('cks').innerHTML=K.map(([k,l])=>`<label><input type="checkbox" id="k_${k}">${l}</label>`).join('');
$('th').onclick=()=>{const r=document.documentElement,d=matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=(r.dataset.theme||(d?'dark':'light'))==='dark'?'light':'dark'};
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const toast=(m,act)=>{const t=$('toast');(document.querySelector('dialog[open]')||document.body).append(t);t.textContent=m;if(act){const b=document.createElement('button');b.textContent='↩ Urungkan';b.style.cssText='margin-left:12px;padding:3px 10px';b.onclick=()=>{t.hidden=true;act()};t.append(b)}t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,act?7000:3000)};
const auto=o=>K.every(([k])=>o[k])?'Approved':'Incomplete';
const fd=d=>ISO.test(d)?new Date(d+'T00:00').toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'}):d;
async function api(b){
  const r=await fetch('/.netlify/functions/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...b,tok:SES&&SES.t})});
  const t=await r.text();let j;try{j=JSON.parse(t)}catch(e){throw new Error('Backend tidak berjalan (deploy harus lewat GitHub/CLI, bukan drag-drop). Respon: '+t.replace(/<[^>]*>/g,' ').slice(0,120))}
  if(j.error){const e=new Error(j.error);e.auth=j.code==='auth';throw e}return j}
function enqueue(f){pending++;$('st').textContent='Menyimpan…';chain=chain.then(f).catch(async e=>{if(e.auth){alert(e.message);logout(true);return}alert(e.message);await load(true)}).finally(()=>{if(!--pending)$('st').textContent='● Tersimpan · '+rows.length+' record'})}
const stat=()=>$('st').textContent='● Terhubung · '+rows.length+' record · '+new Date().toLocaleTimeString('id-ID');
async function load(force){
  try{const j=await api({action:'list',v:force?0:ver});if(j.same){stat();return}
    try{localStorage.setItem(CK,JSON.stringify({v:j.v,rows:j.rows}))}catch(e){}
    ver=j.v;rows=prep(j.rows);stat();refreshNow()}
  catch(e){if(e.auth){logout(true);return}$('st').textContent='Gagal: '+e.message}}
$('rf').onclick=()=>load(true);
// --- data turunan (dihitung sekali per perubahan data) ---
function refreshNow(){rev++;
 const n=rows.length,K0=K.map(()=>0),cc={},dm={},td=dk(today());let ap=0,inc=0,tdc=0,nb=0;
 for(const r of rows){
  K.forEach(([k],x)=>{if(r[k])K0[x]++});
  const c=r.c||'—',z=cc[c]||(cc[c]=[0,0]);z[0]++;
  if(r.s==='Approved'){ap++;z[1]++}else if(r.s==='Incomplete')inc++;
  if(r._k===td)tdc++;if(!ISO.test(r.d))nb++;
  const key=r._n.trim().replace(/\s+/g,' ');if(!key)continue;
  const a=dm[key]||(dm[key]={key,name:key.replace(/(^|\s)\S/g,m=>m.toUpperCase()),tot:0,ap:0,inc:0,pe:0});
  a.tot++;if(r.s==='Approved')a.ap++;else if(r.s==='Incomplete')a.inc++;else a.pe++}
 const cs=Object.keys(cc).filter(x=>x!=='—').sort(),sg=cs.join('\n');
 if(sg!==ck){ck=sg;const v=$('fc').value;$('fc').innerHTML='<option value="">Semua checker</option>'+cs.map(x=>`<option>${esc(x)}</option>`).join('');$('fc').value=v;$('cl').innerHTML=cs.map(x=>`<option value="${esc(x)}">`).join('')}
 $('stats').innerHTML=[['Total MDT',n],['Approved',ap],['Incomplete',inc],['Pending/Lainnya',n-ap-inc],['Approval rate',n?Math.round(ap/n*100)+'%':'–'],['Diinput hari ini',tdc]].map(([a,b])=>`<div class="card stat"><b>${b}</b><span>${a}</span></div>`).join('');
 $('cols').innerHTML=K.map(([k,l],x)=>{const p=n?Math.round(K0[x]/n*100):0;return`<div class="bar"><span style="width:130px">${l}</span><div class="t"><i style="width:${p}%"></i></div><span>${p}%</span></div>`}).join('');
 const mx=Math.max(1,...Object.values(cc).map(v=>v[0]));
 $('chk').innerHTML=Object.entries(cc).sort((a,b)=>b[1][0]-a[1][0]).map(([c,v])=>`<div class="bar"><span style="width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c)}</span><div class="t"><i style="width:${v[0]/mx*100}%"></i></div><span>${v[1]}/${v[0]}</span></div>`).join('');
 agg=Object.values(dm);agg.forEach(a=>a.rate=a.ap/a.tot);
 const s2=agg.map(a=>a.name).join('|');if(s2!==ns){ns=s2;$('nl').innerHTML=agg.map(a=>`<option value="${esc(a.name)}">`).join('')}
 $('fx').hidden=!nb;$('fxn').textContent=nb;drawRecap();drawRows()}
const qv=()=>$('q').value.trim().toLowerCase().replace(/\s+/g,' ');
function drawRecap(){const q=qv();let L=agg.filter(a=>!q||/^\d+$/.test(q)||a.key.includes(q));const[f,d]=ds;
 L.sort((a,b)=>f==='name'?-d*a.name.localeCompare(b.name):d*((a[f]-b[f])||(b.tot-a.tot)));
 const T=L.reduce((s,a)=>(s[0]+=a.tot,s[1]+=a.ap,s[2]+=a.inc+a.pe,s),[0,0,0]);
 $('dsum').textContent=`${q?'Hasil “'+$('q').value.trim()+'”':'Semua'}: ${L.length} deputy · ${T[0]} MDT · ✅ ${T[1]} selesai · ❌ ${T[2]} belum`;
 $('dtb').innerHTML=L.slice(0,300).map(a=>{const p=Math.round(a.rate*100);return`<tr class="cl" data-n="${esc(a.name)}"><td class="l"><b>${esc(a.name)}</b></td><td>${a.tot}</td><td style="color:var(--ok)"><b>${a.ap}</b></td><td style="color:var(--bad)"><b>${a.inc}</b></td><td>${a.pe}</td><td><span class="mini"><i style="width:${p}%"></i></span> ${p}%</td></tr>`}).join('')||'<tr><td colspan="6" class="empty">Deputy tidak ditemukan</td></tr>'}
// --- urutan tanggal: terbaru→terlama (desc) atau terlama→terbaru (asc) ---
const MON={jan:0,feb:1,mar:2,apr:3,mei:4,may:4,jun:5,jul:6,agu:7,aug:7,sep:8,okt:9,oct:9,nov:10,des:11,dec:11},ISO=/^\d{4}-\d\d-\d\d$/;
// y = tahun cadangan untuk tanggal tanpa tahun ("7 Des", "07/12"); tanpa y -> null (tidak ditebak)
function dk(d,y){d=String(d||'').trim();let m;
 if(m=d.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return Date.UTC(+m[1],m[2]-1,+m[3]);
 if(m=d.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/)){let a=+m[1],b=+m[2],yy=+m[3];if(yy<100)yy+=2000;if(b>12&&a<=12)[a,b]=[b,a];return Date.UTC(yy,b-1,a)}
 if(m=d.match(/^(\d{1,2})[\s\/.-]+([a-z]{3,})\.?(?:[\s,\/.-]+(\d{2,4}))?$/i)){const mo=MON[m[2].slice(0,3).toLowerCase()];if(mo!=null){let yy=m[3]?+m[3]:y;if(yy==null)return null;if(yy<100)yy+=2000;return Date.UTC(yy,mo,+m[1])}}
 if(m=d.match(/^(\d{1,2})[\/.-](\d{1,2})$/))return y==null?null:Date.UTC(y,m[2]-1,+m[1]);
 if(/\d{4}/.test(d)){const t=Date.parse(d);return isNaN(t)?null:t}return null}
const iso=k=>new Date(k).toISOString().slice(0,10),normD=v=>{v=String(v||'').trim();const k=dk(v);return k==null?v:iso(k)};
function srt(L){const s=$('so').value==='asc'?1:-1;
 return L.slice().sort((x,y)=>{const a=x._k,b=y._k;return a==null&&b==null?s*(x.id-y.id):a==null?1:b==null?-1:s*((a-b)||(x.id-y.id))})}
$('so').value=localStorage.getItem('mdtSort')==='asc'?'asc':'desc';
function filt(){const q=qv(),s=$('fs').value,c=$('fc').value,t=$('ft').value,m=$('fm').value,a=$('df').value?dk($('df').value):null,b=$('dt2').value?dk($('dt2').value):null,key=[rev,s,c,t,q,m,a,b,$('so').value].join('|');
 if(key===fk)return fl;fk=key;
 return fl=srt(rows.filter(r=>(!s||r.s===s)&&(!c||r.c===c)&&(!t||r.t===t)&&(!q||r._n.includes(q)||(!G&&String(r.i??'').toLowerCase().includes(q)))&&(!m||!r[m])&&(a==null||(r._k!=null&&r._k>=a))&&(b==null||(r._k!=null&&r._k<=b))))}
const rowH=r=>`<tr data-id="${r.id}"${r.ts?` title="Diubah: ${esc(new Date(r.ts).toLocaleString('id-ID'))}${r.by?' oleh '+esc(r.by):''}"`:''}><td class="ed"><input type="checkbox" data-sel ${sel.has(r.id)?'checked':''}></td><td${r._k==null?' title="Tanggal belum memuat tahun — klik 🛠 Perbaiki tanggal"':''}>${esc(fd(r.d))}${r._k==null&&r.d?' ⚠️':''}</td><td>${esc(r.i)}</td><td><span class="ty ${r.t==='MDT'?'MDT':''}">${esc(r.t)}</span></td><td class="l"><b>${esc(r.n)}</b></td>${K.map(([k])=>`<td><input type="checkbox" data-k="${k}" ${r[k]?'checked':''} ${G?'disabled':''}></td>`).join('')}<td><span class="pill ${esc(r.s)}">${esc(r.s)}</span></td><td>${esc(r.c)}</td><td class="note ed">${esc(r.no)}</td><td class="ed" style="white-space:nowrap"><button class="g" data-a="e">✏️</button> <button class="g" data-a="x">🗑</button></td></tr>`;
function drawRows(app){const f=filt(),to=Math.min(lim,f.length),h=f.slice(app?shown:0,to).map(rowH).join('');$('sa').textContent=$('so').value==='asc'?'▲':'▼';
 if(app)$('tb').insertAdjacentHTML('beforeend',h);else $('tb').innerHTML=h;shown=to;
 $('em').hidden=f.length>0;$('mr').hidden=f.length<=lim;$('mb').textContent=`Tampilkan lebih banyak (${Math.max(0,f.length-lim)} lagi)`;bulk()}
function bulk(){sel.forEach(id=>byId.has(id)||sel.delete(id));const n=sel.size;$('bb').hidden=!n;$('bn').textContent=n;$('sall').checked=n>0&&n>=filt().length}
function del(L){const S=new Set(L.map(r=>r.id));rows=rows.filter(r=>!S.has(r.id));S.forEach(id=>{byId.delete(id);sel.delete(id)});refresh();
 enqueue(()=>api({action:'delete',ids:[...S]}));
 toast(`🗑 ${L.length} MDT dihapus`,()=>{L.forEach(r=>{rows.push(r);byId.set(r.id,r)});refresh();enqueue(()=>api({action:'restore',rows:L.map(({_k,_n,...r})=>r)}))})}

$('mb').onclick=()=>{lim+=PAGE;drawRows(1)};
new IntersectionObserver(e=>{if(e[0].isIntersecting&&!$('mr').hidden){lim+=PAGE;drawRows(1)}},{rootMargin:'500px'}).observe($('mr'));
// --- interaksi: update lokal langsung (tanpa menunggu server) ---
$('tb').onclick=e=>{if(G)return;const tr=e.target.closest('tr');if(!tr)return;const r=byId.get(+tr.dataset.id);if(!r)return;const d=e.target.dataset;
 if('sel' in d){e.target.checked?sel.add(r.id):sel.delete(r.id);bulk()}
 else if(d.k){const set={[d.k]:e.target.checked};set.s=auto({...r,...set});Object.assign(r,set);refresh();enqueue(()=>api({action:'patch',ids:[r.id],set}))}
 else if(d.a==='e')openD(r);
 else if(d.a==='x'){if(d.sure!=='1'){d.sure='1';e.target.textContent='Yakin?';setTimeout(()=>{d.sure='';e.target.textContent='🗑'},2500)}else del([r])}};
$('sall').onchange=e=>{if(e.target.checked)filt().forEach(r=>sel.add(r.id));else sel.clear();drawRows(),bulk()};
$('bx').onclick=()=>{sel.clear();drawRows()};
$('bdl').onclick=()=>del([...sel].map(id=>byId.get(id)));
$('bap').onclick=()=>{const set={};if($('bs').value)set.s=$('bs').value;if($('bc').value.trim())set.c=$('bc').value.trim();if(!Object.keys(set).length){toast('Pilih status atau isi checker dulu');return}
 const ids=[...sel];ids.forEach(id=>Object.assign(byId.get(id),set));sel.clear();$('bs').value=$('bc').value='';refresh();enqueue(()=>api({action:'patch',ids,set}));toast(`✅ ${ids.length} MDT diperbarui`)};
$('fx').onclick=()=>{const y=+prompt('Tahun untuk tanggal yang belum memuat tahun (mis. "7 Des"):',new Date().getFullYear());if(!y)return;
 const g={};let bad=0;rows.forEach(r=>{if(ISO.test(r.d))return;const k=dk(r.d,y);if(k==null){bad++;return}(g[iso(k)]||(g[iso(k)]=[])).push(r)});
 const n=Object.values(g).reduce((s,a)=>s+a.length,0);if(!n){alert('Tidak ada tanggal yang bisa dibaca.');return}
 if(!confirm(n+' baris akan diubah ke tanggal lengkap (dengan tahun '+y+')'+(bad?'; '+bad+' baris tidak terbaca & dilewati':'')+'. Lanjut?'))return;
 Object.entries(g).forEach(([d,L])=>{L.forEach(r=>{r.d=d;stamp(r)});enqueue(()=>api({action:'patch',ids:L.map(r=>r.id),set:{d}}))});refresh();toast('✅ '+n+' tanggal diperbaiki')};
$('rs').onclick=()=>{['q','fs','fc','ft','df','dt2','fm'].forEach(i=>$(i).value='');lim=PAGE;drawRecap();drawRows()};
$('dtb').onclick=e=>{const tr=e.target.closest('tr[data-n]');if(!tr)return;$('q').value=tr.dataset.n;lim=PAGE;drawRecap();drawRows();$('tb').scrollIntoView({behavior:'smooth'})};
document.querySelector('.dw thead').onclick=e=>{const f=e.target.dataset.s;if(!f)return;ds=[f,ds[0]===f?-ds[1]:(f==='name'?1:-1)];drawRecap()};
let tm;$('q').oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{lim=PAGE;drawRecap();drawRows()},150)};
['fs','fc','ft','so','df','dt2','fm'].forEach(i=>$(i).oninput=()=>{lim=PAGE;localStorage.setItem('mdtSort',$('so').value);drawRows()});
$('sd').onclick=()=>{$('so').value=$('so').value==='asc'?'desc':'asc';$('so').oninput()};
const LS=()=>{try{return JSON.parse(localStorage.getItem('mdtLast')||'{}')}catch(e){return{}}};
function openD(r){editRow=r||null;const L=r?{}:LS();$('sv2').hidden=!!r;$('i').classList.remove('dup');$('dt').textContent=r?'Edit MDT':'Tambah MDT';$('d').value=/^\d{4}-/.test(r?.d||'')?r.d:(r?'':(L.on===today()&&L.d)||today());$('i').value=r?.i||'';$('t').value=r?.t||L.t||'IC';$('c').value=r?.c||L.c||'';$('n').value=r?.n||'';$('s').value=r?.s||'Pending';$('no').value=r?.no||'';K.forEach(([k])=>$('k_'+k).checked=!!r?.[k]);$('dg').showModal();if(!r)setTimeout(()=>$('i').focus())}
$('add').onclick=()=>openD(null);$('cn').onclick=()=>$('dg').close();
$('au').onclick=()=>{const o={};K.forEach(([k])=>o[k]=$('k_'+k).checked);$('s').value=auto(o)};
function saveD(again){if(!$('n').value.trim()||!$('i').value.trim()){alert('Nama deputy dan ID MDT wajib diisi');return}
 const ed=editRow,o={d:$('d').value||(ed?.d||''),i:$('i').value.trim(),t:$('t').value,c:$('c').value.trim(),n:$('n').value.trim(),s:$('s').value,no:$('no').value.trim()};K.forEach(([k])=>o[k]=$('k_'+k).checked);
 if(rows.some(r=>r!==ed&&String(r.i??'').trim()===o.i)&&!confirm('ID MDT '+o.i+' sudah ada di database. Tetap simpan?'))return;
 try{localStorage.setItem('mdtLast',JSON.stringify({t:o.t,c:o.c,d:o.d,on:today()}))}catch(e){}
 if(again&&!ed){['i','n','no'].forEach(x=>$(x).value='');$('s').value='Pending';K.forEach(([k])=>$('k_'+k).checked=false);$('i').classList.remove('dup');$('i').focus()}else $('dg').close();
 if(ed){Object.assign(ed,o);stamp(ed);refresh();enqueue(()=>api({action:'save',data:{...o,id:ed.id}}))}
 else enqueue(async()=>{const j=await api({action:'save',data:o}),r={...o,id:j.id,ts:j.ts};rows.push(r);byId.set(r.id,r);stamp(r);refresh();toast('✅ MDT tersimpan')})}
$('sv').onclick=()=>saveD(false);$('sv2').onclick=()=>saveD(true);
$('cks').onchange=()=>{const o={};K.forEach(([k])=>o[k]=$('k_'+k).checked);if(K.some(([k])=>o[k]))$('s').value=auto(o)};
$('i').oninput=()=>{const v=$('i').value.trim(),d=!!v&&rows.some(r=>r!==editRow&&String(r.i??'').trim()===v);$('i').classList.toggle('dup',d);$('i').title=d?'ID MDT ini sudah ada di database':''};
$('dg').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();saveD(!editRow)}});
// --- input banyak sekaligus (grid ala spreadsheet) ---
const FC=['d','i','t','n',...K.map(x=>x[0]),'s','c','no'];let bdef={d:today(),t:'IC',c:''};
$('bth').innerHTML=`<tr><th style="width:30px">#</th><th style="width:130px">Tanggal</th><th style="width:88px">ID MDT</th><th style="width:72px">IC/MDT</th><th style="width:170px">Deputy</th>${K.map(([k,l])=>`<th data-ck="${k}" style="width:56px" title="Klik untuk centang / hapus centang semua baris">${l}</th>`).join('')}<th style="width:110px">Status</th><th style="width:125px">Checker</th><th style="width:150px">Notes</th><th style="width:72px"></th></tr>`;
const bf=(tr,f)=>tr.querySelector(`[data-f="${f}"]`);
function addRow(){const p=$('btb').lastElementChild,tr=document.createElement('tr');
 tr.innerHTML=`<td class="nr"></td><td><input type="date" data-f="d"></td><td><input data-f="i" inputmode="numeric" placeholder="ID"></td><td><select data-f="t"><option>IC</option><option>MDT</option></select></td><td><input data-f="n" list="nl" placeholder="Nama deputy"></td>${K.map(([k])=>`<td><input type="checkbox" data-f="${k}"></td>`).join('')}<td><select data-f="s"><option>Pending</option><option value="auto">⚡ Auto</option><option>Approved</option><option>Incomplete</option></select></td><td><input data-f="c" list="cl" placeholder="Checker"></td><td><input data-f="no" placeholder="Catatan"></td><td style="white-space:nowrap"><button type="button" class="g" data-all title="Centang semua kolom">✓</button> <button type="button" class="g" data-x title="Hapus baris">✕</button></td>`;
 ['d','t','c'].forEach(f=>bf(tr,f).value=p?bf(p,f).value:bdef[f]);$('btb').append(tr);return tr}
function setF(tr,f,v){const el=bf(tr,f);if(!el)return;v=String(v??'').trim();
 if(el.type==='checkbox')el.checked=/^(true|1|ya|y|yes|v|ok|✓|✔|x)$/i.test(v);
 else if(f==='d'){const k=dk(v,new Date().getFullYear());if(k!=null)el.value=iso(k)}
 else if(f==='t'){if(v)el.value=v.toUpperCase().startsWith('MDT')?'MDT':'IC'}
 else if(f==='s'){const m=['Approved','Incomplete','Pending'].find(x=>x.toLowerCase()===v.toLowerCase());if(m)el.value=m}
 else el.value=v}
function chk(){const ex=new Set(rows.map(r=>String(r.i??'').trim()).filter(Boolean)),seen={},T=[...$('btb').rows];let n=0,d=0;
 T.forEach(tr=>{const v=bf(tr,'i').value.trim();if(v)seen[v]=(seen[v]||0)+1});
 T.forEach((tr,x)=>{tr.cells[0].textContent=x+1;const ie=bf(tr,'i'),ne=bf(tr,'n'),v=ie.value.trim(),used=v||ne.value.trim();if(used)n++;else{ie.classList.remove('err');ne.classList.remove('err')}
  const dup=!!v&&(ex.has(v)||seen[v]>1);ie.classList.toggle('dup',dup);ie.title=dup?(ex.has(v)?'ID MDT ini sudah ada di database':'ID MDT ganda di daftar ini'):'';if(dup)d++});
 $('bsum').textContent=`${T.length} baris · ${n} MDT terisi`+(d?` · ⚠️ ${d} ID sudah ada/ganda`:'');if(!$('bsv').disabled)$('bsv').textContent=n?`💾 Simpan ${n} MDT`:'💾 Simpan'}
function clearB(){const l=$('btb').lastElementChild;if(l)bdef={d:bf(l,'d').value||today(),t:bf(l,'t').value,c:bf(l,'c').value};$('btb').innerHTML='';for(let k=0;k<5;k++)addRow();chk()}
function openB(){if(!$('btb').rows.length)clearB();chk();$('bg').showModal();const f=[...$('btb').rows].find(tr=>!bf(tr,'i').value.trim());if(f)setTimeout(()=>bf(f,'i').focus())}
$('addb').onclick=openB;$('bcn').onclick=()=>$('bg').close();
$('b1').onclick=()=>{bf(addRow(),'i').focus();chk()};$('b5').onclick=()=>{const f=addRow();for(let k=0;k<4;k++)addRow();bf(f,'i').focus();chk()};
$('bcl').onclick=()=>{if([...$('btb').rows].some(tr=>bf(tr,'i').value.trim()||bf(tr,'n').value.trim())&&!confirm('Hapus semua isian di daftar ini?'))return;clearB()};
$('ba').onclick=()=>{const v={d:$('ba_d').value,t:$('ba_t').value,c:$('ba_c').value.trim(),s:$('ba_s').value};[...$('btb').rows].forEach(tr=>Object.entries(v).forEach(([f,x])=>{if(x)bf(tr,f).value=x}));['d','t','c'].forEach(f=>{if(v[f])bdef[f]=v[f]});toast('Diterapkan ke semua baris')};
$('bth').onclick=e=>{const k=e.target.closest('[data-ck]')?.dataset.ck;if(!k)return;const B=[...$('btb').querySelectorAll(`[data-f="${k}"]`)],on=!B.every(b=>b.checked);B.forEach(b=>b.checked=on)};
$('btb').onclick=e=>{const a=e.target.closest('[data-all]');if(a){const tr=a.closest('tr');K.forEach(([k])=>bf(tr,k).checked=true);const s=bf(tr,'s');if(s.value==='Pending')s.value='auto';return}const b=e.target.closest('[data-x]');if(!b)return;const tr=b.closest('tr');if($('btb').rows.length>1)tr.remove();else{tr.remove();addRow()}chk()};
$('btb').oninput=e=>{e.target.classList.remove('err');if(/^[in]$/.test(e.target.dataset.f))chk()};
$('btb').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.ctrlKey||e.metaKey||e.shiftKey)return;const el=e.target.closest('[data-f]');if(!el)return;e.preventDefault();const n=el.closest('tr').nextElementSibling||addRow();bf(n,el.dataset.f).focus();chk()});
$('btb').addEventListener('paste',e=>{const el=e.target.closest('[data-f]');if(!el)return;const t=(e.clipboardData||window.clipboardData).getData('text').replace(/\r/g,'').replace(/\n+$/,'');
 if(!/[\t\n]/.test(t))return;e.preventDefault();const c0=FC.indexOf(el.dataset.f);let tr=el.closest('tr'),c=0;
 t.split('\n').forEach(line=>{if(!tr)tr=addRow();line.split('\t').forEach((v,j)=>FC[c0+j]&&setF(tr,FC[c0+j],v));tr=tr.nextElementSibling;c++});chk();toast(`📋 ${c} baris ditempel`)});
$('btb').addEventListener('keydown',e=>{if(!((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'))return;const el=e.target.closest('[data-f]'),p=el&&el.closest('tr').previousElementSibling;if(!p)return;e.preventDefault();const s=bf(p,el.dataset.f);if(el.type==='checkbox')el.checked=s.checked;else el.value=s.value;chk()});
document.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{const d=new Date();d.setDate(d.getDate()-b.dataset.dd);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());$('ba_d').value=d.toISOString().slice(0,10);$('ba').click()});
$('bg').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('bsv').click()}});
$('bsv').onclick=()=>{if($('bsv').disabled)return;const L=[],bad=[];let dup=0;
 [...$('btb').rows].forEach((tr,x)=>{const o={};tr.querySelectorAll('[data-f]').forEach(el=>o[el.dataset.f]=el.type==='checkbox'?el.checked:el.value.trim());
  if(!o.i&&!o.n)return;if(!o.i||!o.n){bad.push(x+1);bf(tr,o.i?'n':'i').classList.add('err');return}
  if(o.s==='auto')o.s=auto(o);if(bf(tr,'i').classList.contains('dup'))dup++;L.push(o)});
 if(bad.length){alert('Baris '+bad.join(', ')+': ID MDT dan Nama Deputy wajib diisi');return}
 if(!L.length){alert('Belum ada data. Isi minimal ID MDT dan Nama Deputy.');return}
 if(dup&&!confirm(dup+' MDT memakai ID yang sudah ada / ganda. Tetap simpan?'))return;
 const b=$('bsv');b.disabled=true;b.textContent='Menyimpan…';
 enqueue(async()=>{try{for(let k=0;k<L.length;k+=200)await api({action:'import',rows:L.slice(k,k+200)});$('bg').close();clearB();await load(true);toast(`✅ ${L.length} MDT tersimpan`)}finally{b.disabled=false;chk()}})};
// --- pintasan keyboard: N = tambah 1, B = input banyak (dari halaman mana saja) ---
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(G&&k!=='/')return;if(k==='n'){e.preventDefault();openD(null)}else if(k==='b'){e.preventDefault();openB()}else if(k==='/'){e.preventDefault();$('q').focus()}});
function parseCSV(t){const R=[];let r=[],c='',q=false;for(let k=0;k<t.length;k++){const ch=t[k];if(q){if(ch=='"'){if(t[k+1]=='"'){c+='"';k++}else q=false}else c+=ch}else if(ch=='"')q=true;else if(ch==','){r.push(c);c=''}else if(ch=='\n'||ch=='\r'){if(ch=='\r'&&t[k+1]=='\n')k++;r.push(c);R.push(r);r=[];c=''}else c+=ch}if(c||r.length){r.push(c);R.push(r)}return R}
const jparse=t=>{try{const a=JSON.parse(t);return Array.isArray(a)?a.filter(x=>x&&x.i&&x.n).map(x=>({...x,d:normD(x.d)})):[]}catch(e){return[]}};
$('im').onclick=()=>$('fi').click();
$('fi').onchange=async e=>{const f=e.target.files[0];if(!f)return;const tx=await f.text(),js=/\.json$/i.test(f.name),R=js?[]:parseCSV(tx);const B=v=>/^true$/i.test((v||'').trim());
 const L=js?jparse(tx):R.filter(x=>/^\d{3,}$/.test((x[1]||'').trim())&&(x[3]||'').trim()).map(x=>({d:normD(x[0]),i:x[1].trim(),t:(x[2]||'').trim().toUpperCase().startsWith('MDT')?'MDT':'IC',n:x[3].trim(),e:B(x[4]),f:B(x[5]),g:B(x[6]),h:B(x[7]),cr:B(x[8]),j:B(x[9]),s:(x[10]||'').trim()||'Pending',c:(x[11]||'').trim(),no:(x[12]||'').trim()}));
 e.target.value='';if(!L.length){alert('Tidak ada baris valid. Gunakan CSV hasil download tab ACTIVE_NEW FORMAT atau file Backup (.json).');return}
 if(!confirm('Impor '+L.length+' baris ke database?'))return;
 enqueue(async()=>{for(let k=0;k<L.length;k+=200)await api({action:'import',rows:L.slice(k,k+200)});await load(true)})};
$('ex').onclick=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const h=['Tanggal','ID MDT','Tipe','Deputy',...K.map(x=>x[1]),'Status','Checker','Notes'];
 const csv=[h.map(q).join(',')].concat(filt().map(r=>[r.d,r.i,r.t,r.n,...K.map(([k])=>r[k]?'TRUE':'FALSE'),r.s,r.c,r.no].map(q).join(','))).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='mdt-audit.csv';a.click()};
$('bk').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(rows.map(({_k,_n,id,ts,...r})=>r),null,1)],{type:'application/json'}));a.download='mdt-backup-'+today()+'.json';a.click()};
// --- boot: tampilkan cache lokal seketika, lalu sinkron (balasan sangat kecil bila tidak ada perubahan) ---
try{const c=JSON.parse(localStorage.getItem(CK)||'null');if(c&&c.rows&&c.rows.length){ver=c.v||0;rows=prep(c.rows);refreshNow();$('st').textContent='Memuat dari cache · '+rows.length+' record…'}}catch(e){}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!pending)load()});
$('who').textContent=G?'👁 Tamu · hanya lihat & cari nama':'👮 '+SES.rank+' '+SES.name;if(G)$('q').placeholder='🔍 Cari nama deputy';
$('lo').textContent=G?'🔐 Login Staff':'Keluar';$('lo').onclick=()=>{if(G){sessionStorage.removeItem('mdtGuest');location.href='login.html'}else logout()};
$('pwb').onclick=()=>{['po','pn','pc'].forEach(i=>$(i).value='');$('pe').textContent='';$('pw').showModal();$('po').focus()};$('pcn').onclick=()=>$('pw').close();
$('psv').onclick=async()=>{if($('pn').value!==$('pc').value){$('pe').textContent='Ulangi password baru dengan sama persis';return}
 try{const r=await api({action:'passwd',old:$('po').value,new:$('pn').value});SES={...SES,t:r.tok,exp:r.exp};localStorage.setItem('mdtT',JSON.stringify(SES));$('pw').close();toast('✅ Password diganti')}catch(e){$('pe').textContent=e.message}};
load();setInterval(()=>{if(!document.hidden&&!pending&&!$('dg').open&&!$('bg').open)load()},30000);
