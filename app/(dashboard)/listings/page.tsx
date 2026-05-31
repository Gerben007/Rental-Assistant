import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, ExternalLink, Pencil } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import ActiveToggle from "./ActiveToggle";

export default async function ListingsPage() {
  const supabase = createClient();

  const { data: listings, error } = await supabase
    .from("listings")
    .select(`
      id, property_name, address, monthly_rent, active, created_at,
      applicants(count)
    `)
    .order("created_at", { ascending: false });

  if (error) {
    return <p className="text-destructive">Failed to load listings: {error.message}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Listings</h1>
          <p className="text-gray-500 mt-1">Manage your rental properties</p>
        </div>
        <Link href="/listings/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Listing
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {!listings || listings.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">No listings yet.</p>
              <Link href="/listings/new" className="mt-4 inline-block">
                <Button variant="outline">Create your first listing</Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Property</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Rent</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Applicants</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listings.map((listing: any) => (
                    <tr key={listing.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{listing.property_name}</p>
                        <p className="text-sm text-gray-500">{listing.address}</p>
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {formatCurrency(listing.monthly_rent)}/mo
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {listing.applicants?.[0]?.count ?? 0}
                      </td>
                      <td className="px-6 py-4">
                        <ActiveToggle listingId={listing.id} active={listing.active} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <Link href={`/listings/${listing.id}`}>
                            <Button variant="ghost" size="sm">View</Button>
                          </Link>
                          <Link href={`/listings/${listing.id}/edit`}>
                            <Button variant="ghost" size="sm">
                              <Pencil className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
