# Vital

`Vital` displays a measurement, its unit, and an optional normal range.

## Usage

```jsx
<Vital
  value="72"
  unit="bpm"
  normalMin="60"
  normalMax="100"
/>
```

## Props

| Prop | Description |
| :--- | :--- |
| `value` | Measurement shown prominently. |
| `unit` | Optional unit label. |
| `normalMin` | Optional lower normal bound. |
| `normalMax` | Optional upper normal bound. |
| `warning` | Optional CSS class for the value, such as `safe`, `moderate`, or `danger`. |

The component formats the normal range based on which bounds are supplied. It does not calculate or validate the result.
