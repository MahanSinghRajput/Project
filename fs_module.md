# Node.js `fs` (File System) Module Guide

The **`fs`** module provides an API for interacting with the file system. Using the promise-based API (`fs/promises`) with `async/await` is the recommended modern approach because it avoids blocking the Node.js event loop.

## Important Functions Quick Reference

| Function | Description |
| :--- | :--- |
| `fs.mkdir(path, { recursive: true })` | Creates a directory (and any missing parent directories). |
| `fs.writeFile(path, data, encoding)` | Creates a new file or overwrites an existing one. |
| `fs.appendFile(path, data, encoding)` | Appends data to the end of a file (creates it if missing). |
| `fs.readFile(path, encoding)` | Reads the entire contents of a file. |
| `fs.access(path)` | Checks if a file exists and is accessible (throws if not). |
| `fs.stat(path)` | Retrieves file/directory metadata (size, timestamps, type). |
| `fs.readdir(path)` | Lists all files and folders inside a directory. |
| `fs.rename(oldPath, newPath)` | Renames or moves a file or directory. |
| `fs.unlink(path)` | Deletes a single file. |
| `fs.rm(path, { recursive: true, force: true })` | Deletes files or directories safely, including nested contents. |
| `fs.createReadStream()` / `fs.createWriteStream()` | Reads/writes large files in chunks without overloading memory (from standard `fs`). |

---

## Complete Single-File Example

Save this as `fs-examples.js` and run it with `node fs-examples.js`.

```javascript
// fs-examples.js
// Run with: node fs-examples.js

const fs = require('fs/promises'); // Modern promise-based API (recommended)
const fsSync = require('fs');      // Standard API (needed for streams)
const path = require('path');      // Helper for safe file paths

async function runFsExamples() {
  const demoDir = path.join(__dirname, 'demo-folder');
  const filePath = path.join(demoDir, 'example.txt');
  const renamedPath = path.join(demoDir, 'renamed.txt');
  const copiedPath = path.join(demoDir, 'copied-via-stream.txt');

  try {
    // 1. CREATE A DIRECTORY
    // { recursive: true } creates nested folders and won't throw an error if it already exists
    await fs.mkdir(demoDir, { recursive: true });
    console.log('1. Directory created:', demoDir);

    // 2. WRITE A FILE
    // Creates the file if it doesn't exist, or overwrites it if it does
    await fs.writeFile(filePath, 'Hello Node.js!\n', 'utf8');
    console.log('2. File written.');

    // 3. APPEND TO A FILE
    // Adds data to the end of the file without erasing existing content
    await fs.appendFile(filePath, 'This line was appended.\n', 'utf8');
    console.log('3. Data appended.');

    // 4. READ A FILE
    // Without 'utf8', readFile returns a raw Buffer instead of a string
    const content = await fs.readFile(filePath, 'utf8');
    console.log('4. File content:\n' + content.trim());

    // 5. CHECK EXISTENCE & GET METADATA
    // fs.access() throws an error if the file does not exist or lacks permissions
    await fs.access(filePath);
    // fs.stat() returns details like size, timestamps, and file type
    const stats = await fs.stat(filePath);
    console.log('5. File metadata:', {
      isFile: stats.isFile(),
      isDirectory: stats.isDirectory(),
      sizeInBytes: stats.size,
      lastModified: stats.mtime
    });

    // 6. LIST DIRECTORY CONTENTS
    // Returns an array of file and folder names inside the directory
    const files = await fs.readdir(demoDir);
    console.log('6. Files in directory:', files);

    // 7. RENAME (OR MOVE) A FILE
    // Moves the file from the old path to the new path
    await fs.rename(filePath, renamedPath);
    console.log('7. File renamed to:', path.basename(renamedPath));

    // 8. STREAMS (BEST FOR LARGE FILES)
    // Processes data in chunks so large files don't overload memory
    await new Promise((resolve, reject) => {
      const readStream = fsSync.createReadStream(renamedPath, 'utf8');
      const writeStream = fsSync.createWriteStream(copiedPath);

      readStream.on('error', reject);
      writeStream.on('error', reject);
      writeStream.on('finish', resolve); // Resolves once writing is complete

      // Pipe data directly from the read stream to the write stream
      readStream.pipe(writeStream);
    });
    console.log('8. File copied using streams.');

    // 9. DELETE A SINGLE FILE
    // fs.unlink() removes one file (cannot delete directories)
    await fs.unlink(copiedPath);
    console.log('9. Copied file deleted.');

    // 10. DELETE A DIRECTORY AND ITS CONTENTS
    // { recursive: true } deletes nested files; { force: true } ignores errors if missing
    await fs.rm(demoDir, { recursive: true, force: true });
    console.log('10. Demo directory cleaned up.');

  } catch (err) {
    console.error('File system error:', err.message);
  }
}

runFsExamples();
```