# EntB E-commerce & CRM Backend

A complete production-ready backend for a single-vendor e-commerce + CRM platform.

## Features
- Clean architecture, modular design
- PostgreSQL over Prisma ORM
- Redis Cache & Session state
- Full RBAC (Role Based Access Control)
- Authentication (JWT, OTP placeholder, bcrypt)
- Catalog & Inventory Management
- Cart & Orders checkout flow
- Support Tickets & CRM
- Reviews & Coupons
- Multer File Uploads & Nodemailer Email Service

## Requirements
- Node.js >= 18
- PostgreSQL
- Redis
- Docker (optional)

## Setup Locally

1. **Install dependencies:**
   \`\`\`bash
   npm install
   \`\`\`

2. **Environment Variables:**
   Copy `.env.example` to `.env` and adjust the values.
   \`\`\`bash
   cp .env.example .env
   \`\`\`

3. **Database Setup:**
   Run Prisma migrations to construct the database schema.
   \`\`\`bash
   npm run prisma:generate
   npm run prisma:migrate
   \`\`\`

4. **Seed Database:**
   Seeds base roles, admin user, and sample categories/products.
   \`\`\`bash
   npm run prisma:seed
   \`\`\`

5. **Start Dev Server:**
   \`\`\`bash
   npm run dev
   \`\`\`

## Docker Setup
\`\`\`bash
docker-compose up -d --build
\`\`\`

## API Documentation
Swagger is available in dev mode at:
`http://localhost:3000/api-docs`

Test the healthcheck at:
`http://localhost:3000/health`
