import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { evaluatePrescreening } from "@/lib/prescreening";
import { isValidSaId } from "@/lib/sa-id";
import type { PrescreeningRules } from "@/lib/types";

const applySchema = z.object({
  listing_id: z.string().uuid(),
  full_name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().min(7),
  id_number: z.string().trim().optional(),
  gross_monthly_income: z.number().positive(),
  employment_type: z.enum(["permanent", "contract", "self_employed", "other"]),
  employer_name: z.string().trim().min(1),
  num_occupants: z.number().int().min(1),
  has_pets: z.boolean(),
  smoking: z.boolean(),
  desired_move_in: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a date in YYYY-MM-DD format")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date"),
  referral_source: z.string().trim().optional(),
  popia_consent: z.literal(true),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission", details: parsed.error.flatten() }, { status: 422 });
  }

  const data = parsed.data;

  // Fetch listing server-side — never trust client payload for rules
  const supabase = createServiceClient();
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("*")
    .eq("id", data.listing_id)
    .single();

  if (listingError || !listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  if (!listing.active) {
    return NextResponse.json({ error: "This listing is no longer accepting applications" }, { status: 410 });
  }

  const rules = listing.prescreening_rules as PrescreeningRules;

  if (rules.require_sa_id && !data.id_number) {
    return NextResponse.json({ error: "SA ID number is required for this property" }, { status: 422 });
  }
  if (data.id_number && !isValidSaId(data.id_number)) {
    return NextResponse.json({ error: "Invalid SA ID number" }, { status: 422 });
  }

  // Server-side prescreening re-validation
  const screeningResult = evaluatePrescreening(
    {
      gross_monthly_income: data.gross_monthly_income,
      employment_type: data.employment_type,
      num_occupants: data.num_occupants,
      has_pets: data.has_pets,
      smoking: data.smoking,
    },
    listing.prescreening_rules,
    listing.monthly_rent
  );

  // Forward to n8n for full processing (including custom disqualifiers via Claude)
  const n8nUrl = process.env.N8N_BASE_URL;
  if (!n8nUrl) {
    return NextResponse.json({ error: "Workflow not configured" }, { status: 503 });
  }

  const payload = {
    applicant: {
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
      // id_number passed separately — not logged in n8n, only written to Supabase
      id_number: data.id_number ?? null,
      gross_monthly_income: data.gross_monthly_income,
      employment_type: data.employment_type,
      employer_name: data.employer_name,
      num_occupants: data.num_occupants,
      has_pets: data.has_pets,
      smoking: data.smoking,
      desired_move_in: data.desired_move_in,
      referral_source: data.referral_source ?? null,
    },
    listing_id: data.listing_id,
    prescreening_result: screeningResult,
  };

  try {
    const n8nRes = await fetch(`${n8nUrl}/webhook/new-application`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.N8N_API_KEY ? { Authorization: `Bearer ${process.env.N8N_API_KEY}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!n8nRes.ok) {
      console.error("n8n webhook failed:", await n8nRes.text());
      return NextResponse.json({ error: "Processing error" }, { status: 502 });
    }
  } catch (err) {
    console.error("n8n webhook error:", err);
    return NextResponse.json({ error: "Processing error" }, { status: 502 });
  }

  return NextResponse.json({ success: true });
}
