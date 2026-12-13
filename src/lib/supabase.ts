import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!rawSupabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Thiếu cấu hình Supabase: vui lòng kiểm tra VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trong tệp .env.'
  );
}

// Chuẩn hóa URL gốc phòng trường hợp cấu hình bị dư /rest/v1/ hoặc dấu / ở cuối
const supabaseUrl = rawSupabaseUrl
  .trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
