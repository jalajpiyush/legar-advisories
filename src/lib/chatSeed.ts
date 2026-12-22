// One-use, in-memory transfer. Sending always requires a separate user action.
export const chatSeed:{current:null|{prompt:string;files:File[]}}={current:null};
export function prepareChat(prompt:string,files:File[]=[]){
  chatSeed.current={prompt,files};
  window.dispatchEvent(new CustomEvent("navigate",{detail:{page:"dashboard",fresh:true}}));
  // Dashboard pehle se khula ho to turant consume kare; naya mount ho to
  // mount par chatSeed.current padh lega (dono raaste Dashboard mein hain).
  window.dispatchEvent(new CustomEvent("chat-seed"));
}
