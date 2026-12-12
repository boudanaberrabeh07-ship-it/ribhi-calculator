(() => {
  if (window.__leadLeakObserverInstalled) return;
  window.__leadLeakObserverInstalled = true;

  const seen = new Set();
  const MESSAGE_SELECTOR = ".message-out, .message-in";

  function getChat() {
    const header = document.querySelector("#main header") || document.querySelector("header");
    let name = "";
    if (header) {
      const candidates = header.querySelectorAll("[title], span");
      for (const el of candidates) {
        const value = (el.getAttribute("title") || el.textContent || "").trim();
        if (value && value.length < 100 && !/^(online|last seen|متصل|آخر ظهور)$/i.test(value)) {
          name = value.split("\n")[0].trim();
          if (name) break;
        }
      }
    }
    const url = location.href;
    const phoneMatch = (name + " " + url).match(/(?:\+?\d[\d\s().-]{7,}\d)/);
    const phone = phoneMatch ? phoneMatch[0].replace(/[^\d+]/g, "") : "";
    const identity = phone || name || url;
    return {
      name: name || phone || "محادثة WhatsApp",
      phone,
      url,
      key: "wa:" + identity + "|" + url.split("?")[0]
    };
  }

  async function updateLead(direction, chat, messageEl) {
    const id = messageEl.getAttribute("data-id") ||
      messageEl.getAttribute("data-pre-plain-text") ||
      messageEl.getAttribute("data-testid") ||
      (direction + "|" + chat.key + "|" + Math.round(performance.now()));
    if (seen.has(id)) return;
    seen.add(id);

    const data = await chrome.storage.local.get({ leadleakLeads: [] });
    const leads = Array.isArray(data.leadleakLeads) ? data.leadleakLeads : [];
    let lead = leads.find(x => x.waChatKey === chat.key);
    const now = new Date().toISOString();

    if (direction === "out") {
      if (lead) {
        lead.name = chat.name;
        lead.phone = chat.phone || lead.phone || "";
        lead.url = chat.url;
        lead.lastOutgoingAt = now;
        lead.repliedAt = null;
        lead.status = "new";
        lead.note = "تم رصد رسالة صادرة. بانتظار رد العميل.";
      } else {
        lead = {
          id: "wa-" + (crypto.randomUUID ? crypto.randomUUID() : Date.now()),
          name: chat.name,
          phone: chat.phone,
          source: "WhatsApp",
          note: "تم رصد رسالة صادرة. بانتظار رد العميل.",
          url: chat.url,
          status: "new",
          waChatKey: chat.key,
          lastOutgoingAt: now,
          repliedAt: null,
          createdAt: now
        };
        leads.unshift(lead);
      }
    } else {
      if (!lead || !lead.lastOutgoingAt) return;
      lead.repliedAt = now;
      lead.status = "replied";
      lead.note = "وصل رد من العميل.";
    }
    await chrome.storage.local.set({ leadleakLeads: leads });
  }

  function collectMessageElements(node) {
    if (!(node instanceof Element)) return [];
    const found = new Set();
    const closest = node.closest(MESSAGE_SELECTOR);
    if (closest) found.add(closest);
    if (node.matches(MESSAGE_SELECTOR)) found.add(node);
    node.querySelectorAll(MESSAGE_SELECTOR).forEach(el => found.add(el));
    return [...found];
  }

  let processing = Promise.resolve();
  const observer = new MutationObserver(records => {
    const messages = new Set();
    for (const record of records) {
      for (const node of record.addedNodes) {
        collectMessageElements(node).forEach(el => messages.add(el));
      }
      if (record.target instanceof Element) {
        collectMessageElements(record.target).forEach(el => messages.add(el));
      }
    }
    if (!messages.size) return;
    const chat = getChat();
    processing = processing.then(async () => {
      for (const el of messages) {
        const direction = el.classList.contains("message-out") ? "out" :
          el.classList.contains("message-in") ? "in" : "";
        if (direction) await updateLead(direction, chat, el);
      }
    }).catch(() => {});
  });

  function start() {
    if (!document.body) return;
    observer.observe(document.body, { childList: true, subtree: true });
    chrome.storage.local.set({ leadleakWhatsAppReady: true, leadleakWhatsAppReadyAt: new Date().toISOString() });
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();