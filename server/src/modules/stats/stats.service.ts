import type { RequestStatus } from '../../constants/index.js';
import { Area } from '../area/area.model.js';
import { Category } from '../category/category.model.js';
import { RecyclingCenter } from '../recyclingCenter/recyclingCenter.model.js';
import { CollectionRequest } from '../request/request.model.js';
import { round2 } from '../request/request.workflow.js';

/** Requests whose waste has been physically collected (actual weight is known). */
export const COLLECTED_STATUSES: RequestStatus[] = [
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
];

/** Public impact numbers for the home page, calculated from real records. */
export async function getPublicOverview() {
  const [weights, completedRequests, customersServed, activeAreas, activeCategories, centers] =
    await Promise.all([
      CollectionRequest.aggregate<{ collectedKg: number; recycledKg: number }>([
        { $match: { status: { $in: COLLECTED_STATUSES } } },
        {
          $group: {
            _id: null,
            collectedKg: { $sum: { $ifNull: ['$totalActualWeight', 0] } },
            recycledKg: { $sum: { $ifNull: ['$totalRecyclableWeight', 0] } },
          },
        },
      ]),
      CollectionRequest.countDocuments({ status: 'COMPLETED' }),
      CollectionRequest.distinct('customer', { status: { $in: COLLECTED_STATUSES } }),
      Area.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
      RecyclingCenter.countDocuments({ isActive: true }),
    ]);

  return {
    totalCollectedKg: round2(weights[0]?.collectedKg ?? 0),
    totalRecycledKg: round2(weights[0]?.recycledKg ?? 0),
    completedRequests,
    customersServed: customersServed.length,
    activeAreas,
    activeCategories,
    recyclingCenters: centers,
  };
}
