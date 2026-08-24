import { useCallback, useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import * as XLSX from "xlsx";
import SalesChart from "../components/SalesChart";
import { useAuth } from "../context/AuthContext";
import {
  fetchSalesSummary,
  type SalesSummary,
  fetchSales,
  type Sale,
} from "../services/saleService";
import Header from "../components/header/Header";
type ReportTab = "daily" | "monthly" | "annual" | "custom";

const formatIsoDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getMonthLabel = (value: string) => {
  const [year, month] = value.split("-");
  return new Date(Number(year), Number(month) - 1).toLocaleDateString(
    undefined,
    {
      month: "long",
      year: "numeric",
    },
  );
};

const getReportRange = (
  tab: ReportTab,
  selectedDate: string,
  selectedMonth: string,
  selectedYear: string,
  customStartDate: string,
  customEndDate: string,
) => {
  const today = new Date();
  switch (tab) {
    case "daily": {
      const date = selectedDate || formatIsoDate(today);
      return {
        fromDate: date,
        toDate: date,
        label: new Date(date).toLocaleDateString("en-GB"),
      };
    }
    case "monthly": {
      const monthValue =
        selectedMonth ||
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
      const [year, month] = monthValue.split("-");
      const firstDay = `${year}-${month}-01`;
      const lastDay = formatIsoDate(new Date(Number(year), Number(month), 0));
      return {
        fromDate: firstDay,
        toDate: lastDay,
        label: getMonthLabel(monthValue),
      };
    }
    case "annual": {
      const yearValue = selectedYear || String(today.getFullYear());
      return {
        fromDate: `${yearValue}-01-01`,
        toDate: `${yearValue}-12-31`,
        label: yearValue,
      };
    }
    case "custom": {
      const start =
        customStartDate ||
        formatIsoDate(new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000));
      const end = customEndDate || formatIsoDate(today);
      return {
        fromDate: start,
        toDate: end,
        label: `${new Date(start).toLocaleDateString("en-GB")} - ${new Date(end).toLocaleDateString("en-GB")}`,
      };
    }
    default:
      return {
        fromDate: formatIsoDate(today),
        toDate: formatIsoDate(today),
        label: formatIsoDate(today),
      };
  }
};

const normalizeOrderDate = (order: Sale) => {
  const dateValue = order.saleDate || order.createdAt;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return formatIsoDate(date);
};

const filterOrdersByRange = (
  orders: Sale[],
  fromDate: string,
  toDate: string,
) => {
  if (!fromDate || !toDate) return orders;
  return orders.filter((order) => {
    const orderIso = normalizeOrderDate(order);
    return orderIso >= fromDate && orderIso <= toDate;
  });
};

const buildSummaryFromOrders = (
  orders: Sale[],
  fromDate: string,
  toDate: string,
): SalesSummary => {
  const totalRevenue = orders.reduce(
    (sum, order) => sum + (order.totalAmount ?? 0),
    0,
  );
  const totalOrders = orders.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const paymentMethodBreakdown: Record<string, number> = {};
  orders.forEach((order) => {
    const method = order.paymentMethod || "Unknown";
    paymentMethodBreakdown[method] = (paymentMethodBreakdown[method] || 0) + 1;
  });

  const days: Record<
    string,
    { date: string; revenue: number; orders: number }
  > = {};
  const start = new Date(fromDate);
  const end = new Date(toDate);
  for (
    let current = new Date(start);
    current <= end;
    current.setDate(current.getDate() + 1)
  ) {
    const key = formatIsoDate(new Date(current));
    days[key] = { date: key, revenue: 0, orders: 0 };
  }

  orders.forEach((order) => {
    const orderDate = normalizeOrderDate(order);
    if (days[orderDate]) {
      days[orderDate].revenue += order.totalAmount ?? 0;
      days[orderDate].orders += 1;
    }
  });

  return {
    totalRevenue,
    totalOrders,
    averageOrderValue,
    paymentMethodBreakdown,
    dailySales: Object.values(days),
  };
};

