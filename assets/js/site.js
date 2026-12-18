"use strict";
(() => {
  const cfg = window.VJ_CONFIG || {};
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const name = document.body.dataset.page;
  const nav = $("navigation");
  const menu = document.querySelector(".menu");
  const setMenu = open => {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
  };
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", e => {
    if (e.target !== menu) setMenu(false);
  });
  const live = cfg.launchEnabled === true && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.supabaseUrl) && !!cfg.publishableKey;
  document.querySelectorAll("[data-preview]").forEach(n => n.hidden = live);
  const today = () => new Date(Date.now() + 7200000).toISOString().slice(0,10);

  document.querySelectorAll("[data-gallery]").forEach(g => {
    const picks = Array.from(g.querySelectorAll("[data-pick]"));
    const panels = Array.from(g.querySelectorAll("[data-panel]"));
    let active = 0;
    function select(index, focus = false) {
      active = (index + panels.length) % panels.length;
      picks.forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === active));
        panels[i].hidden = i !== active;
      });
      panels[active].querySelector("img").loading = "eager";
      if (focus) picks[active].focus();
    }
    picks.forEach((button, i) => {
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", e => {
        const keys = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:picks.length-1};
        if (Object.prototype.hasOwnProperty.call(keys,e.key)) {
          e.preventDefault();
          select(keys[e.key], true);
        }
      });
    });
    g.querySelectorAll("[data-dir]").forEach(b =>
      b.addEventListener("click", () => select(active + Number(b.dataset.dir))));
    let start;
    g.addEventListener("touchstart", e => {
      start = e.touches.length === 1 && e.target.closest("figure") ? e.touches[0] : null;
    }, {passive:true});
    g.addEventListener("touchend", e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(48, Math.abs(dy)*1.5)) select(active + (dx < 0 ? 1 : -1));
      start = null;
    }, {passive:true});
    const requested = picks.findIndex(b => b.dataset.pick === params.get("space"));
    if (requested > 0) select(requested);
  });

  const money = value => Number.isFinite(value) && value >= 0
    ? new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(value)
    : "To be confirmed";
  document.querySelectorAll("[data-rate]").forEach(box => {
    const row = cfg.rates && cfg.rates[box.dataset.rate];
    if (!row || !row.confirmedFor) return;
    box.querySelector("[data-term]").textContent = row.confirmedFor;
    box.querySelector("[data-monthly]").textContent = money(row.monthly);
    box.querySelector("[data-deposit]").textContent = money(row.deposit);
    if (row.inclusions) box.querySelector("[data-inclusions]").textContent = row.inclusions;
  });
  if ($("accreditation")) {
    const a = cfg.accreditation;
    if (a && a.scope && a.statement && /^https:\/\/[^\s]+$/.test(a.evidenceUrl) &&
        /^\d{4}-\d{2}-\d{2}$/.test(a.validUntil) && a.validUntil >= today()) {
      const source = document.createElement("a");
      source.href = a.evidenceUrl;
      source.textContent = "View evidence";
      $("accreditation").textContent = a.scope + " — " + a.statement + " (valid through " + a.validUntil + "). ";
      $("accreditation").append(source);
    }
    if (cfg.security) $("security").textContent = cfg.security;
  }
  if ($("campus")) {
    const campuses = {ufs:["UFS","205 Nelson Mandela Drive"], cut:["CUT","20 President Brand Street"]};
    const origin = cfg.address || cfg.area;
    $("origin").textContent = origin;
    $("address").textContent = origin;
    $("map").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(origin);
    if (cfg.transport) $("transport").textContent = cfg.transport;
    function directions() {
      const [label, addr] = campuses[$("campus").value];
      $("destination").textContent = label + " · " + addr;
      const query = new URLSearchParams({api:"1",origin,destination:addr + ", Bloemfontein, South Africa",travelmode:$("mode").value});
      $("route").href = "https://www.google.com/maps/dir/?" + query.toString();
    }
    $("campus").addEventListener("change", directions);
    $("mode").addEventListener("change", directions);
    directions();
  }

  const number = String(cfg.whatsappNumber || "").replace(/\D/g,"");
  const canChat = /^27[6-8]\d{8}$/.test(number);
  const chat = text => "https://wa.me/" + (canChat ? number : "") + "?text=" + encodeURIComponent(text);
  if ($("whatsapp")) {
    if (canChat) $("whatsapp").href = chat("Hi V&J, I have a question about student accommodation at Waldorf in Bloemfontein.");
    else {
      $("whatsapp").href = "../contact/#message";
      $("whatsapp").setAttribute("aria-label","Prepare an enquiry");
    }
  }
  if ($("channels")) {
    const channels = $("channels");
    channels.textContent = "";
    const add = (url,title) => {
      const a = document.createElement("a");
      a.href = url;
      a.textContent = title;
      channels.append(a);
    };
    if (cfg.phone) add("tel:" + cfg.phone.replace(/\s/g,""),cfg.phone);
    if (cfg.email) add("mailto:" + cfg.email,cfg.email);
    if (canChat) add(chat("Hi V&J, I'd like to ask about Waldorf."),"Chat on WhatsApp");
    if (!channels.children.length) channels.textContent = "Direct contact details are awaiting confirmation.";
  }
  const form = $("enquiry");
  if (!form) return;
  const visit = name === "viewing";
  const rooms = {single:"a single room", shared:"a sharing room"};
  const topics = {
    general:"Please confirm room availability and move-in dates",
    rates:"Please send a written quote covering monthly rent, deposit, utilities, Wi-Fi and all other fees",
    travel:"Please confirm the entrance, transport options and costs for getting to campus",
    funding:"Please send current accreditation evidence and the funding arrangements for this intake",
    access:"Please confirm the visitor rules, security arrangements and after-hours contact",
    admissions:"Please confirm when applications open and what I need to apply"
  };
  const spaces = {kitchen:"kitchen",bathroom:"bathroom",study:"study area",lounge:"lounge"};
  const known = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);
  if (known(rooms,params.get("room"))) $("room").value = params.get("room");
  if (visit) {
    $("day").min = today();
    if (known(spaces,params.get("space"))) $("extra").value = "Could I also see the " + spaces[params.get("space")] + "?";
    ["time","day"].forEach(id => $(id).addEventListener("input", () => $("time").setCustomValidity("")));
  } else if (known(topics,params.get("topic"))) $("topic").value = params.get("topic");
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (visit) {
      const when = Date.parse($("day").value + "T" + $("time").value + ":00+02:00");
      if (!Number.isFinite(when) || when <= Date.now()) {
        $("time").setCustomValidity("Choose a future date and time in South Africa.");
        $("time").reportValidity();
        return;
      }
    }
    const room = rooms[$("room").value] || "either room type";
    const subject = visit ? "Waldorf viewing request" : "Waldorf enquiry";
    const detail = visit
      ? "Could I arrange a viewing on " + $("day").value + " at " + $("time").value + " SAST? Visitors including me: " + $("party").value + ". Please confirm the time and meeting point."
      : topics[$("topic").value] + ".";
    const message = ["Hi V&J, I'm interested in " + room + " at Waldorf, Bloemfontein.", detail, $("extra").value.trim()].filter(Boolean).join("\n");
    $("draft").textContent = message;
    $("share").href = chat(message);
    $("share").textContent = canChat ? "Open WhatsApp" : "Share via WhatsApp";
    $("send-info").textContent = canChat ? "WhatsApp to V&J · " + cfg.phone : "Choose the correct recipient in WhatsApp.";
    $("email").hidden = !cfg.email;
    if (cfg.email) $("email").href = "mailto:" + cfg.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message);
    form.hidden = true;
    $("copy-status").textContent = "";
    $("outbox").hidden = false;
    $("outbox").querySelector("h3").focus();
  });
  $("edit").addEventListener("click", () => {
    $("outbox").hidden = true;
    form.hidden = false;
    form.querySelector("input,select").focus();
  });
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("draft").textContent);
      $("copy-status").textContent = "Message copied.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("draft"));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      $("copy-status").textContent = "Use Copy on the selected message.";
    }
  });
})();
