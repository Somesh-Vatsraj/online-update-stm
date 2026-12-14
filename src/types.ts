export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  IMAGEKIT_PRIVATE_KEY: string;
  IMAGEKIT_PUBLIC_KEY: string;
  IMAGEKIT_URL_ENDPOINT: string;
  ADMIN_SETUP_TOKEN: string;
}

export interface Admin {
  id: number;
  email: string;
  password_hash: string;
  password_salt: string;
  iterations: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  sort_order: number;
  is_active: number;
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  short_description?: string | null;
  featured_image?: string | null;
  image_file_id?: string | null;
  organization_name?: string | null;
  notification_number?: string | null;
  important_dates?: string | null;
  application_start_date?: string | null;
  last_date?: string | null;
  fee_details?: string | null;
  age_limit?: string | null;
  total_vacancies?: string | null;
  qualification?: string | null;
  selection_process?: string | null;
  salary_details?: string | null;
  full_content?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  status: 'draft' | 'published' | 'scheduled';
  is_featured: number;
  is_breaking: number;
  published_at?: string | null;
  updated_at?: string | null;
  created_at: string;
}

export interface ImportantLink {
  id: number;
  post_id: number;
  title: string;
  url: string;
  link_type?: string | null;
  display_order: number;
  open_new_tab: number;
}

export type AppVariables = {
  admin: { id: number; email: string; sessionId: string };
};
