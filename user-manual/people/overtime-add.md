# Record Overtime

Record the extra hours a person worked and give them compensatory off for it.

## Navigation

- To open this page, go to People > Overtime and click Record Overtime.
- After saving, you return to the overtime list.

![Record overtime form](images/overtime-add.png)

- Employee (required), chosen from the staff
- Overtime date (required). Today's date is filled in.
- Hours worked (required)
- Compensatory off, filled in from the hours. 4 hours or more gives ½ day, and 8 hours or more gives 1 day. You can change it.
- Note about what the overtime was for (required)

Compensatory off is added to the person's Compensatory Off leave balance for the current year. To record overtime without it, choose No comp-off.

Compensatory off can be given only if there is an active leave type with the code CO. If there is none, a message is shown, and you can still record the hours.

## Validation

- **Employee:** required, must be a staff member.
- **Overtime Date:** required, today or earlier.
- **Hours:** required, from 0.25 to 24. A person cannot have more than 24 hours of overtime on one date.
- **Compensatory Off:** from 0 to 5 days, in half days.
- **Note:** required, up to 500 characters. Any characters are accepted.

## Actions

- **Save Overtime** saves the entry and adds the compensatory off.
- **Cancel** returns to the overtime list without saving.
