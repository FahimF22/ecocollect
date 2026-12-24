/**
 * Seed starter categories, service areas and recycling centers.
 *
 *   npm run seed              # create missing records, update text fields
 *   npm run seed -- --images  # also re-upload every category image
 *
 * Safe to run more than once. Category images are copied from Pexels into
 * Cloudinary the first time only.
 */
import { isCloudinaryConfigured, uploadImageFromUrl } from '../config/cloudinary.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Area, Category, RecyclingCenter } from '../models.js';
import { slugify } from '../utils/slug.js';
import { areas, categories, recyclingCenters } from './data.js';

const reuploadImages = process.argv.includes('--images');

async function seedCategories() {
  for (const { imageUrl, ...data } of categories) {
    const slug = slugify(data.name);
    const existing = await Category.findOne({ slug });

    let image = existing?.image;
    let imagePublicId = existing?.imagePublicId;
    if (!image || reuploadImages) {
      if (!isCloudinaryConfigured) throw new Error('Cloudinary must be configured to seed images');
      const uploaded = await uploadImageFromUrl(imageUrl, 'categories', slug);
      image = uploaded.url;
      imagePublicId = uploaded.publicId;
    }

    if (existing) {
      // Keep prices and the active flag the admin may have changed since.
      existing.set({ description: data.description, acceptedExamples: data.acceptedExamples });
      existing.set({ image, imagePublicId });
      await existing.save();
      console.log(`  ↻ ${data.name}`);
    } else {
      await Category.create({
        ...data,
        slug,
        image,
        imagePublicId,
        priceHistory: [{ price: data.pricePerKg }],
      });
      console.log(`  + ${data.name}`);
    }
  }
}

async function seedAreas() {
  for (const area of areas) {
    const result = await Area.updateOne(
      { name: area.name, city: area.city },
      { $setOnInsert: { isActive: true, ...area } },
      { upsert: true, collation: { locale: 'en', strength: 2 } },
    );
    console.log(`  ${result.upsertedCount ? '+' : '='} ${area.name}, ${area.city}`);
  }
}

async function seedRecyclingCenters() {
  const categoryIds = new Map(
    (await Category.find().select('name').lean()).map((c) => [c.name, c._id]),
  );

  for (const { accepts, area, ...center } of recyclingCenters) {
    const areaDoc = area
      ? await Area.findOne({ name: area.name, city: area.city }).collation({
          locale: 'en',
          strength: 2,
        })
      : null;
    const result = await RecyclingCenter.updateOne(
      { name: center.name },
      {
        $setOnInsert: {
          ...center,
          area: areaDoc?._id ?? null,
          acceptedCategories: accepts.map((name) => categoryIds.get(name)).filter(Boolean),
          isActive: true,
        },
      },
      { upsert: true },
    );
    console.log(`  ${result.upsertedCount ? '+' : '='} ${center.name}`);
  }
}

async function main() {
  await connectDB();
  console.log('Categories');
  await seedCategories();
  console.log('Service areas');
  await seedAreas();
  console.log('Recycling centers');
  await seedRecyclingCenters();
  console.log('Seed complete');
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
