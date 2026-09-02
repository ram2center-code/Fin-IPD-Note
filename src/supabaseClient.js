import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key is missing. Please check your .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

/**
 * Helper to fetch all records in chunks of 1000 using range queries.
 * Prevents Supabase default PostgREST limit (1000 rows max per request) from truncating data.
 */
export const fetchAllRecords = async () => {
  let allData = [];
  let start = 0;
  const limit = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('ipd_records')
      .select('*')
      .order('check_date', { ascending: false })
      .range(start, start + limit - 1);

    if (error) throw error;

    if (data && data.length > 0) {
      allData = [...allData, ...data];
      if (data.length < limit) {
        hasMore = false;
      } else {
        start += limit;
      }
    } else {
      hasMore = false;
    }
  }

  return allData;
};
