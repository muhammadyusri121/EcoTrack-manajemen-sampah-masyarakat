import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Login from "./pages/Login";
import MasyarakatDashboard from "./pages/MasyarakatDashboard";
import PetugasDashboard from "./pages/PetugasDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import PrivateRoute from "./components/PrivateRoute";
import "./App.css";
import "leaflet/dist/leaflet.css";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/masyarakat/*"
            element={
              <PrivateRoute role="masyarakat">
                <MasyarakatDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/petugas/*"
            element={
              <PrivateRoute role="petugas">
                <PetugasDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <PrivateRoute role="admin">
                <AdminDashboard />
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}

export default App;