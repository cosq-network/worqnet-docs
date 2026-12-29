# Add Leave Type

Create a new type of leave.

## Navigation

- To open this page, go to People > Leave, click the Types tab and then click Add Leave Type.
- Click Back to Leave Types to return to the list.

![Add leave type form](images/leave-type-add.png)

- Name and code (required)
- Description
- Default Days / Year, the number of days given per year
- Color, used for the leave type's icon
- Paid, which is ticked for paid leave
- Requires attachment, which is ticked if a supporting document is needed
- Attachment required after (days), shown only when Requires attachment is ticked
- Minimum advance notice (days), which is how early the leave should be requested

If Attachment required after (days) is 3, the document is needed only for leave longer than 3 days, and it can be uploaded after the leave is approved. If it is left empty, the document is needed when the leave is requested.

## Validation

- **Name:** required, up to 100 characters. Letters, numbers, spaces and symbols are accepted.
- **Code:** required, up to 20 characters. Letters, numbers and symbols are accepted.
- **Description:** optional, up to 500 characters. Any characters are accepted.
- **Default Days / Year:** a whole number, 0 or more. It cannot be left empty.
- **Color:** chosen from the color picker.
- **Attachment required after (days):** optional whole number, 1 or more.
- **Minimum advance notice (days):** optional whole number, 1 or more.

## Actions

- **Create** saves the leave type and returns to the leave types list. A default policy with these settings is created and assigned to the whole company.
- **Cancel** returns to the leave types list without saving.
