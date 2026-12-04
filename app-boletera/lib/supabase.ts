import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  "https://ngfzgyjlomkkboriqixp.supabase.co";

const supabaseAnonKey =
  "sb_publishable_-R3rfMZXcImNSJn5aCWm9g_acVg83We";

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);