/**
 * Main - Orchestrates the application
 */

async function loadRepository() {
    const repoUrl = document.getElementById('repoUrl').value.trim();
    
    if (!repoUrl) {
        showError('Please enter a repository URL');
        return;
    }

    const fileListDiv = document.getElementById('fileList');
    fileListDiv.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading repository...</p></div>';
    renderer.clearOutput();

    try {
        // Load files from repository
        renderer.logOutput('Fetching repository...');
        const files = await fileManager.loadRepository(repoUrl);

        if (files.length === 0) {
            throw new Error('No files found in repository');
        }

        renderer.logOutput(`✓ Loaded ${files.length} files from repository`);

        // Display file list
        displayFileList(files);

        // Render repository
        renderer.logOutput('Rendering files...');
        await renderer.renderRepository(files);
        renderer.logOutput('✓ Rendering complete');

    } catch (error) {
        renderer.showError(error.message);
        fileListDiv.innerHTML = `<div class="error">${error.message}</div>`;
        console.error(error);
    }
}

/**
 * Display list of files in the file panel
 */
function displayFileList(files) {
    const fileListDiv = document.getElementById('fileList');
    
    if (files.length === 0) {
        fileListDiv.innerHTML = '<p style="color: #999;">No files found</p>';
        return;
    }

    // Group files by type
    const filesByType = {};
    files.forEach(file => {
        if (!filesByType[file.type]) {
            filesByType[file.type] = [];
        }
        filesByType[file.type].push(file);
    });

    // Sort types
    const typeOrder = ['html', 'css', 'javascript', 'json', 'markdown', 'text', 'unknown'];
    const sortedTypes = Object.keys(filesByType).sort((a, b) => {
        return typeOrder.indexOf(a) - typeOrder.indexOf(b);
    });

    let html = '';
    
    sortedTypes.forEach(type => {
        const typeFiles = filesByType[type];
        html += `<div style="margin-bottom: 16px;">
            <div style="font-weight: 600; color: #667eea; font-size: 12px; margin-bottom: 8px; text-transform: uppercase;">
                ${getTypeIcon(type)} ${type} (${typeFiles.length})
            </div>`;
        
        typeFiles.forEach(file => {
            html += `<div class="file-item" onclick="selectFile('${file.path}')">
                <span>${file.name}</span>
                <span class="file-type">${formatFileSize(file.size)}</span>
            </div>`;
        });
        
        html += '</div>';
    });

    fileListDiv.innerHTML = html;
}

/**
 * Handle file selection
 */
function selectFile(path) {
    const file = fileManager.getFile(path);
    if (!file) return;

    // Update UI
    document.querySelectorAll('.file-item').forEach(el => {
        el.classList.remove('active');
    });
    event.target.closest('.file-item').classList.add('active');

    // Display file content
    displayFileContent(file);
}

/**
 * Display file content in output panel
 */
function displayFileContent(file) {
    const output = document.getElementById('output');
    output.style.display = 'block';
    
    const content = escapeHtml(file.content);
    const lineNumbers = file.content.split('\n').map((_, i) => i + 1).join('\n');
    
    output.innerHTML = `
        <div style="font-weight: 600; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #e0e0e0;">
            📄 ${file.name} (${file.type})
        </div>
        <div style="display: flex; gap: 12px;">
            <div style="color: #999; text-align: right; user-select: none; line-height: 1.6;">${lineNumbers}</div>
            <div style="flex: 1; line-height: 1.6; overflow-x: auto;"><code>${content}</code></div>
        </div>
    `;
}

/**
 * Get emoji icon for file type
 */
function getTypeIcon(type) {
    const icons = {
        'html': '🌐',
        'css': '🎨',
        'javascript': '⚙️',
        'typescript': '📘',
        'python': '🐍',
        'json': '📋',
        'markdown': '📝',
        'text': '📄',
        'image': '🖼️',
        'unknown': '📦'
    };
    return icons[type] || '📄';
}

/**
 * Format file size
 */
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + 'B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB';
    return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
}

/**
 * Escape HTML for display
 */
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Show error message
 */
function showError(message) {
    const output = document.getElementById('output');
    output.style.display = 'block';
    output.innerHTML = `<div class="error">${message}</div>`;
}

/**
 * Allow Enter key to load repository
 */
document.addEventListener('DOMContentLoaded', function() {
    const repoInput = document.getElementById('repoUrl');
    repoInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            loadRepository();
        }
    });
});
