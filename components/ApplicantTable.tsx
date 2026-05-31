import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { STATUS_LABELS, STATUS_COLORS, EMPLOYMENT_TYPE_LABELS } from "@/lib/types";
import type { Applicant, ApplicantStatus, Listing } from "@/lib/types";
import { format } from "date-fns";
import { TrendingUp, TrendingDown } from "lucide-react";

interface ApplicantTableProps {
  listingId: string;
  listing: Listing;
}

export default async function ApplicantTable({ listingId, listing }: ApplicantTableProps) {
  const supabase = createClient();

  const { data: applicants } = await supabase
    .from("applicants")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false });

  const minIncome = listing.monthly_rent * listing.prescreening_rules.min_income_multiplier;

  if (!applicants || applicants.length === 0) {
    return <p className="text-gray-500 text-sm">No applicants yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b bg-gray-50">
            <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Name</th>
            <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Income</th>
            <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Employment</th>
            <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Occupants</th>
            <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
            <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Applied</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {applicants.map((applicant: Applicant) => {
            const incomeOk = (applicant.gross_monthly_income ?? 0) >= minIncome;
            return (
              <tr key={applicant.id} className="hover:bg-gray-50 cursor-pointer">
                <td className="px-4 py-3">
                  <Link href={`/applicants/${applicant.id}`} className="font-medium text-gray-900 hover:text-blue-600">
                    {applicant.full_name}
                  </Link>
                  <p className="text-sm text-gray-500">{applicant.email}</p>
                </td>
                <td className="px-4 py-3">
                  <div className={`flex items-center gap-1 text-sm font-medium ${incomeOk ? "text-green-600" : "text-red-600"}`}>
                    {incomeOk ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {applicant.gross_monthly_income ? formatCurrency(applicant.gross_monthly_income) : "—"}
                  </div>
                  <p className="text-xs text-gray-400">min {formatCurrency(minIncome)}</p>
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {EMPLOYMENT_TYPE_LABELS[applicant.employment_type ?? ""] ?? applicant.employment_type ?? "—"}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {applicant.num_occupants ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[applicant.status as ApplicantStatus]}`}>
                    {STATUS_LABELS[applicant.status as ApplicantStatus]}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">
                  {format(new Date(applicant.created_at), "d MMM yyyy")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
