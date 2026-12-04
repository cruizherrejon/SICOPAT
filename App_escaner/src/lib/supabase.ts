import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  "https://ngfzgyjlomkkboriqixp.supabase.co";

const supabaseKey =
  "sb_publishable_-R3rfMZXcImNSJn5aCWm9g_acVg83We";

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);