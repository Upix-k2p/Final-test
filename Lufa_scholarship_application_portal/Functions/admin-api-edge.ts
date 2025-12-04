// REMOVED: Edge function example. This project now uses Node serverless API in `api/`.
// File retained as a placeholder to avoid accidental deployments.

import { serve } from 'std/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

function jsonResponse(obj: any, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  });
}

serve(async (req: Request) => {
  try {
  const url = new URL(req.url);
  const op = url.searchParams.get('op') || null;

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }

  // Authenticate the caller: expect an Authorization: Bearer <access_token>
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) return jsonResponse({ error: 'Missing Authorization token' }, 401);

  // Validate token to get user info
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) return jsonResponse({ error: 'Invalid token' }, 401);
  const userId = userData.user.id;

  // Verify user is an admin in the admins table
  const { data: adminRow, error: adminErr } = await supabaseAdmin.from('admins').select('id').eq('user_id', userId).limit(1).single();
  if (adminErr || !adminRow) return jsonResponse({ error: 'Forbidden: not an admin' }, 403);

  // Handle listing
  if (op === 'list' || (req.method === 'POST' && (await req.clone().json().catch(() => ({}))).op === 'list')) {
    const { data, error } = await supabaseAdmin.from('applications').select('*').order('created_at', { ascending: false });
    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ data }, 200);
  }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      if (body.op === 'update') {
        const { id, status } = body;
          if (!id || !status) return jsonResponse({ error: 'Missing id or status' }, 400);
          const { error } = await supabaseAdmin.from('applications').update({ status }).eq('id', id);
          if (error) return jsonResponse({ error: error.message }, 500);
          return jsonResponse({ success: true }, 200);
      }
    }

    return jsonResponse({ error: 'Invalid request' }, 400);
  } catch (err) {
    return jsonResponse({ error: err.message || String(err) }, 500);
  }
});
