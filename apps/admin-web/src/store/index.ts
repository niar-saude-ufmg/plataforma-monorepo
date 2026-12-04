import { configureStore } from '@reduxjs/toolkit';
import authReducer from './auth/auth.slice';
import specialtiesReducer from './specialties/specialties.slice';
import usersReducer from './users/users.slice';
import projectsReducer from "./projects/projects.slice";
import './users/users.api';
import questionnairesReducer from './questionnaires/questionnaires.slice';

import projectTemplatesReducer from './project-templates/project-templates.slice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    specialties: specialtiesReducer,
    users: usersReducer,
    projects: projectsReducer,
    questionnaires: questionnairesReducer,
    projectTemplates: projectTemplatesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
