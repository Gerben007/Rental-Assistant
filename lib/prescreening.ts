import type { PrescreeningRules } from "./types";

export interface ScreeningInput {
  gross_monthly_income: number;
  employment_type: string;
  num_occupants: number;
  has_pets: boolean;
  smoking: boolean;
}

export interface ScreeningResult {
  pass: boolean;
  failReasons: string[];
}

export const FAIL_REASON_MESSAGES: Record<string, string> = {
  income_too_low: "Your income does not meet the minimum requirement for this property.",
  employment_type_not_allowed: "This property requires a different employment type.",
  too_many_occupants: "The number of occupants exceeds the maximum for this property.",
  pets_not_allowed: "This property does not allow pets.",
  smoking_not_allowed: "This property does not allow smoking.",
};

export function evaluatePrescreening(
  applicant: ScreeningInput,
  rules: PrescreeningRules,
  monthlyRent: number
): ScreeningResult {
  const failReasons: string[] = [];

  if (applicant.gross_monthly_income < monthlyRent * rules.min_income_multiplier) {
    failReasons.push("income_too_low");
  }

  if (!rules.employment_types_allowed.includes(applicant.employment_type)) {
    failReasons.push("employment_type_not_allowed");
  }

  if (rules.max_occupants !== null && applicant.num_occupants > rules.max_occupants) {
    failReasons.push("too_many_occupants");
  }

  if (!rules.pets_allowed && applicant.has_pets) {
    failReasons.push("pets_not_allowed");
  }

  if (!rules.smoking_allowed && applicant.smoking) {
    failReasons.push("smoking_not_allowed");
  }

  // custom_disqualifiers are NOT evaluated here — only in n8n via Claude API
  return { pass: failReasons.length === 0, failReasons };
}
