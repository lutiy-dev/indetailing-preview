export function createRenderGate(getToken,getView){
 let epoch=0;
 return {
  invalidate(){epoch++},
  capture(){const stamp=epoch,token=getToken(),view=getView();return ()=>Boolean(token)&&epoch===stamp&&getToken()===token&&getView()===view}
 }
}
