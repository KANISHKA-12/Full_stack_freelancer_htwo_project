require('dotenv').config();
const { prisma } = require('./src/lib/prisma');

async function seedTallyOnCloud() {
  
  try {
    console.log('🌱 Seeding Tally On Cloud data...');

    // 1. Create or find "Cloud Services" category
    let cloudCategory = await prisma.category.findFirst({
      where: { name: 'Cloud Services' }
    });

    if (!cloudCategory) {
      cloudCategory = await prisma.category.create({
        data: {
          name: 'Cloud Services',
          description: 'Cloud-based services and solutions'
        }
      });
      console.log('✅ Created Cloud Services category');
    } else {
      console.log('✅ Found existing Cloud Services category');
    }

    // 2. Create or find "Tally On Cloud" category type
    let tallyCloudType = await prisma.categoryType.findFirst({
      where: { 
        name: 'Tally On Cloud',
        categoryId: cloudCategory.id 
      }
    });

    if (!tallyCloudType) {
      tallyCloudType = await prisma.categoryType.create({
        data: {
          name: 'Tally On Cloud',
          categoryId: cloudCategory.id
        }
      });
      console.log('✅ Created Tally On Cloud category type');
    } else {
      console.log('✅ Found existing Tally On Cloud category type');
    }

    // 3. Get or create admin user as owner
    let adminUser = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });

    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: 'admin@htwo.com',
          password: 'hashedpassword',
          firstname: 'Admin',
          role: 'ADMIN'
        }
      });
      console.log('✅ Created admin user');
    }

    console.log('🎉 Tally On Cloud seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding Tally On Cloud data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedTallyOnCloud();