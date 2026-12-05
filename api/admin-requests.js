const { createClient } = require("@supabase/supabase-js");
const OWNER_EMAIL='beholdmusab@gmail.com';
async function organizerDb(req,res){
 const h=req.headers.authorization||"",token=h.startsWith("Bearer ")?h.slice(7):"";
 if(!token){res.status(401).json({error:"Please sign in."});return null;}
 const auth=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY);
 const {data,error}=await auth.auth.getUser(token);
 if(error||!data.user||data.user.app_metadata?.role!=="organizer"){res.status(403).json({error:"Organizer access required."});return null;}
 if((data.user.email||"").toLowerCase()!==OWNER_EMAIL){res.status(403).json({error:"Only the club owner can manage admin access."});return null;}
 return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
}
module.exports=async(req,res)=>{
 if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY||!process.env.SUPABASE_SERVICE_ROLE_KEY)return res.status(503).json({error:"Backend not configured."});
 if(req.method==="POST"){
  const b=req.body||{}; if(b.website)return res.status(400).json({error:"Invalid request."});
  const full_name=String(b.full_name||"").trim(),email=String(b.email||"").trim().toLowerCase(),reason=String(b.reason||"").trim();
  if(full_name.length<2||full_name.length>120||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||reason.length<10||reason.length>1000)return res.status(400).json({error:"Please provide a valid name, email, and reason (at least 10 characters)."});
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("admin_access_requests").insert({full_name,email,reason}).select("id").single();
  if(error){if(error.code==="23505")return res.status(409).json({error:"There is already a pending request for this email."});console.error("Admin access request insert failed:",error);return res.status(500).json({error:"Could not submit request."});}
  return res.status(201).json({ok:true,id:data.id});
 }
 const db=await organizerDb(req,res);if(!db)return;
 if(req.method==="GET"){
  const {data,error}=await db.from("admin_access_requests").select("id,full_name,email,reason,status,created_at").order("created_at",{ascending:false}).limit(300);
  if(error){console.error("Admin requests query failed:",error);return res.status(500).json({error:"Could not load access requests."});}
  return res.status(200).json({requests:data});
 }
 if(req.method==="PATCH"){
  const id=String((req.body||{}).id||""),status=String((req.body||{}).status||"");
  if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected"].includes(status))return res.status(400).json({error:"Invalid request update."});
  if(status==="approved"){
   const emailResult=await db.from("admin_access_requests").select("email").eq("id",id).maybeSingle();
   if(emailResult.error)return res.status(500).json({error:"Could not read access request."});
   if(!emailResult.data)return res.status(404).json({error:"Request not found."});
   const {data:usersData,error:usersError}=await db.auth.admin.listUsers({page:1,perPage:1000});
   if(usersError){console.error("Admin user lookup failed:",usersError);return res.status(500).json({error:"Could not verify the requested account."});}
   const user=(usersData.users||[]).find(u=>(u.email||"").toLowerCase()===emailResult.data.email.toLowerCase());
   if(!user)return res.status(409).json({error:"No account exists for this email yet. Create the user's account in Supabase Auth first, then approve this request."});
   if(!user.email_confirmed_at)return res.status(409).json({error:"This account's email is not verified. Verify it before approving access."});
   const {error:roleError}=await db.auth.admin.updateUserById(user.id,{app_metadata:{...(user.app_metadata||{}),role:"organizer"}});
   if(roleError){console.error("Organizer role assignment failed:",roleError);return res.status(500).json({error:"Could not grant organizer access."});}
  }
  const {data,error}=await db.from("admin_access_requests").update({status}).eq("id",id).select("id").maybeSingle();
  if(error){console.error("Admin request update failed:",error);return res.status(500).json({error:"Could not update request status."});}
  if(!data)return res.status(404).json({error:"Request not found."});
  return res.status(200).json({ok:true,accessGranted:status==="approved"});
 }
 res.setHeader("Allow","GET, POST, PATCH");return res.status(405).json({error:"Method not allowed."});
};
