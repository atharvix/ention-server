const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../common/utils/bcrypt.util');
const prisma = new PrismaClient();

async function main() {
  console.log('Starting DB seed...');

  // 1. Roles
  const roles = [
    { name: 'super_admin', description: 'Super Administrator', isSystem: true },
    { name: 'admin', description: 'Store Administrator', isSystem: true },
    { name: 'buyer', description: 'Regular Customer', isSystem: true },
    { name: 'student', description: 'Student Account', isSystem: true },
    { name: 'sales', description: 'Sales Representative', isSystem: true },
    { name: 'support', description: 'Support Agent', isSystem: true },
    { name: 'service_provider', description: 'Service Provider', isSystem: true },
  ];

  for (const roleData of roles) {
    await prisma.role.upsert({
      where: { name: roleData.name },
      update: {},
      create: roleData,
    });
  }
  console.log('Roles seeded.');

  // 2. Admin User
  const adminRole = await prisma.role.findUnique({ where: { name: 'super_admin' } });
  const adminEmail = 'admin@entb.com';
  
  if (adminRole) {
    const passwordHash = await hashPassword('Admin@123');
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        email: adminEmail,
        passwordHash,
        firstName: 'Super',
        lastName: 'Admin',
        roleId: adminRole.id,
        status: 'ACTIVE',
        isEmailVerified: true,
      },
    });
    console.log('Admin user seeded (admin@entb.com / Admin@123).');
  }

  // 3. Categories
  const cat = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {},
    create: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Gadgets and Electronics',
    }
  });
  console.log('Categories seeded.');

  // 4. Products
  const prod = await prisma.product.upsert({
    where: { slug: 'sample-iphone' },
    update: {},
    create: {
      name: 'Sample iPhone',
      slug: 'sample-iphone',
      sku: 'IPH-001',
      description: 'A great phone',
      categoryId: cat.id,
      basePrice: 999.99,
      isActive: true,
    }
  });

  await prisma.inventory.upsert({
    where: { productId: prod.id },
    update: {},
    create: {
      productId: prod.id,
      quantity: 50,
    }
  });
  console.log('Products seeded.');

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
