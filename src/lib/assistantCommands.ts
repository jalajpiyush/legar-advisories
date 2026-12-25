export const assistantPages={
 dashboard:["agent","legal chat","new chat","chat","चैट"],research:["legal research","research","case law","कानूनी रिसर्च"],generator:["document generator","contract generator","generate document","draft generator","दस्तावेज बनाओ"],"document-analysis":["document analysis","document review","review document","agreement review","दस्तावेज की समीक्षा"],desk:["document desk","case files","फाइलें"],library:["library","documents","document library","लाइब्रेरी"],cases:["matters","cases","case management","केस","मामले"],compliance:["court deadlines","deadlines","filing deadlines","सुनवाई की तारीख","कोर्ट की तारीख"],calendar:["calendar","schedule","कैलेंडर"],tasks:["task board","work tasks","काम का बोर्ड"],tasker:["tasker","assignments","assignment"],workflows:["workflows","workflow","कार्यप्रवाह"],workflowtemplates:["workflow templates"],skills:["skills","templates","स्किल्स"],overview:["practice manager","overview"],clients:["clients","client list","ग्राहक"],intake:["client intake","new client"],timesheet:["time tracking","timesheet"],partners:["partners"],records:["records","अभिलेख"],history:["history","chat history","पुरानी चैट"],"shared-threads":["shared chats","shared threads"],knowledge:["knowledge base","knowledge"],vault:["vault","safe files"],activity:["activity","recent activity"],"legal-updates":["legal updates","notifications","कानूनी अपडेट"],connections:["apps","connectors","connected apps"],options:["settings","preferences","सेटिंग्स"],billing:["billing","plans"],guidance:["guidance"],help:["help center"],create:["document templates","forms","legal forms"]
} as const;
export type AssistantPage=keyof typeof assistantPages;
export type AssistantIntent={kind:"list"|"updates"|"apps"|"briefing"|"assignments"|"chat"|"help"}|{kind:"new";title:string;due:string}|{kind:"draft";tool:number;title:string}|{kind:"navigate";page:AssistantPage}|{kind:"finish";title:string;cancel:boolean}|{kind:"important"};
export function localDateTime(d:Date){const pad=(v:number)=>String(v).padStart(2,"0");return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes())}
export function assistantIntent(input:string,now=new Date()):AssistantIntent{
 const text=input.trim().replace(/[०-९]/g,d=>String("०१२३४५६७८९".indexOf(d))), lower=text.toLowerCase();
 if(!text||/^(hi|hello|hey|namaste|नमस्ते|help|मदद)[!. ]*$/i.test(text))return {kind:"help"};
 if(/^(show|list|tell me|what are|my|pending|dikhao|mere|meri)\b.*\b(tasks?|reminders?|task|kaam)\b|^(tasks?|reminders?|मेरे काम|काम दिखाओ)$/i.test(text)||/^(?:मेरे|मेरी|मुझे|आज के).*(?:काम|टास्क|tasks?|reminders?)/i.test(text)||/^(?:mere|meri|mujhe).*?(?:task|kaam|reminder)/i.test(text))return {kind:"list"};
 if(/^(?:show |open |check |मेरे |दिखाओ )?(?:legal updates?|news|कानूनी अपडेट|कानून की खबरें)(?: दिखाओ| खोलो)?$/i.test(text)||/^(?:legal updates?|kanooni update) (?:dikhao|kholo|batao)$/i.test(text))return {kind:"updates"};
 if(/^(?:open |show )?(?:apps|connectors|connected apps|ऐप्स)$/i.test(text))return {kind:"apps"};
 if(/^(?:show |open )?(?:tasker|assignments|workflows)$/i.test(text))return {kind:"assignments"};
 if(/^(?:daily |my |today's )?(?:briefing|agenda|आज के काम|आज की जानकारी)$/i.test(text))return {kind:"briefing"};
 const finishing=text.match(/^(?:complete|mark (?:task )?done|finish|cancel (?:reminder|task)|mark complete|पूरा करो|खत्म करो|cancel karo)\s+(.+)$/i);
 if(finishing)return {kind:"finish",title:finishing[1].trim(),cancel:/cancel/i.test(text)};
 if(/^(?:what(?:'s| is) important|important updates?|what needs my attention|any urgent updates?|जरूरी अपडेट|ज़रूरी अपडेट|मेरे जरूरी काम|koi important update|important update batao)$/i.test(text))return {kind:"important"};
 const requested=lower.replace(/^(?:please\s+)?(?:open|show|go to|take me to|launch|check|खोलो|दिखाओ|खोलिए)\s+/i,"").replace(/\s+(?:खोलो|दिखाओ|खोलिए|dikhao|kholo|open karo|dikha do)[.!]?$/i,"").replace(/[.!?]$/,"").trim();
 for(const [page,names] of Object.entries(assistantPages))if((names as readonly string[]).includes(requested))return {kind:"navigate",page:page as AssistantPage};
 if(/^(?:connect|manage|open settings for)\s+(gmail|outlook|google drive|google calendar|onedrive)(?:\s+account)?$/i.test(text))return {kind:"apps"};
 const dest=lower.match(/^(?:open|prepare|create|export|draft)\s+(?:a\s+|an\s+)?(gmail|outlook|google calendar|apple calendar|word|microsoft word)(?:\s+(?:draft|event|document|email))?(?:\s*[:]\s*(.*))?$/i);
 if(dest){const ids:Record<string,number>={gmail:0,outlook:1,"google calendar":2,"apple calendar":3,word:4,"microsoft word":4};return {kind:"draft",tool:ids[dest[1]],title:dest[2]||""}}
 const reminder=/^(?:remind me|reminder|add task|create task|new task|task|मुझे याद दिलाओ|याद दिलाना|काम जोड़ो|yaad dilao|yaad dilana)\b/i.test(text)||/याद दिला(?:ना|ओ)|याद दिला दो|yaad dila(?:na|o| dena| do)|\bremind\s+me\b|reminder (?:laga|bana|set)/i.test(text);
 if(reminder){
  let title=text.replace(/^(?:remind me|reminder|add task|create task|new task|task|मुझे याद दिलाओ|याद दिलाना|काम जोड़ो|yaad dilao|yaad dilana)\s*[:,-]?\s*/i,"");
  let due="";
  const relative=title.match(/(?:\bin\s+)?(\d{1,4})\s*(minutes?|mins?|hours?|hrs?|days?|मिनट|घंटे|घंटा|दिन)\s*(?:में|me(?:in)?|later|from now)?/i);
  if(relative){const num=Number(relative[1]);const multiplier=/hour|hr|घंट/i.test(relative[2])?3600000:/day|दिन/i.test(relative[2])?86400000:60000;if(num>0&&num*multiplier<=365*86400000){due=localDateTime(new Date(now.getTime()+num*multiplier));title=title.replace(relative[0],"").trim()}}
  const tomorrow=title.match(/(?:tomorrow|कल|kal)\s*(?:at|सुबह|शाम|subah|shaam)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|बजे)?/i);
  if(!due&&tomorrow){let h=Number(tomorrow[1]),m=Number(tomorrow[2]||0);const ampm=tomorrow[3]?.toLowerCase();if(ampm==="pm"&&h<12)h+=12;if(ampm==="am"&&h===12)h=0;if(/शाम|shaam/i.test(tomorrow[0])&&h<12)h+=12;if(h<24&&m<60){const d=new Date(now);d.setDate(d.getDate()+1);d.setHours(h,m,0,0);due=localDateTime(d);title=title.replace(tomorrow[0],"").trim()}}
  title=title.replace(/^(?:to\s+|कि\s+|for\s+|मुझे\s+|mujhe\s+)|(?:\s+मुझे)?\s*याद दिला(?:ना|ओ| दो)\s*$|\s*yaad dila(?:na|o| dena| do)\s*$/gi,"").replace(/\s{2,}/g," ").trim();
  return {kind:"new",title:title.slice(0,200),due};
 }
 return {kind:"chat"};
}
// One in-memory, UID-bound handoff. Never persist arbitrary private prompts.
let prompt:{uid:string;text:string}|null=null;
export function stageAssistantPrompt(uid:string,text:string){prompt={uid,text:text.slice(0,8000)}}
export function consumeAssistantPrompt(uid:string){const p=prompt;prompt=null;return p?.uid===uid?p.text:null}

export type AssistantLanguage="en"|"hi"|"hinglish";
export function detectAssistantLanguage(text:string):AssistantLanguage{
 if(/[\u0900-\u097f]/.test(text))return "hi";
 if(/\b(mujhe|mera|meri|mere|tum|aap|karo|karna|batao|dikhao|kholo|yaad|kaam|kal|abhi|hai|hain|theek|subah|shaam|nahi|chahiye)\b/i.test(text))return "hinglish";
 return "en";
}
