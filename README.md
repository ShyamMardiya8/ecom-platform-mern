# E-com Platform (Simple MERN Project)

A beginner-friendly single-vendor e-commerce project based on the uploaded project report:
- Frontend: React, HTML, CSS, JavaScript
- Backend: Node.js, Express.js, REST API
- Database: MongoDB with Mongoose
- Authentication: JWT and bcrypt
- Customer features: register/login, browse/search products, cart, checkout, order history
- Admin features: add/delete products and update order status

> Online payment gateway is intentionally not included, matching the report's stated project scope. Checkout creates an order without taking payment.

## Requirements
Install Node.js (LTS) and use MongoDB locally or MongoDB Atlas.

## 1. Start the backend
```bash
cd server
npm install
```
Create `server/.env` (copy `.env.example`) and set your MongoDB connection string and a long random JWT secret.

```bash
npm run dev
```
Backend runs at `http://localhost:5000`.

## 2. Start the frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## 3. Create an admin account
First register normally in the website. In MongoDB, open the `users` collection and change that account's `role` field from `customer` to `admin`. Log out and log in again. The Admin panel will appear.

## Main API routes
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/products`
- `POST /api/products` (admin)
- `DELETE /api/products/:id` (admin)
- `GET /api/cart`
- `POST /api/cart/items`
- `DELETE /api/cart/items/:productId`
- `POST /api/orders`
- `GET /api/orders/my`
- `GET /api/orders` (admin)
- `PUT /api/orders/:id/status` (admin)

## Project structure
```text
ecom-platform-mern/
  client/   React user interface
  server/   Express API and MongoDB models
```

This is a learning/demo project. Before public production use, add stronger validation, rate limiting, secure deployment settings, image upload storage, email verification/password recovery, and a payment provider if required.
