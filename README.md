# Ultimate Expedition
Next.js + Tailwind CSS + Supabase starter for the Ultimate Expedition travel platform.

## Included
- Responsive public homepage
- Supabase client configuration
- Tourist registration and sign-in
- Published tour package listing from Supabase
- Initial admin-role verification page
- Community landing page

## Setup
1. Install Node.js 20 or newer.
2. Copy .env.example to .env.local.
3. Set NEXT_PUBLIC_SUPABASE_URL to https://iubfkfvkdyymbdqvpeme.supabase.co.
4. Set NEXT_PUBLIC_SUPABASE_ANON_KEY to your Supabase publishable key.
5. Run npm install, then npm run dev.
6. Open http://localhost:3000.

Never put a Supabase service-role key in a browser-exposed variable.

## Important
This is an initial frontend foundation, not a production-ready booking/payment system. M-Pesa Daraja requires server-side credentials, a callback endpoint and verified payment processing. Admin CRUD, community upload interactions, booking workflows and final security review still need implementation.
