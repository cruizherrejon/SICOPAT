import {
  CreditCard,
  FileText,
  Settings,
  LogOut,
} from "lucide-react";

type SidebarProps = {
  activeSection: string;
  onSectionChange: (section: string) => void;
};

export default function Sidebar({
  activeSection,
  onSectionChange,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <nav className="sidebar-menu">
        <button
          className={`menu-item ${
            activeSection === "recargas" ? "active" : ""
          }`}
          onClick={() => onSectionChange("recargas")}
        >
          <CreditCard size={18} />
          <span>Recargas</span>
        </button>

        <button
          className={`menu-item ${
            activeSection === "reportes" ? "active" : ""
          }`}
          onClick={() => onSectionChange("reportes")}
        >
          <FileText size={18} />
          <span>Reportes</span>
        </button>

        <button
          className={`menu-item ${
            activeSection === "ajustes" ? "active" : ""
          }`}
          onClick={() => onSectionChange("ajustes")}
        >
          <Settings size={20} />
          <span>Ajustes</span>
        </button>
      </nav>

      <button className="logout-button">
        <LogOut size={17} />
        <span>Salir</span>
      </button>
    </aside>
  );
}