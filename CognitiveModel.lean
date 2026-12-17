import Mathlib.Basic.Real.Basic
import Mathlib.Tactic

namespace CognitiveModel

/-! 개입의 편익-비용비(BCR)와 우위(dominance) 논리 형식화.

각 개입은 비용 `cost`와 편익 `benefit`를 가지며, BCR은 그 비율이다.
같은 예산에서는 BCR이 높은 개입이 더 큰 편익을 내고, 예산이 늘면
선형 확장 가정 아래 편익도 단조롭게 는다. -/

/-- 편익-비용비. -/
noncomputable def bcr (benefit cost : ℝ) : ℝ := benefit / cost

/-- 같은 비용에서는 BCR이 높은 개입의 편익이 더 크다. -/
theorem benefit_lt_of_bcr_lt_of_cost_eq
    (b₁ b₂ c : ℝ) (hc : 0 < c)
    (h : bcr b₁ c < bcr b₂ c) : b₁ < b₂ := by
  unfold bcr at h
  exact (div_lt_div_iff_of_pos_right hc).mp h

/-- 비용이 같고 편익이 크면 BCR도 크다 (역방향). -/
theorem bcr_lt_of_benefit_lt_of_cost_eq
    (b₁ b₂ c : ℝ) (hc : 0 < c)
    (h : b₁ < b₂) : bcr b₁ c < bcr b₂ c := by
  unfold bcr
  exact (div_lt_div_iff_of_pos_right hc).mpr h

/-- 우위: 비용이 같거나 적으면서 편익이 크면 BCR이 크다. -/
theorem bcr_lt_of_dominates
    (b₁ b₂ c₁ c₂ : ℝ) (hb₁ : 0 ≤ b₁) (hc₁ : 0 < c₁) (hc₂ : 0 < c₂)
    (hcost : c₂ ≤ c₁) (hben : b₁ < b₂) :
    bcr b₁ c₁ < bcr b₂ c₂ := by
  unfold bcr
  rw [div_lt_div_iff₀ hc₁ hc₂]
  have h1 : b₁ * c₂ ≤ b₁ * c₁ := mul_le_mul_of_nonneg_left hcost hb₁
  have h2 : b₁ * c₁ < b₂ * c₁ := mul_lt_mul_of_pos_right hben hc₁
  linarith

/-- 고정 예산 `B`를 BCR `r`인 개입에 선형 확장하면 편익은 `r * B`. -/
def scaledBenefit (r B : ℝ) : ℝ := r * B

/-- 예산 배분 단조성: 같은 BCR이면 예산이 클수록 편익이 크거나 같다. -/
theorem scaledBenefit_mono_budget
    (r B₁ B₂ : ℝ) (hr : 0 ≤ r) (hB : B₁ ≤ B₂) :
    scaledBenefit r B₁ ≤ scaledBenefit r B₂ := by
  unfold scaledBenefit
  exact mul_le_mul_of_nonneg_left hB hr

/-- 같은 예산이면 BCR이 높을수록 편익이 크다. -/
theorem scaledBenefit_lt_of_bcr_lt
    (r₁ r₂ B : ℝ) (hB : 0 < B) (hr : r₁ < r₂) :
    scaledBenefit r₁ B < scaledBenefit r₂ B := by
  unfold scaledBenefit
  exact mul_lt_mul_of_pos_right hr hB

/-- 예산을 두 개입에 나눠도, 전부 BCR 높은 쪽에 넣는 것이 편익을
    최대화한다 (선형 확장 가정). -/
theorem allocate_all_to_higher_bcr
    (r₁ r₂ B x : ℝ) (hr : r₁ ≤ r₂) (hx : 0 ≤ x) (_hxB : x ≤ B) :
    scaledBenefit r₁ x + scaledBenefit r₂ (B - x) ≤ scaledBenefit r₂ B := by
  unfold scaledBenefit
  have h : r₁ * x ≤ r₂ * x := mul_le_mul_of_nonneg_right hr hx
  linarith

/-- BCR이 1보다 크면 편익이 비용을 초과한다 (순편익 양수). -/
theorem benefit_gt_cost_of_bcr_gt_one
    (b c : ℝ) (hc : 0 < c) (h : 1 < bcr b c) : c < b := by
  unfold bcr at h
  rw [lt_div_iff₀ hc] at h
  linarith

end CognitiveModel
