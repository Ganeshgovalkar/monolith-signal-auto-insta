# Zero-OpenBot Daily Automated Instagram Setup (`@monolith.signal`)

Everything in this folder is ready to run **100% hands-free in the cloud** at **8:00 PM IST every day** for **$0/month** using GitHub Actions + Official Meta Graph API.

---

## Step 1 — Create & Prepare the New Instagram Account (5 min)
1. Create your new Instagram account (recommended handle: `@monolith.signal`, fallback `@turing.monolith` or `@static.obelisk`).
2. Upload the profile picture from `brand_kit/monolith_signal_profile_avatar_1080x1080.png`.
3. Set Name to `monolith signal`, Category to **Artist**, and paste the bio:
   ```text
   generative artist + code
   two equations, one horizon
   daily reaction-diffusion studies
   ```
4. Switch to a free **Professional → Creator** (or **Business**) account in **Settings → Account type and tools**.
5. Link a free **Facebook Page** to that Instagram account in **Meta Business Suite** (required for Meta Graph API publishing).

---

## Step 2 — Get Your `IG_USER_ID` and Long-Lived `IG_ACCESS_TOKEN`
1. Go to [developers.facebook.com](https://developers.facebook.com/) → **My Apps → Create App → Business / Other**.
2. Add the **Instagram** / **Facebook Login for Business** product and open **Graph API Explorer**.
3. Request permissions: `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`.
4. Query `GET /me/accounts` → grab your Page ID, then `GET /{page-id}?fields=instagram_business_account` → copy your **`IG_USER_ID`**.
5. Exchange your User Token for a **long-lived Page/System User token** (never expires for System Users in Meta Business Manager) → save as **`IG_ACCESS_TOKEN`**.

---

## Step 3 — Push This Folder to a **Public** GitHub Repo & Add 2 Secrets
*(Public repo is required so GitHub Release `.mp4` asset URLs are publicly reachable by Meta’s servers.)*

```bash
cd "/Volumes/Data/Ganesh/Open Bot/Monolith_Signal_Auto_Insta"
git init
git add .
git commit -m "Initial automated daily reaction-diffusion Reel studio"
# Create a PUBLIC repo on GitHub, then push:
git remote add origin https://github.com/<YOUR_USER>/monolith-signal-auto-insta.git
git branch -M main
git push -u origin main
```

In your GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
- `IG_USER_ID`: your Instagram Business/Creator Account ID
- `IG_ACCESS_TOKEN`: your long-lived Meta Graph API token

---

## Step 4 — Test & Let It Run Forever
- Go to **Actions → Daily Automated Instagram Reel (8:00 PM IST) → Run workflow** to trigger your first live test Reel immediately.
- After that, GitHub Actions automatically generates a brand-new 30-second reaction-diffusion Reel and publishes it directly to Instagram every day at **8:00 PM IST (`14:30 UTC`)** with zero OpenBot or Mac required.
