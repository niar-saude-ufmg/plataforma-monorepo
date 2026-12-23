import {
  BrowserRouter,
  Navigate,
  useInRouterContext,
  useParams,
  useRoutes,
} from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import { RoleGuard } from "../guards/RoleGuard";
import { AdminLayout } from "../layouts/AdminLayout/AdminLayout";
import { Profile } from "../pages/Profile/Profile";
import { Projects } from "../pages/Projects/Projects";
import { RoleHome } from "../pages/RoleHome/RoleHome";
import { Specialties } from "../pages/Specialties/Specialties";
import { ProjectTemplates } from "../pages/ProjectTemplates/ProjectTemplates";
import { Questionnaires } from "../pages/Questionnaires/Questionnaires";
import { Settings } from "../pages/Settings/Settings";
import { Specialty } from "../pages/Specialty/Specialty";
import { User } from "../pages/User/User";
import { Users } from "../pages/Users/Users";
import { useAppSelector } from "../store/hooks";
import { selectAuthSelected } from "../store/auth/auth.selectors";
import { getRoleHomePath } from "./role-routes";
import { ProjectTemplateView } from "../pages/ProjectTemplateView/ProjectTemplateView";
import { ProjectSectionTemplate } from "../pages/ProjectSectionTemplate/ProjectSectionTemplate";

function CurrentRoleRedirect() {
  const user = useAppSelector(selectAuthSelected);

  return <Navigate replace to={user ? getRoleHomePath(user.role) : "/login"} />;
}

function SpecialtyRoute() {
  const { mode } = useParams();

  return mode === "novo" || mode === "editar"
    ? <Specialty />
    : <Navigate replace to=".." />;
}

export const ADMIN_ROUTES: RouteObject[] = [
  {
    id: "admin",
    path: ":role",
    element: (
      <RoleGuard>
        <AdminLayout />
      </RoleGuard>
    ),
    children: [
      {
        id: "admin:home",
        path: "home",
        element: <RoleHome />,
      },
      {
        id: "admin:projetos",
        path: "projetos",
        element: <Projects />,
      },
      {
        id: "admin:usuarios",
        path: "usuarios",
        children: [
          {
            index: true,
            id: "admin:usuarios:index",
            element: <Users />,
          },
          {
            id: "admin:usuarios:novo",
            path: "novo",
            element: (
              <RoleGuard allowedRoles={["admin"]}>
                <User />
              </RoleGuard>
            ),
          },
        ],
      },
      {
        id: "admin:especialidades",
        path: "especialidades",
        children: [
          {
            index: true,
            id: "admin:especialidades:index",
            element: <Specialties />,
          },
          {
            id: "admin:especialidades:form",
            path: ":mode",
            element: <SpecialtyRoute />,
          },
        ],
      },
      {
        id: "admin:configuracoes",
        path: "configuracoes",
        element: (
          <RoleGuard allowedRoles={["admin"]}>
            <Settings />
          </RoleGuard>
        ),
        children: [
          { index: true, element: <Navigate replace to="artefatos-fiar" /> },
          {
            path: "artefatos-fiar",
            children: [
              { index: true, element: <Questionnaires /> },
              { path: "visualizar/:id", element: null },
              { path: "novo", element: null },
              { path: "editar/:id", element: null },
            ],
          },
          {
            path: "templates-projeto",
            children: [
              { index: true, element: < ProjectTemplates /> },
              { path: "visualizar/:id", element: < ProjectTemplateView /> },
              { path: "novo", element: <ProjectSectionTemplate /> },
              { path: "editar/:id", element: <ProjectSectionTemplate /> },
            ],
          },
        ],
      },
      {
        id: "admin:perfil",
        path: "perfil",
        element: <Profile />,
      },
      {
        path: "*",
        element: <CurrentRoleRedirect />,
      },
    ],
  },
  {
    path: "*",
    element: <CurrentRoleRedirect />,
  },
];

function RoleRoutes() {
  return useRoutes(ADMIN_ROUTES);
}

export function AdminRoutes() {
  const inRouterContext = useInRouterContext();

  return inRouterContext ? <RoleRoutes /> : (
    <BrowserRouter basename="/admin">
      <RoleRoutes />
    </BrowserRouter>
  );
}
