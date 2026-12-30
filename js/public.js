try{if(typeof Chart!=='undefined'){Chart.defaults.elements.line.borderWidth=1.5;Chart.defaults.elements.point.radius=0;}}catch(e){}
/* ข้อมูล: ดึงจาก Google Sheet (public endpoint, อ่านอย่างเดียว ไม่มี token) — ถ้าไม่ได้ ใช้ data.js สำรอง */
var LMP_SRC='';
async function lmpItems(){var u=(window.LMP_CFG&&LMP_CFG.endpoint)||'';
  if(/^https:/.test(u)){for(var i=0;i<3;i++){try{if(i){$('pinMsg').textContent='⏳ กำลังปลุก Google…';await new Promise(function(r){setTimeout(r,i*2500)});}
    var r=await fetch(u+'?action=pub&t='+Date.now()),j=JSON.parse(await r.text());if(j&&j.ok&&j.items&&j.items.length){LMP_SRC='sheet';return j.items;}}catch(e){}}}
  LMP_SRC='file';return (window.LMP_DATA&&LMP_DATA.items)||[];}
/* LoanManPublic — read only, ไม่มี localStorage/แก้ไข/import/export */
var DB={people:[],debtors:[],txns:[]},CH={},COL=['#2a64b8','#e67e22','#27ae60','#8e44ad','#c0392b'],KIND={daily:'เงินสด ดอกรายวัน',card:'ผ่อนบัตร',hist:'ประวัติ'};
function chart(id,cfg){if(typeof Chart==='undefined')return;try{if(CH[id])CH[id].destroy();CH[id]=new Chart($(id),cfg);}catch(e){}}
function safeRender(){renderC();}
var busy=false;
async function unlock(){if(busy)return;var pin=$('pin').value.trim(),m=$('pinMsg');if(!pin)return;busy=true;m.textContent='กำลังตรวจสอบ…';
  var its=await lmpItems(),ok=null;
  if(!window.crypto||!crypto.subtle){m.textContent='⚠ browser นี้ใช้ถอดรหัสไม่ได้ (ต้องเปิดผ่าน https หรือ Chrome/Edge)';busy=false;return;}
  if(!its.length){m.textContent='⚠ ไม่พบข้อมูลใน data.js';busy=false;return;}
  var err='';for(var i=0;i<its.length&&!ok;i++){try{ok=await lmDec(pin,its[i]);}catch(e){if(e&&e.name!=='OperationError')err=e.name+': '+e.message;}}
  if(!ok){m.textContent=err?'⚠ '+err:'PIN ไม่ถูกต้อง ('+its.length+' ชุดข้อมูล)';setTimeout(function(){busy=false;m.textContent='';},2000);$('pin').value='';return;}
  DB=ok;busy=false;$('pin').value='';$('pinBox').classList.add('hide');$('view').classList.remove('hide');$('lockBtn').style.display='';render();}
