/** Accept a Brazilian national number; preserve the DDI exactly once. */
export function brazilWhatsAppNumber(value:string):string|null {
 let digits=value.replace(/\D/g,"");
 if((digits.length===12||digits.length===13)&&digits.startsWith("55"))digits=digits.slice(2);
 return /^[1-9][0-9][0-9]{8,9}$/.test(digits) ? "55"+digits : null;
}
