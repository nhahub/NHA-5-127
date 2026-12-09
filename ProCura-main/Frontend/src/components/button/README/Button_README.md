# Button

`Button` renders a styled native button with optional icons.

## Usage

```jsx
<Button
  buttonContent="Open profile"
  logoLeft={editIcon}
  actionOnClick={openProfile}
/>
```

## Props

| Prop | Default | Description |
| :--- | :--- | :--- |
| `buttonContent` | — | Text or other content inside the button. |
| `logoLeft` | — | Optional icon shown before the content. |
| `logoRight` | — | Optional icon shown after the content. |
| `appearance` | `"default"` | Use `"default"` for the normal style. Another value uses the cancel/back style. |
| `disabled` | `false` | Disables the button. |
| `type` | `"button"` | Native button type, such as `"submit"` or `"reset"`. |
| `actionOnClick` | — | Function called when the button is clicked. |
| `ariaLabel` | — | Optional accessible label. |

For a form submit button, use `type="submit"` and handle validation and submission in the form.
