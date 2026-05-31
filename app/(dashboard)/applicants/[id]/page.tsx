import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import ApplicantDetail from "@/components/ApplicantDetail";
import PostscreeningChecklist from "@/components/PostscreeningChecklist";
import ConversationThread from "@/components/ConversationThread";
import { ArrowLeft } from "lucide-react";
import type { Listing, Applicant, Conversation } from "@/lib/types";
import { STATUS_LABELS, STATUS_COLORS } from "@/lib/types";
import type { ApplicantStatus } from "@/lib/types";

interface ApplicantDetailPageProps {
  params: { id: string };
}

const QUALIFIED_STATUSES: ApplicantStatus[] = [
  "qualified", "viewing_scheduled", "post_viewing", "docs_received", "reviewed", "rejected"
];

export default async function ApplicantDetailPage({ params }: ApplicantDetailPageProps) {
  const supabase = createClient();

  const [
    { data: applicant, error: applicantError },
    { data: conversations },
  ] = await Promise.all([
    supabase
      .from("applicants")
      .select("*, listings(*)")
      .eq("id", params.id)
      .single(),
    supabase
      .from("conversations")
      .select("*")
      .eq("applicant_id", params.id)
      .order("created_at", { ascending: true }),
  ]);

  if (applicantError || !applicant) notFound();

  const listing = applicant.listings as Listing;
  const showChecklist = QUALIFIED_STATUSES.includes(applicant.status as ApplicantStatus) && applicant.postscreening_items;

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <Link
          href={`/listings/${listing.id}`}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {listing.property_name}
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold text-gray-900">{applicant.full_name}</h1>
          <span className={`px-2.5 py-0.5 rounded-full text-sm font-semibold ${STATUS_COLORS[applicant.status as ApplicantStatus]}`}>
            {STATUS_LABELS[applicant.status as ApplicantStatus]}
          </span>
        </div>
        <p className="text-gray-500 mt-1">{listing.property_name} · {listing.address}</p>
      </div>

      {/* Applicant summary */}
      <Card>
        <CardHeader>
          <CardTitle>Application Details</CardTitle>
        </CardHeader>
        <CardContent>
          <ApplicantDetail applicant={applicant as Applicant} listing={listing} />
        </CardContent>
      </Card>

      {/* Post-screening checklist */}
      {showChecklist && (
        <Card>
          <CardHeader>
            <CardTitle>Post-Screening Checklist</CardTitle>
          </CardHeader>
          <CardContent>
            <PostscreeningChecklist
              applicantId={applicant.id}
              items={applicant.postscreening_items!}
            />
          </CardContent>
        </Card>
      )}

      {/* Conversation history */}
      <Card>
        <CardHeader>
          <CardTitle>Conversation History</CardTitle>
        </CardHeader>
        <CardContent>
          <ConversationThread conversations={(conversations ?? []) as Conversation[]} />
        </CardContent>
      </Card>
    </div>
  );
}