function render(){var p=DB.people[0];$('who').textContent='👤 '+p.name;$('upd').textContent='ข้อมูล ณ '+new Date(DB.at).toLocaleString('th-TH')+(LMP_SRC==='sheet'?' · ☁ ล่าสุดจาก Sheet':' · 📄 จากไฟล์');
  var L=DB.debtors.map(function(d){return {d:d,c:calc(d,0,0)}}).sort(function(a,b){var x=isClosed(a.d,a.c)?1:0,y=isClosed(b.d,b.c)?1:0;return x-y||(b.d.start||'').localeCompare(a.d.start||'')});
  var T={P:0,I:0,paid:0,pI:0,n:0};L.forEach(function(o){var cl=isClosed(o.d,o.c);if(!cl){T.n++;T.I+=o.c.I;}T.P+=o.c.P;T.paid+=o.c.tot.paid;T.pI+=o.c.tot.paidI;});
  var DU=dueSum(L.map(function(o){return o.d})),SO=DB.shares&&DB.shares.net<-0.005?-DB.shares.net:0;DU.left+=SO;DU.due+=SO;$('kpis').innerHTML='<div class="kpi" style="grid-column:1/-1;background:#fff8e6;border-left:4px solid #e67e22;cursor:pointer" onclick="lmpDue()" title="คลิกดูรายละเอียด"><small>💡 ยอดที่ต้องคืนงวดนี้ (ทุกสัญญา ณ วันนี้)'+(DU.end?' · ภายใน '+dmy(DU.end):'')+'</small><b class="pos">'+f(DU.left)+'</b> <small>ดิว '+f(DU.due)+' · Credit '+f(DU.paid)+'</small></div>';
  $('cTbl').innerHTML='<table><tr><th class="l">สัญญา</th><th class="l">ประเภท</th><th>ค่างวด</th><th class="l">เริ่ม</th><th>ยอดยกมา</th><th>Debit</th><th>Credit</th><th>คงเหลือ</th><th class="l">สถานะ</th></tr>'+L.map(function(o){var d=o.d,c=o.c,cl=isClosed(d,c);
    return '<tr'+(cl?' class="closed"':'')+'><td class="l"><a href="#" onclick="lmpExp(this,\''+d.id+'\');return false">'+d.name+'</a></td><td class="l">'+(KIND[d.kind]||KIND.daily)+(d.kind==='card'?' '+(+d.rate||0)+'% · '+(d.months||(d.rows||[]).length||'-')+' เดือน':'')+(d.mname?' · '+d.mname:'')+'</td><td>'+f(typeof instAt==='function'?instAt(d,today()):+d.inst)+'</td><td class="l">'+(d.start||'')+'</td><td>'+f(+d.openP)+'</td><td class="pos">'+f(Math.max((c.tot.lent||0)-(+d.openP||0),0))+'</td><td class="neg">'+f(c.tot.paid)+'</td><td class="pos">'+f(c.P)+'</td><td class="l">'+(cl?'✅ ปิดแล้ว':'🟢 ผ่อนอยู่')+'</td></tr>'}).join('')+'</table>';
  renderSh();lmpShRow();lmpCards();lmpHideBar();try{$('selC').closest('.card').style.display='none';}catch(e){}try{$('shBox').closest('.card').style.display='none';}catch(e){}try{$('txTbl').closest('.card').style.display='none';}catch(e){}$('selC').innerHTML=L.map(function(o){return '<option value="'+o.d.id+'">'+o.d.name+(isClosed(o.d,o.c)?' (ปิดแล้ว)':'')+'</option>'}).join('');renderC();}
function renderSh(){var s=DB.shares,el=$('shBox');if(!el)return;if(!s){el.parentNode.style.display='none';return;}el.parentNode.style.display='';
  var hd=s.net<-0.005?'คุณต้องจ่ายคืน <b class="pos">'+f(-s.net)+'</b>':s.net>0.005?'คุณจะได้คืน <b class="neg">'+f(s.net)+'</b>':'✅ เคลียร์แล้ว';
  el.innerHTML='<p>'+hd+'</p>'+(s.settle.length?'<p>'+s.settle.map(function(x){return x.from+' → '+x.to+' <b>'+f(x.amt)+'</b>'}).join('<br>')+'</p>':'')+
  '<div class="tw"><table><tr><th class="l">วันที่</th><th class="l">รายการ</th><th class="l">ใครจ่าย</th><th>ยอดรวม</th><th>ส่วนของคุณ</th></tr>'+s.items.slice().sort(function(a,b){return a.date<b.date?1:-1}).map(function(x){return '<tr'+(x.settle?' class="closed"':'')+'><td class="l">'+x.date+'</td><td class="l">'+(x.title||'-')+'</td><td class="l">'+x.payer+'</td><td>'+f(x.amt)+'</td><td>'+f(x.mine)+'</td></tr>'}).join('')+'</table></div>';}
