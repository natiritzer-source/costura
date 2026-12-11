import { createTheme } from '@mui/material/styles'

// Shared theme. Design tokens for the platform live here.
export const theme = createTheme({
  palette: {
    primary: { main: '#3d3a5c' },
    background: { default: '#f7f4ee' },
  },
  shape: { borderRadius: 8 },
})
