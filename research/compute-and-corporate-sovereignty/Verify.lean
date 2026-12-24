/-!
# Audit of the compute/cost and corporate-sovereignty working papers

Compile with `lean -DwarningAsError=true Verify.lean` (Lean 4.19.0).
This is an exact-arithmetic and conditional-logic audit, not validation of
hardware specifications, market quotes, law, case studies, or the existence,
cost, or capability threshold of superintelligence. It does not establish
equivalence to the Python implementation. Scenario constants and the
continuity premise are supplied by the papers, not inferred by Lean.
-/

namespace PaperAudit

def gpus : Nat := 3120000
def perServer : Nat := 8
def servers : Nat := 390000
def serverW : Nat := 14300
def pueNum : Nat := 6
def pueDen : Nat := 5
def siteW : Nat := 100000000
def siteSlots : Nat := 5827
def siteCount : Nat := 67
def hoursYear : Nat := 8760

theorem baselineHardware :
    servers * perServer = gpus ∧ servers * serverW = 5577000000 ∧
    servers * serverW * pueNum = 6692400000 * pueDen := by decide

/-- Exact floor for one facility; a server is indivisible. -/
theorem siteCapacity :
    siteSlots * serverW * pueNum ≤ siteW * pueDen ∧
    siteW * pueDen < (siteSlots + 1) * serverW * pueNum := by decide

/-- Sixty-seven facilities suffice, but sixty-six cannot fit the stipulated fleet. -/
theorem sitesMinimal : (siteCount - 1) * siteSlots < servers ∧
    servers ≤ siteCount * siteSlots := by decide

theorem fiftyTwoInsufficient : 52 * siteW < 6692400000 ∧
    52 * 128700000 = 6692400000 := by decide

theorem modeledFp8 :
    servers * 36000000000000000 = 14040000000000000000000 ∧
    14040000000000000000000 * 2 = 5616000000000000000000 * 5 := by decide

/-- Same workload and same efficiency ratio assumed in the paper. -/
theorem precisionAndStorage :
    600000000000000 * 60 = 36000000000000000 ∧
    gpus * 60 = 187200000 ∧
    18500000 * 575 = 10637500000 ∧
    65000000 * 30 = 1950000000 := by decide

/-- Whole-server rounding and site-capacity minimality for the five scenarios.
The effective throughput is held at 5.616×10²¹ FLOP/s. -/
def scenario (n etaPercent puePercent slots sites : Nat) : Prop :=
    (n - 1) * 36000000000000000 * etaPercent < 5616000000000000000000 * 100 ∧
    5616000000000000000000 * 100 ≤ n * 36000000000000000 * etaPercent ∧
    slots * serverW * puePercent ≤ siteW * 100 ∧
    siteW * 100 < (slots + 1) * serverW * puePercent ∧
    (sites - 1) * slots < n ∧ n ≤ sites * slots

theorem sensitivityRows :
    scenario 624000 25 120 5827 108 ∧
    scenario 390000 40 110 6357 62 ∧
    scenario 390000 40 120 5827 67 ∧
    scenario 390000 40 135 5180 76 ∧
    scenario 260000 60 120 5827 45 := by
  unfold scenario
  decide

/-- Rates in U.S. cents per 8-GPU instance-hour, output in cents. -/
theorem rentCases :
    servers * 90 * 24 * 6152 = 5182444800000 ∧
    servers * 90 * 24 * 11504 = 9690969600000 ∧
    servers * hoursYear * 6152 = 21017692800000 ∧
    servers * hoursYear * 11504 = 39302265600000 := by decide

/-- Installed server demand in megawatts; the facility ratio is not reapplied. -/
def itMW : Nat := 5577

def capex (serverUSD siteUSDperITMW : Nat) : Nat :=
    servers * serverUSD + itMW * siteUSDperITMW

theorem capexCases :
    capex 300000 14000000 = 195078000000 ∧
    capex 360000 15000000 = 224055000000 ∧
    capex 500000 16000000 = 284232000000 := by
  unfold capex
  decide

