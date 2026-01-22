/**
 * CloneForge - Website Cloning Server
 * Real web scraping with Puppeteer and asset extraction
 */

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const archiver = require('archiver');
const path = require('path');
const fs = require('fs');
const {
    v4: uuidv4
} = require('uuid');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({
    limit: '50mb'
}));
app.use(express.static('public'));

// Proxy endpoint to bypass CORS
app.get('/api/proxy', async (req, res) => {
    const {
        url
    } = req.query;
    if (!url) return res.status(400).send('URL required');

    try {
        const response = await axios.get(url, {
            responseType: 'arraybuffer',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            timeout: 30000
        });

        if (response.headers['content-type']) {
            res.setHeader('Content-Type', response.headers['content-type']);
        }

        res.send(response.data);
    } catch (error) {
        // console.error(`Proxy error for ${url}:`, error.message);
        res.status(500).send('Proxy failed: ' + error.message);
    }
});

// Store for active cloning jobs
const cloneJobs = new Map();

// Utility: Download file
async function downloadFile(url, filepath) {
    try {
        const response = await axios({
            url,
            method: 'GET',
            responseType: 'arraybuffer',
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
            }
        });

        // Ensure directory exists
        const dir = path.dirname(filepath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, {
                recursive: true
            });
        }

        fs.writeFileSync(filepath, response.data);
        return true;
    } catch (error) {
        console.error(`Failed to download ${url}:`, error.message);
        return false;
    }
}

// Utility: Get filename from URL
function getFilenameFromUrl(url, defaultExt = '') {
    try {
        const urlObj = new URL(url);
        let pathname = urlObj.pathname;

        // Handle empty pathname or root
        if (!pathname || pathname === '/') {
            return `index${defaultExt}`;
        }

        // Get last segment
        const segments = pathname.split('/').filter(s => s);
        let filename = segments[segments.length - 1] || `index${defaultExt}`;

        // Add extension if missing
        if (!path.extname(filename) && defaultExt) {
            filename += defaultExt;
        }

        // Sanitize filename
        filename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');

        return filename;
    } catch {
        return `file${defaultExt}`;
    }
}

// Utility: Determine content type
function getContentType(ext) {
    const types = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'application/javascript',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.woff': 'font/woff',
        '.woff2': 'font/woff2',
        '.ttf': 'font/ttf',
        '.eot': 'application/vnd.ms-fontobject'
    };
    return types[ext.toLowerCase()] || 'application/octet-stream';
}

// Utility: Get extension from content type
function getExtensionFromContentType(contentType) {
    const types = {
        'text/html': '.html',
        'text/css': '.css',
        'application/javascript': '.js',
        'application/json': '.json',
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'image/gif': '.gif',
        'image/svg+xml': '.svg',
        'image/x-icon': '.ico',
        'font/woff': '.woff',
        'font/woff2': '.woff2',
        'font/ttf': '.ttf',
        'application/vnd.ms-fontobject': '.eot'
    };
    return types[contentType] || '';
}

// Utility: Make URL absolute
function makeAbsoluteUrl(url, baseUrl) {
    if (!url) return null;

    // Already absolute
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    // Protocol relative
    if (url.startsWith('//')) {
        return 'https:' + url;
    }

    // Root relative
    if (url.startsWith('/')) {
        const base = new URL(baseUrl);
        return `${base.protocol}//${base.host}${url}`;
    }

    // Relative
    const base = new URL(baseUrl);
    const basePath = base.pathname.split('/').slice(0, -1).join('/');
    return `${base.protocol}//${base.host}${basePath}/${url}`;
}

// Clone endpoint
app.post('/api/clone', async (req, res) => {
    const {
        url
    } = req.body;

    if (!url) {
        return res.status(400).json({
            error: 'URL is required'
        });
    }

    // Validate URL
    try {
        new URL(url);
    } catch {
        return res.status(400).json({
            error: 'Invalid URL format'
        });
    }

    const jobId = uuidv4();
    const job = {
        id: jobId,
        url,
        status: 'processing',
        progress: 0,
        logs: [],
        startTime: Date.now()
    };

    cloneJobs.set(jobId, job);

    // Send immediate response with job ID
    res.json({
        jobId,
        message: 'Cloning started'
    });

    // Process in background
    processCloneJob(jobId, url);
});

