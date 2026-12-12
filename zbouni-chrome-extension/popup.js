const $ = (id) => document.getElementById(id);
const statuses = [
  ["new","جديد"],["interested","مهتم"],["follow","متابعة"],["no_reply","بلا رد (48 ساعة)"],["replied","تم الرد"],["won","تم البيع"],["lost","غير مهتم"]
];
let leads = [];
const NO_REPLY_MS = 48 * 60 * 60 * 1000;

async function loadLeads(){
  const data = await chrome.storage.local.get({leadleakLeads:[]});
  leads = Array.isArray(data.leadleakLeads) ? data.leadleakLeads : [];
  render();
}
async function saveLeads(){
  await chrome.storage.local.set({leadleakLeads:leads});
  render();
}
function effectiveStatus(x){
  if(x.source === "WhatsApp" && x.lastOutgoingAt && !x.repliedAt &&
     Date.now() - new Date(x.lastOutgoingAt).getTime() >= NO_REPLY_MS) return "no_reply";
  return x.status || "new";
}
function escapeHtml(value=""){
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function render(){
  $("total").textContent = leads.length;
  $("follow").textContent = leads.filter(x => ["new","interested","follow","no_reply"].includes(effectiveStatus(x))).length;
  $("won").textContent = leads.filter(x => effectiveStatus(x) === "won").length;
  const q = $("search").value.trim().toLowerCase();
  const shown = leads.filter(x => [x.name,x.phone,x.source,x.note].join(" ").toLowerCase().includes(q));
  $("leads").innerHTML = shown.length ? shown.map(x => {
    const status = effectiveStatus(x);
    const age = x.lastOutgoingAt ? Math.max(0, Math.floor((Date.now()-new Date(x.lastOutgoingAt).getTime())/3600000)) : null;
    return `<article class="lead">
      <div class="lead-top"><strong>${escapeHtml(x.name)}</strong><span class="local">${escapeHtml(statuses.find(s=>s[0]===status)?.[1] || "جديد")}</span></div>
      <small>${escapeHtml(x.phone || "دون رقم")} · ${escapeHtml(x.source || "مصدر غير محدد")}</small>
      ${x.source === "WhatsApp" && age !== null ? `<small>آخر رسالة صادرة منذ ${age} ساعة</small>` : ""}
      ${x.date ? `<small>موعد المتابعة: ${escapeHtml(x.date)}</small>` : ""}
      ${x.note ? `<small>${escapeHtml(x.note)}</small>` : ""}
      ${x.url ? `<small><a href="${escapeHtml(x.url)}" target="_blank" rel="noreferrer">فتح المحادثة / الرابط</a></small>` : ""}
      <div class="lead-actions">
        <select data-status="${x.id}" aria-label="حالة العميل">${statuses.map(s=>`<option value="${s[0]}" ${status===s[0]?"selected":""}>${s[1]}</option>`).join("")}</select>
        <button class="delete" data-delete="${x.id}">حذف</button>
      </div>
    </article>`;
  }).join("") : '<div class="empty">لا توجد نتائج مطابقة.</div>';
  document.querySelectorAll("[data-status]").forEach(el=>el.addEventListener("change",async()=>{
    const item=leads.find(x=>x.id===el.dataset.status);
    if(item){item.status=el.value;if(el.value==="replied")item.repliedAt=new Date().toISOString();await saveLeads();}
  }));
  document.querySelectorAll("[data-delete]").forEach(el=>el.addEventListener("click",async()=>{
    leads=leads.filter(x=>x.id!==el.dataset.delete);await saveLeads();
  }));
}
$("leadForm").addEventListener("submit",async(e)=>{
  e.preventDefault();
  const name=$("name").value.trim();
  if(!name){$("formMsg").textContent="أدخل اسم العميل.";return;}
  leads.unshift({id:crypto.randomUUID(),name,phone:$("phone").value.trim(),source:$("source").value.trim(),note:$("note").value.trim(),date:$("date").value,url:$("url").value,status:"new",createdAt:new Date().toISOString()});
  await saveLeads();$("leadForm").reset();$("formMsg").textContent="تم حفظ العميل في هذا المتصفح.";
});
$("search").addEventListener("input",render);
$("pageUrl").addEventListener("click",async()=>{
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(tab?.url){$("url").value=tab.url;$("formMsg").textContent="تم إرفاق رابط الصفحة الحالية.";}
    else{$("formMsg").textContent="تعذر قراءة رابط هذه الصفحة.";}
  }catch{$("formMsg").textContent="تعذر قراءة رابط هذه الصفحة.";}
});
async function updateWhatsAppStatus(){
  try{
    const tabs=await chrome.tabs.query({url:"https://web.whatsapp.com/*"});
    $("waStatus").textContent=tabs.length ? "WhatsApp Web مفتوح — افتح محادثة وأرسل رسالة لتسجيلها." : "افتح web.whatsapp.com في Chrome لتفعيل الالتقاط.";
  }catch{$("waStatus").textContent="تعذر التحقق من اتصال WhatsApp Web.";}
}
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==="local" && changes.leadleakLeads){leads=changes.leadleakLeads.newValue||[];render();}
});
loadLeads();updateWhatsAppStatus();
setInterval(()=>{render();},60000);