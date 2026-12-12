const STORE_KEY='leadleak_web_leads_v1';
const $=id=>document.getElementById(id);
const statuses={new:'جديد',interested:'مهتم',follow:'متابعة',won:'تم البيع',lost:'غير مهتم'};
let leads=[];
let deferredInstall=null;
const today=()=>new Date().toISOString().slice(0,10);
function read(){try{leads=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');if(!Array.isArray(leads))leads=[]}catch{leads=[]}}
function write(){localStorage.setItem(STORE_KEY,JSON.stringify(leads));render()}
function safe(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function render(){
 $('totalStat').textContent=leads.length;
 $('followStat').textContent=leads.filter(x=>['new','interested','follow'].includes(x.status)).length;
 $('todayStat').textContent=leads.filter(x=>x.date===today()&&!['won','lost'].includes(x.status)).length;
 $('wonStat').textContent=leads.filter(x=>x.status==='won').length;
 const q=$('searchInput').value.trim().toLowerCase(),f=$('statusFilter').value;
 const shown=leads.filter(x=>(f==='all'||x.status===f)&&[x.name,x.phone,x.source,x.note].join(' ').toLowerCase().includes(q)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
 $('leadList').innerHTML=shown.length?shown.map(x=>`<article class="lead-card">
 <div><div class="lead-title"><h3>${safe(x.name)}</h3><span class="pill ${x.status==='won'?'won':x.status==='lost'?'lost':''}">${statuses[x.status]||'جديد'}</span></div>
 <div class="lead-meta"><span>☎ ${safe(x.phone||'لا يوجد رقم')}</span><span>المصدر: ${safe(x.source||'غير محدد')}</span>${x.date?`<span class="due">موعد المتابعة: ${safe(x.date)}${x.date<today()&&!['won','lost'].includes(x.status)?' · متأخرة':''}</span>`:''}${x.url?`<a href="${safe(x.url)}" target="_blank" rel="noopener">فتح الرابط</a>`:''}</div>
 ${x.note?`<p class="lead-note">${safe(x.note)}</p>`:''}</div>
 <div class="lead-actions"><button class="small-btn" data-edit="${x.id}">تعديل</button><button class="small-btn danger" data-delete="${x.id}">حذف</button></div></article>`).join(''):'<div class="empty"><span>✦</span><b>لا توجد نتائج</b><p>جرّب تغيير البحث أو أضف عميلًا جديدًا.</p></div>';
 document.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>openEdit(b.dataset.edit)));
 document.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>{if(confirm('هل تريد حذف هذا العميل؟')){leads=leads.filter(x=>x.id!==b.dataset.delete);write()}}));
}
function openNew(){ $('leadForm').reset();$('leadId').value='';$('dialogTitle').textContent='إضافة عميل محتمل';$('formError').textContent='';$('leadDialog').showModal();$('leadName').focus()}
function openEdit(id){const x=leads.find(v=>v.id===id);if(!x)return;$('leadForm').reset();$('leadId').value=x.id;$('dialogTitle').textContent='تعديل بيانات العميل';$('leadName').value=x.name;$('leadPhone').value=x.phone||'';$('leadSource').value=x.source||'';$('leadStatus').value=x.status||'new';$('leadDate').value=x.date||'';$('leadNote').value=x.note||'';$('leadUrl').value=x.url||'';$('formError').textContent='';$('leadDialog').showModal()}
$('newLeadBtn').addEventListener('click',openNew);
$('closeDialog').addEventListener('click',()=>$('leadDialog').close());
$('cancelBtn').addEventListener('click',()=>$('leadDialog').close());
$('leadForm').addEventListener('submit',e=>{e.preventDefault();const name=$('leadName').value.trim();if(!name){$('formError').textContent='يرجى إدخال اسم العميل.';return}const id=$('leadId').value;const old=leads.find(x=>x.id===id);const item={id:id||crypto.randomUUID(),name,phone:$('leadPhone').value.trim(),source:$('leadSource').value,note:$('leadNote').value.trim(),status:$('leadStatus').value,date:$('leadDate').value,url:$('leadUrl').value.trim(),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};if(id)leads=leads.map(x=>x.id===id?item:x);else leads.unshift(item);write();$('leadDialog').close()});
$('searchInput').addEventListener('input',render);$('statusFilter').addEventListener('change',render);
$('exportBtn').addEventListener('click',()=>{const headers=['الاسم','الهاتف','المصدر','الحالة','موعد المتابعة','ملاحظات','الرابط'];const rows=leads.map(x=>[x.name,x.phone,x.source,statuses[x.status],x.date,x.note,x.url]);const csv='\uFEFF'+[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='LeadLeak-customers.csv';a.click();URL.revokeObjectURL(a.href)});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('installBtn').hidden=false});
$('installBtn').addEventListener('click',async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$('installBtn').hidden=true});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
read();render();