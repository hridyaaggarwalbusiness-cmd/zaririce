self.addEventListener('push',event=>{
 let msg;try{msg=event.data.json()}catch{return}
 if(!msg.data?.zariNotice)return;
 event.waitUntil(self.registration.showNotification('ZARI Admin',{body:msg.data.zariNotice,tag:'zari-commercial',data:{route:'/#Notifications'}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(clients.openWindow('/#Notifications'));
});
