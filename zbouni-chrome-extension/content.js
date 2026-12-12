(() => {
  if (window.__leadLeakObserverInstalled) return;
  window.__leadLeakObserverInstalled = true;
  const seen = new Set();
  let activeChatKey = null;
  let activeLeadName = null;

  const getChat = () => {
    const header = document.querySelector('header');
    let name = "";
    if (header) {
      const candidate = header.querySelector('[title]');
      name = candidate?.getAttribute('title') || candidate?.textContent?.trim() || "";
    }
    name = name.split("\n")[0].trim().slice(0,100);
    const url = location.href;
    const phoneMatch = (name + " " + url).match(/(?:\+?\d[\d\s().-]{7,}\d)/);
    const phone = phoneMatch ? phoneMatch[0].replace(/[^\d+]/g,"") : "";
    const identity = phone || name || url;
    return {name: name || phone || "محادثة WhatsApp", phone, url, key: "wa:" + identity + "|" + url.split("?")[0]};
  };

  const saveOutgoing = async (chat) => {
    const data = await chrome.storage.local.get({leadleakLeads:[]});
    const leads = Array.isArray(data.leadleakLeads) ? data.leadleakLeads : [];
    let lead = leads.find(x => x.waChatKey === chat.key);
    const now = new Date().toISOString();
    if (lead) {
      lead.name = chat.name;
      lead.phone = chat.phone || lead.phone || "";
      lead.url = chat.url;
      lead.lastOutgoingAt = now;
      lead.repliedAt = null;
      lead.status = "new";
    } else {
      lead = {
        id: "wa-" + (crypto.randomUUID ? crypto.randomUUID() : Date.now()),
        name: chat.name, phone: chat.phone, source: "WhatsApp",
        note: "تم رصد رسالة صادرة. بانتظار رد العميل.",
        url: chat.url, status: "new", waChatKey: chat.key,
        lastOutgoingAt: now, repliedAt: null, createdAt: now
      };
      leads.unshift(lead);
    }
    await chrome.storage.local.set({leadleakLeads:leads});
  };

  const markReplied = async (chat) => {
    const data = await chrome.storage.local.get({leadleakLeads:[]});
    const leads = Array.isArray(data.leadleakLeads) ? data.leadleakLeads : [];
    const lead = leads.find(x => x.waChatKey === chat.key);
    if (!lead || !lead.lastOutgoingAt) return;
    lead.repliedAt = new Date().toISOString();
    lead.status = "replied";
    lead.note = "وصل رد من العميل.";
    await chrome.storage.local.set({leadleakLeads:leads});
  };

  const messageElements = (node) => {
    if (!(node instanceof Element)) return [];
    const found = [];
    if (node.matches(".message-out,.message-in")) found.push(node);
    node.querySelectorAll?.(".message-out,.message-in").forEach(el => found.push(el));
    return found;
  };

  const process = async (node) => {
    const chat = getChat();
    for (const el of messageElements(node)) {
      const direction = el.classList.contains("message-out") ? "out" :
                        el.classList.contains("message-in") ? "in" : "";
      if (!direction) continue;
      const id = el.getAttribute("data-id") || el.getAttribute("data-pre-plain-text") ||
                 (direction + "|" + el.innerText?.slice(0,80));
      if (!id || seen.has(id)) continue;
      seen.add(id);
      if (direction === "out") await saveOutgoing(chat);
      else await markReplied(chat);
    }
  };

  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) process(node);
    }
  });
  observer.observe(document.documentElement, {childList:true,subtree:true});
  window.addEventListener("hashchange", () => { activeChatKey = null; });
})();