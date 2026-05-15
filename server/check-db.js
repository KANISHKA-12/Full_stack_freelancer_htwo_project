const { PrismaClient } = require('@prisma/client');

async function checkData() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Categories:');
    const categories = await prisma.category.findMany();
    console.log(categories);
    
    console.log('\nCategory Types:');
    const categoryTypes = await prisma.categoryType.findMany({ 
      include: { category: true } 
    });
    console.log(categoryTypes);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();