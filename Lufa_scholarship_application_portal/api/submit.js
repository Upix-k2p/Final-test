// Vercel/Netlify-style serverless function to accept application submissions
// Expects JSON body with the application fields and uploaded file URLs.
// Environment variables required:
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY

const { supabaseAdmin } = require('./supabaseAdminClient');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const body = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');

    // Basic validation — adjust fields to match your form
    const required = ['first_name', 'surname', 'email', 'llg', 'Institution'];
    for (const f of required) {
      if (!body[f]) return res.status(400).json({ error: `Missing field: ${f}` });
    }

    // Normalize certificates to JSONB array if present
    if (body.certificates && !Array.isArray(body.certificates)) {
      try { body.certificates = JSON.parse(body.certificates); } catch (e) { body.certificates = [String(body.certificates)]; }
    }

    // Insert the application using the server-side (service role) client
    const payload = Object.assign({}, body);

    // Ensure created_at is handled by DB default; remove any attacker-provided id
    delete payload.id;

    const { data, error } = await supabaseAdmin.from('applications').insert([payload]);
    if (error) return res.status(500).json({ error: error.message || error });

    // Return the inserted row (first element)
    return res.status(200).json({ data: data && data[0] ? data[0] : data });
  } catch (err) {
    console.error('submit error', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
};
