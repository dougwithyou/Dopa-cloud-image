// Tipos escritos a mano a partir de supabase/migrations/*.sql.
// Puedes regenerarlos con: npx supabase gen types typescript --project-id <id> > src/types/database.ts

/** Registro DNS que hay que crear para conectar un dominio propio. */
export type DnsRecord = { type: "A" | "CNAME" | "TXT"; name: string; value: string };

/** Dominio propio del estudio (Pro y Agencia). Lo escribe solo el servidor. */
export type CreatorDomainRow = {
  id: string;
  creator_id: string;
  domain: string;
  status: "pending" | "active" | "error";
  dns: DnsRecord[];
  last_error: string | null;
  verified_at: string | null;
  last_checked_at: string | null;
  notified_at: string | null;
  created_at: string;
};

/** Carpeta del portafolio del estudio (Bodas, Familia…). */
export type PortfolioSectionRow = {
  id: string;
  creator_id: string;
  title: string;
  slug: string;
  position: number;
  visible: boolean;
  created_at: string;
  updated_at: string;
};

/** Sitio web del estudio: plantilla, paleta y contenido (JSON validado por la app). */
export type StudioWebsiteRow = {
  creator_id: string;
  /** main: la portada del estudio · bio: el bio-site en /bio. */
  kind: "main" | "bio";
  template: "editorial" | "documental" | "retrato" | "galeria" | "bio" | "tarjetas" | "clasica" | "romantica" | "sol" | "tiras" | "revista";
  palette: string;
  content: Record<string, unknown>;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Foto del portafolio: copia de las versiones livianas de una foto de galería. */
export type PortfolioItemRow = {
  id: string;
  creator_id: string;
  section_id: string;
  source_asset_id: string | null;
  thumb_key: string;
  preview_key: string;
  width: number;
  height: number;
  position: number;
  created_at: string;
};

/** Foto marcada como favorita por el cliente del proyecto o un visitante del enlace. */
export type GalleryFavoriteRow = {
  id: string;
  creator_id: string;
  project_id: string;
  asset_id: string;
  client_id: string | null;
  lead_id: string | null;
  created_at: string;
};

export type GalleryDownloadScope = "all" | "favorites" | "one";
export type GalleryDownloadMethod = "zip" | "files" | "photos";

/** Visita o descarga en una galería (para las estadísticas del fotógrafo). */
export type GalleryActivityRow = {
  id: string;
  creator_id: string;
  project_id: string;
  client_id: string | null;
  lead_id: string | null;
  kind: "view" | "download";
  scope: GalleryDownloadScope | null;
  quality: "print" | "social" | null;
  method: GalleryDownloadMethod | null;
  asset_ids: string[];
  file_count: number;
  created_at: string;
};

export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "incomplete";
export type PlanTier = "free" | "entry" | "medium" | "high";
export type ProjectType = "photo_session" | "monthly_content";
export type ProjectStatus = "draft" | "published" | "archived";
export type AssetKind = "photo" | "video";
export type UploadStatus = "pending" | "complete";

export type CreatorRow = {
  id: string;
  user_id: string;
  business_name: string;
  plan: PlanTier;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string | null;
  portal_access_until: string | null;
  storage_limit_bytes: number;
  client_limit: number | null;
  /** Cuenta de cobros (Stripe Connect Express) para la tienda de impresiones. */
  stripe_connect_account_id: string | null;
  connect_payouts_enabled: boolean;
  /** Margen por defecto sobre el costo del laboratorio (100 = duplica el costo). */
  store_markup_percent: number;
  /** Idioma del fotógrafo (correos). */
  locale: "en" | "es";
  /** Módulo de reservas: dirección pública /{booking_slug}/{landing}. */
  booking_slug: string | null;
  /** Zona horaria del estudio (IANA), p. ej. America/New_York. */
  timezone: string;
  booking_notification_email: string | null;
  booking_reply_to_email: string | null;
  meta_pixel_id: string | null;
  hold_duration_minutes: number;
  provider_signer_name: string | null;
  provider_signature_url: string | null;
  /** Logo de la marca (booking-media/{id}/logo/); si es null se usa business_name. */
  brand_logo_url: string | null;
  /** Logo para fondos oscuros (opcional; si falta se usa brand_logo_url). */
  brand_logo_dark_url: string | null;
  /** Página principal del estudio (todas sus sesiones): textos, portada y contacto. */
  home_title_es: string | null;
  home_title_en: string | null;
  home_lead_es: string | null;
  home_lead_en: string | null;
  home_cover_url: string | null;
  home_cover_focal_x: number;
  home_cover_focal_y: number;
  home_show_request: boolean;
  home_instagram: string | null;
  home_whatsapp: string | null;
  home_email: string | null;
  home_website: string | null;
  /** Formulario de contacto en el sitio web y el bio-site. */
  contact_form_enabled: boolean;
  /** Cuestionario para el cliente después de reservar. */
  questionnaire_enabled: boolean;
  /** Preguntas propias del cuestionario (null = las predeterminadas). */
  questionnaire_questions: QuestionnaireQuestion[] | null;
  /** Recordatorios por SMS a los clientes (si el plan los incluye). */
  sms_reminders_enabled: boolean;
  /** Cuándo bajó al plan gratis desde uno pago (empieza el plazo para quedar en 5 GB). */
  downgraded_at: string | null;
  /** Cuándo se avisó por correo que se borrará lo que pase de 5 GB. */
  storage_purge_warned_at: string | null;
  /** Solo servidor: comisión de la plataforma sobre cada reserva (%). */
  booking_platform_fee_percent: number;
  /** Solo servidor: cobra con la cuenta de Stripe de la plataforma (sin Connect). */
  booking_direct_charges: boolean;
  /** Solo servidor: cobros nuevos pausados por disputas repetidas (lo quita un administrador). */
  charges_paused_at: string | null;
  charges_paused_reason: string | null;
  /** Solo servidor: código de referido con el que llegó. */
  referred_by_code: string | null;
  /** Solo servidor: fundador (precio de promoción para siempre). */
  founder: boolean;
  /** Solo servidor: programa de embajadores. */
  ambassador_tier: AmbassadorTier | null;
  ambassador_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ClientRow = {
  id: string;
  creator_id: string;
  user_id: string | null;
  name: string;
  email: string;
  invited_at: string | null;
  accepted_at: string | null;
  created_at: string;
}

export type ProjectRow = {
  id: string;
  creator_id: string;
  client_id: string | null; // NULL hasta agregar un cliente al proyecto
  title: string;
  type: ProjectType;
  status: ProjectStatus;
  /** Diseño de la plantilla Galería (ver src/lib/gallery-design.ts). */
  design: Record<string, unknown>;
  /** Enlace público /g/{share_token} (solo galerías). */
  share_enabled: boolean;
  share_token: string | null;
  /** Tienda de impresiones activada en esta galería. */
  store_enabled: boolean;
  created_at: string;
  updated_at: string;
}

/** Publicación: un copy + 1 archivo (individual) o varios (carrusel, máx. 20). */
export type PostRow = {
  id: string;
  creator_id: string;
  project_id: string;
  caption: string | null;
  position: number;
  /** Día en que se publicará (YYYY-MM-DD), sin zona horaria. */
  scheduled_date: string | null;
  /** Hora opcional (HH:MM:SS), solo si hay fecha. */
  scheduled_time: string | null;
  created_at: string;
  updated_at: string;
}

export type AssetRow = {
  id: string;
  project_id: string;
  post_id: string | null; // NULL = en la biblioteca del proyecto, sin usar
  creator_id: string;
  kind: AssetKind;
  r2_key: string;
  r2_upload_id: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  upload_status: UploadStatus;
  position: number;
  created_at: string;
  completed_at: string | null;
  /** Cuándo quedaron listas la miniatura y la vista previa (solo fotos). */
  variants_at: string | null;
  variants_attempts: number;
  variants_claimed_at: string | null;
  variants_version: number;
}

/** Contacto registrado al entrar a una galería por enlace. */
export type GalleryLeadRow = {
  id: string;
  creator_id: string;
  project_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  marketing_consent: boolean;
  consent_at: string | null;
  visits: number;
  created_at: string;
  last_visit_at: string;
}

export type PaymentDisputeSource = "booking" | "booking_upsell" | "invoice" | "print_order" | "subscription";

export type PaymentDisputeRow = {
  id: string;
  kind: "dispute" | "early_fraud_warning";
  stripe_object_id: string;
  stripe_charge_id: string;
  stripe_payment_intent_id: string | null;
  creator_id: string | null;
  source: PaymentDisputeSource;
  source_id: string | null;
  amount_cents: number;
  currency: string;
  reason: string | null;
  /** Estado de la disputa en Stripe, o "refunded" / "not_refunded" en una alerta. */
  status: string;
  /** Lo que se le retiró al fotógrafo (reversión de su transferencia). */
  reversed_cents: number;
  refunded_cents: number;
  /** Lo que se le devolvió al fotógrafo al ganar la disputa. */
  restored_cents: number;
  evidence_due_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StripeEventRow = {
  id: string;
  type: string;
  received_at: string;
  processed_at: string | null;
}

export type AiFeature = "landing_copy" | "contract_draft" | "home_copy" | "website_copy";

export type AiUsageRow = {
  id: string;
  creator_id: string;
  feature: AiFeature;
  created_at: string;
}

export type AmbassadorTier = "ambassador" | "educator";
export type ReferralKind = "member" | AmbassadorTier;
export type WaitlistSpecialty = "family" | "weddings" | "portraits" | "newborn" | "events" | "boudoir" | "commercial" | "other";
export type WaitlistStatus = "pending" | "approved" | "rejected" | "joined";

export type PlatformSettingRow = {
  key: string;
  value: unknown;
  updated_at: string;
};

export type ReferralCodeRow = {
  code: string;
  creator_id: string;
  kind: ReferralKind;
  commission_percent: number;
  created_at: string;
};

export type WaitlistEntryRow = {
  id: string;
  email: string;
  name: string;
  instagram: string | null;
  portfolio_url: string | null;
  specialty: WaitlistSpecialty;
  city: string | null;
  current_tools: string | null;
  sessions_per_month: "1-4" | "5-10" | "11-20" | "20+" | null;
  pain: string | null;
  locale: "es" | "en";
  share_code: string;
  referred_by: string | null;
  status: WaitlistStatus;
  source: "waitlist" | "ambassador";
  invite_token: string | null;
  invited_at: string | null;
  joined_at: string | null;
  joined_creator_id: string | null;
  admin_notes: string | null;
  created_at: string;
};

export type AmbassadorApplicationRow = {
  id: string;
  name: string;
  email: string;
  instagram: string;
  followers: number;
  audience: "photographers" | "clients" | "both";
  teaches: boolean;
  specialty: string | null;
  city: string | null;
  links: string | null;
  content_plan: string;
  locale: "es" | "en";
  status: "pending" | "approved" | "rejected";
  tier: AmbassadorTier | null;
  code: string | null;
  active: boolean;
  admin_notes: string | null;
  creator_id: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type ReferralRow = {
  id: string;
  code: string;
  referrer_creator_id: string;
  referred_creator_id: string;
  status: "signed_up" | "paying";
  first_paid_at: string | null;
  reward_granted_at: string | null;
  created_at: string;
};

export type ReferralCommissionRow = {
  id: string;
  referral_id: string;
  referrer_creator_id: string;
  stripe_invoice_id: string;
  amount_paid_cents: number;
  percent: number;
  commission_cents: number;
  currency: string;
  paid_out_at: string | null;
  created_at: string;
};

export type PlatformAdminRow = {
  user_id: string;
  created_at: string;
}

type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type PrintProductRow = {
  id: string;
  lab: string;
  product_ref: string;
  product_name: string;
  category_ref: string;
  category_name: string;
  size_id: string;
  size_label: string;
  width_in: number | null;
  height_in: number | null;
  selections: Record<string, unknown>;
  cost_cents: number;
  resolution: number | null;
  description: string | null;
  sort: number;
  active: boolean;
  completion: "api" | "editor";
  kind: "print" | "canvas" | "book" | "card";
  min_quantity: number;
  quantity_step: number;
  synced_at: string;
  created_at: string;
}

export type PrintEditorItemRow = {
  id: string;
  creator_id: string;
  project_id: string;
  product_id: string;
  configured_product_id: string;
  design_id: string | null;
  return_token: string | null;
  finished: boolean;
  preview_url: string | null;
  created_at: string;
  updated_at: string;
}

export type CreatorProductPriceRow = {
  creator_id: string;
  product_id: string;
  markup_percent: number | null;
  enabled: boolean;
  updated_at: string;
}

export type PrintOrderStatus =
  | "pending_payment"
  | "paid"
  | "review"
  | "submitting"
  | "in_production"
  | "shipped"
  | "canceled"
  | "refunded"
  | "failed";

export type ShippingAddress = {
  name: string;
  addr1: string;
  addr2?: string;
  city: string;
  state: string;
  zip: string;
  country: "US";
};

export type TrackingInfo = {
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shipDate: string | null;
};

export type PrintOrderRow = {
  id: string;
  reference: string;
  creator_id: string;
  project_id: string | null;
  buyer_email: string;
  buyer_name: string;
  buyer_user_id: string | null;
  shipping_address: ShippingAddress;
  status: PrintOrderStatus;
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  total_cents: number;
  lab_cost_cents: number;
  platform_fee_percent: number;
  platform_fee_cents: number;
  processing_fee_cents: number;
  creator_earnings_cents: number;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_charge_id: string | null;
  /** Riesgo que dio Stripe Radar al pago (normal, elevated, highest). */
  stripe_risk_level: string | null;
  stripe_risk_score: number | null;
  stripe_transfer_id: string | null;
  lab: string;
  lab_submission_id: string | null;
  lab_confirmation_ids: string[];
  tracking: TrackingInfo[];
  failure_reason: string | null;
  /** Idioma del comprador. */
  locale: "en" | "es";
  paid_at: string | null;
  submitted_at: string | null;
  shipped_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PrintOrderItemRow = {
  id: string;
  order_id: string;
  creator_id: string;
  product_id: string | null;
  asset_id: string | null;
  product_name: string;
  size_label: string;
  file_name: string;
  selections: Record<string, unknown>;
  quantity: number;
  unit_price_cents: number;
  unit_cost_cents: number;
  lab_configured_product_id: string | null;
  editor_item_id: string | null;
  created_at: string;
}

export type LabEventRow = {
  id: string;
  lab: string;
  event_type: string;
  payload: unknown;
  received_at: string;
  processed_at: string | null;
}

// -----------------------------------------------------------------------------
// Módulo de Reservas (supabase/migrations/20261129000000_bookings.sql)
// -----------------------------------------------------------------------------
export type BookingLocale = "en" | "es";
export type BookingStatus = "pending" | "confirmed" | "cancelled";
export type PaymentMethod = "stripe" | "cash" | "other";
export type LandingStatus = "draft" | "published" | "archived";

export type LocationRow = {
  id: string;
  creator_id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type GalleryItem = { url: string; tag_en?: string; tag_es?: string; order?: number; focal_x?: number; focal_y?: number };
export type Testimonial = { quote_en?: string; quote_es?: string; author?: string; order?: number };
export type IncludedItem = { en?: string; es?: string };

export type LandingPageRow = {
  id: string;
  creator_id: string;
  slug: string;
  template: string;
  status: LandingStatus;
  eyebrow_en: string | null;
  eyebrow_es: string | null;
  headline_en: string;
  headline_es: string;
  subheadline_en: string | null;
  subheadline_es: string | null;
  cta_primary_en: string | null;
  cta_primary_es: string | null;
  cta_secondary_en: string | null;
  cta_secondary_es: string | null;
  gallery_eyebrow_en: string | null;
  gallery_eyebrow_es: string | null;
  gallery_heading_en: string | null;
  gallery_heading_es: string | null;
  about_heading_en: string | null;
  about_heading_es: string | null;
  about_body_en: string | null;
  about_body_es: string | null;
  about_image_url: string | null;
  closer_heading_en: string | null;
  closer_heading_es: string | null;
  closer_body_en: string | null;
  closer_body_es: string | null;
  hero_image_url: string | null;
  hero_focal_x: number;
  hero_focal_y: number;
  gallery: GalleryItem[];
  testimonials: Testimonial[];
  included_items: IncludedItem[];
  section_order: string[];
  theme: Partial<Record<"ink" | "parchment" | "parchment_dim" | "clay" | "moss" | "gold" | "wine", string>>;
  background_music_url: string | null;
  base_price_cents: number | null;
  currency: string;
  show_price: boolean;
  included_people: number;
  extra_person_price_cents: number;
  max_people: number;
  meta_pixel_id: string | null;
  discount_code_id: string | null;
  catalog_position: number | null;
  /** false: publicada, pero solo por enlace (no sale en la página principal). */
  show_in_catalog: boolean;
  created_at: string;
  updated_at: string;
};

export type LandingPageLocationRow = { creator_id: string; landing_page_id: string; location_id: string };
export type LandingPageProductRow = { creator_id: string; landing_page_id: string; product_id: string };

export type AvailabilitySlotRow = {
  id: string;
  creator_id: string;
  location_id: string;
  start_time: string;
  end_time: string;
  is_blocked: boolean;
  created_at: string;
};

export type HoldRow = {
  id: string;
  creator_id: string;
  slot_id: string;
  landing_page_id: string | null;
  client_email: string | null;
  client_name: string | null;
  client_phone: string | null;
  locale: string | null;
  expires_at: string;
  released: boolean;
  abandoned_email_sent_at: string | null;
  created_at: string;
};

/** Cliente de reservas (CRM). Separado de `clients` (clientes con portal). */
export type CustomerRow = {
  id: string;
  creator_id: string;
  client_id: string | null;
  name: string | null;
  email: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type DiscountCodeRow = {
  id: string;
  creator_id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  currency: string;
  expires_at: string | null;
  landing_page_id: string | null;
  promo_param: string | null;
  max_uses: number | null;
  times_used: number;
  is_active: boolean;
  created_at: string;
};

export type BookingProductRow = {
  id: string;
  creator_id: string;
  name: string;
  name_es: string | null;
  description: string | null;
  description_es: string | null;
  price_cents: number;
  currency: string;
  images: { url: string }[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BookingRow = {
  id: string;
  creator_id: string;
  landing_page_id: string | null;
  location_id: string | null;
  slot_id: string | null;
  customer_id: string | null;
  invoice_id: string | null;
  discount_code_id: string | null;
  status: BookingStatus;
  amount_cents: number;
  currency: string;
  party_size: number | null;
  extra_people_cents: number;
  payment_method: PaymentMethod;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
  stripe_account_id: string | null;
  application_fee_cents: number;
  paid_at: string | null;
  source_promo_param: string | null;
  admin_note: string | null;
  created_by_admin: boolean;
  cancelled_at: string | null;
  refunded_at: string | null;
  refund_amount_cents: number | null;
  stripe_refund_id: string | null;
  /** Idioma del cliente al reservar. */
  locale: BookingLocale | null;
  /** Cuándo se le envió el SMS de recordatorio de la sesión. */
  session_sms_sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type UpsellOrderRow = {
  id: string;
  creator_id: string;
  booking_id: string;
  product_id: string;
  quantity: number;
  amount_cents: number;
  currency: string;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
  status: "pending" | "paid" | "cancelled";
  fulfilled_at: string | null;
  refunded_at: string | null;
  created_at: string;
};

export type PageViewRow = {
  id: string;
  creator_id: string;
  landing_page_id: string;
  event: "view" | "book_click";
  visitor_id: string | null;
  promo_param: string | null;
  locale: string | null;
  created_at: string;
};

export type InvoiceItem = { description: string; quantity: number; unit_cents: number };

export type InvoiceRow = {
  id: string;
  creator_id: string;
  number: number;
  token: string;
  customer_id: string | null;
  client_name: string | null;
  client_email: string;
  client_phone: string | null;
  booking_id: string | null;
  location_id: string | null;
  slot_id: string | null;
  title: string;
  notes: string | null;
  items: InvoiceItem[];
  discount_cents: number;
  total_cents: number;
  currency: string;
  status: "draft" | "sent" | "paid" | "void";
  due_date: string | null;
  locale: BookingLocale;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_account_id: string | null;
  sent_at: string | null;
  paid_at: string | null;
  /** Cuándo se envió el SMS de recordatorio de pago. */
  payment_sms_sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ContractRow = {
  id: string;
  creator_id: string;
  customer_id: string | null;
  booking_id: string | null;
  status: "draft" | "sent" | "signed" | "void";
  public_token: string;
  title: string;
  content: string;
  pdf_url: string | null;
  signer_name: string | null;
  signer_email: string | null;
  signer_id_number: string | null;
  signature_data: string | null;
  signer_ip: string | null;
  signed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SmsMessageRow = {
  id: string;
  creator_id: string;
  kind: "session_reminder" | "payment_reminder";
  booking_id: string | null;
  invoice_id: string | null;
  to_phone: string;
  body: string;
  status: "sent" | "failed";
  provider_id: string | null;
  segments: number | null;
  error: string | null;
  created_at: string;
};

export type QuestionnaireQuestion = { id: string; label: string; long: boolean; required: boolean };

export type FormResponseKind = "contact" | "questionnaire";
export type FormResponseSource = "website" | "bio" | "booking";

export type FormResponseRow = {
  id: string;
  creator_id: string;
  customer_id: string | null;
  booking_id: string | null;
  kind: FormResponseKind;
  source: FormResponseSource;
  name: string | null;
  email: string;
  phone: string | null;
  message: string | null;
  answers: { q: string; a: string }[];
  locale: "en" | "es";
  status: "new" | "read" | "archived";
  created_at: string;
  updated_at: string;
};

export type SessionRequestRow = {
  id: string;
  creator_id: string;
  customer_id: string | null;
  session_type: string;
  preferred_date: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  locale: BookingLocale;
  status: "new" | "contacted" | "closed";
  created_at: string;
};

type SimpleTable<Row, OptionalKeys extends keyof Row> = {
  Row: Row;
  Insert: Optional<Row, OptionalKeys>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      creators: {
        Row: CreatorRow;
        Insert: Optional<
          CreatorRow,
          | "id"
          | "plan"
          | "stripe_customer_id"
          | "stripe_subscription_id"
          | "subscription_status"
          | "trial_ends_at"
          | "portal_access_until"
          | "storage_limit_bytes"
          | "client_limit"
          | "stripe_connect_account_id"
          | "connect_payouts_enabled"
          | "store_markup_percent"
          | "locale"
          | "booking_slug"
          | "timezone"
          | "booking_notification_email"
          | "booking_reply_to_email"
          | "meta_pixel_id"
          | "hold_duration_minutes"
          | "provider_signer_name"
          | "provider_signature_url"
          | "brand_logo_url"
          | "brand_logo_dark_url"
          | "home_title_es"
          | "home_title_en"
          | "home_lead_es"
          | "home_lead_en"
          | "home_cover_url"
          | "home_cover_focal_x"
          | "home_cover_focal_y"
          | "home_show_request"
          | "home_instagram"
          | "home_whatsapp"
          | "home_email"
          | "home_website"
          | "contact_form_enabled"
          | "questionnaire_enabled"
          | "questionnaire_questions"
          | "sms_reminders_enabled"
          | "downgraded_at"
          | "storage_purge_warned_at"
          | "booking_platform_fee_percent"
          | "booking_direct_charges"
          | "charges_paused_at"
          | "charges_paused_reason"
          | "referred_by_code"
          | "founder"
          | "ambassador_tier"
          | "ambassador_active"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<CreatorRow>;
        Relationships: [];
      };
      clients: {
        Row: ClientRow;
        Insert: Optional<ClientRow, "id" | "user_id" | "invited_at" | "accepted_at" | "created_at">;
        Update: Partial<ClientRow>;
        Relationships: [
          {
            foreignKeyName: "clients_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creators";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: ProjectRow;
        Insert: Optional<
          ProjectRow,
          "id" | "client_id" | "status" | "design" | "share_enabled" | "share_token" | "store_enabled" | "created_at" | "updated_at"
        >;
        Update: Partial<ProjectRow>;
        Relationships: [
          {
            foreignKeyName: "projects_client_fk";
            columns: ["creator_id", "client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["creator_id", "id"];
          },
        ];
      };
      posts: {
        Row: PostRow;
        Insert: Optional<PostRow, "id" | "caption" | "position" | "scheduled_date" | "scheduled_time" | "created_at" | "updated_at">;
        Update: Partial<PostRow>;
        Relationships: [
          {
            foreignKeyName: "posts_project_fk";
            columns: ["creator_id", "project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["creator_id", "id"];
          },
        ];
      };
      assets: {
        Row: AssetRow;
        Insert: Optional<
          AssetRow,
          "id" | "post_id" | "r2_upload_id" | "size_bytes" | "upload_status" | "position" | "created_at" | "completed_at" | "variants_at" | "variants_attempts" | "variants_claimed_at" | "variants_version"
        >;
        Update: Partial<AssetRow>;
        Relationships: [
          {
            foreignKeyName: "assets_project_fk";
            columns: ["creator_id", "project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["creator_id", "id"];
          },
          {
            foreignKeyName: "assets_post_fk";
            columns: ["creator_id", "project_id", "post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["creator_id", "project_id", "id"];
          },
        ];
      };
      gallery_leads: {
        Row: GalleryLeadRow;
        Insert: Optional<GalleryLeadRow, "id" | "project_id" | "marketing_consent" | "consent_at" | "visits" | "created_at" | "last_visit_at">;
        Update: Partial<GalleryLeadRow>;
        Relationships: [
          {
            foreignKeyName: "gallery_leads_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_usage: {
        Row: AiUsageRow;
        Insert: Optional<AiUsageRow, "id" | "created_at">;
        Update: Partial<AiUsageRow>;
        Relationships: [];
      };
      gallery_favorites: {
        Row: GalleryFavoriteRow;
        Insert: Optional<GalleryFavoriteRow, "id" | "client_id" | "lead_id" | "created_at">;
        Update: Partial<GalleryFavoriteRow>;
        Relationships: [];
      };
      gallery_activity: {
        Row: GalleryActivityRow;
        Insert: Optional<GalleryActivityRow, "id" | "client_id" | "lead_id" | "scope" | "quality" | "method" | "asset_ids" | "file_count" | "created_at">;
        Update: Partial<GalleryActivityRow>;
        Relationships: [];
      };
      creator_domains: {
        Row: CreatorDomainRow;
        Insert: Optional<CreatorDomainRow, "id" | "status" | "dns" | "last_error" | "verified_at" | "last_checked_at" | "notified_at" | "created_at">;
        Update: Partial<CreatorDomainRow>;
        Relationships: [];
      };
      portfolio_sections: SimpleTable<PortfolioSectionRow, "id" | "position" | "visible" | "created_at" | "updated_at">;
      portfolio_items: SimpleTable<PortfolioItemRow, "id" | "source_asset_id" | "position" | "created_at">;
      studio_websites: SimpleTable<StudioWebsiteRow, "kind" | "template" | "palette" | "content" | "published" | "published_at" | "created_at" | "updated_at">;
      platform_settings: SimpleTable<PlatformSettingRow, "updated_at">;
      referral_codes: SimpleTable<ReferralCodeRow, "kind" | "commission_percent" | "created_at">;
      waitlist_entries: SimpleTable<
        WaitlistEntryRow,
        | "id"
        | "instagram"
        | "portfolio_url"
        | "city"
        | "current_tools"
        | "sessions_per_month"
        | "pain"
        | "locale"
        | "referred_by"
        | "status"
        | "source"
        | "invite_token"
        | "invited_at"
        | "joined_at"
        | "joined_creator_id"
        | "admin_notes"
        | "created_at"
      >;
      ambassador_applications: SimpleTable<
        AmbassadorApplicationRow,
        "id" | "teaches" | "specialty" | "city" | "links" | "locale" | "status" | "tier" | "code" | "active" | "admin_notes" | "creator_id" | "reviewed_at" | "created_at"
      >;
      referrals: SimpleTable<ReferralRow, "id" | "status" | "first_paid_at" | "reward_granted_at" | "created_at">;
      referral_commissions: SimpleTable<ReferralCommissionRow, "id" | "currency" | "paid_out_at" | "created_at">;
      platform_admins: {
        Row: PlatformAdminRow;
        Insert: Optional<PlatformAdminRow, "created_at">;
        Update: Partial<PlatformAdminRow>;
        Relationships: [];
      };
      payment_disputes: {
        Row: PaymentDisputeRow;
        Insert: Optional<
          PaymentDisputeRow,
          | "id"
          | "stripe_payment_intent_id"
          | "creator_id"
          | "source_id"
          | "reason"
          | "reversed_cents"
          | "refunded_cents"
          | "restored_cents"
          | "evidence_due_at"
          | "closed_at"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<PaymentDisputeRow>;
        Relationships: [];
      };
      stripe_events: {
        Row: StripeEventRow;
        Insert: Optional<StripeEventRow, "received_at" | "processed_at">;
        Update: Partial<StripeEventRow>;
        Relationships: [];
      };
      print_products: {
        Row: PrintProductRow;
        Insert: Optional<
          PrintProductRow,
          | "id"
          | "width_in"
          | "height_in"
          | "selections"
          | "resolution"
          | "description"
          | "sort"
          | "active"
          | "completion"
          | "kind"
          | "min_quantity"
          | "quantity_step"
          | "synced_at"
          | "created_at"
        >;
        Update: Partial<PrintProductRow>;
        Relationships: [];
      };
      creator_product_prices: {
        Row: CreatorProductPriceRow;
        Insert: Optional<CreatorProductPriceRow, "markup_percent" | "enabled" | "updated_at">;
        Update: Partial<CreatorProductPriceRow>;
        Relationships: [];
      };
      print_orders: {
        Row: PrintOrderRow;
        Insert: Optional<
          PrintOrderRow,
          | "id"
          | "project_id"
          | "buyer_user_id"
          | "status"
          | "tax_cents"
          | "total_cents"
          | "platform_fee_cents"
          | "processing_fee_cents"
          | "creator_earnings_cents"
          | "stripe_checkout_session_id"
          | "stripe_payment_intent_id"
          | "stripe_charge_id"
          | "stripe_risk_level"
          | "stripe_risk_score"
          | "stripe_transfer_id"
          | "lab_submission_id"
          | "lab_confirmation_ids"
          | "tracking"
          | "failure_reason"
          | "locale"
          | "paid_at"
          | "submitted_at"
          | "shipped_at"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<PrintOrderRow>;
        Relationships: [
          {
            foreignKeyName: "print_orders_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      print_order_items: {
        Row: PrintOrderItemRow;
        Insert: Optional<PrintOrderItemRow, "id" | "product_id" | "asset_id" | "lab_configured_product_id" | "editor_item_id" | "created_at">;
        Update: Partial<PrintOrderItemRow>;
        Relationships: [
          {
            foreignKeyName: "print_order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "print_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      print_editor_items: {
        Row: PrintEditorItemRow;
        Insert: Optional<PrintEditorItemRow, "id" | "design_id" | "return_token" | "finished" | "preview_url" | "created_at" | "updated_at">;
        Update: Partial<PrintEditorItemRow>;
        Relationships: [];
      };
      lab_events: {
        Row: LabEventRow;
        Insert: Optional<LabEventRow, "received_at" | "processed_at">;
        Update: Partial<LabEventRow>;
        Relationships: [];
      };
      locations: SimpleTable<LocationRow, "id" | "address" | "city" | "state" | "is_active" | "created_at" | "updated_at">;
      landing_pages: SimpleTable<
        LandingPageRow,
        Exclude<keyof LandingPageRow, "creator_id" | "slug">
      >;
      landing_page_locations: SimpleTable<LandingPageLocationRow, never>;
      landing_page_products: SimpleTable<LandingPageProductRow, never>;
      availability_slots: SimpleTable<AvailabilitySlotRow, "id" | "is_blocked" | "created_at">;
      holds: SimpleTable<
        HoldRow,
        "id" | "landing_page_id" | "client_email" | "client_name" | "client_phone" | "locale" | "released" | "abandoned_email_sent_at" | "created_at"
      >;
      customers: SimpleTable<CustomerRow, "id" | "client_id" | "name" | "phone" | "notes" | "created_at" | "updated_at">;
      discount_codes: SimpleTable<
        DiscountCodeRow,
        "id" | "currency" | "expires_at" | "landing_page_id" | "promo_param" | "max_uses" | "times_used" | "is_active" | "created_at"
      >;
      booking_products: SimpleTable<
        BookingProductRow,
        "id" | "name_es" | "description" | "description_es" | "currency" | "images" | "is_active" | "created_at" | "updated_at"
      >;
      bookings: SimpleTable<BookingRow, Exclude<keyof BookingRow, "creator_id">>;
      upsell_orders: SimpleTable<
        UpsellOrderRow,
        "id" | "quantity" | "currency" | "stripe_payment_intent_id" | "stripe_checkout_session_id" | "status" | "fulfilled_at" | "refunded_at" | "created_at"
      >;
      page_views: SimpleTable<PageViewRow, "id" | "event" | "visitor_id" | "promo_param" | "locale" | "created_at">;
      invoices: SimpleTable<InvoiceRow, Exclude<keyof InvoiceRow, "creator_id" | "number" | "client_email" | "title" | "total_cents">>;
      contracts: SimpleTable<ContractRow, Exclude<keyof ContractRow, "creator_id">>;
      sms_messages: SimpleTable<
        SmsMessageRow,
        "id" | "booking_id" | "invoice_id" | "provider_id" | "segments" | "error" | "created_at"
      >;
      form_responses: SimpleTable<
        FormResponseRow,
        | "id"
        | "customer_id"
        | "booking_id"
        | "name"
        | "phone"
        | "message"
        | "answers"
        | "locale"
        | "status"
        | "created_at"
        | "updated_at"
      >;
      session_requests: SimpleTable<
        SessionRequestRow,
        "id" | "customer_id" | "preferred_date" | "phone" | "locale" | "status" | "created_at"
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      current_creator_id: { Args: Record<string, never>; Returns: string | null };
      creator_portal_open: { Args: { p_creator_id: string }; Returns: boolean };
      client_visible_project_ids: { Args: Record<string, never>; Returns: string[] };
      my_creators: {
        Args: Record<string, never>;
        Returns: { id: string; business_name: string; brand_logo_url: string | null; brand_logo_dark_url: string | null }[];
      };
      my_storage_used: { Args: Record<string, never>; Returns: number };
      rate_limit_hit: { Args: { p_bucket: string; p_key: string; p_limit: number; p_window_seconds: number }; Returns: boolean };
      resolve_studio_host: {
        Args: { p_subdomain?: string | null; p_domain?: string | null };
        Returns: { id: string; booking_slug: string; business_name: string; brand_logo_url: string | null; domain_allowed: boolean }[];
      };
      register_gallery_lead: {
        Args: { p_token: string; p_first_name: string; p_last_name: string; p_email: string; p_consent: boolean };
        Returns: { lead_id: string; project_id: string }[];
      };
      slot_is_available: { Args: { p_slot_id: string }; Returns: boolean };
      creator_bookings_open: { Args: { p_creator_id: string }; Returns: boolean };
      public_slot_availability: {
        Args: { p_location_id: string; p_from: string; p_to: string };
        Returns: { id: string; location_id: string; start_time: string; end_time: string; available: boolean }[];
      };
      admin_booking_funnel: {
        Args: { p_since: string };
        Returns: {
          landing_page_id: string;
          views: number;
          unique_visitors: number;
          book_clicks: number;
          unique_clickers: number;
          checkouts_started: number;
          bookings: number;
        }[];
      };
      next_invoice_number: { Args: { p_creator_id: string }; Returns: number };
      claim_asset_variants: { Args: { p_asset_id: string; p_version?: number }; Returns: { id: string; r2_key: string }[] };
      consume_ai_credit: {
        Args: { p_creator_id: string; p_feature: AiFeature; p_limit: number; p_since: string };
        Returns: { usage_id: string | null; used: number }[];
      };
      create_booking_hold: {
        Args: {
          p_slot_id: string;
          p_landing_page_id: string;
          p_client_name: string;
          p_client_email: string;
          p_client_phone: string | null;
          p_locale: string | null;
        };
        Returns: HoldRow;
      };
      increment_discount_use: { Args: { p_discount_code_id: string }; Returns: undefined };
      reserve_asset_upload: {
        Args: {
          p_asset_id: string;
          p_creator_id: string;
          p_project_id: string;
          p_kind: AssetKind;
          p_r2_key: string;
          p_file_name: string;
          p_mime_type: string;
          p_size_bytes: number;
          p_post_id?: string | null;
        };
        Returns: AssetRow;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
