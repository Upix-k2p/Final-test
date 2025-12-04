// Supabase frontend (anon) client configuration
export const SUPABASE_URL = 'https://ozsoglksidkwithzoovi.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im96c29nbGtzaWRrd2l0aHpvb3ZpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwODU2ODEsImV4cCI6MjA3OTY2MTY4MX0.jE-WrUu3aqcEFlr8QOKlLrJqeTLZr40u_LYSH5FzB3Q';

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
