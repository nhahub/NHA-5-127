# Graph

`Graph` renders a responsive Recharts line chart using one or more data keys.

## Usage

```jsx
<Graph
  data={[
    { label: 'Mon', value: 62 },
    { label: 'Tue', value: 68 },
  ]}
  xKey="label"
  yKey1="value"
  color1="#3478C9"
/>
```

## Props

| Prop | Default | Description |
| :--- | :--- | :--- |
| `data` | — | Array of objects displayed by the chart. |
| `xKey` | `"label"` | Key used for the X-axis labels. |
| `yKey1` | `"value"` | Key for the first line. |
| `yKey2` | — | Optional key for a second line. |
| `yKey3` | — | Optional key for a third line. |
| `color1`, `color2`, `color3` | — | Stroke colors for the chart lines. |
| `yDomain` | Recharts default | Optional Y-axis domain. |
| `valueFormatter` | — | Optional formatter for Y-axis and tooltip values. |
| `showLegend` | `true` | Shows or hides the legend. |

The chart uses the parent container's width and height.