/**
 * CloneForge - Complete Server-Side Website Cloning Platform
 * Simple UI for server-side cloning with template management
 */

// State Management
const AppState = {
    jobId: null,
    isCloning: false,
    templates: []
};

// DOM Elements
const elements = {
    landingPage: document.getElementById('landing-page'),
    resultsPage: document.getElementById('results-page'),
    templatesPage: document.getElementById('templates-page'),
    urlInput: document.getElementById('url-input'),
    cloneBtn: document.getElementById('clone-btn'),
    loadingOverlay: document.getElementById('loading-overlay'),
    progressBar: document.getElementById('progress-bar'),
    progressText: document.getElementById('progress-text'),
    logsContainer: document.getElementById('logs-container'),
    downloadBtn: document.getElementById('download-btn'),
    saveTemplateBtn: document.getElementById('save-template-btn'),
    templateNameInput: document.getElementById('template-name-input'),
    templateDescInput: document.getElementById('template-desc-input'),
    backToHomeBtn: document.getElementById('back-to-home-btn'),
    viewTemplatesBtn: document.getElementById('view-templates-btn'),
    templatesList: document.getElementById('templates-list'),
    backFromTemplatesBtn: document.getElementById('back-from-templates-btn'),
    toastContainer: document.getElementById('toast-container')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadTemplates();
});

// Event Listeners
function initializeEventListeners() {
    elements.cloneBtn.addEventListener('click', startCloning);
    elements.urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startCloning();
    });
    elements.downloadBtn.addEventListener('click', downloadClone);
    elements.saveTemplateBtn.addEventListener('click', saveAsTemplate);
    elements.backToHomeBtn.addEventListener('click', showLandingPage);
    elements.viewTemplatesBtn.addEventListener('click', showTemplatesPage);
    elements.backFromTemplatesBtn.addEventListener('click', showLandingPage);
}

// Start cloning process
async function startCloning() {
    const url = elements.urlInput.value.trim();
    if (!url) {
        showToast('Please enter a URL', 'error');
        return;
    }

    try {
        new URL(url);
    } catch {
        showToast('Please enter a valid URL', 'error');
        return;
    }

    AppState.isCloning = true;
    elements.cloneBtn.disabled = true;
    elements.cloneBtn.innerHTML = '<span class="spinner"></span> Cloning...';
    elements.loadingOverlay.classList.remove('hidden');

    try {
        const response = await fetch('/api/clone', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error);

        AppState.jobId = data.jobId;
        pollJobStatus();

    } catch (error) {
        showToast('Failed to start cloning: ' + error.message, 'error');
        resetCloningState();
    }
}

// Poll job status
function pollJobStatus() {
    const poll = async () => {
        try {
            const response = await fetch(`/api/status/${AppState.jobId}`);
            const job = await response.json();

            updateProgress(job);

            if (job.status === 'completed') {
                showResultsPage(job);
            } else if (job.status === 'failed') {
                showToast('Cloning failed: ' + job.error, 'error');
                resetCloningState();
            } else {
                setTimeout(poll, 2000);
            }
        } catch (error) {
            showToast('Error checking status: ' + error.message, 'error');
            resetCloningState();
        }
    };
    poll();
}

// Update progress display
function updateProgress(job) {
    elements.progressBar.style.width = `${job.progress}%`;
    elements.progressText.textContent = `${job.progress}%`;

    // Update logs
    elements.logsContainer.innerHTML = job.logs.map(log =>
        `<div class="log-entry log-${log.type}">${log.message}</div>`
    ).join('');
}

// Show results page
function showResultsPage(job) {
    elements.loadingOverlay.classList.add('hidden');
    elements.landingPage.classList.add('hidden');
    elements.resultsPage.classList.remove('hidden');

    document.getElementById('results-title').textContent = job.projectName || 'Cloned Website';
    document.getElementById('results-url').textContent = job.url;
    document.getElementById('results-assets').textContent = job.assetsCount || 0;
    document.getElementById('results-duration').textContent = Math.round((job.duration || 0) / 1000);

    resetCloningState();
}

// Download clone
function downloadClone() {
    if (!AppState.jobId) return;
    window.open(`/api/download/${AppState.jobId}`, '_blank');
}

