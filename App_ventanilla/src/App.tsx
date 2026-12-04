import { useState } from "react";

import Sidebar from "./components/Sidebar";
import RecargasScreen from "./screens/RecargasScreen";
import ReportesScreen from "./screens/ReportesScreen";
import AjustesScreen from "./screens/AjustesScreen";

function App() {
  const [activeSection, setActiveSection] = useState("recargas");

  const renderScreen = () => {
    switch (activeSection) {
      case "reportes":
        return <ReportesScreen />;

      case "ajustes":
        return <AjustesScreen />;

      default:
        return <RecargasScreen />;
    }
  };

  return (
    <div className="app">

      <header className="topbar">
        <div className="brand">
          <img
            src="/src/assets/utmlogo.png"
            alt="Logo UT"
            className="brand-logo"
          />

          <span className="university-name">
            Universidad Tecnológica de Matamoros
          </span>
        </div>

        <div className="user">
          <div className="user-icon">
            <span>○</span>
          </div>

          <span>User</span>
        </div>
      </header>

      <div className="app-body">
        <Sidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
        />

        <main className="main-content">
          {renderScreen()}
        </main>
      </div>

    </div>
  );
}

export default App;