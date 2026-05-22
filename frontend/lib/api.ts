import Cookies from "js-cookie";

// API Configuration and utilities for backend communication
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "ADMIN" | "OFFICE" | "SPONSOR";
  preferred_language?: string;
  office_profile?: OfficeProfile;
  sponsor_profile?: SponsorProfile;
}

export interface OfficeProfile {
  office_name?: string;
  email?: string;
  license_doc?: string;
  license_number?: string;
  subscription_plan: string;
  logo?: string;
  office_features?: string;
  why_us?: string;
  what_distinguishes_us?: string;
  customer_commitment?: string;
  performance_standards?: string;

  landline_number?: string;
  mobile_number?: string;
  emirate?: string;
  area?: string;
  street?: string;
  google_map_link?: string;
  contract_terms?: string;
  replacement_policy?: string;
  policy_text?: string;
  bank_account_number?: string;
  bank_name?: string;
  whatsapp_number?: string;
  whatsapp_link?: string;
  is_verified?: boolean;

  // Subscription fields
  subscription_status?: "ACTIVE" | "EXPIRED" | "CANCELLED" | "TRIAL";
  subscription_end_date?: string;
  trial_end_date?: string;
  has_active_subscription?: boolean;
}

export interface SponsorProfile {
  full_name?: string;
  emirate: string;
  address: string;
  iban: string;
  phone_number?: string;
  nationality?: string;
  profile_picture?: string;
  emirates_id?: string;
  email?: string;
  notifications_enabled?: boolean;
}

export interface PublicOfficeProfile {
  user_id: number;
  office_name: string;
  email: string;
  joined_at: string;
  logo: string | null;
  is_verified: boolean;
  license_number: string;
  office_features: string;
  why_us: string;
  what_distinguishes_us: string;
  customer_commitment: string;
  performance_standards: string;
  emirate: string;
  area: string;
  street: string;
  google_map_link: string;
  landline_number: string;
  mobile_number: string;
  whatsapp_number: string;
  whatsapp_link: string;
  stats: {
    totalMaids: number;
    activePlacements: number;
    successRate: number;
  };
  reviews: {
    id: number;
    sponsor_name: string;
    rating: number;
    comment: string;
    created_at: string;
  }[];
  rating: number;
  reviews_count: number;
  recent_maids: {
    id: number;
    name: string;
    nationality: string;
    age: number;
    experience: number;
    avatar: string | null;
    available: boolean;
  }[];
}

export interface PagedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface SubscriptionStatusResponse {
  subscription_status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "TRIAL";
  has_active_subscription: boolean;
  trial_end_date: string | null;
  subscription_end_date: string | null;
  days_remaining: number;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  price_aed: string;
}

export interface AuthResponse {
  user?: User; // Optional because verification might be required first
  token?: string;
  message: string;
  requires_verification?: boolean;
  email?: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  password2: string;
  first_name: string;
  last_name: string;
  role: "OFFICE" | "SPONSOR";
  // Office fields
  license_doc?: File;
  subscription_plan?: string;
  policy_text?: string;
  license_number?: string;
  landline_number?: string;
  mobile_number?: string;

  // Sponsor fields
  emirate?: string;
  address?: string;
  iban?: string;
  emirates_id?: string;
  phone_number?: string;
  nationality?: string;
  preferred_language?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

class ApiClient {
  private baseUrl: string;

  private isPublicEndpoint(endpoint: string): boolean {
    return (
      endpoint === "/auth/register/" ||
      endpoint === "/auth/login/" ||
      endpoint === "/auth/verify-email/" ||
      endpoint === "/auth/forgot-password/" ||
      endpoint === "/auth/reset-password/"
    );
  }

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getToken(): string | null {
    if (typeof window !== "undefined") {
      return Cookies.get("token") || localStorage.getItem("token");
    }
    return null;
  }

