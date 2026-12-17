# EXCLSV 👕

A T-shirt shop with guest checkout and a Supabase-backed owner dashboard.

## 🚀 Start locally

Use Node.js 22.13 or later. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

## Deploy on Vercel

Choose the develop branch, Next.js preset and default output directory. Keep all credentials in Vercel environment variables. For local development use .env.local. Never commit a filled environment file.

## Access

The owner page is /x-9cb900e4a5. It stays locked without configuration. Create a confirmed email and password account in Supabase Auth. Set these server environment variables through the host and redeploy over HTTPS.

- SUPABASE_URL is the project URL.
- SUPABASE_PUBLISHABLE_KEY is the publishable API key. Do not use a service role key.
- STORE_OWNER_ID is the exact Auth user UUID. Keep this value under deployment administrator control.

The server checks the Supabase user on each owner request. The browser holds an HTTP-only secure session cookie for at most one hour. Sign out removes the cookie. There is no demo password. Configure login rate limits at the host before exposing the login form. Test both owner and ordinary account access before launch.

## Supabase PostgreSQL

1. In the Supabase SQL Editor run supabase.sql once as the project database owner. It creates a separate exclsv schema with row-level security and no browser policies. Keep that schema out of the exposed Data API schemas.
2. Copy .env.example to .env.local for development. Use the same variables in your host settings. In Supabase Connect, select the transaction pooler and copy its PostgreSQL connection string to DATABASE_URL. Replace its password placeholder with the URL-encoded database password. Keep the connection string exclusively on the server.
3. Under Authentication → Users create a verified owner and set STORE_OWNER_ID to the user's UUID. The owner email and password are entered on the sign-in page only. Use a fresh password. Restart or redeploy.
4. With no DATABASE_URL the store runs in read-only preview. With the database connected, checkout creates real database records for testing. No payment or dispatch integration is included. Product uploads use the PostgreSQL photos table. Existing Cloudflare data is not imported. Guest access is browser-specific.
5. Test one order and owner status updates in staging before opening the store. Configure host rate limits and backups. Use a restricted server role with table privileges and appropriate RLS policies for production.

## Verification

After building, run npm start -- -H 127.0.0.1 -p 3792 with no credentials and run node smoke.mjs in a second terminal. This checks the preview, access restrictions and selected headers. The robots file communicates crawler preferences. Public assets and client code can be inspected.

## Search visibility

Set SITE_URL to the final public HTTPS origin (no path) on the production deployment only. Rebuild after changing it. Without this setting the pages request no indexing. Keep previews private. The site uses EXCLSV Clothing and Calicut (Kozhikode), Kerala. Check this wording before launch. The sitemap lists the home page and nine bundled tees. Update it to use the published database catalog when switching over.

Verify domain ownership in Google Search Console and Bing Webmaster Tools and submit /sitemap.xml. The robots file still asks selected AI crawlers to stay out. Search appearance and spelling corrections are up to each engine.
