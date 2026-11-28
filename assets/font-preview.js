(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('fonts') !== 'dev') return;

  const form = document.getElementById('font-preview');
  const picker = document.getElementById('preview-family');
  const custom = document.getElementById('preview-custom');
  const input = document.getElementById('preview-font-name');
  const status = document.getElementById('preview-font-status');
  const root = document.documentElement;
  const storageKey = 'dev-heading-font';
  const defaultPreview = 'Uncial Antiqua';
  const presets = new Map(Array.from(picker.options, option => [option.value, option]));
  let activeStylesheet;
  let pendingStylesheet;

  function apply(family, stylesheet) {
    activeStylesheet?.remove();
    activeStylesheet = stylesheet;
    const preset = presets.get(family);
    root.style.setProperty('--heading-font', `"${preset?.dataset.heading || family}"`);
    if (preset?.dataset.body) root.style.setProperty('--body-font', `"${preset.dataset.body}"`);
    else root.style.removeProperty('--body-font');
    status.textContent = '';
    try { sessionStorage.setItem(storageKey, family); } catch (_) {}
  }

  function preview(family) {
    pendingStylesheet?.remove();
    pendingStylesheet = null;
    const preset = presets.get(family);
    if (family && preset && !preset.hasAttribute('data-google')) {
      apply(family);
      return;
    }
    if (!/^[\p{L}\p{N}][\p{L}\p{N} -]{0,79}$/u.test(family)) {
      status.textContent = 'Enter a Google Fonts family name.';
      return;
    }

    const stylesheet = document.createElement('link');
    const query = new URLSearchParams({ family: preset?.dataset.heading || family, display: 'swap' });
    if (preset?.dataset.body) query.append('family', `${preset.dataset.body}:ital,wght@0,400;0,700;1,400;1,700`);
    const label = preset?.textContent || family;
    stylesheet.rel = 'stylesheet';
    stylesheet.href = `https://fonts.googleapis.com/css2?${query}`;
    stylesheet.onload = () => {
      if (pendingStylesheet !== stylesheet) return;
      pendingStylesheet = null;
      apply(family, stylesheet);
    };
    stylesheet.onerror = () => {
      if (pendingStylesheet !== stylesheet) return;
      pendingStylesheet = null;
      stylesheet.remove();
      status.textContent = `Could not load ${label}.`;
    };
    pendingStylesheet = stylesheet;
    status.textContent = `Loading ${label}…`;
    document.head.append(stylesheet);
  }

  function showCustomField() {
    custom.hidden = Boolean(picker.value);
    input.disabled = custom.hidden;
  }

  picker.addEventListener('change', () => {
    showCustomField();
    if (picker.value) preview(picker.value);
    else input.focus();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!picker.value) preview(input.value.trim());
  });

  let family = defaultPreview;
  try { family = sessionStorage.getItem(storageKey) || family; } catch (_) {}
  const requested = params.get('font');
  if (requested && presets.has(requested)) family = requested;
  picker.value = presets.has(family) ? family : '';
  if (!picker.value) input.value = family;
  showCustomField();
  form.hidden = false;
  preview(family);
})();
