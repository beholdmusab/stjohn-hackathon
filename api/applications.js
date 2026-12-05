const { createClient } = require("@supabase/supabase-js");
const OWNER_EMAIL='beholdmusab@gmail.com';
async function authorize(req,res){
 const h=req.headers.authorization||"", token=h.startsWith("Bearer ")?h.slice(7):"";
 if(!token){res.status(401).json({error:"Please sign in."});return null;}
 const auth=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY);
 const {data,error}=await auth.auth.getUser(token);
 if(error||!data.user||data.user.app_metadata?.role!=="organizer"){res.status(403).json({error:"Organizer access required."});return null;}
 return {db:createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}),user:data.user};
}
module.exports=async(req,res)=>{
 if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY||!process.env.SUPABASE_SERVICE_ROLE_KEY)return res.status(503).json({error:"Backend not configured."});
 const access=await authorize(req,res);if(!access)return;const {db,user}=access;
 if(req.method==="GET"){
  const {data,error}=await db.from("applications")
    .select("*")
    .order("created_at",{ascending:false})
    .limit(500);

  if(error){
    console.error("Applications query failed:", error);
    return res.status(500).json({
      error:"Could not load applications.",
      code:error.code || "UNKNOWN",
      details:error.message
    });
  }

  return res.status(200).json({applications:data});
}
 if(req.method==="DELETE"){
  if((user.email||"").toLowerCase()!==OWNER_EMAIL)return res.status(403).json({error:"Only the club owner can delete applications."});
  const id=String((req.body||{}).id||"");
  if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(400).json({error:"Invalid application ID."});
  const {data,error}=await db.from("applications").delete().eq("id",id).select("id").maybeSingle();
  if(error){console.error("Application delete failed:",error);return res.status(500).json({error:"Could not delete application."});}
  if(!data)return res.status(404).json({error:"Application not found."});
  return res.status(200).json({ok:true});
 }
 if(req.method==="PATCH"){const id=String((req.body||{}).id||""),status=String((req.body||{}).status||"");if(!/^[0-9a-f-]{36}$/i.test(id)||!["new","reviewing","accepted","rejected"].includes(status))return res.status(400).json({error:"Invalid update."});const {error}=await db.from("applications").update({status}).eq("id",id);if(error){
  console.error("Applications query failed:", error);
  return res.status(500).json({
    error:"Could not load applications.",
    code:error.code || "UNKNOWN",
    details:error.message
  });
};return res.status(200).json({ok:true});}
 res.setHeader("Allow","GET, PATCH, DELETE");return res.status(405).json({error:"Method not allowed."});
};
