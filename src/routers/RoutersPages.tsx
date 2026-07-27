import { createBrowserRouter, RouterProvider } from "react-router-dom";
import {
  AdminCategories,
  AdminDashboard,
  AdminOrders,
  AdminProducts,
  AdminReviews,
  CashierPos,
  SalesReports,
  StaffManagement,
  AdminUsers,
  InventoryManagement,
} from "../pages";
import InventoryCard from "../pages/inventory/InventoryCard";
// import SaleReportCard from "../pages/saleReport/SaleReportCard";
import AdminLogin from "../components/login/AdminLogin";
import ProtectedLayout from "../components/ProtectedLayout";
import Unauthorized from "../components/Unauthorized";
const routersPages = createBrowserRouter([
  {
    path: "/login",
    element: <AdminLogin />,
  },
  {
    path: "/unauthorized",
    element: <Unauthorized />,
  },
  {
    element: <ProtectedLayout />,
    children: [
      {
        index: true,
        element: <AdminDashboard />,
      },
      {
        path: "cashier",
        element: <CashierPos />,
      },
      {
        path: "adminProducts",
        element: <AdminProducts />,
      },
      {
        path: "adminOrders",
        element: <AdminOrders />,
      },
      {
        path: "salesReports",
        element: <SalesReports />,
        // children: [
        //   {
        //     index: true,
        //     element: <SaleReportCard filter="daily-reports" />,
        //   },
        //   {
        //     path: "monthly-reports",
        //     element: <SaleReportCard filter="monthly-reports" />,
        //   },
        //   {
        //     path: "annual-reports",
        //     element: <SaleReportCard filter="annual-reports" />,
        //   },
        //   {
        //     path: "on-demand-reports",
        //     element: <SaleReportCard filter="on-demand-reports" />,
        //   },
        // ],
      },
      {
        path: "categories",
        element: <AdminCategories />,
      },
      {
        path: "inventory",
        element: <InventoryManagement />,
        children: [
          {
            index: true,
            element: <InventoryCard filter="overview" />,
          },
          {
            path: "low-stock",
            element: <InventoryCard filter="low-stock" />,
          },
          {
            path: "out-of-stock",
            element: <InventoryCard filter="out-of-stock" />,
          },
          {
            path: "in-stock",
            element: <InventoryCard filter="in-stock" />,
          },
        ],
      },
      {
        path: "adminUsers",
        element: <AdminUsers />,
      },
      {
        path: "staffManagement",
        element: <StaffManagement />,
      },
      {
        path: "adminReviews",
        element: <AdminReviews />,
      },
    ],
  },
]);
const RoutersPages = () => {
  return <RouterProvider router={routersPages} />;
};

export default RoutersPages;
