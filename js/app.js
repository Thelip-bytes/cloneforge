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
    `;
    elements.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}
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
