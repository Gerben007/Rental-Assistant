import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import ListingForm from "@/components/ListingForm";
import type { Listing } from "@/lib/types";

interface EditListingPageProps {
  params: { id: string };
}

export default async function EditListingPage({ params }: EditListingPageProps) {
  const supabase = createClient();

  const { data: listing, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !listing) notFound();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Edit Listing</h1>
        <p className="text-gray-500 mt-1">{listing.property_name}</p>
      </div>
      <ListingForm listing={listing as Listing} />
    </div>
  );
}
