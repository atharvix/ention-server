const { PrismaClient } = require('@prisma/client');

// Initialize Prisma Client
const prisma = new PrismaClient();

const connectDB = async () => {
  try {
    console.log('Connecting to PostgreSQL via Prisma...');
    // Prisma connects automatically on the first query, 
    // but we can verify the connection here
    await prisma.$connect();
    console.log('PostgreSQL connected successfully');
  } catch (err) {
    console.error('PostgreSQL connection error:', err);
    process.exit(1); 
  }
};

module.exports = { connectDB, prisma };