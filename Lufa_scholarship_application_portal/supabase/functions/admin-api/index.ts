// Supabase Edge Function support has been removed from this repository.
// The project now uses Node serverless functions under `api/` (see `api/admin-api.js` and `api/submit.js`).
// Keep this placeholder file to avoid accidental deployments from leftover configs.
export default () => new Response(JSON.stringify({ message: 'Edge function removed; use Node serverless API under /api' }), { status: 410, headers: { 'Content-Type': 'application/json' } });
