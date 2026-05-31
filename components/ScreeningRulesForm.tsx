"use client";

import { useState } from "react";
import { UseFormReturn, useWatch } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Plus, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { ListingFormValues } from "./ListingForm";

interface ScreeningRulesFormProps {
  form: UseFormReturn<ListingFormValues>;
}

const EMPLOYMENT_OPTIONS = [
  { value: "permanent", label: "Permanent" },
  { value: "contract", label: "Fixed-term contract" },
  { value: "self_employed", label: "Self-employed" },
  { value: "other", label: "Other" },
];

const DEFAULT_DOC_LABELS: Record<string, string> = {
  latest_payslip: "Latest payslip",
  bank_statements_3m: "3 months bank statements",
  id_copy: "ID copy",
  bank_statements_6m: "6 months bank statements",
  tax_assessments_2yr: "2 years tax assessments",
};

export default function ScreeningRulesForm({ form }: ScreeningRulesFormProps) {
  const { register, setValue, getValues, watch } = form;
  const [newDisqualifier, setNewDisqualifier] = useState("");
  const [newRequiredDoc, setNewRequiredDoc] = useState("");
  const [newSelfEmployedDoc, setNewSelfEmployedDoc] = useState("");

  const monthlyRent = useWatch({ control: form.control, name: "monthly_rent" });
  const multiplier = useWatch({ control: form.control, name: "prescreening_rules.min_income_multiplier" });
  const employmentTypes = useWatch({ control: form.control, name: "prescreening_rules.employment_types_allowed" });
  const petsAllowed = useWatch({ control: form.control, name: "prescreening_rules.pets_allowed" });
  const smokingAllowed = useWatch({ control: form.control, name: "prescreening_rules.smoking_allowed" });
  const requireSaId = useWatch({ control: form.control, name: "prescreening_rules.require_sa_id" });
  const customDisqualifiers = useWatch({ control: form.control, name: "prescreening_rules.custom_disqualifiers" }) ?? [];
  const tpnRequired = useWatch({ control: form.control, name: "postscreening_checklist.tpn_check_required" });
  const referenceRequired = useWatch({ control: form.control, name: "postscreening_checklist.reference_check_required" });
  const interviewRequired = useWatch({ control: form.control, name: "postscreening_checklist.landlord_interview_required" });
  const requiredDocs = useWatch({ control: form.control, name: "postscreening_checklist.required_docs" }) ?? [];
  const selfEmployedDocs = useWatch({ control: form.control, name: "postscreening_checklist.self_employed_extra_docs" }) ?? [];

  const minIncome = monthlyRent && multiplier ? monthlyRent * multiplier : null;

  function toggleEmploymentType(value: string, checked: boolean) {
    const current = getValues("prescreening_rules.employment_types_allowed") ?? [];
    if (checked) {
      setValue("prescreening_rules.employment_types_allowed", [...current, value], { shouldDirty: true });
    } else {
      setValue("prescreening_rules.employment_types_allowed", current.filter((t: string) => t !== value), { shouldDirty: true });
    }
  }

  function addDisqualifier() {
    if (!newDisqualifier.trim()) return;
    setValue("prescreening_rules.custom_disqualifiers", [...customDisqualifiers, newDisqualifier.trim()], { shouldDirty: true });
    setNewDisqualifier("");
  }

  function removeDisqualifier(index: number) {
    setValue("prescreening_rules.custom_disqualifiers", customDisqualifiers.filter((_: string, i: number) => i !== index), { shouldDirty: true });
  }

  function addRequiredDoc() {
    if (!newRequiredDoc.trim()) return;
    setValue("postscreening_checklist.required_docs", [...requiredDocs, newRequiredDoc.trim()], { shouldDirty: true });
    setNewRequiredDoc("");
  }

  function removeRequiredDoc(index: number) {
    setValue("postscreening_checklist.required_docs", requiredDocs.filter((_: string, i: number) => i !== index), { shouldDirty: true });
  }

  function addSelfEmployedDoc() {
    if (!newSelfEmployedDoc.trim()) return;
    setValue("postscreening_checklist.self_employed_extra_docs", [...selfEmployedDocs, newSelfEmployedDoc.trim()], { shouldDirty: true });
    setNewSelfEmployedDoc("");
  }

  function removeSelfEmployedDoc(index: number) {
    setValue("postscreening_checklist.self_employed_extra_docs", selfEmployedDocs.filter((_: string, i: number) => i !== index), { shouldDirty: true });
  }

  return (
    <div className="space-y-8">
      {/* Pre-Screening */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-gray-900">Pre-Screening Rules</h3>

        {/* Income multiplier */}
        <div className="space-y-2">
          <Label htmlFor="multiplier">Minimum income multiplier</Label>
          <Input
            id="multiplier"
            type="number"
            min="1"
            step="0.5"
            {...register("prescreening_rules.min_income_multiplier", { valueAsNumber: true })}
            className="w-32"
          />
          {minIncome !== null && (
            <p className="text-sm text-muted-foreground">
              Applicant must earn at least {formatCurrency(minIncome)}/month
            </p>
          )}
        </div>

        {/* Employment types */}
        <div className="space-y-3">
          <Label>Allowed employment types</Label>
          <div className="space-y-2">
            {EMPLOYMENT_OPTIONS.map((opt) => (
              <div key={opt.value} className="flex items-center gap-2">
                <Checkbox
                  id={`emp-${opt.value}`}
                  checked={employmentTypes?.includes(opt.value) ?? false}
                  onCheckedChange={(checked) => toggleEmploymentType(opt.value, !!checked)}
                />
                <Label htmlFor={`emp-${opt.value}`} className="font-normal cursor-pointer">
                  {opt.label}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Max occupants */}
        <div className="space-y-2">
          <Label htmlFor="max-occupants">Maximum occupants</Label>
          <Input
            id="max-occupants"
            type="number"
            min="1"
            placeholder="No limit"
            {...register("prescreening_rules.max_occupants", {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
            className="w-32"
          />
        </div>

        {/* Pets / Smoking / SA ID */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="pets-allowed">Pets allowed</Label>
            <Switch
              id="pets-allowed"
              checked={petsAllowed ?? false}
              onCheckedChange={(checked) => setValue("prescreening_rules.pets_allowed", checked, { shouldDirty: true })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="smoking-allowed">Smoking allowed</Label>
            <Switch
              id="smoking-allowed"
              checked={smokingAllowed ?? false}
              onCheckedChange={(checked) => setValue("prescreening_rules.smoking_allowed", checked, { shouldDirty: true })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="require-sa-id">Require SA ID number</Label>
            <Switch
              id="require-sa-id"
              checked={requireSaId ?? true}
              onCheckedChange={(checked) => setValue("prescreening_rules.require_sa_id", checked, { shouldDirty: true })}
            />
          </div>
        </div>

        {/* Custom disqualifiers */}
        <div className="space-y-3">
          <Label>Custom disqualifiers</Label>
          <p className="text-sm text-muted-foreground">
            Plain English rules evaluated by AI during application review.
          </p>
          <div className="space-y-2">
            {customDisqualifiers.map((rule: string, index: number) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
                <span className="flex-1 text-sm">{rule}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => removeDisqualifier(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newDisqualifier}
              onChange={(e) => setNewDisqualifier(e.target.value)}
              placeholder="e.g. Applicant must not be in debt review"
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addDisqualifier())}
            />
            <Button type="button" variant="outline" onClick={addDisqualifier}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </div>
      </div>

      <Separator />

      {/* Post-Screening */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-gray-900">Post-Screening Checklist</h3>

        {/* Required docs */}
        <div className="space-y-3">
          <Label>Required documents (all applicants)</Label>
          <div className="space-y-2">
            {requiredDocs.map((doc: string, index: number) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
                <span className="flex-1 text-sm">{DEFAULT_DOC_LABELS[doc] ?? doc}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => removeRequiredDoc(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newRequiredDoc}
              onChange={(e) => setNewRequiredDoc(e.target.value)}
              placeholder="e.g. proof_of_employment"
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addRequiredDoc())}
            />
            <Button type="button" variant="outline" onClick={addRequiredDoc}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </div>

        {/* Self-employed docs */}
        <div className="space-y-3">
          <Label>Additional docs for self-employed applicants</Label>
          <div className="space-y-2">
            {selfEmployedDocs.map((doc: string, index: number) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
                <span className="flex-1 text-sm">{DEFAULT_DOC_LABELS[doc] ?? doc}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => removeSelfEmployedDoc(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newSelfEmployedDoc}
              onChange={(e) => setNewSelfEmployedDoc(e.target.value)}
              placeholder="e.g. bank_statements_6m"
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSelfEmployedDoc())}
            />
            <Button type="button" variant="outline" onClick={addSelfEmployedDoc}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="tpn-required">TPN RentCheck required</Label>
              <p className="text-sm text-muted-foreground">Landlord action item</p>
            </div>
            <Switch
              id="tpn-required"
              checked={tpnRequired ?? true}
              onCheckedChange={(checked) => setValue("postscreening_checklist.tpn_check_required", checked, { shouldDirty: true })}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="ref-required">Reference check required</Label>
              <p className="text-sm text-muted-foreground">Landlord action item</p>
            </div>
            <Switch
              id="ref-required"
              checked={referenceRequired ?? false}
              onCheckedChange={(checked) => setValue("postscreening_checklist.reference_check_required", checked, { shouldDirty: true })}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="interview-required">Landlord interview required</Label>
              <p className="text-sm text-muted-foreground">Landlord action item</p>
            </div>
            <Switch
              id="interview-required"
              checked={interviewRequired ?? false}
              onCheckedChange={(checked) => setValue("postscreening_checklist.landlord_interview_required", checked, { shouldDirty: true })}
            />
          </div>
        </div>

        {/* Additional instructions */}
        <div className="space-y-2">
          <Label htmlFor="additional-instructions">Additional instructions to applicant</Label>
          <p className="text-sm text-muted-foreground">
            Included verbatim in the document request email.
          </p>
          <Textarea
            id="additional-instructions"
            {...register("postscreening_checklist.additional_instructions")}
            rows={3}
            placeholder="e.g. Please name your files clearly with your full name."
          />
        </div>
      </div>
    </div>
  );
}
