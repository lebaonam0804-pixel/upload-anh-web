
const express=require("express")
const multer=require("multer")
const XLSX=require("xlsx")
const fs=require("fs")
const archiver=require("archiver")
const fetch=require("node-fetch")
const bodyParser=require("body-parser")

const app=express()
app.use(bodyParser.json())
app.use(express.static("public"))
app.use("/uploads",express.static("uploads"))

if(!fs.existsSync("uploads")) fs.mkdirSync("uploads")

// TELEGRAM CONFIG
const BOT_TOKEN="TELEGRAM_BOT_TOKEN"
const CHAT_ID="TELEGRAM_CHAT_ID"

const storage=multer.diskStorage({
 destination:(req,file,cb)=>cb(null,"uploads"),
 filename:(req,file,cb)=>cb(null,Date.now()+"-"+file.originalname)
})

const upload=multer({storage:storage})

let db=[]

app.post("/upload",upload.array("photos"),async(req,res)=>{

const {name,birth,address,group}=req.body
const photos=req.files.map(f=>f.filename)

db.push({id:db.length+1,name,birth,address,group,photos})

try{

let message=`NEW UPLOAD

GROUP: ${group}
NAME: ${name}
BIRTH: ${birth}
ADDRESS: ${address}
`

await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,{
 method:"POST",
 headers:{"Content-Type":"application/json"},
 body:JSON.stringify({
  chat_id:CHAT_ID,
  text:message
 })
})

for(const p of photos){

await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`,{
 method:"POST",
 headers:{"Content-Type":"application/json"},
 body:JSON.stringify({
  chat_id:CHAT_ID,
  photo:`http://localhost:3000/uploads/${p}`
 })
})

}

}catch(e){
 console.log(e)
}

res.json({ok:true})

})

app.get("/list",(req,res)=>res.json(db))

app.get("/export",(req,res)=>{

let rows=[]

db.forEach((d,i)=>{
 d.photos.forEach(p=>{
  rows.push({
   STT:i+1,
   GROUP:d.group,
   NAME:d.name,
   BIRTH:d.birth,
   ADDRESS:d.address,
   IMAGE:"http://localhost:3000/uploads/"+p
  })
 })
})

const ws=XLSX.utils.json_to_sheet(rows)
const wb=XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb,ws,"DATA")

const file="data.xlsx"
XLSX.writeFile(wb,file)

res.download(file)

})

app.get("/download-all",(req,res)=>{

const archive=archiver("zip")
res.attachment("all_images.zip")
archive.pipe(res)

fs.readdirSync("uploads").forEach(f=>{
 archive.file("uploads/"+f,{name:f})
})

archive.finalize()

})

app.listen(3000,()=>console.log("http://localhost:3000"))
