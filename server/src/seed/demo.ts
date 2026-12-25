/**
 * Demo data for the live site: three sign-in accounts (admin, operator, customer),
 * a few more customers and operators, and about eight months of pickups so the
 * dashboards and charts have history to show.
 *
 *   npm run seed:demo                 # (re)create the demo data
 *   npm run seed:demo -- --clean-test # also delete the *.test@example.com fixtures
 *
 * Safe to run again: previous demo records are removed first. Historical
 * payments are demo records (ids start with `demo_`, provider `demo`); payments
 * made in the app itself always go through Stripe.
 *
 * Run `npm run seed` first (categories, areas, recycling centers).
 */
import { randomBytes } from 'node:crypto';
import mongoose, { type Types } from 'mongoose';
import { TIME_SLOTS, type RequestStatus } from '../constants/index.js';
import { deleteAuthRecords, setCredentialPassword } from '../config/authStore.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  Area,
  Category,
  CollectionRequest,
  Notification,
  Payment,
  RecyclingCenter,
  User,
} from '../models.js';
import { addDays, dhakaDateString, formatDhakaDate, startOfDhakaDay } from '../utils/date.js';
import { taka } from '../utils/money.js';
import { calculateFee, generateRequestNo, round2 } from '../modules/request/request.workflow.js';

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------
export const DEMO_LOGINS = {
  admin: { email: 'admin@ecocollect.com', password: 'EcoAdmin@2026' },
  operator: { email: 'operator@ecocollect.com', password: 'EcoOperator@2026' },
  customer: { email: 'customer@ecocollect.com', password: 'EcoCustomer@2026' },
} as const;

interface PersonSeed {
  name: string;
  email: string;
  phone: string;
  area: string;
  address?: string;
  /** Only the demo logins get a password; the others exist for history. */
  password?: string;
}

const OPERATORS: PersonSeed[] = [
  {
    name: 'Karim Uddin',
    email: DEMO_LOGINS.operator.email,
    phone: '01711000201',
    area: 'Dhanmondi',
    password: DEMO_LOGINS.operator.password,
  },
  {
    name: 'Sabbir Ahmed',
    email: 'sabbir.ahmed@ecocollect.com',
    phone: '01711000202',
    area: 'Gulshan',
  },
  { name: 'Mitu Das', email: 'mitu.das@ecocollect.com', phone: '01711000203', area: 'Agrabad' },
];

const CUSTOMERS: PersonSeed[] = [
  {
    name: 'Ayesha Rahman',
    email: DEMO_LOGINS.customer.email,
    phone: '01811000101',
    area: 'Dhanmondi',
    address: 'House 27, Road 9/A, Dhanmondi',
    password: DEMO_LOGINS.customer.password,
  },
  {
    name: 'Tanvir Hasan',
    email: 'tanvir.hasan@example.org',
    phone: '01811000102',
    area: 'Gulshan',
    address: 'Apartment 5B, Road 41, Gulshan 2',
  },
  {
    name: 'Nusrat Jahan',
    email: 'nusrat.jahan@example.org',
    phone: '01811000103',
    area: 'Mirpur',
    address: 'House 14, Road 3, Section 10, Mirpur',
  },
  {
    name: 'Imran Chowdhury',
    email: 'imran.chowdhury@example.org',
    phone: '01811000104',
    area: 'Uttara',
    address: 'House 8, Road 12, Sector 7, Uttara',
  },
  {
    name: 'Farhana Akter',
    email: 'farhana.akter@example.org',
    phone: '01811000105',
    area: 'Banani',
    address: 'House 61, Road 11, Banani',
  },
  {
    name: 'Rashed Karim',
    email: 'rashed.karim@example.org',
    phone: '01811000106',
    area: 'Agrabad',
    address: 'Flat 3A, Lane 4, Agrabad C/A',
  },
  {
    name: 'Sadia Islam',
    email: 'sadia.islam@example.org',
    phone: '01811000107',
    area: 'Mohammadpur',
    address: 'House 22, Iqbal Road, Mohammadpur',
  },
  {
    name: 'Mahmud Hossain',
    email: 'mahmud.hossain@example.org',
    phone: '01811000108',
    area: 'Bashundhara R/A',
    address: 'House 40, Road 8, Block D, Bashundhara',
  },
];

