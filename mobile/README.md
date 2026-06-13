# ZimPOS Mobile

Expo React Native mobile app for the existing ZimPOS Supabase backend.

## Setup

```bash
cd mobile
npm install
cp .env.example .env
npm run start
```

Set the same Supabase project values used by the web app:

```ini
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

## Architecture

- `src/navigation` - auth stack and bottom tab navigation
- `src/screens` - app screens for each POS workflow
- `src/context` - auth, products, sales, and settings state
- `src/services` - Supabase data access
- `src/storage` - SQLite and settings persistence
- `src/components` - reusable native UI primitives
- `src/theme` - colors, spacing, typography
- `src/utils` - currency and receipt helpers

## Review Notes

The app intentionally mirrors the current web app behavior while staying separate under `/mobile`.

Implemented:

- Supabase auth
- Profile and trial creation
- Products CRUD
- Dashboard metrics
- POS cart and checkout
- Offline sale queue
- Product cache
- Sales history
- Receipt sharing
- Settings and currency selection
- Subscription plan screen with simulated activation

Not included in the first pass:

- Native Bluetooth printer SDK
- Real payment gateway integration
- Multi-store support
- Full automated test suite
