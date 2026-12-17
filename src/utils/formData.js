/**
 * Multipart body for a create or update that carries a file.
 * Null fields are left out; arrays repeat the key once per item.
 *
 * @param {object} fields text fields
 * @param {File} file the file to attach
 * @param {string} fileKey the field name the API expects, e.g. "photo" or "image"
 */
export function createFormData(fields, file, fileKey) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => data.append(key, v));
    else data.append(key, String(value));
  }
  data.append(fileKey, file);
  return data;
}
