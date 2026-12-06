const ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

export function escapeAttr(value) {
  return escapeHtml(value);
}

export function replaceTokens(template, tokens) {
  return String(template).replace(/\{\{\{?([A-Z0-9_]+)\}\}\}?/g, (_, key) => {
    if (!Object.prototype.hasOwnProperty.call(tokens, key)) return "";
    return tokens[key] == null ? "" : String(tokens[key]);
  });
}

export function optionHtml(options, selected = "") {
  return options
    .map((opt) => {
      const sel = opt.value === selected ? " selected" : "";
      return `<option value="${escapeAttr(opt.value)}"${sel}>${escapeHtml(opt.label)}</option>`;
    })
    .join("");
}

export function courierFooterLegal(config) {
  return `<p>${escapeHtml(config.brandName)} is operated by ${escapeHtml(config.legal.name)} (company no. ${escapeHtml(config.legal.companyNumber)}), registered in ${escapeHtml(config.legal.jurisdiction)}.</p>`;
}

export function courierFooterNav() {
  return `<nav class="foot-links" aria-label="Footer">
      <a href="/#quote">Get a quote</a>
      <a href="/services">Services</a>
      <a href="/locations">Locations</a>
      <a href="/guides">Guides</a>
      <a href="/routes">Routes</a>
      <a href="/privacy">Privacy</a>
      <a href="/cookies">Cookies</a>
      <a href="/terms">Terms</a>
      <button type="button" class="cookie-settings-link" data-cookie-settings>Cookie settings</button>
    </nav>`;
}
