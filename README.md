# CrowdCompass

CrowdCompass is a private, real-time group finder for crowds. It has a responsive web interface, username/password and optional Google sign-in, private invite-code groups, opt-in GPS sharing, live maps, a heading-aware compass, proximity feedback, meeting points, and “I'm HERE!” alerts.

# Description:
Imagine you're at a concert with thousands of people around you. You want to meet your friend, but even Google Maps cannot tell you exactly how to reach them within that massive crowd.

That's the problem we aim to solve with CrowdCompass.

CrowdCompass is a smart crowd-navigation concept that helps friends find each other in crowded places like concerts, college festivals and public events.

It combines live location sharing, directional compass guidance, distance-based feedback and vibration alerts to make finding friends easier.

Our idea goes beyond simply showing where someone is. We want to help people understand which direction to move, whether they are getting closer, and where they can safely meet.

Our vision is simple: Don't just locate your people. Find your people.

Thank you!

## How it works

- A user signs in with a CrowdCompass password account or Google. Both paths create the same signed, HTTP-only session.
- Password accounts are isolated into one Durable Object per username. Passwords are salted and PBKDF2-HMAC-SHA-256 hashed server-side; plaintext passwords are never stored or returned. Login attempts are throttled after repeated failures.
- A signed-in host creates a six-character invite code. Each member who joins receives a separate, signed room session bound to their Google account.
- Each group runs in a Cloudflare Durable Object. It relays WebSocket events for members, opt-in live locations, meeting points, and alerts.
- Locations live only in a connected WebSocket attachment. They are not saved to Durable Object storage and disappear when the connection closes.
- GPS distance and bearing are calculated in the browser. When the device compass is available, the pointer rotates relative to the direction the user is facing; otherwise it points north-relative.

## Local development

1. Install Node.js LTS, then run:

   ```powershell
   cd E:\crowdcompass
   npm install
   Copy-Item .dev.vars.example .dev.vars
   ```

2. Put a private random value of at least 32 characters in `AUTH_SECRET` in `.dev.vars`.

3. To test the visual demo without authentication, start the Worker and choose **Explore demo mode**:

   ```powershell
   npx wrangler dev
   ```

   Open the URL Wrangler prints, normally `http://localhost:8787`. Keep that terminal open while testing.

### Local real-time testing without Google

For local-only testing of groups, WebSockets, and GPS, add this to `.dev.vars` and restart Wrangler:

```env
DEV_AUTH=true
```

The login screen then exposes **Sign in for local testing**. This endpoint is guarded by both `DEV_AUTH=true` and a `localhost` request check, so it cannot be used on the deployed Worker. Use separate private/incognito browser windows to simulate different users.

## Sign-in options

Username/password sign-in works immediately after deployment and does not require an external provider. New accounts need a username (3–30 letters, numbers, dots, dashes, or underscores), a display name, and a password of at least 12 characters.

Google sign-in is optional. Enable it when you want users to use their Google account instead of a CrowdCompass password.

Google sign-in requires credentials owned by you; they are deliberately not included in the project.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an OAuth 2.0 **Web application** client.
2. Add these authorized JavaScript origins:

   ```text
   http://localhost:8787
   https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev
   ```

3. Add these authorized redirect URIs exactly:

   ```text
   http://localhost:8787/api/auth/google/callback
   https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/api/auth/google/callback
   ```

4. Add the generated credentials to `.dev.vars` for local use:

   ```env
   GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=...
   ```

5. Restart `npx wrangler dev`. The **Continue with Google** button then completes a server-side authorization-code flow. The backend checks the returned token signature, audience, issuer, expiry, and verified email before setting its own session cookie.

Google requires the redirect URI to exactly match the configured value, and deployed OAuth applications must use HTTPS. See Google's [OAuth web-server guide](https://developers.google.com/identity/protocols/oauth2/web-server) and [ID-token verification guidance](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## Deploy to Cloudflare

Log in, then add the required session secret. Never commit `.dev.vars`.

```powershell
npx wrangler login
npx wrangler secret put AUTH_SECRET
npx wrangler deploy
```

If you enable Google sign-in, add its two optional secrets and deploy again:

```powershell
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler deploy
```

After deployment, add the final Workers URL to the Google OAuth client configuration, as above. Use the deployed HTTPS address on phones: mobile browsers require a secure context for reliable GPS, compass, and vibration support.

## End-to-end test

1. Deploy with `AUTH_SECRET` configured.
2. Create a password account or sign in with Google, create a group, and copy the six-character code.
3. Use an incognito browser or another device/account to sign in and join with that code.
4. On both devices, turn off demo mode and enable **Live location sharing**. Allow the browser location request.
5. Select a member from the group list. The map, radar, distance, proximity state, and compass pointer will update from their shared location.
6. Set a meeting point and send an **I'm HERE!** alert; the other device receives both in real time.

# Screenshots
## HomePage
<img width="270" height="445" alt="image" src="https://github.com/user-attachments/assets/ffaa5ad3-45f0-4ed0-84b4-0b785d71effc" />
## Livemap
<img width="718" height="1329" alt="image" src="https://github.com/user-attachments/assets/12af2e68-d175-4960-b1e8-3e0f03feea19" />
## Group-Member OverView
<img width="718" height="1599" alt="image" src="https://github.com/user-attachments/assets/d16c4145-95ab-4b60-a5a6-66cb5d7d0822" />


## API summary

- `GET /api/health` – health check.
- `POST /api/auth/password/register` and `/api/auth/password/login` – server-side password-account flow.
- `GET /api/auth/google/start` and `/api/auth/google/callback` – optional Google OAuth flow.
- `GET /api/auth/me` – current signed-in user; `POST /api/auth/logout` – clears the login session.
- `GET /api/new` – creates a signed-in user's group and group session.
- `GET /api/join?code=ABC234` – joins an existing group for a signed-in user.
- `GET /api/ws?code=ABC234&id=<room-member-id>` – authenticated WebSocket for `loc`, `stop`, `here`, `meet`, `join`, and `leave` events.

## Safety and accuracy

GPS is an estimate—not precise proximity—and is frequently worse indoors or in dense crowds. The app intentionally shows accuracy rings and treats “near” as a cue to look around rather than an exact location. If someone is unsafe or lost, use venue staff or emergency services rather than relying on the app.