/-- Electricity in kWh, and U.S. cents for the base energy bill.
The rate 0.0916 USD/kWh is 916/100 cents per kWh. -/
theorem energyAndBaseBill :
    6692400 * hoursYear = 58625424000 ∧
    58625424000 * 65 = 38106525600 * 100 ∧
    58625424000 * 80 = 46900339200 * 100 ∧
    46900339200 * 916 = 429607107072 * 100 := by decide

/-- At i = 2/25 (8%), CRF exactly equals
    (2 * 27^L) / (25 * (27^L - 25^L)).
Cross-multiplied bounds below are at resolution 10⁻⁶. -/
def crfNumerator (years : Nat) : Nat := 2 * 27 ^ years
def crfDenominator (years : Nat) : Nat := 25 * (27 ^ years - 25 ^ years)

def crfBound (years floorMicros : Nat) : Prop :=
    0 < crfDenominator years ∧
    floorMicros * crfDenominator years ≤ 1000000 * crfNumerator years ∧
    1000000 * crfNumerator years < (floorMicros + 1) * crfDenominator years

theorem crfBounds : crfBound 4 301920 ∧ crfBound 20 101852 := by
  unfold crfBound crfDenominator crfNumerator
  decide

/-- Exact cross-multiplied annualized subtotal in cents. It excludes the
operating-cost items excluded by the paper, and is not total ownership cost. -/
def annualizedDenominator : Nat := crfDenominator 4 * crfDenominator 20

def annualizedNumerator
    (hardwareUSD constructionUSD electricityCents : Nat) : Nat :=
    100 * hardwareUSD * crfNumerator 4 * crfDenominator 20 +
    100 * constructionUSD * crfNumerator 20 * crfDenominator 4 +
    electricityCents * annualizedDenominator

/-- Bounds establish the hundredth-of-a-billion-USD display rounding. -/
def roundsToHundredthBillion (num displayed : Nat) : Prop :=
    (2 * displayed - 1) * 1000000000 * annualizedDenominator ≤ 2 * num ∧
    2 * num < (2 * displayed + 1) * 1000000000 * annualizedDenominator

theorem annualizedSubtotals :
    roundsToHundredthBillion (annualizedNumerator 117000000000 78078000000 228639153600) 4556 ∧
    roundsToHundredthBillion (annualizedNumerator 140400000000 83655000000 429607107072) 5521 ∧
    roundsToHundredthBillion (annualizedNumerator 195000000000 89232000000 762130512000) 7558 := by
  unfold roundsToHundredthBillion annualizedNumerator annualizedDenominator crfNumerator crfDenominator
  decide

section Sovereignty

variable {Service Period : Type}

/-- A deliberately simple service-duration abstraction. `required` is true on
periods assessed as exceeding any tolerated outage for the named service.
Quantities have a common scale for supply and demand of that same service. -/
def Continuous (required : Service → Period → Prop)
    (supply demand : Service → Period → Nat) : Prop :=
  ∀ s t, required s t → demand s t ≤ supply s t

/-- Conditional implication only. The hypothesis connecting durable governance
to continuity is supplied by the model, not a theorem about statehood. -/
theorem persistentShortfallRulesOutModeledDurability
    {durable : Prop} {required : Service → Period → Prop}
    {supply demand : Service → Period → Nat}
    (needsContinuity : durable → Continuous required supply demand)
    {s : Service} {t : Period} (essential : required s t)
    (shortfall : supply s t < demand s t) : ¬ durable := by
  intro h
  exact (Nat.not_le_of_gt shortfall) (needsContinuity h s t essential)

/-- Hypothetical service basket in percentage points: no observed territory. -/
theorem exampleServiceShortfall : 70 + 20 < (100 : Nat) := by decide

end Sovereignty

#print axioms PaperAudit.baselineHardware
#print axioms PaperAudit.siteCapacity
#print axioms PaperAudit.sitesMinimal
#print axioms PaperAudit.fiftyTwoInsufficient
#print axioms PaperAudit.modeledFp8
#print axioms PaperAudit.precisionAndStorage
#print axioms PaperAudit.sensitivityRows
#print axioms PaperAudit.rentCases
#print axioms PaperAudit.capexCases
#print axioms PaperAudit.energyAndBaseBill
#print axioms PaperAudit.crfBounds
#print axioms PaperAudit.annualizedSubtotals
#print axioms PaperAudit.persistentShortfallRulesOutModeledDurability
#print axioms PaperAudit.exampleServiceShortfall

