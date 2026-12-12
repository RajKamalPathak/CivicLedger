# CivicLedger Deployment Guide (GitHub → MongoDB Atlas + Cloudinary + Render + Vercel)

Follow these steps in order to push to GitHub and deploy the full stack cleanly.

---

## Step 1: Push Project to GitHub Safely
`.gitignore` automatically excludes `node_modules/`, `dist/`, and `server/.env` so local secrets are never pushed.

```powershell
cd e:\Programs\Kshetra
git init
git status
# Confirm server/.env and node_modules/ are NOT listed in git status!
git add .
git commit -m "Initial CivicLedger MERN stack"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

---

## Step 2: Create MongoDB Atlas M0 Database (Free Tier)
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a **Free M0** cluster.
2. In **Security → Database Access**, create a database user (e.g. `civicledger_app`) with **Read and write to any database** and copy the password.
3. In **Security → Network Access**, add IP `0.0.0.0/0` (**Allow Access From Anywhere**) so Render's dynamic IPs can connect.
4. Click **Connect → Drivers** and format your URI (include `/civicledger` database name):
   ```text
   mongodb+srv://civicledger_app:<PASSWORD>@cluster0.xxxxx.mongodb.net/civicledger?retryWrites=true&w=majority
   ```

---

## Step 3: Get Cloudinary Media Keys (Free Tier)
Render's disk is ephemeral, so all `beforePhoto` and `afterPhoto` uploads stream directly to Cloudinary.
1. Create/open a free account at [Cloudinary](https://cloudinary.com/).
2. From the **Dashboard**, copy:
   - `Cloud Name`
   - `API Key`
   - `API Secret`

---

## Step 4: Deploy Backend (`/server`) on Render
1. In [Render](https://render.com/), click **New + → Web Service** (or **New + → Blueprint** to auto-read `render.yaml`) and connect your GitHub repository.
2. Verify build settings:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add these **Environment Variables** on Render:

| Key | Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | `mongodb+srv://civicledger_app:<PASSWORD>@cluster0.xxxxx.mongodb.net/civicledger?retryWrites=true&w=majority` |
| `JWT_SECRET` | Any random 32+ character string (e.g. generated hex/passphrase) |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_ORIGIN` | `http://localhost:5173` *(update to your Vercel URL in Step 6)* |
| `CLOUDINARY_CLOUD_NAME` | `<your_cloud_name>` |
| `CLOUDINARY_API_KEY` | `<your_api_key>` |
| `CLOUDINARY_API_SECRET` | `<your_api_secret>` |

4. Deploy and open `https://<your-render-service>.onrender.com/api/health` — confirm it returns `{"status":"ok","database":"connected"}`.
5. Seed MongoDB Atlas with the 3 demo users and 35 geo-clustered issues from Render's **Shell** tab:
   ```bash
   npm run seed
   ```

---

## Step 5: Deploy Frontend (`/client`) on Vercel
1. In [Vercel](https://vercel.com/), click **Add New → Project** and import the same GitHub repository.
2. Configure Project Settings:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add these **Environment Variables** in Vercel:

| Key | Value |
| :--- | :--- |
| `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com/api` *(no trailing slash)* |
| `VITE_SHOW_DEMO_CREDENTIALS` | `true` |

4. Click **Deploy**. (`client/vercel.json` handles SPA routing for `/report`, `/issues/:id`, `/analytics`, `/admin`, `/login`.)

---

## Step 6: Update `CLIENT_ORIGIN` on Render
1. Copy your deployed Vercel domain (e.g. `https://civicledger.vercel.app`, **no trailing slash**).
2. In Render → **Environment**, update:
   ```text
   CLIENT_ORIGIN=https://civicledger.vercel.app
   ```
   *(You can list multiple comma-separated origins if you also have a custom domain.)*
3. Save & let Render redeploy so CORS permits requests from your live Vercel frontend.
