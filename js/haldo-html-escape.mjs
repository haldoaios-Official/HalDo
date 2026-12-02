/**
 * Escape untrusted text before inserting it into HTML text or quoted attributes.
 * This is a presentation safeguard, not a sanitizer for URLs, CSS, or JavaScript.
 */
export function escapeHtml(value) {
  const replacements = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return String(value ?? '').replace(/[&<>"']/g, character => replacements[character]);
}
