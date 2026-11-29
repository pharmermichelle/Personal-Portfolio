export async function readAccountXP(client, account, isCurrent = () => true) {
  const rows = [];
  let afterId = null;
  while (isCurrent()) {
    let query = client.from("xp_ledger")
      .select("id,game_id,amount").eq("user_id", account).order("id").limit(250);
    if (afterId !== null) query = query.gt("id", afterId);
    const result = await query;
    if (!isCurrent()) return { data: [] };
    if (result.error) return result;
    if (!result.data?.length) return { data: rows };
    rows.push(...result.data);
    afterId = result.data[result.data.length - 1].id;
  }
  return { data: [] };
}
