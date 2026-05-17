const http = require('http')
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, 'dist')
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

http
  .createServer((req, res) => {
    let route = decodeURIComponent(req.url.split('?')[0])
    if (route === '/' || !path.extname(route)) route = '/index.html'

    const filePath = path.join(root, route)
    if (!filePath.startsWith(root)) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }

    fs.readFile(filePath, (error, data) => {
      if (error) {
        res.writeHead(404)
        res.end('Not found')
        return
      }

      res.writeHead(200, { 'Content-Type': types[path.extname(filePath)] || 'application/octet-stream' })
      res.end(data)
    })
  })
  .listen(5196, '127.0.0.1')