// Save as template
async function saveAsTemplate() {
    if (!AppState.jobId) return;

    const name = elements.templateNameInput.value.trim() || 'My Template';
    const description = elements.templateDescInput.value.trim() || '';

    try {
        const response = await fetch(`/api/save-template/${AppState.jobId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error);

        showToast('Template saved successfully!', 'success');
        loadTemplates();

    } catch (error) {
        showToast('Failed to save template: ' + error.message, 'error');
    }
}

// Load templates
async function loadTemplates() {
    try {
        const response = await fetch('/api/templates');
        AppState.templates = await response.json();
        renderTemplates();
    } catch (error) {
        console.error('Failed to load templates:', error);
    }
}

// Render templates list
function renderTemplates() {
    elements.templatesList.innerHTML = AppState.templates.map(template => `
        <div class="template-card">
            <div class="template-header">
                <h3>${template.name}</h3>
                <div class="template-actions">
                    <button onclick="downloadTemplate('${template.id}')" class="btn btn-primary btn-sm">Download</button>
                    <button onclick="deleteTemplate('${template.id}')" class="btn btn-ghost btn-sm">Delete</button>
                </div>
            </div>
            <p class="template-description">${template.description}</p>
            <div class="template-meta">
                <span>From: ${template.originalUrl}</span>
                <span>Assets: ${template.assetsCount}</span>
                <span>Created: ${new Date(template.createdAt).toLocaleDateString()}</span>
            </div>
        </div>
    `).join('');
}

// Download template
function downloadTemplate(templateId) {
    window.open(`/api/template/${templateId}/download`, '_blank');
}

// Delete template
async function deleteTemplate(templateId) {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
        const response = await fetch(`/api/template/${templateId}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Failed to delete template');

        showToast('Template deleted successfully', 'success');
        loadTemplates();
    } catch (error) {
        showToast('Failed to delete template: ' + error.message, 'error');
    }
}

// Navigation
function showLandingPage() {
    elements.resultsPage.classList.add('hidden');
    elements.templatesPage.classList.add('hidden');
    elements.landingPage.classList.remove('hidden');
}

function showTemplatesPage() {
    elements.landingPage.classList.add('hidden');
    elements.resultsPage.classList.add('hidden');
    elements.templatesPage.classList.remove('hidden');
}

// Utility functions
function resetCloningState() {
    AppState.isCloning = false;
    AppState.jobId = null;
    elements.cloneBtn.disabled = false;
    elements.cloneBtn.innerHTML = '<span>Clone Website</span>';
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">×</button>
    setTimeout(() => toast.remove(), 5000);
}
                initializeMonacoEditor();
            }
        });
    };
    document.head.appendChild(loaderScript);
}

function initializeMonacoEditor() {
    if (!monacoLoaded || editor) return;

    editor = monaco.editor.create(document.getElementById('monaco-editor'), {
        value: '// Select a file to view its content',
        language: 'html',
        theme: 'vs-dark',
        automaticLayout: true,
        minimap: { enabled: true },
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        lineNumbers: 'on',
        roundedSelection: true,
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        tabSize: 2,
        insertSpaces: true
    });

    editor.onDidChangeModelContent(() => {
        if (AppState.activeFile) {
            AppState.files[AppState.activeFile].content = editor.getValue();
            updateSaveStatus('Saving...');
            clearTimeout(window.saveTimeout);
            window.saveTimeout = setTimeout(() => {
                updateSaveStatus('Saved');
                showToast('Changes saved', 'success');
            }, 1000);
        }
    });

    editor.onDidBlurEditorText(() => refreshPreview());
}

function updateSaveStatus(status) {
    const statusEl = document.querySelector('.save-status');
    if (statusEl) {
        statusEl.textContent = status;
        statusEl.style.color = status === 'Saving...' ? '#f59e0b' : '#10b981';
    }
}

// URL Validation
function isValidUrl(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
}

