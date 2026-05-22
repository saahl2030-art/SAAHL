import { api, PagedResponse } from "@/lib/api";

export type MaidType = "LOCAL" | "ABROAD";

export interface MaidFormData {
  maidType?: MaidType;
  referenceNumber?: string;
  fullName: string;
  nationality: string;
  religion?: string;
  age: number;
  experienceLevel: string;
  experienceCountry?: string;
  experienceYears?: number;
  experienceEntries?: { country: string; years: string | number }[];
  supervisorName: string; // Now mandatory
  supervisorPhone: string; // New: Mandatory supervisor phone
  skills: string[]; // New: Array of skills
  monthlySalary: number;
  officeFee: number;
  trialPeriodDays: number;
  trialPeriodFee: number;
  guaranteeAmount: number;
  vatRate: number;
  visaPrice?: number; // New: Only for abroad maids
  deliveryFeeSameArea: number; // New: Delivery fee for same area
  deliveryFeeDifferentArea: number; // New: Delivery fee for different area
  deliveryDuration: number; // New: Estimated delivery duration in days
  status?: string;
}

export interface MaidExperience {
  id: number;
  country: string;
  years: number;
  order: number;
  created_at: string;
}

export interface Maid {
  id: number;
  office: number;
  office_details?: {
    user_id: number;
    office_name: string;
    email: string;
    license_number: string;
    logo?: string;
    mobile_number: string;
    landline_number: string;
    whatsapp_number: string;
    whatsapp_link: string;
    emirate: string;
    area: string;
    street: string;
    office_features: string;
    why_us: string;
    what_distinguishes_us: string;
    customer_commitment: string;
    performance_standards: string;
    license_doc?: string;
    contract_terms?: string;
    replacement_policy?: string;
  };
  maid_type: MaidType;
  reference_number?: string;
  full_name: string;
  nationality: string;
  religion?: string;
  age: number;
  experience_level: string;
  experience_country?: string;
  experience_years?: number;
  experiences: MaidExperience[];
  supervisor_name: string;
  supervisor_phone: string;
  monthly_salary: string;
  office_fee: string;
  trial_period_days: number;
  trial_period_fee: string;
  guarantee_amount: string;
  vat_rate: string;
  visa_price?: string;
  delivery_fee_same_area: string;
  delivery_fee_different_area: string;
  delivery_duration: number;
  status: string;
  video?: string;
  identity_document?: string;
  cv_file?: string;
  photos: MaidPhoto[];
  skills: string[];
  is_liked: boolean;
  total_experience_years: number;
  created_at: string;
  updated_at: string;
}

export interface MaidListItem {
  id: number;
  maid_type: MaidType;
  reference_number?: string;
  full_name: string;
  nationality: string;
  age: number;
  experience_level: string;
  experience_country?: string;
  experience_years?: number;
  experiences: MaidExperience[];
  status: string;
  monthly_salary: string;
  office_fee: string;
  trial_period_days: number;
  trial_period_fee: string;
  guarantee_amount: string;
  vat_rate: string;
  visa_price?: string;
  delivery_fee_same_area: string;
  office_name: string;
  office_user_id: number;
  office_phone: string;
  office_email: string;
  photo_count: number;
  primary_photo: string | null;
  is_liked: boolean;
  total_experience_years: number;
  delivery_duration: number;
  created_at: string;
}

export interface MaidPhoto {
  id: number;
  photo: string;
  order: number;
  uploaded_at: string;
}

export interface MaidStatistics {
  active_maids: number;
  booked_maids: number;
  contracted_maids: number;
  total_maids: number;
}

/**
 * Create a new maid profile
 */
