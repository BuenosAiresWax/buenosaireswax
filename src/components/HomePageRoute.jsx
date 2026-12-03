import { useSiteFeatures } from "../context/SiteFeaturesContext";
import App from "../App.jsx";
import CatalogAccessGate from "./CatalogAccessGate.jsx";
import CatalogPage from "./CatalogPage.jsx";
import NavidadBoxPage from "./NavidadBoxPage.jsx";
import VinylClubPage from "./VinylClubPage.jsx";

export default function HomePageRoute() {
  const { features } = useSiteFeatures();

  switch (features.homeRoute) {
    case "/drop":
      return <App forceDrop />;
    case "/tienda":
      return (
        <CatalogAccessGate
          sectionKey="tienda"
          sectionLabel="Tienda de Vinilos"
        >
          <CatalogPage catalogKey="tienda" />
        </CatalogAccessGate>
      );
    case "/club":
      return <VinylClubPage />;
    case "/navidad":
      return <NavidadBoxPage />;
    default:
      return <App />;
  }
}
