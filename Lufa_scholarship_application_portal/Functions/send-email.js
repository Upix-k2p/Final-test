/*
  Example serverless function (Node) to send an email via SendGrid.
  Deploy this in your provider (Vercel/Netlify) or adapt to Supabase Edge Functions.
  Set environment variables:
    SENDGRID_API_KEY
    FROM_EMAIL
    SUPABASE_SERVICE_ROLE_KEY (optional - for looking up applicant email)
*/
const fetch = require('node-fetch');

module.exports = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
    const { id, status } = body;
    if (!id || !status) return res.status(400).send('Missing id or status');

    // In production you should:
    // 1) Use SUPABASE_SERVICE_ROLE_KEY to query Supabase for the applicant email for id
    // 2) Compose email message depending on status
    // 3) Send via SendGrid (or other provider)

    console.log('Received send-email call for id', id, 'status', status);

    // Example SendGrid send logic (uncomment and configure if you have an API key)
    /*
    const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
    const FROM_EMAIL = process.env.FROM_EMAIL || 'no-reply@example.com';
    // Lookup applicant email using Supabase REST or client with service role key
    const applicantEmail = 'applicant@example.com'; // lookup by id
    const subject = status === 'approved' ? 'Application Approved' : 'Application Update';
    const text = status === 'approved' ? 'Congratulations — your application was approved.' : 'Your application was not successful.';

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
      const txt = await resp.text();
      console.error('SendGrid error', txt);
      return res.status(500).send('Email provider error');
    }
    */

    return res.status(200).send('OK');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Server error');
  }
};
