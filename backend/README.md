# SAMSKRITIKA registration API
1. Create a Supabase project and run schema.sql in SQL Editor. Keep the service role key server-side only.
2. Deploy this branch on Render using render.yaml or create a Node web service with root directory backend, build npm install, start npm start.
3. Set environment variables from .env.example in Render. ADMIN_EMAIL is the organizer's requested address. Set BREVO_API_KEY and BREVO_SENDER_EMAIL using a verified Brevo sender. Never commit credentials.
4. After deployment, verify /health and set the actual HTTPS backend origin in registration-config.js. Merge the branch only after testing.
5. Test with a consenting test recipient: valid submission (201), duplicate (409), invalid input (400), database row, both email statuses. A sent status means Brevo accepted the message, not guaranteed delivery. Failed emails remain recorded; no automatic retry is implemented.
6. Before public launch, add bot protection, review event allowlists and publish a registration privacy notice and retention policy. Restrict dashboard access. No public read API is provided.
