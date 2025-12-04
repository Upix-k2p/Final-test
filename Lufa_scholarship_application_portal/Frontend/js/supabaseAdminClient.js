// This file intentionally does not expose any service role keys.
// If you see this module in the frontend, do NOT use it. Server-side code
// should import the server-side helper from `Functions/supabaseAdminClient.js`.

export function forbiddenAdminClient() {
	throw new Error('supabaseAdminClient must not be used in the browser. Move privileged operations to server-side functions.');
}
