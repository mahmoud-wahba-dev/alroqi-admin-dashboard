/**
 * Fields the API accepts on write (from OPTIONS). Anything else is read-only
 * and is silently ignored by the server if sent in the body.
 */
export const WRITABLE = {
  project: ['name_en', 'name_ar', 'description_en', 'description_ar', 'city_en', 'city_ar', 'district_en', 'district_ar', 'location', 'is_active'],
  // An edit sends the location only when it changed (see Buildings.jsx).
  building: ['project', 'number', 'name_en', 'name_ar', 'floors', 'latitude', 'longitude'],
  // `owner` is writable in OPTIONS but ownership is managed via verify/reject actions.
  unit: ['building', 'number', 'floor', 'unit_type', 'area', 'bedrooms', 'bathrooms', 'price', 'status'],
  userCreate: ['phone', 'name', 'is_staff'],
  // Phone is writable on the API, but the dashboard keeps it locked in the edit UI.
  // `is_staff` is sent only by superusers: anyone else gets a 400.
  userUpdate: ['name', 'is_active', 'notifications_enabled', 'is_staff'],
  // `photo` is sent on its own as multipart (see Technicians.jsx).
  technician: ['name_en', 'name_ar', 'phone', 'national_id', 'categories', 'is_active'],
  category: ['slug', 'name_en', 'name_ar', 'sort_order', 'is_active'],
  faqQuestion: ['category', 'question_en', 'question_ar', 'answer_en', 'answer_ar', 'sort_order', 'is_active'],
  appInfo: ['app_name', 'version', 'build', 'calling_version', 'copyright'],
  supportContact: ['email', 'phone', 'whatsapp'],
  socialLinks: ['instagram', 'twitter', 'facebook', 'tiktok', 'website'],
  legalPage: ['page_type', 'title', 'title_ar', 'content', 'content_ar'],
  // `image` is sent on its own as multipart (see OnboardingSlides.jsx).
  onboardingSlide: ['order', 'title', 'title_ar', 'subtitle', 'subtitle_ar', 'is_active'],
};

/** Keep only keys the API will actually persist. */
export function pickWritable(payload, keys) {
  const out = {};
  for (const key of keys) {
    if (payload[key] !== undefined) out[key] = payload[key];
  }
  return out;
}
