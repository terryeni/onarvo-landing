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
