# Product Requirements Document
## Radio Talent Marketplace — V1
**Project Codename:** RadioMatch  
**Builder:** Antigravity (Google AI IDE)  
**Stack:** React + Vite, Firebase Auth, Firestore, Firebase Storage, Firebase Cloud Functions, Tailwind CSS, Resend (email), Firebase Hosting  
**Version:** 1.0  
**Status:** Pre-build

---

## 1. Overview

RadioMatch is a free, community-driven web platform connecting radio DJs seeking opportunities with radio stations looking for voice talent. The platform allows both parties to create profiles, browse each other, and post/manage opportunities — without ever exposing personal contact information publicly.

This is a V1 MVP focused on core functionality, clean design, and a monetization-ready ad slot architecture.

---

## 2. Users & Account Types

There are two user types, selected at registration:

| Type | Description |
|---|---|
| **DJ** | On-air talent, voice actors, imaging artists, voice trackers looking for work |
| **Radio Station** | Stations, networks, or production companies posting opportunities |

Both types share the same authentication system. Account type is stored in the Firestore `users` collection at registration and drives all conditional UI rendering throughout the app.

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Authentication | Firebase Auth (email/password + Google OAuth) |
| Database | Firestore |
| File Storage | Firebase Storage |
| Backend Logic | Firebase Cloud Functions (Node.js) |
| Email Delivery | Resend (free tier: 3,000 emails/month) |
| Hosting | Firebase Hosting |
| Analytics | Google Analytics 4 |
| Ads | Google AdSense |

---

## 4. Firestore Data Model

### Collection: `users`
```
{
  uid: string,
  email: string,
  accountType: "dj" | "station",
  displayName: string,
  createdAt: timestamp,
  profileComplete: boolean
}
```

