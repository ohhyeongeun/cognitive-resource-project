"""합성 데모 데이터(demo.json)를 결정적으로 만든다.

실제 학교·사람·설문과 무관한 가상 사례다. 세 가지 잠재 의견 집단(통학생,
예산 중시, 인근 주민)을 두고, 집단별 동의 확률에서 투표를 뽑는다. 라운드 3
투표는 숙의 후 일부 쟁점의 격차가 줄어든 상황을 흉내 낸다.

    python data/make_demo.py            # data/demo.json 다시 쓰기
"""

import json
import random
from pathlib import Path

SEED = 20261217

NODES = [
    {"id": "p1", "type": "proposal",
     "text": "다음 학기에 밤 9시부터 11시 30분까지 캠퍼스 순환버스 야간 노선을 한 학기 시범 운행한다."},
    {"id": "a1", "type": "pro", "parent_id": "p1",
     "text": "야간 수업이나 실험을 마친 학생의 귀가 안전이 높아진다."},
    {"id": "s1", "type": "assumption", "parent_id": "a1",
     "text": "야간 시간대 이용 수요가 하루 50명 이상이다.",
     "evidence_url": "https://example.org/synthetic/night-demand-survey"},
    {"id": "a2", "type": "pro", "parent_id": "p1",
     "text": "학기당 운행비는 학생회비 조정으로 감당할 수 있는 수준이다."},
    {"id": "s2", "type": "assumption", "parent_id": "a2",
     "text": "운행 업체 견적이 학기당 900만 원 이하다."},
    {"id": "a6", "type": "con", "parent_id": "a2",
     "text": "학생회비를 바꾸려면 학생 총회 의결이 먼저 필요하다."},
    {"id": "a3", "type": "con", "parent_id": "p1", "assumptions": ["s1"],
     "text": "이용자가 적으면 시범 운행 예산이 낭비된다."},
    {"id": "a4", "type": "con", "parent_id": "p1",
     "text": "밤늦은 버스 정차 소음이 인근 주택가에 피해를 준다."},
    {"id": "s3", "type": "assumption", "parent_id": "a4",
     "text": "소음 민원의 주된 원인은 주택가 안쪽 정류장 위치다."},
    {"id": "a5", "type": "con", "parent_id": "a4",
     "text": "야간 정류장을 대로변으로 옮기면 주택가 소음을 크게 줄일 수 있다."},
    {"id": "a7", "type": "pro", "parent_id": "p1",
     "text": "시범 기간 이용자 수를 매주 공개하면 중단 여부를 근거로 정할 수 있다."},
    {"id": "s4", "type": "assumption", "parent_id": "a7",
     "text": "승차 인원은 교통카드 단말기로 자동 집계할 수 있다."},
]

# 집단별 동의 확률 (라운드 1, 라운드 3)
GROUPS = {"통학생": 13, "예산중시": 10, "인근주민": 9}
P_AGREE = {
    "p1": ({"통학생": .92, "예산중시": .30, "인근주민": .25}, {"통학생": .92, "예산중시": .55, "인근주민": .60}),
    "a1": ({"통학생": .95, "예산중시": .80, "인근주민": .80}, None),
    "s1": ({"통학생": .85, "예산중시": .30, "인근주민": .55}, {"통학생": .85, "예산중시": .55, "인근주민": .60}),
    "a2": ({"통학생": .85, "예산중시": .15, "인근주민": .45}, {"통학생": .80, "예산중시": .40, "인근주민": .50}),
    "s2": ({"통학생": .70, "예산중시": .65, "인근주민": .70}, None),
    "a6": ({"통학생": .70, "예산중시": .90, "인근주민": .75}, None),
    "a3": ({"통학생": .25, "예산중시": .90, "인근주민": .55}, {"통학생": .35, "예산중시": .80, "인근주민": .55}),
    "a4": ({"통학생": .15, "예산중시": .45, "인근주민": .95}, {"통학생": .35, "예산중시": .50, "인근주민": .85}),
    "s3": ({"통학생": .70, "예산중시": .70, "인근주민": .80}, None),
    "a5": ({"통학생": .85, "예산중시": .80, "인근주민": .85}, None),
    "a7": ({"통학생": .85, "예산중시": .90, "인근주민": .80}, None),
    "s4": ({"통학생": .75, "예산중시": .70, "인근주민": .65}, None),
}


def draw(rng, p_agree, seen_rate=0.85):
    if rng.random() > seen_rate:
        return None
    r = rng.random()
    if r < p_agree:
        return 1
    if r < p_agree + (1 - p_agree) * 0.85:
        return -1
    return 0


