import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/Login";
import ProtectedRoute from "./ProtectedRoute";
import DashboardLayout from "../layouts/DashboardLayout";
import Dashboard from "../features/dashboard/Dashboard";
import CustomerManagement from "../features/customers/pages/CustomerManagement";
import ProjectManagement from "../features/projects/pages/ProjectManagement";
import DeliveryChallanManagement from "../features/deliveryChallans/pages/DeliveryChallanManagement";
import DeliveryChallanDocument from "../features/deliveryChallans/pages/DeliveryChallanDocument";
import ServiceReportManagement from "../features/serviceReports/pages/ServiceReportManagement";
import ServiceBillManagement from "../features/serviceBills/pages/ServiceBillManagement";
import CustomerPaymentManagement from "../features/customerPayments/pages/CustomerPayments";
import EmployeeManagement from "../features/employees/pages/EmployeeManagement";
import LeaveManagement from "../features/employeeLeaves/pages/LeaveManagement";
import ServiceBillInvoice from "../features/serviceBills/pages/ServiceBillInvoice";
import ProformaInvoice from "../features/serviceBills/pages/ProformaInvoice";
import PageHeader from "../components/common/PageHeader";
import { NAV_SECTIONS } from "../utils/constants";

const placeholders = NAV_SECTIONS.flatMap((s) => s.items).filter(
  (i) => !["/dashboard", "/customers", "/projects", "/delivery-challans", "/service-bills", "/customer-payments", "/employees", "/leave-management"].includes(i.path)
);

export default function AppRoutes() {
  return (
    <Routes>
      {/* public */}
      <Route path="/login" element={<Login />} />
      <Route path="/service-bills/:id/invoice" element={<ServiceBillInvoice />} />
      <Route path="/service-bills/:id/proforma" element={<ProformaInvoice />} />

      {/* protected: login required */}
      <Route element={<ProtectedRoute />}>
        <Route path="/delivery-challans/:id/document" element={<DeliveryChallanDocument />} />
        {/* layout: sidebar + navbar */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/customers" element={<CustomerManagement />} />
          <Route path="/projects" element={<ProjectManagement />} />
          <Route path="/delivery-challans" element={<DeliveryChallanManagement />} />
          <Route path="/service-reports" element={<ServiceReportManagement />} />
          <Route path="/service-bills" element={<ServiceBillManagement />} />
          <Route path="/customer-payments" element={<CustomerPaymentManagement />} />
          <Route path="/employees" element={<EmployeeManagement />} />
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
