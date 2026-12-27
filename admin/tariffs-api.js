// Uses the authenticated CRM request path; no credentials, no price data, no persistent storage.
export function protectedPricing(crm) {
  const rpc=(name,args={})=>crm.request('/rest/v1/rpc/'+name,'POST',args);
  return Object.freeze({
    current:()=>rpc('crm_tariff_current'),
    preview:(catalogue,expectedVersion)=>rpc('crm_tariff_preview',{p_catalogue:catalogue,p_expected_version:expectedVersion}),
    activate:(draftId,expectedVersion,confirm)=>rpc('crm_tariff_activate',{p_draft_id:draftId,p_expected_version:expectedVersion,p_confirm:confirm===true}),
    quote:(input,expectedVersion)=>rpc('crm_tariff_quote',{p_input:input,p_expected_version:expectedVersion}),
    snapshot:(operationId,requestId,input,expectedVersion,leadUpdatedAt,confirm)=>rpc('crm_tariff_snapshot',{p_operation_id:operationId,p_request_id:requestId,p_input:input,p_expected_version:expectedVersion,p_lead_updated_at:leadUpdatedAt,p_confirm:confirm===true}),
    snapshots:requestId=>rpc('crm_tariff_snapshots',{p_request_id:requestId})
  });
}
