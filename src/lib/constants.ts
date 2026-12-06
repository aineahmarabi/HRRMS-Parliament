export const COUNTIES = [
  "Baringo","Bomet","Bungoma","Busia","Elgeyo-Marakwet","Embu","Garissa","Homa Bay","Isiolo","Kajiado",
  "Kakamega","Kericho","Kiambu","Kilifi","Kirinyaga","Kisii","Kisumu","Kitui","Kwale","Laikipia","Lamu",
  "Machakos","Makueni","Mandera","Marsabit","Meru","Migori","Mombasa","Murang'a","Nairobi","Nakuru","Nandi",
  "Narok","Nyamira","Nyandarua","Nyeri","Samburu","Siaya","Taita-Taveta","Tana River","Tharaka-Nithi",
  "Trans Nzoia","Turkana","Uasin Gishu","Vihiga","Wajir","West Pokot",
] as const;

export const HOUSE_LABEL = {
  NATIONAL_ASSEMBLY: "National Assembly",
  SENATE: "Senate",
  PARLIAMENTARY_JOINT_SERVICES: "Parliamentary Joint Services",
} as const;

export const TYPE_LABEL = { INTERN: "Intern", ATTACHEE: "Attachee" } as const;
export const TYPE_CODE = { INTERN: "INT", ATTACHEE: "ATT" } as const;

export const STATUS_LABEL = {
  UPCOMING: "Upcoming", ACTIVE: "Active", COMPLETED: "Completed",
  EXTENDED: "Extended", WITHDRAWN: "Withdrawn", TERMINATED: "Terminated",
} as const;

export const GENDER_LABEL = { MALE: "Male", FEMALE: "Female" } as const;
export const LEVEL_LABEL = {
  CERTIFICATE: "Certificate", DIPLOMA: "Diploma", DEGREE: "Degree", MASTERS: "Masters", OTHER: "Other",
} as const;
export const DOC_LABEL = {
  NATIONAL_ID: "National ID", CV: "Curriculum Vitae", ACADEMIC_CERTIFICATES: "Academic certificates",
  INSTITUTION_INTRO_LETTER: "Institution introduction letter", INSURANCE: "Insurance cover",
  KRA_PIN: "KRA PIN certificate", GOOD_CONDUCT: "Certificate of good conduct", NDA: "NDA / Code of conduct",
  OFFER_LETTER: "Offer letter", OTHER: "Other",
} as const;
export const ATT_LABEL = { PRESENT: "Present", ABSENT: "Absent", LEAVE: "Leave", SICK: "Sick", OFF_DUTY: "Off duty" } as const;
export const PERIOD_LABEL = { MID_TERM: "Mid-term", FINAL: "Final", MONTHLY: "Monthly" } as const;
export const REC_LABEL = {
  HIGHLY_RECOMMENDED: "Highly recommended", RECOMMENDED: "Recommended", NOT_RECOMMENDED: "Not recommended",
} as const;
export const ROLE_LABEL = {
  SYSTEM_ADMIN: "System Administrator", HR_OFFICER: "HR Officer", DEPARTMENT_HEAD: "Department Head",
} as const;
export const COHORT_STATUS_LABEL = { PLANNED: "Planned", ACTIVE: "Active", CLOSED: "Closed" } as const;
export const COHORT_TYPE_LABEL = { INTERN: "Interns", ATTACHEE: "Attachees", MIXED: "Mixed" } as const;

export const EVAL_CRITERIA = [
  ["punctuality", "Punctuality"], ["qualityOfWork", "Quality of work"], ["initiative", "Initiative"],
  ["teamwork", "Teamwork"], ["communication", "Communication"], ["conduct", "Conduct"],
] as const;

export const ALLOWED_UPLOAD_MIME = {
  "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
} as const;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Statuses that count as "currently on placement". */
export const LIVE_STATUSES = ["UPCOMING", "ACTIVE", "EXTENDED"] as const;
export const ENDED_STATUSES = ["WITHDRAWN", "TERMINATED"] as const;

export const DEFAULT_MANDATORY_DOCS = {
  INTERN: ["NATIONAL_ID", "CV", "ACADEMIC_CERTIFICATES", "KRA_PIN", "OFFER_LETTER"],
  ATTACHEE: ["NATIONAL_ID", "INSTITUTION_INTRO_LETTER", "INSURANCE", "OFFER_LETTER"],
} as const;
