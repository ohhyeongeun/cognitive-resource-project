/* SPDX-License-Identifier: MIT */
(() => {
  "use strict";
  const M = globalThis.Deliberation;
  const key = "open-deliberation:v1";
  const $ = id => document.getElementById(id);
  const labels = {pro:"찬성 논거",con:"반대 논거",rebuttal:"반박",assumption:"가정"};
  let state = M.empty(), pending = null, importVersion = 0;
  const say = msg => {$("error").textContent=""; $("status").textContent=msg;};
  const alertUser = msg => {$("status").textContent=""; $("error").textContent=msg;};
  try {
    const raw=localStorage.getItem(key);
    if (raw !== null) state=M.parse(raw);
  } catch {
    alertUser("저장된 자료를 읽을 수 없습니다. JSON 백업으로 복원할 수 있습니다.");
  }
  const option=(value,text)=>new Option(text,value);
  function renderKinds() {
    const previous=$("kind").value;
    const kinds=$("parent").value ? ["rebuttal","assumption"] : ["pro","con"];
    $("kind").replaceChildren(...kinds.map(k => option(k,labels[k])));
    if (kinds.includes(previous)) $("kind").value=previous;
  }
  function renderTree(wanted="") {
    $("parent").replaceChildren(option("","맨 위에 추가"),...state.nodes.map(n => option(n.id,labels[n.kind]+": "+n.text.slice(0,65))));
    $("parent").value = state.nodes.some(n=>n.id===wanted) ? wanted : "";
    renderKinds();
    const groups = new Map();
    for (const n of state.nodes) {
      if (!groups.has(n.parent)) groups.set(n.parent,[]);
      groups.get(n.parent).push(n);
    }
    function branch(parent) {
      const nodes=groups.get(parent);
      if (!nodes?.length) return null;
      const list=document.createElement("ul");
      for (const n of nodes) {
        const li=document.createElement("li");
        const label=document.createElement("strong");
        label.textContent=labels[n.kind];
        const message=document.createElement("p");
        message.textContent=n.text;
        const reply=document.createElement("button");
        reply.type="button";
        reply.className="reply";
        reply.textContent="답변 달기";
        reply.setAttribute("aria-label", "답변 달기: "+n.text.slice(0,65));
        reply.addEventListener("click", () => {$("parent").value=n.id; renderKinds(); $("argument").focus();});
        li.append(label,message,reply);
        const child=branch(n.id);
        if (child) li.append(child);
        list.append(li);
      }
      return list;
    }
    const list=branch(null);
    const empty=document.createElement("p");
    empty.className="muted";
    empty.textContent="아직 등록된 논거가 없습니다.";
    $("tree").replaceChildren(list || empty);
  }
  function fillForms() {
    $("topic").value=state.topic; $("criteria").value=state.criteria;
    $("outcome").value=state.decision.outcome; $("reason").value=state.decision.reason; $("review").value=state.decision.review;
    renderTree();
  }
  function save(next,msg) {
    state=next;
    try {localStorage.setItem(key,JSON.stringify(next)); say(msg);}
    catch {say(msg+" 브라우저가 로컬 저장을 허용하지 않아, 창을 닫기 전 JSON으로 백업해야 합니다.");}
  }
  function guarded(fn) {return event=>{event.preventDefault(); try{fn();}catch(e){alertUser(e.message);}};}
  $("topic-form").addEventListener("submit",guarded(() => {
    if (!$("topic").value.trim()) throw new Error("의제를 입력하세요.");
    save(M.validate({...state,topic:$("topic").value,criteria:$("criteria").value}),"의제를 저장했습니다.");
    $("topic").value=state.topic;
  }));
  $("parent").addEventListener("change",renderKinds);
  $("argument-form").addEventListener("submit",guarded(() => {
    const selected=$("parent").value;
    save(M.add(state,selected||null,$("kind").value,$("argument").value),"논거를 추가했습니다.");
    $("argument").value="";
    renderTree(selected);
    $("argument").focus();
  }));
  $("decision-form").addEventListener("submit",guarded(() => {
    if (!state.topic) throw new Error("의제를 먼저 저장하세요.");
    const decision={outcome:$("outcome").value,reason:$("reason").value,review:$("review").value};
    save(M.validate({...state,decision}),"결정을 저장했습니다.");
  }));
  $("export").addEventListener("click",() => {
    const payload=JSON.stringify(state,null,2);
    const url=URL.createObjectURL(new Blob([payload],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url; link.download="deliberation-backup.json";
    document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    say("JSON 백업을 내려받았습니다.");
  });
  function clearPending() {pending=null; $("restore").hidden=true; $("preview").textContent="";}
  $("import").addEventListener("change", async () => {
    const job=++importVersion;
    clearPending();
    const file=$("import").files[0];
    $("import").value="";
    if (!file) return;
    try {
      if (file.size>M.MAX_BYTES) throw new Error("백업 파일이 1 MiB를 초과했습니다.");
      const parsed=M.parse(await file.text());
      if (job !== importVersion) return;
      pending=parsed;
      $("preview").textContent="가져올 의제: "+(parsed.topic||"(비어 있음)")+" · 논거 "+parsed.nodes.length+"개";
      $("restore").hidden=false;
      say("백업 검사가 끝났습니다. 현재 자료는 그대로입니다.");
      $("replace").focus();
    } catch(e) {if(job===importVersion) alertUser(e.message);}
  });
  $("cancel").addEventListener("click",()=>{clearPending();say("가져오기를 취소했습니다.");$("import").focus();});
  $("replace").addEventListener("click",()=>{
    if (!pending) return;
    save(pending,"백업에서 복원했습니다.");
    clearPending();
    fillForms();
    $("topic").focus();
  });
  fillForms();
})();