// Main Cloning Function - REAL Website Cloning
// Main Cloning Function - REAL Website Cloning (Server-Side)
async function startCloning() {
    const url = elements.urlInput.value.trim();

    if (!url) {
        showToast('Please enter a valid URL', 'error');
        return;
    }

    if (!isValidUrl(url)) {
        showToast('Please enter a valid URL starting with http:// or https://', 'error');
        return;
    }

    AppState.clonedUrl = url;
    AppState.isCloning = true;
    AppState.assets = {};

    // Show loading overlay
    elements.loadingOverlay.classList.add('active');
    showLoadingUI();
    
    // Update UI text for server mode
    updateLoadingStep(0, 'Starting server job...', 'active');
    updateLoadingStep(1, 'Browser navigating...', 'pending');
    updateLoadingStep(2, 'Extracting assets...', 'pending');
    updateLoadingStep(3, 'Creating project...', 'pending');
    updateLoadingStep(4, 'Loading editor...', 'pending');

    try {
        // Step 1: Start Server Job
        const startRes = await fetch('/api/clone', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        }).then(r => r.json());

        if (startRes.error) throw new Error(startRes.error);
        
        const jobId = startRes.jobId;
        AppState.jobId = jobId;
        
        // Poll for completion
        let job = null;
        while(true) {
            await new Promise(r => setTimeout(r, 1000));
            const statusRes = await fetch(`/api/status/${jobId}`).then(r => r.json());
            
            if (statusRes.error) throw new Error(statusRes.error);
            job = statusRes;
            
            // Update UI based on progress
            const p = job.progress || 0;
            if (p < 10) {
                 updateLoadingStep(0, 'Starting server job...', 'active');
            } else if (p < 30) {
                updateLoadingStep(0, 'Starting server job...', 'completed');
                updateLoadingStep(1, 'Browser navigating...', 'active');
            } else if (p < 60) {
                updateLoadingStep(1, 'Browser navigating...', 'completed');
                updateLoadingStep(2, 'Extracting assets...', 'active');
            } else if (p < 90) {
                updateLoadingStep(2, 'Extracting assets...', 'completed');
                updateLoadingStep(3, 'Creating project...', 'active');
            } else {
                updateLoadingStep(3, 'Creating project...', 'completed');
                updateLoadingStep(4, 'Finalizing...', 'active');
            }
            
            if (job.status === 'completed') break;
            if (job.status === 'failed') throw new Error(job.error || 'Clone failed on server');
        }

        updateLoadingStep(3, 'Finalizing...', 'completed');
        updateLoadingStep(4, 'Fetching project files...', 'active');

        // Step 2: Fetch Project Files
        const filesRes = await fetch(`/api/job/${jobId}/files`).then(r => r.json());
        if (filesRes.error) throw new Error(filesRes.error);

        AppState.files = filesRes.files;
        AppState.projectName = filesRes.projectName || 'Cloned Website';
        
        updateLoadingStep(4, 'Loading editor...', 'completed');

        // Hide loading
        await new Promise(r => setTimeout(r, 500));
        elements.loadingOverlay.classList.remove('active');
        AppState.isCloning = false;

        // Show editor
        showEditorPage();
        showToast('Cloned successfully on server!', 'success');

    } catch (error) {
        console.error('Cloning error:', error);
        showToast(`Clone failed: ${error.message}`, 'error');
        elements.loadingOverlay.classList.remove('active');
        AppState.isCloning = false;
    }
}

// Show loading UI
function showLoadingUI() {
    const steps = [
        { id: 0, text: 'Fetching website...' },
        { id: 1, text: 'Parsing HTML structure...' },
        { id: 2, text: 'Downloading assets...' },
        { id: 3, text: 'Rewriting URLs...' },
        { id: 4, text: 'Preparing editor...' }
    ];

    elements.loadingSteps.innerHTML = steps.map(step => `
        <div class="loading-step" id="loading-step-${step.id}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none"/>
                <polyline points="12 6 12 12 16 14" fill="none" stroke="currentColor" stroke-width="2"/>
            </svg>
            <span>${step.text}</span>
        </div>
    `).join('');

    // Add progress bar
    const progressHtml = `
        <div class="loading-progress" style="
            max-width: 320px;
            margin: 1.5rem auto 0;
            text-align: center;
        ">
            <div class="progress-bar" style="
                height: 4px;
                background: var(--bg-hover);
                border-radius: 2px;
                overflow: hidden;
            ">
                <div class="progress-fill" style="
                    height: 100%;
                    width: 0%;
                    background: linear-gradient(90deg, var(--primary), var(--gradient-end));
                    transition: width 0.3s ease;
                "></div>
            </div>
            <div class="progress-text" style="
                color: var(--text-muted);
                font-size: 0.75rem;
                margin-top: 0.5rem;
            ">0% complete</div>
        </div>
    `;
    elements.loadingSteps.insertAdjacentHTML('afterend', progressHtml);
}

