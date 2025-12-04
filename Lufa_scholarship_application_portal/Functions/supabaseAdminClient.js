// Server-side Supabase admin client helper
// Usage: require this file from serverless functions to obtain a client
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  // Do not throw at import time in some environments; instead log a warning
  console.warn('supabaseAdminClient: missing SUPABASE_URL or SERVICE_ROLE_KEY in env');
}

const supabaseAdmin = createClient(SUPABASE_URL || '', SERVICE_ROLE_KEY || '');

module.exports = { supabaseAdmin };
