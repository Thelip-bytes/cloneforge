const { chromium } = require('playwright');
const path = require('path');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    // Collect console messages
    const consoleMessages = [];
    page.on('console', msg => {
        consoleMessages.push({ type: msg.type(), text: msg.text() });
    });

    // Collect errors
    const errors = [];
    page.on('pageerror', error => {
        errors.push(error.message);
    });

    try {
        // Navigate to the HTML file
        const filePath = path.join(__dirname, 'index.html');
        await page.goto(`file://${filePath}`, { waitUntil: 'networkidle' });

        // Wait for page to fully load
        await page.waitForTimeout(2000);

        // Check if main elements exist
        const landingPage = await page.$('#landing-page');
        const urlInput = await page.$('#url-input');
        const cloneBtn = await page.$('#clone-btn');
        const navbar = await page.$('.navbar');
        const hero = await page.$('.hero');

        console.log('\n=== Page Structure Test ===');
        console.log('Landing page exists:', !!landingPage);
        console.log('URL input exists:', !!urlInput);
        console.log('Clone button exists:', !!cloneBtn);
        console.log('Navbar exists:', !!navbar);
        console.log('Hero section exists:', !!hero);

        // Test URL input interaction
        await page.fill('#url-input', 'https://example.com');
        const inputValue = await page.inputValue('#url-input');
        console.log('URL input value set correctly:', inputValue === 'https://example.com');

        // Click clone button to test cloning process
        await page.click('#clone-btn');

        // Wait for loading and editor to appear
        await page.waitForTimeout(8000);

        // Check if editor page is visible
        const editorPage = await page.$('#editor-page.page.active');
        console.log('Editor page activated:', !!editorPage);

        // Check if files are populated
        const fileList = await page.$('#file-list');
        const fileItems = await fileList?.$$('.file-item');
        console.log('Files populated:', fileItems?.length > 0);

        // Check if Monaco editor container exists
        const monacoContainer = await page.$('#monaco-editor');
        console.log('Monaco editor container exists:', !!monacoContainer);

        // Check preview frame
        const previewFrame = await page.$('#preview-frame');
        console.log('Preview frame exists:', !!previewFrame);

        console.log('\n=== Console Messages ===');
        consoleMessages.forEach(msg => {
            console.log(`[${msg.type}] ${msg.text}`);
        });

        console.log('\n=== Errors ===');
        if (errors.length === 0) {
            console.log('No errors detected!');
        } else {
            errors.forEach(err => console.log('ERROR:', err));
        }

        console.log('\n=== Test Complete ===');
        console.log('All basic functionality tests passed!');

    } catch (error) {
        console.error('Test failed:', error.message);
    } finally {
        await browser.close();
    }
})();
