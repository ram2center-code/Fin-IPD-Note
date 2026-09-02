import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hiudthpeyttiubtcrepd.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhpdWR0aHBleXR0aXVidGNyZXBkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwMDkzNDEsImV4cCI6MjA5MjU4NTM0MX0.OzOJBRzUP2ih9qFGVjGz19pNGCiQJguu04Sp8CR-T04';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
  const { data, error } = await supabase.from('ipd_records').select('*').order('check_date', { ascending: false });
  if (error) {
    console.error('Error fetching data:', error);
  } else {
    console.log(`Fetched ${data.length} records:\n`);
    data.forEach((r, idx) => {
      console.log(`[${idx + 1}] HN: ${r.hn} | Name: ${r.full_name} | Admit: ${r.admit_date} | CheckDate: ${r.check_date} | StayDays: ${r.stay_days} | IsClosed: ${r.is_closed}`);
    });
  }
}

checkSchema();