function renderC(){var d=getD($('selC').value);if(!d)return;var c=calc(d),h='';
  c.per.filter(function(p){return !p.fc}).reverse().concat(c.per.filter(function(p){return p.fc})).forEach(function(p){h+='<tr'+(p.fc&&!p.n?' class="fc"':' class="'+(p.fc?'fc ':'')+'clk" title="คลิกดูรายการของงวดนี้" onclick="perTx(\''+d.id+'\',\''+p.b+'\',\''+(p.nb||'')+'\')"')+'><td>'+p.idx+'</td><td class="l">'+p.b+(p.fc?' 🔮':'')+'</td><td>'+f(p.oP)+'</td><td>'+f(p.int)+'</td><td>'+f(p.due)+'</td><td class="neg">'+(p.paid?f(p.paid):'')+'</td><td class="pos">'+(p.borrow?f(p.borrow):'')+'</td><td>'+f(p.pP)+'</td><td>'+f(p.pI)+'</td><td><b>'+f(p.cP)+'</b></td><td>'+(p.n||'')+'</td></tr>';});
  $('perTbl').innerHTML='<table><tr><th>#</th><th class="l">วันตัดรอบ</th><th>ยอดยกมา</th><th>ดอกงวดนี้</th><th>ยอดดิว</th><th>Credit</th><th>Debit</th><th>Cr:ต้น</th><th>Cr:ดอก</th><th>คงเหลือ</th><th>รายการ</th></tr>'+h+'</table>';var pt=$('perTbl');if(pt)pt.scrollTop=0;
  chart('cPer',{plugins:[todayLine(c.per.map(function(p){return p.b}))],type:'line',data:{labels:c.per.map(function(p){return p.b}),datasets:[{label:'คงเหลือ',data:c.per.map(function(p){return +p.cP.toFixed(2)}),borderColor:'#c0392b',backgroundColor:'#c0392b22',fill:true,pointRadius:0,segment:{borderDash:function(x){return c.per[x.p1DataIndex].fc?[6,4]:undefined}}}]}});
  var tx=txOf(d.id).slice().reverse();
  $('txTbl').innerHTML=tx.length?'<table><tr><th class="l">วันที่</th><th class="l">ประเภท</th><th>Credit</th><th>Debit</th><th class="l">วิธีจ่าย</th><th class="l">หมายเหตุ</th></tr>'+tx.map(function(t){return '<tr><td class="l">'+t.date+'</td><td class="l"><span class="tag '+(t.type==='borrow'?'tb">Dr':'tr">Cr')+'</span></td><td class="neg">'+(t.type==='repay'?f(t.amt):'')+'</td><td class="pos">'+(t.type==='borrow'?f(t.amt):'')+'</td><td class="l">'+(t.m||'')+'</td><td class="l">'+(t.note||'')+'</td></tr>'}).join('')+'</table>':'<p class="muted">สัญญานี้ไม่มีรายการยืม/คืน (ผ่อนตามตาราง)</p>';}
$('pin').addEventListener('keydown',function(e){if(e.key==='Enter')unlock();});

/* คลิกสัญญา → เลื่อนไปสรุปงวด + กระพริบแถวงวดที่มีรายการล่าสุด */
function lmpFlash(){var d=getD($('selC').value);if(!d)return;var tx=txOf(d.id),c=calc(d),t=tx[tx.length-1],box=$('perTbl');
  box.scrollIntoView({behavior:'smooth',block:'start'});if(!t)return;
  var p=c.per.find(function(p){return t.date>=p.b&&t.date<(p.nb||'9999')})||c.per.find(function(p){return t.date<=p.b});if(!p)return;
  var tr=[].find.call(box.querySelectorAll('tr'),function(r){return r.cells[1]&&r.cells[1].textContent.trim().indexOf(p.b)===0});if(!tr)return;
  setTimeout(function(){box.scrollTop=Math.max(tr.offsetTop-box.clientHeight/2,0);tr.classList.remove('flash');void tr.offsetWidth;tr.classList.add('flash');},400);}

try{new MutationObserver(function(){clearTimeout(window.__cb);window.__cb=setTimeout(colorBal,50)}).observe(document.getElementById('view'),{childList:true,subtree:true});}catch(e){}

function lmpShRow(){var s=DB.shares,tb=$('cTbl')&&$('cTbl').querySelector('table');if(!s||!tb)return;var n=tb.rows[0].cells.length,ow=s.net<-0.005?-s.net:0,tr=document.createElement('tr');if(!ow)tr.className='closed';
  var tot=s.items.reduce(function(a,x){return a+(x.settle?0:x.mine)},0),pd=s.items.reduce(function(a,x){return a+(x.settle?x.amt:0)},0);
  for(var i=0;i<n;i++)tr.appendChild(document.createElement('td'));tr.cells[0].className='l';tr.cells[0].innerHTML='<a href="#" onclick="lmpExpSh(this);return false">🍽 แชร์เงิน</a>';tr.cells[1].className='l';tr.cells[1].textContent=s.items.length+' รายการ';
  tr.cells[n-4].className='pos';tr.cells[n-4].textContent=f(tot);tr.cells[n-3].className='neg';tr.cells[n-3].textContent=f(pd);tr.cells[n-2].className='pos';tr.cells[n-2].textContent=f(ow);tr.cells[n-1].className='l';tr.cells[n-1].textContent=ow?'🟢 ค้างอยู่':'✅ เคลียร์แล้ว';
  var fc=[].find.call(tb.rows,function(r,i){return i>0&&r.classList.contains('closed')});if(ow&&fc)fc.parentNode.insertBefore(tr,fc);else tb.rows[0].parentNode.appendChild(tr);}
