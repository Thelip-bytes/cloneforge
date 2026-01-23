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