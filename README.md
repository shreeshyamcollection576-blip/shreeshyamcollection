# Shree Shyam Collection

Full-stack ladies' ethnic couture e-commerce platform with a decoupled **Next.js 16** frontend (`client/`) and **Node.js + Express + Prisma + Neon PostgreSQL** backend (`server/`).

## Architecture

- **`client/`** — Next.js 16 (App Router, TypeScript, Tailwind CSS) storefront, customer account, and admin dashboard UI running on `http://localhost:3000`.
- **`server/`** — Express.js + TypeScript REST API, Prisma 7 ORM, Neon PostgreSQL, SMS OTP, Google OAuth 2.0, single-session Admin auth, Cloudinary & Razorpay integrations running on `http://localhost:5000`.

## Quick Start

```bash
# Install dependencies (root, client, server)
npm install
npm --prefix client install
npm --prefix server install

# Generate Prisma Client in server/
npm run db:generate

# Start both Express Server (5000) & Next.js Client (3000)
npm run dev
```

## Endpoints & URLs

- Storefront: `http://localhost:3000`
- Customer Login: `http://localhost:3000/login`
- Admin Login: `http://localhost:3000/admin/login`
- Express API Health: `http://localhost:5000/api/health`
