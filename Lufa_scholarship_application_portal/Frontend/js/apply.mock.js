// Mocked version of apply.js for local testing without Supabase
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('lufaForm');
  if (!form) return;

  function mockUpload(file) {
    return new Promise((res) => {
      console.log('Mock upload:', file && file.name);
      setTimeout(() => res('https://example.com/mock/' + (file ? file.name.replace(/[^a-zA-Z0-9._-]/g,'_') : 'file')), 300);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {};
    for (const [k,v] of fd.entries()){
      if (v instanceof File) continue;
      if (k === 'certificates[]') continue;
      payload[k] = v;
    }

    // mock uploads
    const idFile = document.getElementById('idPhotoInput')?.files?.[0];
    if (idFile) payload.id_photo_url = await mockUpload(idFile);

    const feeInput = form.querySelector('input[name="processing_fee_proof"]');
    if (feeInput && feeInput.files && feeInput.files[0]) payload.processing_fee_proof_url = await mockUpload(feeInput.files[0]);

    const certInput = form.querySelector('input[name="certificates[]"]');
    if (certInput && certInput.files && certInput.files.length){
      const uploaded = [];
      for (const f of Array.from(certInput.files)) uploaded.push(await mockUpload(f));
      payload.certificates = uploaded;
    }

    console.log('Mock submit payload:', payload);
    alert('Mock submit complete — check console for payload');
    form.reset();
  });
});
