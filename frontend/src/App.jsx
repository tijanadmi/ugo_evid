import AdminLayout from "./features/admin/AdminLayout";
import AdminUsers from "./features/admin/AdminUsers";
import AdminNotifications from "./features/admin/AdminNotifications";
import AdminHistory from "./features/admin/AdminHistory";
import WorkCalendar from "./pages/WorkCalendar";
import AppToaster from "./ui/AppToaster";
import DataSync from "./services/DataSync";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./services/queryClient";
import { AuthProvider } from "./context/AuthContext";
import { PortalLayout, WorkspaceLayout } from "./ui/AppLayout";
import ProtectedRoute from "./ui/ProtectedRoute";
import NotFound from "./pages/PageNotFound";
import Login from "./pages/Login";
import Portal from "./pages/Portal";
import Contracts from "./pages/Contracts";
import Contract from "./pages/Contract";
import Partners from "./pages/Partners";
import ContractGuide from "./pages/ContractGuide";
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppToaster />
          <DataSync />
          <a className="skip-link" href="#main-content">
            Pređi na sadržaj
          </a>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<PortalLayout />}>
                <Route index element={<Portal />} />
                <Route path="administracija" element={<AdminLayout />}>
                  <Route index element={<Navigate to="korisnici" replace />} />
                  <Route path="korisnici" element={<AdminUsers />} />
                  <Route path="obavestenja" element={<AdminNotifications />} />
                  <Route path="istorija" element={<AdminHistory />} />
                </Route>
              </Route>
              <Route path="/ugovori" element={<WorkspaceLayout />}>
                <Route path="uputstvo" element={<ContractGuide />} />
                <Route path="radni-kalendar" element={<WorkCalendar />} />
                <Route path="partneri" element={<Partners />} />
                <Route path="detalji/:id" element={<Contract />} />
                <Route index element={<Navigate to="otvoreni" replace />} />
                <Route
                  path="otvoreni"
                  element={<Contracts key="otvoreni" status="otvoreni" />}
                />
                <Route
                  path="zatvoreni"
                  element={<Contracts key="zatvoreni" status="zatvoreni" />}
                />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
