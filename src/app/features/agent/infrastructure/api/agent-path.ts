const AGENTS_PATH = '/api/agents';

export function agentPath(name: string, path = ''): string {
  return `${AGENTS_PATH}/${encodeURIComponent(name)}${path}`;
}
