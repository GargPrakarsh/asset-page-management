import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Login from "./Login";

import Requester from "./pages/Requester";
import Approver from "./pages/Approver";
import FA from "./pages/FA";
import Taxation from "./pages/Taxation";
import ProtectedRoute from "./ProtectedRoute";
import Admin from "./pages/Admin";
import { ThemeProvider } from "./context/ThemeContext";

function App() {
  return (
    <ThemeProvider>
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
      <BrowserRouter>
        <Routes>

          {/* Login page */}
          <Route path="/" element={<Login />} />

          {/* Role protected dashboards */}
          <Route
            path="/requester"
            element={
              <ProtectedRoute allowedRole="requester">
                <Requester />
              </ProtectedRoute>
            } />

          <Route
            path="/approver"
            element={
              <ProtectedRoute allowedRole="approver">
                <Approver />
              </ProtectedRoute>
            } />

          <Route
            path="/fa"
            element={
              <ProtectedRoute allowedRole="fa">
                <FA />
              </ProtectedRoute>
            } />

          <Route
            path="/taxation"
            element={
              <ProtectedRoute allowedRole="taxation">
                <Taxation />
              </ProtectedRoute>
            } />

          <Route path="/admin" element={
            <ProtectedRoute allowedRole="admin">
              <Admin />
            </ProtectedRoute>
          } />

        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
