/**
 * Starter data for a fresh database. Photos are from Pexels (free licence) and
 * are copied into Cloudinary by the seed script; the app never hotlinks them.
 */
const pexels = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1600`;

export const categories = [
  {
    name: 'Plastic',
    pricePerKg: 20,
    imageUrl: pexels(802221),
    description:
      'Bottles, containers, packaging film and other household plastics. Clean plastic is shredded, washed and melted into pellets for new products.',
    acceptedExamples: [
      'PET water and soft-drink bottles',
      'Shampoo and detergent bottles',
      'Food containers and tubs',
      'Plastic bags and packaging film',
      'Bottle caps and crates',
    ],
  },
  {
    name: 'Paper & Cardboard',
    pricePerKg: 15,
    imageUrl: pexels(2967770),
    description:
      'Newspapers, office paper, books and flattened boxes. Paper is pulped, cleaned and pressed into new paper and packaging, so keep it dry.',
    acceptedExamples: [
      'Newspapers and magazines',
      'Office and printer paper',
      'Cardboard and carton boxes',
      'Notebooks and old books',
      'Paper bags',
    ],
  },
  {
    name: 'Glass',
    pricePerKg: 18,
    imageUrl: pexels(8286621),
    description:
      'Bottles and jars of any colour. Glass can be melted and remade again and again without losing quality.',
    acceptedExamples: [
      'Beverage bottles',
      'Food, jam and pickle jars',
      'Cosmetic and perfume bottles',
      'Unbroken glassware',
    ],
  },
  {
    name: 'Metal',
    pricePerKg: 25,
    imageUrl: pexels(6591436),
    description:
      'Aluminium cans, tins and small household scrap. Recycling metal uses a fraction of the energy needed to make it from ore.',
    acceptedExamples: [
      'Aluminium drink cans',
      'Food tins',
      'Old pots, pans and utensils',
      'Aluminium foil trays',
      'Small iron and steel scrap',
    ],
  },
  {
    name: 'E-Waste',
    pricePerKg: 60,
    imageUrl: pexels(31945005),
    description:
      'Old phones, chargers, computers and small electronics. Handled separately so hazardous parts are removed safely and valuable metals are recovered.',
    acceptedExamples: [
      'Mobile phones and tablets',
      'Chargers, cables and adapters',
      'Laptops and computer parts',
      'Keyboards, mice and routers',
      'Small household electronics',
    ],
  },
  {
    name: 'Organic Waste',
    pricePerKg: 15,
    imageUrl: pexels(5503338),
    description:
      'Kitchen scraps and garden waste, composted into natural fertiliser for farms and gardens.',
    acceptedExamples: [
      'Fruit and vegetable peels',
      'Leftover food (no packaging)',
      'Tea leaves and coffee grounds',
      'Garden leaves and grass cuttings',
      'Eggshells',
    ],
  },
  {
    name: 'Textile',
    pricePerKg: 16,
    imageUrl: pexels(11496275),
    description:
      'Worn-out clothes, fabric offcuts and household linen. Wearable items are reused and the rest is shredded into fibre for insulation and stuffing.',
    acceptedExamples: [
      'Old clothes',
      'Bed sheets and towels',
      'Tailoring offcuts',
      'Curtains and table linen',
      'Fabric bags',
    ],
  },
];

export const areas = [
  { name: 'Dhanmondi', city: 'Dhaka', description: 'Dhanmondi residential area, Road 1 to 32' },
  { name: 'Gulshan', city: 'Dhaka', description: 'Gulshan 1 and Gulshan 2' },
  { name: 'Banani', city: 'Dhaka', description: 'Banani and Banani DOHS' },
  { name: 'Mirpur', city: 'Dhaka', description: 'Mirpur sections 1 to 14' },
  { name: 'Uttara', city: 'Dhaka', description: 'Uttara sectors 1 to 18' },
  { name: 'Mohammadpur', city: 'Dhaka', description: 'Mohammadpur and Lalmatia' },
  { name: 'Bashundhara R/A', city: 'Dhaka', description: 'Bashundhara residential area' },
  { name: 'Agrabad', city: 'Chattogram', description: 'Agrabad commercial and residential area' },
  { name: 'Nasirabad', city: 'Chattogram', description: 'Nasirabad and GEC area' },
  // Not served yet: shows that inactive areas are hidden from customers.
  { name: 'Zindabazar', city: 'Sylhet', description: 'Coming soon', isActive: false },
];

/** Fictional facilities used for the demo. `accepts` lists category names. */
export const recyclingCenters = [
  {
    name: 'GreenLoop Plastic Recovery Hub',
    address: 'Tongi Industrial Area, Gazipur',
    phone: '01711000101',
    accepts: ['Plastic'],
    capacityKg: 50000,
    description: 'Sorting, washing and pelletising of household and commercial plastics.',
  },
  {
    name: 'Kagoj Fibre Paper Recovery',
    address: 'Tejgaon Industrial Area, Dhaka',
    phone: '01711000102',
    accepts: ['Paper & Cardboard', 'Textile'],
    capacityKg: 40000,
    description: 'Paper pulping and textile fibre recovery.',
  },
  {
    name: 'ClearCycle Glass Works',
    address: 'BSCIC Industrial Estate, Narayanganj',
    phone: '01711000103',
    accepts: ['Glass'],
    capacityKg: 30000,
    description: 'Glass cullet crushing and colour sorting for remelting.',
  },
  {
    name: 'Metro Metal Reclaim',
    address: 'Agrabad Access Road, Chattogram',
    area: { name: 'Agrabad', city: 'Chattogram' },
    phone: '01711000104',
    accepts: ['Metal'],
    capacityKg: 60000,
    description: 'Aluminium and ferrous scrap processing.',
  },
  {
    name: 'SafeTech E-Waste Facility',
    address: 'Savar EPZ, Dhaka',
    phone: '01711000105',
    accepts: ['E-Waste'],
    capacityKg: 10000,
    description: 'Safe dismantling of electronics and recovery of valuable metals.',
  },
  {
    name: 'Sobuj Compost Yard',
    address: 'Keraniganj, Dhaka',
    phone: '01711000106',
    accepts: ['Organic Waste'],
    capacityKg: 80000,
    description: 'Windrow composting of kitchen and garden waste.',
  },
];
