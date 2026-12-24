import { Area } from './area.model.js';

/** Active service areas for dropdowns and the website, grouped naturally by city. */
export function listActiveAreas() {
  return Area.find({ isActive: true })
    .select('name city description')
    .sort({ city: 1, name: 1 })
    .collation({ locale: 'en' })
    .lean();
}
