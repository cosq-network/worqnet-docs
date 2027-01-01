# Edit Leave Policy

Change the rules of a leave policy.

## Navigation

- To open this page, open the leave policy and click Edit.
- Click Back to Leave Policies to return to the list.

![Edit leave policy: details and allocation](images/leave-policy-edit-1.png)

- Name (required) and description
- Active, which shows the policy as Active or Inactive in the list
- Paid leave, which is ticked for paid leave
- Allocation Type, which is how the days are given: Immediate, Monthly, Quarterly or Anniversary
- Allocation Rate / Period, the number of days given each time. Leave it empty for Immediate.
- Expiry Type: Never Expires, End of Cycle or Fixed Days After Allocation
- Expiry After Days, available only for Fixed Days After Allocation

![Edit leave policy: carry forward and request rules](images/leave-policy-edit-2.png)

- Carry Forward, which is whether unused days move to the next year: None, Capped or Unlimited
- Max Carry Forward Days, available only for Capped
- Approval required. If it is not ticked, requests are approved automatically.
- Minimum advance notice (days), which is how early the leave should be requested. A request with less notice is marked as a late request.
- Max late requests before Loss of Pay. After this many approved late requests in a year, the approver can change a further late request to Loss of Pay.
- Requires attachment, which is ticked if a supporting document is needed
- Attachment required after (days), shown only when Requires attachment is ticked
- Gender-specific, which is ticked if the leave is only for one gender
- Applicable Gender, shown only when Gender-specific is ticked

The leave type of a policy cannot be changed. The number of days given per year comes from Default Days / Year of the leave type.

## Validation

- **Name:** required, up to 150 characters. Letters, numbers, spaces and symbols are accepted.
- **Description:** optional, up to 500 characters. Any characters are accepted.
- **Allocation Rate / Period:** a number, 0 or more, with up to 2 decimal places. Needed for Monthly, Quarterly and Anniversary.
- **Expiry After Days:** a whole number, 0 or more.
- **Max Carry Forward Days:** a number, 0 or more, in steps of 0.5. Fill it in when Carry Forward is Capped.
- **Minimum advance notice (days):** optional whole number, 1 or more.
- **Max late requests before Loss of Pay:** optional whole number, 1 or more.
- **Attachment required after (days):** optional whole number, 1 or more.
- **Applicable Gender:** Male or Female. Choose one when Gender-specific is ticked.

## Actions

- **Save** saves the changes and returns to the leave policies list.
- **Cancel** returns to the leave policies list without saving.
- To stop a policy from applying to staff, remove its assignment on the Policy Assignments tab. If a leave type has no assignment left, its default policy is used.
