import { supabase } from './supabaseClient.js';

document.addEventListener('DOMContentLoaded', () => {

  // ID Photo upload box
  const photoBox = document.getElementById("photoBox");
  const fileInput = document.getElementById("idPhotoInput");
  const idPhotoUrlInput = document.getElementById("idPhotoUrl");
  const photoHelper = document.getElementById("photoHelper");

  if (photoBox && fileInput) {
    photoBox.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", handlePhotoSelect);
  }

  async function handlePhotoSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    // Preview
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.onload = () => URL.revokeObjectURL(img.src);
    photoBox.innerHTML = '';
    photoBox.appendChild(img);

    if (photoHelper) photoHelper.textContent = 'Uploading...';

    try {
      const publicUrl = await uploadFileToBucket('id-photos', file, 'id_photos');
      idPhotoUrlInput.value = publicUrl;
      if (photoHelper) photoHelper.textContent = 'Uploaded';
    } catch (err) {
      console.error('Upload failed', err);
      if (photoHelper) photoHelper.textContent = 'Upload failed';
      alert('Image upload failed: ' + (err.message || err));
    }
  }

  // Generic upload function
  async function uploadFileToBucket(bucket, file, folder = '') {
    if (!file) return '';
    const ts = Date.now();
    // Disallow path separators in filenames and keep only safe characters
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = (folder ? folder.replace(/\/$/, '') + '/' : '') + `${ts}_${safeName}`;
    const { data, error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) throw error;
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
    return publicData?.publicUrl || '';
  }

  // Form submission
  const form = document.getElementById('lufaForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    const fd = new FormData(form);
    const payload = {};

    // Regular inputs
    for (const [k, v] of fd.entries()) {
      if (v instanceof File) continue;
      if (k === 'certificates[]') continue; // handled separately
      payload[k] = v === 'on' ? true : v;
    }

    try {
      // ID Photo
      const idFile = document.getElementById('idPhotoInput')?.files?.[0];
      if (idFile && !payload.id_photo_url) {
        payload.id_photo_url = await uploadFileToBucket('id-photos', idFile, 'id_photos');
      }

      // Processing Fee Proof
      const feeInput = form.querySelector('input[name="processing_fee_proof"]');
      if (feeInput && feeInput.files && feeInput.files[0]) {
        payload.processing_fee_proof_url = await uploadFileToBucket('application-fees', feeInput.files[0], 'fee_proofs');
      }

      // Acceptance Letter
      const accInput = form.querySelector('input[name="acceptance_letter"]');
      if (accInput && accInput.files && accInput.files[0]) {
        payload.acceptance_letter_url = await uploadFileToBucket('file-uploads', accInput.files[0], 'acceptance_letters');
      }

      // Certificates (multiple)
      const certInput = form.querySelector('input[name="certificates[]"]');
      if (certInput && certInput.files && certInput.files.length) {
        const uploaded = [];
        for (const f of Array.from(certInput.files)) {
          const url = await uploadFileToBucket('file-uploads', f, 'certificates');
          uploaded.push(url);
        }
        // Store as an array (ensure your DB column is json/jsonb)
        payload.certificates = uploaded;
      }

      // Submit application to server-side endpoint which will insert using service role
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || JSON.stringify(json));

      alert('Application submitted successfully!');
      form.reset();
      if (photoBox) photoBox.innerHTML = '<span class="text-muted" id="photoHelper">Click to upload</span>';
      if (idPhotoUrlInput) idPhotoUrlInput.value = '';

    } catch (err) {
      console.error('Submit failed', err);
      alert('Submission failed: ' + (err.message || err));
    } finally {
      submitBtn.disabled = false;
    }
  });

});
