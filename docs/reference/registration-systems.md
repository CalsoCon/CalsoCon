# Registration system reference

This document records the public research used to shape CalsoCon. It is a feature benchmark, not a source of code to copy.

## Graze Registration Systems

Public evidence:

- [Graze Registration Frontend](https://github.com/daforester/graze-registration-frontend-public)
- [Graze Docker](https://github.com/daforester/graze-docker)

Observed capabilities:

- Vue, Vuetify, Vite, JavaScript, HTML, and CSS in the public frontend build
- Authentication through email and Telegram
- Convention, organisation, user, group, role, and permission administration
- Dynamic forms and multi-registration
- Registrations, badges, check-in, and camera views
- Stripe, Square, and SumUp payment integrations
- Dealer, accommodation, email template, report, Excel export, log, and data management views

Limitations:

- The public repository contains frontend build output rather than complete source code
- Backend architecture and database implementation cannot be verified from the public material

## ConCat

Public evidence:

- [ConCat](https://concat.app/)
- [Registration API](https://concat.app/docs/api/endpoints/v0/registration)
- [Cashier UI](https://concat.app/docs/guides/registration/cashier)
- [Badge Designer](https://concat.app/docs/guides/registration/badge_designer)

Observed capabilities:

- Attendee registration and attendance tiers
- Event store, add-ons, vouchers, and discounts
- Staff and volunteer management
- Vendor and hotel management
- Badge designer with JSON layouts
- Cashier UI with QR, NFC, ID scanning, check-in, payment, and badge printing
- Badge reprint reasons and audit history
- Scoped registration API
- Stripe Connect payments

Limitations:

- Backend architecture and database implementation are not public

## CalsoCon requirements

1. Multi-convention isolation
2. Configurable registration forms and attendance tiers
3. Transactional registrations and orders
4. Payment provider abstraction
5. Badge designs and onsite check-in
6. Vendor and volunteer workflows
7. Audit logs and reporting
8. MySQL reporting or legacy integration without coupling it to the PostgreSQL transactional core

## Implementation boundary

Go check-in and Rust/WASM badge engines are separate services. Houdini CSS is used in the marketing hero. Blood, Rattle, and Haskell remain experimental tracks and should not become production dependencies without a specific requirement and verification.
