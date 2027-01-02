# Styles by Sheba: the words, for AI agents

This folder holds the words that change most, in plain text. It is written for an AI agent working for the charity: the person says
what they want in plain English, and the agent makes the change here.

## Working with the person

- Change only what they asked for. Never invent a price, date, name or fact: ask.
- Work on a new branch and open a pull request. Show the before and after in plain words.
- Merge only after they say yes to that change. **Test and Build** must be green first.
- If the check fails, its last lines say in plain words which file and line to fix. Fix it and go on.
- Nothing on the website changes before the merge.

## What each file changes

| File                | Where it shows                                      |
| ------------------- | --------------------------------------------------- |
| `announcement.md`   | A line across the top of every page. Empty for now. |
| `specials.md`       | The Specials tab on the Services page               |
| `prices.md`         | The other tabs on the Services page                 |
| `hours.md`          | Hours of operation on the Meet Ms. Sheba page       |
| `contact-notice.md` | The notice at the top of the Contact page           |
| `meet-notice.md`    | The notice on the Meet Ms. Sheba page               |

Lines starting with `#` and a space are notes and never show on the website.

## Examples

Change a price, or add a service by adding a line:

```
- $35.00 | Shear Cut
```

Add a special, with the name, when it runs, and what the customer gets:

```
- New Year Special | 1/15/27 - 1/31/27 | Save $10 off any full priced service.
```

Take a notice down by deleting its words. Put a link in any line like this:

```
[Book online](https://stylesbysheba.booksy.com/)
```

Everything else, like a new page or a photo, is in `public/`.
