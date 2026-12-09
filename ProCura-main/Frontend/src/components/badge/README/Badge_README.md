# Badge

`Badge` shows a check or warning icon for a status. It does not add text or decide whether a status is positive or negative.

## Usage

```jsx
<Badge state="positive" />
<Badge state="negative" />
```

## Props

| Prop | Values | Description |
| :--- | :--- | :--- |
| `state` | `"positive"` or `"negative"` | Shows the matching status icon. Any other value shows no icon. |

The component includes separate light and dark theme icons. CSS selects the icon for the active theme.