// Update loading step
function updateLoadingStep(id, text, status) {
    const step = document.getElementById(`loading-step-${id}`);
    if (step) {
        step.className = `loading-step ${status}`;
        step.querySelector('span').textContent = text;

        const svg = step.querySelector('svg');
        if (status === 'completed') {
            svg.innerHTML = '<polyline points="20 6 9 17 4 12"/>';
            svg.style.color = 'var(--success)';
        } else if (status === 'active') {
            svg.innerHTML = '<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none"/><polyline points="12 6 12 12 16 14" fill="none" stroke="currentColor" stroke-width="2"/>';
            svg.style.color = 'var(--primary)';
            // Add spinning animation
            svg.style.animation = 'spin 1s linear infinite';
        }
    }

    // Update progress bar
    const totalSteps = 5;
    const progress = ((id + 1) / totalSteps) * 100;
    const progressFill = document.querySelector('.progress-fill');
    const progressText = document.querySelector('.progress-text');
    if (progressFill) progressFill.style.width = `${progress}%`;
    if (progressText) progressText.textContent = `${Math.round(progress)}% complete`;
}

// Fetch URL through CORS proxy
async function fetchThroughProxy(url) {
    // Try different proxies
    for (const proxy of CORS_PROXIES) {
        try {
            const response = await fetch(proxy + encodeURIComponent(url), {
                method: 'GET',
                headers: {
                    'Accept': 'text/html,application/xhtml+xml',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                timeout: 30000
            });

            if (response.ok) {
                return await response.text();
            }
        } catch (e) {
            console.warn(`Proxy ${proxy} failed:`, e.message);
            continue;
        }
    }

    // If all proxies fail, try direct fetch (may work for some sites)
    try {
        const response = await fetch(url, {
            method: 'GET',
            mode: 'cors',
            timeout: 30000
        });
        if (response.ok) return await response.text();
    } catch (e) {
        console.warn('Direct fetch failed:', e.message);
    }

    return null;
}

// Parse HTML to find all resources
function parseHTMLResources(html, baseUrl) {
    const resources = {
        stylesheets: [],
        scripts: [],
        images: [],
        fonts: [],
        other: []
    };

    // Create temporary DOM
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Find stylesheets
    doc.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        const href = link.getAttribute('href');
        if (href) {
            resources.stylesheets.push(makeAbsoluteUrl(href, baseUrl.href));
        }
    });

    // Find scripts
    doc.querySelectorAll('script[src]').forEach(script => {
        const src = script.getAttribute('src');
        if (src) {
            resources.scripts.push(makeAbsoluteUrl(src, baseUrl.href));
        }
    });

    // Find images
    doc.querySelectorAll('img[src]').forEach(img => {
        const src = img.getAttribute('src');
        if (src) {
            resources.images.push(makeAbsoluteUrl(src, baseUrl.href));
        }
    });

    // Find fonts in CSS (basic pattern matching)
    const cssMatches = html.match(/url\(['"]?([^'")]+)['"]?\)/g) || [];
    cssMatches.forEach(match => {
        const urlMatch = match.match(/url\(['"]?([^'")]+)['"]?\)/);
        if (urlMatch) {
            const fontUrl = urlMatch[1];
            if (fontUrl.match(/\.(woff|woff2|ttf|eot|otf)$/i)) {
                resources.fonts.push(makeAbsoluteUrl(fontUrl, baseUrl.href));
            } else if (fontUrl.match(/fonts\.googleapis\.com/)) {
                // Skip Google Fonts for now
            }
        }
    });

    return resources;
}

// Make URL absolute
function makeAbsoluteUrl(url, baseUrl) {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('//')) return 'https:' + url;
    
    try {
        return new URL(url, baseUrl).href;
    } catch {
        return null;
    }
}