export async function createMaid(
  formData: MaidFormData,
  photos: File[],
  video?: File,
  identityDocument?: File,
  cvDocument?: File
): Promise<Maid> {
  const data = new FormData();

  // Convert camelCase to snake_case for backend
  // Add maid type (defaults to LOCAL)
  data.append("maid_type", formData.maidType || "LOCAL");
  if (formData.referenceNumber)
    data.append("reference_number", formData.referenceNumber);
  data.append("full_name", formData.fullName);
  data.append("nationality", formData.nationality);
  if (formData.religion) data.append("religion", formData.religion);
  data.append("age", formData.age.toString());
  data.append("experience_level", formData.experienceLevel);
  if (formData.experienceCountry)
    data.append("experience_country", formData.experienceCountry);
  if (typeof formData.experienceYears === "number")
    data.append("experience_years", String(formData.experienceYears));
  data.append("supervisor_name", formData.supervisorName);
  data.append("supervisor_phone", formData.supervisorPhone);

  // Add skills as JSON array
  data.append("skills", JSON.stringify(formData.skills));

  data.append("monthly_salary", formData.monthlySalary.toString());
  data.append("office_fee", formData.officeFee.toString());
  data.append("trial_period_days", formData.trialPeriodDays.toString());
  data.append("trial_period_fee", formData.trialPeriodFee.toString());
  data.append("guarantee_amount", formData.guaranteeAmount.toString());
  data.append("vat_rate", formData.vatRate.toString());

  // Abroad maid specific fields
  if (formData.maidType === "ABROAD") {
    if (formData.visaPrice !== undefined) {
      data.append("visa_price", formData.visaPrice.toString());
    }
  }

  data.append(
    "delivery_fee_same_area",
    formData.deliveryFeeSameArea.toString()
  );
  data.append(
    "delivery_fee_different_area",
    formData.deliveryFeeDifferentArea.toString()
  );
  data.append("delivery_duration", formData.deliveryDuration.toString());

  // Add experience entries as JSON array
  if (formData.experienceEntries && formData.experienceEntries.length > 0) {
    data.append(
      "experience_entries",
      JSON.stringify(formData.experienceEntries)
    );
  }

  // Add photos
  photos.forEach((photo) => {
    data.append("uploaded_photos", photo);
  });

  // Add video if provided
  if (video) {
    data.append("video", video);
  }

  // Add identity document if provided
  if (identityDocument) {
    data.append("identity_document", identityDocument);
  }

  // Add CV document if provided
  if (cvDocument) {
    data.append("cv_file", cvDocument);
  }

  if (formData.status) {
    data.append("status", formData.status);
  }

  if (formData.skills.length > 0) {
    data.append("skills", JSON.stringify(formData.skills));
  }

  return api.request<Maid>("/maids/", {
    method: "POST",
    body: data,
  });
}

/**
 * Get all maids (filtered by user role on backend)
 */
export async function getMaids(): Promise<MaidListItem[]> {
  const response = await api.request<PagedResponse<MaidListItem>>("/maids/");
  return response.results;
}

/**
 * Get a single maid by ID
 */
export async function getMaid(id: number): Promise<Maid> {
  return api.request<Maid>(`/maids/${id}/`);
}

/**
 * Update a maid profile
 */
