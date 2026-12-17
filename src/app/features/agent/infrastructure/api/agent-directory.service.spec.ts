import { TestBed } from '@angular/core/testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import { AgentDirectoryService } from './agent-directory.service';
import { agentPath } from './agent-path';

describe('AgentDirectoryService', () => {
  afterEach(() => vi.unstubAllGlobals());

  function service(): AgentDirectoryService {
    TestBed.configureTestingModule({
      providers: provideSignedIn(),
    });
    return TestBed.inject(AgentDirectoryService);
  }

  it('asks the supervisor which agents answer', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          agents: [
            {
              name: 'observation',
              description: 'the observation agent',
              skills: [{ id: 'answer', name: 'Answer', description: 'Explains.', tags: ['x'] }],
            },
          ],
        }),
      ),
    );
    vi.stubGlobal('fetch', fetch);

    const agents = await service().list();

    expect(fetch.mock.calls[0][0]).toBe('/api/agents/supervisor/v1/agents');
    expect(agents).toEqual([
      {
        name: 'observation',
        description: 'the observation agent',
        skills: [{ id: 'answer', name: 'Answer', description: 'Explains.' }],
      },
    ]);
  });

  it('fails when the supervisor does not answer 2xx', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 502 })));

    await expect(service().list()).rejects.toThrow('502');
  });
});

describe('agentPath', () => {
  it('reaches every agent at its own path', () => {
    expect(agentPath('supervisor')).toBe('/api/agents/supervisor');
    expect(agentPath('observation', '/v1/models')).toBe('/api/agents/observation/v1/models');
  });
});