/** Which operator serves which area. */
const COVERAGE: Record<string, string> = {
  Dhanmondi: 'Karim Uddin',
  Mohammadpur: 'Karim Uddin',
  Mirpur: 'Karim Uddin',
  Gulshan: 'Sabbir Ahmed',
  Banani: 'Sabbir Ahmed',
  Uttara: 'Sabbir Ahmed',
  'Bashundhara R/A': 'Sabbir Ahmed',
  Agrabad: 'Mitu Das',
  Nasirabad: 'Mitu Das',
};

const TEST_FIXTURE_EMAILS = [
  'test.customer@example.com',
  'rafiq.test@example.com',
  'nadia.test@example.com',
];

// Typical share of each category that ends up recycled after sorting.
const RECYCLING_RATE: Record<string, [number, number]> = {
  Plastic: [0.7, 0.86],
  'Paper & Cardboard': [0.84, 0.95],
  Glass: [0.9, 0.98],
  Metal: [0.94, 0.99],
  'E-Waste': [0.6, 0.8],
  'Organic Waste': [0.88, 0.98],
  Textile: [0.5, 0.72],
};

// Household-sized weights per category (kg).
const WEIGHT_RANGE: Record<string, [number, number]> = {
  Plastic: [2, 9],
  'Paper & Cardboard': [3, 15],
  Glass: [2, 8],
  Metal: [1.5, 7],
  'E-Waste': [1, 6],
  'Organic Waste': [4, 14],
  Textile: [2, 8],
};

// ---------------------------------------------------------------------------
// Deterministic randomness, so every run produces the same story
// ---------------------------------------------------------------------------
let seed = 20261225;
const random = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (min: number, max: number) => min + random() * (max - min);
const intBetween = (min: number, max: number) => Math.floor(between(min, max + 1));
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
const hours = (n: number) => n * 3_600_000;
const plusHours = (date: Date, n: number) => new Date(date.getTime() + hours(n));
const demoId = (prefix: string) => `demo_${prefix}_${randomBytes(12).toString('hex')}`;

/** A time inside a pickup slot on a given Dhaka day. */
function slotTime(day: Date, slot: (typeof TIME_SLOTS)[number]) {
  const startHour = Number(slot.slice(0, 2));
  return plusHours(startOfDhakaDay(dhakaDateString(day)), startHour + between(0.2, 1.7));
}

// ---------------------------------------------------------------------------

interface Catalog {
  categories: { _id: Types.ObjectId; name: string; image: string; pricePerKg: number }[];
  areas: Map<string, { _id: Types.ObjectId; name: string; city: string }>;
  centerFor: Map<string, { _id: Types.ObjectId; name: string }>;
}

interface Person {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  area: string;
  address?: string;
}

async function loadCatalog(): Promise<Catalog> {
  const categories = await Category.find({ isActive: true }).select('name image pricePerKg').lean();
  const areas = await Area.find({ isActive: true }).select('name city').lean();
  const centers = await RecyclingCenter.find({ isActive: true })
    .select('name acceptedCategories')
    .lean();
  if (categories.length === 0 || areas.length === 0 || centers.length === 0) {
    throw new Error('Run `npm run seed` first: categories, areas and centers are missing.');
  }

  const centerFor = new Map<string, { _id: Types.ObjectId; name: string }>();
  for (const category of categories) {
    const center = centers.find((c) =>
      c.acceptedCategories.some((id) => String(id) === String(category._id)),
    );
    if (center) centerFor.set(String(category._id), { _id: center._id, name: center.name });
  }

  return {
    categories: categories.map((c) => ({
      _id: c._id,
      name: c.name,
      image: c.image,
      pricePerKg: c.pricePerKg,
    })),
    areas: new Map(areas.map((a) => [a.name, { _id: a._id, name: a.name, city: a.city }])),
    centerFor,
  };
}

