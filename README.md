# SmartQ Banking

SmartQ Banking is a queue management web app for bank branches. Customers can register an account, join a service queue, receive a digital ticket and follow their place and estimated wait time in real time. Staff manage the counter queue, while managers and admins view branch analytics and reports.

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Create a `.env` file in the project root with your Supabase settings:
   ```
   VITE_SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-anon-key"
   ```
3. Start the development server:
   `npm run dev`

## Build

Run `npm run build` to create a production build in `dist/`.
