import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, Calendar, FileCheck } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { STATUS_LABELS, STATUS_COLORS } from "@/lib/types";
import type { ApplicantStatus } from "@/lib/types";
import Link from "next/link";
import { format } from "date-fns";

export default async function DashboardPage() {
  const supabase = createClient();

  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    { count: activeListings },
    { count: qualifiedApplicants },
    { count: viewingsThisWeek },
    { count: awaitingReview },
    { data: recentActivity },
  ] = await Promise.all([
    supabase.from("listings").select("*", { count: "exact", head: true }).eq("active", true),
    supabase.from("applicants").select("*", { count: "exact", head: true }).eq("status", "qualified"),
    supabase
      .from("applicants")
      .select("*", { count: "exact", head: true })
      .eq("status", "viewing_scheduled")
      .gte("viewing_datetime", now.toISOString())
      .lte("viewing_datetime", weekFromNow.toISOString()),
    supabase.from("applicants").select("*", { count: "exact", head: true }).eq("status", "docs_received"),
    supabase
      .from("applicants")
      .select("id, full_name, status, created_at, listings(property_name)")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const stats = [
    { title: "Active Listings", value: activeListings ?? 0, icon: Building2, color: "text-blue-600", bg: "bg-blue-50" },
    { title: "Qualified Applicants", value: qualifiedApplicants ?? 0, icon: Users, color: "text-green-600", bg: "bg-green-50" },
    { title: "Viewings This Week", value: viewingsThisWeek ?? 0, icon: Calendar, color: "text-purple-600", bg: "bg-purple-50" },
    { title: "Awaiting Review", value: awaitingReview ?? 0, icon: FileCheck, color: "text-yellow-600", bg: "bg-yellow-50" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your rental portfolio</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.bg}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {!recentActivity || recentActivity.length === 0 ? (
            <p className="text-gray-500 text-sm">No activity yet.</p>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((applicant: any) => (
                <Link
                  key={applicant.id}
                  href={`/applicants/${applicant.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <p className="font-medium text-gray-900">{applicant.full_name}</p>
                    <p className="text-sm text-gray-500">
                      {applicant.listings?.property_name ?? "Unknown property"} ·{" "}
                      {format(new Date(applicant.created_at), "d MMM yyyy")}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[applicant.status as ApplicantStatus]}`}
                  >
                    {STATUS_LABELS[applicant.status as ApplicantStatus]}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
