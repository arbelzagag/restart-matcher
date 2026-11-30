// רשימות ה-enum הסגורות מה-DBML (restart_lecturers_center). מקור יחיד לאכיפה בשרת.

export const ENUMS = {
  customer_type: ["organization", "individual"],
  registration_number_type: ["company_id", "national_id"],
  account_status: ["initial", "active", "inactive"],
  contact_status: ["active", "inactive"],
  contact_account_status: ["current", "historical"],
  job_title: [
    "office_manager", "student_union", "employee_experience", "project_manager", "social_coordinator",
    "community_relations", "operations_manager", "social_responsibility", "volunteer_manager",
    "executive_assistant", "hr_manager",
  ],
  contact_channel: ["email", "phone", "whatsapp"],
  inquiry_source: ["website", "phone", "email", "whatsapp"],
  sales_status: ["new", "in_review", "proposal", "closing", "approved", "did_not_happen", "future_opportunity"],
  account_category: [
    "business", "hitech", "government", "office", "municipality", "local_council", "military", "nonprofit",
    "organization", "philanthropic_fund", "health_organization", "education", "school", "college",
    "pre_military", "scouts", "assisted_living", "community_center", "private",
  ],
  industry: [
    "education", "hitech", "nonprofit_third_sector", "government_authority", "other", "arts", "insurance",
    "entertainment_media",
  ],
  lead_source: [
    "social_media", "via_team_member", "proactive_outreach", "recommendation", "community", "community_event",
    "volunteer_community", "partners", "whatsapp_groups", "mentoring", "met_restart_rep", "restart_website",
    "speaker_team", "project", "returning_customer",
  ],
  attendees_range: ["0-49", "50-99", "100-149", "150-199", "200+"],
  payment_status: ["pending", "invoiced", "paid", "not_required"],
  loss_reason: [
    "ordered_internally", "stopped_responding", "budget", "mismatch", "alternative_content", "bureaucracy",
    "internal_gap_restart",
  ],
  operational_status: [
    "not_started", "awaiting_assignment", "coordinating", "availability_received", "assigned", "completed",
    "not_held", "cancelled",
  ],
  lecturer_stage: [
    "new", "awaiting_onboarding", "in_training", "building_presentation", "ready", "lecturer", "senior_lecturer",
    "inactive",
  ],
  lecture_mode: ["frontal", "online", "hybrid"],
  region: [
    "jerusalem", "safed", "kinneret", "jezreel", "acre", "golan", "haifa", "hadera", "sharon", "petah_tikva",
    "ramla", "rehovot", "tel_aviv", "ashkelon", "beer_sheva", "judea_samaria",
  ],
  invoice_type: ["exempt_dealer", "licensed_dealer", "company"],
  value_type: ["value", "topic"],
  delivery_status: ["draft", "sent", "delivered", "opened", "failed"],
  delivery_channel: ["app", "whatsapp", "email"],
  availability_request_status: ["pending", "available", "unavailable", "cancelled"],
};

// 184 קודי ISO 639-1 — הרשימה הסגורה מ-iso639_1_codes.txt.
export const ISO_639_1 = new Set(
  (
    "aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el " +
    "en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it " +
    "iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt " +
    "my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg sh si sk " +
    "sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi " +
    "yo za zh zu"
  ).split(" ")
);

// שלבים שמותר לשבץ / להעדיף / לשלוח אליהם בקשה חדשה.
export const ELIGIBLE_STAGES = ["ready", "lecturer", "senior_lecturer"];
export const ANSWERED = ["available", "unavailable"];

export function attendeesRangeFor(n) {
  if (n < 50) return "0-49";
  if (n < 100) return "50-99";
  if (n < 150) return "100-149";
  if (n < 200) return "150-199";
  return "200+";
}