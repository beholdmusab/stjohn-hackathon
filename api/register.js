const { createClient } = require("@supabase/supabase-js");
const clean = (v, n=1000) => String(v || "").trim().slice(0,n);
module.exports = async (req,res) => {
 if(req.method!=="POST") return res.status(405).json({error:"Method not allowed."});
 if(process.env.REGISTRATION_OPEN!=="true") return res.status(403).json({error:"Registration is currently closed. Please check back for updates."});
 if(!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({error:"Registration is not configured yet."});
 try {
  const x=req.body||{};
  if(clean(x.website,200)) return res.status(200).json({ok:true});
  const full_name=clean(x.full_name,120), email=clean(x.email,254).toLowerCase(), grade=clean(x.grade,20), class_section=clean(x.class_section,30), participation=clean(x.participation,10), team_name=clean(x.team_name,80);
  if(!full_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !class_section || !["Grade 9","Grade 10","Grade 11","Grade 12"].includes(grade) || !["solo","team"].includes(participation)) return res.status(400).json({error:"Check your name, email, grade, class and participation type."});
  if(participation==="team" && !team_name) return res.status(400).json({error:"Please enter your team name."});
  if(x.confirm_accuracy!==true || x.confirm_explain!==true || x.consent_updates!==true) return res.status(400).json({error:"Please confirm all required statements."});
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {error}=await db.from("applications").insert({full_name,email,grade,class_section,phone:clean(x.phone,40)||null,participation,team_name:participation==="team"?team_name:null,team_members:participation==="team"?clean(x.team_members,1200)||null:null,project_name:clean(x.project_name,120)||null,project_idea:clean(x.project_idea,1500)||null,ai_tools:clean(x.ai_tools,300)||null,status:"new"});
  if(error){if(error.code==="23505")return res.status(409).json({error:"An application has already been submitted with this email address."});console.error("Insert failed:",error.code);return res.status(500).json({error:"Could not save your application. Try again later."});}
  return res.status(201).json({ok:true});
 } catch(e){console.error("Registration error:",e.message);return res.status(500).json({error:"Unexpected server error."});}
};