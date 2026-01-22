# CloneForge Deployment Guide
# Complete hosting and deployment instructions for server-side website cloning

## 🎯 Why Server-Side Hosting?

**Client-Side Limitation:**
- Browsers block cross-origin requests (CORS)
- Can't fetch external websites directly from JavaScript
- Limited by same-origin policy

**Server-Side Solution:**
- No CORS restrictions
- Full control over request headers
- Can render JavaScript-heavy pages
- Download and process any web content

## 🏆 Recommended Hosting Platforms

### Tier 1: Easiest Setup

#### 1. Railway (https://railway.app)
**Best for: Quick deployment, hobby projects**

**Steps:**
```
1. Go to railway.app and sign up with GitHub
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your cloneforge repository
4. Railway auto-detects Node.js settings
5. Click "Deploy"

Environment Variables (if needed):
- PORT: 3001
- NODE_ENV: production
```

**Pricing:**
- Free tier: 500 hours/month
- Paid: ~$5-20/month

**Pros:**
- Auto-detects Node.js
- Simple GitHub integration
- Good performance

**Cons:**
- Puppeteer may need extra configuration

---

#### 2. Render (https://render.com)
**Best for: Reliable Node.js hosting**

**Steps:**
```
1. Sign up at render.com
2. Connect GitHub repository
3. Create "Web Service"
4. Configure:
   - Build Command: npm install
   - Start Command: node server.js
   - Plan: Free
5. Create and Deploy

Environment Variables:
PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=false
```

**Pricing:**
- Free tier available
- Paid: $7+/month

**Pros:**
- Excellent Node.js support
- Stable and reliable
- Good documentation

**Cons:**
- Cold starts can be slow
- Build timeout issues possible

---

### Tier 2: Full Control

#### 3. DigitalOcean Droplet (VPS)
**Best for: Maximum control, production use**

**Steps:**
```bash
# Connect to your server
ssh root@your-server-ip

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Install PM2 for process management
npm install -g pm2

# Clone and setup
git clone https://github.com/YOUR_USERNAME/cloneforge.git
cd cloneforge
npm install

# Start with PM2
pm2 start server.js --name cloneforge
pm2 startup
pm2 save

# Setup nginx reverse proxy (optional but recommended)
apt install nginx
# Configure nginx to forward port 80 to 3001
```

**Pricing:**
- Starts at $4/month (Basic Droplet)
- $6/month recommended (1GB RAM minimum for Puppeteer)

**Pros:**
- Full server control
- No platform restrictions
- Best for production

**Cons:**
- Requires server management skills
- Manual maintenance required

---

#### 4. DigitalOcean App Platform
**Best for: Heroku-like experience on DigitalOcean**

**Steps:**
```
1. Go to cloud.digitalocean.com
2. Create "App" → "GitHub Source"
3. Select your repository
4. Configure:
   - Resource Type: Web Service
   - Build Command: npm install
   - Run Command: node server.js
   - Plan: Basic ($5/month)
5. Deploy
```

**Pricing:**
- Starts at $5/month
- Pay for what you use

**Pros:**
- Managed platform
- Scales automatically
- Good performance

**Cons:**
- Less control than Droplet
- Cost can add up

---

### Tier 3: Budget Options

#### 5. Hetzner Cloud (https://hetzner.com)
**Best for: Best price/performance ratio**

**Pricing:**
- CX11: ~€2.49/month (1 vCPU, 2GB RAM)
- CX22: ~€4.49/month (2 vCPU, 4GB RAM)

**Setup:**
```bash
# Similar to DigitalOcean but cheaper
# Use same commands as DigitalOcean Droplet
```

**Pros:**
- Very affordable
- Good performance
- European-based (good GDPR compliance)

**Cons:**
- Requires more setup
- No built-in GitHub integration

---

#### 6. Contabo (https://contabo.com)
**Best for: Budget VPS**

**Pricing:**
- VPS S: €4.99/month (2 vCPU, 4GB RAM)
- VPS M: €7.99/month (4 vCPU, 8GB RAM)

**Pros:**
- Very cheap
- Good specs

**Cons:**
- Based in Germany
- Limited support

---

## 📋 Quick Deployment Checklist

### Before Deployment

- [ ] Test locally: `npm start` → `http://localhost:3001`
- [ ] Verify cloning works with test URLs
- [ ] Push to GitHub
- [ ] Remove any test files

### Deployment Steps

1. **Choose hosting platform** (recommend Railway or Render)
2. **Connect GitHub** repository
3. **Configure build/start commands**
4. **Set environment variables** if needed
5. **Deploy and test**
6. **Set custom domain** (optional)

### Post-Deployment Testing

```bash
# Test the live API
curl -X POST https://your-domain.com/api/clone \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

# Should return ZIP file or JSON response
```

---

## 🔧 Troubleshooting

### Puppeteer Issues

**Problem:** Puppeteer won't start on hosting platform

**Solution:**
```javascript
// Add to server.js - Enhanced Puppeteer configuration
const browser = await puppeteer.launch({
    headless: true,
    args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-sync',
        '--disable-translate',
        '--metrics-recording-only',
        '--mute-audio',
        '--no-first-run',
        '--safebrowsing-disable-auto-update'
    ],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    ignoreHTTPSErrors: true
});
```

### Memory Issues

**Problem:** Server runs out of memory

**Solution:**
```javascript
// Add memory limit to Puppeteer
const browser = await puppeteer.launch({
    // ... args above
    protocolTimeout: 30000,
    dumpio: false
});

// Close browser immediately after use
await page.close();
await browser.close();
```

### Timeout Issues

**Problem:** Page takes too long to load

**Solution:**
```javascript
// Increase timeout
await page.goto(url, {
    waitUntil: 'networkidle2',
    timeout: 120000 // 2 minutes
});
```

---

## 💰 Cost Comparison

| Platform      | Free Tier      | Paid Starting  | Best For              |
|---------------|----------------|----------------|-----------------------|
| Railway       | 500 hours      | $5/month       | Quick deployment      |
| Render        | Yes            | $7/month       | Reliable hosting      |
| DigitalOcean  | $0 trial       | $4/month       | Full control          |
| Hetzner       | No             | €2.49/month    | Best value            |
| Contabo       | No             | €4.99/month    | Budget option         |

---

## 🚀 My Recommendation

**For You (Starting Out):**
1. **Start with Railway** - Easiest setup, works out of box
2. **If Railway has issues, use Render** - More reliable for Node.js

**For Production:**
1. **DigitalOcean Droplet** - Best control and performance
2. **Hetzner** - Best price/performance

**Minimum Requirements:**
- 1GB RAM minimum (Puppeteer needs memory)
- 1 vCPU
- Node.js 16+
- 10GB storage

---

## 📝 GitHub Upload Instructions

```bash
# 1. Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit: CloneForge website cloning platform"

# 2. Create GitHub repository
# Go to github.com → New Repository → cloneforge

# 3. Push to GitHub
git remote add origin https://github.com/YOUR_USERNAME/cloneforge.git
git branch -M main
git push -u origin main

# 4. Tag release (optional)
git tag v1.0.0
git push origin v1.0.0
```

---

## 🔗 Useful Links

- **Railway:** https://railway.app
- **Render:** https://render.com
- **DigitalOcean:** https://digitalocean.com
- **Hetzner:** https://hetzner.com
- **Contabo:** https://contabo.com
- **Node.js:** https://nodejs.org
- **Puppeteer:** https://pptr.dev

---

**Need help?** Open an issue on GitHub or check the main README.md for more details.
