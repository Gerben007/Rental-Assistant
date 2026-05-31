import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import ApplicantTable from "@/components/ApplicantTable";
import { Pencil, Copy, ExternalLink } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Listing } from "@/lib/types";
import CopyButton from "./CopyButton";

interface ListingDetailPageProps {
  params: { id: string };
}

export default async function ListingDetailPage({ params }: ListingDetailPageProps) {
  const supabase = createClient();

  const { data: listing, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !listing) notFound();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const publicFormUrl = `${appUrl}/apply/${listing.id}`;

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">{listing.property_name}</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-sm font-medium ${listing.active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
              {listing.active ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="text-gray-500 mt-1">{listing.address}</p>
        </div>
        <Link href={`/listings/${listing.id}/edit`}>
          <Button variant="outline">
            <Pencil className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </Link>
      </div>

      {/* Property summary */}
      <Card>
        <CardHeader>
          <CardTitle>Property Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-gray-500">Monthly Rent</p>
              <p className="text-lg font-semibold">{formatCurrency(listing.monthly_rent)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Deposit</p>
              <p className="text-lg font-semibold">{formatCurrency(listing.deposit)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Available From</p>
              <p className="text-lg font-semibold">{listing.available_from ?? "Immediately"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Bedrooms / Bathrooms</p>
              <p className="text-lg font-semibold">{listing.bedrooms ?? "—"} / {listing.bathrooms ?? "—"}</p>
            </div>
          </div>

          {listing.utilities_included && (
            <div className="mt-4">
              <p className="text-sm text-gray-500">Utilities</p>
              <p className="text-sm mt-1">{listing.utilities_included}</p>
            </div>
          )}

          <div className="flex gap-2 mt-4">
            {listing.parking && <Badge variant="secondary">Parking</Badge>}
            {listing.furnished && <Badge variant="secondary">Furnished</Badge>}
          </div>
        </CardContent>
      </Card>

      {/* Public form link */}
      <Card>
        <CardHeader>
          <CardTitle>Public Application Form</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <code className="flex-1 px-3 py-2 bg-gray-100 rounded text-sm font-mono truncate">
              {publicFormUrl}
            </code>
            <CopyButton text={publicFormUrl} />
            <a href={publicFormUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="icon">
                <ExternalLink className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Applicants */}
      <Card>
        <CardHeader>
          <CardTitle>Applicants</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ApplicantTable listingId={listing.id} listing={listing as Listing} />
        </CardContent>
      </Card>
    </div>
  );
}
