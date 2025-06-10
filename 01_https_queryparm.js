//import http module
let http=require('http');

//import url module
let url=require('url');

//Create Server
let server=http.createServer((req,res)=>{

    //set MIME TYPE
    res.writeHead(200,{'Content-Type':'text/html'});

    //parse the request
    let obj=url.parse(req.url,true).query;

    if (obj.uname==='kanha' && obj.upwd==='kanha'){
        res.write("<h1>Login Success</h1>")
        
    }else{
        res.write("<h2>Login Fail</h2>")
    }
    res.end();
});
server.listen(8000);
console.log("Server listening the portno on 8000");