  public async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();

    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>),
    };

    // Only add Content-Type if not sending FormData
    if (
      !(
        options.body &&
        typeof options.body === "object" &&
        options.body !== null &&
        (options.body as any) instanceof FormData
      )
    ) {
      headers["Content-Type"] = "application/json";
    }

    if (token && !this.isPublicEndpoint(endpoint)) {
      headers["Authorization"] = `Token ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401 && !this.isPublicEndpoint(endpoint)) {
      if (typeof window !== "undefined") {
        authHelpers.clearAuth();
        window.location.href = "/auth/login";
      }
    }

    const contentType = response.headers.get("content-type") || "";
    let data: any = null;

    // Handle empty/No Content responses safely
    if (response.status === 204 || response.status === 205) {
      data = null;
    } else if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }
    } else {
      const text = await response.text();
      data = text || null;
    }

    if (!response.ok) {
      const message =
        (data &&
          typeof data === "object" &&
          (data.error || data.detail || (data as any).message)) ||
        (typeof data === "string" && data) ||
        "An error occurred";
      const error: ApiError = {
        message,
        errors: (data && typeof data === "object" ? data : undefined) as Record<
          string,
          string[]
        >,
      };
      throw error;
    }

    return data as T;
  }

  // Authentication endpoints
  async register(data: RegisterData): Promise<AuthResponse> {
    // If there's a file, use FormData
    if (data.license_doc) {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value as string | Blob);
        }
      });
      return this.request<AuthResponse>("/auth/register/", {
        method: "POST",
        body: formData,
      });
    }

    return this.request<AuthResponse>("/auth/register/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async login(data: LoginData): Promise<AuthResponse> {
    // Transform email field back to username for backend compatibility
    const requestData = {
      username: data.email,
      password: data.password,
    };

    return this.request<AuthResponse>("/auth/login/", {
      method: "POST",
      body: JSON.stringify(requestData),
    });
  }

  async verifyEmail(email: string, code: string): Promise<AuthResponse> {
    return this.request<AuthResponse>("/auth/verify-email/", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });
  }

  async logout(): Promise<{ message: string }> {
    return this.request<{ message: string }>("/auth/logout/", {
      method: "POST",
    });
  }

  async getProfile(): Promise<User> {
    return this.request<User>("/auth/profile/");
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    return this.request<User>("/auth/profile/", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    return this.request<{ message: string }>("/auth/forgot-password/", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(data: {
    uid: string;
    token: string;
    password: string;
    password2: string;
  }): Promise<{ message: string }> {
    return this.request<{ message: string }>("/auth/reset-password/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async deleteAccount(): Promise<{ message: string }> {
    return this.request<{ message: string }>("/auth/delete-account/", {
      method: "DELETE",
    });
  }

  // Generic methods
  public async post<T>(
    endpoint: string,
    body?: any,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  }

  public async put<T>(
    endpoint: string,
    body?: any,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  }

  public async patch<T>(
    endpoint: string,
    body?: any,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  }

  public async get<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "GET",
    });
  }

  public async delete<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "DELETE",
    });
  }

  // Office Profile endpoints
  async getOfficeProfile(): Promise<OfficeProfile> {
    return this.request<OfficeProfile>("/auth/office-profile/");
  }

  async updateOfficeProfile(
    data: Partial<OfficeProfile> & {
      logo?: File;
      license_doc?: File;
      contract_terms?: File;
      replacement_policy?: File;
    }
  ): Promise<OfficeProfile> {
    const cleanData: any = { ...data };

    // Remove string URLs for file fields to prevent backend validation errors
    if (typeof cleanData.logo === "string") delete cleanData.logo;
    if (typeof cleanData.license_doc === "string") delete cleanData.license_doc;
    if (typeof cleanData.contract_terms === "string")
      delete cleanData.contract_terms;
    if (typeof cleanData.replacement_policy === "string")
      delete cleanData.replacement_policy;

    // Check if any property is a File
    const hasFile = Object.values(cleanData).some(
      (value) => value instanceof File
    );

    // If there's a file, use FormData
    if (hasFile) {
      const formData = new FormData();
      Object.entries(cleanData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value as string | Blob);
        }
      });
      return this.request<OfficeProfile>("/auth/office-profile/", {
        method: "PATCH",
        body: formData,
      });
    }

    return this.request<OfficeProfile>("/auth/office-profile/", {
      method: "PATCH",
      body: JSON.stringify(cleanData),
    });
  }

  async requestVerification(): Promise<{ message: string }> {
    return this.request<{ message: string }>(
      "/auth/office-profile/request-verification/",
      {
        method: "POST",
      }
    );
  }

  async getPublicOfficeProfile(
    id: string | number
  ): Promise<PublicOfficeProfile> {
    return this.request<PublicOfficeProfile>(`/offices/${id}/`);
  }

  // Sponsor Profile endpoints
  async getSponsorProfile(): Promise<SponsorProfile> {
    return this.request<SponsorProfile>("/auth/sponsor-profile/");
  }

  async updateSponsorProfile(
    data: Partial<SponsorProfile> & { profile_picture?: File }
  ): Promise<SponsorProfile> {
    const cleanData: any = { ...data };

    // Remove string URLs for file fields
    if (typeof cleanData.profile_picture === "string")
      delete cleanData.profile_picture;

    // If there's a file, use FormData
    if (cleanData.profile_picture instanceof File) {
      const formData = new FormData();
      Object.entries(cleanData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value as string | Blob);
        }
      });
      return this.request<SponsorProfile>("/auth/sponsor-profile/", {
        method: "PATCH",
        body: formData,
      });
    }

    return this.request<SponsorProfile>("/auth/sponsor-profile/", {
      method: "PATCH",
      body: JSON.stringify(cleanData),
    });
  }

  // Notification endpoints
  async getNotifications(): Promise<Notification[]> {
    return this.request<Notification[]>("/notifications/");
  }

  async markNotificationRead(id: number): Promise<{ status: string }> {
    return this.request<{ status: string }>(`/notifications/${id}/mark_read/`, {
      method: "POST",
    });
  }

  async markAllNotificationsRead(): Promise<{ status: string }> {
    return this.request<{ status: string }>("/notifications/mark_all_read/", {
      method: "POST",
    });
  }

  // Subscription endpoints (Office only)
  async getSubscriptionStatus(): Promise<SubscriptionStatusResponse> {
    return this.request<SubscriptionStatusResponse>("/subscription/status/");
  }

  async startSubscription(): Promise<{
    checkout_url: string;
    session_id: string;
    amount: string;
    message: string;
  }> {
    return this.request<{
      checkout_url: string;
      session_id: string;
      amount: string;
      message: string;
    }>("/subscription/subscribe/", {
      method: "POST",
    });
  }

  async cancelSubscription(): Promise<{
    message: string;
    current_period_end: number;
  }> {
    return this.request<{
      message: string;
      current_period_end: number;
    }>("/subscription/cancel/", {
      method: "POST",
    });
  }

  async getSubscriptionBillingPortal(): Promise<{ portal_url: string }> {
    return this.request<{ portal_url: string }>(
      "/subscription/manage_billing/",
      {
        method: "POST",
      }
    );
  }

  // Messaging endpoints
  async getConversations(): Promise<Conversation[]> {
    return this.request<Conversation[]>("/conversations/");
  }

  async getConversation(id: number): Promise<ConversationDetail> {
    return this.request<ConversationDetail>(`/conversations/${id}/`);
  }

  async startConversation(userId: number): Promise<ConversationDetail> {
    return this.request<ConversationDetail>(
      "/conversations/start_conversation/",
      {
        method: "POST",
        body: JSON.stringify({ user_id: userId }),
      }
    );
  }

  async getConversationMessages(
    conversationId: number
  ): Promise<ChatMessage[]> {
    return this.request<ChatMessage[]>(
      `/conversations/${conversationId}/messages/`
    );
  }

  async markConversationAsRead(
    conversationId: number
  ): Promise<{ status: string }> {
    return this.request<{ status: string }>(
      `/conversations/${conversationId}/mark_as_read/`,
      {
        method: "POST",
      }
    );
  }

  async sendMessage(
    conversationId: number,
    content: string,
    attachments?: File[]
  ): Promise<ChatMessage> {
    const formData = new FormData();
    formData.append("conversation", conversationId.toString());
    formData.append("content", content);

    if (attachments && attachments.length > 0) {
      attachments.forEach((file) => {
        formData.append("attachments", file);
      });
    }

    return this.request<ChatMessage>("/messages/", {
      method: "POST",
      body: formData,
    });
  }

  async markMessageAsRead(messageId: number): Promise<{ status: string }> {
    return this.request<{ status: string }>(
      `/messages/${messageId}/mark_as_read/`,
      {
        method: "POST",
      }
    );
  }
  async submitFeedback(rating: string, message: string): Promise<any> {
    return this.request("/feedback/submit/", {
      method: "POST",
      body: JSON.stringify({ rating, message }),
    });
  }

  // Kafala endpoints
  async getKafalaPosts(filters?: any): Promise<KafalaPost[]> {
    const queryParams = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value as string);
      });
    }
    return this.request<KafalaPost[]>(
      `/kafala/posts/?${queryParams.toString()}`
    );
  }

  async createKafalaPost(data: any): Promise<KafalaPost> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === "skills" && Array.isArray(value)) {
          // Stringify skills array for backend
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value as string | Blob);
        }
      }
    });

    return this.request<KafalaPost>("/kafala/posts/", {
      method: "POST",
      body: formData,
    });
  }

  async createKafalaPostWithPayment(data: any): Promise<{
    post: KafalaPost;
    payment_id: number;
    checkout_url: string;
    amount: string;
    edit_token?: string;
    edit_url?: string;
  }> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === "skills" && Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value as string | Blob);
        }
      }
    });

    return this.request<{
      post: KafalaPost;
      payment_id: number;
      checkout_url: string;
      amount: string;
      edit_token?: string;
      edit_url?: string;
    }>("/kafala/posts/create-with-payment/", {
      method: "POST",
      body: formData,
    });
  }

  async updateKafalaPost(id: number, data: any): Promise<KafalaPost> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === "skills" && Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else if (value instanceof File) {
          formData.append(key, value);
        } else if (typeof value !== "object") {
          formData.append(key, String(value));
        }
      }
    });

    return this.request<KafalaPost>(`/kafala/posts/${id}/`, {
      method: "PATCH",
      body: formData,
    });
  }

  async editKafalaPostWithToken(
    data: any
  ): Promise<{ post: KafalaPost; message: string }> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === "skills" && Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else if (value instanceof File) {
          formData.append(key, value);
        } else if (typeof value !== "object") {
          formData.append(key, String(value));
        }
      }
    });

    return this.request<{ post: KafalaPost; message: string }>(
      "/kafala/posts/edit-with-token/",
      {
        method: "PUT",
        body: formData,
      }
    );
  }

  async deleteKafalaPostWithToken(
    postId: string,
    editToken: string
  ): Promise<{ message: string }> {
    return this.request<{ message: string }>(
      `/kafala/posts/delete-with-token/?post_id=${postId}&edit_token=${editToken}`,
      {
        method: "DELETE",
      }
    );
  }

  async payForKafalaPost(id: number): Promise<{
    payment_id: number;
    checkout_url: string;
    amount: string;
  }> {
    return this.request<{
      payment_id: number;
      checkout_url: string;
      amount: string;
    }>(`/kafala/posts/${id}/pay/`, {
      method: "POST",
    });
  }

  async deleteKafalaPost(id: number): Promise<void> {
    return this.request<void>(`/kafala/posts/${id}/`, {
      method: "DELETE",
    });
  }
}

export interface KafalaPost {
  id: number;
  name: string;
  age: number;
  gender: string;
  experience_type: string;
  skills: string[];
  profile_picture: string | null;
  reasons_for_transfer: string;
  listing_duration_days: number;
  start_date: string;
  contact_number: string;
  is_active: boolean;
  created_at: string;
  sponsor: number;
  edit_token?: string;
}

export const api = new ApiClient(API_BASE_URL);

// Helper functions for auth state management
export const authHelpers = {
  saveAuth(token: string, user: User) {
    if (typeof window !== "undefined") {
      // Save token and role in cookies for middleware access
      Cookies.set("token", token, {
        expires: 7,
        secure: window.location.protocol === "https:",
        sameSite: "Lax",
      });
      Cookies.set("user_role", user.role, {
        expires: 7,
        secure: window.location.protocol === "https:",
        sameSite: "Lax",
      });

      // Keep user data in localStorage for easy client access
      localStorage.setItem("user", JSON.stringify(user));
      // Also keep token in localStorage for backward compatibility/redundancy if needed,
      // but cookies are primary now. We'll remove it to avoid confusion or keep it?
      // Let's keep it for now but the getter checks cookies first.
      localStorage.setItem("token", token);
    }
  },

  getUser(): User | null {
    if (typeof window !== "undefined") {
      const userStr = localStorage.getItem("user");
      return userStr ? JSON.parse(userStr) : null;
    }
    return null;
  },

  getToken(): string | null {
    if (typeof window !== "undefined") {
      return Cookies.get("token") || localStorage.getItem("token");
    }
    return null;
  },

  clearAuth() {
    if (typeof window !== "undefined") {
      Cookies.remove("token");
      Cookies.remove("user_role");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  },

  isAuthenticated(): boolean {
    return !!this.getToken();
  },

  getUserRole(): "ADMIN" | "OFFICE" | "SPONSOR" | null {
    const user = this.getUser();
    return user?.role || null;
  },
};

// Message and Chat types
export interface MessageAttachment {
  id: number;
  file_url: string;
  file_name: string;
  file_size: number;
  file_type: string;
  file_size_formatted: string;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  conversation: number;
  sender: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    avatar: string | null;
    role: string;
    display_name: string;
  };
  receiver: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    avatar: string | null;
    role: string;
    display_name: string;
  };
  content: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
  attachments: MessageAttachment[];
  is_own_message: boolean;
}

export interface Conversation {
  id: number;
  other_participant: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    avatar: string | null;
    role: string;
    display_name: string;
  };
  last_message: {
    id: number;
    content: string;
    created_at: string;
    is_read: boolean;
    sender_id: number;
  } | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail extends Conversation {
  messages: ChatMessage[];
}
