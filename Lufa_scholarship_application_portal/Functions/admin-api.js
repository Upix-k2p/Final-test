// REMOVED: serverless function example. Use `api/admin-api.js` instead.
// This file is kept only as a placeholder.

const { createClient } = require('@supabase/supabase-js');
// Use node-fetch for outgoing HTTP calls in Node environments that don't provide global fetch
let fetchLib = null;
try { fetchLib = require('node-fetch'); } catch (e) { /* node-fetch not installed; rely on global fetch if available */ }
const fetch = fetchLib || global.fetch;

exports.handler = async function(event, context) {
  // Basic CORS for browser access during testing/deployment
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Server misconfiguration: missing Supabase env vars' })
    };
  }

  const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  try {
    const url = new URL(event.path || '/', 'http://localhost');
    const op = (event.queryStringParameters && event.queryStringParameters.op) || (event.httpMethod === 'POST' && JSON.parse(event.body || '{}').op) || 'list';

    if (op === 'list') {
      // Return all applications (admin only)
      const { data, error } = await supabaseAdmin.from('applications').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return { statusCode: 200, headers, body: JSON.stringify({ data }) };
    }

    if (op === 'update') {
      // Expect JSON body: { id: <id>, status: 'Accepted'|'Rejected' }
      const body = JSON.parse(event.body || '{}');
      const { id, status } = body;
      if (!id || !status) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing id or status' }) };
        const { error } = await supabaseAdmin.from('applications').update({ status }).eq('id', id);
        if (error) throw error;

        // After updating, fetch applicant email and send notification (if configured)
        try {
          const { data: rows, error: fetchErr } = await supabaseAdmin.from('applications').select('email, first_name, surname').eq('id', id).limit(1).single();
          if (fetchErr) {
            console.warn('Could not fetch applicant email', fetchErr);
          } else if (rows && rows.email) {
            const applicantEmail = rows.email;
            const applicantName = (rows.first_name || '') + ' ' + (rows.surname || '');
            // Send via SendGrid if API key present
            const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
            const FROM_EMAIL = process.env.FROM_EMAIL || 'no-reply@lufa.example';
            if (SENDGRID_API_KEY) {
              const subject = status.toLowerCase().includes('accept') ? 'Application Approved' : 'Application Update';
              const text = status.toLowerCase().includes('accept')
                ? `Hello ${applicantName},\n\nCongratulations — your application has been approved.`
                : `Hello ${applicantName},\n\nYour application status: ${status}.`;

              // send via SendGrid
              const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + SENDGRID_API_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  personalizations: [{ to: [{ email: applicantEmail }] }],
                  from: { email: FROM_EMAIL },
                  subject,
                  content: [{ type: 'text/plain', value: text }]
                })
              });
              if (!resp.ok) {
                const txt = await resp.text().catch(() => '');
                console.error('SendGrid error', resp.status, txt);
              }
            } else {
              console.log('SendGrid API key not configured — skipping email send for', applicantEmail);
            }
          }
        } catch (mailErr) {
          console.error('Error while attempting to notify applicant', mailErr);
        }

        return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Unknown op' }) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message || err }) };
  }
};