function lmpDet(x){var td=today(),d=x.d,c=calc(d),p=c.per.find(function(y){return y.b<=td&&td<y.nb})||c.per[0],st=x.open||!p||p.idx===1?'0000':p.b,en=p&&!x.open?p.nb:'9999';
  if(d.kind==='card'||d.kind==='hist')return '<div class="muted">ค่างวดผ่อน '+f(x.due)+(x.end?' · ภายใน '+dmy(x.end):'')+'</div>';
  var tx=txOf(d.id).filter(function(t){return t.date>=st&&t.date<en&&t.date<=td}).reverse();
  var h=(x.open?'':'<div class="muted">ค่างวด '+f(x.due)+(st!=='0000'?' · งวด '+dmy(st)+' → '+dmy(addDay(en,-1)):'')+'</div>')+(tx.length?'<table class="sub"><tr><th class="l">วันที่</th><th class="l">ประเภท</th><th>ยอด</th><th class="l">หมายเหตุ</th></tr>'+tx.map(function(t){return '<tr><td class="l">'+dmy(t.date)+'</td><td class="l">'+(t.type==='borrow'?'Dr':'Cr')+'</td><td class="'+(t.type==='borrow'?'pos':'neg')+'">'+f(t.amt)+'</td><td class="l">'+(t.note||'')+'</td></tr>'}).join('')+'</table>':'<div class="muted">ยังไม่มีรายการในงวดนี้</div>');return h;}
function lmpShDet(){var s=DB.shares;if(!s)return '';var it=s.items.slice().sort(function(a,b){return a.date<b.date?1:-1});
  return '<table class="sub"><tr><th class="l">วันที่</th><th class="l">รายการ</th><th>ยอด</th></tr>'+it.map(function(x){return '<tr'+(x.settle?' class="closed"':'')+'><td class="l">'+dmy(x.date)+'</td><td class="l">'+(x.title||'-')+'</td><td class="'+(x.settle?'neg':'pos')+'">'+(x.settle?'−'+f(x.amt):f(x.mine))+'</td></tr>'}).join('')+'</table>';}
function lmpDue(){var L=DB.debtors.map(function(d){return dueNow(d)}).filter(function(x){return x&&x.due>0}),S=DB.shares,so=S&&S.net<-0.005?-S.net:0,t=0,k=0;window.__lmpDL=L;
  var row=function(nm,due,pd,lf,nt,det){return '<tr class="clk" onclick="var n=this.nextElementSibling;n.style.display=n.style.display===\'none\'?\'\':\'none\';this.querySelector(\'.ar\').textContent=n.style.display?\'▸\':\'▾\'"><td class="l"><span class="ar">▸</span> '+nm+'</td><td>'+f(due)+'</td><td class="neg">'+f(pd)+'</td><td class="pos"><b>'+f(lf)+'</b></td><td class="l">'+nt+'</td></tr><tr style="display:none"><td colspan="5" style="background:#fafbfd;padding:6px 12px">'+det+'</td></tr>';};
  var h=L.map(function(x){t+=x.left;return row(x.d.name,x.due,x.paid,x.left,x.open?'ไม่กำหนดวันคืน':x.end?'ภายใน '+dmy(x.end):'',lmpDet(x));}).join('');
  if(so){t+=so;h+=row('🍽 แชร์เงิน',so,0,so,'',lmpShDet());}
  showPop('💡 ยอดที่ต้องคืนงวดนี้',h?'<p class="muted">กดแต่ละแถวเพื่อดูรายละเอียด</p><table><tr><th class="l">รายการ</th><th>ดิว</th><th>Credit</th><th>คงเหลือ</th><th class="l">กำหนด</th></tr>'+h+'<tr class="tot"><td class="l">รวม</td><td></td><td></td><td>'+f(t)+'</td><td></td></tr></table>':'<p class="muted">ไม่มียอดที่ต้องคืนงวดนี้</p>');}

