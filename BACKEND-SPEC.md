# بشري ماركت — requirements for the backend step

Status: waiting on the Supabase Project URL and anon key. Nothing in this file is built yet.

## 1. Shared data (the reason for the backend)

- One source of truth for products, orders, order_items, drivers, settings. No per-device storage.
- Customer creates an order on their phone; the supervisor's phone sees it; the driver's phone sees it once assigned.
- Access rules: a customer may insert an order and read only that order (by its code); only the supervisor may change products, settings and drivers; a driver may read and update only orders assigned to him.

## 2. Supervisor sees a new order without keeping the screen open

- On open: fetch all open orders, so anything that arrived while the app was closed is there immediately.
- While open: realtime subscription on orders; poll every 20s as a fallback.
- Driver screen: same pattern for his assigned orders, and his status changes (accepted / on the way / delivered) write to the shared order row so the supervisor sees them.

## 3. No default access code (in force from the backend step)

- No factory code ships in the app. 1234 and 1111 currently in the build are placeholders and must never be presented to the client as his code.
- Supervisor, first open: the app asks him to set his own 4-digit code before he reaches the panel.
- Driver: the supervisor creates the driver and sets an initial code; on the driver's first login the app forces him to change it to his own before he sees orders.
- Codes are stored hashed, never in plain text, and never readable back from the app.

## 4. Code rules

Rejected at set time:

- the same code as the other party's (supervisor vs driver, and driver vs driver)
- four identical digits (0000, 1111, ... 9999)
- 1234, 4321 and any straight run in either direction (0123, 2345, 6789, 9876 ...)
- the shop's phone number digits or a run of them
- anything that is a plausible year (19xx, 20xx)

Also: limit failed attempts (5 tries, then a short cooldown) and log the attempt time.

## 5. Last login per driver

- Each driver row carries last_login_at, written on a successful login.
- The supervisor's drivers tab shows it next to each driver ("آخر دخول") so he can see who is actually working.
- Same field for the supervisor's own account, shown in the store tab.

## 6. Forgotten code — decided by the user (17 Dec, 11:43 PM)

- When the supervisor sets his code, the app shows him a 12-character recovery code exactly once, and tells him to photograph or save it. That code is the way back in: enter it, then set a new code immediately, and a fresh recovery code is issued.
- No security question. Nothing weaker.
- Kept as a last resort: a manual reset from the Supabase dashboard, which only we can do.
- Same recovery code treatment for a driver is not needed: the supervisor can always issue a new temporary code for him from the drivers tab.

## 6b. Built now, in the local build (before the backend)

Done and verified on the published link (commit pending at time of writing):

- No default code exists anywhere in the app. The supervisor's first open lands on «حدد كود المشرف»; he cannot reach the panel without setting one.
- 12-character recovery code shown once at set time, with copy button, then the recovery screen in login.
- Driver: the supervisor issues a temporary code (or picks one when adding him); the driver's first login lands on «حدد كودك» and he cannot see orders until he changes it.
- Weak-code rules enforced: four identical digits, 1234/4321, straight runs, the shop's phone digits, year-shaped codes, and any code already used by the supervisor or another driver.
- Codes are stored as a hash, not as plain text, and are never displayed back. (The backend step will replace this with a proper per-row hash.)
- Store tab no longer contains a plaintext code field; it shows whether a code is set and offers «تغيير كودي».

## 7. What stays as is

- Catalogue: 194 real Carrefour products, prices read 17 Dec 2026, each row carrying its source URL and read date.
- WhatsApp handoff stays as a fallback button, not the main path.
- Customer still has no account: name, phone and address at checkout only.

## 8. Reports tab (user requirement, 18 Dec)

A «التقارير» tab in the supervisor panel. Every number comes from real orders only; nothing estimated. If there is not enough data, the screen says «مش كفاية داتا» instead of showing a misleading zero.

- Today: orders, sales, average ticket.
- This month vs last month: orders and sales.
- Top 10 items ordered in 30 days, by quantity and value.
- Items with no movement in 30 days.
- Per driver in 30 days: delivered count, cancelled count, average minutes from accept to deliver.
- Orders per hour of day (peak hours) in 30 days.

Layout: numbers readable on a phone in one glance, no long tables. Minimum data rule: a block shows a figure only when it rests on at least 5 orders (per block), otherwise «مش كفاية داتا».

Computing: server side, never in the UI. `supervisor_report(token)` in schema.sql returns the whole payload as JSON; when orders grow, split it into materialised views refreshed nightly and keep the function as the reader.

## 9. Ease of use is the product (user's words: «طفرة في سهولة البيع والشراء»)

Rules that govern every screen:

- Customer: fewest taps from opening to order. No signup, no extra step, cash on delivery. Departments and search on the first screen, cart always visible.
- «اطلب تاني»: the last order becomes a cart in one tap. Stored on the device without the address. This is the most important feature: a grocery buyer repeats the same basket weekly.
- Supervisor: a new order arrives with an alert, sound and vibration while the page is open; assignment in one tap.
- Driver: accept in one tap, deliver in one tap, and a button that opens Google Maps on the customer's address.

Measured, not felt: taps counted per path (customer open→order, supervisor order→assigned, driver accept→delivered). Any path over 3 taps gets shortened. The numbers go in the report.
