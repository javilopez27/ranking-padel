import { parseLeagueData, type LeagueData } from './leagueSchema';
import { readJson } from './readJson';

export async function fetchPublishedLeague(): Promise<LeagueData> {
  const response = await fetch(`${import.meta.env.BASE_URL}league.json`, {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  return parseLeagueData(await readJson(response));
}
