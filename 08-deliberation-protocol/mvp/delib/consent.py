"""Loomio식 3단계 동의 프로토콜 상태 머신.

라운드 1 CLARIFY  명확화 질문만 받는다. 질문은 물음표로 끝나야 하고,
                  진행자는 질문 형태를 띤 찬반 주장을 범위 밖으로 돌릴 수 있다.
라운드 2 REACT    반응을 남기고 제안을 개정한다(개정마다 버전 증가, 사유 필수).
라운드 3 CONSENT  현재 버전에 동의하거나 이의를 낸다. 이의에는 '이 제안을
                  시도하면 생길 피해'를 적어야 한다.

결정(ADOPTED)은 현재 버전에 미해소 이의가 없고, 동의가 최소 수 이상이며,
재검토 일자가 있을 때만 가능하다. 이의가 개정으로 이어지면 REACT로 돌아가고,
이전 버전에 대한 동의는 새 버전에 이어지지 않는다.

모든 사건은 덧붙이기만 하는 로그에 남고, 각 사건은 앞 사건의 SHA-256을
담아 사후 수정이 드러나게 한다. 이것은 변조 탐지일 뿐 위조 방지는 아니다.
"""

from __future__ import annotations

import datetime as _dt
import hashlib
import json
from dataclasses import dataclass, field
from typing import Dict, List, Optional

CLARIFY, REACT, CONSENT, ADOPTED, WITHDRAWN = "CLARIFY", "REACT", "CONSENT", "ADOPTED", "WITHDRAWN"
MIN_HARM_REASON = 10  # 글자 수


class ProtocolError(ValueError):
    pass


def _now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).replace(microsecond=0).isoformat()


@dataclass
class Question:
    id: str
    actor: str
    text: str
    answer: Optional[str] = None
    out_of_scope: Optional[str] = None  # 진행자가 범위 밖으로 돌린 사유

    @property
    def open(self) -> bool:
        return self.answer is None and self.out_of_scope is None


@dataclass
class Objection:
    id: str
    actor: str
    version: int
    harm_reason: str
    status: str = "open"  # open | withdrawn | ruled_invalid | superseded
    resolution: Optional[str] = None


