// Some API responses return one translated field (`name`), chosen by the
// Accept-Language header, instead of `name_ar` and `name_en`. Edit forms need
// both, otherwise saving would overwrite existing text with empty strings.

const language = (lang) => ({ headers: { "Accept-Language": lang } });

/**
 * @param {(options?: object) => Promise<object>} load fetches the record
 * @param {string[]} fields translated field names, e.g. ["name", "city"]
 * @returns {Promise<object>} the record with `<field>_ar` and `<field>_en` filled
 */
export async function loadLocalized(load, fields) {
  const record = await load(language("ar"));
  const missing = (f) => f in record && !(`${f}_ar` in record && `${f}_en` in record);
  if (!record || !fields.some(missing)) return record;

  const english = await load(language("en"));
  const result = { ...record };
  for (const f of fields.filter(missing)) {
    result[`${f}_ar`] ??= record[f] ?? "";
    result[`${f}_en`] ??= english?.[f] ?? "";
  }
  return result;
}
