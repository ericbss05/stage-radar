import { USER_AGENT } from "../config";
import type { Fetch } from "../http";
import { isPublicHttpUrl } from "./url";

/** robots.txt : groupe le plus spécifique, puis règle la plus longue (Allow gagne à égalité). */
export function isAllowedByRobots(txt: string, path: string, agent = USER_AGENT): boolean {
  const groups: { agents: string[]; rules: [boolean, string][] }[] = [];
  let current: (typeof groups)[number] | null = null, inAgents = false;
  for (const line of txt.split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2];
    if (key === "user-agent") {
      if (!inAgents) groups.push((current = { agents: [], rules: [] }));
      current!.agents.push(value.toLowerCase());
      inAgents = true;
    } else if (key === "allow" || key === "disallow") {
      inAgents = false;
      if (current && value) current.rules.push([key === "allow", value]);
    }
  }
  const ours = groups.filter((g) => g.agents.some((a) => a !== "*" && agent.toLowerCase().includes(a)));
  const rules = (ours.length ? ours : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  let best: [number, boolean] = [-1, true];
  for (const [allow, pattern] of rules) {
    const re = new RegExp("^" + pattern.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\?\$$/, "$"));
    if (re.test(path) && (pattern.length > best[0] || (pattern.length === best[0] && allow))) best = [pattern.length, allow];
  }
  return best[1];
}

/** 4xx : pas de règles. Erreur serveur ou réseau : on s'abstient. */
export const createRobotsChecker = (fetchImpl: Fetch = fetch) => {
  const cache = new Map<string, string | null>();
  return async (url: string): Promise<boolean> => {
    const u = new URL(url);
    if (!cache.has(u.origin)) {
      let target = `${u.origin}/robots.txt`, txt: string | null = null;
      try {
        for (let hop = 0; hop < 4; hop++) {
          if (!isPublicHttpUrl(target)) break;
          const res = await fetchImpl(target, { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": USER_AGENT } });
          const location = res.headers.get("location");
          if (res.status >= 300 && res.status < 400 && location) { target = new URL(location, target).toString(); continue; }
          txt = res.ok ? (await res.text()).slice(0, 200_000) : res.status < 500 ? "" : null;
          break;
        }
      } catch {
        txt = null;
      }
      cache.set(u.origin, txt);
    }
    const txt = cache.get(u.origin);
    return txt != null && isAllowedByRobots(txt, u.pathname + u.search);
  };
};
