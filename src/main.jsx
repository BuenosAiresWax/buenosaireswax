import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { CartProvider } from "./context/CartContext";
import { PlayerProvider } from "./player/PlayerContext.jsx"; // <-- NUEVO
import { SiteFeaturesProvider } from "./context/SiteFeaturesContext";
import DropGate from "./components/DropGate.jsx";
import AdminRoute from "./components/AdminRoute.jsx";
import AdminPedidosRealtimeRoute from "./components/AdminPedidosRealtimeRoute.jsx";
import AdminVinylClubRoute from "./components/AdminVinylClubRoute.jsx";
import AdminBoxNavidadRoute from "./components/AdminBoxNavidadRoute.jsx";
import ProductPage from "./components/ProductPage.jsx";
import AppLayout from "./components/AppLayout.jsx";
import CatalogPage from "./components/CatalogPage.jsx";
import CatalogAccessGate from "./components/CatalogAccessGate.jsx";
import VinylClubPage from "./components/VinylClubPage.jsx";
import NavidadBoxPage from "./components/NavidadBoxPage.jsx";
import HomePageRoute from "./components/HomePageRoute.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CartProvider>
      <PlayerProvider>
        <SiteFeaturesProvider>
          <HashRouter>
            <Routes>
              <Route path="/" element={<AppLayout />}>
                <Route index element={<HomePageRoute />} />
                <Route
                  path="drop"
                  element={
                    <DropGate>
                      <App forceDrop />
                    </DropGate>
                  }
                />
                <Route
                  path="producto/:id"
                  element={
                    <DropGate>
                      <ProductPage catalogKey="drop" />
                    </DropGate>
                  }
                />
                <Route
                  path="tienda"
                  element={
                    <CatalogAccessGate sectionKey="tienda" sectionLabel="Tienda de Vinilos">
                      <CatalogPage catalogKey="tienda" />
                    </CatalogAccessGate>
                  }
                />
                <Route
                  path="tienda/producto/:id"
                  element={
                    <CatalogAccessGate sectionKey="tienda" sectionLabel="Tienda de Vinilos">
                      <ProductPage catalogKey="tienda" />
                    </CatalogAccessGate>
                  }
                />
                <Route path="club" element={<VinylClubPage />} />
                <Route path="navidad" element={<NavidadBoxPage />} />
              </Route>
              <Route path="/admin" element={<AdminRoute />} />
              <Route
                path="/admin/pedidos-catalogos"
                element={<AdminPedidosRealtimeRoute />}
              />
              <Route
                path="/admin/club"
                element={<AdminVinylClubRoute />}
              />
              <Route
                path="/admin/box-navidad"
                element={<AdminBoxNavidadRoute />}
              />
            </Routes>
          </HashRouter>
        </SiteFeaturesProvider>
      </PlayerProvider>
    </CartProvider>
  </StrictMode>,
);