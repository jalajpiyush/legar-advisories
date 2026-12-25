export type ShortRecorder={stop:()=>void;cancel:()=>void};
export function pcm16Wav(samples:Float32Array,rate:number){
 const n=Math.min(240000,Math.floor(samples.length*16000/rate)),out=new Uint8Array(44+n*2),v=new DataView(out.buffer);
 const write=(s:string,offset:number)=>{for(let i=0;i<s.length;i++)out[offset+i]=s.charCodeAt(i)};
 write("RIFF",0);v.setUint32(4,out.length-8,true);write("WAVEfmt ",8);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);write("data",36);v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++){const s=Math.max(-1,Math.min(1,samples[Math.min(samples.length-1,Math.floor(i*rate/16000))]||0));v.setInt16(44+i*2,s<0?s*32768:s*32767,true)}return out;
}
export function audioBase64(bytes:Uint8Array){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
export async function recordShortVoice(done:(wav:Uint8Array)=>void):Promise<ShortRecorder>{
 const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
 let ctx:AudioContext|undefined,source:MediaStreamAudioSourceNode|undefined,processor:ScriptProcessorNode|undefined,sink:GainNode|undefined,timer:ReturnType<typeof setTimeout>|undefined,closed=false;
 const chunks:Float32Array[]=[];let size=0;
 function clean(){if(timer)clearTimeout(timer);processor?.disconnect();source?.disconnect();sink?.disconnect();stream.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{})}
 try{
  ctx=new AudioContext();await ctx.resume();source=ctx.createMediaStreamSource(stream);processor=ctx.createScriptProcessor(4096,1,1);sink=ctx.createGain();sink.gain.value=0;source.connect(processor);processor.connect(sink);sink.connect(ctx.destination);
  const rate=ctx.sampleRate;
  const stop=()=>{if(closed)return;closed=true;clean();const all=new Float32Array(size);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.length}done(pcm16Wav(all,rate))};
  processor.onaudioprocess=e=>{if(closed)return;const raw=e.inputBuffer.getChannelData(0);const allowed=Math.min(raw.length,Math.max(0,rate*15-size));if(allowed){const chunk=new Float32Array(raw.slice(0,allowed));chunks.push(chunk);size+=allowed}if(size>=rate*15)stop()};
  timer=setTimeout(stop,15000);
  return {stop,cancel:()=>{if(closed)return;closed=true;clean()}};
 }catch(e){clean();throw e}
}
