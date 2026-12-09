# Section

`Section` wraps content in a styled card. It can also show a heading, badge, highlight, and decorative image.

## Usage

```jsx
<Section
  title="Health status"
  positiveBadge
  highlight="positive"
>
  <p>Your latest measurements</p>
</Section>
```

## Props

| Prop | Description |
| :--- | :--- |
| `title` | Optional heading. |
| `subtitle` | Optional text below the heading. |
| `logo` | Optional image shown with the heading. |
| `positiveBadge` | Shows the positive badge. |
| `negativeBadge` | Shows the negative badge. |
| `highlight` | Use `"positive"` or `"negative"` for a matching border highlight. |
| `curve` | Optional decorative image displayed below the content. |
| `children` | Content inside the card. |

If both badge props are true, the positive badge is shown.
