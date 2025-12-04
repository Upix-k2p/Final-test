// Vercel server-side helper for Supabase admin client
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.warn('supabaseAdminClient: SUPABASE_URL or SERVICE_ROLE_KEY not set in env');
}

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

module.exports = { supabaseAdmin };
