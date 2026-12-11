import type { WorkflowState, WorkflowSummary } from '../domain/workflow';
import type { TaskerControls } from './tasker-controls';
import { WorkflowActions } from './workflow-actions';

function summary(id: string, state: WorkflowState = 'ACTIVE'): WorkflowSummary {
  return {
    id,
    owner: 'someone',
    name: `Workflow ${id}`,
    description: '',
    state,
    version: 1,
    updatedAt: '2026-12-10T07:00:00Z',
    nextRunAt: null,
    lastRunAt: null,
  };
}

function actions(controls: Partial<TaskerControls>): WorkflowActions {
  const created = new WorkflowActions(controls as TaskerControls);
  created.workflows.set([summary('a'), summary('b')]);
  return created;
}

describe('WorkflowActions', () => {
  it('replaces the row with what the service answered', async () => {
    const created = actions({ pause: vi.fn().mockResolvedValue(summary('a', 'PAUSED')) });

    expect(await created.pause(summary('a'))).toBe(true);

    expect(created.workflows().map((workflow) => workflow.state)).toEqual(['PAUSED', 'ACTIVE']);
  });

  it('keeps the row when archiving is not confirmed', async () => {
    const created = actions({ archive: vi.fn().mockResolvedValue(null) });

    await created.archive(summary('a'));

    expect(created.workflows().map((workflow) => workflow.state)).toEqual(['ACTIVE', 'ACTIVE']);
  });

  it('drops a deleted row and reports whether it was deleted', async () => {
    const created = actions({
      remove: vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false),
    });

    expect(await created.remove(summary('a'))).toBe(true);
    expect(await created.remove(summary('b'))).toBe(false);

    expect(created.workflows().map((workflow) => workflow.id)).toEqual(['b']);
  });

  it('shows why an action failed', async () => {
    const created = actions({ resume: vi.fn().mockRejectedValue(new Error('Not allowed')) });

    expect(await created.resume(summary('a', 'PAUSED'))).toBe(false);

    expect(created.error()).toBe('Not allowed');
  });
});
