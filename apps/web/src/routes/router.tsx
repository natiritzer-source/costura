import { createBrowserRouter, Navigate } from 'react-router-dom'
import Layout from '../components/Layout.tsx'
import { SECTIONS } from '../components/sections.ts'
import HomePage from '../pages/HomePage.tsx'
import PeopleListPage from '../pages/PeopleListPage.tsx'
import PersonDetailPage from '../pages/PersonDetailPage.tsx'
import PersonNewPage from '../pages/PersonNewPage.tsx'
import PersonEditPage from '../pages/PersonEditPage.tsx'
import ProjectDetailPage from '../pages/ProjectDetailPage.tsx'
import ProjectEditPage from '../pages/ProjectEditPage.tsx'
import ProjectNewPage from '../pages/ProjectNewPage.tsx'
import ProjectsListPage from '../pages/ProjectsListPage.tsx'
import SettingsPage from '../pages/SettingsPage.tsx'
import ShoppingPage from '../pages/ShoppingPage.tsx'
import WishlistPage from '../pages/WishlistPage.tsx'
import ComingSoonPage from '../pages/ComingSoonPage.tsx'
import FabricDetailPage from '../pages/FabricDetailPage.tsx'
import FabricEditPage from '../pages/FabricEditPage.tsx'
import FabricNewPage from '../pages/FabricNewPage.tsx'
import FabricsListPage from '../pages/FabricsListPage.tsx'
import NotFoundPage from '../pages/NotFoundPage.tsx'
import NotionDetailPage from '../pages/NotionDetailPage.tsx'
import NotionEditPage from '../pages/NotionEditPage.tsx'
import NotionNewPage from '../pages/NotionNewPage.tsx'
import NotionsListPage from '../pages/NotionsListPage.tsx'
import FilamentDetailPage from '../pages/FilamentDetailPage.tsx'
import FilamentEditPage from '../pages/FilamentEditPage.tsx'
import FilamentNewPage from '../pages/FilamentNewPage.tsx'
import FilamentsListPage from '../pages/FilamentsListPage.tsx'
import YarnDetailPage from '../pages/YarnDetailPage.tsx'
import YarnEditPage from '../pages/YarnEditPage.tsx'
import YarnNewPage from '../pages/YarnNewPage.tsx'
import YarnsListPage from '../pages/YarnsListPage.tsx'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/ajustes', element: <SettingsPage /> },
      // «Compras» became «Tareas y compras».
      { path: '/compras', element: <Navigate to="/tareas" replace /> },
      { path: '/tareas', element: <ShoppingPage /> },
      { path: '/wishlist', element: <WishlistPage /> },
      { path: '/telas', element: <FabricsListPage /> },
      { path: '/telas/nueva', element: <FabricNewPage /> },
      { path: '/telas/:id', element: <FabricDetailPage /> },
      { path: '/telas/:id/editar', element: <FabricEditPage /> },
      { path: '/lanas', element: <YarnsListPage /> },
      { path: '/lanas/nueva', element: <YarnNewPage /> },
      { path: '/lanas/:id', element: <YarnDetailPage /> },
      { path: '/lanas/:id/editar', element: <YarnEditPage /> },
      { path: '/filamentos', element: <FilamentsListPage /> },
      { path: '/filamentos/nuevo', element: <FilamentNewPage /> },
      { path: '/filamentos/:id', element: <FilamentDetailPage /> },
      { path: '/filamentos/:id/editar', element: <FilamentEditPage /> },
      { path: '/merceria', element: <NotionsListPage /> },
      { path: '/proyectos', element: <ProjectsListPage /> },
      { path: '/medidas', element: <PeopleListPage /> },
      { path: '/medidas/nueva', element: <PersonNewPage /> },
      { path: '/medidas/:id', element: <PersonDetailPage /> },
      { path: '/medidas/:id/editar', element: <PersonEditPage /> },
      { path: '/proyectos/nuevo', element: <ProjectNewPage /> },
      { path: '/proyectos/:id', element: <ProjectDetailPage /> },
      { path: '/proyectos/:id/editar', element: <ProjectEditPage /> },
      { path: '/merceria/nueva', element: <NotionNewPage /> },
      { path: '/merceria/:id', element: <NotionDetailPage /> },
      { path: '/merceria/:id/editar', element: <NotionEditPage /> },
      ...SECTIONS.filter((s) => s.soon).map((s) => ({
        path: s.path,
        element: <ComingSoonPage section={s} />,
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
