"use strict";
const query = document.querySelector("#query");
const status = document.querySelector("#status");
const cards = document.querySelector("#cards");
const count = document.querySelector("#summary");
let all = [];

function el(tag, text) {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  return result;
}
function appendList(node, title, items) {
  node.append(el("h4", title));
  const list = el("ul");
  for (const item of items) list.append(el("li", item));
  node.append(list);
}
function card(c) {
  const item = el("article");
  const v = c.verification;
  const badge = el("p", c.topic + " · " + v.label);
  badge.className = "badge";
  badge.dataset.status = v.status;
  item.append(el("h3", c.statement), badge, el("p", "출처: " + c.source));
  const detail = el("details");
  detail.append(el("summary", "전제·계산·반론 펼치기"));
  appendList(detail, "전제", c.premises);
  appendList(detail, "가정", c.assumptions);
  detail.append(el("h4", "수치 검산"));
  if (v.status === "not_applicable") {
    detail.append(el("p", "자동 산술 검산의 대상이 아닙니다."));
  } else {
    detail.append(el("p", v.formula + " = " + v.observed + v.unit + " (정확값: " + v.observedExact + ")"));
    detail.append(el("p", "제시값 " + v.reported + v.unit + " · 허용 오차 " + v.tolerance + v.unit));
  }
  appendList(detail, "반론·한계", c.counterarguments);
  item.append(detail);
  return item;
}
function render() {
  const term = query.value.trim().toLocaleLowerCase("ko");
  const shown = all.filter(c => (!status.value || c.verification.status === status.value) &&
    [c.statement, c.topic, c.source, ...c.premises, ...c.assumptions, ...c.counterarguments]
      .some(s => s.toLocaleLowerCase("ko").includes(term)));
  cards.replaceChildren(...shown.map(card));
  count.textContent = `주장 ${shown.length}건 / 전체 ${all.length}건`;
}
query.addEventListener("input", render);
status.addEventListener("change", render);
fetch("/api/claims").then(r => {
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}).then(rows => { all = rows; render(); })
  .catch(() => { count.textContent = "자료를 불러올 수 없습니다. Python 서버가 실행 중인지 확인하세요."; });