/** Remove the users with these emails and everything that belongs to them. */
async function removeUsers(emails: string[]) {
  const users = await User.find({ email: { $in: emails } })
    .select('_id')
    .lean();
  const ids = users.map((u) => u._id);
  if (ids.length === 0) return 0;

  const requests = await CollectionRequest.find({
    $or: [{ customer: { $in: ids } }, { operator: { $in: ids } }],
  })
    .select('_id')
    .lean();
  const requestIds = requests.map((r) => r._id);

  await Promise.all([
    Payment.deleteMany({ $or: [{ request: { $in: requestIds } }, { customer: { $in: ids } }] }),
    Notification.deleteMany({ user: { $in: ids } }),
    CollectionRequest.deleteMany({ _id: { $in: requestIds } }),
    ...ids.map((id) => deleteAuthRecords(id)),
  ]);
  await User.deleteMany({ _id: { $in: ids } });
  return ids.length;
}

async function createPeople(seeds: PersonSeed[], role: 'customer' | 'operator', catalog: Catalog) {
  const people = new Map<string, Person>();
  for (const person of seeds) {
    const area = catalog.areas.get(person.area);
    const user = await User.create({
      name: person.name,
      email: person.email,
      emailVerified: true,
      image: null,
      role,
      phone: person.phone,
      isActive: true,
      area: area?._id ?? null,
      address: person.address,
    });
    // Accounts look as old as the history they belong to.
    const joined = addDays(new Date(), -intBetween(240, 260));
    await User.collection.updateOne(
      { _id: user._id },
      { $set: { createdAt: joined, updatedAt: joined } },
    );
    if (person.password) await setCredentialPassword(user._id, person.password);
    people.set(person.name, { _id: user._id, ...person });
  }
  return people;
}

// ---------------------------------------------------------------------------
// One pickup, built through the same stages the app records
// ---------------------------------------------------------------------------
interface PlanItem {
  categoryIndex: number;
  estimatedWeight: number;
}

interface Plan {
  customer: Person;
  operator: Person | null;
  createdAt: Date;
  status: RequestStatus;
  items: PlanItem[];
  /** Pickup day for requests that are not collected yet. */
  preferredDate?: Date;
}

interface Built {
  request: Record<string, unknown>;
  payment?: Record<string, unknown>;
  events: { at: Date; status: RequestStatus; note: string }[];
}

const REJECTION_REASONS = [
  'The pickup address is outside our current collection route.',
  'Mixed hazardous waste was described; please separate batteries and chemicals first.',
];
const CANCELLATION_REASONS = [
  'Plans changed',
  'Sold the items to a local collector',
  'Will book again next month',
];

