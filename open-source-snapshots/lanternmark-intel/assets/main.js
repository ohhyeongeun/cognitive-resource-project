// 등표 분석소 (LANTERNMARK) — 가상 회사 포트폴리오 사이트 스크립트
// 이 스크립트는 어떤 데이터도 외부로 보내지 않습니다.
(function () {
  "use strict";

  // 모바일 메뉴
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // 꼬리말 연도
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  // 사례 필터
  var filterBox = document.querySelector("[data-filters]");
  if (filterBox) {
    var cases = document.querySelectorAll("[data-case]");
    var count = document.querySelector("[data-case-count]");
    filterBox.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      var key = btn.getAttribute("data-filter");
      filterBox.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      var shown = 0;
      cases.forEach(function (c) {
        var match = key === "all" || c.getAttribute("data-case").split(" ").indexOf(key) !== -1;
        c.hidden = !match;
        if (match) shown++;
      });
      if (count) count.textContent = shown + "건의 가상 사례를 보고 있어요.";
    });
  }

  // 데모 폼: 제출해도 아무 데도 보내지 않음
  document.querySelectorAll("form[data-demo]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var out = form.querySelector("[data-demo-output]");
      if (out) {
        out.hidden = false;
        out.textContent = "데모 폼이라 입력한 내용은 어디에도 전송되거나 저장되지 않았어요. 실제 지원이나 문의는 받지 않습니다.";
        out.focus();
      }
      form.reset();
    });
  });

  // 정보 신뢰도 평가 연습 (출처 신뢰도 A–F, 정보 신빙성 1–6)
  var trainer = document.querySelector("[data-trainer]");
  if (trainer) {
    var scenarios = [
      {
        text: "10년 넘게 정확한 보고를 해 온 현지 항만 관리 담당자가, 직접 본 선박 입항 사실을 알려 왔고 같은 시각의 공개 선박 위치 기록과도 일치한다.",
        source: "A", info: "1",
        why: "오랜 기간 정확했던 출처(A)가 직접 목격했고, 다른 독립 자료로 확인됐어요(1)."
      },
      {
        text: "처음 보는 익명 계정이 '물류창고에서 화재가 났다'는 글을 올렸다. 사진은 없고 지역 소방 공지에도 아직 아무 내용이 없다.",
        source: "F", info: "6",
        why: "이력을 알 수 없는 출처(F)이고, 확인할 근거가 전혀 없어 판단할 수 없어요(6)."
      },
      {
        text: "가끔 틀린 적이 있지만 대체로 믿을 만했던 업계 소식지가, 한 공장의 생산 중단을 보도했다. 위성 사진에서도 주차장 차량이 크게 줄어든 것이 보인다.",
        source: "B", info: "2",
        why: "대체로 믿을 만한 출처(B)이고, 간접 증거가 내용을 뒷받침해요(2). 직접 확인은 아니라 1은 아니에요."
      },
      {
        text: "예전에 조작된 사진을 여러 번 퍼뜨린 계정이 '도시 전역 정전' 소식을 올렸다. 같은 시간 전력 회사 공지와 주민 게시물은 모두 정상이라고 한다.",
        source: "E", info: "5",
        why: "신뢰할 수 없었던 이력의 출처(E)이고, 다른 자료들과 정면으로 어긋나 사실일 가능성이 낮아요(5)."
      }
    ];
    var idx = 0;
    var textEl = trainer.querySelector("[data-scenario]");
    var numEl = trainer.querySelector("[data-scenario-num]");
    var resultEl = trainer.querySelector("[data-result]");
    var checkBtn = trainer.querySelector("[data-check]");
    var nextBtn = trainer.querySelector("[data-next]");

    function render() {
      var s = scenarios[idx];
      textEl.textContent = s.text;
      numEl.textContent = "가상 상황 " + (idx + 1) + " / " + scenarios.length;
      trainer.querySelectorAll("input[type=radio]").forEach(function (r) { r.checked = false; });
      resultEl.hidden = true;
      resultEl.className = "result";
    }

    checkBtn.addEventListener("click", function () {
      var s = scenarios[idx];
      var src = trainer.querySelector("input[name=source]:checked");
      var inf = trainer.querySelector("input[name=info]:checked");
      resultEl.hidden = false;
      if (!src || !inf) {
        resultEl.className = "result wrong";
        resultEl.textContent = "출처 신뢰도와 정보 신빙성을 하나씩 골라 주세요.";
        return;
      }
      var ok = src.value === s.source && inf.value === s.info;
      resultEl.className = ok ? "result" : "result wrong";
      resultEl.textContent = (ok ? "맞았어요. " : "권장 평가는 " + s.source + s.info + "예요. ") + s.why;
    });

    nextBtn.addEventListener("click", function () {
      idx = (idx + 1) % scenarios.length;
      render();
      textEl.focus();
    });

    render();
  }
})();