def make():
    rng = random.Random(SEED)
    participants = []
    for g, n in GROUPS.items():
        participants += [(f"u{len(participants) + i + 1:02d}", g) for i in range(n)]
    votes_r1, votes_r3 = {}, {}
    for pid, g in participants:
        v1, v3 = {}, {}
        for node in P_AGREE:
            before, after = P_AGREE[node]
            a = draw(rng, before[g])
            if a is not None:
                v1[node] = a
            b = draw(rng, (after or before)[g])
            if b is not None:
                v3[node] = b
        votes_r1[pid], votes_r3[pid] = v1, v3
    # 거의 투표하지 않은 참여자 두 명(군집에서 빠져야 함)
    votes_r1["u90"] = {"p1": 1}
    votes_r1["u91"] = {"a1": 1, "a4": -1}

    process = {
        "open": {"proposal_id": "p1", "facilitator": "진행자", "min_consents": 3,
                 "at": "2026-03-02T09:00:00+09:00",
                 "text": NODES[0]["text"]},
        "steps": [
            {"op": "ask", "actor": "u14", "at": "2026-03-02T10:00:00+09:00",
             "text": "시범 운행 비용은 누가, 어떤 예산에서 내나요?"},
            {"op": "ask", "actor": "u25", "at": "2026-03-02T11:00:00+09:00",
             "text": "어느 정류장에 서나요?"},
            {"op": "ask", "actor": "u03", "at": "2026-03-02T11:30:00+09:00",
             "text": "반대하는 분들은 학생 안전이 중요하지 않다는 건가요?"},
            {"op": "answer", "actor": "진행자", "question_id": "q1", "at": "2026-03-03T09:00:00+09:00",
             "text": "학생회 예비비와 학교 지원금을 합쳐 쓰는 안을 검토하고 있습니다."},
            {"op": "answer", "actor": "진행자", "question_id": "q2", "at": "2026-03-03T09:05:00+09:00",
             "text": "주간 노선과 같은 6개 정류장입니다."},
            {"op": "rule_out_of_scope", "actor": "진행자", "question_id": "q3", "at": "2026-03-03T09:10:00+09:00",
             "reason": "질문 형식의 찬반 주장이라 라운드 2 반응으로 옮겨 주세요."},
            {"op": "advance", "actor": "진행자", "at": "2026-03-04T09:00:00+09:00"},
            {"op": "react", "actor": "u25", "at": "2026-03-04T12:00:00+09:00", "assumptions": ["s3"],
             "text": "주택가 안쪽 정류장 두 곳은 밤에 정차하지 않았으면 합니다."},
            {"op": "react", "actor": "u16", "at": "2026-03-04T13:00:00+09:00", "assumptions": ["s1"],
             "text": "수요가 적으면 중간에 멈출 수 있는 기준이 있어야 합니다."},
            {"op": "revise", "actor": "진행자", "at": "2026-03-05T09:00:00+09:00",
             "reason": "반응 두 건 반영: 정류장 조정, 주간 이용자 공개와 중단 기준",
             "new_text": "다음 학기에 밤 9시부터 11시 30분까지 캠퍼스 순환버스 야간 노선을 시범 운행한다. 주택가 안쪽 정류장 두 곳은 밤에 서지 않고, 주간 이용자 수를 매주 공개하며, 4주 연속 하루 평균 30명 미만이면 중단한다."},
            {"op": "advance", "actor": "진행자", "at": "2026-03-06T09:00:00+09:00"},
            {"op": "consent", "actor": "u01", "at": "2026-03-06T10:00:00+09:00"},
            {"op": "consent", "actor": "u15", "at": "2026-03-06T10:30:00+09:00"},
            {"op": "object", "actor": "u26", "at": "2026-03-06T11:00:00+09:00",
             "harm_reason": "11시 30분 마지막 차가 대로변에서도 주택가와 가까운 정문 앞에 서면 수면 피해가 생깁니다."},
            {"op": "return_to_react", "actor": "진행자", "at": "2026-03-06T15:00:00+09:00",
             "reason": "u26 이의 반영을 위해 운행 종료 시각 조정"},
            {"op": "revise", "actor": "진행자", "at": "2026-03-07T09:00:00+09:00",
             "reason": "정문 앞 정차는 밤 11시까지로 제한",
             "new_text": "다음 학기에 밤 9시부터 11시 30분까지 캠퍼스 순환버스 야간 노선을 시범 운행한다. 주택가 안쪽 정류장 두 곳은 밤에 서지 않고 정문 앞 정차는 밤 11시까지만 하며, 주간 이용자 수를 매주 공개하고 4주 연속 하루 평균 30명 미만이면 중단한다."},
            {"op": "advance", "actor": "진행자", "at": "2026-03-07T12:00:00+09:00"},
            {"op": "consent", "actor": "u01", "at": "2026-03-08T10:00:00+09:00"},
            {"op": "consent", "actor": "u15", "at": "2026-03-08T10:30:00+09:00"},
            {"op": "consent", "actor": "u26", "at": "2026-03-08T11:00:00+09:00"},
            {"op": "decide", "actor": "진행자", "review_date": "2026-06-30", "at": "2026-03-09T09:00:00+09:00"},
        ],
    }
    return {
        "title": "가상 사례: 캠퍼스 순환버스 야간 노선 시범 운행",
        "note": "합성 데이터입니다. 실제 학교, 사람, 설문과 관계없습니다.",
        "seed": SEED,
        "nodes": NODES,
        "votes_round1": votes_r1,
        "votes_round3": votes_r3,
        "process": process,
    }


if __name__ == "__main__":
    out = Path(__file__).with_name("demo.json")
    out.write_text(json.dumps(make(), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {out}")