/* ---- Debtor view: กดชื่อสัญญา → แตกแถวประวัติธุรกรรม (read-only, ข้อมูลเฉพาะของลูกหนี้ที่ปลดล็อก PIN) ---- */
function lmpTxRows(d){var c=calc(d,0,0),td=today(),E=[],R=c.per.filter(function(p){return !p.fc});
  if(d.kind==='card'||d.kind==='hist'){R.forEach(function(p){if(p.int>0.005)E.push({date:p.b,o:0,t:'int',amt:p.int,desc:'ดอกเบี้ย/ค่าธรรมเนียม งวด #'+p.idx});if(p.paid>0)E.push({date:p.pd||p.b,o:1,t:'repay',amt:p.paid,desc:'ชำระงวด #'+p.idx});});}
  else{c.per.filter(function(p){return p.b<=td}).forEach(function(p){if(p.int>0.005)E.push({date:p.b,o:0,t:'int',amt:p.int,desc:'ดอกเบี้ยงวด '+dmy(p.b)+' ('+dmy(addDay(p.b,-p.days))+' – '+dmy(addDay(p.b,-1))+' · '+p.days+' วัน)'+(p.fc?' · ยังไม่ปิดงวด':'')});});
    txOf(d.id).filter(function(t){return t.date<=td}).forEach(function(t){E.push({date:t.date,o:1,t:t.type,amt:+t.amt||0,desc:t.note||''});});}
  E.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:a.o-b.o});return {c:c,E:E};}
function lmpTxHtml(d){var X=lmpTxRows(d),c=X.c,bal=+d.openP||0,lent=+d.openP||0,paid=0,TY={borrow:['Dr','tb'],repay:['Cr','tr'],int:['Dr · ดอก','ti']};
  var rows=(bal?'<tr><td class="l">'+dmy(d.start||'')+'</td><td class="l">ยอดยกมา</td><td class="l"><span class="tag ti">ยกมา</span></td><td class="pos">'+f(bal)+'</td><td></td><td><b>'+f(bal)+'</b></td></tr>':'');
  X.E.forEach(function(e){var up=e.t!=='repay';bal+=up?e.amt:-e.amt;if(e.t==='borrow')lent+=e.amt;if(e.t==='repay')paid+=e.amt;var ty=TY[e.t]||[e.t,'ti'];
    rows+='<tr><td class="l">'+dmy(e.date)+'</td><td class="l">'+(e.desc||'-')+'</td><td class="l"><span class="tag '+ty[1]+'">'+ty[0]+'</span></td><td class="pos">'+(up?f(e.amt):'')+'</td><td class="neg">'+(up?'':f(e.amt))+'</td><td><b>'+f(bal)+'</b></td></tr>';});
  rows=rows.split('</tr>').filter(function(x){return x}).reverse().map(function(x){return x+'</tr>'}).join('');
  var S='<div class="xsum"><div><small>Debit สะสม</small><b class="pos">'+f(c.tot.lent||lent)+'</b></div><div><small>Credit สะสม</small><b class="neg">'+f(c.tot.paid)+'</b></div><div><small>ยอดคงเหลือ</small><b class="pos">'+f(c.P)+'</b></div></div>';
  var T='<div class="tw"><table><tr><th class="l">วันที่</th><th class="l">รายละเอียด</th><th class="l">ประเภท</th><th>Debit</th><th>Credit</th><th>คงเหลือ</th></tr>'+(rows||'<tr><td colspan="6" class="l muted">ยังไม่มีรายการ</td></tr>')+'</table></div>';
  var sc=$('selC'),ph='';try{sc.value=d.id;renderC();ph=$('perTbl').innerHTML;}catch(e){}
  return S+T+'<details class="xper"><summary>📅 สรุปรายงวด</summary><div class="tw">'+ph+'</div></details>';}
function lmpExp(a,id){var tr=a.closest('tr'),nx=tr.nextElementSibling;if(nx&&nx.classList.contains('xrow')&&nx.dataset.id===id){nx.remove();tr.classList.remove('xon');return;}
  var d=getD(id);if(!d||!DB.debtors.some(function(x){return x.id===id}))return;var x=document.createElement('tr');x.className='xrow';x.dataset.id=id;
  var td=document.createElement('td');td.colSpan=tr.cells.length;td.innerHTML=lmpTxHtml(d);x.appendChild(td);tr.parentNode.insertBefore(x,tr.nextSibling);tr.classList.add('xon');}