// Get job status
app.get('/api/status/:jobId', (req, res) => {
    const job = cloneJobs.get(req.params.jobId);
    if (!job) {
        return res.status(404).json({
            error: 'Job not found'
        });
    }
    res.json(job);
});

// Download ZIP endpoint
app.get('/api/download/:jobId', async (req, res) => {
    const job = cloneJobs.get(req.params.jobId);
    if (!job || job.status !== 'completed') {
        return res.status(404).json({
            error: 'Clone not ready'
        });
    }

    const zipPath = path.join(__dirname, 'clones', `${jobId}.zip`);
    if (!fs.existsSync(zipPath)) {
        return res.status(404).json({
            error: 'ZIP file not found'
        });
    }

    const filename = `cloned-${new URL(job.url).hostname}.zip`;
    res.download(zipPath, filename);
});

// Serve cloned files for preview
app.use('/clones', express.static(path.join(__dirname, 'temp')));

// Get project files (for editor)
app.get('/api/job/:jobId/files', async (req, res) => {
    const { jobId } = req.params;
    const job = cloneJobs.get(jobId);
    
    if (!job || job.status !== 'completed') {
        return res.status(404).json({ error: 'Job not ready' });
    }
    
    const projectDir = path.join(__dirname, 'temp', jobId);
    
    try {
        const files = {};
        
        // Helper to process directory
        function processDir(dir, baseDir) {
            if (!fs.existsSync(dir)) return;
            const items = fs.readdirSync(dir);
            
            items.forEach(item => {
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory()) {
                    processDir(fullPath, baseDir);
                } else {
                    const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
                    const ext = path.extname(item);
                    const type = getContentType(ext);
                    
                    // Only read text files for editor
                    if (type.startsWith('text/') || type.includes('javascript') || type.includes('json') || type.includes('xml')) {
                        files[relativePath] = {
                            name: relativePath,
                            type: getSimpleType(ext),
                            content: fs.readFileSync(fullPath, 'utf8')
                        };
                    } else if (type.startsWith('image/')) {
                        files[relativePath] = {
                            name: relativePath,
                            type: 'image',
                            url: `/clones/${jobId}/${relativePath}`
                        };
                    }
                }
            });
        }
        
        processDir(projectDir, projectDir);
        res.json({ files, projectName: job.projectName });
        
    } catch (error) {
        res.status(500).json({ error: 'Failed to read project files: ' + error.message });
    }
});

function getSimpleType(ext) {
    if (['.html', '.htm'].includes(ext)) return 'html';
    if (['.css'].includes(ext)) return 'css';
    if (['.js', '.mjs'].includes(ext)) return 'js';
    if (['.json'].includes(ext)) return 'json';
    if (['.md'].includes(ext)) return 'markdown';
    return 'text';
}

