# 🐦 Cardinal Lawn Care — Website & Booking System

A full booking + payment website for Cardinal Lawn Care, built on Node.js.
Runs on a Raspberry Pi and is accessible from the public internet.

---

## What This Does

- **Homepage** with services, pricing, and your charity pledge
- **Multi-step booking form** — service type, lot size, grass height, scheduling
- **One-time payments** via Stripe Checkout
- **Recurring subscriptions** (weekly/biweekly) via Stripe
- **Google Calendar sync** — confirmed bookings appear on your calendar automatically
- **Email confirmations** sent to customers after payment
- **Admin dashboard** at `/admin` to view all bookings and revenue

---

## Prerequisites

Install these on your Raspberry Pi before anything else.

### 1. Node.js (v18 or newer)
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version   # should print v18.x.x or higher
```

### 2. Git (to copy this project)
```bash
sudo apt-get install -y git
```

---

## Setup (Do This Once)

### Step 1 — Copy the project to your Pi

If you built this on another machine, copy the folder to your Pi:
```bash
# From your main computer:
scp -r cardinal-lawn-care pi@YOUR_PI_IP:~/
```
Or just build it directly on the Pi.

### Step 2 — Install dependencies
```bash
cd cardinal-lawn-care
npm install
```

### Step 3 — Create your .env file
```bash
cp .env.example .env
nano .env     # or use any text editor
```
Fill in each value. See the sections below for where to get each key.

### Step 4 — Run it
```bash
npm start
# or for development (auto-restarts on file changes):
npm run dev
```

Visit `http://localhost:3000` — you should see the homepage.

---

## Getting Your API Keys

### Stripe (Payments)

1. Go to https://dashboard.stripe.com and create an account
2. In the top-left, make sure you're in **Test mode** while developing
3. Go to **Developers → API Keys**
4. Copy `Publishable key` → `STRIPE_PUBLISHABLE_KEY` in your .env
5. Copy `Secret key` → `STRIPE_SECRET_KEY` in your .env

