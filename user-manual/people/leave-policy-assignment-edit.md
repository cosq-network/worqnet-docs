# Edit Leave Policy Assignment

Change the policy, scope or dates of a leave policy assignment.

## Navigation

- To open this page, open the policy assignment and click Edit.
- Click Back to Policy Assignment to return to its details.

![Edit policy assignment form](images/leave-policy-assignment-edit.png)

- Leave type, which cannot be changed. To use another leave type, remove this assignment and add a new one.
- Policy (required), which lists only the policies of this leave type
- Scope (required): Company Default, Department or Employee
- Department or employee, depending on the scope. It is not needed for Company Default.
- Effective From, the date the assignment starts
- Effective To, the date the assignment ends. Leave it empty for no end date.

## Validation

- **Policy** and **Scope:** required.
- **Department** or **Employee:** required when that scope is selected.
- **Effective From:** if it is left empty, the earlier date is kept.
- **Effective To:** optional. It cannot be earlier than Effective From.
- There can be only one company default for each leave type, and one assignment for each department or employee.
- The scope can be changed to an employee only if the leave type has no other company default and no assignment for the employee's department.

## Actions

- **Save** saves the changes and returns to the assignment's details.
- **Cancel** returns to the assignment's details without saving.