// Download all assets
async function downloadAllAssets(resources, baseUrl) {
    const downloaded = {};
    let count = 0;
    const total = resources.stylesheets.length + resources.scripts.length + 
                  resources.images.length + resources.fonts.length;

    // Download stylesheets
    for (const url of resources.stylesheets) {
        try {
            const content = await fetchThroughProxy(url);
            if (content) {
                const filename = `style-${count++}.css`;
                downloaded[url] = {
                    type: 'css',
                    localPath: `./assets/${filename}`,
                    content: content
                };
                updateLoadingStep(2, `Downloading assets (${count}/${total})...`, 'active');
            }
        } catch (e) {
            console.warn(`Failed to download stylesheet: ${url}`);
        }
    }

    // Download scripts
    for (const url of resources.scripts) {
        try {
            const content = await fetchThroughProxy(url);
            if (content) {
                const filename = `script-${count++}.js`;
                downloaded[url] = {
                    type: 'js',
                    localPath: `./assets/${filename}`,
                    content: content
                };
                updateLoadingStep(2, `Downloading assets (${count}/${total})...`, 'active');
            }
        } catch (e) {
            console.warn(`Failed to download script: ${url}`);
        }
    }

    // Download images (store as data URLs)
    for (const url of resources.images) {
        try {
            const dataUrl = await fetchImageAsDataUrl(url);
            if (dataUrl) {
                const ext = getExtensionFromUrl(url) || '.png';
                const filename = `image-${count++}${ext}`;
                downloaded[url] = {
                    type: 'image',
                    localPath: filename,
                    dataUrl: dataUrl
                };
                updateLoadingStep(2, `Downloading assets (${count}/${total})...`, 'active');
            }
        } catch (e) {
            console.warn(`Failed to download image: ${url}`);
        }
    }

    return downloaded;
}

// Fetch image as data URL
async function fetchImageAsDataUrl(url) {
    for (const proxy of CORS_PROXIES) {
        try {
            const response = await fetch(proxy + encodeURIComponent(url), {
                method: 'GET',
                timeout: 15000
            });

            if (response.ok) {
                const blob = await response.blob();
                return new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.readAsDataURL(blob);
                });
            }
        } catch (e) {
            continue;
        }
    }
    return null;
}

// Get extension from URL
function getExtensionFromUrl(url) {
    try {
        const pathname = new URL(url).pathname;
        const match = pathname.match(/\.([a-zA-Z0-9]+)$/);
        return match ? '.' + match[1].toLowerCase() : '.png';
    } catch {
        return '.png';
    }
}

// Rewrite HTML paths to use local assets
function rewriteHtmlPaths(html, assets, baseUrl) {
    let result = html;

    // Replace stylesheet links
    Object.keys(assets).forEach(originalUrl => {
        const asset = assets[originalUrl];
        if (asset.type === 'css' && asset.localPath) {
            const regex = new RegExp(
                `<link[^>]*href=["']${escapeRegex(originalUrl)}["'][^>]*>`,
                'gi'
            );
            result = result.replace(regex, `<link rel="stylesheet" href="${asset.localPath}">`);
        }
    });

    // Replace script sources
    Object.keys(assets).forEach(originalUrl => {
        const asset = assets[originalUrl];
        if (asset.type === 'js' && asset.localPath) {
            const regex = new RegExp(
                `<script[^>]*src=["']${escapeRegex(originalUrl)}["'][^>]*></script>`,
                'gi'
            );
            result = result.replace(regex, `<script src="${asset.localPath}"></script>`);
        }
    });

    // Replace image sources with data URLs
    Object.keys(assets).forEach(originalUrl => {
        const asset = assets[originalUrl];
        if (asset.type === 'image' && asset.dataUrl) {
            const regex = new RegExp(
                `<img[^>]*src=["']${escapeRegex(originalUrl)}["'][^>]*>`,
                'gi'
            );
            result = result.replace(regex, `<img src="${asset.dataUrl}">`);
        }
    });

    // Remove base tag if present
    result = result.replace(/<base[^>]*>/gi, '');

    // Add base tag to help with relative URLs
    result = result.replace(/<head>/i, `<head>\n    <base href="${baseUrl.href}">`);

    return result;
}

// Escape regex special characters
function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Extract title from HTML
function extractTitle(html) {
    const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    return match ? match[1].trim() : null;
}

