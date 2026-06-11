"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { evaluatePrescreening } from "@/lib/prescreening";
import { isValidSaId } from "@/lib/sa-id";
import { formatCurrency } from "@/lib/utils";
import type { Listing } from "@/lib/types";
import { AlertCircle } from "lucide-react";

const applicationSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(7, "Phone number required"),
  id_number: z.string().optional(),
  gross_monthly_income: z.number({ invalid_type_error: "Enter a number" }).positive("Must be positive"),
  employment_type: z.enum(["permanent", "contract", "self_employed", "other"], {
    errorMap: () => ({ message: "Select employment type" }),
  }),
  employer_name: z.string().min(1, "Required"),
  num_occupants: z.number({ invalid_type_error: "Enter a number" }).int().min(1, "Minimum 1"),
  has_pets: z.boolean(),
  smoking: z.boolean(),
  desired_move_in: z.string().min(1, "Required"),
  referral_source: z.string().optional(),
  popia_consent: z.literal(true, { errorMap: () => ({ message: "You must consent to continue" }) }),
});

function makeApplicationSchema(requireSaId: boolean) {
  return applicationSchema.superRefine((data, ctx) => {
    if (requireSaId && !data.id_number) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["id_number"], message: "SA ID number is required" });
    } else if (data.id_number && !isValidSaId(data.id_number)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["id_number"], message: "Enter a valid 13-digit SA ID number" });
    }
  });
}

type ApplicationFormValues = z.infer<typeof applicationSchema>;

interface ApplicationFormProps {
  listing: Listing;
}