// Process cloning job
async function processCloneJob(jobId, targetUrl) {
    const job = cloneJobs.get(jobId);
    if (!job) return;

    function log(message, type = 'info') {
        const entry = {
            timestamp: new Date().toISOString(),
            message,
            type
        };
        job.logs.push(entry);
        job.progress = Math.min(job.progress + 5, 95);
        console.log(`[${jobId.slice(0, 8)}] ${message}`);
    }

    const baseUrlObj = new URL(targetUrl);
    const projectDir = path.join(__dirname, 'temp', jobId);
    const assetsDir = path.join(projectDir, 'assets');
    const clonesDir = path.join(__dirname, 'clones');

    try {
        // Create directories
        fs.mkdirSync(assetsDir, {
            recursive: true
        });
        fs.mkdirSync(clonesDir, {
            recursive: true
        });

        log('Initializing browser...');

        // Dynamic import puppeteer
        let puppeteer;
        try {
            puppeteer = require('puppeteer');
        } catch (e) {
            log('Puppeteer not available, using fallback method', 'warning');
            await fallbackClone(jobId, targetUrl, projectDir, assetsDir, log);
            return;
        }

        log('Launching headless browser...');

        const browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--disable-gpu',
                '--window-size=1920,1080'
            ]
        });

        log('Navigating to page...');

        const page = await browser.newPage();

        // Set viewport
        await page.setViewport({
            width: 1920,
            height: 1080
        });

        // Set user agent
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        // Navigate with retry
        let retries = 3;
        while (retries > 0) {
            try {
                await page.goto(targetUrl, {
                    waitUntil: 'networkidle2',
                    timeout: 60000
                });
                break;
            } catch (e) {
                retries--;
                if (retries === 0) throw e;
                log(`Retrying... (${retries} attempts left)`, 'warning');
                await new Promise(r => setTimeout(r, 2000));
            }
        }

        log('Page loaded, extracting content...');

        // Get rendered HTML
        const html = await page.content();
        job.progress = 30;

        // Get page title
        const title = await page.title();
        job.projectName = title || 'Cloned Website';

        log('Parsing HTML and extracting assets...');

        // Parse HTML with Cheerio
        const $ = cheerio.load(html, {
            decodeEntities: true,
            lowerCaseTags: false,
            lowerCaseAttributes: false
        });

        // Track downloaded assets
        const downloadedAssets = new Map();
        const usedFilenames = new Set();

        // Helper to get unique filename
        function getUniqueFilename(baseName) {
            let filename = baseName;
            let counter = 1;
            while (usedFilenames.has(filename)) {
                const ext = path.extname(baseName);
                const name = path.basename(baseName, ext);
                filename = `${name}-${counter}${ext}`;
                counter++;
            }
            usedFilenames.add(filename);
            return filename;
        }

        // Download and rewrite function
        async function processAsset(element, attr, defaultExt, isCssUrl = false) {
            let originalUrl = $(element).attr(attr);

            if (!originalUrl) return;

            // Skip data URIs and external CDNs we don't want to download
            if (originalUrl.startsWith('data:')) return;
            if (originalUrl.startsWith('mailto:')) return;
            if (originalUrl.startsWith('tel:')) return;

            // Skip external CDN links (optional)
            const urlObj = new URL(originalUrl, targetUrl);
            if (urlObj.hostname !== baseUrlObj.hostname &&
                !originalUrl.startsWith('/') &&
                !originalUrl.startsWith('./')) {
                return;
            }

            const absoluteUrl = makeAbsoluteUrl(originalUrl, targetUrl);
            if (!absoluteUrl) return;

            // Check if already downloaded
            if (downloadedAssets.has(absoluteUrl)) {
                const localPath = downloadedAssets.get(absoluteUrl);
                $(element).attr(attr, localPath);
                return;
            }

            // Determine filename
            let ext = path.extname(new URL(absoluteUrl).pathname) || defaultExt;
            if (isCssUrl) {
                // Extract URL from CSS url()
                const urlMatch = originalUrl.match(/url\(['"]?([^'")]+)['"]?\)/);
                if (urlMatch) {
                    const cssUrl = urlMatch[1];
                    const absoluteCssUrl = makeAbsoluteUrl(cssUrl, targetUrl);
                    if (absoluteCssUrl) {
                        const cssExt = path.extname(new URL(absoluteCssUrl).pathname) || '.png';
                        ext = cssExt;
                    }
                }
            }

            const filename = getUniqueFilename(getFilenameFromUrl(absoluteUrl, ext));
            const localPath = `./assets/${filename}`;
            const filepath = path.join(assetsDir, filename);

            // Download
            const success = await downloadFile(absoluteUrl, filepath);

            if (success) {
                downloadedAssets.set(absoluteUrl, localPath);
                $(element).attr(attr, localPath);
                log(`Downloaded: ${filename}`);
            }
        }

        // Process stylesheets
        log('Processing stylesheets...');
        const stylesheets = [];
        $('link[rel="stylesheet"]').each(async (i, el) => {
            await processAsset(el, 'href', '.css');
        });

        // Process inline styles (background images, etc.)
        log('Processing inline styles...');
        $('*[style]').each((i, el) => {
            const style = $(el).attr('style');
            if (style) {
                const newStyle = style.replace(/url\(['"]?([^'")]+)['"]?\)/g, (match, url) => {
                    const absoluteUrl = makeAbsoluteUrl(url, targetUrl);
                    if (!absoluteUrl) return match;

                    const ext = path.extname(new URL(absoluteUrl).pathname) || '.png';
                    const filename = getUniqueFilename(getFilenameFromUrl(absoluteUrl, ext));
                    const localPath = `./assets/${filename}`;
                    const filepath = path.join(assetsDir, filename);

                    downloadFile(absoluteUrl, filepath).then(success => {
                        if (success) {
                            downloadedAssets.set(absoluteUrl, localPath);
                            log(`Downloaded style asset: ${filename}`);
                        }
                    });

                    return `url('${localPath}')`;
                });
                $(el).attr('style', newStyle);
            }
        });

        // Process scripts
        log('Processing JavaScript files...');
        $('script[src]').each(async (i, el) => {
            await processAsset(el, 'src', '.js');
        });

        // Process images
        log('Processing images...');
        $('img[src]').each(async (i, el) => {
            await processAsset(el, 'src', '.png');
        });

        // Process video/audio sources
        $('video[src], audio[src], source[src]').each(async (i, el) => {
            await processAsset(el, 'src', '.mp4');
        });

        // Process iframes
        $('iframe[src]').each(async (i, el) => {
            await processAsset(el, 'src', '.html');
        });

        // Process object/embed tags
        $('object[data], embed[src]').each(async (i, el) => {
            await processAsset(el, 'data' in el.attribs ? 'data' : 'src', '.swf');
        });

        job.progress = 60;

        // Wait for downloads to complete
        log('Waiting for asset downloads to complete...');
        await new Promise(r => setTimeout(r, 3000));

        // Fix relative URLs in HTML
        log('Rewriting relative URLs...');

        // Update any remaining relative paths
        $('a[href], area[href]').each((i, el) => {
            let href = $(el).attr('href');
            if (href && !href.startsWith('http') && !href.startsWith('#') && !href.startsWith('mailto:')) {
                if (!href.startsWith('./') && !href.startsWith('../')) {
                    href = './' + href;
                }
                $(el).attr('href', href);
            }
        });

        job.progress = 80;

        // Add base tag to help with relative URLs
        $('head').prepend(`<base href="${targetUrl}">\n`);

        log('Creating ZIP file...');

        // Save HTML
        const htmlPath = path.join(projectDir, 'index.html');
        fs.writeFileSync(htmlPath, $.html());

        // Create ZIP
        const zipPath = path.join(clonesDir, `${jobId}.zip`);
        await createZip(projectDir, zipPath);

        job.progress = 100;
        job.status = 'completed';
        job.downloadUrl = `/api/download/${jobId}`;
        job.assetsCount = downloadedAssets.size;
        job.endTime = Date.now();
        job.duration = job.endTime - job.startTime;

        log(`Clone complete! ${downloadedAssets.size} assets downloaded`, 'success');

        // Close browser
        await browser.close();

        // Clean up temp files
        // Clean up temp files
        // fs.rmSync(projectDir, {
        //     recursive: true,
        //     force: true
        // });

    } catch (error) {
        log(`Error: ${error.message}`, 'error');
        job.status = 'failed';
        job.error = error.message;
        job.endTime = Date.now();
    }
}

