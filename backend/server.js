const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const mime = require('mime-types');

const app = express();
const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = process.env.UPLOAD_DIR || '/app/uploads';

// Ensure upload directory exists
fs.ensureDirSync(UPLOAD_DIR);

// Middleware
app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      // Use query parameter or body path (body may not be available yet in multipart)
      const relativePath = req.query.path || req.body?.path || '';
      const uploadPath = path.join(UPLOAD_DIR, relativePath);
      fs.ensureDirSync(uploadPath);
      console.log(`Upload destination: ${uploadPath} for file: ${file.originalname}`);
      cb(null, uploadPath);
    } catch (error) {
      console.error('Error setting destination:', error);
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 * 1024 // 10GB limit
  }
});

// Serve uploaded files statically
app.use('/files', express.static(UPLOAD_DIR));

// Get file/folder structure
app.get('/api/files', async (req, res) => {
  try {
    const relativePath = req.query.path || '';
    const fullPath = path.join(UPLOAD_DIR, relativePath);
    
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Path not found' });
    }

    const stats = await fs.stat(fullPath);
    
    if (stats.isFile()) {
      return res.json({
        type: 'file',
        name: path.basename(fullPath),
        path: relativePath,
        size: stats.size,
        modified: stats.mtime,
        mimeType: mime.lookup(fullPath) || 'application/octet-stream'
      });
    }

    const items = await fs.readdir(fullPath);
    const files = [];

    for (const item of items) {
      const itemPath = path.join(fullPath, item);
      const itemStats = await fs.stat(itemPath);
      const itemRelativePath = path.join(relativePath, item).replace(/\\/g, '/');
      
      files.push({
        name: item,
        path: itemRelativePath,
        type: itemStats.isDirectory() ? 'folder' : 'file',
        size: itemStats.isFile() ? itemStats.size : null,
        modified: itemStats.mtime,
        mimeType: itemStats.isFile() ? (mime.lookup(itemPath) || 'application/octet-stream') : null
      });
    }

    // Sort: folders first, then files
    files.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

    res.json({
      type: 'folder',
      path: relativePath,
      items: files
    });
  } catch (error) {
    console.error('Error reading files:', error);
    res.status(500).json({ error: error.message });
  }
});

// Upload single file
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    const relativePath = req.query.path || req.body?.path || '';
    
    console.log('Upload request received:', {
      hasFile: !!req.file,
      fileName: req.file?.originalname,
      fileSize: req.file?.size,
      path: relativePath,
      queryPath: req.query.path,
      bodyPath: req.body?.path
    });
    
    if (!req.file) {
      console.error('No file in request');
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // If file was uploaded to wrong location, move it
    const targetPath = path.join(UPLOAD_DIR, relativePath);
    const currentFilePath = req.file.path;
    const targetFilePath = path.join(targetPath, req.file.filename);
    
    if (currentFilePath !== targetFilePath) {
      await fs.ensureDir(targetPath);
      await fs.move(currentFilePath, targetFilePath, { overwrite: true });
      console.log(`File moved from ${currentFilePath} to ${targetFilePath}`);
    }
    
    console.log(`File uploaded successfully: ${req.file.filename}`);
    res.json({
      message: 'File uploaded successfully',
      file: {
        name: req.file.filename,
        path: relativePath,
        size: req.file.size
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
});

// Upload multiple files
app.post('/api/upload/multiple', upload.array('files', 100), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }
    
    const uploadedFiles = req.files.map(file => ({
      name: file.filename,
      path: req.body.path || '',
      size: file.size
    }));
    
    res.json({
      message: 'Files uploaded successfully',
      files: uploadedFiles
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
});

// Create folder
app.post('/api/folder', async (req, res) => {
  try {
    const { name, path: parentPath } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Folder name is required' });
    }
    
    const parentFullPath = parentPath ? path.join(UPLOAD_DIR, parentPath) : UPLOAD_DIR;
    const folderPath = path.join(parentFullPath, name);
    
    // Check if folder already exists
    if (fs.existsSync(folderPath)) {
      const stats = await fs.stat(folderPath);
      if (stats.isDirectory()) {
        return res.json({ message: 'Folder already exists', path: folderPath });
      }
    }
    
    await fs.ensureDir(folderPath);
    res.json({ message: 'Folder created successfully', path: folderPath });
  } catch (error) {
    console.error('Error creating folder:', error);
    res.status(500).json({ error: error.message });
  }
});

// Move file/folder
app.post('/api/files/move', async (req, res) => {
  try {
    const { sourcePath, targetPath } = req.body;
    
    if (!sourcePath || targetPath === undefined) {
      return res.status(400).json({ error: 'Source and target paths are required' });
    }
    
    const sourceFullPath = path.join(UPLOAD_DIR, sourcePath);
    const targetFullPath = path.join(UPLOAD_DIR, targetPath);
    
    if (!fs.existsSync(sourceFullPath)) {
      return res.status(404).json({ error: 'Source path not found' });
    }
    
    // Check if target is a folder
    if (targetPath) {
      const targetStats = await fs.stat(targetFullPath).catch(() => null);
      if (targetStats && !targetStats.isDirectory()) {
        return res.status(400).json({ error: 'Target must be a folder' });
      }
      
      // If target folder exists, move into it
      if (targetStats && targetStats.isDirectory()) {
        const fileName = path.basename(sourceFullPath);
        const newPath = path.join(targetFullPath, fileName);
        
        // Check if file already exists in target
        if (fs.existsSync(newPath)) {
          return res.status(409).json({ error: 'File or folder with this name already exists in target' });
        }
        
        await fs.move(sourceFullPath, newPath);
        return res.json({ 
          message: 'Moved successfully',
          newPath: path.join(targetPath, fileName).replace(/\\/g, '/')
        });
      }
    }
    
    // Move to new location (rename)
    if (fs.existsSync(targetFullPath)) {
      return res.status(409).json({ error: 'Target path already exists' });
    }
    
    await fs.move(sourceFullPath, targetFullPath);
    res.json({ message: 'Moved successfully', newPath: targetPath });
  } catch (error) {
    console.error('Error moving:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete file/folder
app.delete('/api/files', async (req, res) => {
  try {
    const relativePath = req.query.path;
    if (!relativePath) {
      return res.status(400).json({ error: 'Path is required' });
    }
    
    const fullPath = path.join(UPLOAD_DIR, relativePath);
    
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Path not found' });
    }
    
    await fs.remove(fullPath);
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting:', error);
    res.status(500).json({ error: error.message });
  }
});

// Error handler for multer errors
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    console.error('Multer error:', error);
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large' });
    }
    return res.status(400).json({ error: error.message || 'Upload error' });
  }
  
  if (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ error: error.message || 'Upload failed' });
  }
  
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Upload directory: ${UPLOAD_DIR}`);
});

