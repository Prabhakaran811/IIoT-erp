import { useState } from "react";
import { matchPath, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { NAV_SECTIONS } from "../../utils/constants";
import veyonWordmark from "./veyon-wordmark.png";
import "./Sidebar.css";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: Props) {
  const { pathname } = useLocation();
  const [openSections, setOpenSections] = useState<Partial<Record<string, boolean>>>({});

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        <NavLink className="sidebar-brand" to="/dashboard" aria-label="VEYON Automation dashboard">
          <img src={veyonWordmark} alt="" />
        </NavLink>
        <button className="sidebar-toggle" type="button" onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed} aria-controls="erp-sidebar-nav">
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav" id="erp-sidebar-nav" aria-label="ERP navigation">
        {NAV_SECTIONS.map((section, index) => {
          const linksId = `erp-sidebar-section-${index}`;
          const active = section.items.some(({ path }) => matchPath({ path, end: false }, pathname));
          const open = openSections[section.title] ?? active;

          return (
            <div className="sidebar-section" key={section.title}>
              {!collapsed && (
                <button className="sidebar-section-title" type="button"
                  aria-expanded={open} aria-controls={linksId} data-active={active}
                  onClick={() => setOpenSections((current) => ({
                    ...current, [section.title]: !(current[section.title] ?? active),
                  }))}>
                  {section.title}
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
              )}
              <div id={linksId} hidden={!collapsed && !open}>
                {section.items.map(({ label, path, icon: Icon }) => (
                  <NavLink
                    key={path}
                    to={path}
                    title={collapsed ? label : undefined}
                    aria-label={collapsed ? label : undefined}
                    className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {!collapsed && <span>{label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
