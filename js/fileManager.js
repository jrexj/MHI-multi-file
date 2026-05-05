/**
 * File Manager - Handles fetching and managing files from GitHub repos
 */

class FileManager {
    constructor() {
        this.files = new Map();
        this.currentFile = null;
        this.repoUrl = null;
    }

    /**
     * Parse GitHub URL to get owner and repo
     */
    parseGitHubUrl(url) {
        const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)/);
        if (!match) throw new Error('Invalid GitHub URL format');
        return { owner: match[1], repo: match[2] };
    }

    /**
     * Fetch repository contents from GitHub API
     */
    async fetchRepoContents(owner, repo, path = '') {
        const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents${path ? '/' + path : ''}`;
        
        try {
            const response = await fetch(apiUrl);
            
            if (!response.ok) {
                throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            
            // If it's a file, fetch its content
            if (!Array.isArray(data)) {
                const contentResponse = await fetch(data.download_url);
                const content = await contentResponse.text();
                return [{ ...data, content }];
            }
            
            // If it's a directory, recursively fetch files
            let allFiles = [];
            for (const item of data) {
                if (item.type === 'file') {
                    const fileContent = await fetch(item.download_url).then(r => r.text());
                    allFiles.push({ ...item, content: fileContent });
                } else if (item.type === 'dir') {
                    // Recursively fetch subdirectories
                    const subFiles = await this.fetchRepoContents(owner, repo, item.path);
                    allFiles = allFiles.concat(subFiles);
                }
            }
            
            return allFiles;
        } catch (error) {
            console.error('Error fetching repository:', error);
            throw error;
        }
    }

    /**
     * Load repository and organize files
     */
    async loadRepository(repoUrl) {
        try {
            const { owner, repo } = this.parseGitHubUrl(repoUrl);
            this.repoUrl = repoUrl;
            
            const files = await this.fetchRepoContents(owner, repo);
            
            // Organize files by type and name
            this.files.clear();
            for (const file of files) {
                this.files.set(file.path, {
                    name: file.name,
                    path: file.path,
                    content: file.content,
                    type: this.getFileType(file.name),
                    size: file.size,
                    url: file.html_url
                });
            }
            
            return Array.from(this.files.values());
        } catch (error) {
            console.error('Failed to load repository:', error);
            throw error;
        }
    }

    /**
     * Determine file type based on extension
     */
    getFileType(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const typeMap = {
            'html': 'html',
            'htm': 'html',
            'css': 'css',
            'js': 'javascript',
            'jsx': 'javascript',
            'ts': 'typescript',
            'tsx': 'typescript',
            'py': 'python',
            'json': 'json',
            'md': 'markdown',
            'txt': 'text',
            'xml': 'xml',
            'svg': 'svg',
            'png': 'image',
            'jpg': 'image',
            'jpeg': 'image',
            'gif': 'image',
            'webp': 'image'
        };
        return typeMap[ext] || 'unknown';
    }

    /**
     * Get file by path
     */
    getFile(path) {
        return this.files.get(path);
    }

    /**
     * Get all files
     */
    getAllFiles() {
        return Array.from(this.files.values());
    }

    /**
     * Get files by type
     */
    getFilesByType(type) {
        return Array.from(this.files.values()).filter(f => f.type === type);
    }

    /**
     * Get HTML files
     */
    getHtmlFiles() {
        return this.getFilesByType('html');
    }

    /**
     * Get CSS files
     */
    getCssFiles() {
        return this.getFilesByType('css');
    }

    /**
     * Get JavaScript files
     */
    getJsFiles() {
        return this.getFilesByType('javascript');
    }
}

// Create global instance
const fileManager = new FileManager();
