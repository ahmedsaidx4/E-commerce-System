# E-Shop

E-Shop is a full-stack e-commerce project with an Arabic, right-to-left storefront built with React and Vite, and a REST API built with Node.js, Express, and MongoDB.

## Features

- Product catalog with search, category and price filters, product details, and image galleries.
- User registration, login, email verification, profile and avatar editing, password changes, cart, checkout, and order history.
- A separate admin area for managing products, categories, orders, and users.
- Product image uploads hosted by ImageKit.
- API documentation through Swagger UI.

## Project layout

```text
E-commerce-System/
├── backend/    # Express API, MongoDB models, API tests, and environment example
└── frontend/   # React + Vite storefront and frontend tests
```

See [frontend/README.md](frontend/README.md) for frontend details.

## Requirements

- Node.js and npm versions compatible with the packages in both projects.
- A reachable MongoDB database. Checkout and order cancellation use transactions, so the database must support transactions (MongoDB Atlas does).
- Mail account settings for email verification and password reset.
- ImageKit API keys for product image uploads from the admin area.

## Local setup

### 1. Configure the backend

From the repository root, copy the example environment file:

```powershell
Copy-Item backend/src/config/.env.example backend/src/config/.env
```

On macOS or Linux:

```bash
cp backend/src/config/.env.example backend/src/config/.env
```

Set `MONGO_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, and the mail settings in `backend/src/config/.env`. For local development, `CLIENT_URL` should include `http://localhost:5173`. Set `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` to enable product image uploads. Keep real values in this ignored `.env` file; do not commit them.

Install and start the API:

```bash
cd backend
npm install
npm run run:dev
```

The API starts on `http://localhost:3000` by default.

### 2. Configure and start the frontend

Open a second terminal from the repository root:

```powershell
Copy-Item frontend/.env.example frontend/.env.local
cd frontend
npm ci
npm run dev
```

On macOS or Linux, use `cp frontend/.env.example frontend/.env.local` instead. The frontend uses `VITE_API_URL` from that file; the example points to `http://localhost:3000/api/v1`.

Open `http://localhost:5173` in a browser. To use admin features, sign in with an account whose backend role is `Admin`.

## API documentation

With the backend running:

- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Health check: `http://localhost:3000/api/v1/health`

## Verification

Run backend tests from `backend/`:

```bash
npm test
```

Run frontend tests, lint, and production build from `frontend/`:

```bash
npm test
npm run lint
npm run build
```

## Account and order behavior

New accounts can sign in before verifying their email. Email verification is required before placing an order. The storefront provides an in-app verification page and a way to request another verification email.

## Security notes

- Real environment files and locally uploaded avatars are excluded from Git.
- The ImageKit private key belongs only in the backend environment file.
- Use a separate development database when testing account, stock, and order flows.