// Generate README
function generateReadme(url, title, assets) {
    return `# ${title} - Cloned Website

This website was cloned from: ${url}

## Cloning Information
- **Original URL**: ${url}
- **Cloned Date**: ${new Date().toISOString()}
- **Assets Downloaded**: ${Object.keys(assets).length}

## Files
- \`index.html\` - Main HTML file
${Object.keys(assets).map(a => `- \`assets/\` - Various assets`).join('\n')}

## Notes
- Images have been converted to inline data URLs
- External resources may have been downloaded locally
- Some interactive features may not work offline

## Usage
Open \`index.html\` in a web browser to view the cloned website.
`;
}

// Show Editor Page
function showEditorPage() {
    elements.landingPage.classList.remove('active');
    elements.editorPage.classList.add('active');
    elements.projectName.value = AppState.projectName;
    populateFileList();
    populateTabs();
    selectFile(Object.keys(AppState.files)[0]);

    if (monacoLoaded && !editor) {
        initializeMonacoEditor();
    }
}

// Populate File List
function populateFileList() {
    elements.fileList.innerHTML = Object.values(AppState.files).map(file => `
        <li class="file-item ${file.type} ${file.name === AppState.activeFile ? 'active' : ''}"
            data-file="${file.name}">
            <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${getFileIcon(file.type)}
            </svg>
            <span>${file.name}</span>
        </li>
    `).join('');

    elements.fileList.querySelectorAll('.file-item').forEach(item => {
        item.addEventListener('click', () => selectFile(item.dataset.file));
    });
}

// Get File Icon
function getFileIcon(type) {
    const icons = {
        html: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
        css: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h2"/><path d="M8 17h2"/>',
        js: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/>',
        json: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><text x="8" y="17" font-size="8" fill="currentColor" stroke="none">{ }</text>',
        markdown: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l3 3 3-3"/><path d="M12 12v6"/>'
    };
    return icons[type] || icons.html;
}

// Populate Tabs
function populateTabs() {
    elements.fileTabs.innerHTML = Object.keys(AppState.files).map(fileName => `
        <button class="file-tab ${fileName === AppState.activeTab ? 'active' : ''}"
                data-file="${fileName}">
            <span>${fileName}</span>
            <span class="close-tab" data-file="${fileName}">×</span>
        </button>
    `).join('');

    elements.fileTabs.querySelectorAll('.file-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            if (!e.target.classList.contains('close-tab')) {
                selectFile(tab.dataset.file);
            }
        });
    });

    elements.fileTabs.querySelectorAll('.close-tab').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeFile(btn.dataset.file);
        });
    });
}

// Select File
function selectFile(fileName) {
    if (!AppState.files[fileName]) return;

    AppState.activeFile = fileName;
    AppState.activeTab = fileName;

    elements.fileList.querySelectorAll('.file-item').forEach(item => {
        item.classList.toggle('active', item.dataset.file === fileName);
    });

    elements.fileTabs.querySelectorAll('.file-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.file === fileName);
    });

    const file = AppState.files[fileName];
    const content = file.content;
    const language = getMonacoLanguage(file.type);

    if (editor) {
        editor.setValue(content);
        monaco.editor.setModelLanguage(editor.getModel(), language);
    } else {
        const editorEl = document.getElementById('monaco-editor');
        editorEl.innerHTML = `<pre style="color: #d4d4d4; padding: 1rem; margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 14px; line-height: 1.5; overflow: auto;">${escapeHtml(content)}</pre>`;
    }

    refreshPreview();
}

