"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.VJ_CONFIG || {};
  const live = cfg.launchEnabled === true && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.supabaseUrl) && !!cfg.publishableKey;
  const page = document.body.dataset.page;
  const admin = page === "admin";
  const form = $("application");
  const steps = form ? Array.from(form.querySelectorAll("[data-step]")) : [];
  const storeKey = "vj.preview.reference.v1";
  const labels = {
    full_name:"Full name",phone:"Mobile",institution:"Institution",course:"Course",study_year:"Study year",
    academic_year:"Academic year",room_preference:"Room preference",move_in:"Move-in date",funding:"Funding source"
  };
  const states = {
    submitted:"Your application has been received. Keep this reference.",
    under_review:"The team is checking your details. Watch your email for requests.",
    offered:"Check the terms of your written offer before accepting.",
    declined:"Contact the team if you need clarification about the decision.",
    withdrawn:"This application is no longer active."
  };
  const set = (id, text) => { if ($(id)) $(id).textContent = text; };
  const format = key => key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g," ");
  let session = null, previewChecked = false, previewCode = "", pendingEmail = "", step = 0, busy = false;
  const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const field = key => form.elements.namedItem(key);
  function pair(dl,label,value) {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    dl.append(dt,dd);
  }
  function data() {
    const record = {};
    Object.keys(labels).forEach(key => record[key] = field(key).value.trim());
    return record;
  }
  function sync() {
    const approved = live ? !!session : previewChecked;
    if (form) $("submit-application").disabled = !approved || busy;
    if ($("load-applications")) {
      $("load-applications").hidden = !session;
      $("load-applications").disabled = !session || busy;
    }
    $("auth-panel").hidden = approved || (!live && !form);
    $("signed-in").hidden = !approved;
    $("auth-email").disabled = approved || !live;
    $("auth-code").disabled = approved || $("code-panel").hidden;
    $("auth-code").required = !$("auth-code").disabled;
    ["next","back","send-code","verify-code","sign-out"].forEach(id => {
      if ($(id)) $(id).disabled = busy;
    });
  }
  async function api(path,method,body,authenticated = false,returnRows = false) {
    if (!live) throw new Error("Online admissions are closed.");
    const headers = {apikey:cfg.publishableKey, "Content-Type":"application/json"};
    if (authenticated) {
      if (!session) throw new Error("Please verify your email first.");
      headers.Authorization = "Bearer " + session.access_token;
    }
    if (returnRows) headers.Prefer = "return=representation";
    const result = await fetch(cfg.supabaseUrl + path,{
      method,headers,cache:"no-store",body:body === undefined ? undefined : JSON.stringify(body)
    });
    if (!result.ok) {
      if (result.status === 409) throw new Error("An application may already exist for this year. Check Track application.");
      if (result.status === 429) throw new Error("Please wait before trying again.");
      if (result.status === 401 && authenticated) {
        session = null;
        clearCode();
        set("records","");
        throw new Error("Your session has expired. Verify your email again.");
      }
      throw new Error("We could not confirm your request. Check your details and try again.");
    }
    const text = await result.text();
    return text ? JSON.parse(text) : null;
  }
  async function run(id,action) {
    if (busy) return;
    busy = true;
    sync();
    set(id,"");
    try { await action(); }
    catch (e) { set(id,e instanceof TypeError ? "Connection failed. Check your connection, then try again." : e.message); }
    finally { busy = false; sync(); }
  }
  function clearCode(){
    previewCode = "";
    pendingEmail = "";
    $("auth-code").value = "";
    $("code-panel").hidden = true;
    $("auth-email").readOnly = false;
    set("auth-status","");
  }
  function resetAccess() {
    session = null;
    previewChecked = false;
    clearCode();
    if (live) $("auth-email").value = "";
    set("records","");
    set("account-label","");
    sync();
  }
  function showTracking() {
    $("local-record").hidden = false;
    let ref = "";
    try { ref = sessionStorage.getItem(storeKey) || ""; } catch { /* private session */ }
    const valid = /^PREVIEW-[0-9A-F]{8}$/.test(ref);
    set("local-text",valid
      ? ref + " · Preview complete. Nothing was sent to V&J. No room has been reserved."
      : "No preview in this tab. Complete a sample application to see its reference here.");
    $("clear-preview").hidden = !valid;
  }
  if (live) {
    set("launch-status",form ? "Verify your email at the final step to submit." : "Use your email to request a verification code.");
  } else if (form) {
    set("launch-status","Preview only. Use example details. No email or application will be sent. Only a test reference is kept in this tab.");
    $("auth-panel").querySelector(".kicker").textContent = "EMAIL VERIFICATION PREVIEW";
    $("auth-email").value = "student@example.com";
    $("auth-email").autocomplete = "off";
    $("auth-code").autocomplete = "off";
    $("auth-code").parentElement.firstChild.textContent = "Example code";
    $("auth-email").parentElement.firstChild.textContent = "Example email";
    set("send-code","Show example code");
    set("verify-code","Check example code");
    set("submit-application","Finish preview");
    set("sign-out","Reset example code");
    $("auth-panel").insertAdjacentHTML("beforebegin",'<p class="note" id="demo-note">This is a rehearsal. The code is shown here and does not verify an email address.</p>');
    field("consent").parentElement.querySelector("span").textContent = "I understand that this preview will not submit an application or reserve a bed.";
  } else if (admin) {
    set("launch-status","Staff access is offline. No applicant records are available.");
  } else {
    set("launch-status","Live tracking is closed. Only a sample reference from this browser tab can be shown.");
    showTracking();
    $("clear-preview").addEventListener("click", () => {
      try { sessionStorage.removeItem(storeKey); } catch { /* no storage */ }
      showTracking();
    });
  }

  $("auth-email").addEventListener("input", () => {clearCode(); sync();});
  $("send-code").addEventListener("click", () => run("auth-status", async () => {
    clearCode();
    if (!live) {
      if (!form) return;
      previewCode = String(100000 + random() % 900000);
      set("auth-status","Example code " + previewCode + ". No email sent.");
    } else {
      if (!$("auth-email").reportValidity()) return;
      pendingEmail = $("auth-email").value.trim();
      $("auth-email").readOnly = true;
      try {
        await api("/auth/v1/otp","POST",{email:pendingEmail,create_user:!!form});
      } finally { $("auth-email").readOnly = false; }
      set("auth-status","Check your inbox for the verification code.");
    }
    $("code-panel").hidden = false;
    sync();
    $("auth-code").focus();
  }));
  $("verify-code").addEventListener("click", () => run("auth-status", async () => {
    const token = $("auth-code").value.trim();
    if (!live) {
      if (!form || !previewCode || token !== previewCode) {
        set("auth-status","Try the example code again or show a new example code.");
        return;
      }
      previewChecked = true;
      set("account-label","Preview code matched. No email was verified.");
    } else {
      if (!pendingEmail || !/^\d{6,10}$/.test(token)) throw new Error("Enter the numeric code in your email.");
      const email = pendingEmail;
      $("auth-email").readOnly = true;
      let result;
      try { result = await api("/auth/v1/verify","POST",{email,token,type:"email"}); }
      finally { $("auth-email").readOnly = false; }
      if (!result || !result.access_token || !result.user || !result.user.id || !result.user.email) throw new Error("Verification failed.");
      if (admin && (!result.user.app_metadata || result.user.app_metadata.vj_role !== "admin")) throw new Error("Staff access is restricted.");
      session = result;
      set("account-label","Verified · " + result.user.email);
    }
    clearCode();
    if (!form && live) await load();
  }));
  $("sign-out").addEventListener("click", () => run("auth-status", async () => {
    try { if (live && session) await api("/auth/v1/logout","POST",undefined,true); }
    finally {
      resetAccess();
      if (form && live) {form.reset();step = 0;render();}
    }
  }));
  function render(focus = false) {
    steps.forEach((s,i) => s.hidden = i !== step);
    const last = step === steps.length-1;
    $("next").hidden = last;
    $("back").hidden = step === 0;
    $("progress").textContent = "";
    steps.forEach((_,i) => {
      const span = document.createElement("span");
      if (i <= step) span.className = "active";
      $("progress").append(span);
    });
    set("step-label","Step " + (step+1) + " of " + steps.length + (live ? "" : " · Preview"));
    if (last) {
      set("review","");
      Object.entries(data()).forEach(([key,val]) => pair($("review"),labels[key],val));
    }
    if (focus) {
      const legend = steps[step].querySelector("legend");
      legend.tabIndex = -1;
      legend.focus();
    }
  }
  function invalidStep(index) {
    for (const el of steps[index].querySelectorAll("[name]")) {
      const value = el.value.trim();
      el.setCustomValidity("");
      if (el.minLength > 0 && value.length < el.minLength) el.setCustomValidity("Enter at least " + el.minLength + " characters.");
      if (el.name === "phone" && (!/^\+?[\d()\s-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g,"")))) el.setCustomValidity("Enter a valid telephone number.");
      if (!el.validity.valid) return el;
    }
    return null;
  }
  if (form) {
    const choice = new URLSearchParams(location.search).get("room");
    if (choice === "single" || choice === "shared") field("room_preference").value = format(choice);
    field("move_in").min = new Date(Date.now()+7200000).toISOString().slice(0,10);
    form.addEventListener("input",e => {
      e.target.setCustomValidity("");
      if (step < 3) field("consent").checked = false;
    });
    $("next").addEventListener("click", () => {
      const invalid = invalidStep(step);
      if (invalid) return invalid.reportValidity();
      if (step < steps.length-1) { step++; render(true); }
    });
    $("back").addEventListener("click", () => { if (step > 0) {step--;render(true);} });
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (busy) return;
      if (step < steps.length-1) { $("next").click(); return; }
      for (let i=0;i<=step;i++) {
        const invalid = invalidStep(i);
        if (invalid) {step=i;render();invalid.reportValidity();return;}
      }
      if (live ? !session : !previewChecked) return;
      run("application-status", async () => {
        let ref;
        if (live) {
          const row = {...data(), user_id:session.user.id, email:session.user.email,privacy_accepted:true};
          const result = await api("/rest/v1/applications?select=id,status","POST",row,true,true);
          if (!result || !result[0] || !result[0].id) throw new Error("No receipt was returned. Check your application status before retrying.");
          ref = result[0].id;
          set("receipt-heading","Application received");
          set("receipt-text","Keep your reference. Track the application with the same email. A room is not yet reserved.");
        } else {
          ref = "PREVIEW-" + random().toString(16).padStart(8,"0").toUpperCase();
          let saved = false;
          try { sessionStorage.setItem(storeKey,ref); saved = true; } catch { /* browser storage off */ }
          set("receipt-heading","Preview complete");
          set("receipt-text","No application was sent. No bed is reserved. " + (saved ? "Track this example in the same tab." : "This browser cannot retain a preview reference."));
        }
        set("reference",ref);
        form.reset();
        resetAccess();
        set("review","");
        form.hidden = true;
        $("launch-status").hidden = true;
        $("receipt").hidden = false;
        $("receipt").focus();
      });
    });
    $("print").addEventListener("click",() => window.print());
    render();
  }
  async function load() {
    if (!session || !live) return;
    const out = $("records");
    out.textContent = "";
    const cols = admin ? "id,full_name,email,phone,institution,course,study_year,academic_year,room_preference,move_in,funding,status,created_at" : "id,academic_year,room_preference,status,created_at";
    const own = admin ? "" : "&user_id=eq." + encodeURIComponent(session.user.id);
    const rows = await api("/rest/v1/applications?select=" + cols + own + "&order=created_at.desc","GET",undefined,true);
    if (!Array.isArray(rows)) throw new Error("Cannot load records.");
    if (!rows.length) {out.textContent = "No applications found."; return;}
    for (const row of rows) {
      const article = document.createElement("article"), h = document.createElement("h3");
      article.className = "record";
      h.textContent = admin ? row.full_name : format(row.status);
      const dl = document.createElement("dl");
      Object.entries(row).forEach(([key,val]) => pair(dl, labels[key] || (key === "id" ? "Reference" : format(key)), String(val)));
      article.append(h,dl);
      if (admin) {
        const select = document.createElement("select");
        select.setAttribute("aria-label","Status for " + row.full_name);
        Object.keys(states).forEach(s => select.add(new Option(format(s),s,false,s === row.status)));
        const save = document.createElement("button");
        save.className = "button";
        save.textContent = "Save status";
        save.addEventListener("click", () => run("auth-status",async () => {
          const result = await api("/rest/v1/applications?id=eq." + encodeURIComponent(row.id) + "&select=id,status","PATCH",{status:select.value},true,true);
          if (!result || !result[0] || result[0].id !== row.id) throw new Error("Status was not updated.");
          await load();
          set("auth-status","Status updated.");
        }));
        article.append(select,save);
      } else {
        const next = document.createElement("p");
        next.textContent = states[row.status] || "Contact V&J for the next step.";
        article.append(next);
      }
      out.append(article);
    }
  }
  if ($("load-applications")) $("load-applications").addEventListener("click",() => run("auth-status",load));
  sync();
})();
