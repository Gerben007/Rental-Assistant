export interface PrescreeningRules {
  min_income_multiplier: number;
  employment_types_allowed: string[];
  max_occupants: number | null;
  pets_allowed: boolean;
  smoking_allowed: boolean;
  require_sa_id: boolean;
  custom_disqualifiers: string[];
}

export interface PostscreeningChecklist {
  required_docs: string[];
  self_employed_extra_docs: string[];
  tpn_check_required: boolean;
  reference_check_required: boolean;
  landlord_interview_required: boolean;
  additional_instructions: string;
}

export interface PostscreeningItem {
  label: string;
  required: boolean;
  completed: boolean;
}

export type PostscreeningItems = Record<string, PostscreeningItem>;

export type ApplicantStatus =
  | "new"
  | "qualified"
  | "declined"
  | "viewing_scheduled"
  | "post_viewing"
  | "docs_received"
  | "reviewed"
  | "rejected";

export interface Listing {
  id: string;
  created_at: string;
  property_name: string;
  address: string;
  monthly_rent: number;
  deposit: number;
  available_from: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: boolean;
  furnished: boolean;
  utilities_included: string | null;
  description: string | null;
  calendly_link: string | null;
  active: boolean;
  prescreening_rules: PrescreeningRules;
  postscreening_checklist: PostscreeningChecklist;
}

export interface Applicant {
  id: string;
  created_at: string;
  listing_id: string;
  full_name: string;
  id_number: string | null;
  email: string;
  phone: string | null;
  gross_monthly_income: number | null;
  employment_type: string | null;
  employer_name: string | null;
  num_occupants: number | null;
  has_pets: boolean | null;
  smoking: boolean | null;
  desired_move_in: string | null;
  referral_source: string | null;
  status: ApplicantStatus;
  prescreening_pass: boolean | null;
  prescreening_fail_reasons: string[] | null;
  calendly_event_id: string | null;
  viewing_datetime: string | null;
  postscreening_items: PostscreeningItems | null;
  notes: string | null;
}

export interface ApplicantWithListing extends Applicant {
  listings: Pick<Listing, "property_name" | "address" | "monthly_rent" | "prescreening_rules">;
}

export interface Conversation {
  id: string;
  applicant_id: string;
  created_at: string;
  direction: "inbound" | "outbound";
  subject: string | null;
  body: string | null;
  message_id: string | null;
  in_reply_to: string | null;
}

export const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  permanent: "Permanent",
  contract: "Fixed-term contract",
  self_employed: "Self-employed",
  other: "Other",
};

export const STATUS_LABELS: Record<ApplicantStatus, string> = {
  new: "New",
  qualified: "Qualified",
  declined: "Declined",
  viewing_scheduled: "Viewing Scheduled",
  post_viewing: "Post-Viewing",
  docs_received: "Docs Received",
  reviewed: "Reviewed",
  rejected: "Rejected",
};

export const STATUS_COLORS: Record<ApplicantStatus, string> = {
  new: "bg-gray-100 text-gray-800",
  qualified: "bg-green-100 text-green-800",
  declined: "bg-red-100 text-red-800",
  viewing_scheduled: "bg-blue-100 text-blue-800",
  post_viewing: "bg-purple-100 text-purple-800",
  docs_received: "bg-yellow-100 text-yellow-800",
  reviewed: "bg-indigo-100 text-indigo-800",
  rejected: "bg-red-200 text-red-900",
};
