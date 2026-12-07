# UAT Validation — Customer Accounts & Notifications

**Build:** Broad Basket 2.0 customer account + notification release  
**Environment:** Node 26, Windows, SQLite, Chromium, viewport 1440×1100 and 390×844  
**Automated suite:** `npm test` — 21/21 passing

## Automated API acceptance

| ID | Scenario | Expected | Result |
| --- | --- | --- | --- |
| API-01 | Storefront bootstrap | Catalogue, 3 categories, QAR settings, approved reviews | Pass |
| API-02 | Signup | Unverified account, six-digit code, no login before verification | Pass |
| API-03 | Email verification | Correct code creates a customer session; duplicate signup rejected | Pass |
| API-04 | Password reset | Reset code rotates password and revokes old sessions | Pass |
| API-05 | Customer login | Verified demo customer receives HttpOnly cookie + CSRF | Pass |
| API-06 | Checkout guard | Unauthenticated checkout returns `401`; signed-in checkout creates order | Pass |
| API-07 | Order ownership | No public email lookup; owner account can read order and timeline | Pass |
| API-08 | Customer notifications | Order-created notification created for owner | Pass |
| API-09 | Admin notification feed | Unread and feed data returned | Pass |
| API-10 | Admin RBAC | Support may read settings but cannot update them | Pass |
| API-11 | Templates | Trigger templates returned; manager update persists | Pass |
| API-12 | Manual notification | Specific recipient receives in-app + queued email | Pass |
| API-13 | Audit | Notification settings/manual-send actions appear in audit log | Pass |
| API-14 | Existing admin operations | CRUD, orders, refunds, returns, reports, CSVs remain green | Pass |
| API-15 | CSRF | Customer and admin mutations rejected without valid token | Pass |
| API-16 | Customer notification preferences | Preferences persist server-side and apply to future events | Pass |
| API-17 | GDPR export | Account JSON export contains profile, orders, preferences, notifications | Pass |
| API-18 | GDPR deletion | Account erasure removes credentials/preferences and anonymises orders | Pass |
| API-19 | Order lifecycle notifications | Admin dispatch generates an `order_shipped` customer notification | Pass |
| API-20 | Support manual-send denial | Support cannot send a manual notification | Pass |
| API-21 | Template/audit regression | Template edits and notification actions remain audited | Pass |

## Browser acceptance

| ID | Scenario | Expected | Result |
| --- | --- | --- | --- |
| UI-01 | Desktop account entry | Header account icon opens `#/account`; badge hidden when signed out | Pass |
| UI-02 | Customer login | Demo credentials sign in and open order dashboard | Pass |
| UI-03 | Order dashboard | Order cards show number, date, status, total, tracking, and item count | Pass |
| UI-04 | Order detail | Timeline, delivery, payment, tracking, and refresh control render | Pass |
| UI-05 | Notifications tab | Unread entries highlighted; mark one/all updates badge | Pass |
| UI-06 | Preferences | Channel toggles save and persist after reload | Pass |
| UI-07 | Profile & security | Profile edits, password form, session revocation, export/delete controls | Pass |
| UI-08 | Sign out | Session ends, header badge clears, sign-in card returns | Pass |
| UI-09 | Mobile account | Account dock item and responsive account/order layout | Pass |
| UI-10 | Checkout gate | Signed-out checkout shows account gate; signed-in checkout is prefilled | Pass |
| UI-11 | Admin bell | Unread badge renders and popover lists recent alerts | Pass |
| UI-12 | Admin notification centre | Feed, triggers, templates, manual send, outbox, mark-all-read | Pass |
| UI-13 | Admin RBAC UI | Support sees feed but not configuration/send buttons | Pass |
| UI-14 | Signup verification | Signup form → demo code → verified signed-in account | Pass |
| UI-15 | Account deletion | Password-confirmed deletion returns to sign-in screen | Pass |
| UI-16 | Admin template/compose modals | Template editor and manual-send modal open and submit | Pass |
| UI-17 | Regression | Storefront, product, basket, checkout, admin dashboard all load without console errors | Pass |

## Accessibility / resilience checks

| ID | Check | Result |
| --- | --- | --- |
| A11Y-01 | All form fields have visible labels | Pass |
| A11Y-02 | Notification unread state is conveyed by text/actions, not colour alone | Pass |
| A11Y-03 | Focus states on buttons/inputs | Pass |
| A11Y-04 | Reduced-motion preference disables decorative animation | Pass |
| A11Y-05 | No horizontal overflow at 390 px | Pass |

## Known demo limitations

- Email delivery requires `RESEND_API_KEY` + `MAIL_FROM`. Without them, emails are queued in the admin outbox and local verification/reset codes are previewed in the UI.
- Card payments are simulated.
- A production deployment should add verified email-change flow, staff MFA, and a documented retention schedule.

## Sign-off

- Functional owner: Broad Basket
- Automated tests: 21/21 pass
- Browser checks: 17/17 pass
- Security controls: documented in [SECURITY.md](SECURITY.md)
- API reference: [API.md](API.md)
