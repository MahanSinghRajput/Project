# Node.js `http` Module Guide

The **`http`** module allows Node.js to transfer data over the Hypertext Transfer Protocol (HTTP). You can use it to build web servers, handle REST API requests, and make outgoing HTTP requests without any external dependencies.

## Important Functions & Methods Quick Reference

| Function / Method | Description |
| :--- | :--- |
| `http.createServer(requestListener)` | Creates a new HTTP server instance that handles incoming requests (`req`) and sends responses (`res`). |
| `server.listen(port, [callback])` | Starts the server and listens for incoming connections on the specified port. |
| `server.close([callback])` | Stops the server from accepting new connections and closes it once existing ones finish. |
| `res.writeHead(statusCode, headers)` | Sends a response header (HTTP status code and headers like `Content-Type`) to the client. |
| `res.write(chunk)` | Sends a chunk of the response body (can be called multiple times). |
| `res.end([data])` | Signals to the server that all response headers and body have been sent. |
| `req.url` / `req.method` / `req.headers` | Properties on the incoming request object containing the URL path, HTTP method (`GET`, `POST`, etc.), and headers. |
| `http.get(url, callback)` | Sends a simple HTTP `GET` request to an external or local server. |
| `http.request(options, callback)` | Sends a customizable HTTP request (`POST`, `PUT`, `DELETE`, custom headers, body, etc.). |
| `http.STATUS_CODES` | An object containing all standard HTTP response status codes and their short descriptions. |

## Complete Single-File Example

Save this as `http-examples.js` and run it with `node http-examples.js`. It starts a local server, demonstrates routing and request body parsing, makes a test `GET` request to itself, and then shuts down cleanly.

```javascript
// http-examples.js
// Run with: node http-examples.js

const http = require('http');

const PORT = 3000;

// 1. CREATE AN HTTP SERVER
// The callback runs every time a client sends a request to the server
const server = http.createServer((req, res) => {
  // Parse the URL to easily access the pathname and query parameters
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // 2. BASIC GET ROUTE (Plain Text)
  if (method === 'GET' && pathname === '/') {
    // Set HTTP status code and Content-Type header
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Welcome to the Node.js HTTP Server!');
    return;
  }

  // 3. JSON API ROUTE WITH QUERY PARAMS (e.g., /api/greet?name=Alex)
  if (method === 'GET' && pathname === '/api/greet') {
    const name = parsedUrl.searchParams.get('name') || 'Guest';

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: `Hello, ${name}!`, status: 'success' }));
    return;
  }

  // 4. POST ROUTE (READING INCOMING REQUEST BODY)
  // Incoming request bodies arrive as a stream of chunks
  if (method === 'POST' && pathname === '/api/echo') {
    let body = '';

    // Collect data chunks as they arrive
    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    // Process the complete body once all chunks are received
    req.on('end', () => {
      try {
        const parsedData = JSON.parse(body);
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ received: parsedData }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
      }
    });
    return;
  }

  // 5. FALLBACK 404 ROUTE
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Route not found' }));
});

// 6. START LISTENING FOR CONNECTIONS
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);

  // 7. MAKE AN OUTGOING HTTP GET REQUEST (Client Example)
  // Using http.get() to test our own /api/greet endpoint
  http.get(`http://localhost:${PORT}/api/greet?name=Developer`, (res) => {
    let data = '';

    // Collect response chunks
    res.on('data', (chunk) => {
      data += chunk;
    });

    // Log the full response when finished
    res.on('end', () => {
      console.log('Client GET status:', res.statusCode);
      console.log('Client GET response:', data);

      // 8. CLOSE THE SERVER CLEANLY
      server.close(() => {
        console.log('Server closed.');
      });
    });
  }).on('error', (err) => {
    console.error('Request error:', err.message);
  });
});
```