// Get Monaco Language
function getMonacoLanguage(type) {
    const languages = { html: 'html', css: 'css', js: 'javascript', json: 'json', markdown: 'markdown' };
    return languages[type] || 'plaintext';
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Close File
function closeFile(fileName) {
    const files = Object.keys(AppState.files);
    if (files.length <= 1) {
        showToast('Cannot close the only file', 'error');
        return;
    }

    delete AppState.files[fileName];
    selectFile(Object.keys(AppState.files)[0]);
    populateFileList();
    populateTabs();
    showToast(`Closed ${fileName}`, 'success');
}

// Add New File
function addNewFile() {
    const fileName = prompt('Enter file name (e.g., new-file.html):');
    if (!fileName) return;

    let type = 'html';
    let content = '';

    if (fileName.endsWith('.css')) {
        type = 'css';
        content = `/* ${fileName} */\n\n`;
    } else if (fileName.endsWith('.js')) {
        type = 'js';
        content = `// ${fileName}\n\n`;
    } else if (fileName.endsWith('.json')) {
        type = 'json';
        content = '{\n  \n}\n';
    } else if (fileName.endsWith('.md')) {
        type = 'markdown';
        content = `# ${fileName.replace('.md', '')}\n\n`;
    } else {
        content = `<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>${fileName}</title>\n    <link rel="stylesheet" href="styles.css">\n</head>\n<body>\n    \n</body>\n</html>`;
    }

    AppState.files[fileName] = { name: fileName, type, content };
    populateFileList();
    populateTabs();
    selectFile(fileName);
    showToast(`Created ${fileName}`, 'success');
}

// Refresh Preview
function refreshPreview() {
    if (!AppState.activeFile) return;

    const file = AppState.files[AppState.activeFile];
    let htmlContent = '';

    if (file.type === 'html') {
        let fullHtml = file.content;

        // Inject CSS
        Object.values(AppState.files).forEach(f => {
            if (f.type === 'css') {
                fullHtml = fullHtml.replace(
                    `<link rel="stylesheet" href="${f.name}">`,
                    `<style>\n${f.content}\n</style>`
                );
            }
        });

        // Inject JS
        Object.values(AppState.files).forEach(f => {
            if (f.type === 'js') {
                fullHtml = fullHtml.replace(
                    `<script src="${f.name}"></script>`,
                    `<script>\n${f.content}\n</script>`
                );
            }
        });

        htmlContent = fullHtml;
    } else {
        htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${file.name}</title>
                <style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:2rem;margin:0;background:#f8fafc}pre{background:#1e293b;color:#e2e8f0;padding:1.5rem;border-radius:8px;overflow:auto;font-family:'JetBrains Mono',monospace;font-size:14px;line-height:1.6}</style>
            </head>
            <body>
                <h2 style="margin-bottom:1rem;color:#334155">${file.name}</h2>
                <pre>${escapeHtml(file.content)}</pre>
            </body>
            </html>
        `;
    }

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    elements.previewFrame.src = url;

    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// Export Project
async function exportProject() {
    showToast('Preparing export...', 'info');

    try {
        if (typeof JSZip === 'undefined') {
            // Fallback: download single HTML
            const file = AppState.files['index.html'];
            if (file) {
                downloadFile(`${AppState.projectName.replace(/\s+/g, '-')}.html`, file.content);
                showToast('Exported as HTML file', 'success');
            }
            return;
        }

        const zip = new JSZip();

        // Add files
        Object.values(AppState.files).forEach(file => {
            if (file.name !== 'README.md') {
                zip.file(file.name, file.content);
            }
        });

        // Add assets folder
        const assets = zip.folder('assets');
        
        // Add CSS content
        Object.values(AppState.files).forEach(file => {
            if (file.type === 'css') {
                assets.file(file.name, file.content);
            }
            if (file.type === 'js') {
                assets.file(file.name, file.content);
            }
        });

        // Add README
        const readme = AppState.files['README.md'];
        if (readme) {
            zip.file('README.md', readme.content);
        }

        const blob = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${AppState.projectName.replace(/\s+/g, '-')}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

        showToast('Project exported successfully!', 'success');
    } catch (error) {
        console.error('Export error:', error);
        showToast('Failed to export project', 'error');
    }
}

// Download File Helper
function downloadFile(filename, content) {
    const blob = new Blob([content], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
}

// Return to Landing
function returnToLanding() {
    elements.editorPage.classList.remove('active');
    elements.landingPage.classList.add('active');
    AppState.files = {};
    AppState.activeFile = null;
    elements.urlInput.value = '';
    showToast('Returned to home', 'success');
}

// Toast Notifications
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
        error: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
        info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
    };

    toast.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            ${icons[type] || icons.info}
        </svg>
        <span>${message}</span>
    `;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Utility: Delay
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Console log
console.log('%c CloneForge ', 'color: #6366f1; font-size: 24px; font-weight: bold;');
console.log('Website cloning platform loaded successfully!');
