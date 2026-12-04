/** Only share concurrent reads. Never retain a settled response or replay a mutation. */
export class InFlightReads{
 private readonly pending=new Map<string,Promise<unknown>>();
 run<T>(key:string,load:()=>Promise<T>):Promise<T>{
  const existing=this.pending.get(key);if(existing)return existing as Promise<T>;
  const task=Promise.resolve().then(load);this.pending.set(key,task);
  const clear=()=>{if(this.pending.get(key)===task)this.pending.delete(key)};
  void task.then(clear,clear);return task;
 }
}
