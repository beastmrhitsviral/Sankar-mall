# Security Specification & Payload-First TDD (`Shankar Mall`)

## 1. Data Invariants
1. **Catalog & Deals Write Integrity**: Creating or updating `/custom_products/{productId}`, `/product_overrides/{productId}`, `/site_settings/{settingId}`, `/live_deals/{dealId}`, or soft-deleting legacy `/products/{productId}` requires a valid store manager authorization PIN (`hasValidManagerPin(incoming())`) plus strict schema validation. Direct client deletes remain admin-gated (`isAdmin()`), while manager removal and catalog reset use validated soft-delete (`deleted: true`).
2. **Public Catalog & Deals Read Safety**: `/custom_products`, `/product_overrides`, `/site_settings`, `/live_deals`, and `/products` contain zero PII and are publicly readable so every visitor sees live garment stock, size-wise pricing, store floors, and flash deals immediately.
3. **Path ID & Size Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates `isValidId()` (`^[a-zA-Z0-9_-]{1,128}$`) and strictly bounds every string (`<= maxLength`) and list (`<= 12` or `<= 50`) to prevent 1MB payload or ID poisoning attacks.
4. **Temporal & Structural Integrity**: Every created document binds `createdAt == request.time` and `updatedAt == request.time`. On updates, `id`/`productId`/`slug`/`pickupCode`/`createdAt` are immutable and `updatedAt == request.time`.
5. **Strict Key Allowlists (No Shadow Fields)**: Both `create` (`keys().hasAll(...) && keys().hasOnly(...)`) and `update` (`diff(existing()).affectedKeys().hasOnly(...)`) forbid ghost fields.
6. **Zero-PII Pickup Code Isolation & Terminal State Locking**: `/bookings/{bookingId}` stores anonymous 4-digit Express Pickup Code tokens (`pickupCode`, `customerName`, `branch`, `pickupSlot`, reserved clothing items with chosen size and size-wise price, no phone numbers or personal contact PII). List queries require valid `pickupCode` documents, new reservations must start at `status == 'Pending'`, counter status transitions require `hasValidStaffOrManagerPin(incoming())`, and `'Completed'` bookings are locked against non-admin updates.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Missing or Wrong Manager PIN**: Client attempts `create` or `update` on `/custom_products/custom-1` without matching `managerPin` -> **REJECTED** (`hasValidManagerPin()`).
2. **Unauthenticated Delete Attempt**: Non-admin client attempts `delete` on `/custom_products/custom-1` -> **REJECTED** (`allow delete: if isAdmin()`).
3. **Ghost Shadow Field on Product**: Payload includes extra `{ isAdminOverride: true }` on `/custom_products/custom-2` -> **REJECTED** (`keys().hasOnly(...)`).
4. **Invalid Section Slug**: Payload sets `sectionSlug: "chocolate"` or `"electronics"` -> **REJECTED** (`isValidSectionSlug()`).
5. **Client Timestamp Forgery**: Payload sets `createdAt` to a past timestamp instead of `request.time` -> **REJECTED** (`incoming().createdAt == request.time`).
6. **ID Poisoning Attack**: Document ID contains spaces, slashes, or 200+ characters -> **REJECTED** (`isValidId()`).
7. **Value Poisoning on Stock/Override Update**: Update sends `inStock: "yes"` (string instead of bool) or `price: -50` -> **REJECTED** (`isValidProductOverride()`).
8. **Oversized Image / Description / Sizes Payload**: Product `image` > 250KB, `description` > 600 chars, or `sizes` > 12 entries -> **REJECTED** (`size()` guards).
9. **Immutable Field Mutation**: Update attempts to mutate `createdAt`, `pickupCode`, or `id` -> **REJECTED** (`incoming().createdAt == existing().createdAt` & `affectedKeys().hasOnly(...)`).
10. **Unauthorized Booking Status Tampering**: Unauthenticated client without staff/manager PIN attempts to mark `/bookings/SM-4829` as `Ready` or `Completed` -> **REJECTED** (`hasValidStaffOrManagerPin()`).
11. **Booking State Shortcutting & Terminal Lock Bypass**: Client attempts `create` on `/bookings/SM-4829` with `status: "Completed"`, or updates a `Completed` booking -> **REJECTED**.
12. **Self-Assigned Admin Escalation**: Authenticated user attempts `create` on `/admins/{uid}` -> **REJECTED** (`isAdmin()`).
