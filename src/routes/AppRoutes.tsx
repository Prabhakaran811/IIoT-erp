import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/Login";
import ProtectedRoute from "./ProtectedRoute";
import DashboardLayout from "../layouts/DashboardLayout";
import Dashboard from "../features/dashboard/Dashboard";
import CustomerManagement from "../features/customers/pages/CustomerManagement";
import SalesLeadsPage from "../features/salesLeads/SalesLeadsPage";
import InventoryPage from "../features/inventory/InventoryPage";
import ProjectManagement from "../features/projects/pages/ProjectManagement";
import DeliveryChallanManagement from "../features/deliveryChallans/pages/DeliveryChallanManagement";
import DeliveryChallanDocument from "../features/deliveryChallans/pages/DeliveryChallanDocument";
import ServiceReportManagement from "../features/serviceReports/pages/ServiceReportManagement";
import InvoiceManagement from "../features/invoices/pages/InvoiceManagement";
import CustomerPaymentManagement from "../features/customerPayments/pages/CustomerPayments";
import EmployeeManagement from "../features/employees/pages/EmployeeManagement";
import EmployeeTasksPage from "../features/employeeTasks/EmployeeTasksPage";
import TravelExpensesPage from "../features/travelExpenses/TravelExpensesPage";
import LeaveManagement from "../features/employeeLeaves/pages/LeaveManagement";
import InvoiceDocument from "../features/invoices/pages/InvoiceDocument";
import ProformaInvoice from "../features/invoices/pages/ProformaInvoice";
import ServiceBillDraft from "../features/serviceBills/ServiceBillDraft";
import ServiceBillPdf from "../features/serviceBills/ServiceBillPdf";
import CompanyDetailsPage from "../features/companyDetails/CompanyDetailsPage";
import PageHeader from "../components/common/PageHeader";
import { NAV_SECTIONS } from "../utils/constants";

const placeholders = NAV_SECTIONS.flatMap((s) => s.items).filter(
  (i) => !["/dashboard", "/company-details", "/customers", "/sales-leads", "/projects", "/delivery-challans", "/inventory", "/invoices", "/proforma-invoices", "/service-bill", "/customer-payments", "/travel-expenses", "/employees", "/employee-tasks", "/leave-management"].includes(i.path)
);

export default function AppRoutes() {
  return (
    <Routes>
      {/* public */}
      <Route path="/login" element={<Login />} />
      <Route path="/service-bills/:id/invoice" element={<InvoiceDocument />} />
      <Route path="/service-bills/:id/proforma" element={<ProformaInvoice />} />
      <Route path="/invoices/:id/invoice" element={<InvoiceDocument />} />
      <Route path="/invoices/:id/proforma" element={<ProformaInvoice />} />

      {/* protected: login required */}
      <Route element={<ProtectedRoute />}>
        <Route path="/service-bill/:id/document" element={<ServiceBillPdf />} />
        <Route path="/delivery-challans/:id/document" element={<DeliveryChallanDocument />} />
        {/* layout: sidebar + navbar */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/company-details" element={<CompanyDetailsPage />} />
          <Route path="/customers" element={<CustomerManagement />} />
          <Route path="/sales-leads" element={<SalesLeadsPage />} />
          <Route path="/projects" element={<ProjectManagement />} />
          <Route path="/delivery-challans" element={<DeliveryChallanManagement />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/service-reports" element={<ServiceReportManagement />} />
          <Route path="/invoices" element={<InvoiceManagement key="invoices" />} />
          <Route path="/proforma-invoices" element={<InvoiceManagement key="proformas" proformas />} />
          <Route path="/service-bills" element={<Navigate to="/invoices" replace />} />
          <Route path="/service-bill" element={<ServiceBillDraft />} />
          <Route path="/customer-payments" element={<CustomerPaymentManagement />} />
          <Route path="/employees" element={<EmployeeManagement />} />
          <Route path="/employee-tasks" element={<EmployeeTasksPage />} />
          <Route path="/travel-expenses" element={<TravelExpensesPage />} />
          <Route path="/leave-management" element={<LeaveManagement />} />

          {placeholders.map((p) => (
            <Route
              key={p.path}
              path={p.path}
              element={<PageHeader title={p.label} subtitle="Coming soon" />}
            />
          ))}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
