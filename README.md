# ZimPOS — Offline-First Point of Sale for Zimbabwe 🇿🇼

A fast, simple, offline-capable POS system built for Zimbabwean small businesses —
tuckshops, grocery stores, pharmacies, and street vendors.

---

## ✨ Features

- **Offline-first**: Works without internet. Sales are saved locally and sync when back online
- **Product management**: Add, edit, delete products with buy/sell prices and stock tracking
- **Smart cart**: Add items, adjust quantities, complete sales with multiple payment methods
- **Real receipts**: Print or share via WhatsApp
- **Financial tracking**: Revenue, profit, margins per sale
- **Dashboard**: Daily revenue, profit, low-stock alerts
- **Subscription tiers**: 14-day trial → Basic ($5/mo) → Pro ($12/mo)
- **PWA installable**: Can be installed on Android home screen
- **USD / ZIG toggle**: Supports both currencies
- **Role support**: Admin and Cashier roles

---

## 🚀 Quick Setup

### 1. Clone / Download the project

```bash
# Navigate into the folder
cd PointOfSale

# Install dependencies
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Copy your **Project URL** and **anon key** from Settings → API

### 3. Set up the database

1. Open **Supabase SQL Editor**
2. Paste the entire contents of `supabase/schema.sql`
3. Click **Run** — all tables, RLS policies, and indexes are created

### 4. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:

```ini
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 5. Run the app

```bash
npm run dev
```

Visit `http://localhost:5173` in your browser.

### 6. Build for production

```bash
npm run build
npm run preview
```

Deploy the `dist/` folder to **Vercel**, **Netlify**, or **Cloudflare Pages**.

---

## 📁 Project Structure

```ini
zimpos/
├── src/
│   ├── components/
│   │   └── layout/          # Layout, LoadingScreen
│   ├── context/
│   │   ├── AuthContext.jsx   # Auth + subscription state
│   │   ├── ProductsContext.jsx  # Products with offline cache
│   │   └── SalesContext.jsx  # Cart + offline sales queue
│   ├── hooks/
│   │   └── useOnline.js      # Network status hook
│   ├── lib/
│   │   ├── supabase.js       # Supabase client
│   │   └── db.js             # IndexedDB offline store
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── SalesPage.jsx     # Main POS interface
│   │   ├── ProductsPage.jsx
│   │   ├── HistoryPage.jsx
│   │   ├── SettingsPage.jsx
│   │   └── SubscriptionPage.jsx
│   └── utils/
│       ├── currency.js       # USD/ZIG formatting
│       └── receipt.js        # Print + WhatsApp receipt
├── supabase/
│   └── schema.sql            # Full database schema
├── .env.example
└── README.md
```

---

## 🔌 Offline Mode

When the device loses internet:

1. The top banner turns **orange** and shows "Offline Mode"
2. Products load from **IndexedDB** cache
3. Sales are **queued locally** and marked as offline
4. Stock is **optimistically deducted** immediately
5. When internet returns → **auto-sync** runs and pushes all queued sales to Supabase
6. A "pending sync" count is shown with a manual sync button

---

## 💳 Subscription System

| Plan    | Price     | Products | Devices | Analytics |
|---------|-----------|----------|---------|-----------|
| Trial   | Free 14d  | 10       | 1       | Basic     |
| Basic   | $5/month  | Unlimited| 1       | Full      |
| Pro     | $12/month | Unlimited| Multi   | Advanced  |

- New accounts get an automatic 14-day trial
- Expired accounts see the subscription page and can't access the POS
- 3-day grace period after expiry with a warning banner

**Payment Integration** (to add for production):

- [Paynow Zimbabwe](https://developers.paynow.co.zw/) — EcoCash, OneMoney, ZIPIT
- [Stripe](https://stripe.com) — USD card payments

---

## 📱 Deploy as PWA (Android Install)

1. Deploy to a HTTPS domain (Vercel/Netlify are free)
2. Open in Chrome on Android
3. Tap "Add to Home Screen"
4. App works offline after first load!

---

## 🛠 Adding Features

### Barcode Scanner

Use the [Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) or integrate `@zxing/browser`:

```bash
npm install @zxing/browser
```

### SMS/Email Alerts

Use Supabase Edge Functions + Africa's Talking for SMS alerts on low stock.

### Multi-store

Add a `stores` table with a `store_id` FK on products and sales, then scope all RLS policies by store.

---

## 🇿🇼 Built for Zimbabwe

- Works on cheap Android phones (tested on ~$50 devices)
- Minimal data usage (sync only on changes)
- EcoCash payment method built-in
- USD and ZIG currency toggle
- WhatsApp receipt sharing (popular in ZW)
- Designed for non-technical users with large touch targets