/* แชร์เงิน: แตกแถวเหมือนสัญญา */
function lmpShHtml(){var s=DB.shares;if(!s)return '<p class="muted">ไม่มีรายการแชร์</p>';var it=s.items.slice().sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0}),bal=0,own=0,pd=0,rows='';
  it.forEach(function(x){var up=!x.settle,a=up?x.mine:x.amt;if(!a)return;bal+=up?a:-a;if(up)own+=a;else pd+=a;
    rows+='<tr><td class="l">'+dmy(x.date)+'</td><td class="l">'+(x.title||'-')+(up&&x.payer!=='คุณ'?' <span class="muted">· '+x.payer+' จ่าย '+f(x.amt)+'</span>':'')+'</td><td class="l"><span class="tag '+(up?'tb">Dr':'tr">Cr')+'</span></td><td class="pos">'+(up?f(a):'')+'</td><td class="neg">'+(up?'':f(a))+'</td><td><b>'+f(bal)+'</b></td></tr>';});
  rows=rows.split('</tr>').filter(function(x){return x}).reverse().map(function(x){return x+'</tr>'}).join('');
  var ow=s.net<-0.005?-s.net:0;
  return '<div class="xsum"><div><small>Debit สะสม</small><b class="pos">'+f(own)+'</b></div><div><small>Credit สะสม</small><b class="neg">'+f(pd)+'</b></div><div><small>ยอดคงเหลือ</small><b class="pos">'+f(ow)+'</b></div></div>'+
   (s.settle&&s.settle.length?'<p class="muted">'+s.settle.map(function(x){return x.from+' → '+x.to+' <b>'+f(x.amt)+'</b>'}).join(' · ')+'</p>':'')+
   '<div class="tw"><table><tr><th class="l">วันที่</th><th class="l">รายการ</th><th class="l">ประเภท</th><th>Debit</th><th>Credit</th><th>คงเหลือ</th></tr>'+(rows||'<tr><td colspan="6" class="l muted">ยังไม่มีรายการ</td></tr>')+'</table></div>';}
function lmpExpSh(a){var tr=a.closest('tr'),nx=tr.nextElementSibling;if(nx&&nx.classList.contains('xrow')&&nx.dataset.id==='__sh'){nx.remove();tr.classList.remove('xon');return;}
  var x=document.createElement('tr');x.className='xrow';x.dataset.id='__sh';var td=document.createElement('td');td.colSpan=tr.cells.length;td.innerHTML=lmpShHtml();x.appendChild(td);tr.parentNode.insertBefore(x,tr.nextSibling);tr.classList.add('xon');}

/* เปิดเป็น popup แทนแตกแถว (ประกาศทีหลัง = ใช้ตัวนี้) */
function lmpExp(a,id){var d=getD(id);if(!d||!DB.debtors.some(function(x){return x.id===id}))return;showPop('📄 '+d.name,lmpTxHtml(d));}
function lmpExpSh(a){showPop('🍽 แชร์เงิน',lmpShHtml());}

/* ---- Mobile (≤768px): การ์ดแทนตาราง + bottom sheet (desktop ไม่เปลี่ยน) ---- */
function isM(){return !!(window.matchMedia&&matchMedia('(max-width:768px)').matches);}
function balCls(v){return v>0.005?'dr':v<-0.005?'cr':'z';}
function mTog(el){var n=el.nextElementSibling;if(!n)return;var o=n.style.display==='none';n.style.display=o?'':'none';var a=el.querySelector('.ar');if(a&&a.textContent)a.textContent=o?'▾':'▸';}
function mRow(tag,cls,title,sub,amt,acls,bal){return '<div class="mt"><div><span class="tag '+cls+'">'+tag+'</span>'+title+'<div class="md">'+sub+'</div></div><div class="mr"><span class="'+acls+'">'+amt+'</span>'+(bal!=null?'<div class="md">คงเหลือ '+bal+'</div>':'')+'</div></div>';}
function mSum(a,b,c){return '<div class="msum"><div class="s1"><small>Debit สะสม</small><b class="dr">'+f(a)+'</b></div><div class="s2"><small>Credit สะสม</small><b class="cr">'+f(b)+'</b></div><div class="s3"><small>คงเหลือ</small><b class="'+balCls(c)+'">'+f(c)+'</b></div></div>';}
function lmpCards(){var box=$('cCards');if(!box){var t=$('cTbl');if(!t)return;box=document.createElement('div');box.id='cCards';t.parentNode.insertBefore(box,t.nextSibling);}
  var L=DB.debtors.map(function(d){return {d:d,c:calc(d,0,0)}}).sort(function(a,b){var x=isClosed(a.d,a.c)?1:0,y=isClosed(b.d,b.c)?1:0;return x-y||(b.d.start||'').localeCompare(a.d.start||'')});
  var card=function(nm,sub,bal,cl,oc){return '<div class="mc'+(cl?' off':'')+'" onclick="'+oc+'"><div><div class="mn">'+nm+'</div><div class="md">'+sub+'</div></div><div class="mr"><b class="'+balCls(bal)+'">'+f(bal)+'</b><div class="md">คงเหลือ</div></div></div>';};
  var S=DB.shares,so=S?-S.net:0,act=Math.abs(so)>0.005,shC=S?card('🍽 แชร์เงิน',S.items.length+' รายการ · '+(act?'🟢 ค้างอยู่':'✅ เคลียร์แล้ว'),so,!act,'lmpExpSh(this)'):'',h=[],put=0;
  L.forEach(function(o){var d=o.d,c=o.c,cl=isClosed(d,c);if(cl&&!put&&shC&&act){h.push(shC);put=1;}
    var ia=typeof instAt==='function'?instAt(d,today()):+d.inst,sub=(d.kind==='card'?'ผ่อนบัตร '+f(ia)+' · '+(+d.rate||0)+'% · '+(d.months||(d.rows||[]).length||'-')+' เดือน':ia>0?'ค่างวด '+f(ia):'ไม่กำหนดค่างวด')+(d.start&&d.start>today()?' · เริ่ม '+dmy(d.start):'')+' · '+(cl?'✅ ปิดแล้ว':'🟢 ผ่อนอยู่');
    h.push(card(d.name,sub,c.P,cl,"lmpExp(this,'"+d.id+"')"));});
  if(shC&&!put)h.push(shC);box.innerHTML=h.join('');}
