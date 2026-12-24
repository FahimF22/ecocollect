import type { PaymentStatus, RequestStatus, TransactionStatus } from "@/lib/status";

export interface AdminCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  acceptedExamples: string[];
  isActive: boolean;
  requestCount: number;
  createdAt: string;
  updatedAt: string;
  priceHistory?: {
    price: number;
    changedAt: string;
    changedBy?: { _id: string; name: string } | null;
  }[];
}

export interface AdminArea {
  _id: string;
  name: string;
  city: string;
  description: string;
  isActive: boolean;
  operatorCount: number;
  requestCount: number;
  createdAt: string;
}

export interface AreaRef {
  _id: string;
  name: string;
  city: string;
  isActive?: boolean;
}

export interface AdminCenter {
  _id: string;
  name: string;
  address: string;
  area: AreaRef | null;
  phone?: string;
  email?: string;
  description: string;
  acceptedCategories: { _id: string; name: string; slug: string; isActive: boolean }[];
  capacityKg?: number | null;
  isActive: boolean;
  processedItems: number;
  recycledKg: number;
  createdAt: string;
}

export interface OperatorStats {
  totalAssigned: number;
  inProgress: number;
  completed: number;
  collectedKg: number;
}

export interface AdminOperator {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string | null;
  area: AreaRef | null;
  isActive: boolean;
  createdAt: string;
  stats: OperatorStats;
  statusBreakdown?: Partial<Record<RequestStatus, number>>;
}

export interface AssignableOperator {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  area: AreaRef | null;
  inProgress: number;
}

export interface UserRef {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  image?: string | null;
  role?: string;
  isActive?: boolean;
  area?: AreaRef | null;
}

export interface RequestItem {
  _id: string;
  category: { _id: string; slug: string; isActive: boolean } | string;
  categoryName: string;
  categoryImage?: string;
  unitPrice: number;
  estimatedWeight: number;
  description?: string;
  image?: string;
  actualWeight?: number;
  recyclableWeight?: number;
  nonRecyclableWeight?: number;
  recyclingCenter?: string | null;
  recyclingCenterName?: string;
  processingStatus: "PENDING" | "PROCESSED";
  processingNotes?: string;
  processedAt?: string;
}

export interface TimelineEntry {
  status: RequestStatus;
  note?: string;
  by?: UserRef | string | null;
  byRole?: "admin" | "operator" | "customer" | "system";
  at: string;
}

export interface PaymentRecord {
  _id: string;
  requestNo?: string;
  amount: number;
  currency: string;
  method: string;
  cardBrand?: string;
  cardLast4?: string;
  status: TransactionStatus;
  transactionId?: string;
  paidAt?: string;
  refundedAt?: string;
  receiptUrl?: string;
  failureReason?: string;
  createdAt: string;
}

/** A row of the payment history (the customer is populated for admins). */
export interface PaymentListItem extends PaymentRecord {
  requestNo: string;
  request: string;
  customer: { _id: string; name: string; email: string } | string;
}

/** One payment with the request it paid for (View Details). */
export interface PaymentDetails extends Omit<PaymentListItem, "request" | "customer"> {
  provider: string;
  stripeSessionId: string;
  expiresAt?: string;
  refundId?: string;
  updatedAt: string;
  customer: { _id: string; name: string; email: string; phone?: string };
  request: {
    _id: string;
    requestNo: string;
    status: RequestStatus;
    paymentStatus: PaymentStatus;
    finalFee?: number;
    totalActualWeight?: number;
    items: { categoryName: string; unitPrice: number; actualWeight?: number }[];
    pickup: { address: string; areaName: string };
    collectionDetails?: { collectedAt?: string };
    operator?: UserRef | null;
  } | null;
}

export interface PaymentSummary {
  counts: Partial<Record<TransactionStatus | "ALL", number>>;
  totalPaid: number;
}

export interface CheckoutStart {
  paymentId: string;
  url: string;
  reused: boolean;
}

export interface PickupRequest {
  _id: string;
  requestNo: string;
  customer: UserRef | string;
  customerSnapshot: { name: string; email: string; phone?: string };
  items: RequestItem[];
  pickup: {
    address: string;
    area: string;
    areaName: string;
    city: string;
    preferredDate: string;
    timeSlot: string;
    instructions?: string;
  };
  operator: UserRef | null;
  schedule?: { date?: string; timeSlot?: string; confirmedAt?: string };
  collectionDetails?: { collectedAt?: string; proofImage?: string; notes?: string };
  totalEstimatedWeight: number;
  totalActualWeight?: number;
  totalRecyclableWeight?: number;
  totalNonRecyclableWeight?: number;
  estimatedFee: number;
  finalFee?: number;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  adminNotes?: string;
  approvedAt?: string;
  billedAt?: string;
  paidAt?: string;
  completedAt?: string;
  timeline: TimelineEntry[];
  payments?: PaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export type StatusCounts = Partial<Record<RequestStatus | "ALL", number>>;

/** GET /api/requests/summary: the customer dashboard numbers. */
export interface CustomerSummary {
  totalRequests: number;
  pending: number;
  scheduled: number;
  completed: number;
  awaitingPayment: number;
  collectedKg: number;
  recycledKg: number;
  nonRecycledKg: number;
  pendingKg: number;
  collectedPickups: number;
  totalPaid: number;
  payments: number;
  statusCounts: StatusCounts;
  recent: PickupRequest[];
}

/** GET /api/admin/dashboard: everything on the admin dashboard. */
export interface AdminDashboard {
  cards: {
    totalCustomers: number;
    totalOperators: number;
    activeOperators: number;
    totalRequests: number;
    pending: number;
    scheduled: number;
    completed: number;
    collectedKg: number;
    recycledKg: number;
    revenue: number;
    payments: number;
  };
  statusCounts: StatusCounts;
  monthly: {
    month: string;
    requests: number;
    completed: number;
    revenue: number;
    payments: number;
  }[];
  categories: {
    category: string;
    name: string;
    collectedKg: number;
    requests: number;
    fees: number;
  }[];
  recycling: { recycledKg: number; nonRecycledKg: number; pendingKg: number };
  areas: {
    area: string;
    name: string;
    city: string;
    isActive: boolean;
    requests: number;
    completed: number;
    collectedKg: number;
    revenue: number;
  }[];
  centers: {
    center: string;
    name: string;
    areaName: string | null;
    isActive: boolean;
    items: number;
    requests: number;
    recyclableKg: number;
    nonRecyclableKg: number;
  }[];
}

/** GET /api/operator/requests/summary: the operator dashboard numbers. */
export interface OperatorSummary {
  totalAssigned: number;
  newAssigned: number;
  scheduled: number;
  collected: number;
  toProcess: number;
  completed: number;
  collectedKg: number;
  recycledKg: number;
  nonRecycledKg: number;
  statusCounts: StatusCounts;
  monthly: { month: string; pickups: number; weightKg: number }[];
  upcoming: PickupRequest[];
  categories: { category: string; name: string; collectedKg: number; requests: number }[];
  pendingKg: number;
}

/** An active recycling center an operator can send a category to. */
export interface CenterOption {
  _id: string;
  name: string;
  address?: string;
  area?: AreaRef | null;
}