function buildRequest(plan: Plan, catalog: Catalog, admin: Person): Built {
  const area = catalog.areas.get(plan.customer.area)!;
  const createdAt = plan.createdAt;
  const items = plan.items.map(({ categoryIndex, estimatedWeight }) => {
    const category = catalog.categories[categoryIndex];
    return {
      _id: new mongoose.Types.ObjectId(),
      category: category._id,
      categoryName: category.name,
      categoryImage: category.image,
      unitPrice: category.pricePerKg,
      estimatedWeight,
      processingStatus: 'PENDING' as string,
    } as Record<string, unknown> & {
      category: Types.ObjectId;
      categoryName: string;
      unitPrice: number;
      estimatedWeight: number;
      actualWeight?: number;
    };
  });

  const timeSlot = pick(TIME_SLOTS);
  const preferredDay = plan.preferredDate ?? addDays(createdAt, intBetween(2, 5));
  const preferredDate = startOfDhakaDay(dhakaDateString(preferredDay));
  const totalEstimatedWeight = round2(items.reduce((sum, item) => sum + item.estimatedWeight, 0));
  const estimatedFee = calculateFee(items, 'estimatedWeight');

  const timeline: Record<string, unknown>[] = [];
  const events: Built['events'] = [];
  const step = (
    status: RequestStatus,
    at: Date,
    note: string,
    by: Person | null,
    byRole: string,
  ) => {
    timeline.push({ status, note, by: by?._id, byRole, at });
    events.push({ at, status, note });
  };

  const request: Record<string, unknown> = {
    _id: new mongoose.Types.ObjectId(),
    requestNo: generateRequestNo(createdAt),
    customer: plan.customer._id,
    customerSnapshot: {
      name: plan.customer.name,
      email: plan.customer.email,
      phone: plan.customer.phone,
    },
    items,
    pickup: {
      address: plan.customer.address ?? `House ${intBetween(2, 90)}, ${area.name}`,
      area: area._id,
      areaName: area.name,
      city: area.city,
      preferredDate,
      timeSlot,
    },
    operator: null,
    totalEstimatedWeight,
    estimatedFee,
    status: plan.status,
    paymentStatus: 'UNPAID',
    timeline,
    createdAt,
  };

  step('REQUESTED', createdAt, 'Pickup requested', plan.customer, 'customer');
  let now = createdAt;

  if (plan.status === 'REJECTED') {
    now = plusHours(now, between(3, 20));
    const reason = pick(REJECTION_REASONS);
    request.rejectionReason = reason;
    step('REJECTED', now, reason, admin, 'admin');
    request.updatedAt = now;
    return { request, events };
  }

  const cancelEarly = plan.status === 'CANCELLED' && random() < 0.5;
  if (cancelEarly) {
    now = plusHours(now, between(2, 30));
    const reason = pick(CANCELLATION_REASONS);
    request.cancellationReason = reason;
    step('CANCELLED', now, reason, plan.customer, 'customer');
    request.updatedAt = now;
    return { request, events };
  }
  if (plan.status === 'REQUESTED') {
    request.updatedAt = now;
    return { request, events };
  }

  // Approved and assigned
  const operator = plan.operator!;
  now = plusHours(now, between(2, 18));
  request.operator = operator._id;
  request.approvedAt = now;
  step('APPROVED', now, `Approved and assigned to ${operator.name}`, admin, 'admin');
  if (plan.status === 'APPROVED') {
    request.updatedAt = now;
    return { request, events };
  }

  // Scheduled
  now = plusHours(now, between(1, 10));
  request.schedule = { date: preferredDate, timeSlot, confirmedAt: now };
  step(
    'SCHEDULED',
    now,
    `Pickup scheduled for ${formatDhakaDate(preferredDate)}, ${timeSlot}`,
    operator,
    'operator',
  );
  if (plan.status === 'SCHEDULED' || plan.status === 'CANCELLED') {
    if (plan.status === 'CANCELLED') {
      now = plusHours(now, between(2, 20));
      const reason = pick(CANCELLATION_REASONS);
      request.cancellationReason = reason;
      step('CANCELLED', now, reason, plan.customer, 'customer');
    }
    request.updatedAt = now;
    return { request, events };
  }

  // Collected and billed
  const collectedAt = slotTime(preferredDate, timeSlot);
  for (const item of items) {
    item.actualWeight = round2(item.estimatedWeight * between(0.85, 1.15));
  }
  const totalActualWeight = round2(items.reduce((sum, item) => sum + (item.actualWeight ?? 0), 0));
  const finalFee = calculateFee(items, 'actualWeight');
  Object.assign(request, {
    totalActualWeight,
    finalFee,
    collectionDetails: { collectedAt, notes: 'Weighed in front of the customer.' },
    billedAt: collectedAt,
  });
  step('COLLECTED', collectedAt, `Collected ${totalActualWeight} kg`, operator, 'operator');
  step(
    'AWAITING_PAYMENT',
    collectedAt,
    `Final fee ${taka(finalFee)} calculated from the measured weight`,
    operator,
    'operator',
  );
  now = collectedAt;
  if (plan.status === 'AWAITING_PAYMENT') {
    request.updatedAt = now;
    return { request, events };
  }

  // Paid (a demo record, not a Stripe charge)
  const paidAt = plusHours(collectedAt, between(0.3, 30));
  const transactionId = demoId('pi');
  Object.assign(request, { paymentStatus: 'PAID', paidAt });
  step(
    'PAID',
    paidAt,
    `Payment of ${taka(finalFee)} received (demo record ${transactionId})`,
    plan.customer,
    'customer',
  );
  const payment = {
    _id: new mongoose.Types.ObjectId(),
    request: request._id,
    requestNo: request.requestNo,
    customer: plan.customer._id,
    amount: finalFee,
    currency: 'bdt',
    provider: 'demo',
    method: 'card',
    stripeSessionId: demoId('cs'),
    transactionId,
    status: 'PAID',
    paidAt,
    cardBrand: 'visa',
    cardLast4: '4242',
    createdAt: plusHours(paidAt, -0.1),
    updatedAt: paidAt,
  };
  now = paidAt;
  if (plan.status === 'PAID') {
    request.updatedAt = now;
    return { request, payment, events };
  }

  // Sorted at recycling centers and completed
  let recyclable = 0;
  let nonRecyclable = 0;
  let processedAt = plusHours(paidAt, between(6, 40));
  for (const item of items) {
    const [low, high] = RECYCLING_RATE[item.categoryName] ?? [0.7, 0.9];
    const rWeight = round2((item.actualWeight ?? 0) * between(low, high));
    const nWeight = round2((item.actualWeight ?? 0) - rWeight);
    const center = catalog.centerFor.get(String(item.category));
    Object.assign(item, {
      recyclableWeight: rWeight,
      nonRecyclableWeight: nWeight,
      recyclingCenter: center?._id ?? null,
      recyclingCenterName: center?.name,
      processingStatus: 'PROCESSED',
      processedAt,
    });
    recyclable += rWeight;
    nonRecyclable += nWeight;
    processedAt = plusHours(processedAt, between(0.2, 3));
  }
  Object.assign(request, {
    totalRecyclableWeight: round2(recyclable),
    totalNonRecyclableWeight: round2(nonRecyclable),
    completedAt: processedAt,
    updatedAt: processedAt,
  });
  step(
    'COMPLETED',
    processedAt,
    'Every category was sorted at a recycling center',
    operator,
    'operator',
  );
  return { request, payment, events };
}

