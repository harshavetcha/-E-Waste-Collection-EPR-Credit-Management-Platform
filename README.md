# ReCircuit: E-Waste Collection & EPR Credit Management Platform
**🔗 Live demo:** https://ewaste-epr-platform.vercel.app/

A Next.js (React) web app that connects **citizens**, **authorized collection centers**, **recyclers** and **producer organizations**. Administrators keep **auditable recycling and EPR (Extended Producer Responsibility) records**.

> Demo build: there is no database. All data lives in the browser (localStorage), and it starts with realistic seed data. Use the ↺ button in the navbar to reset it.

## Run it

```bash
npm install
npm run dev        # open http://localhost:3000
```

Production build: `npm run build && npm start`

Needs Node.js 20 or newer.

## Roles & features

| Role | What they can do |
|---|---|
| **Citizen** | Request a doorstep pickup (items, photos, address, date/slot, center), track it step by step, earn **10 points per verified kg**, redeem rewards, see estimated CO₂ avoided |
| **Collection Partner** | Accept new requests at their centers, mark picked up (field weight), enter **verified weight per item** on a calibrated scale, dispatch to a recycler with a **transport manifest** |
| **Recycler** | Receive consignments, enter received weight (a difference over **±5%** is flagged to the admin), confirm recycling. This **generates EPR credit lots** (1 credit = 1 kg). Export a processing report |
| **Organization (Producer)** | See EPR targets vs achieved per category, request credits, download **printable certificates** that trace back to individual pickups |
| **Admin** | Dashboard with charts, filter and export all requests, approve or reject credit requests (FIFO allocation from lots), resolve weight mismatches, **hash-chained audit log** with an integrity check |

Extras: Leaflet/OpenStreetMap centers map, in-app notifications (bell icon), CSV exports, Print/Save as PDF, mobile-friendly navbar.

## 5-minute demo script (for the viva/presentation)

1. **Log in → Ravi Kumar (Citizen)** → *Request Pickup* → add a TV + a phone → submit.
2. **Switch account → GreenPick Collections** → open the request → *Accept* → *Mark picked up* → *Save verified weight* → *Dispatch*.
3. **Switch → EcoCycle Recyclers** → open it → *Confirm receipt & recycling*. Credit lots appear.
4. **Switch → TechNova Electronics** → request 10 kg of Consumer Electronics credits.
5. **Switch → Platform Admin** → *EPR Credits* → *Approve & issue certificate* → open the certificate → *Print / Save as PDF*.
6. **Audit Log** → *Verify chain integrity* (passes) → click *Demo: simulate someone editing a record* → verify again. Tampering is detected.
7. Back as Ravi → *Rewards*: the points were added.

## Folder structure

```
app/                          ← pages (Next.js App Router)
  page.js                     landing page
  login/page.js               demo account picker
  citizen/page.js             citizen dashboard
  citizen/new/page.js         new pickup request form
  citizen/rewards/page.js     points & redemption
  partner/page.js             collection partner queue
  recycler/page.js            recycler consignments
  organization/page.js        producer EPR compliance
  admin/page.js               admin dashboard + charts
  admin/requests/page.js      all requests, filters, CSV
  admin/credits/page.js       credit pool, approvals, ledger
  admin/audit/page.js         hash-chained audit log
  requests/[id]/page.js       request detail (role-based actions)
  certificate/[id]/page.js    printable EPR certificate
  centers/page.js             map of collection centers
components/
  Navbar.js, ui.js, RequestTable.js, CentersMap.js
lib/
  constants.js   categories, item types, statuses, rewards
  engine.js      ALL business rules (the "backend")
  seed.js        demo users, centers, generated history
  store.js       React Context + localStorage persistence
  utils.js       formatting, ids, hash, CSV, image compression
```

## How it works

**Request lifecycle**

`REQUESTED → ASSIGNED → PICKED_UP → VERIFIED → DISPATCHED → RECYCLED` (or `CANCELLED`)

Every transition is a function in `lib/engine.js`. Each function checks the user's role and the current status, updates the data, writes an audit entry and sends notifications.

**EPR credits.** When a recycler confirms processing, one credit lot is created per category. Its size is the *lower* of the verified and received weight, which keeps the numbers conservative. When the admin approves an organization's request, credits are taken from the oldest lots first (FIFO), and a certificate lists exactly which lots and pickups they came from.

**Audit log.** Each entry stores the hash of the previous entry, like a mini blockchain. If any old record is edited, its hash no longer matches and every later link breaks. `verifyAuditChain()` finds the first broken entry. The demo uses a small hash function (cyrb53). A real system should use SHA-256.

**Categories** are simplified versions of the EEE categories in India's E-Waste (Management) Rules, 2022: ITEW, CEEW, LEEE, SEEE, TOOL.

## Next steps (to make it production-ready)

1. Add a database (PostgreSQL + Prisma, or MongoDB). Move each function in `lib/engine.js` into an API route in `app/api/...`. The logic stays the same.
2. Add real authentication (NextAuth/Auth.js) with role-based middleware.
3. Store photos in cloud storage (S3/Cloudinary) instead of the browser.
4. Send email/SMS notifications (Resend, Twilio).
5. Generate server-side PDF certificates with a QR code that links to a public verify page.
6. Deploy on Vercel.
