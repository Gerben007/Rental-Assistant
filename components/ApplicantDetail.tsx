"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { STATUS_LABELS, EMPLOYMENT_TYPE_LABELS } from "@/lib/types";
import type { Applicant, ApplicantStatus, Listing } from "@/lib/types";
import { CheckCircle, XCircle, TrendingUp, TrendingDown } from "lucide-react";
import { format } from "date-fns";

const ALL_STATUSES: ApplicantStatus[] = [
  "new", "qualified", "declined", "viewing_scheduled",
  "post_viewing", "docs_received", "reviewed", "rejected"
];

interface ApplicantDetailProps {
  applicant: Applicant;
  listing: Listing;
}

export default function ApplicantDetail({ applicant, listing }: ApplicantDetailProps) {
  const [status, setStatus] = useState<ApplicantStatus>(applicant.status);
  const [notes, setNotes] = useState(applicant.notes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const minIncome = listing.monthly_rent * listing.prescreening_rules.min_income_multiplier;
  const incomeOk = (applicant.gross_monthly_income ?? 0) >= minIncome;

  async function updateStatus(newStatus: ApplicantStatus) {
    const previousStatus = status;
    setStatus(newStatus);
    const supabase = createClient();
    const { error } = await supabase.from("applicants").update({ status: newStatus }).eq("id", applicant.id);
    if (error) {
      setStatus(previousStatus);
      toast({ title: "Failed to update status", description: error.message, variant: "destructive" });
      return;
    }
    router.refresh();
  }

  async function saveNotes() {
    setSavingNotes(true);
    const supabase = createClient();
    const { error } = await supabase.from("applicants").update({ notes }).eq("id", applicant.id);
    setSavingNotes(false);
    if (error) {
      toast({ title: "Failed to save notes", description: error.message, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      {/* Summary grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <p className="text-sm text-gray-500">Email</p>
          <p className="font-medium text-sm">{applicant.email}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Phone</p>
          <p className="font-medium text-sm">{applicant.phone ?? "—"}</p>
        </div>
        {applicant.id_number && (
          <div>
            <p className="text-sm text-gray-500">SA ID</p>
            <p className="font-medium text-sm font-mono">{applicant.id_number}</p>
          </div>
        )}
        <div>
          <p className="text-sm text-gray-500">Gross Income</p>
          <div className={`flex items-center gap-1 font-medium text-sm ${incomeOk ? "text-green-600" : "text-red-600"}`}>
            {incomeOk ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {applicant.gross_monthly_income ? formatCurrency(applicant.gross_monthly_income) : "—"}
          </div>
          <p className="text-xs text-gray-400">min {formatCurrency(minIncome)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Employment</p>
          <p className="font-medium text-sm">
            {EMPLOYMENT_TYPE_LABELS[applicant.employment_type ?? ""] ?? applicant.employment_type ?? "—"}
          </p>
          {applicant.employer_name && (
            <p className="text-xs text-gray-400">{applicant.employer_name}</p>
          )}
        </div>
        <div>
          <p className="text-sm text-gray-500">Occupants</p>
          <p className="font-medium text-sm">{applicant.num_occupants ?? "—"}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Pets</p>
          <p className="font-medium text-sm">{applicant.has_pets ? "Yes" : "No"}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Smoking</p>
          <p className="font-medium text-sm">{applicant.smoking ? "Yes" : "No"}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Move-in Date</p>
          <p className="font-medium text-sm">
            {applicant.desired_move_in
              ? format(new Date(applicant.desired_move_in), "d MMM yyyy")
              : "—"}
          </p>
        </div>
      </div>

      {/* Pre-screening result */}
      <div>
        <p className="text-sm text-gray-500 mb-2">Pre-screening</p>
        {applicant.prescreening_pass === true && (
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Passed all rules</span>
          </div>
        )}
        {applicant.prescreening_pass === false && (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-red-700">
              <XCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Failed prescreening</span>
            </div>
            {applicant.prescreening_fail_reasons && (
              <ul className="ml-6 space-y-0.5">
                {applicant.prescreening_fail_reasons.map((r) => (
                  <li key={r} className="text-xs text-red-600">• {r}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {applicant.prescreening_pass === null && (
          <p className="text-sm text-gray-400">Not yet evaluated</p>
        )}
      </div>

      {/* Status */}
      <div className="space-y-2">
        <Label>Status</Label>
        <Select value={status} onValueChange={(v) => updateStatus(v as ApplicantStatus)}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ALL_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Viewing */}
      {applicant.viewing_datetime && (
        <div>
          <p className="text-sm text-gray-500">Viewing scheduled</p>
          <p className="font-medium text-sm">
            {format(new Date(applicant.viewing_datetime), "d MMM yyyy, HH:mm")}
          </p>
        </div>
      )}

      {/* Referral */}
      {applicant.referral_source && (
        <div>
          <p className="text-sm text-gray-500">Heard about via</p>
          <p className="text-sm">{applicant.referral_source}</p>
        </div>
      )}

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={saveNotes}
          rows={4}
          placeholder="Add notes about this applicant..."
        />
        {savingNotes && <p className="text-xs text-gray-400">Saving...</p>}
      </div>
    </div>
  );
}
