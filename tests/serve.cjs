const {createServer} = require('node:http');
const {readFile} = require('node:fs');
const path = require('node:path');
const root = path.resolve('dist/browser');
const mime={'.js':'application/javascript','.svg':'image/svg+xml','.css':'text/css','.html':'text/html; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.wav':'audio/wav','.woff2':'font/woff2','.xml':'application/xml'};
function serve(){
  return createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    const file=path.resolve(root,url.pathname.replace(/^\/morning-dispatch\//,'') || 'index.html');
    if(!file.startsWith(root + path.sep)) return res.writeHead(404).end();
    readFile(file,(err,data)=>{
      if(err) return res.writeHead(404).end();
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'text/plain'});
      res.end(data);
    });
  }).listen(4174,'127.0.0.1');
}
module.exports = serve;
if(require.main===module)serve();
