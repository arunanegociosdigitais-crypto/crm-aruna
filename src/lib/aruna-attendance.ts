export const days = ["segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado","domingo"] as const;
export type Preferences = {
 identity:string; personality:string; callName:boolean; memory:number; waitMinutes:number;
 humanTakeover:boolean; silenceMinutes:number; unread:boolean; orderMode:boolean;
 handoff:boolean; handoffHours:number; excluded:string; scheduleEnabled:boolean;
 schedule:{enabled:boolean; start:string; end:string}[];
 catalog:boolean; catalogUrl:string; website:string; websiteScope:"page"|"site"; forwarding:string;
};
export const defaultPreferences: Preferences = {
 identity:"Assistente da Aruna",personality:"Padrão",callName:true,memory:10,waitMinutes:2,
 humanTakeover:true,silenceMinutes:30,unread:false,orderMode:false,handoff:true,handoffHours:6,
 excluded:"",scheduleEnabled:false,schedule:days.map((_,i)=>({enabled:i<6,start:"09:00",end:i===5?"13:00":"18:00"})),
 catalog:false,catalogUrl:"",website:"",websiteScope:"page",forwarding:""
};
export function loadPreferences(raw:unknown):Preferences {
 const data=raw && typeof raw==="object" ? raw as Partial<Preferences> : {};
 return {...defaultPreferences,...data,schedule: Array.isArray(data.schedule)&&data.schedule.length===7 ? data.schedule : defaultPreferences.schedule};
}
export function contactGreeting(name: string | null | undefined, useName: boolean) {
 const n = name?.trim();
 return useName && n && !/^\+?[\d\s()-]+$/.test(n) ? n : null;
}
