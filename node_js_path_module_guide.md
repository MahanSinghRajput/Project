# Node.js `path` Module Guide

The **`path`** module provides utilities for working with file and directory paths. It automatically handles operating system differences (like `\` on Windows vs. `/` on macOS/Linux), making your code cross-platform safe.

## Important Functions & Properties Quick Reference

| Function / Property | Description |
| :--- | :--- |
| `path.join(...paths)` | Joins path segments together using the OS-specific separator and normalizes the result. |
| `path.resolve(...paths)` | Resolves a sequence of paths into an absolute path (from right to left). |
| `path.basename(path, [ext])` | Returns the last portion (file name) of a path. Optionally strips the file extension. |
| `path.dirname(path)` | Returns the directory name of a path. |
| `path.extname(path)` | Returns the file extension (including the dot, e.g., `.js`). |
| `path.parse(path)` | Parses a path string into an object (`root`, `dir`, `base`, `ext`, `name`). |
| `path.format(pathObject)` | Builds a path string from a path object (the opposite of `path.parse()`). |
| `path.normalize(path)` | Resolves `..` and `.` segments and removes redundant slashes. |
| `path.isAbsolute(path)` | Returns `true` if the path is absolute, `false` otherwise. |
| `path.relative(from, to)` | Returns the relative path from `from` to `to`. |
| `path.sep` | Property that returns the platform-specific path separator (`\` or `/`). |

## Complete Single-File Example

Save this as `path-examples.js` and run it with `node path-examples.js`.

```javascript
// path-examples.js
// Run with: node path-examples.js

const path = require('path');

// Sample file path (using Node's built-in __filename for a real example)
const samplePath = '/users/dev/projects/app/index.js';

// 1. JOIN PATHS (CROSS-PLATFORM SAFE)
// Combines segments using the correct OS separator and cleans up extra slashes
const joinedPath = path.join('users', 'dev', 'projects', 'app', 'index.js');
console.log('1. path.join():', joinedPath);

// 2. RESOLVE TO AN ABSOLUTE PATH
// Resolves relative segments against the current working directory
const resolvedPath = path.resolve('src', 'components', 'App.js');
console.log('2. path.resolve():', resolvedPath);

// 3. GET FILE NAME (BASENAME)
// Extracts the file name; passing the extension as a 2nd argument strips it
console.log('3a. path.basename():', path.basename(samplePath)); // index.js
console.log('3b. path.basename() without ext:', path.basename(samplePath, '.js')); // index

// 4. GET DIRECTORY NAME (DIRNAME)
// Returns the folder path containing the file
console.log('4. path.dirname():', path.dirname(samplePath)); // /users/dev/projects/app

// 5. GET FILE EXTENSION (EXTNAME)
// Returns the extension starting from the last dot
console.log('5. path.extname():', path.extname(samplePath)); // .js

// 6. PARSE A PATH INTO AN OBJECT
// Breaks the path down into root, dir, base, ext, and name
const parsed = path.parse(samplePath);
console.log('6. path.parse():', parsed);

// 7. FORMAT AN OBJECT BACK INTO A PATH
// Useful when modifying a file name or extension programmatically
const formatted = path.format({
  dir: parsed.dir,
  name: 'server',
  ext: '.ts'
});
console.log('7. path.format():', formatted); // /users/dev/projects/app/server.ts

// 8. NORMALIZE A MESSY PATH
// Resolves '..' (up one folder), '.' (current folder), and duplicate slashes
const messyPath = '/users//dev/projects/../app/./index.js';
console.log('8. path.normalize():', path.normalize(messyPath));

// 9. CHECK IF A PATH IS ABSOLUTE
console.log('9a. Is "/users/dev" absolute?', path.isAbsolute('/users/dev')); // true
console.log('9b. Is "./index.js" absolute?', path.isAbsolute('./index.js')); // false

// 10. GET RELATIVE PATH BETWEEN TWO LOCATIONS
// Calculates how to navigate from the first path to the second
const relativePath = path.relative('/users/dev/projects/app', '/users/dev/assets/logo.png');
console.log('10. path.relative():', relativePath); // ../../assets/logo.png

// 11. PLATFORM-SPECIFIC SEPARATOR
// Returns '\' on Windows and '/' on POSIX (macOS/Linux)
console.log('11. path.sep:', path.sep);
```