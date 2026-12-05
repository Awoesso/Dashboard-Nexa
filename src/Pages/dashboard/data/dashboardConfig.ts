import type { DashboardConfig } from "../dashboard.types";
import type { DocumentItem } from "./documentsData";
import { documentsData } from "./documentsData";
import { chartData, type ChartDataItem } from "./chartData";
import { APP_NAME } from "@/lib/appConfig";

export const dashboardConfig: DashboardConfig<
  DocumentItem,
  ChartDataItem
> = {
  brandName: APP_NAME,

  currency: "XOF",

  metrics: [
    {
      id: "earnings",
      label: "Revenus totaux",
      value: 138450,
      currency: "XOF",
      change: 23,
    period:""
    },
    {
      id: "downloads",
      label: "Commandes totales",
      value: 284,
      change: 18,
    period:""
    },
    {
      id: "products",
      label: "Produits",
      value: 12,
      change: 9,
    period:""
    },
    {
      id: "sales",
      label: "Ventes totales",
      value: 97,
      change: 14,
    period:""
    },
  ],

  tableData: documentsData,

  chartData,
};