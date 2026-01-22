# CloneForge - Website Cloning SaaS Platform

A powerful website cloning platform that extracts complete websites including HTML, CSS, JavaScript, and assets. Built with Node.js, Puppeteer, and a modern React-style frontend.

![CloneForge](https://via.placeholder.com/800x400/1e293b/6366f1?text=CloneForge+-+Website+Cloning+Platform)

## 🌟 Features

- **Real Website Cloning** - Actually fetches and extracts websites from URLs
- **Full Asset Extraction** - Downloads HTML, CSS, JavaScript, images, and fonts
- **Code Editor** - Monaco Editor (VS Code engine) with syntax highlighting
- **Live Preview** - See changes instantly as you edit
- **Export Options** - Download as ZIP or single HTML file
- **Dark Theme UI** - Developer-friendly interface
- **Responsive Design** - Works on desktop and mobile

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ 
- npm or yarn
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/cloneforge.git
cd cloneforge

# Install dependencies
npm install

# Start the server
npm start
```

The server will start on `http://localhost:3001`

### Development Mode

```bash
# Run with nodemon for auto-reload
npm run dev
```

## 📁 Project Structure

```
cloneforge/
├── .gitignore          # Git ignore rules
├── package.json        # Dependencies and scripts
├── server.js           # Main Node.js backend server
├── public/             # Frontend files (served by Express)
│   ├── index.html      # Main HTML file
│   ├── css/
│   │   └── styles.css  # Styling
│   ├── js/
│   │   └── app.js      # Frontend JavaScript
│   ├── lib/
│   │   └── jszip.min.js # ZIP creation library
│   └── assets/         # Static assets
└── README.md           # This file
```

## 🔧 How It Works

### Architecture

1. **Frontend** - Modern dark-themed UI with Monaco code editor
2. **Backend** - Express.js server with Puppeteer for web scraping
3. **CORS Handling** - Server-side scraping bypasses CORS restrictions
4. **Asset Management** - Downloads and rewrites all resource paths

### Cloning Process

1. User enters a URL in the web interface
2. Backend launches headless browser (Puppeteer)
3. Page is loaded and fully rendered (including JavaScript)
4. HTML is extracted and parsed with Cheerio
5. All assets (CSS, JS, images) are downloaded
6. Paths are rewritten to use local references
7. Files are zipped and returned to user

```
User Input URL
     ↓
Express Server receives request
     ↓
Puppeteer launches headless browser
     ↓
Page loads with full JavaScript rendering
     ↓
Cheerio parses HTML and finds resources
     ↓
Assets downloaded to temp folder
     ↓
Paths rewritten for local references
     ↓
Files zipped and streamed to user
```

## 🎨 Usage

### Cloning a Website

1. Open `http://localhost:3001` in your browser
2. Enter a URL (e.g., `https://example.com`)
3. Click "Clone Website"
4. Wait for the cloning process to complete
5. View and edit the cloned code in the editor
6. Export your project as ZIP

### Editing Code

- Select files from the sidebar
- Edit code in the Monaco editor
- Preview changes in real-time
- Add new files with the "+ New File" button
- Export when done

### Export Options

- **Download ZIP** - Complete project with all assets
- **Single HTML** - Combined HTML file (simpler)

## 🚢 Deployment

### Recommended Hosting Platforms

#### 1. **Railway** (Easiest)

```bash
# Deploy with Railway CLI
npm install -g railway
railway login
railway init
railway up
```

**Pros:**
- Auto-detects Node.js
- Simple deployment
- Generous free tier

**Cons:**
- May require puppeteer build configuration

#### 2. **Render.com** (Recommended)

1. Connect your GitHub repository
2. Create a Web Service:
   - Build Command: `npm install`
   - Start Command: `node server.js`
3. Set environment variables if needed
4. Deploy

**Pros:**
- Excellent Node.js support
- Free tier available
- Good documentation

**Cons:**
- Cold starts can be slow

#### 3. **DigitalOcean App Platform**

1. Create new app from GitHub
2. Select your repository
3. Configure build and start commands
4. Deploy

**Pros:**
- Full control
- Scalable
- Predictable pricing

**Cons:**
- More complex setup
- Higher cost

#### 4. **DigitalOcean Droplet** (VPS)

```bash
# On your server
sudo apt update
sudo apt install nodejs npm git

# Clone and install
git clone https://github.com/YOUR_USERNAME/cloneforge.git
cd cloneforge
npm install

# Run with PM2
sudo npm install -g pm2
pm2 start server.js
pm2 startup
```

**Pros:**
- Full control
- No platform restrictions
- Best for production

**Cons:**
- Server management required
- Higher maintenance

#### 5. **Heroku** (Legacy, Still Works)

```bash
# Install Heroku CLI
heroku create cloneforge-app
git push heroku main
```

**Note:** Heroku's free tier is discontinued, but paid tiers work.

### Environment Variables

```env
PORT=3001                    # Server port
NODE_ENV=production          # Environment mode
```

### Build for Production

```bash
# Create production build
npm run build

# The frontend is served by Express automatically
npm start
```

## 🛠️ Development

### Adding Features

1. Fork the repository
2. Create a feature branch
3. Make changes
4. Submit pull request

### Testing

```bash
# Run tests
npm test
```

### Debugging

Check server logs for debugging:

```bash
# View server logs
tail -f logs/server.log
```

## 📦 Dependencies

### Core Dependencies

- **express** - Web server framework
- **cors** - Cross-origin resource sharing
- **puppeteer** - Headless browser for scraping
- **cheerio** - jQuery-style HTML parsing
- **archiver** - ZIP file creation
- **axios** - HTTP client for downloads
- **uuid** - Unique ID generation

### Frontend Dependencies

- **Monaco Editor** - VS Code's editor engine
- **JSZip** - ZIP creation in browser

## ⚠️ Limitations & Notes

### What Works Well
- Static websites
- Simple JavaScript sites
- Most landing pages
- Documentation sites

### Limitations
- Pages requiring authentication (can't clone login-protected sites)
- Complex single-page applications (may need adjustments)
- Sites with strong anti-bot protection
- Very large websites (timeout issues)

### Ethical Use
- Only clone websites you have permission to clone
- Respect robots.txt
- Don't overload servers with too many requests
- Use for legitimate purposes only

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Puppeteer](https://pptr.dev/) - Headless Chrome automation
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) - Code editor
- [Cheerio](https://cheerio.js/) - Fast HTML parsing
- [JSZip](https://stuk.github.io/jszip/) - ZIP file creation

## 📞 Support

If you have questions or need help:

- Open an issue on GitHub
- Check the [Wiki](https://github.com/YOUR_USERNAME/cloneforge/wiki)
- Review existing issues

---

**Made with ❤️ by CloneForge Team**
