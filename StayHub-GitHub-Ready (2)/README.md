# StayHub — MERN Accommodation Listing Application

StayHub is a full-stack accommodation-listing web application built with MongoDB, Express.js, React and Node.js.

Users can register and sign in, browse accommodation listings, search and filter listings, view details, create and manage their own listings, and write reviews.

This repository contains two runnable configurations of the same application source:

- `version-a-unoptimized/` — baseline configuration.
- `version-b-optimized/` — configuration with the performance features enabled by default.

The two folders share the same application implementation and API contract; they are configuration variants, not independently developed products.

## Features

- User registration and JWT-based authentication
- Browse accommodation listings and view details
- Search and category/price filtering
- Create, edit and delete owned listings
- Add and view reviews
- MongoDB persistence with Mongoose
- Configurable pagination, server-side search, debounced search, response compression, ETag/cache handling and lazy-loaded listing images
- Optional Cloudinary integration for image uploads (requires credentials)

## Technology

- Frontend: React 18, React Router, Vite
- Backend: Node.js, Express 4
- Database: MongoDB, Mongoose
- Authentication: JSON Web Tokens and bcryptjs
- Optional image service: Cloudinary

## Repository layout

```text
StayHub-MERN-Project/
├── version-a-unoptimized/
│   ├── frontend/
│   ├── backend/
│   ├── package.json
│   └── .env.example
├── version-b-optimized/
│   ├── frontend/
│   ├── backend/
│   ├── package.json
│   └── .env.example
├── README.md
└── .gitignore
```

## Run locally

Use Node.js 18 or later and a local MongoDB instance or MongoDB Atlas database.

Choose one version and open a terminal in that folder. For example:

```bash
cd version-b-optimized
npm ci
```

Copy `.env.example` to `.env` and set your own values:

- `MONGO_URL` — MongoDB connection string
- `JWT_SECRET` — a random secret of at least 24 characters
- `PORT` — optional; defaults to 3003
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — optional, only if enabling image uploads

Never commit `.env` or real credentials.

Start the backend and frontend development servers in separate terminals:

```bash
npm run dev:server
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

To build and run the production-style app locally:

```bash
npm run build
npm start
```

The Express server serves the built React application and API from the same service.

## Deployment

The simplest initial deployment is a single Render web service using `version-b-optimized` as the service root directory:

- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Set `MONGO_URL` to a MongoDB Atlas connection string.
- Set `JWT_SECRET` to a newly generated random secret (at least 24 characters).
- Set `PORT` only if required by the host; Render supplies it automatically.

Do not run the seed command against a production database unless you intentionally want to replace its listings collection. The seed script is destructive to the listings collection.

This app's Express server already serves the built frontend, so a single Render deployment avoids needing separate frontend/backend CORS configuration. A separate Vercel frontend deployment would require additional API URL and cross-origin configuration.

## Notes and limitations

- This is an academic/demo prototype, not a production booking or payment platform.
- Reservations, availability calendars and payment processing are not implemented.
- Cloudinary upload requires configuration and has not been confirmed in the final project verification.
- The application has not been security-cleared for production use. Review and update dependencies, run a fresh security audit, and test before exposing a live deployment.
- No research manuscript or research findings are included in this repository.

## License

No open-source license has been added. Unless a license is added, others do not automatically receive permission to reuse, modify or distribute this code.
