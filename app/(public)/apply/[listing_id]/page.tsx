import { createClient } from "@/lib/supabase/server";
import ApplicationForm from "@/components/ApplicationForm";
import { formatCurrency } from "@/lib/utils";
import { Building2, Calendar, BedDouble, Bath, Car, Sofa } from "lucide-react";
import type { Listing } from "@/lib/types";
import { format } from "date-fns";

interface ApplyPageProps {
  params: { listing_id: string };
}

export default async function ApplyPage({ params }: ApplyPageProps) {
  const supabase = createClient();

  const { data: listing } = await supabase
    .from("listings")
    .select("*")
    .eq("id", params.listing_id)
    .eq("active", true)
    .single();

  if (!listing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">Listing Not Available</h1>
          <p className="text-gray-500 mt-2">
            This listing is no longer available or the link is incorrect.
          </p>
        </div>
      </div>
    );
  }

  const rules = listing.prescreening_rules;

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold text-blue-600 uppercase tracking-wide">
            Petram Property Investments
          </p>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">{listing.property_name}</h1>
          <p className="text-gray-500 mt-1">{listing.address}</p>
        </div>

        {/* Property summary */}
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(listing.monthly_rent)}</p>
              <p className="text-xs text-gray-500">per month</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(listing.deposit)}</p>
              <p className="text-xs text-gray-500">deposit</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">Available</p>
              <p className="text-sm text-gray-500">
                {listing.available_from
                  ? format(new Date(listing.available_from), "d MMM yyyy")
                  : "Immediately"}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">Income required</p>
              <p className="text-sm text-gray-500">
                min {formatCurrency(listing.monthly_rent * rules.min_income_multiplier)}/mo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
            {listing.bedrooms !== null && (
              <span className="flex items-center gap-1">
                <BedDouble className="h-4 w-4" /> {listing.bedrooms} bed
              </span>
            )}
            {listing.bathrooms !== null && (
              <span className="flex items-center gap-1">
                <Bath className="h-4 w-4" /> {listing.bathrooms} bath
              </span>
            )}
            {listing.parking && (
              <span className="flex items-center gap-1">
                <Car className="h-4 w-4" /> Parking
              </span>
            )}
            {listing.furnished && (
              <span className="flex items-center gap-1">
                <Sofa className="h-4 w-4" /> Furnished
              </span>
            )}
          </div>

          {listing.utilities_included && (
            <p className="mt-3 text-sm text-gray-600">
              <span className="font-medium">Utilities:</span> {listing.utilities_included}
            </p>
          )}

          {/* Key rules summary */}
          <div className="mt-4 pt-4 border-t flex flex-wrap gap-3 text-xs">
            {!rules.pets_allowed && (
              <span className="px-2 py-1 bg-red-50 text-red-700 rounded">No pets</span>
            )}
            {rules.pets_allowed && (
              <span className="px-2 py-1 bg-green-50 text-green-700 rounded">Pets welcome</span>
            )}
            {!rules.smoking_allowed && (
              <span className="px-2 py-1 bg-red-50 text-red-700 rounded">No smoking</span>
            )}
            {rules.max_occupants && (
              <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded">
                Max {rules.max_occupants} occupants
              </span>
            )}
          </div>
        </div>

        {/* Application form */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Apply for this property</h2>
          <ApplicationForm listing={listing as Listing} />
        </div>
      </div>
    </div>
  );
}
