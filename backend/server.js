import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { z } from 'zod';
const env = process.env;
for (const key of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','ADMIN_EMAIL','SMTP_HOST','SMTP_USER','SMTP_PASS','SMTP_FROM']) {
 if (!env[key]) throw new Error('Missing configuration: '+key);
}
const db = createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const mail = nodemailer.createTransport({host:env.SMTP_HOST,port:Number(env.SMTP_PORT||587),secure:Number(env.SMTP_PORT)===465,requireTLS:Number(env.SMTP_PORT)!==465,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
const app=express();
app.set('trust proxy',1);
app.use(helmet());
app.use(cors({origin:env.FRONTEND_ORIGIN||'https://i-parassingh.github.io'}));
app.use(express.json({limit:'8kb'}));
app.get('/health',(_,res)=>res.json({ok:true}));
const field=z.string().trim().min(1).max(200).regex(/^[^\r\n]+$/);
const schema=z.object({name:field,college:field,email:z.string().trim().email().max(254).transform(s=>s.toLowerCase()),team:z.enum(['Solo','2 members','3 to 5 members','6 or more']),cluster:field,event:field}).strict();
app.post('/api/registrations',rateLimit({windowMs:60000,limit:5,standardHeaders:true,legacyHeaders:false,message:{error:'Too many requests. Try again later.'}}),async(req,res)=>{
 const parsed=schema.safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:'Please check all registration fields.'});
 const data=parsed.data;
 const {data:row,error}=await db.from('registrations').insert(data).select('id').single();
 if(error){if(error.code==='23505')return res.status(409).json({error:'This email is already registered for this event.'});return res.status(503).json({error:'Unable to save registration. Please try again.'});}
 const details=Object.entries(data).map(([k,v])=>k+': '+v).join('\n');
 const results=await Promise.allSettled([
 mail.sendMail({from:env.SMTP_FROM,to:env.ADMIN_EMAIL,subject:'SAMSKRITIKA: New registration',text:'Registration ID: '+row.id+'\n'+details}),
 mail.sendMail({from:env.SMTP_FROM,to:data.email,subject:'SAMSKRITIKA: Registration received',text:'Thank you, '+data.name+'. Your registration has been received. Your slot is not yet confirmed.\nRegistration ID: '+row.id+'\n'+details})
 ]);
 const statuses={admin_email_status:results[0].status==='fulfilled'?'sent':'failed',participant_email_status:results[1].status==='fulfilled'?'sent':'failed'};
 const update=await db.from('registrations').update(statuses).eq('id',row.id);
 if(update.error)console.error('Email status update failed',row.id);
 return res.status(201).json({id:row.id,participantEmailSent:statuses.participant_email_status==='sent'});
});
app.use((err,req,res,next)=>{console.error('Request failed');res.status(err.status===400?400:500).json({error:'Request could not be processed.'});});
app.listen(Number(env.PORT||3000),'0.0.0.0');
