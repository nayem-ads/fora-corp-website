// Progressive enhancement for every <form data-estimate-form>.
// Forms post natively to FormSubmit (works with JS off); this adds
// blur-first validation, photo checks and a double-submit guard.

const MAX_FILES = 5;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024; // keep uploads under FormSubmit's attachment limit

function setError(field: HTMLElement, msg: string) {
  const wrap = field.closest('[data-field]');
  const out = wrap?.querySelector<HTMLElement>('[data-error]');
  field.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (out) {
    out.textContent = msg;
    out.hidden = !msg;
  }
}

const REQUIRED_MSG: Record<string, string> = {
  Phone: 'Add a phone number so we can call you back.',
  Email: 'Add an email so we can send the estimate.',
};

function validate(el: HTMLInputElement | HTMLTextAreaElement): boolean {
  const v = el.value.trim();
  if (el.required && !v) {
    const label = el.closest('[data-field]')?.querySelector('label')?.textContent?.trim().toLowerCase();
    setError(el, REQUIRED_MSG[el.name] ?? `Add your ${label || 'details'} so we know who to ask for.`);
    return false;
  }
  if (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
    setError(el, 'That email looks incomplete. Check it, e.g. name@company.com.');
    return false;
  }
  if (el.name === 'Phone' && v) {
    const digits = v.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 11) {
      setError(el, 'That number looks short. Use all 10 digits, e.g. 718 785-7003.');
      return false;
    }
  }
  setError(el, '');
  return true;
}

function formatBytes(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
}

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-estimate-form]')) {
  form.noValidate = true;

  const next = form.querySelector<HTMLInputElement>('[data-next]');
  if (next) next.value = `${location.origin}/thank-you/`;

  const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[required], textarea[required], input[name="Phone"], input[type="email"]');
  fields.forEach((el) => {
    el.addEventListener('blur', () => el.value && validate(el));
    el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && validate(el));
  });

  const file = form.querySelector<HTMLInputElement>('input[type="file"]');
  const fileStatus = form.querySelector<HTMLElement>('[data-file-status]');
  file?.addEventListener('change', () => {
    const files = Array.from(file.files ?? []);
    const total = files.reduce((s, f) => s + f.size, 0);
    let msg = '';
    if (files.length > MAX_FILES) msg = `Pick up to ${MAX_FILES} photos.`;
    else if (total > MAX_TOTAL_BYTES) msg = `Those photos add up to ${formatBytes(total)}. Keep it under 10 MB, or text them to us on WhatsApp.`;
    else if (files.some((f) => !f.type.startsWith('image/'))) msg = 'Photos only, please (JPG, PNG or HEIC).';
    if (msg) {
      file.value = '';
      setError(file, msg);
      if (fileStatus) fileStatus.textContent = '';
      return;
    }
    setError(file, '');
    if (fileStatus) fileStatus.textContent = files.length ? `${files.length} photo${files.length > 1 ? 's' : ''} added (${formatBytes(total)})` : '';
  });

  form.addEventListener('submit', (e) => {
    let ok = true;
    let first: HTMLElement | null = null;
    fields.forEach((el) => {
      if (!validate(el)) {
        ok = false;
        first ??= el;
      }
    });
    if (!ok) {
      e.preventDefault();
      first?.focus();
      return;
    }
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (btn) {
      if (btn.dataset.busy) return e.preventDefault();
      btn.dataset.busy = '1';
      btn.setAttribute('aria-disabled', 'true');
      const label = btn.querySelector('[data-label]');
      if (label) label.textContent = 'Sending…';
    }
  });
}
