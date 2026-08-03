import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "@/store/api/baseApi";
import "@/store/api/usersApi";
import "@/store/api/authApi";
import "@/store/api/categoriesApi";
import "@/store/api/productsApi";
import "@/store/api/dentistsApi";
import "@/store/api/settingsApi";
import "@/store/api/casesApi";
import "@/store/api/notificationsApi";
import "@/store/api/uploadsApi";

export function makeStore() {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
