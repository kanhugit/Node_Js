let http=require('http');

let server=http.createServer((req,res)=>{
    res.write('Welcome to http Server');
    res.end();
});

server.listen(8080);
console.log("server listening the port no.8080")


