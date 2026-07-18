# Supabase email auth setup

Dynamic Risk Safety uses **Supabase Auth** for real email:

- Sign-up confirmation emails  
- Password-reset emails  
- Secure session management  

## 1. Create a project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and create a project.  
2. Wait until the database is ready.

## 2. Copy API keys into the app

1. **Project Settings → API**  
2. Copy **Project URL** and **anon public** key.  
3. In the `app` folder:

```bash
cp .env.example .env
# edit .env with your URL and anon key
```

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

4. Restart the dev server (`npm run dev`).

## 3. Configure Auth URLs (required for email links)

**Authentication → URL Configuration**

| Setting | Value |
|--------|--------|
| Site URL | `http://localhost:5173` (dev) or your Railway domain |
| Redirect URLs | `http://localhost:5173/**`, `https://YOUR_RAILWAY_DOMAIN/**` |

Add every domain users will open the app from.

## 4. Enable email provider

**Authentication → Providers → Email**

- Enable **Email**  
- **Confirm email**: ON (recommended)  
- Secure email change: ON  

## 5. Email delivery

### Quick start (Supabase default)

Supabase sends limited auth emails on the free tier out of the box. Good for testing.

### Production (recommended)

**Project Settings → Authentication → SMTP**  
Connect a real provider so messages don’t land in spam:

- [Resend](https://resend.com)  
- SendGrid  
- AWS SES  
- Postmark  

Use your company domain (e.g. `noreply@dynamicrisksafety.com`) after DNS verification.

## 6. Railway / production env

In Railway service **Variables** (must exist **before** deploy — Vite bakes them into the JS bundle at **build** time):

- `VITE_SUPABASE_URL`  
- `VITE_SUPABASE_ANON_KEY`  

The Dockerfile declares these as `ARG`/`ENV` so Docker builds receive them. After adding or changing vars, trigger a **redeploy / rebuild** (not just a restart).

Also set Supabase **Site URL** and **Redirect URLs** to your Railway domain (e.g. `https://your-app.up.railway.app/**`).

## Local fallback

If `.env` is missing, the app still runs with **local hashed accounts** (no real email).  
Set Supabase env vars to switch to real email.

## Test checklist

1. Sign up with a real inbox you control.  
2. Open the confirmation email → account activates.  
3. Sign in.  
4. Forgot password → open reset email → set a new password.  
5. Sign in with the new password.  