function lmpPerM(d){var C2=calc(d),P=C2.per.slice().reverse(),daily=!d.kind||d.kind==='daily';
  var h=P.map(function(p){var st=p.idx===1?'0000':p.b,tx=daily?txOf(d.id).filter(function(t){return t.date>=st&&t.date<p.nb}).reverse():[];
    return '<div class="mt mp'+(p.fc?' fc':'')+'" onclick="mTog(this)"><div><b><span class="ar">'+(tx.length?'▸':'')+'</span> '+(p.fc?'🔮 ':'')+dmy(p.b)+'</b><div class="md">ดอก '+f(p.int)+' · ดิว '+f(p.due)+' · '+(p.n||0)+' รายการ</div></div><div class="mr">'+(p.paid?'<span class="cr">Cr '+f(p.paid)+'</span>':'<span class="md">'+(p.fc?'คาดการณ์':'—')+'</span>')+'<div><b class="'+balCls(p.cP)+'">'+f(p.cP)+'</b></div></div></div>'+
      '<div class="msub" style="display:none">'+tx.map(function(t){var b=t.type==='borrow';return mRow(b?'Dr':'Cr',b?'tb':'tr',t.note||(b?'Debit':'Credit'),dmy(t.date),f(t.amt),b?'dr':'cr',null)}).join('')+'</div>';}).join('');
  return '<div class="mc mcol" onclick="mTog(this)"><div class="mn"><span class="ar">▸</span> 📅 สรุปรายงวด</div><div class="md">แตะเพื่อเปิด</div></div><div class="mlist" style="display:none">'+h+'</div>';}
function lmpTxHtmlM(d){var X=lmpTxRows(d),c=X.c,bal=+d.openP||0,Rr=[];if(bal)Rr.push(mRow('ยกมา','ti','ยอดยกมา',dmy(d.start||''),f(bal),'dr',f(bal)));
  X.E.forEach(function(e){var up=e.t!=='repay';bal+=up?e.amt:-e.amt;Rr.push(mRow(e.t==='int'?'ดอก':up?'Dr':'Cr',e.t==='int'?'ti':up?'tb':'tr',e.desc||(up?'Debit':'Credit'),dmy(e.date),f(e.amt),up?'dr':'cr',f(bal)));});
  Rr.reverse();return mSum(c.tot.lent,c.tot.paid,c.P)+'<div class="mlist">'+(Rr.join('')||'<p class="md" style="padding:10px;margin:0">ยังไม่มีรายการ</p>')+'</div>'+lmpPerM(d);}
function lmpShHtmlM(){var s=DB.shares;if(!s)return '<p class="muted">ไม่มีรายการแชร์</p>';var it=s.items.slice().sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0}),bal=0,own=0,pd=0,Rr=[];
  it.forEach(function(x){var up=!x.settle,a=up?x.mine:x.amt;if(!a)return;bal+=up?a:-a;if(up)own+=a;else pd+=a;Rr.push(mRow(up?'Dr':'Cr',up?'tb':'tr',x.title||'-',dmy(x.date)+(up&&x.payer!=='คุณ'?' · '+x.payer+' จ่าย '+f(x.amt):''),f(a),up?'dr':'cr',f(bal)));});
  Rr.reverse();var ow=s.net<-0.005?-s.net:0;
  return mSum(own,pd,ow)+(s.settle&&s.settle.length?'<p class="md" style="margin:0 0 8px">'+s.settle.map(function(x){return x.from+' → '+x.to+' <b class="dr">'+f(x.amt)+'</b>'}).join(' · ')+'</p>':'')+'<div class="mlist">'+Rr.join('')+'</div>';}
