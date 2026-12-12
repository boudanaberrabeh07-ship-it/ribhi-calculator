(function () {
  "use strict";
  const dataUrl = "./data/market-signals.json";
  let signals = [];

  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function addSignal(item) {
    try {
      const key = "ph_radar_signals_v1";
      const current = JSON.parse(localStorage.getItem(key) || "[]");
      current.unshift({
        id: Date.now(),
        name: item.title,
        source: "Google Trends — تلقائي",
        type: "ارتفاع اهتمام البحث (رصد تلقائي)",
        demand: 3,
        competition: 3,
        evidence: item.link || dataUrl,
        date: new Date().toISOString()
      });
      localStorage.setItem(key, JSON.stringify(current));
      const message = document.getElementById("autoMessage");
      if (message) message.textContent = "أضيفت الإشارة إلى سجل الرادار المحلي. تحقق من الطلب والمنافسة قبل الشراء.";
    } catch (error) {
      alert("تعذر حفظ الإشارة في هذا المتصفح.");
    }
  }

  function render(data) {
    const status = document.getElementById("autoStatus");
    const count = document.getElementById("autoCount");
    const updated = document.getElementById("autoUpdated");
    const message = document.getElementById("autoMessage");
    const list = document.getElementById("autoProducts");
    if (!list) return;

    signals = Array.isArray(data.items) ? data.items : [];
    status.textContent = "متصل";
    count.textContent = String(signals.length);
    updated.textContent = data.updated_at ? new Date(data.updated_at).toLocaleString("ar-DZ") : "—";
    message.textContent = "المصدر: " + (data.source_label || "Google Trends الجزائر") + " · آخر لقطة بيانات منشورة";
    list.replaceChildren();

    if (!signals.length) {
      list.appendChild(el("p", "small", "لم تُنشر إشارات بعد. سيتم ملء القائمة بعد أول تشغيل ناجح للتحديث المجدول."));
      return;
    }

    signals.slice(0, 30).forEach(function (item) {
      const card = el("article", "product");
      const meta = el("div", "meta");
      meta.appendChild(el("span", "pill", "اكتشاف تلقائي"));
      meta.appendChild(el("span", "pill", item.category || "بحث رائج"));
      card.appendChild(meta);
      card.appendChild(el("h4", "", item.title));
      card.appendChild(el("div", "score", item.traffic || "رائج"));
      card.appendChild(el("p", "", item.description || "مصطلح بحث ظهر ضمن الاتجاهات الرائجة في الجزائر. تحقق من ارتباطه بمنتج قابل للبيع."));
      card.appendChild(el("p", "small", "تاريخ الرصد: " + (item.published || "غير محدد")));
      const actions = el("div", "actions");
      const save = el("button", "btn primary", "أضف إلى سجل الفرص");
      save.type = "button";
      save.addEventListener("click", function () { addSignal(item); });
      actions.appendChild(save);
      const verify = el("a", "btn secondary", "تحقق من الاتجاه");
      verify.href = "https://trends.google.com/trends/explore?geo=DZ";
      verify.target = "_blank";
      verify.rel = "noopener";
      actions.appendChild(verify);
      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  async function load(force) {
    const status = document.getElementById("autoStatus");
    const message = document.getElementById("autoMessage");
    if (!status) return;
    status.textContent = "جارٍ الاتصال";
    message.textContent = "يتم تحميل آخر بيانات السوق…";
    try {
      const response = await fetch(dataUrl + (force ? "?t=" + Date.now() : ""), { cache: "no-store" });
      if (!response.ok) throw new Error("ملف البيانات غير متاح");
      render(await response.json());
    } catch (error) {
      status.textContent = "غير متاح";
      message.textContent = "تعذر تحميل البيانات التلقائية. يمكن استخدام مصادر السوق أدناه مؤقتاً.";
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const refresh = document.getElementById("autoRefresh");
    if (refresh) refresh.addEventListener("click", function () { load(true); });
    load(false);
  });
})();