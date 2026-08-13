/**
 * Build assigned_user_id and type for scheduled task API payloads.
 * When taskGroupAssigneeTypeFix is enabled and the assignee has a uuid but is not
 * already typed as 'user', treats them as a group and sets type to 'group'.
 *
 * @param {Object|null} assignedUser - The assignee from scheduled_task.assigned_user
 * @param {boolean} taskGroupAssigneeTypeFixEnabled - Value of feature flag taskGroupAssigneeTypeFix
 * @param {string|undefined} [assignedType] - scheduled_task.assigned_type ('user' | 'group' | …)
 * @returns {{ assigned_user_id: Object|null, type: string|undefined }}
 */
export function buildAssigneePayload(
  assignedUser,
  taskGroupAssigneeTypeFixEnabled,
  assignedType
) {
  const assigneeType = assignedType ?? assignedUser?.type;
  const isGroupAssignee =
    taskGroupAssigneeTypeFixEnabled &&
    assignedUser?.uuid &&
    assigneeType === 'group';
  return {
    assigned_user_id: assignedUser
      ? { ...assignedUser, ...(isGroupAssignee ? { type: 'group' } : {}) }
      : null,
    type: isGroupAssignee ? 'group' : assigneeType,
  };
}
