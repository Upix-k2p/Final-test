// Vercel serverless function: api/admin-api.js
// Environment variables required on Vercel:
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY
// - SENDGRID_API_KEY (optional)
// - FROM_EMAIL (optional)

const { supabaseAdmin } = require('./supabaseAdminClient');

module.exports = async (req, res) => {
  // Basic CORS for local testing
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    // Admin authorization: require Authorization: Bearer <access_token>
    const authHeader = req.headers && (req.headers.authorization || req.headers.Authorization || req.headers['Authorization']);
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    if (!token) return res.status(401).json({ error: 'Missing Authorization token' });

    // Validate token and fetch user
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData || !userData.user) return res.status(401).json({ error: 'Invalid token' });
    const userId = userData.user.id;

    // Confirm user is an admin
    const { data: adminRow, error: adminErr } = await supabaseAdmin.from('admins').select('id').eq('user_id', userId).limit(1).single();
    if (adminErr || !adminRow) return res.status(403).json({ error: 'Forbidden: not an admin' });

    const op = (req.method === 'GET' && req.query && req.query.op) || (req.method === 'POST' && req.body && req.body.op) || 'list';

    if (op === 'list') {
      const { data, error } = await supabaseAdmin.from('applications').select('*').order('created_at', { ascending: false });
      if (error) return res.status(500).json({ error: error.message || error });
      return res.status(200).json({ data });
    }

    if (op === 'count') {
      const { count, error } = await supabaseAdmin.from('applications').select('id', { count: 'exact', head: true });
      if (error) return res.status(500).json({ error: error.message || error });
      return res.status(200).json({ count: count || 0 });
    }

    if (op === 'update') {
      const body = req.body || {};
      const { id, status } = body;
      if (!id || !status) return res.status(400).json({ error: 'Missing id or status' });

      const { error } = await supabaseAdmin.from('applications').update({ status }).eq('id', id);
      if (error) return res.status(500).json({ error: error.message || error });

      // Notify applicant if possible
      try {
        const { data: row, error: fetchErr } = await supabaseAdmin.from('applications').select('email, first_name, surname').eq('id', id).limit(1).single();
        if (!fetchErr && row && row.email) {
          const applicantEmail = row.email;
          const applicantName = `${row.first_name || ''} ${row.surname || ''}`.trim();
          const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
          const FROM_EMAIL = process.env.FROM_EMAIL || 'no-reply@lufa.example';
          if (SENDGRID_API_KEY) {
            const subject = status.toLowerCase().includes('accept') ? 'Application Approved' : 'Application Update';
            const text = status.toLowerCase().includes('accept')
              ? `Hello ${applicantName},\n\nCongratulations — your application has been approved.`
              : `Hello ${applicantName},\n\nYour application status: ${status}.`;

            await fetch('https://api.sendgrid.com/v3/mail/send', {
              method: 'POST',
              headers: { Authorization: 'Bearer ' + SENDGRID_API_KEY, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                personalizations: [{ to: [{ email: applicantEmail }] }],
                from: { email: FROM_EMAIL },
                subject,
                content: [{ type: 'text/plain', value: text }]
              })
            });
          }
        }
      } catch (notifyErr) {
        console.error('Notify error', notifyErr);
      }

      return res.status(200).json({ success: true });
    }

    return res.status(400).json({ error: 'Unknown op' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || err });
  }
};
