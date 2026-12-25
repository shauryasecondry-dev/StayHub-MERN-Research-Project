# Version A Unoptimized

This folder contains one runnable StayHub configuration.

For project overview, setup instructions, technology details, and deployment notes, see the [main repository README](../README.md).

## Run locally

```bash
npm ci
```

Copy `.env.example` to `.env`, set your own MongoDB connection string and JWT secret, then start the app:

```bash
npm run dev:server
npm run dev
```

For a production-style local run:

```bash
npm run build
npm start
```

Never commit `.env` files or real credentials.
