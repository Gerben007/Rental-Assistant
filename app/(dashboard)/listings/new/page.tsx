import ListingForm from "@/components/ListingForm";

export default function NewListingPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">New Listing</h1>
        <p className="text-gray-500 mt-1">Add a new rental property</p>
      </div>
      <ListingForm />
    </div>
  );
}
