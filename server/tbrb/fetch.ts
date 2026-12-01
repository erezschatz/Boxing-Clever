// Fetching a rankings page: the board's live page for the daily run (task
// 12), or an archived copy for the history tool (task 13), most often an
// archive.org capture, which the parser reads as served, toolbar and all.
// The parse is server/tbrb/parse.ts's; this only fetches.
//
// archive.org can take a minute to answer, so the wait is long; a page that
// does not answer 200 is an error, and nothing is stored (D184).
export async function fetchRankingsPage(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { 'user-agent': 'boxing-clever-tbrb' },
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return await response.text();
}
