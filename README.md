# Cabinet Dentaire — Dr CHERRATE El Mehdi

Next.js 15 / React 19 application for the clinic. It includes Arabic/French/English public UI, a Three.js tooth animation, appointment intake, a protected reception dashboard, an Admin Pro CMS, and Supabase-backed media.

## 1. Local setup
- Node.js 20.9 or newer
- `npm install`
- Copy `.env.example` to `.env.local` and fill the server credentials.
- `npm run dev`

## 2. Supabase setup
1. Create a Supabase project.
2. Open SQL Editor and run the complete `supabase/schema.sql`.
3. In Project Settings > API, copy the Project URL and `service_role` key into `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the server only. Never use a `NEXT_PUBLIC_` prefix for the service key.
4. The SQL creates the appointments/settings tables and a public-read `clinic-media` bucket. Upload and delete are server-side only after the admin session check.
5. Back up the database and storage before production use.

## 3. Admin security
- The private dashboard URL is `/<ADMIN_PATH_SECRET>/admin`.
- Login uses `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` (bcrypt).
- Admin Pro is a second locked section inside the dashboard. Its code is checked against `ADMIN_PRO_CODE_HASH` (bcrypt); the raw code must never be committed or placed in client-side code.
- Generate hashes locally, for example: `node -e "console.log(require('bcryptjs').hashSync(process.argv[1],12))" 'YOUR_SECRET'`
- Set `SESSION_SECRET` to a random value of at least 32 characters.
- Store all secrets in `.env.local` locally and in Vercel Project Settings > Environment Variables. Never commit `.env.local`.

## 4. WhatsApp appointment flow
The appointment is saved to Supabase first. The visitor's browser then opens WhatsApp with a prefilled message containing the submitted details. The visitor/receptionist must press Send manually. This is intentional; no unattended message is sent.

## 5. Admin Pro content management
Admin Pro edits clinic identity, contact channels, map links, opening hours, holidays, services in three languages, gallery images/videos, and posts. Changes are autosaved to the `site_settings` JSON document in Supabase. The public site reads this data dynamically, so no GitHub commit is needed for content edits. Use the publish toggle to hide or show CMS media content. Uploads go to Supabase Storage, not the Git repository; removing an uploaded gallery/post asset also removes the Storage object.

## 6. GitHub and Vercel
- Push this project to a private GitHub repository.
- Import that repository into Vercel and connect the Vercel project to GitHub. Vercel then deploys on pushes to the production branch (normally `main`).
- Add all environment variables from `.env.example` in Vercel for Production, Preview, and Development as appropriate.
- The GitHub Actions workflow runs a build verification on pushes and pull requests. Vercel deployment itself is triggered by Vercel's Git integration; this repository does not contain deployment tokens.
- After setting the environment variables, redeploy from Vercel.

## 7. Operational notes
- Public booking checks business hours and holidays server-side. A unique database index prevents two active bookings occupying the same slot concurrently.
- Route estimates depend on public routing providers and browser geolocation permission.
- The 3D tooth scene is illustrative, not a medical simulation.
- Before launch, verify clinic phone/address/hours, add privacy and consent text, configure backups, rate limiting/CAPTCHA, and test booking and admin workflows with real Supabase credentials.
- This source archive is not proof of a live deployment. GitHub and Vercel account access and the clinic's project secrets are required to publish it.
