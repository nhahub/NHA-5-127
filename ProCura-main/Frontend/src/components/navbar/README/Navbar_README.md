# Navbar

`Navbar` is the main navigation inside the authenticated application layout.

## Usage

```jsx
<Navbar />
```

It provides links to:

- Dashboard: `/dashboard`
- Patient Info: `/patient-info`
- Patient History: `/patient-history`
- Settings: `/settings`
- Profile: `/profile`

The ProCura logo is a link to `/`. The Dashboard link is also active on dashboard subpages.

The component uses React Router and translated navigation labels. It must be rendered inside a React Router provider.
