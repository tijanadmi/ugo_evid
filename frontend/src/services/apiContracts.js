export function getContract(api, id, signal) {
  return api(`/ugo_evid/${id}/detalji`, { signal });
}

export function getContracts(
  api,
  { status, page, pageSize, orgID, supplier, responsible, signal },
) {
  const query = new URLSearchParams({
    page_id: page,
    page_size: pageSize,
    id_ugo_org: orgID,
  });
  if (responsible) query.set("odgovorno_lice", responsible);
  if (supplier) query.set("dobavljac", supplier);
  return api(`/ugo_evid/${status}?${query}`, { signal });
}
