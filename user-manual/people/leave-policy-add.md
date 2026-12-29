# Add Leave Policy

Create a set of rules for a leave type.

## Navigation

- To open this page, go to People > Leave, click the Policies tab and then click Add Policy.
- Click Back to Leave Policies to return to the list.

![Add leave policy: details and allocation](images/leave-policy-add-1.png)

- Leave type the policy is for (required)
- Name (required) and description
- Paid leave, which is ticked for paid leave
- Allocation Type, which is how the days are given:
  - Immediate: all the days at once
  - Monthly or Quarterly: some days every month or every three months
  - Anniversary: once a year, on the date the person joined
- Allocation Rate / Period, the number of days given each time. Leave it empty for Immediate.

![Add leave policy: expiry, carry forward and request rules](images/leave-policy-add-2.png)

- Expiry Type: Never Expires, End of Cycle or Fixed Days After Allocation
- Expiry After Days, available only for Fixed Days After Allocation
- Carry Forward, which is whether unused days move to the next year: None, Capped or Unlimited
- Max Carry Forward Days, available only for Capped
- Approval required. If it is not ticked, requests are approved automatically.
- Minimum advance notice (days), which is how early the leave should be requested. A request with less notice is marked as a late request.
- Max late requests before Loss of Pay. After this many approved late requests in a year, the approver can change a further late request to Loss of Pay.
- Requires attachment, which is ticked if a supporting document is needed
- Attachment required after (days), shown only when Requires attachment is ticked
- Gender-specific, which is ticked if the leave is only for one gender. You then choose Male or Female.

The number of days given per year is not set here. It comes from Default Days / Year of the leave type.

If Attachment required after (days) is 3, the document is needed only for leave longer than 3 days, and it can be uploaded after the leave is approved. If it is left empty, the document is needed when the leave is requested.

## Validation

- **Leave Type:** required. It cannot be changed after the policy is created.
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

- **Create** saves the policy and returns to the leave policies list. The policy is not used until you assign it on the Policy Assignments tab.
- **Cancel** returns to the leave policies list without saving.
