# Disease_Navbar

`Disease_Navbar` navigates between the general and disease-specific dashboard or patient information pages.

## Usage

```jsx
<Disease_Navbar routeStart="/dashboard" />
<Disease_Navbar routeStart="/patient-info" />
```

## Props

| Prop | Description |
| :--- | :--- |
| `routeStart` | Prefix used to build links. Use `"/dashboard"` or `"/patient-info"`. |

The dashboard links include General, Cardiovascular, COPD, Diabetes, Heart, and Liver. The patient information links include the five disease sections without General.

The dashboard view requests the signed-in user's name for the page heading. The component includes previous and next controls and position indicators for smaller layouts.
