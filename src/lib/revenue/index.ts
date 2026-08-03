export interface RevenueCaseRow {
  id: string;
  caseNumber: string;
  dentistName: string;
  practiceName: string;
  productName: string;
  deliveryDate: string;
  amount: number;
  paymentStatus: "received" | "pending";
}

export interface RevenuePageData {
  revenueThisMonth: number;
  revenueNextMonth: number;
  receivedThisMonth: number;
  pendingThisMonth: number;
  receivedNextMonth: number;
  pendingNextMonth: number;
  thisMonthLabel: string;
  prevMonthLabel: string;
  nextMonthLabel: string;
  inactiveCount: number;
  casesThisMonth: number;
  casesNextMonth: number;
  thisMonthCaseList: RevenueCaseRow[];
  nextMonthCaseList: RevenueCaseRow[];
  last3Months: {
    label: string;
    monthKey: string;
    received: number;
    pending: number;
    caseCount: number;
    revenue: number;
  }[];
  topPractices: {
    name: string;
    received: number;
    pending: number;
    caseCount: number;
    revenue: number;
  }[];
  topDentistsThisMonth: {
    name: string;
    practice: string;
    received: number;
    pending: number;
    caseCount: number;
    revenue: number;
  }[];
  inactiveCustomers: {
    dentist: string;
    practice: string;
    casesThisMonth: number;
    casesLastMonth: number;
    lastCaseDate: string | null;
  }[];
  caseRows: RevenueCaseRow[];
}
