/**
 * Renderer - Handles rendering HTML, CSS, JS and executing code
 */

class Renderer {
    constructor() {
        this.previewFrame = null;
        this.executionContext = {};
    }

    /**
     * Create an isolated iframe for preview
     */
    createPreviewFrame(containerId) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        
        this.previewFrame = document.createElement('iframe');
        this.previewFrame.style.width = '100%';
        this.previewFrame.style.height = '100%';
        this.previewFrame.style.border = 'none';
        this.previewFrame.sandboxed = true;
        this.previewFrame.sandbox.add('allow-scripts');
        this.previewFrame.sandbox.add('allow-same-origin');
        this.previewFrame.sandbox.add('allow-popups');
        
        container.appendChild(this.previewFrame);
        return this.previewFrame;
    }

    /**
     * Render repository files in preview
     */
    async renderRepository(files) {
        if (!this.previewFrame) {
            this.createPreviewFrame('preview');
        }

        const doc = this.previewFrame.contentDocument || this.previewFrame.contentWindow.document;
        
        // Find HTML file to use as base (prefer index.html)
        let baseHtml = files.find(f => f.name === 'index.html')?.content || 
                       files.find(f => f.type === 'html')?.content ||
                       this.createDefaultHtml();

        // Get CSS content
        const cssFiles = files.filter(f => f.type === 'css');
        const cssContent = cssFiles.map(f => f.content).join('\n');

        // Get JS content
        const jsFiles = files.filter(f => f.type === 'javascript');
        const jsContent = jsFiles.map(f => f.content).join('\n');

        // Parse and modify HTML to include styles and scripts
        const modifiedHtml = this.injectAssetsIntoHtml(baseHtml, cssContent, jsContent, files);

        // Write to iframe
        doc.open();
        doc.write(modifiedHtml);
        doc.close();

        this.logOutput(`✓ Rendered ${files.length} files successfully`);
    }

    /**
     * Create default HTML structure if no HTML files found
     */
    createDefaultHtml() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Multi-File Preview</title>
</head>
<body>
    <div id="app">
        <h1>Multi-File Preview</h1>
        <p>Repository files are loading...</p>
    </div>
</body>
</html>`;
    }

    /**
     * Inject CSS and JS into HTML
     */
    injectAssetsIntoHtml(html, cssContent, jsContent, files) {
        let modified = html;

        // Add CSS before closing </head>
        if (cssContent) {
            const styleTag = `<style>\n${cssContent}\n</style>`;
            modified = modified.replace('</head>', `${styleTag}\n</head>`);
        }

        // Create module system for file references
        const moduleSystem = this.createModuleSystem(files);

        // Add module system and JS before closing </body>
        const scriptTag = `<script>
${moduleSystem}

// User Scripts
${jsContent}
</script>`;
        modified = modified.replace('</body>', `${scriptTag}\n</body>`);

        return modified;
    }

    /**
     * Create a simple module system for cross-file references
     */
    createModuleSystem(files) {
        return `
window.__modules = {};
window.__require = function(path) {
    if (!window.__modules[path]) {
        throw new Error('Module not found: ' + path);
    }
    return window.__modules[path];
};

window.__defineModule = function(path, exports) {
    window.__modules[path] = exports;
};

// CommonJS-like require function
window.require = function(path) {
    // Handle relative paths
    if (path.startsWith('./') || path.startsWith('../')) {
        return window.__require(path);
    }
    return window.__require(path);
};

// ES6 module compatibility helpers
window.module = { exports: {} };
window.exports = window.module.exports;
`;
    }

    /**
     * Log output to console panel
     */
    logOutput(message) {
        const output = document.getElementById('output');
        if (output) {
            output.style.display = 'block';
            const timestamp = new Date().toLocaleTimeString();
            output.innerHTML += `<div>[${timestamp}] ${message}</div>`;
            output.scrollTop = output.scrollHeight;
        }
    }

    /**
     * Clear output
     */
    clearOutput() {
        const output = document.getElementById('output');
        if (output) {
            output.innerHTML = '';
        }
    }

    /**
     * Display error
     */
    showError(message) {
        this.logOutput(`<span style="color: #d32f2f;">✗ Error: ${message}</span>`);
    }
}

// Create global instance
const renderer = new Renderer();