const SalesReports = () => {
  const { user } = useAuth();
  const today = new Date();
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [allOrders, setAllOrders] = useState<Sale[]>([]);
  const [activeTab, setActiveTab] = useState<ReportTab>("daily");
  const [selectedDate, setSelectedDate] = useState<string>(
    formatIsoDate(today),
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`,
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    String(today.getFullYear()),
  );
  const [customStartDate, setCustomStartDate] = useState<string>(
    formatIsoDate(new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000)),
  );
  const [customEndDate, setCustomEndDate] = useState<string>(
    formatIsoDate(today),
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [rangeLabel, setRangeLabel] = useState<string>("");

  const currentRange = useMemo(
    () =>
      getReportRange(
        activeTab,
        selectedDate,
        selectedMonth,
        selectedYear,
        customStartDate,
        customEndDate,
      ),
    [
      activeTab,
      selectedDate,
      selectedMonth,
      selectedYear,
      customStartDate,
      customEndDate,
    ],
  );

  const filteredOrders = useMemo(
    () =>
      filterOrdersByRange(
        allOrders,
        currentRange.fromDate,
        currentRange.toDate,
      ),
    [allOrders, currentRange.fromDate, currentRange.toDate],
  );

  const rangeDays = useMemo(() => {
    try {
      const from = new Date(currentRange.fromDate);
      const to = new Date(currentRange.toDate);
      const diff =
        Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      return diff;
    } catch {
      return 1;
    }
  }, [currentRange.fromDate, currentRange.toDate]);

  const granularity: "daily" | "monthly" | "annual" = useMemo(() => {
    if (activeTab === "annual") return "annual";
    if (rangeDays > 92) return "monthly";
    return "daily";
  }, [activeTab, rangeDays]);

  const loadSalesReport = useCallback(
    async (range = currentRange) => {
      setLoading(true);
      setError(null);
      try {
        const [summaryData, salesData] = await Promise.all([
          fetchSalesSummary(range.fromDate, range.toDate).catch(() => null),
          fetchSales().catch((err) => {
            console.error("Failed to fetch sales:", err);
            return [] as Sale[];
          }),
        ]);

        const orders = salesData || [];
        setAllOrders(orders);
        setRangeLabel(range.label);

        if (summaryData) {
          setSummary(summaryData);
        } else {
          const filtered = filterOrdersByRange(
            orders,
            range.fromDate,
            range.toDate,
          );
          setSummary(
            buildSummaryFromOrders(filtered, range.fromDate, range.toDate),
          );
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load sales report data. សូមព្យាយាមម្តងទៀត។");
      } finally {
        setLoading(false);
      }
    },
    [currentRange],
  );

  useEffect(() => {
    if (activeTab !== "custom") {
      void loadSalesReport(currentRange);
    }
  }, [
    activeTab,
    selectedDate,
    selectedMonth,
    selectedYear,
    currentRange,
    loadSalesReport,
  ]);

  const handleTabChange = (tab: ReportTab) => {
    setActiveTab(tab);
  };

  const handleApplyCustomRange = () => {
    if (!customStartDate || !customEndDate) {
      setError("សូមជ្រើសរើសទាំងពីរកាលបរិច្ឆេទ។");
      return;
    }

    if (customStartDate > customEndDate) {
      setError("ថ្ងៃចាប់ផ្តើមត្រូវតែក្នុងមុនថ្ងៃបញ្ចប់។");
      return;
    }

    setError(null);
    void loadSalesReport(
      getReportRange(
        activeTab,
        selectedDate,
        selectedMonth,
        selectedYear,
        customStartDate,
        customEndDate,
      ),
    );
  };

  const topPaymentMethod = summary
    ? Object.entries(summary.paymentMethodBreakdown || {}).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0] || "N/A"
    : "N/A";

  const exportExcel = () => {
    const summaryRows = [
      ["TOTAL SUMMARY"],
      ["Total Orders", filteredOrders.length],
      ["Total Revenue", `$${(summary?.totalRevenue ?? 0).toFixed(2)}`],
      [
        "Average Order Value",
        `$${(summary?.averageOrderValue ?? 0).toFixed(2)}`,
      ],
      ["Top Payment Method", topPaymentMethod],
      [],
    ];

    const wsData = [
      ["Sales Report", "របាយការណ៍លក់"],
      [
        "Report type",
        activeTab === "daily"
          ? "Daily"
          : activeTab === "monthly"
            ? "Monthly"
            : activeTab === "annual"
              ? "Annual"
              : "Custom",
      ],
      ["Period", rangeLabel],
      ["Generated", new Date().toLocaleString()],
      ...summaryRows,
      [
        "Date",
        "Order #",
        "Customer",
        "Cashier",
        "Payment Method",
        "Amount",
        "Status",
      ],
      ...filteredOrders.map((order) => [
        new Date(order.saleDate || order.createdAt).toLocaleDateString("en-GB"),
        `#${order.orderId ?? order.phone}`,
        order.customerName || "-",
        order.cashierName || user?.name || "-",
        order.paymentMethod,
        order.totalAmount.toFixed(2),
        order.status,
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Report");
    XLSX.writeFile(
      wb,
      `sales-report-${currentRange.fromDate}-${currentRange.toDate}.xlsx`,
    );
  };

  const exportPdf = async () => {
    const element = document.querySelector(
      ".card.sales-table",
    ) as HTMLElement | null;
    if (!element) {
      return;
    }

    const canvas = await html2canvas(element, { scale: 2, useCORS: true });

    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    const pageHeight = pdf.internal.pageSize.getHeight();

    let position = 0;
    pdf.setFillColor(245, 247, 250);
    pdf.rect(0, 0, pdfWidth, 120, "F");
    pdf.setFontSize(18);
    pdf.setTextColor(17, 24, 39);
    pdf.text("Sales Report", 40, 40);
    pdf.setFontSize(10);
    pdf.setTextColor(75, 85, 99);
    pdf.text(`Period: ${rangeLabel}`, 40, 60);
    pdf.text(`Generated: ${new Date().toLocaleString()}`, 40, 76);

    pdf.setFontSize(11);
    pdf.setTextColor(37, 99, 235);
    pdf.text(`Total Orders: ${filteredOrders.length}`, 40, 102);
    pdf.text(
      `Total Revenue: $${(summary?.totalRevenue ?? 0).toFixed(2)}`,
      180,
      102,
    );
    pdf.text(
      `Average Order Value: $${(summary?.averageOrderValue ?? 0).toFixed(2)}`,
      340,
      102,
    );

    while (position < pdfHeight) {
      const srcY = (position / pdfHeight) * canvas.height;
      const remainingHeight = Math.min(
        canvas.height - srcY,
        (pageHeight - 140) * (canvas.width / pdfWidth),
      );

      const tmpCanvas = document.createElement("canvas");
      tmpCanvas.width = canvas.width;
      tmpCanvas.height = remainingHeight;
      const ctx = tmpCanvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(
          canvas,
          0,
          srcY,
          canvas.width,
          remainingHeight,
          0,
          0,
          canvas.width,
          remainingHeight,
        );
        const imgSlice = tmpCanvas.toDataURL("image/png");
        const slicePdfHeight = (remainingHeight * pdfWidth) / canvas.width;
        pdf.addImage(imgSlice, "PNG", 0, 120, pdfWidth, slicePdfHeight);
      }

      position += (remainingHeight * pdfWidth) / canvas.width;

      if (position < pdfHeight) pdf.addPage();
    }

    pdf.save(
      `sales-report-${currentRange.fromDate}-${currentRange.toDate}.pdf`,
    );
  };

  return (
    <main className="main-content">
      {/* <div className="top-bar">
        <div className="page-title">
          <h1>របាយការណ៍លក់</h1>
          <p>ការវិភាគលម្អិតអំពីការលក់</p>
        </div>

        <div className="user-info">
          <div className="user-avatar">
            <i className="fas fa-user"></i>
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{user?.name || "Admin"}</div>
            <div style={{ fontSize: "12px", color: "#6b7280" }}>
              {user?.email}
            </div>
          </div>
        </div>
      </div> */}

      <Header
        title="របាយការណ៍លក់"
        subtitle="ការវិភាគលម្អិតអំពីការលក់"
      />

      <div className="content-wrapper">
        <div className="summary-cards">
          <div className="summary-card">
            <h3>ចំនួនបញ្ជាទិញ</h3>
            <div className="value">{summary?.totalOrders ?? 0}</div>
            <div className="change up">
              <i className="fas fa-arrow-up"></i>{" "}
              {summary?.totalOrders ? "Stable" : "0%"}
            </div>
          </div>

          <div
            className="summary-card"
            style={{ borderLeft: "4px solid #10b981" }}
          >
            <h3>ប្រាក់ចំណូល</h3>
            <div className="value">
              ${summary?.totalRevenue.toFixed(2) ?? "0.00"}
            </div>
            <div className="change up">
              <i className="fas fa-arrow-up"></i>{" "}
              {summary?.totalRevenue ? "Stable" : "0%"}
            </div>
          </div>

          <div
            className="summary-card"
            style={{ borderLeft: "4px solid #f59e0b" }}
          >
            <h3>តម្លៃមធ្យម</h3>
            <div className="value">
              ${summary?.averageOrderValue.toFixed(2) ?? "0.00"}
            </div>
            <div className="change">
              <i className="fas fa-minus"></i>{" "}
              {summary?.totalOrders ? "Stable" : "0%"}
            </div>
          </div>

          <div
            className="summary-card"
            style={{ borderLeft: "4px solid #ef4444" }}
          >
            <h3>វិធីបង់ប្រាក់ពូកែមក</h3>
            <div className="value">{topPaymentMethod}</div>
            <div className="change up">
              <i className="fas fa-arrow-up"></i>{" "}
              {Object.keys(summary?.paymentMethodBreakdown || {}).length
                ? "Popular"
                : "N/A"}
            </div>
          </div>
        </div>

        <div className="report-tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === "daily" ? "active" : ""}`}
            onClick={() => handleTabChange("daily")}
          >
            <i className="fas fa-calendar-day"></i> របាយការណ៍ប្រចាំថ្ងៃ
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "monthly" ? "active" : ""}`}
            onClick={() => handleTabChange("monthly")}
          >
            <i className="fas fa-calendar-alt"></i> របាយការណ៍ប្រចាំខែ
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "annual" ? "active" : ""}`}
            onClick={() => handleTabChange("annual")}
          >
            <i className="fas fa-calendar"></i> របាយការណ៍ប្រចាំឆ្នាំ
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "custom" ? "active" : ""}`}
            onClick={() => handleTabChange("custom")}
          >
            <i className="fas fa-filter"></i> របាយការណ៍តាមតម្រូវការ
          </button>
        </div>

        <div className="date-filters">
          {activeTab === "daily" && (
            <>
              <label>ជ្រើសរើសកាលបរិច្ឆេទ:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
              />
            </>
          )}

          {activeTab === "monthly" && (
            <>
              <label>ជ្រើសរើសខែ:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
              />
            </>
          )}

          {activeTab === "annual" && (
            <>
              <label>ជ្រើសរើសឆ្នាំ:</label>
              <select
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
              >
                {Array.from({ length: 5 }, (_, index) => {
                  const year = new Date().getFullYear() - index;
                  return (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  );
                })}
              </select>
            </>
          )}

          {activeTab === "custom" && (
            <>
              <label>ចាប់ផ្តើមពី:</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(event) => setCustomStartDate(event.target.value)}
              />
              <label>ដល់:</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(event) => setCustomEndDate(event.target.value)}
              />
              <button
                type="button"
                className="btn-primary"
                onClick={handleApplyCustomRange}
              >
                <i className="fas fa-search"></i> ស្វែងរក
              </button>
            </>
          )}
        </div>

        <div className="export-btns">
          <button
            type="button"
            className="export-btn excel"
            onClick={exportExcel}
            disabled={loading}
          >
            <i className="fas fa-file-excel"></i> Export Excel
          </button>
          <button
            type="button"
            className="export-btn pdf"
            onClick={exportPdf}
            disabled={loading}
          >
            <i className="fas fa-file-pdf"></i> Export PDF
          </button>
        </div>

        <div className="chart-container">
          <SalesChart
            data={summary?.dailySales || []}
            loading={loading}
            title={`Sales Trend — ${rangeLabel}`}
            granularity={granularity}
          />
          {error && (
            <div className="text-red-500 text-center mt-4">{error}</div>
          )}
        </div>

        <div className="card sales-table">
          <div className="card-header">
            <h2>
              <i className="fas fa-table"></i> តារាងការលក់
            </h2>
            <span className="badge badge-info" id="salesCount">
              {filteredOrders.length} ការលក់
            </span>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>កាលបរិច្ឆេទ</th>
                  <th>លេខបញ្ជាទិញ</th>
                  <th>អតិថិជន</th>
                  <th>អ្នកគិតលុយ</th>
                  <th>វិធីបង់ប្រាក់</th>
                  <th>ចំនួនទឹកប្រាក់</th>
                  <th>ស្ថានភាព</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center">
                      <div className="loading-spinner">
                        <div className="spinner"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        {new Date(
                          order.saleDate || order.createdAt,
                        ).toLocaleDateString("en-GB")}
                      </td>
                      <td>#{order.orderId ?? order.phone}</td>
                      <td>{order.customerName || "-"}</td>
                      <td>{order.cashierName || user?.name || "-"}</td>
                      <td className="capitalize">{order.paymentMethod}</td>
                      <td style={{ fontWeight: 700, color: "#10b981" }}>
                        ${order.totalAmount.toFixed(2)}
                      </td>
                      <td>
                        <span className="text-sm text-gray-600">
                          {order.status === "completed"
                            ? "បានបញ្ចប់"
                            : order.status === "pending"
                              ? "កំពុងរងចាំ"
                              : order.status === "processing"
                                ? "កំពុងដំណើរការ"
                                : order.status === "cancelled"
                                  ? "បានបោះបង់"
                                  : "-"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center">
                      មិនមានការលក់សម្រាប់របាយការណ៍នេះទេ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
};

export default SalesReports;
