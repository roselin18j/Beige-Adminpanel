import { BrowserRouter, Routes, Route } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "react-toastify/dist/ReactToastify.css";
import "@fortawesome/fontawesome-free/css/fontawesome.min.css";
import "@fortawesome/fontawesome-free/css/solid.min.css";
import "@fortawesome/fontawesome-free/css/v4-shims.min.css";
import "./App.css";

import { Suspense, lazy } from "react";
import Login from "./Seperate/Login";
import Forgetpassword from "./Seperate/Forgetpassword";
import Resetpassword from "./Seperate/Resetpassword";
import Otp from "./Seperate/Otp";

import "./theme.css";
import ProtectedRoute from "./Auth/ProtectedRoute";
import PublicRoute from "./Auth/PublicRoute";

// The workspace is downloaded only after sign-in.
const SideBar = lazy(() => import("./Seperate/SideBar"));

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/forgetpassword"
            element={
              <PublicRoute>
                <Forgetpassword />
              </PublicRoute>
            }
          />

          <Route
            path="/resetpassword/:token"
            element={
              <PublicRoute>
                <Resetpassword />
              </PublicRoute>
            }
          />

          <Route
            path="/otp"
            element={
              <PublicRoute>
                <Otp />
              </PublicRoute>
            }
          />

          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Suspense fallback={<p role="status" className="p-4">Loading workspace…</p>}><SideBar /></Suspense>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;