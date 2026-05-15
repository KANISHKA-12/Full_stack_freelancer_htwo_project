const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    console.log('Creating admin...');
    const hashedPassword = await bcrypt.hash('Manish', 10);
    console.log('Password hashed');

    const admin = await prisma.user.create({
      data: {
        email: 'amarjeetchoudhary647@gmail.com',
        password: hashedPassword,
        role: 'ADMIN'
      }
    });

    console.log('Admin created:', admin);
  } catch (error) {
    console.error('Error creating admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();