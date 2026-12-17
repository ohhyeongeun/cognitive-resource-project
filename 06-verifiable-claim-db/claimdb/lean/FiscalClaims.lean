/-!
# 재정 주장 반올림 검사

`ohhyeongeun/korea-fiscal-model`의 민감도 표(proposal.md, 커밋 2931e59)에 적힌
안정화 기초재정수지 `pb* = (r − g)/(1 + g) · b`가, 표의 입력값으로 계산했을 때
표에 적힌 값으로 정말 반올림되는지를 Lean 커널로 확인한다. Mathlib 없이 Lean 4 코어만 쓴다.

단위: 금리 `r`, 명목성장률 `g`, 부채비율 `b`는 모두 bp(0.01%p) 정수다.
0.001%p 단위의 `pb*`는 `(r − g) · b · 10 / (10000 + g)`이므로, 나눗셈 없이
분자 `num`과 분모 `den`을 따로 둔다. "x.xx%p로 반올림된다"는 말은
`x.xx − 0.005 ≤ pb* < x.xx + 0.005`, 곧 아래 `RoundsTo`다.

식 자체(부채비율이 그대로일 필요충분조건)는 korea-fiscal-model의
`KoreaFiscalModel.stationary_pb_iff`가 다룬다. 이 파일은 표의 산술만 본다.
-/

namespace ClaimDB.Fiscal

/-- `num / den`(0.001%p 단위)이 `centi`(0.01%p 단위)로 반올림된다. -/
abbrev RoundsTo (num den centi : Nat) : Prop :=
  (centi * 10 - 5) * den ≤ num ∧ num < (centi * 10 + 5) * den

/-- 기준: r = 2.89%, g = 4.00%, b = 48.3% → pb* = −0.52%p.
`g > r`이라 부호는 음수이고, 크기는 0.52%p로 반올림된다(계산값 −0.5155%p). -/
theorem pb_base_rounds :
    289 < 400 ∧ RoundsTo ((400 - 289) * 4830 * 10) (10000 + 400) 52 := by
  decide

/-- 중립: r = g = 3.50% → pb* = 0.00%p. -/
theorem pb_neutral_rounds :
    RoundsTo ((350 - 350) * 4830 * 10) (10000 + 350) 0 := by
  decide

/-- 고금리·저성장: r = 4.50%, g = 3.00%, b = 48.3% → pb* = +0.70%p (계산값 0.7034%p). -/
theorem pb_stress_rounds :
    RoundsTo ((450 - 300) * 4830 * 10) (10000 + 300) 70 := by
  decide

/-- 고부채: r = 4.50%, g = 3.00%, b = 60% → pb* = +0.87%p (계산값 0.8738%p). -/
theorem pb_highdebt_rounds :
    RoundsTo ((450 - 300) * 6000 * 10) (10000 + 300) 87 := by
  decide

/-- 국민연금 보험료율: 9.0%에서 2026~2033년 8년 동안 매년 0.5%p → 13.0% (0.1%p 단위). -/
theorem nps_rate_path : 90 + 5 * (2033 - 2026 + 1) = 130 := by
  decide

end ClaimDB.Fiscal