// ---------------------------------------------------------------------------

function randomItems(catalog: Catalog): PlanItem[] {
  const count = random() < 0.45 ? 1 : random() < 0.75 ? 2 : 3;
  const chosen = new Set<number>();
  while (chosen.size < count) chosen.add(intBetween(0, catalog.categories.length - 1));
  let items = [...chosen].map((categoryIndex) => {
    const [min, max] = WEIGHT_RANGE[catalog.categories[categoryIndex].name] ?? [2, 8];
    return { categoryIndex, estimatedWeight: round2(between(min, max)) };
  });
  // Every pickup is at least 5 kg, as the request form requires.
  const total = items.reduce((sum, item) => sum + item.estimatedWeight, 0);
  if (total < 5)
    items = items.map((item) => ({
      ...item,
      estimatedWeight: round2(item.estimatedWeight * (5.5 / total)),
    }));
  return items;
}

function historyStatus(): RequestStatus {
  const roll = random();
  if (roll < 0.07) return 'CANCELLED';
  if (roll < 0.12) return 'REJECTED';
  return 'COMPLETED';
}

async function main() {
  await connectDB();
  if (mongoose.connection.name !== 'ecocollect' && !process.argv.includes('--force')) {
    throw new Error(
      `Refusing to seed database "${mongoose.connection.name}" (expected "ecocollect").`,
    );
  }

  const catalog = await loadCatalog();
  const admin = await User.findOne({ email: DEMO_LOGINS.admin.email, role: 'admin' }).lean();
  if (!admin) throw new Error('Create the admin first: `npm run seed:admin` in client/.');

  if (process.argv.includes('--clean-test')) {
    console.log(`Removed ${await removeUsers(TEST_FIXTURE_EMAILS)} test fixture accounts`);
  }

  const demoEmails = [...OPERATORS, ...CUSTOMERS].map((p) => p.email);
  console.log(`Removed ${await removeUsers(demoEmails)} previous demo accounts`);
  await Notification.deleteMany({ user: admin._id });
  await setCredentialPassword(admin._id, DEMO_LOGINS.admin.password);

  const operators = await createPeople(OPERATORS, 'operator', catalog);
  const customers = await createPeople(CUSTOMERS, 'customer', catalog);
  const adminPerson: Person = {
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    phone: admin.phone ?? '',
    area: '',
  };
  const operatorFor = (customer: Person) =>
    operators.get(COVERAGE[customer.area] ?? 'Karim Uddin')!;
  const ayesha = customers.get('Ayesha Rahman')!;
  const others = [...customers.values()].filter((c) => c !== ayesha);

  const plans: Plan[] = [];
  const today = startOfDhakaDay(dhakaDateString());

  // Seven earlier calendar months of finished history, growing month by month.
  const perMonth = [5, 6, 8, 9, 11, 12, 14];
  const [year, month] = dhakaDateString().split('-').map(Number);
  perMonth.forEach((count, i) => {
    const monthsAgo = perMonth.length - i;
    const first = new Date(Date.UTC(year, month - 1 - monthsAgo, 1));
    const daysInMonth = new Date(Date.UTC(year, month - monthsAgo, 0)).getUTCDate();
    for (let n = 0; n < count; n++) {
      const customer = random() < 0.2 ? ayesha : pick(others);
      const day = dhakaDateString(addDays(first, intBetween(0, daysInMonth - 6)));
      const createdAt = plusHours(startOfDhakaDay(day), between(8, 20));
      plans.push({
        customer,
        operator: operatorFor(customer),
        createdAt,
        status: historyStatus(),
        items: randomItems(catalog),
      });
    }
  });

  // This month: finished pickups, plus work in every stage.
  for (let n = 0; n < 5; n++) {
    const customer = n < 2 ? ayesha : pick(others);
    const createdAt = plusHours(addDays(today, -intBetween(10, 20)), between(8, 20));
    plans.push({
      customer,
      operator: operatorFor(customer),
      createdAt,
      status: n === 4 ? 'CANCELLED' : 'COMPLETED',
      items: randomItems(catalog),
    });
  }
  const recent = (daysAgo: number) => plusHours(addDays(today, -daysAgo), between(8, 20));
  const upcoming = (daysAhead: number) => addDays(today, daysAhead);
  const stages: [Person, RequestStatus, Date, Date?][] = [
    [ayesha, 'AWAITING_PAYMENT', recent(5), upcoming(-2)],
    [ayesha, 'SCHEDULED', recent(2), upcoming(2)],
    [ayesha, 'REQUESTED', recent(0), upcoming(4)],
    [customers.get('Sadia Islam')!, 'PAID', recent(6), upcoming(-3)],
    [customers.get('Nusrat Jahan')!, 'PAID', recent(5), upcoming(-3)],
    [customers.get('Nusrat Jahan')!, 'APPROVED', recent(1), upcoming(3)],
    [customers.get('Sadia Islam')!, 'SCHEDULED', recent(2), upcoming(1)],
    [customers.get('Tanvir Hasan')!, 'AWAITING_PAYMENT', recent(3), upcoming(-1)],
    [customers.get('Farhana Akter')!, 'SCHEDULED', recent(2), upcoming(2)],
    [customers.get('Imran Chowdhury')!, 'APPROVED', recent(1), upcoming(4)],
    [customers.get('Mahmud Hossain')!, 'REQUESTED', recent(1), upcoming(3)],
    [customers.get('Rashed Karim')!, 'REQUESTED', recent(0), upcoming(5)],
    [customers.get('Rashed Karim')!, 'PAID', recent(6), upcoming(-4)],
  ];
  for (const [customer, status, createdAt, preferredDate] of stages) {
    plans.push({
      customer,
      operator: operatorFor(customer),
      createdAt,
      status,
      items: randomItems(catalog),
      preferredDate,
    });
  }

  const built = plans.map((plan) => buildRequest(plan, catalog, adminPerson));

  // Validate every document against the real schemas, then insert with our dates.
  // validate() throws a ValidationError for the first document that breaks a rule.
  const requestDocs = await Promise.all(
    built.map(async ({ request }) => {
      const doc = new CollectionRequest(request);
      await doc.validate();
      return {
        ...doc.toObject(),
        __v: 0,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt,
      };
    }),
  );
  const paymentDocs = await Promise.all(
    built.flatMap(({ payment }) => {
      if (!payment) return [];
      const doc = new Payment(payment);
      return [
        doc.validate().then(() => ({
          ...doc.toObject(),
          __v: 0,
          createdAt: payment.createdAt,
          updatedAt: payment.updatedAt,
        })),
      ];
    }),
  );
  await CollectionRequest.collection.insertMany(requestDocs);
  if (paymentDocs.length) await Payment.collection.insertMany(paymentDocs);

  // Recent notifications for the demo customer, operator and admin.
  const notifications: Record<string, unknown>[] = [];
  const cutoff = addDays(today, -10);
  const TITLES: Partial<Record<RequestStatus, [string, string]>> = {
    APPROVED: ['Request approved', 'REQUEST'],
    SCHEDULED: ['Pickup scheduled', 'REQUEST'],
    AWAITING_PAYMENT: ['Waste collected: payment due', 'PAYMENT'],
    PAID: ['Payment received', 'PAYMENT'],
    COMPLETED: ['Recycling completed', 'RECYCLING'],
    REJECTED: ['Request rejected', 'REQUEST'],
  };
  built.forEach(({ request, events }, i) => {
    const plan = plans[i];
    const id = String(request._id);
    for (const event of events) {
      if (event.at < cutoff || event.at > new Date()) continue;
      const title = TITLES[event.status];
      const read = event.at < addDays(today, -2);
      if (title && plan.customer === ayesha) {
        notifications.push({
          user: ayesha._id,
          type: title[1],
          title: title[0],
          message: `${request.requestNo}: ${event.note}.`,
          link: `/dashboard/requests/${id}`,
          isRead: read,
          createdAt: event.at,
          updatedAt: event.at,
        });
      }
      if (
        plan.operator?.email === DEMO_LOGINS.operator.email &&
        ['APPROVED', 'PAID'].includes(event.status)
      ) {
        notifications.push({
          user: plan.operator._id,
          type: event.status === 'PAID' ? 'PAYMENT' : 'REQUEST',
          title:
            event.status === 'PAID' ? 'Paid pickup ready for recycling' : 'New pickup assigned',
          message: `${request.requestNo} for ${plan.customer.name}: ${event.note}.`,
          link: `/operator/requests/${id}`,
          isRead: read,
          createdAt: event.at,
          updatedAt: event.at,
        });
      }
      if (event.status === 'REQUESTED' && plan.status === 'REQUESTED') {
        notifications.push({
          user: admin._id,
          type: 'REQUEST',
          title: 'New pickup request',
          message: `${plan.customer.name} requested pickup ${request.requestNo} in ${plan.customer.area}.`,
          link: `/admin/requests/${id}`,
          isRead: false,
          createdAt: event.at,
          updatedAt: event.at,
        });
      }
    }
  });
  if (notifications.length) await Notification.collection.insertMany(notifications);

  const counts = requestDocs.reduce<Record<string, number>>((acc, r) => {
    acc[String(r.status)] = (acc[String(r.status)] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`Created ${operators.size} operators, ${customers.size} customers`);
  console.log(`Created ${requestDocs.length} requests`, counts);
  console.log(`Created ${paymentDocs.length} demo payments, ${notifications.length} notifications`);
  console.log('Demo logins:');
  for (const [role, login] of Object.entries(DEMO_LOGINS))
    console.log(`  ${role.padEnd(8)} ${login.email} / ${login.password}`);
}

main()
  .catch((error: unknown) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