// Fallback method without Puppeteer
async function fallbackClone(jobId, targetUrl, projectDir, assetsDir, log) {
    const job = cloneJobs.get(jobId);
    const baseUrlObj = new URL(targetUrl);

    try {
        log('Fetching main page...');

        const response = await axios.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 30000
        });

        const html = response.data;
        const $ = cheerio.load(html);

        // Set page title
        const title = $('title').text() || 'Cloned Website';
        job.projectName = title;

        log('Extracting and downloading assets...');

        const downloadedAssets = new Map();
        const usedFilenames = new Set();

        function getUniqueFilename(baseName) {
            let filename = baseName;
            let counter = 1;
            while (usedFilenames.has(filename)) {
                const ext = path.extname(baseName);
                const name = path.basename(baseName, ext);
                filename = `${name}-${counter}${ext}`;
                counter++;
            }
            usedFilenames.add(filename);
            return filename;
        }

        // Download stylesheets
        $('link[rel="stylesheet"]').each(async (i, el) => {
            const href = $(el).attr('href');
            if (href) {
                const absoluteUrl = makeAbsoluteUrl(href, targetUrl);
                if (absoluteUrl && new URL(absoluteUrl).hostname === baseUrlObj.hostname) {
                    const filename = getUniqueFilename(getFilenameFromUrl(absoluteUrl, '.css'));
                    const filepath = path.join(assetsDir, filename);
                    const success = await downloadFile(absoluteUrl, filepath);
                    if (success) {
                        $(el).attr('href', `./assets/${filename}`);
                        downloadedAssets.set(absoluteUrl, `./assets/${filename}`);
                        log(`Downloaded: ${filename}`);
                    }
                }
            }
        });

        // Download scripts
        $('script[src]').each(async (i, el) => {
            const src = $(el).attr('src');
            if (src) {
                const absoluteUrl = makeAbsoluteUrl(src, targetUrl);
                if (absoluteUrl && new URL(absoluteUrl).hostname === baseUrlObj.hostname) {
                    const filename = getUniqueFilename(getFilenameFromUrl(absoluteUrl, '.js'));
                    const filepath = path.join(assetsDir, filename);
                    const success = await downloadFile(absoluteUrl, filepath);
                    if (success) {
                        $(el).attr('src', `./assets/${filename}`);
                        downloadedAssets.set(absoluteUrl, `./assets/${filename}`);
                        log(`Downloaded: ${filename}`);
                    }
                }
            }
        });

        // Download images
        $('img[src]').each(async (i, el) => {
            const src = $(el).attr('src');
            if (src) {
                const absoluteUrl = makeAbsoluteUrl(src, targetUrl);
                if (absoluteUrl && new URL(absoluteUrl).hostname === baseUrlObj.hostname) {
                    const filename = getUniqueFilename(getFilenameFromUrl(absoluteUrl, '.png'));
                    const filepath = path.join(assetsDir, filename);
                    const success = await downloadFile(absoluteUrl, filepath);
                    if (success) {
                        $(el).attr('src', `./assets/${filename}`);
                        downloadedAssets.set(absoluteUrl, `./assets/${filename}`);
                        log(`Downloaded: ${filename}`);
                    }
                }
            }
        });

        // Wait for downloads
        await new Promise(r => setTimeout(r, 2000));

        // Save HTML
        const htmlPath = path.join(projectDir, 'index.html');
        fs.writeFileSync(htmlPath, $.html());

        // Create ZIP
        const clonesDir = path.join(__dirname, 'clones');
        fs.mkdirSync(clonesDir, {
            recursive: true
        });
        const zipPath = path.join(clonesDir, `${jobId}.zip`);
        await createZip(projectDir, zipPath);

        job.status = 'completed';
        job.downloadUrl = `/api/download/${jobId}`;
        job.assetsCount = downloadedAssets.size;
        job.progress = 100;
        job.endTime = Date.now();
        job.duration = job.endTime - job.startTime;

        log(`Clone complete! ${downloadedAssets.size} assets downloaded`, 'success');

        // Clean up
        // Clean up
        // fs.rmSync(projectDir, {
        //     recursive: true,
        //     force: true
        // });

    } catch (error) {
        log(`Error: ${error.message}`, 'error');
        job.status = 'failed';
        job.error = error.message;
    }
}

// Create ZIP file
async function createZip(sourceDir, outputPath) {
    return new Promise((resolve, reject) => {
        const archive = archiver('zip', {
            zlib: {
                level: 9
            }
        });

        const output = fs.createWriteStream(outputPath);

        output.on('close', () => {
            console.log(`ZIP created: ${outputPath} (${archive.pointer()} bytes)`);
            resolve();
        });

        output.on('error', reject);

        archive.pipe(output);
        archive.directory(sourceDir, false);
        archive.finalize();
    });
}

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

// Cleanup old jobs
setInterval(() => {
    const now = Date.now();
    for (const [jobId, job] of cloneJobs.entries()) {
        // Remove completed jobs older than 1 hour
        if (job.endTime && (now - job.endTime) > 3600000) {
            cloneJobs.delete(jobId);
        }
        // Remove failed jobs older than 30 minutes
        if (job.status === 'failed' && (now - job.startTime) > 1800000) {
            cloneJobs.delete(jobId);
        }
    }
}, 300000); // Every 5 minutes

// Start server
app.listen(PORT, () => {
    console.log(`CloneForge Server running on http://localhost:${PORT}`);
    console.log('Ready to clone websites!');
});