end PaperAudit

/-!
## Prospective crossing, not calendar prediction

The starting capacity, target, and growth factors are scenario inputs. This
audit does not predict observed hardware growth, same-task algorithmic progress,
superintelligence, or alignment. The step count is a whole number of years
from the stated baseline, not a wall-clock date.
-/
namespace ProspectiveCompute

/-- Cross-multiplied threshold for 100,000 units growing by `p / q` per step.
The model interprets this as a ratio only for positive denominators. -/
def Reaches (p q years : Nat) : Prop :=
  3120000 * q ^ years ≤ 100000 * p ^ years

def Earliest (p q years : Nat) : Prop :=
  Reaches p q years ∧ ∀ prior, prior < years → ¬ Reaches p q prior

theorem weightedPowerSucc (w g n : Nat) :
    w * g ^ (n + 1) = (w * g ^ n) * g :=
  (congrArg (fun x => w * x) (Nat.pow_succ g n)).trans
    (Nat.mul_assoc w (g ^ n) g).symm

theorem reachesSucc {p q n : Nat} (hgrowth : q ≤ p)
    (h : Reaches p q n) : Reaches p q (n + 1) := by
  change 3120000 * q ^ (n+1) ≤ 100000 * p ^ (n+1)
  exact (weightedPowerSucc 3120000 q n).symm ▸
    (weightedPowerSucc 100000 p n).symm ▸
      Nat.le_trans (Nat.mul_le_mul_right q h)
        (Nat.mul_le_mul_left (100000 * p ^ n) hgrowth)

theorem reachesMonotone {p q a b : Nat} (hgrowth : q ≤ p)
    (hab : a ≤ b) (h : Reaches p q a) : Reaches p q b := by
  have reachAdd : ∀ k, Reaches p q (a + k) :=
    fun k => Nat.rec h (fun _ ih => reachesSucc hgrowth ih) k
  match Nat.le.dest hab with
  | ⟨k, hk⟩ => exact hk ▸ reachAdd k

theorem earliestOfAdjacent {p q n : Nat} (hgrowth : q ≤ p)
    (hit : Reaches p q n) (miss : ¬ Reaches p q (n - 1)) :
    Earliest p q n := by
  refine ⟨hit, ?_⟩
  intro k hk h
  exact miss (reachesMonotone hgrowth (Nat.le_sub_one_of_lt hk) h)

theorem hardwareSlow : Earliest 5 4 16 := by
  exact earliestOfAdjacent (by decide) (by unfold Reaches; decide)
    (by unfold Reaches; decide)

theorem hardwareMiddle : Earliest 7 5 11 := by
  exact earliestOfAdjacent (by decide) (by unfold Reaches; decide)
    (by unfold Reaches; decide)

theorem hardwareFast : Earliest 8 5 8 := by
  exact earliestOfAdjacent (by decide) (by unfold Reaches; decide)
    (by unfold Reaches; decide)

theorem algorithmAdjustedSlow : Earliest 11 8 11 := by
  exact earliestOfAdjacent (by decide) (by unfold Reaches; decide)
    (by unfold Reaches; decide)

theorem algorithmAdjustedMiddle : Earliest 42 25 7 := by
  exact earliestOfAdjacent (by decide) (by unfold Reaches; decide)
    (by unfold Reaches; decide)

theorem algorithmAdjustedFast : Earliest 54 25 5 := by
  exact earliestOfAdjacent (by decide) (by unfold Reaches; decide)
    (by unfold Reaches; decide)

#print axioms ProspectiveCompute.reachesMonotone
#print axioms ProspectiveCompute.earliestOfAdjacent
#print axioms ProspectiveCompute.hardwareSlow
#print axioms ProspectiveCompute.hardwareMiddle
#print axioms ProspectiveCompute.hardwareFast
#print axioms ProspectiveCompute.algorithmAdjustedSlow
#print axioms ProspectiveCompute.algorithmAdjustedMiddle
#print axioms ProspectiveCompute.algorithmAdjustedFast

end ProspectiveCompute