**Setting up the Webhook:**
1. Go to **Developers → Webhooks → Add endpoint**
2. URL: `https://yourdomain.com/api/webhooks/stripe`
   (use your actual domain once it's set up — see "Public Internet Access" below)
3. Select these events:
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
   - `customer.subscription.deleted`
4. Copy the **Signing secret** → `STRIPE_WEBHOOK_SECRET` in your .env

> **Testing payments:** Use card number `4242 4242 4242 4242`, any future expiry, any CVC.

---

### Google Calendar

1. Go to https://console.cloud.google.com/
2. Create a new project (name it "Cardinal Lawn Care")
3. Go to **APIs & Services → Library** and search for "Google Calendar API" — enable it
4. Go to **IAM & Admin → Service Accounts → Create Service Account**
   - Name: `cardinal-lawn-care-calendar`
   - Click Create and Continue, skip role selection, click Done
5. Click your new service account → **Keys tab → Add Key → JSON**
   - A JSON file downloads — open it
   - Copy `client_email` value → `GOOGLE_CLIENT_EMAIL` in your .env
   - Copy `private_key` value (the whole thing including BEGIN/END lines) → `GOOGLE_PRIVATE_KEY`
6. In **Google Calendar** on your phone/computer:
   - Open Settings for your calendar
   - Under "Share with specific people" → add the `client_email` address
   - Give it **"Make changes to events"** permission
7. Copy your Calendar ID (Settings → Calendar ID, looks like an email) → `GOOGLE_CALENDAR_ID`

---

### Gmail (Confirmation Emails)

1. Use a Gmail account (ideally cardinalLawnCare@gmail.com or similar)
2. Go to your Google Account → Security → **2-Step Verification** (must be on)
3. Then go to **App Passwords** → generate one for "Mail"
4. Copy that 16-character password → `EMAIL_PASS` in your .env
5. Set `EMAIL_USER` to your Gmail address

---

## Making It Public (Cloudflare Tunnel) — Recommended

Cloudflare Tunnel lets anyone on the internet reach your Pi **without port forwarding** and gives you **free HTTPS**. This is much easier and more secure than opening ports on your router.

### One-Time Setup

1. Create a free account at https://cloudflare.com
2. Add your domain (e.g., `cardinalLawnCare.com`) — buy one at Namecheap (~$10/year) and point nameservers to Cloudflare
3. Install cloudflared on your Pi:
```bash
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb
sudo dpkg -i cloudflared-linux-arm64.deb
```
4. Log in:
```bash
cloudflared tunnel login
```
5. Create a tunnel:
```bash
cloudflared tunnel create cardinal-lawn-care
```
6. Create a config file:
```bash
nano ~/.cloudflared/config.yml
```
Paste this (replace YOUR_TUNNEL_ID with the ID printed in step 5):
```yaml
tunnel: YOUR_TUNNEL_ID
credentials-file: /home/pi/.cloudflared/YOUR_TUNNEL_ID.json

ingress:
  - hostname: cardinalLawnCare.com
    service: http://localhost:3000
  - service: http_status:404
```
7. Route your domain:
```bash
cloudflared tunnel route dns cardinal-lawn-care cardinalLawnCare.com
```
8. Run it (test first):
```bash
cloudflared tunnel run cardinal-lawn-care
```

### Run Everything Automatically on Boot

Create a systemd service so the server and tunnel start automatically when your Pi powers on.

**Server service:**
```bash
sudo nano /etc/systemd/system/cardinal.service
```
Paste:
```ini
[Unit]
Description=Cardinal Lawn Care Website
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/cardinal-lawn-care
ExecStart=/usr/bin/node server.js
Restart=on-failure
EnvironmentFile=/home/pi/cardinal-lawn-care/.env

[Install]
WantedBy=multi-user.target
```

**Tunnel service:**
```bash
sudo cloudflared service install
```

**Enable both:**
```bash
sudo systemctl enable cardinal
sudo systemctl start cardinal
sudo systemctl enable cloudflared
sudo systemctl start cloudflared
```

Check status anytime:
```bash
sudo systemctl status cardinal
```

---

## Project Structure

```
cardinal-lawn-care/
├── server.js          ← Main server (start here)
├── database.js        ← SQLite setup and schema
├── package.json       ← Dependencies
├── .env.example       ← Copy to .env and fill in
├── .env               ← Your secrets (never share this)
│
├── routes/
│   ├── bookings.js    ← Booking creation API
│   ├── payments.js    ← Stripe checkout API
│   ├── webhooks.js    ← Stripe webhook handler
│   └── admin.js       ← Admin dashboard API
│
├── services/
│   ├── calendar.js    ← Google Calendar integration
│   └── email.js       ← Email confirmations
│
├── public/            ← Frontend (what customers see)
│   ├── index.html     ← Homepage
│   ├── book.html      ← Booking form
│   ├── services.html  ← Services & pricing (you'll build this)
│   ├── about.html     ← About page (you'll build this)
│   ├── confirmation.html
│   ├── css/style.css
│   └── js/booking.js
│
├── admin/
│   └── index.html     ← Admin dashboard (password protected)
│
└── db/
    └── cardinal.db    ← Your database (auto-created on first run)
```

---

## Admin Panel

Visit `/admin` on your site. Log in with the password you set in `.env` (`ADMIN_PASSWORD`).

You can:
- See all bookings (pending, confirmed, completed, cancelled)
- View total revenue and charity donation totals
- Mark jobs as completed

---

## Adjusting Prices

Open `routes/payments.js` and find the `basePrices` object near the top. Prices are in **cents** (3500 = $35.00). Change them to whatever you want.

---

## What's Not Built Yet (Future Ideas)

- [ ] `services.html` — Full services and pricing page
- [ ] `about.html` — Your story, golf course background, charity details
- [ ] `contact.html` — Simple contact form
- [ ] Customer login / booking history
- [ ] SMS reminders (Twilio)
- [ ] Before/after photo gallery
- [ ] Availability calendar (block out dates you're busy)
- [ ] Automated cancellation policy

---

## Common Issues

**"Cannot find module 'better-sqlite3'"**
→ Run `npm install` again. If it still fails: `npm install better-sqlite3 --build-from-source`

**Pi is ARM, some packages compile from source — that's normal and slow, let it finish.**

**Stripe webhook not working locally?**
→ Use the Stripe CLI for local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`

**Google Calendar events not appearing?**
→ Double-check that you shared your calendar with the service account email address.
