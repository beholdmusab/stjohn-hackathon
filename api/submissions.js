const { createClient } = require("@supabase/supabase-js");
const clean = (v,n=1800) => String(v||"").trim().slice(0,n);
const validUrl = v => { if(!v) return true; try { const u=new URL(v); return u.protocol==="https:"; } catch { return false; } };
module.exports = async (req,res) => {
 if(req.method==="GET") {
  const h=req.headers.authorization||"", token=h.startsWith("Bearer ")?h.slice(7):"";
  if(!token) return res.status(401).json({error:"Please sign in."});
  const auth=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY);
  const {data,error}=await auth.auth.getUser(token);
  if(error||!data.user||data.user.app_metadata?.role!=="organizer") return res.status(403).json({error:"Organizer access required."});
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const result=await db.from("project_submissions").select("*").order("created_at",{ascending:false}).limit(500);
  if(result.error){console.error("Project submissions query failed:",result.error.code);return res.status(500).json({error:"Could not load project submissions."});}
  return res.status(200).json({submissions:result.data});
 }
 if(req.method!=="POST"){res.setHeader("Allow","GET, POST");return res.status(405).json({error:"Method not allowed."});}
 if(process.env.SUBMISSIONS_OPEN!=="true") return res.status(403).json({error:"Project submissions are not open yet. Please check the event updates."});
 if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)return res.status(503).json({error:"Submission service is not configured."});
 try {
  const x=req.body||{}; if(clean(x.website,200)) return res.status(200).json({ok:true});
  const submitter_name=clean(x.submitter_name,120),email=clean(x.email,254).toLowerCase(),team_name=clean(x.team_name,100)||null,project_title=clean(x.project_title,140),problem=clean(x.problem,1800),solution=clean(x.solution,2200),demo_url=clean(x.demo_url,500)||null,repository_url=clean(x.repository_url,500)||null,ai_tools=clean(x.ai_tools,1000),team_reflection=clean(x.team_reflection,1800);
  if(!submitter_name||!/^\S+@\S+\.\S+$/.test(email)||!project_title||!problem||!solution||!ai_tools||!team_reflection) return res.status(400).json({error:"Complete all required fields."});
  if(!demo_url&&!repository_url) return res.status(400).json({error:"Provide a demo link or source-code link."});
  if(!validUrl(demo_url)||!validUrl(repository_url)) return res.status(400).json({error:"Links must use HTTPS."});
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {error}=await db.from("project_submissions").insert({submitter_name,email,team_name,project_title,problem,solution,demo_url,repository_url,ai_tools,team_reflection});
  if(error){console.error("Project submission insert failed:",error.code);return res.status(500).json({error:"Could not save the project. Please try again later."});}
  return res.status(201).json({ok:true});
 } catch(e){console.error("Project submission error:",e.message);return res.status(500).json({error:"Unexpected server error."});}
};
