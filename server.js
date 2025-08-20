const express=require('express');const path=require('path');const fs=require('fs');const app=express();
app.use('/static',express.static(path.join(__dirname,'static')));
app.get('/',(_,res)=>res.sendFile(path.join(__dirname,'static','index.html')));
app.get('/qr',(_,res)=>{const p=path.join(__dirname,'..','..','sessions','qr.png'); if(!fs.existsSync(p)) return res.status(404).send('QR not ready'); res.sendFile(p);});
app.listen(process.env.PORT||3000,()=>console.log('Pair site up'));