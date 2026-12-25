export const appProviders={
 "google-calendar":{name:"Google Calendar",vendor:"google",scope:"https://www.googleapis.com/auth/calendar.events.readonly",purpose:"Upcoming events and court reminders"},
 "google-drive":{name:"Google Drive",vendor:"google",scope:"https://www.googleapis.com/auth/drive.metadata.readonly",purpose:"New or updated files in a chosen folder"},
 "outlook":{name:"Outlook",vendor:"microsoft",scope:"Mail.ReadBasic",purpose:"New messages in a chosen legal folder"},
 "onedrive":{name:"OneDrive",vendor:"microsoft",scope:"Files.Read",purpose:"New or updated files in a chosen folder"}
} as const;
export type AppProvider=keyof typeof appProviders;
