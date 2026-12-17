/* SPDX-License-Identifier: MIT */
((root) => {
  "use strict";
  const MAX_NODES = 150;
  const MAX_DEPTH = 6;
  const MAX_BYTES = 1048576;
  const ROOT_TYPES = ["pro", "con"];
  const CHILD_TYPES = ["rebuttal", "assumption"];
  const OUTCOMES = ["pending","adopted","rejected","deferred"];
  const isRecord = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const fail = m => { throw new Error(m); };
  function fields(o, expected, label) {
    if (!isRecord(o) || Object.keys(o).length !== expected.length ||
        expected.some(k => !Object.prototype.hasOwnProperty.call(o,k))) fail(label + " 형식이 올바르지 않습니다.");
  }
  function string(x, limit, label, required=false) {
    if (typeof x !== "string" || x.length > limit || (required && !x.trim())) fail(label + " 길이 또는 형식이 올바르지 않습니다.");
    return x.trim();
  }
  function validate(raw) {
    fields(raw,["version","topic","criteria","nodes","decision"],"백업");
    if (raw.version !== 1) fail("지원하지 않는 백업 버전입니다.");
    const topic = string(raw.topic,120,"의제");
    const criteria = string(raw.criteria,1000,"판단 기준");
    if (!Array.isArray(raw.nodes) || raw.nodes.length > MAX_NODES) fail("논거는 최대 150개입니다.");
    if (!topic && raw.nodes.length) fail("논거가 있는 백업에는 의제가 필요합니다.");
    const byId = new Map();
    const nodes = raw.nodes.map((n) => {
      fields(n,["id","parent","kind","text"],"논거");
      if (typeof n.id !== "string" || !/^n[1-9][0-9]{0,8}$/.test(n.id) || byId.has(n.id)) fail("논거 ID가 잘못됐거나 중복됐습니다.");
      if (n.parent !== null && (typeof n.parent !== "string" || !/^n[1-9][0-9]{0,8}$/.test(n.parent))) fail("상위 논거 ID가 올바르지 않습니다.");
      if (!(n.parent === null ? ROOT_TYPES : CHILD_TYPES).includes(n.kind)) fail("논거 유형이 계층 위치와 맞지 않습니다.");
      const node = {id:n.id,parent:n.parent,kind:n.kind,text:string(n.text,600,"논거",true)};
      byId.set(node.id,node);
      return node;
    });
    for (const node of nodes) {
      let p = node.parent, level = 1;
      const seen = new Set([node.id]);
      while (p !== null) {
        if (seen.has(p)) fail("순환하는 논거 연결은 가져올 수 없습니다.");
        const current = byId.get(p);
        if (!current) fail("상위 논거가 누락됐습니다.");
        seen.add(p);
        if (++level > MAX_DEPTH) fail("논거는 최대 6단계까지 연결할 수 있습니다.");
        p = current.parent;
      }
    }
    fields(raw.decision,["outcome","reason","review"],"결정");
    const outcome = raw.decision.outcome;
    if (!OUTCOMES.includes(outcome)) fail("알 수 없는 결정 상태입니다.");
    const reason = string(raw.decision.reason,1200,"판단 이유",outcome !== "pending");
    const review = string(raw.decision.review,600,"재검토 조건");
    if (!topic && (criteria || reason || review || outcome !== "pending")) fail("기준이나 결정 앞에 의제가 필요합니다.");
    return {version:1,topic,criteria,nodes,decision:{outcome,reason,review}};
  }
  function parse(text) {
    if (new TextEncoder().encode(text).length > MAX_BYTES) fail("백업 파일이 1 MiB를 초과했습니다.");
    let data;
    try { data = JSON.parse(text); } catch { fail("읽을 수 있는 JSON 파일이 아닙니다."); }
    return validate(data);
  }
  const empty = () => ({version:1,topic:"",criteria:"",nodes:[],decision:{outcome:"pending",reason:"",review:""}});
  function add(state,parent,kind,text) {
    const used = new Set(state.nodes.map(n => n.id));
    let counter = 1;
    while (used.has("n"+counter)) counter++;
    return validate({...state,nodes:[...state.nodes,{id:"n"+counter,parent,kind,text}]});
  }
  const api = {validate,parse,empty,add,MAX_BYTES};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Deliberation = api;
})(globalThis);