@dataclass
class Process:
    proposal_id: str
    facilitator: str
    min_consents: int = 1
    state: str = CLARIFY
    versions: List[str] = field(default_factory=list)
    questions: Dict[str, Question] = field(default_factory=dict)
    reactions: List[dict] = field(default_factory=list)
    consents: Dict[int, List[str]] = field(default_factory=dict)
    objections: Dict[str, Objection] = field(default_factory=dict)
    decision: Optional[dict] = None
    log: List[dict] = field(default_factory=list)

    # ------------------------------------------------------------ 생성
    @classmethod
    def open(cls, proposal_id: str, text: str, facilitator: str, min_consents: int = 1,
             at: Optional[str] = None) -> "Process":
        if not text.strip():
            raise ProtocolError("제안 본문이 비어 있습니다")
        if min_consents < 1:
            raise ProtocolError("최소 동의 수는 1 이상이어야 합니다")
        p = cls(proposal_id=proposal_id, facilitator=facilitator, min_consents=min_consents)
        p.versions.append(text)
        p._record("open", facilitator, at, text=text, min_consents=min_consents)
        return p

    # ------------------------------------------------------------ 기록
    def _record(self, kind: str, actor: str, at: Optional[str], **payload) -> dict:
        prev = self.log[-1]["hash"] if self.log else "0" * 64
        event = {"seq": len(self.log) + 1, "at": at or _now(), "kind": kind, "actor": actor,
                 "state": self.state, "version": self.version, "payload": payload, "prev": prev}
        body = json.dumps(event, ensure_ascii=False, sort_keys=True)
        event["hash"] = hashlib.sha256(body.encode("utf-8")).hexdigest()
        self.log.append(event)
        return event

    def verify_log(self) -> bool:
        prev = "0" * 64
        for e in self.log:
            body = {k: v for k, v in e.items() if k != "hash"}
            if body["prev"] != prev:
                return False
            digest = hashlib.sha256(json.dumps(body, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()
            if digest != e["hash"]:
                return False
            prev = e["hash"]
        return True

    # ------------------------------------------------------------ 조회
    @property
    def version(self) -> int:
        return len(self.versions)

    @property
    def text(self) -> str:
        return self.versions[-1]

    def open_objections(self) -> List[Objection]:
        return [o for o in self.objections.values() if o.status == "open"]

    def _require(self, *states: str) -> None:
        if self.state not in states:
            raise ProtocolError(f"지금 단계({self.state})에서는 할 수 없습니다; 필요 단계: {', '.join(states)}")

    def _require_facilitator(self, actor: str) -> None:
        if actor != self.facilitator:
            raise ProtocolError("진행자만 할 수 있습니다")

    # ------------------------------------------------------------ 라운드 1
    def ask(self, actor: str, text: str, at: Optional[str] = None) -> Question:
        self._require(CLARIFY)
        t = text.strip()
        if not t or t[-1] not in "?？":
            raise ProtocolError("라운드 1에는 물음표로 끝나는 명확화 질문만 남길 수 있습니다")
        q = Question(id=f"q{len(self.questions) + 1}", actor=actor, text=t)
        self.questions[q.id] = q
        self._record("ask", actor, at, question=q.id, text=t)
        return q

    def answer(self, actor: str, question_id: str, text: str, at: Optional[str] = None) -> None:
        self._require(CLARIFY)
        q = self._question(question_id)
        if not q.open:
            raise ProtocolError("이미 처리된 질문입니다")
        if not text.strip():
            raise ProtocolError("답변이 비어 있습니다")
        q.answer = text.strip()
        self._record("answer", actor, at, question=q.id, text=q.answer)

    def rule_out_of_scope(self, actor: str, question_id: str, reason: str, at: Optional[str] = None) -> None:
        """질문 형식을 빌린 찬반 주장을 라운드 2로 넘긴다."""
        self._require(CLARIFY)
        self._require_facilitator(actor)
        q = self._question(question_id)
        if not q.open:
            raise ProtocolError("이미 처리된 질문입니다")
        if not reason.strip():
            raise ProtocolError("범위 밖으로 돌리는 사유가 필요합니다")
        q.out_of_scope = reason.strip()
        self._record("out_of_scope", actor, at, question=q.id, reason=q.out_of_scope)

    def _question(self, qid: str) -> Question:
        if qid not in self.questions:
            raise ProtocolError(f"질문 {qid}가 없습니다")
        return self.questions[qid]

    # ------------------------------------------------------------ 라운드 2
    def react(self, actor: str, text: str, assumptions: Optional[List[str]] = None,
              at: Optional[str] = None) -> None:
        self._require(REACT)
        if not text.strip():
            raise ProtocolError("반응이 비어 있습니다")
        r = {"actor": actor, "text": text.strip(), "version": self.version,
             "assumptions": list(assumptions or [])}
        self.reactions.append(r)
        self._record("react", actor, at, text=r["text"], assumptions=r["assumptions"])

    def revise(self, actor: str, new_text: str, reason: str, at: Optional[str] = None) -> int:
        self._require(REACT)
        if not new_text.strip() or not reason.strip():
            raise ProtocolError("개정안과 개정 사유가 모두 필요합니다")
        if new_text.strip() == self.text:
            raise ProtocolError("바뀐 내용이 없습니다")
        self.versions.append(new_text.strip())
        for o in self.open_objections():
            o.status, o.resolution = "superseded", f"v{self.version} 개정으로 넘어감: {reason.strip()}"
        self._record("revise", actor, at, text=new_text.strip(), reason=reason.strip())
        return self.version

    # ------------------------------------------------------------ 라운드 3
    def consent(self, actor: str, at: Optional[str] = None) -> None:
        self._require(CONSENT)
        if any(o.actor == actor and o.status == "open" for o in self.objections.values()):
            raise ProtocolError("미해소 이의를 먼저 철회해야 동의할 수 있습니다")
        lst = self.consents.setdefault(self.version, [])
        if actor in lst:
            raise ProtocolError("이미 동의했습니다")
        lst.append(actor)
        self._record("consent", actor, at)

    def object(self, actor: str, harm_reason: str, at: Optional[str] = None) -> Objection:
        self._require(CONSENT)
        reason = (harm_reason or "").strip()
        if len(reason) < MIN_HARM_REASON:
            raise ProtocolError(
                f"이의에는 이 제안을 시도할 때 생길 피해를 {MIN_HARM_REASON}자 이상 적어야 합니다"
            )
        if actor in self.consents.get(self.version, []):
            self.consents[self.version].remove(actor)
        o = Objection(id=f"o{len(self.objections) + 1}", actor=actor, version=self.version, harm_reason=reason)
        self.objections[o.id] = o
        self._record("object", actor, at, objection=o.id, harm_reason=reason)
        return o

    def withdraw_objection(self, actor: str, objection_id: str, note: str, at: Optional[str] = None) -> None:
        self._require(CONSENT)
        o = self._objection(objection_id)
        if o.actor != actor:
            raise ProtocolError("이의는 낸 사람만 철회할 수 있습니다")
        if not note.strip():
            raise ProtocolError("철회 사유가 필요합니다")
        o.status, o.resolution = "withdrawn", note.strip()
        self._record("withdraw_objection", actor, at, objection=o.id, note=o.resolution)

    def rule_invalid(self, actor: str, objection_id: str, note: str, at: Optional[str] = None) -> None:
        """진행자가 '피해 근거가 제안과 무관하다'고 판단한 기록. 사유가 그대로 남는다."""
        self._require(CONSENT)
        self._require_facilitator(actor)
        o = self._objection(objection_id)
        if not note.strip():
            raise ProtocolError("판단 사유가 필요합니다")
        o.status, o.resolution = "ruled_invalid", note.strip()
        self._record("rule_invalid", actor, at, objection=o.id, note=o.resolution)

    def _objection(self, oid: str) -> Objection:
        if oid not in self.objections:
            raise ProtocolError(f"이의 {oid}가 없습니다")
        o = self.objections[oid]
        if o.status != "open":
            raise ProtocolError("이미 처리된 이의입니다")
        return o

    # ------------------------------------------------------------ 전환
    def advance(self, actor: str, at: Optional[str] = None) -> str:
        self._require_facilitator(actor)
        if self.state == CLARIFY:
            pending = [q.id for q in self.questions.values() if q.open]
            if pending:
                raise ProtocolError(f"답하지 않은 질문이 있습니다: {pending}")
            self.state = REACT
        elif self.state == REACT:
            self.state = CONSENT
        else:
            raise ProtocolError(f"{self.state}에서는 다음 라운드로 넘길 수 없습니다")
        self._record("advance", actor, at, to=self.state)
        return self.state

    def return_to_react(self, actor: str, reason: str, at: Optional[str] = None) -> None:
        """이의를 반영해 개정하려고 라운드 2로 되돌린다."""
        self._require(CONSENT)
        self._require_facilitator(actor)
        if not reason.strip():
            raise ProtocolError("되돌리는 사유가 필요합니다")
        self.state = REACT
        self._record("return_to_react", actor, at, reason=reason.strip())

    def decide(self, actor: str, review_date: str, at: Optional[str] = None) -> dict:
        self._require(CONSENT)
        self._require_facilitator(actor)
        if self.open_objections():
            raise ProtocolError(f"미해소 이의가 있습니다: {[o.id for o in self.open_objections()]}")
        n = len(self.consents.get(self.version, []))
        if n < self.min_consents:
            raise ProtocolError(f"현재 버전 동의가 {n}건으로 최소 {self.min_consents}건에 못 미칩니다")
        try:
            review = _dt.date.fromisoformat(review_date)
        except (TypeError, ValueError):
            raise ProtocolError("재검토 일자는 YYYY-MM-DD 형식이어야 합니다") from None
        decided_at = at or _now()
        if review <= _dt.date.fromisoformat(decided_at[:10]):
            raise ProtocolError("재검토 일자는 결정일 이후여야 합니다")
        self.state = ADOPTED
        self.decision = {"version": self.version, "text": self.text, "consents": n,
                         "review_date": review.isoformat(), "decided_at": decided_at}
        self._record("decide", actor, decided_at, **self.decision)
        return self.decision

    def withdraw(self, actor: str, reason: str, at: Optional[str] = None) -> None:
        self._require(CLARIFY, REACT, CONSENT)
        self._require_facilitator(actor)
        if not reason.strip():
            raise ProtocolError("철회 사유가 필요합니다")
        self.state = WITHDRAWN
        self._record("withdraw", actor, at, reason=reason.strip())

    # ------------------------------------------------------------ 내보내기
    def summary(self) -> dict:
        return {
            "proposal_id": self.proposal_id,
            "state": self.state,
            "version": self.version,
            "text": self.text,
            "questions": [q.__dict__ for q in self.questions.values()],
            "consents_current": list(self.consents.get(self.version, [])),
            "objections": [o.__dict__ for o in self.objections.values()],
            "decision": self.decision,
            "log_intact": self.verify_log(),
        }


_OPS = {
    "ask": ("actor", "text"),
    "answer": ("actor", "question_id", "text"),
    "rule_out_of_scope": ("actor", "question_id", "reason"),
    "react": ("actor", "text"),
    "revise": ("actor", "new_text", "reason"),
    "consent": ("actor",),
    "object": ("actor", "harm_reason"),
    "withdraw_objection": ("actor", "objection_id", "note"),
    "rule_invalid": ("actor", "objection_id", "note"),
    "advance": ("actor",),
    "return_to_react": ("actor", "reason"),
    "decide": ("actor", "review_date"),
    "withdraw": ("actor", "reason"),
}


def replay(script: dict) -> Process:
    """JSON 대본({"open": {...}, "steps": [...]})으로 절차를 재현한다."""
    o = script["open"]
    p = Process.open(o["proposal_id"], o["text"], o["facilitator"], o.get("min_consents", 1), at=o.get("at"))
    for i, step in enumerate(script.get("steps", []), 1):
        op = step.get("op")
        if op not in _OPS:
            raise ProtocolError(f"{i}번째 단계: 알 수 없는 동작 {op!r}")
        args = [step[k] for k in _OPS[op]]
        kwargs = {"at": step.get("at")}
        if op == "react" and "assumptions" in step:
            kwargs["assumptions"] = step["assumptions"]
        getattr(p, op)(*args, **kwargs)
    return p
