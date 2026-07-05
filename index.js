
const express=require('express');
const {Pool}=require('pg');
const cors=require('cors');
require('dotenv').config();
const app=express();
app.use(cors());
app.use(express.json());
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:false});
app.get('/health',(req,res)=>res.json({status:'ok'}));
app.post('/chat',async(req,res)=>{const {message}=req.body||{};res.json({response:`Received: ${message||''}`})});
module.exports=app;
