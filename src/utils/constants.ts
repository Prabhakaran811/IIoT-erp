import {
  LayoutDashboard, Users, FolderKanban, 
  type LucideIcon,
  Truck,
  Wrench, Receipt, CalendarDays, Building2, ClipboardList, Package,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Main",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { label: "Company Details", path: "/company-details", icon: Building2 },
    ],
  },
  {
    title: "Business",
    items: [
      { label: "Customers", path: "/customers", icon: Users },
      { label: "Sales Leads", path: "/sales-leads", icon: Users },
      { label: "Projects", path: "/projects", icon: FolderKanban },
      { label: "Service Reports", path: "/service-reports", icon: Wrench },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Delivery Challans", path: "/delivery-challans", icon: Truck },
      { label: "Inventory", path: "/inventory", icon: Package },
    ],
  },
  {
    title: "Bills",
    items: [
      { label: "Proforma Invoice", path: "/proforma-invoices", icon: Receipt },
      { label: "Invoice", path: "/invoices", icon: Receipt },
      { label: "Service Bills", path: "/service-bill", icon: Receipt },
      { label: "Customer Payments", path: "/customer-payments", icon: Receipt },
    ],
  },
  {
    title: "Accounts",
    items: [{ label: "Travel Expenses", path: "/travel-expenses", icon: Receipt }],
  },
  {
    title: "HR",
    items: [
      { label: "Employees", path: "/employees", icon: Users },
      { label: "Employee Tasks", path: "/employee-tasks", icon: ClipboardList },
      { label: "Leave Management", path: "/leave-management", icon: CalendarDays },
    ],
  },
];