export default function ApplicationForm({ listing }: ApplicationFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [screeningErrors, setScreeningErrors] = useState<string[]>([]);

  const schema = useMemo(
    () => makeApplicationSchema(listing.prescreening_rules.require_sa_id),
    [listing.prescreening_rules.require_sa_id]
  );

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<ApplicationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      has_pets: false,
      smoking: false,
      popia_consent: undefined,
    },
  });

  const rules = listing.prescreening_rules;
  const rent = listing.monthly_rent;

  const income = useWatch({ control, name: "gross_monthly_income" });
  const employmentType = useWatch({ control, name: "employment_type" });
  const numOccupants = useWatch({ control, name: "num_occupants" });
  const hasPets = useWatch({ control, name: "has_pets" });
  const smoking = useWatch({ control, name: "smoking" });

  useEffect(() => {
    if (!income || !employmentType) {
      setScreeningErrors([]);
      return;
    }
    const result = evaluatePrescreening(
      {
        gross_monthly_income: income ?? 0,
        employment_type: employmentType ?? "",
        num_occupants: numOccupants ?? 1,
        has_pets: hasPets ?? false,
        smoking: smoking ?? false,
      },
      rules,
      rent
    );

    const messages: string[] = [];
    for (const reason of result.failReasons) {
      if (reason === "income_too_low") {
        messages.push(`Your income does not meet the minimum requirement for this property. Minimum: ${formatCurrency(rent * rules.min_income_multiplier)}/month`);
      } else if (reason === "employment_type_not_allowed") {
        const allowed = rules.employment_types_allowed.map((t) => ({ permanent: "Permanent", contract: "Fixed-term contract", self_employed: "Self-employed", other: "Other" }[t] ?? t)).join(", ");
        messages.push(`This property requires ${allowed} employment.`);
      } else if (reason === "too_many_occupants") {
        messages.push(`The maximum number of occupants for this property is ${rules.max_occupants}.`);
      } else if (reason === "pets_not_allowed") {
        messages.push("This property does not allow pets.");
      } else if (reason === "smoking_not_allowed") {
        messages.push("This property does not allow smoking.");
      }
    }
    setScreeningErrors(messages);
  }, [income, employmentType, numOccupants, hasPets, smoking, rules, rent]);

  async function onSubmit(values: ApplicationFormValues) {
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, listing_id: listing.id }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Submission failed");
      }
      setSubmitted(true);
    } catch (err: any) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="text-center py-12">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Application Received</h2>
        <p className="text-gray-600 mt-2">
          Thank you, we&apos;ve received your application and will be in touch within a few minutes.
        </p>
      </div>
    );
  }

  const showPets = !rules.pets_allowed;
  const showSmoking = !rules.smoking_allowed;
  const showIdNumber = rules.require_sa_id;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Prescreening alerts */}
      {screeningErrors.length > 0 && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 space-y-2">
          {screeningErrors.map((msg) => (
            <div key={msg} className="flex items-start gap-2 text-red-700">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p className="text-sm">{msg}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Full name */}
        <div className="space-y-2">
          <Label htmlFor="full_name">Full name *</Label>
          <Input id="full_name" {...register("full_name")} />
          {errors.full_name && <p className="text-sm text-destructive">{errors.full_name.message}</p>}
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="email">Email address *</Label>
          <Input id="email" type="email" {...register("email")} />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>

        {/* Phone */}
        <div className="space-y-2">
          <Label htmlFor="phone">Phone number *</Label>
          <Input id="phone" type="tel" {...register("phone")} />
          {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
        </div>

        {/* SA ID */}
        {showIdNumber && (
          <div className="space-y-2">
            <Label htmlFor="id_number">SA ID number *</Label>
            <Input id="id_number" {...register("id_number")} placeholder="13-digit ID number" />
            {errors.id_number && <p className="text-sm text-destructive">{errors.id_number.message}</p>}
          </div>
        )}

        {/* Income */}
        <div className="space-y-2">
          <Label htmlFor="gross_monthly_income">
            Gross monthly income (before deductions) *
          </Label>
          <Input
            id="gross_monthly_income"
            type="number"
            min="0"
            step="500"
            {...register("gross_monthly_income", { valueAsNumber: true })}
          />
          <p className="text-xs text-gray-500">
            Must be at least {formatCurrency(rent * rules.min_income_multiplier)}/month
          </p>
          {errors.gross_monthly_income && (
            <p className="text-sm text-destructive">{errors.gross_monthly_income.message}</p>
          )}
        </div>

        {/* Employment type */}
        <div className="space-y-2">
          <Label>Employment type *</Label>
          <Select onValueChange={(v) => setValue("employment_type", v as any)}>
            <SelectTrigger>
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="permanent">Permanent</SelectItem>
              <SelectItem value="contract">Fixed-term contract</SelectItem>
              <SelectItem value="self_employed">Self-employed</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          {errors.employment_type && (
            <p className="text-sm text-destructive">{errors.employment_type.message}</p>
          )}
        </div>

        {/* Employer */}
        <div className="space-y-2">
          <Label htmlFor="employer_name">Employer / Business name *</Label>
          <Input id="employer_name" {...register("employer_name")} />
          {errors.employer_name && <p className="text-sm text-destructive">{errors.employer_name.message}</p>}
        </div>

        {/* Occupants */}
        <div className="space-y-2">
          <Label htmlFor="num_occupants">
            Number of occupants (including yourself) *
            {rules.max_occupants && (
              <span className="font-normal text-gray-500"> — max {rules.max_occupants}</span>
            )}
          </Label>
          <Input
            id="num_occupants"
            type="number"
            min="1"
            max={rules.max_occupants ?? undefined}
            {...register("num_occupants", { valueAsNumber: true })}
          />
          {errors.num_occupants && <p className="text-sm text-destructive">{errors.num_occupants.message}</p>}
        </div>

        {/* Pets */}
        {showPets && (
          <div className="space-y-2">
            <Label>Do you have pets?</Label>
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="false"
                  {...register("has_pets")}
                  onChange={() => setValue("has_pets", false)}
                />
                <span className="text-sm">No</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="true"
                  {...register("has_pets")}
                  onChange={() => setValue("has_pets", true)}
                />
                <span className="text-sm">Yes</span>
              </label>
            </div>
          </div>
        )}

        {/* Smoking */}
        {showSmoking && (
          <div className="space-y-2">
            <Label>Do you smoke?</Label>
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="false"
                  {...register("smoking")}
                  onChange={() => setValue("smoking", false)}
                />
                <span className="text-sm">No</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="true"
                  {...register("smoking")}
                  onChange={() => setValue("smoking", true)}
                />
                <span className="text-sm">Yes</span>
              </label>
            </div>
          </div>
        )}

        {/* Move-in date */}
        <div className="space-y-2">
          <Label htmlFor="desired_move_in">Desired move-in date *</Label>
          <Input id="desired_move_in" type="date" {...register("desired_move_in")} />
          {errors.desired_move_in && <p className="text-sm text-destructive">{errors.desired_move_in.message}</p>}
        </div>

        {/* Referral */}
        <div className="space-y-2">
          <Label htmlFor="referral_source">How did you hear about this listing?</Label>
          <Input id="referral_source" {...register("referral_source")} placeholder="Optional" />
        </div>
      </div>

      {/* POPIA consent */}
      <div className="rounded-md border p-4 bg-gray-50">
        <div className="flex items-start gap-3">
          <Checkbox
            id="popia"
            onCheckedChange={(checked) => setValue("popia_consent", checked === true ? true : undefined as any)}
          />
          <Label htmlFor="popia" className="text-sm font-normal cursor-pointer leading-relaxed">
            I consent to Petram Property Investments (Pty) Ltd processing my personal information
            for the purpose of tenant vetting, in accordance with POPIA.
          </Label>
        </div>
        {errors.popia_consent && (
          <p className="text-sm text-destructive mt-2">{errors.popia_consent.message}</p>
        )}
      </div>

      {serverError && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700">{serverError}</p>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={submitting || screeningErrors.length > 0}
      >
        {submitting ? "Submitting..." : "Submit Application"}
      </Button>
    </form>
  );
}
