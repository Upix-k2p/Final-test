import { supabase } from './supabaseClient.js';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const msg = document.getElementById('msg');

  form && form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = 'Signing in...';
    const fd = new FormData(form);
    const email = fd.get('email');
    const password = fd.get('password');

    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      msg.textContent = 'Login failed: ' + signInError.message;
      return;
    }
    const user = signInData.user;
    if (!user) {
      msg.textContent = 'No user returned.';
      return;
    }

    // Verify mapping in admins table (RLS will enforce)
    const { data: adminRows, error: adminError } = await supabase.from('admins').select('id, full_name').eq('user_id', user.id).limit(1);
    if (adminError) {
      console.error(adminError);
      msg.textContent = 'Error checking admin status';
      return;
    }
    if (!adminRows || adminRows.length === 0) {
      await supabase.auth.signOut();
      msg.textContent = 'Access denied. Not an admin.';
      return;
    }
    // success
    msg.textContent = 'Login successful. Redirecting...';
    window.location.href = 'admin-dashboard.html';
  });
});
