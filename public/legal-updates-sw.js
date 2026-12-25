// No cache or document/email access. Only generic opt-in push notifications.
self.addEventListener("push",event=>{
 event.waitUntil(self.registration.showNotification("Legal Advisories",{body:"You have a new private legal update. Open your dashboard to review it.",tag:"legal-advisories-update",icon:"/favicon.svg",data:{url:"/workspace/legal-updates"}}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const allowed=new URL("/workspace/legal-updates",self.location.origin).href;
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows){if(new URL(client.url).origin===self.location.origin){await client.navigate(allowed);return client.focus()}}
  return self.clients.openWindow(allowed);
 })());
});
