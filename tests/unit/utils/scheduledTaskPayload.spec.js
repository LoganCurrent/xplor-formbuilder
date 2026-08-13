import { buildAssigneePayload } from '@/utils/scheduledTaskPayload';

describe('buildAssigneePayload', () => {
  it('does not treat a user with uuid as a group when the fix flag is enabled', () => {
    const userAssignee = {
      type: 'user',
      uuid: '11111111-1111-1111-1111-111111111111',
      id: 42,
      first_name: 'Pat',
      last_name: 'Lee',
      email: 'pat@example.com',
    };
    const result = buildAssigneePayload(userAssignee, true);
    expect(result.assigned_user_id).toEqual(userAssignee);
    expect(result.assigned_user_id.type).toBe('user');
    expect(result.type).toBe('user');
  });

  it('sets group type on payload when flag is enabled and assignee type is group', () => {
    const groupAssignee = {
      type: 'group',
      uuid: 'dfa43dda-27cc-4efa-8455-c72ffbf758f3',
      name: 'Studio Manager',
      email: 'Studio Manager + Studio Account',
    };
    const result = buildAssigneePayload(groupAssignee, true);
    expect(result.assigned_user_id).toEqual(
      expect.objectContaining({ type: 'group', uuid: groupAssignee.uuid })
    );
    expect(result.type).toBe('group');
  });

  it('does not set group type when assigned_user omits type but assigned_type is user', () => {
    const assigneeNoNestedType = {
      uuid: '11111111-1111-1111-1111-111111111111',
      id: 42,
      first_name: 'Pat',
      last_name: 'Lee',
      email: 'pat@example.com',
    };
    const result = buildAssigneePayload(assigneeNoNestedType, true, 'user');
    expect(result.assigned_user_id).toEqual(assigneeNoNestedType);
    expect(result.type).toBe('user');
  });
});