### Collection: `djProfiles`
```
{
  uid: string (matches auth uid),
  name: string,
  photo: string (Storage URL),
  bio: string,
  markets: string[],
  formats: string[],
  demoUrl: string (external link - SoundCloud, Dropbox, etc.),
  availability: "available" | "open" | "not-looking",
  contactEmail: string (never displayed publicly),
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Collection: `stationProfiles`
```
{
  uid: string (matches auth uid),
  stationName: string,
  callLetters: string,
  logo: string (Storage URL),
  market: string,
  format: string,
  about: string,
  websiteContactUrl: string (optional - links out to their own contact page),
  contactEmail: string (never displayed publicly),
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Collection: `opportunities`
```
{
  id: string (auto-generated),
  stationUid: string,
  stationName: string,
  callLetters: string,
  market: string,
  format: string,
  jobType: "full-time" | "part-time" | "voice-tracking" | "imaging" | "fill-in" | "other",
  title: string,
  description: string,
  compensation: "paid" | "unpaid" | "negotiable" | "undisclosed",
  status: "active" | "filled" | "closed",
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Collection: `contactMessages`
```
{
  id: string,
  senderUid: string,
  senderName: string,
  senderEmail: string (stored server-side only),
  recipientUid: string,
  recipientEmail: string (stored server-side only, never exposed to client),
  subject: string,
  message: string,
  type: "dj-contact" | "station-contact" | "opportunity-contact" | "site-contact",
  createdAt: timestamp
}
```

### Collection: `siteContactMessages`
```
{
  id: string,
  name: string,
  email: string,
  subject: string,
  message: string,
  createdAt: timestamp
}
```

---

## 5. Firebase Security Rules (Critical)

- `djProfiles` and `stationProfiles`: readable by all authenticated users, writable only by matching `uid`
- `opportunities`: readable by all authenticated users, writable only by the station `uid` that created them
- `contactMessages` and `siteContactMessages`: write-only from client (no reads — all processing via Cloud Functions)
- `users`: readable/writable only by matching `uid`
- **contactEmail fields must never be returned to the client** — all email sending handled exclusively by Cloud Functions

---

## 6. Pages & Routes

| Route | Page | Auth Required | Account Type |
|---|---|---|---|
| `/` | Homepage | No | All |
| `/login` | Login | No | All |
| `/register` | Register | No | All |
| `/opportunities` | Opportunities Board | Yes | All |
| `/djs` | DJ Profiles Directory | Yes | All |
| `/stations` | Station Profiles Directory | Yes | All |
| `/djs/:uid` | Individual DJ Profile | Yes | All |
| `/stations/:uid` | Individual Station Profile | Yes | All |
| `/post-opportunity` | Post Opportunity Form | Yes | Station only |
| `/dashboard` | Station Dashboard | Yes | Station only |
| `/profile/edit` | Edit My Profile | Yes | All |
| `/contact` | Site Contact Page | No | All |
| `*` | 404 Page | No | All |

---

## 7. Page Specifications

---

### 7.1 Homepage (`/`)

**Purpose:** Public-facing landing page. Communicates value clearly, drives registration.

**Sections:**

**Hero**
- Strong headline: *"Where Radio Talent Meets Opportunity"*
- Subhead: *"A free community connecting on-air DJs with radio stations across the country."*
- Two CTA buttons: **"I'm a DJ — Create Profile"** and **"I'm a Station — Post Opportunities"**
- Both route to `/register` with account type pre-selected via query param

**How It Works**
- Three-step visual: (1) Create your free profile → (2) Browse opportunities and talent → (3) Connect directly
- Keep it simple, one line per step

**Recent Opportunities Preview**
- Latest 4 active opportunity cards pulled from Firestore
- Each card: station name, market, format, job type, date posted
- "View All Opportunities" button → `/opportunities`

**Featured DJ Profiles Preview**
- Latest 4 DJ profiles
- Each card: name, photo, formats, markets, availability badge
- "Browse All DJs" button → `/djs`

**Ad Slots**
- Leaderboard banner (728x90) below hero, above How It Works
- Medium rectangle (300x250) in right sidebar if layout supports it
- All slots built as reusable `<AdSlot>` components with fixed dimensions, AdSense-ready

**Footer**
- Nav links: Home, Opportunities, DJs, Stations, Contact
- Tagline: *"RadioMatch — Built for the Radio Community"*
- No personal contact info in footer

---

### 7.2 Register (`/register`)

**Fields:**
- Email address
- Password (min 8 characters)
- Confirm password
- Display name
- Account type: **DJ** or **Radio Station** (large toggle/button selector, not a dropdown)
- Google OAuth button as alternative

**On submit:**
- Create Firebase Auth user
- Write `users` document to Firestore with `accountType` and `profileComplete: false`
- Redirect to `/profile/edit` with a "Complete your profile" prompt

**Validation:**
- Email format check
- Password match
- All fields required

---

### 7.3 Login (`/login`)

- Email/password fields
- Google OAuth button
- "Forgot password?" link → Firebase password reset flow
- Link to `/register`

---

### 7.4 Opportunities Board (`/opportunities`)

**Auth:** Required. Redirect to `/login` if not authenticated.

**Layout:** Two-column (listings left, sidebar right on desktop; stacked on mobile)

**Listing Cards:**
Each card displays:
- Station name + call letters
- Market + format
- Job type badge (color-coded: Full-Time, Part-Time, Voice Tracking, Imaging, etc.)
- Opportunity title
- Brief description (truncated to 2 lines)
- Date posted
- Compensation type
- **"Contact Station"** button → opens contact modal (see Section 9)
- **"View Station Profile"** button → `/stations/:uid`

**Filters (top of page):**
- Format (CHR, Country, AC, Rock, News/Talk, Sports, Gospel, etc.)
- Market (free text search)
- Job Type
- Compensation

**Post Button:**
- **"Post an Opportunity"** button visible only to Station accounts
- Routes to `/post-opportunity`

**Sidebar:**
- Ad slot (300x250)
- "Are you a DJ? Create your free profile" CTA card
- Link to DJ directory

---

### 7.5 DJ Profiles Directory (`/djs`)

**Auth:** Required.

**Layout:** Card grid (3 columns desktop, 2 tablet, 1 mobile) + sidebar

**DJ Cards:**
- Profile photo (or avatar placeholder)
- Name
- Formats (badges)
- Markets
- Availability status badge: Available (green) / Open to Offers (yellow) / Not Looking (gray)
- **"View Profile"** button

**Filters:**
- Format
- Market (text search)
- Availability

**Sidebar:**
- Ad slot (300x250)
- "Are you a station? Post your opportunities free" CTA

---

### 7.6 Station Profiles Directory (`/stations`)

**Auth:** Required.

**Layout:** Same card grid as DJ directory

**Station Cards:**
- Station logo (or placeholder)
- Station name + call letters
- Market + format
- Number of active opportunities (e.g., "2 open positions")
- **"View Profile"** button

**Filters:**
- Format
- Market (text search)

**Sidebar:**
- Ad slot (300x250)

---

### 7.7 Individual DJ Profile (`/djs/:uid`)

**Auth:** Required.

**Sections:**
- Profile photo (large)
- Name + availability badge
- Formats + markets (tags)
- Bio (full text)
- Demo link button → opens external URL in new tab (label: "Listen to Demo")
- **"Contact This DJ"** button → opens contact modal

**Contact Modal:**
- Sender's name (pre-filled from auth)
- Sender's email (pre-filled from auth)
- Message field
- Submit → triggers Cloud Function → sends email to DJ's stored email → DJ never sees sender's email unless they reply
- Confirmation message on success

**Ad Slot:**
- Leaderboard (728x90) above profile or below contact button on mobile

---

### 7.8 Individual Station Profile (`/stations/:uid`)

**Auth:** Required.

**Sections:**
- Station logo
- Station name + call letters
- Market + format
- About text
- Active opportunities list (cards, same style as opportunities board)
- **"Contact This Station"** button → if `websiteContactUrl` is set, opens their website in new tab; otherwise opens contact modal (same as DJ contact modal)

**Ad Slot:**
- Sidebar (300x250)

---

### 7.9 Post Opportunity (`/post-opportunity`)

**Auth:** Required. Station accounts only. DJs routed back to `/opportunities` with a message.

**Fields:**
- Opportunity title (e.g., "Morning Drive Host", "Weekend Voice Tracker")
- Job type (dropdown: Full-Time, Part-Time, Voice Tracking, Imaging, Fill-In, Other)
- Market
- Format
- Description (textarea, 500 char max)
- Compensation (dropdown: Paid, Negotiable, Unpaid, Prefer Not to Say)
- Submit button

**On submit:**
- Write to `opportunities` collection with `status: "active"` and `stationUid`
- Redirect to `/dashboard` with success message

---

### 7.10 Station Dashboard (`/dashboard`)

**Auth:** Required. Station accounts only.

**Layout:** Table or card list of the station's own postings

**Per posting:**
- Title
- Job type
- Date posted
- Status badge: Active / Filled / Closed
- **Edit** button → inline edit or modal with same fields as post form
- **Mark as Filled** button → sets `status: "filled"`
- **Delete** button → confirmation dialog → deletes document

**Summary stat (simple):**
- Total active postings count

---

### 7.11 Edit Profile (`/profile/edit`)

**Auth:** Required. Renders correct form based on `accountType`.

**DJ Form Fields:**
- Profile photo upload (Firebase Storage, max 2MB, JPG/PNG)
- Display name
- Bio (textarea, 300 char max)
- Formats (multi-select checkboxes: CHR, Country, AC, Rock, News/Talk, Sports, Gospel, Classic Hits, Urban, Other)
- Markets (free text, comma-separated)
- Demo URL (text field — paste SoundCloud, Dropbox, Drive, or personal site link)
- Availability (radio buttons: Available, Open to Offers, Not Looking)
- Contact email (stored in Firestore, never displayed publicly)

**Station Form Fields:**
- Station logo upload (Firebase Storage, max 2MB, JPG/PNG)
- Station name
- Call letters
- Format (single select)
- Market
- About (textarea, 300 char max)
- Website contact URL (optional — if provided, "Contact" button links here instead of modal)
- Contact email (stored in Firestore, never displayed publicly)

**On save:**
- Update Firestore document
- Set `profileComplete: true` on `users` document

---

### 7.12 Contact Page (`/contact`)

**Purpose:** Public page for general inquiries to the site admin (Jeff).

**Fields:**
- Name
- Email
- Subject
- Message (textarea)
- Submit button

**On submit:**
- Write to `siteContactMessages` collection
- Trigger Cloud Function → send email to Jeff via Resend
- Show success confirmation

**Spam protection:**
- Honeypot hidden field (bot trap)
- Basic rate limiting in Cloud Function (max 3 submissions per IP per hour)

---

## 8. Cloud Functions

### `sendContactMessage`
- **Trigger:** Firestore onCreate on `contactMessages`
- **Action:** Looks up recipient's `contactEmail` from `djProfiles` or `stationProfiles`, sends email via Resend with sender's name and message, reply-to set to sender's email
- **Never exposes** recipient email to client layer

### `sendSiteContactMessage`
- **Trigger:** Firestore onCreate on `siteContactMessages`
- **Action:** Forwards message to Jeff's email via Resend

### `deleteUserData` (optional V1, recommended)
- **Trigger:** Firebase Auth user deletion
- **Action:** Cleans up associated Firestore documents and Storage files

---

## 9. Contact Modal (Reusable Component)

Used on DJ profiles, Station profiles, and Opportunity cards.

**Behavior:**
- Opens as overlay modal
- Pre-fills sender name and email from auth session
- Message textarea (required)
- On submit: writes to `contactMessages` collection, Cloud Function handles delivery
- Shows success state: "Your message has been sent"
- Never displays recipient's email anywhere in the UI

---

## 10. Ad Slot Architecture

Build all ad slots as a reusable `<AdSlot>` React component from day one.

```jsx
// Props
size: "leaderboard" | "medium-rectangle" | "large-rectangle"
slotId: string // AdSense slot ID, empty string during development
```

**Standard sizes:**
| Name | Dimensions | Placement |
|---|---|---|
| Leaderboard | 728x90 | Below nav / above fold |
| Medium Rectangle | 300x250 | Sidebar |
| Large Rectangle | 336x280 | Between content on mobile |

**Behavior:**
- If `slotId` is empty, renders a placeholder div with fixed dimensions and light gray background (dev/staging)
- If `slotId` is populated, renders AdSense `<ins>` tag
- Fixed dimensions prevent layout shift when ads load

**Placement map:**
- Homepage: 1x leaderboard (below hero), 1x medium rectangle (sidebar)
- Opportunities: 1x medium rectangle (sidebar)
- DJ Directory: 1x medium rectangle (sidebar)
- Station Directory: 1x medium rectangle (sidebar)
- Individual DJ Profile: 1x leaderboard (above fold)
- Individual Station Profile: 1x medium rectangle (sidebar)

---

## 11. Navigation

**Public nav (logged out):**
- Logo/site name (left)
- Links: Home, Contact
- Buttons: Log In, Sign Up

**Authenticated nav (logged in):**
- Logo/site name (left)
- Links: Opportunities, DJs, Stations
- Station accounts only: Dashboard link
- Right: Profile dropdown (Edit Profile, Log Out)

**Mobile:** Hamburger menu, full-screen overlay

---

## 12. Design Direction

- **Tone:** Professional but approachable — this is a community tool, not a corporate SaaS
- **Color palette:** Deep navy or charcoal primary, with a punchy accent color (electric blue or broadcast red) — evokes broadcast/on-air energy without being garish
- **Typography:** Strong, readable display font for headlines; clean sans-serif for body
- **Profile cards:** Photo-forward, availability badges prominent, format tags scannable
- **Mobile-first:** Most radio people are browsing on phones
- **No dark patterns:** No fake urgency, no aggressive upsell prompts

---

## 13. V1 Out of Scope

The following are explicitly deferred to V2 or later:

- Internal messaging/inbox system
- Email notifications for new opportunities matching saved criteria
- DJ demo audio file upload (V1 uses external URL links only)
- Admin moderation panel
- Paid featured listings
- Social sharing on individual profiles
- Search engine indexing of profiles (auth-gated in V1)
- Mobile app

---

## 14. Build Order (Suggested Antigravity Session Sequence)

| Session | Deliverable |
|---|---|
| 1 | Firebase project setup, Auth (email + Google), account type routing, protected routes |
| 2 | Homepage design and layout with ad slot placeholders |
| 3 | DJ profile creation form + individual DJ profile page |
| 4 | Station profile creation form + individual station profile page |
| 5 | Opportunities board + post opportunity form |
| 6 | Station dashboard (edit, delete, mark filled) |
| 7 | Contact modal + Cloud Functions + Resend integration |
| 8 | Contact page, 404 page, nav polish, mobile responsiveness |
| 9 | AdSense integration, GA4, deploy to Firebase Hosting |

---

## 15. Environment Variables

```
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_GA_MEASUREMENT_ID
RESEND_API_KEY (server-side only, Cloud Functions environment)
ADMIN_EMAIL (server-side only, Jeff's email for site contact messages)
```

---

*RadioMatch V1 PRD — Last updated June 2026*
