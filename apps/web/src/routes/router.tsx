import { createBrowserRouter, Navigate } from 'react-router-dom'
import Layout from '../components/Layout.tsx'
import FabricDetailPage from '../pages/FabricDetailPage.tsx'
import FabricEditPage from '../pages/FabricEditPage.tsx'
import FabricNewPage from '../pages/FabricNewPage.tsx'
import FabricsListPage from '../pages/FabricsListPage.tsx'
import NotFoundPage from '../pages/NotFoundPage.tsx'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Navigate to="/telas" replace /> },
      { path: '/telas', element: <FabricsListPage /> },
      { path: '/telas/nueva', element: <FabricNewPage /> },
      { path: '/telas/:id', element: <FabricDetailPage /> },
      { path: '/telas/:id/editar', element: <FabricEditPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
