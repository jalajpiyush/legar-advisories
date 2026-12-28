import React,{useState} from "react";
const help=[
  ["How do I review a contract?","Open Document Analysis and select a file. Check the summary and cited clauses against the source. For a conversation, use the paperclip in chat and include your question.","document-analysis"],
  ["Where are files stored?","Vault, Library and Knowledge bases store files in this browser. Clearing site data removes them. Attaching a file to a message sends it for processing when you submit. Keep a separate backup.","vault"],
  ["How do I use an app?","Type @ in chat or select Apps. Choose a destination and review the draft before opening it. Email and calendar links can include draft content in browser history. Remove sensitive details first.","dashboard"],
  ["How do I create a workflow?","Choose Create workflow, enter a name and instructions, then save. Open the workflow and choose Review in chat to edit the prompt and send it.","workflows"],
  ["How do I track deadlines?","Add a task and due date in Compliance. Select the calendar icon to prepare an event. You must save it in your calendar to receive notifications.","compliance"],
  ["What does Incognito do?","It skips chat history and training records for text chat. Service providers still process requests. Standard chats can be saved locally and on the server. Avoid sensitive information unless your organization has approved this use.","dashboard"],
];
export function Help(){
  const [value,set]=useState("");
  const matches=help.filter(item=>item.join(" ").toLowerCase().includes(value.toLowerCase()));
  return <section className="desk">
    <h1>Help & support</h1>
    <div className="desk-row"><input type="search" placeholder="Search help" value={value} onChange={e=>set(e.target.value)}/>
    <a href="mailto:legaladvisoriesofficial@gmail.com">Email support</a></div>
    {matches.map(([title,text,page])=><div className="desk-card" key={title}><details><summary>{title}</summary><p>{text}</p>
      <button className="underline mt-3 text-sm" onClick={()=>window.dispatchEvent(new CustomEvent("navigate",{detail:page}))}>Open {page.replace("-"," ")} →</button>
    </details></div>)}
    {!matches.length&&<p>No matching help articles.</p>}
    <div className="desk-row"><a href="/integrations">App directory</a><a href="/status">Service status</a><a href="/security">Security</a></div>
  </section>
}
