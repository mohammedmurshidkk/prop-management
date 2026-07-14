// Hand-written types mirroring supabase/schema.sql.
// Regenerate with `supabase gen types typescript` once the project is linked to a live Supabase project.

export type UserRole = "super_admin" | "admin" | "caretaker";
export type PartyStatus = "pending" | "invitation_sent" | "active" | "inactive" | "rejected";
export type PropertyStatus = "active" | "inactive";
export type UnitStatus = "vacant" | "occupied" | "inactive";
export type AgreementStatus = "draft" | "active" | "expired" | "terminated";
export type RentStatus = "due" | "paid" | "partial" | "overdue";
export type ComplaintStatus = "open" | "in_progress" | "resolved" | "closed";
export type IdDocType = "emirates_id" | "passport" | "trade_license";
export type Emirate =
  | "abu_dhabi"
  | "dubai"
  | "sharjah"
  | "ajman"
  | "umm_al_quwain"
  | "ras_al_khaimah"
  | "fujairah";

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  status: PartyStatus;
  created_at: string;
  updated_at: string;
}

export interface Property {
  id: string;
  name: string;
  address: string;
  emirate: Emirate;
  description: string | null;
  amenities: string | null;
  admin_id: string;
  created_by: string | null;
  status: PropertyStatus;
  created_at: string;
  updated_at: string;
}

export interface Unit {
  id: string;
  property_id: string;
  name: string;
  unit_no: string | null;
  floor: string | null;
  size_sqft: number | null;
  rent_monthly: number;
  deposit_amount: number;
  furnishings: string[];
  status: UnitStatus;
  created_at: string;
  updated_at: string;
}

export interface CaretakerAssignment {
  id: string;
  caretaker_id: string;
  property_id: string | null;
  unit_id: string | null;
  active: boolean;
  created_at: string;
}

export interface CaretakerDetails {
  profile_id: string;
  date_of_birth: string | null;
  id_doc_type: IdDocType | null;
  id_doc_number: string | null;
  previous_experience: { position: string; workplace: string; from_year: number; to_year: number }[];
}

export interface Tenant {
  id: string;
  name: string;
  organization_name: string | null;
  phone: string;
  email: string | null;
  purpose: string | null;
  id_doc_type: IdDocType | null;
  id_doc_number: string | null;
  admin_id: string;
  status: PartyStatus;
  created_at: string;
  updated_at: string;
}

export interface Agreement {
  id: string;
  tenant_id: string;
  unit_id: string;
  start_date: string;
  end_date: string;
  rent_amount: number;
  deposit: number;
  status: AgreementStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RentPayment {
  id: string;
  agreement_id: string;
  month: number;
  year: number;
  amount_due: number;
  amount_paid: number;
  status: RentStatus;
  paid_on: string | null;
  recorded_by: string | null;
  created_at: string;
}

export interface Complaint {
  id: string;
  tenant_id: string | null;
  property_id: string;
  unit_id: string | null;
  description: string;
  status: ComplaintStatus;
  caretaker_id: string | null;
  reported_on: string;
  resolved_on: string | null;
  notes: string | null;
}

export interface PropertyUnitSummary {
  property_id: string;
  total_units: number;
  occupied_units: number;
  vacant_units: number;
}

type TableDef<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<Profile>;
      properties: TableDef<Property>;
      property_photos: TableDef<{ id: string; property_id: string; storage_path: string; created_at: string }>;
      property_docs: TableDef<{ id: string; property_id: string; label: string; storage_path: string; created_at: string }>;
      units: TableDef<Unit>;
      unit_photos: TableDef<{ id: string; unit_id: string; storage_path: string; created_at: string }>;
      unit_docs: TableDef<{ id: string; unit_id: string; label: string; storage_path: string; created_at: string }>;
      caretaker_assignments: TableDef<CaretakerAssignment>;
      caretaker_details: TableDef<CaretakerDetails>;
      tenants: TableDef<Tenant>;
      agreements: TableDef<Agreement>;
      rent_payments: TableDef<RentPayment>;
      complaints: TableDef<Complaint>;
    };
    Views: {
      property_unit_summary: { Row: PropertyUnitSummary };
    };
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      party_status: PartyStatus;
      property_status: PropertyStatus;
      unit_status: UnitStatus;
      agreement_status: AgreementStatus;
      rent_status: RentStatus;
      complaint_status: ComplaintStatus;
      id_doc_type: IdDocType;
      emirate: Emirate;
    };
  };
}
