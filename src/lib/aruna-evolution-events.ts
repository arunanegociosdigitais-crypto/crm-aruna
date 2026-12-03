// Map only private conversations and keep media identifiers, never credentials or raw base64.
export function normalizeEvolution(input:unknown, instance:string):unknown {
 if(!input||typeof input!=="object")return input;
 const e=input as Record<string,any>;
 if(typeof e.event!=="string"||e.instance!==instance)return input;
 const name=e.event.toLowerCase().replace(/_/g,".");
 const d=e.data;
 if(!d||typeof d!=="object")return input;
 if(name==="connection.update"){
  const state=typeof d.state==="string"?d.state:"unknown";
  const occurred=new Date().toISOString();
  return {event_id:"evo:connection:"+occurred,kind:"connection.status",occurred_at:occurred,status:state,details:{source:"evolution"}};
 }
 if(name!=="messages.upsert"&&name!=="send.message")return input;
 const k=d.key;const m=d.message;
 if(!k||!m||typeof k.id!=="string"||typeof k.remoteJid!=="string"||typeof k.fromMe!=="boolean")return input;
 const jid=k.remoteJid;
 if(!/@(s\.whatsapp\.net|lid)$/.test(jid))return null;
 const phone=jid.endsWith("@s.whatsapp.net")?jid.split("@")[0]:null;
 const content=m.ephemeralMessage?.message??m.viewOnceMessageV2?.message??m;
 const media=content.imageMessage?"image":content.audioMessage?"audio":content.videoMessage?"video":content.documentMessage?"document":"text";
 const text=content.conversation??content.extendedTextMessage?.text??content.imageMessage?.caption??content.videoMessage?.caption??null;
 const contactName=!k.fromMe?(d.contact?.name??d.pushName??null):null;
 const timestamp=Number(d.messageTimestamp);
 const occurred=Number.isFinite(timestamp)&&timestamp>0&&timestamp<4102444800?new Date(timestamp*1000).toISOString():new Date().toISOString();
 return {event_id:"evo:"+k.id,kind:k.fromMe?"message.sent":"message.received",occurred_at:occurred,conversation_id:jid,phone,contact_name:typeof contactName==="string"?contactName.slice(0,200):null,text:typeof text==="string"?text.slice(0,16000):null,details:{source:"evolution",media_type:media,message_id:k.id,sender:k.fromMe?"outgoing":"customer"}};
}
