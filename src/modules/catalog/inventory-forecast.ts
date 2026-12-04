export function forecastInventory(stock:number,observed:number|null,samples:number,leadDays:number,safetyDays:number){
 if(!Number.isFinite(stock)||stock<0||!Number.isInteger(samples)||samples<0||!Number.isFinite(leadDays)||leadDays<1||leadDays>90||!Number.isFinite(safetyDays)||safetyDays<0||safetyDays>30)throw Error("Invalid inventory planning inputs");
 if(observed===null||!Number.isFinite(observed)||observed<=0||samples<3)return null;
 const daily=observed/30;
 return {daily,coverDays:stock/daily,reorderQuantity:Math.max(0,Math.ceil(daily*(leadDays+safetyDays)-stock)),projected30:observed};
}
