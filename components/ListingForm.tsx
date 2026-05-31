"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import ScreeningRulesForm from "./ScreeningRulesForm";
import type { Listing } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

const listingSchema = z.object({
  property_name: z.string().min(1, "Required"),
  address: z.string().min(1, "Required"),
  monthly_rent: z.number().positive("Must be positive"),
  deposit: z.number().positive("Must be positive"),
  available_from: z.string().optional(),
  bedrooms: z.number().int().min(0).nullable().optional(),
  bathrooms: z.number().min(0).nullable().optional(),
  parking: z.boolean(),
  furnished: z.boolean(),
  utilities_included: z.string().optional(),
  description: z.string().optional(),
  calendly_link: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  active: z.boolean(),
  prescreening_rules: z.object({
    min_income_multiplier: z.number().min(1),
    employment_types_allowed: z.array(z.string()),
    max_occupants: z.number().int().positive().nullable(),
    pets_allowed: z.boolean(),
    smoking_allowed: z.boolean(),
    require_sa_id: z.boolean(),
    custom_disqualifiers: z.array(z.string()),
  }),
  postscreening_checklist: z.object({
    required_docs: z.array(z.string()),
    self_employed_extra_docs: z.array(z.string()),
    tpn_check_required: z.boolean(),
    reference_check_required: z.boolean(),
    landlord_interview_required: z.boolean(),
    additional_instructions: z.string(),
  }),
});

export type ListingFormValues = z.infer<typeof listingSchema>;

const defaultValues: ListingFormValues = {
  property_name: "",
  address: "",
  monthly_rent: 0,
  deposit: 0,
  available_from: "",
  bedrooms: null,
  bathrooms: null,
  parking: false,
  furnished: false,
  utilities_included: "",
  description: "",
  calendly_link: "",
  active: true,
  prescreening_rules: {
    min_income_multiplier: 3,
    employment_types_allowed: ["permanent", "contract", "self_employed", "other"],
    max_occupants: null,
    pets_allowed: false,
    smoking_allowed: false,
    require_sa_id: true,
    custom_disqualifiers: [],
  },
  postscreening_checklist: {
    required_docs: ["latest_payslip", "bank_statements_3m", "id_copy"],
    self_employed_extra_docs: ["bank_statements_6m", "tax_assessments_2yr"],
    tpn_check_required: true,
    reference_check_required: false,
    landlord_interview_required: false,
    additional_instructions: "",
  },
};

interface ListingFormProps {
  listing?: Listing;
}

export default function ListingForm({ listing }: ListingFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const form = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: listing
      ? {
          property_name: listing.property_name,
          address: listing.address,
          monthly_rent: listing.monthly_rent,
          deposit: listing.deposit,
          available_from: listing.available_from ?? "",
          bedrooms: listing.bedrooms,
          bathrooms: listing.bathrooms,
          parking: listing.parking,
          furnished: listing.furnished,
          utilities_included: listing.utilities_included ?? "",
          description: listing.description ?? "",
          calendly_link: listing.calendly_link ?? "",
          active: listing.active,
          prescreening_rules: listing.prescreening_rules,
          postscreening_checklist: listing.postscreening_checklist,
        }
      : defaultValues,
  });

  const { register, handleSubmit, setValue, watch, formState: { errors } } = form;

  const parking = watch("parking");
  const furnished = watch("furnished");
  const active = watch("active");

  async function onSubmit(values: ListingFormValues) {
    setSaving(true);
    const supabase = createClient();
    try {
      const payload = {
        ...values,
        available_from: values.available_from || null,
        bedrooms: values.bedrooms || null,
        bathrooms: values.bathrooms || null,
        utilities_included: values.utilities_included || null,
        description: values.description || null,
        calendly_link: values.calendly_link || null,
      };

      if (listing) {
        const { error } = await supabase.from("listings").update(payload).eq("id", listing.id);
        if (error) throw error;
        toast({ title: "Listing updated successfully" });
        router.push(`/listings/${listing.id}`);
      } else {
        const { data, error } = await supabase.from("listings").insert(payload).select().single();
        if (error) throw error;
        toast({ title: "Listing created successfully" });
        router.push(`/listings/${data.id}`);
      }
      router.refresh();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Tabs defaultValue="property">
        <TabsList>
          <TabsTrigger value="property">Property Details</TabsTrigger>
          <TabsTrigger value="screening">Screening Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="property" className="mt-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="property_name">Property name *</Label>
                  <Input id="property_name" {...register("property_name")} />
                  {errors.property_name && (
                    <p className="text-sm text-destructive">{errors.property_name.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input id="address" {...register("address")} />
                  {errors.address && (
                    <p className="text-sm text-destructive">{errors.address.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="monthly_rent">Monthly rent (R) *</Label>
                  <Input
                    id="monthly_rent"
                    type="number"
                    min="0"
                    step="100"
                    {...register("monthly_rent", { valueAsNumber: true })}
                  />
                  {errors.monthly_rent && (
                    <p className="text-sm text-destructive">{errors.monthly_rent.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deposit">Deposit (R) *</Label>
                  <Input
                    id="deposit"
                    type="number"
                    min="0"
                    step="100"
                    {...register("deposit", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="available_from">Available from</Label>
                  <Input id="available_from" type="date" {...register("available_from")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bedrooms">Bedrooms</Label>
                  <Input
                    id="bedrooms"
                    type="number"
                    min="0"
                    {...register("bedrooms", { valueAsNumber: true })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bathrooms">Bathrooms</Label>
                  <Input
                    id="bathrooms"
                    type="number"
                    min="0"
                    step="0.5"
                    {...register("bathrooms", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <Label htmlFor="parking">Parking</Label>
                  <Switch
                    id="parking"
                    checked={parking}
                    onCheckedChange={(v) => setValue("parking", v)}
                  />
                </div>
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <Label htmlFor="furnished">Furnished</Label>
                  <Switch
                    id="furnished"
                    checked={furnished}
                    onCheckedChange={(v) => setValue("furnished", v)}
                  />
                </div>
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <Label htmlFor="active">Active listing</Label>
                  <Switch
                    id="active"
                    checked={active}
                    onCheckedChange={(v) => setValue("active", v)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="utilities_included">Utilities included</Label>
                <Input
                  id="utilities_included"
                  placeholder="e.g. Water included, electricity prepaid"
                  {...register("utilities_included")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Property description</Label>
                <p className="text-sm text-muted-foreground">Used as the AI knowledge base for answering applicant questions.</p>
                <Textarea
                  id="description"
                  rows={6}
                  placeholder="Describe the property, neighbourhood, features, lease terms..."
                  {...register("description")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="calendly_link">Calendly viewing link</Label>
                <Input
                  id="calendly_link"
                  type="url"
                  placeholder="https://calendly.com/..."
                  {...register("calendly_link")}
                />
                {errors.calendly_link && (
                  <p className="text-sm text-destructive">{errors.calendly_link.message}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="screening" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              <ScreeningRulesForm form={form} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : listing ? "Update Listing" : "Create Listing"}
        </Button>
      </div>
    </form>
  );
}
