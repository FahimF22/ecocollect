/**
 * Register every Mongoose model up front, so `populate()` works no matter which
 * module happens to be imported first.
 */
export { User } from './modules/user/user.model.js';
export { Category } from './modules/category/category.model.js';
export { Area } from './modules/area/area.model.js';
export { RecyclingCenter } from './modules/recyclingCenter/recyclingCenter.model.js';
export { CollectionRequest } from './modules/request/request.model.js';
export { Payment } from './modules/payment/payment.model.js';
export { StripeEvent } from './modules/payment/stripeEvent.model.js';
export { Notification } from './modules/notification/notification.model.js';