export async function updateMaid(
  id: number,
  formData: Partial<MaidFormData>,
  identityDocument?: File,
  cvDocument?: File
): Promise<Maid> {
  // If we have a file to upload, we need to use FormData
  if (identityDocument || cvDocument) {
    const data = new FormData();

    // Convert camelCase to snake_case for backend
    if (formData.maidType) data.append("maid_type", formData.maidType);
    if (formData.referenceNumber)
      data.append("reference_number", formData.referenceNumber);
    if (formData.fullName) data.append("full_name", formData.fullName);
    if (formData.nationality) data.append("nationality", formData.nationality);
    if (formData.religion) data.append("religion", formData.religion);
    if (formData.age) data.append("age", formData.age.toString());
    if (formData.experienceLevel)
      data.append("experience_level", formData.experienceLevel);
    if (formData.experienceCountry)
      data.append("experience_country", formData.experienceCountry);
    if (typeof formData.experienceYears === "number")
      data.append("experience_years", String(formData.experienceYears));
    if (formData.supervisorName)
      data.append("supervisor_name", formData.supervisorName);
    if (formData.supervisorPhone)
      data.append("supervisor_phone", formData.supervisorPhone);
    if (formData.skills) data.append("skills", JSON.stringify(formData.skills));
    if (formData.monthlySalary)
      data.append("monthly_salary", formData.monthlySalary.toString());
    if (formData.officeFee)
      data.append("office_fee", formData.officeFee.toString());
    if (formData.trialPeriodDays)
      data.append("trial_period_days", formData.trialPeriodDays.toString());
    if (formData.trialPeriodFee)
      data.append("trial_period_fee", formData.trialPeriodFee.toString());
    if (formData.guaranteeAmount)
      data.append("guarantee_amount", formData.guaranteeAmount.toString());
    if (formData.vatRate) data.append("vat_rate", formData.vatRate.toString());
    if (formData.deliveryFeeSameArea)
      data.append(
        "delivery_fee_same_area",
        formData.deliveryFeeSameArea.toString()
      );
    if (formData.deliveryFeeDifferentArea)
      data.append(
        "delivery_fee_different_area",
        formData.deliveryFeeDifferentArea.toString()
      );
    if (formData.deliveryDuration)
      data.append("delivery_duration", formData.deliveryDuration.toString());
    // Abroad maid specific fields
    if (formData.visaPrice !== undefined)
      data.append("visa_price", formData.visaPrice.toString());
    if (formData.status) data.append("status", formData.status);
    // Add experience entries as JSON array
    if (formData.experienceEntries && formData.experienceEntries.length > 0) {
      data.append(
        "experience_entries",
        JSON.stringify(formData.experienceEntries)
      );
    }

    // Add identity document if provided
    if (identityDocument) data.append("identity_document", identityDocument);
    // Add CV document if provided
    if (cvDocument) data.append("cv_file", cvDocument);

    return api.request<Maid>(`/maids/${id}/`, {
      method: "PATCH",
      body: data,
    });
  } else {
    // If no file upload, use JSON
    const data: Record<string, any> = {};

    if (formData.maidType) data.maid_type = formData.maidType;
    if (formData.fullName) data.full_name = formData.fullName;
    if (formData.nationality) data.nationality = formData.nationality;
    if (formData.religion) data.religion = formData.religion;
    if (formData.age) data.age = formData.age;
    if (formData.experienceLevel)
      data.experience_level = formData.experienceLevel;
    if (formData.experienceCountry)
      data.experience_country = formData.experienceCountry;
    if (typeof formData.experienceYears === "number")
      data.experience_years = formData.experienceYears;
    if (formData.supervisorName)
      (data as any).supervisor_name = formData.supervisorName;
    if (formData.supervisorPhone)
      data.supervisor_phone = formData.supervisorPhone;
    if (formData.skills) data.skills = formData.skills;
    if (formData.monthlySalary) data.monthly_salary = formData.monthlySalary;
    if (formData.officeFee) data.office_fee = formData.officeFee;
    if (formData.trialPeriodDays)
      data.trial_period_days = formData.trialPeriodDays;
    if (formData.trialPeriodFee)
      data.trial_period_fee = formData.trialPeriodFee;
    if (formData.guaranteeAmount)
      data.guarantee_amount = formData.guaranteeAmount;
    if (formData.vatRate) data.vat_rate = formData.vatRate;
    if (formData.deliveryFeeSameArea)
      data.delivery_fee_same_area = formData.deliveryFeeSameArea;
    if (formData.deliveryFeeDifferentArea)
      data.delivery_fee_different_area = formData.deliveryFeeDifferentArea;
    if (formData.deliveryDuration)
      data.delivery_duration = formData.deliveryDuration;
    // Abroad maid specific fields
    if (formData.visaPrice !== undefined) data.visa_price = formData.visaPrice;
    if (formData.status) data.status = formData.status;
    // Add experience entries
    if (formData.experienceEntries && formData.experienceEntries.length > 0) {
      data.experience_entries = formData.experienceEntries;
    }

    return api.request<Maid>(`/maids/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
}

/**
 * Delete a maid profile
 */
export async function deleteMaid(id: number): Promise<void> {
  await api.request<void>(`/maids/${id}/`, {
    method: "DELETE",
  });
}

/**
 * Get statistics for office dashboard
 */
export async function getMaidStatistics(): Promise<MaidStatistics> {
  return api.request<MaidStatistics>("/maids/statistics/");
}

/**
 * Add a photo to a maid
 */
export async function addMaidPhoto(
  id: number,
  photo: File
): Promise<MaidPhoto> {
  const data = new FormData();
  data.append("photo", photo);

  return api.request<MaidPhoto>(`/maids/${id}/add_photo/`, {
    method: "POST",
    body: data,
  });
}

/**
 * Delete a photo from a maid
 */
export async function deleteMaidPhoto(
  maidId: number,
  photoId: number
): Promise<void> {
  await api.request<void>(`/maids/${maidId}/photos/${photoId}/`, {
    method: "DELETE",
  });
}

/**
 * Toggle like status for a maid
 */
export async function toggleMaidLike(id: number): Promise<{ liked: boolean }> {
  return api.request<{ liked: boolean }>(`/maids/${id}/toggle_favorite/`, {
    method: "POST",
  });
}

/**
 * Search maids with filters
 */
/**
 * Search maids with filters
 */
export async function searchMaids(params: {
  nationality?: string[];
  min_experience?: number;
  max_experience?: number;
  emirate?: string;
  officeId?: number;
  sort_by?: string;
  page?: number;
  pageSize?: number;
}): Promise<PagedResponse<MaidListItem>> {
  const queryParams = new URLSearchParams();

  if (params.nationality) {
    params.nationality.forEach((n) => queryParams.append("nationality", n));
  }
  if (params.min_experience !== undefined) {
    queryParams.append("min_experience", params.min_experience.toString());
  }
  if (params.max_experience !== undefined) {
    queryParams.append("max_experience", params.max_experience.toString());
  }
  if (params.emirate) {
    queryParams.append("emirate", params.emirate);
  }
  if (params.officeId) {
    queryParams.append("office_id", params.officeId.toString());
  }
  if (params.sort_by) {
    queryParams.append("sort_by", params.sort_by);
  }
  if (params.page) {
    queryParams.append("page", params.page.toString());
  }
  if (params.pageSize) {
    queryParams.append("page_size", params.pageSize.toString());
  }

  return api.request<PagedResponse<MaidListItem>>(
    `/maids/search/?${queryParams.toString()}`
  );
}

/**
 * AI Search Maids
 */
export async function aiSearchMaids(data: any): Promise<{
  criteria: any;
  results: MaidListItem[];
}> {
  return api.request<{ criteria: any; results: MaidListItem[] }>(
    "/maids/ai_search/",
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}
