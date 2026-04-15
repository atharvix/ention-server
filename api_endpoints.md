# API Endpoints List

Below is a consolidated list of the API routes implemented in the system. When running the server, you can view the fully interactive Swagger Interface at `http://localhost:3000/api-docs`.

## Auth Module (`/api/v1/auth`)
- `POST /register` - Register a new user
- `POST /login` - Login and get JWT + HttpOnly refresh token
- `POST /refresh` - Refresh access token
- `POST /logout` - Revoke tokens and logout
- `POST /forgot-password` - Request password reset OTP/link
- `POST /reset-password` - Set new password using token
- `GET /me` - Get current user profile (Auth Required)

## Users & Addresses (`/api/v1/users`)
- `GET /profile` - Get user profile
- `PATCH /profile` - Update user profile
- `POST /profile/change-password` - Update password
- `GET /addresses` - List user's addresses
- `POST /addresses` - Add new address
- `PATCH /addresses/:addressId` - Update address
- `DELETE /addresses/:addressId` - Remove address
- `PATCH /addresses/:addressId/default` - Set address as default
**Admin Only:**
- `GET /` - List all users (Paginated, Searchable)
- `GET /:id` - Get user details
- `PATCH /:id/status` - Update user status
- `PATCH /:id/deactivate` - Deactivate user
- `DELETE /:id` - Hard delete (Super Admin)

## Categories (`/api/v1/categories`)
- `GET /` - List categories (supports hierarchical tree)
- `GET /:id` - Get category by ID
**Admin Only:**
- `POST /` - Create category
- `PATCH /:id` - Update category
- `DELETE /:id` - Delete category

## Products & Variants (`/api/v1/products`)
- `GET /` - List products (Filter by category, search, min/max price, sort)
- `GET /slug/:slug` - Get product details by slug
- `GET /:id` - Get product details by ID
**Admin Only:**
- `POST /` - Add new product
- `PATCH /:id` - Update product
- `DELETE /:id` - Soft-delete product
- `POST /:id/variants` - Add variant to product
- `PATCH /:id/variants/:variantId` - Update product variant
- `DELETE /:id/variants/:variantId` - Delete product variant

## Inventory (`/api/v1/inventory`)
**Admin Only:**
- `GET /low-stock` - Get low stock alerts
- `GET /:productId` - Get stock info for product/variant
- `PATCH /:productId` - Manual stock adjustment/override

## Cart (`/api/v1/cart`)
- `GET /` - Get user's cart
- `POST /items` - Add item to cart (with stock validation)
- `PATCH /items/:itemId` - Update cart item quantity
- `DELETE /items/:itemId` - Remove item from cart
- `DELETE /` - Clear whole cart

## Orders (`/api/v1/orders`)
- `POST /` - Checkout flow: convert cart to order, process coupon, tax, shipping, and deduct reserved stock
- `GET /` - Get user's order history
- `GET /:id` - Get robust order invoice, items, shipment details
- `POST /:id/cancel` - Cancel placed order & release stock
- `POST /:id/reorder` - Re-add order items to cart
**Admin Only:**
- `GET /admin/all` - Central list of all system orders
- `GET /admin/:id` - Get full order data
- `PATCH /admin/:id/status` - Update order lifecycle status (placed -> shipped -> delivered, handling final stock deduction/release)

## Payments (`/api/v1/payments`)
- `POST /initiate` - Initialize Razorpay transaction for an order
- `POST /verify` - Webhook verification of signature & update status to PAID
**Admin Only:**
- `POST /admin/refund` - Initialize return/refund transaction

## Shipping (`/api/v1/shipping`)
**Admin Only:**
- `POST /admin/shipments` - Create shipment details with tracking number
- `POST /admin/shipments/:id/tracking` - Insert new tracking milestone update event

## Coupons (`/api/v1/coupons`)
**Admin Only:**
- `GET /` - Get active coupons
- `POST /` - Create a new discount coupon (flat/percentage)

## Reviews (`/api/v1/reviews`)
- `POST /` - Submit a product review (verifies prior purchase)
**Admin Only:**
- `PATCH /admin/:id/status` - Moderation queue (Approve/Reject review)

## CRM / Support Tickets (`/api/v1/support`)
- `POST /` - Create a helpdesk ticket (optionally linked to order)
- `GET /` - Get user's submitted tickets
- `POST /:id/comments` - Post reply to ticket
**Admin Only:**
- `GET /admin/all` - List Support Tickets
- `PATCH /admin/:id/status` - Update ticket stage (OPEN, IN_PROGRESS, RESOLVED)
- `POST /admin/:id/comments` - Reply to customer directly via ticket (with internal comment options)

## Analytics & Dashboard (`/api/v1/analytics`)
**Admin Only:**
- `GET /dashboard` - Return fast summary of users, low inventory items, total revenue, gross product quantities.