function lmpDueM(){var L=DB.debtors.map(function(d){return dueNow(d)}).filter(function(x){return x&&x.due>0}),S=DB.shares,so=S&&S.net<-0.005?-S.net:0,t=0,td=today();
  var card=function(nm,sub,due,pd,lf,det){return '<div class="mi"><div class="mt mh" onclick="mTog(this)"><div><div class="mn"><span class="ar">▸</span> '+nm+'</div><div class="md">'+sub+'</div></div><div class="mr"><b class="'+balCls(lf)+'">'+f(lf)+'</b><div class="md">ดิว '+f(due)+' · <span class="cr">Cr '+f(pd)+'</span></div></div></div><div class="msub" style="display:none">'+det+'</div></div>';};
  var none='<p class="md" style="padding:8px 12px;margin:0">ยังไม่มีรายการในงวดนี้</p>';
  var h=L.map(function(x){t+=x.left;var d=x.d,det;
    if(d.kind==='card'||d.kind==='hist')det='<p class="md" style="padding:8px 12px;margin:0">ค่างวดผ่อน '+f(x.due)+'</p>';
    else{var c=calc(d),p=c.per.find(function(y){return y.b<=td&&td<y.nb})||c.per[0],st=x.open||!p||p.idx===1?'0000':p.b,en=p&&!x.open?p.nb:'9999';
      det=txOf(d.id).filter(function(t){return t.date>=st&&t.date<en&&t.date<=td}).reverse().map(function(t){var b=t.type==='borrow';return mRow(b?'Dr':'Cr',b?'tb':'tr',t.note||(b?'Debit':'Credit'),dmy(t.date),f(t.amt),b?'dr':'cr',null)}).join('')||none;}
    return card(d.name,x.open?'ไม่กำหนดวันคืน':x.end?'ภายใน '+dmy(x.end):'',x.due,x.paid,x.left,det);}).join('');
  if(so){t+=so;var it=S.items.slice().sort(function(a,b){return a.date<b.date?1:-1});h+=card('🍽 แชร์เงิน',S.items.length+' รายการ',so,0,so,it.map(function(x){var up=!x.settle,a=up?x.mine:x.amt;return a?mRow(up?'Dr':'Cr',up?'tb':'tr',x.title||'-',dmy(x.date),f(a),up?'dr':'cr',null):''}).join('')||none);}
  showPop('💡 ยอดที่ต้องคืนงวดนี้',h?h+'<div class="mfoot"><span>รวม</span><b class="'+balCls(t)+'">'+f(t)+'</b></div>':'<p class="muted">ไม่มียอดที่ต้องคืนงวดนี้</p>');}
(function(){var _d=lmpDue,_e=lmpExp,_s=lmpExpSh;
  lmpDue=function(){return isM()?lmpDueM():_d();};
  lmpExp=function(a,id){if(!isM())return _e(a,id);var d=getD(id);if(!d||!DB.debtors.some(function(x){return x.id===id}))return;showPop('📄 '+d.name+(d.kind==='card'?' <small class="muted">· '+(+d.rate||0)+'% · '+(d.months||(d.rows||[]).length||'-')+' เดือน</small>':''),lmpTxHtmlM(d));};
  lmpExpSh=function(a){if(!isM())return _s(a);showPop('🍽 แชร์เงิน',lmpShHtmlM());};})();

/* ซ่อน/แสดงสัญญาที่ปิดแล้ว (จำค่าในเบราว์เซอร์นี้ระหว่างเปิดหน้า) */
var LMP_HC=true;
function lmpHideBar(){var t=$('cTbl');if(!t)return;var card=t.closest('.card'),h=card&&card.querySelector('h3');if(h&&!$('hcBtn')){h.style.display='flex';h.style.justifyContent='space-between';h.style.alignItems='center';h.insertAdjacentHTML('beforeend','<label id="hcBtn" style="font-size:13px;font-weight:400;display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" onchange="LMP_HC=this.checked;lmpApplyHC()" style="width:auto"> ซ่อนที่ปิดแล้ว</label>');}
  var cb=$('hcBtn')&&$('hcBtn').querySelector('input');if(cb)cb.checked=LMP_HC;lmpApplyHC();}
function lmpApplyHC(){document.querySelectorAll('#cTbl tr.closed,#cCards .mc.off').forEach(function(e){e.style.display=LMP_HC?'none':'';});}
